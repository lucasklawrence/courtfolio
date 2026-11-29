/**
 * Read, check and store a Wrapped numbers file (`wrapped-<year>.json`, from
 * life's `jobs/wrapped_export.py`) in `public.wrapped_years` (#528).
 *
 * Split like the other importers: {@link parseWrappedFile} and
 * {@link planWrappedImport} are pure and tested without a database, and
 * {@link importWrappedYear} carries the plan out against Supabase.
 *
 * The file is stored verbatim. This module checks only the envelope (a known
 * `schema_version`, the year, `as_of`, and a status on every chapter), so a
 * file the reader could never parse is refused here instead of landing in the
 * table. The deep, per-field validation is `lib/schemas/wrapped.ts`, run on
 * every read.
 *
 * Loaded as ESM from `.mjs` callers — no TypeScript transpile step.
 *
 * KEEP IN SYNC WITH: `lib/schemas/wrapped.ts` (`WRAPPED_SCHEMA_VERSION`).
 */

import { z } from 'zod'

/** The table the importer writes. */
export const WRAPPED_TABLE = 'wrapped_years'

/** `schema_version`s the reader (`lib/schemas/wrapped.ts`) can parse. */
export const KNOWN_SCHEMA_VERSIONS = [1]

/** Every status a chapter can carry, including a sectioned chapter's `partial`. */
const CHAPTER_STATUSES = ['ok', 'partial', 'pending', 'error']

const EnvelopeSchema = z.object({
  schema_version: z.number().int(),
  year: z.number().int().min(2000).max(2100),
  as_of: z.iso.datetime({ offset: true }),
  chapters: z
    .record(z.string(), z.object({ status: z.enum(CHAPTER_STATUSES) }).loose())
    .refine(c => Object.keys(c).length > 0, 'has no chapters'),
})

/**
 * One `wrapped_years` row, ready to upsert.
 * @typedef {Object} WrappedRow
 * @property {number} year
 * @property {number} schema_version
 * @property {string} as_of ISO instant.
 * @property {Record<string, unknown>} doc The whole file, verbatim.
 */

/**
 * Parse a numbers file's text and check its envelope.
 *
 * @param {string} text The file's contents.
 * @returns {WrappedRow}
 * @throws Error when the text is not JSON, the envelope is malformed, or the
 *   `schema_version` is not one {@link KNOWN_SCHEMA_VERSIONS} lists.
 */
export function parseWrappedFile(text) {
  let doc
  try {
    doc = JSON.parse(text)
  } catch (err) {
    throw new Error(`Not JSON: ${err.message}`)
  }
  const result = EnvelopeSchema.safeParse(doc)
  if (!result.success) {
    const where = result.error.issues
      .slice(0, 5)
      .map(i => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ')
    throw new Error(`Not a Wrapped numbers file: ${where}`)
  }
  const { schema_version, year, as_of } = result.data
  if (!KNOWN_SCHEMA_VERSIONS.includes(schema_version)) {
    throw new Error(
      `schema_version ${schema_version} is not one this site reads ` +
        `(${KNOWN_SCHEMA_VERSIONS.join(', ')}). Add it to lib/schemas/wrapped.ts first.`
    )
  }
  return { year, schema_version, as_of, doc }
}

/**
 * Each chapter's status, for the log. Statuses only: the log never prints a
 * number from the file, which holds weight, spend and places.
 *
 * @param {Record<string, unknown>} doc
 * @returns {Array<{ chapter: string, status: string }>}
 */
export function chapterStatuses(doc) {
  return Object.entries(doc.chapters ?? {})
    .map(([chapter, block]) => ({ chapter, status: String(block?.status) }))
    .sort((a, b) => a.chapter.localeCompare(b.chapter))
}

/**
 * What to do with a file, given the `as_of` already stored for its year.
 *
 * - `insert`: no row for the year yet.
 * - `replace`: the file is as new as or newer than the stored row. Equal
 *   replaces too, so re-importing the same file is a harmless no-op.
 * - `skip-older`: the stored row was read later than this file. Replacing it
 *   would swap final numbers for stale ones, so it takes `force`.
 *
 * @param {string|null} storedAsOf The stored row's `as_of`, or null for none.
 * @param {string} fileAsOf The file's `as_of`.
 * @param {{ force?: boolean }} [opts]
 * @returns {'insert'|'replace'|'skip-older'}
 */
export function planWrappedImport(storedAsOf, fileAsOf, { force = false } = {}) {
  if (storedAsOf == null) return 'insert'
  if (force) return 'replace'
  return Date.parse(fileAsOf) >= Date.parse(storedAsOf) ? 'replace' : 'skip-older'
}

/**
 * Store one file's row, unless a later read of the same year is already there.
 *
 * @param {import('@supabase/supabase-js').SupabaseClient} supabase
 *   Service-role client: the table grants no client role a write.
 * @param {WrappedRow} row
 * @param {{ force?: boolean, dryRun?: boolean }} [opts] `dryRun` plans
 *   against the stored row but writes nothing.
 * @returns {Promise<{ action: 'insert'|'replace'|'skip-older', storedAsOf: string|null }>}
 * @throws Error when Supabase fails the read or the write.
 */
export async function importWrappedYear(supabase, row, { force = false, dryRun = false } = {}) {
  const { data, error } = await supabase
    .from(WRAPPED_TABLE)
    .select('as_of')
    .eq('year', row.year)
    .maybeSingle()
  if (error) throw new Error(`Reading ${WRAPPED_TABLE} failed: ${error.message}`)
  const storedAsOf = data?.as_of ?? null
  const action = planWrappedImport(storedAsOf, row.as_of, { force })
  if (action === 'skip-older' || dryRun) return { action, storedAsOf }

  const { error: writeError } = await supabase
    .from(WRAPPED_TABLE)
    // `imported_at` is set explicitly: its column default fires on insert only,
    // and a replace should say when it happened.
    .upsert({ ...row, imported_at: new Date().toISOString() }, { onConflict: 'year' })
  if (writeError) throw new Error(`Writing ${WRAPPED_TABLE} failed: ${writeError.message}`)
  return { action, storedAsOf }
}
