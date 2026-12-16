import { WALL_HEIGHT } from './courtMap'
import styles from './Court.module.css'

/** The wall stays upright when the hardwood turns to fit a portrait screen. */
export function Hardwood() {
  return (
    <div
      aria-hidden="true"
      className={styles.gymBackdrop}
      style={{ gridTemplateRows: `${WALL_HEIGHT * 100}% 1fr` }}
    >
      <div className={styles.wall} />
      <div className={styles.hardwood}>
        <div className={styles.wood} />
      </div>
    </div>
  )
}
