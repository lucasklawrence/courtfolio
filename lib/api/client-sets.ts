/**
 * Shared rules for the personal-client set routes
 * (`/api/client/weight-room/sets`). The routes themselves stay thin; what a
 * client may send and which sets it may change is decided here.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

import { SETS_COLUMNS } from '@/lib/data/weight-room-shared'
import type { WeightRoomSetCreate, WeightRoomSetUpdate } from '@/lib/schemas/weight-room'

/** Table the routes read and write. */
export const SETS_TABLE = 'weight_room_sets'

/** A `weight_room_sets` row as the client routes return it, `updated_at` included. */
export type ClientSetRow = Record<string, unknown> & {
  /** The row's UUID primary key. For a set the client created, the id it chose. */
  id: string
  /** Last-change stamp. A client echoes it back, unchanged, to edit or delete. */
  updated_at: string
}

/** UUID shape check, so a malformed id is a 400 rather than a database error. */
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The client-chosen row id on a create. */
export const ClientSetIdSchema = z.string().regex(UUID_REGEX, 'id must be a UUID')

/**
 * Fields of the shared create and update schemas that a client may not send.
 * They place a set inside a workout or a template, and this route only writes
 * loose sets: a workout's sets are entered on the site, in order, against its
 * slots.
 */
const WORKOUT_FIELDS = [
  'workout_id',
  'position',
  'template_slot_id',
  'template_slot_step_id',
  'set_group',
  'to_failure',
] as const

/**
 * Name the first workout-only field a parsed body carries, or `null` when it
 * has none.
 *
 * @param body A body already parsed by the shared create or update schema.
 */
export function workoutFieldIn(body: WeightRoomSetCreate | WeightRoomSetUpdate): string | null {
  const record = body as Record<string, unknown>
  return WORKOUT_FIELDS.find(field => record[field] !== undefined) ?? null
}

/**
 * Whether a set belongs to a workout or a template slot. Such a set is
 * read-only through the client routes: its place in a session is part of the
 * record, and editing or deleting it belongs to the site's workout screens.
 *
 * @param row A `weight_room_sets` row.
 */
export function isWorkoutSet(row: Record<string, unknown>): boolean {
  return row.workout_id != null || row.template_slot_id != null
}

/**
 * A full ISO-8601 timestamp: date, time to at least the second, and an explicit
 * `Z` or numeric offset. Captures the date and time parts for a calendar check.
 */
const INSTANT_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/

/**
 * Parse a timestamp a client sent and return it as a UTC ISO string, or `null`
 * when it is not one this API accepts. Storing one canonical form keeps a
 * retried create comparable with the row it made.
 *
 * Stricter than `Date.parse` on purpose. A timestamp with no offset would be
 * read in the server's time zone, and a date that does not exist
 * (`2026-02-30`) would roll over into the next month; either would store a
 * different instant from the one the client meant, without saying so.
 *
 * @param value An ISO-8601 timestamp with seconds and an offset or `Z`.
 */
export function canonicalInstant(value: string): string | null {
  const match = INSTANT_REGEX.exec(value)
  if (!match) return null
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number)
  if (hour > 23 || minute > 59 || second > 59) return null
  // Reject a day the month does not have, which `Date` would roll forward.
  const calendar = new Date(Date.UTC(year, month - 1, day))
  if (calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) return null
  const time = Date.parse(value)
  return Number.isNaN(time) ? null : new Date(time).toISOString()
}

/**
 * Whether an existing row is the set a create describes, so that sending the
 * same create twice is answered with the row instead of a second set.
 *
 * Compares what a create can say: exercise, reps, the instant it was logged,
 * load and variant. A row that has since joined a workout is never the same.
 *
 * @param row The stored row with the id the create named.
 * @param create The validated create body.
 * @param loggedAt The create's `logged_at`, already canonical.
 */
export function isSameSet(
  row: Record<string, unknown>,
  create: WeightRoomSetCreate,
  loggedAt: string
): boolean {
  if (isWorkoutSet(row)) return false
  const storedInstant = typeof row.logged_at === 'string' ? canonicalInstant(row.logged_at) : null
  return (
    row.exercise === create.exercise &&
    (row.reps ?? null) === create.reps &&
    storedInstant === loggedAt &&
    (row.weight_lbs ?? null) === (create.weight_lbs ?? null) &&
    (row.variant ?? null) === (create.variant ?? null)
  )
}

/**
 * Read one set by id with the columns the client routes return.
 *
 * @param supabase A service-role client.
 * @param id The set's UUID.
 * @returns The row, or `null` when there is none.
 * @throws when the query itself fails.
 */
export async function readSet(supabase: SupabaseClient, id: string): Promise<ClientSetRow | null> {
  const { data, error } = await supabase
    .from(SETS_TABLE)
    .select(SETS_COLUMNS)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(`Failed to read set: ${error.message}`)
  return (data as ClientSetRow | null) ?? null
}
