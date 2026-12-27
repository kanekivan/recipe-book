export type RecipeDifficulty = 'easy' | 'medium' | 'hard'

export type SummaryRecipe = {
  difficulty: RecipeDifficulty
  cookingTimeMinutes: number
  calories: number
}

export type RecipeSummary = {
  total: number
  quick: number
  avgCookingTime: number
  avgCalories: number
}

export const DEFAULT_QUICK_MAX_MINUTES = 30

export function calculateRecipeSummary(
  items: SummaryRecipe[],
  maxQuickMinutes = DEFAULT_QUICK_MAX_MINUTES,
): RecipeSummary {
  const total = items.length
  if (total === 0) {
    return {
      total: 0,
      quick: 0,
      avgCookingTime: 0,
      avgCalories: 0,
    }
  }

  const quick = items.filter((item) => item.cookingTimeMinutes <= maxQuickMinutes).length
  const totalTime = items.reduce((sum, item) => sum + item.cookingTimeMinutes, 0)
  const totalCalories = items.reduce((sum, item) => sum + item.calories, 0)

  return {
    total,
    quick,
    avgCookingTime: Math.round(totalTime / total),
    avgCalories: Math.round(totalCalories / total),
  }
}
