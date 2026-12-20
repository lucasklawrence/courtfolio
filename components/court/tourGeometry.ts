import { courtLayout, WALL_HEIGHT, type CourtPoint, type Station } from './courtMap'
import { onFloor, type FloorSize } from './movement'

/**
 * Land below the highlighted sign or just beside it on a crowded court.
 * Reserve a full player width on the side so Zoë can sit next to Lucas.
 * @param size Unscaled court dimensions in CSS pixels.
 * @param player Height of a single player frame, in CSS pixels.
 * @param landmark Rendered bounds of the selected landmark in CSS pixels.
 */
export function tourStop(
  station: Station,
  size: FloorSize,
  player: number,
  landmark: FloorSize
): CourtPoint {
  const { width, height } = size
  const x = station.x * width,
    y = station.y * height
  const inward = station.x > 0.5 ? -1 : 1
  const half = landmark.height / 2
  const { inset, stations } = courtLayout(size)
  let feet: CourtPoint
  if (station.icon === 'logo') {
    feet = { x: 0.5 - (player * 0.23) / width, y: (y - half - player * 0.18) / height }
  } else if (station.sideline) {
    // Stand on the court side of the board or counter, with room for Zoë.
    const rear = station.sideline === 'board'
    const other = stations.find(stop => stop.sideline && stop.sideline !== station.sideline)!
    const space = Math.abs(station.y - other.y) * height
    const clearance = Math.min(
      player * 0.17,
      Math.max(height * 0.008 + 1, (space - landmark.height - player) / 4)
    )
    // Give the player a visible step between the board and desk on a short phone.
    const step = inset && !rear ? inward * player * 0.34 : 0
    feet = {
      x: station.x + step / width,
      y: (y + (rear ? half + player + clearance : -half - clearance)) / height,
    }
  } else {
    // On a narrow court the two outer doors open beside the benches.
    const offset =
      !inset || station.x === 0.5
        ? 0
        : inward * (0.26 * width + player * 0.91 - Math.min(x, width - x))
    feet = {
      x: (x + offset) / width,
      y: (Math.max(WALL_HEIGHT * height, y + half) + player * 1.12) / height,
    }
  }
  return onFloor(feet, size, player)
}

/**
 * Aim the speech tail at Lucas's head when there is room alongside him.
 * Switch to a vertical tail when the resulting lines would be too narrow to read.
 * @param measure Return the text box dimensions after limiting its width, all in CSS pixels.
 */
export function placeBubble(
  station: Station,
  size: FloorSize,
  player: number,
  landmark: FloorSize,
  feet: CourtPoint,
  measure: (maxWidth: number) => FloorSize
) {
  const { width, height } = size
  const x = feet.x * width,
    y = feet.y * height
  const right = x <= width / 2
  const signEdge = landmark.width / 2 + (right ? 1 : -1) * (station.x * width - x)
  const gap = Math.max(player * 0.9, signEdge) + 8
  const space = (right ? width - x : x) - gap - 10
  if (space >= 158) {
    const box = measure(Math.floor(space))
    const face = y - player * 0.79
    const top = Math.min(height - box.height - 10, Math.max(8, face - box.height * 0.66))
    return {
      left: right ? x + gap : x - gap - box.width,
      top,
      tail: right ? 'left' : 'right',
      tip: face - top,
    }
  }
  const box = measure(width - 16)
  const above = y - player - 16 - box.height
  const below = station.y < WALL_HEIGHT || station.sideline === 'board'
  const left = Math.max(8, Math.min(width - box.width - 8, x - box.width / 2))
  return {
    left,
    top: below ? y + 20 : Math.max(6, above),
    tail: below ? 'top' : 'bottom',
    tip: x - left,
  }
}
