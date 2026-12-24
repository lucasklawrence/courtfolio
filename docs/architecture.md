# Court Vision — Architecture (C4 Model)

A [C4](https://c4model.com/) view of **Court Vision** (`lucasklawrence.com`) — a basketball‑themed personal
portfolio that doubles as a private personal‑analytics dashboard for fitness data.

**Stack:** Next.js 16 (App Router, RSC) · React 19 · TypeScript · Tailwind 4 · Supabase (Postgres + Auth) ·
framer‑motion · roughjs + d3‑scale · Zod · Vercel (hosting + Web Analytics). Ingestion/tooling in Node + Python;
CI and scheduled jobs on GitHub Actions.

**Snapshot:** `main` @ `22bb835` (#582), December 2026. For running and fixing the system, see [operations.md](./operations.md).

> **How to read this.** C4 describes software as four nested levels of zoom — **Context** (the system among its
> users and neighbours), **Containers** (separately deployable/runnable things + data stores), **Components**
> (the major building blocks inside a container), and Code. This doc covers L1–L3 plus two supplementary views
> (data ingestion and the data model). All diagrams are Mermaid and render on GitHub. The L1–L3 views
> express C4 semantics as colour‑coded flowcharts — **orange** = the system & its containers, **dark** = people,
> **tan** = external systems, **green cylinders** = data stores, **dashed** = batch/offline jobs — laid out for
> clean arrow routing.

---

## 1. System Context (L1)

Who and what Court Vision talks to.

```mermaid
flowchart LR
  visitor(["Visitor / Recruiter"]):::person
  owner(["Owner / Admin (Lucas)"]):::person
  applehealth["Apple Health"]:::ext
  shortcut["iPhone Health Shortcut"]:::ext
  otf["OrangeTheory"]:::ext
  tickets["Ticket platforms<br/>Gametime, Ticketmaster, Eventbrite"]:::ext
  life["life repo<br/>Wrapped export"]:::ext
  gmail["Gmail"]:::ext
  cv["Court Vision<br/>Next.js site + fitness dashboard"]:::sys
  supabase[("Supabase<br/>Postgres + Auth")]:::store
  telemetry[("Pub/Sub to BigQuery<br/>telemetry")]:::store
  analytics["Vercel Web Analytics"]:::ext
  aigw["Vercel AI Gateway"]:::ext

  visitor -->|"browses"| cv
  owner -->|"logs workouts, manages data"| cv
  applehealth -->|"on device"| shortcut
  shortcut -->|"POST daily metrics + secret"| cv
  otf -->|"emails summaries"| gmail
  tickets -->|"emails receipts"| gmail
  gmail -->|"read by daily crons"| cv
  life -->|"year-in-review file"| cv
  cv -->|"reads / writes + auth"| supabase
  cv -->|"events & metrics"| telemetry
  cv -->|"page metrics"| analytics
  cv -->|"judge panel (offline, live behind a flag)"| aigw

  classDef person fill:#201b16,stroke:#000000,color:#f5efe1;
  classDef sys fill:#ea580c,stroke:#7c2d12,color:#ffffff;
  classDef ext fill:#efe7d6,stroke:#8a5a2b,color:#2a2018;
  classDef store fill:#e9f5ef,stroke:#2f855a,color:#173d2b;
```

**Actors**

- **Visitor / Recruiter** — the primary audience. Sees the public "arena" (court, locker room, project binder,
  banners, contact) and any flag‑enabled dashboards. No account.
- **Owner / Admin (Lucas)** — authenticates via Supabase magic link; unlocks workout logging, goal/benchmark
  editing, and the `/api/admin/*` write endpoints. Authorization is an email allowlist (`ADMIN_EMAILS`).
- **iPhone Health Shortcut** — a *non‑human* actor. A device automation that reads Apple Health and POSTs daily
  aggregates to the ingest endpoint with a shared secret.

**External systems**

- **Supabase** — the single source of truth (Postgres) and the identity provider (passwordless magic‑link Auth).
- **Gmail** — the way in for two services without a usable API. OrangeTheory emails a summary after each class, and
  Gametime, Ticketmaster and Eventbrite email ticket receipts and transfers.
- **life repo** — a separate private project that computes the yearly Wrapped numbers and hands them over as one JSON
  file. This app stores and displays that file. It never recomputes it.
- **Pub/Sub → BigQuery** — a personal telemetry sink (`koy-engineering`) fed best‑effort from server routes.
- **Vercel Web Analytics** — client‑side RUM beacon.
- **Vercel AI Gateway** — runs the Draft Room's judge panel. The page normally replays a stored result, so it makes no
  model calls. The one exception is `POST /api/panel/run`, which starts a real run and exists only when
  `NEXT_PUBLIC_ENABLE_PANEL_LIVE` is on.

---

## 2. Containers (L2)

The separately runnable pieces and where data lives. **Pages read on the server** and pass results down as props, so
public routes ship no database key. Two surfaces still read Supabase from the browser with the anon key: the
admin‑only Weight Room log and the flag‑gated Combine. **Every write uses the service‑role key**, either through an
auth‑gated server route or straight from a batch job (§4). The browser never writes.

```mermaid
flowchart LR
  visitor(["Visitor / Recruiter"]):::person
  owner(["Owner / Admin"]):::person
  applehealth["Apple Health"]:::ext
  shortcut["iPhone Health Shortcut"]:::ext
  gmail["Gmail<br/>(class + ticket emails)"]:::ext
  analytics["Vercel Web Analytics"]:::ext
  telemetry[("Pub/Sub to BigQuery")]:::store
  aigw["Vercel AI Gateway"]:::ext

  subgraph CV["Court Vision"]
    direction TB
    clientapp["Interactive Client<br/>React 19 (browser)"]:::sys
    server["Next.js Server<br/>App Router on Vercel"]:::sys
    postgres[("Supabase Postgres<br/>RLS")]:::store
    auth["Supabase Auth"]:::ext
    ingest["Email Ingestion Jobs<br/>GitHub Actions cron"]:::batch
    importcli["Import CLIs<br/>Node + Python"]:::batch
    panelcli["Judge-Panel CLI<br/>offline"]:::batch
  end

  visitor -->|"uses"| clientapp
  owner -->|"logs, edits"| clientapp
  applehealth -->|"on device"| shortcut
  shortcut -->|"POST + secret"| server
  applehealth -->|"health export"| importcli
  gmail -->|"emails, read daily"| ingest
  server -->|"delivers SSR / RSC"| clientapp
  clientapp -->|"admin writes + check"| server
  clientapp -->|"admin log + Combine reads (anon, RLS)"| postgres
  server -->|"reads + writes (service-role)"| postgres
  ingest -->|"upserts classes + events"| postgres
  importcli -->|"writes cardio, workouts, Wrapped"| postgres
  server -->|"magic-link / session"| auth
  clientapp -->|"page metrics"| analytics
  server -->|"events & metrics"| telemetry
  panelcli -->|"generates verdicts"| aigw
  server -.->|"live runs, flag-gated"| aigw
  panelcli -.->|"bakes result"| clientapp

  classDef person fill:#201b16,stroke:#000000,color:#f5efe1;
  classDef sys fill:#ea580c,stroke:#7c2d12,color:#ffffff;
  classDef batch fill:#f6edda,stroke:#a9791f,color:#4a3617,stroke-dasharray:5 3;
  classDef ext fill:#efe7d6,stroke:#8a5a2b,color:#2a2018;
  classDef store fill:#e9f5ef,stroke:#2f855a,color:#173d2b;
```

| Container | Tech | Responsibility |
|---|---|---|
| **Interactive Client** | React 19 (browser) | The playable court, the themed rooms and the interactive parts of the dashboards. Receives data as props. Only the admin log and the Combine query Supabase themselves. Calls the server for admin writes and the admin‑status probe. |
| **Next.js Server** | Next.js 16 App Router on Vercel | SSR/RSC rendering and data reads, the `/api/admin/*` write endpoints, magic‑link auth (`/auth/*`), the token‑authed `/api/health/auto-sync` ingest, and the telemetry wrapper. |
| **Application Database** | Supabase Postgres (RLS) | All persistent data. Most tables allow public `SELECT`; private ones are limited to the owner or the service role (§5). Every mutation requires the service‑role key. |
| **Auth** | Supabase Auth (managed) | Passwordless magic‑link (PKCE); session stored in cookies via `@supabase/ssr`. |
| **Email Ingestion Jobs** | Node on GitHub Actions | Two daily crons. `otbeat-ingest` turns OrangeTheory emails into `otf_sessions`. `events-ingest` turns ticket emails into `events`. Both record a heartbeat in `ingest_runs` and file a GitHub issue when they fail. |
| **Import CLIs** | Node + Python (local) | Run by hand: Apple Health export, OrangeTheory booking calendar, historical Apple Notes workouts, and the Wrapped file. |
| **Judge‑Panel CLI** | Node + AI SDK (offline) | Runs a multi‑LLM "draft panel" and prints the verdict, which is committed as the Draft Room's stored replay. The same engine powers the optional live endpoint. |

---

## 3. Components — the Web App (L3)

Zooming into the Next.js container (client + server components share a module tree in App Router).

```mermaid
flowchart TB
  visitor(["Visitor"]):::person
  owner(["Owner / Admin"]):::person
  shortcut["iPhone Shortcut"]:::ext

  subgraph UI["UI (client)"]
    direction LR
    publicui["Public Arena UI"]:::sys
    fitui["Training Facility UI<br/>(flag-gated)"]:::sys
    charts["Chart Library<br/>roughjs + d3-scale"]:::comp
    motion["Motion<br/>LazyMotion + m"]:::comp
    svg["SVG Composition"]:::comp
    flags["Feature Flags"]:::comp
  end

  subgraph DATA["Data access"]
    direction LR
    databrowser["Data Access (browser)"]:::comp
    dataserver["Data Access (server)"]:::comp
    datashared["Assemblers + Zod schemas"]:::comp
  end

  subgraph SRV["Server & platform"]
    direction LR
    api["Route Handlers<br/>app/api/**"]:::sys
    authz["Auth & Authorization"]:::comp
    supaclients["Supabase Clients<br/>anon / cookie / service-role"]:::comp
    telem["Telemetry<br/>withTelemetry"]:::comp
  end

  postgres[("Supabase Postgres")]:::store
  authsvc["Supabase Auth"]:::ext
  pubsub[("Pub/Sub to BigQuery")]:::store

  visitor --> publicui
  owner --> fitui
  shortcut -->|"POST /api/health/auto-sync"| api
  publicui --> motion
  publicui --> svg
  fitui --> charts
  fitui -->|"most pages"| dataserver
  fitui -->|"admin log, Combine"| databrowser
  flags -->|"gates"| fitui
  databrowser --> datashared
  dataserver --> datashared
  databrowser --> supaclients
  dataserver --> supaclients
  api --> authz
  api --> supaclients
  api --> telem
  authz --> authsvc
  supaclients --> postgres
  telem --> pubsub

  classDef person fill:#201b16,stroke:#000000,color:#f5efe1;
  classDef sys fill:#ea580c,stroke:#7c2d12,color:#ffffff;
  classDef comp fill:#fbf8f1,stroke:#b98a3e,color:#3a2c17;
  classDef ext fill:#efe7d6,stroke:#8a5a2b,color:#2a2018;
  classDef store fill:#e9f5ef,stroke:#2f855a,color:#173d2b;
```

**UI**

- **Public Arena UI** — the playable court on the homepage and the themed rooms (Locker Room, Project Binder, the
  Rafters, the Front Office and the Draft Room). `useCourtGame` runs movement, the ball and Zoë in one animation loop.
  `courtMap.ts` holds the position of every stop. Rooms share their frame, captions and keys through `RoomFrame`,
  `RoomControls` and `useRoomKeys`. See [sprite-movement-notes.md](./sprite-movement-notes.md).
- **Training Facility UI** — the flag‑gated fitness dashboards: Gym (cardio, OrangeTheory and heart‑rate zones),
  Weight Room (sets, workouts, templates, history, eras and achievements), and Combine (movement benchmarks).
- **Wrapped** — an owner‑only year in review. `lib/wrapped/slides.ts` turns the stored file into slides, and a skin
  (`court`, `keynote` or `openworld`) decides how they look.

**Cross‑cutting client systems**

- **Chart Library** (`components/training-facility/shared/charts`) — a custom, hand‑drawn SVG chart kit built on
  **roughjs** + **d3‑scale** (no Recharts/Chart.js): `RoughLine` (with a dashed regression/rolling‑average
  overlay), `RoughSparkline`, `RoughBar`, `RoughScatter`, hand‑drawn axes, shared palette; all `role="img"`.
- **Motion System** — framer‑motion via the **LazyMotion + `m`** pattern (`domMax` features are code‑split out of
  the initial bundle; `strict` mode forbids the heavier `motion.*`). Honors `prefers-reduced-motion`.
- **Artwork** — two systems side by side. The arena uses pixel‑art sheets in `public/sprites`, generated by
  `scripts/draw-lucas.mjs` and `scripts/arena/`. The Training Facility scenes use illustrated SVG symbols through
  `SvgUse`.

**Server‑side**

- **Domain logic** (`lib/training-facility`) — pure functions for streaks, targets, eras, workout stats and
  estimated maxes. They import no components and no database client. Day boundaries come from one shared toolkit
  (`day-keys.ts`, `clock.ts`) that puts every timestamp on a Pacific calendar day.
- **Data Access** — split by execution context into `*-server.ts` (server‑only), `*.ts` (browser), and a shared
  `*-shared.ts` pure assembler that imports **neither** Supabase client, so the two read paths can't drift.
  Rows are Zod‑validated against `lib/schemas`. A pager works around PostgREST's 1000‑row cap.
- **Supabase Clients** — three tiers = three trust levels: **browser** (anon), **server** (anon + session
  cookie), **admin** (service‑role, RLS‑bypass, `server-only`).
- **Auth & Authorization** — magic‑link login (`sendMagicLink` server action) → `/auth/callback`
  (`exchangeCodeForSession`) → cookie session. `requireAdmin()` guards API routes (401/403);
  `requireAdminPage()` guards Server‑Component pages (→ `notFound()`); both check the `ADMIN_EMAILS` allowlist.
  **There is no `middleware.ts` or `proxy.ts`** — protection is per‑route in application code.
- **Telemetry** — a `withTelemetry` wrapper emits one health event per request (plus domain metrics like
  `weight_room_set_logged`) to Pub/Sub; best‑effort and PII‑guarded, `TELEMETRY_DISABLED=1` no‑ops it.

---

## 4. Data ingestion & flow

Every path ends in the production Supabase project, and every write uses the service‑role key behind some gate: an auth
check, a shared secret, or a credential that lives only in CI or on the owner's machine.

```mermaid
flowchart LR
  ah["Apple Health"]
  otfsrc["OrangeTheory"]
  tix["Ticket platforms"]
  cal["Booking calendar"]
  notes["Apple Notes"]
  life["life repo"]
  shortcut["iPhone Shortcut"]
  gmail[("Gmail")]
  importcli["Import CLIs<br/>(manual)"]
  autosync["auto-sync route"]
  jobs["Ingest jobs<br/>(GitHub Actions, daily)"]
  adminapi["Admin write APIs"]
  skills["log-workout / log-weight<br/>agent skills"]
  owner["Owner / Admin"]
  pg[("Supabase Postgres<br/>production")]
  staging[("Supabase staging")]
  pages["Server-rendered pages"]

  ah -->|"export zip"| importcli
  ah -->|"daily totals"| shortcut
  cal -->|".ics export"| importcli
  notes -->|"one-time archive"| importcli
  life -->|"wrapped-year.json"| importcli
  otfsrc -->|"class summary"| gmail
  tix -->|"receipts, transfers"| gmail
  shortcut -->|"POST + secret key"| autosync
  gmail -->|"Gmail REST + OAuth"| jobs
  owner -->|"web UI"| adminapi
  owner -->|"plain language"| skills
  importcli --> pg
  autosync --> pg
  jobs --> pg
  adminapi --> pg
  skills --> pg
  pg -->|"SELECT under RLS"| pages
  pg -.->|"weekly copy"| staging
```

| Path | Trigger | Writes | If it runs twice |
|---|---|---|---|
| **Apple Health full import** | `npm run import-health` | `cardio_*`, plus strength sessions into `weight_room_workouts` | Safe. The export is the source of truth, so cardio rows missing from it are pruned. Manual weigh‑ins are kept |
| **Apple Health auto‑sync** | iPhone Shortcut → `POST /api/health/auto-sync` | Daily trend tables | Safe. One row per date |
| **OrangeTheory classes** | `otbeat-ingest`, daily | `otf_sessions` | Safe. Keyed on class start, 8‑day lookback |
| **OrangeTheory bookings** | `npm run import-otf-bookings` | `otf_bookings`, class format on `otf_sessions` | Safe. Never overwrites a manual label |
| **Ticket emails** | `events-ingest`, daily | `event_emails`, `events` | Safe. Keyed on Gmail message id, 14‑day lookback |
| **Historical workouts** | `npm run import-icloud-notes` | `weight_room_workouts`, `weight_room_sets` | Safe. Every set has a stable `import_key` |
| **Wrapped** | `npm run import-wrapped` | `wrapped_years` | Safe. Refuses to replace newer numbers with older ones |
| **Web UI** | Owner → `/api/admin/*` | Weight Room, OrangeTheory awards, `movement_benchmarks`, trends | Each request is its own write |
| **Agent skills** | "3 sets of 10 pushups" in Claude Code | `weight_room_sets`, `cardio_body_mass_trend` | Sets are added again. Bodyweight keeps one row per day |
| **Staging copy** | `staging-sync`, weekly | The staging project only | Safe. Never writes to production |

---

## 5. Data model (Supabase schema)

Thirty tables. The diagram shows how the main ones relate.

```mermaid
flowchart TB
  subgraph wr["Weight Room"]
    ex["weight_room_exercises"]
    goals["weight_room_goals"]
    targets["weight_room_goal_targets"]
    focus["weight_room_monthly_focus"]
    sets["weight_room_sets"]
    workouts["weight_room_workouts"]
    ach["weight_room_achievements"]
    tmpl["weight_room_workout_templates"]
    slots["weight_room_template_slots"]
    alts["weight_room_template_alternates"]
    steps["weight_room_template_slot_steps"]
    goals --> ex
    targets --> goals
    focus --> ex
    sets --> ex
    sets --> workouts
    sets --> slots
    workouts --> tmpl
    slots --> tmpl
    slots --> ex
    alts --> slots
    steps --> slots
  end
  subgraph cardio["Cardio (Apple Health)"]
    cs["cardio_sessions"]
    hrs["cardio_session_hr_samples"]
    trends["8 daily tables"]
    hrs --> cs
  end
  subgraph otf["OrangeTheory"]
    otfs["otf_sessions"]
    book["otf_bookings"]
    awards["otf_mileage_awards"]
    otfs --> book
  end
  subgraph ev["Events"]
    events["events"]
    emails["event_emails"]
    emails --> events
  end
  subgraph other["Standalone"]
    mb["movement_benchmarks"]
    wy["wrapped_years"]
    pr["panel_runs"]
    ir["ingest_runs"]
  end
```

| Domain | Tables | Notes |
|---|---|---|
| **Weight Room: log** | `weight_room_exercises`, `weight_room_sets`, `weight_room_workouts` | The exercise catalog is the roster every other table points at. A set may belong to a workout or stand alone, and a null `workout_id` is normal. `reps` is null when nobody counted, which is different from zero. Rows sharing a `set_group` are one working set, such as the drops of a rack run. |
| **Weight Room: goals** | `weight_room_goals`, `weight_room_goal_targets`, `weight_room_monthly_focus`, `weight_room_achievements` | Targets are dated, so raising a goal never re‑scores days already completed. |
| **Weight Room: templates** | `weight_room_workout_templates`, `weight_room_template_slots`, `weight_room_template_alternates`, `weight_room_template_slot_steps` | A workout keeps a frozen copy of its template in `prescription`, so later edits don't rewrite history. |
| **Cardio** | `cardio_sessions`, `cardio_session_hr_samples`, and one row per day in `cardio_{resting_hr,vo2max,hrv_trend,walking_hr_trend,body_mass_trend,step_count_trend,sleep_trend,active_energy_trend}` | `cardio_body_mass_trend.source` separates manual weigh‑ins from imported ones, so an import can't overwrite them. |
| **OrangeTheory** | `otf_sessions`, `otf_bookings`, `otf_mileage_awards` | `class_type` is inferred from the email. `class_format` comes from the booking calendar. |
| **Events** | `events`, `event_emails` | Status, ticket count and cost are worked out on read by the `events_with_status` view. Corrections go in `events.manual_override`. |
| **Combine** | `movement_benchmarks` | The only table that maintains `updated_at` with a trigger. |
| **Wrapped** | `wrapped_years` | One JSON document per year, stored as received. |
| **System** | `panel_runs`, `ingest_runs` | The live panel's rate limiter and cache, and the heartbeat of the ingest jobs. |

### Who can read what

No client role can write to any table. Reads fall into four groups:

| Access | Tables |
|---|---|
| **Public** (`anon` and signed in) | All Weight Room tables, `otf_sessions`, `otf_mileage_awards`, `movement_benchmarks`, and cardio apart from bodyweight and sleep |
| **Public, past rows only** | `otf_bookings`. Future bookings stay hidden because they say where the owner will be |
| **Owner only** | `cardio_body_mass_trend`, `cardio_sleep_trend`, `wrapped_years` |
| **Service role only** | `events`, `event_emails`, `ingest_runs`, `panel_runs`, and the event views |

Supabase grants client roles access to new tables by default, so every migration that adds one must enable row‑level
security. For private data, copy the pattern in `20261128120000_wrapped_years.sql`.

---

## 6. Key architectural decisions

| Decision | What & why |
|---|---|
| **Reads under RLS, gated writes** | Pages query Supabase as the visitor, so RLS decides what comes back and there is no separate read API to maintain. Writes are impossible with that role; they must go through a route or job holding the service‑role key. |
| **Three Supabase clients** | browser (anon) · server (anon + cookie) · admin (service‑role, `server-only`). The service‑role key never reaches the browser and is only reachable behind `requireAdmin` or the auto‑sync secret. |
| **Two Supabase projects** | production (`ryxbnvhxxkrmsrmocume`) is the source of truth and the target of every write — the OTbeat cron, the log‑workout/log‑weight skills, the Health import. Staging (`tztrsfefesacnbreerhp`) is a point‑in‑time **copy** for preview deploys and for rehearsing destructive migrations; nothing dual‑writes to it, so it is stale by design. Never read staging to answer a question about the data. Staging is offline as of December 2026 ([operations.md](./operations.md#staging)). |
| **`server / shared / browser` data split** | `*-shared.ts` holds the pure row→view logic and imports no client, guaranteeing the server and browser read paths produce identical shapes and neither bundle leaks into the other. |
| **Feature flags for dark launch** | Flags in `lib/feature-flags.ts` (all default **off**) gate routes to 404, so in‑progress features ship to `main` without being publicly reachable. Granularity follows readiness rather than directory: the Training Facility split into `NEXT_PUBLIC_ENABLE_TF_GYM`, `NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM`, and `NEXT_PUBLIC_ENABLE_TRAINING_FACILITY` (lobby + combine) once two of its three areas were publishable before the third (#345). |
| **Public routes ship no Supabase key** | `NEXT_PUBLIC_SUPABASE_ANON_KEY` is inlined into any client chunk reaching `lib/supabase/browser.ts`, so a publicly reachable route with a client‑side Supabase import publishes a database credential. Public pages therefore read server‑side and pass results — and `isAdmin`, via `isAdminRequest()` — down as props; the client components keep `'use client'` for their pickers and observers but import no Supabase. Verified per route against the build manifests, not assumed. RLS is the second layer: bodyweight and sleep are scoped to the owner's `auth.uid()`, so the key alone would not reach them (#345). |
| **Navigation only points at live routes** | Areas ship on independent flags, so any link crossing a flag boundary can land on a 404. Cross‑area links are gated at the source: `FacilityBackLink` picks whichever parent is up, the lobby doors render `disabled` for a dark wing, the scene doors between Gym and Combine render nothing, and the Projects binder hides the tracking card unless its hub exists (#345). Within‑area links need no gate — they share their destination's flag. |
| **No middleware** | Route protection is per‑route (`requireAdmin` / `requireAdminPage`), keeping auth logic beside the code it protects and off the edge. |
| **Hand‑drawn chart kit** | A custom roughjs + d3‑scale SVG library instead of a charting framework — matches the sketchy "scouting report" brand and keeps the bundle lean. |
| **LazyMotion perf** | framer's `domMax` feature set is dynamically imported so animation code is code‑split out of the initial JS. |
| **Offline judge panel** | The multi‑LLM "draft panel" runs at authoring time via a CLI; the Draft Room ships a **baked** result. Zero runtime AI cost or latency by default. A live run is possible behind its own flag, with per‑visitor and global limits that refuse the run if they can't be checked. |
| **Failures become issues** | A failed scheduled job files one GitHub issue and closes it on recovery (#456). Emails about red runs had gone unnoticed for weeks. |
| **GitHub Actions for cron** | Scheduled ingestion runs as a GitHub Action, not a Vercel cron — no `vercel.json`. Keeps secrets and the Node+Gmail toolchain in CI. |
| **Idempotent ingestion** | Cardio import mirrors‑and‑prunes (full archive is source of truth). The email jobs upsert with a wide lookback, so a missed run heals itself. |
| **Personal telemetry** | Server routes emit best‑effort events to a personal Pub/Sub → BigQuery pipeline for an external app‑health dashboard; disabled by an env flag. |

---

## 7. Where things live

| Concern | Path |
|---|---|
| Routes (pages, API, auth) | `app/**` |
| UI families | `components/**` (`court/`, `locker-room/`, `project-binder/`, `draft-room/`, `banners/`, `training-facility/`, `wrapped/`, `motion/`, `common/`) |
| Court game and map | `components/court/useCourtGame.ts`, `components/court/courtMap.ts` |
| Training domain logic | `lib/training-facility/**` |
| Wrapped slides and skins | `lib/wrapped/**`, `components/wrapped/skins/**` |
| Chart library | `components/training-facility/shared/charts/` |
| Data access | `lib/data/**` (`*-server.ts` / `*.ts` / `*-shared.ts`) |
| Supabase clients | `lib/supabase/{browser,server,admin,env}.ts` |
| Auth & allowlist | `lib/auth/**`, `app/auth/**`, `app/admin/login/` |
| Zod schemas | `lib/schemas/**` |
| Feature flags | `lib/feature-flags.ts` |
| Telemetry | `lib/telemetry/**`, `instrumentation.ts` |
| Judge panel | `lib/panel/**`, `scripts/panel.ts`, `app/draft-room/panelResult.ts`; live runs in `lib/draft-room/**` and `app/api/panel/run/` |
| Ingestion scripts | `scripts/*.mjs`, `scripts/lib/**` |
| DB schema | `supabase/migrations/*.sql` — every file must also appear in the applied ledger; `npm run migrations:check` verifies both directions. Apply to **both** Supabase projects (see below) |
| Staging refresh | `scripts/sync-staging.mjs` (`npm run staging:sync`), weekly via `.github/workflows/staging-sync.yml` |
| CI + scheduled jobs | `.github/workflows/**`; schedules are listed in [operations.md](./operations.md#scheduled-jobs) |

---

*A snapshot, not generated from code. Update it alongside structural changes. See also [`design-system.md`](./design-system.md) for brand tokens.*
