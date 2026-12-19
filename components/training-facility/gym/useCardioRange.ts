import { useMemo, useState } from 'react'
import { parseSessionDate } from '@/lib/training-facility/cardio-shared'
import { rangeForPreset, type DateRange, type PresetId } from '@/lib/training-facility/date-range'
import type { CardioData } from '@/types/cardio'

const EARLIEST_FALLBACK = new Date(2024, 0, 1)

/** Show every dated fixture in the empty-state demo and the latest month for regular sessions. */
export function useCardioRange(data: CardioData | null | undefined, isPreviewMode: boolean) {
  const earliestDate = useMemo(() => {
    let earliestMs = Infinity
    for (const session of data?.sessions ?? []) {
      const ms = parseSessionDate(session.date).getTime()
      if (Number.isFinite(ms) && ms < earliestMs) earliestMs = ms
    }
    return Number.isFinite(earliestMs) ? new Date(earliestMs) : EARLIEST_FALLBACK
  }, [data])

  const defaultPreset: PresetId = isPreviewMode ? 'ALL' : '1M'
  const [selection, setSelection] = useState(() => ({
    defaultPreset,
    range: rangeForPreset(defaultPreset, earliestDate),
  }))
  // Reset the table and the keyed picker together when the visitor enters or exits the demo.
  if (selection.defaultPreset !== defaultPreset) {
    setSelection({ defaultPreset, range: rangeForPreset(defaultPreset, earliestDate) })
  }

  return {
    range: selection.range,
    defaultPreset,
    earliestDate,
    setRange: (range: DateRange) => setSelection({ defaultPreset, range }),
  }
}
