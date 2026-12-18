import { WALL_HEIGHT, type CourtPoint, type Station } from '@/components/court/courtMap'

/** Rendered dimensions for converting normalized positions to CSS-pixel distances. */
export type FloorSize = {
  /** Untransformed floor width in CSS pixels. */
  width: number
  /** Untransformed floor height in CSS pixels. */
  height: number
}

/** Keyboard and touch use the same axes. Opposing inputs cancel each other. */
export const DIRECTIONS = {
  arrowup: { x: 0, y: -1 },
  arrowdown: { x: 0, y: 1 },
  arrowleft: { x: -1, y: 0 },
  arrowright: { x: 1, y: 0 },
} as const

/** A single held direction on the court. */
export type Direction = keyof typeof DIRECTIONS

/** Map both keyboard layouts onto the same four directions. */
export function movementKey(key: string): Direction | undefined {
  switch (key.toLowerCase()) {
    case 'w':
    case 'arrowup':
      return 'arrowup'
    case 'a':
    case 'arrowleft':
      return 'arrowleft'
    case 's':
    case 'arrowdown':
      return 'arrowdown'
    case 'd':
    case 'arrowright':
      return 'arrowright'
  }
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value))
}

/** Foot anchor boundaries, including clearance above the head and below the shoes. */
export function onFloor(point: CourtPoint, size: FloorSize, player: number): CourtPoint {
  const margin = Math.min(0.22, 0.02 + (player * 0.44) / size.width)
  return {
    x: clamp(point.x, margin, 1 - margin),
    y: clamp(point.y, clamp(player / size.height + 0.02, WALL_HEIGHT + 0.015, 0.4), 0.955),
  }
}

/** Measure in screen pixels so a diagonal is equally fast on either orientation. */
export function distance(a: CourtPoint, b: CourtPoint, size: FloorSize) {
  return Math.hypot((a.x - b.x) * size.width, (a.y - b.y) * size.height)
}

/** Move no farther than the target or one elapsed-time step in CSS pixels. */
export function approach(
  from: CourtPoint,
  to: CourtPoint,
  size: FloorSize,
  step: number
): CourtPoint {
  const remaining = distance(from, to, size)
  if (remaining <= step) return to
  return {
    x: from.x + ((to.x - from.x) * step) / remaining,
    y: from.y + ((to.y - from.y) * step) / remaining,
  }
}

/** Compute a single bounded step with no speed bonus for holding diagonal keys. */
export function drive(
  from: CourtPoint,
  held: Iterable<Direction>,
  size: FloorSize,
  player: number,
  step: number
) {
  const unique = new Set(held)
  const x = Number(unique.has('arrowright')) - Number(unique.has('arrowleft'))
  const y = Number(unique.has('arrowdown')) - Number(unique.has('arrowup'))
  const stride = step / (Math.hypot(x, y) || 1)
  return onFloor(
    { x: from.x + (x * stride) / size.width, y: from.y + (y * stride) / size.height },
    size,
    player
  )
}

/** Pick the closest landmark to Lucas's torso without activating a route. */
export function nearestStation(
  feet: CourtPoint,
  size: FloorSize,
  player: number,
  stations: Station[]
) {
  const body = { x: feet.x, y: feet.y - (player * 0.32) / size.height }
  let closest: Station | null = null
  let radius = Math.min(Math.min(size.width, size.height) * 0.235, player * 1.16)
  for (const station of stations) {
    // Let a player standing just below a board or above a counter reach its near edge.
    // Keep the horizontal threshold tight so the entrance lane stays neutral.
    if (station.sideline && Math.abs(body.x - station.x) > 0.14) continue
    const gap = station.sideline
      ? Math.hypot(
          (body.x - station.x) * size.width,
          Math.max(0, Math.abs((feet.y - station.y) * size.height - player * 0.5) - player * 0.52)
        )
      : distance(body, station, size)
    if (gap < radius) {
      closest = station
      radius = gap
    }
  }
  return closest
}

/** Settle alongside Lucas, switching sides at a sideline instead of sitting on his shoes. */
export function companionSpot(feet: CourtPoint, size: FloorSize, player: number, side: number) {
  const gap = (player * 0.62) / size.width
  const x = feet.x + gap * side
  return {
    x: x < gap * 0.55 || x > 1 - gap * 0.55 ? feet.x - gap * side : x,
    y: Math.min(0.96, feet.y + 0.008),
  }
}
