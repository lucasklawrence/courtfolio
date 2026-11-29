/**
 * Tests for the Wrapped reader (#528) against a fake Supabase client. The
 * fixture holds synthetic values only.
 */
import { describe, expect, it } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'

import { readWrappedYear } from './wrapped-shared'

/** A client whose one `wrapped_years` read answers `response`, recording the year asked for. */
function client(response: { data: unknown; error: { message: string } | null }) {
  const asked: { table?: string; year?: unknown } = {}
  const fake = {
    from(table: string) {
      asked.table = table
      return {
        select: () => ({
          eq: (_col: string, year: unknown) => {
            asked.year = year
            return { maybeSingle: async () => response }
          },
        }),
      }
    },
  }
  return { supabase: fake as never, asked }
}

describe('readWrappedYear', () => {
  it('returns the parsed file for a stored year', async () => {
    const { supabase, asked } = client({ data: { year: 2026, doc: fixture }, error: null })
    const year = await readWrappedYear(supabase, 2026)
    expect(asked).toEqual({ table: 'wrapped_years', year: 2026 })
    expect(year?.chapters.kitchen.status).toBe('pending')
  })

  it('returns null when no row is visible (never imported, or not the owner)', async () => {
    const { supabase } = client({ data: null, error: null })
    expect(await readWrappedYear(supabase, 2026)).toBeNull()
  })

  it('throws when the read fails', async () => {
    const { supabase } = client({ data: null, error: { message: 'boom' } })
    await expect(readWrappedYear(supabase, 2026)).rejects.toThrow(/boom/)
  })

  it('throws when the stored file is not a valid v1 file', async () => {
    const { supabase } = client({ data: { year: 2026, doc: { schema_version: 1 } }, error: null })
    await expect(readWrappedYear(supabase, 2026)).rejects.toThrow(/Not a valid Wrapped/)
  })

  it('throws when the row and the file disagree on the year', async () => {
    const { supabase } = client({ data: { year: 2025, doc: fixture }, error: null })
    await expect(readWrappedYear(supabase, 2025)).rejects.toThrow(/holds the file for 2026/)
  })
})
