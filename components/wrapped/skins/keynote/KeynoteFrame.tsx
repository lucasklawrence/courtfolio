'use client'

import type { JSX } from 'react'

import type { SkinFrameProps } from '@/lib/wrapped/skin'
import { CHAPTER_TITLES } from '@/lib/wrapped/slides'

import { KeynoteStoryContext } from './story'

/**
 * The stage: black, with a faint wash of light from above, and nothing else.
 * Content slides carry their chapter's name, small, just below the pager's
 * progress bar. Each slide mounts afresh (keyed by id) so its reveals replay
 * when it is paged to.
 *
 * Type is the site's Geist (a freely licensed grotesk, loaded once in the
 * root layout through `next/font/google`), with a neutral grotesk fallback.
 */
export function KeynoteFrame({ slide, slides, children }: SkinFrameProps): JSX.Element {
  const eyebrow = slide.chapter && slide.kind !== 'chapter' ? CHAPTER_TITLES[slide.chapter] : null
  return (
    <KeynoteStoryContext.Provider value={slides}>
      <div
        data-testid="keynote-frame"
        className="relative flex h-full w-full flex-col overflow-hidden bg-black text-white antialiased"
        style={{ fontFamily: 'var(--font-geist-sans), "Helvetica Neue", Arial, sans-serif' }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-2/3 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_65%)]"
        />
        {eyebrow && (
          <p className="absolute inset-x-0 top-12 text-center text-[11px] font-medium uppercase tracking-[0.35em] text-neutral-500 sm:top-14 sm:text-xs">
            {eyebrow}
          </p>
        )}
        <div
          key={slide.id}
          className="@container relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pb-10 pt-20 sm:px-12 sm:pb-12 sm:pt-20"
        >
          {children}
        </div>
      </div>
    </KeynoteStoryContext.Provider>
  )
}
