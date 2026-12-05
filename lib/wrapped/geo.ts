import { GAZETTEER, type GazetteerEntry, type PlaceKind } from './gazetteer'

/** Where a trip was, as a map can draw it. */
export interface GeoPoint {
  /** The gazetteer's name for the place (not the trip's own spelling). */
  name: string
  /** Latitude, degrees north. */
  lat: number
  /** Longitude, degrees east (west is negative). */
  lng: number
  /** How precise the point is: a city dot, or a region, state or country centre. */
  kind: PlaceKind
}

/** Lower-case, accents and periods stripped, whitespace collapsed. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Normalized spelling → entry; the first (most precise) entry wins a shared key. */
const INDEX: ReadonlyMap<string, GazetteerEntry> = (() => {
  const map = new Map<string, GazetteerEntry>()
  for (const entry of GAZETTEER) {
    for (const key of entry.keys) {
      const k = normalize(key)
      if (!map.has(k)) map.set(k, entry)
    }
  }
  return map
})()

/** Words that decorate a destination without changing where it is. */
const NOISE = /\b(?:national park|national forest|np|trip|weekend|getaway|vacation)\b/g

/** Splits a multi-stop name: "Portland / Eugene", "Napa & Sonoma", "LA + SD". */
const SEPARATORS = /\s*(?:\/|&|\+|;|\band\b|→|->)\s*/

function lookup(part: string): GazetteerEntry | undefined {
  const text = normalize(part)
  const exact = INDEX.get(text) ?? INDEX.get(text.replace(NOISE, '').replace(/\s+/g, ' ').trim())
  if (exact) return exact
  // "Austin, TX" → the full form first ("Portland, ME" is its own entry),
  // then the head ("Austin"), then the tail as a coarser fallback ("TX").
  const comma = text.indexOf(',')
  if (comma === -1) return undefined
  return INDEX.get(text.slice(0, comma).trim()) ?? INDEX.get(text.slice(comma + 1).trim())
}

/**
 * Place a free-text destination on the map from the bundled gazetteer, with
 * no network call. A multi-stop name gives one point per stop it recognizes.
 *
 * @returns The points found, in the order named and without repeats; empty
 *   when nothing in the name is a known place.
 */
export function locatePlace(text: string): GeoPoint[] {
  const whole = lookup(text)
  const found = whole ? [whole] : text.split(SEPARATORS).flatMap(p => lookup(p) ?? [])
  const seen = new Set<string>()
  const points: GeoPoint[] = []
  for (const { name, lat, lng, kind } of found) {
    if (seen.has(name)) continue
    seen.add(name)
    points.push({ name, lat, lng, kind })
  }
  return points
}
