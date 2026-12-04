'use client'

import { m } from 'framer-motion'
import { useId, type JSX } from 'react'

import { formatAsOf } from '@/lib/wrapped/format'
import type { ChapterSlide, IntroSlide, OutroSlide } from '@/lib/wrapped/slides'

import { CityMap } from './CityMap'
import { CITY_ACCENT, DISTRICTS, neonGlow } from './districts'
import { repTitle } from './Hud'
import { DistrictGlyph } from './icons'
import type { CityProgress } from './progress'
import { FONT_DISPLAY, FONT_HUD, Panel, svgId, useReveal } from './ui'

/** The name of the city the story is set in; original to this skin. */
export const CITY_NAME = 'Neon Bay'

/** The opening slide: the year in neon over the whole city, every district still to explore. */
export function OpenWorldIntro({ slide }: { slide: IntroSlide }): JSX.Element {
  const reveal = useReveal()
  const progress: CityProgress = { chapters: slide.chapters, cleared: [], current: null }
  const n = slide.chapters.length
  return (
    <div className="flex flex-col items-center text-center">
      <m.p
        {...reveal({ opacity: 0 }, { opacity: 1 })}
        className="text-lg uppercase tracking-[0.35em] text-white/80"
      >
        Welcome to {CITY_NAME}
      </m.p>
      <m.h1
        {...reveal({ opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1 }, 0.1)}
        className="mt-1 leading-none"
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 'min(5rem, 21vw, 10vh)',
          color: '#ffe3f1',
          textShadow: neonGlow(CITY_ACCENT, 1.4),
        }}
      >
        {slide.year}
      </m.h1>
      <p
        className="mt-1 text-[1.6rem] leading-none"
        style={{ fontFamily: FONT_DISPLAY, color: '#ffd7a8', textShadow: neonGlow('#ff7a3c') }}
      >
        Wrapped
      </p>
      <m.div {...reveal({ opacity: 0, y: 24 }, { opacity: 1, y: 0 }, 0.3)} className="mt-5 w-full">
        <Panel accent={CITY_ACCENT} pad="p-2">
          <CityMap progress={progress} atStart className="mx-auto block max-h-[32vh] w-full" />
        </Panel>
      </m.div>
      <p className="mt-3 text-xl uppercase tracking-wider text-white/85">
        {n} {n === 1 ? 'district' : 'districts'} to clear
      </p>
      <p className="text-base text-white/60">As of {formatAsOf(slide.asOf)}</p>
    </div>
  )
}

/** Props for {@link PosterArt}. */
interface PosterArtProps {
  /** Whose district the poster advertises. */
  slide: ChapterSlide
}

/**
 * The illustrated half of a loading card: a sunset tinted in the district's
 * colour, a striped sun, a skyline, two palms and the district's glyph as a
 * neon sign. All original vector drawing.
 */
function PosterArt({ slide }: PosterArtProps): JSX.Element {
  const uid = useId()
  const sky = svgId(uid, 'poster-sky')
  const glow = svgId(uid, 'poster-glow')
  const stripes = svgId(uid, 'poster-stripes')
  const d = DISTRICTS[slide.chapter]
  return (
    <svg
      viewBox="0 0 300 200"
      preserveAspectRatio="xMidYMid slice"
      className="block max-h-[30vh] w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12042a" />
          <stop offset="0.45" stopColor={d.color} stopOpacity="0.85" />
          <stop offset="0.74" stopColor="#ff7a3c" />
          <stop offset="0.74" stopColor="#06232c" />
          <stop offset="1" stopColor="#020c11" />
        </linearGradient>
        <filter id={glow} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
        <mask id={stripes}>
          <rect width="300" height="200" fill="#fff" />
          {[118, 126, 133, 139].map((y, i) => (
            <rect key={y} y={y} width="300" height={1.5 + i} fill="#000" />
          ))}
          <rect y="148" width="300" height="52" fill="#000" />
        </mask>
      </defs>
      <rect width="300" height="200" fill={`url(#${sky})`} />
      <circle cx="150" cy="128" r="58" fill="#ffd36b" opacity="0.9" mask={`url(#${stripes})`} />
      <path
        d="M0 148V128h14v-14h12v20h10V98h18v50h8v-30h16v12h10V88h6V76h4v12h6v60h12v-38h20v38h6v-54h22v54h8v-26h14v-14h10v40h12v-58h16v58h10v-34h18v34h16v-20h14v20Z"
        fill="#1a0629"
      />
      <g stroke="#2dd4bf" strokeOpacity="0.4" strokeWidth="0.8">
        <path d="M0 160h300M0 176h300M0 196h300M150 148 30 200M150 148 270 200M150 148V200M150 148 90 200M150 148 210 200" />
      </g>
      <g fill="#0d0216">
        <path d="M22 200c1-20 5-38 8-52h3c-2 14-5 32-6 52z" />
        <path d="M31 147q-16-10-30 2 14-6 30 1zM31 147q14-12 26 2-10-7-26-1zM31 147q-6-16-18-18 12 4 18 19zM31 147q6-16 18-14-12 1-18 15z" />
        <path d="M276 200c-1-16-4-30-7-42h-3c2 12 4 26 5 42z" />
        <path d="M267 157q14-9 28 2-12-6-28 0zM267 157q-12-10-24 2 9-6 24-1zM267 157q5-14 16-16-10 4-16 17zM267 157q-5-14-16-12 10 1 16 13z" />
      </g>
      <g transform="translate(114 30) scale(3)">
        <g filter={`url(#${glow})`}>
          <DistrictGlyph chapter={slide.chapter} color={d.color} strokeWidth={2.2} />
        </g>
        <DistrictGlyph chapter={slide.chapter} color="#fff" strokeWidth={0.9} />
      </g>
    </svg>
  )
}

/**
 * A chapter's title card as a "loading screen" poster for its district:
 * the illustration, the district's name in neon, a tip and a loading bar
 * that fills (or simply shows full under reduced motion).
 */
export function OpenWorldChapterCard({ slide }: { slide: ChapterSlide }): JSX.Element {
  const reveal = useReveal()
  const d = DISTRICTS[slide.chapter]
  return (
    <m.div
      {...reveal({ opacity: 0, y: 30, rotate: -2 }, { opacity: 1, y: 0, rotate: 0 })}
      className="mx-auto w-full max-w-sm"
    >
      <Panel accent={d.color} pad="p-0">
        <div className="flex items-center justify-between px-4 py-2 text-base uppercase tracking-[0.25em] text-white/80">
          <span>Now entering</span>
          <span style={{ color: d.color }}>Ch. {slide.title}</span>
        </div>
        <PosterArt slide={slide} />
        <div className="px-4 pb-4 pt-3 text-center">
          <h2
            className="text-[1.75rem] leading-tight"
            style={{ fontFamily: FONT_DISPLAY, color: '#fff4fb', textShadow: neonGlow(d.color) }}
          >
            {d.name}
          </h2>
          <p className="mt-3 text-lg leading-snug text-white/75">
            <span style={{ color: d.color }}>TIP </span>
            {d.tip}
          </p>
          <div className="mt-4 flex items-center gap-2 text-base tracking-[0.25em] text-white/70">
            <span>LOADING</span>
            <span className="h-2 flex-1 overflow-hidden bg-white/10">
              <m.span
                className="block h-full origin-left"
                style={{ background: `linear-gradient(90deg, #ff4fa3, ${d.color})` }}
                {...reveal({ scaleX: 0 }, { scaleX: 1 }, 0.25)}
              />
            </span>
          </div>
        </div>
      </Panel>
    </m.div>
  )
}

/** The closing slide: the whole city again, every district marked cleared, rep maxed. */
export function OpenWorldOutro({ slide }: { slide: OutroSlide }): JSX.Element {
  const reveal = useReveal()
  const progress: CityProgress = {
    chapters: slide.chapters,
    cleared: slide.chapters,
    current: null,
  }
  return (
    <div className="flex flex-col items-center text-center">
      <m.p
        {...reveal({ opacity: 0, scale: 1.4 }, { opacity: 1, scale: 1 })}
        className="bg-[#ff4fa3] px-3 py-0.5 text-xl uppercase tracking-[0.3em] text-[#0b0418]"
        style={{ fontFamily: FONT_HUD }}
      >
        City cleared · 100%
      </m.p>
      <h2
        className="mt-3 text-[2rem] leading-tight"
        style={{ fontFamily: FONT_DISPLAY, color: '#ffe3f1', textShadow: neonGlow(CITY_ACCENT) }}
      >
        That was {slide.year}
      </h2>
      <m.div {...reveal({ opacity: 0, y: 24 }, { opacity: 1, y: 0 }, 0.2)} className="mt-4 w-full">
        <Panel accent={CITY_ACCENT} pad="p-2">
          <CityMap progress={progress} className="mx-auto block max-h-[34vh] w-full" />
        </Panel>
      </m.div>
      <p className="mt-3 text-xl uppercase tracking-wider text-white/85">Rep: {repTitle(1)}</p>
      <p className="text-base text-white/60">
        {CITY_NAME} · as of {formatAsOf(slide.asOf)}
      </p>
    </div>
  )
}
