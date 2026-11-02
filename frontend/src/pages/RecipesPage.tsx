import { useState } from 'react'
import { Link } from 'react-router'
import { RecipeCard } from '../components/RecipeCard'
import type { Recipe, RecipeCategory } from '../types/recipe'

type RecipesPageProps = {
  recipes: Recipe[]
}

export function RecipesPage({ recipes }: RecipesPageProps) {
  const [category, setCategory] = useState<RecipeCategory | 'all'>('all')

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
          onChange={(e) => {
            const value = e.target.value
            if (
              value === 'all' ||
              value === 'soup' ||
              value === 'main' ||
              value === 'salad' ||
              value === 'dessert' ||
              value === 'bakery'
            ) {
              setCategory(value)
            }
          }}
        >
          <option value="all">Все</option>
          <option value="soup">Суп</option>
          <option value="main">Основное блюдо</option>
          <option value="salad">Салат</option>
          <option value="dessert">Десерт</option>
          <option value="bakery">Выпечка</option>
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
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </section>
  )
}
