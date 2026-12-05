'use client'

import type { JSX } from 'react'

import type { SkinFrameProps } from '@/lib/wrapped/skin'
import { CHAPTER_TITLES } from '@/lib/wrapped/slides'

import { storyYear } from './cards'
import { CHAPTER_JERSEYS } from './chapters'
import { HalfCourtLines, StoryProvider } from './primitives'

const pad2 = (n: number) => String(n).padStart(2, '0')

/**
 * The arena around every slide: a black-to-charcoal night gradient, an
 * orange spotlight, a ghosted half court on the floor, and a centered
 * phone-width stage. The top 48px hold only the pager's progress bar; the
 * chapter and a game-clock style slide counter sit just below it.
 */
export function CourtFrame({ slide, slides, index, total, children }: SkinFrameProps): JSX.Element {
  const year = storyYear(slides)
  const chapter = slide.chapter
  return (
    <StoryProvider slides={slides}>
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-black via-neutral-900 to-black font-sans text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[38%] h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500 opacity-25 blur-3xl"
        />
        <HalfCourtLines className="pointer-events-none absolute -bottom-24 left-1/2 w-[640px] max-w-none -translate-x-1/2 rotate-180 text-white opacity-[0.07]" />

        <div className="relative mx-auto flex h-full w-full max-w-md flex-col px-5 pb-5 pt-12 sm:max-w-lg">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.3em]">
            <span className="truncate text-orange-300/90">
              {chapter
                ? `${CHAPTER_JERSEYS[chapter].emoji} ${CHAPTER_TITLES[chapter]}`
                : '🏀 Court Vision'}
            </span>
            <span className="shrink-0 tabular-nums text-neutral-400">
              {pad2(index + 1)}/{pad2(total)}
            </span>
          </div>
          <div className="flex min-h-0 flex-1 flex-col justify-center py-4">{children}</div>
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-500">
            Court Vision // Wrapped{year === null ? '' : ` ${year}`}
          </p>
        </div>
      </div>
    </StoryProvider>
  )
}
