/**
 * The Court Vision skin's drawing math and story helpers, plus the parts of
 * its rendering that depend on the whole story (trading cards, season set),
 * against the synthetic fixture.
 */
import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'
import { parseWrappedYear } from '@/lib/schemas/wrapped'
import { buildSlides, type Slide } from '@/lib/wrapped/slides'

import { courtSkin } from '../court'
import { CARD_STAT_LIMIT, chapterStats, seasonSet, storyChapters, storyYear } from './cards'
import {
  annularSector,
  calendarDays,
  dotRadius,
  fitFontPx,
  fitProjection,
  heatColor,
  HEAT_EMPTY,
  shotZones,
} from './geometry'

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

describe('heatColor', () => {
  it('is the empty fill at or below zero', () => {
    expect(heatColor(0)).toBe(HEAT_EMPTY)
    expect(heatColor(-1)).toBe(HEAT_EMPTY)
    expect(heatColor(Number.NaN)).toBe(HEAT_EMPTY)
  })

  it('runs from deep orange to banner yellow, clamped at the top', () => {
    expect(heatColor(1)).toBe('rgb(253, 224, 71)')
    expect(heatColor(5)).toBe('rgb(253, 224, 71)')
    expect(heatColor(0.5)).toBe('rgb(234, 88, 12)')
  })
})

describe('shotZones', () => {
  it('sweeps from the left corner under the hoop to the right', () => {
    const zones = shotZones(24, 160, 26, 66, 132)
    expect(zones).toHaveLength(24)
    expect(zones[0].labelAt[0]).toBeLessThan(160)
    expect(zones[23].labelAt[0]).toBeGreaterThan(160)
    // Every label sits below the hoop.
    for (const z of zones) expect(z.labelAt[1]).toBeGreaterThan(26)
  })

  it('draws closed ring wedges', () => {
    expect(annularSector(0, 0, 10, 20, 0, Math.PI / 2)).toMatch(/^M20 0 A20 20 0 0 1 .* Z$/)
  })
})

describe('fitProjection', () => {
  it('keeps every point inside the padded box', () => {
    const pts = [
      { lat: 41.9, lng: -87.6 },
      { lat: 35.7, lng: 139.7 },
      { lat: 42.4, lng: -71.1 },
    ]
    const project = fitProjection(pts, 320, 200, 30)
    for (const p of pts) {
      const [x, y] = project(p)
      expect(x).toBeGreaterThanOrEqual(30)
      expect(x).toBeLessThanOrEqual(290)
      expect(y).toBeGreaterThanOrEqual(30)
      expect(y).toBeLessThanOrEqual(170)
    }
    // West stays left, north stays up.
    expect(project(pts[0])[0]).toBeLessThan(project(pts[1])[0])
    expect(project(pts[2])[1]).toBeLessThan(project(pts[1])[1])
  })

  it('centers a lone point', () => {
    expect(fitProjection([{ lat: 10, lng: 20 }], 320, 200)({ lat: 10, lng: 20 })).toEqual([
      160, 100,
    ])
  })
})

it('dotRadius grows with nights, within bounds', () => {
  expect(dotRadius(0)).toBe(4)
  expect(dotRadius(4)).toBeGreaterThan(dotRadius(1))
  expect(dotRadius(1000)).toBe(16)
})

it('calendarDays lays out every day of the year', () => {
  expect(calendarDays(2026)).toHaveLength(365)
  expect(calendarDays(2028)).toHaveLength(366)
  expect(calendarDays(2026).at(-1)).toEqual({ date: '2026-12-31', month: 11, day: 30 })
})

it('fitFontPx shrinks long numbers and caps short ones', () => {
  expect(fitFontPx('3', 300, 104)).toBe(104)
  expect(fitFontPx('1,234,567,890', 300, 104)).toBeLessThan(40)
})

describe('season set', () => {
  it('reads the chapters and year from the story', () => {
    expect(storyChapters(story)).toEqual(
      story.flatMap(s => (s.kind === 'chapter' ? [s.chapter] : []))
    )
    expect(storyYear(story)).toBe(2026)
    expect(storyYear([])).toBeNull()
  })

  it('leads each card with its big numbers, formatted like every skin', () => {
    const coding = chapterStats('coding', story)
    expect(coding[0]).toEqual({ value: '3', label: 'commits' })
    expect(coding.length).toBeLessThanOrEqual(CARD_STAT_LIMIT)
  })

  it('keeps the "since" qualifier on partial-year rep counts', () => {
    const pushups = chapterStats('fitness', story).find(s => s.label.startsWith('push-ups'))
    expect(pushups?.label).toBe('push-ups since May 25')
  })

  it('numbers the cards in story order', () => {
    const set = seasonSet(story)
    expect(set.map(c => c.cardNumber)).toEqual(set.map((_, i) => i + 1))
    expect(new Set(set.map(c => c.setSize))).toEqual(new Set([set.length]))
  })
})

/** Render one slide inside the court frame, with the fixture as the story. */
function renderSlide(slide: Slide) {
  const { Frame } = courtSkin
  return render(
    <Frame slide={slide} slides={story} index={0} total={story.length}>
      {courtSkin.renderSlide(slide)}
    </Frame>
  )
}

it("a chapter's title card is its trading card, with the chapter's stats", () => {
  const title = story.find(s => s.kind === 'chapter' && s.chapter === 'coding')!
  renderSlide(title)
  expect(screen.getByText('#10')).toBeInTheDocument()
  expect(screen.getByText('commits')).toBeInTheDocument()
})

it('the outro deals every chapter into the season set and stat sheet', () => {
  const outro = story.find(s => s.kind === 'outro')!
  renderSlide(outro)
  for (const card of seasonSet(story)) {
    expect(screen.getAllByText(card.title).length).toBeGreaterThanOrEqual(2)
  }
})

it('a big number always exposes its final value to assistive tech', () => {
  const big = story.find(s => s.id === 'coding-commits')!
  renderSlide(big)
  expect(screen.getAllByText('3').some(el => el.classList.contains('sr-only'))).toBe(true)
})
