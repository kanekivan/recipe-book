import test from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.js'
import type { RecipeInsertClientLike } from './app.js'
import type { SummaryQueryRow } from './recipes.js'

function createFakeUserClient(
  token: string,
  userRows: Record<string, SummaryQueryRow[]>,
  insertedRecords: Array<{ token: string; values: Record<string, unknown> }>,
): RecipeInsertClientLike {
  return {
    from: () => ({
      select: () => ({
        gte: () => ({
          lte: () => ({
            order: () => ({
              order: () => ({
                range: async (from: number, to: number) => {
                  const delayMs = token === 'token-a' ? 25 : 5
                  await new Promise((resolve) => setTimeout(resolve, delayMs))
                  const rows = userRows[token] ?? []
                  return { data: rows.slice(from, to + 1), error: null }
                },
              }),
            }),
          }),
        }),
      }),
      insert: (values: Record<string, unknown>) => ({
        select: () => ({
          single: async () => {
            insertedRecords.push({ token, values })
            return {
              data: {
                id: 'recipe-1',
                ...values,
                categories: { id: values.category_id, name: 'Суп' },
              },
              error: null,
            }
          },
        }),
      }),
    }),
  }
}

async function withServer(
  fn: (
    baseUrl: string,
    insertedRecords: Array<{ token: string; values: Record<string, unknown> }>,
  ) => Promise<void>,
) {
  const insertedRecords: Array<{ token: string; values: Record<string, unknown> }> = []
  const userRows: Record<string, SummaryQueryRow[]> = {
    'token-a': [{ difficulty: 'easy', cooking_time_minutes: 20, calories: 150 }],
    'token-b': [
      { difficulty: 'hard', cooking_time_minutes: 60, calories: 500 },
      { difficulty: 'medium', cooking_time_minutes: 40, calories: 300 },
    ],
  }

  const app = createApp({
    frontendOrigin: 'http://localhost:5173',
    verifyToken: async (token) => {
      if (token === 'token-a') return { userId: 'user-a' }
      if (token === 'token-b') return { userId: 'user-b' }
      return { error: { status: 401, name: 'AuthApiError' } }
    },
    createUserClient: (token) => createFakeUserClient(token, userRows, insertedRecords),
  })

  const server = app.listen(0)
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address() as AddressInfo
  const baseUrl = `http://127.0.0.1:${address.port}`
  try {
    await fn(baseUrl, insertedRecords)
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    )
  }
}

const validBody = {
  category: 'soup',
  title: 'Крем-суп из тыквы',
  description: 'Нежный суп с тыквой, сливками и специями.',
  difficulty: 'easy',
  cookingTimeMinutes: 30,
  servings: 3,
  calories: 240,
  createdAt: '2026-12-20',
}

test('health is public and Lab 8 POST /api/summary/:kind is removed', async () => {
  await withServer(async (baseUrl) => {
    const health = await fetch(`${baseUrl}/api/health`)
    assert.equal(health.status, 200)
    assert.deepEqual(await health.json(), { status: 'ok' })

    const oldSummary = await fetch(`${baseUrl}/api/summary/recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [] }),
    })
    assert.equal(oldSummary.status, 404)
  })
})

test('protected routes return 401 without token or with invalid token', async () => {
  await withServer(async (baseUrl) => {
    assert.equal((await fetch(`${baseUrl}/api/summary?from=2026-01-01&to=2026-12-31`)).status, 401)
    assert.equal(
      (
        await fetch(`${baseUrl}/api/recipes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validBody),
        })
      ).status,
      401,
    )
    assert.equal(
      (
        await fetch(`${baseUrl}/api/summary?from=2026-01-01&to=2026-12-31`, {
          headers: { Authorization: 'Bearer fake-token' },
        })
      ).status,
      401,
    )
  })
})

test('POST /api/recipes rejects owner_id and sets owner from verified token', async () => {
  await withServer(async (baseUrl, insertedRecords) => {
    const spoofRes = await fetch(`${baseUrl}/api/recipes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-b',
      },
      body: JSON.stringify({ ...validBody, owner_id: 'user-a' }),
    })
    assert.equal(spoofRes.status, 400)
    assert.equal(insertedRecords.length, 0)

    const createRes = await fetch(`${baseUrl}/api/recipes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-a',
      },
      body: JSON.stringify(validBody),
    })
    assert.equal(createRes.status, 201)
    const payload = (await createRes.json()) as { data: { owner_id: string } }
    assert.equal(payload.data.owner_id, 'user-a')
    assert.equal(insertedRecords.length, 1)
    assert.equal(insertedRecords[0].token, 'token-a')
    assert.equal(insertedRecords[0].values.owner_id, 'user-a')
  })
})

test('concurrent GET /api/summary requests keep user contexts isolated', async () => {
  await withServer(async (baseUrl) => {
    const [resA, resB] = await Promise.all([
      fetch(`${baseUrl}/api/summary?from=2026-01-01&to=2026-12-31`, {
        headers: { Authorization: 'Bearer token-a' },
      }),
      fetch(`${baseUrl}/api/summary?from=2026-01-01&to=2026-12-31`, {
        headers: { Authorization: 'Bearer token-b' },
      }),
    ])

    assert.equal(resA.status, 200)
    assert.equal(resB.status, 200)

    const jsonA = (await resA.json()) as { data: { total: number; quick: number } }
    const jsonB = (await resB.json()) as { data: { total: number; quick: number } }

    assert.equal(jsonA.data.total, 1)
    assert.equal(jsonA.data.quick, 1)
    assert.equal(jsonB.data.total, 2)
    assert.equal(jsonB.data.quick, 0)
  })
})
