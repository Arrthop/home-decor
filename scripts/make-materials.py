"""Generate procedural material specimens for categories that have no photography yet.

These are stand-ins with the right grain, weave or profile so the library feels
complete. Replace any of them with a photograph of the same name (see
docs/ASSET-MANIFEST.md). Output: public/assets/materials/<slug>.{avif,webp}
at 960 x 1280 (portrait card and plate crop).

Usage: PYTHONPATH=<numpy + pillow> python3 scripts/make-materials.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public/assets/materials"
W, H = 960, 1280
rng = np.random.default_rng(2011)


def noise(w, h, scale, octaves=4, seed=None):
    g = np.random.default_rng(seed)
    total = np.zeros((h, w))
    amp, norm = 1.0, 0.0
    for o in range(octaves):
        sx, sy = max(2, int(w / scale * 2**o)), max(2, int(h / scale * 2**o))
        small = Image.fromarray((g.random((sy, sx)) * 255).astype(np.uint8))
        total += amp * np.asarray(small.resize((w, h), Image.BICUBIC), float) / 255
        norm += amp
        amp *= 0.5
    return total / norm


def tint(field, dark, light):
    f = np.clip(field, 0, 1)[..., None]
    return np.array(dark) * (1 - f) + np.array(light) * f


def shade_lit(rgb, height, strength=1.6, angle=(-0.6, -0.5)):
    gy, gx = np.gradient(height)
    lit = 1 + strength * (gx * angle[0] + gy * angle[1]) * 40
    return rgb * np.clip(lit, 0.55, 1.45)[..., None]


def wood(w, h, base, plank_w=None, vertical=True, gap=0, seed=0):
    """Long-grain planks. vertical=True runs boards top to bottom."""
    W_, H_ = (w, h) if vertical else (h, w)
    y, x = np.mgrid[0:H_, 0:W_]
    pw = plank_w or W_ // 4
    idx = x // pw
    out = np.zeros((H_, W_, 3))
    hgt = np.zeros((H_, W_))
    for i in range(idx.max() + 1):
        m = idx == i
        g = np.random.default_rng(seed + i)
        # Grain: noise stretched hard along the board, so it reads as fibre.
        fine = np.asarray(Image.fromarray((g.random((6, W_ // 2)) * 255).astype(np.uint8)).resize((W_, H_), Image.BICUBIC), float) / 255
        coarse = np.asarray(Image.fromarray((g.random((3, W_ // 14)) * 255).astype(np.uint8)).resize((W_, H_), Image.BICUBIC), float) / 255
        warp = noise(W_, H_, 500, 2, seed + 50 + i) * 18
        figure = np.sin((x + warp) * 0.05 + coarse * 9) * 0.5 + 0.5
        rings = figure ** 6
        ln = fine
        f = 0.35 * fine + 0.35 * coarse + 0.3 * (1 - rings)
        tone = 0.85 + 0.25 * np.random.default_rng(seed + i).random()
        col = tint(f, np.array(base[0]) * tone, np.array(base[1]) * tone)
        out[m] = col[m]
        hgt[m] = (rings * 0.02)[m]
        # Plank end joints, staggered.
        jy = int((np.random.default_rng(seed + 7 * i).random() * 0.8 + 0.1) * H_)
        seam = (np.abs(y - jy) < 2) & m
        out[seam] *= 0.55
    edges = (x % pw < max(gap, 2))
    out[edges] *= 0.35 if gap else 0.6
    if not vertical:
        out, hgt = out.transpose(1, 0, 2), hgt.T
    return shade_lit(out, hgt)


def make(slug):
    y, x = np.mgrid[0:H, 0:W]
    n = noise(W, H, 40, 4, hash(slug) % 1000)
    if slug == "wooden-flooring":
        img = wood(W, H, ((92, 58, 34), (176, 128, 84)), W // 5, seed=1)
    elif slug == "fluted-wall-panels":
        p = 48
        prof = np.cos((x % p) / p * 2 * np.pi) * 0.5 + 0.5
        base = tint(0.6 + 0.25 * n, (64, 50, 38), (150, 118, 86))
        img = base * (0.62 + 0.5 * prof[..., None])
    elif slug == "curtains-and-sheers":
        folds = np.sin(x / 70 + noise(W, H, 400, 2, 3) * 3) * 0.5 + 0.5
        sheer = noise(W, H, 3, 2, 4) * 0.06
        img = tint(0.35 + 0.55 * folds + sheer, (170, 160, 146), (240, 234, 222))
    elif slug == "upholstery-fabric":
        warp = (np.sin(x * 1.1) * 0.5 + 0.5)
        weft = (np.sin(y * 1.1) * 0.5 + 0.5)
        weave = np.where(((x // 3) + (y // 3)) % 2 == 0, warp, weft)
        img = tint(0.4 * weave + 0.45 * n + 0.1, (46, 62, 58), (120, 136, 120))
    elif slug == "italian-mattress":
        cx, cy = (x % 160) - 80, (y % 160) - 80
        quilt = np.clip(1 - (np.abs(cx) + np.abs(cy)) / 95, 0, 1) ** 0.6
        stitch = ((np.abs(np.abs(cx) + np.abs(cy) - 80) < 1.5) & ((x + y) % 10 < 6))
        img = tint(0.55 + 0.4 * quilt + 0.05 * n, (196, 190, 180), (246, 243, 236))
        img[stitch] *= 0.82
    elif slug == "wallpapers":
        motif = np.sin(x / 34) * np.sin(y / 34) + np.sin((x + y) / 48) * 0.5
        lines = (np.abs(motif) < 0.06)
        img = tint(0.75 + 0.15 * n, (168, 158, 132), (222, 212, 186))
        img[lines] = img[lines] * 0.78 + np.array([150, 120, 70]) * 0.22
    elif slug == "blinds":
        slat = 64
        prof = np.sin((y % slat) / slat * np.pi)
        gapm = (y % slat) > slat - 4
        img = tint(0.4 + 0.5 * prof + 0.1 * n, (150, 140, 120), (232, 224, 206))
        img[gapm] *= 0.4
    elif slug == "wall-to-wall-carpets":
        loops = noise(W, H, 2.2, 2, 8)
        img = tint(0.45 * loops + 0.4 * noise(W, H, 200, 3, 9) + 0.1, (60, 52, 50), (150, 132, 120))
    elif slug == "wooden-cladding":
        img = wood(W, H, ((70, 48, 32), (150, 104, 66)), W // 7, seed=11, gap=6)
    elif slug == "wooden-deck-flooring":
        img = wood(W, H, ((88, 62, 44), (160, 120, 86)), H // 9, vertical=False, gap=10, seed=21)
    elif slug == "wooden-louvers":
        p = 90
        prof = ((x % p) / p)
        body = (x % p) < p * 0.62
        img = np.full((H, W, 3), 22.0)
        wood_t = wood(W, H, ((96, 66, 40), (170, 124, 80)), W, seed=31)
        img[body] = (wood_t * (0.7 + 0.5 * prof[..., None]))[body]
    elif slug == "stair-treads-and-risers":
        step = 320
        tread = (y % step) < step * 0.42
        nose = np.abs((y % step) - step * 0.42) < 6
        w_ = wood(W, H, ((84, 54, 32), (168, 120, 78)), W // 3, vertical=False, seed=41)
        img = w_ * np.where(tread, 1.08, 0.72)[..., None]
        img[nose] *= 1.35
    elif slug == "gym-flooring":
        flecks = (noise(W, H, 1.6, 1, 51) > 0.86)
        img = tint(0.15 + 0.15 * n, (22, 24, 24), (64, 66, 64))
        img[flecks] = np.array([150, 140, 120]) * (0.7 + 0.3 * rng.random((flecks.sum(), 1)))
    elif slug == "sports-flooring":
        img = wood(W, H, ((150, 104, 60), (214, 170, 112)), W // 9, seed=61)
        line = (np.abs(y - H * 0.62) < 7)
        img[line] = img[line] * 0.3 + np.array([242, 237, 228]) * 0.7
    elif slug == "spc-flooring":
        veins = np.abs(np.sin((x * 0.6 + y + noise(W, H, 260, 3, 71) * 400) / 60)) ** 18
        img = tint(0.75 + 0.15 * n - 0.35 * veins, (120, 116, 108), (214, 208, 196))
        grout = (x % (W // 2) < 2) | (y % (H // 3) < 2)
        img[grout] *= 0.7
    else:
        raise SystemExit(f"no recipe for {slug}")
    img = np.clip(img + (rng.random((H, W, 1)) - 0.5) * 6, 0, 255).astype(np.uint8)
    im = Image.fromarray(img).filter(ImageFilter.GaussianBlur(0.35))
    im.save(OUT / f"{slug}.avif", "AVIF", quality=58)
    im.save(OUT / f"{slug}.webp", "WEBP", quality=74, method=6)
    im.resize((W // 2, H // 2), Image.LANCZOS).save(OUT / f"{slug}-sm.webp", "WEBP", quality=72, method=6)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    slugs = [
        "wooden-flooring", "fluted-wall-panels", "curtains-and-sheers", "upholstery-fabric",
        "italian-mattress", "wallpapers", "blinds", "wall-to-wall-carpets", "wooden-cladding",
        "wooden-deck-flooring", "wooden-louvers", "stair-treads-and-risers", "gym-flooring",
        "sports-flooring", "spc-flooring",
    ]
    for s in slugs:
        make(s)
        print("made", s)
