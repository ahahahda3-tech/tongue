# Tongue — тренажёр английского

Статический фронтенд на чистом JS (без сборки), деплой на Vercel: https://tongue-ebon.vercel.app
Опционально: сервер озвучки (`server/`) и Supabase для входа и лидерборда.

## Возможности
Интервальные повторения слов (SM-2-подобный алгоритм), 12 времён с тренажёром, речь с распознаванием (Chrome/Edge),
аудирование, чтение с кликом по слову, профиль и достижения, лидерборд, Plus-подписка (пока демо).

## Запуск локально
Любой статический сервер: `npx serve .` или расширение Live Server. Открывать `index.html` через `file://` нельзя —
не работают localStorage и вход.

## Порядок подключения скриптов (в `index.html`)
Скрипты — это слои поверх `app.js`, они **зависят от порядка**:
`intro → data → app → extend → fix-words → galaxy → profile → profile-fix → badges-tab → reading-fix →
voice-fix → human-voice → voice-settings → leaderboard → auth → words-mute → words-10k-data → words-10k → premium`.
Особенности: `leaderboard.js` оборачивает `addXP`, поэтому идёт после `extend.js`; `auth.js` кладёт кнопку выхода с
`id="acct-logout"` — `voice-settings.js` удаляет из сайдбара все остальные кнопки.

## Supabase (вход и лидерборд)
1. В `index.html` заданы `SUPABASE_URL` и publishable-ключ (его публиковать можно; **service_role-ключ — никогда**).
2. Включи провайдер Google: Authentication → Providers.
3. Выполни `supabase/schema.sql` в SQL Editor — создаст `daily_stats`, политики RLS и представления лидерборда.
4. «Сегодня»/«неделя» в лидерборде считаются по UTC.

## Сервер озвучки (необязательно)
```
cd server && npm install && npm start      # http://localhost:8080/tts?text=Hello
```
Переменные: `PORT`, `ALLOWED_ORIGIN` (через запятую). Подключение на фронте — `edge-tts.js` (сейчас закомментирован
в `index.html` и содержит только заглушку).

## Известные ограничения
- **Подписка Plus живёт в localStorage** — это демо. Промокоды и срок можно подменить в консоли браузера. Для реальных
  денег нужны серверная проверка (платёжный провайдер + webhook + запись статуса в Supabase) и проверка на сервере.
- Служебные страницы `audit.html`, `build-words.html`, `asd.html` (устаревшая копия главной) публично доступны на сайте.
- `words-10k-data.js` весит ~2,2 МБ и грузится синхронно.
