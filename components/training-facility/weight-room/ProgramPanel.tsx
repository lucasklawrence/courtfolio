import type { JSX } from 'react'
import styles from './Workout.module.css'

import { formatDayKey } from '@/lib/training-facility/day-keys'
import type { ProgramSummary, TemplateSummary } from '@/lib/training-facility/training-program'

/** Date style for the programme's endpoints. */
const SPAN_DATE: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' }

function formatMonthSpan(first: string, last: string): string {
  const start = formatDayKey(first, SPAN_DATE)
  const end = formatDayKey(last, SPAN_DATE)
  return start === end ? start : `${start} – ${end}`
}

/** Props for {@link ProgramPanel}. */
export interface ProgramPanelProps {
  /** The programme as the templated sessions record it. */
  summary: ProgramSummary
}

/**
 * The training programme behind the archive (#436).
 *
 * Answers a question no other Weight Room surface does: not "how did that
 * session go" or "is the bench going up", but *what the plan was and how well
 * it held*. Six templates, cycled, across sixteen months.
 *
 * A Server Component — no state, no effects.
 */
export function ProgramPanel({ summary }: ProgramPanelProps): JSX.Element {
  const { templates, rotation, adherence, months, totalSessions, firstDayKey, lastDayKey } = summary
  const span =
    firstDayKey === null || lastDayKey === null ? null : formatMonthSpan(firstDayKey, lastDayKey)

  return (
    <div className={styles.details} data-testid="program-panel">
      <dl className={styles.totals} aria-label="Programme at a glance">
        <Stat label="Sessions" value={totalSessions.toLocaleString('en-US')} detail={span} />
        <Stat label="Templates" value={String(templates.length)} detail="on rotation" />
        {adherence.total === 0 ? null : (
          <Stat
            label="Cycle held"
            value={`${Math.round(adherence.rate * 100)}%`}
            detail={`${adherence.followed} of ${adherence.total} in order`}
            title="How often the next session was the next template in the rotation"
          />
        )}
        <Stat
          label="Median session"
          value={medianOfMedians(templates)}
          detail="watch timing"
          title="From Apple Health session windows. Sessions whose only timing came from when the note was written are excluded — that window runs short."
        />
      </dl>

      {rotation.length === 0 ? null : <RotationStrip rotation={rotation} />}

      <TemplateTable templates={templates} />

      <CadenceChart months={months} />
    </div>
  )
}

/** Props for one headline figure. */
interface StatProps {
  /** What the number is. */
  label: string
  /** The number itself. */
  value: string
  /** Optional smaller line beneath. */
  detail?: string | null
  /** Optional hover explanation. */
  title?: string
}

/** One headline figure. */
function Stat({ label, value, detail, title }: StatProps): JSX.Element {
  return (
    <div title={title}>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {detail ? <dd className={styles.detail}>{detail}</dd> : null}
    </div>
  )
}

/** The cycle, rendered in the order it was run. */
function RotationStrip({ rotation }: { rotation: readonly string[] }): JSX.Element {
  return (
    <section data-testid="program-rotation" className={styles.panel} aria-label="Rotation order">
      <h2>The rotation</h2>
      <p className={styles.note}>The order I followed most often, based on my logged workouts.</p>
      <ol className={styles.rotation}>
        {rotation.map((name, index) => (
          <li key={name}>
            <span>{name}</span>
            <span aria-hidden="true">{index === rotation.length - 1 ? '↺' : '→'}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Per-template records. */
function TemplateTable({ templates }: { templates: readonly TemplateSummary[] }): JSX.Element {
  return (
    <section data-testid="program-templates" className={styles.tablePanel}>
      <h2>By template</h2>
      <div className="overflow-x-auto">
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Template</th>
              <th scope="col">Sessions</th>
              <th scope="col">Median</th>
              <th scope="col">Span</th>
            </tr>
          </thead>
          <tbody>
            {templates.map(template => (
              <tr key={template.id}>
                <th scope="row">{template.name}</th>
                <td>{template.sessions}</td>
                <td>
                  {template.medianMinutes === null
                    ? '—'
                    : `${Math.round(template.medianMinutes)} min`}
                </td>
                <td>{formatMonthSpan(template.firstDayKey, template.lastDayKey)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/**
 * Sessions per month, as a bar per month.
 *
 * Deliberately includes months with none — a gap in training is the most
 * informative thing this chart has to show, and skipping empty months would
 * draw a continuous run straight over a layoff.
 */
function CadenceChart({ months }: { months: ProgramSummary['months'] }): JSX.Element {
  if (months.length === 1) {
    const [{ monthKey, sessions }] = months
    return (
      <section
        data-testid="program-cadence"
        className={styles.panel}
        aria-label="Sessions per month"
      >
        <h2>Cadence</h2>
        <p className={styles.note}>
          {sessions} workout{sessions === 1 ? '' : 's'} using a template in{' '}
          {formatDayKey(`${monthKey}-01`, SPAN_DATE)}.
        </p>
      </section>
    )
  }

  const peak = months.reduce((max, month) => Math.max(max, month.sessions), 0)

  return (
    <section data-testid="program-cadence" className={styles.panel} aria-label="Sessions per month">
      <h2>Cadence</h2>
      <p className={styles.note}>
        Workouts per month using a template. A gap means I logged none that month.
      </p>
      <ol className={styles.cadence}>
        {months.map(month => (
          <li
            key={month.monthKey}
            aria-label={`${month.monthKey}: ${month.sessions} session${month.sessions === 1 ? '' : 's'}`}
            title={`${month.monthKey}: ${month.sessions} session${month.sessions === 1 ? '' : 's'}`}
          >
            <div
              data-empty={month.sessions === 0}
              // A zero month still draws a hairline, so the gap reads as a
              // measured zero rather than as missing data.
              style={{
                height:
                  month.sessions === 0 || peak === 0 ? '2px' : `${(month.sessions / peak) * 100}%`,
              }}
            />
          </li>
        ))}
      </ol>
      <div className="mt-2 flex justify-between font-mono text-xs text-[#e8d5be]">
        <span>{months[0]?.monthKey}</span>
        <span>peak {peak}/mo</span>
        <span>{months[months.length - 1]?.monthKey}</span>
      </div>
    </section>
  )
}

/**
 * The median of the per-template medians, as a one-line "how long a session takes".
 *
 * @returns A formatted figure, or an em-dash when nothing was ever timed.
 */
function medianOfMedians(templates: readonly TemplateSummary[]): string {
  const values = templates
    .map(template => template.medianMinutes)
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b)
  if (values.length === 0) return '—'
  const mid = Math.floor(values.length / 2)
  const value = values.length % 2 === 0 ? (values[mid - 1] + values[mid]) / 2 : values[mid]
  return `${Math.round(value)} min`
}
