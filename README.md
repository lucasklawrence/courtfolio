# Court Vision

**Court Vision** – A basketball-themed portfolio that blends design, interaction, and technical storytelling.

[Live Site → lucasklawrence.com](https://lucasklawrence.com)

---

## Overview

This portfolio reimagines the developer showcase as a full-court experience. Walk the court, step into the Locker Room, the Rafters or the Front Office, and each room tells a different part of the story.

Behind it sits a second product: the **Training Facility**, a personal fitness dashboard backed by Supabase and fed by Apple Health, OrangeTheory emails and a hand-kept strength log.

---

## The arena

- **Playable court** – Use WASD, arrow keys, the direction pad, or tap the floor. Enter opens a nearby stop or pets Zoë. Hold the left mouse button to aim and release to shoot.
- **Tunnel entrance** – Run onto the court with Zoë. Skip with Escape or replay from Menu.
- **Moves and Tour** – Preview each move, walk the guided route, or select any landmark directly. See the [display and movement guide](docs/sprite-movement-notes.md) for layout, artwork and test instructions.
- **Locker Room** (`/locker-room`) – Five lockers: Hoops, Personal, Wild Card, Canoga (previous company) and Snap (current team).
- **The Rafters** (`/banners`) – 18 pennants across Basketball, Tech, Personal and Fantasy.
- **Project Binder** (`/projects`) – Nine illustrated project cards that open into a detail view.
- **Front Office** (`/contact`) – LinkedIn, email, résumé and a scouting report.
- **Accessible** – Keyboard routes through every room, captions, and support for reduced motion.

## Behind feature flags or sign-in

| Area | Route | What it is |
|---|---|---|
| Gym | `/training-facility/gym` | Cardio sessions, heart-rate zones and OrangeTheory classes |
| Weight Room | `/training-facility/weight-room` | Strength log, workouts and templates, history, eras and the Trophy Room |
| Lobby and Combine | `/training-facility`, `/training-facility/combine` | The hallway, and athletic benchmarks |
| Draft Room | `/draft-room` | A panel of AI judges reviewing this site, replayed from a stored run |
| Wrapped | `/wrapped/[year]` | A year in review with three skins. Owner only |

---

## Tech stack

- **Next.js 16** (App Router), **React 19**, **TypeScript**
- **Tailwind CSS 4** and CSS Modules
- **Supabase** (Postgres and magic-link auth)
- **Framer Motion**, pixel sprites and custom SVGs
- **rough.js** and **d3-scale** for the hand-drawn charts
- **Zod** for validating every row and payload
- **Vitest** and **Playwright** (Chromium and mobile WebKit)
- **Vercel** hosting, **GitHub Actions** for CI and scheduled imports

---

## Folder structure

```
.
├── app/              # Routes, API handlers and auth callbacks
├── components/       # Court, rooms, Training Facility, Wrapped, shared UI
├── constants/        # Benchmarks, heart-rate zones and demo fixtures
├── docs/             # Architecture, operations and design notes
├── e2e/              # Playwright specs and a fake Supabase for admin tests
├── lib/              # Data access, domain logic, auth, schemas, telemetry
├── public/           # Sprites, SVGs, textures and the résumé
├── scripts/          # Importers, artwork generators and worktree helpers
├── supabase/         # Database migrations
├── types/            # Shared TypeScript types
└── utils/            # Browser hooks and small helpers
```

---

## Running locally

Needs Node 24 or newer (`.nvmrc`).

```bash
npm install
npm run dev
```

Then visit [http://localhost:3000](http://localhost:3000).

The arena needs no `.env`. The Training Facility and Draft Room return 404 until their flags are set to exactly `true`:

```bash
NEXT_PUBLIC_ENABLE_TF_GYM=true            # cardio + OrangeTheory
NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM=true    # strength log + Trophy Room
NEXT_PUBLIC_ENABLE_TRAINING_FACILITY=true # the lobby + the Combine
NEXT_PUBLIC_ENABLE_DRAFT_ROOM=true        # the judge panel replay
```

Live data and sign-in also need Supabase credentials. `.env.example` explains every variable.

### Checks

| Command | What it covers |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run format:check` | Prettier |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright. It starts its own servers and never touches real data |

CI runs all of these on every pull request.

---

## Documentation

| Doc | Read it for |
|---|---|
| [Architecture](docs/architecture.md) | How the system fits together, the data model and who can read what |
| [Operations](docs/operations.md) | Scheduled jobs, alerts, staging and what to do when something breaks |
| [Scripts](scripts/README.md) | Every importer and helper, with its flags and required variables |
| [Court display and movement](docs/sprite-movement-notes.md) | Editing the playable court and its artwork |
| [Design system](docs/design-system.md) | Brand, colors, type and the pixel-art layer |
| [Animation guide](docs/animation-guide.md) | Motion techniques and performance rules |
| [React review principles](docs/react-review-principles.md) | What to look for in a component review |
| [Apple Health auto-sync](docs/health-auto-sync-shortcut.md) | Setting up the iPhone Shortcut |
| [Training Facility PRD](docs/training-facility-prd.md) | The original plan. Kept as history |
| [Changelog](CHANGELOG.md) | What changed, month by month |
| [CLAUDE.md](CLAUDE.md) | Rules for AI agents working in this repo |

---

## SVG assets

The illustrated assets under `public/locker-room/` and
`public/training-facility/` are each a single `<symbol id="…">` rendered
through `components/common/SvgUse.tsx` as
`<use href="/file.svg#SymbolId" />`. That external fragment reference is a
contract: the symbol's `id` and `viewBox` must survive any optimization.

Run SVGO over both asset trees in place with:

```bash
npm run optimize:svg
```

Configuration lives in `svgo.config.mjs`. Two `preset-default` plugins are
disabled because they assume self-contained SVGs and would break the
external `<use>`:

- **`cleanupIds`** — the symbol `id` is referenced from outside the file,
  so SVGO would treat it as unused and strip/minify it.
- **`removeHiddenElems`** — a top-level `<symbol>` with no in-file `<use>`
  looks dead to SVGO and gets deleted, gutting the asset to an empty
  `<svg/>`.

Precision is pinned at `floatPrecision: 3` — a deliberate "zero visible
change" baseline. The source art is traced at 2-decimal coordinates, so
precision 3 preserves geometry exactly; the ~40% size win comes from
lossless whitespace/metadata stripping and path re-encoding, not from
dropping detail. Lower precision was rejected: it visibly softened fine
strokes for only a few extra percent. Re-run `optimize:svg` after dropping
any new SVG into those folders.

---

## Contact

Connect via the Front Office in the site, or directly:

- [lucasklawrence@gmail.com](mailto:lucasklawrence@gmail.com)
- [linkedin.com/in/lucasklawrence](https://linkedin.com/in/lucasklawrence)

---

## License

This is a personal portfolio project by Lucas Lawrence, published publicly for transparency and inspiration.

All code, design assets, and content are **not licensed for reuse**.  
Please do not copy or republish without written permission.

© 2025–2026 Lucas Lawrence. All rights reserved.
