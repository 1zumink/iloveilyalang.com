"""Проверка английского перевода сайта (javascripts/i18n.js + словари i18n/en/*.js).

Проходит те же «единицы перевода», что и i18n.js в браузере (элемент с
кириллицей в собственном тексте; строчный тег внутри фразы — вместе с фразой;
атрибуты alt, aria-label, title, placeholder, data-title, data-label,
content у description и <title>), и печатает строки, которых нет в словарях
страницы (i18n/en/common.js + i18n/en/<страница>.js).

Запуск из папки site:
  python3 tools/i18n-check.py            — отчёт по всем страницам
  python3 tools/i18n-check.py --dump DIR — для каждой страницы с пропусками
      пишет DIR/<страница>.json: {русский ключ: русский HTML блока} — заготовка
      для перевода (значения заменить английским HTML и перенести в словарь).

Словарь — файл вида `I18N.add({...JSON...});` (строго JSON внутри скобок),
картинки — `I18N.addImages({...});` в том же файле.
"""

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DICT_DIR = ROOT / 'i18n' / 'en'

CYR = re.compile(r'[А-Яа-яЁё]')
SKIP = {'script', 'style', 'noscript', 'textarea', 'template'}
INLINE = {'a', 'span', 'b', 'i', 'em', 'strong', 'br', 'wbr', 'sup', 'sub', 'small', 'mark', 's', 'u',
          'code', 'abbr', 'time', 'q'}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
ATTRS = ['alt', 'aria-label', 'title', 'placeholder', 'data-title', 'data-label']


def norm(s: str) -> str:
    s = re.sub(r'[­​⁠]', '', s)
    s = re.sub(r'[\s ]+', ' ', s)
    return s.strip()


class El:
    def __init__(self, tag, attrs, parent, start):
        self.tag, self.attrs, self.parent = tag, dict(attrs), parent
        self.children = []  # El или str
        self.start, self.end = start, start  # срез исходника: внутренний HTML

    def text(self):
        out = ''
        for c in self.children:
            if isinstance(c, str):
                out += c
            elif c.tag == 'br':
                out += ' '
            elif c.tag not in SKIP:
                out += c.text()
        return out

    def own_text(self):
        return any(isinstance(c, str) and c.strip() for c in self.children)


class Tree(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=True)
        self.src = src
        self.lines = [0]
        for line in src.splitlines(keepends=True):
            self.lines.append(self.lines[-1] + len(line))
        self.root = El('#root', [], None, 0)
        self.cur = self.root
        self.feed(src)
        self.close()

    def pos(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        start = self.pos() + len(self.get_starttag_text())
        el = El(tag, attrs, self.cur, start)
        self.cur.children.append(el)
        if tag not in VOID:
            self.cur = el

    def handle_startendtag(self, tag, attrs):
        self.cur.children.append(El(tag, attrs, self.cur, self.pos()))

    def handle_endtag(self, tag):
        el = self.cur
        while el is not self.root and el.tag != tag:
            el = el.parent
        if el is self.root:
            return
        el.end = self.pos()
        self.cur = el.parent

    def handle_data(self, data):
        self.cur.children.append(data)

    def inner(self, el):
        return self.src[el.start:el.end].strip()


def walk(el):
    yield el
    for c in el.children:
        if isinstance(c, El):
            yield from walk(c)


def units(tree):
    """[(ключ, русский HTML)] — в порядке документа, без повторов."""
    body = next((e for e in walk(tree.root) if e.tag == 'body'), tree.root)
    head = next((e for e in walk(tree.root) if e.tag == 'head'), None)
    seen, out = set(), []

    def add(key, html):
        if key and CYR.search(key) and key not in seen:
            seen.add(key)
            out.append((key, html))

    picked = []
    for el in walk(body):
        if el.tag in SKIP or _skipped(el):
            continue
        if any(isinstance(c, str) and CYR.search(c) for c in el.children):
            u = el
            while u.tag in INLINE and u.parent is not None and u.parent is not body and u.parent.own_text():
                u = u.parent
            if u not in picked:
                picked.append(u)
    # вложенный блок переводится вместе с внешним
    picked = [u for u in picked if not any(_inside(u, p) for p in picked)]
    for u in picked:
        add(norm(u.text()), tree.inner(u))

    for el in walk(body):
        for a in ATTRS:
            v = el.attrs.get(a)
            if v:
                add(norm(v), norm(v))
    if head:
        for el in walk(head):
            if el.tag == 'title':
                add(norm(el.text()), norm(el.text()))
            if el.tag == 'meta' and (el.attrs.get('name') == 'description'
                                     or (el.attrs.get('property') or '').startswith('og:')):
                add(norm(el.attrs.get('content') or ''), norm(el.attrs.get('content') or ''))
    return out


def _skipped(el):
    while el is not None:
        if 'data-i18n-skip' in el.attrs:
            return True
        el = el.parent
    return False


def _inside(el, other):
    p = el.parent
    while p is not None:
        if p is other:
            return True
        p = p.parent
    return False


def load_dict(name):
    f = DICT_DIR / f'{name}.js'
    if not f.exists():
        return {}
    d = {}
    for m in re.finditer(r"^I18N\.add\((\{.*?\})\);$", f.read_text(encoding="utf-8"), re.S | re.M):
        d.update({norm(k): v for k, v in json.loads(m.group(1)).items()})
    return d


def dict_name(page: Path) -> str:
    # case-tib-v2.html → case-tib
    return re.sub(r'-v2$', '', page.stem)


def main():
    dump = None
    if '--dump' in sys.argv:
        dump = Path(sys.argv[sys.argv.index('--dump') + 1])
        dump.mkdir(parents=True, exist_ok=True)
    common = load_dict('common')
    pages = sorted(ROOT.glob('*.html'))
    total = 0
    for page in pages:
        tree = Tree(page.read_text(encoding='utf-8'))
        d = {**common, **load_dict(dict_name(page))}
        miss = [(k, h) for k, h in units(tree) if k not in d]
        total += len(miss)
        if miss:
            print(f'{page.name}: нет перевода — {len(miss)}')
            for k, _ in miss[:5]:
                print('   ', k[:90])
            if dump:
                (dump / f'{dict_name(page)}.json').write_text(
                    json.dumps(dict(miss), ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'Всего без перевода: {total}')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()
