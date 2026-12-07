// ===================== ВАРИАНТ 2: ЧАСЫ =====================
// Живые часы по Москве во всех [data-clock] (строки меток героя и «Обо мне»).
// Тикают раз в секунду и только пока хотя бы одни часы в кадре.
(() => {
  const clocks = [...document.querySelectorAll('[data-clock]')];
  if (!clocks.length) return;

  const format = new Intl.DateTimeFormat(window.I18N && I18N.lang === 'en' ? 'en-GB' : 'ru-RU', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const tick = () => {
    const text = `${format.format(new Date())} ${window.I18N && I18N.lang === 'en' ? 'MSK' : 'МСК'}`;
    clocks.forEach((clock) => (clock.textContent = text));
  };

  const visible = new Set();
  let timer = 0;
  tick();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    clearInterval(timer);
    timer = 0;
    if (visible.size) {
      tick();
      timer = setInterval(tick, 1000);
    }
  });
  clocks.forEach((clock) => observer.observe(clock));
})();
