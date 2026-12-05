// ===================== ВАРИАНТ 2: КЕЙСЫ =====================
// Строка индекса раскрывается при наведении: становится выше, и между номером
// и названием вырастает обложка кейса (анимация — в variant2.css, класс is-open).
// Зашёл на другую строку — она раскрывается, прежняя сужается; ушёл со списка —
// все сужаются. Класс ставим из JS, а не по :hover: при раскрытии строки ниже
// съезжают, и курсор не должен из-за этого «перепрыгивать» на соседнюю.
// Только для мыши; на таче и мобилке вместо раскрытия — миниатюры слева.
// Списков два — по одному на вкладку (Комдиз и UX/UI), у каждого своё состояние.
document.querySelectorAll('.casesV2__list').forEach((list) => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const DELAY = 70; // мс — при быстром проходе мышью строки не раскрываются подряд

  const rows = [...list.querySelectorAll('.casesV2__row')];
  let openRow = null;
  let timer = 0;

  const open = (row) => {
    if (row === openRow) return;
    if (openRow) openRow.classList.remove('is-open');
    if (row) row.classList.add('is-open');
    openRow = row;
    list.classList.toggle('has-open', Boolean(row));
  };

  rows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      clearTimeout(timer);
      timer = setTimeout(() => open(row), DELAY);
    });
    // с клавиатуры строка раскрывается по фокусу
    row.addEventListener('focus', () => open(row));
  });

  list.addEventListener('mouseleave', () => {
    clearTimeout(timer);
    open(null);
  });

  list.addEventListener('focusout', (e) => {
    if (!list.contains(e.relatedTarget)) open(null);
  });
});
