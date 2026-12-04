'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatAsOf } from '@/lib/wrapped/format'
import type { OutroSlide as OutroSlideData } from '@/lib/wrapped/slides'

import { seasonSet } from './cards'
import { Eyebrow, useStory } from './primitives'
import { MiniCard } from './TradingCard'

/** Props for {@link CourtOutro}. */
interface CourtOutroProps {
  /** The outro slide. */
  slide: OutroSlideData
}

/**
 * The final buzzer: every chapter's trading card laid out together as the
 * season set, then a season stat sheet with each chapter's headline number.
 * Cards are dealt in one by one unless motion is reduced.
 */
export function CourtOutro({ slide }: CourtOutroProps): JSX.Element {
  const reduce = useReducedMotion()
  const story = useStory()
  const set = seasonSet(story, slide.chapters)

  return (
    <div>
      <Eyebrow>Final · {slide.year}</Eyebrow>
      <h2 className="mt-1 text-3xl font-extrabold leading-tight">That was {slide.year}.</h2>
      <p className="mt-1 font-mono text-[11px] text-neutral-400">As of {formatAsOf(slide.asOf)}</p>

      {set.length > 0 && (
        <>
          <Eyebrow className="mt-4">Season set</Eyebrow>
          <ul className="mx-auto mt-2 grid max-w-[340px] grid-cols-4 gap-2">
            {set.map((card, i) => (
              <m.li
                key={card.chapter}
                {...(reduce
                  ? { initial: false as const }
                  : {
                      initial: { opacity: 0, y: 18, rotate: -6 },
                      animate: { opacity: 1, y: 0, rotate: 0 },
                      transition: {
                        type: 'spring',
                        stiffness: 160,
                        damping: 16,
                        delay: 0.2 + i * 0.1,
                      },
                    })}
              >
                <MiniCard card={card} />
              </m.li>
            ))}
          </ul>

          <Eyebrow className="mt-4">Season stat sheet</Eyebrow>
          <div className="mt-2 overflow-hidden rounded-xl border border-amber-300/40 bg-black/80">
            <table className="w-full table-fixed border-collapse font-mono text-xs">
              <thead>
                <tr className="bg-neutral-800/90 text-[9px] uppercase tracking-[0.2em] text-orange-300">
                  <th scope="col" className="w-28 py-1.5 pl-3 text-left font-semibold">
                    Chapter
                  </th>
                  <th scope="col" className="w-24 py-1.5 pr-2 text-right font-semibold">
                    Stat
                  </th>
                  <th scope="col" className="py-1.5 pr-3 text-left font-semibold">
                    &nbsp;
                  </th>
                </tr>
              </thead>
              <tbody>
                {set.map(card => {
                  const headline = card.stats[0]
                  return (
                    <tr key={card.chapter} className="border-t border-amber-300/10">
                      <td className="truncate py-1.5 pl-3 font-sans font-semibold text-neutral-100">
                        <span aria-hidden className="mr-1">
                          {card.emoji}
                        </span>
                        {card.title}
                      </td>
                      <td className="truncate py-1.5 pr-2 text-right font-bold tabular-nums text-amber-300">
                        {headline?.value ?? '—'}
                      </td>
                      <td className="truncate py-1.5 pr-3 text-[10px] uppercase tracking-wide text-amber-100/70">
                        {headline?.label ?? ''}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-neutral-500">
        Plays drawn in code. 🏀
      </p>
    </div>
  )
}
