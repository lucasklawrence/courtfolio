'use client'

import { useId, useState, type FormEvent, type JSX } from 'react'

import {
  buildSetPatch,
  draftFromSet,
  type EditableSet,
  type SetEditDraft,
  type SetPatch,
} from '@/lib/training-facility/set-edit'

/** Props for {@link SetEditForm}. */
export interface SetEditFormProps {
  /** The set being corrected, as currently stored. Seeds the fields. */
  set: EditableSet
  /** Accessible name for the form, e.g. `Edit set of 5 Pull-ups`. */
  label: string
  /**
   * Show the grip field. Off where the surrounding list doesn't display a grip,
   * so the form can't change something the user can't see. Defaults to `false`.
   */
  showVariant?: boolean
  /** Suggested grips for the grip field's datalist. Free text is always allowed. */
  variantOptions?: readonly string[]
  /** `true` while a write is in flight. Disables every control. */
  disabled?: boolean
  /**
   * Send the changed fields. Resolves `true` once the server confirmed the
   * write, `false` when it failed. The caller shows the failure, and the form
   * stays open with the typed values so the save can be retried.
   */
  onSave: (patch: SetPatch) => Promise<boolean>
  /** Close the form: after a confirmed save, a save with no changes, or Cancel. */
  onClose: () => void
  /**
   * Remove the set instead of correcting it. Omit where the list already has
   * its own delete control.
   */
  onRemove?: () => void
}

const FIELD =
  'rounded border border-white/15 bg-black/40 px-2 py-1.5 font-mono text-sm text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40'
const FIELD_LABEL = 'flex flex-col gap-0.5 text-[10px] text-white/50'
const FIELD_NAME = 'font-mono uppercase tracking-[0.14em]'

/**
 * Inline form for correcting one logged set: reps, load, and optionally grip.
 *
 * Shared by the day's set list and the live workout panel, so a correction
 * behaves the same in both. It only builds the change (see
 * {@link buildSetPatch}); the caller owns the request, so each surface keeps
 * its own busy flag, refetch and error line.
 *
 * Changes are measured against the set as it was when the form opened. A save
 * with nothing changed closes without a request. Blank weight means
 * bodyweight and blank grip means untagged, and both are sent as clears only
 * when the set had a value to clear.
 */
export function SetEditForm({
  set,
  label,
  showVariant = false,
  variantOptions = [],
  disabled = false,
  onSave,
  onClose,
  onRemove,
}: SetEditFormProps): JSX.Element {
  const listId = useId()
  // The set as it was when the form opened. The draft is diffed against this,
  // not the live prop: the same set can be corrected from another surface while
  // this form is open, and diffing a stale field against the fresh value would
  // send the stale one back as if it had been typed.
  const [opened] = useState<EditableSet>(() => set)
  const [draft, setDraft] = useState<SetEditDraft>(() => draftFromSet(set))
  const [error, setError] = useState<string | null>(null)

  function change(field: keyof SetEditDraft, value: string): void {
    setDraft(prev => ({ ...prev, [field]: value }))
    setError(null)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()
    const result = buildSetPatch(opened, draft, { includeVariant: showVariant })
    if (!result.ok) {
      setError(result.error)
      return
    }
    if (result.patch === null) {
      onClose()
      return
    }
    if (await onSave(result.patch)) onClose()
  }

  return (
    <form
      aria-label={label}
      data-testid="set-edit-form"
      noValidate
      onSubmit={e => void handleSubmit(e)}
      className="flex flex-wrap items-end gap-2"
    >
      <label className={FIELD_LABEL}>
        <span className={FIELD_NAME}>reps</span>
        <input
          // Text, not `type="number"`: a number input reports '' for anything
          // it can't parse, which would make a mistyped value look like a
          // cleared field. `inputMode` still brings up the number pad.
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={draft.reps}
          onChange={e => change('reps', e.target.value)}
          disabled={disabled}
          autoFocus
          className={`w-16 text-right ${FIELD}`}
        />
      </label>
      <label className={FIELD_LABEL}>
        <span className={FIELD_NAME}>lb</span>
        <input
          type="text"
          inputMode="decimal"
          value={draft.weight}
          onChange={e => change('weight', e.target.value)}
          disabled={disabled}
          placeholder="bw"
          className={`w-20 text-right ${FIELD}`}
        />
      </label>
      {showVariant ? (
        <label className={FIELD_LABEL}>
          <span className={FIELD_NAME}>grip</span>
          <input
            type="text"
            value={draft.variant}
            list={variantOptions.length > 0 ? listId : undefined}
            onChange={e => change('variant', e.target.value)}
            disabled={disabled}
            placeholder="none"
            autoCapitalize="none"
            autoCorrect="off"
            className={`w-28 ${FIELD}`}
          />
          {variantOptions.length > 0 ? (
            <datalist id={listId}>
              {variantOptions.map(option => (
                <option key={option} value={option} />
              ))}
            </datalist>
          ) : null}
        </label>
      ) : null}
      <button
        type="submit"
        disabled={disabled}
        className="rounded-full border border-amber-200/40 bg-amber-200/15 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-amber-100 transition hover:bg-amber-200/25 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Save
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onClose}
        className="rounded-full border border-white/20 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/70 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Cancel
      </button>
      {onRemove ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          className="ml-auto rounded-full border border-rose-300/25 bg-rose-300/5 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-rose-200 transition hover:bg-rose-300/15 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Remove
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="basis-full font-mono text-[12px] text-rose-200">
          {error}
        </p>
      ) : null}
    </form>
  )
}
