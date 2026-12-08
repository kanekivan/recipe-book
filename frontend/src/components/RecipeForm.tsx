import { useState } from 'react'
import type { FormEvent } from 'react'
import type { RecipeDifficulty, RecipeDraft } from '../types/recipe'
import { useCategories } from '../hooks/useCategories'

type RecipeFormProps = {
  initialValues: RecipeDraft
  onSave: (draft: RecipeDraft) => Promise<void> | void
  onCancel: () => void
  isSaving?: boolean
  submitError?: string
}

export function RecipeForm(props: RecipeFormProps) {
  const [draft, setDraft] = useState(() => ({
    title: props.initialValues.title,
    description: props.initialValues.description,
    category: props.initialValues.category,
    difficulty: props.initialValues.difficulty,
    cookingTimeMinutes: String(props.initialValues.cookingTimeMinutes || ''),
    servings: String(props.initialValues.servings || ''),
    calories: String(props.initialValues.calories || ''),
    createdAt: props.initialValues.createdAt,
  }))
  const [error, setError] = useState('')

  const { load, retry } = useCategories()
  const categories = load.status === 'success' ? load.data : []
  const selectedCategoryExists = categories.some((c) => c.id === draft.category)
  const canSave = load.status === 'success' && selectedCategoryExists && !props.isSaving

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canSave) {
      setError('Дождитесь справочника и выберите доступную категорию.')
      return
    }

    const title = draft.title.trim()
    if (title.length < 3 || title.length > 100) {
      setError('Название должно содержать от 3 до 100 символов.')
      return
    }

    const description = draft.description.trim()
    if (description.length < 10) {
      setError('Описание рецепта должно содержать не менее 10 символов.')
      return
    }

    if (!draft.createdAt) {
      setError('Укажите дату добавления рецепта.')
      return
    }

    const cookingTime = Number(draft.cookingTimeMinutes)
    if (
      !draft.cookingTimeMinutes.trim() ||
      !Number.isFinite(cookingTime) ||
      cookingTime <= 0 ||
      cookingTime > 1440
    ) {
      setError('Время приготовления должно быть числом от 1 до 1440 минут.')
      return
    }

    const servings = Number(draft.servings)
    if (!draft.servings.trim() || !Number.isFinite(servings) || servings <= 0 || servings > 100) {
      setError('Количество порций должно быть числом от 1 до 100.')
      return
    }

    const calories = Number(draft.calories)
    if (!draft.calories.trim() || !Number.isFinite(calories) || calories < 0 || calories > 5000) {
      setError('Калорийность должна быть числом от 0 до 5000 ккал.')
      return
    }

    if (draft.difficulty === 'hard' && cookingTime < 30) {
      setError('Для рецепта высокой сложности время приготовления должно быть не менее 30 минут.')
      return
    }

    setError('')
    void props.onSave({
      title,
      description,
      category: draft.category,
      difficulty: draft.difficulty,
      cookingTimeMinutes: cookingTime,
      servings,
      calories,
      createdAt: draft.createdAt,
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="recipe-title">Название</label>
        <input
          id="recipe-title"
          value={draft.title}
          required
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
      </div>

      <div>
        <label htmlFor="recipe-description">Описание</label>
        <textarea
          id="recipe-description"
          value={draft.description}
          required
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
      </div>

      <div>
        <label htmlFor="recipe-category">Категория</label>
        <select
          id="recipe-category"
          value={draft.category}
          required
          disabled={load.status !== 'success' || categories.length === 0}
          onChange={(e) => setDraft({ ...draft, category: e.target.value })}
        >
          <option value="">Выберите категорию</option>
          {draft.category !== '' && !selectedCategoryExists && (
            <option value={draft.category} disabled>
              Текущий код: {draft.category} — выберите доступную категорию
            </option>
          )}
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="inline-actions">
          <button
            type="button"
            onClick={retry}
            disabled={load.status === 'loading'}
          >
            Обновить справочник
          </button>
        </div>
      </div>

      {load.status === 'loading' && (
        <p role="status">Загружаем категории…</p>
      )}
      {load.status === 'error' && (
        <div>
          <p role="alert">{load.message}</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      )}
      {load.status === 'success' && categories.length === 0 && (
        <div>
          <p role="status">Категорий пока нет. Сохранение недоступно.</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      )}

      <div>
        <label htmlFor="recipe-difficulty">Сложность</label>
        <select
          id="recipe-difficulty"
          value={draft.difficulty}
          onChange={(e) => {
            const difficulty = e.target.value as RecipeDifficulty
            setDraft({ ...draft, difficulty })
          }}
        >
          <option value="easy">Простой</option>
          <option value="medium">Средний</option>
          <option value="hard">Сложный</option>
        </select>
      </div>

      <div>
        <label htmlFor="recipe-cooking-time">Время приготовления (мин)</label>
        <input
          id="recipe-cooking-time"
          type="number"
          value={draft.cookingTimeMinutes}
          required
          onChange={(e) => setDraft({ ...draft, cookingTimeMinutes: e.target.value })}
        />
      </div>

      <div>
        <label htmlFor="recipe-servings">Порций</label>
        <input
          id="recipe-servings"
          type="number"
          value={draft.servings}
          required
          onChange={(e) => setDraft({ ...draft, servings: e.target.value })}
        />
      </div>

      <div>
        <label htmlFor="recipe-calories">Калорийность (ккал)</label>
        <input
          id="recipe-calories"
          type="number"
          value={draft.calories}
          required
          onChange={(e) => setDraft({ ...draft, calories: e.target.value })}
        />
      </div>

      <div>
        <label htmlFor="recipe-created-at">Дата</label>
        <input
          id="recipe-created-at"
          type="date"
          value={draft.createdAt}
          required
          onChange={(e) => setDraft({ ...draft, createdAt: e.target.value })}
        />
      </div>

      {error && <p role="alert">{error}</p>}
      {props.submitError && <p role="alert">{props.submitError}</p>}

      <button type="submit" disabled={!canSave}>
        {props.isSaving ? 'Сохраняем…' : 'Сохранить'}
      </button>
      <button type="button" onClick={props.onCancel} disabled={props.isSaving}>
        Отмена
      </button>
    </form>
  )
}
