'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatShortDate } from '@/lib/wrapped/format'
import type { StreakSlide as StreakSlideData } from '@/lib/wrapped/slides'

import { calendarDays, heatColor, HEAT_EMPTY } from './geometry'
import { CountUp, DIGIT_GLOW, Eyebrow, Jumbotron } from './primitives'

/** One calendar cell's size and the gap after it, in SVG units. */
const CELL = 10
const GAP = 2
const LABEL_W = 14
const MONTH_INITIALS = 'JFMAMJJASOND'

/** Props for {@link CourtStreak}. */
interface CourtStreakProps {
  /** The streak slide. */
  slide: StreakSlideData
}

/**
 * The streak as a heat map: the year laid out as twelve month rows of day
 * cells, with the run lit from orange to gold along its length and every
 * other day dark. The day count counts up on the board above. Under reduced
 * motion the run is simply lit.
 */
export function CourtStreak({ slide }: CourtStreakProps): JSX.Element {
  const reduce = useReducedMotion()
  const year = Number(slide.start.slice(0, 4))
  const days = calendarDays(year)
  const runLength = Math.max(slide.days, 1)
  const width = LABEL_W + 31 * (CELL + GAP)
  const height = 12 * (CELL + GAP)
  const startMs = Date.parse(`${slide.start}T00:00:00Z`)

  return (
    <div>
      <Eyebrow>Hot streak</Eyebrow>
      <Jumbotron className="mt-4">
        <div className="flex items-end justify-center gap-3">
          <span
            className="whitespace-nowrap font-mono text-7xl font-bold leading-none tracking-tight text-amber-300 tabular-nums"
            style={DIGIT_GLOW}
          >
            <CountUp value={slide.days} format="count" duration={1.1} />
          </span>
          <span className="pb-1 text-left text-sm font-extrabold uppercase leading-tight tracking-wide">
            {slide.days === 1 ? 'day' : 'days'}
            <br />
            in a row
          </span>
        </div>
        <p className="mt-3 line-clamp-2 break-words text-center text-sm text-neutral-300">
          with {slide.label}
        </p>
      </Jumbotron>

      <div className="mt-5 rounded-2xl border border-amber-300/30 bg-black/60 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full"
          role="img"
          aria-label={`${year} calendar with ${formatShortDate(slide.start)} to ${formatShortDate(slide.end)} lit`}
        >
          {Array.from(MONTH_INITIALS).map((letter, month) => (
            <text
              key={`m-${month}`}
              x={0}
              y={month * (CELL + GAP) + CELL - 1.5}
              fontSize="8"
              className="font-mono"
              fill="rgba(255,255,255,0.45)"
            >
              {letter}
            </text>
          ))}
          {days.map(d => {
            const inRun = d.date >= slide.start && d.date <= slide.end
            const x = LABEL_W + d.day * (CELL + GAP)
            const y = d.month * (CELL + GAP)
            if (!inRun) {
              return (
                <rect
                  key={d.date}
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx="2"
                  fill={HEAT_EMPTY}
                />
              )
            }
            const i = Math.round((Date.parse(`${d.date}T00:00:00Z`) - startMs) / 86_400_000)
            return (
              <m.rect
                key={d.date}
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                rx="2"
                fill={heatColor(0.35 + 0.65 * ((i + 1) / runLength))}
                {...(reduce
                  ? { initial: false as const }
                  : {
                      initial: { opacity: 0 },
                      animate: { opacity: 1 },
                      transition: { delay: 0.3 + (i / runLength) * 1.0, duration: 0.2 },
                    })}
              />
            )
          })}
        </svg>
      </div>

      <p className="mt-4 text-center font-mono text-xs uppercase tracking-[0.2em] text-orange-200/80">
        {formatShortDate(slide.start)} – {formatShortDate(slide.end)}
      </p>
    </div>
  )
}
