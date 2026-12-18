'use client'

import { useEffect, useRef, useState } from 'react'
import { ZoeSprite } from './ZoeSprite'

type RoomCompanionProps = {
  /** Size and placement of the square button in this room. */
  className?: string
  /** Freeze the sprite with its room's other animations. */
  paused?: boolean
  /** Run next to Lucas until he reaches his destination. */
  moving?: boolean
  /** Zoë looks right unless the room calls for a mirrored pose. */
  facing?: 'left' | 'right'
}

/** A pettable Zoë with an in-flow perch sized by the surrounding room. */
export function RoomCompanion({ className, facing, paused, moving }: RoomCompanionProps) {
  const [petted, setPetted] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  function pet() {
    clearTimeout(timer.current)
    setPetted(true)
    timer.current = setTimeout(() => setPetted(false), 1200)
  }

  return (
    <button
      type="button"
      className={`block aspect-square shrink-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-orange-400 ${className ?? ''}`}
      aria-label="Pet Zoë"
      onClick={pet}
    >
      <ZoeSprite facing={facing} paused={paused} pose={petted ? 'pet' : moving ? 'run' : 'sit'} />
    </button>
  )
}
