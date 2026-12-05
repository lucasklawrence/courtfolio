import type { WrappedChapterName } from '@/lib/schemas/wrapped'

/** How a chapter is dressed on its Court Vision trading card. */
export interface ChapterJersey {
  /** Jersey number painted on the card. */
  number: number
  /** On-brand emoji drawn in the card's art window. */
  emoji: string
  /** The chapter's "position" on the roster, shown under its name. */
  position: string
}

/**
 * Every chapter's jersey. Numbers and positions are flavor, in the site's
 * habit of giving engineering things a spot in the lineup.
 */
export const CHAPTER_JERSEYS: Record<WrappedChapterName, ChapterJersey> = {
  coding: { number: 10, emoji: '⌨️', position: 'Floor General' },
  shipping: { number: 22, emoji: '🚀', position: 'Closer' },
  ai: { number: 33, emoji: '🤖', position: 'Sixth Man' },
  fitness: { number: 23, emoji: '🏋️', position: 'Power Forward' },
  trips: { number: 7, emoji: '🧳', position: 'Road Warrior' },
  events: { number: 11, emoji: '🎤', position: 'Crowd Favorite' },
  kitchen: { number: 8, emoji: '🍳', position: 'Role Player' },
  spend: { number: 0, emoji: '💸', position: 'Front Office' },
}

/** Progress-bar color for a chapter's segment: spotlight orange. */
export const CHAPTER_PROGRESS_COLOR = '#f97316'

/** Progress-bar color for the intro and outro: banner gold. */
export const STORY_PROGRESS_COLOR = '#facc15'
