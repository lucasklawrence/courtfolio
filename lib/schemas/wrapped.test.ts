/**
 * Tests for the Wrapped v1 schema (#528). The fixture is a full exporter file
 * with synthetic values only (`scripts/lib/__fixtures__/wrapped-2026.json`).
 */
import { describe, expect, it } from 'vitest'

import fixture from '@/scripts/lib/__fixtures__/wrapped-2026.json'

import { hasNumbers, parseWrappedYear } from './wrapped'

/**
 * The fixture as freely editable JSON. Cases rewrite nested blocks into shapes
 * the inferred fixture type does not allow (that is the point of a refusal
 * test), so this is deliberately untyped.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EditableDoc = any

/** A deep copy of the fixture to change for one case. */
function doc(): EditableDoc {
  return structuredClone(fixture)
}

describe('parseWrappedYear', () => {
  it('parses a full exporter file', () => {
    const parsed = parseWrappedYear(doc())
    expect(parsed.year).toBe(2026)
    expect(parsed.chapters.coding.status).toBe('ok')
    expect(parsed.chapters.events.status).toBe('ok')
  })

  it('reads a pending chapter as a gap with its reason and no numbers', () => {
    const { kitchen } = parseWrappedYear(doc()).chapters
    expect(kitchen).toEqual({
      status: 'pending',
      pending_reason: expect.stringContaining('#503'),
    })
    expect(hasNumbers(kitchen)).toBe(false)
  })

  it('reads an error chapter as a gap', () => {
    const d = doc()
    d.chapters.ai = { status: 'error', error: 'RuntimeError: quota' }
    const { ai } = parseWrappedYear(d).chapters
    expect(ai).toEqual({ status: 'error', error: 'RuntimeError: quota' })
    expect(hasNumbers(ai)).toBe(false)
  })

  it('keeps a null number inside an ok chapter null, never zero', () => {
    const d = doc()
    Object.assign(d.chapters.fitness.strength, { pushups: null, pullups: 0, sets: null })
    d.chapters.ai.value_multiple = null
    const parsed = parseWrappedYear(d).chapters
    expect(parsed.fitness).toMatchObject({
      strength: { status: 'ok', pushups: null, pullups: 0, sets: null },
    })
    expect(parsed.ai).toMatchObject({ status: 'ok', value_multiple: null })
  })

  it('accepts an OTF section with no classes, which carries only source and classes', () => {
    const d = doc()
    d.chapters.fitness.otf = { status: 'ok', source: 'courtfolio:otf_sessions', classes: null }
    expect(() => parseWrappedYear(d)).not.toThrow()
  })

  it('reads a rolled-up Fitness chapter with every section pending as a gap', () => {
    const d = doc()
    for (const name of ['gyms', 'strength', 'otf', 'outside_runs', 'weight']) {
      d.chapters.fitness[name] = { status: 'pending', pending_reason: 'not configured' }
    }
    Object.assign(d.chapters.fitness, { status: 'pending', run_miles_total: null })
    const { fitness } = parseWrappedYear(d).chapters
    expect(fitness.status).toBe('pending')
    expect(hasNumbers(fitness)).toBe(false)
  })

  it('reads a partial chapter as having numbers', () => {
    const d = doc()
    d.chapters.fitness.weight = { status: 'pending', pending_reason: 'no service key' }
    d.chapters.fitness.status = 'partial'
    expect(hasNumbers(parseWrappedYear(d).chapters.fitness)).toBe(true)
  })

  it('refuses an ok chapter that is missing its numbers', () => {
    const d = doc()
    d.chapters.shipping = { status: 'ok', sources: [] }
    expect(() => parseWrappedYear(d)).toThrow(/chapters\.shipping/)
  })

  it('refuses a pending chapter with no reason', () => {
    const d = doc()
    d.chapters.kitchen = { status: 'pending' }
    expect(() => parseWrappedYear(d)).toThrow(/Not a valid Wrapped v1 file/)
  })

  it('refuses any schema_version but 1', () => {
    const d = doc()
    d.schema_version = 2
    expect(() => parseWrappedYear(d)).toThrow(/schema_version/)
  })

  it('refuses a file missing a chapter', () => {
    const d = doc()
    delete d.chapters.trips
    expect(() => parseWrappedYear(d)).toThrow(/chapters\.trips/)
  })

  it('strips a field the exporter adds later instead of failing', () => {
    const d = doc()
    d.chapters.shipping.new_field = 7
    d.future_top_level = true
    const parsed = parseWrappedYear(d)
    expect(parsed.chapters.shipping).not.toHaveProperty('new_field')
    expect(parsed).not.toHaveProperty('future_top_level')
  })
})
