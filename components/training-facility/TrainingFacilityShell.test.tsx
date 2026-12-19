import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import { TrainingFacilityShell } from './TrainingFacilityShell'

// The room relies on Next's font and CSS loaders in the browser. Keep the
// flag matrix independent of those loaders in jsdom.
vi.mock('@/components/court/RoomFrame.module.css', () => ({ default: {} }))
vi.mock('@/components/court/RoomControls.module.css', () => ({ default: {} }))
vi.mock('@/components/court/LucasSprite.module.css', () => ({ default: {} }))
vi.mock('@/components/court/ZoeSprite.module.css', () => ({ default: {} }))
vi.mock('./TrainingHall.module.css', () => ({ default: {} }))
vi.mock('./PracticeSet.module.css', () => ({ default: {} }))
vi.mock('@/components/court/type', () => ({ arcade: { variable: 'arcade' } }))
vi.mock('@/components/court/useGameMotion', () => ({ useGameMotion: () => false }))

afterEach(() => {
  vi.unstubAllEnvs()
})

/** Turn on only the flags named; everything else stays off. */
function withFlags({ gym = false, weightRoom = false }: { gym?: boolean; weightRoom?: boolean }) {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', gym ? 'true' : 'false')
  vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM', weightRoom ? 'true' : 'false')
}

/** Each wing ships independently. Closed wings stay visible in the lobby without dead links. */
describe('TrainingFacilityShell doors', () => {
  it('links both wings when they are live', () => {
    withFlags({ gym: true, weightRoom: true })
    render(<TrainingFacilityShell />)
    expect(screen.getByRole('link', { name: /the gym/i })).toHaveAttribute(
      'href',
      '/training-facility/gym'
    )
    expect(screen.getByRole('link', { name: /weight room/i })).toHaveAttribute(
      'href',
      '/training-facility/weight-room'
    )
  })

  it('renders a dark wing as an inert door, not a link', () => {
    withFlags({ gym: false, weightRoom: true })
    render(<TrainingFacilityShell />)
    expect(screen.queryByRole('link', { name: /the gym/i })).not.toBeInTheDocument()
    const gym = screen.getByRole('button', { name: /the gym/i })
    expect(gym).toBeDisabled()
    expect(gym).toHaveAttribute('aria-disabled', 'true')
    // The live wing is unaffected — the flags are independent.
    expect(screen.getByRole('link', { name: /weight room/i })).toBeInTheDocument()
  })

  it('keeps the door visible so the room still reads as three wings', () => {
    withFlags({ gym: false, weightRoom: false })
    render(<TrainingFacilityShell />)
    expect(screen.getByRole('button', { name: /the gym/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /weight room/i })).toBeInTheDocument()
    // The Combine shares the lobby's own flag, so if the lobby renders at all
    // the Combine is reachable.
    expect(screen.getByRole('link', { name: /the combine/i })).toHaveAttribute(
      'href',
      '/training-facility/combine'
    )
  })

  it('says which wings are still being built', () => {
    withFlags({ gym: false, weightRoom: true })
    render(<TrainingFacilityShell />)
    expect(screen.getByText('Still building')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Still building/ })).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'The Combine' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'Weight Room' })).toBeEnabled()
  })

  it('keeps the cardio-only tracker free of strength links and the practice logger', () => {
    withFlags({ gym: true })
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TRAINING_FACILITY', 'false')
    render(<TrainingFacilityShell tracking />)
    expect(screen.getByRole('link', { name: 'OrangeTheory' })).toHaveAttribute(
      'href',
      '/training-facility/gym/otf'
    )
    expect(screen.queryByRole('button', { name: 'Try a set' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Today|Workouts|Lobby|Grind|Trophy/ })
    ).not.toBeInTheDocument()
  })

  it('offers the practice log without linking a closed gym or lobby', () => {
    withFlags({ weightRoom: true })
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TRAINING_FACILITY', 'false')
    render(<TrainingFacilityShell tracking />)
    expect(screen.getByRole('button', { name: 'Try a set' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'The Grind' })).toHaveAttribute(
      'href',
      '/training-facility/weight-room/history'
    )
    expect(screen.queryByRole('link', { name: /OrangeTheory|Gym|Lobby/ })).not.toBeInTheDocument()
  })
})
