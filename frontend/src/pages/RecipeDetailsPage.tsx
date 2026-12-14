import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import {
  createIngredient,
  deleteIngredient,
  getIngredientsByRecipeId,
  toggleIngredientChecked,
} from '../services/ingredients'
import { deleteRecipe, getRecipeById } from '../services/recipes'
import type { RecipeIngredient } from '../types/ingredient'
import type { Recipe } from '../types/recipe'
import { difficultyLabels } from '../types/recipe'

export function RecipeDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const [ingredientName, setIngredientName] = useState('')
  const [ingredientAmount, setIngredientAmount] = useState('')
  const [addingIngredient, setAddingIngredient] = useState(false)
  const [ingredientError, setIngredientError] = useState('')
  const [busyIngredientId, setBusyIngredientId] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    let active = true

    Promise.all([
      getRecipeById(id, controller.signal),
      getIngredientsByRecipeId(id, controller.signal),
    ])
      .then(([loadedRecipe, loadedIngredients]) => {
        if (!active) return
        setRecipe(loadedRecipe)
        setIngredients(loadedIngredients)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(
          err instanceof Error ? err.message : 'Не удалось загрузить рецепт.'
        )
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
        <p role="status">Загружаем рецепт…</p>
      </section>
    )
  }

  if (error) {
    return (
      <section>
        <p role="alert">{error}</p>
        <Link to="/recipes">К списку рецептов</Link>
      </section>
    )
  }

  if (!recipe) {
    return (
      <section>
        <h1>Рецепт не найден</h1>
        <p>Запись не найдена или принадлежит другому пользователю.</p>
        <Link to="/recipes">К списку рецептов</Link>
      </section>
    )
  }

  async function handleDelete() {
    if (!recipe) return
    const message =
      ingredients.length > 0
        ? `Удалить рецепт «${recipe.title}» вместе со всеми его ингредиентами (${ingredients.length})?`
        : `Удалить рецепт «${recipe.title}»?`
    if (!window.confirm(message)) return

    setDeleting(true)
    setError('')
    try {
      await deleteRecipe(recipe.id)
      navigate('/recipes', { replace: true })
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Не удалось удалить рецепт.'
      )
      setDeleting(false)
    }
  }

  async function handleAddIngredient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!recipe || !user || addingIngredient) return

    const trimmedName = ingredientName.trim()
    const trimmedAmount = ingredientAmount.trim()
    if (trimmedName.length < 1 || trimmedName.length > 120) {
      setIngredientError('Название ингредиента должно быть от 1 до 120 символов.')
      return
    }

    setAddingIngredient(true)
    setIngredientError('')
    try {
      const created = await createIngredient(recipe.id, user.id, {
        name: trimmedName,
        amount: trimmedAmount,
      })
      setIngredients((prev) => [...prev, created])
      setIngredientName('')
      setIngredientAmount('')
    } catch (err: unknown) {
      setIngredientError(
        err instanceof Error ? err.message : 'Не удалось добавить ингредиент.'
      )
    } finally {
      setAddingIngredient(false)
    }
  }

  async function handleToggleIngredient(item: RecipeIngredient) {
    if (busyIngredientId) return
    setBusyIngredientId(item.id)
    setIngredientError('')
    try {
      const updated = await toggleIngredientChecked(item.id, !item.isChecked)
      setIngredients((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry))
      )
    } catch (err: unknown) {
      setIngredientError(
        err instanceof Error ? err.message : 'Не удалось обновить ингредиент.'
      )
    } finally {
      setBusyIngredientId(null)
    }
  }

  async function handleDeleteIngredient(itemId: string) {
    if (busyIngredientId) return
    setBusyIngredientId(itemId)
    setIngredientError('')
    try {
      await deleteIngredient(itemId)
      setIngredients((prev) => prev.filter((entry) => entry.id !== itemId))
    } catch (err: unknown) {
      setIngredientError(
        err instanceof Error ? err.message : 'Не удалось удалить ингредиент.'
      )
    } finally {
      setBusyIngredientId(null)
    }
  }

  return (
    <section className="recipe-details">
      <h1>{recipe.title}</h1>
      <p>{recipe.description}</p>
      <p>
        <strong>Категория:</strong> {recipe.categoryName}
      </p>
      <p>
        <strong>Сложность:</strong>{' '}
        {difficultyLabels[recipe.difficulty] ?? recipe.difficulty}
      </p>
      <p>
        <strong>Время приготовления:</strong> {recipe.cookingTimeMinutes} мин.
      </p>
      <p>
        <strong>Порций:</strong> {recipe.servings}
      </p>
      <p>
        <strong>Калорийность:</strong> {recipe.calories} ккал
      </p>
      <p>
        <strong>Дата добавления:</strong> {recipe.createdAt}
      </p>

      <div className="recipe-actions">
        <Link to={`/recipes/${recipe.id}/edit`}>Редактировать</Link>
        <button type="button" onClick={handleDelete} disabled={deleting}>
          {deleting ? 'Удаляем…' : 'Удалить'}
        </button>
        <Link to="/recipes">К списку рецептов</Link>
      </div>

      <div className="ingredients-section">
        <h2>Ингредиенты</h2>

        {ingredients.length === 0 ? (
          <p className="ingredients-empty">
            Список ингредиентов пока пуст. Добавьте первый ингредиент ниже.
          </p>
        ) : (
          <ul className="ingredients-list">
            {ingredients.map((item) => (
              <li
                key={item.id}
                className={`ingredient-item ${item.isChecked ? 'is-checked' : ''}`}
              >
                <label className="ingredient-label">
                  <input
                    type="checkbox"
                    checked={item.isChecked}
                    disabled={busyIngredientId === item.id}
                    onChange={() => void handleToggleIngredient(item)}
                  />
                  <span>
                    {item.name}
                    {item.amount ? ` — ${item.amount}` : ''}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => void handleDeleteIngredient(item.id)}
                  disabled={busyIngredientId === item.id}
                >
                  Удалить
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="ingredient-form" onSubmit={handleAddIngredient} noValidate>
          <div className="ingredient-field">
            <label htmlFor="ingredient-name">Ингредиент</label>
            <input
              id="ingredient-name"
              type="text"
              maxLength={120}
              placeholder="Например: Свёкла"
              value={ingredientName}
              onChange={(e) => setIngredientName(e.target.value)}
            />
          </div>
          <div className="ingredient-field">
            <label htmlFor="ingredient-amount">Количество</label>
            <input
              id="ingredient-amount"
              type="text"
              maxLength={60}
              placeholder="Например: 300 г"
              value={ingredientAmount}
              onChange={(e) => setIngredientAmount(e.target.value)}
            />
          </div>
          <button type="submit" disabled={addingIngredient}>
            {addingIngredient ? 'Добавляем…' : 'Добавить ингредиент'}
          </button>
        </form>

        {ingredientError && <p role="alert">{ingredientError}</p>}
      </div>
    </section>
  )
}
