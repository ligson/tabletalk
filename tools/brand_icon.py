#!/usr/bin/env python3
"""Render the tabletalk brand mark into platform icon formats."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tabletalk-app" / "assets" / "brand"
OUT.mkdir(parents=True, exist_ok=True)


def render(size: int) -> Image.Image:
    scale = 4
    n = size * scale
    image = Image.new("RGBA", (n, n), (8, 38, 34, 0))
    draw = ImageDraw.Draw(image)

    def box(values):
        return tuple(int(v * scale) for v in values)

    draw.rounded_rectangle(box((28, 28, 996, 996)), radius=224 * scale,
                           fill="#123f38", outline="#d9a74f", width=8 * scale)
    draw.rounded_rectangle(box((164, 150, 860, 846)), radius=44 * scale,
                           fill="#d9a74f", outline="#ffe4a4", width=7 * scale)
    draw.rounded_rectangle(box((204, 190, 820, 806)), radius=12 * scale,
                           fill="#d8a35a", outline="#7b4c20", width=12 * scale)
    for i in range(1, 5):
        x = 204 + i * 122
        y = 190 + i * 122
        draw.line(box((x, 190, x, 806)), fill="#71461e", width=10 * scale)
        draw.line(box((204, y, 820, y)), fill="#71461e", width=10 * scale)

    def stone(cx, cy, colors, edge):
        radius = 112
        for step in range(radius, 0, -2):
            t = 1 - step / radius
            color = tuple(int(colors[0][i] * (1 - t) + colors[1][i] * t) for i in range(3))
            draw.ellipse(box((cx - step, cy - step, cx + step, cy + step)), fill=color + (255,))
        draw.ellipse(box((cx - radius, cy - radius, cx + radius, cy + radius)), outline=edge, width=14 * scale)
        draw.ellipse(box((cx - 82, cy - 86, cx - 34, cy - 38)), fill=(255, 255, 255, 72))

    stone(448, 434, ((5, 11, 11), (102, 120, 115)), "#07100f")
    stone(570, 556, ((167, 120, 60), (255, 253, 241)), "#835323")
    for x, alpha in ((278, 230), (326, 140), (374, 75)):
        draw.ellipse(box((x - 15, 869, x + 15, 899)), fill=(255, 228, 164, alpha))
    return image.resize((size, size), Image.Resampling.LANCZOS)


icon = render(1024)
icon.save(OUT / "tabletalk-icon-1024.png", optimize=True)
for size in (512, 256, 128, 64, 32, 16):
    render(size).save(OUT / f"tabletalk-icon-{size}.png", optimize=True)
icon.save(OUT / "tabletalk-icon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
