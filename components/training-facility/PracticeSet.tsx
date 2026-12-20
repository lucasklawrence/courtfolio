'use client'

import { useState } from 'react'
import { LucasSprite } from '@/components/court/LucasSprite'
import { useRoomPaused } from '@/components/court/RoomFrame'
import { QuickLog } from './weight-room/QuickLog'
import { ActivityRings } from './weight-room/ActivityRings'
import styles from './PracticeSet.module.css'

const goals = [
  { exercise: 'pushups', display_name: 'Push-ups', daily_target: 25, color: '#ffbf4d' },
  { exercise: 'pullups', display_name: 'Pull-ups', daily_target: 10, color: '#71ebcf' },
]

type SetEntry = { exercise: string; reps: number; variant?: string }

/** A visitor can try the same controls as the owner with a disposable in-memory log. */
export function PracticeSet() {
  const paused = useRoomPaused()
  const [sets, setSets] = useState<SetEntry[]>([])
  const [index, setIndex] = useState(0)
  const goal = goals[index]
  const rings = goals.map(goal => ({
    goal,
    totalReps: sets.reduce(
      (total, set) => total + (set.exercise === goal.exercise ? set.reps : 0),
      0
    ),
  }))
  const last = sets.at(-1)
  const lastRing = rings.find(ring => ring.goal.exercise === last?.exercise)
  const lastReached = lastRing && lastRing.totalReps >= lastRing.goal.daily_target
  const reached = rings[index].totalReps >= goal.daily_target
  return (
    <>
      <p id="hall-description">
        Practice only. These sample sets disappear when you close this window.
      </p>
      <div className={styles.board}>
        <ActivityRings rings={rings} size={104} showReadout={false} />
        <div>
          {rings.map(({ goal, totalReps }) => (
            <div key={goal.exercise}>
              <span style={{ color: goal.color }}>{goal.display_name}</span>
              <b>
                {totalReps} / {goal.daily_target}
              </b>
            </div>
          ))}
        </div>
        <div className={styles.lucas}>
          {reached ? (
            <LucasSprite pose="trophy" paused={paused} />
          ) : (
            <span
              key={goal.exercise + sets.length}
              aria-hidden="true"
              className={styles.rep}
              data-exercise={goal.exercise}
              data-paused={paused}
            />
          )}
        </div>
      </div>
      <div className={styles.choose} role="group" aria-label="Practice exercise">
        {goals.map((option, i) => (
          <button key={option.exercise} aria-pressed={i === index} onClick={() => setIndex(i)}>
            {option.display_name}
          </button>
        ))}
      </div>
      <QuickLog
        key={goal.exercise}
        goals={[goal]}
        onLog={async entry => {
          setSets(previous => [...previous, entry])
        }}
      />
      <footer>
        <span role="status" aria-atomic="true">
          {last
            ? `Set ${sets.length} · ${last.reps} ${lastRing?.goal.display_name.toLowerCase()}${last.variant ? ' · ' + last.variant : ''}`
            : 'Pick a rep count to fill a ring.'}
          {lastReached && <strong> · Goal reached!</strong>}
        </span>
        <button
          disabled={!last}
          onClick={() => {
            if (last) setIndex(goals.findIndex(item => item.exercise === last.exercise))
            setSets(previous => previous.slice(0, -1))
          }}
        >
          Undo
        </button>
      </footer>
    </>
  )
}
