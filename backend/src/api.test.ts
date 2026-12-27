import test from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.js'

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const app = createApp('http://localhost:5173')
  const server = app.listen(0)
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address() as AddressInfo
  const baseUrl = `http://127.0.0.1:${address.port}`
  try {
    await fn(baseUrl)
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    )
  }
}

test('GET /api/health returns 200 with status ok', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`)
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { status: 'ok' })
  })
})

test('POST /api/summary/recipes handles valid body, invalid body, invalid JSON and unknown kind', async () => {
  await withServer(async (baseUrl) => {
    const okRes = await fetch(`${baseUrl}/api/summary/recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ difficulty: 'easy', cookingTimeMinutes: 30, calories: 250 }],
      }),
    })
    assert.equal(okRes.status, 200)
    assert.deepEqual(await okRes.json(), {
      data: { total: 1, quick: 1, avgCookingTime: 30, avgCalories: 250 },
    })

    const badFieldsRes = await fetch(`${baseUrl}/api/summary/recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ difficulty: 'impossible', cookingTimeMinutes: 10, calories: -5 }],
      }),
    })
    assert.equal(badFieldsRes.status, 400)
    const badFieldsJson = (await badFieldsRes.json()) as { error: { code: string } }
    assert.equal(badFieldsJson.error.code, 'VALIDATION_ERROR')

    const badJsonRes = await fetch(`${baseUrl}/api/summary/recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    })
    assert.equal(badJsonRes.status, 400)
    const badJsonPayload = (await badJsonRes.json()) as { error: { code: string } }
    assert.equal(badJsonPayload.error.code, 'INVALID_JSON')

    const unknownKindRes = await fetch(`${baseUrl}/api/summary/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [] }),
    })
    assert.equal(unknownKindRes.status, 404)
    const unknownKindPayload = (await unknownKindRes.json()) as { error: { code: string } }
    assert.equal(unknownKindPayload.error.code, 'NOT_FOUND')

    const unknownRouteRes = await fetch(`${baseUrl}/api/nope`)
    assert.equal(unknownRouteRes.status, 404)
  })
})
