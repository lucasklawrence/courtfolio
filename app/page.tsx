'use client'

import { useState } from 'react'
import { useHasSeenIntro } from '@/utils/useHasSeenIntro'
import { HomeBody } from '@/components/HomeBody'
import { TunnelHero } from '@/components/court/TunnelHero'
import styles from '@/components/court/TunnelHero.module.css'

/** Show the tunnel once, then hand off to the court at the end of the run. */
export default function HomePage() {
  const { ready, showIntro } = useHasSeenIntro()
  const [entering, setEntering] = useState<boolean | null>(null)

  if (!ready) return <div className="w-full h-dvh bg-black" aria-busy="true" />
  if (showIntro && entering === null) return <TunnelHero onIntroEnd={setEntering} />

  return (
    <div data-testid="home-court-root" className={entering ? styles.arrival : undefined}>
      <HomeBody entering={entering === true} />
    </div>
  )
}
