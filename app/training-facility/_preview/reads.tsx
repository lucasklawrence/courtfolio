import 'server-only'
import { cache } from 'react'
import { connection } from 'next/server'
import { isAdminRequest as checkAdmin } from '@/lib/auth/admin-session'
import * as weights from '@/lib/data/weight-room-server'
import * as cardio from '@/lib/data/cardio-server'
import * as otf from '@/lib/data/otf-server'
import { getMovementBenchmarksServer as movements } from '@/lib/data/movement-server'
import { buildWeightRoomDemoData, buildWorkoutDemoData } from '@/constants/weight-room-demo-fixture'
import { CARDIO_DEMO_DATA } from '@/constants/cardio-demo-fixture'
import type { OtfData } from '@/types/otf'
import type { WeightRoomAchievement, WeightRoomExercise } from '@/types/weight-room'

// Some hosts proxy DNS even for paused Supabase projects. Probe only the
// configured staging API and never send a key, session or workout record.
const STAGING_HOST = 'tztrsfefesacnbreerhp.supabase.co'

/** Whether the preview should serve samples because the staging service is offline. */
export const isTrainingPreviewOffline = cache(async () => {
  const environment = process.env.VERCEL_ENV
  if (environment && environment !== 'preview') return false
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!url || !URL.canParse(url)) return false
  const { hostname, origin } = new URL(url)
  // Allow isolated local tests to supply an explicitly unreachable host.
  if (environment === 'preview' && hostname.endsWith('.invalid')) return true
  if (hostname !== STAGING_HOST) return false

  await connection()
  try {
    const result = await fetch(origin + '/auth/v1/health', {
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(850),
      redirect: 'manual',
    })
    // The gateway may require a key. A 401 or 403 still proves it is up.
    return result.status === 404 || result.status >= 500
  } catch {
    return true
  }
})

/** Explicitly mark sample numbers in standalone previews while staging is unreachable. */
export async function TrainingPreviewNotice() {
  if (!(await isTrainingPreviewOffline())) return null
  return (
    <p
      role="note"
      data-training-sample=""
      className="border-y border-[#548c89] bg-[#1a373e] px-3 py-2 text-center text-sm text-[#acf7eb]"
    >
      <strong>Sample data</strong> · Read-only preview
    </p>
  )
}

function publicRead<Args extends unknown[], Result>(
  read: (...args: Args) => Promise<Result>,
  sample: (...args: Args) => Result
) {
  return async (...args: Args): Promise<Result> =>
    (await isTrainingPreviewOffline()) ? sample(...args) : read(...args)
}

const training = cache(() => {
  const now = new Date()
  const workout = buildWorkoutDemoData(now)
  const groove = buildWeightRoomDemoData(now)
  const exercises: WeightRoomExercise[] = [
    ...workout.exercises,
    { slug: 'pullups', display_name: 'Pullups', equipment: 'bodyweight', muscle_group: 'back' },
  ]
  // Two seasons give the comparison page a real gap to detect, while rest
  // days make the daily heatmap useful for testing selection and scrolling.
  const seasons = Array.from({ length: 26 }, (_, week) => {
    const days = week < 20 ? (week + 2) * 7 : 420 + (week - 20) * 7
    return groove.sets.slice(0, 13 + ((week * 7) % 22)).map((set, i) => ({
      ...set,
      id: 'season-' + week + '-' + i,
      logged_at: new Date(Date.parse(set.logged_at) - days * 86400000).toISOString(),
      reps: Math.max(1, (set.reps ?? 1) + ((week * 3 + i) % 7) - 4),
    }))
  }).flat()
  const sets = [...seasons, ...groove.sets, ...workout.sets].sort((a, b) =>
    a.logged_at.localeCompare(b.logged_at)
  )
  return { ...workout, exercises, strength: { ...groove, sets, exercises } }
})

const medals: WeightRoomAchievement[] = [
  { id: 'first', label: 'On the board', exercise: null, scope: 'set', threshold: 10 },
  { id: 'hundred', label: 'Century club', exercise: null, scope: 'day', threshold: 100 },
  { id: 'two', label: 'Double century', exercise: null, scope: 'day', threshold: 200 },
  { id: 'prime', label: 'Five straight', exercise: null, scope: 'streak', threshold: 5 },
  { id: 'week', label: 'Perfect week', exercise: null, scope: 'streak', threshold: 7 },
  { id: 'lifetime', label: 'Ten thousand', exercise: null, scope: 'lifetime', threshold: 10000 },
  { id: 'volume', label: 'Overtime', exercise: 'pushups', scope: 'week', threshold: 500 },
  { id: 'month', label: 'Big month', exercise: 'pushups', scope: 'month', threshold: 3000 },
  { id: 'bar', label: 'Above the bar', exercise: 'pullups', scope: 'set', threshold: 10 },
  { id: 'bar2', label: 'One more rep', exercise: 'pullups', scope: 'set', threshold: 15 },
]

const orange = cache((): OtfData => {
  const now = new Date()
  const sessions = Array.from({ length: 18 }, (_, i) => {
    const started = new Date(now)
    started.setUTCHours(16, 0, 0, 0)
    started.setUTCDate(started.getUTCDate() - 1 - i * 3)
    const splat = 12 + ((i * 7) % 13)
    return {
      started_at: started.toISOString(),
      splat,
      calories: 471 + ((i * 31) % 224),
      steps: 4140 + ((i * 197) % 1560),
      avg_hr: 139 + (i % 9),
      peak_hr: 173 + (i % 10),
      zones_min: { gray: 3, blue: 7, green: 46 - splat, orange: splat - 3, red: 3 },
      class_type: i % 3 === 0 ? 'Tread-focused' : 'Tread + Row',
      class_format: i % 3 === 0 ? 'Tread 50' : i % 2 ? '2G' : '3G',
      treadmill: { time: '24:00', distance_mi: 2.2 + ((i * 7) % 13) / 10, avg_incline: 1.5 },
      ...(i % 3 === 0
        ? {}
        : { rower: { time: '08:00', distance_m: 1280 + i * 19, avg_watt: 170 + i } }),
    }
  })
  return { sessions, imported_at: now.toISOString() }
})

// Anchor cardio sessions to complete days so that a session link generated
// in one request resolves to the same timestamp in the next.
const sampleCardio = cache(() => {
  const now = new Date()
  now.setUTCHours(16, 0, 0, 0)
  const sessions = CARDIO_DEMO_DATA.sessions.map((row, i) => ({
    ...row,
    date: new Date(
      now.getTime() - (1 + 2 * (CARDIO_DEMO_DATA.sessions.length - 1 - i)) * 86400000
    ).toISOString(),
  }))
  return { ...CARDIO_DEMO_DATA, sessions }
})

/** Admin controls never appear on sample data. Owner routes use the regular authorization guard. */
export const isAdminRequest = publicRead(checkAdmin, () => false)
/** Read the visitor's view of strength goals and logged sets. */
export const getWeightRoomDataServer = publicRead(
  weights.getWeightRoomDataServer,
  () => training().strength
)
/** Read the badge thresholds belonging to the same display data. */
export const getWeightRoomAchievementsServer = publicRead(
  weights.getWeightRoomAchievementsServer,
  () => medals
)
/** Read the public exercise catalog. */
export const getWeightRoomExercisesServer = publicRead(
  weights.getWeightRoomExercisesServer,
  () => training().exercises
)
/** Read the public workout list. */
export const getWeightRoomWorkoutsServer = publicRead(
  weights.getWeightRoomWorkoutsServer,
  () => training().workouts
)
/** Read the templates displayed with a workout. */
export const getWorkoutTemplatesServer = publicRead(
  weights.getWorkoutTemplatesServer,
  () => training().templates
)
/** Read the public OrangeTheory classes. */
export const getOtfDataServer = publicRead(otf.getOtfDataServer, orange)
/** Read the ladder for the monthly mileage board. */
export const getOtfMileageAwardsServer = publicRead(otf.getOtfMileageAwardsServer, () => [
  { id: '5k', label: '5K', miles: 3.1 },
  { id: 'half', label: 'Half marathon', miles: 13.1 },
  { id: 'marathon', label: 'Marathon', miles: 26.2 },
])
/** Read the public cardio series. */
export const getCardioDataServer = publicRead(cardio.getCardioDataServer, sampleCardio)
/** Open one session using the same timestamps as the overview. */
export const getCardioSession = publicRead(cardio.getCardioSession, (startedAt: string) => {
  const session = sampleCardio().sessions.find(row => row.date === startedAt)
  if (!session) return null
  const average = session.avg_hr ?? 105
  const range = (session.max_hr ?? average + 12) - average
  const samples = Array.from({ length: Math.floor(session.duration_seconds / 5) }, (_, i) => ({
    ts: new Date(Date.parse(session.date) + i * 5000).toISOString(),
    bpm: Math.round(average + range * (Math.sin(i / 13) * 0.7 + Math.sin(i / 4) * 0.3)),
  }))
  return { session, samples }
})
/** Read the benchmark annotations for cardio charts. */
export const getMovementBenchmarksServer = publicRead(movements, () => [])
