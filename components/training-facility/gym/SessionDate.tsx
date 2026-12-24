import Link from 'next/link'
import { parseSessionDate, sessionDetailHref } from '@/lib/training-facility/cardio-shared'

/** A session's date as `YYYY-MM-DD`, or the raw string when it won't parse. */
export function formatRowDate(raw: string): string {
  const d = parseSessionDate(raw)
  if (!Number.isFinite(d.getTime())) return raw
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Link dates only when the displayed session has a server-side detail page. */
export function SessionDate({ date, canOpen }: { date: string; canOpen: boolean }) {
  const label = formatRowDate(date)
  if (!canOpen) return <time dateTime={date}>{label}</time>
  return (
    <Link
      href={sessionDetailHref(date)}
      // The row toggles its zone panel on click; following the link shouldn't.
      onClick={e => e.stopPropagation()}
      className="rounded-sm text-[#f7ead9] underline decoration-white/20 underline-offset-4 transition hover:decoration-[#fff7ec] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
    >
      {label}
    </Link>
  )
}
