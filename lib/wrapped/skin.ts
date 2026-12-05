import type { ComponentType, ReactNode } from 'react'

import type { WrappedChapterName } from '@/lib/schemas/wrapped'

import type { Slide } from './slides'

/** The skins a story can be shown in, chosen with `?skin=`. */
export const SKIN_IDS = ['court', 'keynote', 'openworld'] as const

/** One of {@link SKIN_IDS}. */
export type SkinId = (typeof SKIN_IDS)[number]

/** The skin used when `?skin=` is missing or unknown. */
export const DEFAULT_SKIN: SkinId = 'court'

/**
 * Read `?skin=` into a known skin id. An unknown or repeated value falls back
 * to {@link DEFAULT_SKIN} rather than failing the page.
 */
export function resolveSkinId(raw: string | string[] | undefined): SkinId {
  const value = Array.isArray(raw) ? raw[0] : raw
  return (SKIN_IDS as readonly string[]).includes(value ?? '') ? (value as SkinId) : DEFAULT_SKIN
}

/** What a skin's {@link WrappedSkin.Frame} is given around each slide. */
export interface SkinFrameProps {
  /** The slide being shown. */
  slide: Slide
  /** The whole story, for chrome that shows progress across chapters (a minimap, a season set). */
  slides: readonly Slide[]
  /** Its position in the story, from 0. */
  index: number
  /** Number of slides in the story. */
  total: number
  /** The slide's rendered content, from {@link WrappedSkin.renderSlide}. */
  children: ReactNode
}

/**
 * A look for the story. The pager owns navigation, progress and input; a skin
 * only decides how a slide, and the page around it, are drawn.
 *
 * A skin must render every {@link Slide} kind. The pager draws its progress
 * bar and tap zones above the frame, so a skin should leave the top ~40px
 * free of anything that needs to be read.
 */
export interface WrappedSkin {
  /** Which skin this is. */
  id: SkinId
  /** Human name, for a skin switcher. */
  name: string
  /** Full-screen backdrop around the slide (colors, texture, chrome). */
  Frame: ComponentType<SkinFrameProps>
  /** Draw one slide's content. */
  renderSlide(slide: Slide): ReactNode
  /** Optional per-chapter accent color for the progress bar; CSS color. */
  progressColor?(chapter: WrappedChapterName | null): string
}
