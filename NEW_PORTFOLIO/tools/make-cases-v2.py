"""Страницы кейсов для второго варианта главной (index-2.html).

Берёт case-<slug>.html и пишет case-<slug>-v2.html:
- чёрно-белая редакционная стилистика: класс caseV2 на <body>, без инлайн-цветов
  кейса, поверх case.css подключается case-v2.css;
- сверху — строка меток, как на первом экране index-2 (имя, часы, навигация);
- ссылки ведут внутри второго варианта: index-2.html и case-*-v2.html.
Тексты кейсов не меняются. Перезапускать после правок исходных кейсов,
потом — python3 tools/nbsp.py.

Запуск из папки NEW_PORTFOLIO: python3 tools/make-cases-v2.py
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
    # вайб-код — проекты, собранные с ИИ-агентом (третья вкладка на index-2)
    'vibe-deepvecfont', 'vibe-clearframe', 'vibe-ggup', 'vibe-citysynth', 'vibe-tib',
    'vibe-striker', 'vibe-letmeout', 'vibe-lavka', 'vibe-tibs', 'vibe-deadlines',
    'vibe-portfolio',
]

META = '''
      <!-- Строка меток — как на первом экране index-2 -->
      <div class="caseV2__meta">
        <span>Илья Ланг</span>
        <span class="caseV2__clock" data-clock aria-label="Время в Москве">--:--:-- МСК</span>
        <nav class="caseV2__nav" aria-label="Разделы">
          <a href="index-2.html#about">Обо мне,</a>
          <a href="index-2.html#cases">Кейсы,</a>
          <a href="index-2.html#vibe">Вайб-код,</a>
          <a href="index-2.html#resume">Резюме,</a>
          <a href="index-2.html#contacts">Контакты,</a>
        </nav>
        <a class="caseV2__cta" href="https://t.me/kkklounada" target="_blank" rel="noopener">Написать →</a>
      </div>
'''


def convert(html: str) -> str:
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

    # ссылки внутри второго варианта
    html = html.replace('href="index.html#', 'href="index-2.html#')
    html = html.replace('href="index.html"', 'href="index-2.html"')
    html = re.sub(r'href="case-([a-z-]+)\.html"', r'href="case-\1-v2.html"', html)
    return html


for slug in SLUGS:
    src = ROOT / f'case-{slug}.html'
    dst = ROOT / f'case-{slug}-v2.html'
    dst.write_text(convert(src.read_text(encoding='utf-8')), encoding='utf-8')
    print(f'{dst.name} готов')
