import { describe, it, expect, vi } from 'vitest'

// Vitest happily resolves `.mjs` from a `.ts` test file. Public surface is
// minimal — only the helpers exported for cross-module use are reachable.
import { pruneStaleRows, upsertCardioData, upsertHrSamples } from './cardio-supabase.mjs'

/**
 * Tests for the stale-row prune helper that backs the "exact mirror"
 * import semantics introduced in #152 and corrected in #158. The real
 * script integrates this with `upsertCardioData`; these tests pin the
 * empty-payload guard, the timestamp-based DELETE wiring, and the
 * failure path so a future refactor can't reintroduce the PK-string
 * comparison bug or silently turn a partial-export into a table wipe.
 *
 * Regression guard: the original `pruneOrphans` (replaced by
 * `pruneStaleRows`) compared source PK strings against PostgREST's
 * normalized output, which fails the moment Postgres normalizes the
 * source value (`"2026-02-08"` → `"2026-02-08T00:00:00+00:00"`). The
 * new strategy never does string-PK comparison, so the bug class is
 * structurally impossible to recreate without redesigning the helper.
 */

interface FakeSupabase {
  from: ReturnType<typeof vi.fn>
}

/**
 * Build a chainable Supabase test double for the
 * `from(table).delete({ count: 'exact' }).lt('updated_at', importedAt)`
 * call shape. `deleteResult` is what the awaited `.lt(...)` resolves
 * to — `{ data, error, count }` per the real Supabase response.
 */
function makeFakeSupabase(opts: { deleteResult?: { error: unknown; count?: number | null } }): {
  supabase: FakeSupabase
  deleteFactory: ReturnType<typeof vi.fn>
  ltMock: ReturnType<typeof vi.fn>
} {
  const result = opts.deleteResult ?? { error: null, count: 0 }
  const ltMock = vi.fn().mockResolvedValue(result)
  const deleteFactory = vi.fn().mockReturnValue({ lt: ltMock })
  const supabase: FakeSupabase = {
    from: vi.fn(() => ({ delete: deleteFactory })),
  }
  return { supabase, deleteFactory, ltMock }
}

const IMPORTED_AT = '2026-05-02T01:30:00.123Z'

describe('pruneStaleRows', () => {
  it('is a no-op when the batch upserted nothing for this table', async () => {
    const { supabase } = makeFakeSupabase({})
    const result = await pruneStaleRows(supabase, 'cardio_sessions', IMPORTED_AT, false)
    expect(result).toBe(0)
    // The whole point of the empty-payload guard — an import with no
    // rows for a table must not even attempt the DELETE, otherwise a
    // future refactor that drops the early-return would silently wipe
    // every existing row.
    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('issues delete().lt with the exact batch timestamp when upserts happened', async () => {
    const { supabase, deleteFactory, ltMock } = makeFakeSupabase({
      deleteResult: { error: null, count: 0 },
    })
    const result = await pruneStaleRows(supabase, 'cardio_sessions', IMPORTED_AT, true)
    expect(result).toBe(0)
    expect(supabase.from).toHaveBeenCalledWith('cardio_sessions')
    // `count: 'exact'` is required so the response includes the row
    // count — without it the helper can't surface the number to the
    // import script's success log.
    expect(deleteFactory).toHaveBeenCalledWith({ count: 'exact' })
    // Strict less-than against the batch timestamp; just-upserted rows
    // (updated_at == importedAt) are preserved by `<`, only earlier
    // rows are removed.
    expect(ltMock).toHaveBeenCalledWith('updated_at', IMPORTED_AT)
  })

  it('returns the count surfaced by Supabase when rows are pruned', async () => {
    const { supabase } = makeFakeSupabase({
      deleteResult: { error: null, count: 3 },
    })
    const result = await pruneStaleRows(supabase, 'cardio_sessions', IMPORTED_AT, true)
    expect(result).toBe(3)
  })

  it('returns 0 when Supabase reports a null count (no matches)', async () => {
    const { supabase } = makeFakeSupabase({
      deleteResult: { error: null, count: null },
    })
    const result = await pruneStaleRows(supabase, 'cardio_resting_hr', IMPORTED_AT, true)
    expect(result).toBe(0)
  })

  it('throws a descriptive error when the DELETE fails', async () => {
    const { supabase } = makeFakeSupabase({
      deleteResult: { error: { message: 'permission denied' }, count: null },
    })
    await expect(pruneStaleRows(supabase, 'cardio_sessions', IMPORTED_AT, true)).rejects.toThrow(
      /Failed to prune stale rows from cardio_sessions.*permission denied/
    )
  })

  it('REGRESSION (#158): does not depend on PK string equality between source and DB', async () => {
    // The bug being defended against: Postgres normalizes a date-only
    // source value (`"2026-02-08"`) to a full timestamp
    // (`"2026-02-08T00:00:00+00:00"`), so a PK-set-diff prune treated
    // every existing row as an orphan and wiped the table on the first
    // import. The new strategy compares timestamps server-side, so the
    // existence (or content) of any PK column is irrelevant to whether
    // a row gets pruned. This test pins that property by asserting the
    // helper never reads or compares PK columns at all.
    const { supabase, ltMock } = makeFakeSupabase({
      deleteResult: { error: null, count: 0 },
    })
    await pruneStaleRows(supabase, 'cardio_sessions', IMPORTED_AT, true)
    // Verify the prune issued exactly one delete-by-timestamp call,
    // never a select on a PK column. (`makeFakeSupabase` doesn't even
    // wire a `.select()` chain — the test double would throw on access.)
    expect(ltMock).toHaveBeenCalledTimes(1)
    expect(ltMock).toHaveBeenCalledWith('updated_at', IMPORTED_AT)
  })
})

/**
 * Build a Supabase double that records the chained
 * `from(table).delete().eq('session_started_at', X)` and
 * `from(table).insert(rows)` call sequence used by `upsertHrSamples`. The
 * factory tracks every call across both shapes so a test can assert the
 * delete-then-insert ordering and the per-batch insert sizes.
 */
function makeHrSamplesFakeSupabase(): {
  supabase: { from: ReturnType<typeof vi.fn> }
  calls: Array<
    | { kind: 'delete'; table: string; key: string }
    | { kind: 'insert'; table: string; rowCount: number }
  >
} {
  const calls: Array<
    | { kind: 'delete'; table: string; key: string }
    | { kind: 'insert'; table: string; rowCount: number }
  > = []
  const supabase = {
    from: vi.fn((table: string) => ({
      delete: () => ({
        eq: (_col: string, key: string) => {
          calls.push({ kind: 'delete', table, key })
          return Promise.resolve({ error: null })
        },
      }),
      insert: (rows: unknown[]) => {
        calls.push({ kind: 'insert', table, rowCount: rows.length })
        return Promise.resolve({ error: null })
      },
    })),
  }
  return { supabase, calls }
}

const SESSION_TS = '2026-04-15T08:32:18-07:00'

/** Build N samples spaced 5 seconds apart starting at session start. */
function fakeSamples(n: number) {
  const start = new Date('2026-04-15T15:32:18Z').getTime()
  return Array.from({ length: n }, (_, i) => ({
    ts: new Date(start + i * 5000).toISOString(),
    bpm: 130 + (i % 30),
  }))
}

describe('upsertHrSamples', () => {
  it('runs delete then insert for a session with samples', async () => {
    const { supabase, calls } = makeHrSamplesFakeSupabase()
    const samples = fakeSamples(10)
    const total = await upsertHrSamples(supabase, [
      { date: SESSION_TS, activity: 'running', duration_seconds: 1800, hr_samples: samples },
    ])
    expect(total).toBe(10)
    // delete must come before insert; the FK + idempotency contract
    // depends on the prior session's samples being gone before new
    // rows arrive.
    expect(calls).toEqual([
      { kind: 'delete', table: 'cardio_session_hr_samples', key: SESSION_TS },
      { kind: 'insert', table: 'cardio_session_hr_samples', rowCount: 10 },
    ])
  })

  it('chunks inserts into 500-row batches', async () => {
    const { supabase, calls } = makeHrSamplesFakeSupabase()
    const samples = fakeSamples(1250)
    const total = await upsertHrSamples(supabase, [
      { date: SESSION_TS, activity: 'running', duration_seconds: 7200, hr_samples: samples },
    ])
    expect(total).toBe(1250)
    const inserts = calls.filter(c => c.kind === 'insert') as Array<{
      kind: 'insert'
      table: string
      rowCount: number
    }>
    expect(inserts.map(c => c.rowCount)).toEqual([500, 500, 250])
  })

  it('still issues a delete for sessions with no samples (clears stale rows)', async () => {
    const { supabase, calls } = makeHrSamplesFakeSupabase()
    const total = await upsertHrSamples(supabase, [
      { date: SESSION_TS, activity: 'stair', duration_seconds: 1500, hr_samples: null },
    ])
    expect(total).toBe(0)
    expect(calls).toEqual([{ kind: 'delete', table: 'cardio_session_hr_samples', key: SESSION_TS }])
  })

  it('processes each session independently in payload order', async () => {
    const { supabase, calls } = makeHrSamplesFakeSupabase()
    const total = await upsertHrSamples(supabase, [
      { date: SESSION_TS, activity: 'running', duration_seconds: 1800, hr_samples: fakeSamples(3) },
      {
        date: '2026-04-16T09:00:00-07:00',
        activity: 'stair',
        duration_seconds: 1500,
        hr_samples: fakeSamples(2),
      },
    ])
    expect(total).toBe(5)
    expect(calls.map(c => c.kind)).toEqual(['delete', 'insert', 'delete', 'insert'])
  })

  it('throws a descriptive error when the DELETE fails', async () => {
    const supabase = {
      from: vi.fn(() => ({
        delete: () => ({
          eq: () => Promise.resolve({ error: { message: 'permission denied' } }),
        }),
        insert: () => Promise.resolve({ error: null }),
      })),
    }
    await expect(
      upsertHrSamples(supabase, [
        {
          date: SESSION_TS,
          activity: 'running',
          duration_seconds: 1800,
          hr_samples: fakeSamples(1),
        },
      ])
    ).rejects.toThrow(/Failed to clear cardio_session_hr_samples.*permission denied/)
  })

  it('throws a descriptive error when the INSERT fails', async () => {
    const supabase = {
      from: vi.fn(() => ({
        delete: () => ({ eq: () => Promise.resolve({ error: null }) }),
        insert: () => Promise.resolve({ error: { message: 'unique violation' } }),
      })),
    }
    await expect(
      upsertHrSamples(supabase, [
        {
          date: SESSION_TS,
          activity: 'running',
          duration_seconds: 1800,
          hr_samples: fakeSamples(1),
        },
      ])
    ).rejects.toThrow(/Failed to insert cardio_session_hr_samples.*unique violation/)
  })
})

/** One stored `cardio_body_mass_trend` row. */
interface BodyMassRow {
  date: string
  value: number
  source: 'manual' | 'apple_health'
  updated_at: string
}

/** PostgREST's hosted `max_rows`: no response is longer, and nothing says it was cut. */
const SERVER_MAX_ROWS = 1000

/** Before any batch timestamp `upsertCardioData` can stamp. */
const EARLIER = '2026-01-01T00:00:00.000Z'

/** A row an earlier import or weigh-in left behind. */
function stored(date: string, source: BodyMassRow['source'], value = 230): BodyMassRow {
  return { date, value, source, updated_at: EARLIER }
}

/** `count` consecutive `YYYY-MM-DD` keys starting at `first`. */
function consecutiveDays(first: string, count: number): string[] {
  const start = Date.parse(`${first}T00:00:00Z`)
  return Array.from({ length: count }, (_, i) =>
    new Date(start + i * 86_400_000).toISOString().slice(0, 10)
  )
}

/**
 * An in-memory `cardio_body_mass_trend` for a body-mass-only `upsertCardioData`
 * batch. It applies the filters it is given and caps reads the way PostgREST
 * does, so a test asserts on which rows are left rather than on which calls
 * were made. A manual row lost to a wrong filter shows up as a missing row.
 *
 * @param readError When set, every read fails with this message.
 */
function makeBodyMassFakeSupabase(
  seed: BodyMassRow[],
  readError?: string
): {
  supabase: { from: ReturnType<typeof vi.fn> }
  /** The table as it stands, oldest day first. */
  rows: () => BodyMassRow[]
  /** How many prunes reached the table, whether or not they matched a row. */
  prunes: () => number
} {
  let table = [...seed]
  let pruneCount = 0
  const byDate = (x: BodyMassRow, y: BodyMassRow) => (x.date < y.date ? -1 : 1)

  const from = vi.fn((name: string) => {
    // Every other section of the payload is empty, so nothing else is touched.
    if (name !== 'cardio_body_mass_trend') throw new Error(`Unexpected table ${name}`)
    return {
      upsert: (incoming: BodyMassRow[]) => {
        const dates = new Set(incoming.map(row => row.date))
        table = [...table.filter(row => !dates.has(row.date)), ...incoming]
        return Promise.resolve({ error: null })
      },
      select: () => {
        let matched = [...table]
        const query = {
          eq: (column: keyof BodyMassRow, value: unknown) => {
            matched = matched.filter(row => row[column] === value)
            return query
          },
          order: () => {
            matched.sort(byDate)
            return query
          },
          range: (first: number, last: number) => {
            matched = matched.slice(first, last + 1)
            return query
          },
          then: (resolve: (result: unknown) => void) =>
            resolve(
              readError === undefined
                ? { data: matched.slice(0, SERVER_MAX_ROWS), error: null }
                : { data: null, error: { message: readError } }
            ),
        }
        return query
      },
      delete: () => {
        let doomed = [...table]
        const query = {
          lt: (column: keyof BodyMassRow, value: string) => {
            doomed = doomed.filter(row => String(row[column]) < value)
            return query
          },
          eq: (column: keyof BodyMassRow, value: unknown) => {
            doomed = doomed.filter(row => row[column] === value)
            return query
          },
          then: (resolve: (result: unknown) => void) => {
            pruneCount += 1
            table = table.filter(row => !doomed.includes(row))
            resolve({ error: null, count: doomed.length })
          },
        }
        return query
      },
    }
  })
  return { supabase: { from }, rows: () => [...table].sort(byDate), prunes: () => pruneCount }
}

/** Minimal valid CardioData with no sessions/HR/VO2max — body mass only. */
const EMPTY_CARDIO = {
  imported_at: '2026-07-04T00:00:00Z',
  sessions: [],
  resting_hr_trend: [],
  vo2max_trend: [],
}

describe('upsertCardioData body-mass source handling', () => {
  /** Run an import whose only section is body mass. */
  const importBodyMass = (
    supabase: { from: ReturnType<typeof vi.fn> },
    points: Array<{ date: string; value: number }>
  ) => upsertCardioData(supabase, { ...EMPTY_CARDIO, body_mass_trend: points })

  /** `date source value` per row, enough to see an overwrite or a deletion. */
  const summary = (rows: BodyMassRow[]) => rows.map(r => `${r.date} ${r.source} ${r.value}`)

  it('writes the days that have no manual weigh-in, and keeps the manual ones', async () => {
    const { supabase, rows } = makeBodyMassFakeSupabase([stored('2026-06-30', 'manual', 232)])
    const counts = await importBodyMass(supabase, [
      { date: '2026-06-30', value: 240 },
      { date: '2026-07-03', value: 234.4 },
    ])
    expect(summary(rows())).toEqual(['2026-06-30 manual 232', '2026-07-03 apple_health 234.4'])
    expect(counts.body_mass_trend).toBe(1)
  })

  it('writes every body-mass day when none are manual', async () => {
    const { supabase, rows } = makeBodyMassFakeSupabase([])
    await importBodyMass(supabase, [
      { date: '2026-07-02', value: 233 },
      { date: '2026-07-03', value: 234 },
    ])
    expect(summary(rows())).toEqual(['2026-07-02 apple_health 233', '2026-07-03 apple_health 234'])
  })

  it('prunes scale readings gone from the export, but no manual weigh-in', async () => {
    const { supabase, rows } = makeBodyMassFakeSupabase([
      stored('2026-06-01', 'apple_health'), // no longer in the export
      stored('2026-06-02', 'manual'), // never was in it
    ])
    const counts = await importBodyMass(supabase, [{ date: '2026-07-03', value: 234 }])
    expect(summary(rows())).toEqual(['2026-06-02 manual 230', '2026-07-03 apple_health 234'])
    expect(counts.pruned).toBe(1)
  })

  it('still prunes stale scale readings when every payload day is manual (#288)', async () => {
    const { supabase, rows } = makeBodyMassFakeSupabase([
      stored('2026-06-01', 'apple_health'),
      stored('2026-06-02', 'manual', 231),
      stored('2026-06-03', 'manual', 232),
    ])
    const counts = await importBodyMass(supabase, [{ date: '2026-06-03', value: 250 }])
    expect(summary(rows())).toEqual(['2026-06-02 manual 231', '2026-06-03 manual 232'])
    expect(counts.body_mass_trend).toBe(0)
    expect(counts.pruned).toBe(1)
  })

  it.each([
    ['an empty body-mass section', { ...EMPTY_CARDIO, body_mass_trend: [] }],
    ['no body-mass section at all', EMPTY_CARDIO],
  ])('prunes nothing for a payload with %s', async (_label, payload) => {
    const seed = [stored('2026-06-01', 'apple_health'), stored('2026-06-02', 'manual')]
    const { supabase, rows, prunes } = makeBodyMassFakeSupabase(seed)
    const counts = await upsertCardioData(supabase, payload)
    expect(rows()).toEqual(seed)
    expect(prunes()).toBe(0)
    expect(counts.pruned).toBe(0)
  })

  it('sees manual weigh-ins past the 1000-row response cap (#288)', async () => {
    // The newest day sorts last, so it is the first one a capped read drops.
    const days = consecutiveDays('2023-01-01', SERVER_MAX_ROWS + 1)
    const newest = days[days.length - 1]
    const { supabase, rows } = makeBodyMassFakeSupabase(days.map(day => stored(day, 'manual')))
    await importBodyMass(supabase, [{ date: newest, value: 999 }])
    expect(rows()).toHaveLength(days.length)
    expect(rows().every(row => row.source === 'manual' && row.value === 230)).toBe(true)
  })

  it('writes and prunes nothing when the manual lookup fails', async () => {
    const seed = [stored('2026-06-01', 'apple_health'), stored('2026-06-02', 'manual')]
    const { supabase, rows, prunes } = makeBodyMassFakeSupabase(seed, 'timeout')
    await expect(importBodyMass(supabase, [{ date: '2026-06-02', value: 250 }])).rejects.toThrow(
      /Failed to read manual body-mass dates: timeout/
    )
    expect(rows()).toEqual(seed)
    expect(prunes()).toBe(0)
  })
})
