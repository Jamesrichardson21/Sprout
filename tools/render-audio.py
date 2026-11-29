#!/usr/bin/env python3
"""Render Sprout's audio packs.

Reads tools/out/lines.json (from tools/export-lines.ts) and writes:
  public/audio/voice.mp3 + voice.json  spoken lines and pure phonics sounds
  public/audio/sfx.mp3   + sfx.json    interface sound effects (CC0, uisfx)

Each pack is independently encoded MP3 clips laid end to end, plus an index of
key -> [byte offset, byte length]. The app slices a clip out as a Blob and plays
it through an <audio> element (which, unlike Web Audio, ignores the iPhone
silent switch and works in Android WebViews that lack speech synthesis).

Requires: the Piper TTS binary and a voice model (see README "Audio"), ffmpeg
with libmp3lame, and the onnxruntime + numpy Python packages.

usage: python3 tools/render-audio.py --piper DIR --voice MODEL.onnx [--recordings DIR]

--recordings DIR uses your own recordings in place of the built-in voice.
Name each file after the clip (see docs/recording-script.csv), in any format
ffmpeg reads: sound-sh.m4a, cat.wav, well-done.mp3 ... Files with no matching
clip are listed so typos are easy to spot.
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


# Interface sounds come from uisfx (https://uisfx.com), CC0 1.0 public domain,
# installed as an npm dev dependency. Packs chosen for children: "rubber"
# (playful taps), "dreamy" (sparkles), "organic" (wood and soft chimes) and
# "arcade" (celebrations).
UISFX = {
    "pop": "rubber/press",
    "tap": "rubber/select",
    "click": "rubber/select",
    "correct": "rubber/success",
    "sparkle": "dreamy/reward",
    "tryagain": "rubber/retry",
    "ding": "organic/progress-step",
    "blip": "rubber/check",
    "twinkle": "dreamy/bonus",
    "fanfare": "arcade/achievement",
    "whoosh": "soft/swipe",
    "whistle": "rubber/start",
    "drum": "organic/press",
}


def render_sfx(tmp: Path) -> dict:
    src = ROOT / "node_modules" / "uisfx" / "sounds"
    if not src.exists():
        sys.exit("uisfx not installed: run npm install first")
    out = {}
    for name, rel in UISFX.items():
        dst = tmp / f"sfx-{name}.mp3"
        to_mp3(src / f"{rel}.mp3", dst, trim=False, norm_db=-18)
        out[f"sfx:{name}"] = dst
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--piper", required=True, help="folder containing the piper binary")
    ap.add_argument("--voice", required=True, help="path to the .onnx voice model")
    ap.add_argument("--length", type=float, default=1.12, help="speaking slowness (1 = normal)")
    ap.add_argument("--recordings", help="folder of your own recordings, named as in docs/recording-script.csv")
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

    # 3. The grown-up's own recordings replace any clip with the same file name.
    if args.recordings:
        script = json.load(open(OUT / "script.json"))
        by_file = {s["file"]: s["key"] for s in script}
        used, unknown = 0, []
        for f in sorted(Path(args.recordings).iterdir()):
            if f.name.startswith(".") or not f.is_file():
                continue
            key = by_file.get(f.stem.lower())
            if not key:
                unknown.append(f.name)
                continue
            dst = tmp / f"my-{f.stem}.mp3"
            to_mp3(f, dst)
            entries[key] = dst
            used += 1
        print(f"your recordings: {used} used")
        if unknown:
            print("  no clip with these names (check docs/recording-script.csv):", ", ".join(unknown))
    pack(entries, "voice")

    # 4. Interface sound effects (CC0, from uisfx).
    pack(render_sfx(tmp), "sfx")


if __name__ == "__main__":
    main()
