import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { ExerciseGoal, StrengthSet } from '@/types/weight-room'

import { SetList } from './SetList'

const PUSHUPS: ExerciseGoal = {
  exercise: 'pushups',
  daily_target: 100,
  color: '#EA580C',
}

function set(overrides: Partial<StrengthSet> = {}): StrengthSet {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    logged_at: '2026-05-07T09:30:00',
    exercise: 'pushups',
    reps: 10,
    ...overrides,
  }
}

describe('SetList', () => {
  it('renders an empty card when no sets logged today', () => {
    render(<SetList setsToday={[]} goalsByExercise={{ pushups: PUSHUPS }} />)
    expect(screen.getByTestId('set-list-empty')).toBeInTheDocument()
    expect(screen.getByText(/no sets logged yet today/i)).toBeInTheDocument()
  })

  it('renders one row per logged set with rep count', () => {
    render(
      <SetList
        setsToday={[set({ id: 'a', reps: 10 }), set({ id: 'b', reps: 15 })]}
        goalsByExercise={{ pushups: PUSHUPS }}
      />
    )
    expect(screen.getByTestId('set-row-a')).toBeInTheDocument()
    expect(screen.getByTestId('set-row-b')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
  })

  it('shows most recent set first (reverses input order)', () => {
    render(
      <SetList
        setsToday={[
          set({ id: 'a', reps: 5, logged_at: '2026-05-07T08:00:00' }),
          set({ id: 'b', reps: 10, logged_at: '2026-05-07T11:00:00' }),
          set({ id: 'c', reps: 15, logged_at: '2026-05-07T17:00:00' }),
        ]}
        goalsByExercise={{ pushups: PUSHUPS }}
      />
    )
    const rows = screen.getAllByTestId(/set-row-/)
    expect(rows[0]).toHaveAttribute('data-testid', 'set-row-c')
    expect(rows[2]).toHaveAttribute('data-testid', 'set-row-a')
  })

  it('hides delete buttons when onDelete is not provided', () => {
    render(<SetList setsToday={[set()]} goalsByExercise={{ pushups: PUSHUPS }} />)
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
  })

  it('calls onDelete when the trash button is clicked', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined)
    const target = set({ id: 'x', reps: 10 })
    render(
      <SetList setsToday={[target]} goalsByExercise={{ pushups: PUSHUPS }} onDelete={onDelete} />
    )
    await userEvent.click(screen.getByRole('button', { name: /delete set of 10 pushups/i }))
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith(target)
  })

  it('surfaces a delete failure inline', async () => {
    const onDelete = vi.fn().mockRejectedValue(new Error('boom'))
    render(
      <SetList
        setsToday={[set({ id: 'x' })]}
        goalsByExercise={{ pushups: PUSHUPS }}
        onDelete={onDelete}
      />
    )
    await userEvent.click(screen.getByRole('button', { name: /delete/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/boom/)
  })

  it('renders per-exercise running total / goal readout above the rows', () => {
    // Issue #80: "Shows running total vs. goal per exercise". CodeRabbit
    // flagged the missing readout in review.
    render(
      <SetList
        setsToday={[
          set({ id: 'a', exercise: 'pushups', reps: 25 }),
          set({ id: 'b', exercise: 'pushups', reps: 30 }),
          set({ id: 'c', exercise: 'pullups', reps: 10 }),
        ]}
        goalsByExercise={{
          pushups: PUSHUPS,
          pullups: { exercise: 'pullups', daily_target: 30, color: '#0EA5A1' },
        }}
      />
    )
    const totals = screen.getByTestId('set-list-totals')
    expect(totals).toHaveTextContent('pushups')
    expect(totals).toHaveTextContent('55')
    expect(totals).toHaveTextContent('/ 100')
    expect(totals).toHaveTextContent('pullups')
    expect(totals).toHaveTextContent('10')
    expect(totals).toHaveTextContent('/ 30')
  })

  it('headlines a custom dayLabel when viewing a backfill day', () => {
    render(
      <SetList setsToday={[set()]} goalsByExercise={{ pushups: PUSHUPS }} dayLabel="Mon, May 25" />
    )
    expect(screen.getByRole('heading', { name: 'Mon, May 25' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /sets logged on Mon, May 25/i })).toBeInTheDocument()
  })

  it('adapts the empty-state copy to the backfill day', () => {
    render(<SetList setsToday={[]} goalsByExercise={{}} dayLabel="Mon, May 25" />)
    expect(screen.getByText(/no sets logged on Mon, May 25/i)).toBeInTheDocument()
  })

  it('omits the goal denominator when the exercise has no configured goal', () => {
    render(
      <SetList setsToday={[set({ id: 'a', exercise: 'dips', reps: 12 })]} goalsByExercise={{}} />
    )
    const total = screen.getByTestId('set-list-total-dips')
    expect(total).toHaveTextContent('dips')
    expect(total).toHaveTextContent('12')
    expect(total).not.toHaveTextContent('/')
  })
})

describe('SetList — correcting a set (#522)', () => {
  it('hides Edit when onEdit is not provided', () => {
    render(
      <SetList setsToday={[set()]} goalsByExercise={{ pushups: PUSHUPS }} onDelete={vi.fn()} />
    )
    expect(screen.queryByRole('button', { name: /^edit/i })).not.toBeInTheDocument()
  })

  it('opens a form on the row and sends only the changed field', async () => {
    const onEdit = vi.fn().mockResolvedValue(undefined)
    const target = set({ id: 'x', reps: 25, weight_lbs: 15 })
    render(<SetList setsToday={[target]} goalsByExercise={{ pushups: PUSHUPS }} onEdit={onEdit} />)

    await userEvent.click(screen.getByRole('button', { name: /edit set of 25 pushups/i }))
    const form = screen.getByRole('form', { name: /edit set of 25 pushups/i })
    expect(form).toBeInTheDocument()

    const reps = screen.getByLabelText('reps')
    await userEvent.clear(reps)
    await userEvent.type(reps, '15')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onEdit).toHaveBeenCalledWith(target, { reps: 15 })
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })

  it('edits the grip from the row', async () => {
    const onEdit = vi.fn().mockResolvedValue(undefined)
    const target = set({ id: 'x', variant: 'wide' })
    render(<SetList setsToday={[target]} goalsByExercise={{ pushups: PUSHUPS }} onEdit={onEdit} />)

    await userEvent.click(screen.getByRole('button', { name: /^edit set/i }))
    const grip = screen.getByLabelText('grip')
    expect(grip).toHaveValue('wide')
    await userEvent.clear(grip)
    await userEvent.type(grip, 'Diamond')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onEdit).toHaveBeenCalledWith(target, { variant: 'diamond' })
  })

  it('keeps the form open and shows the error when the save is rejected', async () => {
    const onEdit = vi.fn().mockRejectedValue(new Error('Save failed (500)'))
    render(
      <SetList
        setsToday={[set({ id: 'x', reps: 10 })]}
        goalsByExercise={{ pushups: PUSHUPS }}
        onEdit={onEdit}
      />
    )
    await userEvent.click(screen.getByRole('button', { name: /^edit set/i }))
    const reps = screen.getByLabelText('reps')
    await userEvent.clear(reps)
    await userEvent.type(reps, '12')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Save failed (500)')
    expect(screen.getByLabelText('reps')).toHaveValue('12')
  })

  it('opens one row at a time', async () => {
    render(
      <SetList
        setsToday={[set({ id: 'a', reps: 5 }), set({ id: 'b', reps: 7 })]}
        goalsByExercise={{ pushups: PUSHUPS }}
        onEdit={vi.fn()}
      />
    )
    await userEvent.click(screen.getByRole('button', { name: /edit set of 5 pushups/i }))
    await userEvent.click(screen.getByRole('button', { name: /edit set of 7 pushups/i }))
    expect(screen.getAllByRole('form')).toHaveLength(1)
    expect(screen.getByLabelText('reps')).toHaveValue('7')
  })

  it('shows a set’s load beside its reps', () => {
    render(
      <SetList
        setsToday={[set({ id: 'x', reps: 25, weight_lbs: 15 })]}
        goalsByExercise={{ pushups: PUSHUPS }}
      />
    )
    expect(screen.getByTestId('set-row-weight-x')).toHaveTextContent('× 15 lb')
  })
})

describe('SetList — catalog labels (#384)', () => {
  const BENCH: ExerciseGoal = {
    exercise: 'barbell-bench-press',
    display_name: 'Barbell Bench Press',
    daily_target: 30,
    color: '#0EA5A1',
  }

  it('labels both the running total and each set row from the catalog', () => {
    render(
      <SetList
        setsToday={[set({ id: 'a', exercise: 'barbell-bench-press', reps: 5 })]}
        goalsByExercise={{ 'barbell-bench-press': BENCH }}
      />
    )
    // Totals strip + the set row itself.
    expect(screen.getAllByText('Barbell Bench Press').length).toBeGreaterThanOrEqual(2)
    expect(screen.queryByText('barbell-bench-press')).toBeNull()
    // Identity hook stays on the slug.
    expect(screen.getByTestId('set-list-total-barbell-bench-press')).toBeInTheDocument()
  })

  it('still labels a set whose goal was deleted, from the catalog', () => {
    // Sets outlive their goal by design (#373), so this is a live path — and
    // the catalog still holds the label even though the goal is gone.
    render(
      <SetList
        setsToday={[set({ id: 'a', exercise: 'barbell-bench-press', reps: 5 })]}
        goalsByExercise={{}}
        labels={new Map([['barbell-bench-press', 'Barbell Bench Press']])}
      />
    )
    expect(screen.getAllByText('Barbell Bench Press').length).toBeGreaterThan(0)
    expect(screen.queryByText('barbell-bench-press')).toBeNull()
  })

  it('prefers the catalog label over a stale one joined onto the goal', () => {
    // The catalog is the owner; a goal's joined copy is a read-time convenience.
    render(
      <SetList
        setsToday={[set({ id: 'a', exercise: 'barbell-bench-press', reps: 5 })]}
        goalsByExercise={{ 'barbell-bench-press': { ...BENCH, display_name: 'Stale Name' } }}
        labels={new Map([['barbell-bench-press', 'Barbell Bench Press']])}
      />
    )
    expect(screen.getAllByText('Barbell Bench Press').length).toBeGreaterThan(0)
    expect(screen.queryByText('Stale Name')).toBeNull()
  })

  it('falls back to the slug with neither catalog nor goal', () => {
    render(
      <SetList
        setsToday={[set({ id: 'a', exercise: 'barbell-bench-press', reps: 5 })]}
        goalsByExercise={{}}
      />
    )
    expect(screen.getAllByText('barbell-bench-press').length).toBeGreaterThan(0)
  })

  it('names the delete control with the label', async () => {
    const onDelete = vi.fn()
    render(
      <SetList
        setsToday={[set({ id: 'a', exercise: 'barbell-bench-press', reps: 5 })]}
        goalsByExercise={{ 'barbell-bench-press': BENCH }}
        onDelete={onDelete}
      />
    )
    expect(screen.getByLabelText('Delete set of 5 Barbell Bench Press')).toBeInTheDocument()
  })
})
