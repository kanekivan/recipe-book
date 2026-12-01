import { Link, useNavigate, useParams } from 'react-router'
import type { Recipe } from '../types/recipe'
import { difficultyLabels } from '../types/recipe'
import { useCategories } from '../hooks/useCategories'

type RecipeDetailsPageProps = {
  recipes: Recipe[]
  onDelete: (id: string) => void
}

export function RecipeDetailsPage({ recipes, onDelete }: RecipeDetailsPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const recipe = recipes.find((item) => item.id === id)
  const { load } = useCategories()
  const categories = load.status === 'success' ? load.data : []

  if (!recipe) {
    return (
      <section>
        <h1>Рецепт не найден</h1>
        <p>Запись с идентификатором {id} не найдена в списке рецептов.</p>
        <Link to="/recipes">К списку рецептов</Link>
      </section>
    )
  }

  return (
    <section className="recipe-details">
      <h1>{recipe.title}</h1>
      <p>{recipe.description}</p>
      <p><strong>Категория:</strong> {categories.find((c) => c.id === recipe.category)?.name ?? recipe.category}</p>
      <p><strong>Сложность:</strong> {difficultyLabels[recipe.difficulty] ?? recipe.difficulty}</p>
      <p><strong>Время приготовления:</strong> {recipe.cookingTimeMinutes} мин.</p>
      <p><strong>Порций:</strong> {recipe.servings}</p>
      <p><strong>Калорийность:</strong> {recipe.calories} ккал</p>
      <p><strong>Дата добавления:</strong> {recipe.createdAt}</p>
      <div className="recipe-actions">
        <Link to={`/recipes/${recipe.id}/edit`}>Редактировать</Link>
        {' | '}
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Удалить рецепт «${recipe.title}»?`)) {
              onDelete(recipe.id)
              navigate('/recipes', { replace: true })
            }
          }}
        >
          Удалить
        </button>
        {' | '}
        <Link to="/recipes">К списку рецептов</Link>
      </div>
    </section>
  )
}
