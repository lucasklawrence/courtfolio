import { describe, expect, it } from 'vitest'

import { buildSetPatch, draftFromSet, type EditableSet } from './set-edit'

const BODYWEIGHT: EditableSet = { reps: 10 }
const WEIGHTED: EditableSet = { reps: 8, weight_lbs: 25, variant: 'wide' }

describe('draftFromSet', () => {
  it('fills each field from the set', () => {
    expect(draftFromSet(WEIGHTED)).toEqual({ reps: '8', weight: '25', variant: 'wide' })
  })

  it('leaves a missing weight, grip, or unrecorded rep count blank', () => {
    expect(draftFromSet({ reps: null })).toEqual({ reps: '', weight: '', variant: '' })
  })
})

describe('buildSetPatch', () => {
  it('sends nothing when the draft matches the set', () => {
    expect(buildSetPatch(WEIGHTED, draftFromSet(WEIGHTED), { includeVariant: true })).toEqual({
      ok: true,
      patch: null,
    })
  })

  it('sends only the field that changed', () => {
    expect(buildSetPatch(WEIGHTED, { reps: '8', weight: '15', variant: 'wide' })).toEqual({
      ok: true,
      patch: { weight_lbs: 15 },
    })
    expect(buildSetPatch(BODYWEIGHT, { reps: '12', weight: '', variant: '' })).toEqual({
      ok: true,
      patch: { reps: 12 },
    })
  })

  it('clears a weight with null when the field is emptied', () => {
    expect(buildSetPatch(WEIGHTED, { reps: '8', weight: ' ', variant: 'wide' })).toEqual({
      ok: true,
      patch: { weight_lbs: null },
    })
  })

  it('adds a weight to a bodyweight set, including zero and decimals', () => {
    expect(buildSetPatch(BODYWEIGHT, { reps: '10', weight: '27.5', variant: '' })).toEqual({
      ok: true,
      patch: { weight_lbs: 27.5 },
    })
    expect(buildSetPatch(BODYWEIGHT, { reps: '10', weight: '0', variant: '' })).toEqual({
      ok: true,
      patch: { weight_lbs: 0 },
    })
  })

  it('normalizes the grip and clears it with null', () => {
    expect(
      buildSetPatch(
        WEIGHTED,
        { reps: '8', weight: '25', variant: ' Close ' },
        { includeVariant: true }
      )
    ).toEqual({ ok: true, patch: { variant: 'close' } })
    expect(
      buildSetPatch(
        WEIGHTED,
        { reps: '8', weight: '25', variant: 'WIDE' },
        { includeVariant: true }
      )
    ).toEqual({ ok: true, patch: null })
    expect(
      buildSetPatch(WEIGHTED, { reps: '8', weight: '25', variant: '' }, { includeVariant: true })
    ).toEqual({ ok: true, patch: { variant: null } })
  })

  it('does not send a stored mixed-case grip as a change', () => {
    expect(
      buildSetPatch(
        { reps: 8, variant: 'Wide' },
        { reps: '8', weight: '', variant: 'wide' },
        { includeVariant: true }
      )
    ).toEqual({ ok: true, patch: null })
  })

  it('never touches the grip when the form does not show it', () => {
    expect(buildSetPatch(WEIGHTED, { reps: '9', weight: '25', variant: '' })).toEqual({
      ok: true,
      patch: { reps: 9 },
    })
  })

  it('rejects reps that are blank, fractional, zero or not a number', () => {
    for (const reps of ['', '2.5', '0', '-3', 'abc']) {
      expect(buildSetPatch(BODYWEIGHT, { reps, weight: '', variant: '' }).ok).toBe(false)
    }
  })

  it('keeps an unrecorded rep count unrecorded when the field stays blank', () => {
    const drop: EditableSet = { reps: null, weight_lbs: 30 }
    expect(buildSetPatch(drop, { reps: '', weight: '25', variant: '' })).toEqual({
      ok: true,
      patch: { weight_lbs: 25 },
    })
    expect(buildSetPatch(drop, { reps: '6', weight: '30', variant: '' })).toEqual({
      ok: true,
      patch: { reps: 6 },
    })
  })

  it('rejects a negative or non-numeric weight', () => {
    expect(buildSetPatch(BODYWEIGHT, { reps: '10', weight: '-5', variant: '' }).ok).toBe(false)
    expect(buildSetPatch(BODYWEIGHT, { reps: '10', weight: 'heavy', variant: '' }).ok).toBe(false)
  })
})
