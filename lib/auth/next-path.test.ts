import { describe, expect, it } from 'vitest'

import { sanitizeNext } from './next-path'

describe('sanitizeNext', () => {
  it('keeps a same-site path, query included', () => {
    expect(sanitizeNext('/wrapped/2026?skin=keynote')).toBe('/wrapped/2026?skin=keynote')
  })

  it.each([
    [null],
    [undefined],
    [''],
    ['https://evil.example'],
    ['http://evil.example'],
    ['//evil.example'],
    ['/\\evil.example'],
    ['/\t/evil.example'],
    ['/\n/evil.example'],
    ['/\r\n/evil.example'],
    ['\t//evil.example'],
    ['javascript:alert(1)'],
    ['wrapped/2026'],
  ])('sends %j to /', raw => {
    expect(sanitizeNext(raw)).toBe('/')
  })
})
