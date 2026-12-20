import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { OTF_ZONES } from '@/lib/training-facility/otf'

import { OtfZoneBars } from './OtfZoneBars'

describe('OrangeTheory zone bars', () => {
  it('serializes a complete title for each bar on the server', () => {
    const buckets = OTF_ZONES.map(zone => ({ ...zone, minutes: 7 }))
    const html = renderToString(<OtfZoneBars width={480} height={280} buckets={buckets} />)
    for (const zone of buckets) expect(html).toContain(`<title>${zone.shortLabel} · 7 min</title>`)
  })

  it('keeps all zone labels but draws only the zones with recorded minutes', () => {
    const buckets = OTF_ZONES.map((zone, i) => ({ ...zone, minutes: [0, 0, 12, 6, 0][i] }))
    render(<OtfZoneBars width={480} height={280} buckets={buckets} />)
    const chart = screen.getByRole('img', { name: 'Minutes in heart-rate zone' })
    const bars = chart.querySelectorAll('rect')
    expect(bars).toHaveLength(2)
    expect(bars[0]).toHaveAttribute('fill', buckets[2].color)
    expect(bars[1]).toHaveTextContent('Orange · 6 min')
    expect(Number(bars[0].getAttribute('height'))).toBeCloseTo(
      2 * Number(bars[1].getAttribute('height'))
    )
    for (const zone of buckets) expect(screen.getByText(zone.shortLabel)).toBeInTheDocument()
  })

  it('shows an empty plot when there are no minutes in any zone', () => {
    const buckets = OTF_ZONES.map(zone => ({ ...zone, minutes: 0 }))
    render(<OtfZoneBars width={480} height={280} buckets={buckets} />)
    expect(screen.getByText('No zone data in range')).toBeInTheDocument()
  })
})
