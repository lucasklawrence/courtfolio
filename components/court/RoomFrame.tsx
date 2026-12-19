'use client'

import Link from 'next/link'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { NextStopNav, type RoomKey } from '@/components/common/NextStopNav'
import { useGameMotion } from './useGameMotion'
import { arcade } from './type'
import styles from './RoomFrame.module.css'

const Paused = createContext(false)

/** True when ambient movement is paused here or suppressed by the operating system. */
export function useRoomPaused() {
  return useContext(Paused)
}

/** Shared navigation around a pixel-art room, independent of the scale of its scenery. */
export function RoomFrame({
  current,
  title,
  titleId,
  accessibleTitle,
  footer,
  children,
}: {
  /** The active room is excluded from the links in the footer. */
  current: RoomKey | 'training'
  /** Training pages can link to the other workout areas from the footer. */
  footer?: ReactNode
  /** Short visible room name. */
  title: string
  /** Optional test identifier for the heading. */
  titleId?: string
  /** Longer name for screen readers when the room also needs instructions. */
  accessibleTitle?: string
  /** A single scene with its own layout and controls. */
  children: ReactNode
}) {
  const [quiet, setQuiet] = useState(false)
  const reduced = useGameMotion()
  const paused = quiet || reduced
  return (
    <div className={`${arcade.variable} ${styles.room}`} data-paused={paused} data-room={current}>
      <header className={styles.header}>
        <Link href="/">‹ Home Court</Link>
        <h1 data-testid={titleId} aria-label={accessibleTitle}>
          <span>{title}</span>
        </h1>
        <div className={styles.action}>
          <button
            type="button"
            className={styles.motion}
            aria-label={quiet ? 'Resume animations' : 'Pause animations'}
            onClick={() => setQuiet(!quiet)}
          >
            {quiet ? '▶ Play' : 'Ⅱ Pause'}
          </button>
        </div>
      </header>
      <Paused.Provider value={paused}>{children}</Paused.Provider>
      {(current !== 'training' || footer) && (
        <footer className={styles.footer}>
          {current !== 'projects' && current !== 'training' && (
            <span className={styles.keys}>
              <kbd>← →</kbd> {current === 'rafters' ? 'Banner' : 'Locker'}
              <kbd>↑ ↓</kbd> {current === 'rafters' ? 'Collection' : 'Gear'}
            </span>
          )}
          {current === 'training' ? footer : <NextStopNav current={current} />}
        </footer>
      )}
    </div>
  )
}
