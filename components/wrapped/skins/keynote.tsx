import type { WrappedSkin } from '@/lib/wrapped/skin'

import { plainSkin } from './plain'

/** Keynote skin. A plain-text stand-in until #531 lands the real one. */
export const keynoteSkin: WrappedSkin = { ...plainSkin, id: 'keynote', name: 'Keynote' }
