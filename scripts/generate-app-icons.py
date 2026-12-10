#!/usr/bin/env python3
"""Generate favicon, PWA, and Apple touch icons from assets/app-icon-source.jpg.

Crops the outer black margin from the 1408×1408 source so browser tab icons
match the visible size of typical favicons. Run from the repo root:

    python3 scripts/generate-app-icons.py
"""

from __future__ import annotations

import struct
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "app-icon-source.jpg"
ICONS = ROOT / "public" / "icons"
APP = ROOT / "app"

# Bright content bbox (gray border + white mark); excludes outer black margin.
ART_BBOX = (115, 108, 1292, 1284)


def crop_art(im: Image.Image) -> Image.Image:
    return im.crop(ART_BBOX)


def resize_square(im: Image.Image, size: int) -> Image.Image:
    return im.resize((size, size), Image.Resampling.LANCZOS)


def favicon_crop(im: Image.Image, scale: float = 1.04) -> Image.Image:
    """Slight center zoom so the mark fills 16–48px slots more like peer sites."""
    w, h = im.size
    nw, nh = int(w / scale), int(h / scale)
    left = (w - nw) // 2
    top = (h - nh) // 2
    return im.crop((left, top, left + nw, top + nh))


def maskable_icon(im: Image.Image, size: int, pad_ratio: float = 0.12) -> Image.Image:
    """Android maskable safe zone: artwork ~76% centered on black."""
    inner = int(size * (1 - 2 * pad_ratio))
    scaled = resize_square(im, inner)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 255))
    offset = (size - inner) // 2
    canvas.paste(scaled, (offset, offset))
    return canvas


def light_variant(im: Image.Image) -> Image.Image:
    """Invert for light browser chrome: dark strokes on white, no frame ring."""
    rgba = im.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            lum = (int(r) + int(g) + int(b)) / 3
            # White strokes (and anti-alias down to ~151) → near-black.
            # Gray border, black fill, and border halos stay below 145 → white.
            if lum >= 145:
                px[x, y] = (24, 24, 24, a)
            else:
                px[x, y] = (255, 255, 255, a)
    return rgba


def snap_light_icon(im: Image.Image) -> Image.Image:
    """Drop resampling halos on light icons (binary dark on white only)."""
    rgba = im.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            lum = (int(r) + int(g) + int(b)) / 3
            if lum >= 128:
                px[x, y] = (255, 255, 255, a)
            else:
                px[x, y] = (24, 24, 24, a)
    return rgba


def write_png(path: Path, im: Image.Image) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, format="PNG", optimize=True)


def write_ico_simple(path: Path, images: list[tuple[int, Image.Image]]) -> None:
    import io

    png_parts: list[bytes] = []
    directory = bytearray()
    offset = 6 + 16 * len(images)
    for size, im in images:
        buf = io.BytesIO()
        im.save(buf, format="PNG")
        png = buf.getvalue()
        png_parts.append(png)
        directory.extend(
            struct.pack(
                "<BBBBHHII",
                size if size < 256 else 0,
                size if size < 256 else 0,
                0,
                0,
                1,
                32,
                len(png),
                offset,
            )
        )
        offset += len(png)
    path.write_bytes(struct.pack("<HHH", 0, 1, len(images)) + bytes(directory) + b"".join(png_parts))


def write_favicon_svg(path: Path) -> None:
    path.write_text(
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Budget Brain">
  <style>
    .frame { fill: #000000 }
    .border { fill: none; stroke: #434445; stroke-width: 1.1 }
    .brain { fill: none; stroke: #ffffff; stroke-width: 1.35; stroke-linecap: round; stroke-linejoin: round }
    .fold { opacity: .55 }
    .bolt { fill: #ffffff }
    @media (prefers-color-scheme: light) {
      .frame { fill: #ffffff }
      .border { stroke: none }
      .brain { stroke: #141414 }
      .bolt { fill: #141414 }
    }
  </style>
  <rect class="frame" x="1" y="1" width="30" height="30" rx="6.5" />
  <rect class="border" x="1.5" y="1.5" width="29" height="29" rx="6" />
  <g class="brain">
    <path d="M13.1 6.2a2.9 2.9 0 0 0-4.7 1.8 2.8 2.8 0 0 0-2.6 3 2.8 2.8 0 0 0-1 4.5 2.9 2.9 0 0 0 1.4 4.1 2.9 2.9 0 0 0 3 3.1 2.9 2.9 0 0 0 3.9 1.3" />
    <path d="M18.9 6.2a2.9 2.9 0 0 1 4.7 1.8 2.8 2.8 0 0 1 2.6 3 2.8 2.8 0 0 1 1 4.5 2.9 2.9 0 0 1-1.4 4.1 2.9 2.9 0 0 1-3 3.1 2.9 2.9 0 0 1-3.9 1.3" />
    <path class="fold" d="M9 10.5a1.8 1.8 0 0 0 2 1.6M9.2 17.6a1.8 1.8 0 0 1 2 1.4" />
    <path class="fold" d="M23 10.5a1.8 1.8 0 0 1-2 1.6M22.8 17.6a1.8 1.8 0 0 0-2 1.4" />
  </g>
  <path class="bolt" d="M17.1 5.1 12.4 15.5h3.1l-1 9.8L20.6 14.9h-3.2l-.3-9.8Z" />
</svg>
""",
        encoding="utf-8",
    )


def main() -> None:
    if not SOURCE.is_file():
        raise SystemExit(f"Missing source image: {SOURCE}")

    im = Image.open(SOURCE).convert("RGBA")
    art = crop_art(im)
    tab = favicon_crop(art)
    light_art = light_variant(art)
    light_tab = favicon_crop(light_art)

    outputs = {
        ICONS / "apple-touch-icon.png": resize_square(art, 180),
        ICONS / "icon-192.png": resize_square(art, 192),
        ICONS / "icon-512.png": resize_square(art, 512),
        ICONS / "icon-512-maskable.png": maskable_icon(art, 512),
        ICONS / "favicon-16x16.png": resize_square(tab, 16),
        ICONS / "favicon-32x32.png": resize_square(tab, 32),
        ICONS / "favicon-48x48.png": resize_square(tab, 48),
        # Nearest keeps light assets binary (no gray ring from downscale).
        ICONS / "favicon-light-32x32.png": snap_light_icon(
            light_tab.resize((32, 32), Image.Resampling.LANCZOS)
        ),
        ICONS / "budget-brain-favicon.png": resize_square(tab, 32),
        ICONS / "budget-brain-logo.png": resize_square(art, 1024),
        ICONS / "budget-brain-pwa-logo.png": resize_square(art, 1024),
    }
    for path, img in outputs.items():
        write_png(path, img)

    write_ico_simple(
        APP / "favicon.ico",
        [(16, resize_square(tab, 16)), (32, resize_square(tab, 32)), (48, resize_square(tab, 48))],
    )
    write_ico_simple(
        ICONS / "favicon.ico",
        [
            (16, outputs[ICONS / "favicon-16x16.png"]),
            (32, outputs[ICONS / "favicon-32x32.png"]),
            (48, outputs[ICONS / "favicon-48x48.png"]),
        ],
    )

    write_favicon_svg(ICONS / "favicon.svg")
    write_png(
        ICONS / "icon-light-192.png",
        snap_light_icon(resize_square(light_art, 192)),
    )

    app_icon_svg = APP / "icon.svg"
    app_icon_svg.write_text((ICONS / "favicon.svg").read_text(encoding="utf-8"), encoding="utf-8")
    write_png(APP / "apple-icon.png", outputs[ICONS / "apple-touch-icon.png"])

    # Remove misnamed legacy file (PNG saved as .ico)
    legacy = APP / "budget-brain-icon.ico"
    if legacy.is_file():
        legacy.unlink()

    print(f"Wrote icons under {ICONS} and {APP / 'favicon.ico'}")


if __name__ == "__main__":
    main()