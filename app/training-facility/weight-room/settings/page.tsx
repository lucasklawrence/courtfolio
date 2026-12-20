import type { JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingReadError } from '@/components/training-facility/TrainingReadError'
import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { AchievementSettings } from '@/components/training-facility/weight-room/AchievementSettings'
import { ExerciseCatalogSettings } from '@/components/training-facility/weight-room/ExerciseCatalogSettings'
import { MonthlyFocusSettings } from '@/components/training-facility/weight-room/MonthlyFocusSettings'
import { StrengthSettings } from '@/components/training-facility/weight-room/StrengthSettings'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { requireAdminPage } from '@/lib/auth/require-admin-page'
import { TemplateBuilder } from '@/components/training-facility/weight-room/TemplateBuilder'
import {
  getWeightRoomAchievementsServer,
  getWeightRoomDataServer,
  getWeightRoomExercisesServer,
  getWorkoutTemplatesServer,
} from '@/lib/data/weight-room-server'
import { isWeightRoomEnabled } from '@/lib/feature-flags'

/**
 * Stands in for the main dataset when its read throws, so the page can tell a
 * failed read apart from the legitimate `null` the reader returns for an empty
 * log. The monthly-focus editor needs the difference: an empty list there
 * invites re-creating focuses that do exist.
 */
const DATA_READ_FAILED: unique symbol = Symbol('weight-room data read failed')

/**
 * Weight Room settings page (#79). Admin-only — non-admins get a 404
 * via `notFound()` so the route doesn't even hint at its existence to
 * unauthenticated viewers.
 *
 * Server Component because the admin check has to run server-side
 * (`ADMIN_EMAILS` is intentionally not a `NEXT_PUBLIC_*` var, so the
 * allowlist never reaches the browser bundle). The actual editor UI is
 * a client component that posts to the admin API routes — see
 * {@link StrengthSettings}.
 *
 * Goals are read server-side and passed to the client island so the
 * form hydrates with current values; the client refreshes via
 * `router.refresh()` after each mutation to pick up the new state.
 */
export default async function WeightRoomSettingsPage(): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()
  await requireAdminPage()

  // Keep independent editors available, but require every input an editor relies on.
  const [data, achievements, exercises, templates] = await Promise.all([
    getWeightRoomDataServer().catch((): typeof DATA_READ_FAILED => DATA_READ_FAILED),
    getWeightRoomAchievementsServer().catch(() => null),
    getWeightRoomExercisesServer().catch(() => null),
    getWorkoutTemplatesServer().catch(() => null),
  ])
  const dataReadFailed = data === DATA_READ_FAILED
  const weightRoom = dataReadFailed ? null : data
  const goals = weightRoom?.goals ?? []
  const focuses = weightRoom?.monthly_focus ?? []
  // Pickers offer live movements only; an archived one stays rendered wherever
  // it's already referenced, it just isn't selectable for something new.
  const activeExercises = exercises?.filter(exercise => exercise.archived !== true)

  return (
    <TrainingPage
      title="Goals & exercises"
      art="weights"
      subtitle="Set daily goals and pick colors for the rings and heatmaps."
      navigation={<WeightRoomSubNav active="settings" isAdmin />}
    >
      <section className="mt-10">
        {dataReadFailed ? (
          <TrainingReadError message="Couldn’t load daily goals." />
        ) : (
          <StrengthSettings initialGoals={goals} />
        )}
      </section>

      <section className="mt-14 border-t border-white/10 pt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.32em] text-amber-300/80">
          Monthly focus
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-7 text-[#e8d5be]">
          The &ldquo;grease the groove&rdquo; rotation: one movement per lane for a stretch of days,
          with its own ring on the Today board while it runs. Queue the next one here; it appears in
          the Up Next strip until its start date.
        </p>
        <div className="mt-6">
          {dataReadFailed || !activeExercises ? (
            <TrainingReadError message="Couldn’t load monthly focus." />
          ) : (
            <MonthlyFocusSettings initialFocuses={focuses} exercises={activeExercises} />
          )}
        </div>
      </section>

      <section className="mt-14 border-t border-white/10 pt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.32em] text-amber-300/80">
          Workout templates
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-7 text-[#e8d5be]">
          Named prescriptions — &ldquo;Chest Day 1&rdquo;, an ordered list of movements with their
          sets and reps. A template is a <em>plan</em>: running one produces a workout session, and
          editing it afterwards never changes what a past session says it prescribed. Leave reps
          blank for a movement you take to failure.
        </p>
        <div className="mt-6">
          {!templates || !activeExercises ? (
            <TrainingReadError message="Couldn’t load workout templates." />
          ) : (
            <TemplateBuilder initialTemplates={templates} exercises={activeExercises} />
          )}
        </div>
      </section>

      <section className="mt-14 border-t border-white/10 pt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.32em] text-amber-300/80">
          Movement catalog
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-7 text-[#e8d5be]">
          Every movement you can log a set against. A daily goal above is an <em>overlay</em> on
          this list — a gym lift only needs a row here, no ring and no target. Movements with logged
          sets can&rsquo;t be deleted, only archived.
        </p>
        <div className="mt-6">
          {!exercises || dataReadFailed ? (
            <TrainingReadError message="Couldn’t load movement catalog." />
          ) : (
            <ExerciseCatalogSettings
              initialExercises={exercises}
              goalSlugs={goals.map(goal => goal.exercise)}
            />
          )}
        </div>
      </section>

      <section className="mt-14 border-t border-white/10 pt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.32em] text-amber-300/80">
          Trophy Room
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-7 text-[#e8d5be]">
          The achievement ladder behind{' '}
          <Link
            href="/training-facility/weight-room/achievements"
            className="underline decoration-dotted underline-offset-4 hover:text-amber-200"
          >
            the trophy room
          </Link>
          . Nothing is stored as &ldquo;earned&rdquo; &mdash; retune a threshold and the wall
          re-resolves from the whole set log on the next visit.
        </p>
        <div className="mt-6">
          {!achievements || dataReadFailed ? (
            <TrainingReadError message="Couldn’t load trophy settings." />
          ) : (
            <AchievementSettings
              initialAchievements={achievements}
              exercises={goals.map(g => g.exercise)}
            />
          )}
        </div>
      </section>
    </TrainingPage>
  )
}
