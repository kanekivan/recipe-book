# Публикация full-stack приложения (ЛР 10)

- **Репозиторий:** https://github.com/kanekivan/recipe-book
- **Frontend (production URL):** `<заполнить после деплоя static site>`
- **Backend `/api/health` (production URL):** `<заполнить после деплоя web service>/api/health`

> Секретные значения, пароли, токены и `service_role` ключи **не хранятся** в репозитории и клиентской сборке.

---

## 1. Подготовка и локальная проверка production-сборки

```bash
# Backend
cd backend
npm ci
npm run typecheck
npm test
npm run build
npm start

# Frontend (в другом терминале)
cd frontend
npm ci
npm run build
npm run preview
```

---

## 2. Настройка Backend (Web Service, например Render)

- **Root directory:** `backend`
- **Build command:** `npm ci && npm run build`
- **Start command:** `npm start` *(запускает `node dist/index.js`, без `tsx`)*
- **Host / Port:** сервер слушает `HOST` (по умолчанию `0.0.0.0`) и `PORT` из окружения платформы.
- **Переменные окружения (runtime):**
  - `SUPABASE_URL` — URL проекта Supabase
  - `SUPABASE_PUBLISHABLE_KEY` — публичный ключ (НЕ `service_role` / `sb_secret_`)
  - `FRONTEND_ORIGIN` — точный origin опубликованного frontend без пути и завершающего `/` (поддерживается список через запятую)
  - `PORT` — задаётся платформой
  - `HOST` — `0.0.0.0`

Проверка после деплоя: открыть `https://<backend-host>/api/health` → ожидается `200 { "status": "ok" }`.

---

## 3. Настройка Frontend (Static Site: Render / Netlify / Vercel / Cloudflare Pages)

- **Root directory:** `frontend`
- **Build command:** `npm ci && npm run build`
- **Publish directory:** `dist`
- **Переменные окружения (build-time, попадают в бандл):**
  - `VITE_SUPABASE_URL` — URL проекта Supabase
  - `VITE_SUPABASE_PUBLISHABLE_KEY` — публичный ключ
  - `VITE_API_BASE_URL` — публичный HTTPS-адрес backend **без** завершающего `/api`

> После любого изменения `VITE_*` переменных требуется **пересборка / redeploy** frontend.

### SPA fallback (чтобы `/recipes/:id` не давал 404 при обновлении)
- Для **Render / Netlify / Cloudflare Pages** уже добавлен [frontend/public/_redirects](../frontend/public/_redirects):
  `/* /index.html 200`
- Для **Vercel** уже добавлен [frontend/vercel.json](../frontend/vercel.json) с rewrite на `/index.html`.

---

## 4. Supabase: миграции и Auth URL Configuration

1. Применить миграции по порядку (если используется новый проект):
   - `supabase/migrations/202611240001_initial_schema.sql`
   - `supabase/migrations/202611240002_recipes_auth_rls.sql`
   - `supabase/migrations/202612140001_lab7_relations_ingredients_rls.sql`
   - `supabase/seed.sql`
2. В **Authentication → URL Configuration**:
   - **Site URL:** `https://<frontend-host>`
   - **Redirect URLs:**
     - `https://<frontend-host>/**`
     - `http://localhost:5173/**` *(для локальной разработки)*

---

## 5. Чек-лист проверки (smoke-test в чистом окне браузера)

1. Открыть публичный URL frontend и напрямую внутренний URL (`/recipes/...`) — не должно быть 404 хостинга.
2. Зарегистрировать/войти в аккаунт A.
3. Создать рецепт через форму — в Network виден `POST https://<backend-host>/api/recipes` → **`201`**.
4. Обновить страницу (`F5`) — рецепт сохраняется из Supabase.
5. Проверить редактирование, ингредиенты и два фильтра.
6. Открыть сводку — в Network виден `GET https://<backend-host>/api/summary?from=...&to=...` → **`200`**.
7. Войти под аккаунтом B — личные рецепты и сводка изолированы от аккаунта A (RLS).
8. Удалить тестовый рецепт, выйти — защищённый маршрут требует входа.
9. Проверить основной путь с телефона (в бандле нет `localhost`).
