/**
 * Turning an edit form's text fields into the smallest correct body for
 * `PATCH /api/admin/weight-room/sets/[id]`.
 *
 * The route treats an omitted key as "leave alone" and an explicit `null` as
 * "clear", so the body has to carry only what the user actually changed. Sending
 * every field back would be harmless for reps, but would turn an untouched blank
 * weight into a write, and would hide which correction was made.
 */
import type { StrengthSet } from '@/types/weight-room'

/** The fields of a set the edit form can correct. */
export type EditableSet = Pick<StrengthSet, 'reps' | 'weight_lbs' | 'variant'>

/** The edit form's raw text, one string per input. */
export interface SetEditDraft {
  /** Rep count as typed. Blank is only valid for a set whose count was never recorded. */
  reps: string
  /** Load in pounds as typed. Blank means bodyweight. */
  weight: string
  /** Grip / width / tempo as typed. Blank means untagged. Ignored unless the form shows it. */
  variant: string
}

/**
 * A PATCH body for one set. A key is present only when that field changed;
 * `null` clears a weight or a grip.
 */
export interface SetPatch {
  /** New rep count, a positive integer. */
  reps?: number
  /** New load in pounds, or `null` to make the set bodyweight. */
  weight_lbs?: number | null
  /** New grip, trimmed and lowercased, or `null` to remove it. */
  variant?: string | null
}

/** Outcome of {@link buildSetPatch}. */
export type SetPatchResult =
  | {
      ok: true
      /** The changes to send, or `null` when the draft matches the set and nothing should be sent. */
      patch: SetPatch | null
    }
  | {
      ok: false
      /** Why the draft can't be saved, worded for the person typing. */
      error: string
    }

/** The form's starting text for a set: its current values, blank where it has none. */
export function draftFromSet(set: EditableSet): SetEditDraft {
  return {
    reps: set.reps === null ? '' : String(set.reps),
    weight: set.weight_lbs === undefined ? '' : String(set.weight_lbs),
    variant: set.variant ?? '',
  }
}

/**
 * Validate a draft and reduce it to the fields that differ from the set.
 *
 * @param set The set as it is stored now.
 * @param draft The form's text.
 * @param options.includeVariant Whether the form shows a grip field. When false
 *   the grip is never part of the patch, so a form without the field can't
 *   clear a grip it never displayed.
 */
export function buildSetPatch(
  set: EditableSet,
  draft: SetEditDraft,
  options: { includeVariant?: boolean } = {}
): SetPatchResult {
  const patch: SetPatch = {}

  const repsText = draft.reps.trim()
  if (repsText === '') {
    // A recorded count can't be un-recorded through this route, and a blank
    // field is far more likely a slip than a request to.
    if (set.reps !== null) return { ok: false, error: 'Enter the reps.' }
  } else {
    const reps = Number(repsText)
    if (!Number.isInteger(reps) || reps < 1) {
      return { ok: false, error: 'Reps must be a whole number, 1 or more.' }
    }
    if (reps !== set.reps) patch.reps = reps
  }

  const weightText = draft.weight.trim()
  if (weightText === '') {
    if (set.weight_lbs !== undefined) patch.weight_lbs = null
  } else {
    const weight = Number(weightText)
    if (!Number.isFinite(weight) || weight < 0) {
      return { ok: false, error: 'Weight must be 0 or more, or blank for bodyweight.' }
    }
    if (weight !== set.weight_lbs) patch.weight_lbs = weight
  }

  if (options.includeVariant === true) {
    // Both sides lowercased, as the route does on write, so a grip that differs
    // only in case isn't sent as a change.
    const variant = draft.variant.trim().toLowerCase()
    if (variant === '') {
      if (set.variant !== undefined) patch.variant = null
    } else if (variant !== set.variant?.toLowerCase()) {
      patch.variant = variant
    }
  }

  return { ok: true, patch: Object.keys(patch).length === 0 ? null : patch }
}
