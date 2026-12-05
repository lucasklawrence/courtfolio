/** A latitude and longitude, in degrees (west and south negative). */
export interface LatLng {
  /** Degrees north. */
  lat: number
  /** Degrees east. */
  lng: number
}

/** Turns a coordinate into a position on a drawing. */
export type Projector = (point: LatLng) => { x: number; y: number }

/** Smallest span, in degrees, a fitted map shows; keeps one city from filling the frame. */
const MIN_SPAN_DEG = 12

/**
 * An equirectangular projection fitted to `points`: one scale for both axes
 * (a degree is the same length either way), centred in a `width` × `height`
 * box with `pad` units kept clear on every side. A single point, or points
 * very close together, get at least {@link MIN_SPAN_DEG} degrees around them.
 *
 * @returns A projector; with no points it maps everything to the centre.
 */
export function fitEquirectangular(
  points: readonly LatLng[],
  width: number,
  height: number,
  pad: number
): Projector {
  if (points.length === 0) return () => ({ x: width / 2, y: height / 2 })
  const lats = points.map(p => p.lat)
  const lngs = points.map(p => p.lng)
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2
  const midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2
  const spanLat = Math.max(Math.max(...lats) - Math.min(...lats), MIN_SPAN_DEG / 2)
  const spanLng = Math.max(Math.max(...lngs) - Math.min(...lngs), MIN_SPAN_DEG)
  const scale = Math.min((width - 2 * pad) / spanLng, (height - 2 * pad) / spanLat)
  return ({ lat, lng }) => ({
    x: width / 2 + (lng - midLng) * scale,
    y: height / 2 - (lat - midLat) * scale,
  })
}

/**
 * Waypoint radius for a trip, growing with the square root of its nights
 * so area, not radius, tracks time away.
 *
 * @param nights Nights in the year; zero still draws a visible dot.
 */
export function waypointRadius(nights: number, maxNights: number, min = 3, max = 9): number {
  if (maxNights <= 0) return min
  return min + (max - min) * Math.sqrt(Math.max(nights, 0) / maxNights)
}
