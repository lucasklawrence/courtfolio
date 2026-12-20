import { describe, expect, it } from 'vitest'
import { courtLayout, START, WALL_HEIGHT } from './courtMap'
import {
  approach,
  companionSpot,
  distance,
  drive,
  movementKey,
  nearestStation,
  onFloor,
} from './movement'

const desktop = { width: 1280, height: 720 }
const origin = { x: 0.5, y: 0.5 }

describe('court movement', () => {
  it('maps both keyboard layouts without intercepting unrelated input', () => {
    expect(['w', 'A', 'S', 'd'].map(movementKey)).toEqual([
      'arrowup',
      'arrowleft',
      'arrowdown',
      'arrowright',
    ])
    expect(movementKey('ArrowDown')).toBe('arrowdown')
    expect(movementKey('Tab')).toBeUndefined()
  })
  it.each([30, 60, 120, 144])('holds a constant diagonal speed at %i Hz', refresh => {
    let position = origin
    for (let i = 0; i < refresh; i++)
      position = drive(position, ['arrowright', 'arrowup'], desktop, 96, 210 / refresh)
    expect(distance(origin, position, desktop)).toBeCloseTo(210, 5)
  })
  it('handles opposing directions and duplicate bindings', () => {
    expect(drive(origin, ['arrowright', 'arrowleft', 'arrowright'], desktop, 90, 100)).toEqual(
      origin
    )
  })
  it('reaches a target exactly and will not overshoot it', () => {
    expect(approach(origin, START, desktop, 999)).toBe(START)
    expect(approach(origin, origin, desktop, 0)).toBe(origin)
    expect(distance(approach(origin, START, desktop, 10), origin, desktop)).toBeCloseTo(10)
  })
  for (const [width, height, player] of [
    [1280, 720, 120],
    [375, 580, 62],
    [540, 276, 52],
    [304, 340, 52],
    [296, 250, 48],
    [340, 255, 48],
    [374, 620, 56],
  ]) {
    it(`keeps both characters and all stops reachable on ${width}×${height}`, () => {
      const size = { width, height }
      const { stations } = courtLayout(size)
      expect(nearestStation(START, size, player, stations)).toBeNull()
      for (const stop of stations) {
        const feet = onFloor(stop, size, player)
        expect(nearestStation(feet, size, player, stations)).toBe(stop)
      }
      for (const x of [-1, 2]) {
        const feet = onFloor({ x, y: -1 }, size, player)
        expect(feet.y).toBeGreaterThan(WALL_HEIGHT)
        expect(feet.y * height).toBeGreaterThanOrEqual(player)
        expect(drive(feet, [x < 0 ? 'arrowleft' : 'arrowright'], size, player, 150)).toEqual(feet)
        const cat = companionSpot(feet, size, player, Math.sign(x))
        expect(Math.min(cat.x, 1 - cat.x) * width).toBeGreaterThan(player * 0.25)
        expect(distance(feet, cat, size)).toBeGreaterThan(player * 0.5)
      }
    })
  }
})
