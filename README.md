# Кулинарная книга (Recipe Book)

Приложение для ведения личной коллекции кулинарных рецептов.

Семестровый проект по дисциплине «Лабораторный практикум: Практический курс веб-разработки (React, TypeScript, Node и Supabase)».

- **Автор:** Иван Химич
- **Группа:** 24ПИ2

---

## О проекте (ЛР 6)

На этапе лабораторной работы №6 подключена аутентификация **Supabase Auth** (регистрация, вход, выход и отслеживание текущей сессии) и постоянное хранение личных рецептов в PostgreSQL (`public.recipes`). Настроены политики Row Level Security (`auth.uid() = owner_id`), гарантирующие изоляцию данных разных пользователей.

### Хранение и доступ
- Справочник `public.categories` открыт на `SELECT` всем.
- Таблица `public.recipes` доступна только авторизованным пользователям (`authenticated`) строго для собственных записей (`owner_id = auth.uid()`).
- Неавторизованный пользователь перенаправляется на экран входа/регистрации `/auth`.

---

## Переменные окружения (`frontend/.env.local`)

- `VITE_SUPABASE_URL` — URL проекта Supabase
- `VITE_SUPABASE_PUBLISHABLE_KEY` — публичный ключ (Publishable Key)

---

## Подготовка БД и запуск

1. Выполните в Supabase SQL Editor (по порядку):
   - `supabase/migrations/202611240001_initial_schema.sql`
   - `supabase/migrations/202611240002_recipes_auth_rls.sql`
   - `supabase/seed.sql`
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
