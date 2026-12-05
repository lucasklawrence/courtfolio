'use client'

import { lazy, Suspense, useMemo, type ComponentType, type JSX } from 'react'

import type { SkinFrameProps, WrappedSkin } from '@/lib/wrapped/skin'
import type { Slide } from '@/lib/wrapped/slides'

import { Backdrop } from './openworld/Backdrop'
import { OpenWorldDistribution, OpenWorldSeries, OpenWorldTimeline } from './openworld/Charts'
import { accentOf, DISTRICTS, neonGlow } from './openworld/districts'
import { Hud } from './openworld/Hud'
import { cityProgress } from './openworld/progress'
import { OpenWorldBigNumber, OpenWorldLeaderboard, OpenWorldStreak } from './openworld/Stats'
import { CITY_NAME, OpenWorldChapterCard, OpenWorldIntro, OpenWorldOutro } from './openworld/Story'
import { OpenWorldTripMap } from './openworld/TripMap'
import { FONT_HUD } from './openworld/ui'

/**
 * The skin's `next/font` faces, loaded on their own. Outside a Next build
 * (Vitest) the module can't load, so it falls back to nothing and the skin
 * keeps its system fallback faces.
 */
const OpenWorldFonts = lazy<ComponentType>(() =>
  import('./openworld/fonts').catch(() => ({ default: () => null }))
)

/**
 * The page around every slide: the sunset city backdrop, a header naming
 * the district (kept below the pager's progress bar), the slide in a
 * centred column, and the bottom HUD with the minimap and rep meter, both
 * worked out from the whole story and the position in it.
 */
function OpenWorldFrame({ slide, slides, index, children }: SkinFrameProps): JSX.Element {
  const progress = useMemo(() => cityProgress(slides, index), [slides, index])
  const accent = accentOf(slide.chapter)
  const atEnds = slide.kind === 'intro' || slide.kind === 'outro'
  const n = progress.chapters.length
  const place = slide.chapter ? progress.chapters.indexOf(slide.chapter) + 1 : 0
  return (
    <div
      data-ow-root
      className="relative h-full w-full overflow-hidden bg-[#12042a] text-white"
      style={{ fontFamily: FONT_HUD }}
    >
      <Suspense fallback={null}>
        <OpenWorldFonts />
      </Suspense>
      <Backdrop />
      <div className="relative z-10 mx-auto flex h-full w-full max-w-md flex-col px-5 pb-32 pt-12 md:max-w-xl md:pb-40">
        <header className="flex items-center justify-between gap-3 text-lg uppercase leading-none tracking-[0.22em]">
          <span className="truncate" style={{ color: accent, textShadow: neonGlow(accent, 0.6) }}>
            ◆ {slide.chapter ? DISTRICTS[slide.chapter].name : CITY_NAME}
          </span>
          <span className="shrink-0 text-white/70">
            {slide.chapter ? `${place}/${n}` : `${n} ${n === 1 ? 'district' : 'districts'}`}
          </span>
        </header>
        <div className="flex min-h-0 flex-1 flex-col justify-center-safe py-3">{children}</div>
      </div>
      <Hud progress={progress} showMinimap={!atEnds} />
    </div>
  )
}

/** Draw one slide in the Open World look; each kind is its own component so it can use hooks. */
function renderOpenWorldSlide(slide: Slide): JSX.Element {
  switch (slide.kind) {
    case 'intro':
      return <OpenWorldIntro slide={slide} />
    case 'chapter':
      return <OpenWorldChapterCard slide={slide} />
    case 'big-number':
      return <OpenWorldBigNumber slide={slide} />
    case 'ranking':
      return <OpenWorldLeaderboard slide={slide} />
    case 'distribution':
      return <OpenWorldDistribution slide={slide} />
    case 'streak':
      return <OpenWorldStreak slide={slide} />
    case 'map':
      return <OpenWorldTripMap slide={slide} />
    case 'timeline':
      return <OpenWorldTimeline slide={slide} />
    case 'series':
      return <OpenWorldSeries slide={slide} />
    case 'outro':
      return <OpenWorldOutro slide={slide} />
  }
}

/**
 * Open World: an original neon-sunset city where each chapter is a
 * district. The intro shows the whole map, each chapter opens on a
 * loading-screen poster for its district, the HUD's minimap and rep meter
 * track which districts are cleared, and the outro is the map with every
 * district cleared.
 */
export const openworldSkin: WrappedSkin = {
  id: 'openworld',
  name: 'Open World',
  Frame: OpenWorldFrame,
  renderSlide: renderOpenWorldSlide,
  progressColor: accentOf,
}
