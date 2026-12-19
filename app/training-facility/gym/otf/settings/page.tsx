import type { JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import { OtfMileageAwardsSettings } from '@/components/training-facility/gym/OtfMileageAwardsSettings'
import { requireAdminPage } from '@/lib/auth/require-admin-page'
import { getOtfMileageAwardsServer } from '@/lib/data/otf-server'
import { isGymEnabled } from '@/lib/feature-flags'

/**
 * OrangeTheory mileage-milestone settings page (#321). Admin-only — non-admins
 * get a 404 via `notFound()` so the route doesn't hint at its existence to
 * unauthenticated viewers.
 *
 * Server Component because the admin check has to run server-side
 * (`ADMIN_EMAILS` is intentionally not a `NEXT_PUBLIC_*` var, so the allowlist
 * never reaches the browser bundle). The editor UI is a client island that
 * posts to the admin API routes — see {@link OtfMileageAwardsSettings}.
 *
 * The milestone ladder is read server-side and passed to the island so the
 * form hydrates with current values; the island refreshes via
 * `router.refresh()` after each mutation to pick up the new state.
 */
export default async function OtfMileageSettingsPage(): Promise<JSX.Element> {
  if (!isGymEnabled()) notFound()
  await requireAdminPage()

  // Catch transient read errors so a flaky Supabase response surfaces as an
  // empty editor instead of 500ing the page. The island handles `awards: []`
  // gracefully (renders the add form without an existing-tier list).
  const awards = await getOtfMileageAwardsServer().catch(() => [])

  return (
    <TrainingPage
      art="otf"
      title="Mileage milestones"
      subtitle="Set the combined treadmill and rowing distance for each monthly badge."
      navigation={<Link href="/training-facility/gym/otf">← OrangeTheory</Link>}
    >
      <section className="mt-10">
        <OtfMileageAwardsSettings initialAwards={awards} />
      </section>
    </TrainingPage>
  )
}
