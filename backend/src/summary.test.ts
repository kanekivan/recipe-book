import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateRecipeSummary } from './summary.js'

test('empty recipe list returns zeros', () => {
  assert.deepEqual(calculateRecipeSummary([]), {
    total: 0,
    quick: 0,
    avgCookingTime: 0,
    avgCalories: 0,
  })
})

test('quick boundary includes 30 minutes and excludes 31 minutes', () => {
  const result = calculateRecipeSummary(
    [
      { difficulty: 'easy', cookingTimeMinutes: 30, calories: 200 },
      { difficulty: 'medium', cookingTimeMinutes: 31, calories: 400 },
      { difficulty: 'hard', cookingTimeMinutes: 60, calories: 600 },
    ],
    30,
  )

  assert.deepEqual(result, {
    total: 3,
    quick: 1,
    avgCookingTime: 40,
    avgCalories: 400,
  })
})
