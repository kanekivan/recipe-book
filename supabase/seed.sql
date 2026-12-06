-- Воспроизводимые справочные данные категорий блюд
insert into public.categories (id, name)
values
  ('soup', 'Суп'),
  ('main', 'Основное блюдо'),
  ('salad', 'Салат'),
  ('dessert', 'Десерт'),
  ('bakery', 'Выпечка')
on conflict (id) do update
set name = excluded.name;
