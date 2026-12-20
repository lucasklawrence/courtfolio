import type { JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import styles from '@/components/training-facility/weight-room/History.module.css'
import { PreviewModeBadge } from '@/components/training-facility/shared/PreviewModeBadge'
import { ExerciseFilterChips } from '@/components/training-facility/weight-room/ExerciseFilterChips'
import { exerciseTrendHref } from '@/components/training-facility/weight-room/ExerciseProgressionPanel'
import { HeatmapInspector } from '@/components/training-facility/shared/charts/HeatmapInspector'
import { FocusLaneHeatmap } from '@/components/training-facility/weight-room/FocusLaneHeatmap'
import { LoadManagementPanel } from '@/components/training-facility/weight-room/LoadManagementPanel'
import { PastFocusCard } from '@/components/training-facility/weight-room/PastFocusCard'
import { HeatmapSpanToggle } from '@/components/training-facility/weight-room/HeatmapSpanToggle'
import { HistoryBoard } from '@/components/training-facility/weight-room/HistoryBoard'
import { ExerciseStatCard } from '@/components/training-facility/weight-room/StrengthStats'
import { StrengthVsBodyweightChart } from '@/components/training-facility/weight-room/StrengthVsBodyweightChart'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { buildWeightRoomDemoData } from '@/constants/weight-room-demo-fixture'
import {
  getCardioDataServer,
  getWeightRoomDataServer,
  isAdminRequest,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import {
  DEFAULT_HEATMAP_SPAN,
  HEATMAP_SPAN_PARAM,
  heatmapWindow,
  parseHeatmapSpan,
} from '@/lib/training-facility/heatmap-span'
import {
  EXERCISE_FILTER_PARAM,
  parseExerciseSelection,
} from '@/lib/training-facility/exercise-filter'
import { buildFilterHref } from '@/lib/training-facility/filter-href'
import { pacificDayKey } from '@/lib/training-facility/day-keys'
import { trendableExercises } from '@/lib/training-facility/exercise-progression'
import { buildMovementLoadView } from '@/lib/training-facility/load-management'
import {
  TRAINING_FACILITY_PREVIEW_PARAM,
  isPreviewDemoActive,
} from '@/lib/training-facility/preview-param'
import {
  buildFocusLaneCells,
  computeFocusAdherence,
  computeFocusLoadStats,
  type FocusDayCell,
} from '@/lib/training-facility/monthly-focus'
import { computeStrengthStats } from '@/lib/training-facility/weight-room-history'
import type { ExerciseGoal } from '@/types/weight-room'

/** Route the filter chips link back to. */
const HISTORY_PATH = '/training-facility/weight-room/history'

/** Route for the whole-log era comparison (#437). */
const ERAS_ROUTE = '/training-facility/weight-room/eras'

/**
 * Query params the filter chips must preserve when toggling — the
 * Training-Facility preview flag and the heatmap range (#438). An allowlist
 * rather than a pass-through, so a chip href can't be turned into an open
 * redirect vector by an arbitrary param riding along.
 *
 * The range is *not* carried from here: it's re-emitted from the parsed value
 * below, so a junk `?span=` normalizes away on first render instead of sticking
 * to every subsequent href.
 */
const CARRIED_PARAMS = [TRAINING_FACILITY_PREVIEW_PARAM] as const

/**
 * Public strength history. A failed read offers a retry, while an empty log
 * keeps its era comparison and any configured goals available.
 */
export default async function WeightRoomHistoryPage({
  searchParams,
}: {
  /** Next 15 passes search params as a promise. */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  const params = await searchParams

  // An empty log is null. Reserve undefined for a failed read so a visitor can
  // retry without losing filter state. Cardio degrades independently.
  // `isAdmin` is resolved here rather than by the sub-nav so this page ships
  // no browser Supabase client — see WeightRoomSubNavProps.isAdmin (#345).
  const [realData, cardio, isAdmin] = await Promise.all([
    getWeightRoomDataServer().catch(() => undefined),
    getCardioDataServer().catch(() => null),
    isAdminRequest().catch(() => false),
  ])

  // `?preview=demo` substitutes the sample dataset when there's nothing real
  // to show — same opt-in the Gym and Weight Room scenes already honour
  // (#162 / #171), extended here so the charts have something to draw (#359).
  //
  // It is what makes this page's rendering testable in CI: the e2e job has no
  // Supabase credentials, so without a fixture every chart renders empty and a
  // browser-level assertion about chart layout would pass by finding nothing.
  // Gated on the real data being empty, so a populated deploy ignores the
  // param entirely.
  const isPreviewMode =
    !realData?.sets.length && isPreviewDemoActive(params[TRAINING_FACILITY_PREVIEW_PARAM])
  const readFailed = realData === undefined && !isPreviewMode
  const data = isPreviewMode ? buildWeightRoomDemoData() : realData

  const goals: readonly ExerciseGoal[] = data?.goals ?? []
  const sets = data?.sets ?? []
  const focuses = data?.monthly_focus ?? []

  // Separate permanent heatmap goals from focus anchors (#361). Focus
  // anchors are time-boxed campaigns whose window closes; keeping them in
  // the per-exercise heatmap loop produces a "graveyard" of mostly-empty
  // year-long charts once a rotation ends. The dedicated GTG section below
  // shows their history instead.
  const permanentGoals = goals.filter(g => g.kind !== 'focus')

  // Stats cover *every* exercise including focus anchors (#367). The heatmap
  // exclusion above is about empty year-long grids, which the stats panel
  // doesn't have — leaving focuses out of it only hid their streaks and
  // totals for no benefit. Passing `focuses` scores their days against the
  // rotation's target rather than the anchor's scalar.
  const stats = computeStrengthStats(sets, goals, new Date(), focuses)
  // Which movements have something to trend (#412) — a goal with no logged sets
  // still renders a stat card, and linking it would land on an empty view.
  const trendable = new Set(trendableExercises(sets))

  // Filtering happens here, on the server (#367). The route is dynamic
  // already — `isAdminRequest()` reads cookies — so resolving the selection
  // from the URL costs nothing and means a *linked* filtered view paints
  // correctly on first byte, with no flash of everything before narrowing and
  // no dependence on JS having loaded.
  const filterable = goals.map(g => g.exercise)
  const selectedExercises = parseExerciseSelection(params[EXERCISE_FILTER_PARAM], filterable)
  const selectedSet = new Set(selectedExercises)
  const visibleGoals = permanentGoals.filter(g => selectedSet.has(g.exercise))
  const visibleStats = stats.filter(s => selectedSet.has(s.exercise))

  // How much history the heatmaps draw (#438). The trailing year stays the
  // default — it answers "how am I doing lately", which is what the page is
  // mostly for — but it renders the 2022-2024 archive as nothing at all, so
  // all-time is reachable rather than absent.
  const heatmapSpan = parseHeatmapSpan(params[HEATMAP_SPAN_PARAM])
  const heatmap = heatmapWindow(heatmapSpan, sets)

  const carryParams: Record<string, string> = {}
  for (const key of CARRIED_PARAMS) {
    const raw = params[key]
    const value = Array.isArray(raw) ? raw[0] : raw
    if (typeof value === 'string' && value !== '') carryParams[key] = value
  }
  // Re-emitted from the parsed value, not copied from the URL, so `?span=junk`
  // renders the default view *and* disappears from every href it feeds.
  if (heatmapSpan !== DEFAULT_HEATMAP_SPAN) carryParams[HEATMAP_SPAN_PARAM] = heatmapSpan

  // The range toggle additionally carries the exercise filter, which the chips'
  // own allowlist can't include — a chip href has to *rewrite* that param, not
  // preserve it. Copied raw rather than through the loop above because
  // `?exercises=` (present, empty) means "nothing selected" and is distinct
  // from absent (#367); dropping the empty string would reset the filter to
  // everything on a range switch.
  const spanCarryParams: Record<string, string> = { ...carryParams }
  const rawExercises = params[EXERCISE_FILTER_PARAM]
  const exercisesParam = Array.isArray(rawExercises) ? rawExercises[0] : rawExercises
  if (typeof exercisesParam === 'string') spanCarryParams[EXERCISE_FILTER_PARAM] = exercisesParam

  // The catalog classifies each movement as load- or rep-driven from its
  // equipment (#384); without it the panel falls back to guessing from the
  // share of weighted sets.
  // Movements trained on fewer than a few days a fortnight are held back rather
  // than carded (#377) — see MIN_TRAINING_DAYS_IN_WINDOW for why a once-a-week
  // gym lift's ACWR is noise.
  const { loads, infrequent } = buildMovementLoadView(sets, goals, undefined, data?.exercises ?? [])
  // Never pair illustrative sets with the signed-in owner’s measurements.
  const bodyMass = isPreviewMode ? [] : (cardio?.body_mass_trend ?? [])

  // The relative-strength overlay is featured for pull-ups specifically —
  // the most bodyweight-sensitive movement, where reps up + weight down
  // is the clearest "improving on two fronts" story. Only render it when
  // both halves exist: a configured pull-ups goal and bodyweight data.
  const pullupsGoal = permanentGoals.find(g => g.exercise.toLowerCase() === 'pullups')

  // GTG rotation: sort newest-first so the latest campaign leads (#361).
  const sortedFocuses = [...focuses].sort((a, b) => b.start_date.localeCompare(a.start_date))

  // Combined lane heatmaps — one series per body-region spanning all
  // focus windows stitched together. Built once server-side so the SVG
  // renderer receives a flat cells array.
  const today = pacificDayKey(new Date())
  const upperCells = buildFocusLaneCells(focuses, sets, 'upper', today)
  const lowerCells = buildFocusLaneCells(focuses, sets, 'lower', today)

  return (
    <TrainingPage
      title="The Grind"
      art="history"
      subtitle="Tap a square to see that day’s sets."
      navigation={<WeightRoomSubNav active="history" isAdmin={isAdmin} />}
    >
      <TrainingPreviewNotice />
      {isPreviewMode && (
        <PreviewModeBadge description="These heatmaps and stats are illustrative — not Lucas’s real training log." />
      )}

      {/* Historical sets can outlive every configured goal. Keep the whole-log link available. */}
      <div className={styles.heading}>
        <h2>Heatmap &amp; stats</h2>
        <Link
          href={isPreviewMode ? `${ERAS_ROUTE}?preview=demo` : ERAS_ROUTE}
          data-testid="eras-link"
        >
          Compare eras →
        </Link>
      </div>

      {readFailed ? (
        <section role="status" data-testid="weight-room-history-error" className={styles.notice}>
          <p>Training history is temporarily unavailable.</p>
          <a href={buildFilterHref(HISTORY_PATH, spanCarryParams)}>Retry</a>
          <Link
            href={buildFilterHref(HISTORY_PATH, {
              ...spanCarryParams,
              [TRAINING_FACILITY_PREVIEW_PARAM]: 'demo',
            })}
          >
            View sample data
          </Link>
        </section>
      ) : permanentGoals.length === 0 && focuses.length === 0 ? (
        <section data-testid="weight-room-history-empty" className={styles.notice}>
          <p>No exercises configured yet.</p>
          {isAdmin && (
            <p>
              Add one in <Link href="/training-facility/weight-room/settings">Settings</Link> to
              start tracking history.
            </p>
          )}
        </section>
      ) : (
        <>
          {/* A range change must stay reachable even with every exercise switched off. */}
          <div className={styles.filters}>
            <ExerciseFilterChips
              exercises={goals.map(goal => ({
                exercise: goal.exercise,
                displayName: goal.display_name,
                color: goal.color,
                isFocus: goal.kind === 'focus',
              }))}
              selected={selectedExercises}
              pathname={HISTORY_PATH}
              carryParams={carryParams}
            />
            <HeatmapSpanToggle
              span={heatmapSpan}
              pathname={HISTORY_PATH}
              carryParams={spanCarryParams}
            />
          </div>

          {visibleGoals.length > 0 ? (
            <section
              aria-label="Per-exercise heatmaps"
              data-testid="weight-room-heatmaps"
              className={styles.boards}
            >
              {visibleGoals.map(goal => (
                <HistoryBoard
                  key={goal.exercise}
                  goal={goal}
                  sets={sets}
                  heatmap={heatmap}
                  stat={visibleStats.find(stat => stat.exercise === goal.exercise)}
                />
              ))}
            </section>
          ) : (
            <p data-testid="exercise-filter-empty" className={styles.notice}>
              {visibleStats.length > 0
                ? 'Focus exercises use the rotation timeline below.'
                : 'No exercises selected. Pick one above to see its heatmap and stats.'}
            </p>
          )}

          {visibleStats.length > 0 && (
            <section className={styles.section}>
              <h2>Stats</h2>
              <div className={styles.pairs}>
                {visibleStats.map(stat => (
                  // Each card's heading opens that movement's own trend
                  // (#412), carrying the preview flag so a demo tour stays in
                  // the demo. Only movements with logged sets get the link:
                  // `computeStrengthStats` cards every configured goal, and a
                  // focus anchor that's never been trained has nothing to
                  // trend.
                  <ExerciseStatCard
                    key={stat.exercise}
                    stat={stat}
                    {...(trendable.has(stat.exercise)
                      ? { href: exerciseTrendHref(stat.exercise, isPreviewMode) }
                      : {})}
                  />
                ))}
              </div>
            </section>
          )}

          <section className={styles.section}>
            <h2>Load Management</h2>
            <p>
              Compare the last seven days with the previous week and the four-week average. The
              board flags a rise over 10% week to week (WoW) or a seven-day total above 1.3 times
              the weekly average (ACWR). Days follow Pacific time.
            </p>
            <LoadManagementPanel loads={loads} infrequent={infrequent} />
          </section>

          {pullupsGoal && bodyMass.length > 0 && (
            <section className={styles.section}>
              <h2>Relative strength</h2>
              <p>Pull-up reps and morning bodyweight for each completed week.</p>
              <div className={styles.panel}>
                <div className="overflow-x-auto">
                  <StrengthVsBodyweightChart sets={sets} goal={pullupsGoal} bodyMass={bodyMass} />
                </div>
              </div>
            </section>
          )}

          {sortedFocuses.length > 0 && (
            <section
              aria-label="Grease the Groove rotation"
              data-testid="weight-room-gtg-rotation"
              className={styles.section}
            >
              <h2>Grease the Groove Rotation</h2>
              <p>
                Each ring shows the share of days I hit the target for that focus. Newest first.
              </p>
              <div className={styles.rotations}>
                {sortedFocuses.map(focus => (
                  <PastFocusCard
                    key={focus.id}
                    focus={focus}
                    adherence={computeFocusAdherence(focus, sets)}
                    loadStats={computeFocusLoadStats(
                      focus,
                      sets,
                      goals.find(g => g.exercise === focus.exercise)?.load_multiplier ?? 1
                    )}
                  />
                ))}
              </div>
            </section>
          )}

          {(upperCells.length > 0 || lowerCells.length > 0) && (
            <section
              aria-label="Combined focus-lane heatmaps"
              data-testid="weight-room-focus-lanes"
              className={styles.section}
            >
              <h2>Focus Lane History</h2>
              <p>
                Each color follows one exercise. Brighter squares mark days closer to its target.
                Faint gray squares mark gaps between rotations.
              </p>
              <div className={styles.pairs}>
                {upperCells.length > 0 && <FocusLaneCard cells={upperCells} title="Upper" />}
                {lowerCells.length > 0 && <FocusLaneCard cells={lowerCells} title="Lower" />}
              </div>
            </section>
          )}
        </>
      )}
    </TrainingPage>
  )
}

/** Props for {@link FocusLaneCard}. */
interface FocusLaneCardProps {
  /** Ordered lane cells from `buildFocusLaneCells`, one body region's worth. */
  cells: FocusDayCell[]
  /** Body-region name shown as the card header, e.g. `"Upper"`. */
  title: string
}

/**
 * One body region's lane heatmap in its own card.
 *
 * Half-width from `md` up so a lane covering a few weeks sits in a
 * container it can plausibly fill, rather than a full-width card it leaves
 * ~87% empty (#370). The header is what tells the two lanes apart once
 * both are configured — the region name previously lived only in the SVG's
 * `aria-label`, invisible to sighted readers.
 */
function FocusLaneCard({ cells, title }: FocusLaneCardProps): JSX.Element {
  return (
    <div className={styles.panel}>
      <h3 className={styles.laneTitle}>{title}</h3>
      {/* Scrolls rather than squashing once the rotation history outgrows
          the card — the same treatment the per-exercise heatmaps get. */}
      <HeatmapInspector label={`${title} Focus Lane`} className={styles.inspector}>
        <div className="overflow-x-auto">
          <FocusLaneHeatmap cells={cells} label={`${title} Focus Lane`} />
        </div>
      </HeatmapInspector>
    </div>
  )
}
