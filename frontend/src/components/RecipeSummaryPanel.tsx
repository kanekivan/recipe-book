import { useState } from 'react'
import { getRecipesSummary } from '../services/summary'
import type { RecipeSummary } from '../services/summary'
import type { Recipe } from '../types/recipe'

type SummaryState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: RecipeSummary; snapshotKey: string }
  | { status: 'error'; message: string }

type RecipeSummaryPanelProps = {
  recipes: Recipe[]
}

function buildSnapshotKey(recipes: Recipe[]): string {
  return recipes
    .map((r) => `${r.id}:${r.difficulty}:${r.cookingTimeMinutes}:${r.calories}`)
    .join('|')
}

export function RecipeSummaryPanel({ recipes }: RecipeSummaryPanelProps) {
  const [state, setState] = useState<SummaryState>({ status: 'idle' })
  const currentKey = buildSnapshotKey(recipes)

  async function handleCalculate() {
    setState({ status: 'loading' })
    try {
      const data = await getRecipesSummary(recipes)
      setState({ status: 'success', data, snapshotKey: currentKey })
    } catch (error: unknown) {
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
          <h2>Сводка по открытому списку</h2>
          <p className="summary-hint">
            Расчёт выполняется на отдельном Node.js API (быстрым считается рецепт ≤ 30 мин).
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

      {state.status === 'idle' && (
        <p role="status">Сводка ещё не рассчитывалась. Нажмите «Рассчитать».</p>
      )}

      {state.status === 'loading' && (
        <p role="status">Выполняется расчёт через backend API…</p>
      )}

      {state.status === 'error' && (
        <p role="alert">{state.message}</p>
      )}

      {state.status === 'success' && (
        <>
          {isStale && (
            <p className="summary-stale" role="status">
              Список рецептов изменился — эти числа устарели. Нажмите «Рассчитать», чтобы обновить сводку.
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
