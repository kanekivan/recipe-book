# Отчёт о прогрессе разработки проекта «Кулинарная книга»

- **Автор:** Иван Химич
- **Группа:** 24ПИ2
- **Репозиторий на GitHub:** https://github.com/kanekivan/recipe-book

---

## Лабораторная работа №5: Схема данных и справочник в Supabase

### Результат этапа
- Описана миграция `supabase/migrations/202611240001_initial_schema.sql` для таблиц `public.categories`, `public.recipes` и `public.recipe_ingredients` с PK, FK, `NOT NULL` и предметными `CHECK`-ограничениями.
- Настроены права PostgreSQL (`REVOKE ALL`, `GRANT SELECT` на справочник) и включён Row Level Security (RLS) на всех таблицах; личные таблицы полностью закрыты до ЛР 6.
- Подготовлен воспроизводимый `supabase/seed.sql` с `ON CONFLICT (id) DO UPDATE` для 5 категорий.
- Установлен `@supabase/supabase-js`, создан единый клиент `frontend/src/lib/supabase.ts` с проверкой переменных окружения `VITE_SUPABASE_URL` и `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Сервис `frontend/src/services/categories.ts` переключён на запрос к Supabase (`supabase.from('categories').select('id, name').order('name').abortSignal(signal)`), удалён прежний `public/demo/*.json`.
- В `RecipeForm` добавлена кнопка «Обновить справочник» без сброса введённого черновика.

### Порядок применения SQL
1. В SQL Editor проекта Supabase выполнить файл `supabase/migrations/202611240001_initial_schema.sql`.
2. Затем выполнить файл `supabase/seed.sql`.

### Шаги проверки
1. Проверить в Table Editor заполненную таблицу `categories` (5 строк) и пустую таблицу `recipes`.
2. Выполнить безопасные проверки ограничений в SQL Editor (пустой `id`, повтор `id`, неизвестный `category_id`) — получить ожидаемые ошибки ограничений.
3. Удалить временно `.env.local` и запустить приложение — увидеть понятную ошибку конфигурации. Вернуть `.env.local` и перезапустить `npm run dev`.
4. Открыть `/recipes/new`, убедиться во вкладке Network в запросе к домену Supabase.
5. Изменить `name` одной категории через SQL, нажать «Обновить справочник» — убедиться в обновлении списка без потери черновика.
6. Очистить `categories` через SQL — увидеть пустое состояние; повторно применить `seed.sql` и нажать «Обновить справочник».
7. Временно проверить попытку клиентской вставки (`insert`) в `categories` и `select` из `recipes` — убедиться в запрете доступа (ошибка RLS / `permission denied`), после чего убрать тестовый код.
8. Выполнить `npm run lint`, `npm run build` и `npm run preview`.
