# Court Vision

**Court Vision** – A basketball-themed portfolio that blends design, interaction, and technical storytelling.

[Live Site → lucasklawrence.com](https://lucasklawrence.com)

---

## Overview

This portfolio reimagines the developer showcase as a full-court experience. Explore zones like the Locker Room, Rafters, and Front Office — each revealing a different side of the story: technical depth, creativity, and personality.

---

## Features

- **Playable court** – Use WASD, arrow keys, the direction pad, or tap the floor. Enter opens a nearby stop or pets Zoë. Space spins the ball.
- **Tunnel entrance** – Run onto the court with Zoë. Skip with Escape or replay from Menu.
- **Moves and Tour** – Preview each move, walk the guided route, or select any landmark directly. See the [display and movement guide](docs/sprite-movement-notes.md) for layout, artwork and test instructions.
- **Locker Room** – Themed lockers represent work history, creativity, and future plans
  - Hoops: trophies, jerseys, gear
  - Personal: passions and style
  - Wildcard: tribute, games, Zoe the cat
  - Canoga: current company with patent and product dashboards
  - Next Team: placeholder jersey, open to new opportunities
- **Banner Wall ("The Rafters")** – Achievements across:
  - Tech: Patent, internal platforms, production-grade launches
  - Personal: Launch of *Bars of the Day*
  - Basketball: League titles, Mythical 5, All-Star selections
- **Front Office (Contact Page)** – A scouting-room metaphor:
  - Resume clipboard, coffee table, framed jersey
  - Scouting report, shot range (React, Spring Boot, Kafka, SVG, etc.)
  - LinkedIn/email contact
- **Mobile-First UX** – Touch gestures, orientation handling, zoom support
- **Accessible** – Pointer-safe buttons, motion preferences, keyboard support

---

## Tech Stack

- **Next.js** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Framer Motion**
- **Custom SVGs**
- **shadcn/ui** (select components)
- No external DB (yet) — all content is static/local

---

## Folder Structure

```
.
├── app/              # Next.js routes
├── components/       # Court, overlays, locker room, contact, etc.
├── constants/        # Benchmarks, training data and fixtures
├── public/           # Static assets (SVGs, images)
├── utils/            # Hooks and shared helpers
```

---

## Running Locally

```bash
npm install
npm run dev
```

Then visit [http://localhost:3000](http://localhost:3000)

No `.env` is required for the main site. The Training Facility routes are
gated by three flags — set whichever areas you want to see:

```bash
NEXT_PUBLIC_ENABLE_TF_GYM=true            # cardio + OrangeTheory
NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM=true    # strength log + trophy room
NEXT_PUBLIC_ENABLE_TRAINING_FACILITY=true # the lobby + the combine
```

Each must be exactly the string `true`. See `.env.example` for what each
one covers.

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

© 2025 Lucas Lawrence. All rights reserved.
