/**
 * Every skin draws every slide kind, inside its own frame, and survives being
 * paged through by the real pager. The story comes from the synthetic fixture,
 * plus a map slide whose places the gazetteer knows, since the fixture's
 * sample places plot nowhere.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'
import { parseWrappedYear } from '@/lib/schemas/wrapped'
import { buildSlides, type MapSlide, type Slide, type SlideKind } from '@/lib/wrapped/slides'
import { locatePlace } from '@/lib/wrapped/geo'

import { WrappedPager } from '../WrappedPager'
import { ALL_SKINS } from '.'

/** Every slide kind; a new kind must be added here and drawn by every skin. */
const ALL_KINDS: readonly SlideKind[] = [
  'intro',
  'chapter',
  'big-number',
  'ranking',
  'distribution',
  'streak',
  'map',
  'timeline',
  'series',
  'outro',
]

const story = buildSlides(parseWrappedYear(fixture))

/** A map slide with places on it, to exercise a skin's plotting. */
const plottedMap: MapSlide = {
  id: 'trips-map-plotted',
  kind: 'map',
  chapter: 'trips',
  title: 'Where you went',
  places: ['Chicago', 'Boston / Providence', 'Tokyo', 'Nowhere In Particular'].map((place, i) => ({
    place,
    points: locatePlace(place),
    start: `2026-0${i + 1}-01`,
    end: `2026-0${i + 1}-04`,
    nights: 3,
    nightsInYear: 3,
  })),
}

const slides: Slide[] = [...story, plottedMap]

beforeAll(() => {
  // jsdom has no matchMedia; skins may read prefers-reduced-motion.
  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  }
})

it('the fixture story covers every slide kind', () => {
  expect(new Set(story.map(s => s.kind))).toEqual(new Set(ALL_KINDS))
})

describe.each(ALL_SKINS.map(skin => [skin.id, skin] as const))('%s skin', (_id, skin) => {
  it.each(slides.map(s => [s.id, s] as const))('draws %s', (_slideId, slide) => {
    const { Frame } = skin
    const { container } = render(
      <Frame slide={slide} slides={slides} index={0} total={slides.length}>
        {skin.renderSlide(slide)}
      </Frame>
    )
    expect(container.textContent?.trim().length ?? 0).toBeGreaterThan(0)
  })

  it('pages from the intro to the outro in the pager', () => {
    render(<WrappedPager slides={story} skinId={skin.id} />)
    const next = screen.getByRole('button', { name: 'Next slide' })
    for (let i = 1; i < story.length; i++) fireEvent.click(next, { detail: 1 })
    expect(screen.getByTestId('wrapped-slide')).toHaveAttribute('data-slide-kind', 'outro')
  })
})
