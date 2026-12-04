import { describe, expect, it } from 'vitest'

import { GAZETTEER } from './gazetteer'
import { locatePlace } from './geo'

const names = (text: string) => locatePlace(text).map(p => p.name)

describe('locatePlace', () => {
  it.each([
    ['Chicago', ['Chicago']],
    ['buenos aires', ['Buenos Aires']],
    ['São Paulo', ['Sao Paulo']],
    ['Napa Valley', ['Napa']],
    ['Mammoth Lakes', ['Mammoth']],
    ['Zion National Park', ['Zion']],
    ['Boston / Providence', ['Boston', 'Providence']],
    ['Denver & Boulder', ['Denver', 'Boulder']],
    ['Austin, TX', ['Austin']],
    ['Portland, ME', ['Portland, Maine']],
    ['Somewhere Small, Montana', ['Montana']],
    ['St. Louis', ['St. Louis']],
    ['NYC', ['New York']],
    ['LA', ['Los Angeles']],
    ['Japan', ['Japan']],
  ])('%j → %j', (text, expected) => {
    expect(names(text)).toEqual(expected)
  })

  it('finds nothing for a name it does not know', () => {
    expect(locatePlace('Sample Place A')).toEqual([])
  })

  it('does not repeat a place named twice', () => {
    expect(names('Denver / denver')).toEqual(['Denver'])
  })

  it('reports how precise each point is', () => {
    expect(locatePlace('Chicago')[0].kind).toBe('city')
    expect(locatePlace('Zion')[0].kind).toBe('region')
    expect(locatePlace('Ohio')[0].kind).toBe('state')
    expect(locatePlace('Italy')[0].kind).toBe('country')
  })
})

describe('GAZETTEER', () => {
  it('holds only real coordinates', () => {
    for (const e of GAZETTEER) {
      expect(Math.abs(e.lat), e.name).toBeLessThanOrEqual(90)
      expect(Math.abs(e.lng), e.name).toBeLessThanOrEqual(180)
    }
  })
})
