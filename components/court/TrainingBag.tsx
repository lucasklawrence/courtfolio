import styles from './Court.module.css'

/** Pixel art for the Training Facility when its lobby is enabled. */
export function TrainingBag() {
  return (
    <svg viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true" className={styles.gym}>
      <path fill="#241526" d="M9 12V8h2V5h2V4h7v1h2v3h2v4h3v2h2v3h1v10h-2v2H4v-1H2V17h1v-3h2v-2Z" />
      <path fill="#8894bb" d="M11 12V8h2V6h7v2h2v4h-2V9h-2V8h-4v1h-1v3Z" />
      <path fill="#fff2cf" d="M13 6h6v1h-6zm-2 2h2v2h-2z" />
      <path fill="#941c35" d="M3 18h1v-3h2v-2h20v2h2v3h1v8h-2v2H5v-1H3Z" />
      <path fill="#ee3935" d="M4 18v-3h2v-2h19v2h2v3h1v6h-3v-6h-3v8H8v-2H4Z" />
      <path fill="#ff8541" d="M6 13h18v1H6zm-2 2h3v1H4zM3 18h2v5H3zm7 3h10v1H10z" />
      <path fill="#49172b" d="M8 15h16v1H8zm-2 2h2v9H6zm18 0h2v10h-2z" />
      <path fill="#21203a" d="M8 12h3v16H8zm12 0h3v16h-3z" />
      <path fill="#52618d" d="M8 13h1v13H8zm12 0h1v13h-1z" />
      <path fill="#331928" d="M13 18h5v-1h2v3h-2v2h2v1h-2v2h-2v1h-4v-3h2v-1h-2v-2h1Z" />
      <path fill="#ffdf4e" d="M15 19h3v1h-1v1h-1v1h2v1h-2v1h-2v1h-1v-1h1v-2h-1v-1h1v-1h1Z" />
      <path fill="#fff3a8" d="M15 19h2v1h-2zm-2 2h2v1h-2zM6 13h2v1H6z" />
      <path fill="#b0b6cc" d="M8 16h3v2H8zm12 0h3v2h-3z" />
      <path fill="#fff" d="M8 16h2v1H8zm12 0h2v1h-2z" />
    </svg>
  )
}
