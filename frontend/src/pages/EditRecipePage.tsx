import { Link, useNavigate, useParams } from 'react-router'
import { RecipeForm } from '../components/RecipeForm'
import type { Recipe, RecipeDraft } from '../types/recipe'

type EditRecipePageProps = {
  recipes: Recipe[]
  onUpdate: (id: string, draft: RecipeDraft) => void
}

export function EditRecipePage({ recipes, onUpdate }: EditRecipePageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const recipe = recipes.find((item) => item.id === id)

  if (!recipe) {
    return (
      <section>
        <h1>Рецепт не найден</h1>
        <p>Запись с идентификатором {id} не найдена в списке рецептов.</p>
        <Link to="/recipes">К списку рецептов</Link>
      </section>
    )
  }

  const initialValues: RecipeDraft = {
    title: recipe.title,
    description: recipe.description,
    category: recipe.category,
    difficulty: recipe.difficulty,
    cookingTimeMinutes: recipe.cookingTimeMinutes,
    servings: recipe.servings,
    calories: recipe.calories,
    createdAt: recipe.createdAt,
  }

  return (
    <section>
      <h1>Редактирование рецепта</h1>
      <RecipeForm
        key={recipe.id}
        initialValues={initialValues}
        onSave={(draft) => {
          onUpdate(recipe.id, draft)
          navigate(`/recipes/${recipe.id}`)
        }}
        onCancel={() => navigate(`/recipes/${recipe.id}`)}
      />
    </section>
  )
}
