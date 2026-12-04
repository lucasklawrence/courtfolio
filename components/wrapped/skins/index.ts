import type { SkinId, WrappedSkin } from '@/lib/wrapped/skin'

import { plainSkin } from './plain'

/**
 * The skin for each id. Every id points at the plain placeholder until its
 * real skin lands (Court Vision #530, Keynote #531, Open World #532); the
 * pager and the `?skin=` switch already work against it.
 */
const SKINS: Record<SkinId, WrappedSkin> = {
  court: plainSkin,
  keynote: { ...plainSkin, id: 'keynote' },
  openworld: { ...plainSkin, id: 'openworld' },
}

/** The skin to draw a story in. */
export function getSkin(id: SkinId): WrappedSkin {
  return SKINS[id]
}
