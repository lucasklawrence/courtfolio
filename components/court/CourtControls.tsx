'use client'

import { useRef, useState, type PointerEvent } from 'react'
import { DIRECTIONS, type Direction } from './movement'
import type { useCourtGame } from './useCourtGame'
import styles from './Court.module.css'

const directions: [Direction, string, string][] = [
  ['arrowup', 'up', '↑'],
  ['arrowleft', 'left', '←'],
  ['arrowdown', 'down', '↓'],
  ['arrowright', 'right', '→'],
]

/** A thumb pad can be held, slid between directions, or activated one tap at a time. */
export function CourtPad({ game }: { game: ReturnType<typeof useCourtGame> }) {
  const pointer = useRef<number | null>(null)
  const [active, setActive] = useState<Direction | null>(null)
  function release(e: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    game.commands.current?.release('pad', e.type === 'pointerup')
    setActive(null)
  }
  function press(dir: Direction) {
    game.commands.current?.release('pad', false)
    game.commands.current?.hold('pad', dir)
    setActive(dir)
  }
  function slide(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== pointer.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    if (Math.hypot(x, y) < 12) {
      game.commands.current?.release('pad', false)
      setActive(null)
      return
    }
    const next =
      Math.abs(x) > Math.abs(y)
        ? x < 0
          ? 'arrowleft'
          : 'arrowright'
        : y < 0
          ? 'arrowup'
          : 'arrowdown'
    if (next !== active) press(next)
  }
  return (
    <div
      className={styles.pad}
      role="group"
      aria-label="Direction pad"
      onPointerMove={slide}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      {directions.map(([direction, name, arrow]) => (
        <button
          key={name}
          type="button"
          data-direction={name}
          aria-label={'Move ' + name}
          data-held={active === direction}
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0 || pointer.current !== null) return
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
            pointer.current = e.pointerId
            press(direction)
          }}
          onClick={e => {
            // Keyboard and assistive clicks don't produce a held pointer.
            if (e.detail !== 0) return
            const court = game.floor.current
            if (!court) return
            const vector = DIRECTIONS[direction]
            game.commands.current?.walkTo({
              x: game.position.current.x + (vector.x * 48) / court.clientWidth,
              y: game.position.current.y + (vector.y * 48) / court.clientHeight,
            })
          }}
        >
          {arrow}
        </button>
      ))}
    </div>
  )
}
