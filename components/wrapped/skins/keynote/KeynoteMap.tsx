'use client'

import { m, useReducedMotion } from 'framer-motion'
import { useId, type JSX } from 'react'

import { MAP_LIST_LIMIT, type MapSlide } from '@/lib/wrapped/slides'

import { Headline } from './parts'
import { projectPlaces } from './projection'
import { Reveal } from './Reveal'
import { KEYNOTE_ACCENT, KEYNOTE_EASE } from './theme'

/** How many of the largest dots carry their name on the map itself. */
const LABELLED = 3

/** Label size, in viewBox units (about 10px on a phone). */
const LABEL_SIZE = 30

/** A dot to name, and which side of it the name goes on. */
interface PlacedLabel {
  dot: { name: string; x: number; y: number; r: number }
  left: boolean
}

/**
 * Name up to {@link LABELLED} dots, biggest first (the order `dots` arrive
 * in), skipping any name that would land on one already placed, so two
 * nearby places don't print over each other.
 */
function placeLabels(dots: PlacedLabel['dot'][], width: number): PlacedLabel[] {
  const out: PlacedLabel[] = []
  const boxes: { x0: number; x1: number; y0: number; y1: number }[] = []
  for (const dot of dots) {
    if (out.length >= LABELLED) break
    // Roughly 0.55em a glyph: flip the label left when it would run off the right.
    const textWidth = dot.name.length * LABEL_SIZE * 0.55
    const left = dot.x + dot.r + 12 + textWidth > width
    const x0 = left ? dot.x - dot.r - 12 - textWidth : dot.x + dot.r + 12
    const box = { x0, x1: x0 + textWidth, y0: dot.y - LABEL_SIZE / 2, y1: dot.y + LABEL_SIZE / 2 }
    if (boxes.some(b => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue
    boxes.push(box)
    out.push({ dot, left })
  }
  return out
}

/** `1 night`, `4 nights`. */
function nights(n: number): string {
  return `${n} ${n === 1 ? 'night' : 'nights'}`
}

/**
 * Where the year went, as dots on black: an equirectangular projection
 * fitted to the places, each dot sized by nights spent there, on a faint
 * lattice in place of coastlines. Below it, the longest trips as text, with
 * a count of the rest. Trips the gazetteer couldn't place are listed but not
 * drawn, and with none placed the slide is the list alone.
 */
export function KeynoteMap({ slide }: { slide: MapSlide }): JSX.Element {
  const reduce = useReducedMotion()
  const latticeId = `keynote-lattice-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const map = projectPlaces(slide.places)
  const listed = [...slide.places]
    .sort((a, b) => b.nightsInYear - a.nightsInYear)
    .slice(0, MAP_LIST_LIMIT)
  const more = slide.places.length - listed.length
  const step = map ? map.width / 36 : 0

  return (
    <div className="flex w-full flex-col items-center">
      <Headline>{slide.title}</Headline>
      {map && (
        <Reveal delay={0.3} scale={0.96} duration={1.6} className="mt-6 w-full max-w-2xl sm:mt-10">
          <svg
            viewBox={`0 0 ${map.width} ${map.height}`}
            className="mx-auto block max-h-[34svh] w-full"
            role="img"
            aria-label={`Map of ${map.dots.map(d => d.name).join(', ')}`}
          >
            <defs>
              <pattern id={latticeId} width={step} height={step} patternUnits="userSpaceOnUse">
                <circle cx={step / 2} cy={step / 2} r={1.6} fill="rgb(64 64 64)" />
              </pattern>
            </defs>
            <rect width={map.width} height={map.height} fill={`url(#${latticeId})`} />
            {map.dots.map((dot, i) => (
              <m.circle
                key={dot.name}
                cx={dot.x}
                cy={dot.y}
                r={dot.r}
                fill={KEYNOTE_ACCENT}
                fillOpacity={0.85}
                stroke="black"
                strokeWidth={2}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                initial={reduce ? false : { opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8 + i * 0.08, duration: 0.9, ease: KEYNOTE_EASE }}
              />
            ))}
            {placeLabels(map.dots, map.width).map(({ dot, left }) => {
              return (
                <text
                  key={`label-${dot.name}`}
                  x={left ? dot.x - dot.r - 12 : dot.x + dot.r + 12}
                  y={dot.y + 10}
                  textAnchor={left ? 'end' : 'start'}
                  fontSize={LABEL_SIZE}
                  fill="rgb(212 212 212)"
                >
                  {dot.name}
                </text>
              )
            })}
          </svg>
        </Reveal>
      )}
      <ul className="mt-6 w-full max-w-sm space-y-1.5 sm:mt-10">
        {listed.map((p, i) => (
          <li key={`${p.place}-${p.start}`}>
            <Reveal
              delay={(map ? 1 : 0.4) + i * 0.1}
              scale={1}
              y={6}
              className="flex items-baseline gap-3 text-sm sm:text-base"
            >
              <span
                aria-hidden
                className="size-1.5 shrink-0 translate-y-[-1px] rounded-full border"
                style={{
                  borderColor: KEYNOTE_ACCENT,
                  background: p.points.length > 0 ? KEYNOTE_ACCENT : 'transparent',
                }}
              />
              <span className="min-w-0 flex-1 truncate text-neutral-100">{p.place}</span>
              <span className="shrink-0 tabular-nums text-neutral-500">
                {nights(p.nightsInYear)}
              </span>
            </Reveal>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <Reveal delay={(map ? 1 : 0.4) + listed.length * 0.1} scale={1} className="mt-3">
          <p className="text-sm text-neutral-500">+{more} more</p>
        </Reveal>
      )}
    </div>
  )
}
