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
  // Bounce out to the free-throw lane, clear of both the hoop tap target and the logo.
  const pickup = courtLayout(size).inset
    ? { x: 0.5, y: WALL_HEIGHT + wood * (end === 0 ? 0.23 : 0.77) }
    : { x: end === 0 ? 0.22 : 0.78, y: WALL_HEIGHT + wood * 0.5 }
  const landing = pixel(pickup, size)
  const travel = distance(feet, hoop, size)
  const flightMs = Math.round(Math.min(1060, 460 + Math.sqrt(travel) * 16))
  const apex = Math.max(
    radius + 3,
    Math.min(release.y, target.y) - Math.min(size.height * 0.26, height * 0.7 + travel * 0.16)
  )
  const bounceMs = 920
  const netMs = LUCAS_SHOT.releaseMs + flightMs
  return {
    release,
    target,
    origin: feet,
    end,
    pickup,
    landing,
    player,
    hoop,
    side,
    radius,
    apex,
    netMs,
    bounceMs,
    totalMs: netMs + bounceMs,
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
  const { release, target, player, landing, radius, apex, netMs, bounceMs, scale } = shot
  const angle = shot.side * Math.min(ms, shot.totalMs) * 0.48
  if (ms <= netMs) {
    const t = Math.max(0, (ms - LUCAS_SHOT.releaseMs) / (netMs - LUCAS_SHOT.releaseMs))
    return {
      ...arc(release, target, apex, t),
      ground: player.y + (target.y - player.y) * t,
      scale: 1 + (scale - 1) * t,
      angle,
    }
  }
  // The ball rolls away from the net, losing height on two successive bounces.
  // The ground track is independent of the player and remains valid after it settles.
  const t = Math.min(1, (ms - netMs) / bounceMs)
  const progress = 1 - (1 - t) ** 1.5
  const ground = target.y + (landing.y - target.y) * progress
  const diameterScale = scale + (1 - scale) * Math.min(1, t * 2)
  const x = target.x + (landing.x - target.x) * progress
  const bounce = (u: number) => 4 * u * (1 - u)
  const lift =
    t < 0.36
      ? (t * t) / (0.36 * 0.36)
      : t < 0.72
        ? 1 + 2.3 * bounce((t - 0.36) / 0.36)
        : t < 0.94
          ? 1 + 0.85 * bounce((t - 0.72) / 0.22)
          : 1
  return { x, y: ground - radius * diameterScale * lift, ground, scale: diameterScale, angle }
}
