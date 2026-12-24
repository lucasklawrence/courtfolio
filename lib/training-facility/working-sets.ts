/**
 * Counting working sets rather than rows (#440, #457).
 *
 * Most rows in the set log are a set each. The exception is a row carrying a
 * `set_group`: the drops of one pass down a rack are several rows describing a
 * single working set. Any tally of "sets" that adds one per row therefore
 * over-counts a rack run by however many drops it had, and a sets-based target
 * is met by one pass instead of three.
 *
 * A group number is only unique within one movement of one session, so the
 * identity of a working set is `(workout_id, exercise, set_group)`. A grouped
 * row logged outside any session has no workout to scope it, so callers that
 * tally across days pass the day as a scope and the same group number on two
 * days stays two sets.
 */
import type { StrengthSet } from '@/types/weight-room'

/** The fields that decide which working set a row belongs to. */
export type WorkingSetRow = Pick<StrengthSet, 'exercise' | 'set_group' | 'workout_id'>

/**
 * A tally that adds each working set once.
 *
 * @returns A function to call per row, in any order. It returns `1` the first
 *   time a working set is seen and `0` for every further row of the same
 *   grouped set, so it drops in wherever a loop used to add `1` per row.
 *   `scope` separates grouped rows that share no session, usually the day key.
 */
export function createWorkingSetTally(): (set: WorkingSetRow, scope?: string) => 0 | 1 {
  const seen = new Set<string>()
  return (set, scope = '') => {
    if (set.set_group === undefined) return 1
    const key = `${scope}|${set.workout_id ?? ''}|${set.exercise}|${set.set_group}`
    if (seen.has(key)) return 0
    seen.add(key)
    return 1
  }
}

/**
 * How many working sets a list of rows describes.
 *
 * @param sets Rows from one session or one day. Rows from several days need
 *   {@link createWorkingSetTally} with a scope instead, so that loose grouped
 *   rows on different days are not merged.
 * @returns Sets actually performed, which is at most `sets.length`.
 */
export function countWorkingSets(sets: readonly WorkingSetRow[]): number {
  const tally = createWorkingSetTally()
  let count = 0
  for (const set of sets) count += tally(set)
  return count
}
