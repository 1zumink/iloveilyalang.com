// Английский — вайб-код «Striker». Формат — как в common.js.
I18N.add({
 "вайб-код · Telegram Mini App": "vibe code · Telegram Mini App",
 "Striker — челленджи-серии с друзьями в Telegram": "Striker&nbsp;— streak challenges with friends in Telegram",
 "Мини-приложение в Telegram: создаёшь забег, делишься ссылкой и отмечаешься каждый период. Пропустил — теряешь жизнь, на нуле забег сгорает": "A Telegram mini app: you start a run, share the link and check in every period. Miss one&nbsp;— you lose a life; at zero the run burns out",
 "Роль: продукт, постановка задач, визуальное направление, проверка": "<b>Role:</b> product, task briefs, visual direction, review",
 "Стек: Python, Flask, SQLite, HTML, CSS, JavaScript, Telegram Web App": "<b>Stack:</b> Python, Flask, SQLite, HTML, CSS, JavaScript, Telegram Web App",
 "ИИ: Claude Code + дизайн-скиллы для агента": "<b>AI:</b> Claude Code + design skills for the agent",
 "Привычки проще держать вместе. Забег вроде «10к шагов каждый день»: друзья заходят по ссылке, отмечаются, видят таблицу лидеров, а жизни постепенно восстанавливаются.": "Habits are easier to keep together. A run like &laquo;10k steps every day&raquo;: friends join via a link, check in, see the leaderboard, and lives slowly regenerate.",
 "Бэкенд на Flask и стандартном sqlite3 без ORM, фронтенд на чистых HTML, CSS и JS. Жизни пересчитываются лениво при каждом чтении: за каждый закрытый период без отметки снимается жизнь, за время простоя начисляется регенерация. Отметка уникальна на период, повторный тап ничего не ломает.": "The backend is Flask with plain sqlite3 and no ORM, the front-end is pure HTML, CSS and JS. Lives are recalculated lazily on every read: each closed period without a check-in takes a life, and idle time earns regeneration. A check-in is unique per period, so a second tap breaks nothing.",
 "Агент работал на Claude Opus 4.8. Для визуала подключил к нему три дизайн-скилла — наборы правил про полировку интерфейса, анимации и премиальный вид. Так получился стиль Ethereal Glass: OLED-чёрный фон, светящиеся орбы, карточки с двойной рамкой и свои кривые анимаций.": "The agent ran on Claude Opus&nbsp;4.8. For the visuals I gave it three design skills&nbsp;— rule sets on interface polish, animation and a premium look. That&rsquo;s how the Ethereal Glass style came about: an OLED-black background, glowing orbs, double-bordered cards and custom animation curves.",
 "Безопасность по документации Telegram: с токеном бота подпись initData проверяется через HMAC-SHA256, без токена приложение открывается в обычном браузере в режиме разработки.": "Security follows the Telegram docs: with a bot token the initData signature is verified via HMAC-SHA256; without a token the app opens in a regular browser in development mode.",
 "Готовое мини-приложение: онбординг с аватаром и цветом, серии с таймером периода, профиль со статистикой, создание забега, приглашение по ссылке и таблица лидеров.": "A finished mini app: onboarding with an avatar and a colour, streaks with a period timer, a profile with stats, creating a run, invites via a link and a leaderboard.",
 "Открыть Mini App": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 4.5v15l12-7.5z\" fill=\"currentColor\" /></svg>Open the Mini App",
 "Вне Telegram, как в dev-режиме бэкенда. API Flask повторён в браузере: те же серии, жизни и таблица. Демо работает в браузере без сервера: данные выдуманные, после перезагрузки всё сбрасывается.": "Outside Telegram, as in the backend&rsquo;s dev mode. The Flask API is mirrored in the browser: the same streaks, lives and leaderboard. The demo runs in the browser without a server: the data is made up, and everything resets on reload.",
 "Жизни": "Lives",
 "Пропуск периода снимает жизнь, на нуле забег сгорает, со временем жизни восстанавливаются.": "Missing a period costs a life, at zero the run burns out, and lives regenerate over time.",
 "Шеринг": "Sharing",
 "Ссылка вида t.me/бот?startapp=код открывает экран присоединения к забегу.": "A link like t.me/bot?startapp=code opens the screen for joining a run.",
 "Тема, haptics и шеринг из Telegram Web App, проверка подписи initData на сервере.": "Theme, haptics and sharing from the Telegram Web App, initData signature checks on the server.",
 "Следующий проект: Let me out — история, собранная по ТЗ для агента →": "Next project: Let me out&nbsp;— a story built from a brief for an agent &rarr;",
 "Прототип Striker прямо на странице": "The Striker prototype right on the page",
 "Онбординг": "Onboarding",
 "Серии": "Streaks",
 "Новый забег": "New run",
 "Профиль": "Profile",
 "Striker — серии с друзьями в Telegram — Илья Ланг": "Striker — streaks with friends in Telegram — Ilya Lang"
});

// скриншоты демо на английском
I18N.addImages({
 "cases/STR/STR_1.jpg": "cases/STR/STR_1.en.jpg",
 "cases/STR/STR_2.jpg": "cases/STR/STR_2.en.jpg",
 "cases/STR/STR_3.jpg": "cases/STR/STR_3.en.jpg",
 "cases/STR/STR_4.jpg": "cases/STR/STR_4.en.jpg"
});
