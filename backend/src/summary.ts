import { HttpError } from './errors.js'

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

export const MAX_SUMMARY_ITEMS = 500
export const DEFAULT_QUICK_MAX_MINUTES = 30

function isDifficulty(value: unknown): value is RecipeDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

function isSummaryRecipe(value: unknown): value is SummaryRecipe {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }
  const item = value as Record<string, unknown>

  if (!isDifficulty(item.difficulty)) {
    return false
  }
  if (
    typeof item.cookingTimeMinutes !== 'number' ||
    !Number.isFinite(item.cookingTimeMinutes) ||
    !Number.isInteger(item.cookingTimeMinutes) ||
    item.cookingTimeMinutes < 1 ||
    item.cookingTimeMinutes > 1440
  ) {
    return false
  }
  if (
    typeof item.calories !== 'number' ||
    !Number.isFinite(item.calories) ||
    !Number.isInteger(item.calories) ||
    item.calories < 0 ||
    item.calories > 5000
  ) {
    return false
  }
  if (item.difficulty === 'hard' && item.cookingTimeMinutes < 30) {
    return false
  }

  return true
}

export function parseSummaryBody(value: unknown): SummaryRecipe[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Ожидается JSON-объект')
  }

  const items = (value as { items?: unknown }).items
  if (!Array.isArray(items) || items.length > MAX_SUMMARY_ITEMS) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      `items должен быть массивом до ${MAX_SUMMARY_ITEMS} элементов`,
    )
  }

  if (!items.every(isSummaryRecipe)) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      'Проверьте поля элементов: difficulty, cookingTimeMinutes (1–1440, для hard >= 30) и calories (0–5000)',
    )
  }

  return items.map((item) => ({
    difficulty: item.difficulty,
    cookingTimeMinutes: item.cookingTimeMinutes,
    calories: item.calories,
  }))
}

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
