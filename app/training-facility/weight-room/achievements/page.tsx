import {
  isAdminRequest,
  getWeightRoomAchievementsServer,
  getWeightRoomDataServer,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import type { JSX } from 'react'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { TrophyRoom } from '@/components/training-facility/weight-room/TrophyRoom'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import { buildAchievementBoard } from '@/lib/training-facility/achievements'

/**
 * Weight Room Trophy Room (#336) — the "grease the groove" achievement wall.
 *
 * Public route, mirroring History: anyone can read the wall; admin gating only
 * applies to writes (editing the ladder happens on the Settings page). Server
 * Component because the badge resolution is a pure function of two server-side
 * reads — nothing here needs interactivity, so no badge math ships to the
 * browser.
 *
 * Failed reads show a retry message. A successful empty ladder has its own empty state.
 */
export default async function WeightRoomAchievementsPage(): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  // `isAdmin` is resolved here rather than by the sub-nav so this page ships
  // no browser Supabase client — see WeightRoomSubNavProps.isAdmin (#345).
  const [data, achievements, isAdmin] = await Promise.all([
    getWeightRoomDataServer().catch(() => undefined),
    getWeightRoomAchievementsServer().catch(() => undefined),
    isAdminRequest().catch(() => false),
  ])

  const view = buildAchievementBoard(
    data?.sets ?? [],
    data?.goals ?? [],
    achievements ?? [],
    data?.exercises ?? [],
    undefined,
    data?.monthly_focus ?? []
  )

  return (
    <TrainingPage
      title="Trophy Room"
      art="trophy"
      navigation={<WeightRoomSubNav active="achievements" isAdmin={isAdmin} />}
    >
      <TrainingPreviewNotice />

      <div className="mt-10 pb-16">
        {data === undefined || achievements === undefined ? (
          <p role="alert">
            The trophy wall couldn’t load.{' '}
            <a className="underline" href="/training-facility/weight-room/achievements">
              Try again
            </a>
          </p>
        ) : (
          <TrophyRoom view={view} />
        )}
      </div>
    </TrainingPage>
  )
}
