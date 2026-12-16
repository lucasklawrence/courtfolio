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
    intro: 'I’m Lucas, a software engineer and hooper. Check my player card for career stats.',
  },
  {
    id: 'view-rafters',
    x: 0.16,
    y: 0.116,
    label: 'Rafters',
    destination: '/banners',
    icon: 0,
    intro: 'Look up. Each banner marks a milestone in my career.',
  },
  {
    id: 'principles-lineup',
    x: 0.14,
    y: 0.455,
    label: 'Starting five',
    destination: 'principles',
    icon: 3,
    intro: 'These are the five principles I bring to every engineering team.',
  },
  {
    id: 'scouting-area',
    x: 0.16,
    y: 0.835,
    label: 'Front Office',
    destination: '/contact',
    icon: 5,
    intro: 'Have a project in mind? Drop me a note in the Front Office.',
  },
  {
    id: 'projects',
    x: 0.834,
    y: 0.862,
    label: 'Project Binder',
    destination: '/projects',
    icon: 6,
    intro: 'Flip through my projects, from the first pitch to the finished build.',
  },
  {
    id: 'tech-stack-lineup',
    x: 0.86,
    y: 0.535,
    label: 'Tech stack',
    destination: 'stack',
    icon: 4,
    intro: 'Here’s my lineup of tools, from React to Kubernetes.',
  },
  {
    id: 'enter-locker-room',
    x: 0.835,
    y: 0.138,
    label: 'Locker Room',
    destination: '/locker-room',
    icon: 2,
    intro: 'Sneakers, music, memories and Zoë. This is my life off the court.',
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
    intro: 'Follow my cardio, strength training and benchmarks in the Training Facility.',
  })
}
