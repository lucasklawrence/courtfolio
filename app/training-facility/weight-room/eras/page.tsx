import {
  isAdminRequest,
  getWeightRoomDataServer,
  getWeightRoomExercisesServer,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import type { JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { PreviewModeBadge } from '@/components/training-facility/shared/PreviewModeBadge'
import { EraCadenceChart } from '@/components/training-facility/weight-room/EraCadenceChart'
import { EraContrastPanel } from '@/components/training-facility/weight-room/EraContrastPanel'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { buildWeightRoomDemoData, buildWorkoutDemoData } from '@/constants/weight-room-demo-fixture'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import { buildExerciseLabels } from '@/lib/training-facility/exercise-labels'
import { buildLogEras } from '@/lib/training-facility/log-eras'
import { isPreviewDemoActive } from '@/lib/training-facility/preview-param'

/** Search params for the eras view. */
interface PageProps {
  /** Async per-request search params; only `preview` is consumed. */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** History route, for the breadcrumb back-link. */
const HISTORY_ROUTE = '/training-facility/weight-room/history'

/**
 * Two eras of the whole log (#437).
 *
 * #400 shipped a then-vs-now comparison, but per movement, and only for the six
 * that span both stretches — leaving 42 archive movements with no comparative
 * surface and no way to ask the more interesting question: not "is my bench
 * better", but "what did training look like then versus now".
 *
 * The answer is mostly that it changed in *kind*. A barbell gym rotation became
 * bodyweight grease-the-groove, which is why this page states each era on its
 * own terms and never subtracts one from the other. There is deliberately no
 * headline figure: over a dataset this heterogeneous, a single percentage would
 * be invented precision.
 *
 * A leaf page like the per-exercise and per-template views — no sub-nav pill of
 * its own, reached from History.
 */
export default async function WeightRoomErasPage({
  searchParams,
}: PageProps): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  const [query, data, realExercises, isAdmin] = await Promise.all([
    searchParams,
    getWeightRoomDataServer().catch(() => null),
    getWeightRoomExercisesServer().catch(() => []),
    isAdminRequest().catch(() => false),
  ])

  const realSets = data?.sets ?? []
  // Same contract as every other Weight Room surface: the fixture stands in
  // only when the real read is empty.
  const isPreviewMode = realSets.length === 0 && isPreviewDemoActive(query.preview)
  const grooveDemo = isPreviewMode ? buildWeightRoomDemoData() : null
  const workoutDemo = isPreviewMode ? buildWorkoutDemoData() : null

  const sets = isPreviewMode
    ? [...(grooveDemo?.sets ?? []), ...(workoutDemo?.sets ?? [])]
    : realSets
  const exercises = workoutDemo?.exercises ?? data?.exercises ?? realExercises

  const eras = buildLogEras(sets, exercises)
  const exerciseLabels = buildExerciseLabels(exercises)

  return (
    <TrainingPage
      title="Two eras"
      art="history"
      subtitle="Compare the kinds of lifts I did before and after my break."
      navigation={<WeightRoomSubNav active="eras" isAdmin={isAdmin} />}
      breadcrumb={
        <Link href={isPreviewMode ? `${HISTORY_ROUTE}?preview=demo` : HISTORY_ROUTE}>History</Link>
      }
    >
      <TrainingPreviewNotice />

      {isPreviewMode ? (
        <div className="mt-6">
          <PreviewModeBadge description="This history is illustrative — not Lucas’s real training log." />
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-8 pb-16">
        {eras === null ? (
          <p
            data-testid="era-empty"
            className="rounded-[1.2rem] border border-white/10 bg-white/5 p-6 text-center text-sm text-[#e8d5be]/70"
          >
            {/* `buildLogEras` answers null for two different reasons, and they
                  must not share copy. "One continuous run" is a claim about the
                  training log; saying it when the read came back empty would
                  assert a fact nothing here actually established. */}
            {sets.length === 0
              ? 'No sets to read right now — either nothing is logged yet, or the log could not be loaded. Either way there is nothing to compare.'
              : isPreviewMode
                ? 'The sample data covers a couple of recent weeks, so there is no layoff in it to split on. This view needs two stretches of training separated by a long break.'
                : 'This view needs two stretches of training separated by a long layoff. The log is one continuous run so far — there is no “then” to compare against, and drawing a boundary anyway would invent the comparison.'}
          </p>
        ) : (
          <>
            <EraContrastPanel eras={eras} exerciseLabels={exerciseLabels} />
            <EraCadenceChart months={eras.months} />
          </>
        )}
      </div>
    </TrainingPage>
  )
}
