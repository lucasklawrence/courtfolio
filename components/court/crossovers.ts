import type { LucasPose } from './LucasSprite'

/** Each row pairs a deliberate move with its running finish, in reversal order. */
export const CROSSOVERS = [
  { key: 'z', name: 'Crossover', pose: 'crossover', cut: 'cut' },
  { key: 'x', name: 'Between legs', pose: 'between', cut: 'cutBetween' },
  { key: 'b', name: 'Behind back', pose: 'behind', cut: 'cutBehind' },
] as const

/** A running crossover plants the outside foot and faces the new direction. */
export function isCut(pose: LucasPose) {
  return CROSSOVERS.some(move => move.cut === pose)
}

/** A deliberate crossover can be played standing still or in mid-stride. */
export function isCrossover(pose: LucasPose) {
  return CROSSOVERS.some(move => move.pose === pose)
}

/** Moves that require Lucas to have the ball before the animation begins. */
export function needsBall(pose: LucasPose) {
  return pose === 'dribble' || pose === 'spin' || isCrossover(pose)
}
