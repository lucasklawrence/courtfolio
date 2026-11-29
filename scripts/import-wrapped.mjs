#!/usr/bin/env node
/**
 * `npm run import-wrapped -- <path/to/wrapped-<year>.json>` — store a Wrapped
 * numbers file from life's `jobs/wrapped_export.py` in `public.wrapped_years`,
 * one row per year.
 *
 * Local and on demand, like the file's own exporter (life ADR 0088): no
 * workflow runs it, and the service-role key it needs lives only in
 * `.env.local`. The rows are owner-only (see the migration), so importing
 * publishes nothing.
 *
 * Behaviour:
 *  - Validates the file with the schema the site reads it with
 *    (`lib/schemas/wrapped.ts`) and refuses one the site could not read.
 *  - Refuses any flag it does not know, so a typo such as `--dryrun` stops
 *    the run instead of being ignored into a real write.
 *  - Upserts on `year`, so importing a fresh export replaces that year.
 *  - Will not replace a row read later than the file (a stale file over final
 *    numbers). `--force` replaces it anyway.
 *  - `--dry-run` checks the file and says what it would do, writing nothing.
 *
 * The log prints chapter statuses only, never a number from the file.
 *
 * Required env (`.env.local`): NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 */

import { readFile } from 'node:fs/promises'

import { createServiceRoleClient, loadEnv } from './lib/cardio-supabase.mjs'
import { chapterStatuses, importWrappedYear, parseWrappedFile } from './lib/wrapped-import.mjs'

const USAGE = 'usage: npm run import-wrapped -- <wrapped-<year>.json> [--dry-run] [--force]'
const FLAGS = new Set(['--dry-run', '--force'])

async function main() {
  const args = process.argv.slice(2)
  const unknown = args.filter(a => a.startsWith('-') && !FLAGS.has(a))
  if (unknown.length) throw new Error(`unknown option ${unknown.join(', ')}\n${USAGE}`)
  const dryRun = args.includes('--dry-run')
  const force = args.includes('--force')
  const paths = args.filter(a => !a.startsWith('-'))
  if (paths.length !== 1) throw new Error(USAGE)

  loadEnv()
  const row = parseWrappedFile(await readFile(paths[0], 'utf8'))
  console.log(`  wrapped ${row.year} (schema v${row.schema_version}), as of ${row.as_of}`)
  for (const { chapter, status } of chapterStatuses(row.doc)) {
    console.log(`    ${chapter.padEnd(9)} ${status}`)
  }

  const supabase = createServiceRoleClient()
  const { action, storedAsOf } = await importWrappedYear(supabase, row, { force, dryRun })
  if (action === 'skip-older') {
    console.warn(
      `! not imported: the stored ${row.year} was read at ${storedAsOf}, later than this file. ` +
        'Pass --force to replace it anyway.'
    )
    process.exitCode = 1
    return
  }
  const verb = action === 'insert' ? 'inserted' : `replaced (was as of ${storedAsOf})`
  console.log(dryRun ? `✓ dry run: would have ${verb}. Nothing written.` : `✓ ${row.year} ${verb}.`)
}

main().catch(err => {
  console.error(err.message ?? err)
  process.exit(1)
})
