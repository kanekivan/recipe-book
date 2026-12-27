import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateRecipeSummary, parseSummaryBody } from './summary.js'
import { HttpError } from './errors.js'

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

test('parseSummaryBody accepts valid items and rejects invalid payloads', () => {
  const parsed = parseSummaryBody({
    items: [{ difficulty: 'easy', cookingTimeMinutes: 20, calories: 150 }],
  })
  assert.equal(parsed.length, 1)

  assert.throws(
    () => parseSummaryBody(null),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  )
  assert.throws(
    () => parseSummaryBody({ items: 'not-array' }),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  )
  assert.throws(
    () =>
      parseSummaryBody({
        items: [{ difficulty: 'hard', cookingTimeMinutes: 15, calories: 300 }],
      }),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  )
  assert.throws(
    () =>
      parseSummaryBody({
        items: Array.from({ length: 501 }, () => ({
          difficulty: 'easy',
          cookingTimeMinutes: 10,
          calories: 100,
        })),
      }),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  )
})
