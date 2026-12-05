import type { NumberFormat } from './slides'

const count = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const oneDecimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
})
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

/**
 * Write a slide's number the way every skin should: same rounding, same
 * units. Units are not appended (a skin decides where the label goes) except
 * for the dollar sign and the `×` of a multiple, which belong to the number.
 *
 * @param signed Prefix `+` on a positive value, for changes like a weight
 *   delta. A negative value always carries its `−`.
 */
export function formatValue(value: number, format: NumberFormat, signed = false): string {
  const sign = signed && value > 0 ? '+' : ''
  switch (format) {
    case 'count':
      return sign + count.format(value)
    case 'usd':
      return sign + usd.format(value)
    case 'miles':
    case 'lb':
      return sign + oneDecimal.format(value)
    case 'multiple':
      return `${oneDecimal.format(value)}×`
  }
}

/**
 * `2026-11-08T20:00:00Z` → `Nov 8, 2026`, in UTC so the server and the
 * browser agree.
 */
export function formatAsOf(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** `2026-05-25` → `May 25`. */
export function formatShortDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
