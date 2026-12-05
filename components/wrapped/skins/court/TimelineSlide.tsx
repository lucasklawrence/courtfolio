'use client'

import type { CSSProperties, JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatShortDate } from '@/lib/wrapped/format'
import type { TimelineSlide as TimelineSlideData } from '@/lib/wrapped/slides'

import { Eyebrow } from './primitives'

/** Banner cloth with a pennant notch cut into the bottom edge. */
const PENNANT: CSSProperties = {
  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)',
}

/** Props for {@link CourtTimeline}. */
interface CourtTimelineProps {
  /** The timeline slide. */
  slide: TimelineSlideData
}

/**
 * Milestones hung in the rafters: one yellow championship banner per item,
 * oldest first, each with its date and what happened. Banners sway slightly
 * out of phase, the site's signature ambient motion, unless motion is
 * reduced.
 */
export function CourtTimeline({ slide }: CourtTimelineProps): JSX.Element {
  const reduce = useReducedMotion()
  return (
    <div>
      <Eyebrow>🏟️ The rafters</Eyebrow>
      <h2 className="mt-2 line-clamp-2 break-words text-3xl font-extrabold leading-tight">
        {slide.title}
      </h2>
      <ol className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
        {slide.items.map((item, i) => (
          <li key={`${item.date}-${item.label}`} className="flex flex-col items-center">
            <span aria-hidden className="h-1.5 w-[85%] rounded-full bg-neutral-600" />
            <m.div
              className="w-[78%] origin-top bg-yellow-300 px-2 pb-6 pt-2.5 text-center text-black shadow-xl"
              style={PENNANT}
              {...(reduce
                ? { initial: false as const }
                : {
                    initial: { opacity: 0, y: -16 },
                    animate: { opacity: 1, y: 0, rotate: [0, 1.5, -1.5, 0] },
                    transition: {
                      opacity: { delay: 0.15 + i * 0.12, duration: 0.4 },
                      y: { delay: 0.15 + i * 0.12, type: 'spring', stiffness: 140, damping: 14 },
                      rotate: {
                        delay: 1 + i * 0.4,
                        duration: 5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    },
                  })}
            >
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest">
                {formatShortDate(item.date)}
              </p>
              <p className="mx-auto my-1.5 h-px w-8 bg-black/30" />
              <p className="line-clamp-3 break-words text-xs font-semibold leading-snug">
                {item.label}
              </p>
            </m.div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
        Where legacies hang forever
      </p>
    </div>
  )
}
