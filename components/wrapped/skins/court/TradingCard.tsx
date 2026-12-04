'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { CHAPTER_TITLES, type ChapterSlide } from '@/lib/wrapped/slides'

import { seasonSet, storyYear, type ChapterCardData } from './cards'
import { CHAPTER_JERSEYS } from './chapters'
import { Eyebrow, HalfCourtLines, useStory } from './primitives'

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Props for {@link TradingCard}. */
interface TradingCardProps {
  /** What the card shows. */
  card: ChapterCardData
  /** The story's year, printed on the card; omitted when unknown. */
  year: number | null
}

/**
 * A chapter's trading card: gold-rimmed, dark face, jersey number in
 * orange, the chapter's emoji in a spotlit art window over court lines, a
 * hardwood nameplate, and up to three stat lines. Original design in the
 * vocabulary of the site's Combine card.
 */
export function TradingCard({ card, year }: TradingCardProps): JSX.Element {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-yellow-300 via-amber-500 to-yellow-600 p-[3px] shadow-[0_18px_40px_-16px_rgba(249,115,22,0.6)]">
      <div className="flex aspect-[5/7] flex-col rounded-[14px] bg-gradient-to-b from-neutral-900 via-neutral-950 to-black p-3 text-amber-100">
        <div className="flex items-baseline justify-between border-b border-amber-300/20 pb-1.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-amber-300/80">
            {year === null ? 'Wrapped' : `${year} Season`}
          </span>
          <span className="text-2xl font-extrabold leading-none text-orange-400">
            #{card.number}
          </span>
        </div>

        <div className="relative mt-2 flex h-24 items-center justify-center overflow-hidden rounded-lg bg-[radial-gradient(circle_at_50%_60%,rgba(249,115,22,0.55),rgba(66,33,11,0.9)_60%,#261404)]">
          <HalfCourtLines className="absolute -bottom-6 w-40 text-white opacity-20" />
          <span aria-hidden className="relative text-5xl drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]">
            {card.emoji}
          </span>
        </div>

        <div className="-mx-1 mt-2 rounded-md border border-yellow-400 bg-[#42210b] px-2 py-1 text-center">
          <p className="truncate text-base font-extrabold uppercase tracking-wide text-yellow-300">
            {card.title}
          </p>
          <p className="truncate text-[10px] italic text-yellow-100/70">{card.position}</p>
        </div>

        <ul className="mt-2 flex flex-col gap-1 font-mono">
          {card.stats.map(s => (
            <li
              key={`${s.label}-${s.value}`}
              className="flex items-baseline justify-between gap-2 border-b border-amber-300/10 pb-1 last:border-b-0"
            >
              <span className="min-w-0 truncate text-[10px] uppercase tracking-wider text-amber-300/70">
                {s.label}
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-amber-50">
                {s.value}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-auto pt-1 text-right font-mono text-[9px] uppercase tracking-[0.2em] text-amber-300/60">
          Card {pad2(card.cardNumber)}/{pad2(card.setSize)}
        </p>
      </div>
    </div>
  )
}

/** Props for {@link MiniCard}. */
interface MiniCardProps {
  /** What the card shows. */
  card: ChapterCardData
}

/** A chapter's card shrunk for the season set: number, emoji and name only. */
export function MiniCard({ card }: MiniCardProps): JSX.Element {
  return (
    <div className="rounded-lg bg-gradient-to-br from-yellow-300 via-amber-500 to-yellow-600 p-[2px]">
      <div className="flex aspect-[5/7] flex-col items-center justify-between rounded-[6px] bg-gradient-to-b from-neutral-900 to-black px-1 py-1.5">
        <span className="self-end text-[11px] font-extrabold leading-none text-orange-400">
          #{card.number}
        </span>
        <span aria-hidden className="text-2xl leading-none">
          {card.emoji}
        </span>
        <span className="w-full truncate rounded-sm bg-[#42210b] px-0.5 text-center text-[9px] font-bold uppercase tracking-wide text-yellow-300">
          {card.title}
        </span>
      </div>
    </div>
  )
}

/** Props for {@link CourtChapter}. */
interface CourtChapterProps {
  /** The chapter's title slide. */
  slide: ChapterSlide
}

/**
 * A chapter's title card is its trading card, pulled from the pack: it
 * flips in face up with the stats the chapter is about to show, then a
 * light sweeps across it. Static under reduced motion.
 */
export function CourtChapter({ slide }: CourtChapterProps): JSX.Element {
  const reduce = useReducedMotion()
  const story = useStory()
  const set = seasonSet(story)
  const card: ChapterCardData = set.find(c => c.chapter === slide.chapter) ?? {
    ...seasonSet(story, [slide.chapter])[0],
    title: slide.title,
  }
  const year = storyYear(story)

  return (
    <div className="flex flex-col items-center text-center">
      <Eyebrow>
        New card · {CHAPTER_JERSEYS[slide.chapter].emoji} {CHAPTER_TITLES[slide.chapter]}
      </Eyebrow>
      <h2 className="mt-2 line-clamp-2 break-words text-4xl font-extrabold leading-tight">
        {slide.title}
      </h2>
      <div className="mt-5 w-64" style={{ perspective: '1000px' }}>
        <m.div
          className="relative"
          {...(reduce
            ? { initial: false as const }
            : {
                initial: { rotateY: -100, opacity: 0, y: 24 },
                animate: { rotateY: 0, opacity: 1, y: 0 },
                transition: { type: 'spring', stiffness: 90, damping: 14, delay: 0.15 },
              })}
        >
          <TradingCard card={card} year={year} />
          {!reduce && (
            <m.div
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ delay: 1.7, duration: 0.2 }}
            >
              <m.div
                className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                initial={{ x: '-120%' }}
                animate={{ x: '360%' }}
                transition={{ delay: 0.9, duration: 0.8, ease: 'easeInOut' }}
              />
            </m.div>
          )}
        </m.div>
      </div>
      <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-500">
        Season set · card {card.cardNumber} of {card.setSize}
      </p>
    </div>
  )
}
