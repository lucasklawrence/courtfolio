'use client'

import { useSyncExternalStore } from 'react'

const key = 'courtfolio:court-score'
const changed = key + '-changed'

// Private browsing or a full quota can leave storage readable but unwritable.
// Keep the latest total for the life of this tab in either case.
let tabScore = 0
let unsaved = false

function readScore() {
  if (unsaved) return tabScore
  try {
    const raw = window.localStorage.getItem(key)
    const score = raw && /^\d+$/.test(raw) ? Number(raw) : 0
    // Storage can disappear after a reload or a score update from another tab.
    tabScore = Number.isSafeInteger(score) ? score : 0
    return tabScore
  } catch {
    return tabScore
  }
}

function saveScore(next: number) {
  tabScore = next
  try {
    if (next === 0) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, String(next))
    unsaved = false
  } catch {
    unsaved = true
  }
  // Browsers send storage events only to other tabs.
  window.dispatchEvent(new Event(changed))
}

function subscribe(notify: () => void) {
  window.addEventListener(changed, notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener(changed, notify)
    window.removeEventListener('storage', notify)
  }
}

function addPoints(points: number) {
  if (!Number.isSafeInteger(points) || points <= 0) return
  const next = readScore() + points
  if (Number.isSafeInteger(next)) saveScore(next)
}

function resetScore() {
  saveScore(0)
}

/** Track baskets in this browser. Only explicit score actions write to storage. */
export function useCourtScore() {
  const score = useSyncExternalStore(subscribe, readScore, () => 0)
  return { score, addPoints, resetScore }
}
