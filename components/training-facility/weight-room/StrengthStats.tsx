import type { JSX } from 'react'
import Link from 'next/link'
import styles from './History.module.css'

import { describeGoalTargetChange } from '@/lib/training-facility/goal-targets'
import type { StrengthExerciseStats } from '@/lib/training-facility/weight-room-history'

/** Props for {@link StrengthStats}. */
export interface StrengthStatsProps {
  /**
   * One pre-computed entry per exercise — see
   * {@link import('@/lib/training-facility/weight-room-history').computeStrengthStats}.
   * Empty array renders the empty-state message.
   */
  stats: readonly StrengthExerciseStats[]
}

/**
 * Per-exercise stats panel for the History View (#81): streaks,
 * weekly/monthly rep totals, average sets per active day, and all-time
 * reps. Each exercise includes a separate score for each time period.
 *
 * The "vs last" line on the week / month cells is a literal previous-
 * period count — no percentage delta. Picking a delta direction would
 * require deciding whether bigger-is-better universally for strength
 * (it isn't — a deload week is intentional), so the panel just shows
 * both numbers and lets the reader interpret.
 */
export function StrengthStats({ stats }: StrengthStatsProps): JSX.Element {
  if (stats.length === 0) {
    return (
      <p
        data-testid="strength-stats-empty"
        className="rounded-[1.2rem] border border-white/10 bg-white/5 p-6 text-center text-sm text-[#e8d5be]/70"
      >
        No exercises configured yet — add one in Settings to start tracking history.
      </p>
    )
  }

  return (
    <section aria-label="Strength stats" className="grid gap-4 md:grid-cols-2">
      {stats.map(stat => (
        <ExerciseStatCard key={stat.exercise} stat={stat} />
      ))}
    </section>
  )
}

/**
 * Tooltip copy for the `GTG` badge, per rotation status. Spelled out rather
 * than derived so a scheduled campaign doesn't read as a finished one.
 */
const FOCUS_STATUS_LABEL: Record<'active' | 'upcoming' | 'ended', string> = {
  active: 'Active grease-the-groove rotation',
  upcoming: 'Upcoming grease-the-groove rotation',
  ended: 'Past grease-the-groove rotation',
}

/** Props for {@link ExerciseStatCard}. */
export interface ExerciseStatCardProps {
  /** The pre-computed rollup for one exercise. */
  stat: StrengthExerciseStats
  /**
   * Link to this movement's per-exercise trend (#412). Omitted, the card's
   * heading stays plain text — which is what {@link StrengthStats} renders,
   * since it has no route to hand down.
   */
  href?: string
}

/**
 * One exercise's stat card. Exported so a caller that owns its own grid — the
 * History view's exercise filter (#367), which mounts only the selected
 * cards — can render cards individually instead of handing the whole array to
 * {@link StrengthStats}.
 */
export function ExerciseStatCard({ stat, href }: ExerciseStatCardProps): JSX.Element {
  const isStreaking = stat.currentStreak > 0
  // A rotation that has *ended* reports 0 reps this week and this month —
  // true, but a useless reading of a campaign that closed in July. Swap those
  // two cells for the campaign-scoped numbers instead (#367).
  //
  // Keyed on `status === 'ended'`, not `!isActive`: an *upcoming* campaign is
  // also inactive but has zero elapsed days, so it would render a meaningless
  // "0/0 days hit". A scheduled rotation keeps the ordinary cells.
  const closedCampaign = stat.focus?.status === 'ended'
  return (
    <article data-testid={`strength-stat-card-${stat.exercise}`} className={styles.summary}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="flex flex-wrap items-center gap-2" style={{ borderColor: stat.color }}>
          {href === undefined ? (
            (stat.displayName ?? stat.exercise)
          ) : (
            <Link
              href={href}
              className="touch-target inline-flex min-h-11 items-center underline decoration-current/40 underline-offset-4 hover:decoration-current"
            >
              {stat.displayName ?? stat.exercise}
            </Link>
          )}
          {stat.focus ? (
            <span
              data-testid={`strength-stat-focus-badge-${stat.exercise}`}
              className="border border-current px-1.5 text-lg"
              title={FOCUS_STATUS_LABEL[stat.focus.status]}
            >
              GTG
            </span>
          ) : null}
        </h3>
        <span className="font-mono text-xs uppercase">
          goal {stat.dailyTarget}
          {stat.dailyTargetUnit === 'sets' ? ' sets' : ''}/day
        </span>
        {stat.focus ? (
          <span className="w-full text-sm text-[#d6c9d6]">
            {stat.focus.latestWindowLabel}
            {stat.focus.rotations > 1 ? ` · ${stat.focus.rotations} rotations` : ''}
          </span>
        ) : null}
      </header>

      <div className={styles.readouts}>
        <StreakCell
          label="current"
          value={stat.currentStreak}
          highlight={isStreaking}
          suffix={stat.currentStreak === 1 ? 'day' : 'days'}
        />
        <StreakCell
          label="longest"
          value={stat.longestStreak}
          suffix={stat.longestStreak === 1 ? 'day' : 'days'}
        />

        {closedCampaign && stat.focus ? (
          <>
            <SimpleCell
              label="days hit"
              value={`${stat.focus.daysHit}/${stat.focus.daysElapsed}`}
            />
            <SimpleCell
              label="campaign reps"
              value={stat.focus.campaignReps.toLocaleString('en-US')}
            />
          </>
        ) : (
          <>
            <PeriodCell label="this week" value={stat.thisWeekReps} compare={stat.lastWeekReps} />
            <PeriodCell
              label="this month"
              value={stat.thisMonthReps}
              compare={stat.lastMonthReps}
            />
          </>
        )}

        <SimpleCell label="avg sets / active day" value={formatAvg(stat.avgSetsPerActiveDay)} />
        <SimpleCell label="all-time reps" value={stat.allTimeReps.toLocaleString('en-US')} />
      </div>

      {stat.targetChanges.length > 0 ? (
        <footer data-testid={`strength-stat-goal-changes-${stat.exercise}`} className="px-4 py-3">
          <p className="font-mono text-xs uppercase">goal changes</p>
          {/* Streaks and heatmap cells above are scored against the target
              that was live each day, so this line is what explains a step in
              those numbers rather than leaving it looking like a data glitch. */}
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            {stat.targetChanges.map(change => (
              <li key={change.effective_from} className="text-sm tabular-nums text-[#e5dbef]">
                {describeGoalTargetChange(change)}
              </li>
            ))}
          </ul>
        </footer>
      ) : null}
    </article>
  )
}

interface StreakCellProps {
  label: string
  value: number
  suffix: string
  highlight?: boolean
}

function StreakCell({ label, value, suffix, highlight }: StreakCellProps): JSX.Element {
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-1.5">
        <span aria-hidden="true" className={`text-base ${highlight ? '' : 'opacity-30 grayscale'}`}>
          {'\u{1F525}'}
        </span>
        <span className={styles.number}>{value}</span>
        <span className="font-mono text-xs uppercase">{suffix}</span>
      </p>
      <p className="font-mono text-xs uppercase text-[#d7ccdf]">{label}</p>
    </div>
  )
}

interface PeriodCellProps {
  label: string
  value: number
  compare: number
}

function PeriodCell({ label, value, compare }: PeriodCellProps): JSX.Element {
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-1.5">
        <span className={styles.number}>{value.toLocaleString('en-US')}</span>
        <span className="font-mono text-xs uppercase">reps</span>
      </p>
      <p className="font-mono text-xs uppercase text-[#d7ccdf]">
        {label}
        <span className="block normal-case">vs {compare.toLocaleString('en-US')} prior</span>
      </p>
    </div>
  )
}

interface SimpleCellProps {
  label: string
  value: string
}

function SimpleCell({ label, value }: SimpleCellProps): JSX.Element {
  return (
    <div>
      <p className={styles.number}>{value}</p>
      <p className="font-mono text-xs uppercase text-[#d7ccdf]">{label}</p>
    </div>
  )
}

/**
 * Format the average-sets-per-day cell. One decimal place is enough
 * resolution to differentiate "logged once today" from "logged twice"
 * without numeric noise; falls back to `—` for the no-data case.
 */
function formatAvg(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '—'
  return n.toFixed(1)
}
