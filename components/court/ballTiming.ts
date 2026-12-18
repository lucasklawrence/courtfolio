/** Duration of a single dribble across Lucas's body, in milliseconds. */
export const CROSSOVER_MS = 640

/** Milliseconds for a change of hand while reversing direction. */
export const CUT_MS = 320

/** One rotation of the ball on Lucas's fingertip, in milliseconds. */
export const SPIN_MS = 560

/** Jump shot timing and the handoff from the drawn ball to the free-flying ball. */
export const LUCAS_SHOT = {
  /** First frame without the ball, in milliseconds from the start of the gather. */
  releaseMs: 320,
  /** Time in milliseconds until both feet land and the watching pose takes over. */
  durationMs: 640,
  /** Ball center to the right of the feet in sprite widths. Negate when facing left. */
  x: 14 / 48,
  /** Ball center above the feet in sprite heights, with positive Y pointing down. */
  y: -42 / 48,
  /** Ball radius in sprite widths. */
  radius: 6 / 48,
} as const
