'use client'

import { useLayoutEffect, useRef } from 'react'
import type { Station } from './courtMap'
import { placeBubble, tourStop } from './tourGeometry'
import type { useCourtGame } from './useCourtGame'
import styles from './TourBubble.module.css'

type Props = {
  station: Station
  game: ReturnType<typeof useCourtGame>
  quiet: boolean
  onNext: () => void
}

/** Lucas speaks from his stop. Tapping his dialogue advances without hitting the signs behind it. */
export function TourBubble({ station, game, quiet, onNext }: Props) {
  const box = useRef<HTMLButtonElement>(null)
  const { floor, player, commands, look, reduced } = game
  useLayoutEffect(() => {
    const court = floor.current
    const sprite = player.current
    const bubble = box.current
    const sign = document.getElementById(station.id)
    if (!court || !sprite || !bubble || !sign) return

    // Observe the actual court, including changes when the dock replaces the D-pad.
    // Do not reissue walk commands during the animation or on ordinary rerenders.
    const observer = new ResizeObserver(() => {
      const size = { width: court.clientWidth, height: court.clientHeight }
      if (!size.width || !size.height) return
      const px = sprite.offsetWidth
      const signSize = { width: sign.offsetWidth, height: sign.offsetHeight }
      const feet = tourStop(station, size, px, signSize)
      commands.current?.walkTo(feet, true)
      const layout = placeBubble(station, size, px, signSize, feet, width => {
        bubble.style.maxWidth = width + 'px'
        return { width: bubble.offsetWidth, height: bubble.offsetHeight }
      })
      bubble.dataset.tail = layout.tail
      bubble.style.left = Math.round(layout.left) + 'px'
      bubble.style.top = Math.round(layout.top) + 'px'
      bubble.style.setProperty('--tail', Math.round(layout.tip) + 'px')
    })
    for (const el of [court, sprite, sign]) observer.observe(el)
    return () => observer.disconnect()
  }, [station, floor, player, commands, reduced, quiet])

  return (
    <button
      type="button"
      ref={box}
      className={styles.bubble}
      data-testid="tour-dialogue"
      disabled={look.pose === 'walk' || look.pose === 'walkFree'}
      data-quiet={quiet || reduced}
      onClick={onNext}
    >
      {station.intro}
      <span className="sr-only"> Continue tour</span>
      <span className={styles.tail} aria-hidden="true" />
    </button>
  )
}
