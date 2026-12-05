'use client'

import { m, useReducedMotion } from 'framer-motion'
import type { JSX } from 'react'

import { formatShortDate, formatValue } from '@/lib/wrapped/format'
import type { DistributionSlide, NumberFormat, SeriesSlide } from '@/lib/wrapped/slides'

import { ContextLine, Footnote, Headline, HugeNumber } from './parts'
import { Reveal } from './Reveal'
import { KEYNOTE_ACCENT, KEYNOTE_EASE } from './theme'

/** Unit written after a value on a chart's end labels, where there is room for one. */
const UNIT: Partial<Record<NumberFormat, string>> = { lb: 'lb', miles: 'mi' }

/**
 * Buckets as hairlines rising from a baseline, the peak alone in the accent.
 * When there is a peak it becomes the slide's huge number ("11pm") and the
 * chart sits beneath as evidence.
 */
export function KeynoteDistribution({ slide }: { slide: DistributionSlide }): JSX.Element {
  const reduce = useReducedMotion()
  const max = Math.max(1, ...slide.buckets.map(b => b.value))
  const peak = slide.highlight === null ? null : slide.buckets[slide.highlight]
  const first = slide.buckets[0]
  const middle = slide.buckets[Math.floor(slide.buckets.length / 2)]
  const last = slide.buckets[slide.buckets.length - 1]
  return (
    <div className="flex w-full flex-col items-center">
      {peak ? (
        <>
          <HugeNumber text={peak.label} max="12rem" />
          <ContextLine>{slide.title}</ContextLine>
        </>
      ) : (
        <Headline>{slide.title}</Headline>
      )}
      <Reveal delay={0.8} scale={1} className="mt-10 w-full max-w-xl sm:mt-14">
        <div aria-hidden>
          <div className="flex h-28 items-end border-b border-neutral-800 sm:h-40">
            {slide.buckets.map((b, i) => {
              const on = i === slide.highlight
              const height = b.value > 0 ? Math.max((b.value / max) * 100, 4) : 0
              return (
                <div key={b.label} className="flex h-full flex-1 items-end justify-center">
                  {height > 0 && (
                    <m.div
                      className="relative rounded-full"
                      style={{
                        height: `${height}%`,
                        width: on ? 3 : 1.5,
                        background: on ? KEYNOTE_ACCENT : 'rgb(163 163 163)',
                        originY: 1,
                      }}
                      initial={reduce ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ delay: 0.9 + i * 0.025, duration: 1, ease: KEYNOTE_EASE }}
                    >
                      {on && (
                        <span
                          className="absolute -top-1.5 left-1/2 size-2 -translate-x-1/2 rounded-full"
                          style={{ background: KEYNOTE_ACCENT }}
                        />
                      )}
                    </m.div>
                  )}
                </div>
              )
            })}
          </div>
          <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.2em] text-neutral-600">
            <span>{first.label}</span>
            {slide.buckets.length > 2 && <span>{middle.label}</span>}
            <span>{last.label}</span>
          </div>
        </div>
      </Reveal>
      {!peak && slide.caption && <Footnote>{slide.caption}</Footnote>}
    </div>
  )
}

/** viewBox of the series line. */
const W = 1000
const H = 320

/**
 * Where the value ended, huge, over a single hairline that draws itself from
 * the first reading to the last.
 */
export function KeynoteSeries({ slide }: { slide: SeriesSlide }): JSX.Element {
  const reduce = useReducedMotion()
  const times = slide.points.map(p => Date.parse(`${p.date}T00:00:00Z`))
  const values = slide.points.map(p => p.value)
  const t0 = Math.min(...times)
  const tSpan = Math.max(Math.max(...times) - t0, 1)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const vSpan = hi - lo
  const xy = slide.points.map((p, i) => ({
    x: ((times[i] - t0) / tSpan) * 100,
    // 10% headroom top and bottom; a flat series runs through the middle.
    y: vSpan === 0 ? 50 : 10 + ((hi - p.value) / vSpan) * 80,
  }))
  const d = xy
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'}${((p.x / 100) * W).toFixed(1)},${((p.y / 100) * H).toFixed(1)}`
    )
    .join(' ')
  const first = slide.points[0]
  const last = slide.points[slide.points.length - 1]
  const end = xy[xy.length - 1]
  const unit = UNIT[slide.format]
  const label = (v: number) => `${formatValue(v, slide.format)}${unit ? ` ${unit}` : ''}`

  return (
    <div className="flex w-full flex-col items-center">
      <HugeNumber text={formatValue(last.value, slide.format)} />
      <ContextLine>{slide.title}</ContextLine>
      <Reveal delay={0.8} scale={1} className="mt-10 w-full max-w-xl sm:mt-14">
        <div>
          {/* Only the drawing is hidden; the endpoint labels below stay readable. */}
          <div aria-hidden className="relative h-28 w-full sm:h-40">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              <m.path
                d={d}
                fill="none"
                stroke="rgb(212 212 212)"
                strokeWidth={1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 1, duration: 1.8, ease: KEYNOTE_EASE }}
              />
            </svg>
            <span
              className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-500"
              style={{ left: `${xy[0].x}%`, top: `${xy[0].y}%` }}
            />
            <m.span
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ left: `${end.x}%`, top: `${end.y}%`, background: KEYNOTE_ACCENT }}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.4, duration: 0.6 }}
            />
          </div>
          <div className="mt-3 flex justify-between gap-4 text-xs tabular-nums text-neutral-500">
            <span>
              {formatShortDate(first.date)} · {label(first.value)}
            </span>
            <span>
              {formatShortDate(last.date)} · {label(last.value)}
            </span>
          </div>
        </div>
      </Reveal>
      {slide.caption && <Footnote delay={1.6}>{slide.caption}</Footnote>}
    </div>
  )
}
