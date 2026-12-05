'use client'

import { m, useReducedMotion } from 'framer-motion'
import type { CSSProperties, JSX, ReactNode } from 'react'

import { KEYNOTE_EASE } from './theme'

/** Props for {@link Reveal}. */
export interface RevealProps {
  /** What fades in. */
  children: ReactNode
  /** Seconds to wait after the slide appears. Defaults to 0. */
  delay?: number
  /** Seconds the reveal takes. Defaults to 1.2: slow on purpose. */
  duration?: number
  /** Starting scale; 1 for a pure fade. Defaults to 0.94. */
  scale?: number
  /** Starting vertical offset in pixels (positive is below). Defaults to 0. */
  y?: number
  /** Classes for the wrapping `div`. */
  className?: string
  /** Inline styles for the wrapping `div`. */
  style?: CSSProperties
}

/**
 * The skin's one entrance: a slow fade with a slight scale. Under
 * `prefers-reduced-motion` the content is simply there, at rest, with no
 * keyframe at all.
 */
export function Reveal({
  children,
  delay = 0,
  duration = 1.2,
  scale = 0.94,
  y = 0,
  className,
  style,
}: RevealProps): JSX.Element {
  const reduce = useReducedMotion()
  return (
    <m.div
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, scale, y }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay, duration, ease: KEYNOTE_EASE }}
    >
      {children}
    </m.div>
  )
}
