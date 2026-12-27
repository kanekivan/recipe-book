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
