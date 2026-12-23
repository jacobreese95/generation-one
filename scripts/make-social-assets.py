#!/usr/bin/env python3
"""Build the Generation One share image and icon set from existing brand assets.

Inputs (in the repo): img/logo/gen-one-logo-320.png (full logo), fonts/poppins-600.woff2,
fonts/inter-latin-var.woff2. Colours: navy #0D1B40, deep navy #070E28, cyan #1EC4E8.

Outputs:
  img/og-image.png            1200x630 share image (logo with white wordmark + "A Generation Called to Rise.")
  favicon.ico                 16/32/48 px icon mark
  img/icons/apple-touch-icon.png  180x180
  img/icons/icon-192.png, icon-512.png
  img/icons/icon-maskable-512.png (mark inside the maskable safe zone)

Needs Pillow and Playwright with Chromium (npm ci && npx playwright install chromium).
The share image is rendered by headless Chromium from an HTML template so the
self-hosted Poppins/Inter fonts are used. Run from the repo root:
  python3 scripts/make-social-assets.py
Not deployed: scripts/ is listed in .assetsignore.
"""
import base64, io, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
NAVY = (13, 27, 64, 255)
# In img/logo/gen-one-logo-320.png the icon mark ends at x=263 and the wordmark starts at x=301.
WORDMARK_X0 = 282


def b64(p):
    return base64.b64encode((ROOT / p).read_bytes()).decode()


def logo_parts():
    lg = Image.open(ROOT / "img/logo/gen-one-logo-320.png").convert("RGBA")
    # Share image only: the "GENERATION ONE" wordmark is dark blue (about #003288) and reads at
    # about 1.4:1 on the navy background. Paint it white (about 16:1), keeping its alpha so the
    # edges stay smooth. The hexagon "1" icon keeps its brand colours. The source logo file and
    # the icons are not changed.
    wm = lg.copy()
    px = wm.load()
    for x in range(WORDMARK_X0, wm.width):
        for y in range(wm.height):
            px[x, y] = (255, 255, 255, px[x, y][3])
    full = wm.crop(lg.getbbox())
    mark = lg.crop((17, 0, 261, 320))
    mark = mark.crop(mark.getbbox())
    return full, mark


def png_b64(im):
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode()


def share_image(full):
    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Poppins;src:url(data:font/woff2;base64,{b64('fonts/poppins-600.woff2')}) format('woff2');font-weight:600}}
@font-face{{font-family:Inter;src:url(data:font/woff2;base64,{b64('fonts/inter-latin-var.woff2')}) format('woff2');font-weight:100 900}}
html,body{{margin:0;width:1200px;height:630px;overflow:hidden}}
body{{position:relative;background:radial-gradient(900px 520px at 50% 38%, #13275A 0%, #0D1B40 55%, #070E28 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Poppins,sans-serif}}
.glow{{position:absolute;width:760px;height:420px;border-radius:50%;background:radial-gradient(closest-side, rgba(30,196,232,.22), rgba(30,196,232,0) 70%);top:40px;left:220px}}
img{{position:relative;width:760px;height:auto}}
.rule{{position:relative;width:120px;height:4px;border-radius:2px;background:#1EC4E8;margin:44px 0 26px}}
.tag{{position:relative;color:#F4F6FA;font-weight:600;font-size:54px;letter-spacing:-.5px}}
.tag em{{font-style:italic;color:#1EC4E8}}
.sub{{position:relative;margin-top:18px;font-family:Inter,sans-serif;font-weight:500;font-size:24px;letter-spacing:3px;text-transform:uppercase;color:rgba(244,246,250,.72)}}
</style></head><body><div class="glow"></div>
<img src="data:image/png;base64,{png_b64(full)}" alt="">
<div class="rule"></div>
<div class="tag">A Generation <em>Called to Rise.</em></div>
<div class="sub">Young Adult Ministry &middot; Temple Baptist Church &middot; Wichita, KS</div>
</body></html>"""
    tmp = ROOT / "scripts/.og-template.html"
    tmp.write_text(html)
    out = ROOT / "img/og-image.png"
    js = f"""
const {{ chromium }} = require({str(ROOT / 'node_modules/@playwright/test')!r});
(async () => {{
  const b = await chromium.launch();
  const p = await b.newPage({{ viewport: {{ width: 1200, height: 630 }}, deviceScaleFactor: 1 }});
  await p.goto('file://{tmp}');
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({{ path: {str(out)!r} }});
  await b.close();
}})();
"""
    subprocess.run(["node", "-e", js], check=True, cwd=ROOT)
    tmp.unlink()
    # Flat brand colours compress well as a palette PNG.
    im = Image.open(out).convert("RGB")
    im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(out, "PNG", optimize=True)
    return out


def icon(mark, size, pad_ratio, bg=NAVY):
    canvas = Image.new("RGBA", (size, size), bg)
    box = int(size * (1 - 2 * pad_ratio))
    scale = min(box / mark.width, box / mark.height)
    m = mark.resize((round(mark.width * scale), round(mark.height * scale)), Image.LANCZOS)
    canvas.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2))
    return canvas


def main():
    full, mark = logo_parts()
    out = share_image(full)
    icons = ROOT / "img/icons"
    icons.mkdir(exist_ok=True)
    icon(mark, 180, 0.12).convert("RGB").save(icons / "apple-touch-icon.png", optimize=True)
    icon(mark, 192, 0.12).save(icons / "icon-192.png", optimize=True)
    icon(mark, 512, 0.12).save(icons / "icon-512.png", optimize=True)
    icon(mark, 512, 0.22).save(icons / "icon-maskable-512.png", optimize=True)
    ico = icon(mark, 48, 0.04)
    ico.save(ROOT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    for p in [out, ROOT / "favicon.ico", *sorted(icons.iterdir())]:
        im = Image.open(p)
        print(p.relative_to(ROOT), im.size, getattr(im, "ico", None) and sorted(im.ico.sizes()), p.stat().st_size, "B")


if __name__ == "__main__":
    sys.exit(main())
