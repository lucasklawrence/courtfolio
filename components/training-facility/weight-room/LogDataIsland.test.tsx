import { StrictMode } from 'react'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { WeightRoomData, WorkoutTemplate } from '@/types/weight-room'

import { LogDataIsland } from './LogDataIsland'

/**
 * Harness for the Log View's client island (#366).
 *
 * Everything this island *composes* — rings, quick-log, set list, streak
 * badges — has its own test file. What had none was the island itself: the
 * fetch/error/race orchestration and the day-scoping that decides which
 * numbers those children are handed. That gap is why the #365 regression
 * shipped, where pointing the day picker at a past date scored it against
 * today's target.
 *
 * So these tests deliberately assert the *wiring*, not the children's
 * rendering. The `ActivityRings` accessible label ("pullups 30 of 30") is the
 * cheapest honest window onto what the island actually passed down.
 *
 * `getWeightRoomData` is stubbed at the data layer, matching
 * `CombineDataIsland.test.tsx`; the write paths go through global `fetch`, so
 * that is stubbed too.
 *
 * `next/navigation` is mocked because the live panel navigates to the ended
 * session's summary (#377), and `useRouter` throws under jsdom without a
 * mounted app router — same treatment as `StrengthSettings.test.tsx`.
 */

const pushMock = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
}))

const getWeightRoomDataMock = vi.fn<() => Promise<WeightRoomData | null>>()

vi.mock('@/lib/data/weight-room', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/data/weight-room')>('@/lib/data/weight-room')
  return { ...actual, getWeightRoomData: () => getWeightRoomDataMock() }
})

/**
 * A day far enough in the past that it can't collide with the real "today"
 * the component computes at mount, and that sits before the goal's raise.
 */
const PAST_DAY = '2020-07-15'

/**
 * Pullups at 50/day now, but 30/day back when {@link PAST_DAY} was logged.
 * The gap between the two is the whole point: a day scored against the wrong
 * one is off by a number the assertions can see.
 */
function fixture(): WeightRoomData {
  return {
    imported_at: '2020-07-15T19:00:00Z',
    goals: [
      {
        exercise: 'pullups',
        daily_target: 50,
        color: '#0EA5A1',
        target_history: [
          { daily_target: 30, effective_from: '2020-01-01' },
          { daily_target: 50, effective_from: '2021-01-01' },
        ],
      },
    ],
    sets: [
      // 19:00Z is midday Pacific year-round, so this buckets to PAST_DAY in
      // the Pacific day-keying the app uses (#319) regardless of the runner.
      { id: 'set-1', logged_at: `${PAST_DAY}T19:00:00Z`, exercise: 'pullups', reps: 30 },
    ],
    monthly_focus: [],
  }
}

/** The rings' accessible label, which spells out "<exercise> <reps> of <target>". */
async function ringsLabel(): Promise<string> {
  const rings = await screen.findByTestId('activity-rings')
  return rings.querySelector('svg')?.getAttribute('aria-label') ?? ''
}

/**
 * Point the day picker at `day`.
 *
 * `fireEvent.change` rather than `user.type`: the picker is a controlled
 * `<input type="date">` whose handler ignores anything that isn't already a
 * complete `YYYY-MM-DD`, so character-by-character typing never yields a
 * value it accepts. A date input is set wholesale by real users too — the
 * native picker emits one change, not ten.
 */
async function selectDay(day: string): Promise<void> {
  const input = await screen.findByTestId('log-day-input')
  fireEvent.change(input, { target: { value: day } })
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  getWeightRoomDataMock.mockReset()
  getWeightRoomDataMock.mockResolvedValue(fixture())
  // Module-scoped and the config doesn't enable `clearMocks`, so without this a
  // navigation assertion could pass on a call from an earlier test.
  pushMock.mockReset()
  fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('LogDataIsland — day scoping (#365 regression)', () => {
  it('scores a past day against the target that was live that day', async () => {
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)

    // 30 reps against the 30 goal in force in 2020 — not 30 against today's
    // 50, which is what reading `goal.daily_target` directly produced.
    await waitFor(async () => {
      expect(await ringsLabel()).toContain('pullups 30 of 30')
    })
  })

  it('scores today against the current target', async () => {
    render(<LogDataIsland />)
    // No sets today, and the 2021 raise is the newest entry.
    await waitFor(async () => {
      expect(await ringsLabel()).toContain('pullups 0 of 50')
    })
  })

  it('shows the past day’s sets, not today’s', async () => {
    render(<LogDataIsland />)
    // Today has no sets at all.
    expect(await screen.findByTestId('set-list-empty')).toBeInTheDocument()

    await selectDay(PAST_DAY)
    expect(await screen.findByTestId('set-row-set-1')).toBeInTheDocument()
  })

  it('keeps streaks all-time when the viewed day changes', async () => {
    // Streaks span the whole log by design, so they must not follow the
    // picker — the one thing on this surface that is deliberately *not*
    // day-scoped.
    render(<LogDataIsland />)
    const before = (await screen.findByText(/longest/i)).closest('div')?.textContent

    await selectDay(PAST_DAY)
    await screen.findByTestId('set-row-set-1')

    const after = (await screen.findByText(/longest/i)).closest('div')?.textContent
    expect(after).toBe(before)
  })
})

describe('LogDataIsland — sets-based focus (#457)', () => {
  it('counts one pass of three drops as one set, on the card and on the ring', async () => {
    const data = fixture()
    data.goals = [{ exercise: 'dumbbell-curl', daily_target: 3, color: '#EA580C', kind: 'focus' }]
    data.monthly_focus = [
      {
        id: 'focus-1',
        exercise: 'dumbbell-curl',
        daily_target: 3,
        target_kind: 'sets',
        color: '#EA580C',
        category: 'upper',
        start_date: '2020-07-01',
        end_date: '2020-07-31',
      },
    ]
    data.sets = [0, 1, 2].map(i => ({
      id: `drop-${i}`,
      logged_at: `${PAST_DAY}T19:0${i}:00Z`,
      exercise: 'dumbbell-curl',
      reps: null,
      weight_lbs: 30 - i * 5,
      to_failure: true,
      workout_id: 'workout-1',
      set_group: 0,
    }))
    getWeightRoomDataMock.mockResolvedValue(data)
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)

    const card = await screen.findByTestId('monthly-focus-dumbbell-curl')
    // One working set of three, not three of three.
    expect(card).toHaveTextContent(/1\s*\/\s*3/)
    await waitFor(async () => {
      expect(await ringsLabel()).toContain('1 of 3')
    })
  })
})

describe('LogDataIsland — repeat focus (#258)', () => {
  /** The goal row as the exercise's first rotation left it: old target, old color. */
  const ANCHOR = {
    exercise: 'shrugs',
    daily_target: 100,
    color: '#111111',
    kind: 'focus' as const,
  }

  /** A second rotation covering {@link PAST_DAY}, with its own target and color. */
  function repeatFocus(target: number, kind: 'reps' | 'sets'): WeightRoomData {
    const rotation = { exercise: 'shrugs', category: 'upper' as const }
    return {
      ...fixture(),
      goals: [...fixture().goals, ANCHOR],
      monthly_focus: [
        {
          ...rotation,
          id: 'first',
          daily_target: ANCHOR.daily_target,
          target_kind: 'reps',
          color: ANCHOR.color,
          start_date: '2020-05-01',
          end_date: '2020-05-31',
        },
        {
          ...rotation,
          id: 'second',
          daily_target: target,
          target_kind: kind,
          color: '#22cc88',
          start_date: '2020-07-01',
          end_date: '2020-07-31',
        },
      ],
      sets: [
        { id: 'shrug-1', logged_at: `${PAST_DAY}T19:00:00Z`, exercise: 'shrugs', reps: 40 },
        { id: 'shrug-2', logged_at: `${PAST_DAY}T19:05:00Z`, exercise: 'shrugs', reps: 40 },
      ],
    }
  }

  /** The Quick Log card that holds an exercise's `+10` chip. */
  function quickLogCard(exercise: string): HTMLElement {
    return screen.getByTestId(`quick-log-${exercise}-10`).closest('li') as HTMLElement
  }

  it('takes the target and color from the rotation active that day', async () => {
    getWeightRoomDataMock.mockResolvedValue(repeatFocus(150, 'reps'))
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)

    await waitFor(async () => {
      expect(await ringsLabel()).toContain('shrugs 80 of 150')
    })
    const card = quickLogCard('shrugs')
    expect(card).toHaveTextContent('target 150')
    expect(card).not.toHaveTextContent('target 150 sets')
    expect(within(card).getByText('shrugs')).toHaveStyle({ color: '#22cc88' })
    for (const circle of screen.getByTestId('ring-shrugs').querySelectorAll('circle')) {
      expect(circle).toHaveAttribute('stroke', '#22cc88')
    }
    // The running total is the same readout on the same page, so it follows too.
    expect(screen.getByTestId('set-list-total-shrugs')).toHaveTextContent('80/ 150')
  })

  it('never labels a sets target as reps', async () => {
    getWeightRoomDataMock.mockResolvedValue(repeatFocus(3, 'sets'))
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)

    await waitFor(async () => {
      expect(await ringsLabel()).toContain('shrugs 2 of 3 sets')
    })
    expect(quickLogCard('shrugs')).toHaveTextContent('target 3 sets')
    // Two sets logged, not 80 reps, against a bar of three sets.
    expect(screen.getByTestId('set-list-total-shrugs')).toHaveTextContent('2/ 3 sets')
  })

  it('leaves a permanent goal alone when a rotation names the same exercise', async () => {
    const data = repeatFocus(150, 'reps')
    data.goals = data.goals.map(g => (g.exercise === 'shrugs' ? { ...g, kind: 'permanent' } : g))
    getWeightRoomDataMock.mockResolvedValue(data)
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)

    await waitFor(async () => {
      expect(await ringsLabel()).toContain('shrugs 80 of 100')
    })
    const card = quickLogCard('shrugs')
    expect(card).toHaveTextContent('target 100')
    expect(within(card).getByText('shrugs')).toHaveStyle({ color: ANCHOR.color })
  })
})

describe('LogDataIsland — load states', () => {
  it('shows the loading state until the first fetch settles', async () => {
    let resolve: (v: WeightRoomData) => void = () => {}
    getWeightRoomDataMock.mockReturnValue(
      new Promise<WeightRoomData>(r => {
        resolve = r
      })
    )
    render(<LogDataIsland />)
    expect(screen.getByTestId('log-loading')).toBeInTheDocument()

    resolve(fixture())
    await screen.findByTestId('activity-rings')
  })

  it('distinguishes a fetch failure from genuinely empty tables', async () => {
    // The split matters: an empty database should invite the admin to log a
    // set, whereas a transient Supabase blip must not masquerade as "no data
    // yet" and imply the log is gone.
    getWeightRoomDataMock.mockRejectedValue(new Error('supabase exploded'))
    render(<LogDataIsland />)

    expect(await screen.findByText(/supabase exploded/i)).toBeInTheDocument()
  })

  it('renders the log surface with no error banner when the tables are empty', async () => {
    getWeightRoomDataMock.mockResolvedValue(null)
    render(<LogDataIsland />)

    // Empty is a legitimate steady state — no goals configured yet.
    expect(await screen.findByText(/add one in settings/i)).toBeInTheDocument()
    expect(screen.queryByText(/failed to load/i)).toBeNull()
  })
})

/**
 * The set POST, found by URL rather than by call index.
 *
 * The live workout panel (#376) probes `GET /workouts?open=true` on mount, so
 * `calls[0]` is no longer the write these assertions are about — and indexing
 * blind would silently start asserting against the wrong request the next time
 * anything else on the page fetches.
 */
function setPostCall(): [string, RequestInit] {
  const call = fetchMock.mock.calls.find(
    ([url, init]) =>
      url === '/api/admin/weight-room/sets' && (init as RequestInit | undefined)?.method === 'POST'
  )
  if (!call) throw new Error('no POST to /api/admin/weight-room/sets was issued')
  return [call[0] as string, call[1] as RequestInit]
}

describe('LogDataIsland — write orchestration', () => {
  it('stamps a backdated log with the selected day, not now', async () => {
    const user = userEvent.setup()
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)
    await screen.findByTestId('set-row-set-1')

    await user.click(await screen.findByTestId('quick-log-pullups-10'))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const [url, init] = setPostCall()
    expect(url).toBe('/api/admin/weight-room/sets')
    const body = JSON.parse(init.body as string)
    expect(body.exercise).toBe('pullups')
    expect(body.reps).toBe(10)
    // Pacific midday of the picked day (#319), so the set buckets back onto
    // the square the admin was looking at rather than an adjacent one.
    expect(body.logged_at).toBe(`${PAST_DAY}T19:00:00.000Z`)
  })

  it('omits logged_at for a same-day log so the API keeps its now() default', async () => {
    const user = userEvent.setup()
    render(<LogDataIsland />)
    await screen.findByTestId('activity-rings')

    await user.click(await screen.findByTestId('quick-log-pullups-10'))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const body = JSON.parse(setPostCall()[1].body as string)
    expect(body.logged_at).toBeUndefined()
  })

  it('refetches after a successful log so the new set appears', async () => {
    const user = userEvent.setup()
    render(<LogDataIsland />)
    await screen.findByTestId('activity-rings')
    expect(getWeightRoomDataMock).toHaveBeenCalledTimes(1)

    await user.click(await screen.findByTestId('quick-log-pullups-10'))

    await waitFor(() => expect(getWeightRoomDataMock).toHaveBeenCalledTimes(2))
  })

  it('surfaces a failed write without wiping the loaded data', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'set rejected by the API' }),
    })
    render(<LogDataIsland />)
    await screen.findByTestId('activity-rings')

    await user.click(await screen.findByTestId('quick-log-pullups-10'))

    // The API's own message has to reach the user — a write that fails
    // silently is worse than one that fails loudly, because the admin walks
    // away believing the set is logged.
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/set rejected by the API/i)

    // ...and the loaded data survives: a failed write is not a data-loss event.
    expect(screen.getByTestId('activity-rings')).toBeInTheDocument()
  })
})

describe('LogDataIsland — delete confirmation', () => {
  it('names the rep count when there is one', async () => {
    const confirm = vi.fn().mockReturnValue(false)
    vi.stubGlobal('confirm', confirm)
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)
    await userEvent.click(await screen.findByRole('button', { name: /^delete set of 30/i }))
    expect(confirm).toHaveBeenCalledWith('Delete this set of 30 pullups?')
  })

  it('never says "set of null" for a set whose reps were not recorded (#457)', async () => {
    const confirm = vi.fn().mockReturnValue(false)
    vi.stubGlobal('confirm', confirm)
    const data = fixture()
    data.sets = [
      {
        id: 'drop-1',
        logged_at: `${PAST_DAY}T19:00:00Z`,
        exercise: 'pullups',
        reps: null,
        weight_lbs: 30,
        to_failure: true,
      },
    ]
    getWeightRoomDataMock.mockResolvedValue(data)
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)
    await userEvent.click(await screen.findByRole('button', { name: /^delete set/i }))

    expect(confirm).toHaveBeenCalledWith('Delete this pullups set? Its rep count was not recorded.')
    // Declined, so nothing was deleted.
    expect(
      fetchMock.mock.calls.some(
        ([, init]) => (init as RequestInit | undefined)?.method === 'DELETE'
      )
    ).toBe(false)
  })
})

describe('LogDataIsland — stale response guard', () => {
  it('ignores a stale read that lands after a newer one', async () => {
    // The mount read's interleaving is React's double-invoked mount effect:
    // effect runs (id 1), cleanup bumps to 2, effect runs again (id 3). Two
    // reads are genuinely in flight, and the first is already stale by the
    // time it resolves. Without the guard its late response paints over the
    // current one.
    //
    // `refetch` carries the same guard against a different interleaving,
    // reachable from the UI — see "overlapping refetches" below.
    let resolveStale: (v: WeightRoomData) => void = () => {}
    const stalePending = new Promise<WeightRoomData>(r => {
      resolveStale = r
    })

    // What the *current* read returns: the fixture plus a second set.
    const fresh = fixture()
    fresh.sets = [
      ...fresh.sets,
      { id: 'set-2', logged_at: `${PAST_DAY}T20:00:00Z`, exercise: 'pullups', reps: 10 },
    ]

    getWeightRoomDataMock.mockReturnValueOnce(stalePending) // first (abandoned) mount
    getWeightRoomDataMock.mockResolvedValue(fresh) // the mount that counts

    render(
      <StrictMode>
        <LogDataIsland />
      </StrictMode>
    )

    await selectDay(PAST_DAY)
    // The current read won: both sets are on screen.
    expect(await screen.findByTestId('set-row-set-2')).toBeInTheDocument()

    // Now the abandoned read finally lands, carrying data without set-2.
    //
    // Flushed inside `act` rather than asserted behind `waitFor`: waitFor
    // succeeds on its first check, so it would return *before* the stale
    // response was ever processed and the test would pass no matter what the
    // component did with it. Draining the microtask queue here means the
    // stale `setData` has definitely run by the time we assert.
    await act(async () => {
      resolveStale(fixture())
      await Promise.resolve()
      await Promise.resolve()
    })

    // It must have been discarded. Without the request-id check, set-2
    // disappears and the admin watches a set they just logged vanish.
    expect(screen.getByTestId('set-row-set-2')).toBeInTheDocument()
    expect(screen.getByTestId('set-row-set-1')).toBeInTheDocument()
  })
})

/** The first PATCH to a set's item route, as `[url, body]`. */
function setPatchCall(): [string, unknown] {
  const call = fetchMock.mock.calls.find(
    ([, init]) => (init as RequestInit | undefined)?.method === 'PATCH'
  )
  if (!call) throw new Error('no PATCH was issued')
  return [call[0] as string, JSON.parse((call[1] as RequestInit).body as string)]
}

describe('LogDataIsland — correcting a set (#522)', () => {
  it('PATCHes only the corrected field from the day list, then refetches', async () => {
    const user = userEvent.setup()
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)
    const row = await screen.findByTestId('set-row-set-1')
    expect(getWeightRoomDataMock).toHaveBeenCalledTimes(1)

    await user.click(within(row).getByRole('button', { name: /^edit set of 30/i }))
    const reps = within(row).getByLabelText('reps')
    await user.clear(reps)
    await user.type(reps, '20')
    await user.click(within(row).getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(getWeightRoomDataMock).toHaveBeenCalledTimes(2))
    expect(setPatchCall()).toEqual(['/api/admin/weight-room/sets/set-1', { reps: 20 }])
    // Never the delete-and-relog this replaces.
    expect(
      fetchMock.mock.calls.some(([, init]) =>
        ['POST', 'DELETE'].includes((init as RequestInit | undefined)?.method ?? '')
      )
    ).toBe(false)
  })

  it('shows the API’s message and keeps the form open when the PATCH fails', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) =>
      init?.method === 'PATCH'
        ? { ok: false, status: 409, json: async () => ({ error: 'edit rejected by the API' }) }
        : { ok: true, json: async () => null }
    )
    render(<LogDataIsland />)
    await selectDay(PAST_DAY)
    const row = await screen.findByTestId('set-row-set-1')

    await user.click(within(row).getByRole('button', { name: /^edit set/i }))
    const reps = within(row).getByLabelText('reps')
    await user.clear(reps)
    await user.type(reps, '20')
    await user.click(within(row).getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/edit rejected by the API/i)
    expect(within(row).getByLabelText('reps')).toHaveValue('20')
    expect(getWeightRoomDataMock).toHaveBeenCalledTimes(1)
  })

  it('corrects an extra-work set from the live workout panel', async () => {
    const user = userEvent.setup()
    const WORKOUT_ID = 'workout-1'
    fetchMock.mockImplementation(async (url: string) => ({
      ok: true,
      json: async () =>
        url === '/api/admin/weight-room/workouts?open=true'
          ? { id: WORKOUT_ID, started_at: `${PAST_DAY}T19:00:00Z`, location: 'gym' }
          : {},
    }))
    const data = fixture()
    data.sets = [
      {
        id: 'live-1',
        logged_at: `${PAST_DAY}T19:05:00Z`,
        exercise: 'pullups',
        reps: 5,
        weight_lbs: 25,
        workout_id: WORKOUT_ID,
        position: 0,
      },
    ]
    getWeightRoomDataMock.mockResolvedValue(data)
    render(<LogDataIsland />)

    const live = await screen.findByRole('region', { name: 'Live workout' })
    await user.click(await within(live).findByRole('button', { name: /^edit pullups set$/i }))
    const weight = within(live).getByLabelText('lb')
    expect(weight).toHaveValue('25')
    await user.clear(weight)
    await user.type(weight, '15')
    await user.click(within(live).getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(getWeightRoomDataMock).toHaveBeenCalledTimes(2))
    expect(setPatchCall()).toEqual(['/api/admin/weight-room/sets/live-1', { weight_lbs: 15 }])
    await waitFor(() => expect(within(live).queryByRole('form')).not.toBeInTheDocument())
  })
  it('removes a slot set from its form in the live panel, not on the chip tap', async () => {
    const user = userEvent.setup()
    const WORKOUT_ID = 'workout-1'
    const template: WorkoutTemplate = {
      id: 'template-1',
      name: 'Pull Day',
      position: 0,
      slots: [
        {
          id: 'slot-1',
          position: 0,
          exercise: 'pullups',
          target_sets: 3,
          steps: [],
          alternates: [],
        },
      ],
    }
    fetchMock.mockImplementation(async (url: string) => ({
      ok: true,
      json: async () =>
        url === '/api/admin/weight-room/workouts?open=true'
          ? {
              id: WORKOUT_ID,
              started_at: `${PAST_DAY}T19:00:00Z`,
              location: 'gym',
              template_id: template.id,
            }
          : {},
    }))
    const data = fixture()
    data.sets = [
      {
        id: 'slot-set-1',
        logged_at: `${PAST_DAY}T19:05:00Z`,
        exercise: 'pullups',
        reps: 5,
        workout_id: WORKOUT_ID,
        position: 0,
        template_slot_id: 'slot-1',
      },
    ]
    getWeightRoomDataMock.mockResolvedValue(data)
    render(<LogDataIsland templates={[template]} />)

    const live = await screen.findByRole('region', { name: 'Live workout' })
    await user.click(await within(live).findByRole('button', { name: 'Edit set 1' }))
    // Opening the set must not have written anything.
    expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method)).toBe(
      false
    )

    await user.click(within(live).getByRole('button', { name: 'Remove' }))

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            url === '/api/admin/weight-room/sets/slot-set-1' &&
            (init as RequestInit | undefined)?.method === 'DELETE'
        )
      ).toBe(true)
    )
    expect(within(live).queryByTestId('set-edit-form')).not.toBeInTheDocument()
  })
})

describe('LogDataIsland — overlapping refetches', () => {
  it('keeps the newer read when a live-workout refetch lands after a quick-log one', async () => {
    // The UI interleaving that makes `refetch`'s own request-id check live.
    // The live panel (#376) holds its *own* busy flag, not the island's, so
    // while it waits on its post-write refetch the quick-log buttons stay
    // enabled. A quick-log tap in that window starts a second refetch; if the
    // live panel's older read resolves last, it must not paint over the newer
    // one.
    const user = userEvent.setup()
    fetchMock.mockImplementation(async (url: string) => ({
      ok: true,
      // The open-session probe finds nothing, before and after the start, so
      // the panel stays on its start form and the test needs no session shape.
      json: async () => (url === '/api/admin/weight-room/workouts?open=true' ? null : {}),
    }))

    let resolveStale: (v: WeightRoomData) => void = () => {}
    const stalePending = new Promise<WeightRoomData>(r => {
      resolveStale = r
    })
    const fresh = fixture()
    fresh.sets = [
      ...fresh.sets,
      { id: 'set-2', logged_at: `${PAST_DAY}T20:00:00Z`, exercise: 'pullups', reps: 10 },
    ]
    getWeightRoomDataMock
      .mockResolvedValueOnce(fixture()) // mount
      .mockReturnValueOnce(stalePending) // the live panel's refetch, held open
      .mockResolvedValueOnce(fresh) // the quick-log refetch, which lands first

    render(<LogDataIsland />)
    await selectDay(PAST_DAY)
    await screen.findByTestId('set-row-set-1')

    await user.click(await screen.findByRole('button', { name: /^start$/i }))
    await waitFor(() => expect(getWeightRoomDataMock).toHaveBeenCalledTimes(2))

    const quickLog = await screen.findByTestId('quick-log-pullups-10')
    expect(quickLog).toBeEnabled()
    await user.click(quickLog)
    expect(await screen.findByTestId('set-row-set-2')).toBeInTheDocument()

    // Drained inside `act` so the stale `setData` has definitely run before the
    // assertion, rather than a `waitFor` passing before it is processed.
    await act(async () => {
      resolveStale(fixture())
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(screen.getByTestId('set-row-set-2')).toBeInTheDocument()
  })
})
