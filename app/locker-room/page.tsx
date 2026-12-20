import { RoomFrame } from '@/components/court/RoomFrame'
import { Lockers } from '@/components/locker-room/Lockers'

/** The gear collection inside the gym, with a persistent description of the selected object. */
export default function LockerRoomPage() {
  return (
    <RoomFrame
      current="locker-room"
      title="Locker Room"
      accessibleTitle="Locker Room - Select an item to get more info"
    >
      <Lockers />
    </RoomFrame>
  )
}
