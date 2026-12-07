// Перевод строк в JS: i18n.js (если подключён) выбирает русский или английский
const T = (ru, en) => (window.I18N ? I18N.t(ru, en) : ru);

// Есть JS — можно прятать блоки до появления (см. animation.css)
document.documentElement.classList.add('js');

// ===================== ГЕРОЙ: ПЕРСОНАЖ СЛЕДИТ ЗА КУРСОРОМ =====================
// Десктоп с мышью — голова поворачивается за курсором.
// Мобилка / тач / узкое окно — персонаж крутится сам, как видео, на тапы не реагирует.
// Кадры — кусок видео source/hero-turn.mp4 (4.2–7.6 с, 24 fps), нарезанный
// tools/extract-frames.swift: кадр 0 — взгляд ¾ влево, FRONT — анфас, последний — ¾ вправо.
// Если видео поменяется — перенарезать и поправить константы ниже.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero__character');
  if (!hero || !canvas) return;

  const FRAME_PATH = 'images/hero/frames/frame_';
  const FRAME_COUNT = 83;
  const FRONT = 43; // анфас
  const LEFT_MAX = 0; // крайний кадр, когда курсор у левого края
  const RIGHT_MAX = 82; // крайний кадр справа
  const EASE = 0.1; // инерция поворота: чем меньше, тем плавнее
  const FPS = 24; // скорость проигрывания на мобилке — как у исходного видео

  const ctx = canvas.getContext('2d');
  // Слежение за курсором — только на десктопной раскладке с мышью
  const followQuery = matchMedia('(min-width: 701px) and (hover: hover) and (pointer: fine)');
  let follow = followQuery.matches;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const images = new Array(FRAME_COUNT);
  let current = FRONT;
  let target = FRONT;
  let drawn = -1;
  let rafId = 0;
  let visible = true;

  // Положение (−1…1) → номер кадра; центр экрана — ровно анфас
  const frameFor = (nx) =>
    nx < 0 ? FRONT + nx * (FRONT - LEFT_MAX) : FRONT + nx * (RIGHT_MAX - FRONT);

  // Ближайший уже загруженный кадр — пока догружаются остальные
  const nearestLoaded = (i) => {
    for (let d = 0; d < FRAME_COUNT; d++) {
      if (images[i - d]) return i - d;
      if (images[i + d]) return i + d;
    }
    return -1;
  };

  const draw = () => {
    const i = nearestLoaded(Math.round(current));
    if (i < 0 || i === drawn) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(images[i], 0, 0, canvas.width, canvas.height);
    drawn = i;
  };

  // Режим «видео»: кадры подряд ¾ влево → ¾ вправо и обратно, без пауз
  const playFrame = (time) => {
    const span = RIGHT_MAX - LEFT_MAX;
    const f = ((time / 1000) * FPS) % (span * 2);
    return LEFT_MAX + (f < span ? f : span * 2 - f);
  };

  const tick = (time) => {
    rafId = 0;
    if (!visible) return;

    if (follow) {
      current += (target - current) * EASE;
      if (Math.abs(target - current) < 0.01) current = target;
    } else {
      current = playFrame(time);
    }
    draw();

    // на десктопе цикл засыпает, когда поворот догнал курсор
    if (!follow || current !== target) rafId = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (!rafId && !reducedMotion) rafId = requestAnimationFrame(tick);
  };

  // Загрузка: сначала анфас, затем остальные кадры от центра к краям
  const load = (i) => {
    const img = new Image();
    img.src = FRAME_PATH + String(i).padStart(3, '0') + '.jpg';
    return img
      .decode()
      .then(() => {
        images[i] = img;
        drawn = -1; // мог появиться кадр ближе к нужному
        draw();
      })
      .catch(() => {});
  };

  load(FRONT).then(() => {
    canvas.style.backgroundImage = 'none';
    if (reducedMotion) return;
    for (let d = 1; d < FRAME_COUNT; d++) {
      if (FRONT - d >= 0) load(FRONT - d);
      if (FRONT + d < FRAME_COUNT) load(FRONT + d);
    }
    wake();
  });

  if (reducedMotion) return;

  const lookAt = (nx, ny) => {
    target = frameFor(nx);
    hero.style.setProperty('--look-x', nx.toFixed(3));
    hero.style.setProperty('--look-y', ny.toFixed(3));
    wake();
  };

  // Касания и тапы персонажа не двигают — только мышь на десктопе
  window.addEventListener('pointermove', (e) => {
    if (!follow || e.pointerType !== 'mouse') return;
    const nx = Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, (e.clientY / innerHeight) * 2 - 1));
    lookAt(nx, ny);
  });

  // курсор ушёл из окна — плавно возвращаемся в анфас
  document.documentElement.addEventListener('mouseleave', () => {
    if (follow) lookAt(0, 0);
  });

  // Окно сузили до мобильной раскладки или расширили обратно — меняем режим на лету
  followQuery.addEventListener('change', (e) => {
    follow = e.matches;
    current = FRONT;
    lookAt(0, 0);
  });

  // Герой за пределами экрана или целиком накрыт «Обо мне» — анимацию не крутим.
  // Герой sticky и формально всегда в кадре, поэтому накрытие проверяем отдельно
  const about = document.querySelector('.about');
  let inView = true;
  let covered = false;
  const updateVisible = () => {
    const was = visible;
    visible = inView && !covered;
    if (visible && !was) wake();
  };
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateVisible();
  }).observe(hero);
  if (about) {
    const checkCovered = () => {
      covered = about.getBoundingClientRect().top <= 0;
      updateVisible();
    };
    window.addEventListener('scroll', checkCovered, { passive: true });
    checkCovered();
  }
})();

// ===================== ГЕРОЙ ВЫШЕ ЭКРАНА =====================
// Герой sticky с top: 0. Если он выше окна (низкий телефон), его низ навсегда
// остался бы под «Обо мне» — поднимаем точку залипания на разницу, в vw
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const update = () => {
    const overflow = hero.offsetHeight - innerHeight;
    hero.style.setProperty('--hero-top', overflow > 0 ? `${(-overflow / innerWidth) * 100}vw` : '0');
  };
  new ResizeObserver(update).observe(hero);
  window.addEventListener('resize', update);
})();

// ===================== ВЕТКА ДОСТИЖЕНИЙ =====================
// Одна линия через центры кружков: вниз → скруглённый поворот → вбок →
// поворот → вниз в следующий кружок. Один путь — без стыков между кусками.
// Замер через offsetLeft/offsetTop, чтобы сдвиг анимации появления не мешал.
(() => {
  const branch = document.querySelector('.branch');
  const svg = branch && branch.querySelector('.branch__line');
  if (!svg) return;
  const path = svg.querySelector('path');
  const items = [...branch.querySelectorAll('.branch__item')];

  const draw = () => {
    const w = branch.clientWidth;
    const h = branch.clientHeight;
    const dots = items.map((li) => {
      const icon = li.querySelector('.branch__icon');
      return {
        x: li.offsetLeft + icon.offsetLeft + icon.offsetWidth / 2,
        y: li.offsetTop + icon.offsetTop + icon.offsetHeight / 2,
        top: li.offsetTop,
        bottom: li.offsetTop + li.offsetHeight,
      };
    });

    let d = '';
    for (let i = 0; i < dots.length - 1; i++) {
      const a = dots[i];
      const b = dots[i + 1];
      const mid = (a.bottom + b.top) / 2;
      const dir = Math.sign(b.x - a.x); // 1 — линия идёт вправо, −1 — влево
      const r = Math.min((b.top - a.bottom) / 2, Math.abs(b.x - a.x) / 2);
      // направление дуг: вниз→вбок и вбок→вниз поворачивают в разные стороны
      const s1 = dir > 0 ? 0 : 1;
      const s2 = dir > 0 ? 1 : 0;
      d +=
        `M${a.x} ${a.y}V${mid - r}` +
        `A${r} ${r} 0 0 ${s1} ${a.x + dir * r} ${mid}` +
        `H${b.x - dir * r}` +
        `A${r} ${r} 0 0 ${s2} ${b.x} ${mid + r}` +
        `V${b.y}`;
    }

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', d);
  };

  draw();
  // ресайз, переносы строк, переход мобилка ↔ десктоп
  new ResizeObserver(draw).observe(branch);
  // Manrope догружается и меняет высоту строк
  document.fonts.ready.then(draw);
})();

// ===================== КЕЙСЫ: ПЕРЕКЛЮЧАТЕЛЬ =====================
// «Комдизайн / UX/UI»: вкладка показывает свою панель, таблетка едет под активную.
// Стрелки ←/→ переключают вкладки (стандартное поведение tablist)
(() => {
  const list = document.querySelector('.casesTabs');
  if (!list) return;
  const tabs = [...list.querySelectorAll('[role="tab"]')];

  const select = (index, focus) => {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', active);
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
    // лид над списком — свой у каждой вкладки (data-lead = id панели)
    const panelId = tabs[index].getAttribute('aria-controls');
    document.querySelectorAll('.casesV2__lead[data-lead]').forEach((lead) => {
      lead.hidden = lead.dataset.lead !== panelId;
    });
    list.style.setProperty('--active', index);
    if (focus) tabs[index].focus();
  };

  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
  list.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const current = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    select((current + step + tabs.length) % tabs.length, true);
  });

  // #vibe в адресе (пункт меню, «← Все проекты» со страниц вайб-кода)
  // сразу открывает свою вкладку и прокручивает к кейсам
  const openFromHash = () => {
    const index = tabs.findIndex((tab) => tab.id === 'tab-' + location.hash.slice(1));
    if (index < 0) return;
    select(index);
    document.getElementById('cases')?.scrollIntoView();
  };
  openFromHash();
  addEventListener('hashchange', openFromHash);
})();

// ===================== СЛАЙДЕРЫ НА СТРАНИЦАХ КЕЙСОВ =====================
// Перенесено со старого сайта: стрелки по бокам и точки-индикатор снизу.
// Обёртка и контролы добавляются к любому .caseStory__slider из разметки
document.querySelectorAll('.caseStory__slider').forEach((slider) => {
  const slides = [...slider.children];
  if (slides.length < 2) return;

  const wrap = document.createElement('div');
  wrap.className = 'caseStory__sliderWrap';
  slider.parentNode.insertBefore(wrap, slider);
  wrap.appendChild(slider);

  const CHEVRON = {
    prev: '<polyline points="15 18 9 12 15 6" />',
    next: '<polyline points="9 18 15 12 9 6" />'
  };
  const makeBtn = (dir, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'caseStory__sliderBtn caseStory__sliderBtn--' + dir;
    b.setAttribute('aria-label', label);
    b.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' +
      CHEVRON[dir] +
      '</svg>';
    wrap.appendChild(b);
    return b;
  };
  const prev = makeBtn('prev', T('Предыдущий слайд', 'Previous slide'));
  const next = makeBtn('next', T('Следующий слайд', 'Next slide'));

  const dotsBox = document.createElement('div');
  dotsBox.className = 'caseStory__sliderDots';
  const dots = slides.map((_, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'caseStory__dot';
    d.setAttribute('aria-label', T('Слайд ', 'Slide ') + (i + 1));
    d.addEventListener('click', () =>
      slider.scrollTo({ left: slider.clientWidth * i, behavior: 'smooth' })
    );
    dotsBox.appendChild(d);
    return d;
  });
  wrap.appendChild(dotsBox);

  const last = slides.length - 1;
  const activeIndex = () =>
    Math.max(0, Math.min(last, Math.round(slider.scrollLeft / slider.clientWidth)));
  const goTo = (i) =>
    slider.scrollTo({ left: slider.clientWidth * i, behavior: 'smooth' });
  const sync = () => {
    const idx = activeIndex();
    dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
  };
  // на краю слайдер перематывается по кругу: вперёд с последнего →
  // на первый, назад с первого → на последний
  prev.addEventListener('click', () => {
    const idx = activeIndex();
    goTo(idx <= 0 ? last : idx - 1);
  });
  next.addEventListener('click', () => {
    const idx = activeIndex();
    goTo(idx >= last ? 0 : idx + 1);
  });
  let sliderRaf = false;
  slider.addEventListener(
    'scroll',
    () => {
      if (sliderRaf) return;
      sliderRaf = true;
      requestAnimationFrame(() => {
        sliderRaf = false;
        sync();
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', sync);
  sync();
});

// ===================== ПОЯВЛЕНИЕ ПРИ СКРОЛЛЕ =====================
(() => {
  const items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0% 0% -12% 0%' }
  );
  items.forEach((el) => observer.observe(el));
})();

// ===================== ПЛЕЕР НА СТРАНИЦАХ КЕЙСОВ =====================
// .casePlayer[data-player="site"] — живой сайт в окне браузера. iframe
// создаётся только по кнопке «Запустить», чтобы чужой сайт (со звуком,
// анимациями и весом) не грузился вместе с кейсом. «Десктоп / Мобилка»
// переключает ширину экрана классом is-mobile, «↻» перезагружает сайт.
document.querySelectorAll('.casePlayer[data-player="site"]').forEach((player) => {
  const screen = player.querySelector('.casePlayer__screen');
  const start = player.querySelector('.casePlayer__start');
  const reload = player.querySelector('.casePlayer__reload');
  // data-live — адрес демо на сайте. Нужен, когда страницу открыли с диска
  // (file://): демо GG UP и TIB ссылаются на файлы от корня сайта, а Clearframe —
  // ES-модуль, поэтому с диска они не запускаются и берутся с iloveilyalang.com
  // ?lang= — прототип открывается на языке сайта (кто не понимает параметр, его не заметит)
  const rawSrc =
    location.protocol === 'file:' && player.dataset.live ? player.dataset.live : player.dataset.src;
  const src = window.I18N ? I18N.withLang(rawSrc) : rawSrc;
  const openLink = player.querySelector('.casePlayer__open');
  if (openLink) openLink.href = src;
  let frame = null;

  const launch = () => {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.src = src;
    frame.title = player.dataset.title || T('Сайт проекта', 'Project website');
    frame.allow = 'autoplay; fullscreen';
    frame.loading = 'lazy';
    screen.replaceChildren(frame);
    player.classList.add('is-live');
  };
  start.addEventListener('click', launch);

  reload.addEventListener('click', () => {
    if (!frame) return launch();
    frame.src = src; // перезапуск с начала
  });

  player.querySelectorAll('.casePlayer__mode').forEach((btn) => {
    btn.addEventListener('click', () => {
      player.classList.toggle('is-mobile', btn.dataset.mode === 'mobile');
      player.querySelectorAll('.casePlayer__mode').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === btn))
      );
    });
  });
});

// .casePlayer[data-player="phone"] — экраны приложения листаются в рамке
// телефона. Справа список экранов (клик — перейти), снизу полоса прогресса.
// Автопрокрутка идёт, только пока плеер на экране; наведение мыши, фокус
// и кнопка «Пауза» её останавливают. При prefers-reduced-motion — вручную.
document.querySelectorAll('.casePlayer[data-player="phone"]').forEach((player) => {
  const slides = [...player.querySelectorAll('.casePlayer__slide')];
  const items = [...player.querySelectorAll('.casePlayer__item')];
  const bar = player.querySelector('.casePlayer__progress i');
  const toggle = player.querySelector('[data-act="toggle"]');
  if (slides.length < 2) return;

  const DUR = 3500; // мс на экран
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  player.style.setProperty('--dur', DUR + 'ms');

  let index = 0;
  let timer = 0;
  let visible = false;
  let hovered = false;
  let stopped = reduce; // остановлено кнопкой или настройкой системы

  const running = () => visible && !hovered && !stopped;

  const restartBar = () => {
    bar.classList.remove('is-running');
    void bar.offsetWidth; // перезапуск CSS-анимации
    if (running()) bar.classList.add('is-running');
  };

  const show = (i) => {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, k) => {
      s.classList.toggle('is-active', k === index);
      if (k === index) s.scrollTop = 0;
    });
    items.forEach((b, k) => b.setAttribute('aria-current', String(k === index)));
    // в мобильной строке чипов активный экран подкручивается в видимую часть
    const cur = items[index];
    const list = cur && cur.parentElement && cur.parentElement.parentElement;
    if (list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: cur.offsetLeft - list.clientWidth / 2 + cur.offsetWidth / 2, behavior: 'smooth' });
    }
    schedule();
  };

  const schedule = () => {
    clearTimeout(timer);
    player.classList.toggle('is-paused', !running());
    restartBar();
    if (running()) timer = setTimeout(() => show(index + 1), DUR);
  };

  items.forEach((b, k) => b.addEventListener('click', () => show(k)));
  player.querySelector('[data-act="prev"]').addEventListener('click', () => show(index - 1));
  player.querySelector('[data-act="next"]').addEventListener('click', () => show(index + 1));
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    toggle.textContent = stopped ? T('Смотреть ▶', 'Play ▶') : T('Пауза ❚❚', 'Pause ❚❚');
    schedule();
  });
  toggle.textContent = stopped ? T('Смотреть ▶', 'Play ▶') : T('Пауза ❚❚', 'Pause ❚❚');

  const phone = player.querySelector('.casePlayer__phone');
  phone.addEventListener('mouseenter', () => { hovered = true; schedule(); });
  phone.addEventListener('mouseleave', () => { hovered = false; schedule(); });

  // свайп по телефону на таче
  let x0 = null;
  phone.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  phone.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    // порог свайпа — 10vw
    if (Math.abs(dx / innerWidth) * 100 > 10) show(index + (dx < 0 ? 1 : -1));
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => { visible = entry.isIntersecting; schedule(); },
      { threshold: 0.4 }
    ).observe(player);
  } else {
    visible = true;
  }
  show(0);
});

// ===================== ДЕМО ФИГУРЫ GG UP =====================
// Упрощённая главная механика приложения: каждое «Сделано» дорисовывает
// одну светящуюся линию в фигуру недели. Три слоя, как в приложении:
// важные дела — внешнее кольцо (звезда), средние — середина (круги),
// мелкие — ядро (лепестки). Дорисованная фигура «расцветает».
// Координаты — в единицах viewBox SVG (радиус фигуры = 1).
document.querySelectorAll('.ggDemo').forEach((demo) => {
  const svg = demo.querySelector('.ggDemo__svg');
  const status = demo.querySelector('.ggDemo__status');
  const taskEl = demo.querySelector('.ggDemo__task');
  const countEl = demo.querySelector('.ggDemo__count');
  const NS = 'http://www.w3.org/2000/svg';
  const TASKS = T(
    [
      'Пробежка утром', 'Сдать макет клиенту', 'Прочитать 20 страниц', 'Позвонить маме',
      'Разобрать почту', 'Тренировка', 'Созвон по проекту', 'Лечь до полуночи',
      'Сходить в магазин', 'Полить цветы', 'Дописать кейс', 'Стретчинг',
      'Убраться дома', 'Выпить 2 литра воды', 'Учить английский', 'Погулять без телефона',
      'Сделать бэкап', 'Медитация',
    ],
    [
      'Morning run', 'Send the mockup to the client', 'Read 20 pages', 'Call mom',
      'Clear the inbox', 'Workout', 'Project call', 'In bed before midnight',
      'Grocery run', 'Water the plants', 'Finish the case study', 'Stretching',
      'Clean the flat', 'Drink 2 liters of water', 'Practice English', 'A walk without the phone',
      'Make a backup', 'Meditation',
    ],
  );
  const f = (n) => n.toFixed(3);
  let week = 0;
  let lines = [];
  let done = 0;

  // генерация линий фигуры: число лучей звезды и кругов меняется по неделям
  const build = () => {
    const star = [7, 9, 8, 5][week % 4];
    const rings = [6, 5, 7, 8][week % 4];
    const petals = [5, 6, 4, 7][week % 4];
    const turn = week * 0.37;
    const out = [];
    const step = star === 8 ? 3 : 2;
    for (let i = 0; i < star; i++) {
      const a = turn + (i / star) * Math.PI * 2 - Math.PI / 2;
      const b = turn + (((i + step) % star) / star) * Math.PI * 2 - Math.PI / 2;
      out.push({ d: `M${f(Math.cos(a))} ${f(Math.sin(a))}L${f(Math.cos(b))} ${f(Math.sin(b))}`, w: 0.022, o: 1 });
    }
    for (let i = 0; i < rings; i++) {
      const a = -turn + (i / rings) * Math.PI * 2;
      const cx = Math.cos(a) * 0.52, cy = Math.sin(a) * 0.52, r = 0.17;
      out.push({ d: `M${f(cx + r)} ${f(cy)}A${r} ${r} 0 1 1 ${f(cx - r)} ${f(cy)}A${r} ${r} 0 1 1 ${f(cx + r)} ${f(cy)}`, w: 0.014, o: 0.8 });
    }
    for (let i = 0; i < petals; i++) {
      const a = turn * 2 + (i / petals) * Math.PI * 2;
      const tx = Math.cos(a) * 0.3, ty = Math.sin(a) * 0.3;
      const nx = -Math.sin(a) * 0.1, ny = Math.cos(a) * 0.1;
      out.push({ d: `M0 0Q${f(tx / 2 + nx)} ${f(ty / 2 + ny)} ${f(tx)} ${f(ty)}Q${f(tx / 2 - nx)} ${f(ty / 2 - ny)} 0 0`, w: 0.01, o: 0.6 });
    }
    return out;
  };

  const render = () => {
    const total = lines.length;
    countEl.textContent = T(`Сделано ${done} из ${total}`, `${done} of ${total} done`);
    taskEl.textContent = done < total ? T('Следующее дело: ', 'Up next: ') + TASKS[done % TASKS.length] : T('Все дела недели закрыты', 'Every task of the week is done');
    demo.classList.toggle('is-bloom', done === total);
    status.textContent = done === total ? T('Фигура расцвела · +30 монет', 'The figure bloomed · +30 coins') : '';
  };

  const draw = (k) => {
    const l = lines[k];
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', l.d);
    p.setAttribute('stroke-width', l.w);
    p.style.opacity = l.o;
    p.classList.add('ggDemo__line');
    svg.appendChild(p);
    // линия «прорисовывается» от начала к концу
    const len = p.getTotalLength();
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = len;
    requestAnimationFrame(() => { p.style.strokeDashoffset = 0; });
  };

  const reset = () => {
    svg.replaceChildren();
    lines = build();
    done = 0;
    // бледная «подсказка» — какой будет фигура целиком
    lines.forEach((l) => {
      const g = document.createElementNS(NS, 'path');
      g.setAttribute('d', l.d);
      g.setAttribute('stroke-width', l.w * 0.6);
      g.classList.add('ggDemo__ghost');
      svg.appendChild(g);
    });
    render();
  };

  const complete = () => {
    if (done >= lines.length) return;
    draw(done);
    done++;
    render();
  };

  demo.querySelector('[data-act="done"]').addEventListener('click', complete);
  demo.querySelector('[data-act="all"]').addEventListener('click', () => {
    const left = lines.length - done;
    for (let i = 0; i < left; i++) setTimeout(complete, i * 90);
  });
  demo.querySelector('[data-act="reset"]').addEventListener('click', () => {
    week++;
    reset();
  });
  reset();
  // для наглядности несколько дел уже сделано
  for (let i = 0; i < 5; i++) complete();
});
