import { Audiowide, Monoton, VT323 } from 'next/font/google'
import type { JSX } from 'react'

/** Neon-tube display face for district names and the year (SIL Open Font License 1.1). */
const display = Monoton({ weight: '400', subsets: ['latin'], display: 'swap' })

/** Pixel terminal face for the HUD and small type (SIL Open Font License 1.1). */
const hud = VT323({ weight: '400', subsets: ['latin'], display: 'swap' })

/** Wide techno face for big numbers (SIL Open Font License 1.1). */
const numerals = Audiowide({ weight: '400', subsets: ['latin'], display: 'swap' })

/**
 * Publishes the skin's three fonts as CSS variables on `[data-ow-root]`
 * (`--ow-display`, `--ow-hud`, `--ow-num`), which the skin's styles read
 * with system fallbacks.
 *
 * This lives in its own module, loaded lazily by the frame, because
 * `next/font` only exists inside a Next build: under Vitest the import
 * fails, the lazy load falls back to nothing, and the skin still renders in
 * its fallback faces.
 */
export default function OpenWorldFonts(): JSX.Element {
  const css =
    `[data-ow-root]{--ow-display:${display.style.fontFamily};` +
    `--ow-hud:${hud.style.fontFamily};--ow-num:${numerals.style.fontFamily};}`
  // The values come from next/font, not from user data.
  return <style dangerouslySetInnerHTML={{ __html: css }} />
}
