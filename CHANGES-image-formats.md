# fix/image-formats

Based on main a9b01ac.

- Added lossless WebP copies of the six logo PNGs in img/logo/ (header logo and the three ministry bar logos, 1x and 2x). Decoded pixels are identical to the PNGs.
- index.html and js/ministry-bar.js wrap each logo <img> in <picture> with a <source type="image/webp">; the PNG stays as the fallback. The existing 1x/2x srcset is kept.
- scripts/make-image-variants.py regenerates the WebP files and checks they are pixel-identical.
- Not changed: video poster and testimonial photos (already WebP via picture), og-image.png and icons (PNG for crawlers), CSS, _headers.
