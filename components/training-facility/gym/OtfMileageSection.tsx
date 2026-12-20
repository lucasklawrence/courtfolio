import Link from 'next/link'
import { useMemo, type JSX } from 'react'

import { buildOtfMileageView, type AwardedMonth } from '@/lib/training-facility/otf-mileage'
import type { OtfMileageAward, OtfSession } from '@/types/otf'
import { pacificWallClock } from '@/lib/training-facility/day-keys'

import styles from './OtfDetailView.module.css'

/** Fallback accent for a milestone tier with no configured `color`. */
const DEFAULT_AWARD_COLOR = '#F97316'

/** Props for {@link OtfMileageSection}. */
export interface OtfMileageSectionProps {
  /**
   * All OTF sessions, unfiltered. This section is intentionally independent of
   * the page's date/class filters — it always reports the current calendar
   * month plus the full month history — so it takes the raw session list, not
   * the filtered one.
   */
  sessions: readonly OtfSession[]
  /** The milestone ladder from `otf_mileage_awards`; may be empty (no badges). */
  awards: readonly OtfMileageAward[]
  /** When true, render the admin-only link to the milestone settings editor. */
  isAdmin?: boolean
  /**
   * Reference "current" time, injected for deterministic tests. Defaults to the
   * render-time clock in the browser.
   */
  now?: Date
}

/** Miles formatted to one decimal — the display precision for every total. */
function formatMiles(miles: number): string {
  return miles.toFixed(1)
}

/**
 * Monthly OTF mileage tracker (#321) — "marathon month" without the paid app.
 *
 * Sums each calendar month's treadmill + rower miles and lights up milestone
 * badges (half marathon, marathon, ultra…) as the month's total crosses each
 * configurable threshold. The current month is the headline (miles-to-date and
 * progress toward the next badge); prior months scroll below. Excluded/anomalous
 * sessions (#268) are dropped by {@link buildOtfMileageView}. Filter-independent
 * by design — see {@link OtfMileageSectionProps.sessions}.
 */
export function OtfMileageSection({
  sessions,
  awards,
  isAdmin = false,
  now,
}: OtfMileageSectionProps): JSX.Element {
  // `now` defaults to the render clock; folded into the memo so tests that pass
  // an explicit `now` stay deterministic while the live view tracks the date.
  const view = useMemo(
    () => buildOtfMileageView(sessions, awards, now ?? pacificWallClock(new Date())),
    [sessions, awards, now]
  )
  const { current, history } = view

  return (
    <section
      data-testid="otf-mileage-section"
      aria-label="Monthly OTF mileage"
      className={styles.mileage}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2>Monthly mileage</h2>
          <p className="text-sm">Treadmill and rower miles across all classes.</p>
        </div>
        {isAdmin ? <Link href="/training-facility/gym/otf/settings">Milestones</Link> : null}
      </header>

      <CurrentMonthCard month={current} />

      <div className={styles.history}>
        <h3>Earlier months</h3>
        {history.length === 0 ? (
          <p className="mt-1 text-sm">No earlier months logged yet.</p>
        ) : (
          <ul>
            {history.map(month => (
              <HistoryRow key={month.monthKey} month={month} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/** The current calendar month: miles-to-date, earned badges, and progress to next. */
function CurrentMonthCard({ month }: { month: AwardedMonth }): JSX.Element {
  const { label, miles, classes, earned, next, remainingToNext } = month
  const pct = next && next.miles > 0 ? Math.min(100, Math.round((miles / next.miles) * 100)) : 100

  return (
    <div className={styles.current}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3>{label}</h3>
        <p className="text-sm">
          {classes} {classes === 1 ? 'class' : 'classes'}
        </p>
      </div>

      <p className={styles.miles}>
        <span>{formatMiles(miles)}</span> miles
      </p>

      {earned.length > 0 ? (
        <div className="flex flex-wrap gap-2" aria-label="Milestones earned this month">
          {earned.map(award => (
            <AwardBadge key={award.id} award={award} />
          ))}
        </div>
      ) : (
        <p className="text-sm">No milestone yet this month.</p>
      )}

      {next ? (
        <div className="mt-3">
          <div
            className={styles.progress}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progress to ${next.label}`}
          >
            <div
              className="h-full"
              style={{ width: `${pct}%`, backgroundColor: next.color ?? DEFAULT_AWARD_COLOR }}
            />
          </div>
          <p className="mt-1 text-sm">
            {formatMiles(remainingToNext ?? 0)} mi to {next.label}
          </p>
        </div>
      ) : earned.length > 0 ? (
        <p className="mt-2 text-sm text-[#ffce58]">Every milestone cleared 🎉</p>
      ) : null}
    </div>
  )
}

/** One prior month as a compact row: label, miles, and its earned-badge chips. */
function HistoryRow({ month }: { month: AwardedMonth }): JSX.Element {
  return (
    <li>
      <span>{month.label}</span>
      <span className="font-mono font-semibold text-white">{formatMiles(month.miles)} mi</span>
      {month.earned.length > 0 ? (
        <span className="ml-auto flex flex-wrap gap-1.5">
          {month.earned.map(award => (
            <AwardBadge key={award.id} award={award} />
          ))}
        </span>
      ) : null}
    </li>
  )
}

/** Keep the name readable even when a tier's chosen color has little contrast. */
function AwardBadge({ award }: { award: OtfMileageAward }): JSX.Element {
  return (
    <span className={styles.award} style={{ borderColor: award.color ?? DEFAULT_AWARD_COLOR }}>
      {award.label}
    </span>
  )
}
