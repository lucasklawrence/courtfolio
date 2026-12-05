/**
 * Keynote-specific behavior the shared skin test doesn't check: every reveal
 * has a static form under reduced motion, fitness numbers carry their rings,
 * and the outro recalls each chapter's headline number. Uses the synthetic
 * fixture only.
 */
import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'
import { parseWrappedYear } from '@/lib/schemas/wrapped'
import { locatePlace } from '@/lib/wrapped/geo'
import { buildSlides, type MapSlide, type Slide } from '@/lib/wrapped/slides'

import { keynoteSkin } from '../keynote'

const story = buildSlides(parseWrappedYear(fixture))

/** Draw `slide` the way the pager does: inside the frame, with the whole story. */
function draw(slide: Slide, slides: readonly Slide[] = story) {
  const { Frame } = keynoteSkin
  return render(
    <Frame slide={slide} slides={slides} index={0} total={slides.length}>
      {keynoteSkin.renderSlide(slide)}
    </Frame>
  )
}

beforeAll(() => {
  // Ask for reduced motion. framer-motion reads this once, on first use.
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
})

describe('keynote skin', () => {
  it.each(story.map(s => [s.id, s] as const))(
    'draws %s at rest under reduced motion',
    (_id, slide) => {
      const { container } = draw(slide)
      const hidden = [...container.querySelectorAll<HTMLElement>('[style]')].filter(
        el => el.style.opacity === '0'
      )
      expect(hidden).toEqual([])
    }
  )

  it('fills the fitness rings in under reduced motion', () => {
    const pushups = story.find(s => s.id === 'fitness-pushups')!
    draw(pushups)
    const rings = screen.getByTestId('keynote-fitness-rings')
    const own = rings.querySelector('[data-testid="ring-fitness-pushups"] circle:last-child')
    expect(own).toHaveAttribute('stroke-dashoffset', '0')
    const later = rings.querySelector('[data-testid="ring-fitness-pullups"] circle:last-child')
    expect(Number(later?.getAttribute('stroke-dashoffset'))).toBeGreaterThan(0)
  })

  it('gives non-fitness numbers no rings', () => {
    draw(story.find(s => s.id === 'coding-commits')!)
    expect(screen.queryByTestId('keynote-fitness-rings')).toBeNull()
  })

  it('recalls each chapter headline on the outro', () => {
    draw(story[story.length - 1])
    for (const title of ['Coding', 'Shipping', 'AI', 'Fitness', 'Trips', 'Events', 'Spend']) {
      expect(screen.getByText(title)).toBeInTheDocument()
    }
  })

  it('plots placed trips and lists at most six', () => {
    const places = [
      'Chicago',
      'Boston',
      'Tokyo',
      'Denver',
      'Seattle',
      'Austin',
      'Miami',
      'Nowhere In Particular',
    ]
    const map: MapSlide = {
      id: 'trips-map',
      kind: 'map',
      chapter: 'trips',
      title: 'Where you went',
      places: places.map((place, i) => ({
        place,
        points: locatePlace(place),
        start: `2026-0${i + 1}-01`,
        end: `2026-0${i + 1}-03`,
        nights: i + 1,
        nightsInYear: i + 1,
      })),
    }
    const { container } = draw(map, [...story, map])
    expect(container.querySelectorAll('circle[r]').length).toBeGreaterThanOrEqual(6)
    expect(container.querySelectorAll('li')).toHaveLength(6)
    expect(screen.getByText('+2 more')).toBeInTheDocument()
  })
})
