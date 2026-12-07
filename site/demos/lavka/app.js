/* ============================================================
   ЛАВКА РЕДКИХ ТРАВ — APP (router + views)
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $("#app");
const herbById = (id) => HERBS.find((h) => h.id === id);
const recipeById = (id) => RECIPES.find((r) => r.id === id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- pixel icons ---------- */
function makePixelCanvas(icon, color, size = 64) {
  const grid = SPRITES[icon] || SPRITES.flower;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  c.className = "pix-canvas";
  c.style.width = size + "px"; c.style.height = size + "px";
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  grid.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "X") ctx.fillRect(x * 8, y * 8, 8, 8); }));
  return c;
}
function pix(icon, color, size = 64) {
  return `<span class="pix-mount" data-icon="${icon}" data-color="${color}" data-size="${size}"></span>`;
}
function mountPixels(root = app) {
  $$(".pix-mount", root).forEach((el) => {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    el.appendChild(makePixelCanvas(el.dataset.icon, el.dataset.color, +el.dataset.size || 64));
  });
}

/* ---------- shared head ---------- */
function pageHead(tag, title, note, dark) {
  return `<div class="section__head reveal">
    <span class="tag${dark ? " tag--light" : ""}">${tag}</span>
    <h2${dark ? ' class="light"' : ""}>${title}</h2>
    <p class="section__note${dark ? " light" : ""}">${note}</p>
  </div>`;
}

/* ============================================================
   CART
   ============================================================ */
const cart = new Map();
function addToCart(item, qty = 1) {
  const e = cart.get(item.id) || { id: item.id, name: item.name, lat: item.lat || "", price: item.price, qty: 0 };
  e.qty += qty; cart.set(item.id, e);
  renderCart(); bumpCart();
}
function changeQty(id, d) {
  const e = cart.get(id); if (!e) return;
  e.qty += d;
  if (e.qty <= 0) cart.delete(id); else cart.set(id, e);
  renderCart();
}
function renderCart() {
  let count = 0, total = 0;
  cart.forEach((e) => { count += e.qty; total += e.qty * e.price; });
  $("#cart-count").textContent = count;
  $("#drawer-total").textContent = total + " ◈";
  const body = $("#drawer-body");
  if (cart.size === 0) { body.innerHTML = L('<div class="drawer__empty">КОРЗИНА ПУСТА.<br/>СОВЕ НЕЧЕГО НЕСТИ.</div>', '<div class="drawer__empty">THE CART IS EMPTY.<br/>THE OWL HAS NOTHING TO CARRY.</div>'); return; }
  body.innerHTML = "";
  cart.forEach((e) => {
    const row = document.createElement("div");
    row.className = "line";
    row.innerHTML = `<span class="line__name">${esc(e.name)}<small>${esc(e.lat)} · ${e.price} ◈</small></span>
      <span class="line__qty"><button data-act="dec">−</button><b>${e.qty}</b><button data-act="inc">+</button></span>`;
    row.querySelector('[data-act="dec"]').onclick = () => changeQty(e.id, -1);
    row.querySelector('[data-act="inc"]').onclick = () => changeQty(e.id, 1);
    body.appendChild(row);
  });
}
function bumpCart() {
  const c = $(".nav__cart");
  c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
}
function openDrawer() { $("#drawer").dataset.open = "true"; $("#scrim").dataset.open = "true"; }
function closeDrawer() { $("#drawer").dataset.open = "false"; $("#scrim").dataset.open = "false"; }

/* ============================================================
   VIEW · HOME
   ============================================================ */
function viewHome() {
  const featured = ["fern", "tear", "dust", "crystal"].map(herbById);
  app.innerHTML = `
  <section class="hero reveal">
    <div class="hero__meta">
      <span>[ 00 ].</span><span>EST. 1347 — ENCHANTED SUPPLY</span><span class="blink">● ONLINE</span>
    </div>
    <h1 class="hero__title">${L("РЕДКИЕ<br/>ТРАВЫ","RARE<br/>HERBS")}<br/><span class="hero__sub">FOR·POTION·MAKERS</span></h1>
    <p class="hero__lead">${L("Ингредиенты для зелий с доставкой почтовыми совами или грифонами. Сезонная подписка, отслеживание по карте мира и рецепт в подарок к каждому заказу.","Potion ingredients delivered by post owls or gryphons. A seasonal subscription, tracking on a world map and a free recipe with every order.")}</p>
    <div class="hero__actions">
      <a href="#/subscribe" data-link class="btn btn--pill btn--invert">${L("ОФОРМИТЬ ПОДПИСКУ →","SUBSCRIBE →")}</a>
      <a href="#/catalog" data-link class="btn btn--pill">${L("СМОТРЕТЬ КАТАЛОГ","BROWSE THE CATALOG")}</a>
    </div>
    <div class="hero__stats">
      <div class="stat"><b>${HERBS.length}+</b><span>${L("видов трав","herb species")}</span></div>
      <div class="stat"><b>17</b><span>${L("царств доставки","kingdoms we deliver to")}</span></div>
      <div class="stat"><b>98.4%</b><span>${L("совы вовремя","owls on time")}</span></div>
    </div>
  </section>

  <section class="section">
    ${pageHead("[ ✦ ].", L("ВЫБОР<br/>ЛАВКИ", "SHOP<br/>PICKS"), L("STAFF·PICKS — что берут чаще всего этой луной.", "STAFF·PICKS — what sells best this moon."))}
    <div class="catalog reveal">${featured.map(cardHTML).join("")}</div>
    <div style="margin-top:24px"><a href="#/catalog" data-link class="btn btn--pill">${L("ВЕСЬ КАТАЛОГ","FULL CATALOG")} · ${HERBS.length} ${L("ТРАВ","HERBS")} →</a></div>
  </section>

  <section class="section section--dark">
    ${pageHead("[ ◎ ].", L("ТРИ ПРИЧИНЫ<br/>ЗАЙТИ", "THREE REASONS<br/>TO DROP BY"), "WHY·US", true)}
    <div class="features reveal">
      ${featureCard("「01」", L("СЕЗОННАЯ ПОДПИСКА", "SEASONAL SUBSCRIPTION"), L("Коробка трав, что цветут только сейчас. Лунный папоротник — осенью, драконий мак — летом.", "A box of herbs that bloom only right now. Moon fern in autumn, dragon poppy in summer."), "#/subscribe", L("ПОДПИСАТЬСЯ", "SUBSCRIBE"))}
      ${featureCard("「02」", L("ОТСЛЕЖИВАНИЕ СОВЫ", "OWL TRACKING"), L("Следи за курьером на дот-карте мира в реальном времени. Сова или грифон — твой выбор.", "Follow your courier on a dot map of the world in real time. Owl or gryphon — your call."), "#/tracking", L("К КАРТЕ", "TO THE MAP"))}
      ${featureCard("「03」", L("РЕЦЕПТ В ПОДАРОК", "A FREE RECIPE"), L("Пергамент с полным рецептом зелья в каждой посылке. Шесть гримуарных свитков уже ждут.", "A parchment with a full potion recipe in every parcel. Six grimoire scrolls are already waiting."), "#/recipes", L("ЧИТАТЬ", "READ"))}
    </div>
  </section>`;
  $$(".catalog .card").forEach(wireCard);
  finishView("");
}
function featureCard(num, title, text, href, cta) {
  return `<a class="feature" href="${href}" data-link>
    <span class="feature__num">${num}</span>
    <h3>${title}</h3><p>${text}</p>
    <span class="feature__cta">${cta} →</span>
  </a>`;
}

/* ============================================================
   VIEW · CATALOG
   ============================================================ */
let catFilter = "all", catSort = "rarity", catQuery = "";
const RARITY_ORDER = { "ЛЕГЕНД.": 0, "ОПАСНАЯ": 1, "РЕДКАЯ": 2, "ОБЫЧНАЯ": 3, "LEGEND.": 0, "DANGEROUS": 1, "RARE": 2, "COMMON": 3 };
function viewCatalog() {
  const filters = [["all", L("ВСЕ", "ALL")], ...Object.entries(CATS).map(([k, v]) => [k, v.label])];
  app.innerHTML = `
  <section class="section">
    ${pageHead("[ 01 ].", L("КАТАЛОГ<br/>ТРАВ", "HERB<br/>CATALOG"), "RARE·INDEX — " + HERBS.length + L(" ингредиентов для твоих зелий.", " ingredients for your potions."))}
    <div class="toolbar reveal">
      <input id="cat-search" class="search" placeholder="${L("ПОИСК ТРАВЫ / ЛАТЫНЬ…","SEARCH HERB / LATIN…")}" value="${esc(catQuery)}" />
      <div class="filters">${filters.map(([id, l]) => `<button class="filter" data-f="${id}" data-active="${id === catFilter}">${l}</button>`).join("")}</div>
      <select id="cat-sort" class="select">
        <option value="rarity"${catSort === "rarity" ? " selected" : ""}>${L("СОРТ: РЕДКОСТЬ","SORT: RARITY")}</option>
        <option value="price-asc"${catSort === "price-asc" ? " selected" : ""}>${L("СОРТ: ЦЕНА ↑","SORT: PRICE ↑")}</option>
        <option value="price-desc"${catSort === "price-desc" ? " selected" : ""}>${L("СОРТ: ЦЕНА ↓","SORT: PRICE ↓")}</option>
        <option value="name"${catSort === "name" ? " selected" : ""}>${L("СОРТ: А→Я","SORT: A→Z")}</option>
      </select>
    </div>
    <div class="catalog" id="catalog-grid"></div>
  </section>
  <div class="modal" id="herb-modal" aria-hidden="true"><div class="modal__box" id="herb-modal-box"></div></div>`;

  const grid = $("#catalog-grid");
  function paint() {
    let list = HERBS.filter((h) => (catFilter === "all" || h.cat === catFilter) &&
      (h.name.toLowerCase().includes(catQuery.toLowerCase()) || h.lat.toLowerCase().includes(catQuery.toLowerCase())));
    list.sort((a, b) => {
      if (catSort === "price-asc") return a.price - b.price;
      if (catSort === "price-desc") return b.price - a.price;
      if (catSort === "name") return a.name.localeCompare(b.name, LANG);
      return RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
    });
    grid.innerHTML = list.length ? list.map(cardHTML).join("") : `<div class="empty-note">${L("▪ НИЧЕГО НЕ НАЙДЕНО. СОВА РАЗВОДИТ КРЫЛЬЯМИ.","▪ NOTHING FOUND. THE OWL SHRUGS ITS WINGS.")}</div>`;
    mountPixels(grid);
    $$(".card", grid).forEach(wireCard);
  }
  paint();
  $("#cat-search").oninput = (e) => { catQuery = e.target.value; paint(); };
  $("#cat-sort").onchange = (e) => { catSort = e.target.value; paint(); };
  $$(".filter").forEach((b) => b.onclick = () => {
    catFilter = b.dataset.f;
    $$(".filter").forEach((x) => x.dataset.active = String(x.dataset.f === catFilter));
    b.classList.remove("popped"); void b.offsetWidth; b.classList.add("popped");
    paint();
  });
  finishView("catalog");
}
function cardHTML(h) {
  const low = h.stock <= 5;
  return `<div class="card" data-id="${h.id}">
    <div class="card__top"><span class="card__rarity">${h.rarity}</span><span>${CATS[h.cat].jp} ${h.cat.toUpperCase()}</span></div>
    <div class="card__icon">${pix(h.icon, h.color)}</div>
    <h3>${esc(h.name)}</h3>
    <span class="card__lat">${esc(h.lat)}</span>
    <span class="card__season">⌖ ${esc(h.season)}</span>
    <span class="stock ${low ? "stock--low" : ""}">${low ? L("◈ ОСТАЛОСЬ ", "◈ ONLY ") + h.stock + L("", " LEFT") : L("◈ в наличии: ", "◈ in stock: ") + h.stock}</span>
    <div class="card__foot">
      <span class="card__price">${h.price} <small>◈</small></span>
      <span class="card__btns">
        <button class="card__info" data-act="info" aria-label="${L("подробнее","details")}">ⓘ</button>
        <button class="card__add" data-act="add" aria-label="${L("в корзину", "add to cart")}">+</button>
      </span>
    </div>
  </div>`;
}
function wireCard(card) {
  const h = herbById(card.dataset.id);
  card.querySelector('[data-act="add"]').onclick = (e) => { e.stopPropagation(); addToCart(h); flash(L(`«${h.name}» в корзине`, `${h.name} — added to cart`)); };
  const open = () => openHerb(h);
  card.querySelector('[data-act="info"]').onclick = (e) => { e.stopPropagation(); open(); };
  card.querySelector(".card__icon").onclick = open;
}
function openHerb(h) {
  const m = $("#herb-modal"), box = $("#herb-modal-box");
  if (!m) return;
  box.innerHTML = `
    <button class="modal__close" id="herb-close">✕</button>
    <div class="herb-detail">
      <div class="herb-detail__icon">${pix(h.icon, h.color, 120)}</div>
      <div class="herb-detail__body">
        <span class="card__rarity">${h.rarity} · ${CATS[h.cat].label}</span>
        <h3>${esc(h.name)}</h3>
        <span class="card__lat">${esc(h.lat)}</span>
        <p class="herb-detail__effect">⚗ ${L("ЭФФЕКТ","EFFECT")}: <b>${esc(h.effect)}</b></p>
        <p class="herb-detail__lore">${esc(h.lore)}</p>
        <div class="herb-detail__meta">
          <span>⌖ ${esc(h.season)}</span><span>◈ ${L("в наличии","in stock")}: ${h.stock}</span><span class="card__price">${h.price} ◈</span>
        </div>
        <button class="btn btn--pill btn--invert" id="herb-add">${L("ДОБАВИТЬ В КОРЗИНУ →","ADD TO CART →")}</button>
      </div>
    </div>`;
  mountPixels(box);
  m.dataset.open = "true";
  $("#herb-close").onclick = () => (m.dataset.open = "false");
  m.onclick = (e) => { if (e.target === m) m.dataset.open = "false"; };
  $("#herb-add").onclick = () => { addToCart(h); flash(L(`«${h.name}» в корзине`, `${h.name} — added to cart`)); m.dataset.open = "false"; };
}

/* ============================================================
   VIEW · RECIPES (список)
   ============================================================ */
function viewRecipes() {
  app.innerHTML = `
  <section class="section">
    ${pageHead("[ 02 ].", L("ГРИМУАР<br/>РЕЦЕПТОВ", "RECIPE<br/>GRIMOIRE"), "GRIMOIRE — " + RECIPES.length + L(" свитков в подарок к заказу. Жми, чтобы открыть свиток.", " scrolls free with your order. Tap one to unroll it."))}
    <div class="recipes reveal">
      ${RECIPES.map((r, i) => {
        const chips = r.ingredients.map((ing) => herbById(ing.id)).filter(Boolean);
        return `<a class="recipe" href="#/recipe/${r.id}" data-link>
          <span class="recipe__gift">◈ ${L("В ПОДАРОК","FREE GIFT")}</span>
          <div class="recipe__num">「0${i + 1}」</div>
          <h3>${esc(r.name)}</h3>
          <span class="recipe__diff">${L("СЛОЖНОСТЬ","DIFFICULTY")} ${r.diff}</span>
          <p>${esc(r.desc)}</p>
          <div class="recipe__metaline">◷ ${esc(r.time)} · ⚱ ${esc(r.yield)}</div>
          <div class="recipe__chips">${chips.map((h) => `<span class="chip">${pix(h.icon, h.color, 16)} ${esc(h.name)}</span>`).join("")}</div>
          <span class="recipe__open">${L("ОТКРЫТЬ СВИТОК →","UNROLL THE SCROLL →")}</span>
        </a>`;
      }).join("")}
    </div>
  </section>`;
  finishView("recipes");
}

/* ============================================================
   VIEW · RECIPE (полная страница)
   ============================================================ */
function viewRecipe(id) {
  const r = recipeById(id);
  if (!r) { location.hash = "#/recipes"; return; }
  const ings = r.ingredients.map((ing) => ({ ...ing, herb: herbById(ing.id) }));
  const inStock = ings.filter((i) => i.herb);
  const others = RECIPES.filter((x) => x.id !== id).slice(0, 3);
  app.innerHTML = `
  <section class="section recipe-page">
    <a href="#/recipes" data-link class="back-link reveal">${L("← НАЗАД В ГРИМУАР","← BACK TO THE GRIMOIRE")}</a>
    <div class="recipe-page__grid">
      <div class="recipe-page__main reveal">
        <span class="tag">[ ${L("СВИТОК","SCROLL")} ].</span>
        <h2>${esc(r.name)}</h2>
        <div class="recipe-page__meta">
          <div><span>${L("СЛОЖНОСТЬ","DIFFICULTY")}</span><b>${r.diff}</b></div>
          <div><span>${L("ВРЕМЯ","TIME")}</span><b>${esc(r.time)}</b></div>
          <div><span>${L("ВЫХОД","YIELD")}</span><b>${esc(r.yield)}</b></div>
          <div><span>${L("КОТЁЛ","CAULDRON")}</span><b>${esc(r.cauldron)}</b></div>
        </div>
        <blockquote class="lore">「 ${esc(r.lore)} 」</blockquote>
        <h4 class="block-h">▪ ${L("ПРИГОТОВЛЕНИЕ","METHOD")}</h4>
        <ol class="steps">${r.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join("")}</ol>
      </div>
      <aside class="recipe-page__side reveal">
        <div class="ing-box">
          <h4 class="block-h">▪ ${L("ИНГРЕДИЕНТЫ","INGREDIENTS")}</h4>
          <ul class="ing-list">
            ${ings.map((i) => i.herb
              ? `<li data-id="${i.herb.id}">${pix(i.herb.icon, i.herb.color, 28)}
                   <span class="ing-name">${esc(i.herb.name)}<small>${esc(i.amt)} · ${i.herb.price} ◈</small></span>
                   <button class="ing-add" aria-label="${L("в корзину","add to cart")}">+</button></li>`
              : `<li class="ing-missing">${pix("drop", "#7fa6ff", 28)}<span class="ing-name">${esc(i.label || i.id)}<small>${esc(i.amt)} · ${L("база","base")}</small></span></li>`).join("")}
          </ul>
          <button class="btn btn--pill btn--invert btn--block" id="add-all">${L("ВСЕ ТРАВЫ В КОРЗИНУ","ALL HERBS TO CART")} · ${inStock.reduce((s, i) => s + i.herb.price, 0)} ◈</button>
        </div>
        <div class="ing-box">
          <h4 class="block-h">▪ ${L("ЕЩЁ СВИТКИ","MORE SCROLLS")}</h4>
          <ul class="mini-recipes">${others.map((o) => `<li><a href="#/recipe/${o.id}" data-link>${esc(o.name)} <span>${o.diff}</span></a></li>`).join("")}</ul>
        </div>
      </aside>
    </div>
  </section>`;
  $$(".ing-list li[data-id]").forEach((li) => {
    const h = herbById(li.dataset.id);
    li.querySelector(".ing-add").onclick = () => { addToCart(h); flash(L(`«${h.name}» в корзине`, `${h.name} — added to cart`)); };
  });
  $("#add-all").onclick = () => { inStock.forEach((i) => addToCart(i.herb)); flash(L(`Все ингредиенты «${r.name}» в корзине`, `All ingredients for ${r.name} added to cart`)); openDrawer(); };
  finishView("recipes");
}

/* ============================================================
   VIEW · TRACKING (интерактивная карта)
   ============================================================ */
const trk = { order: 0, playing: true, focus: null };
let trkTimer = null;
function viewTracking() {
  app.innerHTML = `
  <section class="section section--dark tracking-page">
    ${pageHead("[ 03 ].", L("ОТСЛЕЖИВАНИЕ<br/>ДОСТАВКИ", "DELIVERY<br/>TRACKING"), L("LIVE·DOT·MAP — выбери заказ, кликай по точкам маршрута, управляй полётом.", "LIVE·DOT·MAP — pick an order, click the route points, steer the flight."), true)}
    <div class="order-tabs reveal" id="order-tabs">
      ${ORDERS.map((o, i) => `<button class="order-tab" data-i="${i}" data-active="${i === trk.order}">
        <b>${o.id}</b><span>${o.courierName}</span></button>`).join("")}
    </div>
    <div class="tracker reveal">
      <div class="tracker__map">
        <div class="map" id="map" role="img" aria-label="${L("Карта мира с маршрутом","World map with the route")}"></div>
        <div class="map__legend">
          <span><i class="dot dot--node"></i> ${L("УЗЛЫ МИРА","WORLD NODES")}</span>
          <span><i class="dot dot--live"></i> ${L("КУРЬЕР","COURIER")}</span>
          <span class="ring-key"><i class="ring"></i> ${L("ЗОНА","ZONE")}</span>
          <span class="hint">${L("▸ клик по точке — детали","▸ click a point for details")}</span>
        </div>
        <div class="progress"><div class="progress__bar" id="prog-bar"></div><span id="prog-label"></span></div>
        <div class="controls">
          <button class="ctrl" id="c-prev">${L("◂ НАЗАД","◂ BACK")}</button>
          <button class="ctrl ctrl--play" id="c-play">${L("⏸ ПАУЗА","⏸ PAUSE")}</button>
          <button class="ctrl" id="c-next">${L("ВПЕРЁД ▸","NEXT ▸")}</button>
          <button class="ctrl" id="c-courier">${L("КУРЬЕР","COURIER")}: <b id="c-courier-v"></b></button>
          <button class="ctrl" id="c-reset">${L("↻ СБРОС","↻ RESET")}</button>
        </div>
      </div>
      <aside class="tracker__panel">
        <div class="panel__row"><span>${L("ТРЕК №","TRACK #")}</span><b id="trk-id"></b></div>
        <div class="panel__row"><span>${L("КУРЬЕР","COURIER")}</span><b id="trk-courier"></b></div>
        <div class="panel__row"><span>${L("СТАТУС","STATUS")}</span><b id="trk-status"></b></div>
        <div class="panel__row"><span>ETA</span><b id="trk-eta"></b></div>
        <ol class="trail" id="trail"></ol>
      </aside>
    </div>
  </section>`;

  $$(".order-tab").forEach((t) => t.onclick = () => {
    trk.order = +t.dataset.i; trk.focus = null;
    $$(".order-tab").forEach((x) => x.dataset.active = String(+x.dataset.i === trk.order));
    seedMap(); renderTrk();
  });
  $("#c-prev").onclick = () => { stepTo(curOrder().step - 1); };
  $("#c-next").onclick = () => { stepTo(curOrder().step + 1); };
  $("#c-play").onclick = () => { trk.playing = !trk.playing; trk.focus = null; renderTrk(); if (trk.playing) scheduleTick(); };
  $("#c-courier").onclick = () => {
    const o = curOrder();
    o.courier = o.courier === "owl" ? "gryphon" : "owl";
    o.courierName = o.courier === "owl" ? L("ПОЧТОВАЯ СОВА", "POST OWL") : L("ГРИФОН-ЭКСПРЕСС", "GRYPHON EXPRESS");
    renderTrk(); flash(o.courier === "owl" ? L("Курьер: почтовая сова", "Courier: post owl") : L("Грифон-экспресс ускорит доставку!", "Gryphon express will speed things up!"));
  };
  $("#c-reset").onclick = () => { curOrder().step = 0; trk.focus = null; trk.playing = true; seedMap(); renderTrk(); };

  seedMap(); renderTrk();
  scheduleTick();
  finishView("tracking");
}
const curOrder = () => ORDERS[trk.order];
function stepTo(n) {
  const o = curOrder();
  o.step = Math.max(0, Math.min(o.trail.length - 1, n));
  trk.focus = null;
  renderTrk();
}
function seedMap() {
  const map = $("#map"); if (!map) return;
  const o = curOrder();
  map.innerHTML = "";
  const rng = mulberry(42 + trk.order);
  for (let i = 0; i < 100; i++) {
    const n = document.createElement("span");
    n.className = "node" + (rng() > 0.85 ? " big" : "");
    n.style.left = rng() * 100 + "%"; n.style.top = rng() * 100 + "%";
    map.appendChild(n);
  }
  for (let i = 0; i < o.trail.length - 1; i++) {
    const a = o.trail[i], b = o.trail[i + 1];
    const seg = document.createElement("span");
    seg.className = "route";
    const dx = b.x - a.x, dy = b.y - a.y;
    seg.style.left = a.x + "%"; seg.style.top = a.y + "%";
    seg.style.width = Math.hypot(dx, dy) + "%";
    seg.style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI}deg)`;
    map.appendChild(seg);
  }
  o.trail.forEach((t, i) => {
    const n = document.createElement("button");
    n.className = "stop"; n.dataset.i = i;
    n.style.left = t.x + "%"; n.style.top = t.y + "%";
    n.title = t.city;
    n.onclick = () => { trk.focus = i; renderTrk(); };
    map.appendChild(n);
  });
  const ring = document.createElement("span"); ring.className = "ring-loc"; ring.id = "ring-loc"; map.appendChild(ring);
  const live = document.createElement("span"); live.className = "live"; live.id = "live"; map.appendChild(live);
  const pop = document.createElement("div"); pop.className = "node-pop"; pop.id = "node-pop"; map.appendChild(pop);
}
function renderTrk() {
  const o = curOrder(); if (!$("#map")) return;
  const focusI = trk.focus != null ? trk.focus : o.step;
  const t = o.trail[focusI];
  const live = o.trail[o.step];
  // markers
  $$("#map .stop").forEach((s) => {
    const i = +s.dataset.i;
    s.dataset.done = String(i < o.step);
    s.dataset.cur = String(i === o.step);
    s.dataset.focus = String(i === focusI);
  });
  $("#live").style.left = live.x + "%"; $("#live").style.top = live.y + "%";
  $("#live").className = "live live--" + o.courier;
  $("#ring-loc").style.left = t.x + "%"; $("#ring-loc").style.top = t.y + "%";
  // node popup
  const pop = $("#node-pop");
  pop.style.left = t.x + "%"; pop.style.top = t.y + "%";
  pop.dataset.show = "true";
  pop.innerHTML = `<b>${esc(t.city)}</b><span>${esc(t.note)}</span><i>ETA: ${esc(t.eta)}</i>`;
  // progress
  const pct = Math.round((o.step / (o.trail.length - 1)) * 100);
  $("#prog-bar").style.width = pct + "%";
  $("#prog-label").textContent = pct + L("% · ЭТАП ", "% · STAGE ") + (o.step + 1) + "/" + o.trail.length;
  // panel
  $("#trk-id").textContent = o.id;
  $("#trk-courier").textContent = o.courierName;
  const delivered = o.step >= o.trail.length - 1;
  $("#trk-status").textContent = delivered ? L("ДОСТАВЛЕНО ✓", "DELIVERED ✓") : L("В ПУТИ", "IN TRANSIT");
  $("#trk-eta").textContent = delivered ? "—" : esc(live.eta);
  // trail list
  const ol = $("#trail"); ol.innerHTML = "";
  o.trail.forEach((s, i) => {
    const li = document.createElement("li");
    li.dataset.done = String(i <= o.step);
    li.dataset.focus = String(i === focusI);
    li.innerHTML = `<span>${esc(s.city)}<small>${i === o.step ? L("▸ СЕЙЧАС ЗДЕСЬ", "▸ HERE NOW") : esc(s.note)}</small></span><em>${esc(s.eta)}</em>`;
    li.onclick = () => { trk.focus = i; renderTrk(); };
    ol.appendChild(li);
  });
  renderControls();
}
function renderControls() {
  const o = curOrder();
  const play = $("#c-play"); if (!play) return;
  play.innerHTML = trk.playing ? L("⏸ ПАУЗА", "⏸ PAUSE") : L("▸ ПУСК", "▸ PLAY");
  $("#c-courier-v").textContent = o.courier === "owl" ? L("СОВА", "OWL") : L("ГРИФОН", "GRYPHON");
}
function scheduleTick() {
  clearTimeout(trkTimer);
  const speed = curOrder().courier === "owl" ? 3000 : 1800;
  trkTimer = setTimeout(() => {
    if (currentRoute === "tracking" && trk.playing && trk.focus == null) {
      const o = curOrder();
      o.step = o.step >= o.trail.length - 1 ? 0 : o.step + 1;
      renderTrk();
    }
    if (currentRoute === "tracking") scheduleTick();
  }, speed);
}
function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================
   VIEW · SUBSCRIBE (конструктор подписки)
   ============================================================ */
const sub = { plan: "herbalist", season: "autumn", herbs: new Set(["fern", "mint", "frost"]) };
function viewSubscribe() {
  app.innerHTML = `
  <section class="section">
    ${pageHead("[ 04 ].", L("СОБРАТЬ<br/>ПОДПИСКУ", "BUILD A<br/>SUBSCRIPTION"), L("BUILD·YOUR·BOX — выбери план, сезон и травы. Сводка считается на лету.", "BUILD·YOUR·BOX — pick a plan, a season and herbs. The summary updates as you go."))}
    <div class="builder">
      <div class="builder__main">
        <div class="step-block reveal">
          <h4 class="block-h">「01」 ${L("ВЫБЕРИ ПЛАН","PICK A PLAN")}</h4>
          <div class="plans" id="plan-row">${PLANS.map(planHTML).join("")}</div>
        </div>
        <div class="step-block reveal">
          <h4 class="block-h">「02」 ${L("ВЫБЕРИ СЕЗОН","PICK A SEASON")}</h4>
          <div class="season-bar" id="season-bar">${SEASONS.map(seasonHTML).join("")}</div>
        </div>
        <div class="step-block reveal">
          <h4 class="block-h">「03」 ${L("НАБЕРИ ТРАВЫ","GATHER HERBS")} <span id="slots-h" class="slots-h"></span></h4>
          <div class="pick-grid" id="pick-grid"></div>
        </div>
      </div>
      <aside class="summary reveal" id="summary"></aside>
    </div>
  </section>`;
  wireSub();
  finishView("subscribe");
}
function planHTML(p) {
  return `<div class="plan${p.featured ? " plan--featured" : ""}" data-plan="${p.id}" data-sel="${p.id === sub.plan}">
    <span class="plan__num">${p.num}</span><h3>${p.name}</h3>
    <div class="plan__price"><b>${p.price} ◈</b><span>${p.per}</span></div>
    <ul>${p.feats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
    <span class="plan__pick">${p.id === sub.plan ? L("✓ ВЫБРАНО", "✓ SELECTED") : L("ВЫБРАТЬ", "SELECT")}</span>
  </div>`;
}
function seasonHTML(s) {
  return `<div class="season" data-season="${s.id}" data-active="${s.id === sub.season}">
    ${pix(s.id === "winter" ? "snow" : "flower", "#aacc00", 16)}
    <div>${s.label} ${s.jp}<br/><small>${esc(s.herb)}</small></div></div>`;
}
function wireSub() {
  const planObj = () => PLANS.find((p) => p.id === sub.plan);
  function repaintPlans() {
    $$("#plan-row .plan").forEach((el) => {
      const sel = el.dataset.plan === sub.plan;
      el.dataset.sel = String(sel);
      el.querySelector(".plan__pick").textContent = sel ? L("✓ ВЫБРАНО", "✓ SELECTED") : L("ВЫБРАТЬ", "SELECT");
    });
  }
  function repaintSeasons() {
    $$("#season-bar .season").forEach((el) => el.dataset.active = String(el.dataset.season === sub.season));
  }
  function paintPicks() {
    const slots = planObj().slots;
    const grid = $("#pick-grid");
    grid.innerHTML = HERBS.map((h) => {
      const on = sub.herbs.has(h.id);
      return `<button class="pick ${on ? "pick--on" : ""}" data-id="${h.id}">
        ${pix(h.icon, h.color, 24)}
        <span class="pick__name">${esc(h.name)}<small>${esc(CATS[h.cat].label)} · ${h.price} ◈</small></span>
        <span class="pick__box">${on ? "✓" : "+"}</span></button>`;
    }).join("");
    mountPixels(grid);
    $$(".pick", grid).forEach((b) => b.onclick = () => {
      const id = b.dataset.id;
      if (sub.herbs.has(id)) sub.herbs.delete(id);
      else {
        if (sub.herbs.size >= slots) { flash(L(`План «${planObj().name}»: максимум ${slots} трав`, `${planObj().name} plan: ${slots} herbs max`)); shake(b); return; }
        sub.herbs.add(id);
      }
      paintPicks(); paintSummary();
    });
    $("#slots-h").textContent = `${sub.herbs.size} / ${slots} ${L("ячеек", "slots")}`;
  }
  function paintSummary() {
    const p = planObj();
    const chosen = [...sub.herbs].map(herbById);
    const season = SEASONS.find((s) => s.id === sub.season);
    const herbsCost = chosen.reduce((s, h) => s + h.price, 0);
    $("#summary").innerHTML = `
      <div class="summary__sticky">
        <span class="tag">[ ${L("ИТОГ","SUMMARY")} ].</span>
        <h3>${L("ТВОЯ КОРОБКА","YOUR BOX")}</h3>
        <div class="summary__row"><span>${L("ПЛАН","PLAN")}</span><b>${p.name}</b></div>
        <div class="summary__row"><span>${L("СЕЗОН","SEASON")}</span><b>${season.label} ${season.jp}</b></div>
        <div class="summary__row"><span>${L("КУРЬЕР","COURIER")}</span><b>${esc(p.courier)}</b></div>
        <div class="summary__row"><span>${L("ТРАВЫ","HERBS")}</span><b>${chosen.length} / ${p.slots}</b></div>
        <div class="summary__chips">${chosen.length ? chosen.map((h) => `<span class="chip">${pix(h.icon, h.color, 14)} ${esc(h.name)}</span>`).join("") : L('<span class="muted">травы не выбраны</span>', '<span class="muted">no herbs picked</span>')}</div>
        <div class="summary__total"><span>${L("ПОДПИСКА","SUBSCRIPTION")}</span><b>${p.price} ◈${p.per}</b></div>
        <div class="summary__sub"><span>${L("травы в коробке на сумму","herbs in the box worth")}</span><b>${herbsCost} ◈</b></div>
        <button class="btn btn--pill btn--invert btn--block" id="sub-confirm" ${chosen.length ? "" : "disabled"}>${L("ОФОРМИТЬ ПОДПИСКУ →","SUBSCRIBE →")}</button>
        <button class="btn btn--pill btn--block" id="sub-cart">${L("ДОБАВИТЬ КОРОБКУ В КОРЗИНУ","ADD THE BOX TO CART")}</button>
      </div>`;
    mountPixels($("#summary"));
    $("#sub-confirm").onclick = () => {
      if (!chosen.length) return;
      flash(L(`Подписка «${p.name}» (${season.label}) оформлена! Первая ${p.courier.toLowerCase()} уже в пути.`, `${p.name} subscription (${season.label}) is on! Your first courier — ${p.courier.toLowerCase()} — is on its way.`));
    };
    $("#sub-cart").onclick = () => {
      addToCart({ id: "sub-" + p.id + "-" + sub.season, name: L(`Коробка «${p.name}» · ${season.label}`, `${p.name} box · ${season.label}`), lat: chosen.length + L(" трав", " herbs"), price: p.price });
      flash(L("Коробка добавлена в корзину", "Box added to cart")); openDrawer();
    };
  }
  $$("#plan-row .plan").forEach((el) => el.onclick = () => {
    sub.plan = el.dataset.plan;
    const slots = planObj().slots;
    if (sub.herbs.size > slots) sub.herbs = new Set([...sub.herbs].slice(0, slots));
    repaintPlans(); paintPicks(); paintSummary();
  });
  $$("#season-bar .season").forEach((el) => el.onclick = () => {
    sub.season = el.dataset.season; repaintSeasons();
    const def = SEASONS.find((s) => s.id === sub.season);
    flash(L(`Сезон: ${def.label}. Рекомендуем «${def.herb}».`, `Season: ${def.label}. We recommend ${def.herb}.`));
    paintSummary();
  });
  paintPicks(); paintSummary();
}
function shake(el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }

/* ============================================================
   TOAST
   ============================================================ */
let toastT;
function flash(msg) {
  let t = $("#toast");
  if (!t) {
    t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t);
  }
  t.textContent = "◈ " + msg;
  t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ============================================================
   ROUTER
   ============================================================ */
const routes = { "": viewHome, catalog: viewCatalog, recipes: viewRecipes, recipe: viewRecipe, tracking: viewTracking, subscribe: viewSubscribe };
let currentRoute = "";
const io = new IntersectionObserver((ents) => {
  ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
}, { threshold: 0.1 });

function finishView(route) {
  currentRoute = route;
  mountPixels(app);
  $$(".reveal", app).forEach((el) => io.observe(el));
  setActiveNav(route);
}
function setActiveNav(route) {
  $$("#nav-links a").forEach((a) => a.dataset.current = String(a.dataset.route === route));
}
function router() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [name, param] = raw.split("/");
  const fn = routes[name] || viewHome;
  clearTimeout(trkTimer);
  app.classList.remove("view-in");
  fn(param);
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  void app.offsetWidth;
  app.classList.add("view-in");
}
window.addEventListener("hashchange", router);

/* nav: smooth handled by hash; close drawer on link */
document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-link]");
  if (link) closeDrawer();
});

/* card tilt (delegated, works for dynamic cards) */
document.addEventListener("pointermove", (e) => {
  const card = e.target.closest && e.target.closest(".card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width - 0.5;
  const py = (e.clientY - r.top) / r.height - 0.5;
  card.style.transform = `translateY(-4px) perspective(600px) rotateX(${-py * 6}deg) rotateY(${px * 6}deg)`;
});
document.addEventListener("pointerout", (e) => {
  const card = e.target.closest && e.target.closest(".card");
  if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
});

/* shell wiring */
$("#drawer-close").onclick = closeDrawer;
$("#scrim").onclick = closeDrawer;
$(".nav__cart").onclick = openDrawer;

/* boot */
renderCart();
if (!location.hash) location.hash = "#/";
router();
