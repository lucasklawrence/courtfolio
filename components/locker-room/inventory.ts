import type { LockerZoneId } from './types'

type Item = {
  id: LockerZoneId
  /** Zero-based position in the gear sheet, omitted for the animated cat. */
  tile?: number
  /** Width as a percentage of the locker, independent of the tap area. */
  size: number
}
type Locker = {
  name: string
  plate: LockerZoneId
  color: string
  shelves: [Item[], Item[], Item[]]
}

/** Contents of the five lockers in shelf order, from the nameplate down to the shoe cubby. */
export const lockers: Locker[] = [
  {
    name: 'Hoops',
    plate: 'locker-placard-1',
    color: '#9e303c',
    shelves: [
      [
        { id: 'higher-division-trophy', tile: 0, size: 39 },
        { id: 'gold-trophy', tile: 2, size: 39 },
      ],
      [{ id: 'jerseys', tile: 1, size: 60 }],
      [{ id: 'melo-2', tile: 3, size: 51 }],
    ],
  },
  {
    name: 'Personal',
    plate: 'locker-placard-2',
    color: '#483987',
    shelves: [
      [{ id: 'straw-hat', tile: 4, size: 56 }],
      [
        { id: 'headphones', tile: 5, size: 36 },
        { id: 'duffel-bag', tile: 17, size: 43 },
      ],
      [{ id: 'way-of-wade-10', tile: 6, size: 51 }],
    ],
  },
  {
    name: 'Wild Card',
    plate: 'locker-placard-3',
    color: '#115d66',
    shelves: [
      [
        { id: 'ps5-controller-1', tile: 9, size: 36 },
        { id: 'ps5-controller-2', tile: 9, size: 36 },
      ],
      [
        { id: 'dad-jersey', tile: 7, size: 47 },
        { id: 'ps5', tile: 8, size: 40 },
      ],
      [{ id: 'zoe', size: 42 }],
    ],
  },
  {
    name: 'Canoga',
    plate: 'locker-placard-4',
    color: '#29498c',
    shelves: [
      [{ id: 'laptop', tile: 10, size: 49 }],
      [{ id: 'patent', tile: 11, size: 55 }],
      [{ id: 'harden-7', tile: 12, size: 51 }],
    ],
  },
  {
    name: 'Snap',
    plate: 'locker-placard-5',
    color: '#88441b',
    shelves: [
      [{ id: 'snap-values', tile: 13, size: 46 }],
      [
        { id: 'snap-jersey', tile: 14, size: 46 },
        { id: 'ghost-logo-jersey', tile: 16, size: 46 },
      ],
      [{ id: 'snap-shoes', tile: 15, size: 54 }],
    ],
  },
]
