import type { Metadata } from 'next'
import BannersClient from '@/components/banners/BannersClient'

/**
 * Rafters & Banners metadata. Title participates in the root layout's
 * `'%s | Lucas Lawrence'` template; description is route-specific.
 */
export const metadata: Metadata = {
  title: 'Rafters & Banners',
  description:
    "Lucas Lawrence's rafters — career milestones, awards, and standout achievements hanging as banners above the court.",
  alternates: { canonical: '/banners' },
  openGraph: {
    title: 'Rafters & Banners | Lucas Lawrence',
    description:
      "Lucas Lawrence's rafters — career milestones, awards, and standout achievements hanging as banners above the court.",
    url: '/banners',
  },
}

/** Serve the first set of banners with the page so the gallery appears immediately. */
export default function BannersPage() {
  return <BannersClient />
}
