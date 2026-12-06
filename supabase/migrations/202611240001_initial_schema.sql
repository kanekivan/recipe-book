-- ЛР 5: Начальная схема данных «Кулинарная книга» (PostgreSQL / Supabase)

create table if not exists public.categories (
  id text primary key,
  name text not null unique,
  constraint categories_id_not_blank
    check (id = btrim(id) and id <> ''),
  constraint categories_name_not_blank
    check (name = btrim(name) and name <> '')
);

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  category_id text not null references public.categories(id)
    on update cascade on delete restrict,
  title text not null,
  description text not null default '',
  difficulty text not null,
  cooking_time_minutes integer not null,
  servings integer not null,
  calories integer not null,
  created_at date not null,
  inserted_at timestamptz not null default now(),
  constraint recipes_title_length
    check (char_length(btrim(title)) between 3 and 100),
  constraint recipes_description_length
    check (char_length(btrim(description)) >= 10),
  constraint recipes_difficulty_allowed
    check (difficulty in ('easy', 'medium', 'hard')),
  constraint recipes_cooking_time_range
    check (cooking_time_minutes between 1 and 1440),
  constraint recipes_servings_range
    check (servings between 1 and 100),
  constraint recipes_calories_range
    check (calories between 0 and 5000),
  constraint recipes_hard_min_time
    check (not (difficulty = 'hard' and cooking_time_minutes < 30))
);

create table if not exists public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  amount text not null default '',
  is_checked boolean not null default false,
  created_at timestamptz not null default now(),
  constraint recipe_ingredients_name_not_blank
    check (char_length(btrim(name)) between 1 and 120)
);

-- Включаем RLS на всех таблицах
alter table public.categories enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;

-- Отзываем все права по умолчанию у клиентских ролей
revoke all on table public.categories from anon, authenticated;
revoke all on table public.recipes from anon, authenticated;
revoke all on table public.recipe_ingredients from anon, authenticated;

-- Для публичного справочника категорий разрешаем только чтение (SELECT)
grant select on table public.categories to anon, authenticated;

create policy "categories are publicly readable"
on public.categories
for select
to anon, authenticated
using (true);

-- Личные таблицы recipes и recipe_ingredients в ЛР 5 полностью закрыты:
-- ни прав GRANT, ни политик RLS для anon/authenticated пока нет.
