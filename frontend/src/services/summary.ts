import { apiFetch } from './api'

export type RecipeSummary = {
  total: number
  quick: number
  avgCookingTime: number
  avgCalories: number
}

export type SummaryDateRange = {
  from: string
  to: string
}

export async function getRecipesSummary(
  range: SummaryDateRange,
  accessToken: string,
): Promise<RecipeSummary> {
  const params = new URLSearchParams({
    from: range.from,
    to: range.to,
  })
  return apiFetch<RecipeSummary>(`/api/summary?${params.toString()}`, accessToken, {
    method: 'GET',
  })
}
