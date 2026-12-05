'use client'

import { m } from 'framer-motion'
import { useId, type JSX } from 'react'

import { MAP_LIST_LIMIT, type MapSlide } from '@/lib/wrapped/slides'

import { accentOf } from './districts'
import { fitEquirectangular, waypointRadius } from './project'
import { HudHeading, Panel, svgId, useReveal } from './ui'

/** The flight-log map's box, in SVG units. */
const MAP = { w: 320, h: 180, pad: 22, grid: 20 } as const

/**
 * Trips as glowing waypoints on a stylized grid: an equirectangular
 * projection fitted to every point, dots sized by nights in the year,
 * multi-stop trips joined by a dashed route, and region- or country-level
 * matches drawn as hollow rings since they are only roughly placed. Every
 * place is plotted; the list under it shows the longest
 * {@link MAP_LIST_LIMIT} and counts the rest. A trip the gazetteer can't
 * place is listed as "off map".
 */
export function OpenWorldTripMap({ slide }: { slide: MapSlide }): JSX.Element {
  const reveal = useReveal()
  const uid = useId()
  const glow = svgId(uid, 'trip-glow')
  const accent = accentOf(slide.chapter)
  const points = slide.places.flatMap(p => p.points)
  const project = fitEquirectangular(points, MAP.w, MAP.h, MAP.pad)
  const maxNights = Math.max(0, ...slide.places.map(p => p.nightsInYear))
  const listed = [...slide.places]
    .sort((a, b) => b.nightsInYear - a.nightsInYear)
    .slice(0, MAP_LIST_LIMIT)
  const more = slide.places.length - listed.length
  return (
    <Panel accent={accent}>
      <p className="text-base tracking-[0.3em] text-white/60">FLIGHT LOG</p>
      <HudHeading accent={accent}>{slide.title}</HudHeading>
      <svg
        viewBox={`0 0 ${MAP.w} ${MAP.h}`}
        className="mt-3 block max-h-[28vh] w-full border bg-[#03161d]"
        style={{ borderColor: `${accent}66` }}
        role="img"
        aria-label={`${points.length} ${points.length === 1 ? 'place' : 'places'} plotted`}
      >
        <defs>
          <filter id={glow} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        <g stroke="#2dd4bf" strokeOpacity="0.16">
          {Array.from({ length: MAP.w / MAP.grid + 1 }, (_, i) => (
            <line key={`v${i}`} x1={i * MAP.grid} x2={i * MAP.grid} y1="0" y2={MAP.h} />
          ))}
          {Array.from({ length: MAP.h / MAP.grid + 1 }, (_, i) => (
            <line key={`h${i}`} y1={i * MAP.grid} y2={i * MAP.grid} x1="0" x2={MAP.w} />
          ))}
        </g>
        <g stroke="#ff4fa3" strokeOpacity="0.5" strokeWidth="1">
          <path d={`M${MAP.w / 2} 0V${MAP.h}M0 ${MAP.h / 2}H${MAP.w}`} strokeDasharray="2 6" />
        </g>
        {points.length === 0 && (
          <text
            x={MAP.w / 2}
            y={MAP.h / 2 + 5}
            textAnchor="middle"
            fontSize="16"
            letterSpacing="3"
            fill="#ffffff99"
          >
            NO GPS FIX
          </text>
        )}
        {slide.places.map(place => {
          if (place.points.length < 2) return null
          const route = place.points
            .map(project)
            .map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
            .join('')
          return (
            <path
              key={`route-${place.place}-${place.start}`}
              d={route}
              fill="none"
              stroke={accent}
              strokeOpacity="0.7"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          )
        })}
        {slide.places.flatMap((place, pi) =>
          place.points.map(point => {
            const { x, y } = project(point)
            const r = waypointRadius(place.nightsInYear, maxNights)
            const exact = point.kind === 'city'
            return (
              <m.g
                key={`${place.place}-${place.start}-${point.name}`}
                {...reveal({ opacity: 0 }, { opacity: 1 }, 0.1 + 0.06 * pi)}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={r * 1.6}
                  fill={accent}
                  opacity="0.55"
                  filter={`url(#${glow})`}
                />
                {exact ? (
                  <>
                    <circle cx={x} cy={y} r={r} fill={accent} />
                    <circle cx={x} cy={y} r={Math.max(r * 0.35, 1.2)} fill="#fff" />
                  </>
                ) : (
                  <circle cx={x} cy={y} r={r} fill="none" stroke={accent} strokeWidth="2" />
                )}
              </m.g>
            )
          })
        )}
      </svg>
      <ul className="mt-3 space-y-1">
        {listed.map(p => {
          const r = waypointRadius(p.nightsInYear, maxNights, 2.5, 6)
          return (
            <li
              key={`${p.place}-${p.start}`}
              className="grid grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-x-2 text-lg leading-tight"
            >
              <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" aria-hidden>
                {p.points.length > 0 ? (
                  <circle cx="7" cy="7" r={r} fill={accent} />
                ) : (
                  <circle
                    cx="7"
                    cy="7"
                    r="5"
                    fill="none"
                    stroke="#ffffff80"
                    strokeDasharray="2 2"
                  />
                )}
              </svg>
              <span className="truncate text-white">
                {p.place}
                {p.points.length === 0 && <span className="text-white/50"> · off map</span>}
              </span>
              <span className="tabular-nums text-white/70">
                {p.nightsInYear} {p.nightsInYear === 1 ? 'night' : 'nights'}
              </span>
            </li>
          )
        })}
      </ul>
      {more > 0 && <p className="mt-1 text-lg text-white/60">+{more} more</p>}
    </Panel>
  )
}
