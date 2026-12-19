import {
  isAdminRequest,
  getWeightRoomWorkoutsServer,
  getWorkoutTemplatesServer,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import type { JSX } from 'react'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { ProgramPanel } from '@/components/training-facility/weight-room/ProgramPanel'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import { buildProgramSummary } from '@/lib/training-facility/training-program'

/**
 * The training programme (#436) — which template ran when, and how well the
 * rotation held.
 *
 * A different altitude from every other Weight Room surface: not one session,
 * not one movement, but the *plan* behind sixteen months of them. It only
 * became answerable with #400, which imported 133 templated sessions from the
 * Apple Notes archive.
 *
 * Deliberately says nothing about the current era. Today's training is
 * grease-the-groove with no template at all, so there is no rotation to report
 * — and the page says that outright rather than drawing an empty one.
 *
 * Public and read-only, like the rest of the room.
 */
export default async function WeightRoomProgramPage(): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  // Falling back to an empty read matches every other Weight Room page, but
  // this one's empty state makes a *claim* — that training isn't run against a
  // programme — and a failed read must not be allowed to assert it. Settled
  // results keep the difference between "nothing to show" and "couldn't look".
  const [workoutsRead, templatesRead, isAdmin] = await Promise.all([
    getWeightRoomWorkoutsServer().then(
      value => ({ ok: true as const, value }),
      () => ({ ok: false as const, value: [] })
    ),
    getWorkoutTemplatesServer().then(
      value => ({ ok: true as const, value }),
      () => ({ ok: false as const, value: [] })
    ),
    isAdminRequest().catch(() => false),
  ])

  const readFailed = !workoutsRead.ok || !templatesRead.ok
  const summary = buildProgramSummary(workoutsRead.value, templatesRead.value)

  return (
    <TrainingPage
      title="The Rotation"
      art="weights"
      subtitle="How often I ran each workout, in what order and for how long."
      navigation={<WeightRoomSubNav active="program" isAdmin={isAdmin} />}
    >
      <TrainingPreviewNotice />

      <div className="mt-8 pb-16">
        {readFailed && summary === null ? (
          <p
            data-testid="program-unavailable"
            className="rounded-[1.2rem] border border-white/10 bg-white/5 p-6 text-center text-sm text-[#e8d5be]/70"
          >
            Couldn&rsquo;t load the training log just now, so there&rsquo;s nothing to describe yet.
            Try again in a moment.
          </p>
        ) : summary === null ? (
          <p
            data-testid="program-empty"
            className="rounded-[1.2rem] border border-white/10 bg-white/5 p-6 text-center text-sm text-[#e8d5be]/70"
          >
            No session names a template yet. Current training is logged set by set rather than
            against a programme, so there is no rotation to describe.
          </p>
        ) : (
          <ProgramPanel summary={summary} />
        )}
      </div>
    </TrainingPage>
  )
}
