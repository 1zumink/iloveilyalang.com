// ===================== ВАРИАНТ 2: ФУТЕР — ПРИЗЕМЛЕНИЕ =====================
// Персонаж, который улетел из героя, прилетает обратно. Пока страницу
// долистывают от появления футера до самого низа:
//  · первая часть скролла — он, сгруппировавшись, падает сверху (вращается
//    по кадрам и разгоняется вниз, как при падении) и встаёт на линию пола;
//  · дальше — бьёт кулаком в пол, выпрямляется и на самом дне улыбается.
// Кадры вырезаны вручную в Figma (исходники — source/footer-frames-cut,
// ставятся через tools/import-footer-frames.py), грузятся, только
// когда футер близко. Без JS и при reduced-motion виден постер — последний кадр.
(() => {
  const footer = document.querySelector('.footerV2');
  const stage = footer && footer.querySelector('.footerV2__stage');
  const canvas = stage && stage.querySelector('.footerV2__faller');
  if (!canvas) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // из tools/footer-frames.json после нарезки
  const COUNT = 98; // всего кадров
  const IMPACT = 48; // первый кадр на полу (дальше — удар кулаком и подъём)
  const P_IMPACT = 0.45; // доля скролла на падение
  const FEET = 0.94; // где в кадре ноги (низ кроссовок), доля высоты
  const FIGURE = 0.9; // рост фигуры в кадре, доля высоты
  const RATIO = 1.25; // кадр 4:5

  const path = (i) => `images/footer/land/frame_${String(i).padStart(3, '0')}.webp`;
  const ctx = canvas.getContext('2d');
  const frames = [];
  let ready = false;
  let ticking = false;

  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  // 0 — верх футера только показался снизу, 1 — долистали до конца страницы
  const progress = () => {
    const start = footer.getBoundingClientRect().top + scrollY - innerHeight;
    const end = document.documentElement.scrollHeight - innerHeight;
    if (end - start <= 1) return 1; // прокручивать нечего — сразу финал
    return clamp01((scrollY - start) / (end - start));
  };

  const draw = () => {
    ticking = false;
    if (!ready) return;
    const cw = canvas.width;
    const ch = canvas.height;
    // кадр по ширине сцены, но фигура целиком помещается по высоте
    const fh = Math.min(cw * RATIO, ch / FIGURE);
    const fw = fh / RATIO;
    const x = (cw - fw) / 2;
    const ground = ch - FEET * fh; // y кадра, когда ноги на полу

    const p = progress();
    let i;
    let y;
    if (p < P_IMPACT) {
      const q = p / P_IMPACT;
      i = Math.round(q * IMPACT);
      // падение с ускорением: стартует чуть выше сцены (голова уже видна
      // в начале скролла), разгоняется к полу
      const top = -fh * 0.55;
      y = top + (ground - top) * Math.pow(q, 1.6);
    } else {
      const r = (p - P_IMPACT) / (1 - P_IMPACT);
      i = IMPACT + Math.round(r * (COUNT - 1 - IMPACT));
      y = ground;
    }

    ctx.clearRect(0, 0, cw, ch);
    const img = frames[i];
    if (img && img.naturalWidth) ctx.drawImage(img, x, y, fw, fh);
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(draw);
  };

  // canvas — в пикселях устройства; на экране размер задаёт CSS (vw)
  const resize = () => {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    draw();
  };

  const load = () => {
    let left = COUNT;
    for (let i = 0; i < COUNT; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = img.onerror = () => {
        left -= 1;
        if (left === 0) {
          ready = true;
          resize();
          stage.classList.add('is-ready');
        }
      };
      img.src = path(i);
      frames.push(img);
    }
  };

  // грузим кадры, когда до футера остаётся полтора экрана
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      load();
    },
    { rootMargin: '150% 0px' }
  );
  near.observe(footer);

  window.addEventListener('scroll', onScroll, { passive: true });
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });
})();
