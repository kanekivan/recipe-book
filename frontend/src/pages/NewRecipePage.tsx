import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { RecipeForm } from '../components/RecipeForm'
import { useAuth } from '../hooks/useAuth'
import { ApiError } from '../services/api'
import { createRecipeViaApi, getRecipeById } from '../services/recipes'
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
  const { session } = useAuth()
  const navigate = useNavigate()
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string> | null>(null)
  const [needsReauth, setNeedsReauth] = useState(false)

  async function handleSave(draft: RecipeDraft) {
    const accessToken = session?.access_token
    if (!accessToken) {
      setNeedsReauth(true)
      setSubmitError('Сессия истекла — войдите снова.')
      return
    }

    setIsSaving(true)
    setSubmitError('')
    setFieldErrors(null)
    setNeedsReauth(false)
    try {
      const created = await createRecipeViaApi(draft, accessToken)
      await getRecipeById(created.id)
      navigate(`/recipes/${created.id}`)
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          setNeedsReauth(true)
          setSubmitError('Сессия истекла — войдите снова. Черновик сохранён в форме.')
          return
        }
        if (error.status === 400 && error.fields) {
          setFieldErrors(error.fields)
        }
        setSubmitError(error.message)
        return
      }
      setSubmitError(error instanceof Error ? error.message : 'Ошибка сохранения.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section>
      <h1>Создание рецепта</h1>
      <p className="summary-hint">
        Создание проходит через собственный Node API с проверкой JWT и RLS в Supabase.
      </p>
      {needsReauth && (
        <div className="status-box">
          <Link className="btn-link" to="/auth">
            Войти снова
          </Link>
        </div>
      )}
      {fieldErrors && Object.keys(fieldErrors).length > 0 && (
        <ul className="field-errors-list" role="alert">
          {Object.entries(fieldErrors).map(([field, message]) => (
            <li key={field}>
              <strong>{field}:</strong> {message}
            </li>
          ))}
        </ul>
      )}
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
