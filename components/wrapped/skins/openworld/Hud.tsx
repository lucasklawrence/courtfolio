'use client'

import type { JSX } from 'react'

import { CITY_ACCENT, DISTRICTS } from './districts'
import { CityMap } from './CityMap'
import type { CityProgress } from './progress'
import { FONT_HUD } from './ui'

/**
 * A title for how much of the city is cleared, from a fresh arrival to
 * having run every district.
 *
 * @param share Cleared districts over all districts, 0 to 1.
 */
export function repTitle(share: number): string {
  if (share >= 1) return 'City legend'
  if (share >= 0.66) return 'Big shot'
  if (share >= 0.33) return 'Regular'
  if (share > 0) return 'Local'
  return 'New in town'
}

/** Props for {@link Hud}. */
export interface HudProps {
  /** The city's state at the current slide. */
  progress: CityProgress
  /** Show the corner minimap; off where the slide is already a full map. */
  showMinimap: boolean
}

/**
 * The bottom HUD: a minimap in the left corner with the current district
 * lit, and a "rep" meter in the right corner with one segment per district
 * that fills as each is cleared. Kept to the bottom so the pager's progress
 * bar owns the top of the screen.
 */
export function Hud({ progress, showMinimap }: HudProps): JSX.Element {
  const total = progress.chapters.length
  const done = progress.cleared.length
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-3 md:p-5"
      style={{ fontFamily: FONT_HUD }}
      aria-hidden
    >
      {showMinimap ? (
        <div
          className="w-[104px] shrink-0 overflow-hidden rounded-full border-2 bg-[#042029] md:w-[148px]"
          style={{ borderColor: CITY_ACCENT, boxShadow: `0 0 10px ${CITY_ACCENT}88` }}
          data-testid="ow-minimap"
        >
          <CityMap progress={progress} labels={false} className="block aspect-square w-full" />
        </div>
      ) : (
        <span />
      )}
      <div
        className="w-[156px] rounded-sm border border-white/30 bg-[#0b0418]/80 px-2.5 py-1.5 text-white md:w-[200px]"
        data-testid="ow-rep"
      >
        <div className="flex items-baseline justify-between text-base leading-none">
          <span className="tracking-[0.25em]" style={{ color: CITY_ACCENT }}>
            REP
          </span>
          <span className="tabular-nums">
            {done}/{total}
          </span>
        </div>
        <div className="mt-1.5 flex gap-[3px]">
          {progress.chapters.map(chapter => {
            const isDone = progress.cleared.includes(chapter)
            const isCurrent = progress.current === chapter
            const color = DISTRICTS[chapter].color
            return (
              <span
                key={chapter}
                className="h-2.5 flex-1 -skew-x-[20deg] motion-safe:transition-colors motion-safe:duration-500"
                style={{
                  background: isDone
                    ? `linear-gradient(90deg, #ff4fa3, ${color})`
                    : isCurrent
                      ? `repeating-linear-gradient(90deg, ${color} 0 2px, transparent 2px 4px)`
                      : 'rgba(255,255,255,0.14)',
                  boxShadow: isDone ? `0 0 6px ${color}` : undefined,
                }}
              />
            )
          })}
        </div>
        <p className="mt-1 truncate text-sm uppercase leading-none tracking-wider text-white/75">
          {repTitle(total ? done / total : 0)}
        </p>
      </div>
    </div>
  )
}
