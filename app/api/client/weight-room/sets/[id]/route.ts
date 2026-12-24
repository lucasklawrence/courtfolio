/**
 * Token-authorised item endpoints for a personal client: correct or delete one
 * loose Weight Room set. Sibling of the collection route; same bearer-token
 * gate, sets only.
 *
 * Both calls name the version of the set they were made against
 * (`expected_updated_at`), so a change made on the site in the meantime is
 * never overwritten or deleted unseen.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { ZodError } from 'zod'

import {
  SETS_TABLE,
  UUID_REGEX,
  canonicalInstant,
  isWorkoutSet,
  readSet,
  workoutFieldIn,
} from '@/lib/api/client-sets'
import { requireClientToken } from '@/lib/api/client-token'
import { SETS_COLUMNS } from '@/lib/data/weight-room-shared'
import { WeightRoomSetUpdateSchema } from '@/lib/schemas/weight-room'
import { createAdminSupabaseClient } from '@/lib/supabase/admin'
import { withTelemetry } from '@/lib/telemetry/with-telemetry'

interface Context {
  params: Promise<{ id: string }>
}

/** 403 for a set that belongs to a workout or template slot. */
function workoutSetResponse(): NextResponse {
  return NextResponse.json(
    {
      error: 'This set belongs to a workout and can only be changed on the site.',
      code: 'workout_set',
    },
    { status: 403 }
  )
}

/**
 * Explain why a guarded write matched no row: the set is gone (404), belongs
 * to a workout (403), or has changed since the client read it (409 `stale`,
 * with the current row so the client can show both versions).
 */
async function explainMiss(
  supabase: ReturnType<typeof createAdminSupabaseClient>,
  id: string
): Promise<NextResponse> {
  const current = await readSet(supabase, id)
  if (!current) {
    return NextResponse.json(
      { error: `No set for id '${id}'.`, code: 'not_found' },
      { status: 404 }
    )
  }
  if (isWorkoutSet(current)) return workoutSetResponse()
  return NextResponse.json(
    { error: 'The set has changed since it was read.', code: 'stale', current },
    { status: 409 }
  )
}

/**
 * Correct one loose set.
 *
 * Body: `{ expected_updated_at, ...changes }`. `expected_updated_at` is the
 * `updated_at` the client last read for this set, sent back unchanged. The
 * changes are validated by {@link WeightRoomSetUpdateSchema}, the schema the
 * site's own edits use; of its fields this route accepts `exercise`, `reps`,
 * `logged_at`, `weight_lbs` and `variant`. As on the site, recording a count
 * clears `to_failure`.
 *
 * The update only applies while the row still carries `expected_updated_at`,
 * checked by the database in the same statement, so a newer change made
 * elsewhere is never overwritten.
 *
 * Status codes:
 * - 200 — updated (the row, with its new `updated_at`)
 * - 400 — malformed id, invalid JSON, failed validation, or a workout field
 * - 401 — no valid bearer token
 * - 403 — `workout_set`: the set belongs to a workout or template slot
 * - 404 — no set for `id`
 * - 409 — `stale` (changed since read; `current` is the row now) or
 *   `unknown_exercise`
 * - 503 — this deployment holds no write credentials
 * - 500 — unexpected Supabase error
 *
 * @param request Incoming JSON request.
 * @param ctx Route context; `ctx.params.id` is the set's UUID.
 */
async function handlePATCH(request: NextRequest, ctx: Context): Promise<NextResponse> {
  const auth = requireClientToken(request)
  if (!auth.ok) return auth.response

  const { id } = await ctx.params
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'id must be a UUID.', code: 'invalid' }, { status: 400 })
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Body must be valid JSON.', code: 'invalid' },
      { status: 400 }
    )
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ error: 'Body must be an object.', code: 'invalid' }, { status: 400 })
  }

  const { expected_updated_at: expected, ...rest } = payload as Record<string, unknown>
  if (typeof expected !== 'string' || canonicalInstant(expected) === null) {
    return NextResponse.json(
      { error: 'expected_updated_at is required and must be a timestamp.', code: 'invalid' },
      { status: 400 }
    )
  }

  let patch
  try {
    patch = WeightRoomSetUpdateSchema.parse(rest)
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed.', code: 'invalid', issues: err.flatten() },
        { status: 400 }
      )
    }
    throw err
  }
  const refused = workoutFieldIn(patch)
  if (refused) {
    return NextResponse.json(
      { error: `${refused} cannot be set through this route.`, code: 'invalid' },
      { status: 400 }
    )
  }

  const changes: Record<string, unknown> = { updated_at: new Date().toISOString() }
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) changes[key] = value
  }
  if (typeof patch.logged_at === 'string') {
    const loggedAt = canonicalInstant(patch.logged_at)
    if (!loggedAt) {
      return NextResponse.json(
        { error: 'logged_at must be an ISO-8601 timestamp.', code: 'invalid' },
        { status: 400 }
      )
    }
    changes.logged_at = loggedAt
  }
  // A recorded count and "to failure" cannot both stand; same rule as the site.
  if (typeof patch.reps === 'number') changes.to_failure = false

  const supabase = createAdminSupabaseClient()
  try {
    const { data, error } = await supabase
      .from(SETS_TABLE)
      .update(changes)
      .eq('id', id)
      .eq('updated_at', expected)
      .is('workout_id', null)
      .is('template_slot_id', null)
      .select(SETS_COLUMNS)
      .maybeSingle()

    if (error) {
      if (error.code === '23503') {
        return NextResponse.json(
          { error: 'That exercise is not in the movement catalog.', code: 'unknown_exercise' },
          { status: 409 }
        )
      }
      return NextResponse.json(
        { error: `Failed to update set: ${error.message}`, code: 'server' },
        { status: 500 }
      )
    }
    if (!data) return await explainMiss(supabase, id)
    return NextResponse.json(data, { status: 200 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update set.', code: 'server' },
      { status: 500 }
    )
  }
}

/**
 * Delete one loose set.
 *
 * Query: `expected_updated_at`, the `updated_at` the client last read for this
 * set. The delete only applies while the row still carries it, so a set
 * corrected on the site after the client read it is kept and reported.
 *
 * A retry of a delete that already happened answers 404, which a client can
 * treat as done.
 *
 * Status codes:
 * - 200 — deleted (the removed row)
 * - 400 — malformed id or `expected_updated_at`
 * - 401 — no valid bearer token
 * - 403 — `workout_set`: the set belongs to a workout or template slot
 * - 404 — no set for `id`
 * - 409 — `stale`: changed since read; `current` is the row now
 * - 503 — this deployment holds no write credentials
 * - 500 — unexpected Supabase error
 *
 * @param request Incoming request; reads `expected_updated_at` from the query.
 * @param ctx Route context; `ctx.params.id` is the set's UUID.
 */
async function handleDELETE(request: NextRequest, ctx: Context): Promise<NextResponse> {
  const auth = requireClientToken(request)
  if (!auth.ok) return auth.response

  const { id } = await ctx.params
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'id must be a UUID.', code: 'invalid' }, { status: 400 })
  }
  const expected = new URL(request.url).searchParams.get('expected_updated_at') ?? ''
  if (canonicalInstant(expected) === null) {
    return NextResponse.json(
      { error: 'expected_updated_at is required and must be a timestamp.', code: 'invalid' },
      { status: 400 }
    )
  }

  const supabase = createAdminSupabaseClient()
  try {
    const { data, error } = await supabase
      .from(SETS_TABLE)
      .delete()
      .eq('id', id)
      .eq('updated_at', expected)
      .is('workout_id', null)
      .is('template_slot_id', null)
      .select(SETS_COLUMNS)
      .maybeSingle()

    if (error) {
      return NextResponse.json(
        { error: `Failed to delete set: ${error.message}`, code: 'server' },
        { status: 500 }
      )
    }
    if (!data) return await explainMiss(supabase, id)
    return NextResponse.json(data, { status: 200 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete set.', code: 'server' },
      { status: 500 }
    )
  }
}

/** `handlePATCH` wrapped with one-event-per-request telemetry. */
export const PATCH = withTelemetry('PATCH /api/client/weight-room/sets/[id]', handlePATCH)

/** `handleDELETE` wrapped with one-event-per-request telemetry. */
export const DELETE = withTelemetry('DELETE /api/client/weight-room/sets/[id]', handleDELETE)
