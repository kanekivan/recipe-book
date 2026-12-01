import { useState } from 'react'
import { Link } from 'react-router'
import { RecipeCard } from '../components/RecipeCard'
import { useCategories } from '../hooks/useCategories'
import type { Recipe } from '../types/recipe'

type RecipesPageProps = {
  recipes: Recipe[]
}

export function RecipesPage({ recipes }: RecipesPageProps) {
  const [category, setCategory] = useState<string>('all')
  const { load } = useCategories()
  const categories = load.status === 'success' ? load.data : []

  const visibleRecipes = recipes.filter(
    (recipe) => category === 'all' || recipe.category === category
  )

  return (
    <section>
      <h1>Мои рецепты</h1>
      <Link to="/recipes/new">Добавить рецепт</Link>

      <div className="filter-block">
        <label htmlFor="category-filter">Фильтр по категории: </label>
        <select
          id="category-filter"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">Все</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => setCategory('all')}>
          Сбросить фильтр
        </button>
      </div>

      {recipes.length === 0 ? (
        <p>Рецептов пока нет.</p>
      ) : visibleRecipes.length === 0 ? (
        <p>В выбранной категории рецептов не найдено.</p>
      ) : (
        <div className="recipe-list">
          {visibleRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              categoryName={
                categories.find((c) => c.id === recipe.category)?.name ?? recipe.category
              }
            />
          ))}
        </div>
      )}
    </section>
  )
}
