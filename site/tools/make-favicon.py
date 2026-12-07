# Иконка сайта v2: голова персонажа из source/footer-sit.webp на белом круге.
# python3 tools/make-favicon.py → images/favicon.png (256) и images/apple-touch-icon.png (180)
from PIL import Image, ImageDraw

SRC = 'source/footer-sit.webp'
HEAD = (543, 118, 898, 473)  # квадрат по голове с кудрями, без шеи

src = Image.open(SRC).convert('RGBA')
head = src.crop(HEAD)

def icon(size, circle=True):
    s = size * 4  # рисуем крупнее и уменьшаем — ровный край круга
    canvas = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    bg = Image.new('RGBA', (s, s), (255, 255, 255, 255))
    mask = Image.new('L', (s, s), 0)
    d = ImageDraw.Draw(mask)
    if circle:
        d.ellipse((0, 0, s - 1, s - 1), fill=255)
    else:
        d.rectangle((0, 0, s, s), fill=255)
    canvas.paste(bg, (0, 0), mask)
    h = head.resize((round(s * 1.0), round(s * 1.0)), Image.LANCZOS)
    off = (s - h.width) // 2
    layer = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    layer.paste(h, (off, round(s * 0.04)), h)
    # голова не вылезает за круг
    clipped = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    clipped.paste(layer, (0, 0), Image.composite(layer.split()[3], Image.new('L', (s, s), 0), mask))
    canvas = Image.alpha_composite(canvas, clipped)
    return canvas.resize((size, size), Image.LANCZOS)

icon(256).save('images/favicon.png', optimize=True)
icon(180, circle=False).save('images/apple-touch-icon.png', optimize=True)
