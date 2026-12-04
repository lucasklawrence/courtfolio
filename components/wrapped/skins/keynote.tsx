import type { JSX } from 'react'

import type { WrappedSkin } from '@/lib/wrapped/skin'
import type { Slide } from '@/lib/wrapped/slides'

import { KeynoteDistribution, KeynoteSeries } from './keynote/charts'
import { KeynoteFrame } from './keynote/KeynoteFrame'
import { KeynoteMap } from './keynote/KeynoteMap'
import {
  KeynoteBigNumber,
  KeynoteChapter,
  KeynoteIntro,
  KeynoteOutro,
  KeynoteRanking,
  KeynoteStreak,
  KeynoteTimeline,
} from './keynote/slides'

/**
 * Draw one slide in the Keynote style. Each kind is its own component, since
 * the reveals need hooks (reduced motion, the story context).
 */
function renderKeynoteSlide(slide: Slide): JSX.Element {
  switch (slide.kind) {
    case 'intro':
      return <KeynoteIntro slide={slide} />
    case 'chapter':
      return <KeynoteChapter slide={slide} />
    case 'big-number':
      return <KeynoteBigNumber slide={slide} />
    case 'ranking':
      return <KeynoteRanking slide={slide} />
    case 'distribution':
      return <KeynoteDistribution slide={slide} />
    case 'streak':
      return <KeynoteStreak slide={slide} />
    case 'map':
      return <KeynoteMap slide={slide} />
    case 'timeline':
      return <KeynoteTimeline slide={slide} />
    case 'series':
      return <KeynoteSeries slide={slide} />
    case 'outro':
      return <KeynoteOutro slide={slide} />
  }
}

/**
 * Keynote: a minimal product-keynote presentation. A black stage, one idea
 * per slide (usually a single huge number and one line of context), and
 * slow fade-and-scale reveals that let pacing do the work. One accent color,
 * thin lines for charts, and the Weight Room's rings for fitness. Every
 * reveal has a static form under `prefers-reduced-motion`.
 */
export const keynoteSkin: WrappedSkin = {
  id: 'keynote',
  name: 'Keynote',
  Frame: KeynoteFrame,
  renderSlide: renderKeynoteSlide,
}
