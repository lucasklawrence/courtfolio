import { describe, expect, it } from 'vitest'

import { locatePlace } from '@/lib/wrapped/geo'
import type { MapPlace } from '@/lib/wrapped/slides'

import { projectPlaces } from './projection'

/** A trip to `place` with `nightsInYear` nights, placed by the real gazetteer. */
function trip(place: string, nightsInYear: number): MapPlace {
  return {
    place,
    points: locatePlace(place),
    start: '2026-03-01',
    end: '2026-03-05',
    nights: nightsInYear,
    nightsInYear,
  }
}

describe('projectPlaces', () => {
  it('returns null when nothing can be placed', () => {
    expect(projectPlaces([trip('Nowhere In Particular', 3)])).toBeNull()
  })

  it('keeps every dot inside the viewBox, west to the left and north on top', () => {
    const map = projectPlaces([trip('Chicago', 2), trip('Boston', 5), trip('Tokyo', 9)])
    expect(map).not.toBeNull()
    const { width, height, dots } = map!
    for (const d of dots) {
      expect(d.x - d.r).toBeGreaterThanOrEqual(0)
      expect(d.x + d.r).toBeLessThanOrEqual(width)
      expect(d.y - d.r).toBeGreaterThanOrEqual(0)
      expect(d.y + d.r).toBeLessThanOrEqual(height)
    }
    const byName = Object.fromEntries(dots.map(d => [d.name, d]))
    const chicago = dots.find(d => d.name.startsWith('Chicago'))!
    const tokyo = dots.find(d => d.name.startsWith('Tokyo'))!
    expect(chicago.x).toBeLessThan(tokyo.x)
    expect(Object.keys(byName)).toHaveLength(3)
  })

  it('sizes dots by nights and merges repeat visits', () => {
    const map = projectPlaces([trip('Chicago', 2), trip('Chicago', 2), trip('Tokyo', 1)])!
    expect(map.dots).toHaveLength(2)
    const [largest, smallest] = map.dots
    expect(largest.name.startsWith('Chicago')).toBe(true)
    expect(largest.nights).toBe(4)
    expect(largest.r).toBeGreaterThan(smallest.r)
  })

  it('centres a single place instead of blowing it up', () => {
    const map = projectPlaces([trip('Chicago', 3)])!
    expect(map.dots).toHaveLength(1)
    expect(map.dots[0].x).toBeCloseTo(map.width / 2)
    expect(map.dots[0].y).toBeCloseTo(map.height / 2)
  })
})
