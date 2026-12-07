"""Страницы кейсов для второго варианта главной (index.html).

Берёт src/case-<slug>.html и пишет case-<slug>-v2.html:
- чёрно-белая редакционная стилистика: класс caseV2 на <body>, без инлайн-цветов
  кейса, поверх case.css подключается case-v2.css;
- сверху — строка меток, как на первом экране index.html (имя, часы, навигация);
- ссылки ведут внутри второго варианта: index.html и case-*-v2.html.
Тексты кейсов не меняются. Перезапускать после правок исходных кейсов,
потом — python3 tools/nbsp.py.

Запуск из папки site: python3 tools/make-cases-v2.py
"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SLUGS = [
    'nizhniy', 'tbank', 'rostech', 'tsaritsyno', 'zoo', 'gorky',
    # комдиз
    'spark',
    # UX/UI — с плеером (.casePlayer в case.css)
    'spark-site', 'orbital', 'letmeout', 'inkspace', 'tib', 'ggup',
    # вайб-код — проекты, собранные с ИИ-агентом (третья вкладка на index.html)
    'vibe-deepvecfont', 'vibe-clearframe', 'vibe-ggup', 'vibe-citysynth', 'vibe-tib',
    'vibe-striker', 'vibe-letmeout', 'vibe-lavka', 'vibe-deadlines',
    'vibe-portfolio',
]

META = '''
      <!-- Строка меток — как на первом экране index.html -->
      <div class="caseV2__meta">
        <span>Илья Ланг</span>
        <span class="caseV2__clock" data-clock aria-label="Время в Москве">--:--:-- МСК</span>
        <nav class="caseV2__nav" aria-label="Разделы">
          <a href="index.html#about">Обо мне,</a>
          <a href="index.html#cases">Кейсы,</a>
          <a href="index.html#vibe">Вайб-код,</a>
          <a href="index.html#resume">Резюме,</a>
          <a href="index.html#contacts">Контакты,</a>
        </nav>
        <a class="caseV2__cta" href="https://t.me/kkklounada" target="_blank" rel="noopener">Написать →</a>
        <span class="langSwitch" role="group" aria-label="Язык сайта"><button type="button" data-set-lang="ru" lang="ru">RU</button><span aria-hidden="true">/</span><button type="button" data-set-lang="en" lang="en">EN</button></span>
      </div>
'''


def convert(html: str, slug: str) -> str:
    # <body>: класс caseV2, без инлайн-цветов кейса
    html, n = re.subn(
        r'<body\s+class="casePage caseStory-page"\s+style="[^"]*"\s*>',
        '<body class="casePage caseStory-page caseV2">',
        html,
    )
    assert n == 1, 'не найден <body> кейса'

    # стили и часы второго варианта
    html = html.replace(
        '<link rel="stylesheet" href="stylesheets/case.css" />',
        '<link rel="stylesheet" href="stylesheets/case.css" />\n'
        '    <link rel="stylesheet" href="stylesheets/case-v2.css" />',
    )
    html = html.replace(
        '<script defer src="javascripts/scripts.js"></script>',
        '<script defer src="javascripts/scripts.js"></script>\n'
        '    <script defer src="javascripts/about-v2.js"></script>',
    )

    # язык: i18n.js и словари кейса — в <head> (до defer-скриптов),
    # перевод — последним в <body>, до запуска scripts.js
    html = html.replace(
        '<link rel="stylesheet" href="stylesheets/case-v2.css" />',
        '<link rel="stylesheet" href="stylesheets/case-v2.css" />\n'
        '    <script src="javascripts/i18n.js"></script>\n'
        '    <script src="i18n/en/common.js"></script>\n'
        f'    <script src="i18n/en/case-{slug}.js"></script>',
    )
    html, n = re.subn(r'(\n\s*)</body>', r'\1  <script>I18N.apply()</script>\1</body>', html)
    assert n == 1, 'не найден </body>'

    # строка меток — первой в <main>
    html, n = re.subn(r'(<main class="caseStory">\n)', r'\1' + META, html)
    assert n == 1, 'не найден <main class="caseStory">'

    # во втором варианте кейс Ростеха называется «Долина Ростеха»
    # (концепция «рос.техно.сфера» в тексте кейса остаётся)
    html = html.replace('<title>Рос.техно.сфера.', '<title>Долина Ростеха')
    html = html.replace(
        '<h1 class="caseStory__title">Рос.<wbr />техно.<wbr />сфера.</h1>',
        '<h1 class="caseStory__title">Долина Ростеха</h1>',
    )
    html = html.replace('Следующий кейс: Рос.техно.сфера.', 'Следующий кейс: Долина Ростеха')

    # блок шрифта помечаем, каким шрифтом набирать образец (case-v2.css)
    for name, key in (('Styrene A', 'styrene'), ('TT Firs Neue', 'firs')):
        html = re.sub(
            r'<div class="caseStory__font">(\s*<p class="caseStory__font-name">'
            + re.escape(name) + '<)',
            rf'<div class="caseStory__font" data-font="{key}">\1',
            html,
        )

    # ссылки на соседние кейсы ведут на сгенерированные страницы
    html = re.sub(r'href="case-([a-z-]+)\.html"', r'href="case-\1-v2.html"', html)
    return html


for slug in SLUGS:
    src = ROOT / 'src' / f'case-{slug}.html'
    dst = ROOT / f'case-{slug}-v2.html'
    dst.write_text(convert(src.read_text(encoding='utf-8'), slug), encoding='utf-8')
    print(f'{dst.name} готов')
