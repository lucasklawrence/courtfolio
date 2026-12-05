'use client'

import { useReducedMotion } from 'framer-motion'
import { useEffect, useState, type JSX } from 'react'

import {
  ActivityRings,
  type RingProgress,
} from '@/components/training-facility/weight-room/ActivityRings'
import type { BigNumberSlide } from '@/lib/wrapped/slides'

import { ringColor } from './theme'

/** Milliseconds after the slide appears that its ring starts to fill. */
const FILL_DELAY_MS = 550

/** Props for {@link FitnessRings}. */
export interface FitnessRingsProps {
  /** The fitness chapter's big-number slides; one ring each, the first outermost. */
  numbers: readonly BigNumberSlide[]
  /**
   * The number being shown. Rings before it are full and its own ring fills
   * as the slide settles; rings after it are open tracks. `null` draws every
   * ring as an open track, for the chapter's title card.
   */
  currentId: string | null
  /** Classes for the wrapper, which sets the drawn size (the rings fill its width). */
  className?: string
}

/**
 * The Weight Room's concentric rings, recast for Wrapped: each fitness
 * number is a ring, and paging through the chapter fills them one by one.
 * The rings are decoration beside a number that is already written out, so
 * they are hidden from assistive technology.
 *
 * Under `prefers-reduced-motion` the current ring is drawn full from the
 * start instead of sweeping round.
 */
export function FitnessRings({
  numbers,
  currentId,
  className,
}: FitnessRingsProps): JSX.Element | null {
  const reduce = useReducedMotion()
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (reduce || currentId === null) return
    const timer = setTimeout(() => setArmed(true), FILL_DELAY_MS)
    return () => clearTimeout(timer)
  }, [reduce, currentId])

  if (numbers.length === 0) return null
  const position = currentId === null ? -1 : numbers.findIndex(n => n.id === currentId)
  const rings: RingProgress[] = numbers.map((n, i) => {
    const full = i < position || (i === position && (armed || reduce === true))
    return {
      goal: {
        exercise: n.id,
        display_name: n.label,
        daily_target: 1,
        color: ringColor(i, numbers.length),
      },
      totalReps: full ? 1 : 0,
    }
  })

  return (
    <div className={className} aria-hidden data-testid="keynote-fitness-rings">
      <ActivityRings rings={rings} showReadout={false} className="w-full" />
    </div>
  )
}
