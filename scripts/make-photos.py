"""Site sizes of the product photographs in assets/source/photos (see SOURCES.txt)."""
import glob, os
from PIL import Image
SRC, OUT = 'assets/source/photos', 'public/assets/photos'
os.makedirs(OUT, exist_ok=True)
def cover(im, w, h, fx=0.5, fy=0.5):
    s = max(w / im.width, h / im.height)
    im = im.resize((max(w, round(im.width * s)), max(h, round(im.height * s))), Image.LANCZOS)
    l, t = round((im.width - w) * fx), round((im.height - h) * fy)
    return im.crop((l, t, l + w, t + h))
FOCUS = {'fluted-wall-panels': (0.7, 0.5), 'wall-to-wall-carpets': (0.5, 0.7), 'wooden-deck-flooring': (0.55, 0.6)}
for f in sorted(glob.glob(f'{SRC}/*.jpg')):
    slug = os.path.basename(f)[:-4]
    im = Image.open(f).convert('RGB')
    for w in (1600, 800):
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(f'{OUT}/{slug}-{w}.webp', quality=80, method=6)
        r.save(f'{OUT}/{slug}-{w}.avif', quality=58)
    fx, fy = FOCUS.get(slug, (0.5, 0.5))
    cover(im, 960, 1280, fx, fy).save(f'{OUT}/{slug}.webp', quality=80, method=6)
    cover(im, 960, 1280, fx, fy).save(f'{OUT}/{slug}.avif', quality=58)
    cover(im, 480, 640, fx, fy).save(f'{OUT}/{slug}-sm.webp', quality=78, method=6)
    print(slug, im.size)
