import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'

function subscribe(notify: () => void) {
  if (!window.matchMedia) return () => {}
  const media = window.matchMedia(query)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

/** Return null during server rendering and hydration, then follow the live OS preference. */
export function useGameMotionPreference(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    subscribe,
    () => window.matchMedia?.(query).matches ?? true,
    () => null
  )
}

/** Keep decorative animation still until the browser confirms that motion is allowed. */
export function useGameMotion() {
  return useGameMotionPreference() ?? true
}
