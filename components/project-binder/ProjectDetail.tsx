'use client'

import { m } from 'framer-motion'
import { useRoomPaused } from '@/components/court/RoomFrame'
import styles from './Binder.module.css'
import { useEffect, useId, useRef, type RefObject } from 'react'
import { CARD_MORPH_SPRING, cardLayoutId } from './cardMorph'
import { isExternalHref, ProjectPrint, projectStatus } from './TradeCard'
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
 * `layoutId` is dropped and the overlay opens immediately.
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
  const reduce = useRoomPaused()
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

  const { name, slug, tagline, stack, impact, year, moment, href } = project
  // External links open in a new tab (↗); internal routes navigate in place (→).
  const external = isExternalHref(href)

  return (
    // Backdrop doubles as the AnimatePresence child: its opacity exit animation
    // keeps the panel mounted long enough to morph back to the card. Clicking it
    // closes; the panel stops propagation so inner clicks don't dismiss.
    <m.div
      className={styles.backdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onAnimationComplete={definition => {
        if (typeof definition === 'object' && 'opacity' in definition && definition.opacity === 1)
          onEntered()
      }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.2 }}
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
        className={styles.detail}
      >
        <div className={styles.stats}>
          <span>{projectStatus(project)}</span>
          <span>{year}</span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close project details">
            ×
          </button>
        </div>
        <ProjectPrint slug={slug} />
        <h2 id={titleId}>{name}</h2>
        <p>{tagline}</p>
        <dl>
          <dt>Impact</dt>
          <dd>{impact}</dd>
          <dt>Lineup</dt>
          <dd>{stack.join(' · ')}</dd>
          <dt>Highlight</dt>
          <dd>{moment}</dd>
        </dl>
        {href && (
          <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            View Project <span aria-hidden="true">{external ? '↗' : '→'}</span>
          </a>
        )}
      </m.div>
    </m.div>
  )
}
