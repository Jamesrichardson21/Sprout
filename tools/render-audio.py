#!/usr/bin/env python3
"""Render Sprout's audio packs.

Reads tools/out/lines.json (from tools/export-lines.ts) and writes:
  public/audio/voice.mp3 + voice.json  spoken lines and pure phonics sounds
  public/audio/sfx.mp3   + sfx.json    sound effects and animal noises

Each pack is independently encoded MP3 clips laid end to end, plus an index of
key -> [byte offset, byte length]. The app slices a clip out as a Blob and plays
it through an <audio> element (which, unlike Web Audio, ignores the iPhone
silent switch and works in Android WebViews that lack speech synthesis).

Requires: the Piper TTS binary and a voice model (see README "Audio"), ffmpeg
with libmp3lame, and the onnxruntime + numpy Python packages.

usage: python3 tools/render-audio.py --piper DIR --voice MODEL.onnx
"""

import argparse
import json
import os
import subprocess
import sys
import tempfile
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
RATE = 22050


def ff(args, inp=None):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True, input=inp)


def to_mp3(src: Path, dst: Path, extra_filter: str = "", trim=True, norm_db=-16):
    filters = []
    if extra_filter:
        filters.append(extra_filter)
    if trim:
        # Trim leading/trailing silence, then pad a touch so clips don't clip.
        filters.append("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02")
        filters.append("areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse")
    filters.append(f"loudnorm=I={norm_db}:TP=-1.5:LRA=11")
    filters.append(f"aresample={RATE}")
    ff(["-i", str(src), "-af", ",".join(filters), "-ac", "1", "-c:a", "libmp3lame", "-b:a", "40k", str(dst)])


def synth_expr(expr: str, dur: float, dst: Path, extra=""):
    """Synthesise a sound from an ffmpeg aevalsrc expression."""
    tmp = dst.with_suffix(".wav")
    ff(["-f", "lavfi", "-i", f"aevalsrc='{expr}':s={RATE}:d={dur}", str(tmp)])
    to_mp3(tmp, dst, extra_filter=extra, trim=False, norm_db=-18)


def noise(dst: Path, dur: float, colour: str, filt: str):
    tmp = dst.with_suffix(".wav")
    ff(["-f", "lavfi", "-i", f"anoisesrc=d={dur}:c={colour}:r={RATE}:a=0.5", "-af", filt, str(tmp)])
    to_mp3(tmp, dst, trim=False, norm_db=-20)


class PhonemeVoice:
    """Speak IPA directly through the Piper model (no spelling-out of letters)."""

    def __init__(self, model: str):
        self.cfg = json.load(open(model + ".json"))
        self.ids = self.cfg["phoneme_id_map"]
        self.rate = self.cfg["audio"]["sample_rate"]
        self.sess = ort.InferenceSession(model, providers=["CPUExecutionProvider"])

    def render(self, ipa: str, dst: Path, length=1.0, noise=0.5, noise_w=0.6):
        seq = list(self.ids["^"]) + list(self.ids["_"])
        for ch in ipa:
            if ch == " ":
                ch = " "
            if ch not in self.ids:
                raise ValueError(f"phoneme {ch!r} not in voice")
            seq += list(self.ids[ch]) + list(self.ids["_"])
        seq += list(self.ids["$"])
        audio = self.sess.run(
            None,
            {
                "input": np.array([seq], dtype=np.int64),
                "input_lengths": np.array([len(seq)], dtype=np.int64),
                "scales": np.array([noise, length, noise_w], dtype=np.float32),
            },
        )[0].squeeze()
        audio = np.clip(audio / max(0.01, np.abs(audio).max()) * 0.9, -1, 1)
        with wave.open(str(dst), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(self.rate)
            w.writeframes((audio * 32767).astype(np.int16).tobytes())


def pack(entries: dict, name: str):
    index, blob = {}, bytearray()
    for key, path in entries.items():
        data = Path(path).read_bytes()
        index[key] = [len(blob), len(data)]
        blob += data
    (OUT / f"{name}.mp3").write_bytes(bytes(blob))
    (OUT / f"{name}.json").write_text(json.dumps(index, separators=(",", ":")))
    print(f"{name}: {len(index)} clips, {len(blob) / 1e6:.2f} MB")


# Animal noises: the voice model "acts" each one in IPA, then ffmpeg reshapes it.
# (cartoon voices, not wildlife recordings)
ANIMALS = {
    "cow": ("muːːːːː", 1.6, "asetrate=16000*0.72,aresample=16000,atempo=1.2,vibrato=f=5:d=0.3"),
    "dog": ("wʊf wʊf", 0.9, "asetrate=16000*0.82,aresample=16000,atempo=1.1"),
    "duck": ("kwæk kwæk", 0.8, "asetrate=16000*1.35,aresample=16000,atempo=0.8"),
    "sheep": ("bæːːːː", 1.4, "asetrate=16000*1.18,aresample=16000,vibrato=f=9:d=0.7"),
    "pig": ("ɔɪŋk ɔɪŋk", 0.8, "asetrate=16000*1.25,aresample=16000,atempo=0.85"),
    "cat": ("miˈaʊːː", 1.3, "asetrate=16000*1.45,aresample=16000,atempo=0.75"),
    "owl": ("huːː huːːː", 1.4, "asetrate=16000*0.8,aresample=16000,aecho=0.8:0.6:60:0.35"),
    "lion": ("ɹɔːːːːɹ", 1.5, "asetrate=16000*0.62,aresample=16000,atempo=1.3,acrusher=bits=8:mix=0.25"),
    "horse": ("nˈeɪːːːː", 1.3, "asetrate=16000*1.2,aresample=16000,vibrato=f=11:d=0.8"),
}

# Things that make noises are synthesised.
TAU = "2*PI"


def render_sfx(tmp: Path) -> dict:
    d = {}

    def S(name, expr, dur, extra=""):
        p = tmp / f"sfx-{name}.mp3"
        synth_expr(expr, dur, p, extra)
        d[f"sfx:{name}"] = p

    def note(f, start, decay=6.0, amp=0.3):
        return f"{amp}*sin({TAU}*{f}*(t-{start}))*exp(-{decay}*(t-{start}))*gte(t,{start})"

    # Interface sounds
    S("pop", f"0.6*sin({TAU}*(420+2600*t)*t)*exp(-28*t)", 0.14)
    S("tap", f"0.5*sin({TAU}*660*t)*exp(-40*t)", 0.08)
    S("correct", "+".join([note(1047, 0), note(1319, 0.09), note(1568, 0.18, 4.5)]), 0.9)
    S("sparkle", "+".join([note(f, i * 0.05, 9, 0.18) for i, f in enumerate([2093, 2637, 3136, 2637, 3520, 4186])]), 0.7)
    S("tryagain", f"0.35*sin({TAU}*(330-110*t)*t+2*sin({TAU}*8*t))*exp(-4*t)", 0.5)
    S("ding", f"0.45*sin({TAU}*1760*t)*exp(-4*t)+0.18*sin({TAU}*3520*t)*exp(-7*t)", 1.0)
    S("blip", f"0.45*sin({TAU}*880*t)*exp(-22*t)", 0.16)
    S("twinkle", "+".join([note(f, i * 0.07, 10, 0.25) for i, f in enumerate([1568, 2093, 2637, 3136])]), 0.6)
    S("fanfare", "+".join([
        note(523, 0, 3, 0.25), note(659, 0.14, 3, 0.25), note(784, 0.28, 3, 0.25), note(1047, 0.42, 1.8, 0.32),
        note(1047 * 2, 0.42, 3, 0.08),
    ]), 1.6)
    S("drum", f"0.9*sin({TAU}*(55+90*exp(-12*t))*t)*exp(-8*t)", 0.45)
    S("whistle", f"0.22*(sin({TAU}*587*t)+sin({TAU}*740*t)+sin({TAU}*880*t))*(1-exp(-30*t))*exp(-1.2*t)", 0.9)
    S("click", f"0.6*sin({TAU}*1800*t)*exp(-90*t)", 0.05)
    noise(tmp / "sfx-whoosh.mp3", 0.45, "pink", "bandpass=f=900:w=1.2,afade=t=in:d=0.18,afade=t=out:st=0.2:d=0.25")
    d["sfx:whoosh"] = tmp / "sfx-whoosh.mp3"

    # Things for Sound Safari
    S("clock", "+".join([
        f"0.6*sin({TAU}*2200*(t-{s}))*exp(-120*(t-{s}))*gte(t,{s})" for s in (0, 0.5, 1.0, 1.5)
    ] + [f"0.6*sin({TAU}*1300*(t-{s}))*exp(-120*(t-{s}))*gte(t,{s})" for s in (0.25, 0.75, 1.25, 1.75)]), 2.0)
    S("train", f"0.25*(sin({TAU}*587*t)+sin({TAU}*740*t)+sin({TAU}*880*t))*(between(t,0,0.42)+between(t,0.58,1.25))", 1.3,
      "afade=t=in:d=0.03,lowpass=f=3000")
    S("car", f"0.35*sgn(sin({TAU}*440*t))*(between(t,0,0.2)+between(t,0.32,0.52))", 0.6, "lowpass=f=1800")
    S("drum-beat", "+".join([f"0.9*sin({TAU}*(55+90*exp(-12*(t-{s})))*(t-{s}))*exp(-8*(t-{s}))*gte(t,{s})" for s in (0, 0.45, 0.9)]), 1.4)
    S("bell", f"({note(880, 0, 2.2, 0.4)}+{note(1760, 0, 4, 0.12)})+({note(698, 0.6, 2.0, 0.4)}+{note(1396, 0.6, 4, 0.12)})", 1.9)
    S("bee", f"0.3*(2*(220*t-floor(220*t))-1)*(0.65+0.35*sin({TAU}*28*t))", 1.3, "lowpass=f=1400,afade=t=in:d=0.1,afade=t=out:st=1.0:d=0.3")
    noise(tmp / "sfx-snake.mp3", 1.3, "white", "highpass=f=3500,volume=2,afade=t=in:d=0.25,afade=t=out:st=0.9:d=0.4")
    d["sfx:snake"] = tmp / "sfx-snake.mp3"
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--piper", required=True, help="folder containing the piper binary")
    ap.add_argument("--voice", required=True, help="path to the .onnx voice model")
    ap.add_argument("--length", type=float, default=1.12, help="speaking slowness (1 = normal)")
    args = ap.parse_args()

    spec = json.load(open(ROOT / "tools" / "out" / "lines.json"))
    OUT.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="sprout-audio-"))
    print("working in", tmp)

    # 1. Spoken lines, one piper process for all of them.
    jobs = []
    for i, line in enumerate(spec["lines"]):
        jobs.append({"text": line["text"], "output_file": str(tmp / f"line-{i}.wav")})
    feed = "\n".join(json.dumps(j) for j in jobs).encode()
    subprocess.run(
        [str(Path(args.piper) / "piper"), "-m", args.voice, "--json-input", "-q",
         "--length_scale", str(args.length), "--sentence_silence", "0.15", "--noise_scale", "0.5"],
        input=feed, check=True, stdout=subprocess.DEVNULL,
    )

    voice = PhonemeVoice(args.voice)
    entries = {}

    def encode(i_line):
        i, line = i_line
        dst = tmp / f"line-{i}.mp3"
        to_mp3(tmp / f"line-{i}.wav", dst)
        return line["key"], dst

    with ThreadPoolExecutor(max_workers=os.cpu_count() or 4) as ex:
        for key, dst in ex.map(encode, enumerate(spec["lines"])):
            entries[key] = dst

    # 2. Pure phonics sounds straight from IPA.
    for ph in spec["phonemes"]:
        wav = tmp / f"{ph['key'].replace(':', '-')}.wav"
        voice.render(ph["ipa"], wav, length=1.0, noise=0.4, noise_w=0.5)
        dst = wav.with_suffix(".mp3")
        # Hold stretchy consonants (sss, mmm) by slowing them without changing pitch.
        to_mp3(wav, dst, extra_filter="atempo=0.6" if ph.get("stretchy") else "")
        entries[ph["key"]] = dst
    pack(entries, "voice")

    # 3. Sound effects and Sound Safari noises.
    sfx = render_sfx(tmp)
    for name, (ipa, length, filt) in ANIMALS.items():
        wav = tmp / f"animal-{name}.wav"
        voice.render(ipa, wav, length=length, noise=0.6, noise_w=0.8)
        dst = wav.with_suffix(".mp3")
        to_mp3(wav, dst, extra_filter=filt)
        sfx[f"sfx:{name}"] = dst
    missing = [t for t in spec["safari"] if f"sfx:{t}" not in sfx and f"sfx:{t}" not in ("sfx:drum",)]
    if missing:
        print("note: no dedicated noise for", missing, file=sys.stderr)
    pack(sfx, "sfx")


if __name__ == "__main__":
    main()
