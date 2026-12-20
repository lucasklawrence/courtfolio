'use client'

import { useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { RoomCaption, RoomWalker, useRoomKeys } from '@/components/court/RoomControls'
import { useRoomPaused } from '@/components/court/RoomFrame'
import { ZoeSprite } from '@/components/court/ZoeSprite'
import { lockers } from './inventory'
import { lockerZoneTooltips } from './LockerInfo'
import type { LockerZoneId } from './types'
import styles from './Lockers.module.css'

const contents = lockers.map(locker => [
  locker.plate,
  ...locker.shelves.flat().map(item => item.id),
])

function center(rail: HTMLDivElement, index: number, smooth = false) {
  if (rail.scrollWidth <= rail.clientWidth) return
  const width = rail.querySelector('section')!.getBoundingClientRect().width
  rail.scrollTo({ left: index * width, behavior: smooth ? 'smooth' : 'instant' })
}

/** Move along the row of cabinets or pick an object to hear its story. */
export function Lockers() {
  const paused = useRoomPaused()
  const [current, setCurrent] = useState(2)
  const [selected, setSelected] = useState<LockerZoneId>('dad-jersey')
  const [awake, setAwake] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const nap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const info = lockerZoneTooltips[selected]
  const locker = lockers[current]

  const recenter = useEffectEvent((el: HTMLDivElement) => center(el, current))
  const snap = useEffectEvent((el: HTMLDivElement) => {
    if (el.scrollWidth <= el.clientWidth) return
    const width = el.querySelector('section')!.getBoundingClientRect().width
    const index = Math.max(0, Math.min(lockers.length - 1, Math.round(el.scrollLeft / width)))
    if (index !== current) {
      setCurrent(index)
      setSelected(lockers[index].plate)
    }
  })

  // Center a cabinet on the initial phone layout and on rotation. A swipe
  // only changes the caption once the rail has snapped into its new bay.
  useLayoutEffect(() => {
    const el = rail.current
    if (!el) return
    recenter(el)
    let settle: ReturnType<typeof setTimeout>
    function onScroll() {
      clearTimeout(settle)
      settle = setTimeout(() => {
        if (el) snap(el)
      }, 100)
    }
    const resize = new ResizeObserver(() => recenter(el))
    resize.observe(el)
    resize.observe(el.querySelector('section')!)
    el.addEventListener('scroll', onScroll)
    return () => {
      resize.disconnect()
      el.removeEventListener('scroll', onScroll)
      clearTimeout(settle)
      clearTimeout(nap.current)
    }
  }, [])

  function select(index: number, id: LockerZoneId) {
    setSelected(id)
    setCurrent(index)
    if (rail.current) {
      center(rail.current, index, !paused)
    }
  }
  function move(delta: number) {
    const next = (current + delta + lockers.length) % lockers.length
    select(next, lockers[next].plate)
  }
  function inspect(delta: number) {
    const gear = contents[current]
    select(current, gear[(gear.indexOf(selected) + delta + gear.length) % gear.length])
  }
  const focusSelected = useRoomKeys(move, inspect)

  function activate(index: number, id: LockerZoneId) {
    select(index, id)
    if (id === 'zoe') {
      clearTimeout(nap.current)
      setAwake(true)
      nap.current = setTimeout(() => setAwake(false), 1600)
    }
  }
  function controls(index: number, id: LockerZoneId) {
    return {
      ref: selected === id ? focusSelected : undefined,
      'aria-label': lockerZoneTooltips[id].title,
      'aria-pressed': selected === id,
      onClick: () => activate(index, id),
      onFocus: (event: React.FocusEvent<HTMLButtonElement>) => {
        if (selected !== id && event.currentTarget.matches(':focus-visible')) select(index, id)
      },
    }
  }
  return (
    <div className={styles.room} data-paused={paused}>
      <div className={styles.scene}>
        <div className={styles.floor} />
        <div className={styles.rail} aria-label="Lockers" role="group" ref={rail}>
          <div className={styles.row}>
            {lockers.map(({ name, plate, color, shelves }, index) => (
              <section
                className={styles.bay}
                key={plate}
                data-active={current === index}
                aria-label={name}
              >
                <button type="button" className={styles.name} {...controls(index, plate)}>
                  <span style={{ backgroundColor: color }}>{name}</span>
                </button>
                {shelves.map((shelf, n) => (
                  <div key={n} className={styles.shelf} data-level={n}>
                    {shelf.map(({ id, tile, size }) => (
                      <button
                        type="button"
                        key={id}
                        className={styles.gear}
                        {...controls(index, id)}
                        style={{ '--width': size + 'cqw' } as CSSProperties}
                      >
                        {tile === undefined ? (
                          <span className={styles.pet}>
                            <ZoeSprite pose={awake ? 'pet' : 'sleep'} paused={paused} />
                            {!awake && (
                              <span aria-hidden="true" className={styles.snooze}>
                                z<span>z</span>
                              </span>
                            )}
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className={styles.sprite}
                            style={{
                              backgroundPosition:
                                (tile % 5) * 25 + '% ' + (Math.floor(tile / 5) * 100) / 3 + '%',
                            }}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                ))}
              </section>
            ))}
            <div className={styles.path}>
              <RoomWalker
                x={(100 * (current + 0.5)) / lockers.length}
                pose={
                  selected === 'gold-trophy' || selected === 'higher-division-trophy'
                    ? 'trophy'
                    : selected === 'zoe'
                      ? 'pet'
                      : 'dribble'
                }
              />
            </div>
          </div>
        </div>
      </div>
      <RoomCaption subject="locker" step={move}>
        <h2>
          {locker.plate === selected
            ? locker.name
            : locker.name + ' · ' + (selected === 'zoe' ? 'Zoë' : info.title)}
        </h2>
        <p>{info.description}</p>
      </RoomCaption>
    </div>
  )
}
