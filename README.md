# Кулинарная книга (Recipe Book)

Приложение для ведения личной коллекции кулинарных рецептов.

Семестровый проект по дисциплине «Лабораторный практикум: Практический курс веб-разработки (React, TypeScript, Node и Supabase)».

- **Автор:** Иван Химич
- **Группа:** 24ПИ2

---

## О проекте (ЛР 9)

Проект объединяет **React, Node API и Supabase** в одном авторизованном сценарии `React → Node → Supabase`:
- **`frontend/`** (Vite + React + TypeScript, порт `5173`) — интерфейс. Создание рецепта (`POST /api/recipes`) и расчёт личной сводки (`GET /api/summary?from=...&to=...`) передают актуальный `access_token` из `useAuth().session` в заголовке `Authorization: Bearer <token>`. Остальной CRUD (чтение, обновление, удаление рецептов и ингредиенты) продолжает работать напрямую с Supabase под RLS.
- **`backend/`** (Node.js + Express + TypeScript + `@supabase/supabase-js`, порт `3000`) — проверяет обязательные переменные окружения при старте, верифицирует Bearer-токен через `authClient.auth.getUser(token)`, создаёт **отдельный Supabase-клиент на каждый запрос** через опцию `accessToken: async () => token` (без `service_role` / `secret`), выполняет runtime-валидацию, постраничную загрузку для сводки и маппинг ошибок БД в безопасные `400 / 401 / 403 / 404 / 409 / 413 / 500`.

Временный маршрут ЛР 8 `POST /api/summary/:kind` удалён. Контракт маршрутов описан в [docs/api.md](docs/api.md).

---

## Переменные окружения

### `frontend/.env.local` (по образцу `frontend/.env.example`)
- `VITE_SUPABASE_URL` — URL проекта Supabase
- `VITE_SUPABASE_PUBLISHABLE_KEY` — публичный ключ (Publishable Key)
- `VITE_API_BASE_URL` — базовый URL backend API (локально `http://localhost:3000`, в production — HTTPS-адрес без `/api`)

### `backend/.env` (по образцу `backend/.env.example`, не коммитится)
- `SUPABASE_URL` — URL проекта Supabase
- `SUPABASE_PUBLISHABLE_KEY` — публичный ключ (НЕ `service_role` / `sb_secret_`)
- `FRONTEND_ORIGIN` — разрешённый origin для CORS (по умолчанию `http://localhost:5173`; допускается список через запятую)
- `PORT` — порт HTTP API (по умолчанию `3000`)
- `HOST` — сетевой интерфейс (по умолчанию `0.0.0.0` для хостинга)

Инструкция по публикации (ЛР 10): [docs/deployment.md](docs/deployment.md).

---

## Подготовка БД и запуск двух процессов

1. Выполните в Supabase SQL Editor (по порядку, если БД ещё не создана):
   - `supabase/migrations/202611240001_initial_schema.sql`
   - `supabase/migrations/202611240002_recipes_auth_rls.sql`
   - `supabase/migrations/202612140001_lab7_relations_ingredients_rls.sql`
   - `supabase/seed.sql`

2. В **первом терминале** запустите backend (`http://localhost:3000`):
```bash
cd backend
npm ci
npm run dev
```

3. Во **втором терминале** запустите frontend (`http://localhost:5173`):
```bash
cd frontend
npm ci
npm run dev
```

---

## Проверка сборки, типов и тестов

### Backend
```bash
cd backend
npm run typecheck
npm test
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm run lint
npm run build
npm run preview
```

### Сценарий проверки (ЛР 9)
1. `GET /api/health` без токена → `200 { "status": "ok" }`.
2. `POST /api/summary/recipes` (старый маршрут ЛР 8) → `404`.
3. `POST /api/recipes` и `GET /api/summary?from=...&to=...` без токена или со случайным токеном → `401`.
4. Войти под аккаунтом A, создать рецепт — увидеть `POST /api/recipes` (`201`) в Network, строку в Supabase и обновлённую сводку через `GET /api/summary` (`200`).
5. Войти под аккаунтом B — создать свой рецепт и убедиться, что сводка и список изолированы от A.
6. Попытаться передать `owner_id` аккаунта A от имени B — API отклоняет с `400` (`fields.owner_id`), а RLS дополнительно блокирует подмену в БД.
