import { isTrainingFacilityEnabled } from '@/lib/feature-flags'

/** A point measured as a fraction of the court, independent of screen size. */
export type CourtPoint = {
  /** Fraction across the floor from the left baseline. */
  x: number
  /** Fraction down the floor from the top sideline. */
  y: number
}

/** The three scouting reports available without leaving the floor. */
export type Report = 'profile' | 'principles' | 'stack'

/** One landmark shared by the clickable map, the tour and proximity navigation. */
export type Station = CourtPoint & {
  /** Stable DOM id for the landmark. */
  id: string
  /** Short label printed below the landmark. */
  label: string
  /** Destination for a room, or a local scouting report. */
  destination: `/${string}` | Report
  /** Position in the 4-by-2 landmark sheet. The profile uses the center-court emblem. */
  icon: number | 'logo'
  /** The four courtside objects switch to paired benches on narrow floors. */
  sideline?: 'board' | 'desk'
  /** Lucas's explanation during the guided tour. */
  intro: string
}

/** Fraction of the stage taken up by the rear wall, shared by art and walking bounds. */
export const WALL_HEIGHT = 0.21

/** Lucas's starting spot just inside the tunnel, below center court. */
export const START: CourtPoint = { x: 0.47, y: 0.91 }

/** Visual positions are also the actual interactable locations. */
export const STATIONS: Station[] = [
  {
    id: 'bio-card',
    x: 0.5,
    y: 0.605,
    label: 'Player card',
    destination: 'profile',
    icon: 'logo',
    intro: 'Welcome! I’m Lucas. This is Zoë.',
  },
  {
    id: 'view-rafters',
    x: 0.16,
    y: 0.116,
    label: 'Rafters',
    destination: '/banners',
    icon: 0,
    intro: 'Look up! My 2022 DCSA title is up there.',
  },
  {
    id: 'principles-lineup',
    x: 0.32,
    y: 0.2,
    sideline: 'board',
    label: 'Starting five',
    destination: 'principles',
    icon: 3,
    intro: 'Clean code runs point for my starting five.',
  },
  {
    id: 'scouting-area',
    x: 0.32,
    y: 0.895,
    sideline: 'desk',
    label: 'Front Office',
    destination: '/contact',
    icon: 5,
    intro: 'Want to talk? Come see me in the Front Office.',
  },
  {
    id: 'projects',
    x: 0.68,
    y: 0.895,
    sideline: 'desk',
    label: 'Project Binder',
    destination: '/projects',
    icon: 6,
    intro: 'I keep my projects in here. Flip to any page.',
  },
  {
    id: 'tech-stack-lineup',
    x: 0.68,
    y: 0.2,
    sideline: 'board',
    label: 'Tech stack',
    destination: 'stack',
    icon: 4,
    intro: 'React at point guard, Kubernetes at center.',
  },
  {
    id: 'enter-locker-room',
    x: 0.835,
    y: 0.138,
    label: 'Locker Room',
    destination: '/locker-room',
    icon: 2,
    intro: 'My locker’s over here. Find Zoë’s nap spot.',
  },
]
if (isTrainingFacilityEnabled()) {
  STATIONS.push({
    id: 'enter-training-facility',
    x: 0.5,
    y: 0.133,
    label: 'Training Facility',
    destination: '/training-facility',
    icon: 1,
    intro: 'I log my workouts through that tunnel.',
  })
}

/** Default court with both baskets visible across the width. */
export const WIDE_COURT = { stations: STATIONS, inset: 0 }

function alongSidelines(board: number, desk: number) {
  return {
    stations: STATIONS.map(s =>
      s.sideline
        ? {
            ...s,
            x: s.x < 0.5 ? 0.132 : 0.868,
            y: s.sideline === 'board' ? board : desk,
          }
        : s
    ),
    inset: 0.12,
  }
}
const upright = alongSidelines(0.44, 0.79)
// Allow for the 48px player and the minimum 44px tap areas in a very short gym.
const compact = alongSidelines(0.39, 0.83)

/** Keep the scene, the arc and every interaction in one coordinate system.
 * On square and tall floors, leave a strip of wood beside each sideline for the benches.
 */
export function courtLayout(size: { width: number; height: number }) {
  if (size.width >= size.height * 1.32) return WIDE_COURT
  return size.height < 300 ? compact : upright
}
