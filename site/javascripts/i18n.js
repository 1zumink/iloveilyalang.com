// ===================== ЯЗЫК САЙТА (RU / EN) =====================
// Разметка у сайта одна — русская. Английский лежит в словарях i18n/en/*.js:
// ключ — русский текст блока (как его видит человек: пробелы схлопнуты,
// &nbsp; — обычный пробел, <br> — пробел, <wbr> и U+2060 — ничего),
// значение — английский HTML этого блока. Атрибуты (alt, aria-label, title,
// placeholder, data-title, data-label, content у description) — так же, текстом.
//
// Язык: ?lang=ru|en в адресе → выбор, сохранённый кнопкой (localStorage) →
// язык браузера (первый из ru/en в navigator.languages; ни того ни другого — en).
//
// Подключается синхронно в <head> до словарей; перевод запускает
// <script>I18N.apply()</script> в конце <body> — до остальных скриптов страницы,
// чтобы анимации, слайдеры и плееры уже видели английский текст.
// Не найденные строки остаются русскими и выводятся в консоль одним списком.
(function () {
  const KEY = 'lang';
  const LANGS = ['ru', 'en'];

  const store = {
    get() {
      try {
        return localStorage.getItem(KEY);
      } catch (e) {
        return null;
      }
    },
    set(v) {
      try {
        localStorage.setItem(KEY, v);
        return true;
      } catch (e) {
        return false;
      }
    },
  };

  function detect() {
    const fromUrl = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(fromUrl)) {
      store.set(fromUrl);
      return fromUrl;
    }
    const saved = store.get();
    if (LANGS.includes(saved)) return saved;
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (const l of list) {
      const code = String(l).toLowerCase().slice(0, 2);
      if (LANGS.includes(code)) return code;
    }
    return 'en';
  }

  const lang = detect();
  const root = document.documentElement;
  root.lang = lang;

  // английский: страница скрыта, пока не переведена (без мигания русского текста);
  // страховка — показать её через 3 с, даже если перевод упал
  if (lang === 'en') {
    root.classList.add('i18n-wait');
    const style = document.createElement('style');
    style.textContent = 'html.i18n-wait body{visibility:hidden}';
    document.head.appendChild(style);
    setTimeout(() => root.classList.remove('i18n-wait'), 3000);
  }

  const dict = Object.create(null);
  const images = Object.create(null);
  const CYR = /[А-Яа-яЁё]/;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE']);
  const INLINE = new Set([
    'A', 'SPAN', 'B', 'I', 'EM', 'STRONG', 'BR', 'WBR', 'SUP', 'SUB', 'SMALL', 'MARK', 'S', 'U', 'CODE', 'ABBR', 'TIME', 'Q',
  ]);
  const ATTRS = ['alt', 'aria-label', 'title', 'placeholder', 'data-title', 'data-label'];

  const norm = (s) =>
    s
      .replace(/[­​⁠]/g, '')
      .replace(/[\s ]+/g, ' ')
      .trim();

  // текст блока, как его видит человек: <br> — пробел, скрипты не считаются
  function textOf(node) {
    let out = '';
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) out += n.data;
      else if (n.nodeType === 1) {
        if (n.tagName === 'BR') out += ' ';
        else if (!SKIP.has(n.tagName)) out += textOf(n);
      }
    });
    return out;
  }

  // значения словаря — HTML; в атрибуты и <title> идёт текст (&rsquo; → ’)
  const decoder = document.createElement('template');
  const plain = (html) => {
    decoder.innerHTML = html;
    return decoder.content.textContent;
  };

  const hasOwnText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());

  // единица перевода: элемент с кириллицей в собственном тексте; строчный тег
  // внутри фразы (ссылка, выделение) переводится вместе со всей фразой
  function unitOf(el) {
    while (INLINE.has(el.tagName) && el.parentElement && el.parentElement !== document.body && hasOwnText(el.parentElement)) {
      el = el.parentElement;
    }
    return el;
  }

  const missing = new Set();
  const tr = (ru) => {
    const key = norm(ru);
    if (!key || !CYR.test(key)) return null;
    if (key in dict) return dict[key];
    missing.add(key);
    return null;
  };

  function apply() {
    if (lang !== 'en') return;
    try {
      // текст
      const units = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const p = n.parentElement;
        if (!p || SKIP.has(p.tagName) || !CYR.test(n.data)) continue;
        if (p.closest('[data-i18n-skip]')) continue;
        units.add(unitOf(p));
      }
      // от внешних к внутренним: вложенный блок мог уже замениться вместе с внешним
      units.forEach((el) => {
        if (!el.isConnected) return;
        const en = tr(textOf(el));
        if (en != null) el.innerHTML = en;
      });

      // атрибуты
      const sel = ATTRS.map((a) => `[${a}]`).join(',');
      document.querySelectorAll(sel).forEach((el) => {
        ATTRS.forEach((a) => {
          const v = el.getAttribute(a);
          if (v == null || !CYR.test(v)) return;
          const en = tr(v);
          if (en != null) el.setAttribute(a, plain(en));
        });
      });
      document.querySelectorAll('meta[name="description"], meta[property^="og:"]').forEach((m) => {
        const en = tr(m.content || '');
        if (en != null) m.content = plain(en);
      });
      const title = tr(document.title);
      if (title != null) document.title = plain(title);

      // картинки с английской версией (скриншоты демо)
      document.querySelectorAll('img[src]').forEach((img) => {
        const src = img.getAttribute('src');
        if (images[src]) img.setAttribute('src', images[src]);
      });

      if (missing.size) console.warn('[i18n] нет перевода (' + missing.size + '):\n' + [...missing].join('\n'));
    } finally {
      root.classList.remove('i18n-wait');
    }
  }

  // кнопка RU / EN: [data-set-lang="en"]. Выбор запоминается, страница
  // перезагружается (тексты к этому моменту уже разрезаны и анимированы скриптами)
  function setLang(next) {
    if (!LANGS.includes(next)) return;
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    if (!store.set(next)) url.searchParams.set('lang', next);
    if (next === lang && url.href === location.href) return;
    location.replace(url.href);
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-set-lang]');
    if (!btn) return;
    e.preventDefault();
    setLang(btn.dataset.setLang);
  });

  // активная кнопка
  const markSwitch = () =>
    document.querySelectorAll('[data-set-lang]').forEach((b) => {
      const on = b.dataset.setLang === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  document.addEventListener('DOMContentLoaded', markSwitch);

  window.I18N = {
    lang,
    // строки в JS: I18N.t('Пауза', 'Pause')
    t: (ru, en) => (lang === 'en' ? en : ru),
    add(obj) {
      for (const k in obj) dict[norm(k)] = obj[k];
    },
    addImages(obj) {
      Object.assign(images, obj);
    },
    apply() {
      markSwitch();
      apply();
    },
    set: setLang,
    // адрес с ?lang= текущего языка — для iframe прототипов
    withLang(src) {
      const hashAt = src.indexOf('#');
      const base = hashAt < 0 ? src : src.slice(0, hashAt);
      const hash = hashAt < 0 ? '' : src.slice(hashAt);
      return base + (base.includes('?') ? '&' : '?') + 'lang=' + lang + hash;
    },
  };
})();
