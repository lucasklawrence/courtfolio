import { BannersView, type BannerSection } from './BannersView'
import { RoomFrame } from '@/components/court/RoomFrame'

const collections: BannerSection[] = [
  {
    label: 'Basketball',
    banners: [
      {
        year: '2022',
        title: 'DCSA Fall League — High Division Champs',
        lines: ['DCSA Fall', 'High Div.'],
        patch: 0,
      },
      {
        year: '2023',
        title: 'DCSA Winter League — Mythical 5 Selection',
        lines: ['DCSA', 'Mythical 5'],
        patch: 1,
      },
      {
        year: '2023',
        title: 'DCSA Summer League — 40+ Division Champs',
        lines: ['DCSA', '40+ Div.'],
        patch: 2,
      },
      {
        year: '2024',
        title: 'KBL Season 5 — Legends vs Rookies Champs',
        lines: ['KBL S5', 'Legends'],
        patch: 3,
      },
      {
        year: '2025',
        title: 'KBL Season 6 — All Star Champs',
        lines: ['KBL S6', 'All Star'],
        patch: 4,
      },
      {
        year: '2025',
        title: 'KBL Season 7 — Season Champs',
        lines: ['KBL S7', 'Champs'],
        patch: 5,
      },
    ],
  },
  {
    label: 'Tech',
    banners: [
      {
        year: '2021',
        title: 'Promoted to Senior Software Engineer',
        lines: ['Senior', 'Engineer'],
        patch: 6,
      },
      {
        year: '2024',
        title: 'Granted Patent on Network Sync',
        lines: ['Network', 'Patent'],
        patch: 7,
      },
      {
        year: '2025',
        title: 'Launched Production Grade NMS',
        lines: ['NMS', 'Launch'],
        patch: 8,
      },
      {
        year: '2025',
        title: 'Built Internal GitLab Management Portal',
        lines: ['GitLab', 'Portal'],
        patch: 9,
      },
      {
        year: '2026',
        title: 'Featured 3× in Snap Ads Internal AI Newsletter',
        lines: ['Snap Ads', 'Press ×3'],
        patch: 10,
      },
    ],
  },
  {
    label: 'Personal',
    banners: [
      {
        year: '2016',
        title: 'Graduated UCLA — B.S. Electrical Engineering',
        lines: ['UCLA', 'B.S. EE'],
        patch: 11,
      },
      {
        year: '2020',
        title: 'Graduated University of Miami — M.S. Computer Engineering',
        lines: ['Miami', 'M.S. CE'],
        patch: 12,
      },
      {
        year: '2025',
        title: 'Launched Bars of the Day',
        lines: ['Bars of', 'the Day'],
        patch: 13,
      },
      {
        year: '2025',
        title: 'Launched Memorial Site for Dad',
        lines: ['For', 'Dad'],
        patch: 14,
      },
    ],
  },
  {
    label: 'Fantasy',
    banners: [
      {
        year: '2023',
        title: 'Friends League Champion',
        lines: ['Friends', 'League'],
        patch: 15,
      },
      {
        year: '2024',
        title: 'Random League Champion',
        lines: ['Random', 'League'],
        patch: 16,
      },
      {
        year: '2025',
        title: 'Taylor Swift League Champion',
        lines: ['Swift', 'League'],
        patch: 17,
      },
    ],
  },
]

/** Show all four collections on the same overhead rail. */
export default function BannersClient() {
  return (
    <RoomFrame current="rafters" title="The Rafters">
      <BannersView sections={collections} />
    </RoomFrame>
  )
}
