"""Social cards, 1200x630: a material backdrop under the Home Decor logo."""
import json
from PIL import Image, ImageEnhance

W, H = 1200, 630
OUT = 'public/assets/og'
cats = json.load(open('src/content/categories.json'))['items']
logo = Image.open('public/assets/brand/logo-alabaster-640.png').convert('RGBA')

def cover(path):
    im = Image.open(path).convert('RGB')
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s) + 1, round(im.height * s) + 1), Image.LANCZOS)
    l, t = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((l, t, l + W, t + H))

def strips():
    im = Image.new('RGB', (W, H))
    w = W // len(cats) + 1
    for i, c in enumerate(cats):
        src = 'public/assets/walls/wall-mixed-1200.webp' if c['group'] == 'brick' else f"public{c['texture']}-sm.webp"
        s = Image.open(src).convert('RGB')
        s = s.resize((w, round(s.height * w / s.width))) if s.width < s.height else s.crop((0, 0, s.height // 2, s.height)).resize((w, H))
        im.paste(s.crop((0, 0, w, H)) if s.height >= H else s.resize((w, H)), (i * w, 0))
    return im

def card(bg, name):
    bg = ImageEnhance.Brightness(bg).enhance(0.42)
    tint = Image.new('RGB', (W, H), (14, 26, 22))
    bg = Image.blend(bg, tint, 0.35).convert('RGBA')
    lw = 560
    lg = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
    bg.alpha_composite(lg, ((W - lg.width) // 2, (H - lg.height) // 2))
    bg.convert('RGB').save(f'{OUT}/{name}.jpg', quality=84, optimize=True)

mixed = strips()
for n in ['home', 'collections', 'about', 'contact', 'projects']:
    card(mixed, n)
card(cover('public/assets/walls/wall-mixed-1200.webp'), 'brick-cladding')
card(cover('public/assets/walls/wall-plain-1200.webp'), 'brick-plain')
card(cover('public/assets/walls/wall-rusty-1200.webp'), 'brick-rusty')
for c in cats:
    if c['group'] != 'brick':
        card(cover(f"public{c['texture']}.webp"), c['slug'])
print('ok')
