import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import WorkoutPage from './workouts/[id]/page'
import TemplatePage from './templates/[slug]/page'
import WorkoutsPage from './workouts/page'
import ProgramPage from './program/page'
import { readWorkoutLog } from './_workout-log'

const reads = vi.hoisted(() => ({
  getWeightRoomWorkoutsServer: vi.fn(),
  getWeightRoomDataServer: vi.fn(),
  getWorkoutTemplatesServer: vi.fn(),
  isAdminRequest: vi.fn(),
}))
vi.mock('@/app/training-facility/_preview/reads', () => ({
  ...reads,
  TrainingPreviewNotice: () => null,
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  notFound: () => {
    throw new Error('404')
  },
}))
const searchParams = Promise.resolve({})

describe('workout reads', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM', 'true')
    reads.getWeightRoomWorkoutsServer.mockResolvedValue([])
    reads.getWeightRoomDataServer.mockResolvedValue(null)
    reads.getWorkoutTemplatesServer.mockResolvedValue([])
    reads.isAdminRequest.mockResolvedValue(false)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('keeps genuine missing sessions distinct from read failures', async () => {
    await expect(
      WorkoutPage({ params: Promise.resolve({ id: 'missing' }), searchParams })
    ).rejects.toThrow('404')
    await expect(
      TemplatePage({ params: Promise.resolve({ slug: 'missing' }), searchParams })
    ).rejects.toThrow('404')
  })

  it.each([
    [
      'workout',
      () => WorkoutPage({ params: Promise.resolve({ id: 'w' }), searchParams }),
      reads.getWeightRoomWorkoutsServer,
    ],
    [
      'template',
      () => TemplatePage({ params: Promise.resolve({ slug: 't' }), searchParams }),
      reads.getWorkoutTemplatesServer,
    ],
    ['sets', () => WorkoutsPage({ searchParams }), reads.getWeightRoomDataServer],
    ['program', () => ProgramPage(), reads.getWorkoutTemplatesServer],
  ] as const)('offers a retry for failed %s reads', async (_, visit, failure) => {
    failure.mockRejectedValueOnce(new Error('Unavailable'))
    render(await visit())
    expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Settings' })).toBeNull()
  })

  it('uses an explicitly requested demo only when no live workouts are returned', async () => {
    expect((await readWorkoutLog('demo')).isPreviewMode).toBe(true)
    reads.getWeightRoomWorkoutsServer.mockResolvedValueOnce([{ id: 'w' }])
    reads.isAdminRequest.mockRejectedValueOnce(new Error('No session'))
    const result = await readWorkoutLog('demo')
    expect(result.isPreviewMode).toBe(false)
    expect(result.isAdmin).toBe(false)
    expect(result.log?.workouts).toEqual([{ id: 'w' }])
  })
})
