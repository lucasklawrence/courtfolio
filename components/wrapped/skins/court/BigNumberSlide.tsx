'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatValue } from '@/lib/wrapped/format'
import type { BigNumberSlide as BigNumberSlideData } from '@/lib/wrapped/slides'

import { fitFontPx } from './geometry'
import { CountUp, DIGIT_GLOW, Eyebrow, Jumbotron } from './primitives'

/** Usable width of the board face on a 390px phone, in CSS pixels. */
const BOARD_TEXT_PX = 300

/** Props for {@link CourtBigNumber}. */
interface CourtBigNumberProps {
  /** The big-number slide. */
  slide: BigNumberSlideData
}

/**
 * One headline number on the jumbotron: gold LED digits that count up, with
 * what they count on the board's lower strip and any caption under it. The
 * digits are sized to the final string so a long token count still fits a
 * phone.
 */
export function CourtBigNumber({ slide }: CourtBigNumberProps): JSX.Element {
  const reduce = useReducedMotion()
  const signed = slide.format === 'lb'
  const fontPx = fitFontPx(formatValue(slide.value, slide.format, signed), BOARD_TEXT_PX, 104)
  return (
    <div className="flex flex-col items-center text-center">
      <Eyebrow>On the board</Eyebrow>
      <Jumbotron className="mt-4 w-full">
        <p
          className="whitespace-nowrap font-mono font-bold leading-none tracking-tight text-amber-300 tabular-nums"
          style={{ ...DIGIT_GLOW, fontSize: `${fontPx}px` }}
        >
          <CountUp value={slide.value} format={slide.format} signed={signed} />
        </p>
        <div className="mx-auto mt-5 h-px w-3/4 bg-amber-300/25" />
        <p className="mt-4 line-clamp-3 break-words text-xl font-extrabold uppercase leading-tight tracking-wide text-white">
          {slide.label}
        </p>
      </Jumbotron>
      {slide.caption && (
        <m.p
          className="mt-5 line-clamp-3 max-w-xs break-words font-mono text-xs leading-relaxed text-orange-200/80"
          {...(reduce
            ? { initial: false as const }
            : {
                initial: { opacity: 0 },
                animate: { opacity: 1 },
                transition: { delay: 1.2, duration: 0.5 },
              })}
        >
          {slide.caption}
        </m.p>
      )}
    </div>
  )
}
