import { getCardioSession, TrainingPreviewNotice } from '@/app/training-facility/_preview/reads'
import { notFound } from 'next/navigation'

import { isGymEnabled } from '@/lib/feature-flags'
import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { TrainingReadError } from '@/components/training-facility/TrainingReadError'
import Link from 'next/link'
import { SessionDetailView } from '@/components/training-facility/gym/SessionDetailView'

/**
 * Per-session detail page (PRD §7.4, #165) — `/training-facility/gym/session/[started_at]`.
 *
 * Server Component reads one cardio session + its full HR sample stream
 * via `getCardioSession`, then hands the data to the client-side
 * {@link SessionDetailView} which owns the chart-width `ResizeObserver`.
 *
 * The route param is `started_at`, the session's primary key. Session log
 * rows in `AllCardioOverview` / `StairDetailView` / `TreadmillDetailView`
 * / `TrackDetailView` link here with `encodeURIComponent` applied so the
 * `:` and `+` in the ISO timestamp survive the URL roundtrip. We
 * `decodeURIComponent` here before the DB lookup.
 *
 * 404 routes:
 *   - Gym flag off (`isGymEnabled === false`).
 *   - The decoded `started_at` doesn't match any session (`getCardioSession`
 *     resolves to `null`).
 */
export default async function TrainingFacilityGymSessionPage({
  params,
}: {
  params: Promise<{ started_at: string }>
}) {
  if (!isGymEnabled()) notFound()

  const { started_at: rawStartedAt } = await params
  // Bare `%` in the path segment (or any other malformed escape) makes
  // `decodeURIComponent` throw `URIError`. Treat that as "no such
  // session" rather than letting the framework surface a 500.
  let startedAt: string
  try {
    startedAt = decodeURIComponent(rawStartedAt)
  } catch {
    notFound()
  }

  const detail = await getCardioSession(startedAt).catch(() => undefined)
  if (detail === null) notFound()
  if (detail === undefined) {
    return (
      <TrainingPage
        title="Cardio session"
        art="gym"
        navigation={<Link href="/training-facility/gym/overview">← All cardio</Link>}
      >
        <TrainingReadError message="Couldn’t load this session." />
      </TrainingPage>
    )
  }

  return (
    <>
      <TrainingPreviewNotice />
      <SessionDetailView session={detail.session} samples={detail.samples} />
    </>
  )
}
