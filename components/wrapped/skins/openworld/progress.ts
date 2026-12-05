import type { WrappedChapterName } from '@/lib/schemas/wrapped'
import type { Slide } from '@/lib/wrapped/slides'

/**
 * Where a district stands at one point in the story.
 *
 * - `idle`: the whole city at the start, nothing entered yet.
 * - `upcoming`: still ahead of the viewer.
 * - `current`: the district whose slides are on screen.
 * - `cleared`: every slide of its chapter is behind the viewer.
 */
export type DistrictStatus = 'idle' | 'upcoming' | 'current' | 'cleared'

/** The city's state at one slide, as the HUD and the maps draw it. */
export interface CityProgress {
  /** Chapters that have slides, in story order; one district each. */
  chapters: WrappedChapterName[]
  /** Chapters whose last slide is before the current one. */
  cleared: WrappedChapterName[]
  /** The chapter on screen, or `null` on the intro and outro. */
  current: WrappedChapterName | null
}

/** Chapters with slides, in the order they first appear. */
export function storyChapters(slides: readonly Slide[]): WrappedChapterName[] {
  const seen: WrappedChapterName[] = []
  for (const slide of slides) {
    if (slide.chapter && !seen.includes(slide.chapter)) seen.push(slide.chapter)
  }
  return seen
}

/**
 * Work out which districts exist, which are cleared and which is current,
 * from the whole story and the position in it. A chapter is cleared once
 * the viewer is past its last slide, so the outro has every one cleared.
 *
 * @param index Position in `slides`, from 0; clamped to the story.
 */
export function cityProgress(slides: readonly Slide[], index: number): CityProgress {
  const at = Math.min(Math.max(index, 0), Math.max(slides.length - 1, 0))
  const chapters = storyChapters(slides)
  const lastIndex = new Map<WrappedChapterName, number>()
  slides.forEach((slide, i) => {
    if (slide.chapter) lastIndex.set(slide.chapter, i)
  })
  const cleared = chapters.filter(c => (lastIndex.get(c) ?? Infinity) < at)
  return { chapters, cleared, current: slides[at]?.chapter ?? null }
}

/**
 * One district's status.
 *
 * @param atStart Draw the city as a fresh menu (every district `idle`).
 */
export function districtStatus(
  progress: CityProgress,
  chapter: WrappedChapterName,
  atStart = false
): DistrictStatus {
  if (atStart) return 'idle'
  if (progress.current === chapter) return 'current'
  if (progress.cleared.includes(chapter)) return 'cleared'
  return 'upcoming'
}
