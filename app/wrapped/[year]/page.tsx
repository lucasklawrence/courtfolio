import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import type { JSX } from 'react'

import { WrappedPager } from '@/components/wrapped/WrappedPager'
import { resolveAdminSession } from '@/lib/auth/admin-session'
import { getWrappedYearServer } from '@/lib/data/wrapped-server'
import { resolveSkinId } from '@/lib/wrapped/skin'
import { buildSlides } from '@/lib/wrapped/slides'

/** Owner-only, so never indexed. */
export const metadata: Metadata = {
  title: 'Wrapped',
  robots: { index: false, follow: false },
}

/** Read per request: the page depends on the viewer's session. */
export const dynamic = 'force-dynamic'

/** A `[year]` segment that could name a stored year, or `null`. */
function parseYear(raw: string): number | null {
  if (!/^\d{4}$/.test(raw)) return null
  const year = Number(raw)
  return year >= 2000 && year <= 2100 ? year : null
}

/**
 * Wrapped: one year told as a story, owner only.
 *
 * - Signed out: redirect to the admin login, which returns here after the
 *   magic link (`?next=`).
 * - Signed in but not the owner: 404, so the route doesn't announce itself.
 * - No file imported for the year: 404.
 *
 * `?skin=court|keynote|openworld` picks the look; anything else falls back
 * to the default.
 */
export default async function WrappedYearPage(props: {
  params: Promise<{ year: string }>
  searchParams: Promise<{ skin?: string | string[] }>
}): Promise<JSX.Element> {
  const { year: rawYear } = await props.params
  const { skin } = await props.searchParams
  const year = parseYear(rawYear)
  if (year === null) notFound()

  const skinId = resolveSkinId(skin)
  const session = await resolveAdminSession()
  if (!session.signedIn) {
    const back = typeof skin === 'string' ? `/wrapped/${year}?skin=${skinId}` : `/wrapped/${year}`
    redirect(`/admin/login?next=${encodeURIComponent(back)}`)
  }
  if (!session.isAdmin) notFound()

  const doc = await getWrappedYearServer(year)
  if (!doc) notFound()

  return <WrappedPager slides={buildSlides(doc)} skinId={skinId} />
}
