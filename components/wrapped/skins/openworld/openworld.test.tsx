/**
 * The Open World skin's city logic: which districts exist, which are
 * cleared at each point in the story, how trips are projected, and that
 * the HUD and maps draw only the districts the story has. Uses the
 * synthetic fixture only.
 */
import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'
import { parseWrappedYear } from '@/lib/schemas/wrapped'
import { buildSlides, type Slide } from '@/lib/wrapped/slides'

import { openworldSkin } from '../openworld'
import { CityMap } from './CityMap'
import { repTitle } from './Hud'
import { cityProgress, districtStatus, storyChapters } from './progress'
import { fitEquirectangular, waypointRadius } from './project'

const story = buildSlides(parseWrappedYear(fixture))

beforeAll(() => {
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

/** A three-chapter story small enough to reason about by hand. */
const tiny: Slide[] = [
  {
    id: 'intro',
    kind: 'intro',
    chapter: null,
    year: 2026,
    asOf: '2026-11-08T20:00:00Z',
    chapters: ['coding', 'trips'],
  },
  { id: 'coding-title', kind: 'chapter', chapter: 'coding', title: 'Coding' },
  {
    id: 'coding-commits',
    kind: 'big-number',
    chapter: 'coding',
    label: 'commits',
    value: 3,
    format: 'count',
  },
  { id: 'trips-title', kind: 'chapter', chapter: 'trips', title: 'Trips' },
  {
    id: 'outro',
    kind: 'outro',
    chapter: null,
    year: 2026,
    asOf: '2026-11-08T20:00:00Z',
    chapters: ['coding', 'trips'],
  },
]

describe('cityProgress', () => {
  it('lists the chapters with slides, in story order', () => {
    expect(storyChapters(tiny)).toEqual(['coding', 'trips'])
    const intro = story[0]
    expect(intro.kind).toBe('intro')
    if (intro.kind === 'intro') expect(storyChapters(story)).toEqual(intro.chapters)
  })

  it('clears a chapter only once the viewer is past its last slide', () => {
    expect(cityProgress(tiny, 0)).toEqual({
      chapters: ['coding', 'trips'],
      cleared: [],
      current: null,
    })
    expect(cityProgress(tiny, 2)).toMatchObject({ cleared: [], current: 'coding' })
    expect(cityProgress(tiny, 3)).toMatchObject({ cleared: ['coding'], current: 'trips' })
    expect(cityProgress(tiny, 4)).toMatchObject({ cleared: ['coding', 'trips'], current: null })
  })

  it('clamps an out-of-range index', () => {
    expect(cityProgress(tiny, 99).cleared).toEqual(['coding', 'trips'])
    expect(cityProgress(tiny, -5).current).toBeNull()
  })

  it('gives each district a status', () => {
    const p = cityProgress(tiny, 3)
    expect(districtStatus(p, 'coding')).toBe('cleared')
    expect(districtStatus(p, 'trips')).toBe('current')
    expect(districtStatus(cityProgress(tiny, 1), 'trips')).toBe('upcoming')
    expect(districtStatus(p, 'trips', true)).toBe('idle')
  })
})

describe('fitEquirectangular', () => {
  it('keeps every point inside the padded box', () => {
    const pts = [
      { lat: 41.9, lng: -87.6 },
      { lat: 35.7, lng: 139.7 },
      { lat: 42.4, lng: -71.1 },
    ]
    const project = fitEquirectangular(pts, 320, 180, 20)
    for (const p of pts) {
      const { x, y } = project(p)
      expect(x).toBeGreaterThanOrEqual(20 - 1e-9)
      expect(x).toBeLessThanOrEqual(300 + 1e-9)
      expect(y).toBeGreaterThanOrEqual(20 - 1e-9)
      expect(y).toBeLessThanOrEqual(160 + 1e-9)
    }
    // North is up, east is right.
    expect(project({ lat: 42.4, lng: -71.1 }).y).toBeLessThan(project({ lat: 35.7, lng: 139.7 }).y)
    expect(project({ lat: 35.7, lng: 139.7 }).x).toBeGreaterThan(
      project({ lat: 41.9, lng: -87.6 }).x
    )
  })

  it('centres a single point and maps nothing to the centre', () => {
    expect(fitEquirectangular([{ lat: 10, lng: 10 }], 320, 180, 20)({ lat: 10, lng: 10 })).toEqual({
      x: 160,
      y: 90,
    })
    expect(fitEquirectangular([], 320, 180, 20)({ lat: 50, lng: 50 })).toEqual({ x: 160, y: 90 })
  })

  it('sizes waypoints by nights, with a floor', () => {
    expect(waypointRadius(0, 10)).toBe(3)
    expect(waypointRadius(10, 10)).toBe(9)
    expect(waypointRadius(5, 0)).toBe(3)
  })
})

describe('the city', () => {
  it('draws only the districts the story has', () => {
    const { container } = render(<CityMap progress={cityProgress(tiny, 3)} />)
    const drawn = [...container.querySelectorAll('[data-district]')].map(g =>
      g.getAttribute('data-district')
    )
    expect(drawn).toEqual(['coding', 'trips'])
    expect(container.querySelector('[data-district="coding"]')).toHaveAttribute(
      'data-status',
      'cleared'
    )
    expect(container.querySelector('[data-district="trips"]')).toHaveAttribute(
      'data-status',
      'current'
    )
  })

  it('marks every district cleared on the outro', () => {
    const outro = tiny[tiny.length - 1]
    const { Frame } = openworldSkin
    render(
      <Frame slide={outro} slides={tiny} index={tiny.length - 1} total={tiny.length}>
        {openworldSkin.renderSlide(outro)}
      </Frame>
    )
    expect(screen.getByTestId('ow-rep')).toHaveTextContent('2/2')
    expect(screen.queryByTestId('ow-minimap')).toBeNull()
    expect(screen.getAllByText('CLEARED')).toHaveLength(2)
  })

  it('shows the minimap and partial rep mid-story', () => {
    const { Frame } = openworldSkin
    render(
      <Frame slide={tiny[3]} slides={tiny} index={3} total={tiny.length}>
        {openworldSkin.renderSlide(tiny[3])}
      </Frame>
    )
    expect(screen.getByTestId('ow-minimap')).toBeInTheDocument()
    expect(screen.getByTestId('ow-rep')).toHaveTextContent('1/2')
  })

  it('names rep levels', () => {
    expect(repTitle(0)).toBe('New in town')
    expect(repTitle(0.5)).toBe('Regular')
    expect(repTitle(1)).toBe('City legend')
  })
})
