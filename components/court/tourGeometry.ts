import { STATIONS, WALL_HEIGHT, type CourtPoint, type Station } from './courtMap'
import { onFloor, type FloorSize } from './movement'

const rearBaseline = Math.max(...STATIONS.filter(s => s.y < WALL_HEIGHT).map(s => s.y))
const boardBaseline = Math.min(...STATIONS.filter(s => s.y > WALL_HEIGHT).map(s => s.y))
const deskBaseline = Math.max(...STATIONS.map(s => s.y))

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
  const wall = Math.max(WALL_HEIGHT * height, rearBaseline * height + half)
  const openLane = wall + player * 1.12 <= boardBaseline * height - half
  const beside = landmark.width / 2 + player
  let feet: CourtPoint
  if (station.icon === 'logo') {
    feet = { x: 0.5 - (player * 0.23) / width, y: (y - half - player * 0.18) / height }
  } else if (station.y < WALL_HEIGHT) {
    // Narrow screens have an open lane in front of each doorway. On wider
    // screens, step in toward midcourt clear of the desks on each sideline.
    const offset = openLane
      ? landmark.width * 0.12
      : landmark.width / 2 + player * 0.92 + width * 0.026
    feet = {
      x: station.x === 0.5 ? 0.5 - (player * 0.23) / width : (x + inward * offset) / width,
      y: (wall + player * 1.08) / height,
    }
  } else if (station.y < deskBaseline) {
    const gap = Math.max(
      0,
      Math.min(player * 0.22, (deskBaseline * height - y) / 2 - half - player / 2)
    )
    feet = { x: station.x, y: (y + half + player + gap) / height }
  } else if (openLane) {
    feet = {
      x: (x + inward * landmark.width * 0.12) / width,
      y: (y - half - player * 0.22) / height,
    }
  } else {
    feet = { x: (x + inward * beside) / width, y: (y + player * 0.46) / height }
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
  const below = station.y < WALL_HEIGHT
  const left = Math.max(8, Math.min(width - box.width - 8, x - box.width / 2))
  return {
    left,
    top: below ? y + 20 : Math.max(6, above),
    tail: below ? 'top' : 'bottom',
    tip: x - left,
  }
}
