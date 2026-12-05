import type { MapPlace } from '@/lib/wrapped/slides'

/** One plotted place on the dot map, in the map's own viewBox units. */
export interface MapDot {
  /** The gazetteer's name for the point; unique within a map. */
  name: string
  /** Horizontal position, from 0 (left) to the map's width. */
  x: number
  /** Vertical position, from 0 (top) to the map's height. */
  y: number
  /** Dot radius; grows with the square root of {@link nights}, so area tracks time. */
  r: number
  /** Nights inside the story's year, summed over every trip that stopped here. */
  nights: number
}

/** A fitted dot map: a viewBox and the dots inside it. */
export interface ProjectedMap {
  /** viewBox width. */
  width: number
  /** viewBox height; follows the shape of the places, within a phone-friendly range. */
  height: number
  /** One dot per distinct point, largest first so small dots paint on top. */
  dots: MapDot[]
}

/** Smallest span, in projected degrees, so one city doesn't fill the frame. */
const MIN_SPAN = 12
/** Height as a share of width, at least and at most. */
const MIN_ASPECT = 0.42
const MAX_ASPECT = 0.8
/** Margin inside the viewBox, as a share of its width, so big dots aren't clipped. */
const PAD = 0.09
/** Dot radius range, in viewBox units at the default width. */
const R_MIN = 9
const R_MAX = 40

/**
 * Fit the places onto a small equirectangular map: longitude is scaled by
 * the cosine of the middle latitude so shapes don't stretch, then the whole
 * set is scaled to fill the viewBox and centred. No coastlines, just dots.
 *
 * A point shared by several trips gets one dot, sized by their nights
 * together. A trip whose name matched nothing has no points and isn't drawn.
 *
 * @param width viewBox width; the height follows.
 * @returns `null` when no place has a point.
 */
export function projectPlaces(places: readonly MapPlace[], width = 1000): ProjectedMap | null {
  const merged = new Map<string, { lat: number; lng: number; nights: number }>()
  for (const place of places) {
    for (const p of place.points) {
      const seen = merged.get(p.name)
      if (seen) seen.nights += place.nightsInYear
      else merged.set(p.name, { lat: p.lat, lng: p.lng, nights: place.nightsInYear })
    }
  }
  if (merged.size === 0) return null

  const entries = [...merged.entries()]
  const lats = entries.map(([, p]) => p.lat)
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2
  const k = Math.cos((midLat * Math.PI) / 180)
  const projected = entries.map(([name, p]) => ({
    name,
    px: p.lng * k,
    py: -p.lat,
    nights: p.nights,
  }))

  const xs = projected.map(p => p.px)
  const ys = projected.map(p => p.py)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2
  const spanX = Math.max(Math.max(...xs) - Math.min(...xs), MIN_SPAN)
  const spanY = Math.max(Math.max(...ys) - Math.min(...ys), MIN_SPAN * MIN_ASPECT)

  const aspect = Math.min(MAX_ASPECT, Math.max(MIN_ASPECT, spanY / spanX))
  const height = Math.round(width * aspect)
  const pad = width * PAD
  const scale = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanY)
  const unit = width / 1000

  const maxNights = Math.max(...projected.map(p => p.nights))
  const dots = projected
    .map(p => ({
      name: p.name,
      x: width / 2 + (p.px - cx) * scale,
      y: height / 2 + (p.py - cy) * scale,
      r:
        unit *
        (R_MIN +
          (R_MAX - R_MIN) * (maxNights > 0 ? Math.sqrt(Math.max(p.nights, 0) / maxNights) : 0)),
      nights: p.nights,
    }))
    .sort((a, b) => b.r - a.r || a.name.localeCompare(b.name))

  return { width, height, dots }
}
