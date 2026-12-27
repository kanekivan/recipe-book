import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeFiltersForm } from '../components/RecipeFiltersForm'
import { RecipeSummaryPanel } from '../components/RecipeSummaryPanel'
import { useAuth } from '../hooks/useAuth'
import { useCategories } from '../hooks/useCategories'
import { getRecipes } from '../services/recipes'
import { emptyRecipeFilters } from '../types/recipe'
import type { Recipe, RecipeFilters } from '../types/recipe'

type RecipesLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: Recipe[] }

export function RecipesPage() {
  const { user } = useAuth()
  const [appliedFilters, setAppliedFilters] = useState<RecipeFilters>(emptyRecipeFilters)
  const [filterFormKey, setFilterFormKey] = useState(0)
  const [load, setLoad] = useState<RecipesLoad>({ status: 'loading' })
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const { load: categoriesLoad } = useCategories()
  const categories = categoriesLoad.status === 'success' ? categoriesLoad.data : []

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    getRecipes(appliedFilters, controller.signal)
      .then((data) => {
        if (!active) return
        setLoad({ status: 'success', data })
        setIsRefreshing(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof DOMException && error.name === 'AbortError') return
        setLoad({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'Не удалось загрузить рецепты.',
        })
        setIsRefreshing(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [appliedFilters, attempt, user?.id])

  function applyFilters(nextFilters: RecipeFilters) {
    setIsRefreshing(true)
    setAppliedFilters(nextFilters)
  }

  function resetFilters() {
    setIsRefreshing(true)
    setAppliedFilters(emptyRecipeFilters)
    setFilterFormKey((prev) => prev + 1)
  }

  function retryLoad() {
    setLoad({ status: 'loading' })
    setAttempt((prev) => prev + 1)
  }

  const hasFilters =
    appliedFilters.query !== '' ||
    appliedFilters.categoryId !== 'all' ||
    appliedFilters.difficulty !== 'all'

  const recipes = load.status === 'success' ? load.data : []
  const isPending = load.status === 'loading' || isRefreshing

  return (
    <section>
      <h1>Мои рецепты</h1>
      <Link className="btn-link" to="/recipes/new">
        Добавить рецепт
      </Link>

      <RecipeFiltersForm
        key={filterFormKey}
        value={appliedFilters}
        categories={categories}
        pending={isPending}
        onApply={applyFilters}
      />

      {load.status === 'loading' && (
        <p role="status">Загружаем ваши рецепты…</p>
      )}

      {load.status === 'error' && (
        <div className="status-box">
          <p role="alert">{load.message}</p>
          <button type="button" onClick={retryLoad}>
            Повторить
          </button>
        </div>
      )}

      {load.status === 'success' && !isRefreshing && (
        <RecipeSummaryPanel recipes={recipes} />
      )}

      {load.status === 'success' && !isRefreshing && recipes.length === 0 && !hasFilters && (
        <div className="empty-state">
          <p>У вас пока нет сохранённых рецептов.</p>
          <Link to="/recipes/new">Создать первый рецепт</Link>
        </div>
      )}

      {load.status === 'success' && !isRefreshing && recipes.length === 0 && hasFilters && (
        <div className="empty-state">
          <p>По выбранным фильтрам совпадений не найдено.</p>
          <button type="button" onClick={resetFilters}>
            Сбросить фильтры
          </button>
        </div>
      )}

      {load.status === 'success' && recipes.length > 0 && (
        <div className={`recipe-list ${isRefreshing ? 'is-refreshing' : ''}`}>
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </section>
  )
}
