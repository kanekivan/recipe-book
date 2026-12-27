import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { ApiError } from '../services/api'
import { getRecipesSummary } from '../services/summary'
import type { RecipeSummary } from '../services/summary'
import type { Recipe } from '../types/recipe'

type SummaryState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: RecipeSummary; snapshotKey: string }
  | { status: 'error'; message: string; unauthorized?: boolean }

type RecipeSummaryPanelProps = {
  recipes: Recipe[]
}

function getDefaultRange() {
  const today = new Date().toISOString().slice(0, 10)
  const year = today.slice(0, 4)
  return {
    from: `${year}-01-01`,
    to: today,
  }
}

function buildSnapshotKey(recipes: Recipe[], from: string, to: string): string {
  const listKey = recipes
    .map((r) => `${r.id}:${r.difficulty}:${r.cookingTimeMinutes}:${r.calories}:${r.createdAt}`)
    .join('|')
  return `${from}..${to}|${listKey}`
}

export function RecipeSummaryPanel({ recipes }: RecipeSummaryPanelProps) {
  const { session } = useAuth()
  const [range, setRange] = useState(getDefaultRange)
  const [state, setState] = useState<SummaryState>({ status: 'idle' })
  const currentKey = buildSnapshotKey(recipes, range.from, range.to)

  async function handleCalculate() {
    const accessToken = session?.access_token
    if (!accessToken) {
      setState({
        status: 'error',
        message: 'Сессия истекла — войдите снова.',
        unauthorized: true,
      })
      return
    }

    setState({ status: 'loading' })
    try {
      const data = await getRecipesSummary(range, accessToken)
      setState({ status: 'success', data, snapshotKey: currentKey })
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        setState({
          status: 'error',
          message: 'Сессия истекла — войдите снова.',
          unauthorized: true,
        })
        return
      }
      setState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Не удалось рассчитать сводку.',
      })
    }
  }

  const isStale = state.status === 'success' && state.snapshotKey !== currentKey

  return (
    <div className="summary-panel">
      <div className="summary-header">
        <div>
          <h2>Личная сводка из БД (Node API)</h2>
          <p className="summary-hint">
            Сервер проверяет JWT, сам загружает ваши рецепты за период из Supabase под RLS и считает показатели (быстрым считается рецепт ≤ 30 мин).
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={handleCalculate}
          disabled={state.status === 'loading'}
        >
          {state.status === 'loading' ? 'Считаем…' : 'Рассчитать'}
        </button>
      </div>

      <div className="summary-controls">
        <div className="filter-field">
          <label htmlFor="summary-from">С даты</label>
          <input
            id="summary-from"
            type="date"
            value={range.from}
            onChange={(e) => setRange((prev) => ({ ...prev, from: e.target.value }))}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="summary-to">По дату</label>
          <input
            id="summary-to"
            type="date"
            value={range.to}
            onChange={(e) => setRange((prev) => ({ ...prev, to: e.target.value }))}
          />
        </div>
      </div>

      {state.status === 'idle' && (
        <p role="status">Сводка ещё не рассчитывалась. Выберите период и нажмите «Рассчитать».</p>
      )}

      {state.status === 'loading' && (
        <p role="status">Загружаем данные через Node API и Supabase…</p>
      )}

      {state.status === 'error' && (
        <div className="status-box">
          <p role="alert">{state.message}</p>
          {state.unauthorized && (
            <Link className="btn-link" to="/auth">
              Войти снова
            </Link>
          )}
        </div>
      )}

      {state.status === 'success' && (
        <>
          {isStale && (
            <p className="summary-stale" role="status">
              Данные или период изменились — эти числа устарели. Нажмите «Рассчитать», чтобы обновить сводку.
            </p>
          )}
          <div className={`summary-grid ${isStale ? 'is-stale' : ''}`}>
            <div className="summary-stat">
              <span className="summary-stat-label">Всего рецептов</span>
              <strong className="summary-stat-value">{state.data.total}</strong>
            </div>
            <div className="summary-stat">
              <span className="summary-stat-label">Быстрых (≤ 30 мин)</span>
              <strong className="summary-stat-value">{state.data.quick}</strong>
            </div>
            <div className="summary-stat">
              <span className="summary-stat-label">Среднее время</span>
              <strong className="summary-stat-value">{state.data.avgCookingTime} мин</strong>
            </div>
            <div className="summary-stat">
              <span className="summary-stat-label">Средняя калорийность</span>
              <strong className="summary-stat-value">{state.data.avgCalories} ккал</strong>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
