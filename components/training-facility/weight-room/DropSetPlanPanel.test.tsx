import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'

import type { DropSetComparison, DropSetRun } from '@/lib/training-facility/drop-set-plan'

import { DropSetPlanPanel } from './DropSetPlanPanel'

function run(overrides: Partial<DropSetRun> & Pick<DropSetRun, 'workoutId'>): DropSetRun {
  return {
    dayKey: '2021-03-01',
    planned: [40, 35, 30, 25],
    isPlanFromSnapshot: false,
    passes: [],
    loadedDrops: 0,
    unloadedDrops: 0,
    topLoad: null,
    topLoadGap: null,
    ...overrides,
  }
}

function comparison(overrides: Partial<DropSetComparison> = {}): DropSetComparison {
  return {
    slotId: 'slot-rack',
    exercise: 'dumbbell-curl',
    planned: [40, 35, 30, 25],
    plannedPasses: 2,
    runs: [],
    sessionsWithoutRun: 0,
    totalDrops: 0,
    unloadedDrops: 0,
    ...overrides,
  }
}

const drop = (setId: string, weightLbs: number | null, reps: number | null = null) => ({
  setId,
  weightLbs,
  reps,
})

describe('DropSetPlanPanel', () => {
  it('shows the prescribed rack and its passes', () => {
    render(<DropSetPlanPanel comparison={comparison()} displayName="Dumbbell Curl" />)
    expect(screen.getByTestId('drop-set-plan-prescribed')).toHaveTextContent(
      '40 → 35 → 30 → 25 lb · 2 passes'
    )
    expect(screen.getByText(/no session has logged this drop set yet/i)).toBeInTheDocument()
  })

  it('lists each run’s passes as recorded, with the gap at the top', () => {
    render(
      <DropSetPlanPanel
        displayName="Dumbbell Curl"
        comparison={comparison({
          totalDrops: 3,
          runs: [
            run({
              workoutId: 'w1',
              passes: [{ drops: [drop('a', 35), drop('b', 20)] }, { drops: [drop('c', 30)] }],
              loadedDrops: 3,
              topLoad: 35,
              topLoadGap: -5,
            }),
          ],
        })}
        workoutHref={id => `/workouts/${id}`}
      />
    )
    const row = screen.getByTestId('drop-set-run-w1')
    expect(row).toHaveTextContent('pass 1')
    expect(row).toHaveTextContent('35 → 20')
    expect(row).toHaveTextContent('pass 2')
    expect(row).toHaveTextContent('top load 5 lb under plan')
    expect(within(row).getByRole('link', { name: 'Mar 1, 2021' })).toHaveAttribute(
      'href',
      '/workouts/w1'
    )
  })

  it('says a drop recorded no load instead of showing a number, and counts them', () => {
    render(
      <DropSetPlanPanel
        displayName="Dumbbell Curl"
        comparison={comparison({
          totalDrops: 3,
          unloadedDrops: 2,
          runs: [
            run({
              workoutId: 'w1',
              passes: [{ drops: [drop('a', 30), drop('b', null)] }, { drops: [drop('c', null)] }],
              loadedDrops: 1,
              unloadedDrops: 2,
              topLoad: 30,
              topLoadGap: -10,
            }),
          ],
        })}
      />
    )
    expect(screen.getByTestId('drop-set-run-w1')).toHaveTextContent('30 → no load recorded')
    expect(screen.getByTestId('drop-set-plan-caveats')).toHaveTextContent(
      '2 of 3 drops recorded no load'
    )
  })

  it('shows a rep count only where one was recorded, and never a zero', () => {
    render(
      <DropSetPlanPanel
        displayName="Dumbbell Curl"
        comparison={comparison({
          totalDrops: 2,
          runs: [
            run({
              workoutId: 'w1',
              passes: [{ drops: [drop('a', 40, 8), drop('b', 35)] }],
              loadedDrops: 2,
              topLoad: 40,
              topLoadGap: 0,
            }),
          ],
        })}
      />
    )
    const row = screen.getByTestId('drop-set-run-w1')
    expect(row).toHaveTextContent('40 × 8 → 35')
    expect(row).not.toHaveTextContent('× 0')
    expect(row).toHaveTextContent('top load at plan')
    expect(row).toHaveTextContent(/^Mar 1, 2021/)
  })

  it('omits the gap when a session recorded no loads at all', () => {
    render(
      <DropSetPlanPanel
        displayName="Dumbbell Curl"
        comparison={comparison({
          totalDrops: 1,
          unloadedDrops: 1,
          runs: [
            run({ workoutId: 'w1', passes: [{ drops: [drop('a', null)] }], unloadedDrops: 1 }),
          ],
        })}
      />
    )
    expect(screen.getByTestId('drop-set-run-w1')).not.toHaveTextContent(/plan/)
  })

  it('is open about which plan a run is compared with, and about skipped sessions', () => {
    render(
      <DropSetPlanPanel
        displayName="Dumbbell Curl"
        comparison={comparison({
          totalDrops: 2,
          sessionsWithoutRun: 1,
          runs: [
            run({
              workoutId: 'w2',
              dayKey: '2021-06-01',
              passes: [{ drops: [drop('b', 35)] }],
              loadedDrops: 1,
              topLoad: 35,
              topLoadGap: -5,
            }),
            run({
              workoutId: 'w1',
              planned: [35, 30],
              isPlanFromSnapshot: true,
              passes: [{ drops: [drop('a', 35)] }],
              loadedDrops: 1,
              topLoad: 35,
              topLoadGap: 0,
            }),
          ],
        })}
      />
    )
    expect(screen.getByTestId('drop-set-run-w1')).toHaveTextContent(
      'This session’s plan was 35 → 30 lb.'
    )
    const caveats = screen.getByTestId('drop-set-plan-caveats')
    expect(caveats).toHaveTextContent(/compared with the rack this workout prescribes today/i)
    expect(caveats).toHaveTextContent('1 session of this workout logged no drop set.')
  })

  it('names a swapped-in movement and shows no gap for that run', () => {
    render(
      <DropSetPlanPanel
        displayName="Dumbbell Curl"
        exerciseName={slug => (slug === 'cable-curl' ? 'Cable Curl' : slug)}
        comparison={comparison({
          totalDrops: 1,
          runs: [
            run({
              workoutId: 'w1',
              substitutedWith: ['cable-curl'],
              passes: [{ drops: [drop('a', 60)] }],
              loadedDrops: 1,
              topLoad: 60,
            }),
          ],
        })}
      />
    )
    expect(screen.getByTestId('drop-set-run-substituted-w1')).toHaveTextContent(
      'Run with Cable Curl instead of Dumbbell Curl'
    )
    expect(screen.getByTestId('drop-set-run-w1')).not.toHaveTextContent(/top load/)
  })
})
