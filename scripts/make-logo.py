"""Brand logo variants from the original artwork: solid letters, inner details cut out."""
from PIL import Image, ImageFilter
import numpy as np
im = Image.open('assets/source/logo-previous.png').convert('RGBA')
a = np.asarray(im).astype(float) / 255
lum = a[..., :3].mean(-1)
fill = np.clip(a[..., 3] * np.clip((lum - 0.35) / 0.5, 0, 1), 0, 1)  # the white body, not the dark outline
ys, xs = np.where(fill > 0.05)
box = (xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5)
mask = Image.fromarray((fill * 255).astype(np.uint8)).crop(box)
mask = mask.resize((mask.width * 2, mask.height * 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6)).point(lambda v: 0 if v < 70 else min(255, int((v - 70) * 1.6)))
for name, rgb in {'alabaster': (242, 237, 228), 'umber': (43, 33, 27), 'brass': (183, 154, 91)}.items():
    out = Image.new('RGBA', mask.size, rgb + (0,)); out.putalpha(mask)
    out.save(f'public/assets/brand/logo-{name}.webp', 'WEBP', lossless=True)
    out.save(f'public/assets/brand/logo-{name}.png', optimize=True)
print(mask.size)
