'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type JSX,
  type ReactNode,
} from 'react'
import { animate, useReducedMotion } from 'framer-motion'

import { formatValue } from '@/lib/wrapped/format'
import type { NumberFormat, Slide } from '@/lib/wrapped/slides'

const StoryContext = createContext<readonly Slide[]>([])

/** Props for {@link StoryProvider}. */
interface StoryProviderProps {
  /** The whole story, from the frame. */
  slides: readonly Slide[]
  /** The slide content that may read it. */
  children: ReactNode
}

/**
 * Hands the whole story to slide components. `renderSlide` only sees one
 * slide, but a chapter's trading card and the outro's season set need the
 * rest, so the frame provides it here.
 */
export function StoryProvider({ slides, children }: StoryProviderProps): JSX.Element {
  return <StoryContext.Provider value={slides}>{children}</StoryContext.Provider>
}

/** The whole story, as provided by the frame; empty outside one. */
export function useStory(): readonly Slide[] {
  return useContext(StoryContext)
}

/** Props for {@link CountUp}. */
export interface CountUpProps {
  /** The number to land on. */
  value: number
  /** How to write it, so every frame of the count reads like the final value. */
  format: NumberFormat
  /** Prefix `+` on a positive value (a change). */
  signed?: boolean
  /** Seconds before counting starts. */
  delay?: number
  /** Seconds the count takes. */
  duration?: number
}

/**
 * A number that counts up from zero, scoreboard style. The final value is
 * always in the accessibility tree; the moving digits are hidden from it and
 * sit over an invisible copy of the final string, so the width never jumps.
 * With reduced motion it shows the final value straight away.
 */
export function CountUp({
  value,
  format,
  signed = false,
  delay = 0.25,
  duration = 1.4,
}: CountUpProps): JSX.Element {
  const reduce = useReducedMotion()
  const final = formatValue(value, format, signed)
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (reduce) return
    const controls = animate(0, value, {
      delay,
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: setCurrent,
    })
    return () => controls.stop()
  }, [value, delay, duration, reduce])

  // Near zero, Intl writes tiny negatives as "-0"; show a clean 0 instead.
  const shown = reduce
    ? final
    : current === value
      ? final
      : formatValue(Math.abs(current) < 0.05 ? 0 : current, format, signed)

  return (
    <span className="relative inline-block">
      <span className="sr-only">{final}</span>
      <span aria-hidden className="relative inline-block">
        <span className="invisible">{final}</span>
        <span className="absolute inset-0 text-center">{shown}</span>
      </span>
    </span>
  )
}

/** Props for {@link Jumbotron}. */
interface JumbotronProps {
  /** What the board shows. */
  children: ReactNode
  /** Extra classes on the outer housing. */
  className?: string
}

/** LED dot-matrix texture for the board face. */
const LED_FACE: CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(252, 211, 77, 0.09) 1px, transparent 1.2px)',
  backgroundSize: '6px 6px',
}

/**
 * The arena's center-hung board: a black housing with a gold rim, bolts in
 * the corners and an LED dot-matrix face.
 */
export function Jumbotron({ children, className = '' }: JumbotronProps): JSX.Element {
  return (
    <div
      className={`relative rounded-2xl border border-amber-300/40 bg-black/90 p-1.5 shadow-[0_18px_48px_-20px_rgba(249,115,22,0.55)] ${className}`}
    >
      {(['left-2 top-2', 'right-2 top-2', 'bottom-2 left-2', 'bottom-2 right-2'] as const).map(
        pos => (
          <span
            key={pos}
            aria-hidden
            className={`absolute ${pos} h-1 w-1 rounded-full bg-amber-300/40`}
          />
        )
      )}
      <div className="rounded-xl bg-neutral-950 px-4 py-5" style={LED_FACE}>
        {children}
      </div>
    </div>
  )
}

/** Props for {@link Eyebrow}. */
interface EyebrowProps {
  /** The eyebrow text; shown uppercase. */
  children: ReactNode
  /** Extra classes. */
  className?: string
}

/** Small mono uppercase line above a heading, in soft orange. */
export function Eyebrow({ children, className = '' }: EyebrowProps): JSX.Element {
  return (
    <p
      className={`font-mono text-[10px] uppercase tracking-[0.3em] text-orange-300/90 ${className}`}
    >
      {children}
    </p>
  )
}

/** Glow behind scoreboard digits. */
export const DIGIT_GLOW: CSSProperties = { textShadow: '0 0 18px rgba(251, 191, 36, 0.45)' }

/** Props for {@link HalfCourtLines}. */
interface HalfCourtLinesProps {
  /** Classes on the `<svg>`; set size, color (lines use `currentColor`) and opacity. */
  className?: string
}

/**
 * A half court in line art: baseline, paint, free-throw circle, restricted
 * arc, three-point line and the half of the center circle at the timeline.
 * The hoop sits at the top. Original drawing; strokes use `currentColor`.
 */
export function HalfCourtLines({ className = '' }: HalfCourtLinesProps): JSX.Element {
  return (
    <svg
      viewBox="0 0 500 470"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      aria-hidden
    >
      <rect x="2" y="2" width="496" height="466" />
      <rect x="170" y="2" width="160" height="190" />
      <circle cx="250" cy="192" r="60" />
      <path d="M210 52 a40 40 0 0 0 80 0" />
      <circle cx="250" cy="52" r="8" />
      <line x1="220" y1="40" x2="280" y2="40" />
      <path d="M30 2 V140 A238 238 0 0 0 470 140 V2" />
      <path d="M190 468 a60 60 0 0 1 120 0" />
    </svg>
  )
}
