# Asset manifest

All images are served from `public/assets/`. No catalogue cover page, logo or third-party name appears in any image or file name.

| Folder | Contents | Source | Action |
| --- | --- | --- | --- |
| `brand/` | Solid-fill logo in alabaster, umber and brass (`logo-*.webp/png`, `scripts/make-logo.py`), ornament mark (`mark-180/512.png`) | Recoloured from the previous Home Decor logo (`assets/source/logo-previous.png`) | Replace with vector artwork when available |
| `bricks/` | One swatch per brick shade and its variants, `brick-{series}-cbk-XX.{avif,webp}`; `atlas-2048/1024` used by the WebGL wall | Swatch photographs from the product sheets, cropped to the brick face | Final |
| `walls/` | Running-bond walls built from the swatches: plain, rusty, mixed; 2400 and 1200 px | Generated, `scripts/make-walls.py` | Final |
| `plates/` | Lifestyle plates: facade with windows, living room, apartments, lounge; 1600 and 800 px | Product sheets (largest source is about 1692 px wide) | Replace with higher-resolution originals if available |
| `photos/` | One photograph per collection plus the room-assembly living room: `{slug}-1600/800.{avif,webp}` (full frame) and `{slug}.{webp,avif}` / `{slug}-sm.webp` (3:4 crops) | Unsplash, Unsplash License (commercial use, no attribution required); list in `assets/source/photos/SOURCES.txt`; sizes made by `scripts/make-photos.py` | Replace with Home Decor's own photography when available |
| `og/` | Social cards, 1200 x 630, one per page | Generated, `scripts/make-og.py` | Regenerate after replacing textures |
