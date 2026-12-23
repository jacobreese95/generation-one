#!/usr/bin/env python3
"""Make lossless WebP copies of the logo PNGs the page loads.

Each <name>.png in img/logo/ gets <name>.webp, encoded with lossless WebP (method 6),
so the decoded pixels are identical to the PNG. index.html and js/ministry-bar.js offer
the WebP through <picture><source type="image/webp"> and keep the PNG as the fallback.

Not converted here: img/og-image.png and img/icons/* (crawlers and platforms expect PNG),
the video poster and testimonial photos (already WebP through <picture>).

Needs Pillow with WebP support. Run from the repo root:
  python3 scripts/make-image-variants.py
Not deployed: scripts/ is listed in .assetsignore.
"""
import os
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LOGOS = [
    "img/logo/gen-one-logo-160.png",
    "img/logo/gen-one-logo-320.png",
    "img/logo/tbc-wordmark-160.png",
    "img/logo/tbc-wordmark-320.png",
    "img/logo/tba-eagle-256.png",
    "img/logo/tba-eagle-512.png",
]

for rel in LOGOS:
    src = ROOT / rel
    dst = src.with_suffix(".webp")
    im = Image.open(src).convert("RGBA")
    im.save(dst, "WEBP", lossless=True, quality=100, method=6, exact=True)
    back = Image.open(dst).convert("RGBA")
    assert back.size == im.size and back.tobytes() == im.tobytes(), f"{dst} is not identical to {src}"
    print(f"{rel} {os.path.getsize(src)} B -> {dst.relative_to(ROOT)} {os.path.getsize(dst)} B (pixels identical)")
