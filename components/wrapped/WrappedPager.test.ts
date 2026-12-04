import { describe, expect, it } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'
import { parseWrappedYear } from '@/lib/schemas/wrapped'
import { buildSlides } from '@/lib/wrapped/slides'

import { indexFromHash, segmentsOf } from './WrappedPager'

describe('segmentsOf', () => {
  const slides = buildSlides(parseWrappedYear(fixture))

  it('gives the intro, each chapter, and the outro one segment each', () => {
    const segments = segmentsOf(slides)
    const chapters = slides.filter(s => s.kind === 'chapter').length
    expect(segments).toHaveLength(chapters + 2)
    expect(segments[0]).toEqual({ start: 0, length: 1, chapter: null })
    expect(segments[segments.length - 1]).toEqual({
      start: slides.length - 1,
      length: 1,
      chapter: null,
    })
  })

  it('covers every slide exactly once', () => {
    const total = segmentsOf(slides).reduce((n, s) => n + s.length, 0)
    expect(total).toBe(slides.length)
  })
})

describe('indexFromHash', () => {
  it.each([
    ['', 10, 0],
    ['#slide-1', 10, 0],
    ['#slide-4', 10, 3],
    ['#slide-99', 10, 9],
    ['#slide-0', 10, 0],
    ['#other', 10, 0],
  ])('%j of %i → %i', (hash, total, index) => {
    expect(indexFromHash(hash, total)).toBe(index)
  })
})
