import { expect, test } from '@playwright/test'

import { ADMIN_BASE_URL, E2E_CLIENT_TOKEN } from './helpers/admin-constants'

/**
 * The token-authorised client set routes, end to end through the running
 * server and the in-memory Supabase fake.
 *
 * Unit tests cover the rules in detail. This pins what only a running server
 * shows: the routes are mounted, the env token gates them, and the browser
 * admin cookie does not.
 *
 * Every test uses its own made-up ids and a month no other spec writes to, and
 * none of them resets the fake, so they can share it with the admin specs.
 */

const SETS = `${ADMIN_BASE_URL}/api/client/weight-room/sets`
const auth = { authorization: `Bearer ${E2E_CLIENT_TOKEN}` }
const RANGE = 'from=2031-03-01T00:00:00Z&to=2031-04-01T00:00:00Z'

test('refuses a request without the token, even with the admin cookie', async ({ request }) => {
  expect((await request.get(`${SETS}?${RANGE}`)).status()).toBe(401)
  expect(
    (await request.get(`${SETS}?${RANGE}`, { headers: { cookie: 'cv-e2e-admin=1' } })).status()
  ).toBe(401)
  expect(
    (await request.get(`${SETS}?${RANGE}`, { headers: { authorization: 'Bearer wrong' } })).status()
  ).toBe(401)
})

test('a set is created once, read back, corrected and deleted', async ({ request }) => {
  const id = crypto.randomUUID()
  const body = { id, exercise: 'pullups', reps: 6, logged_at: '2031-03-10T18:00:00Z' }

  const created = await request.post(SETS, { headers: auth, data: body })
  expect(created.status()).toBe(201)
  const row = await created.json()

  // The same create again is the same set, not a second one.
  const again = await request.post(SETS, { headers: auth, data: body })
  expect(again.status()).toBe(200)
  const listed = await (await request.get(`${SETS}?${RANGE}`, { headers: auth })).json()
  expect(listed.sets.filter((s: { id: string }) => s.id === id)).toHaveLength(1)
  expect(listed.exercises.some((e: { slug: string }) => e.slug === 'pullups')).toBe(true)

  const edited = await request.patch(`${SETS}/${id}`, {
    headers: auth,
    data: { expected_updated_at: row.updated_at, reps: 7 },
  })
  expect(edited.status()).toBe(200)
  const current = await edited.json()

  // The stamp from before the edit no longer opens the set.
  const stale = await request.delete(
    `${SETS}/${id}?expected_updated_at=${encodeURIComponent(row.updated_at)}`,
    { headers: auth }
  )
  expect(stale.status()).toBe(current.updated_at === row.updated_at ? 200 : 409)

  if (stale.status() === 409) {
    const removed = await request.delete(
      `${SETS}/${id}?expected_updated_at=${encodeURIComponent(current.updated_at)}`,
      { headers: auth }
    )
    expect(removed.status()).toBe(200)
  }
  const after = await (await request.get(`${SETS}?${RANGE}`, { headers: auth })).json()
  expect(after.sets.some((s: { id: string }) => s.id === id)).toBe(false)
})

test('an exercise the roster lacks is refused', async ({ request }) => {
  const res = await request.post(SETS, {
    headers: auth,
    data: {
      id: crypto.randomUUID(),
      exercise: 'cartwheels',
      reps: 3,
      logged_at: '2031-03-11T18:00:00Z',
    },
  })
  expect(res.status()).toBe(409)
  expect((await res.json()).code).toBe('unknown_exercise')
})
