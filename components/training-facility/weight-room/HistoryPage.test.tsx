import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import WeightRoomHistoryPage from '@/app/training-facility/weight-room/history/page'

const read = vi.hoisted(() => vi.fn())
const cardio = vi.hoisted(() => vi.fn().mockResolvedValue(null))

// Keep every server read local, including the admin-only navigation check.
vi.mock('@/app/training-facility/_preview/reads', () => ({
  getWeightRoomDataServer: read,
  getCardioDataServer: cardio,
  isAdminRequest: async () => false,
  TrainingPreviewNotice: () => null,
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/training-facility/weight-room/history',
}))

async function visit(params: Record<string, string> = {}) {
  render(await WeightRoomHistoryPage({ searchParams: Promise.resolve(params) }))
}

describe('public training history', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM', 'true')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('offers a retry with the current filters when history cannot be read', async () => {
    read.mockRejectedValueOnce(new Error('Unavailable'))
    await visit({ exercises: 'pullups', span: 'all', unrelated: 'dropped' })
    expect(screen.getByTestId('weight-room-history-error')).toBeVisible()
    expect(screen.queryByTestId('weight-room-history-empty')).toBeNull()
    expect(screen.queryByTestId('weight-room-heatmaps')).toBeNull()
    const retry = screen.getByRole('link', { name: 'Retry' }) as HTMLAnchorElement
    expect(Object.fromEntries(new URL(retry.href).searchParams)).toEqual({
      exercises: 'pullups',
      span: 'all',
    })
    expect(screen.getByRole('link', { name: 'View sample data' }).getAttribute('href')).toContain(
      'preview=demo'
    )
  })

  it('preserves a genuine empty log and keeps owner settings private', async () => {
    read.mockResolvedValueOnce(null)
    await visit()
    expect(screen.getByTestId('weight-room-history-empty')).toBeVisible()
    expect(screen.queryByTestId('weight-room-history-error')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Settings' })).toBeNull()
    expect(screen.getByTestId('eras-link')).toBeVisible()
  })

  it('labels the demo and filters its charts after a failed read', async () => {
    read.mockRejectedValueOnce(new Error('Unavailable'))
    cardio.mockResolvedValueOnce({ body_mass_trend: [{ date: '2026-05-01', value: 170 }] })
    await visit({ preview: 'demo', exercises: 'pullups' })
    expect(screen.queryByRole('heading', { name: 'Relative strength' })).toBeNull()
    expect(screen.getByText('Preview — sample data')).toBeVisible()
    expect(screen.getByRole('img', { name: 'Pullups heatmap' })).toBeVisible()
    expect(screen.queryByRole('img', { name: 'Pushups heatmap' })).toBeNull()
    expect(screen.getByTestId('heatmap-span-all').getAttribute('href')).toContain(
      'exercises=pullups'
    )
  })
})
