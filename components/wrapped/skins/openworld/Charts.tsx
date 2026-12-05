'use client'

import { m, useReducedMotion } from 'framer-motion'
import { useId, type JSX } from 'react'

import { formatShortDate, formatValue } from '@/lib/wrapped/format'
import type { DistributionSlide, SeriesSlide, TimelineSlide } from '@/lib/wrapped/slides'

import { accentOf, neonGlow } from './districts'
import { FONT_NUM, HudHeading, Panel, svgId, unitSuffix, useReveal } from './ui'

/** Most axis labels a distribution shows, so they never collide. */
const MAX_AXIS_LABELS = 6

/** Counts across buckets as a neon equalizer, the peak bar lit in the district colour. */
export function OpenWorldDistribution({ slide }: { slide: DistributionSlide }): JSX.Element {
  const reveal = useReveal()
  const accent = accentOf(slide.chapter)
  const max = Math.max(1, ...slide.buckets.map(b => b.value))
  const step = Math.max(1, Math.ceil(slide.buckets.length / MAX_AXIS_LABELS))
  return (
    <Panel accent={accent}>
      <HudHeading accent={accent}>{slide.title}</HudHeading>
      <div className="mt-5 flex h-44 items-end gap-[2px] border-b border-[#2dd4bf]/60" aria-hidden>
        {slide.buckets.map((b, i) => {
          const peak = i === slide.highlight
          return (
            <m.span
              key={b.label}
              className="block min-h-[2px] flex-1 origin-bottom"
              style={{
                height: `${(b.value / max) * 100}%`,
                background: peak
                  ? `linear-gradient(to top, #ff4fa3, ${accent})`
                  : 'linear-gradient(to top, #0e7490, #2dd4bf)',
                opacity: peak ? 1 : 0.6,
                boxShadow: peak ? `0 0 10px ${accent}` : undefined,
              }}
              {...reveal({ scaleY: 0 }, { scaleY: 1 }, 0.02 * i)}
            />
          )
        })}
      </div>
      <div className="mt-1 flex text-sm text-white/60" aria-hidden>
        {slide.buckets.map((b, i) => (
          <span key={b.label} className="flex flex-1 justify-center whitespace-nowrap">
            {i % step === 0 ? b.label : ''}
          </span>
        ))}
      </div>
      {slide.caption && (
        <p className="mt-4 text-2xl uppercase tracking-wide" style={{ color: accent }}>
          {slide.caption}
        </p>
      )}
    </Panel>
  )
}

/** Chart box for {@link OpenWorldSeries}, in SVG units. */
const CHART = { w: 320, h: 150, pad: 10 } as const

/**
 * A `font-size` for one of two side-by-side readouts that keeps the text
 * inside its half of the column.
 */
function readoutSize(text: string): string {
  const share = (Math.max(text.length, 1) * 1.64).toFixed(2)
  return `min(1.5rem, calc((min(100vw, 36rem) - 10rem) / ${share}))`
}

/** Days since the epoch for a `YYYY-MM-DD` date. */
function day(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000
}

/**
 * A value over time as a glowing neon line over a faint grid, drawn on
 * (or shown whole under reduced motion), with its low point marked and the
 * start and end values as HUD readouts.
 */
export function OpenWorldSeries({ slide }: { slide: SeriesSlide }): JSX.Element {
  const reduce = useReducedMotion()
  const uid = useId()
  const fill = svgId(uid, 'series-fill')
  const glow = svgId(uid, 'series-glow')
  const accent = accentOf(slide.chapter)
  const pts = slide.points
  const values = pts.map(p => p.value)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo || 1
  const t0 = day(pts[0].date)
  const t1 = day(pts[pts.length - 1].date)
  const x = (date: string, i: number) =>
    CHART.pad +
    (t1 > t0 ? (day(date) - t0) / (t1 - t0) : i / Math.max(pts.length - 1, 1)) *
      (CHART.w - 2 * CHART.pad)
  const y = (v: number) => CHART.pad + (1 - (v - lo) / span) * (CHART.h - 2 * CHART.pad)
  const xy = pts.map((p, i) => [x(p.date, i), y(p.value)] as const)
  const line = xy.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('')
  const area = `${line}L${xy[xy.length - 1][0].toFixed(1)} ${CHART.h}L${xy[0][0].toFixed(1)} ${CHART.h}Z`
  const lowIndex = values.indexOf(lo)
  const suffix = unitSuffix(slide.format)
  const first = pts[0]
  const last = pts[pts.length - 1]
  return (
    <Panel accent={accent}>
      <HudHeading accent={accent}>{slide.title}</HudHeading>
      <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} className="mt-4 block w-full" aria-hidden>
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={accent} stopOpacity="0.45" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </linearGradient>
          <filter id={glow} x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        <g stroke="#2dd4bf" strokeOpacity="0.2">
          {[0.25, 0.5, 0.75].map(f => (
            <line key={f} x1="0" x2={CHART.w} y1={CHART.h * f} y2={CHART.h * f} />
          ))}
        </g>
        <path d={area} fill={`url(#${fill})`} />
        <path d={line} fill="none" stroke={accent} strokeWidth="5" filter={`url(#${glow})`} />
        <m.path
          d={line}
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />
        <circle
          cx={xy[lowIndex][0]}
          cy={xy[lowIndex][1]}
          r="4"
          fill="#0b0418"
          stroke={accent}
          strokeWidth="2"
        />
        <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r="4.5" fill={accent} />
      </svg>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {[
          { tag: 'Start', p: first },
          { tag: 'End', p: last },
        ].map(({ tag, p }) => (
          <div key={tag} className="border border-white/20 bg-black/30 px-3 py-2">
            <p className="truncate whitespace-nowrap text-base uppercase tracking-[0.1em] text-white/60">
              <span style={{ color: accent }}>{tag}</span> {formatShortDate(p.date)}
            </p>
            <p
              className="whitespace-nowrap leading-tight tabular-nums text-white"
              style={{
                fontFamily: FONT_NUM,
                fontSize: readoutSize(formatValue(p.value, slide.format) + suffix),
                textShadow: neonGlow(accent, 0.5),
              }}
            >
              {formatValue(p.value, slide.format)}
              <span className="text-base">{suffix}</span>
            </p>
          </div>
        ))}
      </div>
      {slide.caption && <p className="mt-3 text-xl text-white/75">{slide.caption}</p>}
    </Panel>
  )
}

/** Dated moments as a mission log: a neon rail with a diamond per milestone. */
export function OpenWorldTimeline({ slide }: { slide: TimelineSlide }): JSX.Element {
  const reveal = useReveal()
  const accent = accentOf(slide.chapter)
  return (
    <Panel accent={accent}>
      <p className="text-base tracking-[0.3em] text-white/60">MISSION LOG</p>
      <HudHeading accent={accent}>{slide.title}</HudHeading>
      <ol className="relative mt-4 space-y-3 pl-7">
        <span
          aria-hidden
          className="absolute bottom-2 left-[7px] top-2 w-[2px]"
          style={{ background: `${accent}88` }}
        />
        {slide.items.map((item, i) => (
          <m.li
            key={`${item.date}-${item.label}`}
            className="relative"
            {...reveal({ opacity: 0, x: 16 }, { opacity: 1, x: 0 }, 0.08 * i)}
          >
            <span
              aria-hidden
              className="absolute -left-7 top-1.5 h-3.5 w-3.5 rotate-45 border-2"
              style={{ borderColor: accent, background: '#0b0418', boxShadow: `0 0 6px ${accent}` }}
            />
            <p
              className="text-base uppercase leading-none tracking-[0.2em]"
              style={{ color: accent }}
            >
              {formatShortDate(item.date)}
            </p>
            <p className="mt-0.5 line-clamp-2 break-words text-xl leading-tight text-white">
              {item.label}
            </p>
          </m.li>
        ))}
      </ol>
    </Panel>
  )
}
