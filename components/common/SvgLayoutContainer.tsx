'use client'

import Link from 'next/link'
import React, { useLayoutEffect, useRef } from 'react'
import { MobileSwipeHint } from './MobileSwipeHint'

type Props = {
  /** Phone heading shown beside the unscaled return link. */
  phoneTitle: string
  /** Room artwork, including the desktop title and in-scene navigation. */
  children: React.ReactNode
}

/** Fit the room to the viewport, allowing sideways exploration on portrait phones. */
export function SvgLayoutContainer({ children, phoneTitle }: Props) {
  const scroll = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const scene = scroll.current
    if (!scene) return
    const portrait = window.matchMedia('(max-width: 767px) and (orientation: portrait)')
    const center = () => {
      if (portrait.matches) scene.scrollLeft = (scene.scrollWidth - scene.clientWidth) / 2
    }
    center()
    portrait.addEventListener('change', center)
    return () => portrait.removeEventListener('change', center)
  }, [])

  // WebKit can drop entire links when compositing backdrop blur inside a foreignObject.
  return (
    <div
      ref={scroll}
      className="relative min-h-svh overflow-y-scroll bg-neutral-900 [&_foreignObject_a]:backdrop-filter-none touch-pan-x touch-pan-y touch-pinch-zoom max-md:portrait:h-svh max-md:portrait:min-h-0 max-md:portrait:overflow-x-auto max-md:portrait:overflow-y-hidden max-md:portrait:[--scene:calc(100svh-52px)]"
    >
      <header className="sticky left-0 z-10 hidden h-[52px] w-full items-center gap-3 border-b-2 border-[#43323a] bg-[#171419] px-2 text-[#fff3d8] max-md:portrait:flex">
        <Link
          href="/"
          className="inline-flex h-11 shrink-0 items-center gap-2 border-2 border-[#574752] bg-[#2d2932] px-3 text-sm font-bold shadow-[inset_0_-3px_#17151b] focus-visible:outline-amber-400"
        >
          <span aria-hidden="true" className="text-lg text-[#ffad35]">
            ←
          </span>{' '}
          Home
        </Link>
        <h1 className="text-sm leading-4 font-bold">
          <span>{phoneTitle}</span>
        </h1>
      </header>
      <div className="flex items-center justify-center min-h-[105svh] max-md:portrait:min-h-[var(--scene)] max-md:portrait:items-stretch max-md:portrait:justify-start">
        <div className="relative w-[min(100vw,calc(100svh*1.5))] h-[min(100svh,calc(100vw/1.5))] pointer-coarse:landscape:w-screen pointer-coarse:landscape:h-[100svh] max-md:portrait:w-[calc(var(--scene)*1.5)] max-md:portrait:h-[var(--scene)] max-md:portrait:shrink-0">
          {children}
        </div>
      </div>
      <MobileSwipeHint />
    </div>
  )
}
