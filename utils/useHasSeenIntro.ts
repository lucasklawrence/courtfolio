import { useEffect, useState } from 'react'

/** Resolve the local first-visit flag after hydration. Clearing it replays the entrance. */
export function useHasSeenIntro() {
  const [showIntro, setShowIntro] = useState<boolean | null>(null)

  useEffect(() => {
    try {
      const firstVisit = localStorage.getItem('hasSeenIntro') !== 'true'
      // Keep the original result if Strict Mode repeats this effect after the write.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is client-only
      setShowIntro(previous => previous ?? firstVisit)
      if (firstVisit) localStorage.setItem('hasSeenIntro', 'true')
    } catch {
      // If storage is unavailable, never force a repeat intro on every navigation.
      setShowIntro(previous => previous ?? false)
    }
  }, [])

  return { ready: showIntro !== null, showIntro }
}
