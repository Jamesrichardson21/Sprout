#!/usr/bin/env python3
"""Build src/assets/pics.json: one illustration for every picture emoji the app uses.

Pictures come from Microsoft's Fluent Emoji (MIT licence), so every device shows
the same art instead of its own emoji font. Run after adding new pictures:

  git clone --depth 1 --filter=blob:none --sparse https://github.com/microsoft/fluentui-emoji
  (cd fluentui-emoji && git sparse-checkout set --no-cone '/assets/*/metadata.json' '/assets/*/Flat/*.svg' '/assets/*/Default/Flat/*.svg')
  python3 tools/build-pics.py --fluent fluentui-emoji [--style Flat|Color]
"""

import argparse
import glob
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EMOJI = re.compile(
    r"[\U0001F000-\U0001FAFF☀-➿⬀-⯿⌀-⏿][️‍\U0001F000-\U0001FAFF☀-➿⃣]*"
)


def key(e: str) -> str:
    return e.replace("️", "")


def minify(svg: str) -> str:
    svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
    svg = re.sub(r">\s+<", "><", svg)
    svg = re.sub(r"\s{2,}", " ", svg)
    return svg.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fluent", required=True)
    ap.add_argument("--style", default="Flat", choices=["Flat", "Color"])
    args = ap.parse_args()

    glyphs = {}
    for meta in glob.glob(f"{args.fluent}/assets/*/metadata.json"):
        m = json.load(open(meta, encoding="utf8"))
        glyphs[key(m.get("glyph", ""))] = os.path.dirname(meta)

    used = set()
    for f in glob.glob(str(ROOT / "src" / "**" / "*.ts*"), recursive=True):
        if ".test." in f:
            continue
        used |= {key(e) for e in EMOJI.findall(open(f, encoding="utf8").read())}

    out, missing = {}, []
    for e in sorted(used):
        folder = glyphs.get(e)
        files = folder and (glob.glob(f"{folder}/{args.style}/*.svg") or glob.glob(f"{folder}/Default/{args.style}/*.svg"))
        if not files:
            missing.append(e)
            continue
        out[e] = minify(Path(files[0]).read_text(encoding="utf8"))

    dst = ROOT / "src" / "assets" / "pics.json"
    dst.parent.mkdir(exist_ok=True)
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"{len(out)} pictures, {dst.stat().st_size / 1024:.0f} KB; no illustration for: {' '.join(missing) or 'none'}")


if __name__ == "__main__":
    main()
