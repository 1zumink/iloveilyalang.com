/* ============================================================
   Striker — демо-режим для портфолио.
   Перехватывает fetch('/api/…') и отвечает так же, как Flask-бэкенд
   (app.py): та же модель users / runs / memberships / checkins, тот же
   движок жизней (settle) и те же ответы эндпоинтов. Данные живут
   в памяти вкладки и сбрасываются после перезагрузки.
   ============================================================ */
(function () {
  const H = 3600;
  const now = () => Date.now() / 1000;
  const T0 = Math.floor(now());

  const db = { users: [], runs: [], memberships: [], checkins: [] };
  const ids = { users: 0, runs: 0, memberships: 0, checkins: 0 };
  const insert = (table, row) => {
    row.id = ++ids[table];
    db[table].push(row);
    return row;
  };
  const code = () => Math.random().toString(36).slice(2, 10);

  /* ---- выдуманные друзья и забеги ---- */
  const friend = (nickname, avatar, accent) =>
    insert('users', { tg_id: 'demo:' + nickname, nickname, avatar, accent, onboarded: 1, created_at: T0 });
  const lena = friend(L('Лена', 'Lena'), '🦊', 'violet');
  const max = friend(L('Макс', 'Max'), '⚡', 'mint');
  const dasha = friend(L('Даша', 'Dasha'), '🌊', 'gold');

  const run = (owner, title, emoji, goal, days, period_hours, max_lives) =>
    insert('runs', {
      owner_id: owner.id, title, emoji, theme: '', goal, period_hours, max_lives,
      regen_hours: period_hours * 3, share_code: code(), created_at: T0 - days * 24 * H - 2 * H,
    });
  // участник: отметки по периодам 0..cur-1 (пропуски — номера в skip)
  const member = (r, user, skip = []) => {
    const cur = periodIndex(r, now());
    const m = insert('memberships', {
      run_id: r.id, user_id: user.id, lives: r.max_lives, streak: 0, best_streak: 0,
      total_checkins: 0, status: 'active', cursor_period: 0, last_checkin: null,
      last_regen: r.created_at, joined_at: r.created_at,
    });
    for (let p = 0; p < cur; p++) {
      if (skip.includes(p)) { m.streak = 0; continue; }
      insert('checkins', { membership_id: m.id, period: p, created_at: r.created_at + p * r.period_hours * H + H });
      m.streak += 1;
      m.best_streak = Math.max(m.best_streak, m.streak);
      m.total_checkins += 1;
      m.last_checkin = r.created_at + p * r.period_hours * H + H;
    }
    return m;
  };

  const morning = run(lena, L('Зарядка до 9 утра', 'Workout before 9 am'), '💪', L('10 минут зарядки каждое утро', '10 minutes of exercise every morning'), 9, 24, 3);
  const books = run(max, L('Читать 20 страниц', 'Read 20 pages'), '📚', L('Каждый день, любая книга', 'Every day, any book'), 6, 24, 3);
  member(morning, lena);
  member(morning, max, [3]);
  member(morning, dasha, [1, 5]);
  member(books, max);
  member(books, lena, [2]);

  let me = null; // создаётся при первом /api/auth, как shell-user в app.py
  const ensureMe = () => {
    if (me) return me;
    me = insert('users', { tg_id: 'dev:demo', nickname: null, avatar: null, accent: null, onboarded: 0, created_at: T0 });
    // демо-пользователь уже в двух забегах друзей
    member(morning, me, [4]);
    member(books, me);
    return me;
  };

  /* ---- движок серий и жизней (порт settle / run_state из app.py) ---- */
  function periodIndex(r, ts) {
    return Math.floor((ts - r.created_at) / (r.period_hours * H));
  }

  function settle(r, m) {
    if (m.status !== 'active') return m;
    const t = now();
    const cur = periodIndex(r, t);
    let lives = m.lives;
    let lastRegen = m.last_regen || m.joined_at;
    let status = m.status;
    const done = new Set(db.checkins.filter((c) => c.membership_id === m.id).map((c) => c.period));
    for (let p = m.cursor_period; p < cur; p++) {
      if (!done.has(p)) {
        lives -= 1;
        if (lives <= 0) { lives = 0; status = 'burned'; break; }
      }
    }
    if (status === 'active' && lives < r.max_lives) {
      const span = r.regen_hours * H;
      const gained = Math.floor((t - lastRegen) / span);
      if (gained > 0) {
        lives = Math.min(r.max_lives, lives + gained);
        lastRegen += gained * span;
      }
    }
    Object.assign(m, { lives, status, cursor_period: cur, last_regen: lastRegen });
    return m;
  }

  const userById = (id) => db.users.find((u) => u.id === id);
  const runById = (id) => db.runs.find((r) => r.id === id);
  const membership = (runId, userId) => db.memberships.find((m) => m.run_id === runId && m.user_id === userId);

  function runState(r, m) {
    settle(r, m);
    const t = now();
    const cur = periodIndex(r, t);
    const periodEnd = r.created_at + (cur + 1) * r.period_hours * H;
    const owner = userById(r.owner_id);
    return {
      id: r.id, title: r.title, emoji: r.emoji, theme: r.theme, goal: r.goal,
      period_hours: r.period_hours, max_lives: r.max_lives, regen_hours: r.regen_hours,
      share_code: r.share_code, owner: r.owner_id === me.id,
      owner_name: owner ? owner.nickname : null,
      members: db.memberships.filter((x) => x.run_id === r.id).length,
      lives: m.lives, streak: m.streak, best_streak: m.best_streak,
      total_checkins: m.total_checkins, status: m.status,
      checked_in: db.checkins.some((c) => c.membership_id === m.id && c.period === cur),
      seconds_left: Math.max(0, Math.floor(periodEnd - t)),
    };
  }

  function leaderboard(r) {
    const out = db.memberships
      .filter((m) => m.run_id === r.id)
      .map((m) => {
        const u = userById(m.user_id);
        settle(r, m);
        return {
          nickname: u.nickname, avatar: u.avatar, accent: u.accent,
          streak: m.streak, best_streak: m.best_streak, lives: m.lives, status: m.status,
          is_me: m.user_id === me.id,
        };
      });
    out.sort((a, b) =>
      (a.status !== 'active') - (b.status !== 'active') || b.streak - a.streak || b.best_streak - a.best_streak);
    return out;
  }

  const userPublic = (u) => ({ id: u.id, nickname: u.nickname, avatar: u.avatar, accent: u.accent, onboarded: !!u.onboarded });
  const clampInt = (v, d, lo, hi) => Math.max(lo, Math.min(parseInt(v, 10) || d, hi));

  /* ---- эндпоинты ---- */
  const routes = [
    ['POST', /^\/api\/auth$/, () => [200, { user: userPublic(me) }]],

    ['POST', /^\/api\/onboard$/, (_, body) => {
      const nickname = String(body.nickname || '').trim().slice(0, 24);
      if (!nickname) return [400, { error: 'nickname_required' }];
      Object.assign(me, {
        nickname,
        avatar: String(body.avatar || '🔥').trim().slice(0, 8),
        accent: String(body.accent || 'ember').trim().slice(0, 16),
        onboarded: 1,
      });
      return [200, { user: userPublic(me) }];
    }],

    ['GET', /^\/api\/me$/, () => {
      const stats = { active: 0, completed: 0, burned: 0, owned: 0, best_streak: 0, total_checkins: 0, member_of: 0 };
      db.memberships.filter((m) => m.user_id === me.id).forEach((m) => {
        settle(runById(m.run_id), m);
        stats.total_checkins += m.total_checkins;
        stats.best_streak = Math.max(stats.best_streak, m.best_streak);
        if (m.status === 'active') stats.active += 1;
        else if (m.status === 'completed') stats.completed += 1;
        else stats.burned += 1;
        stats.member_of += 1;
      });
      stats.owned = db.runs.filter((r) => r.owner_id === me.id).length;
      return [200, { user: userPublic(me), stats }];
    }],

    ['GET', /^\/api\/runs$/, () => {
      const mine = db.memberships.filter((m) => m.user_id === me.id).sort((a, b) => b.joined_at - a.joined_at);
      return [200, { runs: mine.map((m) => runState(runById(m.run_id), m)) }];
    }],

    ['POST', /^\/api\/runs$/, (_, body) => {
      const title = String(body.title || '').trim().slice(0, 60);
      if (!title) return [400, { error: 'title_required' }];
      const period_hours = clampInt(body.period_hours, 24, 1, 24 * 30);
      const t = Math.floor(now());
      const r = insert('runs', {
        owner_id: me.id, title,
        emoji: String(body.emoji || '🔥').trim().slice(0, 8),
        theme: String(body.theme || '').trim().slice(0, 40),
        goal: String(body.goal || '').trim().slice(0, 140),
        period_hours,
        max_lives: clampInt(body.max_lives, 3, 1, 9),
        regen_hours: clampInt(body.regen_hours, period_hours * 3, 1, 24 * 60),
        share_code: code(), created_at: t,
      });
      const m = insert('memberships', {
        run_id: r.id, user_id: me.id, lives: r.max_lives, streak: 0, best_streak: 0, total_checkins: 0,
        status: 'active', cursor_period: 0, last_checkin: null, last_regen: t, joined_at: t,
      });
      return [200, { run: runState(r, m) }];
    }],

    ['GET', /^\/api\/runs\/(\d+)$/, ([, id]) => {
      const r = runById(+id);
      if (!r) return [404, { error: 'not_found' }];
      const m = membership(r.id, me.id);
      if (!m) return [403, { error: 'not_member' }];
      const state = runState(r, m);
      state.leaderboard = leaderboard(r);
      return [200, { run: state }];
    }],

    ['POST', /^\/api\/runs\/(\d+)\/checkin$/, ([, id]) => {
      const r = runById(+id);
      if (!r) return [404, { error: 'not_found' }];
      const m = membership(r.id, me.id);
      if (!m) return [403, { error: 'not_member' }];
      settle(r, m);
      if (m.status !== 'active') return [409, { error: 'run_over', run: runState(r, m) }];
      const cur = periodIndex(r, now());
      if (db.checkins.some((c) => c.membership_id === m.id && c.period === cur)) return [200, { run: runState(r, m) }];
      const t = Math.floor(now());
      insert('checkins', { membership_id: m.id, period: cur, created_at: t });
      m.streak += 1;
      m.best_streak = Math.max(m.best_streak, m.streak);
      m.total_checkins += 1;
      m.last_checkin = t;
      m.last_regen = t;
      return [200, { run: runState(r, m) }];
    }],

    ['GET', /^\/api\/join\/([^/]+)$/, ([, c]) => {
      const r = db.runs.find((x) => x.share_code === decodeURIComponent(c));
      if (!r) return [404, { error: 'not_found' }];
      const owner = userById(r.owner_id);
      return [200, { run: {
        id: r.id, title: r.title, emoji: r.emoji, theme: r.theme, goal: r.goal,
        period_hours: r.period_hours, max_lives: r.max_lives, regen_hours: r.regen_hours,
        owner_name: owner ? owner.nickname : null, owner_avatar: owner ? owner.avatar : null,
        members: db.memberships.filter((m) => m.run_id === r.id).length,
        already_member: !!membership(r.id, me.id),
      } }];
    }],

    ['POST', /^\/api\/join\/([^/]+)$/, ([, c]) => {
      const r = db.runs.find((x) => x.share_code === decodeURIComponent(c));
      if (!r) return [404, { error: 'not_found' }];
      let m = membership(r.id, me.id);
      if (!m) {
        const t = Math.floor(now());
        m = insert('memberships', {
          run_id: r.id, user_id: me.id, lives: r.max_lives, streak: 0, best_streak: 0, total_checkins: 0,
          status: 'active', cursor_period: periodIndex(r, t), last_checkin: null, last_regen: t, joined_at: t,
        });
      }
      return [200, { run: runState(r, m) }];
    }],
  ];

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, opts = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const path = url.pathname.replace(/^.*(?=\/api\/)/, '');
    if (!path.startsWith('/api/')) return realFetch(input, opts);
    const method = (opts.method || 'GET').toUpperCase();
    ensureMe();
    let body = {};
    try { body = opts.body ? JSON.parse(opts.body) : {}; } catch (e) { body = {}; }
    for (const [m, re, handler] of routes) {
      const match = method === m && path.match(re);
      if (!match) continue;
      const [status, data] = handler(match, body);
      await new Promise((res) => setTimeout(res, 120)); // как будто сеть
      return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ error: 'not_found' }), { status: 404 });
  };
})();
