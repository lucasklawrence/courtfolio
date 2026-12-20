import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import SessionPage from './[started_at]/page'

const getCardioSession = vi.hoisted(() => vi.fn())
vi.mock('@/app/training-facility/_preview/reads', () => ({
  getCardioSession,
  TrainingPreviewNotice: () => null,
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  notFound: () => {
    throw new Error('404')
  },
}))
const visit = (started_at = '2026-05-12T12%3A00%3A00Z') =>
  SessionPage({ params: Promise.resolve({ started_at }) })

describe('cardio session lookup', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })
  it('keeps the feature gate and malformed timestamps ahead of any reads', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', 'false')
    await expect(visit()).rejects.toThrow('404')
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', 'true')
    await expect(visit('%')).rejects.toThrow('404')
    expect(getCardioSession).not.toHaveBeenCalled()
  })
  it('distinguishes a missing session from a rejected read', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', 'true')
    getCardioSession.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('Unavailable'))
    await expect(visit()).rejects.toThrow('404')
    render(await visit())
    expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible()
    expect(getCardioSession).toHaveBeenCalledWith('2026-05-12T12:00:00Z')
  })
})
