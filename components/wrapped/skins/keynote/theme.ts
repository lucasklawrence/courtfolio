/**
 * The Keynote skin's few constants: one accent on a black stage, one easing
 * curve, and the sizing rule that keeps a huge number on screen.
 */

/** The skin's single accent color, used sparingly: a top rank, a peak, a streak. */
export const KEYNOTE_ACCENT = '#86A8FF'

/** Hue of {@link KEYNOTE_ACCENT}, for tints such as the fitness rings. */
const ACCENT_HUE = 224

/**
 * A long, soft ease-out: quick to start, slow to settle. Every reveal uses it
 * so the pacing reads as one hand.
 */
export const KEYNOTE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]

/**
 * Tint of the accent for ring `index` of `count`, lightest outside. One hue
 * keeps the rings to the skin's single accent.
 */
export function ringColor(index: number, count: number): string {
  const t = count <= 1 ? 0 : index / (count - 1)
  return `hsl(${ACCENT_HUE} 100% ${Math.round(80 - t * 26)}%)`
}

/** Options for {@link fitFontSize}. */
export interface FitOptions {
  /** Largest size, as a CSS length ("16rem"). */
  max: string
  /**
   * Average glyph width as a fraction of the font size. About `0.6` for
   * semibold digits, a little more for capitals.
   */
  ratio?: number
  /** Share of the container's width the text may fill, in percent. Defaults to 88. */
  width?: number
  /** Optional height cap, as a CSS length ("28svh"), so desktop stays in proportion. */
  height?: string
}

/**
 * A CSS `font-size` that keeps `text` on one line inside its container: the
 * smaller of `max`, the width that fits its glyphs, and an optional height
 * cap. Uses container query units, so the parent must be an `@container`.
 */
export function fitFontSize(text: string, { max, ratio = 0.6, width = 88, height }: FitOptions) {
  const glyphs = Math.max(text.length, 1) * ratio
  const fit = `calc(${width}cqw / ${glyphs.toFixed(2)})`
  return `min(${max}, ${fit}${height ? `, ${height}` : ''})`
}
