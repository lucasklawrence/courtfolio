/**
 * Read, check and store a Wrapped numbers file (`wrapped-<year>.json`, from
 * life's `jobs/wrapped_export.py`) in `public.wrapped_years`.
 *
 * Split like the other importers: {@link parseWrappedFile} and
 * {@link planWrappedImport} are pure and tested without a database, and
 * {@link importWrappedYear} carries the plan out against Supabase.
 *
 * The file is checked with the same schema the site reads it with
 * (`lib/schemas/wrapped.ts`), so a file the Wrapped page could not parse is
 * refused here instead of landing in the table. It is then stored verbatim,
 * not as the parsed result, so fields the schema strips are kept for a later
 * schema that reads them.
 *
 * Loaded as ESM from `.mjs` callers. The schema is imported as `.ts`, which
 * Node runs directly: it strips type annotations natively from Node 22.18 /
 * 23.6 on, and `.nvmrc` pins 24.
 */

import { WRAPPED_SCHEMA_VERSION, parseWrappedYear } from '../../lib/schemas/wrapped.ts'

/** The table the importer writes. */
export const WRAPPED_TABLE = 'wrapped_years'

/**
 * One `wrapped_years` row, ready to upsert.
 * @typedef {Object} WrappedRow
 * @property {number} year
 * @property {number} schema_version
 * @property {string} as_of ISO instant.
 * @property {Record<string, unknown>} doc The whole file, verbatim.
 */

/**
 * Parse a numbers file's text and validate it as the site will read it.
 *
 * @param {string} text The file's contents.
 * @returns {WrappedRow} `doc` is the file as written, not the parsed result.
 * @throws Error when the text is not JSON, when its `schema_version` is not
 *   the one `lib/schemas/wrapped.ts` reads, or when any field fails that
 *   schema (the message names the first failing paths).
 */
export function parseWrappedFile(text) {
  let doc
  try {
    doc = JSON.parse(text)
  } catch (err) {
    throw new Error(`Not JSON: ${err.message}`)
  }
  // Said plainly before the schema runs: the schema would only report
  // "invalid literal", which hides that the fix is a new schema version here.
  if (doc?.schema_version !== WRAPPED_SCHEMA_VERSION) {
    throw new Error(
      `schema_version ${doc?.schema_version} is not one this site reads ` +
        `(${WRAPPED_SCHEMA_VERSION}). Add it to lib/schemas/wrapped.ts first.`
    )
  }
  const parsed = parseWrappedYear(doc)
  return { year: parsed.year, schema_version: parsed.schema_version, as_of: parsed.as_of, doc }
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
