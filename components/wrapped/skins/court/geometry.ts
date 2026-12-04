/**
 * Pure drawing math for the Court Vision skin: heat colors, shot-chart
 * wedges, the trip map's projection and the streak calendar's grid. Kept
 * apart from the components so it can be tested without rendering.
 */

/** Heat ramp stops, cold to hot: deep orange, spotlight orange, banner yellow. */
const HEAT_STOPS: readonly [number, number, number][] = [
  [124, 45, 18],
  [234, 88, 12],
  [253, 224, 71],
]

/** Fill for a zone with nothing in it. */
export const HEAT_EMPTY = '#262626'

/**
 * A heat-map fill for a share of the maximum.
 *
 * @param t `value / max`, clamped to 0–1. Zero (or less) is {@link HEAT_EMPTY}.
 */
export function heatColor(t: number): string {
  if (!(t > 0)) return HEAT_EMPTY
  const x = Math.min(t, 1) * (HEAT_STOPS.length - 1)
  const i = Math.min(Math.floor(x), HEAT_STOPS.length - 2)
  const f = x - i
  const [a, b] = [HEAT_STOPS[i], HEAT_STOPS[i + 1]]
  const mix = (k: number) => Math.round(a[k] + (b[k] - a[k]) * f)
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`
}

/** A point at `angle` radians around (`cx`, `cy`); SVG's y grows downward. */
function polar(cx: number, cy: number, r: number, angle: number): [number, number] {
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
}

const fmt = (n: number) => Number(n.toFixed(2))

/**
 * An SVG path for a ring wedge (an annular sector), the shape of one zone
 * on a shot chart.
 *
 * @param r0 Inner radius.
 * @param r1 Outer radius.
 * @param a0 Start angle, radians.
 * @param a1 End angle, radians; drawn from `a0` to `a1` in the positive direction.
 */
export function annularSector(
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number
): string {
  const large = a1 - a0 > Math.PI ? 1 : 0
  const [x0, y0] = polar(cx, cy, r1, a0)
  const [x1, y1] = polar(cx, cy, r1, a1)
  const [x2, y2] = polar(cx, cy, r0, a1)
  const [x3, y3] = polar(cx, cy, r0, a0)
  return [
    `M${fmt(x0)} ${fmt(y0)}`,
    `A${r1} ${r1} 0 ${large} 1 ${fmt(x1)} ${fmt(y1)}`,
    `L${fmt(x2)} ${fmt(y2)}`,
    `A${r0} ${r0} 0 ${large} 0 ${fmt(x3)} ${fmt(y3)}`,
    'Z',
  ].join(' ')
}

/** One wedge of a shot chart. */
export interface ShotZone {
  /** SVG path for the wedge. */
  path: string
  /** Where to anchor the bucket's label, just outside the wedge. */
  labelAt: [number, number]
  /** The wedge's middle angle, radians. */
  angle: number
}

/**
 * Split the half-ring below a hoop into `n` equal wedges, first bucket on
 * the left, sweeping under the hoop to the right.
 *
 * @param gap Radians left empty between neighboring wedges.
 */
export function shotZones(
  n: number,
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  gap = 0.012
): ShotZone[] {
  const step = Math.PI / n
  return Array.from({ length: n }, (_, i) => {
    // From angle π (left) down through π/2 (straight below) to 0 (right):
    // with y downward, decreasing angles from π sweep under the hoop.
    const start = Math.PI - (i + 1) * step
    const end = Math.PI - i * step
    const mid = (start + end) / 2
    return {
      path: annularSector(cx, cy, r0, r1, start + gap / 2, end - gap / 2),
      labelAt: polar(cx, cy, r1 + 11, mid).map(fmt) as [number, number],
      angle: mid,
    }
  })
}

/** Something with a latitude and longitude, in degrees. */
export interface LatLng {
  /** Degrees north. */
  lat: number
  /** Degrees east (west is negative). */
  lng: number
}

/** Projects a coordinate to SVG units inside the box it was fitted to. */
export type Projection = (p: LatLng) => [number, number]

/**
 * An equirectangular projection fitted to `points`, centered in a
 * `width × height` box with `pad` units of margin. Longitude is shrunk by
 * the cosine of the middle latitude so shapes aren't stretched sideways.
 * A single point, or points close together, get at least `minSpan`
 * degrees of room so they don't zoom to street level.
 */
export function fitProjection(
  points: readonly LatLng[],
  width: number,
  height: number,
  pad = 24,
  minSpan = 8
): Projection {
  if (points.length === 0) return () => [width / 2, height / 2]
  const lats = points.map(p => p.lat)
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2
  const k = Math.cos((midLat * Math.PI) / 180)
  const xs = points.map(p => p.lng * k)
  const ys = points.map(p => -p.lat)
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ]
  const spanX = Math.max(maxX - minX, minSpan)
  const spanY = Math.max(maxY - minY, minSpan)
  const scale = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanY)
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  return p => [fmt(width / 2 + (p.lng * k - cx) * scale), fmt(height / 2 + (-p.lat - cy) * scale)]
}

/**
 * Dot radius for a place on the trip map: grows with the square root of the
 * nights spent there so area tracks time, with a floor and a ceiling.
 */
export function dotRadius(nights: number): number {
  return fmt(Math.min(4 + 2.6 * Math.sqrt(Math.max(nights, 0)), 16))
}

/** One day on the streak calendar. */
export interface CalendarDay {
  /** `YYYY-MM-DD`. */
  date: string
  /** Month row, 0 for January. */
  month: number
  /** Day-of-month column, 0 for the 1st. */
  day: number
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Every day of `year`, laid out as 12 month rows of up to 31 day columns. */
export function calendarDays(year: number): CalendarDay[] {
  const out: CalendarDay[] = []
  for (let month = 0; month < 12; month++) {
    const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    for (let day = 0; day < length; day++) {
      out.push({ date: `${year}-${pad2(month + 1)}-${pad2(day + 1)}`, month, day })
    }
  }
  return out
}

/** Font size, in CSS pixels, that fits `text` of monospace digits across `width` pixels. */
export function fitFontPx(text: string, width: number, max: number, min = 28): number {
  const glyph = 0.62
  return Math.max(min, Math.min(max, Math.floor(width / (glyph * Math.max(text.length, 1)))))
}
