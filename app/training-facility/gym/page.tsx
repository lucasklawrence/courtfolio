import { getCardioDataServer, TrainingPreviewNotice } from '@/app/training-facility/_preview/reads'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import frame from '@/components/court/RoomFrame.module.css'
import { arcade } from '@/components/court/type'
import { TrainingReadError } from '@/components/training-facility/TrainingReadError'
import { FacilityBackLink } from '@/components/training-facility/FacilityBackLink'
import { GymScene } from '@/components/training-facility/scenes/GymScene'
import { PreviewModeBadge } from '@/components/training-facility/shared/PreviewModeBadge'
import { PreviewWithSampleDataButton } from '@/components/training-facility/shared/PreviewWithSampleDataButton'
import { CARDIO_DEMO_DATA } from '@/constants/cardio-demo-fixture'
import { isGymEnabled, isTrainingFacilityEnabled } from '@/lib/feature-flags'
// Server component — must import the predicate from the non-`'use client'`
// module. The same predicate is re-exported from `use-cardio-preview.ts`
// for client callers, but importing it through that boundary here would
// trigger Next 15+'s "Attempted to call ... from the server" guard.
import { isPreviewDemoActive } from '@/lib/training-facility/preview-param'

import styles from './Gym.module.css'

/** Search-params shape Next.js passes to a server-rendered page. */
interface PageProps {
  /**
   * Async per-request context (Next 15+). Only the `preview` key is
   * consumed here, but accept the full shape so additional params are
   * passed through unchanged.
   */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * The Gym pairs its illustrated cardio wall with full-size station links
 * so visitors can reach each view even when the drawing scales down.
 *
 * Server-reads cardio data from Supabase so the wall fixtures hydrate
 * on the first paint. Before any Apple Health import has landed the
 * read returns null. Missing measurements are marked with dashes.
 *
 * Empty-state preview (`?preview=demo`): when the real read is empty
 * AND the URL has the param, the page substitutes
 * {@link CARDIO_DEMO_DATA} so portfolio reviewers / fresh-clone dev
 * environments see the wall populated. Each station that supports a
 * preview decides independently whether it has data for that activity.
 */
export default async function TrainingFacilityGymPage({ searchParams }: PageProps) {
  if (!isGymEnabled()) notFound()
  const realCardioData = await getCardioDataServer().catch(() => undefined)
  const params = await searchParams
  const previewRequested = isPreviewDemoActive(params.preview)
  const readFailed = realCardioData === undefined
  const realIsEmpty = !realCardioData?.sessions.length
  const isPreviewMode = realIsEmpty && previewRequested
  const showEmptyStateCta = !readFailed && realIsEmpty && !previewRequested
  const cardioData = isPreviewMode ? CARDIO_DEMO_DATA : realCardioData
  const preview = previewRequested ? '?preview=demo' : ''

  return (
    <div className={`${arcade.variable} ${frame.room}`}>
      <header className={frame.header}>
        <Link href="/">‹ Home Court</Link>
        <h1>The Gym</h1>
        <div className={`${frame.action} ${styles.tracking}`}>
          <FacilityBackLink />
        </div>
      </header>
      <div className={styles.floor}>
        <TrainingPreviewNotice />
        {isPreviewMode && (
          <div className={styles.notice}>
            <PreviewModeBadge description="The gym wall shows sample cardio numbers." />
          </div>
        )}

        <div className={styles.scene}>
          <GymScene cardioData={cardioData} preview={preview} />
        </div>

        <nav className={styles.stations} aria-label="Gym stations">
          <Link href={`/training-facility/gym/overview${preview}`}>Overview</Link>
          <Link href={`/training-facility/gym/track${preview}`}>Track</Link>
          <Link href={`/training-facility/gym/treadmill${preview}`}>Treadmill</Link>
          <Link href={`/training-facility/gym/stair${preview}`}>Stairs</Link>
          <Link href="/training-facility/gym/otf">OrangeTheory</Link>
          <Link href="/training-facility/gym/zones">Zones</Link>
          {isTrainingFacilityEnabled() && (
            <Link href={`/training-facility/combine${preview}`}>Combine</Link>
          )}
        </nav>

        {readFailed && !isPreviewMode && (
          <TrainingReadError message="Couldn’t load the cardio wall." />
        )}
        {showEmptyStateCta && (
          <div className={styles.notice}>
            <PreviewWithSampleDataButton
              href="/training-facility/gym?preview=demo"
              headline="No cardio data imported yet"
              description="Try a sample workout to light up the gym wall."
            />
          </div>
        )}
      </div>
    </div>
  )
}
