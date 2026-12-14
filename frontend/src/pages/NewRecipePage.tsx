import { useState } from 'react'
import { useNavigate } from 'react-router'
import { RecipeForm } from '../components/RecipeForm'
import { useAuth } from '../hooks/useAuth'
import { createRecipe, getRecipeById } from '../services/recipes'
import type { RecipeDraft } from '../types/recipe'

const emptyRecipe: RecipeDraft = {
  title: '',
  description: '',
  category: '',
  difficulty: 'medium',
  cookingTimeMinutes: 30,
  servings: 2,
  calories: 250,
  createdAt: new Date().toISOString().slice(0, 10),
}

export function NewRecipePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  async function handleSave(draft: RecipeDraft) {
    if (!user) return
    setIsSaving(true)
    setSubmitError('')
    try {
      const created = await createRecipe(draft, user.id)
      await getRecipeById(created.id)
      navigate(`/recipes/${created.id}`)
    } catch (error: unknown) {
      setSubmitError(error instanceof Error ? error.message : 'Ошибка сохранения.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section>
      <h1>Создание рецепта</h1>
      <RecipeForm
        initialValues={emptyRecipe}
        onSave={handleSave}
        onCancel={() => navigate('/recipes')}
        isSaving={isSaving}
        submitError={submitError}
      />
    </section>
  )
}
