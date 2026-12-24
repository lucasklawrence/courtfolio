import { describe, expect, it } from 'vitest'

import type { StrengthSet, WeightRoomWorkout, WorkoutTemplate } from '@/types/weight-room'

import { buildDropSetComparisons, isDropSetSlot } from './drop-set-plan'

const RACK_SLOT = 'slot-rack'
const STEP_IDS = ['step-0', 'step-1', 'step-2', 'step-3']

/** A made-up pull template: one straight curl slot, then a four-rung rack run, twice. */
const TEMPLATE: WorkoutTemplate = {
  id: 'template-pull',
  name: 'Pull Day',
  position: 0,
  slots: [
    {
      id: 'slot-straight',
      position: 0,
      exercise: 'dumbbell-curl',
      target_sets: 3,
      steps: [],
      alternates: [],
    },
    {
      id: RACK_SLOT,
      position: 1,
      exercise: 'dumbbell-curl',
      target_sets: 2,
      notes: 'Rack run',
      steps: [40, 35, 30, 25].map((load, position) => ({
        id: STEP_IDS[position],
        position,
        target_weight_lbs: load,
      })),
      alternates: [],
    },
  ],
}

function workout(
  id: string,
  day: string,
  extra: Partial<WeightRoomWorkout> = {}
): WeightRoomWorkout {
  return {
    id,
    started_at: `${day}T19:00:00Z`,
    ended_at: `${day}T20:00:00Z`,
    template_id: TEMPLATE.id,
    ...extra,
  }
}

let nextId = 0
/** An imported-shape drop: grouped, no slot, usually no rep count. */
function drop(
  workoutId: string,
  group: number,
  weight: number | null,
  extra: Partial<StrengthSet> = {}
): StrengthSet {
  nextId += 1
  return {
    id: `set-${nextId}`,
    logged_at: '2021-03-01T19:00:00Z',
    exercise: 'dumbbell-curl',
    reps: null,
    ...(weight === null ? {} : { weight_lbs: weight }),
    workout_id: workoutId,
    position: nextId,
    set_group: group,
    to_failure: true,
    ...extra,
  }
}

const loads = (comparison: ReturnType<typeof buildDropSetComparisons>[number], run = 0) =>
  comparison.runs[run].passes.map(pass => pass.drops.map(d => d.weightLbs))

describe('isDropSetSlot', () => {
  it('accepts a sequence of the slot’s own movement at stated loads', () => {
    expect(isDropSetSlot(TEMPLATE.slots[1])).toBe(true)
  })

  it('rejects a straight slot, a superset, and a sequence with no loads', () => {
    expect(isDropSetSlot(TEMPLATE.slots[0])).toBe(false)
    expect(
      isDropSetSlot({
        steps: [
          { id: 'a', position: 0, exercise: 'pushups' },
          { id: 'b', position: 1, exercise: 'dips' },
        ],
      })
    ).toBe(false)
    expect(isDropSetSlot({ steps: [{ id: 'a', position: 0, target_reps: 10 }] })).toBe(false)
  })
})

describe('buildDropSetComparisons', () => {
  it('returns nothing for a template with no drop-set slot', () => {
    const plain = { ...TEMPLATE, slots: [TEMPLATE.slots[0]] }
    expect(buildDropSetComparisons(plain, [workout('w1', '2021-03-01')], [])).toEqual([])
  })

  it('reports the plan and each pass as recorded, newest session first', () => {
    const sets = [
      drop('w1', 1, 35),
      drop('w1', 1, 20),
      drop('w2', 1, 30),
      drop('w2', 1, 27.5),
      drop('w2', 1, 22.5),
      drop('w2', 2, 30),
    ]
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01'), workout('w2', '2021-06-01')],
      sets
    )

    expect(comparison).toMatchObject({
      slotId: RACK_SLOT,
      exercise: 'dumbbell-curl',
      notes: 'Rack run',
      planned: [40, 35, 30, 25],
      plannedPasses: 2,
      sessionsWithoutRun: 0,
      totalDrops: 6,
      unloadedDrops: 0,
    })
    expect(comparison.runs.map(run => run.workoutId)).toEqual(['w2', 'w1'])
    expect(loads(comparison, 0)).toEqual([[30, 27.5, 22.5], [30]])
    expect(loads(comparison, 1)).toEqual([[35, 20]])
    expect(comparison.runs[0]).toMatchObject({ topLoad: 30, topLoadGap: -10 })
    expect(comparison.runs[1]).toMatchObject({ topLoad: 35, topLoadGap: -5 })
  })

  it('keeps a drop that recorded no load, and says how many there were', () => {
    const sets = [drop('w1', 1, null), drop('w1', 2, null), drop('w2', 1, 30), drop('w2', 1, null)]
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01'), workout('w2', '2021-06-01')],
      sets
    )

    expect(comparison.totalDrops).toBe(4)
    expect(comparison.unloadedDrops).toBe(3)
    // A session with no loads at all still ran: two passes, nothing to compare.
    expect(comparison.runs[1]).toMatchObject({
      workoutId: 'w1',
      loadedDrops: 0,
      unloadedDrops: 2,
      topLoad: null,
      topLoadGap: null,
    })
    expect(loads(comparison, 1)).toEqual([[null], [null]])
    expect(comparison.runs[0]).toMatchObject({ loadedDrops: 1, unloadedDrops: 1, topLoad: 30 })
  })

  it('never fills in a rep count, and carries one that was recorded', () => {
    const sets = [drop('w1', 1, 35), drop('w1', 1, 30, { reps: 6, to_failure: false })]
    const [comparison] = buildDropSetComparisons(TEMPLATE, [workout('w1', '2021-03-01')], sets)
    expect(comparison.runs[0].passes[0].drops.map(d => d.reps)).toEqual([null, 6])
  })

  it('ignores the straight slot’s sets of the same movement', () => {
    const straight: StrengthSet = {
      id: 'straight-1',
      logged_at: '2021-03-01T19:00:00Z',
      exercise: 'dumbbell-curl',
      reps: 10,
      weight_lbs: 25,
      workout_id: 'w1',
      position: 0,
    }
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01')],
      [straight, drop('w1', 1, 35)]
    )
    expect(comparison.totalDrops).toBe(1)
    expect(loads(comparison)).toEqual([[35]])
  })

  it('counts a session of the template that skipped the rack run', () => {
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01'), workout('w2', '2021-06-01')],
      [drop('w2', 1, 35)]
    )
    expect(comparison.runs).toHaveLength(1)
    expect(comparison.sessionsWithoutRun).toBe(1)
  })

  it('ignores other templates’ sessions and loose sets', () => {
    const other = workout('w-other', '2021-03-02', { template_id: 'template-else' })
    const loose = { ...drop('w1', 1, 35) }
    delete loose.workout_id
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01'), other],
      [drop('w-other', 1, 35), loose]
    )
    expect(comparison.runs).toEqual([])
    expect(comparison.sessionsWithoutRun).toBe(1)
  })

  it('splits app-logged steps into passes where the step order restarts', () => {
    const stepped = (index: number, step: number, weight: number): StrengthSet => ({
      id: `live-${index}`,
      logged_at: `2021-03-01T19:${String(10 + index).padStart(2, '0')}:00Z`,
      exercise: 'dumbbell-curl',
      reps: 8,
      weight_lbs: weight,
      workout_id: 'w1',
      position: index,
      template_slot_id: RACK_SLOT,
      template_slot_step_id: STEP_IDS[step],
    })
    const sets = [
      stepped(0, 0, 40),
      stepped(1, 1, 35),
      stepped(2, 2, 30),
      stepped(3, 3, 25),
      stepped(4, 0, 40),
      stepped(5, 1, 30),
    ]
    const [comparison] = buildDropSetComparisons(TEMPLATE, [workout('w1', '2021-03-01')], sets)
    expect(loads(comparison)).toEqual([
      [40, 35, 30, 25],
      [40, 30],
    ])
    expect(comparison.runs[0]).toMatchObject({ topLoad: 40, topLoadGap: 0 })
  })

  it('splits rows that lost their step where the load goes back up', () => {
    // Saving a template's steps replaces them and nulls the link on old sets.
    const orphan = (index: number, weight: number): StrengthSet => ({
      id: `orphan-${index}`,
      logged_at: `2021-03-01T19:${String(10 + index).padStart(2, '0')}:00Z`,
      exercise: 'dumbbell-curl',
      reps: 8,
      weight_lbs: weight,
      workout_id: 'w1',
      position: index,
      template_slot_id: RACK_SLOT,
    })
    const sets = [35, 30, 25, 20, 35, 30].map((weight, index) => orphan(index, weight))
    const [comparison] = buildDropSetComparisons(TEMPLATE, [workout('w1', '2021-03-01')], sets)
    expect(loads(comparison)).toEqual([
      [35, 30, 25, 20],
      [35, 30],
    ])
  })

  it('does not carry the placeholder count of an old to-failure row', () => {
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01')],
      [drop('w1', 1, 35, { reps: 1, to_failure: true })]
    )
    expect(comparison.runs[0].passes[0].drops[0].reps).toBeNull()
  })

  it('falls back to today’s plan when the frozen slot has no rack', () => {
    const frozen = workout('w1', '2021-03-01', {
      prescription: {
        template_id: TEMPLATE.id,
        name: 'Pull Day',
        slots: [{ id: RACK_SLOT, position: 1, exercise: 'dumbbell-curl', target_sets: 2 }],
      },
    })
    const [comparison] = buildDropSetComparisons(TEMPLATE, [frozen], [drop('w1', 1, 35)])
    expect(comparison.runs[0]).toMatchObject({
      planned: [40, 35, 30, 25],
      isPlanFromSnapshot: false,
      topLoadGap: -5,
    })
  })

  it('measures the gap from the heaviest load, since the first may be unrecorded', () => {
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01')],
      [drop('w1', 1, null), drop('w1', 1, 30), drop('w1', 1, 25)]
    )
    expect(comparison.runs[0]).toMatchObject({ topLoad: 30, topLoadGap: -10 })
  })

  it('names a swapped-in movement and gives no gap for it', () => {
    // The app lets a stepped slot be run with another movement, logged against
    // the same slot and steps.
    const swapped = (index: number, step: number, weight: number): StrengthSet => ({
      id: `swap-${index}`,
      logged_at: `2021-03-01T19:${String(10 + index).padStart(2, '0')}:00Z`,
      exercise: 'cable-curl',
      reps: 10,
      weight_lbs: weight,
      workout_id: 'w1',
      position: index,
      template_slot_id: RACK_SLOT,
      template_slot_step_id: STEP_IDS[step],
    })
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [workout('w1', '2021-03-01'), workout('w2', '2021-06-01')],
      [swapped(0, 0, 60), swapped(1, 1, 50), drop('w2', 1, 35)]
    )
    expect(comparison.runs[1]).toMatchObject({
      workoutId: 'w1',
      substitutedWith: ['cable-curl'],
      topLoad: 60,
      topLoadGap: null,
    })
    expect(comparison.runs[0]).not.toHaveProperty('substitutedWith')
    expect(comparison.runs[0].topLoadGap).toBe(-5)
  })

  it('compares against the session’s frozen plan when it has one', () => {
    const frozen = workout('w1', '2021-03-01', {
      prescription: {
        template_id: TEMPLATE.id,
        name: 'Pull Day',
        slots: [
          {
            id: RACK_SLOT,
            position: 1,
            exercise: 'dumbbell-curl',
            target_sets: 2,
            steps: [35, 30].map((load, position) => ({
              id: STEP_IDS[position],
              position,
              target_weight_lbs: load,
            })),
          },
        ],
      },
    })
    const [comparison] = buildDropSetComparisons(
      TEMPLATE,
      [frozen, workout('w2', '2021-06-01')],
      [drop('w1', 1, 35), drop('w2', 1, 35)]
    )
    expect(comparison.runs[1]).toMatchObject({
      workoutId: 'w1',
      planned: [35, 30],
      isPlanFromSnapshot: true,
      topLoadGap: 0,
    })
    expect(comparison.runs[0]).toMatchObject({
      workoutId: 'w2',
      planned: [40, 35, 30, 25],
      isPlanFromSnapshot: false,
      topLoadGap: -5,
    })
  })

  it('gives unattributed rows to the earlier of two drop-set slots for one movement', () => {
    const twice: WorkoutTemplate = {
      ...TEMPLATE,
      slots: [
        TEMPLATE.slots[1],
        { ...TEMPLATE.slots[1], id: 'slot-rack-2', position: 2, steps: TEMPLATE.slots[1].steps },
      ],
    }
    const [first, second] = buildDropSetComparisons(
      twice,
      [workout('w1', '2021-03-01')],
      [drop('w1', 1, 35)]
    )
    expect(first.totalDrops).toBe(1)
    expect(second.totalDrops).toBe(0)
  })
})
