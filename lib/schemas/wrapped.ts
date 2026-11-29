/**
 * Zod schemas for the Wrapped numbers file, `wrapped-<year>.json`, schema
 * version 1.
 *
 * The file is written by life's `jobs/wrapped_export.py` (life ADR 0088) and
 * stored verbatim in `public.wrapped_years.doc`
 * (`supabase/migrations/20261128120000_wrapped_years.sql`) by
 * `scripts/import-wrapped.mjs`. These schemas are what a Wrapped surface
 * accepts on read, and the importer runs the same ones before it writes, so a
 * stored file always parses. The types below are inferred from them.
 *
 * Plain Node imports this file directly (the importer is `.mjs`), so it must
 * stay erasable TypeScript: type annotations only, no enums, no namespaces,
 * and no `@/` path aliases.
 *
 * The file's rules, which these schemas carry through:
 * - **A gap is never zero.** Every chapter carries a `status`. A `pending` or
 *   `error` chapter has a reason and no numbers. A number with no rows behind
 *   it is `null` inside an `ok` block, never `0`, so the types say
 *   `number | null` wherever the exporter can write `null`.
 * - **Sectioned chapters.** Fitness has five sources and Trips has one
 *   section (Milestones); each section has its own status, and the chapter's
 *   status rolls them up (`ok` only when every section is, `partial` when some
 *   are).
 * - **Rankings are ordered lists**, largest first.
 *
 * Objects are non-strict (unknown keys are stripped, not rejected), so a field
 * the exporter adds later does not break reading an older file or a newer one.
 * A field it renames or removes does fail validation, loudly, which is the
 * point: bump `schema_version` on the exporter side and add a v2 here.
 *
 * KEEP IN SYNC WITH: life `jobs/wrapped_export.py` (`SCHEMA_VERSION`, the
 * chapter builders).
 */

import { z } from 'zod'

/** The only `schema_version` this module reads. */
export const WRAPPED_SCHEMA_VERSION = 1

const int = z.number().int()
const count = int.nonnegative()
/** A `YYYY-MM-DD` local date. */
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
/** A `YYYY-MM` local month. */
const isoMonth = z.string().regex(/^\d{4}-\d{2}$/)
const sources = z.array(z.string())

// --- gaps ------------------------------------------------------------------

/** A chapter or section whose source is not configured or not built yet. No numbers. */
export const WrappedPendingSchema = z.object({
  status: z.literal('pending'),
  /** Why, in the exporter's words (e.g. which env var or issue it waits on). */
  pending_reason: z.string(),
})

/** A chapter or section whose source failed during the export. No numbers. */
export const WrappedErrorSchema = z.object({
  status: z.literal('error'),
  /** The exception, as `<Type>: <message>`. */
  error: z.string(),
})

/**
 * A single-source block (a whole chapter, or one section of a sectioned
 * chapter): a gap, or its numbers with status `ok`.
 */
function okOrGap<T extends z.ZodRawShape>(shape: T) {
  return z.union([
    WrappedPendingSchema,
    WrappedErrorSchema,
    z.object({ status: z.literal('ok'), ...shape }),
  ])
}
const chapter = okOrGap
const section = okOrGap

// --- coding ----------------------------------------------------------------

/** Coding: default-branch commits across every owned non-fork repo, plus GitHub's own totals. */
export const WrappedCodingSchema = chapter({
  sources,
  /** Commits authored in the year by the `gh` login (agents commit under it too). */
  commits: count,
  /** Days with at least one commit. */
  active_days: count,
  /** Repos with at least one commit. */
  repos: count,
  lines_added: count,
  lines_deleted: count,
  /** Commits per repo, most first. */
  by_repo: z.array(z.object({ repo: z.string(), commits: count })),
  /** 24 entries, local hour 0–23. */
  by_hour: z.array(count).length(24),
  /** 7 entries, Monday first. */
  by_weekday_mon_first: z.array(count).length(7),
  /** 7 rows (Monday first) of 24 hours each. */
  weekday_by_hour: z.array(z.array(count).length(24)).length(7),
  /** Commits per local date, only days with commits. */
  daily: z.record(isoDate, count),
  /** Local hour with the most commits; null when there were no commits. */
  peak_hour: int.min(0).max(23).nullable(),
  /** The single busiest day; null when there were no commits. */
  busiest_day: z.object({ date: isoDate, commits: count }).nullable(),
  /** GitHub's contributionsCollection totals, which count more than default-branch commits. */
  github_totals: z.object({
    commits: count,
    pull_requests: count,
    issues: count,
    reviews: count,
    contributions: count,
  }),
})

// --- ai --------------------------------------------------------------------

/** AI: Claude usage at notional API prices, against what the spend ledger says was paid. */
export const WrappedAiSchema = chapter({
  sources,
  /** First month with any usage; null when there was none. */
  first_month: isoMonth.nullable(),
  tokens: count.nullable(),
  /** Usage priced at public API rates, in USD. Not money spent. */
  notional_usd: z.number().nonnegative().nullable(),
  /** Ledgered Claude spend in USD; null when there is no Claude line at all (not a known $0). */
  claude_paid_usd: z.number().nullable(),
  /** Ledgered spend on other AI vendors in USD; null when there is none. */
  other_ai_paid_usd: z.number().nullable(),
  /**
   * Notional value over Claude spend, across `value_multiple_months` only.
   * Null when nothing was paid: a ratio over no spend is not a number.
   */
  value_multiple: z.number().nullable(),
  /** The completed months with a Claude spend line that the multiple covers. */
  value_multiple_months: z.array(isoMonth),
  by_month: z.record(isoMonth, z.object({ notional_usd: z.number(), tokens: count })),
  /** Notional USD per model, most first. */
  by_model: z.array(z.object({ model: z.string(), notional_usd: z.number() })),
})

// --- fitness ---------------------------------------------------------------

/** Gym check-ins per vendor, from the warehouse. */
export const WrappedGymsSchema = section({
  source: z.string(),
  /** Total visits; null when there were none. */
  workouts: count.nullable(),
  by_vendor: z.record(z.string(), count),
  /** Visits per vendor per month. */
  by_month: z.record(isoMonth, z.record(z.string(), count)),
})

/** Weight Room sets and reps. Rep logging started mid-year, so surfaces must say "since". */
export const WrappedStrengthSchema = section({
  source: z.string(),
  /** First day a set was logged in the year; a surface says "since <date>", not "this year". */
  reps_logged_since: isoDate.nullable(),
  /** Null when no sets were logged at all ("unknown", never "zero push-ups"). */
  pushups: count.nullable(),
  pullups: count.nullable(),
  other_reps: count.nullable(),
  sets: count.nullable(),
  /** Per exercise display name, most reps first. */
  reps_by_exercise: z.array(z.object({ exercise: z.string(), reps: count, sets: count })),
  /** Reps per month per exercise display name. */
  reps_by_month: z.record(isoMonth, z.record(z.string(), count)),
})

/**
 * OrangeTheory class performance. With no classes, the section is only
 * `{ source, classes: null }`, so every other field is optional.
 */
export const WrappedOtfSchema = section({
  source: z.string(),
  classes: count.nullable(),
  /** Classes per class type (`unknown` when the type was not resolved). */
  class_types: z.record(z.string(), count).optional(),
  treadmill_miles: z.number().nonnegative().optional(),
  row_miles: z.number().nonnegative().optional(),
  calories: count.optional(),
  splat_points: count.optional(),
})

/** Outdoor runs from `cardio_sessions` with a usable distance. */
export const WrappedOutsideRunsSchema = section({
  source: z.string(),
  /** Null when there were no runs. */
  runs: count.nullable(),
  miles: z.number().nonnegative().nullable(),
})

const weighIn = z.object({ date: isoDate, lb: z.number().positive() })

/** Body weight, in pounds. Pending whenever there were no weigh-ins, so never empty when `ok`. */
export const WrappedWeightSchema = section({
  source: z.string(),
  start: weighIn,
  end: weighIn,
  /** The lowest reading (earliest on a tie). */
  low: weighIn,
  /** `end.lb - start.lb`; negative is a loss. */
  change_lb: z.number(),
  /** Every reading in the year, oldest first. */
  series: z.array(weighIn),
})

const fitnessShape = {
  gyms: WrappedGymsSchema,
  strength: WrappedStrengthSchema,
  otf: WrappedOtfSchema,
  outside_runs: WrappedOutsideRunsSchema,
  weight: WrappedWeightSchema,
  /** Treadmill plus outdoor miles; null unless both halves were read. */
  run_miles_total: z.number().nonnegative().nullable(),
}

/**
 * Fitness: five sections. The chapter's own status is rolled up from them,
 * so even a `pending` or `error` Fitness chapter can carry its sections; only
 * a failure in the chapter builder itself produces a bare gap.
 */
export const WrappedFitnessSchema = z.union([
  WrappedPendingSchema,
  WrappedErrorSchema,
  z.object({ status: z.enum(['ok', 'partial', 'pending', 'error']), ...fitnessShape }),
])

// --- shipping --------------------------------------------------------------

/** Shipping: successful production deployments across owned repos. */
export const WrappedShippingSchema = chapter({
  sources,
  production_deploys: count,
  /** Deploys per repo, most first. */
  by_repo: z.array(z.object({ repo: z.string(), deploys: count })),
})

// --- trips -----------------------------------------------------------------

/** Milestones from life's `docs/milestones.yml`: what happened, and counts as last read. */
export const WrappedMilestonesSchema = section({
  source: z.string(),
  /** Things that happened in the year, by date. */
  milestones: z.array(z.object({ date: isoDate, what: z.string(), source: z.string() })),
  /** Each count's latest reading taken in the year, by name. */
  counts: z.array(
    z.object({
      as_of: isoDate,
      what: z.string(),
      value: z.number(),
      detail: z.string().nullable(),
      source: z.string(),
    })
  ),
})

/** Trips: life's trips ledger, plus the Milestones section. */
export const WrappedTripsSchema = z.union([
  WrappedPendingSchema,
  WrappedErrorSchema,
  z.object({
    /** `partial` when Milestones is pending or failed; the trips themselves are always read. */
    status: z.enum(['ok', 'partial']),
    sources,
    trips: count,
    /** Nights away that fall inside the year (a trip across New Year counts in part). */
    nights_away: count,
    /** Every trip overlapping the year, by start date. */
    list: z.array(
      z.object({
        place: z.string(),
        start: isoDate,
        end: isoDate,
        nights: count,
        nights_in_window: count,
      })
    ),
    milestones: WrappedMilestonesSchema,
  }),
])

// --- spend -----------------------------------------------------------------

/** Spend: ledgered spend only (not a card total), at monthly grain. */
export const WrappedSpendSchema = chapter({
  sources,
  /** Null when the ledger has no lines in the year. */
  total_usd: z.number().nullable(),
  by_category_usd: z.record(z.string(), z.number()),
  by_month_usd: z.record(isoMonth, z.number()),
  /** The exporter's caveat about what the total covers; show it with the number. */
  note: z.string(),
})

// --- courtfolio chapters ---------------------------------------------------

/**
 * Events: `wrapped_events_summary` from courtfolio's own database (#502),
 * embedded verbatim by the exporter.
 */
export const WrappedEventsSummarySchema = z.object({
  year: int,
  events: count,
  by_category: z.record(z.string(), count),
  top_venue: z.object({ venue: z.string(), events: count }).nullable(),
  cities: z.array(z.object({ city: z.string(), state: z.string().nullable(), events: count })),
  busiest_month: z.object({ month: isoMonth, events: count }).nullable(),
  /** Share of events (0–1) where the tickets were free or transferred in. */
  free_ticket_rate: z.number().min(0).max(1).nullable(),
  cost_total: z.number().nonnegative().nullable(),
  cost_per_event: z.number().nonnegative().nullable(),
  emails_needing_review: count,
})

/** Events chapter: attended events, from ticket emails. */
export const WrappedEventsSchema = chapter({
  sources,
  summary: WrappedEventsSummarySchema,
})

/**
 * Kitchen chapter (#503). Its RPC does not exist yet, so its summary has no
 * settled shape; it is typed loosely until #503 defines it.
 */
export const WrappedKitchenSchema = chapter({
  sources,
  summary: z.record(z.string(), z.unknown()),
})

// --- the file --------------------------------------------------------------

/** Every chapter of a v1 file. All eight are always present, each with a status. */
export const WrappedChaptersSchema = z.object({
  coding: WrappedCodingSchema,
  ai: WrappedAiSchema,
  fitness: WrappedFitnessSchema,
  shipping: WrappedShippingSchema,
  trips: WrappedTripsSchema,
  spend: WrappedSpendSchema,
  events: WrappedEventsSchema,
  kitchen: WrappedKitchenSchema,
})

/** One whole `wrapped-<year>.json`, schema version 1. */
export const WrappedYearSchema = z.object({
  schema_version: z.literal(WRAPPED_SCHEMA_VERSION),
  /** The calendar year covered, in `window.tz`. */
  year: int.min(2000).max(2100),
  /** The one instant every number in the file was read at (UTC, ISO 8601). */
  as_of: z.iso.datetime({ offset: true }),
  /** `[start, end)` of the year as read: Jan 1 local midnight to the earlier of `as_of` and next Jan 1. */
  window: z.object({
    start: z.iso.datetime({ offset: true }),
    end: z.iso.datetime({ offset: true }),
    /** IANA zone the year's days are counted in. */
    tz: z.string(),
  }),
  chapters: WrappedChaptersSchema,
})

/** A parsed Wrapped numbers file. */
export type WrappedYear = z.infer<typeof WrappedYearSchema>
/** The chapters of a {@link WrappedYear}, keyed by name. */
export type WrappedChapters = WrappedYear['chapters']
/** A chapter name: `coding`, `ai`, `fitness`, ... */
export type WrappedChapterName = keyof WrappedChapters
/** A chapter or section with no numbers, and why. */
export type WrappedGap = z.infer<typeof WrappedPendingSchema> | z.infer<typeof WrappedErrorSchema>

/**
 * Parse a stored or freshly read numbers file.
 *
 * @throws Error naming the first failing paths when `doc` is not a valid v1
 *   file, including any other `schema_version`.
 */
export function parseWrappedYear(doc: unknown): WrappedYear {
  const result = WrappedYearSchema.safeParse(doc)
  if (result.success) return result.data
  const where = result.error.issues
    .slice(0, 5)
    .map(i => `${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('; ')
  throw new Error(`Not a valid Wrapped v${WRAPPED_SCHEMA_VERSION} file: ${where}`)
}

/**
 * Whether a chapter or section has numbers to show. `pending` and `error`
 * blocks never do; a sectioned chapter's `partial` does, in its `ok` sections.
 * A rolled-up Fitness chapter whose status is `pending` or `error` is a gap
 * too, even though it carries its (all-gap) sections.
 */
export function hasNumbers(block: { status: string }): boolean {
  return block.status === 'ok' || block.status === 'partial'
}
