import type { SupabaseClient } from '@supabase/supabase-js'

import { parseWrappedYear, type WrappedYear } from '@/lib/schemas/wrapped'

/**
 * Read one year's Wrapped numbers file from `public.wrapped_years` (#528) and
 * validate it with {@link parseWrappedYear}.
 *
 * The table is owner-only under RLS, so with any client but the signed-in
 * owner's (or the service role) this returns `null` exactly as it does for a
 * year never imported. Callers that need to tell those apart check the session
 * first, which the Wrapped page does by requiring the admin login.
 *
 * Isomorphic: takes the client, so the server wrapper and tests share it.
 *
 * @returns The parsed file, or `null` when no row is visible for `year`.
 * @throws Error when the read fails, when the stored file is not a valid v1
 *   file, or when the row's `year` and the file's own `year` disagree.
 */
export async function readWrappedYear(
  supabase: SupabaseClient,
  year: number
): Promise<WrappedYear | null> {
  const { data, error } = await supabase
    .from('wrapped_years')
    .select('year, doc')
    .eq('year', year)
    .maybeSingle()
  if (error) throw new Error(`Reading wrapped_years ${year} failed: ${error.message}`)
  if (!data) return null
  const parsed = parseWrappedYear(data.doc)
  if (parsed.year !== data.year) {
    throw new Error(`wrapped_years row ${data.year} holds the file for ${parsed.year}`)
  }
  return parsed
}
