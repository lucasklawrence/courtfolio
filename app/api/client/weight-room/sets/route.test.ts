// @vitest-environment node
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createFakeSupabase } from '@/e2e/fake-supabase/server.mjs'

import { DELETE, PATCH } from './[id]/route'
import { GET, POST } from './route'

/**
 * Tests for the token-authorised client set routes.
 *
 * The routes run against the in-memory Supabase fake the e2e suite uses,
 * through the real `supabase-js` client, rather than against a hand-built mock
 * of its call chain. That exercises the actual filters, so the guarded update
 * (`updated_at` must still match) is tested as a query and not as a promise.
 * Every row here is made up.
 */

vi.mock('@/lib/telemetry/client', () => ({ emitMetric: vi.fn() }))
vi.mock('@/lib/telemetry/with-telemetry', () => ({
  withTelemetry: (_name: string, handler: unknown) => handler,
}))

/** An obviously fake token, long enough to count as configured. */
const TOKEN = 'test-token-not-a-secret-0123456789abcdef'
const BASE = 'http://localhost/api/client/weight-room/sets'

/** The one loose set the fake is seeded with. */
const SEEDED = '7a1f0c3e-4b2d-4e8a-9c61-0d5b2f3a1e21'
const NEW_ID = '0b6f6c1e-7f0a-4a52-9d3c-2f1e5a7b9c10'

let server: Server
let origin: string

beforeAll(async () => {
  server = createFakeSupabase()
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  await new Promise(resolve => server.close(resolve))
})

beforeEach(async () => {
  await fetch(`${origin}/__reset`, { method: 'POST' })
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', origin)
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'fake-service-role')
  vi.stubEnv('WEIGHT_ROOM_CLIENT_TOKEN', TOKEN)
})

type Init = { method?: string; body?: unknown; token?: string | null; query?: string }

function request(path: string, { method = 'GET', body, token = TOKEN, query = '' }: Init = {}) {
  return new Request(`${BASE}${path}${query}`, {
    method,
    headers: {
      ...(token === null ? {} : { authorization: `Bearer ${token}` }),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  }) as never
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

/** Every set the fake holds, read directly. */
async function stored(): Promise<Array<Record<string, unknown>>> {
  const state = await (await fetch(`${origin}/__state`)).json()
  return state.weight_room_sets
}

const RANGE = '?from=2026-01-01T08:00:00Z&to=2026-02-01T08:00:00Z'
const create = (over: Record<string, unknown> = {}) => ({
  id: NEW_ID,
  exercise: 'pullups',
  reps: 8,
  logged_at: '2026-01-05T17:30:00-08:00',
  ...over,
})

describe('authorisation', () => {
  const calls: Array<[string, (token: string | null) => Promise<Response>]> = [
    ['GET', token => GET(request('', { token, query: RANGE }))],
    ['POST', token => POST(request('', { method: 'POST', body: create(), token }))],
    [
      'PATCH',
      token =>
        PATCH(
          request(`/${SEEDED}`, {
            method: 'PATCH',
            body: { expected_updated_at: '2026-01-02T18:00:00Z', reps: 21 },
            token,
          }),
          ctx(SEEDED)
        ),
    ],
    [
      'DELETE',
      token =>
        DELETE(
          request(`/${SEEDED}`, {
            method: 'DELETE',
            token,
            query: '?expected_updated_at=2026-01-02T18:00:00Z',
          }),
          ctx(SEEDED)
        ),
    ],
  ]

  for (const [name, call] of calls) {
    it(`${name} refuses a request with no token`, async () => {
      expect((await call(null)).status).toBe(401)
    })

    it(`${name} refuses a wrong token, of the right length or not`, async () => {
      expect((await call(`${TOKEN.slice(0, -1)}x`)).status).toBe(401)
      expect((await call('short')).status).toBe(401)
      expect((await call(`${TOKEN}extra`)).status).toBe(401)
    })

    it(`${name} refuses everything while no token is configured`, async () => {
      vi.stubEnv('WEIGHT_ROOM_CLIENT_TOKEN', '')
      expect((await call(TOKEN)).status).toBe(401)
      expect((await call('')).status).toBe(401)
      expect((await call(null)).status).toBe(401)
    })

    it(`${name} treats a too-short configured token as unset`, async () => {
      vi.stubEnv('WEIGHT_ROOM_CLIENT_TOKEN', 'changeme')
      expect((await call('changeme')).status).toBe(401)
    })

    it(`${name} answers 503 without write credentials, but only to the right token`, async () => {
      vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '')
      expect((await call(TOKEN)).status).toBe(503)
      expect((await call('wrong')).status).toBe(401)
    })
  }

  it('changes nothing when refused', async () => {
    const before = await stored()
    await POST(request('', { method: 'POST', body: create(), token: 'wrong' }))
    await DELETE(
      request(`/${SEEDED}`, {
        method: 'DELETE',
        token: null,
        query: '?expected_updated_at=2026-01-02T18:00:00Z',
      }),
      ctx(SEEDED)
    )
    expect(await stored()).toEqual(before)
  })

  it('ignores a cookie: only the bearer token counts', async () => {
    const res = await GET(
      new Request(`${BASE}${RANGE}`, { headers: { cookie: 'cv-e2e-admin=1' } }) as never
    )
    expect(res.status).toBe(401)
  })
})

describe('GET', () => {
  it('returns the sets in range and the roster', async () => {
    const res = await GET(request('', { query: RANGE }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.sets.map((s: { id: string }) => s.id)).toEqual([SEEDED])
    expect(body.sets[0].updated_at).toBe('2026-01-02T18:00:00Z')
    expect(body.exercises).toContainEqual({
      slug: 'pullups',
      display_name: 'Pull-ups',
      archived: false,
    })
    expect(typeof body.server_time).toBe('string')
  })

  it('leaves out sets outside the range; the end is exclusive', async () => {
    const res = await GET(
      request('', { query: '?from=2026-01-01T00:00:00Z&to=2026-01-02T18:00:00Z' })
    )
    expect((await res.json()).sets).toEqual([])
  })

  it.each([
    ['nothing', ''],
    ['one bound', '?from=2026-01-01T00:00:00Z'],
    ['text', '?from=yesterday&to=today'],
    ['bounds with no offset', '?from=2026-01-01T00:00:00&to=2026-01-02T00:00:00'],
    ['a reversed range', '?from=2026-02-01T00:00:00Z&to=2026-01-01T00:00:00Z'],
    ['too long a range', '?from=2024-01-01T00:00:00Z&to=2026-01-01T00:00:00Z'],
  ])('answers 400 for %s', async (_name, query) => {
    expect((await GET(request('', { query }))).status).toBe(400)
  })
})

describe('POST', () => {
  it('creates a loose set under the id the client chose', async () => {
    const res = await POST(request('', { method: 'POST', body: create({ variant: ' Wide ' }) }))
    expect(res.status).toBe(201)
    const row = await res.json()
    expect(row).toMatchObject({
      id: NEW_ID,
      exercise: 'pullups',
      reps: 8,
      variant: 'wide',
      logged_at: '2026-01-06T01:30:00.000Z',
      workout_id: null,
    })
    expect(typeof row.updated_at).toBe('string')
    expect((await stored()).filter(s => s.id === NEW_ID)).toHaveLength(1)
  })

  it('answers a repeated create with the existing row and makes no second set', async () => {
    const first = await POST(request('', { method: 'POST', body: create() }))
    const again = await POST(request('', { method: 'POST', body: create() }))
    expect(again.status).toBe(200)
    expect(await again.json()).toEqual(await first.json())
    expect((await stored()).filter(s => s.id === NEW_ID)).toHaveLength(1)
  })

  it('accepts the stamp formats a database writes, to the microsecond', async () => {
    const res = await POST(
      request('', {
        method: 'POST',
        body: create({ logged_at: '2026-01-06T01:30:00.123456+00:00' }),
      })
    )
    expect(res.status).toBe(201)
    expect((await res.json()).logged_at).toBe('2026-01-06T01:30:00.123Z')
  })

  it('treats the same instant written with another offset as the same create', async () => {
    await POST(request('', { method: 'POST', body: create() }))
    const again = await POST(
      request('', { method: 'POST', body: create({ logged_at: '2026-01-06T01:30:00Z' }) })
    )
    expect(again.status).toBe(200)
  })

  it('answers 409 id_conflict for the same id with different content, and keeps the row', async () => {
    await POST(request('', { method: 'POST', body: create() }))
    const res = await POST(request('', { method: 'POST', body: create({ reps: 9 }) }))
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.code).toBe('id_conflict')
    expect(body.current).toMatchObject({ id: NEW_ID, reps: 8 })
    expect((await stored()).find(s => s.id === NEW_ID)?.reps).toBe(8)
  })

  it('answers 409 unknown_exercise for an exercise the roster lacks', async () => {
    const res = await POST(
      request('', { method: 'POST', body: create({ exercise: 'cartwheels' }) })
    )
    expect(res.status).toBe(409)
    expect((await res.json()).code).toBe('unknown_exercise')
    expect((await stored()).some(s => s.id === NEW_ID)).toBe(false)
  })

  it.each([
    ['invalid JSON', 'not-json'],
    ['an array', [create()]],
    ['no id', { exercise: 'pullups', reps: 8, logged_at: '2026-01-05T17:30:00Z' }],
    ['an id that is not a UUID', create({ id: 'abc' })],
    ['no reps key', { id: NEW_ID, exercise: 'pullups', logged_at: '2026-01-05T17:30:00Z' }],
    ['zero reps', create({ reps: 0 })],
    ['no logged_at', { id: NEW_ID, exercise: 'pullups', reps: 8 }],
    ['a logged_at that is not a date', create({ logged_at: 'noon' })],
    ['a logged_at with no offset', create({ logged_at: '2026-01-05T17:30:00' })],
    ['a logged_at on a day that does not exist', create({ logged_at: '2026-02-30T12:00:00Z' })],
    ['a logged_at with only a date', create({ logged_at: '2026-01-05' })],
    ['an unknown key', create({ note: 'x' })],
    ['a workout id', create({ workout_id: '3c2b1a00-1111-4222-8333-444455556666' })],
    ['to_failure', create({ reps: null, to_failure: true })],
  ])('answers 400 for %s and stores nothing', async (_name, body) => {
    const res = await POST(request('', { method: 'POST', body }))
    expect(res.status).toBe(400)
    expect(await stored()).toHaveLength(1)
  })
})

describe('sets with the same content', () => {
  const TWINS = [
    '3c9d2a10-5b1e-4f7a-8a2b-6d4e1f0c9b03',
    '1a7e4b52-9c3d-4e6f-b1a0-2f8d7c6e5a01',
    '2b8f5c63-0d4e-4f70-a2b1-3a9e8d7f6b02',
  ]
  const ids = async () => {
    const body = await (await GET(request('', { query: RANGE }))).json()
    return (body.sets as Array<{ id: string }>).map(s => s.id).filter(id => TWINS.includes(id))
  }

  it('keeps three sets that share exercise, reps and instant as three, in a stable order', async () => {
    for (const id of TWINS) {
      const res = await POST(request('', { method: 'POST', body: create({ id }) }))
      expect(res.status).toBe(201)
    }
    expect((await stored()).filter(s => TWINS.includes(s.id as string))).toHaveLength(3)

    const order = await ids()
    expect([...order].sort()).toEqual([...TWINS].sort())
    expect(await ids()).toEqual(order)
    expect(await ids()).toEqual(order)

    // A retry of one of them is still that one, not a fourth and not a clash with its twins.
    const again = await POST(request('', { method: 'POST', body: create({ id: TWINS[1] }) }))
    expect(again.status).toBe(200)
    expect((await again.json()).id).toBe(TWINS[1])
    expect(await ids()).toEqual(order)
  })

  it('edits and deletes one of them without touching its twins', async () => {
    const made: Record<string, { updated_at: string }> = {}
    for (const id of TWINS) {
      made[id] = await (await POST(request('', { method: 'POST', body: create({ id }) }))).json()
    }
    const edited = await PATCH(
      request(`/${TWINS[0]}`, {
        method: 'PATCH',
        body: { expected_updated_at: made[TWINS[0]].updated_at, reps: 9 },
      }),
      ctx(TWINS[0])
    )
    expect(edited.status).toBe(200)
    const gone = await DELETE(
      request(`/${TWINS[1]}`, {
        method: 'DELETE',
        query: `?expected_updated_at=${encodeURIComponent(made[TWINS[1]].updated_at)}`,
      }),
      ctx(TWINS[1])
    )
    expect(gone.status).toBe(200)

    const left = (await stored()).filter(s => TWINS.includes(s.id as string))
    expect(left.map(s => [s.id, s.reps]).sort()).toEqual(
      [
        [TWINS[0], 9],
        [TWINS[2], 8],
      ].sort()
    )
  })
})

describe('PATCH', () => {
  const patch = (id: string, body: unknown) =>
    PATCH(request(`/${id}`, { method: 'PATCH', body }), ctx(id))

  it('corrects a set that is unchanged since it was read', async () => {
    const res = await patch(SEEDED, { expected_updated_at: '2026-01-02T18:00:00Z', reps: 22 })
    expect(res.status).toBe(200)
    const row = await res.json()
    expect(row.reps).toBe(22)
    expect(row.updated_at).not.toBe('2026-01-02T18:00:00Z')
  })

  it('does not overwrite a newer change: 409 stale with the current row', async () => {
    // The site corrects the set after the client read it.
    const site = await patch(SEEDED, { expected_updated_at: '2026-01-02T18:00:00Z', reps: 30 })
    const current = await site.json()

    const res = await patch(SEEDED, { expected_updated_at: '2026-01-02T18:00:00Z', reps: 5 })
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.code).toBe('stale')
    expect(body.current).toEqual(current)
    expect((await stored()).find(s => s.id === SEEDED)?.reps).toBe(30)

    // With the version it was just shown, the client's change goes through.
    const retry = await patch(SEEDED, { expected_updated_at: current.updated_at, reps: 5 })
    expect(retry.status).toBe(200)
  })

  it('answers 404 for a set that does not exist', async () => {
    const res = await patch(NEW_ID, { expected_updated_at: '2026-01-02T18:00:00Z', reps: 5 })
    expect(res.status).toBe(404)
  })

  it('answers 409 unknown_exercise and leaves the set alone', async () => {
    const res = await patch(SEEDED, {
      expected_updated_at: '2026-01-02T18:00:00Z',
      exercise: 'cartwheels',
    })
    expect(res.status).toBe(409)
    expect((await res.json()).code).toBe('unknown_exercise')
    expect((await stored()).find(s => s.id === SEEDED)?.exercise).toBe('pushups')
  })

  it.each([
    ['no expected_updated_at', { reps: 5 }],
    ['an expected_updated_at that is not a date', { expected_updated_at: 'now', reps: 5 }],
    ['no changes', { expected_updated_at: '2026-01-02T18:00:00Z' }],
    ['an unknown key', { expected_updated_at: '2026-01-02T18:00:00Z', workout_id: null }],
    ['set_group', { expected_updated_at: '2026-01-02T18:00:00Z', set_group: 1 }],
    [
      'a logged_at that is not a date',
      { expected_updated_at: '2026-01-02T18:00:00Z', logged_at: 'x' },
    ],
    [
      'a logged_at with no offset',
      { expected_updated_at: '2026-01-02T18:00:00Z', logged_at: '2026-01-05T17:30:00' },
    ],
  ])('answers 400 for %s', async (_name, body) => {
    expect((await patch(SEEDED, body)).status).toBe(400)
    expect((await stored()).find(s => s.id === SEEDED)?.reps).toBe(20)
  })

  it('answers 400 for a malformed id', async () => {
    expect(
      (await patch('abc', { expected_updated_at: '2026-01-02T18:00:00Z', reps: 5 })).status
    ).toBe(400)
  })
})

describe('DELETE', () => {
  const del = (id: string, expected: string | null) =>
    DELETE(
      request(`/${id}`, {
        method: 'DELETE',
        query: expected === null ? '' : `?expected_updated_at=${encodeURIComponent(expected)}`,
      }),
      ctx(id)
    )

  it('deletes a set that is unchanged since it was read', async () => {
    expect((await del(SEEDED, '2026-01-02T18:00:00Z')).status).toBe(200)
    expect(await stored()).toEqual([])
  })

  it('answers 404 when the delete is sent again', async () => {
    await del(SEEDED, '2026-01-02T18:00:00Z')
    expect((await del(SEEDED, '2026-01-02T18:00:00Z')).status).toBe(404)
  })

  it('keeps a set that changed since it was read: 409 stale', async () => {
    await PATCH(
      request(`/${SEEDED}`, {
        method: 'PATCH',
        body: { expected_updated_at: '2026-01-02T18:00:00Z', reps: 30 },
      }),
      ctx(SEEDED)
    )
    const res = await del(SEEDED, '2026-01-02T18:00:00Z')
    expect(res.status).toBe(409)
    expect((await res.json()).current.reps).toBe(30)
    expect(await stored()).toHaveLength(1)
  })

  it('answers 400 without expected_updated_at', async () => {
    expect((await del(SEEDED, null)).status).toBe(400)
    expect(await stored()).toHaveLength(1)
  })
})

describe('a set that belongs to a workout', () => {
  const WORKOUT_SET = '5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a'

  beforeEach(async () => {
    // Inserted straight into the fake, as the site's workout screens would.
    await fetch(`${origin}/rest/v1/weight_room_sets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: WORKOUT_SET,
        exercise: 'goblet-squat',
        reps: 10,
        weight_lbs: 35,
        logged_at: '2026-01-03T18:00:00Z',
        updated_at: '2026-01-03T18:00:00Z',
        workout_id: '3c2b1a00-1111-4222-8333-444455556666',
        position: 0,
      }),
    })
  })

  it('is listed, so totals include it', async () => {
    const body = await (await GET(request('', { query: RANGE }))).json()
    expect(body.sets.map((s: { id: string }) => s.id)).toContain(WORKOUT_SET)
  })

  it('cannot be edited or deleted here: 403 workout_set', async () => {
    const edit = await PATCH(
      request(`/${WORKOUT_SET}`, {
        method: 'PATCH',
        body: { expected_updated_at: '2026-01-03T18:00:00Z', reps: 1 },
      }),
      ctx(WORKOUT_SET)
    )
    expect(edit.status).toBe(403)
    expect((await edit.json()).code).toBe('workout_set')

    const remove = await DELETE(
      request(`/${WORKOUT_SET}`, {
        method: 'DELETE',
        query: '?expected_updated_at=2026-01-03T18:00:00Z',
      }),
      ctx(WORKOUT_SET)
    )
    expect(remove.status).toBe(403)
    expect((await stored()).find(s => s.id === WORKOUT_SET)).toMatchObject({
      reps: 10,
      position: 0,
    })
  })

  it('is not mistaken for a retried create of the same id', async () => {
    const res = await POST(
      request('', {
        method: 'POST',
        body: {
          id: WORKOUT_SET,
          exercise: 'goblet-squat',
          reps: 10,
          weight_lbs: 35,
          logged_at: '2026-01-03T18:00:00Z',
        },
      })
    )
    expect(res.status).toBe(409)
    expect((await res.json()).code).toBe('id_conflict')
  })
})
