import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { CARDIO_DEMO_DATA } from '@/constants/cardio-demo-fixture'
import type { CardioData } from '@/types/cardio'

import { StairDetailView } from './StairDetailView'

/**
 * Wiring tests for the Stair detail view's empty-state preview
 * affordance (#162). Stair is the representative cardio surface —
 * Treadmill / Track / AllCardioOverview share the same hook + same
 * shared-component imports, so confirming the Stair plumbing is enough
 * to pin the pattern. The hook's decision logic is covered separately
 * in `lib/training-facility/use-cardio-preview.test.ts`.
 *
 * Heavy chart children are stubbed to keep the test focused on the
 * branch decisions (badge rendered, CTA rendered, neither). The point
 * is not to render real SVGs — those have their own coverage.
 *
 * Cardio data arrives as a prop now that the page reads it server-side (#345),
 * so there is no reader to mock and nothing async to settle.
 */

const searchParamsMock = vi.fn<() => URLSearchParams>(() => new URLSearchParams())
const pathnameMock = vi.fn<() => string>(() => '/training-facility/gym/stair')
const routerReplaceMock = vi.fn<(href: string) => void>()
vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsMock(),
  usePathname: () => pathnameMock(),
  useRouter: () => ({ replace: routerReplaceMock, push: vi.fn(), prefetch: vi.fn() }),
}))

// Stub the chart children — they're not the subject of this test.
vi.mock('./HrZoneBars', () => ({ HrZoneBars: () => null }))
vi.mock('./AvgHrBars', () => ({ AvgHrBars: () => null }))
vi.mock('./TrainingLoadChart', () => ({ TrainingLoadChart: () => null }))
vi.mock('./PersonalBests', () => ({ PersonalBests: () => null }))
vi.mock('./MaxHrControl', () => ({ MaxHrControl: () => null }))
vi.mock('@/components/training-facility/shared/CardioStatsCards', () => ({
  CardioStatsCards: () => null,
}))

const populatedStair: CardioData = {
  imported_at: '2026-01-01T00:00:00Z',
  sessions: [
    {
      date: '2026-01-01T00:00:00Z',
      activity: 'stair',
      duration_seconds: 1500,
      avg_hr: 150,
      max_hr: 170,
    },
  ],
  resting_hr_trend: [],
  vo2max_trend: [],
}

const populatedRunningOnly: CardioData = {
  imported_at: '2026-01-01T00:00:00Z',
  sessions: [
    {
      date: '2026-01-01T00:00:00Z',
      activity: 'running',
      duration_seconds: 1500,
      avg_hr: 150,
      max_hr: 170,
    },
  ],
  resting_hr_trend: [],
  vo2max_trend: [],
}

beforeEach(() => {
  searchParamsMock.mockReset()
  searchParamsMock.mockReturnValue(new URLSearchParams())
  pathnameMock.mockReset()
  pathnameMock.mockReturnValue('/training-facility/gym/stair')
  routerReplaceMock.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('StairDetailView preview wiring (#162)', () => {
  it('shows the empty-state CTA when no stair sessions and no preview param', () => {
    render(<StairDetailView cardio={null} />)

    expect(screen.getByRole('link', { name: /preview with sample data/i })).toBeInTheDocument()
    // CTA href is sourced from `usePathname()` so a route move follows along.
    expect(screen.getByRole('link', { name: /preview with sample data/i })).toHaveAttribute(
      'href',
      '/training-facility/gym/stair?preview=demo'
    )
    expect(screen.queryByText(/preview — sample data/i)).not.toBeInTheDocument()
  })

  it('shows the badge and the demo fixture when preview=demo and no real stair sessions', () => {
    searchParamsMock.mockReturnValue(new URLSearchParams('preview=demo'))
    render(<StairDetailView cardio={null} />)

    expect(screen.getByText(/preview — sample data/i)).toBeInTheDocument()
    expect(document.querySelector('td time')).toBeInTheDocument()
    expect(document.querySelector('a[href*="/gym/session/"]')).toBeNull()
    expect(
      screen.queryByRole('link', { name: /preview with sample data/i })
    ).not.toBeInTheDocument()
  })

  it('shows the preview affordance when real DB has sessions but none for stair (activity scoping)', () => {
    // The hook's `requireActivity: 'stair'` path — real running data
    // shouldn't suppress the preview here because Stair has nothing
    // to render either way.
    render(<StairDetailView cardio={populatedRunningOnly} />)

    expect(screen.getByRole('link', { name: /preview with sample data/i })).toBeInTheDocument()
  })

  it('hides both preview surfaces when real stair sessions exist (real data wins)', () => {
    searchParamsMock.mockReturnValue(new URLSearchParams('preview=demo'))
    render(<StairDetailView cardio={populatedStair} />)
    fireEvent.click(screen.getByRole('radio', { name: 'All' }))
    expect(document.querySelector('a[href*="/gym/session/"]')).toBeInTheDocument()

    expect(screen.queryByText(/preview — sample data/i)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /preview with sample data/i })
    ).not.toBeInTheDocument()
  })

  it('exits preview by replacing to the bare pathname when the badge button is clicked', () => {
    searchParamsMock.mockReturnValue(new URLSearchParams('preview=demo'))
    render(<StairDetailView cardio={null} />)

    const exit = screen.getByRole('button', { name: /exit preview/i })
    exit.click()
    expect(routerReplaceMock).toHaveBeenCalledWith('/training-facility/gym/stair')
  })

  it('passes the demo fixture to downstream surfaces when in preview mode', () => {
    // Sanity check: preview mode means the badge appears AND the
    // fixture's stair sessions ought to flow through. We can't easily
    // inspect the chart children (they're mocked), so verify the
    // fixture has stair sessions to thread (regression: if the fixture
    // ever loses stair entries the demo would render empty).
    expect(CARDIO_DEMO_DATA.sessions.some(s => s.activity === 'stair')).toBe(true)
  })
})

describe('StairDetailView session log', () => {
  const withZones: CardioData = {
    ...populatedStair,
    sessions: [
      {
        ...populatedStair.sessions[0],
        hr_seconds_in_zone: { 1: 0, 2: 600, 3: 900, 4: 0, 5: 0 },
      },
    ],
  }

  it('keeps table semantics, with the zone panel behind a button and the date link its own', async () => {
    const user = userEvent.setup()
    render(<StairDetailView cardio={withZones} />)
    fireEvent.click(screen.getByRole('radio', { name: 'All' }))

    const table = within(screen.getByRole('table'))
    const row = table.getAllByRole('row')[1]
    // One cell per header, or the columns stop lining up for a screen reader.
    expect(within(row).getAllByRole('cell')).toHaveLength(table.getAllByRole('columnheader').length)

    const toggle = within(row).getByRole('button', { name: /heart-rate zones for/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    // Following the link must not also open the row.
    const link = within(row).getByRole('link')
    link.addEventListener('click', e => e.preventDefault())
    await user.click(link)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByTestId('session-row-expansion')
    expect(toggle).toHaveAttribute('aria-controls', panel.id)
    expect(panel.querySelector('td')).toHaveAttribute(
      'colspan',
      String(table.getAllByRole('columnheader').length)
    )
  })
})
