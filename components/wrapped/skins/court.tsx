import type { WrappedSkin } from '@/lib/wrapped/skin'

import { plainSkin } from './plain'

/** Court Vision skin. A plain-text stand-in until #530 lands the real one. */
export const courtSkin: WrappedSkin = { ...plainSkin, id: 'court', name: 'Court Vision' }
