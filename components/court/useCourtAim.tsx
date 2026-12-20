'use client'

import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react'
import { courtLayout, type CourtPoint } from './courtMap'
import { aimAt, rims, type Basket } from './shots'

type AimOptions = {
  enabled: boolean
  onPoint: (point: CourtPoint, end?: Basket) => void
  onShoot: (end: Basket) => void
}

type Press = {
  floor: HTMLDivElement
  id: number
  x: number
  y: number
  timer?: number
  end?: Basket
  aiming?: boolean
}

const holdMs = 250
const brackets = 'M2 9V2H9M15 2H22V9M22 15V22H15M9 22H2V15'

function pointAt(e: PointerEvent<HTMLDivElement>, bounds: DOMRect) {
  return {
    x: (e.clientX - bounds.left) / bounds.width,
    y: (e.clientY - bounds.top) / bounds.height,
  }
}

function basketAt(e: PointerEvent<HTMLDivElement>): Basket {
  const bounds = e.currentTarget.getBoundingClientRect()
  const axis = courtLayout(bounds).inset ? 'y' : 'x'
  const [a, b] = rims(bounds)
  return pointAt(e, bounds)[axis] < (a[axis] + b[axis]) / 2 ? 0 : 1
}

/** Keep floor taps available while a held left mouse button selects a basket for release. */
export function useCourtAim({ enabled, onPoint, onShoot }: AimOptions) {
  const active = useRef<Press | null>(null)
  const [target, setTarget] = useState<{ end: Basket; rim: CourtPoint } | null>(null)

  function cancel() {
    const press = active.current
    if (!press) return
    active.current = null
    window.clearTimeout(press.timer)
    if (press.floor.hasPointerCapture(press.id)) press.floor.releasePointerCapture(press.id)
    if (press.aiming) setTarget(null)
  }

  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || !active.current) return
      e.preventDefault()
      e.stopPropagation()
      cancel()
    }
    const events = new AbortController()
    const { signal } = events
    window.addEventListener('blur', cancel, { signal })
    window.addEventListener('resize', cancel, { signal })
    document.addEventListener('visibilitychange', cancel, { signal })
    window.addEventListener('keydown', escape, { signal, capture: true })
    return () => {
      events.abort()
      cancel()
    }
  }, [enabled])

  function aim(press: Press) {
    if (press.end === undefined) return
    press.aiming = true
    setTarget({ end: press.end, rim: rims(press.floor.getBoundingClientRect())[press.end] })
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || e.target !== e.currentTarget) return
    cancel()
    const floor = e.currentTarget
    const press: Press = { floor, id: e.pointerId, x: e.clientX, y: e.clientY }
    active.current = press
    if (enabled && e.pointerType === 'mouse') {
      floor.setPointerCapture(press.id)
      press.end = basketAt(e)
      press.timer = window.setTimeout(() => aim(press), holdMs)
    }
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const press = active.current
    if (press?.id !== e.pointerId || press.end === undefined) return
    const end = basketAt(e)
    if (press.end === end) return
    press.end = end
    if (press.aiming) aim(press)
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    const press = active.current
    if (press?.id !== e.pointerId) return
    cancel()
    if (press.aiming && enabled) return onShoot(basketAt(e))
    if (e.target !== e.currentTarget || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10)
      return
    const bounds = e.currentTarget.getBoundingClientRect()
    const point = pointAt(e, bounds)
    onPoint(point, aimAt(point, bounds))
  }

  function onPointerCancel(e: PointerEvent<HTMLDivElement>) {
    if (active.current?.id === e.pointerId) cancel()
  }

  const reticle = target && (
    <svg
      aria-hidden="true"
      data-testid="aim-reticle"
      data-end={target.end}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      fill="none"
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        left: target.rim.x * 100 + '%',
        top: target.rim.y * 100 + '%',
        translate: '-50% -50%',
        width: 'clamp(28px, 8cqmin, 80px)',
        zIndex: 2,
      }}
    >
      <path d={brackets} stroke="#190f24" strokeWidth="4" />
      <path d={brackets} stroke="#76fff1" strokeWidth="2" />
    </svg>
  )
  return {
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
      onBlurCapture(e: FocusEvent<HTMLDivElement>) {
        // A station can lose focus to the floor when the same press begins.
        if (e.target === e.currentTarget) cancel()
      },
    },
    reticle,
  }
}
