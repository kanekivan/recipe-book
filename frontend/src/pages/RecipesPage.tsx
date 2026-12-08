import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { RecipeCard } from '../components/RecipeCard'
import { useCategories } from '../hooks/useCategories'
import { getRecipes } from '../services/recipes'
import type { Recipe } from '../types/recipe'

type RecipesLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: Recipe[] }

export function RecipesPage() {
  const [load, setLoad] = useState<RecipesLoad>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  const { load: categoriesLoad } = useCategories()
  const categories = categoriesLoad.status === 'success' ? categoriesLoad.data : []

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoad({ status: 'loading' })
    getRecipes(controller.signal)
      .then((data) => {
        if (active) setLoad({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoad({
          status: 'error',
          message: error instanceof Error ? error.message : 'Не удалось загрузить рецепты.',
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt])

  function getCategoryName(categoryId: string): string {
    return categories.find((c) => c.id === categoryId)?.name ?? categoryId
  }

  const recipes = load.status === 'success' ? load.data : []
  const visibleRecipes = recipes.filter(
    (recipe) => categoryFilter === 'all' || recipe.category === categoryFilter
  )

  return (
    <section>
      <h1>Мои рецепты</h1>
      <Link to="/recipes/new">Добавить рецепт</Link>

      <div className="filter-block">
        <label htmlFor="category-filter">Фильтр по категории: </label>
        <select
          id="category-filter"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">Все</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => setCategoryFilter('all')}>
          Сбросить фильтр
        </button>
      </div>

      {load.status === 'loading' && <p role="status">Загружаем ваши рецепты…</p>}

      {load.status === 'error' && (
        <div className="status-box">
          <p role="alert">{load.message}</p>
          <button type="button" onClick={() => setAttempt((c) => c + 1)}>
            Повторить
          </button>
        </div>
      )}

      {load.status === 'success' && recipes.length === 0 && (
        <p>У вас пока нет сохранённых рецептов. Нажмите «Добавить рецепт», чтобы создать первый.</p>
      )}

      {load.status === 'success' && recipes.length > 0 && visibleRecipes.length === 0 && (
        <p>В выбранной категории рецептов не найдено.</p>
      )}

      {load.status === 'success' && visibleRecipes.length > 0 && (
        <div className="recipe-list">
          {visibleRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              categoryName={getCategoryName(recipe.category)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
