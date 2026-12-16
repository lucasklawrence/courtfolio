'use client'

import { useEffect, useState } from 'react'
import { useGameMotion } from './useGameMotion'
import { ArcadeWord } from './ArcadeWord'
import { LucasSprite } from './LucasSprite'
import { ZoeSprite } from './ZoeSprite'
import styles from './TunnelHero.module.css'

type TunnelHeroProps = {
  /** True when the court should continue the run from the tunnel mouth. */
  onIntroEnd: (entering: boolean) => void
}

/** Start Lucas and Zoë down the tunnel, or skip straight to the playable court. */
export function TunnelHero({ onIntroEnd }: TunnelHeroProps) {
  const [running, setRunning] = useState(false)
  const reduced = useGameMotion()

  useEffect(() => {
    if (running && reduced) {
      onIntroEnd(false)
      return
    }

    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const start = event.key === 'Enter' || event.key === ' '
      if (!start && event.key !== 'Escape') return
      if (start && event.target instanceof Element && event.target.closest('a, button')) return
      event.preventDefault()
      if (event.repeat) return
      if (!start || running || reduced) onIntroEnd(false)
      else setRunning(true)
    }

    window.addEventListener('keydown', onKey)
    const autoStart = running
      ? undefined
      : window.setTimeout(() => (reduced ? onIntroEnd(false) : setRunning(true)), 20_000)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(autoStart)
    }
  }, [onIntroEnd, reduced, running])

  return (
    <section className={styles.tunnel} data-running={running} aria-label="Court entrance">
      <div className={styles.scene} aria-hidden="true" />
      <div className={styles.billboard}>
        <h1 className={styles.title}>
          <span className="sr-only">Lucas Lawrence</span>
          <ArcadeWord word="LUCAS" className={styles.first} />
          <ArcadeWord word="LAWRENCE" className={styles.last} />
        </h1>
        <p className={styles.tagline}>Writing code with court vision.</p>
      </div>
      <div className={styles.players} aria-hidden="true">
        <div className={styles.lucas}>
          <LucasSprite pose={running ? 'walk' : 'idle'} facing="up" paused={!!reduced} />
        </div>
        <div className={styles.zoe}>
          <ZoeSprite pose={running ? 'run' : 'sit'} facing="left" paused={!!reduced} />
        </div>
      </div>
      {running ? (
        <>
          <div className={styles.light} onAnimationEnd={() => onIntroEnd(true)} />
          <button className={styles.skip} onClick={() => onIntroEnd(false)}>
            Skip <kbd>Esc</kbd>
          </button>
        </>
      ) : (
        <button
          className={styles.start}
          onClick={() => (reduced ? onIntroEnd(false) : setRunning(true))}
        >
          <span>
            <svg aria-hidden="true" width="14" height="16" viewBox="0 0 7 8" fill="currentColor">
              <path d="M0 0h2v1h2v1h1v1h2v2H5v1H4v1H2v1H0Z" />
            </svg>
            Step Onto the Court
            <kbd aria-hidden="true">Enter</kbd>
          </span>
        </button>
      )}
    </section>
  )
}
