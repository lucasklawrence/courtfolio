import { isGymEnabled, isTrainingFacilityEnabled, isWeightRoomEnabled } from '@/lib/feature-flags'
import { TrainingHall } from './TrainingHall'

/** Place the rooms or their public workout records along the same hallway. */
export function TrainingFacilityShell({
  tracking = false,
}: {
  /** Show the data destinations reachable from the Project Binder. */
  tracking?: boolean
} = {}) {
  return (
    <TrainingHall
      tracking={tracking}
      gym={isGymEnabled()}
      weights={isWeightRoomEnabled()}
      lobby={isTrainingFacilityEnabled()}
    />
  )
}
