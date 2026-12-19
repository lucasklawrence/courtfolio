import {
  isAdminRequest,
  getWeightRoomDataServer,
  getWeightRoomWorkoutsServer,
  getWorkoutTemplatesServer,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import type { JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { PreviewModeBadge } from '@/components/training-facility/shared/PreviewModeBadge'
import { exerciseTrendHref } from '@/components/training-facility/weight-room/ExerciseProgressionPanel'
import { WORKOUTS_ROUTE } from '@/components/training-facility/weight-room/WorkoutHistoryList'
import { WorkoutSummaryPanel } from '@/components/training-facility/weight-room/WorkoutSummaryPanel'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { prescriptionToTemplate } from '@/lib/schemas/weight-room'
import { buildWorkoutDemoData } from '@/constants/weight-room-demo-fixture'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import { formatDayKey, safePacificDayKey } from '@/lib/training-facility/day-keys'
import { isPreviewDemoActive } from '@/lib/training-facility/preview-param'
import {
  buildWorkoutAdherence,
  buildWorkoutSummary,
  compareToPrevious,
  findPersonalBests,
  findPreviousRun,
  workoutDisplayTitle,
} from '@/lib/training-facility/workout-stats'

/** Route params for the per-workout summary. */
interface PageProps {
  /** Async per-request route params (Next 15+). */
  params: Promise<{ id: string }>
  /** Async per-request search params; only `preview` is consumed. */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * Per-workout summary (#377) — the payoff screen of the #372 arc.
 *
 * Public and read-only. Renders for any recorded session: one that ran a
 * template gets prescribed-vs-actual and a comparison against the previous run;
 * a freestyle session gets everything except those two blocks; an in-progress or
 * never-ended session gets running totals and says which it is.
 */
export default async function WeightRoomWorkoutSummaryPage({
  params,
  searchParams,
}: PageProps): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  const [{ id }, query, realWorkouts, data, realTemplates, isAdmin] = await Promise.all([
    params,
    searchParams,
    getWeightRoomWorkoutsServer().catch(() => []),
    getWeightRoomDataServer().catch(() => null),
    getWorkoutTemplatesServer().catch(() => []),
    isAdminRequest().catch(() => false),
  ])

  // Same contract as the list and every other Weight Room surface: the fixture
  // is reachable only when the real read is empty, so it can never stand in
  // front of a real session.
  const isPreviewMode = realWorkouts.length === 0 && isPreviewDemoActive(query.preview)
  const demo = isPreviewMode ? buildWorkoutDemoData() : null

  const workouts = demo?.workouts ?? realWorkouts
  const allSets = demo?.sets ?? data?.sets ?? []
  const exercises = demo?.exercises ?? data?.exercises ?? []
  const templates = demo?.templates ?? realTemplates

  const workout = workouts.find(w => w.id === id)
  if (workout === undefined) notFound()

  const workoutSets = allSets.filter(set => set.workout_id === workout.id)

  // The frozen prescription wins (#377): scoring against the live template
  // would let a later edit rewrite what this session says it prescribed. The
  // live lookup is the fallback for sessions recorded before snapshots existed,
  // and for one whose template was already gone at start.
  const template =
    workout.prescription !== undefined
      ? prescriptionToTemplate(workout.prescription)
      : workout.template_id === undefined
        ? null
        : (templates.find(t => t.id === workout.template_id) ?? null)

  const summary = buildWorkoutSummary(workout, workoutSets, exercises)
  // Adherence only means something against a prescription. A freestyle session
  // renders everything else rather than an empty "0 of 0 slots" block.
  const adherence = template === null ? null : buildWorkoutAdherence(template, workoutSets)

  const previousWorkout = findPreviousRun(workout, workouts)
  const previousSummary =
    previousWorkout === null
      ? null
      : buildWorkoutSummary(
          previousWorkout,
          allSets.filter(set => set.workout_id === previousWorkout.id),
          exercises
        )
  const comparison = compareToPrevious(summary, previousSummary)
  const personalBests = findPersonalBests(summary, allSets, exercises)

  const exerciseLabels: Record<string, string> = {}
  for (const exercise of exercises) exerciseLabels[exercise.slug] = exercise.display_name

  // Formatted off the Pacific day key, not the raw instant: this renders on a
  // UTC server, where a 10pm-Pacific session would otherwise be dated to the
  // following day and contradict the day `workoutDayKey` assigns it to.
  const startedKey = safePacificDayKey(workout.started_at)
  const startedLabel =
    startedKey === ''
      ? 'Unknown date'
      : formatDayKey(startedKey, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
  // Shared with the history row so the same session can't be titled two
  // different things on two screens (#413).
  const heading = workoutDisplayTitle(workout, template?.name ?? null)

  return (
    <TrainingPage
      title={heading}
      art="weights"
      subtitle={startedLabel}
      navigation={<WeightRoomSubNav active="workouts" isAdmin={isAdmin} />}
      breadcrumb={
        <Link href={isPreviewMode ? `${WORKOUTS_ROUTE}?preview=demo` : WORKOUTS_ROUTE}>
          Workouts
        </Link>
      }
    >
      <TrainingPreviewNotice />
      {workout.notes !== undefined ? (
        <p
          data-testid="workout-notes"
          className="mt-3 max-w-xl text-sm leading-7 text-[#e8d5be]/75"
        >
          {workout.notes}
        </p>
      ) : null}

      {isPreviewMode ? (
        <div className="mt-6">
          <PreviewModeBadge description="This session is illustrative — not one of Lucas’s real workouts." />
        </div>
      ) : null}

      <div className="mt-8 pb-16">
        <WorkoutSummaryPanel
          summary={summary}
          adherence={adherence}
          comparison={comparison}
          personalBests={personalBests}
          templateName={template?.name ?? null}
          exerciseLabels={exerciseLabels}
          // Each movement in the breakdown links to its own trend (#412). The
          // preview flag rides along so a demo tour lands on the demo trend
          // rather than on a 404 for a movement that only exists in fixtures.
          exerciseHref={slug => exerciseTrendHref(slug, isPreviewMode)}
        />
      </div>
    </TrainingPage>
  )
}
