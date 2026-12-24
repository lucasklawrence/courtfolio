import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BackToCourtButton } from '@/components/common/BackToCourtButton'
import { DraftRoom } from '@/components/draft-room/DraftRoom'
import { LiveDraftRoom } from '@/components/draft-room/LiveDraftRoom'
import { isDraftRoomEnabled, isPanelLiveEnabled } from '@/lib/feature-flags'
import { courtfolioPanelResult, PANEL_RESULT_IS_ILLUSTRATIVE } from './panelResult'

/** Shared by the meta description and both social cards. */
const DESCRIPTION =
  'A multi-persona LLM judge panel grades Courtfolio as a prospect: independent verdicts, an agreement/disagreement map, and a meta-judge synthesis.'

/** The page title as the root layout's `'%s | Lucas Lawrence'` template renders it. */
const SOCIAL_TITLE = 'The Draft Room — Court Vision | Lucas Lawrence'

/**
 * Page metadata for the Draft Room showcase. The canonical URL and both social
 * cards are set here because the ones inherited from the root layout describe
 * the home page.
 */
export const metadata: Metadata = {
  title: 'The Draft Room — Court Vision',
  description: DESCRIPTION,
  alternates: { canonical: '/draft-room' },
  openGraph: {
    title: SOCIAL_TITLE,
    description: DESCRIPTION,
    url: '/draft-room',
  },
  twitter: {
    card: 'summary_large_image',
    title: SOCIAL_TITLE,
    description: DESCRIPTION,
  },
}

/**
 * The Draft Room route (#234 Phase 2 / #241) — the public surface of the judge
 * panel. Two modes behind two flags:
 *
 * - Replay (default): a pre-baked showcase replaying the stored
 *   {@link courtfolioPanelResult} with an animated reveal — no model calls, no
 *   client JS, costs nothing to visit.
 * - Live (`NEXT_PUBLIC_ENABLE_PANEL_LIVE`): the same page plus a guarded
 *   "Run it live" button that streams a real cross-family run through
 *   `/api/panel/run` (#241) — rate-limited, budget-capped, cached.
 *
 * The arena gradient + spotlight match the rest of the portfolio.
 */
export default function DraftRoomPage() {
  // Feature-gated like the Training Facility: 404s until the flag is on (live
  // data swapped in + nav wired). See lib/feature-flags.ts.
  if (!isDraftRoomEnabled()) notFound()

  // A div, not a <main>: the root layout already wraps every route in one.
  return (
    <div className="relative min-h-screen bg-gradient-to-b from-black via-neutral-900 to-black text-white">
      {/* Orange spotlight wash behind the content — purely decorative. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-[radial-gradient(circle_at_50%_0%,rgba(249,115,22,0.18),rgba(0,0,0,0)_60%)]"
      />
      <div className="relative">
        {isPanelLiveEnabled() ? (
          <LiveDraftRoom
            replay={courtfolioPanelResult}
            illustrative={PANEL_RESULT_IS_ILLUSTRATIVE}
            targetId="courtfolio"
          />
        ) : (
          <DraftRoom result={courtfolioPanelResult} illustrative={PANEL_RESULT_IS_ILLUSTRATIVE} />
        )}
        <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <BackToCourtButton />
        </div>
      </div>
    </div>
  )
}
