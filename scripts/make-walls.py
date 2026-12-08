"""Compose running-bond brick walls from the real swatch masters.

Used as the hero's first paint and no-WebGL fallback, the room-assembly brick
layer and the background of generated OG images.

Usage: PYTHONPATH=<numpy + pillow> python3 scripts/make-walls.py
Needs assets/source/bricks/ (run extract-bricks.py first).
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/source/bricks"
OUT = ROOT / "public/assets/walls"

PLAIN = ["01", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]
RUSTY = ["18", "19", "20", "21", "22"]
SETS = {
    "plain": [("plain", c) for c in ["01", "12", "04", "11", "01", "12"]],
    "rusty": [("rusty", c) for c in RUSTY],
    "mixed": [("plain", "01"), ("plain", "12"), ("rusty", "21"), ("plain", "04")],
}


def build(name, w=2400, h=1500, brick_px=230 * 0.8, seed=7):
    rng = np.random.default_rng(seed)
    scale = brick_px / 230
    bw, bh, joint = round(230 * scale), round(60 * scale), max(2, round(10 * scale))
    masters = {k: Image.open(SRC / f"brick-{k[0]}-cbk-{k[1]}.webp").convert("RGB") for k in set(SETS[name])}
    wall = Image.new("RGB", (w, h), (176, 168, 156))
    # Mortar with a little grit.
    grit = (rng.random((h, w)) * 24 - 12).astype(np.int16)
    base = np.asarray(wall).astype(np.int16) + grit[..., None]
    wall = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
    shadow = Image.new("L", (w, h), 0)
    sd = ImageDraw.Draw(shadow)
    row = 0
    for y in range(-bh, h, bh + joint):
        offset = (row % 2) * (bw + joint) // 2
        for x in range(-bw - offset, w, bw + joint):
            key = SETS[name][rng.integers(len(SETS[name]))]
            m = masters[key]
            cw = int(m.width * rng.uniform(0.45, 0.7))
            ch = round(cw * bh / bw)
            ch = min(ch, m.height)
            cw = round(ch * bw / bh)
            x0 = rng.integers(0, max(1, m.width - cw))
            y0 = rng.integers(0, max(1, m.height - ch))
            tile = m.crop((x0, y0, x0 + cw, y0 + ch)).resize((bw, bh), Image.LANCZOS)
            if rng.random() < 0.5:
                tile = tile.transpose(Image.FLIP_LEFT_RIGHT)
            tone = rng.uniform(0.9, 1.08)
            tile = Image.fromarray(np.clip(np.asarray(tile) * tone, 0, 255).astype(np.uint8))
            wall.paste(tile, (x, y))
            # Recessed joint: shadow under and right of each brick (light from top-left).
            sd.rectangle((x + 2, y + bh, x + bw + 2, y + bh + joint // 2 + 1), fill=120)
            sd.rectangle((x + bw, y + 2, x + bw + joint // 2 + 1, y + bh + 2), fill=90)
        row += 1
    shadow = shadow.filter(ImageFilter.GaussianBlur(1.2))
    arr = np.asarray(wall).astype(float) * (1 - np.asarray(shadow)[..., None] / 400)
    wall = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    return wall


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name in SETS:
        wall = build(name)
        for width in (2400, 1200):
            im = wall if width == 2400 else wall.resize((1200, 750), Image.LANCZOS)
            im.save(OUT / f"wall-{name}-{width}.avif", "AVIF", quality=55)
            im.save(OUT / f"wall-{name}-{width}.webp", "WEBP", quality=70, method=6)
        wall.save(ROOT / f"assets/source/wall-{name}.webp", "WEBP", quality=88)
        print("wall", name)
