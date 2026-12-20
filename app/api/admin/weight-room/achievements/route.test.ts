import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PATCH } from './[id]/route'
import { POST } from './route'

vi.mock('@/lib/auth/require-admin', () => ({
  requireAdmin: async () => ({ ok: true, email: 'owner@example.test' }),
}))

const table = {
  from: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  single: vi.fn(),
  maybeSingle: vi.fn(),
}
vi.mock('@/lib/supabase/admin', () => ({ createAdminSupabaseClient: () => table }))

const id = '33333333-3333-4333-8333-333333333333'
const tier = { label: 'Heavy day', scope: 'day', threshold: 500 }

function request(method: 'POST' | 'PATCH', body: unknown): NextRequest {
  const path = '/api/admin/weight-room/achievements' + (method === 'PATCH' ? '/' + id : '')
  return new NextRequest('http://localhost' + path, { method, body: JSON.stringify(body) })
}

beforeEach(() => vi.clearAllMocks())

describe('achievement measures', () => {
  it.each([
    [{ measure: 'tonnage' }, 'tonnage'],
    [{}, 'reps'],
  ] as const)('creates a tier with %o and returns %s', async (fields, measure) => {
    table.single.mockResolvedValue({ data: { id, ...tier, measure }, error: null })

    const res = await POST(request('POST', { ...tier, ...fields }))

    expect(res.status).toBe(201)
    expect(table.insert).toHaveBeenCalledWith(expect.objectContaining({ ...tier, measure }))
    expect(table.select).toHaveBeenCalledWith(expect.stringMatching(/\bmeasure\b/))
    expect(await res.json()).toMatchObject({ measure })
  })

  it('changes only the measure and returns the updated tier', async () => {
    table.maybeSingle.mockResolvedValue({ data: { id, ...tier, measure: 'load' }, error: null })

    const res = await PATCH(request('PATCH', { measure: 'load' }), {
      params: Promise.resolve({ id }),
    })

    expect(res.status).toBe(200)
    expect(table.update).toHaveBeenCalledWith({ measure: 'load', updated_at: expect.any(String) })
    expect(table.select).toHaveBeenCalledWith(expect.stringMatching(/\bmeasure\b/))
    expect(await res.json()).toMatchObject({ measure: 'load' })
  })

  it('leaves the measure intact when only the threshold changes', async () => {
    const data = { id, ...tier, measure: 'tonnage', threshold: 650 }
    table.maybeSingle.mockResolvedValue({ data, error: null })

    const res = await PATCH(request('PATCH', { threshold: 650 }), {
      params: Promise.resolve({ id }),
    })

    expect(res.status).toBe(200)
    expect(table.update).toHaveBeenCalledWith({ threshold: 650, updated_at: expect.any(String) })
    expect(await res.json()).toMatchObject({ measure: 'tonnage' })
  })

  it.each([{ measure: 'kg' }, { scope: 'season' }])('rejects %o before writing', async fields => {
    const post = await POST(request('POST', { ...tier, ...fields }))
    const patch = await PATCH(request('PATCH', fields), { params: Promise.resolve({ id }) })

    expect(post.status).toBe(400)
    expect(patch.status).toBe(400)
    expect(table.from).not.toHaveBeenCalled()
  })
})
