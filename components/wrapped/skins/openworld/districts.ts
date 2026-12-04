import type { WrappedChapterName } from '@/lib/schemas/wrapped'

/** One chapter's district in the city: its name, colour and place on the map. */
export interface District {
  /** Full name, for loading cards and headers ("Coding Docks"). */
  name: string
  /** Short map label, upper case, that fits inside the district's block. */
  short: string
  /** Neon accent, a CSS colour. */
  color: string
  /** Loading-card tip, one short original line. */
  tip: string
  /**
   * The district's block on the city map, as SVG polygon points in the
   * map's `0 0 360 280` space.
   */
  shape: string
  /** Where its icon and label sit on the map, in the same space. */
  center: readonly [number, number]
}

/** Every chapter's district. Blocks tile the island with street gaps between. */
export const DISTRICTS: Record<WrappedChapterName, District> = {
  coding: {
    name: 'Coding Docks',
    short: 'DOCKS',
    color: '#22d3ee',
    tip: 'Every commit is a crate on the pier. Night shifts count double in spirit.',
    shape: '66,188 152,184 154,256 126,258 104,232 72,234',
    center: [114, 214],
  },
  shipping: {
    name: 'Shipping Yard',
    short: 'YARD',
    color: '#fb923c',
    tip: 'Nothing leaves the yard until it ships to production.',
    shape: '30,114 150,108 152,176 62,180 42,150',
    center: [98, 142],
  },
  ai: {
    name: 'AI Labs',
    short: 'LABS',
    color: '#a78bfa',
    tip: 'The lab lights never go off. Tokens are the local currency.',
    shape: '52,30 152,26 154,100 46,104 40,62',
    center: [100, 64],
  },
  fitness: {
    name: 'Gym District',
    short: 'GYM',
    color: '#f43f5e',
    tip: 'Reps first, rooftop views second. The stairs are always open.',
    shape: '160,26 236,24 238,100 160,100',
    center: [198, 62],
  },
  trips: {
    name: 'The Airport',
    short: 'AIRPORT',
    color: '#38bdf8',
    tip: 'Departures board updated. Every gate leads somewhere new.',
    shape: '244,22 334,18 342,108 246,104',
    center: [292, 62],
  },
  events: {
    name: 'Arena Row',
    short: 'ARENA',
    color: '#facc15',
    tip: 'Doors at seven. The loudest block in the city after dark.',
    shape: '250,114 344,116 342,184 250,182',
    center: [296, 150],
  },
  kitchen: {
    name: 'Food Court',
    short: 'FOOD CT',
    color: '#4ade80',
    tip: 'Open late, always something on the grill.',
    shape: '160,108 242,110 242,180 160,178',
    center: [200, 144],
  },
  spend: {
    name: 'The Mall',
    short: 'MALL',
    color: '#f472b6',
    tip: 'Receipts are souvenirs. Window shopping is free.',
    shape: '162,188 340,192 338,256 164,258',
    center: [250, 224],
  },
}

/** The pink used for the intro and outro, when no district is on screen. */
export const CITY_ACCENT = '#ff4fa3'

/** A district's accent, or the city accent outside any chapter. */
export function accentOf(chapter: WrappedChapterName | null): string {
  return chapter ? DISTRICTS[chapter].color : CITY_ACCENT
}

/** The neon text-shadow for a colour: a tight core and a wide haze. */
export function neonGlow(color: string, strength = 1): string {
  return `0 0 ${4 * strength}px ${color}, 0 0 ${14 * strength}px ${color}`
}
