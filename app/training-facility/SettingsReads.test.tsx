import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import WeightSettings from './weight-room/settings/page'
import MileageSettings from './gym/otf/settings/page'

const requireAdminPage = vi.hoisted(() => vi.fn())
const getOtfMileageAwardsServer = vi.hoisted(() => vi.fn())
const reads = vi.hoisted(() => ({
  getWeightRoomDataServer: vi.fn(),
  getWeightRoomAchievementsServer: vi.fn(),
  getWeightRoomExercisesServer: vi.fn(),
  getWorkoutTemplatesServer: vi.fn(),
}))
vi.mock('@/lib/auth/require-admin-page', () => ({ requireAdminPage }))
vi.mock('@/lib/data/otf-server', () => ({ getOtfMileageAwardsServer }))
vi.mock('@/lib/data/weight-room-server', () => reads)
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  notFound: () => {
    throw new Error('404')
  },
}))
vi.mock('@/components/training-facility/gym/OtfMileageAwardsSettings', () => ({
  OtfMileageAwardsSettings: () => 'Mileage editor',
}))
vi.mock('@/components/training-facility/weight-room/StrengthSettings', () => ({
  StrengthSettings: () => 'Goals editor',
}))
vi.mock('@/components/training-facility/weight-room/AchievementSettings', () => ({
  AchievementSettings: () => 'Trophy editor',
}))
vi.mock('@/components/training-facility/weight-room/TemplateBuilder', () => ({
  TemplateBuilder: () => 'Template editor',
}))
vi.mock('@/components/training-facility/weight-room/MonthlyFocusSettings', () => ({
  MonthlyFocusSettings: () => 'Focus editor',
}))
vi.mock('@/components/training-facility/weight-room/ExerciseCatalogSettings', () => ({
  ExerciseCatalogSettings: () => 'Catalog editor',
}))

describe('owner settings', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', 'true')
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM', 'true')
    for (const read of Object.values(reads)) read.mockResolvedValue([])
    reads.getWeightRoomDataServer.mockResolvedValue(null)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })
  it.each([WeightSettings, MileageSettings])(
    'requires an owner before any editor read',
    async visit => {
      requireAdminPage.mockRejectedValueOnce(new Error('404'))
      await expect(visit()).rejects.toThrow('404')
      for (const read of [...Object.values(reads), getOtfMileageAwardsServer])
        expect(read).not.toHaveBeenCalled()
    }
  )
  it('gates settings independently when gym and weights flags differ', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', 'false')
    await expect(MileageSettings()).rejects.toThrow('404')
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_GYM', 'true')
    vi.stubEnv('NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM', 'false')
    await expect(WeightSettings()).rejects.toThrow('404')
    expect(requireAdminPage).not.toHaveBeenCalled()
  })
  it('blocks editing unconfirmed goals and keeps the independent template editor', async () => {
    reads.getWeightRoomDataServer.mockRejectedValueOnce(new Error('Unavailable'))
    render(await WeightSettings())
    expect(screen.getByText('Template editor')).toBeVisible()
    for (const name of ['Goals', 'Focus', 'Catalog', 'Trophy'])
      expect(screen.queryByText(name + ' editor')).toBeNull()
  })
  it('blocks template and focus pickers if the exercise catalog is unavailable', async () => {
    reads.getWeightRoomExercisesServer.mockRejectedValueOnce(new Error('Unavailable'))
    render(await WeightSettings())
    expect(screen.getByText('Goals editor')).toBeVisible()
    expect(screen.getByText('Trophy editor')).toBeVisible()
    for (const name of ['Focus', 'Catalog', 'Template'])
      expect(screen.queryByText(name + ' editor')).toBeNull()
  })
  it('hides the mileage editor when its read fails', async () => {
    getOtfMileageAwardsServer.mockRejectedValueOnce(new Error('Unavailable'))
    render(await MileageSettings())
    expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible()
    expect(screen.queryByText('Mileage editor')).toBeNull()
  })
  it('allows editing a genuinely empty milestone ladder', async () => {
    getOtfMileageAwardsServer.mockResolvedValueOnce([])
    render(await MileageSettings())
    expect(screen.getByText('Mileage editor')).toBeVisible()
  })
})
