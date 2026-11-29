import 'server-only'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { WrappedYear } from '@/lib/schemas/wrapped'

import { readWrappedYear } from './wrapped-shared'

/**
 * Server-side Wrapped reader (Server Components, route handlers). Reads as
 * whoever is signed in, through the request-scoped client, so the table's
 * owner-only policy is what decides whether a row comes back: the owner sees
 * the year, everyone else gets `null`. Never uses the service role.
 *
 * @throws See {@link readWrappedYear}.
 */
export async function getWrappedYearServer(year: number): Promise<WrappedYear | null> {
  const supabase = await createServerSupabaseClient()
  return readWrappedYear(supabase, year)
}
