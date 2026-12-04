/**
 * Apple Health auto-sync payload from the iPhone Shortcut.
 * One metric per day; null/undefined values are skipped (day had no data).
 */

import { z } from 'zod'

/**
 * Canonical cardio metric → Supabase trend-table mapping. Single source
 * of truth for the write paths: the manual upsert endpoint
 * (`/api/admin/cardio/trends`) and the Apple Health auto-sync endpoint
 * (`/api/health/auto-sync`) both resolve tables through here, so renaming
 * a table touches one line instead of several inline literals. The read
 * path (`lib/data/cardio-shared.ts`) keys its own copy by `CardioData`
 * field name, but the table *values* are the same set.
 */
export const CARDIO_METRIC_TABLES = {
  hrv: 'cardio_hrv_trend',
  walking_hr: 'cardio_walking_hr_trend',
  steps: 'cardio_step_count_trend',
  sleep: 'cardio_sleep_trend',
  active_energy: 'cardio_active_energy_trend',
  body_mass: 'cardio_body_mass_trend',
} as const

/** A cardio lifestyle metric — one of the {@link CARDIO_METRIC_TABLES} keys. */
export type CardioMetric = keyof typeof CARDIO_METRIC_TABLES

/**
 * Message returned when a day carries a date and nothing else. Exported so the
 * route's tests can assert on it without restating the wording.
 */
export const EMPTY_SYNC_ENTRY_MESSAGE =
  'Entry has a date but no metrics. Health data cannot be read while the iPhone is locked, so a Shortcut that runs on a locked phone sends only the date.'

/**
 * One day of Apple Health readings. Every metric is optional on its own, but
 * an entry must carry at least one: a day with only a date would upsert
 * nothing, and accepting it with a 200 is how a locked-phone Shortcut run
 * looked like a successful sync for weeks while writing no rows.
 */
export const CardioSyncSchema = z
  .object({
    /**
     * ISO date string (YYYY-MM-DD), local date the data was collected.
     */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),

    /**
     * Heart rate variability (SDNN), milliseconds. Optional if not collected.
     */
    hrv_ms: z.number().positive().optional().nullable(),

    /**
     * Walking heart rate average, beats per minute. Optional if not collected.
     */
    walking_hr_bpm: z.number().positive().optional().nullable(),

    /**
     * Daily step count. Optional; zero is valid (rest day).
     */
    steps: z.number().nonnegative().optional().nullable(),

    /**
     * Total sleep duration, hours. Optional; zero is valid (no sleep recorded).
     */
    sleep_hours: z.number().nonnegative().optional().nullable(),

    /**
     * Daily active energy burned, kilocalories. Optional; zero is valid (sedentary day).
     */
    active_energy_kcal: z.number().nonnegative().optional().nullable(),

    /**
     * Morning bodyweight, pounds. Optional if not collected. Lets a future
     * source (e.g. a Bluetooth-scale Shortcut) sync weight through the same
     * endpoint; the current HRV/steps Shortcut simply omits it.
     */
    body_mass_lbs: z.number().positive().optional().nullable(),
  })
  // Runs on the parsed object, so unknown keys are already stripped and only
  // the metric fields above can satisfy it.
  .refine(
    entry =>
      Object.entries(entry).some(
        ([key, value]) => key !== 'date' && value !== null && value !== undefined
      ),
    { message: EMPTY_SYNC_ENTRY_MESSAGE }
  )

export type CardioSync = z.infer<typeof CardioSyncSchema>

/**
 * Batch endpoint payload — one or more days of data. An empty `data` array is
 * rejected for the same reason an empty entry is: it would sync nothing.
 */
export const CardioSyncBatchSchema = z.object({
  data: z.array(CardioSyncSchema).min(1),
})

export type CardioSyncBatch = z.infer<typeof CardioSyncBatchSchema>
