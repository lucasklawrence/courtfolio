import type { CourtPoint } from './courtMap'
import { courtLayout, WALL_HEIGHT } from './courtMap'
import { distance, type FloorSize } from './movement'
import { LUCAS_SHOT } from './ballTiming'

/** The left and right baskets become the upper and lower baskets in portrait mode. */
export type Basket = 0 | 1

// Same 480 × 224 drawing as scripts/arena/gym.mjs. The wall stays put when the court rotates.
const wood = 1 - WALL_HEIGHT
const rim = 27.5 / 480

/** Get the foot-space locations of both rims in the current orientation. */
export function rims(size: FloorSize): CourtPoint[] {
  return [rim, 1 - rim].map(u =>
    courtLayout(size).inset
      ? { x: 0.5, y: WALL_HEIGHT + wood * u }
      : { x: u, y: WALL_HEIGHT + wood * 0.5 }
  )
}

/** A deliberate tap on the painted rim targets it even from the opposite baseline. */
export function aimAt(point: CourtPoint, size: FloorSize): Basket | undefined {
  const hit = rims(size).findIndex(
    center =>
      distance(point, center, size) <= Math.max(22, Math.min(size.width, size.height) * 0.035)
  )
  if (hit === 0 || hit === 1) return hit
}

/** Return the value of the shot using the actual painted three-point arc and corners. */
export function shotValue(feet: CourtPoint, size: FloorSize, end: Basket) {
  const { inset } = courtLayout(size)
  const length = inset ? (feet.y - WALL_HEIGHT) / wood : feet.x
  const across = inset ? (1 - inset - feet.x) / (1 - 2 * inset) : (feet.y - WALL_HEIGHT) / wood
  const x = (end === 0 ? length : 1 - length) * 480
  const y = (across - 0.5) * 224
  return Math.hypot(Math.max(0, x - 36) / 112, y / 84) > 1 ? 3 : 2
}

type Point = { x: number; y: number }
function pixel(point: CourtPoint, size: FloorSize): Point {
  return { x: point.x * size.width, y: point.y * size.height }
}

/** Resolve a shot once, using the player’s actual foot anchor and rendered height in CSS pixels. */
export function planShot(feet: CourtPoint, size: FloorSize, height: number, aim?: Basket) {
  const ends = rims(size)
  const [a, b] = ends.map(hoop => distance(hoop, feet, size))
  // Under a basket, default to the far end so the release has room for an arc.
  const end = aim ?? (a < height ? 1 : b < height ? 0 : a <= b ? 0 : 1)
  const hoop = ends[end]
  const target = pixel(hoop, size)
  const player = pixel(feet, size)
  const side = target.x < player.x ? -1 : 1
  const radius = LUCAS_SHOT.radius * height
  const release = {
    x: player.x + side * LUCAS_SHOT.x * height,
    y: player.y + height * LUCAS_SHOT.y,
  }
  const hand = { x: player.x - side * height * 0.27, y: player.y - height * 0.44 }
  const travel = distance(feet, hoop, size)
  const flightMs = Math.round(Math.min(1060, 460 + Math.sqrt(travel) * 16))
  const apex = Math.max(
    radius + 3,
    Math.min(release.y, target.y) - Math.min(size.height * 0.26, height * 0.7 + travel * 0.16)
  )
  const catchMs = Math.round(Math.min(760, 400 + travel * 0.35))
  const netMs = LUCAS_SHOT.releaseMs + flightMs
  return {
    release,
    target,
    hand,
    player,
    hoop,
    side,
    radius,
    apex,
    netMs,
    catchMs,
    totalMs: netMs + catchMs,
    points: shotValue(feet, size, end),
    scale: Math.min(
      1,
      ((courtLayout(size).inset ? size.height * wood : size.width) * 0.0125) / radius
    ),
  }
}

/** Follow a parabola with a specified peak, including shots that travel toward the camera. */
function arc(a: Point, b: Point, peak: number, t: number) {
  const lift = Math.sqrt(Math.max(0, a.y - peak)) + Math.sqrt(Math.max(0, b.y - peak))
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - lift * lift * t * (1 - t) }
}

/** Sample the ball and its ground shadow in CSS pixels. Times are measured from the gather. */
export function sampleShot(shot: ReturnType<typeof planShot>, ms: number) {
  const { release, target, hand, player, apex, radius, netMs, catchMs, scale } = shot
  const outward = ms <= netMs
  const t = outward
    ? Math.max(0, (ms - LUCAS_SHOT.releaseMs) / (netMs - LUCAS_SHOT.releaseMs))
    : Math.min(1, (ms - netMs) / catchMs)
  const ground = outward
    ? player.y + (target.y - player.y) * t
    : target.y + (player.y - target.y) * t
  const bounce = {
    x: target.x + (hand.x - target.x) * 0.55,
    y: target.y + (player.y - target.y) * 0.55 - radius * 0.75,
  }
  const ball = outward
    ? arc(release, target, apex, t)
    : t < 0.55
      ? arc(target, bounce, Math.min(target.y, bounce.y) - 2.6 * radius, t / 0.55)
      : arc(bounce, hand, Math.min(hand.y, bounce.y) - 1.5 * radius, (t - 0.55) / 0.45)
  return {
    ...ball,
    ground,
    scale: outward ? 1 + (scale - 1) * t : scale + (1 - scale) * t,
    angle: shot.side * ms * 0.48,
  }
}
