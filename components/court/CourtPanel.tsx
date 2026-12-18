'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { STATIONS, type Report } from './courtMap'
import { LucasSprite, type LucasPose } from './LucasSprite'
import { ZoeSprite } from './ZoeSprite'
import styles from './Court.module.css'
import panelStyles from './CourtPanel.module.css'

const reports = {
  profile: {
    title: 'Lucas Lawrence',
    description:
      'I’m a senior software engineer and technical playmaker. I build scalable systems, design clean APIs, and coach full-stack teams.',
    rows: [
      ['Court time', '10+ years'],
      ['Patent', 'Low Latency Packet Sync'],
      ['Roles', 'Senior engineer, team lead'],
      ['Specialties', 'Java, Spring, Kubernetes, DDD'],
    ],
  },
  principles: {
    title: 'Starting five',
    description: 'The engineering principles in my starting lineup.',
    rows: [
      ['#7 · PG', 'Clean code'],
      ['#24 · SG', 'Separation of concerns'],
      ['#11 · SF', 'Scalability'],
      ['#13 · PF', 'Test coverage'],
      ['#35 · C', 'Architectural consistency'],
    ],
  },
  stack: {
    title: 'Tech stack',
    description: 'The tools I reach for, from interface to infrastructure.',
    rows: [
      ['#10 · PG', 'React'],
      ['#22 · SG', 'Spring Boot'],
      ['#33 · SF', 'Kafka'],
      ['#18 · PF', 'PostgreSQL'],
      ['#44 · C', 'Kubernetes'],
    ],
  },
}

const moves: [LucasPose, string][] = [
  ['dribble', 'Dribble'],
  ['spin', 'Spin'],
  ['crossover', 'Crossover'],
  ['shoot', 'Shoot'],
  ['work', 'Code'],
  ['trophy', 'Celebrate'],
  ['pet', 'Pet Zoë'],
  ['idle', 'Stand'],
]

/** Overlays available without navigating away from the current position. */
export type Panel = Report | 'menu' | 'moves'

type Props = {
  panel: Panel
  close: () => void
  perform: (pose: LucasPose) => void
  tour: () => void
  replay: () => void
  quiet: boolean
  toggleQuiet: () => void
  profile: () => void
  ball: 'air' | 'loose' | 'held'
  score: number
  resetScore: () => void
}

/** A native modal keeps keyboard focus off the court until play resumes. */
export function CourtPanel({
  panel,
  close,
  perform,
  tour,
  replay,
  quiet,
  toggleQuiet,
  profile,
  ball,
  score,
  resetScore,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const scoreLabel = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  const report = panel === 'menu' || panel === 'moves' ? null : reports[panel]
  return (
    <dialog
      ref={dialog}
      aria-labelledby="court-panel-title"
      className={styles.panel}
      onCancel={close}
      onClick={e => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <div className={styles.panelHeading}>
          <h2 id="court-panel-title">
            {report?.title ?? (panel === 'moves' ? 'Choose a move' : 'Court menu')}
          </h2>
          <button type="button" onClick={close} aria-label="Close and return to court">
            ×
          </button>
        </div>
        {panel === 'menu' && (
          <>
            <div className={panelStyles.score}>
              <span ref={scoreLabel} tabIndex={-1}>
                Score <strong>{score} PTS</strong>
              </span>
              {score > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    resetScore()
                    scoreLabel.current?.focus()
                  }}
                >
                  Reset score
                </button>
              )}
            </div>
            <p>
              Walk with WASD, arrows or a tap. Hold Shift to sprint. Press Enter near a stop to go
              inside. Hold the left mouse button to aim and release to shoot. Walk over the ball or
              tap it to pick it up.
            </p>
            <nav className={styles.links} aria-label="Jump to a room">
              {STATIONS.map(s =>
                s.destination.startsWith('/') ? (
                  <Link key={s.id} href={s.destination}>
                    {s.label} ↗
                  </Link>
                ) : null
              )}
              <button onClick={profile}>Player card</button>
              <a href="/resume" target="_blank" rel="noopener noreferrer">
                Résumé ↗
              </a>
            </nav>
            <div className={styles.settings}>
              <button onClick={tour}>Guided tour</button>
              <button onClick={replay}>Replay tunnel intro</button>
              <button onClick={toggleQuiet} aria-pressed={quiet}>
                {quiet ? 'Resume idle animations' : 'Pause idle animations'}
              </button>
            </div>
          </>
        )}
        {panel === 'moves' && (
          <>
            <p>
              Reverse direction or press Z to cross over. V spins. Press E to shoot or retrieve the
              ball. Tap a rim to shoot there. C, Space and J also cross over, spin and shoot.
            </p>
            <div className={styles.moves}>
              {moves.map(([pose, name]) => (
                <button
                  key={pose}
                  disabled={
                    ball === 'air' ||
                    (ball === 'loose' && ['spin', 'dribble', 'crossover'].includes(pose))
                  }
                  onClick={() => perform(pose)}
                >
                  <span className={styles.preview}>
                    <LucasSprite
                      pose={ball === 'loose' && pose === 'idle' ? 'watch' : pose}
                      paused={quiet}
                    />
                    {pose === 'pet' && (
                      <span>
                        <ZoeSprite pose="pet" facing="left" paused={quiet} />
                      </span>
                    )}
                  </span>
                  {pose === 'shoot' && ball === 'loose' ? 'Get ball' : name}
                </button>
              ))}
            </div>
          </>
        )}
        {report && (
          <>
            <p>{report.description}</p>
            <dl>
              {report.rows.map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {panel === 'profile' && (
              <div className={styles.links}>
                <a href="/resume" target="_blank" rel="noopener noreferrer">
                  Résumé ↗
                </a>
                <Link href="/contact">Front Office ↗</Link>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  )
}
