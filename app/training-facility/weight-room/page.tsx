import {
  isAdminRequest,
  getWeightRoomDataServer,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import type { JSX } from 'react'
import { notFound } from 'next/navigation'

import Link from 'next/link'
import frame from '@/components/court/RoomFrame.module.css'
import { arcade } from '@/components/court/type'
import { FacilityBackLink } from '@/components/training-facility/FacilityBackLink'
import { WeightRoomScene } from '@/components/training-facility/scenes/WeightRoomScene'
import { PreviewModeBadge } from '@/components/training-facility/shared/PreviewModeBadge'
import { PreviewWithSampleDataButton } from '@/components/training-facility/shared/PreviewWithSampleDataButton'
import { TodayProgressPanel } from '@/components/training-facility/weight-room/TodayProgressPanel'
import { TodayRollover } from '@/components/training-facility/weight-room/TodayRollover'
import { WeightRoomSubNav } from '@/components/training-facility/weight-room/WeightRoomSubNav'
import { buildWeightRoomDemoData } from '@/constants/weight-room-demo-fixture'
import { isWeightRoomEnabled } from '@/lib/feature-flags'
import { isPreviewDemoActive } from '@/lib/training-facility/preview-param'
import { buildTodayBoard } from '@/lib/training-facility/today-board'
import { PACIFIC_CLOCK } from '@/lib/training-facility/clock'
import type { WeightRoomData } from '@/types/weight-room'
import styles from './Today.module.css'

/** The Today page's dataset read, keeping a failure apart from an empty log. */
interface TodayRead {
  /** The dataset; `null` when the tables are empty or the read failed. */
  data: WeightRoomData | null
  /** `true` when the read threw, so `data === null` says nothing about the log. */
  failed: boolean
}

/**
 * Read the Weight Room dataset without letting a failure pass for an empty log.
 * A Supabase blip would otherwise invite the visitor to "preview sample data"
 * because nothing is logged yet, which isn't true.
 */
async function readTodayData(): Promise<TodayRead> {
  try {
    return { data: await getWeightRoomDataServer(), failed: false }
  } catch (err) {
    console.error('[weight-room] Today read failed', err)
    return { data: null, failed: true }
  }
}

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
 * Weight Room — Today View landing page (#80, #197). From `lg` it renders the
 * illustrated room full-bleed with floating chrome on top; the scene's wall
 * fixture displays today's activity rings + per-exercise tallies + streaks so
 * visitors see the room "in use" without any data-entry UI. Below `lg` the page
 * scrolls: chrome, then the scene, then {@link TodayProgressPanel} stating the
 * board at a readable size.
 *
 * Admin owners log sets on the separate
 * `/training-facility/weight-room/log` route. The sub-nav surfaces the
 * Log and Settings links only to admin viewers.
 *
 * Empty-state preview (`?preview=demo`): when the real read returns no
 * sets AND the URL has the param, the page substitutes
 * {@link buildWeightRoomDemoData} so the rings still show progress for
 * portfolio reviewers / fresh-clone dev environments. Without the
 * param, the empty state surfaces a floating "Preview with sample data"
 * CTA over the scene. A failed read is told apart from an empty one: it gets a
 * "couldn't load" notice (still offering the sample data) instead of the claim
 * that nothing has been logged.
 *
 * {@link TodayRollover} keeps an open tab on the current Pacific day, since the
 * board is computed here on the server.
 */
export default async function TrainingFacilityWeightRoomPage({
  searchParams,
}: PageProps): Promise<JSX.Element> {
  if (!isWeightRoomEnabled()) notFound()

  // Resolve the request before the read guard so prerendering cannot look like a database failure.
  const params = await searchParams
  // `isAdmin` is resolved here rather than by the sub-nav so this page ships
  // no browser Supabase client — see WeightRoomSubNavProps.isAdmin (#345).
  const [read, isAdmin] = await Promise.all([readTodayData(), isAdminRequest().catch(() => false)])
  const realData = read.data
  const previewRequested = isPreviewDemoActive(params.preview)
  // A failed read still allows the sample data on request: the badge says it's
  // illustrative, and the preview is the only way to see the wall when the
  // database is out of reach (the e2e job has no credentials at all).
  const realIsEmpty = realData === null || realData.sets.length === 0
  const isPreviewMode = realIsEmpty && previewRequested
  const showEmptyStateCta = realIsEmpty && !previewRequested && !read.failed
  const showLoadError = read.failed && !previewRequested
  const data = isPreviewMode ? buildWeightRoomDemoData() : realData
  // Computed here so the browser receives these rows and not the whole set
  // history. Day keys are Pacific wherever this runs, so there is no viewer
  // clock to wait for.
  const now = new Date()
  const board = buildTodayBoard(data, now)

  return (
    <div className={`${arcade.variable} ${frame.room} lg:h-dvh lg:overflow-hidden`}>
      <header className={frame.header}>
        <Link href="/">‹ Home Court</Link>
        <h1>Today</h1>
        <div className={`${frame.action} ${styles.tracking}`}>
          <FacilityBackLink />
        </div>
      </header>

      <div className="relative">
        {/* The board occupies the left half of the scene. Keep the existing
            navigation and notices to its right on desktop, above it on mobile. */}
        <div className="px-4 py-3 lg:absolute lg:right-6 lg:top-4 lg:z-10 lg:w-[calc(50%-2rem)] lg:max-w-2xl lg:p-0">
          <WeightRoomSubNav active="today" isAdmin={isAdmin} className={styles.sections} />
          <TrainingPreviewNotice />

          {isPreviewMode ? (
            <div className={styles.notice}>
              <PreviewModeBadge description="These rings are illustrative — not Lucas’s real strength logs." />
            </div>
          ) : null}

          {showLoadError ? (
            <div role="status" data-testid="today-load-error" className={styles.notice}>
              <PreviewWithSampleDataButton
                href="/training-facility/weight-room?preview=demo"
                headline="Couldn’t load the strength log"
                description="The log couldn't be read just now, so today's board is left out rather than shown empty. Load a sample set to see how the wall looks with progress."
              />
            </div>
          ) : null}

          {showEmptyStateCta ? (
            <div className={styles.notice}>
              <PreviewWithSampleDataButton
                href="/training-facility/weight-room?preview=demo"
                headline="No strength work logged yet"
                description="Curious what the wall looks like with progress? Load a sample set to see the rings fill, the streak counter come alive, and today's tallies populate."
              />
            </div>
          ) : null}
        </div>

        <div className="aspect-video w-full lg:absolute lg:inset-0 lg:aspect-auto">
          <WeightRoomScene board={board} />
        </div>
      </div>

      {/* The wall's text is unreadable below `lg`, so state the same board as page
          content there. From `lg` the wall carries it visually, but the wall is
          `aria-hidden`, so this stays available to screen readers. With no goals
          and no sets, the empty-state call to action above says all there is; after
          a failed read, the notice above does, rather than an empty board. */}
      {!showLoadError && (board.length > 0 || !showEmptyStateCta) ? (
        <TodayProgressPanel board={board} className={`${styles.board} mx-4 my-6 lg:sr-only`} />
      ) : null}

      <TodayRollover renderedDayKey={PACIFIC_CLOCK.today(now)} />
    </div>
  )
}
