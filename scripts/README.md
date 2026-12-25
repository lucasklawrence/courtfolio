# scripts

| Task | Section |
|---|---|
| Set up or remove a git worktree | [`worktree-init.ps1`](#worktree-initps1--make-a-fresh-worktree-usable), [`worktree-remove.ps1`](#worktree-removeps1--take-a-worktree-down-safely) |
| Wait for a check, URL or log line | [`await-*.ps1`](#await-ps1--bounded-polling-helpers) |
| Import data | [`import-health`](#import-health), [`import-otbeat`](#import-otbeat), [`import-otf-bookings`](#import-otf-bookings), [`import-events`](#import-events), [`import-icloud-notes`](#import-icloud-notes), [`import-wrapped`](#import-wrapped) |
| Check migrations or refresh staging | [`migrations:check`](#migrationscheck), [`staging:sync`](#stagingsync) |
| Redraw artwork or re-bake panel evidence | [Artwork generators](#artwork-generators), [`panel:bake`](#panel-and-panelbake) |

For schedules, alerts and what to do when a job fails, see [docs/operations.md](../docs/operations.md).

## `worktree-init.ps1` — make a fresh worktree usable

```
powershell -File scripts/worktree-init.ps1
```

Run once after entering a new worktree. `git worktree add` copies the *tracked* files and nothing else, so a bare worktree is missing the two untracked things this repo needs:

- **`node_modules`** — `vitest.config.ts` aliases `server-only` to `path.resolve(__dirname, 'node_modules/server-only/empty.js')`, an **absolute** path inside the worktree. Node's own resolution would walk up to the main checkout, but the alias never does, so ~22 test files fail with `Cannot find module 'server-only'`.
- **`.env.local`** — gitignored, so `migrations:check`, `import-otbeat`, and `staging:sync` all fail on missing Supabase credentials until it's copied.

### Shared junction, except when dependencies differ

For a normal branch the script creates a directory **junction** to the main checkout's `node_modules` — no disk cost, no second install. On macOS and Linux, where PowerShell can't make junctions, it creates a **symlink** instead; everything below about the junction applies to it the same way.

When the branch changes `package.json` or `package-lock.json` it does a real `npm ci` in the worktree instead, because sharing would be wrong twice over:

- The suite would run against a tree that doesn't match the branch — green on a package the branch deleted, red on one it added.
- The obvious repair, `npm install`, writes **through** the junction into the main checkout's `node_modules`, corrupting every other worktree that shares it and any session mid-test-run.

`-Link` forces the junction anyway, for when you know the dependency delta is irrelevant to what you're running. Know what it shares before reaching for it.

### Turbopack and the junction

Turbopack (the default bundler for `next dev` and `next build` since Next 16) will not read files outside its **workspace root**. It infers that root as the directory holding the nearest lockfile, which in a worktree is the worktree itself, while the junction resolves into the main checkout. Without help, every page fails with *"Could not find the Next.js package (next/package.json)"*, and Playwright's web server times out waiting for a server that never compiles (#493).

`next.config.ts` handles this. When `node_modules` is a link, it sets `turbopack.root` and `outputFileTracingRoot` to the directory the link resolves into, which is the main checkout. Worktrees live under it (`.claude/worktrees/<slug>`), so both trees are inside the root. The check looks at the link itself, not at an env var or a path, so it only changes anything where a linked install exists. Vercel and CI do a real `npm ci` and keep the default root.

A worktree created **outside** the main checkout can't use the junction: no single root contains both trees. Give it a real install with `-Isolate`.

### Adding a dependency: `-Isolate`

The check above reads the *committed* diff, so it can only see a dependency change that already exists. On a branch where you're **about to** add one, there's nothing to detect yet — you get a junction, and the `npm install` you run next writes through it into the main checkout. That's the trap, and it's easy to walk into because nothing looks wrong until something else breaks.

Two ways out, depending on when you notice:

```
powershell -File scripts/worktree-init.ps1 -Isolate   # before: skip the junction entirely
powershell -File scripts/worktree-init.ps1            # after:  re-run, it detects the edit
```

`-Isolate` forces a real install up front. And because the working tree is now checked too, simply **re-running the bootstrap** after editing `package.json` repairs a worktree that was already junctioned — it unlinks and installs for real. That's what `CLAUDE.md`'s "re-run the bootstrap" instruction has always promised; before this it did nothing.

`-Isolate` and `-Link` contradict each other, so passing both is an error rather than a silent precedence rule.

Which install command runs depends on whether the lockfile can be trusted:

| situation | command | why |
|---|---|---|
| committed dependency change | `npm ci` | branch carries a coherent `package.json` + lock |
| uncommitted `package.json` edit | `npm install` | lock hasn't caught up; `ci` **refuses** outright |
| `-Isolate`, clean tree | `npm ci` | nothing has changed yet — install the lock, then add your package |

That middle row is the whole reason the distinction exists. `npm ci` fails with *"can only install packages when your package.json and package-lock.json are in sync"* — so on the exact state this feature is for, a plain `ci` would leave the worktree with **no** `node_modules`, which is worse than where it started.

Safe to re-run: an existing junction, an existing real install, and an existing `.env.local` are all left alone (`-Force` overwrites the env file). So a re-run is a no-op on a normal branch, but **does** repeat the install on a dependency branch — slow, and the only way to stay correct about a lockfile that may have moved.

Refuses to run in the main checkout, where `node_modules` is real. Exits `0` when ready, `1` if run from the wrong place, the main checkout has no install to link, `-Isolate` and `-Link` are combined, or the install fails.

Without this, the first thing a new worktree shows you is a wall of red tests — which is how a worktree convention dies. See `CLAUDE.md` § Work in a worktree.

## `worktree-remove.ps1` — take a worktree down safely

```
powershell -File scripts/worktree-remove.ps1 -Path .claude/worktrees/<slug>
```

The counterpart to `worktree-init.ps1`, and **not optional if that script linked the worktree**.

`git worktree remove` deletes the worktree directory recursively and does *not* step over a directory junction — it deletes straight **through** `node_modules` into the main checkout's real installation, leaving it empty. Every other worktree points at the same target, so they all break together, and the symptom is a confusing wall of module-resolution errors rather than anything that names the cause.

This is not hypothetical: it happened to this repo's main checkout minutes after a note claiming `git worktree remove` "handles this correctly on its own" was written. It doesn't.

So the order is a script, not a thing to remember:

1. Unlink `node_modules` if it's a junction or symlink (`cmd /c rmdir` on Windows, `/bin/rm` elsewhere — both remove the link only).
2. `git worktree remove --force`.
3. Delete the branch unless `-KeepBranch`.
4. **Verify the main checkout's install is still populated** and fail loudly with the repair command if not — checking a real file inside it, since the failure leaves an empty directory that any `Test-Path node_modules` would call fine.

A worktree with a *real* `node_modules` (a dependency-changing branch) is left for git to delete normally — there's no link to follow. Refuses to remove the worktree the current shell is standing in, and refuses any path `git worktree list` doesn't know, so a typo can't delete something unrelated.

## `await-*.ps1` — bounded polling helpers

Three PowerShell scripts that replace the ad-hoc `until <check>; do sleep N; done` shell loops that piled up across `/ship-issue` runs. Each has a real timeout (no more hanging on a vanished check) and exit codes a caller can branch on: `0` on success, `2` on timeout, `1` on usage error.

Allowlisted in `.claude/settings.json` for both `powershell -File` (Windows PowerShell 5.1) and `pwsh -File` (PowerShell 7+). The examples below use `powershell` for brevity — substitute `pwsh` on macOS/Linux or wherever PowerShell 7 is the only edition on PATH. Prefer these helpers over raw `until` loops — see `CLAUDE.md` § Polling and waiting.

### `await-pr-checks.ps1`

Poll a GitHub PR's status checks until they reach terminal state (`SUCCESS`, `FAILURE`, `ERROR`, `CANCELLED`).

```
powershell -File scripts/await-pr-checks.ps1 -Pr <num> [-Check all|Vercel|e2e|CodeRabbit] [-TimeoutSec 600] [-PollSec 15]
```

Examples:

- Wait on every check: `powershell -File scripts/await-pr-checks.ps1 -Pr 192`
- Wait only on Vercel: `powershell -File scripts/await-pr-checks.ps1 -Pr 192 -Check Vercel`

### `await-url.ps1`

Poll a URL until it responds with a matching HTTP status. Default pattern accepts `200`, redirects, and `404` — all proof that the server is serving.

```
powershell -File scripts/await-url.ps1 -Url <url> [-StatusPattern '^200$'] [-TimeoutSec 60] [-PollSec 2]
```

Example: `powershell -File scripts/await-url.ps1 -Url http://localhost:3000/training-facility`

### `await-log-pattern.ps1`

Poll a file until a regex matches its contents. The file need not exist yet — the script waits for it to appear, then watches for the pattern.

```
powershell -File scripts/await-log-pattern.ps1 -Path <path> -Pattern <regex> [-TimeoutSec 60] [-PollSec 1]
```

Example (waiting for `next dev` to be ready):

```
powershell -File scripts/await-log-pattern.ps1 -Path "$env:TEMP/claude/.../task.output" -Pattern 'Ready in'
```

## `import-health`

`npm run import-health -- path/to/export.zip`

Reads an Apple Health `export.zip` (the file you get from Health → Profile → Export All Health Data on iOS) and writes the cardio data into Supabase — the dataset the Gym detail views consume via `getCardioData()` (`lib/data/cardio.ts`).

The wrapper does three things:

1. Spawns `python scripts/preprocess-health.py <export.zip> public/data/cardio.json` to produce an intermediate JSON file.
2. Validates the result against a Zod mirror of `CardioData` (`types/cardio.ts`) so any drift between the Python script and the TypeScript type fails loudly here, not at runtime in the dashboard.
3. Upserts every session, trend point, and lifestyle metric into the nine `cardio_*` Supabase tables via the service-role key. Idempotent — re-running the import after a fresh Apple Health export overwrites the same primary keys (`started_at` for sessions, `date` for trends) instead of duplicating rows.

### Optional flags

- `--max-hr=185` — your max heart rate (BPM), used to bucket samples into the five Z1–Z5 zones. Defaults to 185 (matches `DEFAULT_MAX_HR` in `constants/hr-zones.ts`). Pass a measured max from a treadmill test if you have one.
- `--from-json=<path>` — skip the Python preprocess and re-upsert from an already-produced JSON file. Useful for retrying just the Supabase write after a transient connection failure.

### Required env vars

The script reads the same Supabase env vars as the rest of the app (`.env.local`, see `.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` — service-role key. **Server/local only.** Never check it in.

### What lands in Supabase

Nine tables (PRD §7.4):

Cardio core (`supabase/migrations/20260430120000_cardio_tables.sql`):

- `cardio_sessions` — stair / running / walking workouts with avg HR, max HR, time-in-zone breakdown (5 explicit columns), and cardiac efficiency aggregated from the raw HR sample stream.
- `cardio_resting_hr` — one row per measurement day.
- `cardio_vo2max` — one row per measurement day.

Lifestyle trends (`supabase/migrations/20260506120000_cardio_lifestyle_trends.sql`, #75 slice C-data):

- `cardio_hrv_trend` — heart-rate variability (SDNN), one row per day, latest-wins.
- `cardio_walking_hr_trend` — walking HR average, one row per day, latest-wins.
- `cardio_body_mass_trend` — body mass, one row per day, latest-wins; values normalized to **lbs** at preprocess time (Apple Health `kg` is converted up-front).
- `cardio_step_count_trend` — daily step total, one row per day, summed from Apple's per-burst step records.
- `cardio_sleep_trend` — total asleep time per **wake-day** (the calendar day you woke up — Apple Health's convention) in hours; only `HKCategoryValueSleepAnalysisAsleep*` periods are counted, in-bed-but-awake time is excluded.
- `cardio_active_energy_trend` — daily active-energy total in kcal, summed from per-burst records (kJ → kcal normalized at preprocess time).

Non-tracked workout types from the Apple Health export (cycling, rowing, etc.) are dropped — bring those back when a Gym detail view supports them.

### Privacy

The intermediate `public/data/cardio.json` is **gitignored** because Apple Health exports include personal medical metrics.

Two of the tables are private. Since #346, row-level security limits `cardio_body_mass_trend` and `cardio_sleep_trend` to the owner's account. The rest (sessions, heart-rate samples, resting HR, VO2max, HRV, walking HR, steps and active energy) allow `select` for `anon`, so anyone holding the project URL and anon key could download them. That is intentional for this site, where the data is part of the content, but think before importing something you wouldn't publish. To make another table private, add a migration that follows `20260726150000_scope_private_health_trends_to_owner.sql`.

### Requirements

- Python 3.9+ on `PATH` (override with `PYTHON=…` if needed)
- The repo's `node_modules` (zod + `@supabase/supabase-js`)
- `.env.local` populated with the Supabase service-role credentials

## `cardio:backfill`

`npm run cardio:backfill`

One-shot importer for the legacy `public/data/cardio.json` from the pre-Supabase architecture. Reads the JSON sitting at `public/data/cardio.json` (or a custom path: `npm run cardio:backfill -- ./fixtures/cardio.json`), validates it against the same `CardioData` schema as `import-health`, and upserts every row into Supabase.

Idempotent (same upsert path as `import-health`), so re-running is harmless. After the backfill succeeds the JSON can be left on disk as a debug artifact or deleted — Supabase is now the source of truth.

## `import-otbeat`

`npm run import-otbeat`

Pulls Orangetheory **OTbeat "Studio Workout Summary"** emails from Gmail, parses each one, and appends new sessions to the `otf_sessions` Supabase table (#251). This is what backs the OrangeTheory data the Gym surfaces consume.

Pipeline:

1. `scripts/import-otbeat.mjs` exchanges a Gmail OAuth **refresh token** for an access token (native `fetch`, no Google SDK), then queries `from:OTbeatReport@orangetheoryfitness.com newer_than:{OTBEAT_LOOKBACK_DAYS}d` (default 8 — see below).
2. For each match it reads the `text/html` body (the treadmill/rower stats live only there) and runs `parseOtbeatHtml` (`scripts/lib/otbeat-parser.mjs`) → a structured record (date, time, coach, studio, zone minutes, calories, splat, HR, steps, `treadmill{}`, `rower{}`).
3. `upsertOtfSessions` (`scripts/lib/otbeat-supabase.mjs`) **appends** rows whose `started_at` isn't already present.

**Append-only, never prunes** — unlike `import-health`/`cardio:backfill`, which mirror a full Apple Health archive and delete rows missing from it. OTbeat is an incremental weekly email pull, so re-running over the overlap window adds 0 (idempotent) and history is never lost. The `started_at` timestamp is built from the email's local date/time interpreted in the studio timezone (`America/Los_Angeles`).

### Lookback window

`OTBEAT_LOOKBACK_DAYS` (default `8`) controls the Gmail query window. It's deliberately wider than the weekly cron so a skipped run self-heals. For a full historical backfill, widen it:

```bash
OTBEAT_LOOKBACK_DAYS=3650 npm run import-otbeat
```

### Scheduled run (GitHub Action)

`.github/workflows/otbeat-ingest.yml` runs the import weekly (Mondays 14:00 UTC) and on manual `workflow_dispatch`. It writes straight to Supabase — it does **not** commit anything back to git — so it needs no `contents: write` permission. The interactive Claude/Gmail integration used for the one-time backfill is **not** available to this headless job, which is why it has its own OAuth refresh token.

### Required env vars / GitHub secrets

Local runs read `.env.local`; the Action reads repo **Actions secrets**. Both need:

- `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` — the OAuth client credentials.
- `GMAIL_REFRESH_TOKEN` — long-lived token authorizing `gmail.readonly` on the inbox that receives the OTbeat emails.
- `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — same service-role write path as the cardio imports. **Server/CI only, never commit.**

### One-time Gmail OAuth setup

1. **Google Cloud Console** → create/pick a project → **APIs & Services → Library** → enable the **Gmail API**.
2. **OAuth consent screen** → _External_ → add the receiving Gmail address as a **Test user** → add scope `https://www.googleapis.com/auth/gmail.readonly`.
3. **Credentials → Create credentials → OAuth client ID** → _Web application_ → add authorized redirect URI `https://developers.google.com/oauthplayground`. Copy the **Client ID** and **Client secret**.
4. **Get a refresh token** at [OAuth 2.0 Playground](https://developers.google.com/oauthplayground): gear icon → _Use your own OAuth credentials_ → paste the client id/secret → in the left panel authorize `https://www.googleapis.com/auth/gmail.readonly` → _Exchange authorization code for tokens_ → copy the **refresh token**. (The playground requests `access_type=offline` + `prompt=consent`, so a refresh token is returned.)
5. **Add the five secrets** in GitHub → _Settings → Secrets and variables → Actions_ (and to `.env.local` for local runs).
6. **Verify**: _Actions → OTbeat ingest → Run workflow_. A healthy first run logs `added 0 … (already present)` if the backfill already covered everything, or `added N` for genuinely new sessions.

### Schema & privacy

Table: `supabase/migrations/20260628120000_otf_sessions.sql`. Like the `cardio_*` tables, `otf_sessions` is **publicly readable** via the anon key (RLS `using (true)`) so the dashboard renders without sign-in. Flip it private by swapping `using (true)` for an authenticated check and re-applying. Zone minutes are explicit columns; the treadmill and rower blocks are JSONB (`null` on class formats that omit them — e.g. tread-only days, and the occasional belt-malfunction "4 calorie" summary).

### Data-quality gate

The run **exits non-zero** if any counted (non-`excluded`) session lacks a `class_type`. Such a row matches no filter chip in the OTF view, so it silently vanishes from the log and every aggregate — three sessions sat that way for 20 days before anyone noticed (#334). The importer also backfills a *null* `class_type` on rows already present, so a future ingest/migration race repairs itself on the next pull; anything the lookback window can't reach is what the exit code is for.

## `import-otf-bookings`

`node scripts/import-otf-bookings.mjs <path-to.ics>` — or `OTF_ICS_PATH=<path> npm run import-otf-bookings`

Reads OTF class bookings from a calendar into `otf_bookings`, then matches them to `otf_sessions` to resolve `class_format`.

**Why it exists:** the OTbeat email carries no class-template token whatsoever — nothing says "2G", "3G", or "Tread 50" anywhere in the body. `class_type` is inferred from which machine blocks the class logged and therefore cannot tell a 2G from a 3G, so everything grouped by it silently mixes templates. The template lives only in the booking calendar, in event titles like `Orange 60 Min 3G`.

Inference was tried and doesn't work: a day-of-week rule mislabels 2026-07-22 (a Wednesday 3G), and block-time inference fails independently because that same 3G logged only 03:40 of rower time. The template has to be read, never guessed.

### Phase A scope

The calendar source is a local `.ics` file, so this is a manual run against an export. Phase B (#453) adds a CalDAV source against `caldav.icloud.com` behind the same `CalendarSource` interface and moves the two steps into `otbeat-ingest.yml`.

### Required env vars

`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — same pair as `import-otbeat`.

### What it will and won't do

- **Never drops a booking.** A title that doesn't match the grammar is stored with `title_raw` intact and null parsed columns, and logged. A guessed format would be worse than none.
- **Never overwrites a manual label.** A session whose `class_format_source` is `'manual'` is skipped entirely.
- **Idempotent.** Bookings upsert on the calendar event UID; the reconcile writes only columns that are currently null, so a second run is a no-op.
- **Self-heals.** A session linked to a booking whose title couldn't be parsed picks up the format on a later run once the grammar handles it — append-only writes alone can't do that, which is what left three sessions broken for 20 days (#334).
- **Leaves drop-ins null.** Roughly 9% of sessions are booked outside the app flow and have no calendar event (2026-08-06 at Mar Vista is one). Those are reported, never failed on, and stay null unless labeled by hand.

### Data-quality gate

Unlike `import-otbeat`, this run does **not** exit non-zero for sessions missing a `class_format` — legitimate drop-ins would keep it permanently red, which just trains everyone to ignore it. `findBookingFeedSilence` (sessions arriving with zero bookings in the same window — the revoked-app-password signature) is built and unit-tested but deliberately unwired until Phase B gives it a producer that makes it meaningful.

## `import-events`

Pulls ticket emails from Gmail (Gametime, Ticketmaster, Eventbrite) and stores
them as events in Supabase (#502). Same Gmail credentials and skeleton as
`import-otbeat`: an incremental pull over a lookback window, upsert-only, never
prunes, idempotent.

```
npm run import-events               # last 14 days
npm run import-events -- --dry-run  # parse and report, write nothing
EVENTS_LOOKBACK_DAYS=<days> npm run import-events   # one-time backfill to your oldest ticket email
```

### How emails become events

Each email is a row in `event_emails` (keyed by Gmail message id) and points at
one row in `events`. Emails find their event by **local date + venue**, never by
title: the same game is "Rockets @ Hawks" on a reseller and "Hawks vs. Rockets"
on Ticketmaster, and resellers deliver venue-restricted tickets as Ticketmaster
transfers, so one outing routinely produces emails on two platforms.

Status (`upcoming`, `likely_attended`, `attended`, `transferred_away`), how the
tickets were acquired, the ticket count and the cost are **derived when read**
in the `events_with_status` view, so nothing goes stale between runs. To correct
an event, set keys in `events.manual_override` (`title`, `category`,
`subcategory`, `status`, `acquired_via`, `ticket_count`, `cost_total`); the
importer never writes that column.

### Review list

Emails that couldn't be matched to an event, or were read with confidence below
0.7, are listed in the `event_emails_review` view. The run log reports only the
count.

### Scheduled run (GitHub Action)

`.github/workflows/events-ingest.yml` runs daily at 07:30 UTC. Trigger it by
hand for the backfill (`lookback_days`) or a `dry_run`. It uses the same
`GMAIL_*` and Supabase secrets as the OTbeat ingest.

### Privacy

The tables and views are **service-role only**: RLS is on with no policies and
anon/authenticated grants are revoked, because event history, the people
tickets went to, and what was paid are private. The Actions log is public, so
the importer prints **counts only** — never titles, venues, names or amounts.
Test fixtures are synthetic for the same reason.

### Wrapped

`wrapped_events_summary(p_year, p_as_of)` returns the year's attended events by
category, top venue, cities, busiest month, free-ticket rate and cost figures
for life's Wrapped builder. Service role only.

## `import-icloud-notes`

`npm run import-icloud-notes -- --dry-run`

A one-time import of the 2022–2024 workouts that were logged in Apple Notes (#400). Already run. Keep it for corrections, because re-running converges instead of duplicating.

It reads transcribed notes, matches each to an Apple Health session it overlaps, and writes sets to `weight_room_sets`. A note that matches nothing becomes its own workout.

**Always start with `--dry-run`.** It does every read and match, prints the same report, and writes nothing. A real run also removes rows left behind by notes that are now classed as programme documents. It only ever touches rows this importer created.

| Flag | Meaning |
|---|---|
| `--dry-run` | Report only |
| `--extract-dir=<path>` | Transcribed notes as JSON. Defaults to `.notes-extract/` |
| `--from-text=<path>` | Read a plain-text notes export instead of the JSON |
| `--manifest=<path>` | Apple's `Notes Details.csv`, which holds each note's created and modified times |
| `--tz=<zone>` | Timezone of the notes. Defaults to `America/Los_Angeles` |

The source notes are personal and gitignored, so they exist only on the machine they were transcribed on. Needs `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## `import-wrapped`

`npm run import-wrapped -- path/to/wrapped-<year>.json`

Stores a year-in-review file from the private `life` repo in `wrapped_years`, which backs `/wrapped/<year>` (#528). Rows are readable only by the owner.

- `--dry-run` checks the file and says what it would do.
- It refuses a file the site couldn't read, and refuses to replace newer numbers with older ones. `--force` overrides the second check.
- It prints chapter statuses only, never the numbers.

Needs `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## `panel` and `panel:bake`

The judge panel behind the Draft Room.

- `npm run panel -- --target courtfolio --thesis path/to/thesis.txt` runs the full panel in the terminal. It calls paid models through the Vercel AI Gateway, so it needs `AI_GATEWAY_API_KEY`. The thesis can also be inline, with claims separated by `|`.
- `npm run panel:bake` copies excerpts of the judged source files into `lib/panel/evidence/baked/`. It makes no network calls.

**Run `panel:bake` after changing any file listed in `panel-projects.ts`**, and commit the result. CI fails when the baked copy is out of date.

## Artwork generators

The pixel art is drawn by code. Edit the script, run it from the repository root, and commit the PNG with it.

| Script | Draws |
|---|---|
| `draw-lucas.mjs` | Lucas's sprite sheet |
| `arena/gym.mjs`, `arena/landmarks.mjs` | The court, its walls and the landmarks |
| `arena/office.mjs` | The Front Office |
| `arena/binder.mjs` | The Project Binder desk and prints |
| `arena/lockers.mjs`, `arena/gear.mjs` | The lockers and what's in them |
| `arena/rafters.mjs`, `arena/patches.mjs` | The Rafters and the pennant patches |
| `arena/facility.mjs`, `arena/training.mjs`, `arena/medals.mjs` | The training hall, its doorways and the medals |

`arena/pixels.mjs` holds the shared drawing helpers. [docs/sprite-movement-notes.md](../docs/sprite-movement-notes.md) explains the sheets.

For the illustrated SVGs, `npm run optimize:svg` runs SVGO in place. The [main README](../README.md#svg-assets) explains the settings.

## `free-port.ps1`

`powershell -File scripts/free-port.ps1 3010`

Stops whichever process is listening on a local port, for when a dev server didn't shut down. It uses `Get-NetTCPConnection`, so it works on Windows only.

## Scheduled-job alerts: `ingest-alert.mjs` and `record-ingest-run.mjs`

Unattended crons write to production with nobody watching. Red runs have gone unnoticed twice: three OTF sessions for 20 days (#334), and the staging sync for eleven weeks (#478). GitHub's "Run failed" emails were delivered both times. They just didn't get acted on. #456 adds two pieces.

### Failures become one issue per job

`otbeat-ingest`, `events-ingest`, `staging-sync` and `staging-keepalive` each end with an `alert` job. It runs `if: always()` after the work job, through the `.github/actions/ingest-alert` composite.

| work job result | open `ingest failure: <job>` issue? | what happens |
|---|---|---|
| failure / cancelled | no | file it, labelled `ingest-failure`, with the run link, failed step and log tail |
| failure / cancelled | yes | comment on it. A week of red days is one issue with seven comments |
| success | yes | comment "recovered" and close it |
| success / skipped | no | nothing |
| skipped | yes | nothing; the alert stays open |

- Open alerts are found by **listing** issues with the label, not through the search API. Search is eventually consistent, so it can miss an issue filed a minute earlier and cause a duplicate.
- The `alert` job holds `issues: write` and `actions: read` (for the log tail). The work job keeps `contents: read` and is the only job with production credentials. A cancelled run also alerts, because a timeout reports as `cancelled`.
- Only runs of `main` report. A manual run from a feature branch, or an events dry run, never files, comments on, or closes an alert.
- To add a cron: copy the `alert` job, then set `job:` to a stable key and `needs:` to the work job.

### Heartbeat: the run that never happens

No workflow step can fire when GitHub never starts the run. That happens when schedules are disabled after 60 days of repo inactivity, when a scheduled run is dropped under load, or when a valid cron expression never matches. So the daily ingests write a heartbeat as their **last** step:

```
node scripts/record-ingest-run.mjs <job>   # one row in public.ingest_runs
```

`ingest_runs` (`supabase/migrations/20261122120000_ingest_runs.sql`) has RLS on, no policies, and no anon/authenticated privileges. Only the service role writes to it. Alert on *"the job ran"*, never on *"data arrived"*. OTF attendance is a few classes a week, so a data-freshness alert would either fire on every quiet stretch or be too loose to catch real breakage.

The watcher has to sit **outside GitHub Actions**, and that half is manual console setup (owner steps on #456):

1. Create a read-only role in production. Pick the password yourself; never commit it.
   ```sql
   create role grafana_ro login password '<choose one>';
   grant usage on schema public to grafana_ro;
   grant select on public.ingest_runs to grafana_ro;
   -- RLS is on with no policies, and a grant alone doesn't get past RLS:
   -- without this policy every query returns no rows.
   create policy ingest_runs_grafana_read on public.ingest_runs
     for select to grafana_ro using (true);
   ```
2. In **Grafana Cloud** (not a local instance: a laptop that sleeps is a worse failure domain than GitHub), add a PostgreSQL data source. Use the **Supavisor session-mode pooler** connection string from Supabase → Connect, because direct Postgres is IPv6-only. User `grafana_ro.<project-ref>`, SSL required.
3. Add an alert rule that fires when this exceeds **26**. The extra 2 hours over a day absorb GitHub's schedule jitter. Point it at an email contact point.
   ```sql
   -- coalesce: with no rows at all (a typo in the job name, a table that was
   -- never written) max() is NULL, and NULL > 26 never fires.
   select extract(epoch from now() - coalesce(max(ran_at), 'epoch')) / 3600 as hours_since_last_run
   from public.ingest_runs where job = 'otbeat-ingest'
   ```
4. Test it: pause the heartbeat step (or point the rule at a job name that has no rows) and confirm the alert fires.

## `migrations:check`

`npm run migrations:check`

Compares the `.sql` files in `supabase/migrations/` against the migrations actually recorded as applied, and fails when they disagree. Add `--allow-untracked` to downgrade the applied-with-no-file case to a warning, or `--json` for a machine-readable report.

Why it exists: a migration's **filename timestamp and its applied version are unrelated**. Files carry a synthetic stamp chosen when written (`20260430120000_cardio_tables.sql`); Supabase records the moment it ran (`20260501063801`). The only shared key is the name, so nothing was comparing them, and drift accumulated in both directions — `create_movement_benchmarks` was applied for three months with no file in the repo, meaning a rebuild from source produced a database missing that table entirely.

Two failure modes, treated differently:

- **Committed but not applied** — always fails. This is the shape of the #271 race that left three OTF sessions unreachable.
- **Applied but no file** — fails locally, *reported* in CI. Since the convention is apply-then-commit, a sibling PR's migration is legitimately applied while its file sits on an unmerged branch, so any branch cut from `main` would otherwise fail through no fault of its own.

Reads the ledger through the `public.applied_migrations()` RPC because PostgREST exposes just `public` and `graphql_public` — selecting `supabase_migrations.schema_migrations` directly returns PGRST106. The function is `SECURITY DEFINER`, returns `version` and `name` only, and is granted to `anon`.

Exits 0 in sync, 1 on drift, **2 when it cannot tell** — an unreachable database must never read as a pass.

### Required env vars

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. It **must not** use the service-role key: the CI job runs this script from a pull-request checkout and triggers on changes to the script itself, so a PR could rewrite it to exfiltrate whatever is in the job env, and service-role bypasses RLS on production entirely. The anon key is read-only and bounded by RLS, and granting the RPC to `anon` leaks nothing extra — every migration name it returns is already on GitHub in this public repo.

Both are stored as **repo secrets**, not variables. Despite the `NEXT_PUBLIC_` prefix the anon key isn't actually published today: the training-facility routes that would inline it into a client bundle are flag-gated off in production, and RLS is `using (true)` for reads, so that key is currently the only thing between the internet and the fitness data. A public repo has public Actions logs, and secrets get redacted from them where variables don't. (Masking only stops *accidental* logging — a deliberately malicious PR can print anything in its env either way. What protects this job is that nothing privileged is in it.)

Deliberately uses plain `fetch` rather than `@supabase/supabase-js`, which needs a native WebSocket and throws on Node 20 — a drift check that only runs on the newest Node is one that gets skipped.

## `staging:sync`

`npm run staging:sync`

Copies production data into the staging Supabase project (`court-vision-preview`, ref `tztrsfefesacnbreerhp`), which exists so preview deploys can render realistic data without holding a credential that can write production.

Rows stream directly between the two PostgREST endpoints — a full refresh is ~45k rows, dominated by `cardio_session_hr_samples`, and none of it passes through a CI log or an agent's memory.

**Staging is a snapshot, not a mirror.** Nothing dual-writes to it: the OTbeat cron, the `log-workout` / `log-weight` skills, and the Apple Health import all target production only. So staging is stale from the moment a sync finishes, and it looks convincingly current — never read it to answer a question about the data.

Semantics:

- **Upsert** on each table's key, so production edits propagate (a corrected weight, a hand-entered `class_format`, a hand-flipped `excluded`).
- Rows existing **only** in staging survive, so hand-made test data isn't clobbered.
- **Deletions do not propagate.** Accepted deliberately — a delete-aware sync needs a prune pass or a truncate-and-reload, and truncating would destroy the staging-only rows the previous point protects. Rebuild the project if that matters.

Two tables use `mode: 'replace'` (clear staging, then insert production verbatim) rather than upsert: `weight_room_achievements` and `weight_room_monthly_focus`. Both have a `gen_random_uuid()` primary key **and** are seeded by a migration, so each project generates its *own* id for the same logical row. Upserting on `id` therefore never matches, and the follow-up insert either trips a unique business-key index or — where none exists — silently duplicates the row. That's not hypothetical: the first real run 409'd on `weight_room_achievements` and had quietly left staging with two July shrugs focuses against production's one.

Conflicting on the natural key instead isn't available: `weight_room_achievements` enforces uniqueness through two *partial* indexes (`where exercise is not null` / `where exercise is null`), and PostgREST's `on_conflict` can't supply an index predicate. Replace avoids inference entirely and carries production's ids over, so row identity is stable across projects.

Replace reads the entire replacement set from production *before* deleting anything, so a transient read failure can't leave staging's reference table empty — which would render as "no badges" in a preview rather than as an error. That leaves one clear-then-insert window; closing it completely would take a transactional delete-and-insert RPC on staging, deliberately not built, since that's a migration on both projects to protect a table that a re-run rebuilds.

Only mark a table `replace` if losing staging-only rows in it is acceptable — these two are reference data nobody hand-edits. It also buffers the whole table in memory, which is fine at ~93 rows and would not be for `cardio_session_hr_samples`.

Production often runs *ahead* of `main` (a branch's migration gets applied before its PR merges), so each row is projected onto the columns staging actually has; unknown columns are dropped and reported rather than 400-ing the table.

`panel_runs` is deliberately not synced: it's service-role-only in production, and live-panel history doesn't affect what a preview renders.

### Required env vars

| Var | Why |
|---|---|
| `PROD_SUPABASE_URL` | Read source. |
| `PROD_SUPABASE_ANON_KEY` | Anon suffices for every synced table except `cardio_body_mass_trend` and `cardio_sleep_trend`, which became owner-only in #346. Those two copy zero rows, and the sync does not report it. The job must **never** hold production's service-role key; a workflow that can write production defeats the point of staging. |
| `STAGING_SUPABASE_URL` | Write target. |
| `STAGING_SUPABASE_SECRET_KEY` | Staging RLS grants anon SELECT only, and the OpenAPI schema endpoint used for column discovery requires a secret key. |

Exits 0 on success, 1 if any table failed, 2 on missing config — including a guard that refuses to run when both URLs point at the same project.

The `staging-sync` workflow runs it Sundays at 08:00 UTC (an hour after the OTbeat ingest, so a refresh includes that morning's classes) and on `workflow_dispatch` for "make staging current before I review this preview".

### Failures name the host and the step

Before touching any table, the sync makes one read against production and reads staging's schema, so a dead host shows up as one clear line instead of a failure per table. A request that never gets a response is reported with its side, step, host and network cause. For example:

```
✗ staging sync: staging read schema: could not reach <ref>.supabase.co (ENOTFOUND: …) — the staging host does not answer. A paused Supabase project loses its DNS record: check the project status in the Supabase dashboard before debugging anything else.
```

In GitHub Actions the same line is also emitted as an `::error` annotation, so it appears on the run's summary page. Before #478 the script printed only `fetch failed`, which is how a paused project went undiagnosed for eleven weeks.

### Keepalive: `--keepalive`

`node scripts/sync-staging.mjs --keepalive` makes one cheap read against staging and does nothing else. It needs only the two `STAGING_*` variables. The `staging-keepalive` workflow runs it daily at 09:23 UTC.

Staging is on Supabase's Free plan, which pauses a project after seven days without enough database activity. A weekly sync is one day of activity a week, and that is not enough. Staging was paused on 2026-08-23, seven days after the last successful sync on 2026-08-16 (#478). A paused project can be resumed from the dashboard for 90 days. After that, only its backup can be downloaded. The daily read keeps the project active. The alternative is a paid plan, which is never paused.

**Staging has been offline since 2026-08-23**, so both workflows currently fail. See [docs/operations.md](../docs/operations.md#staging) for the rebuild steps.

One limit: GitHub disables scheduled workflows in a public repo after 60 days without repository activity. A quiet stretch that long would stop the keepalive too, and staging would pause a week later with no failed run to point at it. Any push re-enables the schedules.

### Writing a migration

1. Write the file first, `<version>_<name>.sql`. The `<name>` must match the name you apply it under — it's the only key tying the file to the ledger.
2. Apply it with the Supabase `apply_migration` tool (or the CLI), which records it. **Never** run schema DDL through `execute_sql` or a raw query: that changes the database without recording anything.
3. Commit the file. A migration applied from an uncommitted file is drift the moment the session ends.

Write DDL idempotently (`create table if not exists`, `add column if not exists`, `create policy` inside a `do $$ ... exception when duplicate_object $$` block) and guard backfill `update`s with `where <col> is null`.
