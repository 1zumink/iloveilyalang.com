// ===================== ВАРИАНТ 2: ГЕРОЙ В СВОБОДНОМ ПАДЕНИИ =====================
// .hero — длинная «дорожка», внутри залипает .hero__stage. Пока дорожка
// листается (прогресс p 0…1), тексты по очереди сдувает: каждый чуть
// приподнимается, наклоняется с опорой на один край и улетает вверх и вбок.
// Сторона и характер улёта у каждого текста свои (не по колонке), но
// одинаковые при каждой загрузке. Персонаж медленно поднимается всю дорожку:
// тексты улетают в первые ~70 %, а он исчезает за верхом экрана последним.
// Все сдвиги — в vw/vh, углы — в deg.
(() => {
  const hero = document.querySelector('.v2 .hero');
  const faller = hero && hero.querySelector('.hero__faller');
  if (!hero || !faller) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- настройки ----------
  const FIRST_START = 0.03; // когда начинает сдувать первый текст
  const LAST_START = 0.46; // когда начинает сдувать последний
  const TEXTS_END = 0.72; // к этому моменту улетают все тексты
  const WINDOW = 0.26; // сколько прогресса занимает улёт одного текста (±20 % у каждого)
  const LIFT = 1.2; // насколько текст приподнимается, vw
  const TILT = [10, 20]; // наклон перед улётом, градусы (от–до)
  const BLOW_X = [10, 35]; // снос в сторону, vw
  const BLOW_Y = [90, 140]; // улёт вверх, vh
  const BLOW_SPIN = [15, 40]; // докрутка при улёте, градусы
  const FALLER_START = 0.03;
  // поправка подъёма к высоте до низа кадра, vh: низ кадра — пустой белый фон,
  // а наклон уводит персонажа вверх быстрее кадра, поэтому поднимаем меньше
  const FALLER_MARGIN = 0;
  const FALLER_TILT = -8; // наклон в начале, градусы
  const FALLER_SPIN = -20; // прибавка наклона к концу, градусы

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeIn = (t) => t * t * t;
  const phase = (t, from, to) => clamp01((t - from) / (to - from));
  const lerp = ([a, b], k) => a + (b - a) * k;

  // псевдослучайные числа с сидом: у текста №i всегда один и тот же улёт
  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---------- тексты: порядок сверху вниз, у каждого свой улёт ----------
  // всё, что сдувает, помечено в разметке атрибутом data-blow
  const texts = [...hero.querySelectorAll('[data-blow]')];
  const stage = hero.querySelector('.hero__stage') || hero;
  let items = [];
  let fallerRise = 100; // насколько улетает персонаж, vh — считается в measure()

  const measure = () => {
    // персонаж должен уйти за верх ровно к концу дорожки: поднимаем его
    // на высоту от верха сцены до его низа (без текущего сдвига) с запасом
    faller.style.translate = '';
    faller.style.rotate = '';
    const bottom = faller.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
    fallerRise = (bottom / innerHeight) * 100 + FALLER_MARGIN;

    texts.forEach((el) => (el.style.transform = ''));
    items = texts
      .map((el) => ({ el, top: el.getBoundingClientRect().top }))
      .sort((a, b) => a.top - b.top);
    const step = items.length > 1 ? (LAST_START - FIRST_START) / (items.length - 1) : 0;
    let lastDir = 0;
    let streak = 0;
    items.forEach((item, i) => {
      const rand = random(i * 7919 + 17);
      // сторона случайная, но не больше двух текстов подряд в одну сторону
      let dir = rand() < 0.5 ? -1 : 1;
      if (dir === lastDir && streak >= 2) dir = -dir;
      streak = dir === lastDir ? streak + 1 : 1;
      lastDir = dir;
      item.dir = dir;
      item.start = FIRST_START + step * i;
      // окно не выходит за TEXTS_END — тексты улетают раньше персонажа
      item.window = Math.min(WINDOW * (0.8 + rand() * 0.4), TEXTS_END - item.start);
      item.tilt = lerp(TILT, rand());
      item.blowX = lerp(BLOW_X, rand());
      item.blowY = lerp(BLOW_Y, rand());
      item.spin = lerp(BLOW_SPIN, rand());
      // сносит вправо — опора на левом краю, правый конец задирается
      // (поворот против часовой); влево — зеркально
      item.el.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
    });
  };

  // ---------- кадр по прогрессу ----------
  const render = (p) => {
    for (const it of items) {
      const t = clamp01((p - it.start) / it.window);
      if (t === 0) {
        it.el.style.transform = '';
        it.el.style.opacity = '';
        continue;
      }
      const lift = easeOut(phase(t, 0, 0.25)) * LIFT;
      const tilt = easeInOut(phase(t, 0.2, 0.5)) * it.tilt;
      const blow = easeIn(phase(t, 0.45, 1));
      const x = blow * it.blowX * it.dir;
      const y = blow * -it.blowY;
      const angle = -(tilt + blow * it.spin) * it.dir;
      it.el.style.transform = `translate(${x}vw, ${y}vh) translateY(${-lift}vw) rotate(${angle}deg)`;
      it.el.style.opacity = String(1 - phase(t, 0.75, 1));
    }

    // персонаж медленно поднимается по всей дорожке, чуть разгоняясь к концу
    const q = clamp01((p - FALLER_START) / (1 - FALLER_START));
    faller.style.translate = `0 ${-Math.pow(q, 1.5) * fallerRise}vh`;
    faller.style.rotate = `${FALLER_TILT + q * FALLER_SPIN}deg`;
  };

  const progress = () => {
    const track = hero.offsetHeight - innerHeight;
    return track > 0 ? clamp01(-hero.getBoundingClientRect().top / track) : 0;
  };

  // ---------- скролл, видимость ----------
  let inView = true;
  let ticking = false;
  const update = () => {
    ticking = false;
    render(progress());
  };

  if (reducedMotion) {
    faller.removeAttribute('autoplay');
    faller.pause();
    return;
  }

  measure();
  update();

  window.addEventListener(
    'scroll',
    () => {
      if (!inView || ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    },
    { passive: true }
  );

  // на ресайз раскладка меняется — заново определяем порядок и стороны
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      measure();
      update();
    }, 150);
  });

  // Manrope догружается и меняет размеры надписей
  document.fonts.ready.then(() => {
    measure();
    update();
  });

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) {
      update();
      faller.play().catch(() => {});
    } else {
      faller.pause();
    }
  }).observe(hero);
})();
