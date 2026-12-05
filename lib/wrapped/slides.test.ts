/**
 * Tests for the Wrapped slide model. The fixture holds synthetic values only.
 */
import { describe, expect, it } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'
import { parseWrappedYear, type WrappedYear } from '@/lib/schemas/wrapped'

import { buildSlides, CHAPTER_ORDER, hourLabel, longestStreak, type Slide } from './slides'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- test edits reach into any chapter field before the file is parsed
type RawDoc = any

/** A fresh, parsed copy of the fixture, edited by `edit` before parsing. */
function year(edit: (doc: RawDoc) => void = () => {}): WrappedYear {
  const doc: RawDoc = structuredClone(fixture)
  edit(doc)
  return parseWrappedYear(doc)
}

const ids = (slides: Slide[]) => slides.map(s => s.id)
const ofChapter = (slides: Slide[], chapter: string) => slides.filter(s => s.chapter === chapter)

describe('buildSlides', () => {
  it('opens with the intro, ends with the outro, and tells chapters in order', () => {
    const slides = buildSlides(year())
    expect(slides[0].kind).toBe('intro')
    expect(slides[slides.length - 1].kind).toBe('outro')

    const order = slides.filter(s => s.kind === 'chapter').map(s => s.chapter)
    const expected = CHAPTER_ORDER.filter(c => order.includes(c))
    expect(order).toEqual(expected)
    expect(order[0]).toBe('coding')
  })

  it('gives every slide a unique id', () => {
    const list = ids(buildSlides(year()))
    expect(new Set(list).size).toBe(list.length)
  })

  it('opens each chapter with its title card', () => {
    const slides = buildSlides(year())
    for (const chapter of CHAPTER_ORDER) {
      const own = ofChapter(slides, chapter)
      if (own.length > 0) expect(own[0].kind).toBe('chapter')
    }
  })

  it('leaves a pending chapter out entirely, intro and outro lists included', () => {
    const slides = buildSlides(year())
    expect(ofChapter(slides, 'kitchen')).toEqual([])
    const intro = slides[0]
    expect(intro.kind === 'intro' && intro.chapters).not.toContain('kitchen')
  })

  it('leaves an errored chapter out entirely', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.coding = { status: 'error', error: 'RuntimeError: gh api graphql failed' }
      })
    )
    expect(ofChapter(slides, 'coding')).toEqual([])
    expect(slides.find(s => s.kind === 'chapter')?.chapter).toBe('shipping')
  })

  it('drops only the slide whose number is null, not the chapter', () => {
    const before = ids(ofChapter(buildSlides(year()), 'ai'))
    const after = ids(
      ofChapter(
        buildSlides(
          year(d => {
            d.chapters.ai.notional_usd = null
          })
        ),
        'ai'
      )
    )
    expect(before).toContain('ai-notional')
    expect(after).not.toContain('ai-notional')
    expect(after).toEqual(before.filter(id => id !== 'ai-notional'))
  })

  it('shows a real zero from an ok chapter as zero', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.shipping.production_deploys = 0
      })
    )
    const deploys = slides.find(s => s.id === 'shipping-deploys')
    expect(deploys?.kind === 'big-number' && deploys.value).toBe(0)
  })

  it('shows only the ok sections of a partial Fitness chapter', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.fitness.status = 'partial'
        d.chapters.fitness.gyms = {
          status: 'pending',
          pending_reason: 'GOOGLE_CLOUD_PROJECT is not set',
        }
        d.chapters.fitness.weight = { status: 'error', error: 'RuntimeError: boom' }
      })
    )
    const fitness = ids(ofChapter(slides, 'fitness'))
    expect(fitness).toContain('fitness-pushups')
    expect(fitness.some(id => id.startsWith('fitness-gym'))).toBe(false)
    expect(fitness.some(id => id.startsWith('fitness-weight'))).toBe(false)
  })

  it('leaves Fitness out when its rolled-up status is pending, sections and all', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.fitness = { status: 'pending', pending_reason: 'no sources configured' }
      })
    )
    expect(ofChapter(slides, 'fitness')).toEqual([])
  })

  it('keeps the trips of a partial Trips chapter and drops its milestones', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.trips.status = 'partial'
        d.chapters.trips.milestones = { status: 'pending', pending_reason: 'not read' }
      })
    )
    const trips = ids(ofChapter(slides, 'trips'))
    expect(trips).toContain('trips-map')
    expect(trips).not.toContain('trips-milestones')
  })

  it('puts every trip on the map with its nights in the year', () => {
    const map = buildSlides(year()).find(s => s.kind === 'map')
    expect(map?.kind === 'map' && map.places.map(p => [p.place, p.nightsInYear])).toEqual([
      ['Sample Place A', 1],
      ['Sample Place B', 4],
      ['Sample Place C', 2],
    ])
  })

  it('drops a ranking with no rows', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.shipping.by_repo = []
      })
    )
    expect(ids(slides)).not.toContain('shipping-repos')
    expect(ids(slides)).toContain('shipping-deploys')
  })

  it('caps rankings at five rows, largest first', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.shipping.by_repo = Array.from({ length: 8 }, (_, i) => ({
          repo: `repo-${i}`,
          deploys: 8 - i,
        }))
      })
    )
    const ranking = slides.find(s => s.id === 'shipping-repos')
    expect(ranking?.kind === 'ranking' && ranking.items.map(i => i.value)).toEqual([8, 7, 6, 5, 4])
  })

  it('continues a long timeline on further slides', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.trips.milestones.milestones = Array.from({ length: 14 }, (_, i) => ({
          date: `2026-01-${String(i + 1).padStart(2, '0')}`,
          what: `Sample milestone ${i + 1}`,
          source: 'fixture',
        }))
      })
    )
    const timelines = slides.filter(s => s.kind === 'timeline')
    expect(timelines.map(s => s.id)).toEqual([
      'trips-milestones',
      'trips-milestones-2',
      'trips-milestones-3',
    ])
    expect(timelines.map(s => (s.kind === 'timeline' ? s.items.length : 0))).toEqual([6, 6, 2])
  })

  it('keeps a negative ranking row and drops a zero one', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.spend.by_category_usd = { travel: 500, refunds: -120, gifts: 0 }
      })
    )
    const ranking = slides.find(s => s.id === 'spend-categories')
    expect(ranking?.kind === 'ranking' && ranking.items).toEqual([
      { label: 'travel', value: 500 },
      { label: 'refunds', value: -120 },
    ])
  })

  it('drops the hour chart when there is no peak hour', () => {
    const slides = buildSlides(
      year(d => {
        d.chapters.coding.peak_hour = null
      })
    )
    expect(ids(slides)).not.toContain('coding-hours')
  })
})

describe('longestStreak', () => {
  it('finds the longest run of consecutive days, earliest on a tie', () => {
    expect(
      longestStreak(['2026-03-01', '2026-03-02', '2026-03-05', '2026-03-06', '2026-03-07'])
    ).toEqual({ days: 3, start: '2026-03-05', end: '2026-03-07' })
    expect(longestStreak(['2026-01-02', '2026-01-01', '2026-01-04', '2026-01-05'])).toEqual({
      days: 2,
      start: '2026-01-01',
      end: '2026-01-02',
    })
  })

  it('crosses month ends', () => {
    expect(longestStreak(['2026-02-27', '2026-02-28', '2026-03-01'])?.days).toBe(3)
  })

  it('is null with no days', () => {
    expect(longestStreak([])).toBeNull()
  })
})

describe('hourLabel', () => {
  it.each([
    [0, '12am'],
    [9, '9am'],
    [12, '12pm'],
    [22, '10pm'],
  ])('%i → %s', (hour, label) => {
    expect(hourLabel(hour)).toBe(label)
  })
})
