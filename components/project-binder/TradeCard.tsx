'use client'

import { m } from 'framer-motion'
import Image from 'next/image'
import { useRoomPaused } from '@/components/court/RoomFrame'
import styles from './Binder.module.css'
import { CARD_MORPH_SPRING, cardLayoutId } from './cardMorph'

/** The index entry, small print and full scouting report share these project facts. */
export type TradeCardProps = {
  /** Project title displayed prominently on the card */
  name: string

  /** Identifies a generated pixel print in public/sprites/arena/binder-<slug>.png. */
  slug: string

  /** Short one-line hook or description of the project */
  tagline: string

  /** Technologies used in the project (e.g., ['Next.js', 'Tailwind CSS']) */
  stack: string[]

  /** Brief statement on the project’s impact or result */
  impact: string

  /** Year the project was built or launched */
  year: number

  /** Highlight moment or notable aspect of the project */
  moment: string

  /** Include in the featured section. */
  featured?: boolean

  /** Include in the lab section. */
  experimental?: boolean

  /** Optional status ribbon displayed at the top of the card */
  status?: 'coming-soon' | 'in-progress'

  /** Optional link to view the project (internal or external) */
  href?: string

  /** Mark older archived projects as legacy. */
  legacy?: boolean
}

/**
 * True when `href` points off-site (absolute `http(s)` URL) rather than to an
 * internal route. External links open in a new tab and, on the gallery card,
 * get a crawlable outbound anchor; internal routes (e.g. `/`) navigate in the
 * same tab and get no card-level anchor. Shared by {@link TradeCard} and the
 * detail panel so both surfaces apply one link policy.
 *
 * @param href - The project's optional link.
 */
export function isExternalHref(href: string | undefined): href is string {
  return !!href && /^https?:\/\//.test(href)
}

/** The status stamped onto a print and its full-size scouting report. */
export function projectStatus(project: TradeCardProps) {
  if (project.status === 'coming-soon') return 'Coming soon'
  if (project.status === 'in-progress') return 'In progress'
  if (project.experimental) return 'Experimental'
  if (project.legacy) return 'Legacy'
  if (project.featured) return 'Featured'
}

/** The small, unscaled source prints are drawn in scripts/arena/binder.mjs. */
export function ProjectPrint({ slug }: Pick<TradeCardProps, 'slug'>) {
  return (
    <Image
      src={`/sprites/arena/binder-${slug}.png`}
      width={144}
      height={72}
      alt=""
      unoptimized
      className={styles.print}
    />
  )
}

/** Show one illustrated scouting card at a time, with the same morph as the detail view. */
export function TradeCard({
  project,
  active,
}: {
  /** The project illustrated on this page. */
  project: TradeCardProps
  /** Inactive prints keep their size in the stack but are hidden from readers. */
  active: boolean
}) {
  const paused = useRoomPaused()
  return (
    <m.article
      className={styles.card}
      aria-hidden={!active}
      layoutId={!active || paused ? undefined : cardLayoutId(project.slug)}
      transition={{ layout: CARD_MORPH_SPRING }}
    >
      <div className={styles.stats}>
        <span>{projectStatus(project)}</span>
        <span>{project.year}</span>
      </div>
      <div className={styles.photo}>
        <ProjectPrint slug={project.slug} />
      </div>
      <h2>{project.name}</h2>
      <p>{project.tagline}</p>
    </m.article>
  )
}
