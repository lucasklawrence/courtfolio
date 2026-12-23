import { TrainingPreviewNotice } from '@/app/training-facility/_preview/reads'
import {
  readWorkoutLog,
  UnavailableWorkoutLog,
} from '@/app/training-facility/weight-room/_workout-log'
import type { JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { PreviewModeBadge } from '@/components/training-facility/shared/PreviewModeBadge'
import { DropSetPlanPanel } from '@/components/training-facility/weight-room/DropSetPlanPanel'
import {
  ExerciseProgressionPanel,
  exerciseTrendHref,
} from '@/components/training-facility/weight-room/ExerciseProgressionPanel'
import { TemplateCompositionPanel } from '@/components/training-facility/weight-room/TemplateCompositionPanel'
import { TemplateRunCharts } from '@/components/training-facility/weight-room/TemplateRunCharts'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import { formatDayKey } from '@/lib/training-facility/day-keys'
import { buildDropSetComparisons } from '@/lib/training-facility/drop-set-plan'
import {
  buildExerciseProgression,
  buildSetDetailCoverage,
} from '@/lib/training-facility/exercise-progression'
import { buildExerciseLabels, slugLabel } from '@/lib/training-facility/exercise-labels'
import {
  buildTemplateHistory,
  resolveTemplate,
  templateRunIds,
} from '@/lib/training-facility/template-history'
import { buildWorkoutHistory } from '@/lib/training-facility/workout-stats'

/** Route + search params for the per-template view. */
interface PageProps {
  /** Async per-request route params (Next 15+). `slug` names the template. */
  params: Promise<{ slug: string }>
  /** Async per-request search params; only `preview` is consumed. */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** Session log route, for the breadcrumb back-link. */
const WORKOUTS_ROUTE = '/training-facility/weight-room/workouts'

/**
 * A movement needs two training days before a trend means anything; below that
 * the panel renders its own single-day note instead of a collapsed axis.
 */
const MIN_PANEL_DAYS = 2

/**
 * Per-template view (#446) — one workout, trended as a workout.
 *
 * The room could already show a movement over time (#412) and a single session
 * in detail (#377), but the unit training is actually *planned* in sat between
 * them: "how is Chest Day 1 going" meant opening four movement pages and doing
 * the joining by eye.
 *
 * A template with a drop-set slot also gets its prescribed rack beside what each
 * session ran (#440).
 *
 * Two halves. The whole-workout charts treat each run as one point — tonnage,
 * volume, duration — and the per-movement panels below reuse the #412 trend,
 * narrowed to the sets logged *in this workout*, so a lift that also appears
 * elsewhere trends here only on the days this session ran it.
 *
 * A leaf page, like the per-exercise view: no sub-nav pill, because it's about
 * one workout rather than a section of the room.
 */
export default async function WeightRoomTemplatePage({
  params,
  searchParams,
}: PageProps): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  const [{ slug }, query] = await Promise.all([params, searchParams])
  const { isAdmin, isPreviewMode, log } = await readWorkoutLog(query.preview)
  if (!log) return <UnavailableWorkoutLog isAdmin={isAdmin} />
  const { workouts, sets, templates, exercises } = log

  // Slugs are derived from the name at request time, so match case-insensitively
  // — a hand-typed `/templates/Chest-Day-1` should find the same workout.
  const template = resolveTemplate(slug.toLowerCase(), templates)
  if (template === null) notFound()

  const history = buildWorkoutHistory(workouts, sets, templates, exercises)
  const templateHistory = buildTemplateHistory(template, history)
  const runIds = templateRunIds(templateHistory)

  // Narrowed to this workout's own sessions, so a movement that also runs
  // elsewhere trends here only on the days this template ran it. Loose sets
  // carry no `workout_id` and are excluded by the same test.
  const templateSets = sets.filter(
    set => set.workout_id !== undefined && runIds.has(set.workout_id)
  )
  const exerciseLabels = buildExerciseLabels(exercises)
  // Prescribed rack against what each session ran (#440). Empty for a template
  // with no drop-set slot, which is most of them.
  const dropSets = buildDropSetComparisons(template, workouts, sets)

  const panels = templateHistory.movements
    .map(movement => ({
      movement,
      progression: buildExerciseProgression(
        movement.exercise,
        templateSets,
        exercises,
        workouts.filter(workout => runIds.has(workout.id))
      ),
    }))
    .filter(entry => (entry.progression?.points.length ?? 0) >= MIN_PANEL_DAYS)

  const ranged =
    templateHistory.firstDayKey === ''
      ? null
      : `${formatDayKey(templateHistory.firstDayKey, { month: 'short', year: 'numeric' })} – ${formatDayKey(
          templateHistory.lastDayKey,
          { month: 'short', year: 'numeric' }
        )}`

  return (
    <TrainingPage
      title={template.name}
      art="weights"
      subtitle={
        templateHistory.runs.length === 0
          ? 'No sessions logged yet.'
          : `${templateHistory.runs.length} sessions${ranged === null ? '' : ` · ${ranged}`}`
      }
      navigation={<WeightRoomSubNav active="workouts" isAdmin={isAdmin} />}
      breadcrumb={
        <Link href={isPreviewMode ? `${WORKOUTS_ROUTE}?preview=demo` : WORKOUTS_ROUTE}>
          Session log
        </Link>
      }
    >
      <TrainingPreviewNotice />

      {isPreviewMode ? (
        <div className="mt-6">
          <PreviewModeBadge description="These sessions are illustrative — not Lucas’s real training log." />
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-8 pb-16" data-testid={`template-${template.id}`}>
        <TemplateRunCharts
          history={templateHistory}
          {...(template.color === undefined ? {} : { accentColor: template.color })}
        />

        <TemplateCompositionPanel
          history={templateHistory}
          exerciseLabels={exerciseLabels}
          exerciseHref={slug => exerciseTrendHref(slug, isPreviewMode)}
        />

        {dropSets.map(comparison => (
          <DropSetPlanPanel
            key={comparison.slotId}
            comparison={comparison}
            displayName={slugLabel(comparison.exercise, undefined, exerciseLabels)}
            exerciseName={slug => slugLabel(slug, undefined, exerciseLabels)}
            workoutHref={id =>
              isPreviewMode ? `${WORKOUTS_ROUTE}/${id}?preview=demo` : `${WORKOUTS_ROUTE}/${id}`
            }
          />
        ))}

        {panels.length > 0 ? (
          <section className="flex flex-col gap-8" data-testid="template-movement-panels">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.28em] text-amber-300/80">
              Movement by movement
            </h2>
            {panels.map(({ movement, progression }) =>
              progression === null ? null : (
                <ExerciseProgressionPanel
                  key={movement.exercise}
                  progression={progression}
                  displayName={slugLabel(movement.exercise, undefined, exerciseLabels)}
                  coverage={buildSetDetailCoverage(
                    progression.points[0]?.dayKey ?? null,
                    workouts.filter(workout => runIds.has(workout.id)),
                    templateSets
                  )}
                  {...(template.color === undefined ? {} : { accentColor: template.color })}
                />
              )
            )}
          </section>
        ) : null}
      </div>
    </TrainingPage>
  )
}
