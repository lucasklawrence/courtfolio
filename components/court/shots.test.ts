import { describe, expect, it } from 'vitest'
import { WALL_HEIGHT } from './courtMap'
import { LUCAS_SHOT } from './ballTiming'
import { onFloor } from './movement'
import { aimAt, planShot, rims, sampleShot, shotValue } from './shots'

const wide = { width: 1400, height: 750 }
const tall = { width: 378, height: 514 }
const half = { x: 0.5, y: WALL_HEIGHT + (1 - WALL_HEIGHT) / 2 }

describe('shooting on the painted court', () => {
  it('keeps both rim targets on the hardwood when the court turns', () => {
    expect(rims(wide)[0]).toEqual({ x: 27.5 / 480, y: half.y })
    expect(rims(tall)[1].x).toBe(0.5)
    expect(rims(tall)[1].y).toBeCloseTo(0.955, 3)
    for (const size of [wide, tall]) {
      const [near, far] = rims(size)
      expect(aimAt({ ...near, x: near.x + 21 / size.width }, size)).toBe(0)
      expect(aimAt(far, size)).toBe(1)
      expect(aimAt(half, size)).toBeUndefined()
      expect(planShot(near, size, 64).hoop).toEqual(far)
      expect(planShot(near, size, 64, 0).hoop).toEqual(near)
    }
  })
  it('scores the top of the arc, the corners, and the opposite basket', () => {
    expect(shotValue({ ...half, x: 148 / 480 }, wide, 0)).toBe(2)
    expect(shotValue({ ...half, x: 149 / 480 }, wide, 0)).toBe(3)
    expect(shotValue({ ...half, x: 1 - 147 / 480 }, wide, 1)).toBe(2)
    expect(shotValue({ ...half, x: 1 - 147 / 480 }, wide, 0)).toBe(3)
    expect(shotValue({ x: 0.1, y: 0.93 }, tall, 1)).toBe(3)
    // A 12% sideline inset puts the corner at 12% + 76% × 1/8.
    expect(shotValue({ x: 0.214, y: 0.93 }, tall, 1)).toBe(3)
    expect(shotValue({ x: 0.216, y: 0.93 }, tall, 1)).toBe(2)
    expect(shotValue({ x: 0.786, y: 0.28 }, tall, 0)).toBe(3)
    expect(shotValue({ x: 0.784, y: 0.28 }, tall, 0)).toBe(2)
  })
  it('starts on the drawn ball, reaches the rim and settles at a reachable spot in the lane', () => {
    for (const size of [wide, tall])
      for (const end of [0, 1] as const) {
        const height = size === wide ? 108 : 56
        const shot = planShot(half, size, height, end)
        const first = sampleShot(shot, LUCAS_SHOT.releaseMs)
        expect(first).toMatchObject({ ...shot.release, scale: 1 })
        expect(first.x).toBeCloseTo(half.x * size.width + (shot.side * 14 * height) / 48)
        expect(first.y).toBeCloseTo(half.y * size.height - (42 * height) / 48)
        const net = sampleShot(shot, shot.netMs)
        expect(net.x).toBeCloseTo(shot.target.x)
        expect(net.y).toBeCloseTo(shot.target.y)
        const settled = sampleShot(shot, shot.totalMs)
        expect(settled.x).toBeCloseTo(shot.pickup.x * size.width)
        expect(settled.y + shot.radius).toBeCloseTo(shot.pickup.y * size.height)
        expect(settled.scale).toBeCloseTo(1)
        expect(sampleShot(shot, shot.totalMs + 5000)).toEqual(settled)
        expect(onFloor(shot.pickup, size, height)).toEqual(shot.pickup)
        expect(aimAt(shot.pickup, size)).toBeUndefined()
        expect(shot.points).toBe(3)
      }
  })
  it('keeps the ball in view for extreme positions and shots under either hoop', () => {
    for (const size of [wide, tall])
      for (const end of [0, 1] as const) {
        const height = size === wide ? 108 : 56
        for (const point of [...rims(size), { x: 0, y: 0 }, { x: 1, y: 1 }]) {
          const shot = planShot(onFloor(point, size, height), size, height, end)
          for (let ms = LUCAS_SHOT.releaseMs; ms <= shot.totalMs; ms += 32) {
            const { x, y, scale } = sampleShot(shot, ms)
            expect(Math.min(x, y, size.width - x, size.height - y)).toBeGreaterThanOrEqual(
              shot.radius * scale
            )
          }
        }
      }
  })
})
