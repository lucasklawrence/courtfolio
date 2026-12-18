import { LockerZoneId } from './types'

/** Short stories read in the locker room and exposed as accessible names on the gear. */
export const lockerZoneTooltips: Record<LockerZoneId, { title: string; description: string }> = {
  'scout-report': {
    title: 'Scouting Report',
    description: 'Breaking down opponents, ideas, and next moves.',
  },
  laptop: {
    title: 'Laptop',
    description: 'A little network monitoring dashboard on the screen.',
  },
  jerseys: {
    title: 'Jerseys',
    description: 'The white UNDSPTD No. 77 is the one I wear on the court.',
  },
  'straw-hat': {
    title: 'Straw Hat',
    description: 'The One Piece is real!',
  },
  'duffel-bag': {
    title: 'Duffel Bag',
    description: 'My game bag, down to the No. 77 patch.',
  },
  'dad-jersey': {
    title: 'Dad Jersey',
    description: 'Dad’s FLO No. 5 hangs here next to my gear.',
  },
  'locker-placard-4': {
    title: 'Canoga Placard',
    description: 'The network systems I worked on at Canoga.',
  },
  'locker-placard-2': {
    title: 'Personal Placard',
    description: 'A straw hat, my headphones and a pair of Wades.',
  },
  'locker-placard-1': {
    title: 'Hoops Placard',
    description: 'Two trophies up top, my No. 77 underneath.',
  },
  'locker-placard-3': {
    title: 'Wild Card Placard',
    description: 'Two controllers. One very sleepy teammate.',
  },
  'locker-placard-5': {
    title: 'Snap Placard',
    description: 'My Snap kit, from the yellow No. 4 to the matching shoes.',
  },
  'question-jersey': {
    title: 'Question Jersey',
    description: "Something's brewing. Maybe your logo fits here?",
  },
  zoe: {
    title: 'Zoe',
    description: 'Mascot and co-pilot through the late nights.',
  },
  'higher-division-trophy': {
    title: 'Higher Division Trophy',
    description: 'We moved up a division and won it. DCSA, fall 2022.',
  },
  'gold-trophy': {
    title: 'Gold Trophy',
    description: 'Look closely. There’s a tiny player on top of this one.',
  },
  patent: {
    title: 'Patent',
    description: 'My network sync patent was granted in 2024.',
  },
  headphones: {
    title: 'Headphones',
    description: 'For the playlist that gets me through a late build.',
  },
  'melo-2': {
    title: 'Melo 2s',
    description: 'You can spot that lime green from the rafters.',
  },
  'way-of-wade-10': {
    title: 'Way of Wade 10s',
    description: 'White uppers with a little pink and blue.',
  },
  'harden-7': {
    title: 'Harden Vol. 7',
    description: 'The teal pair. Give me a little space to go one-on-one.',
  },
  ps5: {
    title: 'PS5 Console',
    description: 'The PS5 lives right below its two controllers.',
  },
  'ps5-controller-1': {
    title: 'PS5 Controller (Left)',
    description: 'Player one. I’ve got this side.',
  },
  'ps5-controller-2': {
    title: 'PS5 Controller (Right)',
    description: 'Player two. This one’s yours.',
  },
  'snap-values': {
    title: 'Snap Values',
    description: 'Kind, smart and creative. One book for each.',
  },
  'snap-jersey': {
    title: 'Snap Jersey',
    description: 'Yellow No. 4, the home kit for Snap.',
  },
  'snap-shoes': {
    title: 'Snap Shoes',
    description: 'Yellow and white to match the No. 4 jersey.',
  },
  'ghost-logo-jersey': {
    title: 'Ghost Logo Jersey',
    description: 'Same No. 4 and ghost, in the dark kit.',
  },
}

/** Show the selected object's name and story. */
export const LockerInfo = ({ zoneId }: { zoneId: LockerZoneId }) => {
  const info = lockerZoneTooltips[zoneId]
  if (!info) return null

  return (
    <div>
      <h2 className="text-xl font-bold mb-1">{info.title}</h2>
      <p className="text-sm text-neutral-300">{info.description}</p>
    </div>
  )
}
