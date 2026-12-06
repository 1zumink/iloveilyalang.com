// ===================== ВАРИАНТ 2: ТОЛЧОК «ОБО МНЕ» =====================
// Когда «Обо мне» долистали до конца, секция залипает (низ — у низа экрана),
// и дальше скролл листает «дорожку» под ней (прогресс p 0…1):
//  · из-за левого края выходит персонаж, упирается ладонями в край секции
//    и выталкивает её вправо — сначала тяжело, потом всё быстрее;
//  · секция уезжает за правый край вместе с ним, из-под неё поднимаются кейсы.
// Ноги шагают по пройденному пути, а не по времени: остановил скролл —
// персонаж замер, листаешь назад — пятится. Кадры (images/about/push) режет
// tools/cut-push-frames.py и грузятся, только когда секция близко.
// Без JS и при reduced-motion — обычная секция без дорожки (класса is-push нет).
// Все сдвиги — в vw.
(() => {
  const wrap = document.querySelector('.aboutPush');
  const section = wrap && wrap.querySelector('.aboutV2');
  const canvas = wrap && wrap.querySelector('.aboutPush__hero');
  if (!section || !canvas) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // ---------- настройки ----------
  const COUNT = 39; // кадров в цикле (tools/push-frames.json) — два шага
  const START = 0.03; // секция залипла — небольшая пауза перед толчком
  const HEAVY = 0.6; // доля «тяжёлого» разгона: 0 — равномерно, 1 — чистое ускорение
  const STRIDE = 0.55; // путь за цикл из двух шагов, в ширинах кадра персонажа
  const SHADOW = 0.14; // тень по левому краю секции во время толчка

  const path = (i) => `images/about/push/frame_${String(i).padStart(3, '0')}.webp`;
  const ctx = canvas.getContext('2d');
  const frames = [];
  let ticking = false;
  let heroW = 30; // ширина персонажа, vw — считается в measure()
  let lastFrame = -1;

  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  wrap.classList.add('is-push');

  // высота секции (в vw — не зависит от панели браузера на телефоне) —
  // для залипания низом; ширина персонажа (в vw)
  const measure = () => {
    wrap.style.setProperty('--about-h', `${(section.offsetHeight / innerWidth) * 100}vw`);
    heroW = (canvas.getBoundingClientRect().width / innerWidth) * 100;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    lastFrame = -1;
  };

  // 0 — низ секции дошёл до низа экрана, 1 — дорожка пролистана
  const progress = () => {
    const track = wrap.offsetHeight - section.offsetHeight;
    if (track <= 0) return 0;
    const stuck = wrap.getBoundingClientRect().top + section.offsetHeight - innerHeight;
    return clamp01(-stuck / track);
  };

  // если нужный кадр ещё грузится — ближайший уже загруженный перед ним,
  // чтобы на медленной сети персонаж не пропадал, а просто шагал реже
  const drawFrame = (want) => {
    let i = want;
    for (let k = 0; k < COUNT && !(frames[i] && frames[i].naturalWidth); k++) {
      i = (i - 1 + COUNT) % COUNT;
    }
    const img = frames[i];
    if (!img || !img.naturalWidth || i === lastFrame) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    lastFrame = i;
  };

  const render = () => {
    ticking = false;
    const p = progress();
    // путь секции: от 0 до «персонаж целиком за правым краем»
    const end = 100 + heroW;
    const q = clamp01((p - START) / (1 - START));
    const x = end * (HEAVY * q * q + (1 - HEAVY) * q);

    section.style.translate = x > 0 ? `${x}vw 0` : '';
    wrap.style.setProperty('--push-shadow', (Math.min(1, x / 6) * SHADOW).toFixed(3));

    // ладони — правый край кадра — на левом краю секции
    canvas.style.translate = `${x - heroW}vw 0`;
    canvas.classList.toggle('is-active', x > 0 && x < end);

    const cycle = heroW * STRIDE;
    drawFrame(Math.floor((x / cycle) * COUNT) % COUNT);
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(render);
  };

  const load = () => {
    let sized = false;
    for (let i = 0; i < COUNT; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        // пропорцию кадра берём у первой загруженной картинки
        if (!sized) {
          sized = true;
          wrap.style.setProperty('--push-ratio', String(img.naturalWidth / img.naturalHeight));
          measure();
        }
        lastFrame = -1; // пришёл кадр — перерисовать, вдруг он ближе к нужному
        onScroll();
      };
      img.src = path(i);
      frames.push(img);
    }
  };

  // грузим кадры заранее — за три экрана до секции
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      load();
    },
    { rootMargin: '300% 0%' }
  );
  near.observe(wrap);

  // высота секции меняется, пока грузятся картинки и шрифты
  new ResizeObserver(() => {
    measure();
    render();
  }).observe(section);

  measure();
  render();
  window.addEventListener('scroll', onScroll, { passive: true });
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      measure();
      render();
    }, 150);
  });
})();
