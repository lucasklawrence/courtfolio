'use client'

import type { JSX } from 'react'

import { formatAsOf, formatShortDate, formatValue } from '@/lib/wrapped/format'
import {
  CHAPTER_TITLES,
  type BigNumberSlide,
  type ChapterSlide,
  type IntroSlide,
  type OutroSlide,
  type RankingSlide,
  type StreakSlide,
  type TimelineSlide,
} from '@/lib/wrapped/slides'

import { FitnessRings } from './FitnessRings'
import { ContextLine, Footnote, Headline, HugeNumber } from './parts'
import { Reveal } from './Reveal'
import { fitnessNumbers, headlineNumbers, useStory } from './story'
import { fitFontSize, KEYNOTE_ACCENT } from './theme'

/** Seconds between items of a list as they arrive. */
const STAGGER = 0.14

/** The opening statement: the year, enormous, and one quiet line. */
export function KeynoteIntro({ slide }: { slide: IntroSlide }): JSX.Element {
  const year = String(slide.year)
  return (
    <div className="flex w-full flex-col items-center">
      <Reveal scale={1} duration={1.4}>
        <p className="text-xs font-medium uppercase tracking-[0.4em] text-neutral-500 sm:text-sm">
          Year in review
        </p>
      </Reveal>
      <Reveal delay={0.35} scale={0.88} duration={1.8} className="mt-4 w-full">
        <h1
          className="bg-gradient-to-b from-white to-neutral-500 bg-clip-text text-center font-semibold leading-[0.9] tracking-[-0.05em] text-transparent tabular-nums"
          style={{ fontSize: fitFontSize(year, { max: '20rem', height: '34svh' }) }}
        >
          {year}
        </h1>
      </Reveal>
      <ContextLine delay={1}>
        One year, in {slide.chapters.length} {slide.chapters.length === 1 ? 'chapter' : 'chapters'}.
      </ContextLine>
      <Footnote delay={1.5}>As of {formatAsOf(slide.asOf)}</Footnote>
    </div>
  )
}

/**
 * A chapter's title card: its name, as large as fits. Fitness adds its rings,
 * still open, one for each number to come.
 */
export function KeynoteChapter({ slide }: { slide: ChapterSlide }): JSX.Element {
  const story = useStory()
  const rings = slide.chapter === 'fitness' ? fitnessNumbers(story) : []
  return (
    <div className="flex w-full flex-col items-center">
      {rings.length > 0 && (
        <Reveal scale={0.85} duration={1.6} className="mb-10 w-[min(60vw,30svh,18rem)]">
          <FitnessRings numbers={rings} currentId={null} />
        </Reveal>
      )}
      <Reveal delay={rings.length > 0 ? 0.4 : 0} scale={0.92} duration={1.5} className="w-full">
        <h2
          className="whitespace-nowrap text-center font-semibold leading-none tracking-[-0.045em]"
          style={{ fontSize: fitFontSize(slide.title, { max: '10rem', ratio: 0.62 }) }}
        >
          {slide.title}
        </h2>
      </Reveal>
      <Reveal delay={0.9} scale={1} className="mt-8">
        <div className="h-px w-12 rounded-full" style={{ background: KEYNOTE_ACCENT }} />
      </Reveal>
    </div>
  )
}

/**
 * One huge number and the line saying what it counts. A fitness number also
 * fills its ring above it.
 */
export function KeynoteBigNumber({ slide }: { slide: BigNumberSlide }): JSX.Element {
  const story = useStory()
  const rings = slide.chapter === 'fitness' ? fitnessNumbers(story) : []
  return (
    <div className="flex w-full flex-col items-center">
      {rings.length > 0 && (
        <Reveal scale={0.9} duration={1} className="mb-8 w-[min(28vw,14svh,8rem)]">
          <FitnessRings key={slide.id} numbers={rings} currentId={slide.id} />
        </Reveal>
      )}
      <HugeNumber text={formatValue(slide.value, slide.format, slide.format === 'lb')} />
      <ContextLine>{slide.label}</ContextLine>
      {slide.caption && <Footnote>{slide.caption}</Footnote>}
    </div>
  )
}

/** A short centered list; the leader alone takes the accent. */
export function KeynoteRanking({ slide }: { slide: RankingSlide }): JSX.Element {
  return (
    <div className="flex w-full flex-col items-center">
      <Headline>{slide.title}</Headline>
      <ol className="mt-8 flex w-full max-w-lg flex-col items-center gap-4 sm:mt-12 sm:gap-6">
        {slide.items.map((item, i) => (
          <li key={item.label} className="w-full">
            <Reveal delay={0.4 + i * STAGGER} scale={0.96} y={10} className="text-center">
              <p
                className="truncate text-2xl font-semibold tracking-[-0.02em] sm:text-4xl"
                style={{ color: i === 0 ? KEYNOTE_ACCENT : undefined }}
              >
                {item.label}
              </p>
              <p className="mt-0.5 text-sm tabular-nums text-neutral-500 sm:text-base">
                {formatValue(item.value, slide.format)}
              </p>
            </Reveal>
          </li>
        ))}
      </ol>
      <Footnote delay={0.5 + slide.items.length * STAGGER}>{slide.unit}</Footnote>
    </div>
  )
}

/** Days into `year` of a `YYYY-MM-DD` date, clamped to the year. */
function dayOfYear(date: string, year: number): number {
  const day = (Date.parse(`${date}T00:00:00Z`) - Date.UTC(year, 0, 1)) / 86_400_000
  return Math.min(Math.max(day, 0), daysIn(year) - 1)
}

/** 365 or 366. */
function daysIn(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000
}

/**
 * The run's length, huge, over a hairline of the year with the run marked
 * in the accent where it fell.
 */
export function KeynoteStreak({ slide }: { slide: StreakSlide }): JSX.Element {
  const year = Number(slide.end.slice(0, 4))
  const total = daysIn(year)
  const start = dayOfYear(slide.start, year)
  const end = dayOfYear(slide.end, year)
  const left = (start / total) * 100
  const width = Math.max(((end - start + 1) / total) * 100, 0.6)
  return (
    <div className="flex w-full flex-col items-center">
      <HugeNumber text={formatValue(slide.days, 'count')} />
      <ContextLine>
        {slide.days === 1 ? 'day' : 'days in a row'} with {slide.label}
      </ContextLine>
      <Reveal delay={1} scale={1} className="mt-10 w-full max-w-md">
        <div aria-hidden>
          <div className="relative h-[3px] w-full">
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-neutral-800" />
            <div
              className="absolute inset-y-0 rounded-full"
              style={{ left: `${left}%`, width: `${width}%`, background: KEYNOTE_ACCENT }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.25em] text-neutral-600">
            <span>Jan</span>
            <span>Dec</span>
          </div>
        </div>
      </Reveal>
      <Footnote delay={1.3}>
        {formatShortDate(slide.start)} – {formatShortDate(slide.end)}
      </Footnote>
    </div>
  )
}

/** Dated moments down a single hairline, each arriving in turn. */
export function KeynoteTimeline({ slide }: { slide: TimelineSlide }): JSX.Element {
  return (
    <div className="flex w-full flex-col items-center">
      <Headline>{slide.title}</Headline>
      {/* Short screens (an SE-size phone) tighten the spacing and keep each label to one line, so a full page of six still fits. */}
      <div className="relative mt-8 w-full max-w-md sm:mt-12 [@media(max-height:700px)]:mt-4">
        <div aria-hidden className="absolute bottom-2 left-[5px] top-2 w-px bg-neutral-800" />
        <ol>
          {slide.items.map((item, i) => (
            <li
              key={`${item.date}-${item.label}`}
              className="pb-5 last:pb-0 [@media(max-height:700px)]:pb-2"
            >
              <Reveal delay={0.35 + i * STAGGER} scale={1} y={10} className="relative pl-8">
                <span
                  aria-hidden
                  className="absolute left-0 top-1 size-[11px] rounded-full border bg-black"
                  style={{ borderColor: KEYNOTE_ACCENT }}
                />
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500 tabular-nums">
                  {formatShortDate(item.date)}
                </p>
                <p className="mt-1 line-clamp-2 text-lg font-medium leading-snug tracking-[-0.01em] text-neutral-100 sm:text-xl [@media(max-height:700px)]:line-clamp-1 [@media(max-height:700px)]:text-base">
                  {item.label}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

/**
 * The closing statement, then each chapter's headline number, recalled in a
 * quiet column.
 */
export function KeynoteOutro({ slide }: { slide: OutroSlide }): JSX.Element {
  const headlines = headlineNumbers(useStory())
  const year = `${slide.year}.`
  return (
    <div className="flex w-full flex-col items-center">
      <Reveal scale={1} duration={1.2}>
        <p className="text-center text-2xl font-medium tracking-[-0.02em] text-neutral-400 sm:text-4xl">
          That was
        </p>
      </Reveal>
      <Reveal delay={0.3} scale={0.9} duration={1.6} className="w-full">
        <h2
          className="text-center font-semibold leading-[0.95] tracking-[-0.05em] tabular-nums"
          style={{ fontSize: fitFontSize(year, { max: '14rem', height: '20svh' }) }}
        >
          {year}
        </h2>
      </Reveal>
      {headlines.length > 0 ? (
        <dl className="mt-8 grid w-full max-w-md grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5 sm:mt-12">
          {headlines.map((h, i) => (
            <Reveal
              key={h.id}
              delay={1 + i * STAGGER}
              scale={1}
              y={6}
              className="col-span-2 grid grid-cols-subgrid items-baseline"
            >
              <dt className="text-right text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                {CHAPTER_TITLES[h.chapter]}
              </dt>
              <dd className="truncate text-base text-neutral-400 sm:text-lg">
                <span className="font-semibold tabular-nums text-white">
                  {formatValue(h.value, h.format, h.format === 'lb')}
                </span>{' '}
                {h.label}
              </dd>
            </Reveal>
          ))}
        </dl>
      ) : (
        <Footnote delay={1}>{slide.chapters.map(c => CHAPTER_TITLES[c]).join(' · ')}</Footnote>
      )}
    </div>
  )
}
