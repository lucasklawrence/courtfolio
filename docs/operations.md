# Operations

How the parts that run without anyone watching are meant to behave, and what to do when they don't. For setup details and flags of a single script, see [scripts/README.md](../scripts/README.md).

## Where things run

| Piece | Where | Notes |
|---|---|---|
| Site | Vercel | A merge to `main` deploys to production. Every pull request gets a preview. |
| Production database | Supabase `ryxbnvhxxkrmsrmocume` | The real data. Everything that writes, writes here. |
| Staging database | Supabase `tztrsfefesacnbreerhp` | A copy for previews. **Offline, see [Staging](#staging).** |
| Scheduled jobs | GitHub Actions | Listed below. |
| Telemetry | Pub/Sub to BigQuery | Best effort. `TELEMETRY_DISABLED=1` turns it off. |

Previews deliberately have no service-role key, so they can't write anywhere. Admin routes answer 503 there.

## Scheduled jobs

| Workflow | When (UTC) | What it does | If a run is missed |
|---|---|---|---|
| `otbeat-ingest` | Daily 07:00 | OrangeTheory emails into `otf_sessions` | Heals itself. Each run looks back 8 days |
| `events-ingest` | Daily 07:30 | Ticket emails into `events` and `event_emails` | Heals itself. Each run looks back 14 days |
| `staging-sync` | Sundays 08:00 | Copies production into staging | Staging gets older, nothing else |
| `staging-keepalive` | Daily 09:23 | One read, so Supabase doesn't pause staging | Seven idle days pauses the project |
| `snooze-sweep` | Daily 13:17 | Wakes GitHub issues whose snooze date has passed | Runs the next day |

Apple Health has two routes in: a full export imported by hand (`npm run import-health`), and an iPhone Shortcut that posts daily totals to `/api/health/auto-sync` ([setup guide](health-auto-sync-shortcut.md)).

## Finding out that something broke

**A job failed.** The four data jobs file a GitHub issue titled `ingest failure: <job>`, labelled `ingest-failure`. Later failures become comments on the same issue, and the next success closes it.

```bash
gh issue list --label ingest-failure
```

**A job never ran.** A workflow can't report a run that didn't start. GitHub also switches off schedules after 60 days without repository activity. The two ingest jobs therefore write a row to `ingest_runs` as their last step. Check for gaps in production:

```sql
select job, max(ran_at) as last_success
from public.ingest_runs
group by job;
```

Anything older than about 26 hours is late. The Grafana alert that would watch this automatically is a manual setup, described in [scripts/README.md](../scripts/README.md#heartbeat-the-run-that-never-happens).

**The site is misbehaving.** Look at Vercel's runtime logs first. Server routes also emit one telemetry event per request.

## Common problems

### An ingest job is red

1. Open the `ingest failure` issue. It has the failed step and the end of the log.
2. **Gmail authorization failed:** the refresh token was revoked or expired. Repeat the [one-time OAuth setup](../scripts/README.md#one-time-gmail-oauth-setup) and update the `GMAIL_REFRESH_TOKEN` secret.
3. **A data-quality gate failed:** the job found rows it can't trust and stopped on purpose. Fix the parser or the row. Don't loosen the gate.
4. Re-run with **Actions → the workflow → Run workflow**. Re-running is safe: both importers match on a stable key and never delete.

### A class, event or session is missing

- **OrangeTheory:** if the email is older than 8 days, the daily run won't see it. Run it locally with a longer window: `OTBEAT_LOOKBACK_DAYS=60 npm run import-otbeat`.
- **Events:** check the `event_emails_review` view. Emails the parser couldn't place are kept there.
- **Apple Health:** walking, running and stair sessions go to the Gym, and strength workouts go to the Weight Room. Other workout types are dropped.

### Numbers look a day off

All days are Pacific, whatever timezone the server or viewer is in. Use the helpers in `lib/training-facility/day-keys.ts` instead of `toISOString().slice(0, 10)` or a local `Date`.

### Previews show "Sample data"

Staging is unreachable. Previews fall back to fixtures and label them.

## Staging

**Status on 23 December 2026: offline since 23 August.** Supabase paused the project after seven idle days. Its 90-day restore window has very likely closed, so plan on a rebuild. Track it in [#478](https://github.com/lucasklawrence/courtfolio/issues/478). Until then:

- `staging-sync` and `staging-keepalive` fail on every run. Their two open alerts are expected.
- Previews show sample data.
- There is nowhere safe to rehearse a destructive migration. Hold those until staging is back.

### Rebuilding it

Nothing in the old project needs saving, because staging only ever holds copies.

1. Create a free Supabase project in the same organization and region (`us-east-1`).
2. Apply every file in `supabase/migrations/`, in order.
3. Update the GitHub Actions secrets `STAGING_SUPABASE_URL` and `STAGING_SUPABASE_SECRET_KEY`.
4. In Vercel, for the **Preview** environment only, update `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Replace the old project ref in `app/training-facility/_preview/reads.tsx` (`STAGING_HOST`), `CLAUDE.md`, `scripts/README.md`, `docs/architecture.md` and this file.
6. Run the `staging-sync` workflow, then `staging-keepalive`. Both alerts close themselves.
7. Run `npm run migrations:check` pointed at staging.

### What staging doesn't have

Bodyweight, sleep, Wrapped, events and panel runs never reach staging. The sync reads production with the public key, which can't see them. Bodyweight and sleep are still in the sync's table list, so they copy zero rows without raising an error.

## Database changes

The full rules are in [CLAUDE.md](../CLAUDE.md#database-migrations). In short:

1. Write the file in `supabase/migrations/` first.
2. Apply it with the Supabase `apply_migration` tool or the CLI, to **both** projects.
3. Run `npm run migrations:check`, then commit the file.

Never run schema changes as a raw query. That skips the ledger, and the repo can no longer rebuild the database.

## Turning features on

Flags are read at build time, so a change needs a redeploy. Each must be exactly `true`.

| Flag | Shows |
|---|---|
| `NEXT_PUBLIC_ENABLE_TF_GYM` | The Gym |
| `NEXT_PUBLIC_ENABLE_TF_WEIGHT_ROOM` | The Weight Room |
| `NEXT_PUBLIC_ENABLE_TRAINING_FACILITY` | The lobby, the Combine, and the court's door to them |
| `NEXT_PUBLIC_ENABLE_DRAFT_ROOM` | The Draft Room replay. Costs nothing to run |
| `NEXT_PUBLIC_ENABLE_PANEL_LIVE` | The Draft Room's "Run it live" button |

The last one **spends money on every fresh run**. Before turning it on, set a hard spend cap on the AI Gateway, set `PANEL_IP_HASH_SALT`, and confirm the `panel_runs` migration is applied. Without the salt, live runs are refused.
