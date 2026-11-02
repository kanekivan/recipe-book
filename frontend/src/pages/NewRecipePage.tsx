import { useNavigate } from 'react-router'
import { RecipeForm } from '../components/RecipeForm'
import type { RecipeDraft } from '../types/recipe'

type NewRecipePageProps = {
  onCreate: (draft: RecipeDraft) => string
}

const emptyRecipe: RecipeDraft = {
  title: '',
  description: '',
  category: 'soup',
  difficulty: 'medium',
  cookingTimeMinutes: 30,
  servings: 2,
  calories: 250,
  createdAt: new Date().toISOString().slice(0, 10),
}

export function NewRecipePage({ onCreate }: NewRecipePageProps) {
  const navigate = useNavigate()

  function handleSave(draft: RecipeDraft) {
    const id = onCreate(draft)
    navigate(`/recipes/${id}`)
  }

  return (
    <section>
      <h1>Создание рецепта</h1>
      <RecipeForm
        initialValues={emptyRecipe}
        onSave={handleSave}
        onCancel={() => navigate('/recipes')}
      />
    </section>
  )
}
