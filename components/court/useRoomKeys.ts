'use client'

import { useCallback, useEffect, useRef } from 'react'

/**
 * Move between objects with the same directions as the gym.
 * @returns A ref for the selected item. Only keyboard navigation from a selectable
 * button moves focus with the selection. The caption controls retain focus.
 */
export function useRoomKeys(
  horizontal: (delta: number) => void,
  vertical: (delta: number) => void
) {
  const followSelection = useRef(false)
  useEffect(() => {
    function move(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || e.isComposing)
        return
      const target = e.target
      if (target instanceof Element && target !== document.body && target.id !== 'main') {
        if (
          !target.closest('[data-room]') ||
          target.closest(
            'header,footer,dialog,[role="dialog"],input,select,textarea,[contenteditable]'
          )
        )
          return
      }
      const key = e.key.toLowerCase()
      const left = key === 'a' || key === 'arrowleft'
      const right = key === 'd' || key === 'arrowright'
      const up = key === 'w' || key === 'arrowup'
      const down = key === 's' || key === 'arrowdown'
      if (!left && !right && !up && !down) return
      e.preventDefault()
      followSelection.current = target instanceof Element && target.matches('button[aria-pressed]')
      if (left || right) horizontal(left ? -1 : 1)
      else vertical(up ? -1 : 1)
    }
    window.addEventListener('keydown', move)
    return () => window.removeEventListener('keydown', move)
  }, [horizontal, vertical])

  return useCallback((selected: HTMLButtonElement | null) => {
    if (!selected || !followSelection.current) return
    followSelection.current = false
    selected.focus({ preventScroll: true })
  }, [])
}
