"""Кадры для футера index-2 (javascripts/footer-v2.js): персонаж падает сверху,
бьёт кулаком в пол, встаёт и улыбается.

ВНИМАНИЕ: сейчас на сайте стоят кадры, вырезанные вручную в Figma
(исходники — source/footer-frames-cut, ставятся через
tools/import-footer-frames.py). Запуск этого скрипта перезапишет их
автоматической вырезкой. Он нужен только, чтобы заново нарезать
отрезок видео (например, поменять START / END) — после этого кадры
снова придётся вырезать вручную.

Из source/footer-landing.mp4 (2880 × 2880, 24 fps):
- падение — от группировки в воздухе (START) до удара кулаком (IMPACT), 24 fps,
  чтобы вращение было плавным;
- после удара — встаёт, скрещивает руки и улыбается (до END), 12 fps.
Фон вырезается (tools/cutout-frames.swift) — кадры стоят прямо на чёрном.

Выход: images/footer/land/frame_NNN.webp, постер images/footer/land-poster.webp
(последний кадр) и tools/footer-frames.json — число кадров и индекс удара.
Значения COUNT и IMPACT из json нужно перенести в javascripts/footer-v2.js.

Запуск из папки NEW_PORTFOLIO: python3 tools/make-landing-frames.py
"""

import json
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'source' / 'footer-landing.mp4'
OUT = ROOT / 'images' / 'footer' / 'land'
POSTER = ROOT / 'images' / 'footer' / 'land-poster.webp'
INFO = ROOT / 'tools' / 'footer-frames.json'

START = 3.375  # сгруппировался в воздухе, с
IMPACT = 5.375  # кулак касается пола, с
END = 9.5  # стоит со скрещёнными руками и улыбается, с
CROP = 'crop=2304:2880:416:0'  # 4:5 по габаритам персонажа на всём отрезке
SIZE = 'scale=800:1000:flags=lanczos'
QUALITY = 80

tmp = Path(tempfile.mkdtemp(prefix='landing-'))
raw, cut = tmp / 'raw', tmp / 'cut'
raw.mkdir()


def extract(start, end, fps, first):
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-to', str(end), '-i', str(SRC),
        '-vf', f'fps={fps},{CROP},{SIZE}', '-start_number', str(first),
        str(raw / 'f_%03d.png'),
    ], check=True)
    return len(list(raw.glob('f_*.png')))


n_fall = extract(START, IMPACT, 24, 0)  # кадры 0 … n_fall-1
extract(IMPACT, END, 12, n_fall)  # первый из них — сам удар
impact = n_fall

subprocess.run(['swift', str(ROOT / 'tools' / 'cutout-frames.swift'), str(raw), str(cut)], check=True)

OUT.mkdir(parents=True, exist_ok=True)
for old in list(OUT.glob('frame_*')) + list(OUT.parent.glob('land-poster.*')):
    old.unlink()

frames = sorted(cut.glob('f_*.png'))
for i, f in enumerate(frames):
    Image.open(f).save(OUT / f'frame_{i:03d}.webp', 'WEBP', quality=QUALITY, method=6)
Image.open(frames[-1]).save(POSTER, 'WEBP', quality=QUALITY, method=6)

INFO.write_text(json.dumps({'count': len(frames), 'impact': impact}, indent=2))
total = sum(p.stat().st_size for p in OUT.glob('frame_*.webp'))
shutil.rmtree(tmp)
print(f'{len(frames)} кадров, удар — кадр {impact}, {total / 1024 / 1024:.1f} МБ')
