'use client'

import { useId, type JSX } from 'react'

import { DISTRICTS } from './districts'
import { DistrictGlyph } from './icons'
import { districtStatus, type CityProgress, type DistrictStatus } from './progress'
import { FONT_HUD, FONT_NUM, svgId } from './ui'

/** Props for {@link CityMap}. */
export interface CityMapProps {
  /** Which districts exist and how far through them the viewer is. */
  progress: CityProgress
  /** Draw every district as untouched, for the opening menu. Default `false`. */
  atStart?: boolean
  /** Draw glyphs, names and "cleared" tags. Off for the minimap. Default `true`. */
  labels?: boolean
  /** Classes for sizing the `<svg>`. */
  className?: string
}

/** The island's outline in the map's `0 0 360 280` space. */
const LAND =
  'M36 24 338 12 348 110 348 186 344 262 160 266 120 264 98 240 64 240 50 214 26 180 36 150 22 112 34 64Z'

/** Little wave marks scattered on the water, as `[x, y]` starts. */
const WAVES: readonly (readonly [number, number])[] = [
  [6, 40],
  [4, 140],
  [8, 230],
  [40, 262],
  [70, 270],
  [200, 274],
  [300, 272],
  [342, 6],
  [100, 8],
  [220, 4],
]

/** Fill opacity for a district's block in each state. */
const FILL: Record<DistrictStatus, number> = {
  idle: 0.24,
  upcoming: 0.1,
  current: 0.5,
  cleared: 0.3,
}

/**
 * The city, drawn as an original illustrated map: an island in a teal bay,
 * a texture of city blocks, neon avenues, piers on the docks side, and one
 * glowing block per chapter that has slides. A chapter that is absent from
 * the story has no block at all, so the map only ever shows what happened.
 */
export function CityMap({
  progress,
  atStart = false,
  labels = true,
  className = '',
}: CityMapProps): JSX.Element {
  const uid = useId()
  const glow = svgId(uid, 'glow')
  const blocks = svgId(uid, 'blocks')
  const names = progress.chapters.map(c => DISTRICTS[c].name).join(', ')
  return (
    <svg viewBox="0 0 360 280" className={className} role="img" aria-label={`City map: ${names}`}>
      <defs>
        <filter id={glow} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id={blocks} width="9" height="9" patternUnits="userSpaceOnUse">
          <rect x="1" y="1" width="6" height="6" fill="#26113f" />
        </pattern>
      </defs>
      <rect width="360" height="280" fill="#042029" />
      <g stroke="#2dd4bf" strokeOpacity="0.18" fill="none" strokeWidth="1">
        {WAVES.map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}q4-3 8 0t8 0`} />
        ))}
      </g>
      <path d={LAND} fill="#140822" stroke="#2dd4bf" strokeOpacity="0.5" strokeWidth="1.5" />
      <path d={LAND} fill={`url(#${blocks})`} />
      <g stroke="#ff4fa3" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round">
        <path d="M30 106H346M44 182H346M156 22V262M243 18V186" />
      </g>
      <g stroke="#7dd3fc" strokeOpacity="0.45" strokeWidth="2">
        <path d="M78 240v20M92 240v18M112 250v14" />
      </g>
      {progress.chapters.map(chapter => {
        const d = DISTRICTS[chapter]
        const status = districtStatus(progress, chapter, atStart)
        const [cx, cy] = d.center
        const dim = status === 'upcoming'
        return (
          <g key={chapter} data-district={chapter} data-status={status}>
            <polygon
              points={d.shape}
              fill={d.color}
              fillOpacity={FILL[status]}
              stroke={d.color}
              strokeOpacity={dim ? 0.45 : 1}
              strokeWidth={status === 'current' ? 2.5 : 1.5}
              filter={status === 'current' || status === 'cleared' ? `url(#${glow})` : undefined}
            />
            {status === 'current' && (
              <circle
                cx={cx}
                cy={labels ? cy - 8 : cy}
                r={labels ? 16 : 22}
                fill="none"
                stroke="#fff"
                strokeWidth="2"
                className="motion-safe:animate-pulse"
              />
            )}
            {labels ? (
              <>
                <g
                  transform={`translate(${cx - 9} ${cy - 21}) scale(0.75)`}
                  opacity={dim ? 0.5 : 1}
                >
                  <DistrictGlyph chapter={chapter} color={d.color} strokeWidth={2} />
                </g>
                <text
                  x={cx}
                  y={cy + 10}
                  textAnchor="middle"
                  fontSize="11"
                  letterSpacing="0.5"
                  fill={dim ? '#ffffff88' : '#fff'}
                  style={{ fontFamily: FONT_NUM }}
                >
                  {d.short}
                </text>
                {status === 'cleared' && (
                  <g transform={`translate(${cx} ${cy + 22})`}>
                    <rect x="-27" y="-8" width="54" height="13" rx="2" fill={d.color} />
                    <text
                      textAnchor="middle"
                      y="2"
                      fontSize="10"
                      letterSpacing="1"
                      fill="#0b0418"
                      style={{ fontFamily: FONT_HUD }}
                    >
                      CLEARED
                    </text>
                  </g>
                )}
              </>
            ) : (
              status === 'cleared' && (
                <path
                  d={`M${cx - 9} ${cy}l6 6 12-13`}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )
            )}
          </g>
        )
      })}
    </svg>
  )
}
