import type { ExerciseGoal, StrengthSet } from '@/types/weight-room'

import { PACIFIC_CLOCK, type DayClock } from './clock'
import { targetForDay } from './goal-targets'
import { countedReps } from './set-reps'
import { createWorkingSetTally } from './working-sets'

/**
 * Pure helpers for the Weight Room Today View (#80) — date bucketing,
 * per-exercise totals, and ring-percent computation. Lives separate
 * from the React components so the math has unit-test coverage without
 * any DOM mounted, and so {@link computeRingPercent} can be reused by
 * the History View (#81) when it shows "today" alongside the heatmap.
 *
 * Date math runs in **Pacific**, via the shared toolkit in `day-keys.ts`
 * (#319). This module previously bucketed in the *caller's* local zone on the
 * reasoning that "today" should mean the viewer's calendar day — but the log
 * is anchored to where the training happens, and viewer-local left the Today
 * View's streaks able to disagree with the Trophy Room's (already Pacific) for
 * the same day. One anchor also means a trip abroad can't silently re-bucket
 * the history or break a streak.
 */

/**
 * Day key (`YYYY-MM-DD`) for an ISO timestamp string or a Date, in `clock`'s
 * zone — Pacific unless a caller threads another clock through. Strips off the
 * time-of-day so two sets logged at 06:00 and 23:00 of the same day collapse to
 * the same key.
 *
 * Thin alias over {@link DayClock.safeDayKey}, kept because this is the name
 * the Today and Log surfaces import. New code should reach for `clock.ts`
 * directly.
 *
 * @param input ISO 8601 timestamp string from
 *   {@link StrengthSet.logged_at}, or a Date already constructed by
 *   the caller.
 * @param clock Zone the day is measured in; defaults to Pacific (#429).
 * @returns `YYYY-MM-DD`, or `''` when `input` is unparseable (so callers can
 *   use `key === ''` as a skip condition without throwing).
 */
export function toDayKey(input: string | Date, clock: DayClock = PACIFIC_CLOCK): string {
  return clock.safeDayKey(input)
}

/**
 * Filter `sets` down to those logged on a specific day key.
 * Used by the Today View to slice the full sets array (which spans
 * the whole history) down to just today's logs without re-querying.
 *
 * @param sets All logged sets, usually `WeightRoomData.sets`.
 * @param dayKey `YYYY-MM-DD` key as produced by {@link toDayKey}.
 *   Pass an empty string to get an empty array back (defensive — keeps
 *   callers from having to special-case unparseable "now" inputs).
 * @param clock Zone the day is measured in; defaults to Pacific (#429). Must
 *   match the clock `dayKey` was produced with, or nothing matches.
 */
export function filterSetsForDay(
  sets: readonly StrengthSet[],
  dayKey: string,
  clock: DayClock = PACIFIC_CLOCK
): StrengthSet[] {
  if (dayKey === '') return []
  return sets.filter(s => toDayKey(s.logged_at, clock) === dayKey)
}

/**
 * Sum reps across a slice of sets. Trivial helper, but named so call
 * sites read as intent ("today's total") rather than a generic reduce.
 *
 * @param sets Sets to sum — usually one exercise on one day.
 */
export function sumReps(sets: readonly StrengthSet[]): number {
  let total = 0
  for (const s of sets) total += countedReps(s)
  return total
}

/**
 * Per-exercise rep total for a day. Returns a Map keyed by exercise so
 * {@link ActivityRings} and {@link QuickLog} can both pull "what's the
 * current count for pushups?" in O(1) without re-filtering the array.
 *
 * @param setsForDay Output of {@link filterSetsForDay}.
 */
export function totalsByExercise(setsForDay: readonly StrengthSet[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const s of setsForDay) {
    totals.set(s.exercise, (totals.get(s.exercise) ?? 0) + countedReps(s))
  }
  return totals
}

/**
 * One variant's slice of an exercise's volume (#254) — how much of the
 * total came from sets tagged with this grip / width / tempo. Feeds the
 * History View's per-exercise variant breakdown.
 */
export interface VariantSlice {
  /**
   * The variant label as stored (already lowercased on write), or
   * `null` for the "unspecified" bucket (sets logged without a variant).
   */
  variant: string | null
  /** Total reps across every set in this slice. */
  reps: number
  /** Number of logged sets in this slice. */
  sets: number
  /**
   * Fraction of the exercise's total reps this slice represents, in
   * `[0, 1]`. Shares across an exercise's slices sum to 1 (barring float
   * rounding); `0` when the exercise logged no reps.
   */
  share: number
}

/**
 * Break a slice of sets down by variant (#254) — per-variant rep and
 * set counts plus each variant's share of total reps. Sets logged
 * without a variant collapse into a single `null` "unspecified" slice.
 *
 * This is a *view* of the same sets that roll up into the exercise's
 * daily ring: summing `reps` across the returned slices equals the
 * input's rep total, so the breakdown can never disagree with the ring.
 * Callers pre-filter to one exercise (and usually one window) so the
 * shares are meaningful — mixing exercises would compute shares against
 * a cross-exercise total.
 *
 * @param sets Sets to break down, already filtered to one exercise.
 * @returns Slices sorted by reps descending; ties broken by variant
 *   name with the `null` unspecified bucket sorted last. Empty when
 *   `sets` is empty.
 */
export function variantBreakdown(sets: readonly StrengthSet[]): VariantSlice[] {
  const buckets = new Map<string | null, { reps: number; sets: number }>()
  let totalReps = 0
  // Working sets, not rows. Scoped by the Pacific day so grouped rows that
  // belong to no session stay separate from one day to the next.
  const tally = createWorkingSetTally()
  for (const s of sets) {
    const key = s.variant ?? null
    const bucket = buckets.get(key) ?? { reps: 0, sets: 0 }
    bucket.reps += countedReps(s)
    bucket.sets += tally(s, PACIFIC_CLOCK.safeDayKey(s.logged_at))
    buckets.set(key, bucket)
    totalReps += countedReps(s)
  }

  const slices: VariantSlice[] = []
  for (const [variant, { reps, sets: setCount }] of buckets) {
    slices.push({
      variant,
      reps,
      sets: setCount,
      share: totalReps > 0 ? reps / totalReps : 0,
    })
  }

  slices.sort((a, b) => {
    if (b.reps !== a.reps) return b.reps - a.reps
    // Unspecified sorts after any named variant on a rep tie so the
    // breakdown reads "wide, close, …, unspecified".
    if (a.variant === null) return 1
    if (b.variant === null) return -1
    return a.variant.localeCompare(b.variant)
  })
  return slices
}

/**
 * Fraction of the day's target that a day's reps cover. Returned
 * unclamped — callers that animate a ring usually `Math.min(1, …)` the
 * stroke offset, but the center-text "75 / 100" surface keeps the raw
 * value so a 110-rep day reads as "110 / 100" not "100 / 100".
 *
 * Returns `0` when the resolved target is non-positive (defensive
 * against a future settings UI accepting 0 — the schema currently
 * enforces `> 0`, but the helper shouldn't `Infinity` if that changes).
 *
 * @param totalReps Total reps logged for the exercise on the day in
 *   question, usually sourced from {@link totalsByExercise}.
 * @param goal The exercise's configured goal.
 * @param dayKey Optional `YYYY-MM-DD` key for the day being scored. When
 *   supplied, the denominator is the target that was in effect that day
 *   (#362) rather than the goal's current one — so rendering a past day
 *   shows the ring as it was actually earned. Omitted keeps the current
 *   target, which is what the Today View wants.
 */
export function computeRingPercent(totalReps: number, goal: ExerciseGoal, dayKey?: string): number {
  const target = dayKey === undefined ? goal.daily_target : targetForDay(goal, dayKey)
  if (target <= 0) return 0
  return totalReps / target
}

/**
 * ISO timestamp for **noon Pacific** of a `YYYY-MM-DD` day key. Used when
 * backdating a QuickLog set (#202): stamping the set at the middle of
 * the day keeps it inside the intended calendar day instead of straddling a
 * midnight boundary the way a 00:00 stamp would.
 *
 * Pacific noon rather than local noon (#319) so the write round-trips through
 * the read path: the set is bucketed back out with {@link toDayKey},
 * which is now Pacific. Stamping local noon from a non-Pacific browser could
 * land the set on the adjacent Pacific day — a backdated set appearing on the
 * wrong square.
 *
 * @param dayKey `YYYY-MM-DD` key as produced by {@link toDayKey}
 *   or an `<input type="date">` value.
 * @param clock Zone noon is measured in; defaults to Pacific (#429).
 * @returns ISO 8601 UTC timestamp of the day's noon, or `''` when `dayKey`
 *   isn't a valid day key (so callers can fall back to the server-side `now()`
 *   default instead of throwing).
 */
export function localNoonIsoForDay(dayKey: string, clock: DayClock = PACIFIC_CLOCK): string {
  return clock.toNoonIso(dayKey)
}

/**
 * Human-readable label for a `YYYY-MM-DD` day key — e.g. `"Mon, May 25"`
 * in the caller's locale. Used by the Log view's day-picker indicator
 * and SetList heading when viewing a backfill day (#202). Year is
 * omitted: the date input next to the label already shows it, and
 * backfills more than a few days old are rare.
 *
 * @param dayKey `YYYY-MM-DD` key as produced by {@link toDayKey}.
 * @param clock Zone the label names the day in; defaults to Pacific (#429).
 * @returns Locale-formatted weekday + date, or `''` when `dayKey` is
 *   unparseable.
 */
export function formatDayLabel(dayKey: string, clock: DayClock = PACIFIC_CLOCK): string {
  return clock.format(dayKey, { weekday: 'short', month: 'short', day: 'numeric' })
}
