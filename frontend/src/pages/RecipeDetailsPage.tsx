import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useCategories } from '../hooks/useCategories'
import { deleteRecipe, getRecipeById } from '../services/recipes'
import type { Recipe } from '../types/recipe'
import { difficultyLabels } from '../types/recipe'

export function RecipeDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { load: categoriesLoad } = useCategories()
  const categories = categoriesLoad.status === 'success' ? categoriesLoad.data : []

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setError('')
    getRecipeById(id, controller.signal)
      .then((item) => {
        if (!active) return
        setRecipe(item)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Не удалось загрузить рецепт.')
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

  const categoryName =
    categories.find((c) => c.id === recipe.category)?.name ?? recipe.category

  async function handleDelete() {
    if (!recipe) return
    if (!window.confirm(`Удалить рецепт «${recipe.title}»?`)) return
    setDeleting(true)
    setError('')
    try {
      await deleteRecipe(recipe.id)
      navigate('/recipes', { replace: true })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить рецепт.')
      setDeleting(false)
    }
  }

  return (
    <section className="recipe-details">
      <h1>{recipe.title}</h1>
      <p>{recipe.description}</p>
      <p><strong>Категория:</strong> {categoryName}</p>
      <p><strong>Сложность:</strong> {difficultyLabels[recipe.difficulty] ?? recipe.difficulty}</p>
      <p><strong>Время приготовления:</strong> {recipe.cookingTimeMinutes} мин.</p>
      <p><strong>Порций:</strong> {recipe.servings}</p>
      <p><strong>Калорийность:</strong> {recipe.calories} ккал</p>
      <p><strong>Дата добавления:</strong> {recipe.createdAt}</p>
      <div className="recipe-actions">
        <Link to={`/recipes/${recipe.id}/edit`}>Редактировать</Link>
        <button type="button" onClick={handleDelete} disabled={deleting}>
          {deleting ? 'Удаляем…' : 'Удалить'}
        </button>
        <Link to="/recipes">К списку рецептов</Link>
      </div>
    </section>
  )
}
