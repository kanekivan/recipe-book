import { Link } from 'react-router'
import type { Recipe } from '../types/recipe'
import { difficultyLabels } from '../types/recipe'

type RecipeCardProps = {
  recipe: Recipe
  categoryName: string
}

export function RecipeCard({ recipe, categoryName }: RecipeCardProps) {
  return (
    <article className="recipe-card">
      <h2>
        <Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link>
      </h2>
      <p>{recipe.description}</p>
      <p>Категория: {categoryName}</p>
      <p>Сложность: {difficultyLabels[recipe.difficulty] ?? recipe.difficulty}</p>
      <p>Время приготовления: {recipe.cookingTimeMinutes} мин.</p>
    </article>
  )
}
