import { WALL_HEIGHT } from './courtMap'
import styles from './Court.module.css'

/** The wall stays upright when the hardwood turns to fit a portrait screen. */
export function Hardwood({
  inset,
}: {
  /** Width of each courtside strip as a fraction of the entire scene. */
  inset: number
}) {
  return (
    <div
      aria-hidden="true"
      className={styles.gymBackdrop}
      style={{ gridTemplateRows: `${WALL_HEIGHT * 100}% 1fr` }}
    >
      <div className={styles.wall} />
      <div className={styles.hardwood} style={{ marginInline: inset * 100 + '%' }}>
        <div className={styles.wood} />
      </div>
    </div>
  )
}
