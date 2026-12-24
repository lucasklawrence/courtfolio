import { describe, expect, it } from 'vitest'

import type { MonthlyFocus, StrengthSet } from '@/types/weight-room'

import { dailyVolumeByExercise } from './focus-scoring'
import { buildLogEras } from './log-eras'
import { computeFocusAdherence, summarizeFocusCampaigns } from './monthly-focus'
import { variantBreakdown } from './strength-today'
import { countWorkingSets, createWorkingSetTally } from './working-sets'

let nextId = 0
/** One made-up curl row at midday Pacific on `day`. */
function row(day: string, extra: Partial<StrengthSet> = {}): StrengthSet {
  nextId += 1
  return {
    id: `set-${nextId}`,
    logged_at: `${day}T19:00:00Z`,
    exercise: 'dumbbell-curl',
    reps: 10,
    ...extra,
  }
}
/** One drop of a pass: grouped, to failure, no count. */
const drop = (day: string, group: number, extra: Partial<StrengthSet> = {}): StrengthSet =>
  row(day, { reps: null, to_failure: true, workout_id: `w-${day}`, set_group: group, ...extra })

/** Two passes down the rack on one day: three drops, then two. */
const rackRun = (day: string): StrengthSet[] => [
  drop(day, 1),
  drop(day, 1),
  drop(day, 1),
  drop(day, 2),
  drop(day, 2),
]

describe('createWorkingSetTally', () => {
  it('counts an ungrouped row every time', () => {
    const tally = createWorkingSetTally()
    expect([row('2021-03-01'), row('2021-03-01')].map(s => tally(s))).toEqual([1, 1])
  })

  it('counts the rows of one grouped set once, in any order', () => {
    const tally = createWorkingSetTally()
    const [a, b, c, d, e] = rackRun('2021-03-01')
    expect([a, d, b, e, c].map(s => tally(s))).toEqual([1, 1, 0, 0, 0])
  })

  it('keeps the same group number apart across sessions and movements', () => {
    const tally = createWorkingSetTally()
    const rows = [
      drop('2021-03-01', 1),
      drop('2021-03-08', 1),
      drop('2021-03-01', 1, { exercise: 'hammer-curl' }),
    ]
    expect(rows.map(s => tally(s))).toEqual([1, 1, 1])
  })

  it('separates grouped rows with no session by the scope it is given', () => {
    const loose = (day: string): StrengthSet => {
      const set = drop(day, 0)
      delete set.workout_id
      return set
    }
    const tally = createWorkingSetTally()
    expect(tally(loose('2021-03-01'), '2021-03-01')).toBe(1)
    expect(tally(loose('2021-03-01'), '2021-03-01')).toBe(0)
    expect(tally(loose('2021-03-02'), '2021-03-02')).toBe(1)
  })

  it('treats group 0 as a group', () => {
    expect(countWorkingSets([drop('2021-03-01', 0), drop('2021-03-01', 0)])).toBe(1)
  })
})

describe('countWorkingSets', () => {
  it('collapses each pass and counts ordinary sets as they are', () => {
    expect(countWorkingSets([...rackRun('2021-03-01'), row('2021-03-01')])).toBe(3)
    expect(countWorkingSets([])).toBe(0)
  })
})

describe('aggregates count working sets, not drops (#457)', () => {
  const FOCUS: MonthlyFocus = {
    id: 'focus-1',
    exercise: 'dumbbell-curl',
    daily_target: 3,
    target_kind: 'sets',
    color: '#EA580C',
    category: 'upper',
    start_date: '2021-03-01',
    end_date: '2021-03-02',
  }
  const NOW = new Date('2021-03-02T20:00:00Z')

  it('a sets-based focus is not met by one pass of three drops', () => {
    const onePass = [drop('2021-03-01', 1), drop('2021-03-01', 1), drop('2021-03-01', 1)]
    expect(computeFocusAdherence(FOCUS, onePass, NOW).daysHit).toBe(0)
  })

  it('a sets-based focus is met by three working sets', () => {
    const sets = [...rackRun('2021-03-01'), row('2021-03-01')]
    expect(computeFocusAdherence(FOCUS, sets, NOW).daysHit).toBe(1)
  })

  it('the campaign summary scores a sets focus in working sets, like the streak', () => {
    const onePass = [drop('2021-03-01', 1), drop('2021-03-01', 1), drop('2021-03-01', 1)]
    expect(summarizeFocusCampaigns([FOCUS], FOCUS.exercise, onePass, NOW)?.daysHit).toBe(0)
    const three = [...rackRun('2021-03-01'), row('2021-03-01')]
    expect(summarizeFocusCampaigns([FOCUS], FOCUS.exercise, three, NOW)?.daysHit).toBe(1)
  })

  it('the variant breakdown scopes sessionless groups by the Pacific day', () => {
    // 23:30Z and 00:30Z the next UTC day are the same Pacific afternoon.
    const loose = (at: string): StrengthSet =>
      row('2021-03-01', { logged_at: at, reps: null, to_failure: true, set_group: 1 })
    const slices = variantBreakdown([loose('2021-03-01T23:30:00Z'), loose('2021-03-02T00:30:00Z')])
    expect(slices[0].sets).toBe(1)
  })

  it('a reps-based focus is unchanged: uncounted drops add nothing', () => {
    const reps: MonthlyFocus = { ...FOCUS, target_kind: 'reps', daily_target: 10 }
    expect(computeFocusAdherence(reps, rackRun('2021-03-01'), NOW).daysHit).toBe(0)
    expect(
      computeFocusAdherence(reps, [...rackRun('2021-03-01'), row('2021-03-01')], NOW).daysHit
    ).toBe(1)
  })

  it('daily volume reports two sets for a two-pass rack run', () => {
    const volume = dailyVolumeByExercise(rackRun('2021-03-01'))
    expect(volume.get('dumbbell-curl')?.get('2021-03-01')).toEqual({ reps: 0, sets: 2 })
  })

  it('the variant breakdown counts passes', () => {
    const sets = rackRun('2021-03-01').map(s => ({ ...s, variant: 'rack run' }))
    expect(variantBreakdown(sets)).toMatchObject([{ variant: 'rack run', sets: 2 }])
  })

  it('each era counts a two-pass rack run as two sets, not five rows', () => {
    const eras = buildLogEras([...rackRun('2021-03-01'), ...rackRun('2023-03-01')])
    expect(eras?.then.sets).toBe(2)
    expect(eras?.now.sets).toBe(2)
  })

  it('counts a pass as loaded once, so the loaded share cannot pass 100%', () => {
    const loaded = (day: string): StrengthSet[] => [
      drop(day, 1, { weight_lbs: 35 }),
      drop(day, 1, { weight_lbs: 30 }),
      // One drop of the second pass recorded no load; the pass is still loaded.
      drop(day, 2),
      drop(day, 2, { weight_lbs: 25 }),
    ]
    const eras = buildLogEras([...loaded('2021-03-01'), ...loaded('2023-03-01')])
    expect(eras?.now).toMatchObject({ sets: 2, loadedSets: 2 })
  })
})
