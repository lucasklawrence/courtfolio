'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatAsOf } from '@/lib/wrapped/format'
import { CHAPTER_TITLES, type IntroSlide as IntroSlideData } from '@/lib/wrapped/slides'

import { CHAPTER_JERSEYS } from './chapters'
import { DIGIT_GLOW, Eyebrow } from './primitives'

/** A flat-fill basketball: orange ball, dark seams. Original drawing. */
function Basketball({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="30" fill="#ea580c" stroke="#7c2d12" strokeWidth="2.5" />
      <g fill="none" stroke="#431407" strokeWidth="2.5" strokeLinecap="round">
        <path d="M2 32 H62" />
        <path d="M32 2 V62" />
        <path d="M11 11 C22 22 22 42 11 53" />
        <path d="M53 11 C42 22 42 42 53 53" />
      </g>
      <ellipse cx="22" cy="18" rx="7" ry="4" fill="#fdba74" opacity="0.45" />
    </svg>
  )
}

/** Props for {@link CourtIntro}. */
interface CourtIntroProps {
  /** The intro slide. */
  slide: IntroSlideData
}

/**
 * Tip-off: a ball goes up from the center circle and the year lights up on
 * the board behind it, then tonight's lineup (the story's chapters) is
 * announced. Static under reduced motion.
 */
export function CourtIntro({ slide }: CourtIntroProps): JSX.Element {
  const reduce = useReducedMotion()
  const enter = (delay: number, y = 16) =>
    reduce
      ? { initial: false as const }
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { type: 'spring' as const, stiffness: 120, damping: 16, delay },
        }

  return (
    <div className="flex flex-col items-center text-center">
      <Eyebrow>🏀 Tip-off</Eyebrow>

      <div className="relative mt-4 flex h-28 w-48 items-end justify-center">
        <svg
          viewBox="0 0 192 112"
          className="absolute inset-0 h-full w-full text-white/25"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <ellipse cx="96" cy="92" rx="80" ry="18" />
          <ellipse cx="96" cy="92" rx="26" ry="6" />
          <line x1="0" y1="92" x2="192" y2="92" />
        </svg>
        <m.div
          className="relative mb-6 h-14 w-14"
          {...(reduce
            ? { initial: false as const }
            : {
                initial: { y: 30, scale: 0.8 },
                animate: { y: [30, -44, 0], scale: [0.8, 1.1, 1] },
                transition: { duration: 1.2, ease: 'easeOut', times: [0, 0.55, 1] },
              })}
        >
          <Basketball className="h-full w-full drop-shadow-[0_8px_16px_rgba(234,88,12,0.5)]" />
        </m.div>
      </div>

      <m.h1
        className="mt-2 font-mono text-[6.5rem] font-extrabold leading-none tracking-tighter text-amber-300 sm:text-[8rem]"
        style={DIGIT_GLOW}
        {...enter(0.7, 24)}
      >
        {slide.year}
      </m.h1>
      <m.p
        className="mt-3 rounded-sm bg-yellow-300 px-5 py-1 text-sm font-extrabold uppercase tracking-[0.4em] text-black shadow-xl"
        {...enter(0.95)}
      >
        Wrapped
      </m.p>
      <m.p className="mt-3 font-mono text-xs text-neutral-400" {...enter(1.1)}>
        As of {formatAsOf(slide.asOf)}
      </m.p>

      {slide.chapters.length > 0 && (
        <m.div className="mt-8 w-full" {...enter(1.3)}>
          <Eyebrow>Tonight&rsquo;s lineup</Eyebrow>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {slide.chapters.map(c => (
              <li
                key={c}
                className="rounded-full border border-orange-300/40 bg-black/40 px-3 py-1 text-xs font-semibold text-orange-100"
              >
                <span className="mr-1 font-mono text-orange-400">#{CHAPTER_JERSEYS[c].number}</span>
                {CHAPTER_TITLES[c]}
              </li>
            ))}
          </ul>
        </m.div>
      )}

      <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-500">
        Tap to tip off →
      </p>
    </div>
  )
}
