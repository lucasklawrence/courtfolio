import Link from 'next/link'

import type { CardioData } from '@/types/cardio'
import {
  deriveWeeklyCardioTotals,
  pickLatestRestingHr,
  pickLatestVo2max,
} from '@/lib/training-facility/wall-fixtures'

import { HardwoodFloor, SCENE_PALETTE, SceneDefs, WallBand } from './scene-primitives'
import { Basketball, SweatTowel, WaterBottle } from './assets/character-props'
import {
  BenchWithTablet,
  DoorToCombine,
  HrMonitor,
  IndoorTrackSilhouette,
  Vo2MaxWhiteboard,
  WallScoreboard,
} from './assets/gym-fixtures'
import { StairclimberSvg } from './assets/equipment/StairclimberSvg'
import { TreadmillSvg } from './assets/equipment/TreadmillSvg'

const VIEWBOX_WIDTH = 1600
const VIEWBOX_HEIGHT = 900
const FLOOR_TOP = 600

/** Cap matches the existing painted polylines so chart geometry stays stable between empty and populated states. */
const HR_SPARKLINE_LIMIT = 9
const VO2_TREND_LIMIT = 7

/** Hand-marked font for the OrangeTheory signpost, matching the scene's other captions. */
const SIGN_FONT = "'Patrick Hand', system-ui, sans-serif"

/** Props for {@link GymScene}. */
export interface GymSceneProps {
  /**
   * Cardio dataset used to hydrate the wall fixtures (HR monitor,
   * VO2max whiteboard, wall scoreboard). Pass `null` (or omit) to render
   * the fixtures with their painted placeholder values — the empty
   * state of `getCardioData()` returning `null` before the first
   * `cardio.json` import.
   */
  cardioData?: CardioData | null
  /** Forward the empty-state preview request to stations that support it. */
  preview?: '' | '?preview=demo'
}

/**
 * Side-on illustration of The Gym — the cardio sub-area of the Training
 * Facility. Mirrors PRD §7.4: stair climber centered, treadmill on the left,
 * indoor track silhouette curving along the back wall, HR monitor + VO2max
 * whiteboard + wall scoreboard along the wall, bench with a clipboard, and
 * a back door that leads to The Combine. Inhabited touches — sweat towel
 * draped over the treadmill rail, a water bottle by the bench, a basketball
 * tucked beside the stair climber — give the room warmth without crowding.
 *
 * Wall fixtures hydrate from `cardioData` when provided. Without data
 * they render their painted placeholder values so the scene still reads
 * as a populated room before any Apple Health import has landed.
 */
export function GymScene({ cardioData = null, preview = '' }: GymSceneProps = {}) {
  const hr = pickLatestRestingHr(cardioData, HR_SPARKLINE_LIMIT)
  const vo2 = pickLatestVo2max(cardioData, VO2_TREND_LIMIT)
  const weekly = deriveWeeklyCardioTotals(cardioData)
  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full select-none"
      role="img"
      aria-label="The Gym — side-on view of stair climber, treadmill, indoor track, wall fixtures, bench, and a door leading to the Combine."
    >
      <SceneDefs />

      <WallBand width={VIEWBOX_WIDTH} height={FLOOR_TOP} />
      <rect x={0} y={0} width={VIEWBOX_WIDTH} height={FLOOR_TOP} fill="url(#sceneSpotlight)" />

      {/*
        Indoor-track group — same hover/focus pattern as the treadmill and
        stair-climber links. The silhouette is a thin band at the back wall,
        so the bounding rect extends slightly above it to cover the
        "indoor track" handwritten label and a forgiving amount below the
        lane lines.
      */}
      <Link
        href={`/training-facility/gym/track${preview}`}
        aria-label="Open the track detail view"
        className="group focus:outline-none"
      >
        <IndoorTrackSilhouette />
        <rect
          x={60}
          y={485}
          width={1480}
          height={90}
          fill={SCENE_PALETTE.creamBright}
          className="opacity-0 transition-opacity group-hover:opacity-10 group-focus-visible:opacity-15"
        />
        <rect
          x={60}
          y={485}
          width={1480}
          height={90}
          fill="none"
          stroke={SCENE_PALETTE.rim}
          strokeWidth={4}
          strokeDasharray="6 4"
          rx={6}
          className="opacity-0 transition-opacity group-focus-visible:opacity-100"
        />
      </Link>

      <HardwoodFloor y={FLOOR_TOP} height={VIEWBOX_HEIGHT - FLOOR_TOP} width={VIEWBOX_WIDTH} />

      {/* Wall fixtures (back-most) */}
      <HrMonitor bpm={hr?.bpm} sparkline={hr?.series} />
      <Vo2MaxWhiteboard value={vo2?.value} trend={vo2?.series} />
      <WallScoreboard
        preview={preview}
        sessions={weekly?.sessions}
        durationLabel={weekly?.durationLabel}
        milesLabel={weekly?.milesLabel}
      />

      {/*
        Treadmill group — same hover/focus pattern as the stair-climber
        link below. Bounding rect spans from the front handlebar top
        (y≈410) down past the deck shadow and the "treadmill" caption
        (y≈870), wide enough to cover the cast shadow on both ends.
      */}
      <Link
        href={`/training-facility/gym/treadmill${preview}`}
        aria-label="Open the treadmill detail view"
        className="group focus:outline-none"
      >
        <TreadmillSvg
          x={115}
          y={400}
          width={365}
          height={475}
          preserveAspectRatio="xMidYMax meet"
        />
        <rect
          x={115}
          y={400}
          width={365}
          height={475}
          fill={SCENE_PALETTE.creamBright}
          className="opacity-0 transition-opacity group-hover:opacity-10 group-focus-visible:opacity-15"
        />
        <rect
          x={115}
          y={400}
          width={365}
          height={475}
          fill="none"
          stroke={SCENE_PALETTE.rim}
          strokeWidth={4}
          strokeDasharray="6 4"
          rx={6}
          className="opacity-0 transition-opacity group-focus-visible:opacity-100"
        />
      </Link>
      <SweatTowel />

      {/*
        Stair-climber group is wrapped in a Next.js `<Link>` to its detail
        view (PRD §7.4). Same pattern as `DoorToCombine` — group-scoped
        hover/focus overlays sit on top of the asset and only become visible
        when the parent anchor is hovered or keyboard-focused, so the static
        scene stays clean.
      */}
      <Link
        href={`/training-facility/gym/stair${preview}`}
        aria-label="Open the stair climber detail view"
        className="group focus:outline-none"
      >
        <StairclimberSvg
          x={500}
          y={395}
          width={460}
          height={485}
          preserveAspectRatio="xMidYMax meet"
        />
        {/* Hover/focus tint over the stair-climber footprint */}
        <rect
          x={500}
          y={395}
          width={460}
          height={485}
          fill={SCENE_PALETTE.creamBright}
          className="opacity-0 transition-opacity group-hover:opacity-10 group-focus-visible:opacity-15"
        />
        {/* Focus ring — visible only when keyboard-focused */}
        <rect
          x={500}
          y={395}
          width={460}
          height={485}
          fill="none"
          stroke={SCENE_PALETTE.rim}
          strokeWidth={4}
          strokeDasharray="6 4"
          rx={6}
          className="opacity-0 transition-opacity group-focus-visible:opacity-100"
        />
      </Link>
      {/* Basketball tucked next to the stair climber */}
      <Basketball cx={910} cy={812} r={18} seed={900} />

      <BenchWithTablet />
      {/* Water bottle on the floor at the bench's right foot */}
      <WaterBottle
        x={1180}
        y={758}
        bodyFill={SCENE_PALETTE.rim}
        capFill={SCENE_PALETTE.ink}
        labelFill={SCENE_PALETTE.creamBright}
        mark="H₂O"
        seed={920}
      />

      {/*
        OrangeTheory signpost — the "lighter" entry chosen for #256 instead of
        a bespoke equipment asset. A freestanding floor placard in the empty
        left-foreground, using the same group hover/focus overlay pattern as
        the equipment links. A bespoke OTF equipment illustration can replace
        it later (tracked as a follow-up).
      */}
      <Link
        href="/training-facility/gym/otf"
        aria-label="Open the OrangeTheory detail view"
        className="group focus:outline-none"
      >
        {/* Base shadow + post */}
        <ellipse cx={67} cy={858} rx={42} ry={7} fill={SCENE_PALETTE.ink} opacity={0.5} />
        <rect x={62} y={718} width={10} height={138} fill={SCENE_PALETTE.hardwoodDark} />
        {/* Placard */}
        <rect
          x={20}
          y={628}
          width={94}
          height={98}
          rx={6}
          fill={SCENE_PALETTE.creamBright}
          stroke={SCENE_PALETTE.ink}
          strokeWidth={3}
        />
        <text
          x={67}
          y={668}
          textAnchor="middle"
          fill={SCENE_PALETTE.rim}
          fontFamily={SIGN_FONT}
          fontSize={34}
          fontWeight={700}
        >
          OTF
        </text>
        <text
          x={67}
          y={690}
          textAnchor="middle"
          fill={SCENE_PALETTE.inkSoft}
          fontFamily={SIGN_FONT}
          fontSize={11}
          letterSpacing={1}
        >
          orangetheory
        </text>
        <text
          x={67}
          y={712}
          textAnchor="middle"
          fill={SCENE_PALETTE.inkSoft}
          fontFamily={SIGN_FONT}
          fontSize={15}
          fontWeight={700}
        >
          studio →
        </text>
        {/* Hover tint */}
        <rect
          x={18}
          y={620}
          width={94}
          height={245}
          fill={SCENE_PALETTE.creamBright}
          className="opacity-0 transition-opacity group-hover:opacity-10 group-focus-visible:opacity-15"
        />
        {/* Focus ring */}
        <rect
          x={18}
          y={620}
          width={94}
          height={245}
          fill="none"
          stroke={SCENE_PALETTE.rim}
          strokeWidth={4}
          strokeDasharray="6 4"
          rx={6}
          className="opacity-0 transition-opacity group-focus-visible:opacity-100"
        />
      </Link>

      <DoorToCombine preview={preview} />
    </svg>
  )
}
