'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatValue } from '@/lib/wrapped/format'
import type { RankingSlide as RankingSlideData } from '@/lib/wrapped/slides'

import { Eyebrow } from './primitives'

/** Props for {@link CourtRanking}. */
interface CourtRankingProps {
  /** The ranking slide. */
  slide: RankingSlideData
}

/**
 * A box score: rank, name and total in mono columns, each row with a thin
 * orange bar for its share of the leader. The leader's row is lit gold and
 * wears a star. Rows check in one after another unless motion is reduced.
 */
export function CourtRanking({ slide }: CourtRankingProps): JSX.Element {
  const reduce = useReducedMotion()
  const max = Math.max(...slide.items.map(i => i.value), 0)
  return (
    <div>
      <Eyebrow>Box score</Eyebrow>
      <h2 className="mt-2 line-clamp-2 break-words text-3xl font-extrabold leading-tight">
        {slide.title}
      </h2>
      <div className="mt-5 overflow-hidden rounded-xl border border-amber-300/40 bg-black/80 shadow-[0_12px_36px_-16px_rgba(0,0,0,0.7)]">
        <table className="w-full table-fixed border-collapse font-mono text-sm">
          <thead>
            <tr className="bg-neutral-800/90 text-[10px] uppercase tracking-[0.2em] text-orange-300">
              <th scope="col" className="w-9 py-2 pl-3 text-left font-semibold">
                #
              </th>
              <th scope="col" className="py-2 text-left font-semibold">
                Player
              </th>
              <th scope="col" className="w-28 truncate py-2 pr-3 text-right font-semibold">
                {slide.unit}
              </th>
            </tr>
          </thead>
          <tbody>
            {slide.items.map((item, i) => {
              const share = max > 0 ? Math.max(item.value, 0) / max : 0
              const lead = i === 0
              return (
                <m.tr
                  key={item.label}
                  className={`border-t border-amber-300/10 ${lead ? 'bg-yellow-300/10' : i % 2 ? 'bg-white/[0.02]' : ''}`}
                  {...(reduce
                    ? { initial: false as const }
                    : {
                        initial: { opacity: 0, x: -12 },
                        animate: { opacity: 1, x: 0 },
                        transition: { delay: 0.2 + i * 0.12, duration: 0.35 },
                      })}
                >
                  <td
                    className={`py-3 pl-3 align-top ${lead ? 'text-yellow-300' : 'text-neutral-500'}`}
                  >
                    {lead ? '★' : i + 1}
                  </td>
                  <td className="py-3 pr-2 align-top">
                    <span
                      className={`block truncate ${lead ? 'font-bold text-white' : 'text-neutral-200'}`}
                    >
                      {item.label}
                    </span>
                    <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/10">
                      <span
                        className="block h-full rounded-full bg-gradient-to-r from-orange-600 to-orange-400"
                        style={{ width: `${share * 100}%` }}
                      />
                    </span>
                  </td>
                  <td
                    className={`truncate py-3 pr-3 text-right align-top tabular-nums ${lead ? 'font-bold text-amber-300' : 'text-amber-100'}`}
                  >
                    {formatValue(item.value, slide.format)}
                  </td>
                </m.tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
