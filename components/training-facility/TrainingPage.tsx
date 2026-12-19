import type { ReactNode } from 'react'
import Link from 'next/link'
import { FacilityBackLink } from './FacilityBackLink'
import styles from './TrainingPage.module.css'

type Props = {
  title: ReactNode
  titleLabel?: string
  art: 'history' | 'trophy' | 'weights' | 'otf' | 'gym' | 'combine'
  subtitle?: ReactNode
  navigation?: ReactNode
  breadcrumb?: ReactNode
  children: ReactNode
}

/** A training destination with the same equipment, wayfinding and scale as its hallway door. */
export function TrainingPage({
  title,
  titleLabel,
  art,
  subtitle,
  navigation,
  breadcrumb,
  children,
}: Props) {
  return (
    <div className={styles.page} data-station={art}>
      <div className={styles.exits}>
        <Link href="/">‹ Home Court</Link>
        <FacilityBackLink />
      </div>
      <header className={styles.banner}>
        <div className={styles.marquee}>
          <div className={styles.sign}>
            <span>
              {art === 'gym' || art === 'otf'
                ? 'The Gym'
                : art === 'combine'
                  ? 'Training Facility'
                  : 'Weight Room'}
            </span>
            <h1 aria-label={titleLabel}>{title}</h1>
          </div>
          <div
            className={styles.gear}
            aria-hidden="true"
            style={{ backgroundImage: 'url(/sprites/arena/training-' + art + '.png)' }}
          />
        </div>
      </header>
      <div className={styles.inner}>
        {navigation && <div className={styles.navigation}>{navigation}</div>}
        {breadcrumb && <div className={styles.back}>{breadcrumb}</div>}
        {subtitle && <p className={styles.caption}>{subtitle}</p>}
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  )
}
