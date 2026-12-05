'use client'

import { m } from 'framer-motion'
import type { JSX } from 'react'

import { formatShortDate, formatValue } from '@/lib/wrapped/format'
import type { BigNumberSlide, RankingSlide, StreakSlide } from '@/lib/wrapped/slides'

import { accentOf, neonGlow } from './districts'
import { FONT_HUD, FONT_NUM, HudHeading, Panel, fittedSize, useReveal } from './ui'

/** Most combo chips a streak lights before it says "+N". */
export const STREAK_CHIPS = 28

/**
 * A headline number as an original "stat unlocked" banner: a tag, the value
 * across a slanted sunset band, then what it counts.
 */
export function OpenWorldBigNumber({ slide }: { slide: BigNumberSlide }): JSX.Element {
  const reveal = useReveal()
  const accent = accentOf(slide.chapter)
  const text = formatValue(slide.value, slide.format, slide.format === 'lb')
  return (
    <div className="text-center">
      <m.p
        {...reveal({ opacity: 0, y: -10 }, { opacity: 1, y: 0 })}
        className="inline-block px-3 py-0.5 text-lg uppercase tracking-[0.3em] text-[#0b0418]"
        style={{ background: accent, fontFamily: FONT_HUD }}
      >
        Stat unlocked
      </m.p>
      <div className="relative -mx-5 mt-5 py-6">
        <div aria-hidden className="absolute inset-0 -skew-y-3">
          <m.div
            className="h-full w-full border-y-2 border-white/70"
            style={{
              background:
                'linear-gradient(90deg, transparent, #ff2e88dd 14%, #ff7a3cdd 86%, transparent)',
            }}
            {...reveal({ scaleX: 0 }, { scaleX: 1 }, 0.05)}
          />
        </div>
        <m.p
          {...reveal({ opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1 }, 0.2)}
          className="relative whitespace-nowrap leading-none tabular-nums text-white"
          style={{
            fontFamily: FONT_NUM,
            fontSize: fittedSize(text, 5.5),
            textShadow: `0 3px 0 #3b0764, ${neonGlow(accent)}`,
          }}
        >
          {text}
        </m.p>
      </div>
      <m.p
        {...reveal({ opacity: 0, y: 12 }, { opacity: 1, y: 0 }, 0.35)}
        className="mt-5 break-words text-[1.9rem] uppercase leading-tight tracking-wide text-white"
        style={{ textShadow: `0 2px 0 #0b0418, ${neonGlow(accent, 0.5)}` }}
      >
        {slide.label}
      </m.p>
      {slide.caption && (
        <p
          className="mt-2 break-words text-xl leading-snug text-white/85"
          style={{ textShadow: '0 1px 0 #000, 0 0 8px #0b0418' }}
        >
          {slide.caption}
        </p>
      )}
    </div>
  )
}

/** A top-N list as a neon leaderboard: rank, name, a bar for its share of the leader, value. */
export function OpenWorldLeaderboard({ slide }: { slide: RankingSlide }): JSX.Element {
  const reveal = useReveal()
  const accent = accentOf(slide.chapter)
  const max = Math.max(1, ...slide.items.map(i => i.value))
  return (
    <Panel accent={accent}>
      <p className="text-base tracking-[0.3em] text-white/60">LEADERBOARD</p>
      <HudHeading accent={accent}>{slide.title}</HudHeading>
      <ol className="mt-4 space-y-3">
        {slide.items.map((item, i) => (
          <m.li
            key={item.label}
            {...reveal({ opacity: 0, x: -24 }, { opacity: 1, x: 0 }, 0.08 * i)}
            className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3"
          >
            <span
              className="text-2xl leading-none"
              style={{
                fontFamily: FONT_NUM,
                color: i === 0 ? '#facc15' : accent,
                textShadow: i === 0 ? neonGlow('#facc15', 0.6) : undefined,
              }}
            >
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xl leading-tight text-white">{item.label}</span>
              <span className="mt-1 block h-1.5 bg-white/10">
                <span
                  className="block h-full"
                  style={{
                    width: `${(Math.max(item.value, 0) / max) * 100}%`,
                    background: `linear-gradient(90deg, ${accent}, #ff4fa3)`,
                  }}
                />
              </span>
            </span>
            <span className="text-lg tabular-nums text-white/90" style={{ fontFamily: FONT_NUM }}>
              {formatValue(item.value, slide.format)}
            </span>
          </m.li>
        ))}
      </ol>
      <p className="mt-3 text-base uppercase tracking-wider text-white/55">{slide.unit}</p>
    </Panel>
  )
}

/** The longest run of days as a combo counter, with one lit chip per day. */
export function OpenWorldStreak({ slide }: { slide: StreakSlide }): JSX.Element {
  const reveal = useReveal()
  const accent = accentOf(slide.chapter)
  const lit = Math.min(slide.days, STREAK_CHIPS)
  const extra = slide.days - lit
  const text = String(slide.days)
  return (
    <Panel accent={accent} className="text-center">
      <p className="text-lg tracking-[0.35em] text-white/70">HOT STREAK</p>
      <m.p
        {...reveal({ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1 })}
        className="mt-2 leading-none tabular-nums text-white"
        style={{
          fontFamily: FONT_NUM,
          fontSize: fittedSize(`${text}x`, 6),
          textShadow: neonGlow(accent, 1.3),
        }}
      >
        {text}
        <span className="text-[0.45em]" style={{ color: accent }}>
          ×
        </span>
      </m.p>
      <p className="mt-3 text-2xl uppercase leading-tight tracking-wide text-white">
        days in a row with {slide.label}
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-1.5" aria-hidden>
        {Array.from({ length: lit }, (_, i) => (
          <m.span
            key={i}
            {...reveal({ opacity: 0 }, { opacity: 1 }, 0.15 + i * 0.025)}
            className="h-3 w-3 -skew-x-[15deg]"
            style={{ background: accent, boxShadow: `0 0 6px ${accent}` }}
          />
        ))}
        {extra > 0 && <span className="text-base leading-3 text-white/80">+{extra}</span>}
      </div>
      <p className="mt-4 text-xl text-white/70">
        {formatShortDate(slide.start)} – {formatShortDate(slide.end)}
      </p>
    </Panel>
  )
}
