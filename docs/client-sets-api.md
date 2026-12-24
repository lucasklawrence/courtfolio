# Client sets API

A small token-authorised API for a personal client: it reads Weight Room sets
and writes loose ones. It exists so a client other than the site's own pages can
share the same sets without holding database credentials.

It is separate from `/api/admin/weight-room/*`. Those routes serve the site's
pages and are authorised by the browser admin session. These routes read no
cookie, are authorised by one bearer token, and can touch sets only: no goals,
roster, workouts, templates or anything outside the Weight Room.

## Authorisation

```
Authorization: Bearer <token>
```

The expected token is the server env var `WEIGHT_ROOM_CLIENT_TOKEN`.

- Unset, blank or shorter than 32 characters: every request is refused.
- A missing or wrong token gets `401`, the same answer as when nothing is
  configured.
- The comparison is constant-time and does not depend on the token's length.
- A deployment without write credentials (a preview) answers `503`, but only to
  a caller that presented the right token.

Errors are JSON: `{ "error": "<message>", "code": "<code>" }`.

## Read a range

`GET /api/client/weight-room/sets?from=<timestamp>&to=<timestamp>`

`from` is inclusive, `to` exclusive, both ISO-8601 with an offset or `Z`, at
most 400 days apart. The caller chooses the instants, so it decides where its
days start and end.

```json
{
  "sets": [{ "id": "…", "logged_at": "…", "exercise": "pullups", "reps": 8, "updated_at": "…" }],
  "exercises": [{ "slug": "pullups", "display_name": "Pull-ups", "archived": false }],
  "server_time": "…"
}
```

Sets are whole rows, oldest first, and include sets that belong to a workout.
There are no delete markers: a set that is no longer in a range it used to be
in has been deleted. Sets that share an instant come back in the same order on
every read.

## Create a set

`POST /api/client/weight-room/sets`

```json
{ "id": "<uuid>", "exercise": "pullups", "reps": 8, "logged_at": "2026-01-05T17:30:00-08:00" }
```

Optional: `variant`, `weight_lbs`. The body is validated by the same schema the
site's own writes use, so the roster check and the variant and load rules are
identical. `logged_at` is required.

`id` is chosen by the client and becomes the row's primary key. Generate it
once per set and reuse it on every retry:

| Situation                       | Answer                                            |
| ------------------------------- | ------------------------------------------------- |
| New id                          | `201` and the row                                 |
| Same id, same content (a retry) | `200` and the existing row; nothing is added      |
| Same id, different content      | `409 id_conflict` with `current`; nothing changes |
| Exercise not in the roster      | `409 unknown_exercise`                            |

A set is identified by its `id` and nothing else. Several sets with the same
exercise, reps and `logged_at` are ordinary (three equal sets logged in one go)
and each is stored: content is never used to merge, refuse or match sets.

## Correct or delete a set

`PATCH /api/client/weight-room/sets/<id>` with
`{ "expected_updated_at": "<as read>", …changes }`, where the changes may be
`exercise`, `reps`, `logged_at`, `weight_lbs` and `variant`.

`DELETE /api/client/weight-room/sets/<id>?expected_updated_at=<as read>`

`expected_updated_at` is the `updated_at` the client last read for the set,
sent back unchanged. The write applies only while the row still carries it; the
database checks that in the same statement. If the set has changed since, the
answer is `409 stale` with the row as it is now in `current`, and nothing is
written. The client shows both versions and tries again with the new stamp if
its change should still apply.

A delete sent again after it succeeded answers `404`, which a client can treat
as done.

## Sets that belong to a workout

A set with a `workout_id` or a `template_slot_id` is **read-only** here. It is
listed, so totals are complete, but `PATCH` and `DELETE` answer
`403 workout_set`, and a create cannot place a set in a workout. A workout's
sets carry their order and their slot, and are entered and corrected on the
site's workout screens.

## Local use

`npm run e2e:dev:admin` together with `node e2e/fake-supabase/server.mjs` serves
these routes against an in-memory database with made-up rows and a fixed test
token. Nothing in that setup can reach a real database.
