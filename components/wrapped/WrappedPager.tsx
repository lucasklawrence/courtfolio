'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react'

import type { SkinId } from '@/lib/wrapped/skin'
import type { Slide } from '@/lib/wrapped/slides'

import { getSkin } from './skins'

/** Props for {@link WrappedPager}. */
export interface WrappedPagerProps {
  /** The story, from `buildSlides`; at least the intro and outro. */
  slides: Slide[]
  /** Which skin draws the slides. */
  skinId: SkinId
}

/** Horizontal travel, in CSS pixels, past which a drag is a swipe rather than a tap. */
const SWIPE_PX = 40

/** One progress segment: a run of consecutive slides that share a chapter. */
interface Segment {
  /** First slide index in the run. */
  start: number
  /** Number of slides in the run. */
  length: number
  /** The run's chapter, or `null` for the intro and outro. */
  chapter: Slide['chapter']
}

/** Group slides into progress segments: intro, each chapter, outro. */
export function segmentsOf(slides: readonly Slide[]): Segment[] {
  const out: Segment[] = []
  slides.forEach((slide, i) => {
    const last = out[out.length - 1]
    const sameRun = last && last.chapter === slide.chapter && slide.kind !== 'outro'
    if (sameRun) last.length++
    else out.push({ start: i, length: 1, chapter: slide.chapter })
  })
  return out
}

/**
 * Read `#slide-N` (1-based) into a slide index, clamped to the story.
 *
 * @returns `0` when the hash is missing or not a slide link.
 */
export function indexFromHash(hash: string, total: number): number {
  const match = /^#slide-(\d+)$/.exec(hash)
  if (!match) return 0
  return Math.min(Math.max(Number(match[1]) - 1, 0), total - 1)
}

/**
 * The story pager: phone-first, full screen, one slide at a time.
 *
 * Tap the left third to go back and anywhere else to go on, swipe left or
 * right, or use the arrow keys. Each chapter has a progress segment. The
 * current slide is mirrored to `#slide-N` so a slide can be linked to.
 * Motion (the progress fill) only animates when the viewer has not asked
 * for reduced motion.
 */
export function WrappedPager({ slides, skinId }: WrappedPagerProps): JSX.Element {
  const skin = getSkin(skinId)
  const total = slides.length
  const [index, setIndex] = useState(0)
  const segments = useMemo(() => segmentsOf(slides), [slides])
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)

  const go = useCallback(
    (delta: number) => setIndex(i => Math.min(Math.max(i + delta, 0), total - 1)),
    [total]
  )

  /**
   * Whether a tap-zone click is just the tail of a swipe the container has
   * already handled. Consumes the flag either way. A keyboard activation
   * (`detail` 0) is never a swipe, even if the last pointer gesture was.
   */
  const endsSwipe = (detail: number): boolean => {
    const wasSwipe = swiped.current
    swiped.current = false
    return wasSwipe && detail !== 0
  }

  // Start from a deep link, and follow the back button between slide links.
  useEffect(() => {
    const sync = () => setIndex(indexFromHash(window.location.hash, total))
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [total])

  // Mirror the slide into the URL without adding a history entry per tap.
  // Skipped on mount, where `index` is still 0 and the hash is the source.
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const hash = index === 0 ? '' : `#slide-${index + 1}`
    if (window.location.hash === hash) return
    const url = `${window.location.pathname}${window.location.search}${hash}`
    window.history.replaceState(window.history.state, '', url)
  }, [index])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const slide = slides[index]
  const { Frame } = skin
  const currentSegment = segments.findIndex(s => index >= s.start && index < s.start + s.length)

  return (
    <div
      data-testid="wrapped-pager"
      data-skin={skin.id}
      className="fixed inset-0 select-none overflow-hidden"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={e => {
        pointer.current = { x: e.clientX, y: e.clientY }
        swiped.current = false
      }}
      onPointerUp={e => {
        const start = pointer.current
        pointer.current = null
        if (!start) return
        const dx = e.clientX - start.x
        const dy = e.clientY - start.y
        if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
          swiped.current = true
          go(dx < 0 ? 1 : -1)
        }
      }}
    >
      <div
        data-testid="wrapped-slide"
        data-slide-kind={slide.kind}
        data-slide-index={index}
        // `isolate` keeps any z-index a skin uses inside this layer, so no
        // skin can stack its content over the progress bar or the tap zones.
        className="isolate h-full w-full"
      >
        <Frame slide={slide} slides={slides} index={index} total={total}>
          {skin.renderSlide(slide)}
        </Frame>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex gap-1 px-3 pt-3"
        aria-hidden
      >
        {segments.map((seg, i) => {
          const filled =
            i < currentSegment ? 1 : i > currentSegment ? 0 : (index - seg.start + 1) / seg.length
          const color = skin.progressColor?.(seg.chapter) ?? 'rgba(255,255,255,0.9)'
          return (
            <div
              key={`${seg.chapter ?? 'story'}-${seg.start}`}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
            >
              <div
                className="h-full motion-safe:transition-[width] motion-safe:duration-300"
                style={{ width: `${filled * 100}%`, background: color }}
              />
            </div>
          )
        })}
      </div>

      {/*
        `aria-disabled`, not `disabled`: a disabled control may swallow the
        pointer events a swipe starting over it needs, and `go` already
        clamps at the ends.
      */}
      <button
        type="button"
        aria-label="Previous slide"
        aria-disabled={index === 0}
        className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-w-resize opacity-0 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white aria-disabled:cursor-default"
        onClick={e => {
          if (!endsSwipe(e.detail)) go(-1)
        }}
      />
      <button
        type="button"
        aria-label="Next slide"
        aria-disabled={index === total - 1}
        className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-e-resize opacity-0 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white aria-disabled:cursor-default"
        onClick={e => {
          if (!endsSwipe(e.detail)) go(1)
        }}
      />

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {total}
      </p>
    </div>
  )
}
