import { describe, expect, it } from 'vitest'
import { courtLayout, type CourtPoint, type Station } from './courtMap'
import { companionSpot, nearestStation, onFloor } from './movement'
import { placeBubble, tourStop } from './tourGeometry'

// Representative floor, player and landmark sizes measured in CSS pixels.
const screens = [
  [1392, 744, 112, 223, 156, 193],
  [774, 604, 91, 181, 127, 157],
  [374, 490, 56, 108, 76, 97],
  [304, 310, 48, 88, 62, 78],
  [296, 240, 48, 72, 50, 62],
  [340, 255, 48, 61, 44, 64],
  [471, 305, 48, 92, 64, 76],
  [380, 250, 48, 75, 53, 63],
]

type Box = { left: number; top: number; width: number; height: number }

function separate(a: Box, b: Box) {
  return (
    a.left >= b.left + b.width ||
    b.left >= a.left + a.width ||
    a.top >= b.top + b.height ||
    b.top >= a.top + a.height
  )
}

describe('tour staging', () => {
  it.each(screens)(
    'keeps the guide, Zoë and dialogue clear of the active sign at %i×%i',
    (width, height, player, w, h, logo) => {
      const size = { width, height }
      const { stations: stops, inset } = courtLayout(size)
      const stations: Station[] = [...stops]
      if (!stations.some(s => s.id === 'enter-training-facility')) {
        stations.push({ ...stations[1], id: 'enter-training-facility', x: 0.5, y: 0.133, icon: 1 })
      }
      const sprite = (feet: CourtPoint, px: number) => ({
        left: feet.x * width - px / 2,
        top: feet.y * height - px,
        width: px,
        height: px,
      })
      for (const station of stations) {
        const deskWidth = inset
          ? Math.min(0.25 * width, 0.22 * height)
          : Math.min(0.17 * width, 0.27 * height)
        const landmark = station.sideline
          ? { width: deskWidth, height: Math.max(44, deskWidth * 0.7) }
          : station.icon === 'logo'
            ? { width: logo, height: logo }
            : { width: w, height: h }
        const sign = {
          ...landmark,
          left: station.x * width - landmark.width / 2,
          top: station.y * height - landmark.height / 2,
        }
        const feet = tourStop(station, size, player, landmark)
        expect(onFloor(feet, size, player)).toEqual(feet)
        if (station.sideline) {
          expect(nearestStation(feet, size, player, stations)?.id, station.id).toEqual(station.id)
        }
        const box = { width: 0, height: height < 280 && station.icon === 'logo' ? 44 : 68 }
        const layout = placeBubble(station, size, player, landmark, feet, max => {
          box.width = Math.min(max, 290)
          return box
        })
        const bubble = { ...layout, ...box }
        expect(bubble.left, station.id).toBeGreaterThanOrEqual(0)
        expect(bubble.top, station.id).toBeGreaterThanOrEqual(0)
        expect(bubble.left + bubble.width, station.id).toBeLessThanOrEqual(width)
        expect(bubble.top + bubble.height, station.id).toBeLessThanOrEqual(height)
        expect(separate(bubble, sign), station.id).toBe(true)
        for (const actor of [
          sprite(feet, player),
          ...[-1, 1].map(side => sprite(companionSpot(feet, size, player, side), player * 0.53)),
        ]) {
          expect(separate(actor, sign), station.id).toBe(true)
          expect(separate(actor, bubble), station.id).toBe(true)
        }
        expect(layout.tip, station.id).toBeGreaterThan(0)
      }
    }
  )
})
