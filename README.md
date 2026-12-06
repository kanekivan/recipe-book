# Кулинарная книга (Recipe Book)

Приложение для ведения личной коллекции кулинарных рецептов.

Семестровый проект по дисциплине «Лабораторный практикум: Практический курс веб-разработки (React, TypeScript, Node и Supabase)».

- **Автор:** Иван Химич
- **Группа:** 24ПИ2

---

## О проекте (ЛР 5)

На этапе лабораторной работы №5 создана реляционная схема базы данных в PostgreSQL (Supabase), настроены права доступа и Row Level Security (RLS), а источник справочника категорий перенесён из статического JSON в таблицу `public.categories` в Supabase.

### Схема базы данных
- `public.categories` (**публичный справочник**): `id` (`text`, PK), `name` (`text`, `unique`). Доступ для ролей `anon` и `authenticated`: только `SELECT`.
- `public.recipes` (**личные записи**): `id` (`uuid`, PK), `owner_id` (`uuid`, FK -> `auth.users.id`), `category_id` (`text`, FK -> `public.categories.id`), `title`, `description`, `difficulty`, `cooking_time_minutes`, `servings`, `calories`, `created_at`, `inserted_at`. Включает `CHECK`-ограничения (в т.ч. `hard` >= 30 мин). До ЛР 6 таблица полностью закрыта от клиентских ролей.
- `public.recipe_ingredients` (**связанная таблица**): `id`, `recipe_id` (FK -> `public.recipes.id`), `owner_id` (FK -> `auth.users.id`), `name`, `amount`, `is_checked`. Закрыта до ЛР 7.

> **Примечание об ограничении хранения:** Постоянным источником в ЛР 5 стал только справочник категорий из Supabase. Основные рецепты по-прежнему хранятся в оперативной памяти текущего сеанса (`App.tsx`) и при перезагрузке страницы возвращаются к демонстрационному набору. Перенос личных записей в БД будет выполнен в ЛР 6.

---

## Переменные окружения (`frontend/.env.local`)

Скопируйте `frontend/.env.example` в `frontend/.env.local` и укажите параметры учебного проекта Supabase:
- `VITE_SUPABASE_URL` — URL проекта Supabase
- `VITE_SUPABASE_PUBLISHABLE_KEY` — публичный ключ (Publishable Key)

*(Секретные ключи `service_role` и пароль БД во frontend и Git не добавляются).*

---

## Подготовка БД и запуск

1. В Supabase SQL Editor выполните сначала `supabase/migrations/202611240001_initial_schema.sql`, затем `supabase/seed.sql`.
2. Запустите frontend:
```bash
cd frontend
npm ci
npm run dev
```

## Проверка сборки и линтинга

```bash
cd frontend
npm run lint
npm run build
npm run preview
```
