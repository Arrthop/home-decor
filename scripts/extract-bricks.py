"""Extract brick swatches and clean lifestyle plates from the two catalogue PDFs.

Usage:
  PYTHONPATH=<site-packages with pymupdf, numpy, pillow> \
  python3 scripts/extract-bricks.py <plain.pdf> <rusty.pdf>

Writes:
  assets/source/bricks/*.webp      high-quality masters (not deployed)
  assets/source/plates/*.webp      lifestyle masters (not deployed)
  public/assets/bricks/*.{avif,webp}  tile-size swatches for the site
  public/assets/bricks/atlas-{2048,1024}.webp  shader atlas, 2 cols x 8 rows
  public/assets/plates/*-{1600,800}.{avif,webp}
  src/content/shades.json          shade data (code, series, size, hex, textures)

Images are mapped to shade codes by their position on the swatch spread.
Cover-page photos are skipped on purpose; logos in the catalogue are vector
overlays, so the raster images used here contain none.
"""
import io
import json
import sys
from pathlib import Path

import fitz
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC_B = ROOT / "assets/source/bricks"
SRC_P = ROOT / "assets/source/plates"
PUB_B = ROOT / "public/assets/bricks"
PUB_P = ROOT / "public/assets/plates"

# Swatch spread: columns are x-ranges in PDF points, rows are y-ranges.
# Each entry: (series, code, column x0, list of row y0 values)
LAYOUT = {
    "plain": [
        ("12", 48, [48, 235]),
        ("11", 48, [422]),
        ("03", 48, [609]),
        ("04", 799, [48]),
        ("05", 799, [235]),
        ("06", 799, [422]),
        ("07", 799, [609]),
        ("08", 1565, [48]),
        ("09", 1565, [235]),
        ("10", 1565, [422]),
        ("01", 1565, [609]),
    ],
    "rusty": [
        ("21", 48, [48, 235, 422, 609]),
        ("18", 799, [48, 235]),
        ("19", 799, [422, 609]),
        ("20", 1565, [48, 235]),
        ("22", 1565, [422, 609]),
    ],
}

# Lifestyle images on the first spread, keyed by bbox x0/y0. The cover image
# (x0 = 1471) is excluded.
PLATES = {
    "plain": {(760, 43): "facade-windows", (760, 394): "living-room", (34, 112): "apartments"},
    "rusty": {(757, 43): "facade-windows", (757, 394): "lounge", (34, 112): "apartments"},
}

# Descriptive names. Not from the catalogue: editable labels only.
NAMES = {
    "01": "Fired red", "03": "Chalk", "04": "Cocoa", "05": "Sand dune", "06": "Ash grey",
    "07": "Pale stone", "08": "Cream", "09": "Ivory", "10": "Khaki", "11": "Honey",
    "12": "Terracotta", "18": "Ochre speckle", "19": "Weathered taupe", "20": "Smoked blush",
    "21": "Rust", "22": "Charcoal",
}


def pix_to_image(doc, xref):
    pix = fitz.Pixmap(doc, xref)
    if pix.n - pix.alpha > 3:
        pix = fitz.Pixmap(fitz.csRGB, pix)
    return Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")


def save_web(im, stem, out, sizes=None, q=72):
    sizes = sizes or [im.width]
    for w in sizes:
        r = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        suffix = "" if len(sizes) == 1 else f"-{w}"
        r.save(out / f"{stem}{suffix}.avif", "AVIF", quality=q - 12)
        r.save(out / f"{stem}{suffix}.webp", "WEBP", quality=q, method=6)


def mean_hex(im):
    a = np.asarray(im.resize((64, 16))).reshape(-1, 3).astype(float)
    lum = a @ [0.299, 0.587, 0.114]
    keep = a[(lum > np.percentile(lum, 20)) & (lum < np.percentile(lum, 90))]  # drop pits and glare
    r, g, b = keep.mean(0).round().astype(int)
    return f"#{r:02X}{g:02X}{b:02X}"


def main(plain_pdf, rusty_pdf):
    for d in (SRC_B, SRC_P, PUB_B, PUB_P):
        d.mkdir(parents=True, exist_ok=True)
    shades = []
    masters = {}
    for series, path in (("plain", plain_pdf), ("rusty", rusty_pdf)):
        doc = fitz.open(path)
        spread = doc[1]
        found = {(round(i["bbox"][0]), round(i["bbox"][1])): (i["xref"], i["bbox"]) for i in spread.get_image_info(xrefs=True)}
        for code, x0, rows in LAYOUT[series]:
            files = []
            pieces = [v for (x, y), v in found.items() if y in rows and x0 <= x < x0 + 560]
            # The catalogue reuses some photos in two slots; keep each once.
            pieces = list({xref: (xref, bbox) for xref, bbox in pieces}.values())
            pieces.sort(key=lambda v: (round(v[1][1]), round(v[1][0])))
            # Full-width swatches first, they make the better master.
            pieces.sort(key=lambda v: -(v[1][2] - v[1][0]))
            for n, (xref, _) in enumerate(pieces):
                im = pix_to_image(doc, xref)
                stem = f"brick-{series}-cbk-{code}" + ("" if n == 0 else f"-{'abcdefg'[n]}")
                im.save(SRC_B / f"{stem}.webp", "WEBP", quality=92, method=6)
                save_web(im, stem, PUB_B, [min(im.width, 900)])
                files.append(stem)
                if n == 0:
                    masters[code] = im
            shades.append({
                "code": f"CBK {code}",
                "id": f"cbk-{code}",
                "series": series,
                "name": NAMES[code],
                "size": "230 x 60 mm",
                "thicknessMm": 4,
                "hex": mean_hex(masters[code]),
                "texture": f"/assets/bricks/{files[0]}",
                "variants": [f"/assets/bricks/{f}" for f in files[1:]],
            })
        cover = doc[0]
        for info in cover.get_image_info(xrefs=True):
            key = (round(info["bbox"][0]), round(info["bbox"][1]))
            name = PLATES[series].get(key)
            if not name or not info["xref"]:
                continue
            im = pix_to_image(doc, info["xref"])
            stem = f"plate-{series}-{name}"
            im.save(SRC_P / f"{stem}.webp", "WEBP", quality=90, method=6)
            save_web(im, stem, PUB_P, [1600, 800], q=70)

    order = ["01", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "18", "19", "20", "21", "22"]
    shades.sort(key=lambda s: order.index(s["code"][4:]))
    for i, s in enumerate(shades):
        s["atlasIndex"] = i

    # Shader atlas: 2 columns x 8 rows, each cell a 4:1 crop of the master.
    for size in (2048, 1024):
        cw, ch = size // 2, size // 8
        atlas = Image.new("RGB", (size, size))
        for i, code in enumerate(order):
            m = masters[code]
            target = cw / ch
            w = min(m.width, round(m.height * target))
            h = round(w / target)
            crop = m.crop(((m.width - w) // 2, (m.height - h) // 2, (m.width + w) // 2, (m.height + h) // 2))
            atlas.paste(crop.resize((cw, ch), Image.LANCZOS), ((i % 2) * cw, (i // 2) * ch))
        atlas.save(PUB_B / f"atlas-{size}.webp", "WEBP", quality=82, method=6)

    (ROOT / "src/content/shades.json").write_text(json.dumps(shades, indent=2) + "\n")
    print(f"{len(shades)} shades, {sum(1 + len(s['variants']) for s in shades)} swatch images")


if __name__ == "__main__":
    main(*sys.argv[1:3])
