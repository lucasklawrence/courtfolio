import { notFound } from 'next/navigation'
import { TrainingFacilityShell } from '@/components/training-facility/TrainingFacilityShell'
import { isGymEnabled, isWeightRoomEnabled } from '@/lib/feature-flags'

/** Project Binder entrance to the published workout data, independent of the hallway flag. */
export default function TrainingFacilityTrackingPage() {
  if (!isGymEnabled() && !isWeightRoomEnabled()) notFound()
  return <TrainingFacilityShell tracking />
}
