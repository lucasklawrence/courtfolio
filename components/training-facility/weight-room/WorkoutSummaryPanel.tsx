import type { JSX } from 'react'
import Link from 'next/link'
import styles from './Workout.module.css'

import { formatDayKey, safePacificDayKey } from '@/lib/training-facility/day-keys'
import type {
  ExerciseBreakdown,
  SlotAdherence,
  WorkoutAdherence,
  WorkoutComparison,
  WorkoutPersonalBest,
  WorkoutSummary,
} from '@/lib/training-facility/workout-stats'
import { countedReps, hasRecordedReps } from '@/lib/training-facility/set-reps'
import { countWorkingSets } from '@/lib/training-facility/working-sets'
import { describeSetOrHold, formatLbs } from '@/lib/training-facility/strength-format'
import type { StrengthSet } from '@/types/weight-room'

/** Format a signed delta, so `+400 lb` and `−120 lb` both read at a glance. */
function signed(value: number, unit: string): string {
  const rounded = Math.round(value)
  if (rounded === 0) return `even`
  const sign = rounded > 0 ? '+' : '−'
  return `${sign}${Math.abs(rounded).toLocaleString('en-US')}${unit === '' ? '' : ` ${unit}`}`
}

/** Duration in `1h 12m` / `48m` form. */
function minutes(value: number): string {
  const whole = Math.round(value)
  if (whole < 60) return `${whole}m`
  return `${Math.floor(whole / 60)}h ${whole % 60}m`
}

/** Props for {@link WorkoutSummaryPanel}. */
export interface WorkoutSummaryPanelProps {
  /** The session's computed statistics. */
  summary: WorkoutSummary
  /** Prescribed-vs-actual, or `null` for a freestyle session. */
  adherence: WorkoutAdherence | null
  /** Comparison to the previous run of the same template, or `null` when there isn't one. */
  comparison: WorkoutComparison | null
  /** Records set during the session — bests as of that session; empty when none. */
  personalBests: readonly WorkoutPersonalBest[]
  /** Name of the template the session ran, or `null`. */
  templateName: string | null
  /** Label for each slot's prescribed movement, by catalog slug. */
  exerciseLabels: Readonly<Record<string, string>>
  /**
   * Link builder for a movement's per-exercise trend (#412), by catalog slug.
   *
   * Optional, and omitted the component renders movement names as plain text —
   * so a caller that has no route to offer (a test, or a surface where the trend
   * isn't reachable) doesn't have to invent one.
   */
  exerciseHref?: (slug: string) => string
}

/**
 * Per-workout summary (#377) — the screen you land on after hitting "end
 * workout", and the click-through target from the workout history.
 *
 * Purely presentational: every number arrives pre-computed from
 * `lib/training-facility/workout-stats.ts`, so this component only formats and
 * lays out. Cream cards on the dark Weight Room surface, matching
 * {@link import('./StrengthStats').StrengthStats}.
 *
 * **Reps lead, tonnage follows.** A pull-ups-and-dips session has a tonnage of
 * zero, and a summary that opened with a big fat `0 lb` would read as a
 * malfunction rather than as an accurate description of bodyweight training —
 * which is the common case here, not an edge case.
 */
export function WorkoutSummaryPanel({
  summary,
  adherence,
  comparison,
  personalBests,
  templateName,
  exerciseLabels,
  exerciseHref,
}: WorkoutSummaryPanelProps): JSX.Element {
  // `totalSets > 0` guard: an empty session also has zero weighted sets, and
  // without it the panel announces "Bodyweight session" directly above the
  // breakdown saying no sets were logged at all. A session ended without
  // logging anything is reachable, so the two must not contradict each other.
  const allBodyweight = summary.totalSets > 0 && summary.weightedSets === 0
  // An Apple Health import knows a session happened and how long it ran, not
  // what was done in it (#413). Its zeros are unknowns, and this is the normal
  // state for one — not a session someone abandoned.
  const isImportedSkeleton = summary.workout.source === 'apple_health' && summary.totalSets === 0

  return (
    <div data-testid="workout-summary" className={styles.details}>
      <HeadlineStats
        summary={summary}
        allBodyweight={allBodyweight}
        isImportedSkeleton={isImportedSkeleton}
      />

      {personalBests.length > 0 ? <PersonalBestStrip bests={personalBests} /> : null}

      {comparison !== null ? (
        <ComparisonCard comparison={comparison} templateName={templateName} />
      ) : templateName !== null ? (
        <p data-testid="workout-no-comparison" className={styles.panel}>
          First recorded run of <span className="text-[#f7ead9]">{templateName}</span> — nothing to
          compare against yet.
        </p>
      ) : null}

      {adherence !== null && adherence.slots.length > 0 ? (
        <AdherenceCard adherence={adherence} exerciseLabels={exerciseLabels} />
      ) : null}

      {adherence !== null && adherence.extra.length > 0 ? (
        <ExtraWorkCard sets={adherence.extra} exerciseLabels={exerciseLabels} />
      ) : null}

      {isImportedSkeleton ? null : (
        <BreakdownCard
          exercises={summary.exercises}
          allBodyweight={allBodyweight}
          {...(exerciseHref === undefined ? {} : { exerciseHref })}
        />
      )}
    </div>
  )
}

interface HeadlineStatsProps {
  summary: WorkoutSummary
  allBodyweight: boolean
  isImportedSkeleton: boolean
}

/** The four headline numbers, plus the honest caveats about what they exclude. */
function HeadlineStats({
  summary,
  allBodyweight,
  isImportedSkeleton,
}: HeadlineStatsProps): JSX.Element {
  const { density } = summary
  return (
    <section aria-label="Session totals" data-testid="workout-headline" className={styles.panel}>
      <dl className={styles.totals}>
        {/* An imported session's sets, reps and tonnage are all genuinely
            unknown. Printing three zeros would read as "you did nothing",
            which is the opposite of what the record says happened — so it
            shows what Health actually measured instead. */}
        <Stat
          label="Sets"
          value={isImportedSkeleton ? '—' : summary.totalSets.toLocaleString('en-US')}
        />
        <Stat
          label="Reps"
          value={isImportedSkeleton ? '—' : summary.totalReps.toLocaleString('en-US')}
        />
        <Stat
          label={isImportedSkeleton ? 'Avg HR' : 'Tonnage'}
          value={
            isImportedSkeleton
              ? summary.workout.avg_hr === undefined
                ? '—'
                : `${Math.round(summary.workout.avg_hr)} bpm`
              : allBodyweight
                ? '—'
                : formatLbs(summary.tonnage)
          }
          testId="workout-tonnage"
        />
        <Stat
          label="Duration"
          value={summary.durationMinutes === null ? '—' : minutes(summary.durationMinutes)}
          testId="workout-duration"
        />
      </dl>

      {isImportedSkeleton ? (
        <p data-testid="workout-imported-note" className={styles.note}>
          <span className="font-semibold text-[#fff1be]">From Apple Health</span> ·{' '}
          {summary.workout.max_hr === undefined
            ? 'This session was imported from a Health export.'
            : `Peaked at ${Math.round(summary.workout.max_hr)} bpm.`}{' '}
          Health records that a workout happened and how long it ran, not what was done in it — so
          there are no sets or reps to show. Sessions recorded in the app from here on carry the
          full breakdown.
        </p>
      ) : null}

      {!isImportedSkeleton && density !== null ? (
        <p data-testid="workout-density" className={styles.note}>
          <span className="font-semibold text-[#fff1be]">Density</span> ·{' '}
          {density.setsPerMinute >= 0.1
            ? `${density.setsPerMinute.toFixed(2)} sets/min`
            : `${(density.setsPerMinute * 60).toFixed(1)} sets/hr`}
          {allBodyweight
            ? ` · ${density.repsPerMinute.toFixed(1)} reps/min`
            : ` · ${formatLbs(density.tonnagePerMinute)}/min`}
        </p>
      ) : null}

      {summary.isInProgress ? (
        <p data-testid="workout-in-progress" className={styles.note}>
          {summary.isAbandoned
            ? 'This session was never ended, so it has no duration — the totals above are still everything that was logged into it.'
            : 'Session still in progress — these are running totals.'}
        </p>
      ) : null}

      {allBodyweight ? (
        <p data-testid="workout-bodyweight-note" className={styles.note}>
          Bodyweight session — no external load, so there&rsquo;s no tonnage to report.
        </p>
      ) : !isImportedSkeleton && summary.bodyweightSets > 0 ? (
        <p data-testid="workout-bodyweight-note" className={styles.note}>
          {summary.bodyweightSets} of {summary.totalSets} sets were bodyweight. They count toward
          reps but not tonnage.
        </p>
      ) : null}
    </section>
  )
}

interface StatProps {
  label: string
  value: string
  testId?: string
}

function Stat({ label, value, testId }: StatProps): JSX.Element {
  return (
    <div data-testid={testId}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

interface PersonalBestStripProps {
  bests: readonly WorkoutPersonalBest[]
}

/**
 * Records set in this session — the number that actually drives progression.
 *
 * Phrased as a record set *here* rather than as an all-time best, because that
 * is what it is: the baseline is everything logged before this session, so a
 * later session may since have beaten it. Reading a September summary that
 * insists a lift is your "all-time best" after you have already passed it would
 * be a plain falsehood, and the fact worth surfacing — that this session was a
 * breakthrough — stays true forever.
 */
function PersonalBestStrip({ bests }: PersonalBestStripProps): JSX.Element {
  return (
    <section
      aria-label="Records set in this session"
      data-testid="workout-personal-bests"
      className={`${styles.panel} ${styles.records}`}
    >
      <h3>Record{bests.length === 1 ? '' : 's'} set here</h3>
      <ul className="mt-2 flex flex-col gap-1.5 text-sm text-[#f7ead9]">
        {bests.map(best => (
          <li key={`${best.exercise}-${best.kind}`} data-testid={`workout-pb-${best.exercise}`}>
            <span className="font-semibold">{best.displayName ?? best.exercise}</span>{' '}
            {best.kind === 'load' ? describeSetOrHold(best.set) : `${best.set.reps} reps`}
            <span className="text-[#d8cada]">
              {best.previousBest === null
                ? ' — first time logged'
                : best.kind === 'load'
                  ? ` — past ${formatLbs(best.previousBest)}`
                  : ` — past ${best.previousBest} reps`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface ComparisonCardProps {
  comparison: WorkoutComparison
  templateName: string | null
}

/** Deltas against the previous run of the same template. */
function ComparisonCard({ comparison, templateName }: ComparisonCardProps): JSX.Element {
  // Pacific day key, not the raw instant — see `formatStart` in
  // WorkoutHistoryList: a UTC server dates a 10pm-Pacific session to the next
  // day, and the two surfaces must name the same day for the same workout.
  const previousKey = safePacificDayKey(comparison.previous.workout.started_at)
  const previousLabel =
    previousKey === ''
      ? 'the previous run'
      : formatDayKey(previousKey, { month: 'short', day: 'numeric' })
  const allBodyweight = comparison.previous.weightedSets === 0 && comparison.tonnageDelta === 0

  return (
    <section
      aria-label="Compared to last time"
      data-testid="workout-comparison"
      className={styles.panel}
    >
      <h3>
        vs {templateName === null ? 'last run' : templateName} · {previousLabel}
      </h3>
      <dl className={styles.totals}>
        <Stat label="Sets" value={signed(comparison.setsDelta, '')} />
        <Stat label="Reps" value={signed(comparison.repsDelta, '')} />
        {allBodyweight ? null : (
          <Stat label="Tonnage" value={signed(comparison.tonnageDelta, 'lb')} />
        )}
        <Stat
          label="Duration"
          value={comparison.durationDelta === null ? '—' : signed(comparison.durationDelta, 'min')}
        />
      </dl>

      {comparison.exercises.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1.5 text-sm">
          {comparison.exercises.map(delta => (
            <li key={delta.exercise} data-testid={`workout-delta-${delta.exercise}`}>
              <span className="font-semibold">{delta.displayName ?? delta.exercise}</span>{' '}
              {delta.isNew ? (
                <span className="text-[#d8cada]">— not in the previous run</span>
              ) : (
                <>
                  {signed(delta.repsDelta, 'reps')}
                  {delta.topSetLoadDelta !== null
                    ? ` · top set ${signed(delta.topSetLoadDelta, 'lb')}`
                    : ''}
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

interface AdherenceCardProps {
  adherence: WorkoutAdherence
  exerciseLabels: Readonly<Record<string, string>>
}

/**
 * Prescribed vs actual, per slot.
 *
 * A substitution is rendered as a substitution — an equal outcome, phrased
 * neutrally — and counts as completed. The rack being taken is not a failure to
 * train, and a summary that scored it as a miss would be teaching the wrong
 * lesson every time it happened.
 */
function AdherenceCard({ adherence, exerciseLabels }: AdherenceCardProps): JSX.Element {
  const pct = Math.round(adherence.completion * 100)
  return (
    <section
      aria-label="Prescribed vs actual"
      data-testid="workout-adherence"
      className={styles.panel}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3>Prescribed vs actual</h3>
        <p className="text-sm font-bold tabular-nums" data-testid="workout-completion">
          {pct}%
          <span className="ml-1.5 font-normal text-[#d8cada]">
            ({adherence.completedSets}/{adherence.prescribedSets} sets)
          </span>
        </p>
      </header>

      <ul className="mt-3 flex flex-col divide-y divide-[#544767]">
        {adherence.slots.map(slot => (
          <SlotRow key={slot.slot.id} slot={slot} exerciseLabels={exerciseLabels} />
        ))}
      </ul>

      {adherence.substitutedSlots > 0 ? (
        <p className={styles.note}>
          {adherence.substitutedSlots} movement{adherence.substitutedSlots === 1 ? '' : 's'}{' '}
          substituted — counted as completed.
        </p>
      ) : null}
    </section>
  )
}

interface SlotRowProps {
  slot: SlotAdherence
  exerciseLabels: Readonly<Record<string, string>>
}

function SlotRow({ slot, exerciseLabels }: SlotRowProps): JSX.Element {
  const label = (slug: string): string => exerciseLabels[slug] ?? slug
  const prescribedSets =
    slot.slot.target_sets_max === undefined
      ? `${slot.slot.target_sets}`
      : `${slot.slot.target_sets}–${slot.slot.target_sets_max}`
  const prescribedReps =
    slot.slot.target_reps === undefined
      ? 'AMRAP'
      : slot.slot.target_reps_max === undefined
        ? `${slot.slot.target_reps}`
        : `${slot.slot.target_reps}–${slot.slot.target_reps_max}`

  return (
    <li
      data-testid={`workout-slot-${slot.slot.id}`}
      data-complete={slot.isComplete}
      data-substituted={slot.isSubstituted}
      className={styles.slot}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold">
          {label(slot.performedExercise)}
          {slot.isSubstituted ? (
            <span className="ml-1.5 bg-[#403557] px-1.5 py-0.5 text-xs text-[#e8e0ef]">
              swapped from {label(slot.slot.exercise)}
            </span>
          ) : null}
        </p>
        <p className="text-[13px] text-[#d8cada]">
          prescribed {prescribedSets} × {prescribedReps}
          {slot.slot.target_weight_lbs !== undefined ? ` @ ${slot.slot.target_weight_lbs} lb` : ''}
        </p>
      </div>
      <p className="shrink-0 text-sm tabular-nums">
        <span className={slot.isComplete ? 'font-bold text-[#82edd7]' : 'font-bold text-[#ffce58]'}>
          {slot.completedSets}
        </span>
        <span className="text-[#d8cada]"> / {slot.slot.target_sets} sets</span>
      </p>
    </li>
  )
}

interface ExtraWorkCardProps {
  sets: readonly StrengthSet[]
  exerciseLabels: Readonly<Record<string, string>>
}

/** Sets logged into the session that no slot prescribed. */
function ExtraWorkCard({ sets, exerciseLabels }: ExtraWorkCardProps): JSX.Element {
  const byExercise = new Map<string, StrengthSet[]>()
  for (const set of sets) {
    const list = byExercise.get(set.exercise)
    if (list) list.push(set)
    else byExercise.set(set.exercise, [set])
  }

  return (
    <section aria-label="Extra work" data-testid="workout-extra-work" className={styles.panel}>
      <h3>Extra work</h3>
      <ul className="mt-2 flex flex-col gap-1 text-sm text-[#f7ead9]">
        {[...byExercise.entries()].map(([exercise, exSets]) => (
          <li key={exercise} data-testid={`workout-extra-${exercise}`}>
            <span className="font-semibold">{exerciseLabels[exercise] ?? exercise}</span>{' '}
            <span className="text-[#d8cada]">
              {countWorkingSets(exSets)} set{countWorkingSets(exSets) === 1 ? '' : 's'} ·{' '}
              {/* Summing unrecorded counts as zero is right; *printing* the
                  zero would assert a set of no reps (#440). */}
              {exSets.some(hasRecordedReps)
                ? `${exSets.reduce((total, s) => total + countedReps(s), 0)} reps`
                : 'reps not recorded'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface BreakdownCardProps {
  exercises: readonly ExerciseBreakdown[]
  allBodyweight: boolean
  /** See {@link WorkoutSummaryPanelProps.exerciseHref}. */
  exerciseHref?: (slug: string) => string
}

/** Per-movement breakdown: sets, reps, tonnage, top set, estimated 1RM. */
function BreakdownCard({
  exercises,
  allBodyweight,
  exerciseHref,
}: BreakdownCardProps): JSX.Element {
  if (exercises.length === 0) {
    return (
      <p data-testid="workout-breakdown-empty" className={styles.panel}>
        No sets logged into this session.
      </p>
    )
  }

  return (
    <section
      aria-label="Per-exercise breakdown"
      data-testid="workout-breakdown"
      className={styles.tablePanel}
    >
      <table className={styles.table}>
        <caption>Per exercise</caption>
        <thead>
          <tr>
            <th scope="col">Movement</th>
            <th scope="col">Sets</th>
            <th scope="col">Reps</th>
            {allBodyweight ? null : <th scope="col">Tonnage</th>}
            <th scope="col">Top set</th>
          </tr>
        </thead>
        <tbody>
          {exercises.map(entry => (
            <tr key={entry.exercise} data-testid={`workout-breakdown-${entry.exercise}`}>
              <th scope="row">
                {exerciseHref === undefined ? (
                  (entry.displayName ?? entry.exercise)
                ) : (
                  <Link href={exerciseHref(entry.exercise)} className={styles.exercise}>
                    {entry.displayName ?? entry.exercise}
                  </Link>
                )}
              </th>
              <td>{entry.sets}</td>
              <td>{entry.reps}</td>
              {allBodyweight ? null : (
                <td>{entry.isBodyweight ? '—' : formatLbs(entry.tonnage)}</td>
              )}
              <td>
                {/* An all-bodyweight movement has no top set, so the best rep
                    set stands in — and its count may itself be unrecorded, which
                    must read as a dash rather than the string "null" (#440). */}
                {entry.topSet === null
                  ? describeSetOrHold(entry.bestRepSet)
                  : describeSetOrHold(entry.topSet)}
                {entry.estimatedOneRepMax !== null ? (
                  <span
                    className="block text-xs text-[#d8cada]"
                    title={
                      entry.oneRepMaxIsReliable
                        ? 'Epley estimate from the top set'
                        : 'Epley estimate from a high-rep set — treat as a gesture, not a measurement'
                    }
                  >
                    ~{formatLbs(entry.estimatedOneRepMax)} est. 1RM
                    {entry.oneRepMaxIsReliable ? '' : ' ?'}
                  </span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
