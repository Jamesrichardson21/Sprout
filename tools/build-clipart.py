#!/usr/bin/env python3
"""Build the picture pack from OpenClipart drawings (public domain, CC0).

tools/clipart-map.json maps each picture (keyed by the emoji the app's data
uses as an id) to a drawing in the OpenClipart archive. Each drawing is
rendered to a 256 px WebP, trimmed and centred, and packed into
public/pics/clipart.webp + clipart.json (key -> [offset, length]).
(The pack is WebP pictures laid end to end; the .webp name keeps static hosts
happy, and the app slices each picture out by offset.)

  git clone --filter=blob:none --no-checkout https://github.com/cyanidecupcake/openclipart-svg
  (cd openclipart-svg && git checkout HEAD --pathspec-from-file=<(python3 -c "import json;print('\\n'.join(json.load(open('../tools/clipart-map.json')).values()))"))
  python3 tools/build-clipart.py --oca openclipart-svg

Needs rsvg-convert and Pillow.
"""
import argparse, io, json, subprocess, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SIZE = 256


def render(svg: Path) -> bytes:
    with tempfile.NamedTemporaryFile(suffix=".png") as tmp:
        subprocess.run(["rsvg-convert", "-w", "768", "-h", "768", "--keep-aspect-ratio", "-o", tmp.name, str(svg)], check=True, timeout=60)
        im = Image.open(tmp.name).convert("RGBA")
    box = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if box:
        im = im.crop(box)
    side = int(max(im.size) * 1.06)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    sq = sq.resize((SIZE, SIZE), Image.LANCZOS)
    out = io.BytesIO()
    sq.save(out, "WEBP", quality=82, method=6)
    return out.getvalue()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--oca", required=True, help="checkout of the OpenClipart SVG archive")
    args = ap.parse_args()
    mapping = json.loads((ROOT / "tools" / "clipart-map.json").read_text(encoding="utf8"))
    blob, index, credits = bytearray(), {}, []
    for key, rel in mapping.items():
        data = render(Path(args.oca) / rel)
        index[key.replace("\ufe0f", "")] = [len(blob), len(data)]
        blob += data
        credits.append(f"| {key} | `{rel}` |")
    out = ROOT / "public" / "pics"
    out.mkdir(parents=True, exist_ok=True)
    (out / "clipart.webp").write_bytes(bytes(blob))
    (out / "clipart.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    (ROOT / "docs").mkdir(exist_ok=True)
    (ROOT / "docs" / "picture-credits.md").write_text(
        "# Picture credits\n\nAll pictures are from [OpenClipart](https://openclipart.org), released into the public domain (CC0 1.0), "
        "via the archive at https://github.com/cyanidecupcake/openclipart-svg.\n\n| Picture | Source file |\n| --- | --- |\n" + "\n".join(credits) + "\n",
        encoding="utf8",
    )
    print(f"{len(index)} pictures, {len(blob) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
