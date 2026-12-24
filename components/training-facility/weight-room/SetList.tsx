'use client'

import { useState, type JSX } from 'react'

import type { ExerciseGoal, StrengthSet } from '@/types/weight-room'
import { slugLabel, type ExerciseLabels } from '@/lib/training-facility/exercise-labels'
import type { SetPatch } from '@/lib/training-facility/set-edit'
import type { VolumeUnit } from '@/lib/training-facility/focus-scoring'
import { countedReps, repsLabel } from '@/lib/training-facility/set-reps'
import { countWorkingSets } from '@/lib/training-facility/working-sets'

import { GRIP_OPTIONS } from './QuickLog'
import { SetEditForm } from './SetEditForm'

/** Props for {@link SetList}. */
export interface SetListProps {
  /**
   * The displayed day's sets (today by default, or a backfill day when
   * the Log view's day picker is set to the past — see {@link dayLabel}),
   * sorted oldest → newest. The list reverses internally so the most
   * recent set appears at the top — that's the entry the user usually
   * wants to undo.
   */
  setsToday: readonly StrengthSet[]
  /**
   * Goals indexed by exercise name. Used to look up display color +
   * daily target for the running total readout. Missing entries fall
   * back gracefully to amber + zero target so a deleted goal's leftover
   * sets still render (rare — the FK has ON DELETE CASCADE so the rows
   * usually disappear together).
   */
  goalsByExercise: Readonly<Record<string, ExerciseGoal | undefined>>
  /**
   * What each goal's `daily_target` counts, keyed by exercise. The running
   * total of a `'sets'` goal counts working sets, to match its target. An
   * exercise that isn't listed counts reps.
   */
  targetUnits?: Readonly<Record<string, VolumeUnit | undefined>>
  /**
   * Catalog slug → label lookup (#384). Preferred over the goal's joined
   * label, because a set outlives its goal by design — deleting a goal keeps
   * the sets, and only the catalog still knows what the movement is called.
   */
  labels?: ExerciseLabels
  /**
   * Per-row delete handler. Omit to render the list read-only — non-
   * admin viewers don't see the trash icon. Resolves clear the
   * pending-row state; rejects surface as an inline error message.
   */
  onDelete?: (set: StrengthSet) => Promise<void>
  /**
   * Per-row correction handler: receives the set and only the fields that
   * changed. Omit to hide the Edit control. Resolves close the row's form;
   * rejects surface as the list's inline error and leave the form open with
   * what was typed.
   */
  onEdit?: (set: StrengthSet, patch: SetPatch) => Promise<void>
  /**
   * `true` while a parent action is in flight. Disables every edit and
   * delete control so a row can't be written twice.
   */
  busy?: boolean
  /**
   * Heading for the list — `'Today'` (the default) or a formatted past
   * day like `'Mon, May 25'` when the Log view is backfilling (#202).
   * Also adjusts the empty-state copy and the section's accessible name.
   */
  dayLabel?: string
}

/**
 * Today's logged sets as a timestamped list, with per-row edit (#522) and
 * delete (#80) for admin viewers. Mirrors the cardio session log's row layout:
 * mono timestamps, exercise lane color, rep count tabularly aligned.
 *
 * Running per-exercise total renders inline at the top of each
 * exercise's group so the user can see "you're at 75 / 100 pushups
 * after these three sets" without scrolling back to the rings. The
 * group header is sticky-ish — a single header row, not per-set —
 * because the issue's spec is timestamped *list*, not per-exercise
 * tabs.
 */
export function SetList({
  setsToday,
  goalsByExercise,
  targetUnits = {},
  labels,
  onDelete,
  onEdit,
  busy = false,
  dayLabel = 'Today',
}: SetListProps): JSX.Element {
  const [error, setError] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)
  // One row at a time: a second open form on a phone pushes the first off
  // screen with its unsaved values still in it.
  const [editingId, setEditingId] = useState<string | null>(null)

  const isToday = dayLabel === 'Today'
  const sectionLabel = isToday ? 'Today’s sets' : `Sets logged on ${dayLabel}`

  async function handleDelete(set: StrengthSet): Promise<void> {
    if (!onDelete) return
    setError(null)
    setPendingId(set.id)
    try {
      await onDelete(set)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t delete that set.')
    } finally {
      setPendingId(null)
    }
  }

  /** Resolves `true` only when the parent confirmed the write. */
  async function handleEdit(set: StrengthSet, patch: SetPatch): Promise<boolean> {
    if (!onEdit) return false
    setError(null)
    setPendingId(set.id)
    try {
      await onEdit(set, patch)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t save that change.')
      return false
    } finally {
      setPendingId(null)
    }
  }

  if (setsToday.length === 0) {
    return (
      <section aria-label={sectionLabel} className="space-y-2" data-testid="set-list-empty">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.32em] text-amber-300/80">
          {dayLabel}
        </h2>
        <p className="rounded-2xl border border-dashed border-white/10 bg-black/20 px-4 py-6 text-center text-[13px] text-white/55">
          {isToday ? 'No sets logged yet today.' : `No sets logged on ${dayLabel}.`}
        </p>
      </section>
    )
  }

  // Most-recent-first for the visible list. Don't mutate the prop.
  const ordered = [...setsToday].reverse()

  // Per-exercise running totals for the goal-progress readout above the
  // set rows (issue #80: "Shows running total vs. goal per exercise").
  // Walk the input array (oldest → newest) once; the list itself
  // displays newest-first via `ordered`.
  const totals = new Map<string, number>()
  for (const s of setsToday) {
    totals.set(s.exercise, (totals.get(s.exercise) ?? 0) + countedReps(s))
  }

  return (
    <section aria-label={sectionLabel} className="space-y-2" data-testid="set-list">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.32em] text-amber-300/80">
        {dayLabel}
      </h2>
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-rose-400/30 bg-rose-950/40 px-3 py-2 font-mono text-[12px] text-rose-200"
        >
          {error}
        </p>
      ) : null}
      {totals.size > 0 ? (
        <div
          data-testid="set-list-totals"
          className="flex flex-wrap gap-3 rounded-2xl border border-white/10 bg-white/5 p-3"
        >
          {Array.from(totals.entries()).map(([exercise, reps]) => {
            const inSets = targetUnits[exercise] === 'sets'
            const total = inSets
              ? countWorkingSets(setsToday.filter(s => s.exercise === exercise))
              : reps
            const goal = goalsByExercise[exercise]
            const color = goal?.color ?? '#fbbf24'
            const target = goal?.daily_target
            return (
              <span
                key={exercise}
                data-testid={`set-list-total-${exercise}`}
                className="flex items-baseline gap-2 font-mono"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span
                  className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                  style={{ color }}
                >
                  {slugLabel(exercise, goal, labels)}
                </span>
                <span className="text-sm font-semibold tabular-nums text-white">{total}</span>
                {target ? (
                  <span className="text-[10px] uppercase tracking-[0.18em] text-white/50">
                    / {target}
                    {inSets ? ' sets' : null}
                  </span>
                ) : null}
              </span>
            )
          })}
        </div>
      ) : null}
      <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
        {ordered.map(s => {
          const goal = goalsByExercise[s.exercise]
          const color = goal?.color ?? '#fbbf24'
          const isPending = pendingId === s.id
          const name = slugLabel(s.exercise, goal, labels)
          const isEditing = editingId === s.id && onEdit !== undefined
          return (
            <li
              key={s.id}
              data-testid={`set-row-${s.id}`}
              className="px-4 py-3"
              style={{ opacity: isPending ? 0.5 : 1 }}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span
                  className="min-w-[80px] font-mono text-sm font-semibold uppercase tracking-[0.18em]"
                  style={{ color }}
                >
                  {name}
                </span>
                <span className="font-mono text-base font-semibold tabular-nums text-white">
                  {repsLabel(s)}
                  {s.weight_lbs !== undefined ? (
                    <span
                      data-testid={`set-row-weight-${s.id}`}
                      className="text-sm font-normal text-white/60"
                    >
                      {' '}
                      × {s.weight_lbs} lb
                    </span>
                  ) : null}
                </span>
                {s.variant ? (
                  <span
                    data-testid={`set-row-variant-${s.id}`}
                    className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60"
                  >
                    {s.variant}
                  </span>
                ) : null}
                <span className="ml-auto flex items-center gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-white/55">
                    {formatTimeOfDay(s.logged_at)}
                  </span>
                  {onEdit ? (
                    <button
                      type="button"
                      aria-label={`Edit set of ${repsLabel(s)} ${name}`}
                      aria-expanded={isEditing}
                      disabled={busy || isPending}
                      onClick={() => setEditingId(isEditing ? null : s.id)}
                      className="rounded-full border border-white/20 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-white/80 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Edit
                    </button>
                  ) : null}
                  {onDelete ? (
                    <button
                      type="button"
                      aria-label={`Delete set of ${repsLabel(s)} ${name}`}
                      disabled={busy || isPending}
                      onClick={() => void handleDelete(s)}
                      className="rounded-full border border-rose-300/25 bg-rose-300/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-rose-200 transition hover:bg-rose-300/15 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Delete
                    </button>
                  ) : null}
                </span>
              </div>
              {isEditing ? (
                <div className="mt-3">
                  <SetEditForm
                    set={s}
                    label={`Edit set of ${repsLabel(s)} ${name}`}
                    showVariant
                    variantOptions={GRIP_OPTIONS[s.exercise.toLowerCase()]}
                    disabled={busy || isPending}
                    onSave={patch => handleEdit(s, patch)}
                    onClose={() => setEditingId(null)}
                  />
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Format an ISO timestamp's time-of-day in the caller's local timezone
 * (`HH:MM`, 12-hour with am/pm). Returns `'—'` for unparseable input
 * so the row stays renderable without throwing.
 */
function formatTimeOfDay(iso: string): string {
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return '—'
  const hours = d.getHours()
  const minutes = d.getMinutes().toString().padStart(2, '0')
  const ampm = hours >= 12 ? 'pm' : 'am'
  const display = hours % 12 === 0 ? 12 : hours % 12
  return `${display}:${minutes}${ampm}`
}
