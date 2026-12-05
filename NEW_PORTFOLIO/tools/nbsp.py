"""Убирает висячие предлоги во всех HTML-страницах NEW_PORTFOLIO.

После коротких предлогов, союзов и частиц обычный пробел меняется
на неразрывный (&nbsp;) — слово не остаётся в конце строки одно.
Перед тире «—» тоже ставится неразрывный пробел, чтобы тире не
переносилось в начало строки. Диапазоны чисел «20–45» склеиваются,
чтобы не рваться после тире, а число не отрывается от «лет».

Правится только видимый текст: теги с атрибутами, <script>, <style>
и комментарии не трогаются. Скрипт можно запускать повторно — уже
расставленные &nbsp; он не меняет.

Запуск из папки NEW_PORTFOLIO: python3 tools/nbsp.py
(после python3 tools/make-cases-v2.py — он пишет страницы заново).
"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

WORDS = (
    'в во и а с со к ко о об у но на по за от до не ни из без для при про '
    'над под что как или же ли бы'
).split()
WORDS += [w.capitalize() for w in WORDS]

LETTER = 'A-Za-zА-Яа-яЁё0-9'
# слово целиком (не конец другого слова и не после дефиса), за ним — пробелы
PREP = re.compile(
    rf'(?<![{LETTER}\-])({"|".join(sorted(WORDS, key=len, reverse=True))})[ \t\r\n]+(?=\S|$)'
)
# пробелы перед тире
DASH = re.compile(r'[ \t\r\n]+(—|&mdash;)')
# диапазон чисел «20–45» не рвётся после тире (U+2060 — невидимая склейка),
# а число не отрывается от «лет»
RANGE = re.compile(r'(\d)(–|&ndash;)(?=\d)')
YEARS = re.compile(r'(\d)[ \t\r\n]+(?=лет\b)')

# всё, что не является видимым текстом
SKIP = re.compile(
    r'(<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)',
    re.S | re.I,
)


def fix_text(text: str) -> str:
    text = PREP.sub(r'\1&nbsp;', text)
    text = DASH.sub(r'&nbsp;\1', text)
    text = RANGE.sub(r'\1\2&#8288;', text)
    text = YEARS.sub(r'\1&nbsp;', text)
    return text


def fix_html(html: str) -> str:
    parts = SKIP.split(html)
    # чётные части — текст между тегами, нечётные — сами теги/скрипты
    return ''.join(p if i % 2 else fix_text(p) for i, p in enumerate(parts))


total = 0
for path in sorted(ROOT.glob('*.html')):
    src = path.read_text(encoding='utf-8')
    out = fix_html(src)
    n = (out.count('&nbsp;') + out.count('&#8288;')) - (src.count('&nbsp;') + src.count('&#8288;'))
    if out != src:
        path.write_text(out, encoding='utf-8')
    total += n
    print(f'{path.name}: +{n}')
print(f'Всего: +{total}')
