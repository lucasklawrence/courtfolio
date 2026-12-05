import type { JSX } from 'react'

import { formatAsOf, formatShortDate, formatValue } from '@/lib/wrapped/format'
import type { SkinFrameProps, WrappedSkin } from '@/lib/wrapped/skin'
import { CHAPTER_TITLES, MAP_LIST_LIMIT, type Slide } from '@/lib/wrapped/slides'

/**
 * The placeholder skin: plain text on a dark page, one block per slide kind.
 * It exists so the pager and the slide model are proven end to end before the
 * real skins land, and it stays as the fallback any skin can be checked
 * against.
 */
function PlainFrame({ slide, children }: SkinFrameProps): JSX.Element {
  return (
    <div className="flex h-full w-full flex-col bg-neutral-950 px-6 pb-10 pt-16 text-neutral-100">
      {slide.chapter && (
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-neutral-400">
          {CHAPTER_TITLES[slide.chapter]}
        </p>
      )}
      <div className="flex flex-1 flex-col justify-center">{children}</div>
    </div>
  )
}

/** Draw one slide as plain text. */
function renderPlainSlide(slide: Slide): JSX.Element {
  switch (slide.kind) {
    case 'intro':
      return (
        <div>
          <h1 className="text-5xl font-bold">{slide.year} Wrapped</h1>
          <p className="mt-4 text-neutral-400">As of {formatAsOf(slide.asOf)}</p>
        </div>
      )
    case 'chapter':
      return <h2 className="text-4xl font-bold">{slide.title}</h2>
    case 'big-number':
      return (
        <div>
          <p className="text-6xl font-bold tabular-nums">
            {formatValue(slide.value, slide.format, slide.format === 'lb')}
          </p>
          <p className="mt-2 text-xl">{slide.label}</p>
          {slide.caption && <p className="mt-4 text-sm text-neutral-400">{slide.caption}</p>}
        </div>
      )
    case 'ranking':
      return (
        <div>
          <h2 className="text-2xl font-bold">{slide.title}</h2>
          <ol className="mt-4 space-y-2">
            {slide.items.map((item, i) => (
              <li key={item.label} className="flex justify-between gap-4">
                <span>
                  {i + 1}. {item.label}
                </span>
                <span className="tabular-nums text-neutral-300">
                  {formatValue(item.value, slide.format)}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-neutral-500">{slide.unit}</p>
        </div>
      )
    case 'distribution': {
      const max = Math.max(1, ...slide.buckets.map(b => b.value))
      return (
        <div>
          <h2 className="text-2xl font-bold">{slide.title}</h2>
          <div className="mt-4 flex h-32 items-end gap-px" aria-hidden>
            {slide.buckets.map((b, i) => (
              <div
                key={b.label}
                className={
                  i === slide.highlight ? 'flex-1 bg-neutral-100' : 'flex-1 bg-neutral-600'
                }
                style={{ height: `${(b.value / max) * 100}%` }}
              />
            ))}
          </div>
          {slide.caption && <p className="mt-3 text-sm text-neutral-400">{slide.caption}</p>}
        </div>
      )
    }
    case 'streak':
      return (
        <div>
          <p className="text-6xl font-bold tabular-nums">{slide.days}</p>
          <p className="mt-2 text-xl">days in a row with {slide.label}</p>
          <p className="mt-4 text-sm text-neutral-400">
            {formatShortDate(slide.start)} – {formatShortDate(slide.end)}
          </p>
        </div>
      )
    case 'map': {
      const listed = [...slide.places]
        .sort((a, b) => b.nightsInYear - a.nightsInYear)
        .slice(0, MAP_LIST_LIMIT)
      const more = slide.places.length - listed.length
      return (
        <div>
          <h2 className="text-2xl font-bold">{slide.title}</h2>
          <ul className="mt-4 space-y-2">
            {listed.map(p => (
              <li key={`${p.place}-${p.start}`} className="flex justify-between gap-4">
                <span>{p.place}</span>
                <span className="text-neutral-400">
                  {p.nightsInYear} {p.nightsInYear === 1 ? 'night' : 'nights'}
                </span>
              </li>
            ))}
          </ul>
          {more > 0 && <p className="mt-3 text-sm text-neutral-400">+{more} more</p>}
        </div>
      )
    }
    case 'timeline':
      return (
        <div>
          <h2 className="text-2xl font-bold">{slide.title}</h2>
          <ul className="mt-4 space-y-2">
            {slide.items.map(item => (
              <li key={`${item.date}-${item.label}`}>
                <span className="text-neutral-400">{formatShortDate(item.date)}</span> {item.label}
              </li>
            ))}
          </ul>
        </div>
      )
    case 'series': {
      const first = slide.points[0]
      const last = slide.points[slide.points.length - 1]
      return (
        <div>
          <h2 className="text-2xl font-bold">{slide.title}</h2>
          <p className="mt-4 text-xl tabular-nums">
            {formatValue(first.value, slide.format)} → {formatValue(last.value, slide.format)}
          </p>
          <p className="mt-2 text-sm text-neutral-400">{slide.points.length} readings</p>
          {slide.caption && <p className="mt-1 text-sm text-neutral-400">{slide.caption}</p>}
        </div>
      )
    }
    case 'outro':
      return (
        <div>
          <h2 className="text-4xl font-bold">That was {slide.year}.</h2>
          <p className="mt-4 text-neutral-400">
            {slide.chapters.map(c => CHAPTER_TITLES[c]).join(' · ')}
          </p>
        </div>
      )
  }
}

/** The plain-text placeholder skin. */
export const plainSkin: WrappedSkin = {
  id: 'court',
  name: 'Plain',
  Frame: PlainFrame,
  renderSlide: renderPlainSlide,
}
