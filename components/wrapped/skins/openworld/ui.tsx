'use client'

import { useReducedMotion, type MotionProps } from 'framer-motion'
import type { CSSProperties, JSX, ReactNode } from 'react'

import type { NumberFormat } from '@/lib/wrapped/slides'

/** Neon-tube display stack: Monoton once loaded, then a heavy system face. */
export const FONT_DISPLAY = "var(--ow-display, 'Arial Black', Impact, sans-serif)"

/** HUD stack: VT323 once loaded, then a system monospace. */
export const FONT_HUD = "var(--ow-hud, ui-monospace, 'Courier New', monospace)"

/** Numeral stack: Audiowide once loaded, then a heavy system face. */
export const FONT_NUM = "var(--ow-num, 'Arial Black', system-ui, sans-serif)"

/** Entrance props for one `m.*` element; `initial` is `false` under reduced motion. */
export type Reveal = Pick<MotionProps, 'initial' | 'animate' | 'transition'>

/**
 * Build entrance props that respect `prefers-reduced-motion`: with reduced
 * motion the element renders straight at its `to` state.
 *
 * @returns A function from a start state, end state and delay (seconds) to
 *   props to spread on an `m.*` element.
 */
export function useReveal(): (
  from: Record<string, number | string>,
  to: Record<string, number | string>,
  delay?: number
) => Reveal {
  const reduce = useReducedMotion()
  return (from, to, delay = 0) => ({
    initial: reduce ? false : from,
    animate: to,
    transition: { delay, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] },
  })
}

/** Props for {@link Panel}. */
export interface PanelProps {
  /** Neon edge colour; a CSS colour. */
  accent: string
  /** Panel contents. */
  children: ReactNode
  /** Extra classes for layout. */
  className?: string
  /** Padding classes, replacing the default `px-5 py-4`. */
  pad?: string
}

/** A dark glass HUD panel with a neon edge and clipped corners. */
export function Panel({
  accent,
  children,
  className = '',
  pad = 'px-5 py-4',
}: PanelProps): JSX.Element {
  return (
    <div
      className={`relative border bg-[#0b0418]/80 backdrop-blur-sm ${pad} ${className}`}
      style={{
        borderColor: accent,
        boxShadow: `inset 0 0 18px ${accent}33`,
        clipPath:
          'polygon(0 10px, 10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)',
      }}
    >
      {children}
    </div>
  )
}

/** Props for {@link HudHeading}. */
export interface HudHeadingProps {
  /** The heading text. */
  children: ReactNode
  /** Accent colour for the rule marks; a CSS colour. */
  accent: string
}

/** A small upper-case HUD heading with tick marks either side. */
export function HudHeading({ children, accent }: HudHeadingProps): JSX.Element {
  return (
    <h2
      className="flex items-center gap-2 text-xl uppercase leading-none tracking-[0.18em] text-white"
      style={{ fontFamily: FONT_HUD }}
    >
      <span aria-hidden className="h-[2px] w-4 shrink-0" style={{ background: accent }} />
      <span className="min-w-0 truncate">{children}</span>
      <span aria-hidden className="h-[2px] flex-1" style={{ background: `${accent}55` }} />
    </h2>
  )
}

/**
 * A `font-size` for a big number that always fits the content column: the
 * smaller of `maxRem` and the column width shared across its characters.
 *
 * @param text The formatted number, as shown.
 */
export function fittedSize(text: string, maxRem: number): CSSProperties['fontSize'] {
  const chars = Math.max(text.length, 1)
  return `min(${maxRem}rem, calc((min(100vw, 36rem) - 6rem) / ${(chars * 0.82).toFixed(2)}))`
}

/** Unit suffix after a formatted value, or nothing when the format carries its own. */
export function unitSuffix(format: NumberFormat): string {
  if (format === 'lb') return ' lb'
  if (format === 'miles') return ' mi'
  return ''
}

/** A sanitized `useId()` value, safe inside `url(#…)` references. */
export function svgId(raw: string, name: string): string {
  return `ow-${name}-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`
}
