# Отчёт о прогрессе разработки проекта «Кулинарная книга»

- **Автор:** Иван Химич
- **Группа:** 24ПИ2
- **Репозиторий на GitHub:** https://github.com/kanekivan/recipe-book

---

## Лабораторная работа №6: Supabase Auth и личные записи

### Результат этапа
- Добавлена миграция `supabase/migrations/202611240002_recipes_auth_rls.sql`, открывающая `SELECT`, `INSERT`, `UPDATE`, `DELETE` на `public.recipes` для роли `authenticated` с политиками RLS `auth.uid() = owner_id`.
- Реализован `AuthProvider` (`src/context/AuthContext.tsx`) и хук `useAuth`, отслеживающие сессию через `supabase.auth.getSession()` и `onAuthStateChange`.
- Создана страница `AuthPage` (`/auth`) с переключением между входом и регистрацией, а также защищённый маршрут `ProtectedRoute`.
- В шапку приложения (`AppLayout`) добавлено отображение email пользователя и кнопка «Выйти».
- Создан сервис `src/services/recipes.ts`, переводящий загрузку списка, просмотр карточки и операции сохранения рецептов на реальную БД Supabase.

### Шаги проверки
1. Открыть приложение без сессии — происходит перенаправление на `/auth`.
2. Зарегистрировать первый аккаунт, создать 1–2 рецепта и обновить страницу (`F5`) — рецепты сохраняются.
3. Нажать «Выйти» и войти под вторым аккаунтом — список пуст, чужие рецепты не видны.
4. Создать рецепт во втором аккаунте и вернуться в первый — каждый аккаунт видит только свои записи.
5. Выполнить `npm run lint` и `npm run build` — без ошибок.

---

## Лабораторная работа №7: Полный CRUD, связи и поиск

### Сценарий и схема данных
- **Основная таблица:** `public.recipes`
- **Справочник:** `public.categories` (`recipes.category_id -> categories.id ON UPDATE CASCADE ON DELETE RESTRICT`)
- **Дочерняя личная таблица:** `public.recipe_ingredients` (`recipe_ingredients.recipe_id -> recipes.id ON DELETE CASCADE`)
- **Параметры отбора:** поиск по названию (`query`, `ilike` с ограничением 100 символов и экранированием `\`, `%`, `_`), категория (`categoryId`), сложность (`difficulty`).

### Результат этапа
- Добавлена миграция `supabase/migrations/202612140001_lab7_relations_ingredients_rls.sql`:
  - явно закреплены внешние ключи (`ON UPDATE CASCADE ON DELETE RESTRICT` для `category_id` и `ON DELETE CASCADE` для `recipe_id`);
  - добавлены индексы `recipes_owner_category_idx`, `recipes_owner_difficulty_idx`, `recipes_category_id_idx`, `recipe_ingredients_recipe_id_idx`, `recipe_ingredients_owner_id_idx`;
  - настроены права и RLS-политики на `public.recipe_ingredients` (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) с проверкой `owner_id` и принадлежности родительского рецепта (`exists (select 1 from public.recipes ...)`).
- В `src/types/recipe.ts` и `src/services/recipes.ts` добавлены `RecipeFilters`, `emptyRecipeFilters`, вложенная выборка `categories(id, name)` и фильтрация на стороне Supabase.
- Реализована панель фильтров `src/components/RecipeFiltersForm.tsx` с черновиком состояния, кнопками «Применить» и «Сбросить», а на `RecipesPage` разделены состояния «список пуст», «совпадений нет» и «ошибка запроса».
- Созданы `src/types/ingredient.ts` и `src/services/ingredients.ts`, а на `RecipeDetailsPage` добавлено управление ингредиентами рецепта (список, добавление, отметка выполнения, удаление) и предупреждение о каскадном удалении.
- В `NewRecipePage` и `EditRecipePage` после сохранения выполняется повторное чтение `getRecipeById` перед переходом на карточку, текст формы сохраняется при ошибке сети, а повторная отправка блокируется состоянием `isSaving`.

### Шаги проверки
1. Создать под аккаунтом A два рецепта с разными категориями и сложностью, обновить страницу (`F5`) — названия категорий приходят из объединённого запроса, записи сохраняются.
2. Проверить фильтрацию по названию, по сочетанию категории и сложности, состояние «совпадений нет» и кнопку «Сбросить фильтры».
3. На карточке рецепта добавить ингредиенты, отметить один чекбоксом, обновить страницу (`F5`) — отметка сохраняется; удалить второй ингредиент; отредактировать заголовок рецепта.
4. Отключить сеть в DevTools (Offline) при создании/сохранении рецепта или ингредиента — форма показывает ошибку и сохраняет введённый черновик, кнопка разблокируется для повторной отправки.
5. Войти под аккаунтом B — список пуст, прямой переход на `/recipes/<id>` аккаунта A показывает «Рецепт не найден» (RLS защищает и рецепт, и его ингредиенты).
6. Вернуться в аккаунт A и удалить рецепты — подтвердить каскадное удаление ингредиентов.
7. Выполнить `npm run lint`, `npm run build` и `npm run preview`.

---

## Лабораторная работа №8: Node API и экран сводки

### Результат этапа
- Создан отдельный пакет `backend/` (`package.json`, `package-lock.json`, `tsconfig.json`, `.env.example`) на Node.js, Express, CORS и TypeScript (`type: "module"`, сборка в `dist/`).
- Реализована чистая функция `calculateRecipeSummary(items, maxQuickMinutes = 30)` и runtime-валидатор `parseSummaryBody` в `backend/src/summary.ts` (проверка типов, границ, лимит массива 500, правило `hard >= 30 мин`).
- Реализованы `GET /api/health` (`{ status: 'ok' }`), `POST /api/summary/:kind` (поддерживается только `recipes`, иначе `404`), CORS с настройкой `FRONTEND_ORIGIN`, `express.json({ limit: '100kb' })`, fallback `404` и единый обработчик ошибок `400 / 404 / 413 / 500` без stack trace.
- Во frontend добавлены `VITE_API_BASE_URL`, сервис `frontend/src/services/summary.ts` (передаёт только `difficulty`, `cookingTimeMinutes`, `calories`) и панель `frontend/src/components/RecipeSummaryPanel.tsx` на `RecipesPage` с тремя состояниями (ожидание, загрузка, результат/ошибка) и отметкой устаревших чисел при изменении списка.
- Добавлены проверки `node:test` (`backend/src/summary.test.ts` — пустой набор, граница 30/31 мин, валидация; `backend/src/api.test.ts` — `health`, `200`, `400`, битый JSON, `404`).
- Описан контракт API в `docs/api.md`, обновлены команды запуска двух процессов в `README.md`.

### Шаги проверки
1. `cd backend && npm run typecheck && npm test && npm run build` — без ошибок.
2. `cd frontend && npm run lint && npm run build` — без ошибок.
3. Запустить два процесса (`backend` на `:3000`, `frontend` на `:5173`), открыть `GET /api/health` → `{ "status": "ok" }`.
4. На `/recipes` нажать «Рассчитать», увидеть запрос `POST /api/summary/recipes` в Network и 4 показателя.
5. Проверить пустой список, граничный рецепт ровно 30 минут, изменение рецепта через CRUD и повторный расчёт.
6. Проверить через `curl` неверное тело (`400`), битый JSON (`400`), неизвестный `kind` и маршрут (`404`).
7. Остановить `backend` — панель показывает ошибку доступности API, CRUD через Supabase остаётся рабочим.

---

## Лабораторная работа №9: React, Node и Supabase в одном сценарии

### Результат этапа
- В `backend/` установлен `@supabase/supabase-js` и обновлены `backend/.env.example` и `backend/src/config.ts` с проверкой обязательных переменных (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`) при старте и запретом `service_role` / `sb_secret_`.
- Добавлена фабрика `backend/src/supabase.ts`: отдельный stateless `authClient` для `getUser(token)` и `createUserClient(config, token)` с опцией `accessToken: async () => token` (новый клиент на каждый HTTP-запрос, без `global.headers.Authorization` и без сохранения сессии).
- Добавлен auth middleware `backend/src/auth.ts` (`createRequireUser`), проверяющий `Authorization: Bearer ...` через `getUser(token)` и сохраняющий `{ token, userId }` в `res.locals.auth` только на время текущего запроса.
- Добавлены `backend/src/recipes.ts`:
  - `parseCreateRecipe` (строгая runtime-валидация по правилам БД `CHECK`, явный отказ при передаче `owner_id` / `ownerId` / `id` / `inserted_at`);
  - `parseDateRange` (проверка `YYYY-MM-DD`, `from <= to`, лимит `732` дня);
  - `loadAllRecipesForSummary` (постраничная загрузка по `500` строк через детерминированный `order` и `.range(...)` до неполной страницы);
  - `mapSupabaseError` (перевод `23505 -> 409`, `23503/23514/22P02 -> 400`, `42501 -> 403`, остальное -> безопасный `500`).
- В `backend/src/app.ts` **удалён** временный `POST /api/summary/:kind`, добавлены защищённые `POST /api/recipes` (`201`) и `GET /api/summary?from=...&to=...` (`200`).
- Во frontend добавлен `frontend/src/services/api.ts` (`apiFetch` + `ApiError`), `NewRecipePage` переведена на `createRecipeViaApi` с передачей актуального `session.access_token`, обработкой `401` (ссылка на повторный вход с сохранением черновика) и `400` (`fieldErrors`). `RecipeSummaryPanel` переведена на `GET /api/summary` с выбором периода `[from, to]` и обработкой `401`.
- Расширены автотесты `node:test`: `summary.test.ts` (чистая функция), `recipes.test.ts` (валидация, запрет `owner_id`, диапазон дат, пагинация 2 страниц, маппинг ошибок), `api.test.ts` (публичный health, `404` на удалённый маршрут ЛР 8, `401`, `400` при подмене `owner_id`, `201` с `owner_id` из токена, параллельные запросы A и B без смешивания контекстов).
- Обновлены `docs/api.md` и `README.md`.

### Сценарий проверки двух аккаунтов
1. `cd backend && npm run typecheck && npm test && npm run build` — без ошибок.
2. `cd frontend && npm run lint && npm run build` — без ошибок.
3. Проверить живой сервер: `GET /api/health` → `200`, `POST /api/summary/recipes` → `404`, `POST /api/recipes` и `GET /api/summary` без токена или с фейковым токеном → `401`.
4. Войти как аккаунт A → создать рецепт через форму (`POST /api/recipes` `201` в Network) → `F5` → проверить строку в Supabase и `GET /api/summary` (`200`).
5. Войти как аккаунт B → создать другой рецепт → проверить, что список и сводка B не содержат данные A.
6. От имени B отправить `POST /api/recipes` с `owner_id` аккаунта A → получить `400 VALIDATION_ERROR` с `fields.owner_id`.
7. Отправить параллельные запросы A и B (покрыто автотестом в `api.test.ts` и можно повторить двумя `curl`) — контексты не смешиваются.
8. После ручной проверки удалить тестовые рецепты через кнопку удаления в интерфейсе.

---

## Лабораторная работа №10: Публикация full-stack приложения

### Результат этапа
- `backend/src/config.ts` и `backend/src/index.ts` подготовлены к хостингу: добавлена переменная `HOST` (по умолчанию `0.0.0.0`), проверка `PORT`, логирование `API is listening on ${host}:${port}`, нормализация завершающего `/` в `FRONTEND_ORIGIN`.
- В `backend/src/app.ts` обновлён production CORS: точная проверка origin (поддержка одного origin или списка через запятую), методы `GET`, `POST`, `PATCH`, `DELETE`, `OPTIONS`, заголовки `Authorization`, `Content-Type`.
- Обновлён `backend/.env.example` (добавлена переменная `HOST=0.0.0.0`).
- Добавлены правила SPA fallback: `frontend/public/_redirects` (`/* /index.html 200` для Render/Netlify/Cloudflare Pages) и `frontend/vercel.json` (rewrite для Vercel).
- Добавлена инструкция по публикации `docs/deployment.md`, обновлён `README.md`.
- Локально проверены `npm ci`, `npm run typecheck`, `npm test`, `npm run build` (backend) и `npm ci`, `npm run build` (frontend).

### Остаётся выполнить на аккаунтах хостинга и Supabase
1. Задеплоить `backend` как web service (`Root directory: backend`, `npm ci && npm run build`, `npm start`) и задать runtime-переменные (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `FRONTEND_ORIGIN`, `HOST=0.0.0.0`).
2. Задеплоить `frontend` как static site (`Root directory: frontend`, `npm ci && npm run build`, `Publish directory: dist`) и задать build-time переменные (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_BASE_URL`).
3. В Supabase Auth → URL Configuration указать production `Site URL` и `Redirect URLs`.
4. Записать публичные URL в `docs/deployment.md` и пройти smoke-тест из чистого окна и с телефона.
