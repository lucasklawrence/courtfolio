import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as reads from './reads'

const live = vi.hoisted(() => ({
  probe: vi.fn(),
  connection: vi.fn(),
  isAdminRequest: vi.fn(),
  getWeightRoomDataServer: vi.fn(),
  getCardioSession: vi.fn(),
}))

vi.mock('next/server', () => ({ connection: live.connection }))
vi.mock('@/lib/auth/admin-session', () => ({ isAdminRequest: live.isAdminRequest }))
vi.mock('@/lib/data/weight-room-server', () => ({
  getWeightRoomDataServer: live.getWeightRoomDataServer,
  getWeightRoomAchievementsServer: vi.fn(),
  getWeightRoomExercisesServer: vi.fn(),
  getWeightRoomWorkoutsServer: vi.fn(),
  getWorkoutTemplatesServer: vi.fn(),
}))
vi.mock('@/lib/data/cardio-server', () => ({
  getCardioDataServer: vi.fn(),
  getCardioSession: live.getCardioSession,
}))
vi.mock('@/lib/data/otf-server', () => ({
  getOtfDataServer: vi.fn(),
  getOtfMileageAwardsServer: vi.fn(),
}))
vi.mock('@/lib/data/movement-server', () => ({ getMovementBenchmarksServer: vi.fn() }))

describe('Training Facility preview reads', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL_ENV', 'preview')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://tztrsfefesacnbreerhp.supabase.co')
    vi.stubGlobal('fetch', live.probe)
    live.isAdminRequest.mockResolvedValue(true)
    live.getWeightRoomDataServer.mockResolvedValue(null)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  it('leaves production reads and authorization alone without probing staging', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    live.probe.mockRejectedValue({ code: 'ENOTFOUND' })
    expect(await reads.getWeightRoomDataServer()).toBeNull()
    expect(await reads.isAdminRequest()).toBe(true)
    expect(await reads.TrainingPreviewNotice()).toBeNull()
    expect(live.probe).not.toHaveBeenCalled()
    expect(live.connection).not.toHaveBeenCalled()
  })

  it('shows labeled read-only samples only when the preview host is missing', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-07-17T12:00:00Z') })
    live.probe.mockRejectedValue({ code: 'ENOTFOUND' })
    expect((await reads.getWeightRoomDataServer())?.sets.length).toBeGreaterThan(0)
    expect((await reads.getWeightRoomAchievementsServer()).length).toBeGreaterThan(0)
    expect((await reads.getOtfDataServer())?.sessions.length).toBeGreaterThan(0)
    const cardio = await reads.getCardioDataServer()
    const session = cardio?.sessions[0]
    expect.assert(session)
    expect(await reads.getCardioSession(session.date)).toMatchObject({ session })
    expect(await reads.isAdminRequest()).toBe(false)
    render(await reads.TrainingPreviewNotice())
    expect(screen.getByRole('note')).toHaveTextContent(/sample data.*read-only/i)
    expect(live.probe).toHaveBeenCalledWith(
      'https://tztrsfefesacnbreerhp.supabase.co/auth/v1/health',
      expect.objectContaining({ method: 'HEAD', cache: 'no-store' })
    )
    expect(live.getWeightRoomDataServer).not.toHaveBeenCalled()
    expect(live.getCardioSession).not.toHaveBeenCalled()
    expect(live.isAdminRequest).not.toHaveBeenCalled()
  })

  it('does not substitute samples when the preview has no configured URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', undefined)
    expect(await reads.getWeightRoomDataServer()).toBeNull()
    expect(await reads.TrainingPreviewNotice()).toBeNull()
    expect(live.probe).not.toHaveBeenCalled()
  })

  it('forwards session arguments and owner access on a reachable preview', async () => {
    live.probe.mockResolvedValue({ status: 200 })
    const detail = { samples: [] }
    live.getCardioSession.mockResolvedValue(detail)
    const date = '2026-01-01T16:00:00Z'
    expect(await reads.getCardioSession(date)).toBe(detail)
    expect(live.getCardioSession).toHaveBeenCalledWith(date)
    expect(await reads.isAdminRequest()).toBe(true)
    expect(live.isAdminRequest).toHaveBeenCalledOnce()
    expect(await reads.TrainingPreviewNotice()).toBeNull()
  })

  it.each([200, 401, 403, 429])('preserves empty reads and errors after a %s', async status => {
    live.probe.mockResolvedValue({ status })
    expect(await reads.TrainingPreviewNotice()).toBeNull()
    expect(await reads.getWeightRoomDataServer()).toBeNull()
    const error = new Error('Access denied')
    live.getWeightRoomDataServer.mockRejectedValueOnce(error)
    await expect(reads.getWeightRoomDataServer()).rejects.toBe(error)
  })

  it.each([404, 503, 504])('recognizes an offline staging gateway returning %s', async status => {
    live.probe.mockResolvedValue({ status })
    expect(await reads.isTrainingPreviewOffline()).toBe(true)
  })

  it('never probes another host, even when deployed as a preview', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://other.supabase.co')
    expect(await reads.isTrainingPreviewOffline()).toBe(false)
    expect(live.probe).not.toHaveBeenCalled()
  })

  it('allows a staging deployment without Vercel system variables', async () => {
    vi.stubEnv('VERCEL_ENV', undefined)
    live.probe.mockRejectedValue(new Error('Unreachable'))
    expect(await reads.isTrainingPreviewOffline()).toBe(true)
  })
})
