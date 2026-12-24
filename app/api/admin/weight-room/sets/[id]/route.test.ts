import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'

import { DELETE, PATCH } from './route'

/**
 * Tests for `DELETE` and `PATCH /api/admin/weight-room/sets/[id]`. Auth gate and
 * Supabase service-role client are mocked; the route's own logic
 * (UUID guard, 404-vs-200 mapping) is exercised in isolation.
 */

const requireAdminMock = vi.fn()
vi.mock('@/lib/auth/require-admin', () => ({
  requireAdmin: () => requireAdminMock(),
}))

const deleteMock = vi.fn()
const supabaseChain = {
  from: vi.fn(() => supabaseChain),
  delete: vi.fn(() => supabaseChain),
  update: vi.fn((_changes: Record<string, unknown>) => supabaseChain),
  eq: vi.fn(() => supabaseChain),
  select: vi.fn(() => supabaseChain),
  maybeSingle: vi.fn(() => deleteMock()),
}
vi.mock('@/lib/supabase/admin', () => ({
  createAdminSupabaseClient: () => supabaseChain,
}))

beforeEach(() => {
  requireAdminMock.mockReset()
  deleteMock.mockReset()
  supabaseChain.from.mockClear()
  supabaseChain.delete.mockClear()
  supabaseChain.update.mockClear()
  supabaseChain.update.mockReturnValue(supabaseChain)
  supabaseChain.eq.mockClear()
  supabaseChain.select.mockClear()
  supabaseChain.maybeSingle.mockClear()
  supabaseChain.from.mockReturnValue(supabaseChain)
  supabaseChain.delete.mockReturnValue(supabaseChain)
  supabaseChain.eq.mockReturnValue(supabaseChain)
  supabaseChain.select.mockReturnValue(supabaseChain)
  supabaseChain.maybeSingle.mockImplementation(() => deleteMock())
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const req = () => new Request('http://localhost/api/admin/weight-room/sets/x', { method: 'DELETE' })

describe('DELETE /api/admin/weight-room/sets/[id]', () => {
  it('returns 401 when not signed in', async () => {
    requireAdminMock.mockResolvedValueOnce({
      ok: false,
      response: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }),
    })
    const res = await DELETE(req() as never, ctx('11111111-1111-4111-8111-111111111111'))
    expect(res.status).toBe(401)
  })

  it('returns 400 when id is not a UUID', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    const res = await DELETE(req() as never, ctx('not-a-uuid'))
    expect(res.status).toBe(400)
  })

  it('returns 404 when no set exists for id', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValueOnce({ data: null, error: null })
    const res = await DELETE(req() as never, ctx('11111111-1111-4111-8111-111111111111'))
    expect(res.status).toBe(404)
  })

  it('returns 500 on unexpected Supabase errors', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValueOnce({
      data: null,
      error: { code: 'XX001', message: 'connection lost' },
    })
    const res = await DELETE(req() as never, ctx('11111111-1111-4111-8111-111111111111'))
    expect(res.status).toBe(500)
  })

  it('returns 200 with the removed row on success', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    const removed = {
      id: '11111111-1111-4111-8111-111111111111',
      logged_at: '2026-05-07T08:00:00Z',
      exercise: 'pushups',
      reps: 25,
    }
    deleteMock.mockResolvedValueOnce({ data: removed, error: null })
    const res = await DELETE(req() as never, ctx(removed.id))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual(removed)
  })
})

describe('PATCH /api/admin/weight-room/sets/[id]', () => {
  const ID = '11111111-1111-4111-8111-111111111111'
  const patch = (body: unknown) =>
    new Request(`http://localhost/api/admin/weight-room/sets/${ID}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  /** The object handed to `.update()`, minus the timestamp the route stamps. */
  const changes = (): Record<string, unknown> => {
    const { updated_at, ...rest } = supabaseChain.update.mock.calls[0][0]
    expect(updated_at).toEqual(expect.any(String))
    return rest
  }

  it('returns 401 when not signed in', async () => {
    requireAdminMock.mockResolvedValue({
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized.' }, { status: 401 }),
    })
    const res = await PATCH(patch({ reps: 8 }) as never, ctx(ID))
    expect(res.status).toBe(401)
    expect(supabaseChain.update).not.toHaveBeenCalled()
  })

  it('returns 400 for a malformed id, invalid JSON, an empty body or an unknown key', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    expect((await PATCH(patch({ reps: 8 }) as never, ctx('nope'))).status).toBe(400)
    expect((await PATCH(patch('{not json') as never, ctx(ID))).status).toBe(400)
    expect((await PATCH(patch({}) as never, ctx(ID))).status).toBe(400)
    expect((await PATCH(patch({ workout_id: ID }) as never, ctx(ID))).status).toBe(400)
    expect(supabaseChain.update).not.toHaveBeenCalled()
  })

  it('writes only the fields that were sent', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValueOnce({ data: { id: ID, weight_lbs: 20 }, error: null })
    const res = await PATCH(patch({ weight_lbs: 20 }) as never, ctx(ID))
    expect(res.status).toBe(200)
    expect(changes()).toEqual({ weight_lbs: 20 })
    expect(supabaseChain.eq).toHaveBeenCalledWith('id', ID)
  })

  it('clears to_failure when a count is recorded, unless the patch sets it (#457)', async () => {
    // A drop imported as "to failure, not counted" that gets a count must stop
    // rendering as "to failure", or its reps are added to totals and shown nowhere.
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValue({ data: { id: ID }, error: null })
    await PATCH(patch({ reps: 8 }) as never, ctx(ID))
    expect(changes()).toEqual({ reps: 8, to_failure: false })

    supabaseChain.update.mockClear()
    const res = await PATCH(patch({ reps: 8, to_failure: true }) as never, ctx(ID))
    expect(res.status).toBe(400)
    expect(supabaseChain.update).not.toHaveBeenCalled()
  })

  it('clears a weight and a grip with null, and lowercases a grip', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValue({ data: { id: ID }, error: null })
    await PATCH(patch({ weight_lbs: null, variant: null }) as never, ctx(ID))
    expect(changes()).toEqual({ weight_lbs: null, variant: null })

    supabaseChain.update.mockClear()
    await PATCH(patch({ variant: ' Wide ' }) as never, ctx(ID))
    expect(changes()).toEqual({ variant: 'wide' })
  })

  it('sets a rep count back to not recorded with null (#457)', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValueOnce({ data: { id: ID, reps: null }, error: null })
    const res = await PATCH(patch({ reps: null, to_failure: true }) as never, ctx(ID))
    expect(res.status).toBe(200)
    expect(changes()).toEqual({ reps: null, to_failure: true })
  })

  it('moves a row into a pass, including group 0, and out again with null (#457)', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValue({ data: { id: ID }, error: null })
    await PATCH(patch({ set_group: 0 }) as never, ctx(ID))
    expect(changes()).toEqual({ set_group: 0 })

    supabaseChain.update.mockClear()
    await PATCH(patch({ set_group: null }) as never, ctx(ID))
    expect(changes()).toEqual({ set_group: null })
  })

  it('rejects reps of zero and a negative set group', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    expect((await PATCH(patch({ reps: 0 }) as never, ctx(ID))).status).toBe(400)
    expect((await PATCH(patch({ set_group: -1 }) as never, ctx(ID))).status).toBe(400)
    expect((await PATCH(patch({ set_group: 40000 }) as never, ctx(ID))).status).toBe(400)
    expect(supabaseChain.update).not.toHaveBeenCalled()
  })

  it('returns 404 when no set exists for id', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValueOnce({ data: null, error: null })
    expect((await PATCH(patch({ reps: 8 }) as never, ctx(ID))).status).toBe(404)
  })

  it('returns 409 when the exercise is not in the catalog, 500 on other errors', async () => {
    requireAdminMock.mockResolvedValue({ ok: true, email: 'a@b.com' })
    deleteMock.mockResolvedValueOnce({ data: null, error: { code: '23503', message: 'fk' } })
    expect((await PATCH(patch({ exercise: 'nope' }) as never, ctx(ID))).status).toBe(409)
    deleteMock.mockResolvedValueOnce({ data: null, error: { code: 'XX001', message: 'boom' } })
    expect((await PATCH(patch({ reps: 8 }) as never, ctx(ID))).status).toBe(500)
  })
})
