import type { JSX } from 'react'
import Link from 'next/link'

import { formatDayKey } from '@/lib/training-facility/day-keys'
import type {
  DropSetComparison,
  DropSetRun,
  PerformedPass,
} from '@/lib/training-facility/drop-set-plan'

/** Props for {@link DropSetPlanPanel}. */
export interface DropSetPlanPanelProps {
  /** One drop-set slot's plan against the sessions that ran it. */
  comparison: DropSetComparison
  /** Human-readable name of the slot's movement. */
  displayName: string
  /**
   * Name for a movement slug, used when a run was performed with a movement
   * other than the slot's. Omit to show the slug.
   */
  exerciseName?: (slug: string) => string
  /** Link to a session's own page; omit to render dates as plain text. */
  workoutHref?: (workoutId: string) => string
}

/** Loads joined the way a rack is read: heaviest first, left to right. */
function ladder(loads: readonly number[]): string {
  return loads.join(' → ')
}

/** One pass as text. A drop with no load says so instead of showing a number. */
function passText(pass: PerformedPass): string {
  return pass.drops
    .map(drop => {
      const load = drop.weightLbs === null ? 'no load recorded' : String(drop.weightLbs)
      // Reps only where one was written down; a drop to failure has none.
      return drop.reps === null || drop.weightLbs === null ? load : `${load} × ${drop.reps}`
    })
    .join(' → ')
}

/** How a session's heaviest load sat against the heaviest planned one. */
function gapText(run: DropSetRun): string | null {
  if (run.topLoadGap === null) return null
  if (run.topLoadGap === 0) return 'top load at plan'
  const pounds = `${Math.abs(run.topLoadGap)} lb`
  return run.topLoadGap < 0 ? `top load ${pounds} under plan` : `top load ${pounds} over plan`
}

/**
 * A drop-set slot's prescribed rack beside what each session actually ran
 * (#440, #457).
 *
 * Reports, and does not grade. The plan line shows what the template
 * prescribes; each run shows its passes as recorded, and the only derived
 * figure is the heaviest load picked up against the heaviest planned. A drop
 * that recorded no load is shown as exactly that, and the footer counts them,
 * because a pass with nothing written down still happened.
 *
 * A run performed with a swapped-in movement is listed and named as such, with
 * no gap figure: its loads are on another movement's scale.
 *
 * Runs whose session carries no frozen prescription are compared with the
 * template as it reads today, and the panel says so.
 *
 * A Server Component.
 */
export function DropSetPlanPanel({
  comparison,
  displayName,
  exerciseName = slug => slug,
  workoutHref,
}: DropSetPlanPanelProps): JSX.Element {
  const { runs, planned, plannedPasses, totalDrops, unloadedDrops, sessionsWithoutRun } = comparison
  const usesTodaysPlan = runs.some(run => !run.isPlanFromSnapshot)

  return (
    <section
      data-testid={`drop-set-plan-${comparison.slotId}`}
      className="rounded-[1.2rem] border border-white/10 bg-white/[0.04] p-5"
    >
      <h2 className="font-mono text-[11px] uppercase tracking-[0.28em] text-amber-300/80">
        {displayName} drop set: plan vs performed
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-[#e8d5be]/75">
        The loads this workout prescribes, beside the loads each session actually ran down.
        {comparison.notes === undefined ? '' : ` ${comparison.notes}.`}
      </p>

      <dl className="mt-4 rounded-lg border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2.5">
        <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-200/80">
          Prescribed
        </dt>
        <dd
          data-testid="drop-set-plan-prescribed"
          className="mt-1 font-mono text-sm text-[#f7ead9]"
        >
          {ladder(planned)} lb
          <span className="text-[#e8d5be]/60">
            {' '}
            · {plannedPasses} {plannedPasses === 1 ? 'pass' : 'passes'}
          </span>
        </dd>
      </dl>

      {runs.length === 0 ? (
        <p className="mt-4 text-sm leading-6 text-[#e8d5be]/60">
          No session has logged this drop set yet.
        </p>
      ) : (
        <ol className="mt-4 flex flex-col divide-y divide-white/10">
          {runs.map(run => {
            const date = formatDayKey(
              run.dayKey,
              { month: 'short', day: 'numeric', year: 'numeric' },
              'en-US'
            )
            const gap = gapText(run)
            const planDiffers = run.isPlanFromSnapshot && ladder(run.planned) !== ladder(planned)
            return (
              <li
                key={run.workoutId}
                data-testid={`drop-set-run-${run.workoutId}`}
                className="py-3 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#f7ead9]">
                    {workoutHref === undefined ? (
                      date
                    ) : (
                      <Link
                        href={workoutHref(run.workoutId)}
                        className="underline decoration-white/25 underline-offset-4 hover:decoration-white/60"
                      >
                        {date}
                      </Link>
                    )}
                  </span>
                  {gap === null ? null : (
                    <span
                      className={`font-mono text-[11px] ${
                        run.topLoadGap !== null && run.topLoadGap < 0
                          ? 'text-amber-200/90'
                          : 'text-[#e8d5be]/60'
                      }`}
                    >
                      {gap}
                    </span>
                  )}
                </div>
                <ul className="mt-1.5 flex flex-col gap-1">
                  {run.passes.map((pass, index) => (
                    <li key={pass.drops[0].setId} className="flex gap-2 font-mono text-sm">
                      <span className="shrink-0 text-[#e8d5be]/45">
                        {run.passes.length === 1 ? 'pass' : `pass ${index + 1}`}
                      </span>
                      <span className="min-w-0 break-words text-[#f7ead9]">{passText(pass)}</span>
                    </li>
                  ))}
                </ul>
                {run.substitutedWith === undefined ? null : (
                  <p
                    data-testid={`drop-set-run-substituted-${run.workoutId}`}
                    className="mt-1.5 text-xs leading-5 text-amber-200/80"
                  >
                    Run with {run.substitutedWith.map(exerciseName).join(', ')} instead of{' '}
                    {displayName}, so its loads are not compared with the plan.
                  </p>
                )}
                {planDiffers ? (
                  <p className="mt-1.5 text-xs leading-5 text-[#e8d5be]/60">
                    This session’s plan was {ladder(run.planned)} lb.
                  </p>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}

      {runs.length > 0 ? (
        <p
          data-testid="drop-set-plan-caveats"
          className="mt-4 border-t border-white/10 pt-3 text-xs leading-5 text-[#e8d5be]/60"
        >
          {unloadedDrops > 0
            ? `${unloadedDrops} of ${totalDrops} drops recorded no load. Those drops happened; the load was not written down. `
            : ''}
          Rep counts are shown only where one was recorded.
          {usesTodaysPlan
            ? ' Sessions without a saved plan are compared with the rack this workout prescribes today.'
            : ''}
          {sessionsWithoutRun > 0
            ? ` ${sessionsWithoutRun} ${sessionsWithoutRun === 1 ? 'session' : 'sessions'} of this workout logged no drop set.`
            : ''}
        </p>
      ) : null}
    </section>
  )
}
