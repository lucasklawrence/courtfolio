'use client'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { LucasSprite, type LucasPose } from './LucasSprite'
import { RoomCompanion } from './RoomCompanion'
import { useRoomPaused } from './RoomFrame'
import styles from './RoomControls.module.css'

/** Move between objects with the same directions as the gym, leaving browser shortcuts alone. */
export function useRoomKeys(
  horizontal: (delta: number) => void,
  vertical: (delta: number) => void
) {
  useEffect(() => {
    function move(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || e.isComposing)
        return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input,select,textarea,[contenteditable]')
      )
        return
      const key = e.key.toLowerCase()
      switch (key) {
        case 'a':
        case 'arrowleft':
          horizontal(-1)
          break
        case 'd':
        case 'arrowright':
          horizontal(1)
          break
        case 'w':
        case 'arrowup':
          vertical(-1)
          break
        case 's':
        case 'arrowdown':
          vertical(1)
          break
        default:
          return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', move)
    return () => window.removeEventListener('keydown', move)
  }, [horizontal, vertical])
}

/** Foot positions are relative to the width of the walkable track. */
export function RoomWalker({
  x,
  compactX = x,
  pose,
  companion = false,
}: {
  /** Destination in percent, measured from the left of the track. */
  x: number
  /** Destination for two-row arrangements on narrow screens. */
  compactX?: number
  /** The animation to play when Lucas reaches the destination. */
  pose: LucasPose
  /** Whether Zoë follows along this track. */
  companion?: boolean
}) {
  const paused = useRoomPaused()
  const [walking, setWalking] = useState(false)
  const [facing, setFacing] = useState<'left' | 'right'>('right')
  const moving = walking && !paused
  return (
    <div
      className={styles.track}
      data-still={paused}
      style={{ '--goal': x + '%', '--narrow-goal': compactX + '%' } as CSSProperties}
    >
      <div
        className={styles.player}
        onTransitionStart={event => {
          if (event.target !== event.currentTarget) return
          const el = event.currentTarget
          const target = parseFloat(getComputedStyle(el).getPropertyValue('--target')) / 100
          setFacing(el.offsetLeft > target * (el.offsetParent?.clientWidth ?? 0) ? 'left' : 'right')
          setWalking(true)
        }}
        onTransitionEnd={() => setWalking(false)}
        onTransitionCancel={() => setWalking(false)}
      >
        <LucasSprite
          pose={moving ? 'walk' : pose}
          facing={moving ? facing : 'down'}
          paused={paused}
        />
      </div>
      {companion && (
        <RoomCompanion
          className={styles.cat}
          paused={paused}
          moving={moving}
          facing={moving ? facing : 'left'}
        />
      )}
    </div>
  )
}

/** A persistent, live caption with previous and next controls flanking it. */
export function RoomCaption({
  subject,
  step,
  children,
}: {
  /** Noun used to name the arrow buttons for assistive technology. */
  subject: string
  /** Change the selection by one position. */
  step: (delta: number) => void
  /** Information about the current selection. */
  children: ReactNode
}) {
  return (
    <div className={styles.console}>
      <button type="button" aria-label={'Previous ' + subject} onClick={() => step(-1)}>
        <span />
      </button>
      <div className={styles.caption} role="status" aria-atomic="true">
        {children}
      </div>
      <button type="button" aria-label={'Next ' + subject} onClick={() => step(1)}>
        <span />
      </button>
    </div>
  )
}
