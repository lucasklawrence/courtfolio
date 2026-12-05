import type { JSX } from 'react'

import type { WrappedSkin } from '@/lib/wrapped/skin'
import type { Slide } from '@/lib/wrapped/slides'

import { CourtBigNumber } from './court/BigNumberSlide'
import { CHAPTER_PROGRESS_COLOR, STORY_PROGRESS_COLOR } from './court/chapters'
import { CourtDistribution } from './court/DistributionSlide'
import { CourtFrame } from './court/CourtFrame'
import { CourtIntro } from './court/IntroSlide'
import { CourtMap } from './court/MapSlide'
import { CourtOutro } from './court/OutroSlide'
import { CourtRanking } from './court/RankingSlide'
import { CourtSeries } from './court/SeriesSlide'
import { CourtStreak } from './court/StreakSlide'
import { CourtTimeline } from './court/TimelineSlide'
import { CourtChapter } from './court/TradingCard'

/**
 * Draw one slide in Court Vision. Each slide is keyed by its id so moving
 * between two slides of the same kind remounts the component and replays
 * its entrance (count-up, reveal) instead of updating in place.
 */
function renderCourtSlide(slide: Slide): JSX.Element {
  switch (slide.kind) {
    case 'intro':
      return <CourtIntro key={slide.id} slide={slide} />
    case 'chapter':
      return <CourtChapter key={slide.id} slide={slide} />
    case 'big-number':
      return <CourtBigNumber key={slide.id} slide={slide} />
    case 'ranking':
      return <CourtRanking key={slide.id} slide={slide} />
    case 'distribution':
      return <CourtDistribution key={slide.id} slide={slide} />
    case 'streak':
      return <CourtStreak key={slide.id} slide={slide} />
    case 'map':
      return <CourtMap key={slide.id} slide={slide} />
    case 'timeline':
      return <CourtTimeline key={slide.id} slide={slide} />
    case 'series':
      return <CourtSeries key={slide.id} slide={slide} />
    case 'outro':
      return <CourtOutro key={slide.id} slide={slide} />
  }
}

/**
 * Court Vision: Wrapped in the site's own brand. The year tips off on a
 * jumbotron, numbers count up on the scoreboard, rankings are box scores,
 * hours and streaks are shot charts and heat maps, milestones hang in the
 * rafters, and every chapter is a trading card that ends up in the outro's
 * season set.
 */
export const courtSkin: WrappedSkin = {
  id: 'court',
  name: 'Court Vision',
  Frame: CourtFrame,
  renderSlide: renderCourtSlide,
  progressColor: chapter => (chapter ? CHAPTER_PROGRESS_COLOR : STORY_PROGRESS_COLOR),
}
