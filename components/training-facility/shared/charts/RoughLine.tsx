import type { JSX } from 'react'
import { scaleLinear, type ScaleLinear } from 'd3-scale'
import { Axis, EmptyChart, type AxisTick } from './axes'
import { chartPalette } from './palette'
import { drawableToPaths, extent, getGenerator, roundSvgCoordinate } from './rough-svg'
import { resolveMargin, type ChartCommonProps } from './types'
import { wallClockTimeScale } from './wall-clock-scale'

export interface RoughLineProps<T> extends ChartCommonProps {
  data: T[]
  /**
   * The x value of a point. A `Date` must be a wall clock, such as `parseSessionDate`
   * or `pacificWallClock` returns. A real instant, such as `DayClock.toNoon` returns,
   * reads differently per timezone and would mismatch on hydration.
   */
  x: (d: T) => number | Date
  /**
   * The y value of a point, or `null` when the point has no value to plot.
   *
   * A `null` point keeps its place on the x axis but draws no dot, and the line
   * breaks across it instead of joining its neighbours. Use it for "nothing was
   * measured here", which is a different statement from zero.
   */
  y: (d: T) => number | null
  /** Line color. Defaults to rim-orange. */
  stroke?: string
  strokeWidth?: number
  /** Render a small rough dot at each data point. */
  showDots?: boolean
  dotRadius?: number
  /**
   * Optional secondary line drawn over the data line (but under the dots) as a
   * crisp dashed path — e.g. a regression or rolling-average trend. Its x-type
   * must match the data's (`number` or `Date`); its points are folded into the
   * axis extents so it never clips. Fewer than two points renders nothing.
   */
  overlay?: { x: number | Date; y: number }[]
  /** Overlay line color. Defaults to a muted ink so the data line stays dominant. */
  overlayStroke?: string
  /** Overlay stroke width. Defaults to 1.5. */
  overlayStrokeWidth?: number
  /** Overlay `stroke-dasharray`. Defaults to `'6 4'` — reads as "computed". */
  overlayDash?: string
  xLabel?: string
  yLabel?: string
  xTickCount?: number
  yTickCount?: number
  xTickFormat?: (value: number | Date) => string
  yTickFormat?: (value: number) => string
}

function isDateValue(v: number | Date): v is Date {
  return v instanceof Date
}

/** Domain span past which date ticks carry a year, in ms (~13 months). */
const YEAR_LABEL_THRESHOLD_MS = 400 * 24 * 60 * 60 * 1000

/**
 * Default label formatter for a time axis. `d3` places multi-year `.ticks()` on
 * January-1 boundaries, so a bare `month day` formatter renders a useless row
 * of identical "Jan 1" labels. Once the visible span exceeds ~a year, switch to
 * `month year` (e.g. `Jan 2024`) so each tick is distinguishable; keep the
 * compact `month day` for shorter spans.
 *
 * @param tick - Tick date to label.
 * @param spanMs - Full domain width in milliseconds.
 */
export function formatDateAxisTick(tick: Date, spanMs: number): string {
  // Pin the locale so axis labels read identically for every viewer instead of
  // following the runtime locale (`janv.` / `1月`).
  return spanMs > YEAR_LABEL_THRESHOLD_MS
    ? tick.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : tick.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function RoughLine<T>({
  data,
  x,
  y,
  width,
  height,
  margin,
  stroke = chartPalette.rimOrange,
  strokeWidth = 2,
  showDots = true,
  dotRadius = 4,
  overlay,
  overlayStroke = chartPalette.inkSoft,
  overlayStrokeWidth = 1.5,
  overlayDash = '6 4',
  roughness = 1.4,
  seed = 1,
  fontFamily = 'inherit',
  axisColor = chartPalette.inkBlack,
  xLabel,
  yLabel,
  xTickCount = 5,
  yTickCount = 5,
  xTickFormat,
  yTickFormat,
  className,
  ariaLabel,
  ariaLabelledBy,
  emptyMessage,
}: RoughLineProps<T>): JSX.Element {
  const m = resolveMargin(margin)
  const innerW = width - m.left - m.right
  const innerH = height - m.top - m.bottom

  const yValuesOrGaps = data.map(y)
  const yValues = yValuesOrGaps.filter((value): value is number => value !== null)

  // No data, or nothing but gaps: either way there is no value to scale to.
  if (yValues.length === 0) {
    return (
      <EmptyChart
        width={width}
        height={height}
        message={emptyMessage}
        fontFamily={fontFamily}
        className={className}
        ariaLabel={ariaLabel}
        ariaLabelledBy={ariaLabelledBy}
      />
    )
  }

  const xValues = data.map(x)
  const overlayXValues = overlay?.map(d => d.x) ?? []
  const overlayYValues = overlay?.map(d => d.y) ?? []
  const usingTime = isDateValue(xValues[0])

  // Each branch keeps its scale fully typed, so the rest of the function
  // can call `scaleX(value)` without union casts. The two branches are
  // structurally identical; the only difference is the input domain type.
  let scaleX: (value: number | Date) => number
  let xTicks: AxisTick[]
  if (usingTime) {
    const timeScale = wallClockTimeScale(
      [...(xValues as Date[]), ...(overlayXValues as Date[])],
      [0, innerW]
    )
    scaleX = v => timeScale.position(v as Date)
    xTicks = timeScale.ticks(xTickCount).map(({ date, offset }) => ({
      value: xTickFormat ? xTickFormat(date) : formatDateAxisTick(date, timeScale.spanMs),
      offset,
    }))
  } else {
    const [xMin, xMax] = extent([...(xValues as number[]), ...(overlayXValues as number[])])
    const linearScale: ScaleLinear<number, number> = scaleLinear()
      .domain([xMin, xMax])
      .range([0, innerW])
    scaleX = v => linearScale(v as number)
    xTicks = linearScale.ticks(xTickCount).map(tick => ({
      value: xTickFormat ? xTickFormat(tick) : String(tick),
      offset: linearScale(tick),
    }))
  }

  const [yMin, yMax] = extent([...yValues, ...overlayYValues])
  const yPad = (yMax - yMin) * 0.1 || 1
  const yScale = scaleLinear()
    .domain([yMin - yPad, yMax + yPad])
    .nice()
    .range([innerH, 0])

  // Runs of consecutive plotted points. A gap ends a run, so the line is drawn
  // per run and never across a point with no value.
  const runs: [number, number][][] = [[]]
  data.forEach((d, i) => {
    const value = yValuesOrGaps[i]
    if (value === null) {
      if (runs[runs.length - 1].length > 0) runs.push([])
      return
    }
    runs[runs.length - 1].push([scaleX(x(d)), yScale(value)])
  })
  const points = runs.flat()
  const overlayPoints: [number, number][] = overlay?.map(d => [scaleX(d.x), yScale(d.y)]) ?? []

  const gen = getGenerator()
  // A run of one point has no line to draw, only its dot. The first run keeps
  // the caller's seed, so a series with no gaps renders exactly as before.
  const linePaths = runs
    .filter(run => run.length >= 2)
    .map((run, i) => gen.linearPath(run, { stroke, strokeWidth, roughness, seed: seed + i * 1000 }))

  const yTicks: AxisTick[] = yScale.ticks(yTickCount).map(tick => ({
    value: yTickFormat ? yTickFormat(tick) : String(tick),
    offset: yScale(tick),
  }))

  return (
    <svg
      width={width}
      height={height}
      className={className}
      role="img"
      aria-label={ariaLabelledBy ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      {ariaLabel && !ariaLabelledBy && <title>{ariaLabel}</title>}
      <g transform={`translate(${m.left},${m.top})`}>
        <Axis
          orientation="bottom"
          position={innerH}
          start={0}
          end={innerW}
          ticks={xTicks}
          label={xLabel}
          color={axisColor}
          fontFamily={fontFamily}
          roughness={roughness}
          seed={seed + 100}
        />
        <Axis
          orientation="left"
          position={0}
          start={0}
          end={innerH}
          ticks={yTicks}
          label={yLabel}
          color={axisColor}
          fontFamily={fontFamily}
          roughness={roughness}
          seed={seed + 200}
        />
        {linePaths.map((linePath, run) =>
          drawableToPaths(linePath).map((p, i) => (
            <path
              key={`line-${run}-${i}`}
              data-testid="rough-line-segment"
              d={p.d}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))
        )}
        {overlayPoints.length >= 2 && (
          <path
            data-testid="rough-line-overlay"
            d={overlayPoints
              .map(
                ([px, py], i) =>
                  `${i === 0 ? 'M' : 'L'}${roundSvgCoordinate(px)},${roundSvgCoordinate(py)}`
              )
              .join(' ')}
            stroke={overlayStroke}
            strokeWidth={overlayStrokeWidth}
            strokeDasharray={overlayDash}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {showDots &&
          points.map(([px, py], i) => {
            const dot = gen.circle(px, py, dotRadius * 2, {
              fill: stroke,
              fillStyle: 'solid',
              stroke,
              strokeWidth: 1,
              roughness: roughness * 0.6,
              seed: seed + 300 + i,
            })
            return drawableToPaths(dot).map((p, j) => (
              <path
                key={`dot-${i}-${j}`}
                d={p.d}
                stroke={p.stroke}
                strokeWidth={p.strokeWidth}
                fill={p.fill ?? 'none'}
              />
            ))
          })}
      </g>
    </svg>
  )
}
