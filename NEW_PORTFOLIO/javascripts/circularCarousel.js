// ===================== 3D-КАРУСЕЛЬ КЕЙСОВ =====================
// Порт React Bits <CircularCarousel /> (форма «cylinder») на ванильный JS.
// Данные берутся из сетки карточек [data-carousel-source] в index.html:
// карусель строится поверх неё, а сетка прячется. Нет JS — остаётся сетка.
// Кольцо медленно крутится, при наведении плавно замирает, клик по карточке
// открывает кейс. Все длины — в vw (правило проекта): пиксели замеров и
// указателя переводятся через 100 / innerWidth.
(() => {
  const source = document.querySelector('[data-carousel-source]');
  if (!source) return;
  const cases = [...source.querySelectorAll('.caseCard')].map((card) => ({
    href: card.getAttribute('href'),
    src: card.querySelector('img').getAttribute('src'),
    alt: card.querySelector('img').getAttribute('alt') || '',
    title: card.querySelector('.caseCard__title').textContent.trim(),
    tag: card.querySelector('.caseCard__tag').textContent.trim(),
  }));
  if (cases.length < 2) return;

  // ---------- настройки ----------
  const TILT = -5; // наклон камеры, градусы
  const CURVE = 1; // насколько карточки изгибаются по кольцу (0…1)
  const TILES = 8; // полос на карточку — из них собирается изгиб
  const OVERLAP = 0.17; // нахлёст полос, vw — чтобы не было щелей
  const DRAG_THRESHOLD = 0.35; // сдвиг, после которого нажатие считается перетаскиванием, vw
  const SPRING = 118;
  const SETTLE_SPEED = 9;
  const INTRO_LENGTH = 1400; // интро «rise»: карточки выезжают снизу по очереди
  const SPEED = 10; // скорость вращения, градусы в секунду
  const MOMENTUM = 0.6;
  const PARALLAX = 0.3;
  const STRETCH = 0.5;
  const DEPTH_FADE = 0.55;
  const INNER_SHADE = 0.6;
  const ASPECT = 124 / 175; // пропорция обложек
  const TO_RAD = Math.PI / 180;

  // Размеры по раскладке. На мобилке кейсы не дублируются: кольцо из 12 крупных
  // карточек не влезло бы в ширину экрана
  const mobileQuery = matchMedia('(max-width: 700px)');
  const layoutFor = (mobile) =>
    mobile
      ? { cardW: 40, gap: 4, repeat: 1, captionSpace: 18, radius: 4.27 }
      : { cardW: 17, gap: 1.74, repeat: 2, captionSpace: 6.5, radius: 1.67 };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;
  const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
  const pxToVw = (px) => (px * 100) / innerWidth;
  const rotateX = (p, deg) => {
    const r = deg * TO_RAD;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  };
  const rotateY = (p, deg) => {
    const r = deg * TO_RAD;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  };

  // ---------- разметка ----------
  const el = (tag, className, attrs = {}) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  };

  const root = el('div', 'circularCarousel', {
    role: 'region',
    'aria-roledescription': 'carousel',
    'aria-label': 'Кейсы по комдизу',
    tabindex: '0',
  });
  const view = el('div', 'circularCarousel__view');
  const stage = el('div', 'circularCarousel__stage');
  const camera = el('div', 'circularCarousel__camera');
  const ring = el('div', 'circularCarousel__ring');
  camera.appendChild(ring);
  stage.appendChild(camera);
  view.appendChild(stage);
  root.appendChild(view);

  // подпись под кольцом: название, тег и номер передней карточки
  const caption = el('div', 'circularCarousel__caption', { 'aria-hidden': 'true' });
  const captionTitle = el('span', 'circularCarousel__title');
  const captionCount = el('span', 'circularCarousel__count');
  const digits = el('span', 'circularCarousel__digits');
  const reels = [0, 1].map(() => {
    const digit = el('span', 'circularCarousel__digit');
    const reel = el('span', 'circularCarousel__reel');
    reel.innerHTML = '0123456789'
      .split('')
      .map((n) => `<span>${n}</span>`)
      .join('');
    digit.appendChild(reel);
    digits.appendChild(digit);
    return reel;
  });
  const total = el('span');
  total.textContent = String(cases.length).padStart(2, '0');
  const slash = el('span', 'circularCarousel__slash');
  slash.textContent = '/';
  captionCount.append(digits, slash, total);
  caption.append(captionTitle, captionCount);
  root.appendChild(caption);

  const live = el('div', 'circularCarousel__live', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  root.appendChild(live);

  source.parentNode.insertBefore(root, source);
  source.hidden = true;

  // ---------- состояние ----------
  const state = {
    angle: 0,
    velocity: 0,
    target: null,
    dir: -1, // передние карточки едут влево
    press: null,
    drag: false,
    hover: false,
    pointer: { inside: false, x: 0, y: 0 },
    yaw: 0,
    pitch: 0,
    intro: null,
    introDone: false,
    ready: false,
    suppressClick: false,
    wheelTimer: 0,
    fit: 1,
    shift: 0,
    drop: 0,
    last: 0,
    active: -1,
  };

  let g = null; // геометрия текущей раскладки (всё в vw)
  let items = [];
  let cardEls = [];

  // ---------- геометрия и сборка кольца ----------
  const build = () => {
    const L = layoutFor(mobileQuery.matches);
    items = Array.from({ length: L.repeat }, () => cases).flat();
    const count = items.length;
    const cardW = L.cardW;
    const cardH = cardW / ASPECT;
    const step = 360 / count;
    const n = Math.max(count, 3);
    const pitch = cardW + L.gap;
    const chord = pitch / (2 * Math.sin(Math.PI / n));
    const arc = (n * pitch) / (2 * Math.PI);
    const radius = Math.max(chord + (arc - chord) * CURVE, cardW * 0.6);
    // камера: как в оригинале 2500px при карточке 220px
    const perspective = cardW * 11.4;

    // карточка собирается из вертикальных полос, повёрнутых по дуге кольца
    const bend = radius / CURVE;
    const length = cardW / TILES;
    const tiles = Array.from({ length: TILES }, (_, index) => {
      const start = index * length - (index > 0 ? OVERLAP / 2 : 0);
      const end = (index + 1) * length + (index < TILES - 1 ? OVERLAP / 2 : 0);
      const center = (start + end) / 2 - cardW / 2;
      const alpha = center / bend;
      const shift = bend * Math.sin(alpha);
      const depth = -bend * (1 - Math.cos(alpha));
      const turn = (alpha * 180) / Math.PI;
      return {
        index,
        start,
        end,
        size: end - start,
        move: `translate3d(${shift}vw, 0, ${depth}vw) rotateY(${turn}deg)`,
      };
    });

    g = { ...L, count, cardW, cardH, step, radius, perspective };

    root.style.setProperty('--cc-radius', `${L.radius}vw`);
    root.style.setProperty('--cc-fade', getComputedStyle(document.body).getPropertyValue('--hero-bg').trim() || '#f3f3f2');
    root.style.setProperty('--cc-inner', (1 - INNER_SHADE).toFixed(3));

    const tile = (item, t, back) => {
      const strip = back ? TILES - 1 - t.index : t.index;
      const r = 'var(--cc-radius)';
      const first = strip === 0;
      const last = strip === TILES - 1;
      const offset = back ? cardW - t.end : t.start;
      const node = el('div', 'circularCarousel__tile', { 'aria-hidden': 'true' });
      node.style.cssText =
        `left:${-t.size / 2}vw;top:${-cardH / 2}vw;width:${t.size}vw;height:${cardH}vw;` +
        `transform:${t.move}${back ? ' rotateY(180deg)' : ''}`;
      const frame = el('div', 'circularCarousel__frame');
      frame.style.height = `${cardH}vw`;
      frame.style.borderRadius = `${first ? r : 0} ${last ? r : 0} ${last ? r : 0} ${first ? r : 0}`;
      const img = el('img', 'circularCarousel__photo', { alt: '', draggable: 'false', decoding: 'async' });
      img.src = item.src;
      img.style.cssText = `left:${-offset}vw;top:0;width:${cardW}vw;height:${cardH}vw`;
      frame.appendChild(img);
      if (back) frame.appendChild(el('div', 'circularCarousel__inner'));
      frame.appendChild(el('div', 'circularCarousel__shade'));
      node.appendChild(frame);
      return node;
    };

    ring.textContent = '';
    cardEls = items.map((item, index) => {
      // карточка — ссылка: работают и клик, и «открыть в новой вкладке»
      const card = el('a', 'circularCarousel__card', {
        href: item.href,
        'data-index': index,
        tabindex: '-1',
        draggable: 'false',
        'aria-label': `${item.title}, ${(index % cases.length) + 1} из ${cases.length}`,
      });
      tiles.forEach((t) => card.appendChild(tile(item, t, false)));
      tiles.forEach((t) => card.appendChild(tile(item, t, true)));
      ring.appendChild(card);
      return card;
    });

    state.angle = 0;
    state.velocity = 0;
    state.target = null;
    state.active = -1;
  };

  // ---------- вписывание кольца в контейнер ----------
  const measure = () => {
    const rect = root.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const W = pxToVw(rect.width);
    const H = pxToVw(rect.height);
    const room = g.captionSpace;
    const width = W * 0.94;
    const height = (H - room) * 0.92;
    const P = g.perspective;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const corners = [
      [-g.cardW / 2, -g.cardH / 2],
      [g.cardW / 2, -g.cardH / 2],
      [-g.cardW / 2, g.cardH / 2],
      [g.cardW / 2, g.cardH / 2],
    ];
    for (let a = -180; a <= 180; a += 7.5) {
      for (const [cx, cy] of corners) {
        let p = rotateX(rotateY([cx, cy, g.radius], a), TILT);
        p = [p[0], p[1], p[2] - g.radius];
        if (p[2] >= P * 0.95) continue;
        const k = P / (P - p[2]);
        minX = Math.min(minX, p[0] * k);
        maxX = Math.max(maxX, p[0] * k);
        minY = Math.min(minY, p[1] * k);
        maxY = Math.max(maxY, p[1] * k);
      }
    }
    const fit = Math.min(1, width / Math.max(maxX - minX, 0.01), height / Math.max(maxY - minY, 0.01));
    state.fit = fit;
    state.shift = -((minY + maxY) / 2) * fit - room / 2;
    state.drop = (H / fit) * 0.55 + g.cardH;
    stage.style.perspective = `${P}vw`;
    stage.style.transform = `translate3d(0, ${state.shift}vw, 0) scale(${fit})`;
  };

  // ---------- физика ----------
  const nearest = (angle) => Math.round(angle / g.step) * g.step;

  const introLift = (elapsed, base) => {
    if (!state.intro) return 0;
    const reach = Math.abs(wrap(base + state.angle));
    const delay = (reach / 180) * 480;
    const p = easeOutQuint(clamp((elapsed - delay) / 900, 0, 1));
    return (1 - p) * state.drop;
  };

  const advance = (dt, now) => {
    if (!state.introDone && state.ready) {
      if (!state.intro) {
        if (reduced) state.introDone = true;
        else state.intro = { start: now };
      }
      if (state.intro && now - state.intro.start >= INTRO_LENGTH) {
        state.intro = null;
        state.introDone = true;
      }
    }

    const paused = state.hover || state.drag;
    const cruise = !reduced && !paused && !state.intro ? SPEED * state.dir : 0;
    let busy = Boolean(state.intro) || state.drag;

    if (state.drag || state.intro) {
      if (!state.drag) state.velocity = 0;
    } else if (state.target !== null) {
      // пружина доводит кольцо до карточки
      let remaining = dt;
      const damping = 2 * Math.sqrt(SPRING);
      while (remaining > 0) {
        const h = Math.min(remaining, 1 / 240);
        const accel = SPRING * (state.target - state.angle) - damping * state.velocity;
        state.velocity += accel * h;
        state.angle += state.velocity * h;
        remaining -= h;
      }
      if (Math.abs(state.target - state.angle) < 0.004 && Math.abs(state.velocity) < 0.03) {
        state.angle = state.target;
        state.velocity = 0;
        state.target = null;
      }
      busy = true;
    } else {
      // скорость плавно стремится к крейсерской (или к нулю при наведении)
      const tau = 0.18 + MOMENTUM * 1.5;
      state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / tau));
      state.angle += state.velocity * dt;
      // остановились — доводим до ближайшей карточки (если уже на ней — цикл засыпает)
      if (cruise === 0 && Math.abs(state.velocity) < SETTLE_SPEED && Math.abs(nearest(state.angle) - state.angle) > 0.004) {
        state.target = nearest(state.angle);
      }
      busy = busy || cruise !== 0 || Math.abs(state.velocity) > 0.01 || state.target !== null;
    }

    // камера чуть наклоняется к курсору
    const parallax = reduced ? 0 : PARALLAX;
    const ease = 1 - Math.exp(-dt / 0.35);
    const aimYaw = state.pointer.inside ? state.pointer.x * parallax * 9 : 0;
    const aimPitch = state.pointer.inside ? -state.pointer.y * parallax * 6 : 0;
    state.yaw += (aimYaw - state.yaw) * ease;
    state.pitch += (aimPitch - state.pitch) * ease;
    if (Math.abs(aimYaw - state.yaw) > 0.01 || Math.abs(aimPitch - state.pitch) > 0.01) busy = true;

    return busy;
  };

  const setActive = (index) => {
    state.active = index;
    const item = cases[index % cases.length];
    captionTitle.innerHTML = '';
    captionTitle.append(item.title);
    const sub = el('span', 'circularCarousel__subtitle');
    sub.textContent = item.tag;
    captionTitle.appendChild(sub);
    // перезапуск анимации появления подписи
    captionTitle.style.animation = 'none';
    void captionTitle.offsetWidth;
    captionTitle.style.animation = '';
    String((index % cases.length) + 1)
      .padStart(2, '0')
      .split('')
      .forEach((d, i) => (reels[i].style.transform = `translateY(${-Number(d) * 10}%)`));
    live.textContent = `${item.title}, ${(index % cases.length) + 1} из ${cases.length}`;
  };

  const render = (now) => {
    const elapsed = state.intro ? now - state.intro.start : 0;
    const swell = 1 + (reduced ? 0 : STRETCH) * 0.12 * Math.min(1, Math.abs(state.velocity) / 420);
    const R = g.radius * swell;
    camera.style.transform = `translate3d(0, 0, ${-R}vw) rotateX(${TILT + state.pitch}deg) rotateY(${state.yaw}deg)`;
    ring.style.transform = `rotateY(${state.angle}deg)`;

    for (let index = 0; index < g.count; index++) {
      const card = cardEls[index];
      const base = index * g.step;
      const lift = introLift(elapsed, base);
      card.style.transform = `rotateY(${base}deg) translateZ(${R}vw)${lift ? ` translateY(${lift}vw)` : ''}`;
      const facing = Math.cos(wrap(base + state.angle) * TO_RAD);
      card.style.setProperty('--cc-depth', (DEPTH_FADE * Math.pow((1 - facing) / 2, 1.25)).toFixed(3));
    }

    const index = ((Math.round(-state.angle / g.step) % g.count) + g.count) % g.count || 0;
    if (index !== state.active) setActive(index);
  };

  // ---------- цикл ----------
  let raf = 0;
  let visible = true;

  const frame = (now) => {
    raf = 0;
    const dt = state.last ? Math.min((now - state.last) / 1000, 0.05) : 1 / 60;
    state.last = now;
    const busy = advance(dt, now);
    render(now);
    if (busy && visible && !document.hidden) raf = requestAnimationFrame(frame);
    else state.last = 0;
  };

  const wake = () => {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    state.last = 0;
  };

  // ---------- указатель ----------
  const updatePointer = (e) => {
    const rect = root.getBoundingClientRect();
    state.pointer.x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    state.pointer.y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };

  root.addEventListener('pointerdown', (e) => {
    state.suppressClick = false;
    if (e.button !== 0) return;
    state.press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      angle: state.angle,
      moved: false,
      origin: 0,
      samples: [{ time: performance.now(), angle: state.angle }],
    };
  });

  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      state.pointer.inside = true;
      updatePointer(e);
    }
    const press = state.press;
    if (!press || press.id !== e.pointerId) {
      wake();
      return;
    }
    const delta = pxToVw(e.clientX - press.x);
    const cross = pxToVw(e.clientY - press.y);
    if (!press.moved) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      // на таче вертикальный жест — это скролл страницы, а не вращение
      if (Math.abs(cross) > Math.abs(delta) * 1.2 && e.pointerType !== 'mouse') {
        state.press = null;
        return;
      }
      press.moved = true;
      press.origin = delta;
      state.drag = true;
      state.target = null;
      state.velocity = 0;
      root.setAttribute('data-dragging', '');
      try {
        root.setPointerCapture(e.pointerId);
      } catch {}
    }
    const perVw = 180 / (Math.PI * g.radius * state.fit);
    state.angle = press.angle + (delta - press.origin) * perVw;
    const now = performance.now();
    press.samples.push({ time: now, angle: state.angle });
    while (press.samples.length > 2 && now - press.samples[0].time > 110) press.samples.shift();
    wake();
  });

  const release = (e) => {
    const press = state.press;
    if (!press || press.id !== e.pointerId) return;
    state.press = null;
    if (!press.moved) return;
    state.drag = false;
    root.removeAttribute('data-dragging');
    state.suppressClick = true;
    const first = press.samples[0];
    const last = press.samples[press.samples.length - 1];
    const span = (last.time - first.time) / 1000;
    const velocity = span > 0.008 ? clamp((last.angle - first.angle) / span, -1400, 1400) : 0;
    state.velocity = velocity;
    // бросок задаёт новое направление вращения
    if (Math.abs(velocity) > 60) state.dir = Math.sign(velocity);
    const coasting = !reduced && !(state.hover && e.pointerType === 'mouse');
    if (!coasting) {
      const tau = 0.18 + MOMENTUM * 1.5;
      state.target = Math.round((state.angle + velocity * tau * 0.55) / g.step) * g.step;
    }
    wake();
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);

  // наведение мышью — кольцо плавно замирает
  root.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    state.hover = true;
    wake();
  });
  root.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') {
      state.hover = false;
      state.pointer.inside = false;
    }
    wake();
  });

  // клик по карточке — переход по её ссылке; после перетаскивания — не переходим
  root.addEventListener('click', (e) => {
    if (state.suppressClick) {
      state.suppressClick = false;
      e.preventDefault();
    }
  });

  root.addEventListener('dragstart', (e) => e.preventDefault());

  // клавиатура: стрелки листают, Enter открывает кейс спереди
  const stepBy = (delta) => {
    const base = state.target ?? nearest(state.angle);
    state.target = base - delta * g.step;
    wake();
  };
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') stepBy(1);
    else if (e.key === 'ArrowLeft') stepBy(-1);
    else if (e.key === 'Enter' || e.key === ' ') location.href = items[Math.max(0, state.active)].href;
    else return;
    e.preventDefault();
  });

  // горизонтальная прокрутка трекпадом крутит кольцо
  root.addEventListener(
    'wheel',
    (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
      if (!delta) return;
      e.preventDefault();
      const perVw = 180 / (Math.PI * g.radius * state.fit);
      state.target = null;
      state.angle -= pxToVw(delta) * perVw;
      state.velocity = -pxToVw(delta) * perVw * 30;
      clearTimeout(state.wheelTimer);
      state.wheelTimer = setTimeout(() => {
        state.target = nearest(state.angle + state.velocity * 0.12);
        wake();
      }, 140);
      wake();
    },
    { passive: false }
  );

  // ---------- видимость и размеры ----------
  new ResizeObserver(() => {
    measure();
    wake();
  }).observe(root);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
    else stop();
  }).observe(root);

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : wake()));

  // переход мобилка ↔ десктоп — пересобираем кольцо под новые размеры
  mobileQuery.addEventListener('change', () => {
    build();
    measure();
    render(performance.now());
    wake();
  });

  // ---------- старт: ждём обложки, потом интро ----------
  build();
  measure();
  render(performance.now());

  const load = (src) =>
    new Promise((resolve) => {
      const image = new Image();
      image.onload = () => (image.decode ? image.decode().then(resolve, resolve) : resolve());
      image.onerror = resolve;
      image.src = src;
    });
  Promise.race([Promise.all(cases.map((c) => load(c.src))), new Promise((r) => setTimeout(r, 2400))]).then(() => {
    state.ready = true;
    root.setAttribute('data-ready', '');
    wake();
  });
})();
