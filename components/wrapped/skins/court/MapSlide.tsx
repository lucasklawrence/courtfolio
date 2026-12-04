'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import { formatShortDate } from '@/lib/wrapped/format'
import type { GeoPoint } from '@/lib/wrapped/geo'
import { MAP_LIST_LIMIT, type MapSlide as MapSlideData } from '@/lib/wrapped/slides'

import { dotRadius, fitProjection } from './geometry'
import { Eyebrow } from './primitives'

/** Map box, in SVG units. */
const W = 320
const H = 200
/** How many of the biggest dots get a name printed beside them. */
const LABEL_LIMIT = 5

/** Keep a label inside the map: start-aligned near the left edge, end-aligned near the right. */
function labelAnchor(x: number): 'start' | 'middle' | 'end' {
  return x < 60 ? 'start' : x > W - 60 ? 'end' : 'middle'
}

/** One dot on the map: a gazetteer point and every night spent there. */
interface Stop {
  point: GeoPoint
  nights: number
}

/** Merge repeat visits to the same gazetteer point, adding up nights in the year. */
function stopsOf(slide: MapSlideData): Stop[] {
  const byName = new Map<string, Stop>()
  for (const place of slide.places) {
    for (const point of place.points) {
      const stop = byName.get(point.name)
      if (stop) stop.nights += place.nightsInYear
      else byName.set(point.name, { point, nights: place.nightsInYear })
    }
  }
  return [...byName.values()]
}

/** Props for {@link CourtMap}. */
interface CourtMapProps {
  /** The map slide. */
  slide: MapSlideData
}

/**
 * Away games: every trip plotted on an arena floor (court lines under an
 * equirectangular projection fitted to the year's points), dot size by
 * nights away, joined by a dashed pass trail in date order. Below, the
 * road schedule lists the longest trips; a trip the gazetteer couldn't place
 * is listed with a hollow marker instead of a dot. The trail draws itself
 * unless motion is reduced.
 */
export function CourtMap({ slide }: CourtMapProps): JSX.Element {
  const reduce = useReducedMotion()
  const stops = stopsOf(slide)
  const project = fitProjection(
    stops.map(s => s.point),
    W,
    H,
    30
  )
  const trail = [...slide.places]
    .sort((a, b) => a.start.localeCompare(b.start))
    .flatMap(p => p.points.slice(0, 1))
    .map(p => project(p))
  // Label the biggest stops first, skipping any label that would land on one
  // already placed, so nearby places (two cities a state apart) stay legible.
  const labeled = new Set<string>()
  const placed: { x0: number; x1: number; y0: number; y1: number }[] = []
  for (const s of [...stops].sort((a, b) => b.nights - a.nights)) {
    if (labeled.size >= LABEL_LIMIT) break
    const [x, y] = project(s.point)
    const width = s.point.name.length * 5.4
    const anchor = labelAnchor(x)
    const x0 = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2
    const top = y - dotRadius(s.nights) - 13
    const box = { x0, x1: x0 + width, y0: top, y1: top + 11 }
    if (placed.some(p => box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0)) {
      continue
    }
    placed.push(box)
    labeled.add(s.point.name)
  }
  const listed = [...slide.places]
    .sort((a, b) => b.nightsInYear - a.nightsInYear)
    .slice(0, MAP_LIST_LIMIT)
  const more = slide.places.length - listed.length

  return (
    <div>
      <Eyebrow>Away games</Eyebrow>
      <h2 className="mt-2 line-clamp-2 break-words text-3xl font-extrabold leading-tight">
        {slide.title}
      </h2>

      <div className="mt-4 rounded-2xl border border-amber-300/30 bg-[#2a1608]/80 p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label={`${stops.length} ${stops.length === 1 ? 'place' : 'places'} plotted`}
        >
          <g fill="none" stroke="rgba(253,224,71,0.16)" strokeWidth="1.5">
            <rect x="6" y="6" width={W - 12} height={H - 12} rx="6" />
            <line x1={W / 2} y1="6" x2={W / 2} y2={H - 6} />
            <circle cx={W / 2} cy={H / 2} r="26" />
            <rect x="6" y={H / 2 - 30} width="52" height="60" />
            <rect x={W - 58} y={H / 2 - 30} width="52" height="60" />
            <path d={`M6 ${H / 2 - 74} A84 84 0 0 1 6 ${H / 2 + 74}`} />
            <path d={`M${W - 6} ${H / 2 - 74} A84 84 0 0 0 ${W - 6} ${H / 2 + 74}`} />
          </g>

          {trail.length > 1 && (
            <m.polyline
              points={trail.map(([x, y]) => `${x},${y}`).join(' ')}
              fill="none"
              stroke="#fdba74"
              strokeOpacity="0.55"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              {...(reduce
                ? { initial: false as const }
                : {
                    initial: { pathLength: 0 },
                    animate: { pathLength: 1 },
                    transition: { delay: 0.3, duration: 1.4, ease: 'easeInOut' },
                  })}
            />
          )}

          {stops.map((s, i) => {
            const [x, y] = project(s.point)
            const r = dotRadius(s.nights)
            const precise = s.point.kind === 'city'
            return (
              <m.g
                key={s.point.name}
                {...(reduce
                  ? { initial: false as const }
                  : {
                      initial: { opacity: 0, scale: 0 },
                      animate: { opacity: 1, scale: 1 },
                      transition: {
                        type: 'spring',
                        stiffness: 200,
                        damping: 14,
                        delay: 0.2 + i * 0.08,
                      },
                    })}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={r}
                  fill="#f97316"
                  fillOpacity={precise ? 0.85 : 0.35}
                  stroke="#fde047"
                  strokeWidth="1.5"
                  strokeDasharray={precise ? undefined : '3 2'}
                />
                {labeled.has(s.point.name) && (
                  <text
                    x={x}
                    y={y - r - 4}
                    textAnchor={labelAnchor(x)}
                    fontSize="9"
                    fontWeight={600}
                    fill="rgba(255,255,255,0.85)"
                  >
                    {s.point.name}
                  </text>
                )}
              </m.g>
            )
          })}

          {stops.length === 0 && (
            <text
              x={W / 2}
              y={H / 2 + 50}
              textAnchor="middle"
              fontSize="10"
              className="font-mono"
              fill="rgba(255,255,255,0.5)"
            >
              OFF THE MAP
            </text>
          )}
        </svg>
      </div>

      <Eyebrow className="mt-4">Road schedule</Eyebrow>
      <ul className="mt-2 divide-y divide-white/5 font-mono text-xs">
        {listed.map(p => (
          <li key={`${p.place}-${p.start}`} className="flex items-center gap-2 py-1.5">
            <span
              aria-hidden
              className={`h-2 w-2 shrink-0 rounded-full ${p.points.length > 0 ? 'bg-orange-500' : 'border border-neutral-500'}`}
            />
            <span className="w-14 shrink-0 text-neutral-500">{formatShortDate(p.start)}</span>
            <span className="min-w-0 flex-1 truncate font-sans text-sm text-neutral-100">
              {p.place}
            </span>
            <span className="shrink-0 tabular-nums text-amber-200">
              {p.nightsInYear}
              {p.nightsInYear === 1 ? ' night' : ' nights'}
            </span>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
          +{more} more on the road
        </p>
      )}
    </div>
  )
}
