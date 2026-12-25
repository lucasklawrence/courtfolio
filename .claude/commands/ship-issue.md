---
description: Ship a GitHub issue end-to-end — questions upfront if any design/implementation choices, then worktree → implement → PR → review loop runs autonomously, stop at "ready to merge" for your final spot-check.
---

# /ship-issue

Take the GitHub issue at `$ARGUMENTS` from open to PR-ready in one shot. Argument is an issue number (e.g. `52`) or URL — extract the number.

**Deliverable:** a PR sitting in "ready to merge" state with a test plan in the description. **You do not merge.** The user reviews and runs `gh pr merge` themselves.

**Prerequisite:** best run from the main repo. Phase 2 now creates the worktree with `git worktree add` and enters it by path, which does work from inside another worktree — but starting from the main checkout keeps the worktree list flat and makes cleanup obvious. If you're already in one and it's unrelated, `ExitWorktree` (keep or remove as appropriate) first, or ask.

## Phase 1 — Read the issue + upfront alignment

1. `gh issue view <number>` for title, body, labels, milestone, references.
2. If the body links a PRD section / doc, read that section before implementing.
3. Read enough of the codebase to know the blast radius — which files you'll touch, what conventions apply, whether anything in flight (open PRs, other worktrees) overlaps.
4. **Upfront question pass — always.** Surface the design and implementation decisions that would meaningfully shape the PR: visual/UX variants, scope boundaries, naming/structure choices, behavior tradeoffs, tests/no-tests, anything you'd revisit if you got it wrong. List them tersely with your recommendation for each, ask in one batch, and wait for the user's answers before Phase 2. If the issue is fully specified and there are genuinely no real choices to make, say "no open questions, proceeding" and continue — don't manufacture filler questions.

## Phase 2 — Worktree + implement

1. Pick a `<slug>` — 2–4 words from the issue title in kebab-case (e.g. `data-layer`, `trading-card`). Reuse this same slug for the worktree name and the remote branch in Phase 3.
2. Create the worktree explicitly, then enter it by path:
   ```
   git worktree add .claude/worktrees/issue-<number>-<slug> -b feat/<number>-<slug> origin/main
   ```
   then `EnterWorktree({ path: "<absolute path>" })`. Don't use `EnterWorktree({ name })` — it has crashed here mid-create, leaving an empty phantom directory the session still switches into, after which `git -C` silently resolves to the main repo. Branching from `origin/main` explicitly also satisfies Phase 3's "base is current" check for free.
3. **`powershell -File scripts/worktree-init.ps1`** — links `node_modules` and copies `.env.local`. Skip it and Phase 2's `npm test` fails ~22 files on `server-only`, and anything touching Supabase fails on missing env. If the issue involves adding or removing a dependency, expect this step to run a real `npm ci` (a minute or two) rather than a junction — that's deliberate isolation, see `scripts/README.md`.
4. Implement against the issue's "Done when" criteria. Don't scope-creep. If a step fails (build error, test failure), fix and retry; if you can't, surface to the user.
5. **Audit tests that the change may have invalidated.** If you touched user-facing copy, ARIA labels/roles, route shapes, public function signatures, exported types, or test IDs, grep `e2e/` and co-located `*.test.ts(x)` for assertions on the old shape and update them in the same commit. A test left asserting on yesterday's behavior is a regression you've shipped to `main` — even if it was green when the PR merged, the next push will go red. Don't gate the merge on the test "deserving" an update; if reality changed, the assertion changes too.
6. Verify locally:
   - `npx tsc --noEmit` — must be clean.
   - `npx next build` — must compile.
   - `npm test` — vitest unit suite must pass.
   - `npm run test:e2e` — only if you touched routes, page DOM, or anything else under Playwright coverage. Skip for pure-internal refactors. (Suite takes ~30–60s.)
7. Commit using a conventional message:
   ```
   <type>(<scope>): <one-line summary>

   <2–4 sentence why-not-what>

   Closes #<number>.

   Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
   ```

## Phase 3 — Push + open PR

No user pause in this phase. Once Vercel comes back green and you have the preview URL (step 5), flow directly into Phase 4.

1. **Verify the base is current.** `git fetch origin main` then check that the worktree branch sits on top of `origin/main`. If it diverges from a stale ref, rebase onto `origin/main` *before* the first push. If you've already pushed to a branch with a stale base, push the rebased commit to a *new* branch name — never force-push (memory rule).
2. Push to `feat/<number>-<slug>` (same `<slug>` as the worktree).
3. Open the PR with:
   - **Title:** `<type>(<scope>): <summary> (#<issue>)`
   - **Body:** summary, "## Test plan" markdown checklist of concrete things to click/verify, `Closes #<issue>.`
4. **Wait for Vercel.** Poll `gh pr view <pr> --json statusCheckRollup` every ~30s for up to 10 min total:
   - On `SUCCESS` for the Vercel context: go to step 5.
   - On `FAILURE` / `ERROR` / `CANCELED`: stop, surface the failure URL to the user. Do not enter the review loop until the build is fixed.
   - On 10-min timeout while still `PENDING`: stop and surface to the user.
5. **Extract the preview URL** from the Vercel bot's PR comment (not `statusCheckRollup.targetUrl`, which points at the dashboard). Hold onto it — Phase 5 includes it in the final hand-off message. Then continue immediately to Phase 4.

## Phase 4 — Review loop (/review-led, CodeRabbit best-effort)

`/review` is the primary signal. CodeRabbit may throttle — don't gate progress on it.

Loop until convergence, **max 3 iterations**:

1. Run the `/review` skill on the PR. Address actionable findings with a new commit on the same branch. Push.
2. Check for new CodeRabbit / Codex inline comments since your last commit (`gh pr view <pr> --json comments,reviews`). Address actionable ones in the same or next commit. Reply on each thread to note what changed.
3. **Convergence check** — stop when ALL of:
   - `/review` returned no new actionable findings on the latest commit.
   - CodeRabbit's check is `SUCCESS`, **or** CodeRabbit's check is still `PENDING`/missing more than 5 min after the latest push to the branch (treat as throttled) and `/review` is clean.
   - No reviewer is repeating a finding that was already addressed (a repeat = signal to stop and surface to the user, not ping-pong).
4. Otherwise, `ScheduleWakeup` ~270s and repeat from step 1.
5. **Hard cap:** if 3 full iterations haven't converged, stop and surface to the user — "I've made N rounds; here's what's still flagged. Need direction."

If a comment is unclear or you disagree with it, don't silently fix or ignore — stop the loop and ask the user.

**Once the loop converges (or hits the hard cap), before moving to Phase 5:**

1. **File follow-ups for non-blocking suggestions.** Throughout the review loop you'll have noted findings that were real but explicitly *non-blocking* — style nits, deferred refactors, "nice to have" coverage gaps, future-considered cleanups. File ONE GitHub issue collecting them all under a single tracking item so they're not carried in your head or buried in the merged PR's review thread.

   - Title: `chore: non-blocking follow-ups from #<pr> (<short PR scope>)`
   - Body: a markdown checklist with each suggestion as its own item; include enough context (file paths, what to change, why) that someone picking it up later doesn't have to re-read the PR. End with `Refs #<pr>` and any related umbrella issue.
   - Labels: existing repo conventions where they fit (e.g., `enhancement`, `chore`, the relevant area label); skip labels you're not sure about.
   - **Skip the issue entirely** when there are genuinely zero non-blocking findings — don't file an empty tracking issue just to have one. Briefly note "no follow-ups" in the hand-off comment instead.

## Phase 5 — Hand off (the only user-pause besides Phase 1)

This is the user's spot-check moment. Everything else is autonomous.

1. **If the PR includes visual / UI changes, capture screenshots before composing the comment.** Visual changes = any new or modified route, component, layout, or rendered DOM copy. Skip this step for backend / infra / scripts / tests-only PRs.
   - Drive the Vercel preview with the Playwright MCP (preferred — same artifact reviewers will see). Fall back to a local dev server if the preview is gated and you can't bypass it.
   - Capture each affected route at desktop (`1280×800`) and mobile (`390×844`) widths. For pages with multiple meaningful states (hover, focus, dark, error, empty), capture each.
   - Save under `screenshots/pr-<pr>/<route-or-component>-<viewport>[-<state>].png`. The `screenshots/` directory is gitignored per CLAUDE.md — fine, the artifacts aren't checked in.
   - Embed them in the PR hand-off comment. GitHub's only programmatic upload path is its private user-attachments endpoint; from CLI, the working pattern is **upload via `gh api graphql` to `createCommitOnBranch`** on a throwaway `screenshots-pr-<pr>` orphan branch, then reference `https://raw.githubusercontent.com/<owner>/<repo>/screenshots-pr-<pr>/<path>` in the comment. If that path fails, fall back to listing the local `screenshots/pr-<pr>/...` paths in the comment and tell the user to drag them in manually — capturing them is still valuable.
2. Post a final PR comment summarizing:
   - ✅ Status of `/review`, CodeRabbit, Vercel.
   - **Screenshots** (if step 1 ran) — embedded as `![desktop — /route](url)` etc., grouped by route, desktop above mobile.
   - **Test plan** — concrete steps the user should run/click before merging.
   - The merge command: `gh pr merge <pr> --squash --delete-branch`.
3. Tell the user, in one short message:
   - PR URL (`https://github.com/.../pull/<pr>`)
   - Vercel preview URL (extracted in Phase 3 step 5 — the `*.vercel.app` link from the Vercel bot's PR comment, NOT the dashboard URL from `statusCheckRollup.targetUrl`)
   - One-line summary of what shipped
   - "Spot-check the preview against the test plan, then say 'merge' (or run the command yourself)."
4. Stop. **Do not merge.** Do not exit the worktree — the user may want one more change.

## Project-specific notes

- Single-action Bash calls (no `&&` chaining) — this repo's CLAUDE.md.
- JSDoc all exported types/properties/functions — this repo's CLAUDE.md.
- Default branch is `main`. Local `master` has a broken upstream — ignore it.
- PR-review fixes go on the same branch as new commits, not a separate PR.
