'use client'

import type { JSX } from 'react'
import { m, useReducedMotion } from 'framer-motion'

import type { DistributionSlide as DistributionSlideData } from '@/lib/wrapped/slides'

import { heatColor, shotZones } from './geometry'
import { Eyebrow } from './primitives'

/** Chart box, in SVG units. */
const W = 320
const H = 184
/** The hoop the zones wrap around. */
const HOOP: [number, number] = [160, 26]
/** Inner and outer radius of the zone ring. */
const R0 = 66
const R1 = 132

/** Indexes of the buckets that get a text label: the ends, a few between, and the highlight. */
function labeledBuckets(n: number, highlight: number | null): Set<number> {
  const step = Math.max(1, Math.ceil(n / 4))
  const out = new Set<number>([0, n - 1])
  for (let i = step; i < n - 1; i += step) out.add(i)
  if (highlight !== null) out.add(highlight)
  return out
}

/** Props for {@link CourtDistribution}. */
interface CourtDistributionProps {
  /** The distribution slide. */
  slide: DistributionSlideData
}

/**
 * A hot-zone shot chart: each bucket is a wedge of the ring around the hoop,
 * first bucket in the left corner, sweeping under the rim to the right,
 * shaded cold to hot by its share of the busiest bucket. The highlighted
 * bucket gets a gold outline and a callout. Zones heat up in turn unless
 * motion is reduced.
 */
export function CourtDistribution({ slide }: CourtDistributionProps): JSX.Element {
  const reduce = useReducedMotion()
  const n = slide.buckets.length
  const max = Math.max(...slide.buckets.map(b => b.value), 0)
  const zones = shotZones(n, HOOP[0], HOOP[1], R0, R1)
  const labeled = labeledBuckets(n, slide.highlight)
  const hot = slide.highlight === null ? null : slide.buckets[slide.highlight]

  return (
    <div>
      <Eyebrow>Shot chart</Eyebrow>
      <h2 className="mt-2 line-clamp-2 break-words text-3xl font-extrabold leading-tight">
        {slide.title}
      </h2>

      <div className="mt-5 rounded-2xl border border-amber-300/30 bg-[#2a1608]/70 p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label={slide.buckets.map(b => `${b.label}: ${b.value}`).join(', ')}
        >
          <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5">
            <line x1="4" y1="6" x2={W - 4} y2="6" />
            <rect x={HOOP[0] - 32} y="6" width="64" height="62" />
            <circle cx={HOOP[0]} cy={HOOP[1]} r="6" stroke="#f97316" strokeWidth="2" />
            <line x1={HOOP[0] - 14} y1="16" x2={HOOP[0] + 14} y2="16" />
          </g>
          {zones.map((z, i) => {
            const b = slide.buckets[i]
            const isHot = i === slide.highlight
            return (
              <m.path
                key={b.label}
                d={z.path}
                fill={heatColor(max > 0 ? b.value / max : 0)}
                stroke={isHot ? '#fde047' : 'rgba(0,0,0,0.35)'}
                strokeWidth={isHot ? 2.5 : 1}
                {...(reduce
                  ? { initial: false as const }
                  : {
                      initial: { opacity: 0 },
                      animate: { opacity: 1 },
                      transition: { delay: 0.15 + (i / n) * 0.9, duration: 0.3 },
                    })}
              />
            )
          })}
          {zones.map((z, i) =>
            labeled.has(i) ? (
              <text
                key={`label-${slide.buckets[i].label}`}
                x={z.labelAt[0]}
                y={z.labelAt[1]}
                // Grow away from the wedges, so a corner label never runs back over its own zone.
                textAnchor={
                  z.labelAt[0] < HOOP[0] - 20
                    ? 'end'
                    : z.labelAt[0] > HOOP[0] + 20
                      ? 'start'
                      : 'middle'
                }
                dominantBaseline="middle"
                className="font-mono"
                fontSize="9"
                fill={i === slide.highlight ? '#fde047' : 'rgba(255,255,255,0.6)'}
                fontWeight={i === slide.highlight ? 700 : 400}
              >
                {slide.buckets[i].label}
              </text>
            ) : null
          )}
        </svg>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400">
        <span>Cold</span>
        <span
          aria-hidden
          className="h-1.5 flex-1 rounded-full"
          style={{
            background: `linear-gradient(to right, ${heatColor(0.01)}, ${heatColor(0.5)}, ${heatColor(1)})`,
          }}
        />
        <span>Hot</span>
      </div>

      {(hot || slide.caption) && (
        <p className="mt-4 line-clamp-2 break-words text-sm text-orange-100">
          {hot && <span className="mr-1">🔥</span>}
          {slide.caption ?? (hot ? `Hot zone: ${hot.label}` : '')}
        </p>
      )}
    </div>
  )
}
