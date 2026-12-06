"""Кадры для толчка «Обо мне» на index-2 (javascripts/about-push.js):
персонаж упирается руками в край секции и толкает её вправо.

Из source/push.mp4 (2880 × 2880, 24 fps, 121 кадр). Персонаж толкает на месте,
ладони у правого края кадра, за ними серая тень «стены». Ровной петли в видео
нет — берём отрезок FIRST … LAST, у которого шов (последний → первый кадр)
самый незаметный: это один полный цикл из двух шагов.

- Обрезка справа (RIGHT) — по ладоням, тень стены остаётся за кадром.
- Фон вырезается Vision (tools/cutout-frames.swift) — кадры прозрачные.
- Все кадры обрезаются по общим габаритам фигуры, так что ладони у правого
  края, а подошвы у нижнего края на всех кадрах одинаково.

Выход: images/about/push/frame_NNN.webp и tools/push-frames.json (число кадров, пропорция кадра, где ладони).
Число кадров из json нужно перенести в COUNT в javascripts/about-push.js
(пропорцию скрипт берёт у самих картинок).

Запуск из папки NEW_PORTFOLIO: python3 tools/cut-push-frames.py
"""

import json
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'source' / 'push.mp4'
OUT = ROOT / 'images' / 'about' / 'push'
INFO = ROOT / 'tools' / 'push-frames.json'

FIRST, LAST = 46, 84  # петля: кадр 85 почти совпадает с 46
RIGHT = 2820  # правый край обрезки — ладони без тени стены, px исходника
HEIGHT = 1000  # высота готового кадра
QUALITY = 78

tmp = Path(tempfile.mkdtemp(prefix='push-'))
raw, cut = tmp / 'raw', tmp / 'cut'
raw.mkdir()

subprocess.run([
    'ffmpeg', '-v', 'error', '-y', '-i', str(SRC),
    '-vf', f"select='between(n\\,{FIRST}\\,{LAST})',crop={RIGHT}:2880:0:0",
    '-fps_mode', 'passthrough', '-start_number', '0', str(raw / 'f_%03d.png'),
], check=True)

subprocess.run(['swift', str(ROOT / 'tools' / 'cutout-frames.swift'), str(raw), str(cut)], check=True)

frames = [Image.open(f) for f in sorted(cut.glob('f_*.png'))]

# общие габариты фигуры по всем кадрам (по альфе)
boxes = [f.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox() for f in frames]
left = min(b[0] for b in boxes)
top = min(b[1] for b in boxes)
right = frames[0].width  # ладони — правый край кадра
bottom = max(b[3] for b in boxes)
pad = 24  # запас, чтобы край маски не резался
box = (max(0, left - pad), max(0, top - pad), right, min(frames[0].height, bottom + pad))
w, h = box[2] - box[0], box[3] - box[1]
size = (round(w * HEIGHT / h), HEIGHT)

# где в кадре ладони: средняя высота самых правых непрозрачных пикселей
alpha = frames[0].crop(box).getchannel('A')
col = alpha.crop((w - 8, 0, w, h))
ys = [y for y in range(h) if max(col.getpixel((x, y)) for x in range(8)) > 128]
hands = (sum(ys) / len(ys) / h) if ys else 0.3

OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob('frame_*'):
    old.unlink()

for i, f in enumerate(frames):
    f.crop(box).resize(size, Image.LANCZOS).save(OUT / f'frame_{i:03d}.webp', 'WEBP', quality=QUALITY, method=6)

INFO.write_text(json.dumps({
    'count': len(frames),
    'ratio': round(size[1] / size[0], 4),  # высота / ширина
    'hands': round(hands, 3),  # высота ладоней от верха кадра, доля
}, indent=2))
total = sum(p.stat().st_size for p in OUT.glob('frame_*.webp'))
shutil.rmtree(tmp)
print(f'{len(frames)} кадров {size[0]}×{size[1]}, {total / 1024 / 1024:.1f} МБ, ладони на {hands:.2f}')
