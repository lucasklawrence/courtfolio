import type { JSX } from 'react'
import { notFound } from 'next/navigation'

import { BackToCourtButton } from '@/components/common/BackToCourtButton'
import { LucasSprite } from '@/components/court/LucasSprite'
import { RoomCompanion } from '@/components/court/RoomCompanion'
import { arcade } from '@/components/court/type'
import { FacilityBackLink } from '@/components/training-facility/FacilityBackLink'
import { LogDataIsland } from '@/components/training-facility/weight-room/LogDataIsland'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { requireAdminPage } from '@/lib/auth/require-admin-page'
import { getWorkoutTemplatesServer } from '@/lib/data/weight-room-server'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import styles from './LogRoom.module.css'

/**
 * Weight Room Log page (#197). Admin-only owner-facing surface where
 * Lucas logs sets, deletes mistakes, and watches today's rings fill
 * live. Sibling to `/training-facility/weight-room/settings` — same
 * `requireAdminPage()` gate (404 for non-admins so the route doesn't
 * even hint at its existence).
 *
 * The public Today scene stays read-only. Here the gym fits into a
 * short header so the workout controls are within reach on a phone.
 *
 * Data island fetches client-side so the rings + set list refresh
 * after each mutation without a router refresh round-trip.
 */
export default async function WeightRoomLogPage(): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()
  await requireAdminPage()

  // Templates are read server-side and handed down (#376) so the live panel
  // doesn't add a client round trip on mount. A read failure degrades to
  // "freestyle only" rather than failing the page — you can still start a
  // workout and log into it without a prescription.
  const templates = await getWorkoutTemplatesServer().catch(() => [])

  return (
    <div className={`${arcade.variable} ${styles.room}`}>
      <header>
        <div className={styles.links}>
          <BackToCourtButton />
          <FacilityBackLink />
        </div>

        <div className={styles.gym}>
          <div className={styles.sign}>
            <p>
              <svg
                aria-hidden="true"
                width="26"
                height="14"
                viewBox="0 0 26 14"
                fill="currentColor"
                shapeRendering="crispEdges"
              >
                <path d="M0 6h26v2H0zM2 3h3v8H2zM6 1h3v12H6zM17 1h3v12h-3zM21 3h3v8h-3z" />
              </svg>
              Weight Room
            </p>
            <h1>Log a set</h1>
          </div>
          <div className={styles.team}>
            <div className={styles.player}>
              <LucasSprite pose="idle" facing="left" />
            </div>
            <RoomCompanion className={styles.cat} facing="left" />
          </div>
        </div>

        <WeightRoomSubNav active="log" className={styles.sections} isAdmin />
      </header>

      <section className={styles.journal}>
        <LogDataIsland templates={templates} />
      </section>
    </div>
  )
}
