import type { JSX } from 'react'

import type { WrappedChapterName } from '@/lib/schemas/wrapped'

/** Props for {@link DistrictGlyph}. */
export interface DistrictGlyphProps {
  /** Whose glyph to draw. */
  chapter: WrappedChapterName
  /** Stroke colour; a CSS colour. */
  color: string
  /** Stroke width in the glyph's own 24-unit box. Default `1.6`. */
  strokeWidth?: number
}

/**
 * A district's line-art glyph in a `0 0 24 24` box, as an SVG group so it
 * can be placed inside any drawing (scale it with a parent `transform`).
 * Original line drawings, one per chapter.
 */
export function DistrictGlyph({
  chapter,
  color,
  strokeWidth = 1.6,
}: DistrictGlyphProps): JSX.Element {
  return (
    <g
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {GLYPHS[chapter]}
    </g>
  )
}

const GLYPHS: Record<WrappedChapterName, JSX.Element> = {
  // A code bracket pair over two waves: the docks.
  coding: (
    <>
      <path d="M8 4 4 8.5 8 13" />
      <path d="M16 4 20 8.5 16 13" />
      <path d="M13.5 3.5 10.5 13.5" />
      <path d="M2 17.5c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5" />
      <path d="M2 21c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5" />
    </>
  ),
  // Three stacked containers and a crane arm.
  shipping: (
    <>
      <rect x="3" y="14" width="8" height="6" />
      <rect x="11" y="14" width="8" height="6" />
      <rect x="7" y="8" width="8" height="6" />
      <path d="M19 14V3h-9" />
      <path d="M12 3v3" />
    </>
  ),
  // A chip with pins and a spark at its core.
  ai: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="1.5" />
      <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
      <path d="M12 8.5 13 11l2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" />
    </>
  ),
  // A dumbbell.
  fitness: (
    <>
      <path d="M8 12h8" />
      <rect x="4" y="7" width="4" height="10" rx="1" />
      <rect x="16" y="7" width="4" height="10" rx="1" />
      <path d="M2 10v4M22 10v4" />
    </>
  ),
  // A plane seen from above, nose up and to the right.
  trips: (
    <>
      <path d="M20.5 3.5c-1-1-2.6-.6-3.6.4L13.5 7.3 5 5l-1.8 1.8 7 3.6-3 3-2.6-.4L3 14.6l3.6 1.8L8.4 20l1.6-1.6-.4-2.6 3-3 3.6 7L18 18l-2.3-8.5 3.4-3.4c1-1 1.4-2.6.4-3.6z" />
    </>
  ),
  // A ticket stub with a notch and a star.
  events: (
    <>
      <path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" />
      <path d="M15 7v10" strokeDasharray="1.5 1.8" />
      <path d="m9 9.3.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" />
    </>
  ),
  // A bowl with rising steam.
  kitchen: (
    <>
      <path d="M3 12h18a9 6 0 0 1-18 0z" />
      <path d="M8 21h8" />
      <path d="M8 9c-1-1.5 1-2.5 0-4M12 9c-1-1.5 1-2.5 0-4M16 9c-1-1.5 1-2.5 0-4" />
    </>
  ),
  // A shopping bag.
  spend: (
    <>
      <path d="M4 8h16l-1.2 13H5.2z" />
      <path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" />
    </>
  ),
}
