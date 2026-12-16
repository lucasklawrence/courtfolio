'use client'

import { m, useReducedMotion } from 'framer-motion'
import Image from 'next/image'
import { useEffect, useId, useRef, type RefObject } from 'react'
import { CARD_MORPH_SPRING, cardLayoutId } from './cardMorph'
import { isExternalHref } from './TradeCard'
import type { TradeCardProps } from './TradeCard'

/** Props for the {@link ProjectDetail} overlay. */
type ProjectDetailProps = {
  /** The project to show, expanded. Shares its `slug` with the originating card. */
  project: TradeCardProps
  /** Called when the user dismisses the overlay (backdrop click, ✕, or Escape). */
  onClose: () => void
  /** Let the gallery animate dismissal once this backdrop has actually faded in. */
  onEntered: () => void
  /**
   * Element to return focus to when the dialog closes (the card that opened it).
   * Captured by {@link ProjectGallery} at click time — `document.activeElement`
   * can't be used here because the gallery is marked `inert` on open, which
   * blurs the trigger before this component's effect runs.
   */
  returnFocusTo?: RefObject<HTMLElement | null>
}

/**
 * Full-screen, dimmed overlay that presents a single project at a larger scale.
 *
 * Mounted by {@link ProjectGallery} inside an `AnimatePresence` while a card is
 * selected. The panel carries the same `layoutId` as its originating
 * {@link TradeCard} ({@link cardLayoutId}), so Framer Motion morphs the card
 * open into this panel and back on close. Under `prefers-reduced-motion` the
 * `layoutId` is dropped, so there is no layout morph — the overlay simply fades
 * (the backdrop's opacity transition, inherited by the panel).
 *
 * While open it behaves as a modal dialog: it locks body scroll, closes on
 * Escape, moves focus to the close button, traps Tab focus within the panel,
 * and restores focus to the element that opened it (the originating card) on
 * close.
 */
export const ProjectDetail = ({
  project,
  onClose,
  onEntered,
  returnFocusTo,
}: ProjectDetailProps) => {
  const reduce = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()

  // Clean up after the gallery has cleared its inert attribute so even an
  // interrupted opening can hand focus back to the triggering card.
  useEffect(() => {
    // Fallback only — prefer the gallery-captured trigger (see `returnFocusTo`).
    const fallbackTrigger = document.activeElement as HTMLElement | null

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      // Keep Tab/Shift+Tab cycling within the dialog so focus can't reach the
      // obscured gallery behind the backdrop.
      const panel = panelRef.current
      if (!panel) return
      const focusables = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      // Read returnFocusTo.current at cleanup (close) time on purpose: focus
      // returns to wherever the trigger ref points when the panel actually
      // closes, not to whatever it was when the panel opened.
      // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional cleanup-time ref read; see comment above
      ;(returnFocusTo?.current ?? fallbackTrigger)?.focus?.()
    }
  }, [onClose, returnFocusTo])

  const { name, slug, tagline, thumbnailUrl, stack, impact, year, moment, href } = project
  // External links open in a new tab (↗); internal routes navigate in place (→).
  const external = isExternalHref(href)

  return (
    // Backdrop doubles as the AnimatePresence child: its opacity exit animation
    // keeps the panel mounted long enough to morph back to the card. Clicking it
    // closes; the panel stops propagation so inner clicks don't dismiss.
    <m.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onAnimationComplete={definition => {
        if (typeof definition === 'object' && 'opacity' in definition && definition.opacity === 1)
          onEntered()
      }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      <m.div
        ref={panelRef}
        layoutId={reduce ? undefined : cardLayoutId(slug)}
        transition={{ layout: CARD_MORPH_SPRING }}
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="project-detail"
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-yellow-400 bg-neutral-900 text-white p-6 shadow-2xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-lg leading-none text-neutral-300 hover:bg-black/60 hover:text-white transition"
        >
          ✕
        </button>

        <div className="w-full aspect-video relative rounded-md overflow-hidden border border-neutral-600 bg-black">
          <Image
            src={thumbnailUrl}
            alt={name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 512px"
          />
        </div>

        <h2 id={titleId} className="mt-5 text-2xl font-bold leading-tight">
          {name}
        </h2>
        <p className="mt-1 text-sm text-neutral-400 italic">{tagline}</p>

        <p className="mt-4 text-sm text-yellow-200">{impact}</p>
        <p className="mt-2 text-xs text-yellow-200/90">
          📅 {year} · ⚙️ {stack.join(', ')}
        </p>
        <p className="mt-3 text-sm text-yellow-100">{moment}</p>

        {href && (
          <a
            href={href}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="mt-6 inline-block rounded-md bg-yellow-400 px-4 py-2 text-sm font-semibold text-neutral-900 hover:bg-yellow-300 transition"
          >
            View Project {external ? '↗' : '→'}
          </a>
        )}
      </m.div>
    </m.div>
  )
}
