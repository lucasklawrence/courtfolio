'use client'

import { AnimatePresence } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRoomPaused } from '@/components/court/RoomFrame'
import { RoomCompanion } from '@/components/court/RoomCompanion'
import { isExternalHref, TradeCard, type TradeCardProps } from './TradeCard'
import styles from './Binder.module.css'
import { ProjectDetail } from './ProjectDetail'
import { isGymEnabled, isWeightRoomEnabled } from '@/lib/feature-flags'

/**
 * Slug of the card whose destination is feature-flagged, and the check that
 * says whether that destination exists (#345).
 *
 * The Training Facility card's only `href` is the tracking hub, which 404s
 * unless the Gym or the Weight Room is published. Advertising it while it is
 * dark is the binder's version of a door into a wall — the same rule the
 * lobby doors and the scene doors follow.
 */
const FLAGGED_PROJECT = {
  slug: 'training-facility',
  isLive: () => isGymEnabled() || isWeightRoomEnabled(),
} as const

const projects: TradeCardProps[] = [
  {
    name: 'Courtfolio',
    slug: 'courtfolio',
    tagline: 'This site — a basketball-themed portfolio that plays like a game',
    stack: ['Next.js', 'SVG', 'Framer Motion', 'Tailwind CSS'],
    impact: 'Interactive showcase of work and creativity',
    year: 2025,
    moment: 'Mapped the entire site onto a basketball court and themed rooms with SVGs',
    featured: true,
    href: '/',
  },
  {
    name: 'Training Facility',
    slug: 'training-facility',
    tagline: 'Every set and every class, tracked without a fitness app',
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Postgres RLS'],
    impact: 'One Postgres database replacing three fitness apps',
    year: 2026,
    moment: 'Badges are never stored — the whole wall recomputes from the log on every visit',
    // Flagged experimental rather than featured: the data surfaces are solid,
    // but the illustrated room scenes are still being designed.
    experimental: true,
    href: '/training-facility/tracking',
  },
  {
    name: 'GitLab Management Portal',
    slug: 'gitlab-portal',
    tagline: 'Visualize GitLab project plans with trees, swimlanes, and Gantt charts',
    stack: ['Next.js', 'TypeScript', 'React', 'Tailwind CSS', 'Material UI', 'Vitest'],
    impact:
      'Streamlines planning by transforming GitLab epics and issues into interactive trees and timelines',
    year: 2025,
    moment:
      'Built a dependency-aware Gantt chart and tree view with milestone filtering and progress tracking',
    featured: true,
  },
  {
    name: 'Dad Memorial Site',
    slug: 'dad-memorial',
    tagline: 'A tribute to the greatest influence on the man I’ve become',
    stack: ['Next.js', 'TypeScript', 'React', 'Tailwind CSS', 'Supabase'],
    impact:
      'Honors my dad’s life with a Memory Wall and Letter section — a place for our family to contribute, share, and remember together',
    year: 2025,
    moment:
      'Shipped a respectful, low-friction flow for posting memories with admin review (Supabase Auth + RLS) and crafted elegant letter/tribute card components with subtle motion.',
    featured: true,
    href: 'https://flolawrence.life',
  },
  {
    name: 'Bars of the Day',
    slug: 'bars-of-the-day',
    tagline: 'Daily rap bars with style',
    stack: ['Next.js', 'Tailwind', 'Supabase'],
    impact: 'Daily creative expression and portfolio flair',
    year: 2025,
    moment: 'Displays one rap bar per day with archive view',
    featured: true,
    href: 'https://barsoftheday.com',
  },
  {
    name: 'R-Learning Snake',
    slug: 'r-learning-snake',
    tagline: 'Snake that learns through reinforcement',
    stack: ['Python', 'PyGame', 'Reinforcement Learning'],
    impact: 'Taught an AI agent to master classic Snake via trial and error',
    year: 2019,
    moment: 'The agent starts clueless and learns to survive and grow over time',
    featured: true,
  },
  {
    name: 'OCR Document Scanner',
    slug: 'ocr-scanner',
    tagline: 'Realtime document OCR pipeline on DSP hardware',
    stack: ['C', 'TI DSP Board', 'Image Processing'],
    impact:
      'Senior capstone at UCLA — built a full embedded pipeline for document classification and OCR',
    year: 2016,
    moment:
      'Captured document images on board, ran preprocessing, and extracted structured text via embedded logic',
    featured: false,
    legacy: true,
  },
  {
    name: 'Skip Trace Portal',
    slug: 'skip-trace',
    tagline: 'Case management for legal research',
    stack: ['Next.js', 'Supabase', 'React'],
    impact: 'MVP for internal team',
    year: 2025,
    moment: 'Replacing email + spreadsheet workflow',
    status: 'in-progress',
  },
  {
    name: 'Fantasy Football AI',
    slug: 'fantasy-football-ai',
    tagline: 'AI-driven draft & weekly picks',
    stack: ['Python', 'React', 'ML'],
    impact: 'Won 2024 league',
    year: 2025,
    moment: 'Predict breakout players weekly',
    status: 'coming-soon',
  },
]

const sections = ['All', 'Featured', 'In the lab'] as const

function pageNumber(n: number) {
  return String(n + 1).padStart(2, '0')
}

/** A browsable scouting binder with a complete index and corresponding illustrated prints. */
export const ProjectGallery = () => {
  const paused = useRoomPaused()
  const [section, setSection] = useState<(typeof sections)[number]>('All')
  const [page, setPage] = useState(0)
  const index = useRef<HTMLOListElement>(null)
  const swiped = useRef(false)
  const gesture = useRef<{ x: number; y: number } | null>(null)
  const readButton = useRef<HTMLButtonElement>(null)
  const gallery = useRef<HTMLDivElement>(null)

  // Read at render rather than module scope: the flags are inlined at build
  // time, but keeping the call here means a test can stub the env per case.
  const availableProjects = projects.filter(
    project => project.slug !== FLAGGED_PROJECT.slug || FLAGGED_PROJECT.isLive()
  )
  const visibleProjects = availableProjects.filter(project => {
    if (section === 'Featured') return project.featured
    if (section === 'In the lab') return project.experimental || project.status
    return true
  })
  const count = visibleProjects.length
  const current = visibleProjects[page]

  function turn(delta: number) {
    setPage(previous => (previous + delta + count) % count)
  }

  // Slug of the project whose detail overlay is open, or null when none is.
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [animateExit, setAnimateExit] = useState(false)
  const selectedProject = visibleProjects.find(project => project.slug === selectedSlug) ?? null

  // The card button that opened the overlay, so focus can be restored to it on
  // close. The card passes its button element directly (rather than us reading
  // `document.activeElement`) because Safari/Firefox don't focus a button on
  // mouse click, and because the gallery is marked `inert` on open — which would
  // blur the trigger before the dialog could capture it.
  const triggerRef = useRef<HTMLElement | null>(null)
  const openProject = (slug: string, trigger: HTMLElement) => {
    triggerRef.current = trigger
    setAnimateExit(false)
    setSelectedSlug(slug)
  }
  // A stable callback keeps the dialog's focus and scroll lock intact on re-render.
  const closeProject = useCallback(() => setSelectedSlug(null), [])

  // Arrow keys work on entry and while browsing the binder. Leave the other
  // room controls and the detail dialog alone. Focus follows the highlighted
  // project so Enter always opens the entry that the player can see.
  useEffect(() => {
    if (selectedProject) return
    const turnPage = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.defaultPrevented
      )
        return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const focused = document.activeElement
      if (focused !== document.body && !gallery.current?.contains(focused)) return
      event.preventDefault()
      const next = (page + (event.key === 'ArrowRight' ? 1 : -1) + count) % count
      setPage(next)
      if (index.current?.contains(focused))
        index.current.children[next].querySelector('button')?.focus()
      else readButton.current?.focus()
    }
    document.addEventListener('keydown', turnPage)
    return () => document.removeEventListener('keydown', turnPage)
  }, [page, count, selectedProject])

  return (
    <div className={styles.desk}>
      <div
        ref={gallery}
        data-testid="gallery-content"
        inert={selectedProject ? true : undefined}
        className={styles.binder}
      >
        <div className={styles.tabs} role="group" aria-label="Project sections">
          {sections.map(label => (
            <button
              key={label}
              type="button"
              aria-pressed={section === label}
              onClick={() => {
                setSection(label)
                setPage(0)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <RoomCompanion className={styles.zoe} paused={paused} facing="left" />

        <div className={styles.book}>
          <div className={styles.sheet}>
            <div aria-live="polite" aria-atomic="true" className={styles.preview}>
              {/* Size the page to its longest print, so turning it never moves the controls. */}
              {availableProjects.map(project => (
                <TradeCard key={project.slug} project={project} active={current === project} />
              ))}
            </div>
            <div className={styles.controls}>
              <button type="button" aria-label="Previous project" onClick={() => turn(-1)}>
                ‹ Prev
              </button>
              <button
                ref={readButton}
                className={styles.read}
                type="button"
                aria-label={`Read ${current.name} notes`}
                aria-haspopup="dialog"
                onPointerDown={e => {
                  swiped.current = false
                  gesture.current =
                    e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null
                  if (gesture.current) e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerCancel={() => {
                  gesture.current = null
                }}
                onPointerUp={e => {
                  const start = gesture.current
                  gesture.current = null
                  if (!start) return
                  const dx = e.clientX - start.x
                  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(e.clientY - start.y)) {
                    swiped.current = true
                    turn(dx < 0 ? 1 : -1)
                  }
                }}
                onClick={event => {
                  // The button also covers the print. Some browsers synthesize a
                  // click on release after swiping. A keyboard click is always valid.
                  if (event.detail !== 0 && swiped.current) return
                  openProject(current.slug, event.currentTarget)
                }}
              >
                Read notes
              </button>
              <button type="button" aria-label="Next project" onClick={() => turn(1)}>
                Next ›
              </button>
            </div>
          </div>

          <div className={styles.spine} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          <section className={styles.index} aria-label="Project index">
            <h2>
              Project index{' '}
              <span>
                {pageNumber(page)} / {count.toString().padStart(2, '0')}
              </span>
            </h2>
            <ol ref={index} data-short={count <= 5}>
              {visibleProjects.map((project, position) => (
                <li
                  key={project.slug}
                  data-current={position === page}
                  onPointerEnter={event => {
                    if (event.pointerType === 'mouse') setPage(position)
                  }}
                  onFocus={() => setPage(position)}
                >
                  <button
                    type="button"
                    aria-label={`Open ${project.name} details`}
                    aria-current={position === page ? 'true' : undefined}
                    aria-haspopup="dialog"
                    onClick={event => {
                      setPage(position)
                      openProject(project.slug, event.currentTarget)
                    }}
                  >
                    <span>{pageNumber(position)}</span>
                    {project.name}
                  </button>
                  {isExternalHref(project.href) && (
                    <a
                      href={project.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${project.name} project (opens in new tab)`}
                    >
                      ↗
                    </a>
                  )}
                </li>
              ))}
            </ol>
            <p className={styles.help}>
              <kbd>←</kbd> <kbd>→</kbd> Turn pages
            </p>
          </section>
        </div>
      </div>

      {/* A dismissal can arrive while LazyMotion is loading. Unmount an interrupted
          opening directly so an unfinished fade cannot retain a closed dialog. */}
      {(selectedProject || animateExit) && (
        <AnimatePresence>
          {selectedProject && (
            <ProjectDetail
              key={selectedProject.slug}
              project={selectedProject}
              onClose={closeProject}
              onEntered={() => setAnimateExit(true)}
              returnFocusTo={triggerRef}
            />
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
