-- ЛР 7: Связи, индексы и RLS для дочерней таблицы ингредиентов (recipe_ingredients)

-- 1. Явно фиксируем внешний ключ recipes.category_id -> categories(id)
alter table public.recipes
  drop constraint if exists recipes_category_id_fkey;

alter table public.recipes
  add constraint recipes_category_id_fkey
  foreign key (category_id) references public.categories(id)
  on update cascade on delete restrict;

-- 2. Явно фиксируем каскадное удаление дочерних ингредиентов при удалении рецепта
alter table public.recipe_ingredients
  drop constraint if exists recipe_ingredients_recipe_id_fkey;

alter table public.recipe_ingredients
  add constraint recipe_ingredients_recipe_id_fkey
  foreign key (recipe_id) references public.recipes(id)
  on delete cascade;

-- 3. Индексы под частые запросы фильтрации и связей
create index if not exists recipes_owner_category_idx
  on public.recipes(owner_id, category_id);

create index if not exists recipes_owner_difficulty_idx
  on public.recipes(owner_id, difficulty);

create index if not exists recipes_category_id_idx
  on public.recipes(category_id);

create index if not exists recipe_ingredients_recipe_id_idx
  on public.recipe_ingredients(recipe_id);

create index if not exists recipe_ingredients_owner_id_idx
  on public.recipe_ingredients(owner_id);

-- 4. Значение по умолчанию owner_id и права на дочернюю таблицу recipe_ingredients
alter table public.recipe_ingredients
  alter column owner_id set default auth.uid();

grant select, insert, update, delete on table public.recipe_ingredients to authenticated;

-- 5. Политики RLS для recipe_ingredients:
-- проверяем не только owner_id самой строки, но и принадлежность родительского рецепта
create policy "ingredients select own parent"
on public.recipe_ingredients
for select
to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.recipes parent
    where parent.id = recipe_id
      and parent.owner_id = (select auth.uid())
  )
);

create policy "ingredients insert own parent"
on public.recipe_ingredients
for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.recipes parent
    where parent.id = recipe_id
      and parent.owner_id = (select auth.uid())
  )
);

create policy "ingredients update own parent"
on public.recipe_ingredients
for update
to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.recipes parent
    where parent.id = recipe_id
      and parent.owner_id = (select auth.uid())
  )
)
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.recipes parent
    where parent.id = recipe_id
      and parent.owner_id = (select auth.uid())
  )
);

create policy "ingredients delete own parent"
on public.recipe_ingredients
for delete
to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.recipes parent
    where parent.id = recipe_id
      and parent.owner_id = (select auth.uid())
  )
);
