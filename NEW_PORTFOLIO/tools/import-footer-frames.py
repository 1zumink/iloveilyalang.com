"""Ставит в футер index-2 кадры приземления, вырезанные вручную в Figma.

Берёт из папки 98 PNG — `frame_NNN.png` или `Ячейка frame_NNN.png`
(экспорт целой ячейки сетки со страницы «Футер — кадры»: сверху подпись
и отступ 54 px, их отрезаем). Кадр — 800 × 1000, то же кадрирование и
нумерация, что у tools/make-landing-frames.py, поэтому тайминги в
javascripts/footer-v2.js не меняются.

Выход: images/footer/land/frame_NNN.webp и постер images/footer/land-poster.webp.

Запуск из папки NEW_PORTFOLIO:
  python3 tools/import-footer-frames.py source/footer-frames-cut
"""

import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'images' / 'footer' / 'land'
POSTER = ROOT / 'images' / 'footer' / 'land-poster.webp'
COUNT = 98
W, H = 800, 1000
LABEL = 54  # высота подписи над кадром в экспорте ячейки
QUALITY = 80

if len(sys.argv) != 2:
    sys.exit('Использование: python3 tools/import-footer-frames.py <папка с PNG>')
src = Path(sys.argv[1])

files = {}
for f in src.glob('*.png'):
    m = re.search(r'frame_(\d{3})\.png$', f.name)
    if m:
        files[int(m.group(1))] = f
missing = [i for i in range(COUNT) if i not in files]
if missing or len(files) != COUNT:
    sys.exit(f'Нужно ровно {COUNT} кадров. Нет: {missing}, лишних: {len(files) - COUNT + len(missing)}')

frames = []
for i in range(COUNT):
    im = Image.open(files[i]).convert('RGBA')
    if im.size == (W, H + LABEL):
        im = im.crop((0, LABEL, W, H + LABEL))
    elif im.size != (W, H):
        sys.exit(f'{files[i].name}: размер {im.size}, ждём {W}×{H} или {W}×{H + LABEL}')
    frames.append(im)

OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob('frame_*'):
    old.unlink()
for i, im in enumerate(frames):
    im.save(OUT / f'frame_{i:03d}.webp', 'WEBP', quality=QUALITY, method=6)
frames[-1].save(POSTER, 'WEBP', quality=QUALITY, method=6)

total = sum(p.stat().st_size for p in OUT.glob('frame_*.webp'))
print(f'{COUNT} кадров из {src.name}, {total / 1024 / 1024:.1f} МБ; постер — {POSTER.name}')
