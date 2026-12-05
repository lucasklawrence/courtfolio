import type { WrappedChapterName } from '@/lib/schemas/wrapped'
import { formatValue } from '@/lib/wrapped/format'
import { CHAPTER_TITLES, type Slide } from '@/lib/wrapped/slides'

import { CHAPTER_JERSEYS, type ChapterJersey } from './chapters'

/** One stat line on a trading card or the season stat sheet. */
export interface CardStat {
  /** The number, already formatted with {@link formatValue}. */
  value: string
  /** What it counts ("commits", "days in a row with commits"). */
  label: string
}

/** Everything a chapter's trading card shows. */
export interface ChapterCardData extends ChapterJersey {
  /** Which chapter the card is for. */
  chapter: WrappedChapterName
  /** The chapter's display title. */
  title: string
  /** Up to {@link CARD_STAT_LIMIT} stats, headline first; empty if the chapter has none. */
  stats: CardStat[]
  /** The card's place in the season set, from 1. */
  cardNumber: number
  /** How many cards are in the set. */
  setSize: number
}

/** Most stat lines a trading card prints. */
export const CARD_STAT_LIMIT = 3

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/**
 * The stat a non-headline slide contributes to a card, or `null` for a
 * slide that has nothing countable (a title card, the intro or outro).
 */
function secondaryStat(slide: Slide): CardStat | null {
  switch (slide.kind) {
    case 'ranking': {
      const top = slide.items[0]
      return { value: formatValue(top.value, slide.format), label: `${top.label} · ${slide.unit}` }
    }
    case 'streak':
      return { value: formatValue(slide.days, 'count'), label: `day ${slide.label} streak` }
    case 'map':
      return {
        value: formatValue(slide.places.length, 'count'),
        label: plural(slide.places.length, 'trip mapped', 'trips mapped'),
      }
    case 'timeline':
      return {
        value: formatValue(slide.items.length, 'count'),
        label: plural(slide.items.length, 'milestone', 'milestones'),
      }
    case 'series': {
      const first = slide.points[0].value
      const last = slide.points[slide.points.length - 1].value
      return { value: formatValue(last - first, slide.format, true), label: slide.title }
    }
    case 'distribution':
      return slide.highlight === null
        ? null
        : { value: slide.buckets[slide.highlight].label, label: slide.title }
    default:
      return null
  }
}

/**
 * The stats for one chapter's card: its big numbers first, in story order,
 * then whatever its other slides can sum up, to a total of
 * {@link CARD_STAT_LIMIT}.
 */
export function chapterStats(chapter: WrappedChapterName, slides: readonly Slide[]): CardStat[] {
  const own = slides.filter(s => s.chapter === chapter)
  const headline: CardStat[] = []
  const rest: CardStat[] = []
  for (const slide of own) {
    if (slide.kind === 'big-number') {
      headline.push({
        value: formatValue(slide.value, slide.format, slide.format === 'lb'),
        // A "Since <date>" caption marks a partial-year count (rep logging
        // began mid-year); a card must keep it, or the total reads as the season's.
        label: slide.caption?.startsWith('Since ')
          ? `${slide.label} ${slide.caption.charAt(0).toLowerCase()}${slide.caption.slice(1)}`
          : slide.label,
      })
    } else {
      const stat = secondaryStat(slide)
      if (stat) rest.push(stat)
    }
  }
  return [...headline, ...rest].slice(0, CARD_STAT_LIMIT)
}

/**
 * The chapters a story tells, in order. Read from the intro (or outro) when
 * there is one, else from the chapter title cards.
 */
export function storyChapters(slides: readonly Slide[]): WrappedChapterName[] {
  const bookend = slides.find(s => s.kind === 'intro' || s.kind === 'outro')
  if (bookend && (bookend.kind === 'intro' || bookend.kind === 'outro')) return bookend.chapters
  return slides.flatMap(s => (s.kind === 'chapter' ? [s.chapter] : []))
}

/**
 * The season set: one trading card per chapter, in story order.
 *
 * @param chapters Which chapters get a card; defaults to {@link storyChapters}.
 */
export function seasonSet(
  slides: readonly Slide[],
  chapters: readonly WrappedChapterName[] = storyChapters(slides)
): ChapterCardData[] {
  return chapters.map((chapter, i) => ({
    chapter,
    title: CHAPTER_TITLES[chapter],
    ...CHAPTER_JERSEYS[chapter],
    stats: chapterStats(chapter, slides),
    cardNumber: i + 1,
    setSize: chapters.length,
  }))
}

/** The calendar year a story covers, from its intro or outro; `null` if neither is present. */
export function storyYear(slides: readonly Slide[]): number | null {
  for (const s of slides) if (s.kind === 'intro' || s.kind === 'outro') return s.year
  return null
}
