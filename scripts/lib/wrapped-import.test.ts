/**
 * Tests for the Wrapped importer: the file check and the replace plan are
 * pure; the write runs against a fake client. All values are synthetic
 * (`__fixtures__/wrapped-2026.json`).
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  chapterStatuses,
  importWrappedYear,
  parseWrappedFile,
  planWrappedImport,
} from './wrapped-import.mjs'

const FIXTURE = readFileSync(path.join(__dirname, '__fixtures__/wrapped-2026.json'), 'utf8')

/**
 * The fixture as freely editable JSON: cases break its shape on purpose, so
 * this is deliberately untyped.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EditableDoc = any

/** The fixture as text, after `change` edits its parsed form. */
function text(change: (d: EditableDoc) => void = () => {}) {
  const d = JSON.parse(FIXTURE)
  change(d)
  return JSON.stringify(d)
}

describe('parseWrappedFile', () => {
  it('returns a row keyed by the file’s own year and as_of, with the file verbatim', () => {
    const row = parseWrappedFile(FIXTURE)
    expect(row).toMatchObject({ year: 2026, schema_version: 1, as_of: '2026-11-08T20:00:00Z' })
    expect(row.doc).toEqual(JSON.parse(FIXTURE))
  })

  it('refuses text that is not JSON', () => {
    expect(() => parseWrappedFile('{nope')).toThrow(/Not JSON/)
  })

  it('refuses a schema_version the site cannot read', () => {
    expect(() => parseWrappedFile(text(d => (d.schema_version = 2)))).toThrow(
      /schema_version 2 is not one this site reads/
    )
  })

  it('refuses a chapter with no status', () => {
    expect(() => parseWrappedFile(text(d => delete d.chapters.coding.status))).toThrow(
      /chapters\.coding/
    )
  })

  it('refuses a file with no chapters', () => {
    expect(() => parseWrappedFile(text(d => (d.chapters = {})))).toThrow(/chapters\./)
  })

  it('refuses a file whose envelope is fine but a chapter does not match the schema', () => {
    // The case an envelope-only check would have stored, breaking every later read.
    const renamed = text(d => {
      d.chapters.shipping.deploys = d.chapters.shipping.production_deploys
      delete d.chapters.shipping.production_deploys
    })
    expect(() => parseWrappedFile(renamed)).toThrow(
      /Not a valid Wrapped v1 file: chapters\.shipping/
    )
  })

  it('refuses a file missing a whole chapter, so it cannot replace a readable year', () => {
    expect(() => parseWrappedFile(text(d => delete d.chapters.trips))).toThrow(/chapters\.trips/)
  })

  it('refuses a file missing its window', () => {
    expect(() => parseWrappedFile(text(d => delete d.window))).toThrow(/window/)
  })

  it('stores the file as written, keeping fields the schema would strip', () => {
    const row = parseWrappedFile(text(d => (d.chapters.shipping.future_field = 7)))
    expect((row.doc as EditableDoc).chapters.shipping.future_field).toBe(7)
  })

  it('refuses an as_of that is not an instant', () => {
    expect(() => parseWrappedFile(text(d => (d.as_of = 'yesterday')))).toThrow(/as_of/)
  })
})

describe('chapterStatuses', () => {
  it('lists every chapter with its status only, by name', () => {
    const statuses = chapterStatuses(JSON.parse(FIXTURE))
    expect(statuses.map(s => s.chapter)).toEqual([
      'ai',
      'coding',
      'events',
      'fitness',
      'kitchen',
      'shipping',
      'spend',
      'trips',
    ])
    expect(statuses.find(s => s.chapter === 'kitchen')?.status).toBe('pending')
    expect(Object.keys(statuses[0])).toEqual(['chapter', 'status'])
  })
})

describe('planWrappedImport', () => {
  const t = (iso: string) => `2026-${iso}T00:00:00Z`

  it('inserts when the year has no row', () => {
    expect(planWrappedImport(null, t('11-08'))).toBe('insert')
  })

  it('replaces a row read earlier than the file', () => {
    expect(planWrappedImport(t('11-01'), t('11-08'))).toBe('replace')
  })

  it('replaces a row read at the same instant (re-importing the same file)', () => {
    expect(planWrappedImport(t('11-08'), t('11-08'))).toBe('replace')
  })

  it('compares instants, not strings, across offsets', () => {
    expect(planWrappedImport('2026-11-08T12:00:00-08:00', '2026-11-08T20:00:00Z')).toBe('replace')
  })

  it('skips a file older than the stored row', () => {
    expect(planWrappedImport(t('12-31'), t('11-08'))).toBe('skip-older')
  })

  it('replaces an older-than-stored file when forced', () => {
    expect(planWrappedImport(t('12-31'), t('11-08'), { force: true })).toBe('replace')
  })
})

/** A client that answers the stored as_of read with `stored`, and records upserts. */
function fakeSupabase(stored: string | null, { readError = null as string | null } = {}) {
  const upserts: Array<{ row: Record<string, unknown>; opts: unknown }> = []
  const client = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: stored ? { as_of: stored } : null,
            error: readError ? { message: readError } : null,
          }),
        }),
      }),
      upsert: async (row: Record<string, unknown>, opts: unknown) => {
        upserts.push({ row, opts })
        return { error: null }
      },
    }),
  }
  return { client: client as never, upserts }
}

describe('importWrappedYear', () => {
  const row = parseWrappedFile(FIXTURE)

  it('inserts a new year, upserting on year', async () => {
    const { client, upserts } = fakeSupabase(null)
    expect(await importWrappedYear(client, row)).toEqual({ action: 'insert', storedAsOf: null })
    expect(upserts).toHaveLength(1)
    expect(upserts[0].opts).toEqual({ onConflict: 'year' })
    expect(upserts[0].row).toMatchObject({ year: 2026, as_of: row.as_of, doc: row.doc })
    expect(upserts[0].row.imported_at).toEqual(expect.any(String))
  })

  it('replaces an older stored row', async () => {
    const { client, upserts } = fakeSupabase('2026-10-01T00:00:00Z')
    expect((await importWrappedYear(client, row)).action).toBe('replace')
    expect(upserts).toHaveLength(1)
  })

  it('writes nothing over a newer stored row', async () => {
    const { client, upserts } = fakeSupabase('2027-01-01T08:00:00Z')
    expect(await importWrappedYear(client, row)).toEqual({
      action: 'skip-older',
      storedAsOf: '2027-01-01T08:00:00Z',
    })
    expect(upserts).toHaveLength(0)
  })

  it('writes nothing on a dry run', async () => {
    const { client, upserts } = fakeSupabase(null)
    expect((await importWrappedYear(client, row, { dryRun: true })).action).toBe('insert')
    expect(upserts).toHaveLength(0)
  })

  it('throws when the stored-row read fails', async () => {
    const { client } = fakeSupabase(null, { readError: 'permission denied' })
    await expect(importWrappedYear(client, row)).rejects.toThrow(/permission denied/)
  })
})
