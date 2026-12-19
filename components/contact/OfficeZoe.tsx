'use client'

import { useEffect, useRef, useState } from 'react'
import { ZoeSprite, type ZoePose } from '@/components/court/ZoeSprite'
import styles from './Office.module.css'

// Paw positions on the furniture sheet, expressed in source pixels.
const spots = {
  window: [62, 66],
  lamp: [155, 40],
  desk: [192, 40],
  coffee: [226, 40],
  trophy: [322, 66],
} as const

type Step = {
  to: keyof typeof spots
  action: Exclude<ZoePose, 'pet'> | 'jump'
  facing: 'left' | 'right'
  ms: number
}

const route: Step[] = [
  { to: 'window', action: 'sit', facing: 'right', ms: 3300 },
  { to: 'window', action: 'stretch', facing: 'right', ms: 950 },
  { to: 'lamp', action: 'jump', facing: 'right', ms: 670 },
  { to: 'desk', action: 'run', facing: 'right', ms: 440 },
  { to: 'desk', action: 'sit', facing: 'right', ms: 3400 },
  { to: 'coffee', action: 'run', facing: 'right', ms: 400 },
  { to: 'trophy', action: 'jump', facing: 'right', ms: 670 },
  { to: 'trophy', action: 'sit', facing: 'left', ms: 3100 },
  { to: 'trophy', action: 'sleep', facing: 'left', ms: 4800 },
  { to: 'trophy', action: 'stretch', facing: 'left', ms: 1000 },
  { to: 'coffee', action: 'jump', facing: 'left', ms: 670 },
  { to: 'lamp', action: 'run', facing: 'left', ms: 800 },
  { to: 'window', action: 'jump', facing: 'left', ms: 670 },
]

function anchor(x: number, y: number) {
  return { left: (x / 384) * 100 + '%', top: y + '%' }
}

// Sample a parabola at sprite cadence. Percentage keyframes keep the paws
// on their landing surfaces even when a phone rotates halfway through a jump.
function frames(from: Step, next: Step) {
  const [x, y] = spots[from.to]
  const [u, v] = spots[next.to]
  if (from.to === next.to) return [anchor(x, y), anchor(x, y)]
  const count = Math.round(next.ms * 0.018)
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const lift = next.action === 'jump' ? 4 * 24 * t * (1 - t) : 0
    return { ...anchor(x + (u - x) * t, y + (v - y) * t - lift), easing: 'step-end' }
  })
}

/** A single focusable companion walks the office loop without remounting at each stop. */
export function OfficeZoe({
  paused,
  reduced,
}: {
  /** Suspend the current step while the visitor pauses the room or reads the report. */
  paused: boolean
  /** Seat Zoë on the window chair when the OS requests less motion. */
  reduced: boolean
}) {
  const button = useRef<HTMLButtonElement>(null)
  const animation = useRef<Animation | null>(null)
  const [index, setIndex] = useState(0)
  const [petted, setPetted] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const step = reduced ? 0 : index
  const current = route[step]
  const previous = route[(step + route.length - 1) % route.length]
  const [startX, startY] = spots[previous.to]
  const pose = current.action === 'jump' ? 'run' : current.action
  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    const node = button.current
    if (!node || reduced) return
    const movement = node.animate(frames(previous, current), {
      duration: current.ms,
      fill: 'forwards',
    })
    animation.current = movement
    movement.onfinish = () => setIndex(i => (i + 1) % route.length)
    return () => {
      movement.onfinish = null
      movement.cancel()
      animation.current = null
    }
  }, [previous, current, reduced])

  useEffect(() => {
    if (paused || petted) animation.current?.pause()
    else animation.current?.play()
  }, [paused, petted, step, reduced])

  function pet() {
    clearTimeout(timer.current)
    setPetted(true)
    timer.current = setTimeout(() => setPetted(false), 1200)
  }

  return (
    <button
      ref={button}
      className={styles.zoe}
      type="button"
      aria-label="Pet Zoë"
      data-spot={current.to}
      data-action={current.action}
      style={anchor(startX, startY)}
      onClick={pet}
    >
      <ZoeSprite pose={petted ? 'pet' : pose} facing={current.facing} paused={paused || reduced} />
    </button>
  )
}
