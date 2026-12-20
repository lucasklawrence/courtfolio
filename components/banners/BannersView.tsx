'use client'

import { useState, type CSSProperties, type Ref } from 'react'
import { RoomCaption, RoomWalker, useRoomKeys } from '@/components/court/RoomControls'
import { useRoomPaused } from '@/components/court/RoomFrame'
import styles from './BannersView.module.css'

type Achievement = {
  year: string
  title: string
  lines: [string, string]
  patch: number
}

/** A collection of milestones that hangs together in the rafters. */
export type BannerSection = {
  /** Collection name on the selector at the top of the gallery. */
  label: string
  /** Milestones ordered from left to right on the rail. */
  banners: Achievement[]
}

/** A cloth pennant with a stitched year, custom patch and short name. */
function Pennant({
  banner,
  ref,
  selected,
  onSelect,
}: {
  banner: Achievement
  ref?: Ref<HTMLButtonElement>
  selected: boolean
  onSelect: () => void
}) {
  const { year, title, lines, patch } = banner
  const cloth = selected ? 4 : Math.floor(patch / 3) % 4
  return (
    <button
      ref={ref}
      type="button"
      aria-label={year + ' ' + title}
      aria-pressed={selected}
      onClick={onSelect}
      className={styles.flag}
    >
      <span
        aria-hidden="true"
        className={styles.fabric}
        style={{
          backgroundPosition: cloth * 25 + '% 0',
          animationDelay: -(patch % 5) * 0.91 + 's',
        }}
      >
        <span className={styles.year}>{year}</span>
        <span
          className={styles.patch}
          style={{ backgroundPosition: (patch % 6) * 20 + '% ' + Math.floor(patch / 6) * 50 + '%' }}
        />
        <span className={styles.label}>
          {lines[0]}
          <br />
          {lines[1]}
        </span>
        {selected && <span className={styles.spark} />}
      </span>
    </button>
  )
}

/** Walk the catwalk with Lucas and Zoë. The caption is always readable without hovering. */
export function BannersView({
  sections,
}: {
  /** Available collections, basketball first. */ sections: BannerSection[]
}) {
  const paused = useRoomPaused()
  const [group, setGroup] = useState(0)
  const [index, setIndex] = useState(2)
  const { label, banners } = sections[group]
  const count = banners.length
  const active = banners[index]
  function choose(next: number) {
    setGroup(next)
    setIndex(0)
  }
  function step(delta: number) {
    setIndex(previous => (previous + delta + count) % count)
  }
  const focusSelected = useRoomKeys(step, delta =>
    choose((group + delta + sections.length) % sections.length)
  )
  const columns = count === 4 ? 2 : 3
  const rowLength = index < columns ? columns : count - columns
  const compactX = 50 + (((index % columns) - (rowLength - 1) / 2) * 100) / 3
  return (
    <div
      className={styles.gallery}
      data-paused={paused}
      style={{ '--count': count } as CSSProperties}
    >
      <div className={styles.select} role="group" aria-label="Banner collection">
        {sections.map((section, i) => (
          <button
            key={section.label}
            type="button"
            aria-pressed={group === i}
            onClick={() => choose(i)}
          >
            {section.label}
          </button>
        ))}
      </div>
      <div className={styles.scene}>
        <div className={styles.display} data-count={count}>
          <div className={styles.row} key={label} role="group" aria-label={label + ' banners'}>
            {banners.map((banner, i) => (
              <Pennant
                key={banner.title}
                banner={banner}
                ref={index === i ? focusSelected : undefined}
                selected={index === i}
                onSelect={() => setIndex(i)}
              />
            ))}
          </div>
        </div>
        <div className={styles.bridge}>
          <div className={styles.path}>
            <RoomWalker
              pose="trophy"
              x={(100 * (index + 0.5)) / count}
              compactX={compactX}
              companion
            />
          </div>
        </div>
      </div>
      <RoomCaption step={step} subject="banner">
        <div className={styles.counter}>
          {label} · {index + 1} / {count} · {active.year}
        </div>
        <h2>{active.title}</h2>
      </RoomCaption>
    </div>
  )
}
