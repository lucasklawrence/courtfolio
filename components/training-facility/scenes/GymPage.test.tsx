import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import GymPage from '@/app/training-facility/gym/page'
import { CARDIO_DEMO_DATA } from '@/constants/cardio-demo-fixture'

const refresh = vi.hoisted(() => vi.fn())
const read = vi.hoisted(() => vi.fn())
vi.mock('@/app/training-facility/_preview/reads', () => ({
  getCardioDataServer: read,
  TrainingPreviewNotice: () => null,
}))
vi.mock('@/components/court/type', () => ({ arcade: { variable: 'arcade' } }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh }),
  usePathname: () => '/training-facility/gym',
  useSearchParams: () => new URLSearchParams(),
}))

async function visit(params: Record<string, string> = {}) {
  render(await GymPage({ searchParams: Promise.resolve(params) }))
  return within(screen.getByRole('group', { name: /The Gym/ }))
}

describe('gym wall', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', 'true')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('keeps station links available and leaves unreported readings blank', async () => {
    read.mockResolvedValueOnce(null)
    const wall = await visit()
    expect(wall.getByRole('link', { name: 'Open the treadmill detail view' })).toBeVisible()
    expect(wall.getAllByText('—')).toHaveLength(5)
    expect(screen.getByText('No cardio data imported yet')).toBeVisible()
  })

  it('shows retry instead of claiming the import is empty on failure', async () => {
    read.mockRejectedValueOnce(new Error('Unavailable'))
    const wall = await visit()
    expect(wall.getAllByText('—')).toHaveLength(5)
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(refresh).toHaveBeenCalledOnce()
    expect(screen.queryByText('No cardio data imported yet')).toBeNull()
  })

  it('labels samples when explicitly requested', async () => {
    read.mockResolvedValueOnce(null)
    await visit({ preview: 'demo' })
    expect(screen.getByText('Preview — sample data')).toBeVisible()
  })

  it('keeps missing measurements blank on partially populated walls', async () => {
    read.mockResolvedValueOnce({
      ...CARDIO_DEMO_DATA,
      sessions: [
        { ...CARDIO_DEMO_DATA.sessions[0], date: new Date(Date.now() - 86400000).toISOString() },
      ],
      resting_hr_trend: [],
      vo2max_trend: [],
    })
    const wall = await visit({ preview: 'demo' })
    expect(screen.queryByText('Preview — sample data')).toBeNull()
    expect(wall.getAllByText('—')).toHaveLength(2)
  })
})
