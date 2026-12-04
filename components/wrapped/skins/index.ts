import type { SkinId, WrappedSkin } from '@/lib/wrapped/skin'

import { courtSkin } from './court'
import { keynoteSkin } from './keynote'
import { openworldSkin } from './openworld'

/**
 * The skin for each id. Each skin lives in its own `./<id>.tsx` entry file
 * (plus an optional `./<id>/` folder of parts), so the skins can be built and
 * reviewed independently.
 */
const SKINS: Record<SkinId, WrappedSkin> = {
  court: courtSkin,
  keynote: keynoteSkin,
  openworld: openworldSkin,
}

/** Every skin, in {@link SkinId} order; for tests and a skin switcher. */
export const ALL_SKINS: readonly WrappedSkin[] = Object.values(SKINS)

/** The skin to draw a story in. */
export function getSkin(id: SkinId): WrappedSkin {
  return SKINS[id]
}
