import styles from './Court.module.css'

/** The wall stays upright when the hardwood turns to fit a portrait screen. */
export function Hardwood() {
  return (
    <div aria-hidden="true" className={styles.gymBackdrop}>
      <div className={styles.wall} />
      <div className={styles.hardwood}>
        <div className={styles.wood} />
      </div>
    </div>
  )
}
