import {
  isAdminRequest,
  getWeightRoomDataServer,
  getWeightRoomExercisesServer,
  getWeightRoomWorkoutsServer,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import type { JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { PreviewModeBadge } from '@/components/training-facility/shared/PreviewModeBadge'
import { ExerciseProgressionPanel } from '@/components/training-facility/weight-room/ExerciseProgressionPanel'
import { ThenVsNowPanel } from '@/components/training-facility/weight-room/ThenVsNowPanel'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { buildWeightRoomDemoData, buildWorkoutDemoData } from '@/constants/weight-room-demo-fixture'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import {
  buildEraComparison,
  eraIsImported,
  isCurrentEra,
  latestLoggedDay,
} from '@/lib/training-facility/era-comparison'
import {
  buildExerciseProgression,
  buildSetDetailCoverage,
} from '@/lib/training-facility/exercise-progression'
import { buildExerciseLabels, slugLabel } from '@/lib/training-facility/exercise-labels'
import { isPreviewDemoActive } from '@/lib/training-facility/preview-param'

/** Route + search params for the per-exercise trend. */
interface PageProps {
  /** Async per-request route params (Next 15+). `slug` is the movement's catalog slug. */
  params: Promise<{ slug: string }>
  /** Async per-request search params; only `preview` is consumed. */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** History route, for the breadcrumb back-link. */
const HISTORY_ROUTE = '/training-facility/weight-room/history'

/**
 * Per-exercise strength view (#412) — one movement trended over time.
 *
 * Public and read-only, like the rest of the Weight Room. Reached from the
 * per-exercise rows of a workout summary and from the History view's exercise
 * cards; there's deliberately no sub-nav pill, because this is a leaf about one
 * movement rather than a section of the room.
 *
 * A movement with a catalog row but no logged sets renders an empty state rather
 * than a 404 — a movement added to the roster before its first session is a
 * normal state, not a bad URL. A slug that's in neither the log nor the catalog
 * is a bad URL, and 404s.
 */
export default async function WeightRoomExercisePage({
  params,
  searchParams,
}: PageProps): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  const [{ slug }, query, data, realExercises, realWorkouts, isAdmin] = await Promise.all([
    params,
    searchParams,
    getWeightRoomDataServer().catch(() => null),
    // The roster is read on its own rather than taken off `data.exercises`:
    // `assembleWeightRoomData` answers `null` when the sets and goals tables are
    // both empty, which would drop the catalog with them and 404 a movement that
    // is on the roster and simply hasn't been trained yet.
    getWeightRoomExercisesServer().catch(() => []),
    getWeightRoomWorkoutsServer().catch(() => []),
    isAdminRequest().catch(() => false),
  ])

  // Slugs are stored lowercase (the API lowercases on write), so a hand-typed
  // `/exercises/Pushups` should find the same movement rather than 404.
  const exercise = slug.toLowerCase()
  const realSets = data?.sets ?? []

  // Same contract as every other Weight Room surface: the fixture is reachable
  // only when the real read is empty, so it can never stand in front of real
  // training.
  //
  // Both fixtures, because this page is reached from both sides: the History
  // cards link movements that live in the grease-the-groove fixture, the workout
  // breakdown links ones that live in the gym fixture, and a preview tour
  // arriving from either must not dead-end on a 404. It also means the demo
  // shows both registers — bodyweight reps and loaded work whose low-rep sets
  // are, for now, the only thing the estimated-1RM overlay has to draw.
  const isPreviewMode = realSets.length === 0 && isPreviewDemoActive(query.preview)
  const grooveDemo = isPreviewMode ? buildWeightRoomDemoData() : null
  const workoutDemo = isPreviewMode ? buildWorkoutDemoData() : null

  const sets = isPreviewMode
    ? [...(grooveDemo?.sets ?? []), ...(workoutDemo?.sets ?? [])]
    : realSets
  const exercises = workoutDemo?.exercises ?? realExercises
  const goals = grooveDemo?.goals ?? data?.goals ?? []
  const workouts = workoutDemo?.workouts ?? realWorkouts

  const progression = buildExerciseProgression(exercise, sets, exercises, workouts)
  const catalogRow = exercises.find(e => e.slug === exercise)
  const goal = goals.find(g => g.exercise === exercise)
  if (progression === null && catalogRow === undefined) notFound()

  // Catalog first, then the label joined onto a goal, then the slug (#384) — the
  // grease-the-groove movements carry no catalog row of their own.
  const displayName = slugLabel(exercise, goal, buildExerciseLabels(exercises))
  const coverage = buildSetDetailCoverage(progression?.points[0]?.dayKey ?? null, workouts, sets)
  // Null for a movement trained continuously, which is most of them — the panel
  // only appears where the imported archive actually gives something to compare
  // the current stretch against (#400).
  const eraComparison = progression === null ? null : buildEraComparison(progression)
  // Currency is judged against the whole log's most recent training day, not
  // this movement's own — otherwise every movement would look current relative
  // to itself, which is exactly the claim #441 is about.
  const latestDay = latestLoggedDay(sets, workouts)
  // The movement's own color where it has a daily goal, so the trend matches the
  // ring and heatmap it's already drawn in elsewhere. Gym lifts have no goal and
  // fall back to the panel's default.
  const goalColor = goal?.color

  return (
    <TrainingPage
      title={displayName}
      art="weights"
      subtitle="My top set, estimated max and rep count for each day I trained this movement."
      navigation={<WeightRoomSubNav active="exercises" isAdmin={isAdmin} />}
      breadcrumb={
        <Link href={isPreviewMode ? `${HISTORY_ROUTE}?preview=demo` : HISTORY_ROUTE}>History</Link>
      }
    >
      <TrainingPreviewNotice />

      {isPreviewMode ? (
        <div className="mt-6">
          <PreviewModeBadge description="This movement’s history is illustrative — not Lucas’s real training log." />
        </div>
      ) : null}

      <div className="mt-8 pb-16">
        {progression === null ? (
          <p
            data-testid="exercise-progression-empty"
            className="rounded-[1.2rem] border border-white/10 bg-white/5 p-6 text-center text-sm text-[#e8d5be]/70"
          >
            No {displayName} sets logged yet. This movement is on the roster; the trend starts at
            its first recorded set.
          </p>
        ) : (
          <div className="flex flex-col gap-8">
            {eraComparison === null ? null : (
              <ThenVsNowPanel
                comparison={eraComparison}
                displayName={displayName}
                earlierEraImported={eraIsImported(eraComparison.then, exercise, sets)}
                currentEraImported={eraIsImported(eraComparison.now, exercise, sets)}
                laterEraIsCurrent={isCurrentEra(eraComparison.now, latestDay)}
              />
            )}
            <ExerciseProgressionPanel
              progression={progression}
              displayName={displayName}
              coverage={coverage}
              {...(goalColor === undefined ? {} : { accentColor: goalColor })}
            />
          </div>
        )}
      </div>
    </TrainingPage>
  )
}
