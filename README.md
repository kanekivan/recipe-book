# Кулинарная книга (Recipe Book)

Приложение для ведения личной коллекции кулинарных рецептов.

Семестровый проект по дисциплине «Лабораторный практикум: Практический курс веб-разработки (React, TypeScript, Node и Supabase)».

- **Автор:** Иван Химич
- **Группа:** 24ПИ2

---

## О проекте (ЛР 8)

Проект состоит из **двух отдельных процессов**:
- **`frontend/`** (Vite + React + TypeScript, порт `5173`) — интерфейс и работа с Supabase (Auth, CRUD рецептов, ингредиенты, фильтры ЛР 7).
- **`backend/`** (Node.js + Express + TypeScript, порт `3000`) — отдельный HTTP API с маршрутами `GET /api/health` и `POST /api/summary/recipes`, runtime-валидацией, CORS, лимитом JSON `100kb` и едиными обработчиками `400 / 404 / 413 / 500`.

На экране списка рецептов добавлена панель сводки (`RecipeSummaryPanel`), которая отправляет только нужные поля (`difficulty`, `cookingTimeMinutes`, `calories`) в Node API, отображает загрузку, результат или ошибку и помечает старые числа устаревшими при изменении списка. Данные по-прежнему хранятся в Supabase; в ЛР 8 backend ничего не записывает и не читает БД.

Контракт маршрутов описан в [docs/api.md](docs/api.md).

---

## Переменные окружения

### `frontend/.env.local` (по образцу `frontend/.env.example`)
- `VITE_SUPABASE_URL` — URL проекта Supabase
- `VITE_SUPABASE_PUBLISHABLE_KEY` — публичный ключ (Publishable Key)
- `VITE_API_BASE_URL` — базовый URL backend API (локально `http://localhost:3000`)

### `backend/.env` (необязательно в ЛР 8, по образцу `backend/.env.example`)
- `PORT` — порт HTTP API (по умолчанию `3000`)
- `FRONTEND_ORIGIN` — разрешённый origin для CORS (по умолчанию `http://localhost:5173`)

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

### Сценарий ручной проверки (ЛР 8)
1. Открыть `http://localhost:3000/api/health` — ответ `200 { "status": "ok" }`.
2. На странице `/recipes` нажать «Рассчитать», проверить в DevTools → Network запрос `POST /api/summary/recipes`.
3. Изменить/добавить рецепт через CRUD и снова нажать «Рассчитать» — числа обновятся.
4. Отправить неверные поля и битый JSON через `curl` — получить `400`; открыть `/api/unknown` или `/api/summary/tasks` — получить `404`.
5. Остановить backend и нажать «Рассчитать» — появится понятная ошибка, а CRUD через Supabase продолжит работать.
