'use client'

import { createContext, useContext } from 'react'

import type { BigNumberSlide, Slide } from '@/lib/wrapped/slides'

/**
 * The whole story, provided by the Keynote frame so a slide can look past
 * itself: the outro lists each chapter's headline number, and a fitness
 * number knows which of the chapter's rings it closes. Empty outside a frame.
 */
export const KeynoteStoryContext = createContext<readonly Slide[]>([])

/** The story around the slide being drawn; empty outside a Keynote frame. */
export function useStory(): readonly Slide[] {
  return useContext(KeynoteStoryContext)
}

/** The fitness chapter's big-number slides, in story order: one ring each. */
export function fitnessNumbers(slides: readonly Slide[]): BigNumberSlide[] {
  return slides.filter(
    (s): s is BigNumberSlide => s.kind === 'big-number' && s.chapter === 'fitness'
  )
}

/** Each chapter's first big-number slide: the number the outro recalls for it. */
export function headlineNumbers(slides: readonly Slide[]): BigNumberSlide[] {
  const seen = new Set<string>()
  const out: BigNumberSlide[] = []
  for (const s of slides) {
    if (s.kind !== 'big-number' || seen.has(s.chapter)) continue
    seen.add(s.chapter)
    out.push(s)
  }
  return out
}
