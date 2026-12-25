'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react'

import { getWeightRoomData } from '@/lib/data/weight-room'
import {
  activeFocusesForDay,
  goalsVisibleOnDay,
  computeFocusAdherence,
  computeFocusLoadStats,
  upcomingFocuses,
} from '@/lib/training-facility/monthly-focus'
import {
  type VolumeUnit,
  goalColorOnDay,
  goalDayTargetResolver,
} from '@/lib/training-facility/focus-scoring'
import { targetForDay } from '@/lib/training-facility/goal-targets'
import type { SetPatch } from '@/lib/training-facility/set-edit'
import { countedReps } from '@/lib/training-facility/set-reps'
import { computeStrengthStreaks } from '@/lib/training-facility/strength-streaks'
import { countWorkingSets } from '@/lib/training-facility/working-sets'
import {
  filterSetsForDay,
  formatDayLabel,
  localNoonIsoForDay,
  toDayKey,
  totalsByExercise,
} from '@/lib/training-facility/strength-today'
import type {
  ExerciseGoal,
  MonthlyFocus,
  StrengthSet,
  WeightRoomData,
  WorkoutTemplate,
} from '@/types/weight-room'

import { ActivityRings, type RingProgress } from './ActivityRings'
import { LiveWorkoutPanel } from './LiveWorkoutPanel'
import { LogDayPicker } from './LogDayPicker'
import { MonthlyFocusCard } from './MonthlyFocusCard'
import { QuickLog } from './QuickLog'
import { SetList } from './SetList'
import { StreakBadge } from './StreakBadge'
import { UpcomingFocusStrip } from './UpcomingFocusStrip'
import { UpcomingGoalChangeStrip } from './UpcomingGoalChangeStrip'
import {
  buildExerciseLabels,
  exerciseLabel,
  slugLabel,
} from '@/lib/training-facility/exercise-labels'

/**
 * Admin Log View data island (#197). Owns the strength dataset that
 * powers the dashboard-style admin page at
 * `/training-facility/weight-room/log` — activity rings, streak
 * badges, the QuickLog form, and the selected day's SetList live here
 * behind a single `getWeightRoomData()` read.
 *
 * The view is day-addressable (#202): a {@link LogDayPicker} above the
 * grid defaults to today, and selecting a past day flips rings, totals,
 * and the set list to that day while stamping newly logged sets onto it
 * (local noon, via `logged_at`). Streak badges always show the all-time
 * computation regardless of the selected day.
 *
 * Always renders the admin-only surfaces (quick-log form + set-list
 * edit and delete buttons) because the parent page is already admin-gated by
 * `requireAdminPage()`. No empty-state preview branch — admins log
 * real sets, not a demo fixture.
 *
 * Mirrors the write orchestration the previous Today-view island used:
 * busy flag lifts up to disable delete + log in flight, and a
 * monotonic request id keeps an older read from clobbering a newer one.
 * The id guards `refetch` as well as the mount read because `busy` does
 * not serialise every writer: the live workout panel keeps its own busy
 * flag, so a quick-log tap can start a second refetch while the panel's
 * is still in flight, and whichever read resolves last would otherwise win.
 */
/** Props for {@link LogDataIsland}. */
export interface LogDataIslandProps {
  /**
   * Templates available to start a workout from (#376), server-fetched by the
   * page. Passed in rather than fetched here so the panel doesn't add a second
   * client round trip on every mount of an admin page that already reads a lot.
   */
  templates?: readonly WorkoutTemplate[]
}

export function LogDataIsland({ templates = [] }: LogDataIslandProps = {}): JSX.Element {
  const [data, setData] = useState<WeightRoomData | null | undefined>(undefined)
  // `loadError` is the "fetch threw" branch, distinct from `data === null`
  // (the "tables are genuinely empty" branch). Splitting them keeps a
  // transient Supabase blip from masquerading as "no data yet."
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState<boolean>(false)
  // Day the whole view is pointed at (#202) — rings, totals, SetList,
  // and the `logged_at` of newly logged sets all follow this key. Lazy
  // initializer so "today" is computed once at mount, not every render.
  const [selectedDay, setSelectedDay] = useState<string>(() => toDayKey(new Date()))
  const requestIdRef = useRef(0)

  useEffect(() => {
    const id = ++requestIdRef.current
    getWeightRoomData()
      .then(d => {
        if (id === requestIdRef.current) {
          setData(d)
          setLoadError(null)
        }
      })
      .catch((err: unknown) => {
        if (id === requestIdRef.current) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load.')
          setData(prev => (prev === undefined ? null : prev))
        }
      })
    return () => {
      requestIdRef.current += 1
    }
  }, [])

  const refetch = useCallback(async (): Promise<void> => {
    const id = ++requestIdRef.current
    try {
      const d = await getWeightRoomData()
      if (id === requestIdRef.current) {
        setData(d)
        setLoadError(null)
      }
    } catch (err: unknown) {
      if (id === requestIdRef.current) {
        setLoadError(err instanceof Error ? err.message : 'Refresh failed.')
      }
    }
  }, [])

  const lastReps = useMemo(() => (data ? computeLastRepsByExercise(data.sets) : {}), [data])
  const variantSuggestions = useMemo(
    () => (data ? computeVariantSuggestionsByExercise(data.sets) : {}),
    [data]
  )

  if (data === undefined) {
    return (
      <div
        className="rounded-[1.6rem] border border-white/10 bg-black/30 p-10 text-center text-sm text-white/55"
        data-testid="log-loading"
      >
        Loading today’s sets…
      </div>
    )
  }

  // `data === null` here means the tables are genuinely empty (or a
  // mount-fetch failure that settled the state to null). Either way,
  // surface the form so the admin can add their first set; the rings
  // render in their empty state.
  const surfaceData: WeightRoomData = data ?? {
    goals: [],
    sets: [],
    imported_at: '',
    monthly_focus: [],
  }
  const todayKey = toDayKey(new Date())
  // Pickers offer live movements and templates only; archived ones stay
  // rendered wherever they're already referenced, they just aren't selectable.
  const activeExercises = (surfaceData.exercises ?? []).filter(e => e.archived !== true)
  const activeTemplates = templates.filter(t => t.archived !== true)
  // Display-only backfill flag. After a midnight rollover `selectedDay`
  // (set at mount) lags `todayKey` — that's intentional: the view stays
  // on the day the admin was logging against, now flagged as a backfill
  // by the picker. The *write* path recomputes this at tap time inside
  // onLog so a stale render closure can't stamp the wrong day.
  const isBackfilling = selectedDay !== todayKey
  const setsForDay = filterSetsForDay(surfaceData.sets, selectedDay)
  const totals = totalsByExercise(setsForDay)

  // The focuses active on the *viewed* day (#255, #286) — up to one per
  // category (upper + lower). A `kind: 'focus'` goal only earns a ring /
  // streak / quick-log button while its window covers the day, so a
  // finished or future focus doesn't leave a stale empty ring. Permanent
  // goals always show.
  const activeFocuses = activeFocusesForDay(surfaceData.monthly_focus, selectedDay)
  const visibleGoals = goalsVisibleOnDay(surfaceData.goals, surfaceData.monthly_focus, selectedDay)
  const upcoming = upcomingFocuses(surfaceData.monthly_focus, todayKey)

  // Score the viewed day against the target that was live *that* day (#362).
  // The picker can point this whole surface at a past date, so reading the
  // current target would render a completed July day as 30/50 instead of the
  // 30/30 it actually was — the same retroactive re-scoring the history view
  // fixes. `target_history` is deliberately preserved so anything downstream
  // that resolves per-day (streaks) still sees the full series.
  //
  // Same rule as the Today board: a focus goal takes its active rotation's
  // target, unit and color. Its stored row still holds the first rotation's
  // (#258). An out-of-window focus has no bar, so it keeps its own.
  const forSelectedDay = (goal: ExerciseGoal): { goal: ExerciseGoal; unit: VolumeUnit } => {
    const bar = goalDayTargetResolver(goal, surfaceData.monthly_focus)(selectedDay)
    return {
      goal: {
        ...goal,
        daily_target: bar?.target ?? targetForDay(goal, selectedDay),
        color: goalColorOnDay(goal, surfaceData.monthly_focus, selectedDay),
      },
      unit: bar?.unit ?? 'reps',
    }
  }
  const visibleDayGoals = visibleGoals.map(forSelectedDay)

  const rings: RingProgress[] = visibleDayGoals.map(({ goal, unit }) => ({
    goal,
    unit,
    totalReps:
      unit === 'sets'
        ? // Working sets, so one pass down a rack fills the ring once (#457).
          countWorkingSets(setsForDay.filter(s => s.exercise === goal.exercise))
        : (totals.get(goal.exercise) ?? 0),
  }))
  // Streaks get the unmodified goals: they span the whole log and resolve
  // each day's bar themselves, so pinning one day's target here would be
  // exactly wrong.
  const streaks = computeStrengthStreaks(
    surfaceData.sets,
    visibleGoals,
    undefined,
    undefined,
    surfaceData.monthly_focus
  )
  // SetList color/label lookup spans *all* goals (incl. inactive focuses)
  // so a backfilled out-of-window set still resolves its exercise.
  const exerciseLabels = buildExerciseLabels(surfaceData.exercises)
  const allDayGoals = surfaceData.goals.map(forSelectedDay)
  const goalsByExercise = Object.fromEntries(allDayGoals.map(({ goal }) => [goal.exercise, goal]))
  const targetUnits = Object.fromEntries(allDayGoals.map(({ goal, unit }) => [goal.exercise, unit]))

  // Focus card inputs per active focus: today's progress in the focus's
  // own unit (reps or distinct sets), plus windowed adherence and load
  // stats.
  const focusCards = activeFocuses.map(focus =>
    buildFocusCardProps(
      focus,
      setsForDay,
      surfaceData.sets,
      // Implements moved per set — shrugs carry two dumbbells, so their tonnage
      // counts both. Without this the card would disagree with the Trophy
      // Room's figure for the same movement.
      goalsByExercise[focus.exercise]?.load_multiplier ?? 1
    )
  )

  return (
    <div className="flex flex-col gap-8">
      {loadError ? <LoadErrorBanner message={loadError} /> : null}

      {/* Live recording (#376) sits above the grease-the-groove dashboard
          rather than replacing it: pull-ups and push-ups are in the templates
          *and* in the daily rings, so forcing a choice between the two
          surfaces would make one of them wrong. */}
      <LiveWorkoutPanel
        sets={surfaceData.sets}
        exercises={activeExercises}
        templates={activeTemplates}
        disabled={busy}
        onChanged={refetch}
      />

      <LogDayPicker selectedDay={selectedDay} todayKey={todayKey} onSelectDay={setSelectedDay} />

      <UpcomingFocusStrip focuses={upcoming} />
      {/* Scheduled daily-target changes (#371) — announced beside the queued
          focus rotations, since both answer "what changes next". */}
      <UpcomingGoalChangeStrip goals={visibleGoals} todayKey={todayKey} />

      <div className="grid gap-8 lg:grid-cols-[auto_1fr] lg:items-start">
        <div className="flex w-full max-w-[264px] flex-col items-center gap-4">
          <ActivityRings rings={rings} size={264} className="w-full max-w-[264px]" />
          <div className="grid w-full gap-2">
            {visibleDayGoals.map(({ goal }) => (
              <StreakBadge
                key={goal.exercise}
                exercise={exerciseLabel(goal)}
                streak={streaks[goal.exercise] ?? { current: 0, longest: 0 }}
                accentColor={goal.color}
              />
            ))}
          </div>
          {focusCards.map(card => (
            <MonthlyFocusCard
              key={card.focus.id}
              focus={card.focus}
              todayProgress={card.todayProgress}
              adherence={card.adherence}
              loadStats={card.loadStats}
            />
          ))}
        </div>

        <div className="flex flex-col gap-6">
          {visibleGoals.length > 0 ? (
            <QuickLog
              goals={visibleDayGoals.map(({ goal }) => goal)}
              targetUnits={targetUnits}
              lastReps={lastReps}
              variantSuggestions={variantSuggestions}
              onLog={({ exercise, reps, variant }) => {
                // Recompute "today" at tap time rather than reusing the
                // render-scoped isBackfilling — a page left mounted across
                // local midnight would otherwise have a stale closure and
                // silently stamp the set with the new day's now() while
                // the view still shows the previous day (Codex P2 on
                // #228). Backfills stamp local noon of the selected day;
                // same-day logs omit logged_at so the API keeps its now()
                // default (real time-of-day on the set row). `|| undefined`
                // guards the '' unparseable-key fallback.
                const isBackfillAtTap = selectedDay !== toDayKey(new Date())
                return logSet(
                  exercise,
                  reps,
                  isBackfillAtTap ? localNoonIsoForDay(selectedDay) || undefined : undefined,
                  variant,
                  setBusy,
                  refetch
                )
              }}
              busy={busy}
            />
          ) : (
            <p className="rounded-2xl border border-white/10 bg-black/30 p-4 text-sm text-white/65">
              No goals configured yet —{' '}
              <a
                href="/training-facility/weight-room/settings"
                className="text-amber-200 underline-offset-4 hover:underline"
              >
                add one in Settings
              </a>{' '}
              before logging sets.
            </p>
          )}
          <SetList
            setsToday={setsForDay}
            goalsByExercise={goalsByExercise}
            targetUnits={targetUnits}
            labels={exerciseLabels}
            onDelete={s =>
              deleteSet(
                s,
                setBusy,
                refetch,
                slugLabel(s.exercise, goalsByExercise[s.exercise], exerciseLabels)
              )
            }
            onEdit={(s, patch) => updateSet(s, patch, setBusy, refetch)}
            busy={busy}
            dayLabel={isBackfilling ? formatDayLabel(selectedDay) || selectedDay : 'Today'}
          />
        </div>
      </div>
    </div>
  )
}

/**
 * POST a new strength set, then refetch so rings + list reflect on-disk truth.
 *
 * @param loggedAt Optional ISO timestamp for backdated sets (#202).
 *   Omitted for same-day logs so the API's `now()` default stamps the
 *   real time-of-day.
 * @param variant Optional grip / width / tempo (#254), already trimmed.
 *   Omitted from the body when empty so the set logs unspecified; the
 *   API lowercases it, so no case normalization is needed here.
 */
async function logSet(
  exercise: string,
  reps: number,
  loggedAt: string | undefined,
  variant: string | undefined,
  setBusy: (v: boolean) => void,
  refetch: () => Promise<void>
): Promise<void> {
  setBusy(true)
  try {
    const res = await fetch('/api/admin/weight-room/sets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        exercise,
        reps,
        ...(loggedAt ? { logged_at: loggedAt } : {}),
        ...(variant ? { variant } : {}),
      }),
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(body.error ?? `Save failed (${res.status})`)
    }
    await refetch()
  } finally {
    setBusy(false)
  }
}

/**
 * Correct one logged set through the admin PATCH endpoint, then refetch so the
 * rings, totals and list reflect on-disk truth. The set keeps its id,
 * `logged_at` and any workout position, which delete-and-relog would lose.
 *
 * @param patch Only the fields that changed; `null` clears a weight or grip.
 * @throws with the server's message when the write is rejected.
 */
async function updateSet(
  set: StrengthSet,
  patch: SetPatch,
  setBusy: (v: boolean) => void,
  refetch: () => Promise<void>
): Promise<void> {
  setBusy(true)
  try {
    const res = await fetch(`/api/admin/weight-room/sets/${set.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(body.error ?? `Save failed (${res.status})`)
    }
    await refetch()
  } finally {
    setBusy(false)
  }
}

/**
 * Drop one logged set via the admin DELETE endpoint, then refetch so
 * the rings + list reflect on-disk truth. Confirms with the user first
 * because the action isn't undoable client-side and undoing it
 * requires re-logging the set.
 */
async function deleteSet(
  set: StrengthSet,
  setBusy: (v: boolean) => void,
  refetch: () => Promise<void>,
  label: string = set.exercise
): Promise<void> {
  // A set with no recorded count (#440) must not read "set of null".
  const ok = window.confirm(
    set.reps === null
      ? `Delete this ${label} set? Its rep count was not recorded.`
      : `Delete this set of ${set.reps} ${label}?`
  )
  if (!ok) return
  setBusy(true)
  try {
    const res = await fetch(`/api/admin/weight-room/sets/${set.id}`, {
      method: 'DELETE',
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(body.error ?? `Delete failed (${res.status})`)
    }
    await refetch()
  } finally {
    setBusy(false)
  }
}

/**
 * Per-exercise last-logged rep count, used to seed the QuickLog
 * "Custom" input. Walks the full `sets` array (not just today's) so
 * the seed survives a midnight rollover.
 */
function computeLastRepsByExercise(sets: readonly StrengthSet[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const s of sets) {
    // Seeds the rep stepper, so a set with no recorded count is skipped rather
    // than seeding it with zero (#440).
    if (s.reps !== null) out[s.exercise] = s.reps
  }
  return out
}

/**
 * Per-exercise list of previously-logged variants (#254), most-recent
 * first with duplicates removed — feeds each QuickLog row's grip
 * datalist. `sets` arrives oldest → newest, so we walk it forward and
 * unshift each newly-seen variant to keep the freshest grips at the top
 * of the suggestion list. Untagged sets contribute nothing.
 */
function computeVariantSuggestionsByExercise(
  sets: readonly StrengthSet[]
): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const s of sets) {
    const variant = s.variant
    if (!variant) continue
    const list = (out[s.exercise] ??= [])
    const existing = list.indexOf(variant)
    if (existing !== -1) list.splice(existing, 1)
    list.unshift(variant)
  }
  return out
}

/**
 * Assemble {@link MonthlyFocusCard} inputs for the active focus: today's
 * progress in the focus's own unit (total reps, or distinct-set count
 * for a `sets` target), plus windowed adherence and load stats computed
 * over the full set history.
 *
 * @param focus The focus active on the viewed day.
 * @param setsForDay Sets already filtered to the viewed day.
 * @param allSets The full set log, for window-spanning adherence + load.
 * @param loadMultiplier Implements moved per set, from the focus exercise's
 *   goal. Scales tonnage only — top set and average load stay per-implement.
 */
function buildFocusCardProps(
  focus: MonthlyFocus,
  setsForDay: readonly StrengthSet[],
  allSets: readonly StrengthSet[],
  loadMultiplier = 1
): {
  focus: MonthlyFocus
  todayProgress: number
  adherence: ReturnType<typeof computeFocusAdherence>
  loadStats: ReturnType<typeof computeFocusLoadStats>
} {
  const focusSetsToday = setsForDay.filter(s => s.exercise === focus.exercise)
  const todayProgress =
    focus.target_kind === 'sets'
      ? countWorkingSets(focusSetsToday)
      : focusSetsToday.reduce((n, s) => n + countedReps(s), 0)
  return {
    focus,
    todayProgress,
    adherence: computeFocusAdherence(focus, allSets),
    loadStats: computeFocusLoadStats(focus, allSets, loadMultiplier),
  }
}

function LoadErrorBanner({ message }: { message: string }): JSX.Element {
  return (
    <p
      role="alert"
      data-testid="log-load-error"
      className="rounded-2xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 font-mono text-[12px] text-rose-200"
    >
      {message}
    </p>
  )
}
