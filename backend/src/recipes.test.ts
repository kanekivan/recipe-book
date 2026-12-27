import test from 'node:test'
import assert from 'node:assert/strict'
import { HttpError } from './errors.js'
import {
  loadAllRecipesForSummary,
  mapSupabaseError,
  parseCreateRecipe,
  parseDateRange,
} from './recipes.js'
import type { SummaryQueryRow, SummarySupabaseClientLike } from './recipes.js'

const validPayload = {
  category: 'soup',
  title: '  Борщ домашний  ',
  description: '  Классический наваристый суп со свёклой и мясом  ',
  difficulty: 'medium',
  cookingTimeMinutes: 90,
  servings: 4,
  calories: 320,
  createdAt: '2026-12-20',
}

test('parseCreateRecipe normalizes valid payload', () => {
  const parsed = parseCreateRecipe(validPayload)
  assert.deepEqual(parsed, {
    category: 'soup',
    title: 'Борщ домашний',
    description: 'Классический наваристый суп со свёклой и мясом',
    difficulty: 'medium',
    cookingTimeMinutes: 90,
    servings: 4,
    calories: 320,
    createdAt: '2026-12-20',
  })
})

test('parseCreateRecipe rejects owner_id and constraint violations', () => {
  assert.throws(
    () => parseCreateRecipe({ ...validPayload, owner_id: 'fake-user-id' }),
    (err: unknown) =>
      err instanceof HttpError && err.status === 400 && Boolean(err.fields?.owner_id),
  )
  assert.throws(
    () => parseCreateRecipe({ ...validPayload, difficulty: 'hard', cookingTimeMinutes: 20 }),
    (err: unknown) =>
      err instanceof HttpError && err.status === 400 && Boolean(err.fields?.cookingTimeMinutes),
  )
  assert.throws(
    () => parseCreateRecipe({ ...validPayload, createdAt: '2026-02-31' }),
    (err: unknown) =>
      err instanceof HttpError && err.status === 400 && Boolean(err.fields?.createdAt),
  )
})

test('parseDateRange validates format, order and max length', () => {
  assert.deepEqual(parseDateRange({ from: '2026-01-01', to: '2026-12-31' }), {
    from: '2026-01-01',
    to: '2026-12-31',
  })
  assert.throws(
    () => parseDateRange({ from: '2026-12-31', to: '2026-01-01' }),
    (err: unknown) => err instanceof HttpError && err.status === 400,
  )
  assert.throws(
    () => parseDateRange({ from: '2020-01-01', to: '2026-12-31' }),
    (err: unknown) => err instanceof HttpError && err.status === 400,
  )
  assert.throws(
    () => parseDateRange({ from: 'bad', to: '2026-12-31' }),
    (err: unknown) => err instanceof HttpError && err.status === 400,
  )
})

test('loadAllRecipesForSummary reads multiple pages until short page', async () => {
  const rows: SummaryQueryRow[] = [
    { difficulty: 'easy', cooking_time_minutes: 15, calories: 100 },
    { difficulty: 'medium', cooking_time_minutes: 30, calories: 200 },
    { difficulty: 'hard', cooking_time_minutes: 60, calories: 300 },
  ]
  const ranges: Array<[number, number]> = []

  const fakeClient: SummarySupabaseClientLike = {
    from: () => ({
      select: () => ({
        gte: () => ({
          lte: () => ({
            order: () => ({
              order: () => ({
                range: async (from: number, to: number) => {
                  ranges.push([from, to])
                  return { data: rows.slice(from, to + 1), error: null }
                },
              }),
            }),
          }),
        }),
      }),
    }),
  }

  const loaded = await loadAllRecipesForSummary(
    fakeClient,
    { from: '2026-01-01', to: '2026-12-31' },
    2,
  )

  assert.equal(loaded.length, 3)
  assert.deepEqual(ranges, [
    [0, 1],
    [2, 3],
  ])
})

test('mapSupabaseError hides raw DB details and maps expected codes', () => {
  assert.equal(mapSupabaseError({ code: '23505', message: 'secret detail' }).status, 409)
  assert.equal(mapSupabaseError({ code: '23503', message: 'fk detail' }).status, 400)
  assert.equal(mapSupabaseError({ code: '42501', message: 'rls detail' }).status, 403)
  const unknown = mapSupabaseError({ code: 'XX000', message: 'SELECT * FROM private' })
  assert.equal(unknown.status, 500)
  assert.equal(unknown.message.includes('SELECT'), false)
})
