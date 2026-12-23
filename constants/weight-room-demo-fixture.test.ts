import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  buildWorkoutAdherence,
  buildWorkoutHistory,
  buildWorkoutSummary,
  compareToPrevious,
  findPersonalBests,
  findPreviousRun,
} from '@/lib/training-facility/workout-stats'
import { PACIFIC_CLOCK, shiftDayKey } from '@/lib/training-facility/clock'
import { buildDropSetComparisons } from '@/lib/training-facility/drop-set-plan'
import { filterSetsForDay, totalsByExercise } from '@/lib/training-facility/strength-today'

import { buildWeightRoomDemoData, buildWorkoutDemoData } from './weight-room-demo-fixture'

/**
 * The workout preview fixture (#377) earns its keep only if it exercises every
 * branch of the summary — that is the whole reason it exists instead of seeded
 * database rows. These assertions are what stop it from quietly degrading into
 * a bland two-session sample that renders none of the interesting states.
 */

const NOW = new Date('2026-08-01T12:00:00-07:00')

describe('buildWorkoutDemoData', () => {
  const demo = buildWorkoutDemoData(NOW)
  const history = buildWorkoutHistory(demo.workouts, demo.sets, demo.templates, demo.exercises, NOW)
  const [latest, previous] = history

  it('produces completed sessions, newest first', () => {
    // Two fully recorded, plus the imported ones (#413) — the mix the page
    // actually renders once a Health import has run.
    expect(history.length).toBeGreaterThanOrEqual(2)
    expect(history.filter(e => e.workout.source === 'apple_health').length).toBeGreaterThan(0)
    expect(latest.summary.isInProgress).toBe(false)
    expect(latest.summary.durationMinutes).toBeGreaterThan(0)
    expect(new Date(latest.workout.started_at).getTime()).toBeGreaterThan(
      new Date(previous.workout.started_at).getTime()
    )
  })

  it('links every set to a session, so nothing leaks into the loose grease-the-groove log', () => {
    expect(demo.sets.every(s => s.workout_id !== undefined)).toBe(true)
  })

  it('renders a substituted slot — the case the whole arc exists for', () => {
    const adherence = buildWorkoutAdherence(
      demo.templates[0],
      demo.sets.filter(s => s.workout_id === latest.workout.id)
    )
    expect(adherence.substitutedSlots).toBe(1)
    const swapped = adherence.slots.find(s => s.isSubstituted)
    expect(swapped?.performedExercise).toBe('dumbbell-bench-press')
    expect(swapped?.slot.exercise).toBe('barbell-bench-press')
  })

  it('renders a slot that came up short, and extra work off-template', () => {
    const adherence = buildWorkoutAdherence(
      demo.templates[0],
      demo.sets.filter(s => s.workout_id === latest.workout.id)
    )
    expect(adherence.slots.some(s => s.shortfall > 0)).toBe(true)
    expect(adherence.completion).toBeLessThan(1)
    expect(adherence.extra.length).toBeGreaterThan(0)
  })

  it('mixes bodyweight and loaded work so the tonnage caveat renders', () => {
    expect(latest.summary.tonnage).toBeGreaterThan(0)
    expect(latest.summary.bodyweightSets).toBeGreaterThan(0)
    expect(latest.summary.weightedSets).toBeGreaterThan(0)
  })

  it('counts a two-dumbbell movement through its multiplier', () => {
    const incline = latest.summary.exercises.find(e => e.exercise === 'incline-dumbbell-press')
    // 55 lb per hand, carried two at a time.
    expect(incline?.topSet?.effectiveLoad).toBe(110)
  })

  it('gives the comparison block something to compare', () => {
    const previousRun = findPreviousRun(latest.workout, demo.workouts)
    expect(previousRun?.id).toBe(previous.workout.id)
    const comparison = compareToPrevious(latest.summary, previous.summary)
    expect(comparison).not.toBeNull()
    // The incline went up 5 lb a hand between the two sessions.
    const incline = comparison?.exercises.find(e => e.exercise === 'incline-dumbbell-press')
    expect(incline?.topSetLoadDelta).toBe(10)
  })

  it('sets an all-time best, so the PR strip renders', () => {
    const bests = findPersonalBests(
      latest.summary,
      demo.sets.filter(s => s.workout_id !== latest.workout.id),
      demo.exercises
    )
    expect(bests.length).toBeGreaterThan(0)
  })

  it('runs a drop set both ways, so plan-vs-performed has a gap to show (#440)', () => {
    const [comparison] = buildDropSetComparisons(demo.templates[0], demo.workouts, demo.sets)
    expect(comparison.planned).toEqual([30, 25, 20])
    const [newer, older] = comparison.runs
    // As prescribed, then a rung light with one drop that recorded no load.
    expect(older.passes.map(p => p.drops.map(d => d.weightLbs))).toEqual([[30, 25, 20]])
    expect(newer.passes.map(p => p.drops.map(d => d.weightLbs))).toEqual([[25, 20, null]])
    expect(newer.topLoadGap).toBe(-5)
    expect(comparison.unloadedDrops).toBe(1)
    // Three drops are one working set, with no rep count made up for them.
    const fly = latest.summary.exercises.find(e => e.exercise === 'dumbbell-fly')
    expect(fly).toMatchObject({ sets: 1, reps: 0 })
  })

  it('carries a frozen prescription on every session that ran a template', () => {
    // Imported sessions ran no template, so they carry none — see the
    // Apple Health assertions below.
    const templated = demo.workouts.filter(w => w.template_id !== undefined)
    expect(templated).toHaveLength(2)
    for (const workout of templated) {
      expect(workout.prescription).toBeDefined()
      expect(workout.prescription?.name).toBe('Chest Day 1')
      expect(workout.prescription?.slots).toHaveLength(demo.templates[0].slots.length)
    }
  })

  it('includes Apple Health sessions, because they are the majority case (#413)', () => {
    const imported = demo.workouts.filter(w => w.source === 'apple_health')
    expect(imported.length).toBeGreaterThan(0)
    for (const workout of imported) {
      // What Health knows.
      expect(workout.ended_at).toBeDefined()
      expect(workout.avg_hr).toBeGreaterThan(0)
      expect(workout.max_hr).toBeGreaterThan(0)
      // What it doesn't.
      expect(workout.template_id).toBeUndefined()
      expect(workout.prescription).toBeUndefined()
      expect(workout.location).toBeUndefined()
      expect(demo.sets.some(s => s.workout_id === workout.id)).toBe(false)
    }
  })

  it('keeps ids stable across builds so a preview link survives a re-render', () => {
    const again = buildWorkoutDemoData(NOW)
    expect(again.workouts.map(w => w.id)).toEqual(demo.workouts.map(w => w.id))
  })

  it('names every movement it uses in the catalog it ships', () => {
    const known = new Set(demo.exercises.map(e => e.slug))
    for (const set of demo.sets) expect(known.has(set.exercise)).toBe(true)
    for (const slot of demo.templates[0].slots) expect(known.has(slot.exercise)).toBe(true)
  })

  it('summarizes without a catalog too, just at single-implement loads', () => {
    const withoutCatalog = buildWorkoutSummary(
      latest.workout,
      demo.sets.filter(s => s.workout_id === latest.workout.id),
      []
    )
    expect(withoutCatalog.tonnage).toBeLessThan(latest.summary.tonnage)
  })
})

/**
 * The Today preview's numbers come from bucketing the demo sets by Pacific day,
 * so the fixture has to stamp them in Pacific whatever zone the server runs in.
 * Built from process-local hours, a UTC preview pushed the evening sets onto the
 * next day and the board's "today" no longer showed the planned 75 / 20.
 */
describe.each(['UTC', 'America/Los_Angeles', 'Asia/Tokyo'])(
  'buildWeightRoomDemoData in %s',
  zone => {
    const originalTz = process.env.TZ

    beforeEach(() => {
      process.env.TZ = zone
    })

    afterEach(() => {
      if (originalTz === undefined) delete process.env.TZ
      else process.env.TZ = originalTz
    })

    // 10pm Pacific: already the next day in UTC and Tokyo.
    const LATE_EVENING = new Date('2026-08-01T22:00:00-07:00')

    function totalsOn(dayKey: string): Map<string, number> {
      const demo = buildWeightRoomDemoData(LATE_EVENING)
      return totalsByExercise(filterSetsForDay(demo.sets, dayKey))
    }

    it("puts today's partial plan on the Pacific today", () => {
      const today = totalsOn(PACIFIC_CLOCK.today(LATE_EVENING))
      expect(today.get('pushups')).toBe(75)
      expect(today.get('pullups')).toBe(20)
    })

    it('puts yesterday’s completed plan on the Pacific yesterday', () => {
      const yesterday = totalsOn(shiftDayKey(PACIFIC_CLOCK.today(LATE_EVENING), -1))
      expect(yesterday.get('pushups')).toBe(100)
      expect(yesterday.get('pullups')).toBe(30)
    })

    it('never stamps a set in the future, even early in the Pacific day', () => {
      const morning = new Date('2026-08-01T08:00:00-07:00')
      const demo = buildWeightRoomDemoData(morning)
      for (const set of demo.sets) {
        expect(new Date(set.logged_at).getTime()).toBeLessThanOrEqual(morning.getTime())
      }
      const today = totalsByExercise(filterSetsForDay(demo.sets, PACIFIC_CLOCK.today(morning)))
      expect(today.get('pushups')).toBe(75)
      expect(today.get('pullups')).toBe(20)
    })

    it('starts each demo workout at 6pm Pacific', () => {
      for (const workout of buildWorkoutDemoData(LATE_EVENING).workouts) {
        expect(PACIFIC_CLOCK.wallClock(new Date(workout.started_at)).getHours()).toBe(18)
      }
    })
  }
)
