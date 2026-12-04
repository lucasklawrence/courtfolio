'use client'

import { useId, type JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatShortDate, formatValue } from '@/lib/wrapped/format'
import type { SeriesSlide as SeriesSlideData } from '@/lib/wrapped/slides'

import { Eyebrow } from './primitives'

/** Chart box, in SVG units. */
const W = 320
const H = 170
/** Plot margins: room for value labels on the left and dates below. */
const M = { left: 34, right: 10, top: 14, bottom: 22 }

const dayMs = (date: string) => Date.parse(`${date}T00:00:00Z`)

/** Props for {@link CourtSeries}. */
interface CourtSeriesProps {
  /** The series slide. */
  slide: SeriesSlideData
}

/**
 * A game-flow chart: the value over the year as an orange line over a
 * fading fill on a dark board with gridlines, the low point marked in gold,
 * and a three-cell scoreboard under it (start, finish, change). The line
 * draws itself unless motion is reduced.
 */
export function CourtSeries({ slide }: CourtSeriesProps): JSX.Element {
  const reduce = useReducedMotion()
  const gradientId = useId()
  const pts = slide.points
  const values = pts.map(p => p.value)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const padV = (hi - lo || 1) * 0.12
  const [vMin, vMax] = [lo - padV, hi + padV]
  const t0 = dayMs(pts[0].date)
  const t1 = dayMs(pts[pts.length - 1].date)
  const x = (date: string) =>
    M.left + ((dayMs(date) - t0) / (t1 - t0 || 1)) * (W - M.left - M.right)
  const y = (v: number) => M.top + (1 - (v - vMin) / (vMax - vMin)) * (H - M.top - M.bottom)
  const line = pts
    .map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`)
    .join(' ')
  const area = `${line} L${x(pts[pts.length - 1].date).toFixed(1)} ${H - M.bottom} L${M.left} ${H - M.bottom} Z`
  const low = pts.reduce((a, b) => (b.value < a.value ? b : a))
  const first = pts[0]
  const last = pts[pts.length - 1]
  const grid = [0, 1, 2].map(k => vMin + ((k + 0.5) / 3) * (vMax - vMin))

  const cells = [
    { label: 'Start', value: formatValue(first.value, slide.format) },
    { label: 'Finish', value: formatValue(last.value, slide.format) },
    { label: 'Change', value: formatValue(last.value - first.value, slide.format, true) },
  ]

  return (
    <div>
      <Eyebrow>Game flow</Eyebrow>
      <h2 className="mt-2 line-clamp-2 break-words text-3xl font-extrabold leading-tight">
        {slide.title}
      </h2>

      <div className="mt-4 rounded-2xl border border-amber-300/30 bg-black/70 p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label={`${slide.title}: ${cells[0].value} to ${cells[1].value}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </linearGradient>
          </defs>
          {grid.map(v => (
            <g key={v}>
              <line
                x1={M.left}
                x2={W - M.right}
                y1={y(v)}
                y2={y(v)}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="3 3"
              />
              <text
                x={M.left - 5}
                y={y(v)}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize="8"
                className="font-mono"
                fill="rgba(255,255,255,0.45)"
              >
                {formatValue(v, slide.format)}
              </text>
            </g>
          ))}
          <text
            x={M.left}
            y={H - 6}
            fontSize="8"
            className="font-mono"
            fill="rgba(255,255,255,0.5)"
          >
            {formatShortDate(first.date)}
          </text>
          <text
            x={W - M.right}
            y={H - 6}
            textAnchor="end"
            fontSize="8"
            className="font-mono"
            fill="rgba(255,255,255,0.5)"
          >
            {formatShortDate(last.date)}
          </text>

          <m.path
            d={area}
            fill={`url(#${gradientId})`}
            {...(reduce
              ? { initial: false as const }
              : {
                  initial: { opacity: 0 },
                  animate: { opacity: 1 },
                  transition: { delay: 1.2, duration: 0.6 },
                })}
          />
          <m.path
            d={line}
            fill="none"
            stroke="#fb923c"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            {...(reduce
              ? { initial: false as const }
              : {
                  initial: { pathLength: 0 },
                  animate: { pathLength: 1 },
                  transition: { delay: 0.2, duration: 1.4, ease: 'easeInOut' },
                })}
          />
          <circle cx={x(low.date)} cy={y(low.value)} r="4.5" fill="#fde047" stroke="#000" />
          <text
            x={x(low.date)}
            y={y(low.value) + 14}
            textAnchor={
              x(low.date) > W - 40 ? 'end' : x(low.date) < M.left + 20 ? 'start' : 'middle'
            }
            fontSize="8"
            fontWeight={700}
            className="font-mono"
            fill="#fde047"
          >
            LOW
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-amber-300/40 bg-amber-300/20">
        {cells.map(c => (
          <div key={c.label} className="flex flex-col items-center gap-1 bg-neutral-950 px-2 py-3">
            <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-amber-300/70">
              {c.label}
            </span>
            <span className="truncate font-mono text-lg font-bold tabular-nums text-amber-300">
              {c.value}
            </span>
          </div>
        ))}
      </div>
      {slide.caption && (
        <p className="mt-3 line-clamp-2 break-words text-center font-mono text-xs text-orange-200/80">
          {slide.caption}
        </p>
      )}
    </div>
  )
}
