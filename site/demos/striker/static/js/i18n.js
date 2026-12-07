/* Striker — язык интерфейса (ru / en).
   ?lang=en|ru → localStorage['lang'] → язык браузера (ru* → ru, иначе en).
   L(ru, en) — строка на текущем языке; data-en / data-en-placeholder / data-en-aria в разметке — английский. */
const LANG = (() => {
  const ok = (v) => (v === "ru" || v === "en" ? v : null);
  let lang = null;
  try {
    lang = ok(new URLSearchParams(location.search).get("lang"));
    if (lang) localStorage.setItem("lang", lang);
    else lang = ok(localStorage.getItem("lang"));
  } catch (e) {}
  if (!lang) {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (const l of list) {
      const p = String(l).toLowerCase().slice(0, 2);
      if (p === "ru" || p === "en") { lang = p; break; }
    }
  }
  return lang || "en";
})();
const L = (ru, en) => (LANG === "en" ? en : ru);

document.documentElement.lang = LANG;
if (LANG === "en") {
  document.title = "Striker — streaks with friends";
  document.querySelectorAll("[data-en]").forEach((el) => { el.innerHTML = el.dataset.en; });
  document.querySelectorAll("[data-en-placeholder]").forEach((el) => { el.placeholder = el.dataset.enPlaceholder; });
  document.querySelectorAll("[data-en-aria]").forEach((el) => { el.setAttribute("aria-label", el.dataset.enAria); });
  document.querySelectorAll("[data-en-title]").forEach((el) => { el.title = el.dataset.enTitle; });
}
