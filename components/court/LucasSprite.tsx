import { CROSSOVER_MS, CUT_MS, LUCAS_SHOT, SPIN_MS } from './ballTiming'
import styles from './LucasSprite.module.css'

/** Actions available to Lucas on the court and in the tunnel. */
export type LucasPose =
  | 'idle'
  | 'dribble'
  | 'walk'
  | 'spin'
  | 'work'
  | 'trophy'
  | 'pet'
  | 'crossover'
  | 'shoot'
  | 'watch'
  | 'cut'
  | 'walkFree'

type LucasSpriteProps = {
  /** Action to display. Shots hold the landing, while other poses loop. */
  pose: LucasPose
  /** Court direction. Up shows the back of the jersey. Defaults to right. */
  facing?: 'left' | 'right' | 'up' | 'down'
  /** Freeze the current frame until play resumes. */
  paused?: boolean
  /** Additional styles for the square sprite container. */
  className?: string
}

// Row order matches scripts/draw-lucas.mjs. Durations are milliseconds per eight-frame cycle.
const actions = {
  idle: [0, 2400],
  dribble: [1, 640],
  walk: [2, 480],
  spin: [3, SPIN_MS],
  work: [4, 960],
  trophy: [5, 1200],
  pet: [6, 1040],
  crossover: [7, CROSSOVER_MS],
  shoot: [8, LUCAS_SHOT.durationMs],
  watch: [9, 1200],
  cut: [10, CUT_MS],
  walkFree: [11, 480],
} as const
const directions = { right: 0, left: 1, up: 2, down: 3 }
const rows = Object.keys(actions).length * Object.keys(directions).length

/** Draw Lucas with his feet at the bottom center of the parent square. */
export function LucasSprite({
  pose,
  facing = 'right',
  paused = false,
  className,
}: LucasSpriteProps) {
  const [action, duration] = actions[pose]
  const row = action * 4 + directions[facing]
  return (
    <span
      aria-hidden="true"
      data-pose={pose}
      data-facing={facing}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      <span
        key={pose === 'cut' ? pose + facing : pose}
        className={styles.frames}
        style={{
          backgroundSize: `800% ${rows * 100}%`,
          backgroundPositionY: `${(row / (rows - 1)) * 100}%`,
          animationDuration: `${duration}ms`,
          animationPlayState: paused ? 'paused' : 'running',
        }}
      />
    </span>
  )
}
