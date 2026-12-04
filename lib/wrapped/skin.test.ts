import { describe, expect, it } from 'vitest'

import { resolveSkinId } from './skin'

describe('resolveSkinId', () => {
  it.each([
    [undefined, 'court'],
    ['court', 'court'],
    ['keynote', 'keynote'],
    ['openworld', 'openworld'],
    ['nope', 'court'],
    ['', 'court'],
    [['keynote', 'court'], 'keynote'],
  ] as const)('%j → %s', (raw, id) => {
    expect(resolveSkinId(raw as string | string[] | undefined)).toBe(id)
  })
})
