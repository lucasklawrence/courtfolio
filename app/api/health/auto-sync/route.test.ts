import type { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { EMPTY_SYNC_ENTRY_MESSAGE } from '@/lib/schemas/cardio-sync'

import { POST } from './route'

/**
 * Tests the Apple Health auto-sync endpoint. Validates API key auth, request
 * parsing, and the table-driven per-metric upsert loop (including the
 * body_mass path added alongside the manual trends endpoint).
 */

// upsertMock is invoked as (table, row) so a test can assert which table each
// write targeted; the endpoint's `supabase.from(table).upsert(row)` forwards
// both. manualPageMock backs the manual-weigh-in lookup
// (`from('cardio_body_mass_trend').select('date').eq('source','manual')`),
// which is read a page at a time, called as (from, to) like `.range()`.
const upsertMock = vi.fn()
const manualPageMock = vi.fn()
const fromMock = vi.fn()

vi.mock('@/lib/supabase/admin', () => ({
  createAdminSupabaseClient: () => ({ from: fromMock }),
}))

beforeEach(() => {
  vi.resetAllMocks()
  upsertMock.mockResolvedValue({ error: null })
  manualPageMock.mockResolvedValue({ data: [], error: null })
  fromMock.mockImplementation((table: string) => ({
    upsert: (row: unknown) => upsertMock(table, row),
    select: () => ({ eq: () => ({ order: () => ({ range: manualPageMock }) }) }),
  }))
})

afterEach(() => {
  vi.unstubAllEnvs()
  // Undo any console spies a test installed, even one that failed partway.
  vi.restoreAllMocks()
})

/**
 * Build a POST request with the given JSON body and (optional) key header.
 * Down-cast to `NextRequest` (which extends `Request`) so it drops straight into
 * the route handler's signature — the handler only touches `Request` members.
 */
function makeRequest(body: unknown, key: string | null = 'valid-key'): NextRequest {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (key !== null) headers['X-Health-Sync-Key'] = key
  return new Request('http://localhost:3000/api/health/auto-sync', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }) as NextRequest
}

describe('POST /api/health/auto-sync', () => {
  it('returns 401 when the API key is missing', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const res = await POST(makeRequest({ data: [] }, null))
    expect(res.status).toBe(401)
  })

  it('returns 401 when the API key is wrong', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'correct-key')
    const res = await POST(makeRequest({ data: [] }, 'wrong-key'))
    expect(res.status).toBe(401)
  })

  it('returns 400 when the body is invalid JSON', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const res = await POST(makeRequest('not json {'))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Body must be valid JSON.' })
  })

  it('returns 400 when a date is malformed', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const res = await POST(makeRequest({ data: [{ date: '2026-7-1', steps: 100 }] }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('Validation failed.')
  })

  it('returns 400 for an entry with a date but no metrics, and writes nothing', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    // What a Shortcut run on a locked iPhone sends: Health reads come back
    // empty, so every metric is null.
    const res = await POST(
      makeRequest({ data: [{ date: '2026-11-30', steps: null, sleep_hours: null }] })
    )
    expect(res.status).toBe(400)
    expect(JSON.stringify(await res.json())).toContain(EMPTY_SYNC_ENTRY_MESSAGE)
    expect(upsertMock).not.toHaveBeenCalled()
  })

  it('returns 400 for an empty data array', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const res = await POST(makeRequest({ data: [] }))
    expect(res.status).toBe(400)
    expect(upsertMock).not.toHaveBeenCalled()
  })

  it('accepts a zero step count as a real reading', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const res = await POST(makeRequest({ data: [{ date: '2026-11-30', steps: 0 }] }))
    expect(res.status).toBe(200)
    expect(upsertMock.mock.calls.map(c => c[0])).toEqual(['cardio_step_count_trend'])
  })

  it('logs one line per call naming the outcome', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await POST(makeRequest({ data: [{ date: '2026-11-30', steps: 9000 }] }))
    expect(info).toHaveBeenCalledTimes(1)
    expect(info.mock.calls[0][0]).toMatch(/^\[health-sync\] 200 synced 2026-11-30/)

    await POST(makeRequest({ data: [{ date: '2026-11-30' }] }))
    await POST(makeRequest({ data: [] }, 'wrong-key'))
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls[0][0]).toMatch(
      /^\[health-sync\] 400 rejected: data\.0: Entry has a date/
    )
    expect(warn.mock.calls[1][0]).toMatch(/^\[health-sync\] 401 rejected/)
  })

  it('collapses a long batch to a date range in the log line', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const days = ['2026-11-03', '2026-11-01', '2026-11-04', '2026-11-02']
    await POST(makeRequest({ data: days.map(date => ({ date, steps: 100 })) }))
    expect(info.mock.calls[0][0]).toMatch(
      /^\[health-sync\] 200 synced 2026-11-01\.\.2026-11-04 \(4 days\)/
    )
  })

  it('logs an exception nothing else catches, then rethrows it', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    upsertMock.mockRejectedValueOnce(new Error('fetch failed'))
    await expect(
      POST(makeRequest({ data: [{ date: '2026-11-30', steps: 9000 }] }))
    ).rejects.toThrow('fetch failed')
    expect(error.mock.calls[0][0]).toBe('[health-sync] 500 unexpected: fetch failed')
  })

  it('upserts every present metric — including body_mass — into its table', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const res = await POST(
      makeRequest({
        data: [
          {
            date: '2026-07-01',
            hrv_ms: 45,
            walking_hr_bpm: 80,
            steps: 9000,
            sleep_hours: 7.5,
            active_energy_kcal: 600,
            body_mass_lbs: 233.8,
          },
        ],
      })
    )
    expect(res.status).toBe(200)
    const tables = upsertMock.mock.calls.map(c => c[0])
    expect(tables).toEqual([
      'cardio_hrv_trend',
      'cardio_walking_hr_trend',
      'cardio_step_count_trend',
      'cardio_sleep_trend',
      'cardio_active_energy_trend',
      'cardio_body_mass_trend',
    ])
    // body_mass is tagged source='apple_health' (only that table has the
    // column) and stamps updated_at so re-syncing advances imported_at.
    const bodyMassRow = upsertMock.mock.calls.find(c => c[0] === 'cardio_body_mass_trend')?.[1] as {
      date: string
      value: number
      source: string
      updated_at: unknown
    }
    expect(bodyMassRow).toMatchObject({
      date: '2026-07-01',
      value: 233.8,
      source: 'apple_health',
    })
    expect(typeof bodyMassRow.updated_at).toBe('string')
    expect((await res.json()).results).toEqual({
      hrv: 1,
      walking_hr: 1,
      steps: 1,
      sleep: 1,
      active_energy: 1,
      body_mass: 1,
    })
  })

  it('skips null/absent metrics and only upserts what was sent', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const res = await POST(
      makeRequest({
        data: [{ date: '2026-07-01', steps: 9000, hrv_ms: null }],
      })
    )
    expect(res.status).toBe(200)
    // Only the steps table was touched — null hrv and absent fields skipped.
    expect(upsertMock.mock.calls.map(c => c[0])).toEqual(['cardio_step_count_trend'])
  })

  it('skips body_mass on days that already have a manual weigh-in', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    // A manual row exists for 2026-07-01 — the scale reading must not clobber it.
    manualPageMock.mockResolvedValue({ data: [{ date: '2026-07-01' }], error: null })
    const res = await POST(
      makeRequest({
        data: [{ date: '2026-07-01', steps: 9000, body_mass_lbs: 240 }],
      })
    )
    expect(res.status).toBe(200)
    // steps still written; body_mass skipped because the day is manual.
    expect(upsertMock.mock.calls.map(c => c[0])).toEqual(['cardio_step_count_trend'])
    expect((await res.json()).results.body_mass).toBe(0)
  })

  it('finds a manual weigh-in past the first page of the lookup (#288)', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    const manual = [...Array.from({ length: 1000 }, () => '2023-01-01'), '2026-07-01']
    manualPageMock.mockImplementation(async (from: number, to: number) => ({
      data: manual.slice(from, to + 1).map(date => ({ date })),
      error: null,
    }))
    const res = await POST(makeRequest({ data: [{ date: '2026-07-01', body_mass_lbs: 240 }] }))
    expect(res.status).toBe(200)
    expect(upsertMock).not.toHaveBeenCalled()
  })

  it('returns 500 and writes nothing when the manual lookup fails', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    manualPageMock.mockResolvedValue({ data: null, error: { message: 'statement timeout' } })
    const res = await POST(
      makeRequest({ data: [{ date: '2026-07-01', steps: 9000, body_mass_lbs: 240 }] })
    )
    expect(res.status).toBe(500)
    expect((await res.json()).error).toContain('statement timeout')
    expect(upsertMock).not.toHaveBeenCalled()
  })

  it('returns 500 when a metric upsert fails', async () => {
    vi.stubEnv('HEALTH_AUTO_SYNC_API_KEY', 'valid-key')
    upsertMock.mockResolvedValueOnce({ error: { message: 'statement timeout' } })
    const res = await POST(makeRequest({ data: [{ date: '2026-07-01', steps: 9000 }] }))
    expect(res.status).toBe(500)
    expect((await res.json()).details[0]).toContain('statement timeout')
  })
})
