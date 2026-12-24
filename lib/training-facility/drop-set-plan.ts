/**
 * Plan versus performed for a drop-set slot (#440, #457).
 *
 * A rack run is prescribed as a descending series of loads, 35 / 30 / 25 / 20,
 * stored as the steps of a template slot. What was actually run is stored as
 * one row per drop, the drops of one pass sharing a `set_group`. Nothing put
 * the two side by side, and the gap between them is the interesting part: the
 * plan can read the same for years while the loads actually picked up drift.
 *
 * This lines them up per session and deliberately stops short of scoring.
 * A pass of `30, 15` against a plan of `35, 30, 25, 20` could be "started one
 * rung down and skipped two" or several other things, and the rows can't say
 * which. So it reports the sequences as they were recorded, plus the one
 * comparison that needs no interpretation: the heaviest load picked up against
 * the heaviest load planned.
 *
 * Rep counts are carried only where one was recorded. A drop taken to failure
 * has none, and none is made up for it here.
 */
import type {
  PrescribedSlot,
  StrengthSet,
  TemplateSlot,
  WeightRoomWorkout,
  WorkoutTemplate,
} from '@/types/weight-room'

import { PACIFIC_CLOCK, type DayClock } from './clock'
import { compareInstants } from './workout-sessions'

/** One drop of a pass, as it was recorded. */
export interface PerformedDrop {
  /** {@link StrengthSet.id} of the row. */
  setId: string
  /** Load on one implement in pounds, or `null` when the drop recorded none. */
  weightLbs: number | null
  /** Reps, or `null` when the count was never recorded. Never estimated. */
  reps: number | null
}

/** One pass down the rack: the drops of a single working set, in the order run. */
export interface PerformedPass {
  /** The drops, first to last. Never empty. */
  drops: PerformedDrop[]
}

/** One session's run of a drop-set slot. */
export interface DropSetRun {
  /** {@link WeightRoomWorkout.id} of the session. */
  workoutId: string
  /** Day the session started, `YYYY-MM-DD` in the clock's zone. */
  dayKey: string
  /**
   * The loads planned for this session, first to last. From the session's own
   * frozen prescription when it has one, otherwise from the template as it
   * reads now; see {@link isPlanFromSnapshot}.
   */
  planned: number[]
  /**
   * Whether {@link planned} came from the session's frozen prescription.
   * `false` means it was read from today's template, which is only the plan
   * this session ran under if the template hasn't been edited since.
   */
  isPlanFromSnapshot: boolean
  /**
   * Movements the slot was actually run with, when any row used one other than
   * the slot's own: a swap made on the day. Absent for an ordinary run.
   *
   * Loads on a different movement are not on the planned rack's scale, so a
   * substituted run carries no {@link topLoadGap}.
   */
  substitutedWith?: string[]
  /** The passes run, in order. Never empty. */
  passes: PerformedPass[]
  /** How many drops recorded a load. */
  loadedDrops: number
  /** How many drops recorded no load at all. */
  unloadedDrops: number
  /**
   * Heaviest load picked up in the session, or `null` when no drop recorded
   * one. The heaviest, not the first: the first drop is sometimes the one whose
   * load went unrecorded.
   */
  topLoad: number | null
  /**
   * {@link topLoad} minus the heaviest planned load: negative when nothing as
   * heavy as the plan's top rung was picked up. `null` when either side is
   * unknown, or when the run was substituted.
   */
  topLoadGap: number | null
}

/** A drop-set slot's plan against every session that ran it. */
export interface DropSetComparison {
  /** {@link TemplateSlot.id} of the slot. */
  slotId: string
  /** Catalog slug of the slot's movement. */
  exercise: string
  /** The slot's free-text cue, when it has one. */
  notes?: string
  /** The loads the template prescribes today, first to last. */
  planned: number[]
  /** Passes the template prescribes today. */
  plannedPasses: number
  /** Every session that ran the slot, newest first. */
  runs: DropSetRun[]
  /** Sessions of this template in which the slot was not run at all. */
  sessionsWithoutRun: number
  /** Drops across all runs, loaded or not. */
  totalDrops: number
  /** Drops across all runs that recorded no load. */
  unloadedDrops: number
}

/**
 * Whether a slot is a drop set: a within-set sequence of the slot's own
 * movement at stated loads. A superset's steps name other movements and have no
 * single rack to compare against.
 */
export function isDropSetSlot(slot: Pick<TemplateSlot, 'steps'>): boolean {
  return (
    slot.steps.length > 0 &&
    slot.steps.every(step => step.exercise === undefined) &&
    slot.steps.some(step => step.target_weight_lbs !== undefined)
  )
}

/** A sequence's stated loads, in step order. Steps with no load are left out. */
function plannedLoads(
  steps: readonly { position: number; target_weight_lbs?: number }[] | undefined
): number[] {
  return [...(steps ?? [])]
    .sort((a, b) => a.position - b.position)
    .flatMap(step => (step.target_weight_lbs === undefined ? [] : [step.target_weight_lbs]))
}

/** Session order: `position` where both rows have one, otherwise the instant logged. */
function compareRows(a: StrengthSet, b: StrengthSet): number {
  if (a.position !== undefined && b.position !== undefined && a.position !== b.position) {
    return a.position - b.position
  }
  return compareInstants(a.logged_at, b.logged_at)
}

/**
 * Split one session's rows for a slot into passes.
 *
 * Rows that carry a `set_group` are grouped by it. Rows without one were logged
 * step by step through the app, so a new pass starts whenever the step position
 * stops climbing.
 *
 * A row can lose its step: saving a template's steps replaces them, and the
 * link on every set logged against the old ones is nulled. For such a row the
 * only evidence left is the load, so a new pass starts where the load goes back
 * up, since a drop set only descends. That is an inference, and it is the one
 * place this module makes one. A row with no step and no load joins the pass in
 * progress.
 */
function splitPasses(
  rows: readonly StrengthSet[],
  stepPosition: ReadonlyMap<string, number>
): PerformedPass[] {
  const passes: PerformedPass[] = []
  const byGroup = new Map<number, PerformedPass>()
  let open: PerformedPass | null = null
  let lastPosition = -1
  let lastLoad: number | null = null

  for (const row of [...rows].sort(compareRows)) {
    const drop: PerformedDrop = {
      setId: row.id,
      weightLbs: row.weight_lbs ?? null,
      // A to-failure row from before reps were nullable stored a placeholder 1.
      // It is not a count, so it is not carried as one.
      reps: row.to_failure === true ? null : row.reps,
    }
    if (row.set_group !== undefined) {
      const pass = byGroup.get(row.set_group)
      if (pass) pass.drops.push(drop)
      else {
        const created = { drops: [drop] }
        byGroup.set(row.set_group, created)
        passes.push(created)
      }
      continue
    }
    const position =
      row.template_slot_step_id === undefined
        ? undefined
        : stepPosition.get(row.template_slot_step_id)
    const restarts =
      position !== undefined
        ? position <= lastPosition
        : drop.weightLbs !== null && lastLoad !== null && drop.weightLbs > lastLoad
    if (open === null || restarts) {
      open = { drops: [] }
      passes.push(open)
      lastPosition = -1
    }
    open.drops.push(drop)
    if (position !== undefined) lastPosition = position
    if (drop.weightLbs !== null) lastLoad = drop.weightLbs
  }
  return passes
}

/**
 * Line each drop-set slot of a template up against the sessions that ran it.
 *
 * A row belongs to a slot when it names the slot, or when it names no slot at
 * all but is a grouped set of the slot's movement, which is how an imported
 * rack run is stored. Where a template has two drop-set slots for one movement,
 * unattributed rows go to the earlier slot.
 *
 * @param template The template whose drop-set slots to compare.
 * @param workouts Every session; filtered to this template here.
 * @param sets Every logged set; loose sets are ignored.
 * @param clock Zone each session's day is measured in; defaults to Pacific.
 * @returns One entry per drop-set slot, in slot order. Empty when the template
 *   has none.
 */
export function buildDropSetComparisons(
  template: WorkoutTemplate,
  workouts: readonly WeightRoomWorkout[],
  sets: readonly StrengthSet[],
  clock: DayClock = PACIFIC_CLOCK
): DropSetComparison[] {
  const slots = [...template.slots].filter(isDropSetSlot).sort((a, b) => a.position - b.position)
  if (slots.length === 0) return []

  const sessions = workouts.filter(workout => workout.template_id === template.id)
  const setsByWorkout = new Map<string, StrengthSet[]>()
  for (const set of sets) {
    if (set.workout_id === undefined) continue
    const list = setsByWorkout.get(set.workout_id)
    if (list) list.push(set)
    else setsByWorkout.set(set.workout_id, [set])
  }

  const claimedExercises = new Set<string>()
  return slots.map(slot => {
    // Only the first drop-set slot for a movement takes rows that name no slot.
    const takesUnattributed = !claimedExercises.has(slot.exercise)
    claimedExercises.add(slot.exercise)
    const stepPosition = new Map(slot.steps.map(step => [step.id, step.position]))
    const planned = plannedLoads(slot.steps)

    const runs: DropSetRun[] = []
    let sessionsWithoutRun = 0
    for (const workout of sessions) {
      const dayKey = clock.safeDayKey(workout.started_at)
      if (dayKey === '') continue
      const rows = (setsByWorkout.get(workout.id) ?? []).filter(set =>
        set.template_slot_id !== undefined
          ? set.template_slot_id === slot.id
          : takesUnattributed && set.exercise === slot.exercise && set.set_group !== undefined
      )
      if (rows.length === 0) {
        sessionsWithoutRun += 1
        continue
      }

      const frozen: PrescribedSlot | undefined = workout.prescription?.slots.find(
        prescribed => prescribed.id === slot.id
      )
      // A snapshot taken before steps were captured has the slot and no rack.
      // That is not a plan to compare with, so it falls back to today's.
      const frozenPlan = plannedLoads(frozen?.steps)
      const isPlanFromSnapshot = frozenPlan.length > 0
      const sessionPlan = isPlanFromSnapshot ? frozenPlan : planned
      const passes = splitPasses(rows, stepPosition)
      const loads = passes.flatMap(pass =>
        pass.drops.flatMap(drop => (drop.weightLbs === null ? [] : [drop.weightLbs]))
      )
      const topLoad = loads.length === 0 ? null : Math.max(...loads)
      const others = [...new Set(rows.map(row => row.exercise))].filter(
        exercise => exercise !== slot.exercise
      )
      runs.push({
        workoutId: workout.id,
        dayKey,
        ...(others.length === 0 ? {} : { substitutedWith: others.sort() }),
        planned: sessionPlan,
        isPlanFromSnapshot,
        passes,
        loadedDrops: loads.length,
        unloadedDrops: rows.length - loads.length,
        topLoad,
        topLoadGap:
          topLoad === null || sessionPlan.length === 0 || others.length > 0
            ? null
            : topLoad - Math.max(...sessionPlan),
      })
    }

    runs.sort((a, b) => b.dayKey.localeCompare(a.dayKey) || a.workoutId.localeCompare(b.workoutId))
    return {
      slotId: slot.id,
      exercise: slot.exercise,
      ...(slot.notes === undefined ? {} : { notes: slot.notes }),
      planned,
      plannedPasses: slot.target_sets,
      runs,
      sessionsWithoutRun,
      totalDrops: runs.reduce((n, run) => n + run.loadedDrops + run.unloadedDrops, 0),
      unloadedDrops: runs.reduce((n, run) => n + run.unloadedDrops, 0),
    }
  })
}
