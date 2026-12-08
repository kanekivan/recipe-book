-- ЛР 6: Права и политики RLS для личных рецептов авторизованных пользователей

grant select, insert, update, delete on table public.recipes to authenticated;

create policy "users can view own recipes"
on public.recipes
for select
to authenticated
using (auth.uid() = owner_id);

create policy "users can insert own recipes"
on public.recipes
for insert
to authenticated
with check (auth.uid() = owner_id);

create policy "users can update own recipes"
on public.recipes
for update
to authenticated
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

create policy "users can delete own recipes"
on public.recipes
for delete
to authenticated
using (auth.uid() = owner_id);
