/**
 * Token-authorised set endpoints for a personal client: read a date range of
 * Weight Room sets with the exercise roster, and create one loose set.
 *
 * Separate from `/api/admin/weight-room/*`, which the site's own pages use
 * with the browser admin session. This route reads no cookie. It is opened by
 * a bearer token from a server env var (see {@link requireClientToken}) and
 * can touch sets only.
 *
 * Pair with `[id]/route.ts` for PATCH and DELETE.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { ZodError } from 'zod'

import {
  ClientSetIdSchema,
  SETS_TABLE,
  canonicalInstant,
  isSameSet,
  readSet,
  workoutFieldIn,
} from '@/lib/api/client-sets'
import { requireClientToken } from '@/lib/api/client-token'
import { fetchAllRows } from '@/lib/data/paged-read'
import { SETS_COLUMNS } from '@/lib/data/weight-room-shared'
import { WeightRoomSetCreateSchema } from '@/lib/schemas/weight-room'
import { createAdminSupabaseClient } from '@/lib/supabase/admin'
import { emitMetric } from '@/lib/telemetry/client'
import { withTelemetry } from '@/lib/telemetry/with-telemetry'

/** Longest range one read may ask for, in days. */
const MAX_RANGE_DAYS = 400

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Read every set logged in `[from, to)` and the exercise roster.
 *
 * Query: `from` and `to`, ISO-8601 timestamps with an offset or `Z`; `to` is
 * exclusive and the range may span at most {@link MAX_RANGE_DAYS} days. The
 * caller picks the instants, so it decides where its days begin and end.
 *
 * Response: `{ sets, exercises, server_time }`. `sets` are whole rows, oldest
 * first, including sets that belong to a workout (those carry `workout_id` or
 * `template_slot_id` and are read-only here). `exercises` lists every roster
 * entry as `{ slug, display_name, archived }`. A set missing from a range it
 * used to be in has been deleted.
 *
 * Status codes:
 * - 200 — the range
 * - 400 — `from` / `to` missing, not timestamps, out of order, or too far apart
 * - 401 — no valid bearer token
 * - 503 — this deployment holds no write credentials
 * - 500 — unexpected Supabase error
 *
 * @param request Incoming request; reads `from` and `to` from the query string.
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  const auth = requireClientToken(request)
  if (!auth.ok) return auth.response

  const params = new URL(request.url).searchParams
  const from = canonicalInstant(params.get('from') ?? '')
  const to = canonicalInstant(params.get('to') ?? '')
  if (!from || !to) {
    return NextResponse.json(
      { error: 'from and to must be ISO-8601 timestamps.', code: 'invalid' },
      { status: 400 }
    )
  }
  const span = Date.parse(to) - Date.parse(from)
  if (span <= 0 || span > MAX_RANGE_DAYS * DAY_MS) {
    return NextResponse.json(
      {
        error: `to must be after from, and at most ${MAX_RANGE_DAYS} days later.`,
        code: 'invalid',
      },
      { status: 400 }
    )
  }

  const supabase = createAdminSupabaseClient()
  let sets
  try {
    sets = await fetchAllRows(
      () =>
        supabase
          .from(SETS_TABLE)
          .select(SETS_COLUMNS)
          .gte('logged_at', from)
          .lt('logged_at', to)
          .order('logged_at', { ascending: true })
          .order('updated_at', { ascending: true })
          .order('id', { ascending: true }),
      'weight room sets'
    )
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load sets.', code: 'server' },
      { status: 500 }
    )
  }

  const roster = await supabase
    .from('weight_room_exercises')
    .select('slug, display_name, archived')
    .order('slug', { ascending: true })
  if (roster.error) {
    return NextResponse.json(
      { error: `Failed to load exercises: ${roster.error.message}`, code: 'server' },
      { status: 500 }
    )
  }

  return NextResponse.json(
    { sets, exercises: roster.data ?? [], server_time: new Date().toISOString() },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}

/**
 * Create one loose set under an id the client chose.
 *
 * Body: `{ id, exercise, reps, logged_at, variant?, weight_lbs? }`. `id` is a
 * UUID the client generates once and reuses on every retry. The remaining
 * fields are validated by {@link WeightRoomSetCreateSchema}, the same schema
 * the site's own writes use, so the roster check, variant normalisation and
 * load rules are identical. `logged_at` is required here: the client knows
 * when the set happened, and a retry must not restamp it. The fields that
 * place a set in a workout are refused.
 *
 * Because the id is the row's primary key, a create that is sent again cannot
 * make a second set:
 * - the same id with the same content answers 200 with the existing row;
 * - the same id with different content answers 409 `id_conflict` and the
 *   current row, and changes nothing.
 *
 * Status codes:
 * - 201 — created (the row)
 * - 200 — already created by an earlier attempt (the row)
 * - 400 — invalid JSON, failed validation, or a workout field was sent
 * - 401 — no valid bearer token
 * - 409 — `unknown_exercise` (not in the roster) or `id_conflict`
 * - 503 — this deployment holds no write credentials
 * - 500 — unexpected Supabase error
 *
 * @param request Incoming JSON request.
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const auth = requireClientToken(request)
  if (!auth.ok) return auth.response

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

  const { id: rawId, ...rest } = payload as Record<string, unknown>
  let id
  let entry
  try {
    id = ClientSetIdSchema.parse(rawId).toLowerCase()
    entry = WeightRoomSetCreateSchema.parse(rest)
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed.', code: 'invalid', issues: err.flatten() },
        { status: 400 }
      )
    }
    throw err
  }

  const refused = workoutFieldIn(entry)
  if (refused) {
    return NextResponse.json(
      { error: `${refused} cannot be set through this route.`, code: 'invalid' },
      { status: 400 }
    )
  }
  const loggedAt = entry.logged_at ? canonicalInstant(entry.logged_at) : null
  if (!loggedAt) {
    return NextResponse.json(
      { error: 'logged_at is required and must be an ISO-8601 timestamp.', code: 'invalid' },
      { status: 400 }
    )
  }

  const supabase = createAdminSupabaseClient()
  const { data, error } = await supabase
    .from(SETS_TABLE)
    .insert({
      id,
      exercise: entry.exercise,
      reps: entry.reps,
      logged_at: loggedAt,
      ...(entry.variant != null ? { variant: entry.variant } : {}),
      ...(entry.weight_lbs != null ? { weight_lbs: entry.weight_lbs } : {}),
    })
    .select(SETS_COLUMNS)
    .single()

  if (error) {
    if (error.code === '23505') {
      // The id is taken. Either this is the answer to an earlier attempt that
      // was lost on the way back, or the id now means something else.
      let existing
      try {
        existing = await readSet(supabase, id)
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Failed to read set.', code: 'server' },
          { status: 500 }
        )
      }
      if (existing && isSameSet(existing, entry, loggedAt)) {
        return NextResponse.json(existing, { status: 200 })
      }
      return NextResponse.json(
        {
          error: 'A different set already has this id.',
          code: 'id_conflict',
          current: existing,
        },
        { status: 409 }
      )
    }
    if (error.code === '23503') {
      return NextResponse.json(
        {
          error: `Exercise '${entry.exercise}' is not in the movement catalog.`,
          code: 'unknown_exercise',
        },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { error: `Failed to insert set: ${error.message}`, code: 'server' },
      { status: 500 }
    )
  }

  // Same sample the site's own quick-log emits, so a set counts once on the
  // dashboards whichever way it arrived.
  emitMetric('weight_room_set_logged', entry.reps ?? 0, {
    unit: 'reps',
    attributes:
      entry.reps === null
        ? { exercise: entry.exercise, reps_recorded: false }
        : { exercise: entry.exercise },
  })

  return NextResponse.json(data, { status: 201 })
}

/** `handleGET` wrapped with one-event-per-request telemetry. */
export const GET = withTelemetry('GET /api/client/weight-room/sets', handleGET)

/** `handlePOST` wrapped with one-event-per-request telemetry. */
export const POST = withTelemetry('POST /api/client/weight-room/sets', handlePOST)
