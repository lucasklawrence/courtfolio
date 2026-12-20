import {
  isAdminRequest,
  getWeightRoomDataServer,
  getWeightRoomWorkoutsServer,
  getWorkoutTemplatesServer,
} from '@/app/training-facility/_preview/reads'
import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { TrainingReadError } from '@/components/training-facility/TrainingReadError'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { buildWorkoutDemoData } from '@/constants/weight-room-demo-fixture'
import { isPreviewDemoActive } from '@/lib/training-facility/preview-param'

/** Read the three inputs for workout totals together. A missing input invalidates the summary. */
export async function readWorkoutLog(preview: string | string[] | undefined) {
  const [workouts, data, templates, isAdmin] = await Promise.all([
    getWeightRoomWorkoutsServer().catch(() => undefined),
    getWeightRoomDataServer().catch(() => undefined),
    getWorkoutTemplatesServer().catch(() => undefined),
    isAdminRequest().catch(() => false),
  ])
  if (!workouts?.length && isPreviewDemoActive(preview)) {
    return { isAdmin, isPreviewMode: true, log: buildWorkoutDemoData() }
  }
  const log =
    workouts === undefined || data === undefined || templates === undefined
      ? null
      : { workouts, templates, sets: data?.sets ?? [], exercises: data?.exercises ?? [] }
  return { isAdmin, isPreviewMode: false, log }
}

/** Keep the workout navigation available on a failed list, template or session read. */
export function UnavailableWorkoutLog({ isAdmin }: { isAdmin: boolean }) {
  return (
    <TrainingPage
      art="weights"
      title="Session log"
      navigation={<WeightRoomSubNav active="workouts" isAdmin={isAdmin} />}
    >
      <TrainingReadError message="Couldn’t load workouts." />
    </TrainingPage>
  )
}
