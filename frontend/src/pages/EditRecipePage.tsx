import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { RecipeForm } from '../components/RecipeForm'
import { getRecipeById, updateRecipe } from '../services/recipes'
import type { Recipe, RecipeDraft } from '../types/recipe'

export function EditRecipePage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    let active = true

    getRecipeById(id, controller.signal)
      .then((item) => {
        if (!active) return
        setRecipe(item)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setLoadError(err instanceof Error ? err.message : 'Ошибка загрузки рецепта.')
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id])

  if (loading) {
    return (
      <section>
        <p role="status">Загружаем рецепт для редактирования…</p>
      </section>
    )
  }

  if (loadError) {
    return (
      <section>
        <p role="alert">{loadError}</p>
        <Link to="/recipes">К списку рецептов</Link>
      </section>
    )
  }

  if (!recipe) {
    return (
      <section>
        <h1>Рецепт не найден</h1>
        <p>Запись не найдена или недоступна.</p>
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

  async function handleSave(draft: RecipeDraft) {
    if (!recipe) return
    setIsSaving(true)
    setSubmitError('')
    try {
      const saved = await updateRecipe(recipe.id, draft)
      await getRecipeById(saved.id)
      navigate(`/recipes/${saved.id}`)
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Ошибка обновления рецепта.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section>
      <h1>Редактирование рецепта</h1>
      <RecipeForm
        key={recipe.id}
        initialValues={initialValues}
        onSave={handleSave}
        onCancel={() => navigate(`/recipes/${recipe.id}`)}
        isSaving={isSaving}
        submitError={submitError}
      />
    </section>
  )
}
