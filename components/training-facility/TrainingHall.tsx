'use client'

import Link, { useLinkStatus } from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { RoomFrame } from '@/components/court/RoomFrame'
import { RoomWalker, useRoomKeys } from '@/components/court/RoomControls'
import { PracticeSet } from './PracticeSet'
import styles from './TrainingHall.module.css'
import dialogStyles from './PracticeSet.module.css'

type Props = { tracking: boolean; gym: boolean; weights: boolean; lobby: boolean }
type Door = { name: string; href: string; art: string; description: string; open: boolean }

function destinations({ tracking, gym, weights }: Props): Door[] {
  if (tracking)
    return [
      {
        name: 'Trophy Room',
        href: '/training-facility/weight-room/achievements',
        art: 'trophy',
        description: 'My rep records, streaks and lifting milestones.',
        open: weights,
      },
      {
        name: 'The Grind',
        href: '/training-facility/weight-room/history',
        art: 'history',
        description: 'See a year of sets and how each lift has changed.',
        open: weights,
      },
      {
        name: 'OrangeTheory',
        href: '/training-facility/gym/otf',
        art: 'otf',
        description: 'Class history, splat points and miles on the treadmill.',
        open: gym,
      },
    ].filter(door => door.open)
  return [
    {
      name: 'The Gym',
      href: '/training-facility/gym',
      art: 'gym',
      description: 'Check my runs, stair climbs and heart rate zones.',
      open: gym,
    },
    {
      name: 'Weight Room',
      href: '/training-facility/weight-room',
      art: 'weights',
      description: 'Check today’s sets and see which goals I’ve hit.',
      open: weights,
    },
    {
      name: 'The Combine',
      href: '/training-facility/combine',
      art: 'combine',
      description: 'See my sprint times, vertical jump and shuttle runs.',
      open: true,
    },
  ]
}

function Opening() {
  const { pending } = useLinkStatus()
  return pending ? (
    <span role="status" className={styles.opening} data-pending="true">
      Loading…
    </span>
  ) : null
}

type Panel = 'practice' | 'info'

function HallDialog({ panel, close }: { panel: Panel; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  // Close before React removes the element so the browser returns focus to the opener.
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={dialogStyles.practice}
      onCancel={close}
      onClick={event => {
        if (event.target === event.currentTarget) close()
      }}
      onKeyDown={event => event.stopPropagation()}
      aria-labelledby="hall-title"
      aria-describedby="hall-description"
    >
      <div>
        <header>
          <h2 id="hall-title">{panel === 'practice' ? 'Try a set' : 'Under the hood'}</h2>
          <button
            aria-label={panel === 'practice' ? 'Close practice log' : 'Close info'}
            onClick={close}
          >
            ×
          </button>
        </header>
        {panel === 'practice' ? (
          <PracticeSet />
        ) : (
          <div className={styles.info} id="hall-description">
            <p>
              Swipe or use the arrow keys to pick a station. Tap the gear or press Enter to open it.
            </p>
            <p>
              I log my sets by hand. My OrangeTheory classes come in through a scheduled import.
              Both land in the same Postgres database on Supabase.
            </p>
            <p>
              I built the charts with rough.js. Next.js reads the records on the server and
              calculates my trophies from the set log each time you visit.
            </p>
          </div>
        )}
      </div>
    </dialog>
  )
}

/** A keyboard and touch selector shared by the lobby and workout tracker. */
export function TrainingHall(props: Props) {
  const { tracking, gym, weights, lobby } = props
  const doors = destinations(props)
  const open = doors.flatMap((door, i) => (door.open ? [i] : []))
  const [index, setIndex] = useState(open.includes(1) ? 1 : open[0])
  const [panel, setPanel] = useState<Panel | null>(null)
  const selected = doors[index]
  const refs = useRef<(HTMLAnchorElement | null)[]>([])
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null)
  const swiped = useRef(false)

  function step(delta: number) {
    if (panel) return
    const next = open[(open.indexOf(index) + delta + open.length) % open.length]
    setIndex(next)
    refs.current[next]?.focus({ preventScroll: true })
  }
  useRoomKeys(step, step)
  useEffect(() => {
    function enter(event: KeyboardEvent) {
      if (
        panel ||
        event.defaultPrevented ||
        event.key !== 'Enter' ||
        event.repeat ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.isComposing
      )
        return
      // Links, buttons and form controls keep normal Enter behavior.
      if (document.activeElement !== document.body && document.activeElement?.id !== 'main') return
      event.preventDefault()
      refs.current[index]?.click()
    }
    window.addEventListener('keydown', enter)
    return () => window.removeEventListener('keydown', enter)
  }, [index, panel])
  const progress = ((index + 0.5) * 100) / doors.length
  const footer = (
    <div className={styles.shortcuts}>
      {tracking ? (
        <>
          <button className={styles.help} onClick={() => setPanel('info')}>
            Info
          </button>
          {lobby && <Link href="/training-facility">Lobby</Link>}
          {weights && <Link href="/training-facility/weight-room">Today</Link>}
          {weights && <Link href="/training-facility/weight-room/workouts">Workouts</Link>}
          {gym && !weights && <Link href="/training-facility/gym">Gym</Link>}
        </>
      ) : (
        (gym || weights) && <Link href="/training-facility/tracking">Workout stats</Link>
      )}
      {weights && (
        <button className={styles.try} onClick={() => setPanel('practice')}>
          Try a set
        </button>
      )}
      {!tracking && !weights && !gym && <span>Movement tests</span>}
    </div>
  )
  return (
    <RoomFrame
      current="training"
      title={tracking ? 'Workout stats' : 'Training Facility'}
      accessibleTitle={tracking ? 'Workout stats · Everything I train, logged' : undefined}
      footer={footer}
    >
      <section className={styles.hall} aria-label={tracking ? 'Workout records' : 'Training rooms'}>
        <div
          className={styles.scene}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return
            swiped.current = false
            pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
          }}
          onPointerCancel={() => {
            pointer.current = null
          }}
          onPointerUp={event => {
            const start = pointer.current
            pointer.current = null
            if (!start || start.id !== event.pointerId) return
            const dx = event.clientX - start.x
            if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return
            swiped.current = true
            step(dx < 0 ? 1 : -1)
          }}
          onClickCapture={event => {
            if (event.detail && swiped.current) {
              event.preventDefault()
              event.stopPropagation()
            }
            swiped.current = false
          }}
        >
          <div className={styles.windows} aria-hidden="true" />
          <div className={styles.floor} aria-hidden="true" />
          <div className={styles.walkway}>
            <div className={styles.bays} style={{ '--count': doors.length } as CSSProperties}>
              {doors.map((door, i) => {
                const art = (
                  <>
                    <span className={styles.sign}>
                      {door.art === 'otf' ? (
                        <span>
                          Orange
                          <wbr />
                          Theory
                        </span>
                      ) : (
                        door.name
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className={styles.equipment}
                      style={{
                        backgroundImage: 'url(/sprites/arena/training-' + door.art + '.png)',
                      }}
                    />
                    {!door.open && <span className={styles.closed}>Still building</span>}
                  </>
                )
                return door.open ? (
                  <Link
                    key={door.art}
                    href={door.href}
                    draggable={false}
                    prefetch={false}
                    ref={node => {
                      refs.current[i] = node
                    }}
                    onPointerEnter={event => {
                      if (event.pointerType !== 'mouse' || event.buttons) return
                      if (refs.current.some(node => node === document.activeElement))
                        event.currentTarget.focus({ preventScroll: true })
                      setIndex(i)
                    }}
                    onFocus={() => setIndex(i)}
                    className={styles.door}
                    data-selected={i === index}
                    data-art={door.art}
                    aria-label={door.name}
                  >
                    {art}
                    <Opening />
                  </Link>
                ) : (
                  <button
                    key={door.art}
                    type="button"
                    className={styles.door}
                    disabled
                    aria-disabled="true"
                  >
                    {art}
                  </button>
                )
              })}
            </div>
            <div className={styles.track}>
              <RoomWalker
                x={progress}
                pose={
                  selected.art === 'trophy'
                    ? 'trophy'
                    : selected.art === 'history'
                      ? 'work'
                      : 'idle'
                }
                companion
              />
            </div>
          </div>
        </div>
        <div className={styles.dock}>
          <button
            aria-label="Previous station"
            disabled={open.length === 1}
            onClick={() => step(-1)}
          >
            ◀
          </button>
          <div role="status" aria-atomic="true">
            <h2>{selected.name}</h2>
            <p>{selected.description}</p>
          </div>
          <button aria-label="Next station" disabled={open.length === 1} onClick={() => step(1)}>
            ▶
          </button>
          <Link
            href={selected.href}
            prefetch={false}
            className={styles.enter}
            aria-label="Open selected station"
            aria-keyshortcuts="Enter"
          >
            <span>
              <kbd>Enter</kbd> Open
            </span>
            <Opening />
          </Link>
        </div>
        {panel && <HallDialog panel={panel} close={() => setPanel(null)} />}
      </section>
    </RoomFrame>
  )
}
