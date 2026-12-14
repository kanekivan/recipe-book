import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Category } from '../types/category'
import { emptyRecipeFilters } from '../types/recipe'
import type { RecipeDifficulty, RecipeFilters } from '../types/recipe'

type RecipeFiltersFormProps = {
  value: RecipeFilters
  categories: Category[]
  pending: boolean
  onApply: (filters: RecipeFilters) => void
}

export function RecipeFiltersForm({
  value,
  categories,
  pending,
  onApply,
}: RecipeFiltersFormProps) {
  const [draft, setDraft] = useState<RecipeFilters>(value)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onApply({
      ...draft,
      query: draft.query.trim(),
    })
  }

  function handleReset() {
    setDraft(emptyRecipeFilters)
    onApply(emptyRecipeFilters)
  }

  return (
    <form className="filter-block" onSubmit={handleSubmit}>
      <div className="filter-field">
        <label htmlFor="recipe-search">Поиск по названию</label>
        <input
          id="recipe-search"
          type="search"
          maxLength={100}
          placeholder="Например: борщ"
          value={draft.query}
          onChange={(e) => setDraft({ ...draft, query: e.target.value })}
        />
      </div>

      <div className="filter-field">
        <label htmlFor="category-filter">Категория</label>
        <select
          id="category-filter"
          value={draft.categoryId}
          onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
        >
          <option value="all">Все категории</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="difficulty-filter">Сложность</label>
        <select
          id="difficulty-filter"
          value={draft.difficulty}
          onChange={(e) => {
            const difficulty = e.target.value as 'all' | RecipeDifficulty
            setDraft({ ...draft, difficulty })
          }}
        >
          <option value="all">Любая</option>
          <option value="easy">Простой</option>
          <option value="medium">Средний</option>
          <option value="hard">Сложный</option>
        </select>
      </div>

      <div className="filter-actions">
        <button type="submit" disabled={pending}>
          {pending ? 'Применяем…' : 'Применить'}
        </button>
        <button type="button" onClick={handleReset} disabled={pending}>
          Сбросить
        </button>
      </div>
    </form>
  )
}
