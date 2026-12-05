import type { WrappedSkin } from '@/lib/wrapped/skin'

import { plainSkin } from './plain'

/** Open World skin. A plain-text stand-in until #532 lands the real one. */
export const openworldSkin: WrappedSkin = { ...plainSkin, id: 'openworld', name: 'Open World' }
