/**
 * Wrapped's story, as data: a pure function from a parsed numbers file to the
 * ordered slides a skin draws.
 *
 * Every skin (Court Vision, Keynote, Open World) renders the same `Slide[]`,
 * so what is shown, and what is left out, is decided once, here. The rules
 * come from the file itself (see `lib/schemas/wrapped.ts`):
 *
 * - **A gap is never zero.** A `pending` or `error` chapter produces no
 *   slides at all, not even its title card.
 * - **A null number drops one slide.** Inside a chapter that has numbers, a
 *   `null` value removes the slide that would show it and nothing else.
 * - **A partial chapter shows what read cleanly.** Fitness and Trips have
 *   sections; only `ok` sections produce slides.
 * - **Empty rankings drop too.** A ranking with no rows says nothing.
 *
 * Kitchen produces no slides until #503 settles its summary's shape.
 */

import { hasNumbers, type WrappedChapterName, type WrappedYear } from '@/lib/schemas/wrapped'

import { formatShortDate } from './format'
import { locatePlace, type GeoPoint } from './geo'

/** The order chapters are told in: what was built, then life around it. */
export const CHAPTER_ORDER: readonly WrappedChapterName[] = [
  'coding',
  'shipping',
  'ai',
  'fitness',
  'trips',
  'events',
  'kitchen',
  'spend',
]

/** Display title for each chapter. */
export const CHAPTER_TITLES: Record<WrappedChapterName, string> = {
  coding: 'Coding',
  shipping: 'Shipping',
  ai: 'AI',
  fitness: 'Fitness',
  trips: 'Trips',
  events: 'Events',
  kitchen: 'Kitchen',
  spend: 'Spend',
}

/**
 * How a number should be written. Skins format with
 * {@link import('./format').formatValue} so they agree on rounding and units.
 *
 * - `count`: a whole number, with separators.
 * - `usd`: US dollars, no cents.
 * - `miles`: one decimal place.
 * - `lb`: pounds, one decimal place; a signed value is a change.
 * - `multiple`: a ratio, written `12.3×`.
 */
export type NumberFormat = 'count' | 'usd' | 'miles' | 'lb' | 'multiple'

/** Fields every slide has. */
interface SlideBase {
  /** Stable across renders and unique within a story; safe as a React key. */
  id: string
  /** The chapter this slide belongs to; `null` for the intro and outro. */
  chapter: WrappedChapterName | null
}

/** The opening slide. */
export interface IntroSlide extends SlideBase {
  kind: 'intro'
  chapter: null
  /** The calendar year the story covers. */
  year: number
  /** When the numbers were read (ISO 8601, UTC); the story is "as of" this. */
  asOf: string
  /** The chapters that have slides, in story order. */
  chapters: WrappedChapterName[]
}

/** A chapter's title card, before its first content slide. */
export interface ChapterSlide extends SlideBase {
  kind: 'chapter'
  chapter: WrappedChapterName
  /** The chapter's display title. */
  title: string
}

/** One headline number. */
export interface BigNumberSlide extends SlideBase {
  kind: 'big-number'
  chapter: WrappedChapterName
  /** What the number counts, as a short noun phrase ("commits"). */
  label: string
  /** The number itself. Never a stand-in for a gap: gaps drop the slide. */
  value: number
  /** How to write {@link value}. */
  format: NumberFormat
  /** Optional context line under the number. */
  caption?: string
}

/** One row of a {@link RankingSlide}. */
export interface RankingItem {
  /** What is ranked (a repo, a vendor, a city). */
  label: string
  /** Its amount, in the slide's {@link RankingSlide.format}. */
  value: number
}

/** A top-N list, largest first. */
export interface RankingSlide extends SlideBase {
  kind: 'ranking'
  chapter: WrappedChapterName
  /** Heading for the list ("Top repos"). */
  title: string
  /** What each value counts, plural ("commits"). */
  unit: string
  /** How to write each value. */
  format: NumberFormat
  /** At most {@link RANKING_LIMIT} rows, never empty. */
  items: RankingItem[]
}

/** Counts across a fixed set of buckets, such as the 24 hours of a day. */
export interface DistributionSlide extends SlideBase {
  kind: 'distribution'
  chapter: WrappedChapterName
  /** Heading ("When you commit"). */
  title: string
  /** Every bucket, in natural order (hour 0 first), zeros included. */
  buckets: { label: string; value: number }[]
  /** Index of the bucket to emphasize (the peak), or `null` for none. */
  highlight: number | null
  /** Optional context line ("Peak: 10pm"). */
  caption?: string
}

/** The longest run of consecutive days with activity. */
export interface StreakSlide extends SlideBase {
  kind: 'streak'
  chapter: WrappedChapterName
  /** What the days had ("commits"). */
  label: string
  /** Length of the run, in days; at least 1. */
  days: number
  /** First day of the run, `YYYY-MM-DD`. */
  start: string
  /** Last day of the run, `YYYY-MM-DD`. */
  end: string
}

/** One trip on a {@link MapSlide}. */
export interface MapPlace {
  /** Free-text place name from the trips ledger, as written there. */
  place: string
  /**
   * Where it is, from the bundled gazetteer ({@link locatePlace}): one point
   * per recognized stop ("Portland / Eugene" gives two). Empty when the name
   * matched nothing; a skin then lists the trip but doesn't plot it.
   */
  points: GeoPoint[]
  /** First day, `YYYY-MM-DD`. */
  start: string
  /** Last day, `YYYY-MM-DD`. */
  end: string
  /** Nights away on the whole trip. */
  nights: number
  /** Nights that fall inside the story's year (a New Year trip counts in part). */
  nightsInYear: number
}

/** Places visited, for a skin to draw as a map. */
export interface MapSlide extends SlideBase {
  kind: 'map'
  chapter: WrappedChapterName
  /** Heading ("Where you went"). */
  title: string
  /**
   * Every trip, by start date; never empty. Can be long: plot them all, but
   * list at most {@link MAP_LIST_LIMIT} as text.
   */
  places: MapPlace[]
}

/** Dated moments in order. */
export interface TimelineSlide extends SlideBase {
  kind: 'timeline'
  chapter: WrappedChapterName
  /** Heading ("Milestones"). */
  title: string
  /** By date, oldest first; never empty, at most {@link TIMELINE_LIMIT}. */
  items: { date: string; label: string }[]
}

/** A value over time, such as body weight. */
export interface SeriesSlide extends SlideBase {
  kind: 'series'
  chapter: WrappedChapterName
  /** Heading ("Weight"). */
  title: string
  /** How to write each point's value. */
  format: NumberFormat
  /** Oldest first; at least two points. */
  points: { date: string; value: number }[]
  /** Optional context line ("200 → 197 lb"). */
  caption?: string
}

/** The closing slide. */
export interface OutroSlide extends SlideBase {
  kind: 'outro'
  chapter: null
  /** The calendar year the story covers. */
  year: number
  /** When the numbers were read (ISO 8601, UTC). */
  asOf: string
  /** The chapters that had slides, in story order. */
  chapters: WrappedChapterName[]
}

/** One page of the story. Skins switch on `kind`. */
export type Slide =
  | IntroSlide
  | ChapterSlide
  | BigNumberSlide
  | RankingSlide
  | DistributionSlide
  | StreakSlide
  | MapSlide
  | TimelineSlide
  | SeriesSlide
  | OutroSlide

/** Every slide `kind`, for exhaustiveness checks in skins and tests. */
export type SlideKind = Slide['kind']

/** Most rows a ranking shows. */
export const RANKING_LIMIT = 5

/**
 * Most items one timeline slide holds. Slides don't scroll, so a longer
 * timeline continues on further slides ("Milestones, continued").
 */
export const TIMELINE_LIMIT = 6

/**
 * Most trips a skin should list as text on a map slide. A map slide carries
 * every trip so all of them can be plotted, but a slide can't scroll: list the
 * {@link MAP_LIST_LIMIT} longest (by `nightsInYear`) and say how many more.
 */
export const MAP_LIST_LIMIT = 6

/** A chapter's content slides, before ids and the title card are added. */
type Draft = { key: string } & (
  | Omit<BigNumberSlide, 'id' | 'chapter'>
  | Omit<RankingSlide, 'id' | 'chapter'>
  | Omit<DistributionSlide, 'id' | 'chapter'>
  | Omit<StreakSlide, 'id' | 'chapter'>
  | Omit<MapSlide, 'id' | 'chapter'>
  | Omit<TimelineSlide, 'id' | 'chapter'>
  | Omit<SeriesSlide, 'id' | 'chapter'>
)

/**
 * A big-number draft, or nothing when the value is a gap.
 *
 * @param value `null` or `undefined` drops the slide (a gap, never zero).
 */
function big(
  key: string,
  label: string,
  value: number | null | undefined,
  format: NumberFormat,
  caption?: string
): Draft[] {
  if (value === null || value === undefined) return []
  return [{ key, kind: 'big-number', label, value, format, ...(caption ? { caption } : {}) }]
}

/**
 * A ranking draft from rows already ordered largest first, or nothing when
 * empty. Zero rows are dropped (they rank nothing); a negative row, such as a
 * category of net refunds, is kept and sorts last.
 */
function ranking(
  key: string,
  title: string,
  unit: string,
  format: NumberFormat,
  rows: RankingItem[]
): Draft[] {
  const items = rows.filter(r => r.value !== 0).slice(0, RANKING_LIMIT)
  if (items.length === 0) return []
  return [{ key, kind: 'ranking', title, unit, format, items }]
}

/** Rows of a `{ name: count }` record, largest first (ties by name). */
function recordRows(record: Record<string, number>, labelOf = (k: string) => k): RankingItem[] {
  return Object.entries(record)
    .map(([k, v]) => ({ label: labelOf(k), value: v }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
}

/** `0` → `12am`, `13` → `1pm`. */
export function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h}${hour < 12 ? 'am' : 'pm'}`
}

/** Days since the epoch for a `YYYY-MM-DD` date, ignoring time zones. */
function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000)
}

/**
 * The longest run of consecutive dates among `dates`, earliest on a tie.
 *
 * @param dates `YYYY-MM-DD` dates in any order; duplicates are fine.
 * @returns `null` when there are no dates.
 */
export function longestStreak(
  dates: readonly string[]
): { days: number; start: string; end: string } | null {
  const sorted = [...new Set(dates)].sort()
  if (sorted.length === 0) return null
  let best = { days: 1, start: sorted[0], end: sorted[0] }
  let runStart = 0
  for (let i = 1; i <= sorted.length; i++) {
    const continues = i < sorted.length && dayNumber(sorted[i]) - dayNumber(sorted[i - 1]) === 1
    if (continues) continue
    const days = i - runStart
    if (days > best.days) best = { days, start: sorted[runStart], end: sorted[i - 1] }
    runStart = i
  }
  return best
}

/** Gym vendor keys as the warehouse writes them, and how to show them. */
const VENDOR_LABELS: Record<string, string> = {
  lafitness: 'LA Fitness',
  orangetheory: 'Orangetheory',
}

function codingDrafts(c: WrappedYear['chapters']['coding']): Draft[] {
  if (c.status !== 'ok') return []
  const streak = longestStreak(Object.keys(c.daily))
  return [
    ...big(
      'commits',
      'commits',
      c.commits,
      'count',
      `across ${c.repos} ${c.repos === 1 ? 'repo' : 'repos'}`
    ),
    ...big('active-days', 'days with a commit', c.active_days, 'count'),
    ...(streak ? [{ key: 'streak', kind: 'streak' as const, label: 'commits', ...streak }] : []),
    ...ranking(
      'repos',
      'Top repos',
      'commits',
      'count',
      c.by_repo.map(r => ({ label: r.repo, value: r.commits }))
    ),
    ...(c.peak_hour === null
      ? []
      : [
          {
            key: 'hours',
            kind: 'distribution' as const,
            title: 'When you commit',
            buckets: c.by_hour.map((value, hour) => ({ label: hourLabel(hour), value })),
            highlight: c.peak_hour,
            caption: `Peak hour: ${hourLabel(c.peak_hour)}`,
          },
        ]),
    ...(c.busiest_day
      ? big(
          'busiest-day',
          'commits on your busiest day',
          c.busiest_day.commits,
          'count',
          formatShortDate(c.busiest_day.date)
        )
      : []),
  ]
}

function shippingDrafts(c: WrappedYear['chapters']['shipping']): Draft[] {
  if (c.status !== 'ok') return []
  return [
    ...big('deploys', 'production deploys', c.production_deploys, 'count'),
    ...ranking(
      'repos',
      'Shipped most',
      'deploys',
      'count',
      c.by_repo.map(r => ({ label: r.repo, value: r.deploys }))
    ),
  ]
}

function aiDrafts(c: WrappedYear['chapters']['ai']): Draft[] {
  if (c.status !== 'ok') return []
  return [
    ...big('tokens', 'tokens', c.tokens, 'count'),
    ...big(
      'notional',
      'of usage at API prices',
      c.notional_usd,
      'usd',
      'Notional value, not spend'
    ),
    ...big(
      'multiple',
      'value for what you paid',
      c.value_multiple,
      'multiple',
      c.value_multiple_months.length > 0
        ? `Over ${c.value_multiple_months.length} paid ${c.value_multiple_months.length === 1 ? 'month' : 'months'}`
        : undefined
    ),
    ...ranking(
      'models',
      'By model',
      'at API prices',
      'usd',
      c.by_model.map(m => ({ label: m.model, value: m.notional_usd }))
    ),
  ]
}

function fitnessDrafts(c: WrappedYear['chapters']['fitness']): Draft[] {
  if (!hasNumbers(c) || !('gyms' in c)) return []
  const out: Draft[] = []
  const { gyms, strength, otf, outside_runs, weight } = c
  if (gyms.status === 'ok') {
    out.push(...big('gym-visits', 'gym visits', gyms.workouts, 'count'))
    out.push(
      ...ranking(
        'gyms',
        'Where you trained',
        'visits',
        'count',
        recordRows(gyms.by_vendor, k => VENDOR_LABELS[k] ?? k)
      )
    )
  }
  if (strength.status === 'ok') {
    const since = strength.reps_logged_since
      ? `Since ${formatShortDate(strength.reps_logged_since)}`
      : undefined
    out.push(...big('pushups', 'push-ups', strength.pushups, 'count', since))
    out.push(...big('pullups', 'pull-ups', strength.pullups, 'count', since))
  }
  if (otf.status === 'ok') {
    out.push(...big('otf-classes', 'Orangetheory classes', otf.classes, 'count'))
    if (otf.classes) out.push(...big('splat', 'splat points', otf.splat_points, 'count'))
  }
  if (outside_runs.status === 'ok') {
    const runs = outside_runs.runs
    out.push(
      ...big(
        'outside-miles',
        'miles run outside',
        outside_runs.miles,
        'miles',
        runs ? `${runs} ${runs === 1 ? 'run' : 'runs'}` : undefined
      )
    )
  }
  out.push(
    ...big('run-miles', 'miles run in all', c.run_miles_total, 'miles', 'Tread plus outside')
  )
  if (weight.status === 'ok') {
    const caption = `${weight.start.lb} → ${weight.end.lb} lb`
    out.push(...big('weight-change', 'pounds', weight.change_lb, 'lb', caption))
    if (weight.series.length >= 2) {
      out.push({
        key: 'weight-series',
        kind: 'series',
        title: 'Weight',
        format: 'lb',
        points: weight.series.map(p => ({ date: p.date, value: p.lb })),
        caption: `Low: ${weight.low.lb} lb on ${formatShortDate(weight.low.date)}`,
      })
    }
  }
  return out
}

function tripsDrafts(c: WrappedYear['chapters']['trips']): Draft[] {
  if (c.status !== 'ok' && c.status !== 'partial') return []
  const out: Draft[] = [
    ...big(
      'trips',
      c.trips === 1 ? 'trip' : 'trips',
      c.trips,
      'count',
      `${c.nights_away} ${c.nights_away === 1 ? 'night' : 'nights'} away`
    ),
  ]
  if (c.list.length > 0) {
    out.push({
      key: 'map',
      kind: 'map',
      title: 'Where you went',
      places: c.list.map(t => ({
        place: t.place,
        points: locatePlace(t.place),
        start: t.start,
        end: t.end,
        nights: t.nights,
        nightsInYear: t.nights_in_window,
      })),
    })
  }
  const m = c.milestones
  if (m.status === 'ok' && m.milestones.length > 0) {
    const items = [...m.milestones]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(x => ({ date: x.date, label: x.what }))
    // A slide can't scroll, so a long year continues on the next slide.
    for (let page = 0; page * TIMELINE_LIMIT < items.length; page++) {
      out.push({
        key: page === 0 ? 'milestones' : `milestones-${page + 1}`,
        kind: 'timeline',
        title: page === 0 ? 'Milestones' : 'Milestones, continued',
        items: items.slice(page * TIMELINE_LIMIT, (page + 1) * TIMELINE_LIMIT),
      })
    }
  }
  return out
}

function eventsDrafts(c: WrappedYear['chapters']['events']): Draft[] {
  if (c.status !== 'ok') return []
  const s = c.summary
  return [
    ...big('events', s.events === 1 ? 'event' : 'events', s.events, 'count'),
    ...ranking('categories', 'What you saw', 'events', 'count', recordRows(s.by_category)),
    ...(s.top_venue
      ? big(
          'top-venue',
          `events at ${s.top_venue.venue}`,
          s.top_venue.events,
          'count',
          'Your most visited venue'
        )
      : []),
    ...ranking(
      'cities',
      'Cities',
      'events',
      'count',
      s.cities.map(x => ({ label: x.state ? `${x.city}, ${x.state}` : x.city, value: x.events }))
    ),
  ]
}

function spendDrafts(c: WrappedYear['chapters']['spend']): Draft[] {
  if (c.status !== 'ok') return []
  return [
    ...big('total', 'ledgered spend', c.total_usd, 'usd', c.note),
    ...ranking('categories', 'Where it went', 'spent', 'usd', recordRows(c.by_category_usd)),
  ]
}

/** Each chapter's content drafts. Kitchen has none until #503 defines its summary. */
function chapterDrafts(year: WrappedYear, name: WrappedChapterName): Draft[] {
  const c = year.chapters
  switch (name) {
    case 'coding':
      return codingDrafts(c.coding)
    case 'shipping':
      return shippingDrafts(c.shipping)
    case 'ai':
      return aiDrafts(c.ai)
    case 'fitness':
      return fitnessDrafts(c.fitness)
    case 'trips':
      return tripsDrafts(c.trips)
    case 'events':
      return eventsDrafts(c.events)
    case 'kitchen':
      return []
    case 'spend':
      return spendDrafts(c.spend)
  }
}

/**
 * Turn a parsed numbers file into the story's slides: an intro, then each
 * chapter with numbers (a title card and its content, in
 * {@link CHAPTER_ORDER}), then an outro. A chapter with nothing to show is
 * left out entirely.
 */
export function buildSlides(year: WrappedYear): Slide[] {
  const chapters: { name: WrappedChapterName; drafts: Draft[] }[] = []
  for (const name of CHAPTER_ORDER) {
    const drafts = chapterDrafts(year, name)
    if (drafts.length > 0) chapters.push({ name, drafts })
  }
  const names = chapters.map(c => c.name)
  const slides: Slide[] = [
    {
      id: 'intro',
      kind: 'intro',
      chapter: null,
      year: year.year,
      asOf: year.as_of,
      chapters: names,
    },
  ]
  for (const { name, drafts } of chapters) {
    slides.push({
      id: `${name}-title`,
      kind: 'chapter',
      chapter: name,
      title: CHAPTER_TITLES[name],
    })
    for (const { key, ...draft } of drafts) {
      slides.push({ ...draft, id: `${name}-${key}`, chapter: name } as Slide)
    }
  }
  slides.push({
    id: 'outro',
    kind: 'outro',
    chapter: null,
    year: year.year,
    asOf: year.as_of,
    chapters: names,
  })
  return slides
}
