/* ============================================================
   Striker — frontend logic
   ============================================================ */
const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor("#050505"); tg.setBackgroundColor("#050505"); } catch (e) {} }

/* ---- dev identity (browser fallback when not inside Telegram) ---- */
function devId() {
  let id = localStorage.getItem("striker_dev_id");
  if (!id) { id = "u" + Math.random().toString(36).slice(2, 11); localStorage.setItem("striker_dev_id", id); }
  return id;
}

async function api(path, opts = {}) {
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (tg && tg.initData) headers["X-Telegram-Init-Data"] = tg.initData;
  headers["X-Dev-Id"] = devId();
  const res = await fetch(path, { ...opts, headers });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) throw Object.assign(new Error("api"), { status: res.status, data });
  return data;
}

function haptic(type = "light") {
  try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(type); } catch (e) {}
}
function notify(type = "success") {
  try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred(type); } catch (e) {}
}

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

/* ---- accents ---- */
const ACCENTS = {
  ember:  { color: "#ff6a3d", glow: "rgba(255,106,61,.65)" },
  violet: { color: "#9a7bff", glow: "rgba(154,123,255,.6)" },
  mint:   { color: "#46e6b0", glow: "rgba(70,230,176,.55)" },
  gold:   { color: "#ffc24b", glow: "rgba(255,194,75,.6)" },
};
function applyAccent(key) {
  const a = ACCENTS[key] || ACCENTS.ember;
  document.documentElement.style.setProperty("--accent", a.color);
  document.documentElement.style.setProperty("--accent-glow", a.glow);
}

const AVATARS = ["🔥","⚡","🦊","🐉","🦅","🐺","🏃","💪","🧗","🎯","🚀","🌊","🐲","🦁","🥷","🧠","☄️","🦾","🏆","🎸","📚","🧘"];
const RUN_EMOJI = ["🔥","🏃","💪","📚","🧘","💧","🏋️","🚭","🌅","✍️","🎯","🧠","🥗","💤","🎸","💻","🏊","🚴"];

let STATE = { user: null, pendingJoin: null };

/* ---- toast ---- */
let toastT;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---- humanize ---- */
function freqLabel(h) {
  if (h === 24) return L("каждый день", "every day");
  if (h === 12) return L("2 раза в день", "twice a day");
  if (h === 48) return L("раз в 2 дня", "every 2 days");
  if (h === 168) return L("раз в неделю", "once a week");
  if (h % 24 === 0) return L(`раз в ${h / 24} дн.`, `every ${h / 24} days`);
  return L(`каждые ${h} ч`, `every ${h} h`);
}
function regenLabel(h) {
  if (h % 24 === 0 && h >= 24) return L(`жизнь восстанавливается за ${h / 24} дн.`, `A life comes back in ${h / 24} days`);
  return L(`жизнь восстанавливается за ${h} ч`, `A life comes back in ${h} h`);
}
function fmtLeft(sec) {
  if (sec <= 0) return L("период закрыт", "period closed");
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  if (d > 0) return L(`осталось ${d}д ${h}ч`, `${d}d ${h}h left`);
  if (h > 0) return L(`осталось ${h}ч ${m}м`, `${h}h ${m}m left`);
  return L(`осталось ${m}м`, `${m}m left`);
}
function hearts(lives, max) {
  let s = "";
  for (let i = 0; i < max; i++) s += `<span class="heart ${i < lives ? "on" : ""}">❤️</span>`;
  return s;
}

/* ============================================================
   ONBOARDING
   ============================================================ */
function setupOnboarding() {
  const ob = { avatar: "🔥", accent: "ember", nick: "" };
  const grid = $("#avatarGrid"); grid.innerHTML = "";
  AVATARS.forEach((e, i) => {
    const c = el("div", "emoji-cell" + (e === ob.avatar ? " sel" : ""), e);
    c.onclick = () => {
      ob.avatar = e; haptic();
      $$(".emoji-cell", grid).forEach(x => x.classList.remove("sel"));
      c.classList.add("sel");
      $("#obAvatarPreview").textContent = e;
      $("#obAvatarPreview").classList.add("pop"); setTimeout(() => $("#obAvatarPreview").classList.remove("pop"), 500);
    };
    grid.appendChild(c);
  });

  const row = $("#accentRow"); row.innerHTML = "";
  Object.entries(ACCENTS).forEach(([k, a]) => {
    const d = el("div", "accent-dot" + (k === ob.accent ? " sel" : ""));
    d.style.background = `radial-gradient(circle at 30% 30%, ${a.color}, ${a.color}99)`;
    d.onclick = () => {
      ob.accent = k; haptic(); applyAccent(k);
      $$(".accent-dot", row).forEach(x => x.classList.remove("sel"));
      d.classList.add("sel");
    };
    row.appendChild(d);
  });

  const nick = $("#nickInput");
  nick.oninput = () => { $("#obNamePreview").textContent = nick.value.trim() || L("Твой ник", "Your nickname"); };

  $("#obSubmit").onclick = async () => {
    const nickname = nick.value.trim();
    if (!nickname) { toast(L("Введи ник", "Enter a nickname")); notify("error"); nick.focus(); return; }
    haptic("medium");
    try {
      const r = await api("/api/onboard", { method: "POST", body: JSON.stringify({ nickname, avatar: ob.avatar, accent: ob.accent }) });
      STATE.user = r.user;
      $("#onboarding").classList.add("hidden");
      enterApp();
    } catch (e) { toast(L("Ошибка, попробуй ещё раз", "Something went wrong, try again")); }
  };
  applyAccent(ob.accent);
}

/* ============================================================
   TABS
   ============================================================ */
function switchTab(tab) {
  $("#screen-runs").classList.toggle("hidden", tab !== "runs");
  $("#screen-profile").classList.toggle("hidden", tab !== "profile");
  $$(".dock-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  haptic();
  if (tab === "runs") loadRuns();
  if (tab === "profile") loadProfile();
}

/* ============================================================
   RUNS
   ============================================================ */
async function loadRuns() {
  let data;
  try { data = await api("/api/runs"); } catch (e) { return; }
  const list = $("#runsList"); list.innerHTML = "";
  if (!data.runs.length) {
    const e = el("div", "empty", `
      <div class="empty-ico">🔥</div>
      <h3>${L("Пока ни одного забега", "No runs yet")}</h3>
      <p>${L("Создай свою серию или присоединись к забегу друга по коду.", "Start your own streak or join a friend’s run with a code.")}</p>`);
    const b = el("button", "cta", `<span>${L("Создать забег", "Start a run")}</span><span class="cta-icon">＋</span>`);
    b.onclick = openCreate; e.appendChild(b);
    list.appendChild(e);
    return;
  }
  data.runs.forEach((r, i) => list.appendChild(renderRunCard(r, i)));
  startTicker();
}

function renderRunCard(r, i = 0) {
  const burned = r.status !== "active";
  const card = el("div", "bezel run-card" + (burned ? " burned" : ""));
  card.style.animationDelay = (i * 60) + "ms";
  const deadline = Math.floor(Date.now() / 1000) + r.seconds_left;

  let actionHTML;
  if (burned) {
    actionHTML = `<button class="check-btn dead" disabled>${r.status === "completed" ? L("✓ Завершён", "✓ Finished") : L("Сгорел", "Burned out")}</button>`;
  } else if (r.checked_in) {
    actionHTML = `<button class="check-btn done" disabled>${L("✓ Готово", "✓ Done")}</button>`;
  } else {
    actionHTML = `<button class="check-btn" data-check="${r.id}">${L("Отметиться", "Check in")}</button>`;
  }

  card.innerHTML = `
    <div class="core">
      <div class="run-top">
        <div class="run-emoji">${r.emoji || "🔥"}</div>
        <div class="run-meta">
          <div class="run-name">${esc(r.title)}</div>
          <div class="run-sub">${freqLabel(r.period_hours)} · ${r.members} ${L("участн.", "members")}</div>
        </div>
        <div class="lives">${hearts(r.lives, r.max_lives)}</div>
      </div>
      <div class="run-foot">
        <span class="streak-badge ${r.streak > 0 ? "live" : ""}">🔥 ${r.streak}</span>
        <span class="timer" data-deadline="${deadline}">${burned ? "" : fmtLeft(r.seconds_left)}</span>
        ${actionHTML}
      </div>
    </div>`;

  card.querySelector(".core").addEventListener("click", (ev) => {
    if (ev.target.closest("[data-check]")) return;
    openDetail(r.id);
  });
  const cb = card.querySelector("[data-check]");
  if (cb) cb.onclick = (ev) => { ev.stopPropagation(); doCheckin(r.id, cb); };
  return card;
}

async function doCheckin(runId, btn) {
  haptic("medium");
  if (btn) { btn.disabled = true; btn.textContent = "…"; }
  try {
    const r = await api(`/api/runs/${runId}/checkin`, { method: "POST" });
    notify("success");
    toast(L("🔥 Отмечено! Серия растёт", "🔥 Checked in! The streak grows"));
    loadRuns();
  } catch (e) {
    notify("error");
    toast(e.data && e.data.error === "run_over" ? L("Этот забег уже закрыт", "This run is already closed") : L("Не удалось отметиться", "Couldn’t check in"));
    loadRuns();
  }
}

/* live countdown ticker */
let tickerId;
function startTicker() {
  clearInterval(tickerId);
  tickerId = setInterval(() => {
    $$(".timer[data-deadline]").forEach(t => {
      const left = +t.dataset.deadline - Math.floor(Date.now() / 1000);
      if (t.textContent) t.textContent = fmtLeft(left);
    });
  }, 1000 * 30);
}

/* ============================================================
   PROFILE
   ============================================================ */
async function loadProfile() {
  let data;
  try { data = await api("/api/me"); } catch (e) { return; }
  const u = data.user, s = data.stats;
  $("#pAvatar").textContent = u.avatar || "🔥";
  $("#pName").textContent = u.nickname || "striker";
  $("#pTag").textContent = "@" + (u.nickname || "striker").toLowerCase().replace(/\s+/g, "_");

  const grid = $("#statGrid"); grid.innerHTML = "";
  const cards = [
    { n: s.active, l: L("активных забегов", "active runs"), accent: true },
    { n: s.completed + "/" + s.member_of, l: L("пройдено серий", "streaks completed") },
    { n: s.best_streak, l: L("лучшая серия 🔥", "best streak 🔥"), accent: true },
    { n: s.total_checkins, l: L("всего отметок", "check-ins total") },
    { n: s.owned, l: L("создано забегов", "runs created"), wide: true },
  ];
  cards.forEach((c, i) => {
    const w = el("div", "bezel stat" + (c.wide ? " wide" : ""));
    w.style.animationDelay = (i * 50) + "ms";
    w.innerHTML = `<div class="core"><div class="stat-num ${c.accent ? "accent" : ""}">${c.n}</div><div class="stat-lbl">${c.l}</div></div>`;
    grid.appendChild(w);
  });
}

/* ============================================================
   RUN DETAIL SHEET
   ============================================================ */
function openSheet(target, html) {
  const wrap = $("#" + target);
  $("#" + (target === "sheet" ? "sheetBody" : "modalBody")).innerHTML = `<div class="sheet-grab"></div>` + html;
  wrap.classList.remove("hidden");
  wrap.querySelector(".sheet-backdrop").onclick = () => closeSheet(target);
}
function closeSheet(target) { $("#" + target).classList.add("hidden"); }

async function openDetail(runId) {
  haptic();
  let data;
  try { data = await api(`/api/runs/${runId}`); } catch (e) { toast(L("Не удалось открыть", "Couldn’t open it")); return; }
  const r = data.run;
  const burned = r.status !== "active";

  const lb = r.leaderboard.map((m, i) => `
    <div class="lb-row ${m.is_me ? "me" : ""} ${m.status !== "active" ? "dead" : ""}">
      <div class="lb-rank">${i + 1}</div>
      <div class="lb-av">${m.avatar || "🔥"}</div>
      <div class="lb-name">${esc(m.nickname || "striker")}${m.is_me ? L(" <small>это ты</small>", " <small>you</small>") : ` <small>${hearts(m.lives, r.max_lives)}</small>`}</div>
      <div class="lb-streak">🔥 ${m.streak}</div>
    </div>`).join("");

  let action;
  if (burned) action = `<button class="cta ghost" disabled><span>${r.status === "completed" ? L("Забег завершён", "Run finished") : L("Забег сгорел", "Run burned out")}</span></button>`;
  else if (r.checked_in) action = `<button class="cta ghost" disabled><span>${L("✓ Отмечено в этом периоде", "✓ Checked in this period")}</span></button>`;
  else action = `<button class="cta" id="detailCheck"><span>${L("Отметиться", "Check in")}</span><span class="cta-icon">🔥</span></button>`;

  const joinLink = `${location.origin}${location.pathname}?join=${r.share_code}`;

  openSheet("sheet", `
    <div class="detail-hero">
      <div class="detail-emoji">${r.emoji || "🔥"}</div>
      <div>
        <div class="detail-name">${esc(r.title)}</div>
        <div class="detail-theme">${r.theme ? esc(r.theme) + " · " : ""}${freqLabel(r.period_hours)}</div>
      </div>
    </div>
    ${r.goal ? `<div class="detail-goal">🎯 ${esc(r.goal)}</div>` : ""}
    <div class="detail-stats">
      <div class="dstat"><div class="dstat-num">${hearts(r.lives, r.max_lives)}</div><div class="dstat-lbl">${L("жизни", "lives")}</div></div>
      <div class="dstat"><div class="dstat-num">🔥 ${r.streak}</div><div class="dstat-lbl">${L("серия", "streak")}</div></div>
      <div class="dstat"><div class="dstat-num">${r.best_streak}</div><div class="dstat-lbl">${L("рекорд", "record")}</div></div>
    </div>
    <div class="rule-box">${regenLabel(r.regen_hours)}. ${L("Пропустишь период — теряешь жизнь. На нуле забег сгорает.", "Miss a period and you lose a life. At zero the run burns out.")}</div>
    ${action}
    <div class="share-box">
      <span class="share-code">${joinLink}</span>
      <button class="copy-btn" id="copyLink">${L("Копировать", "Copy")}</button>
    </div>
    <div class="lb-title">${L("таблица серии", "streak table")} · ${r.members} ${L("участн.", "members")}</div>
    ${lb}
  `);

  const dc = $("#detailCheck");
  if (dc) dc.onclick = async () => {
    dc.disabled = true;
    await doCheckin(runId, null);
    closeSheet("sheet"); openDetail(runId);
  };
  $("#copyLink").onclick = () => shareRun(r.share_code, r.title);
}

function shareRun(code, title) {
  const link = `${location.origin}${location.pathname}?join=${code}`;
  const text = L(`Залетай в мой забег «${title}» в Striker 🔥`, `Jump into my run “${title}” on Striker 🔥`);
  if (tg) {
    try { tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`); return; } catch (e) {}
  }
  navigator.clipboard && navigator.clipboard.writeText(link);
  toast(L("Ссылка скопирована", "Link copied"));
  haptic();
}

/* ============================================================
   CREATE RUN
   ============================================================ */
function openCreate() {
  haptic();
  const f = { emoji: "🔥", period_hours: 24, max_lives: 3 };
  const emojiCells = RUN_EMOJI.map(e => `<div class="emoji-cell ${e === f.emoji ? "sel" : ""}" data-e="${e}">${e}</div>`).join("");
  const freqs = [[12, L("2×/день", "2×/day")], [24, L("Каждый день", "Every day")], [48, L("Раз в 2 дня", "Every 2 days")], [168, L("Раз в неделю", "Once a week")]];
  const freqBtns = freqs.map(([h, l]) => `<button class="seg-btn ${h === f.period_hours ? "sel" : ""}" data-freq="${h}">${l}</button>`).join("");
  const lives = [1, 3, 5].map(n => `<button class="seg-btn ${n === f.max_lives ? "sel" : ""}" data-lives="${n}">${"❤️".repeat(n)}</button>`).join("");

  openSheet("modal", `
    <div class="sheet-title">${L("Новый забег", "New run")}</div>
    <div class="sheet-desc">${L("Серия челленджей для тебя и друзей.", "A streak of challenges for you and your friends.")}</div>

    <div class="form-row">
      <label class="field-label">${L("Иконка", "Icon")}</label>
      <div class="emoji-grid" id="cEmoji">${emojiCells}</div>
    </div>
    <div class="form-row">
      <label class="field-label">${L("Название", "Name")}</label>
      <div class="bezel input-bezel"><input id="cTitle" class="input" maxlength="60" placeholder="${L("напр. 10к шагов", "e.g. 10k steps")}" /></div>
    </div>
    <div class="form-row">
      <label class="field-label">${L("Тематика", "Theme")}</label>
      <div class="bezel input-bezel"><input id="cTheme" class="input" maxlength="40" placeholder="${L("спорт, чтение, отказ от сахара…", "sport, reading, no sugar…")}" /></div>
    </div>
    <div class="form-row">
      <label class="field-label">${L("Цель", "Goal")}</label>
      <div class="bezel input-bezel"><input id="cGoal" class="input" maxlength="140" placeholder="${L("что считается выполненным?", "what counts as done?")}" /></div>
    </div>
    <div class="form-row">
      <label class="field-label">${L("Как часто отмечаться", "How often to check in")}</label>
      <div class="seg" id="cFreq">${freqBtns}</div>
    </div>
    <div class="form-row">
      <label class="field-label">${L("Жизни", "Lives")}</label>
      <div class="seg" id="cLives">${lives}</div>
    </div>
    <button class="cta" id="cCreate" style="margin-top:8px"><span>${L("Запустить забег", "Launch the run")}</span><span class="cta-icon">🚀</span></button>
  `);

  segWire("#cEmoji", ".emoji-cell", "e", v => f.emoji = v, true);
  segWire("#cFreq", ".seg-btn", "freq", v => f.period_hours = +v);
  segWire("#cLives", ".seg-btn", "lives", v => f.max_lives = +v);

  $("#cCreate").onclick = async () => {
    const title = $("#cTitle").value.trim();
    if (!title) { toast(L("Введи название", "Enter a name")); notify("error"); return; }
    haptic("medium");
    const body = {
      title, emoji: f.emoji,
      theme: $("#cTheme").value.trim(),
      goal: $("#cGoal").value.trim(),
      period_hours: f.period_hours,
      max_lives: f.max_lives,
      regen_hours: f.period_hours * 3,
    };
    try {
      const r = await api("/api/runs", { method: "POST", body: JSON.stringify(body) });
      notify("success");
      closeSheet("modal");
      switchTab("runs");
      toast(L("Забег создан! Зови друзей 🔥", "Run created! Invite your friends 🔥"));
      setTimeout(() => openDetail(r.run.id), 400);
    } catch (e) { toast(L("Не удалось создать", "Couldn’t create it")); }
  };
}

function segWire(scope, sel, attr, cb, emoji) {
  $$(`${scope} ${sel}`).forEach(b => {
    b.onclick = () => {
      haptic();
      $$(`${scope} ${sel}`).forEach(x => x.classList.remove("sel"));
      b.classList.add("sel");
      cb(b.dataset[attr]);
    };
  });
}

/* ============================================================
   JOIN BY CODE
   ============================================================ */
function openJoinPrompt() {
  haptic();
  openSheet("modal", `
    <div class="sheet-title">${L("Войти по коду", "Join by code")}</div>
    <div class="sheet-desc">${L("Вставь ссылку или код забега от друга.", "Paste a run link or code from a friend.")}</div>
    <div class="form-row">
      <div class="bezel input-bezel"><input id="jCode" class="input" placeholder="${L("код или ссылка", "code or link")}" /></div>
    </div>
    <button class="cta" id="jGo"><span>${L("Найти забег", "Find the run")}</span><span class="cta-icon">→</span></button>
  `);
  $("#jGo").onclick = () => {
    let v = $("#jCode").value.trim();
    const m = v.match(/join=([^&\s]+)/);
    if (m) v = m[1];
    if (!v) { toast(L("Введи код", "Enter a code")); return; }
    closeSheet("modal");
    showJoinPreview(v);
  };
}

async function showJoinPreview(code) {
  let data;
  try { data = await api(`/api/join/${encodeURIComponent(code)}`); }
  catch (e) { toast(L("Забег не найден", "Run not found")); notify("error"); return; }
  const r = data.run;
  openSheet("modal", `
    <div class="detail-hero">
      <div class="detail-emoji">${r.emoji || "🔥"}</div>
      <div>
        <div class="detail-name">${esc(r.title)}</div>
        <div class="detail-theme">${L("от", "by")} ${esc(r.owner_name || "striker")} · ${r.members} ${L("участн.", "members")}</div>
      </div>
    </div>
    ${r.goal ? `<div class="detail-goal">🎯 ${esc(r.goal)}</div>` : ""}
    <div class="rule-box">${freqLabel(r.period_hours)} · <b>${r.max_lives}</b> ❤️ · ${regenLabel(r.regen_hours)}.</div>
    ${r.already_member
      ? `<button class="cta ghost" id="jOpen"><span>${L("Ты уже в забеге — открыть", "You’re already in — open it")}</span></button>`
      : `<button class="cta" id="jJoin"><span>${L("Присоединиться", "Join")}</span><span class="cta-icon">🔥</span></button>`}
  `);
  const join = $("#jJoin");
  if (join) join.onclick = async () => {
    haptic("medium");
    try {
      const res = await api(`/api/join/${encodeURIComponent(code)}`, { method: "POST" });
      notify("success"); closeSheet("modal"); switchTab("runs");
      toast(L("Ты в забеге! 🔥", "You’re in! 🔥"));
      setTimeout(() => openDetail(res.run.id), 400);
    } catch (e) { toast(L("Не удалось войти", "Couldn’t join")); }
  };
  const open = $("#jOpen");
  if (open) open.onclick = async () => {
    const res = await api(`/api/join/${encodeURIComponent(code)}`, { method: "POST" });
    closeSheet("modal"); switchTab("runs"); setTimeout(() => openDetail(res.run.id), 300);
  };
}

/* ============================================================
   BOOT
   ============================================================ */
function esc(s) { return (s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function enterApp() {
  $("#app").classList.remove("hidden");
  applyAccent(STATE.user.accent || "ember");
  switchTab("runs");
  // pending join from share link
  if (STATE.pendingJoin) {
    const code = STATE.pendingJoin; STATE.pendingJoin = null;
    setTimeout(() => showJoinPreview(code), 500);
  }
}

function wireGlobal() {
  $$(".dock-btn").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  $("#createBtn").onclick = openCreate;
  $("#createBtnProfile").onclick = openCreate;
  $("#joinBtn").onclick = openJoinPrompt;
}

async function boot() {
  wireGlobal();
  // detect join code
  const url = new URL(location.href);
  let join = url.searchParams.get("join");
  if (!join && tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) join = tg.initDataUnsafe.start_param;
  if (join) STATE.pendingJoin = join;

  try {
    const r = await api("/api/auth", { method: "POST" });
    STATE.user = r.user;
  } catch (e) {
    // brand-new identity: auth still creates a shell user, so retry once
    try { const r = await api("/api/auth", { method: "POST" }); STATE.user = r.user; } catch (e2) {}
  }

  setTimeout(() => $("#splash").classList.add("gone"), 700);

  if (!STATE.user || !STATE.user.onboarded) {
    setTimeout(() => {
      $("#onboarding").classList.remove("hidden");
      setupOnboarding();
    }, 700);
  } else {
    setTimeout(enterApp, 700);
  }
}

boot();
