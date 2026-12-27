import type { Recipe } from '../types/recipe'

export type RecipeSummary = {
  total: number
  quick: number
  avgCookingTime: number
  avgCalories: number
}

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL
const apiBaseUrl = rawApiBaseUrl ? rawApiBaseUrl.replace(/\/+$/, '') : ''

export async function getRecipesSummary(items: Recipe[]): Promise<RecipeSummary> {
  if (!apiBaseUrl) {
    throw new Error(
      'Не задана переменная VITE_API_BASE_URL в frontend/.env.local. Перезапустите Vite после настройки.'
    )
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/summary/recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(({ difficulty, cookingTimeMinutes, calories }) => ({
          difficulty,
          cookingTimeMinutes,
          calories,
        })),
      }),
    })
  } catch {
    throw new Error(
      'API сводки недоступен. Убедитесь, что backend запущен — список и CRUD через Supabase продолжают работать.'
    )
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `Ошибка API: ${response.status}`)
  }
  if (!payload || typeof payload !== 'object' || !('data' in payload)) {
    throw new Error('Неожиданный формат ответа от API сводки.')
  }

  return payload.data as RecipeSummary
}
