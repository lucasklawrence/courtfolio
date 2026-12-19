import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as reads from './reads'

const live = vi.hoisted(() => ({
  lookup: vi.fn(),
  connection: vi.fn(),
  isAdminRequest: vi.fn(),
  getWeightRoomDataServer: vi.fn(),
  getCardioSession: vi.fn(),
}))

vi.mock('node:dns/promises', () => ({ default: { lookup: live.lookup }, lookup: live.lookup }))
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
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://staging.example.invalid:8443')
    live.isAdminRequest.mockResolvedValue(true)
    live.getWeightRoomDataServer.mockResolvedValue(null)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.resetAllMocks()
  })

  it('leaves production reads and authorization alone without probing DNS', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    live.lookup.mockRejectedValue({ code: 'ENOTFOUND' })
    expect(await reads.getWeightRoomDataServer()).toBeNull()
    expect(await reads.isAdminRequest()).toBe(true)
    expect(await reads.TrainingPreviewNotice()).toBeNull()
    expect(live.lookup).not.toHaveBeenCalled()
    expect(live.connection).not.toHaveBeenCalled()
  })

  it('shows labeled read-only samples only when the preview host is missing', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-07-17T12:00:00Z') })
    live.lookup.mockRejectedValue({ code: 'ENOTFOUND' })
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
    expect(live.lookup).toHaveBeenCalledWith('staging.example.invalid')
    expect(live.getWeightRoomDataServer).not.toHaveBeenCalled()
    expect(live.getCardioSession).not.toHaveBeenCalled()
    expect(live.isAdminRequest).not.toHaveBeenCalled()
  })

  it('does not substitute samples when the preview has no configured URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', undefined)
    expect(await reads.getWeightRoomDataServer()).toBeNull()
    expect(await reads.TrainingPreviewNotice()).toBeNull()
    expect(live.lookup).not.toHaveBeenCalled()
  })

  it('forwards session arguments and owner access on a reachable preview', async () => {
    live.lookup.mockResolvedValue({ address: '192.0.2.1', family: 4 })
    const detail = { samples: [] }
    live.getCardioSession.mockResolvedValue(detail)
    const date = '2026-01-01T16:00:00Z'
    expect(await reads.getCardioSession(date)).toBe(detail)
    expect(live.getCardioSession).toHaveBeenCalledWith(date)
    expect(await reads.isAdminRequest()).toBe(true)
    expect(live.isAdminRequest).toHaveBeenCalledOnce()
    expect(await reads.TrainingPreviewNotice()).toBeNull()
  })

  it.each(['EAI_AGAIN', 'ETIMEDOUT', 'EACCES'])(
    'preserves empty reads and errors after %s',
    async code => {
      live.lookup.mockRejectedValue({ code })
      expect(await reads.TrainingPreviewNotice()).toBeNull()
      expect(await reads.getWeightRoomDataServer()).toBeNull()
      const error = new Error('Access denied')
      live.getWeightRoomDataServer.mockRejectedValueOnce(error)
      await expect(reads.getWeightRoomDataServer()).rejects.toBe(error)
    }
  )
})
