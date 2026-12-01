# WardForward privacy follow-ups — implementation plan

> Run by the orchestrator skill (one implementer, one reviewer). Spec:
> `docs/superpowers/specs/2026-12-01-wardforward-privacy-followups-design.md` (approved 2026-12-01).

**Goal:** stop keeping the Google profile picture link, and store only a scrambled (SHA-256) form
of the typed email in the volunteer forms' rate-limit records; update the two privacy-page
sentences these make untrue.

**Constraints:** production is being deployed from main 67d411a, so **no schema change**
(`db/schema.sql` untouched; `users.avatar_url` stays and is written NULL). Never run `--remote`,
`deploy` or `secret put`. No real member data in tests. Every other approved privacy-page word
stays exactly as it is.

**Tech:** Hono Worker, D1, Vitest in the Workers runtime (`npm test`), `npm run typecheck`.

---

## Task 1: Sign-in stops storing the picture link

**Files:** `src/lib/users.ts`, `src/auth-routes.ts`, a test (new `test/users.test.ts` or the
closest existing sign-in test), `SCHEMA.md`.

1. Failing test first: call `upsertGoogleUser(env, { sub, email, name })` for a new user and
   check `SELECT avatar_url FROM users` is NULL. Then a second case: seed a user row with a
   non-NULL `avatar_url` (an obviously fake `https://example.test/pic.png`), sign in again via
   `upsertGoogleUser` with the same `sub`, and check `avatar_url` is now NULL (a returning user's
   old link is cleared on their next sign-in). If an existing route-level test signs in through
   the OAuth callback with a `picture` claim, also assert nothing stores it there.
2. Implement: remove `picture` from `GoogleProfile` in `src/lib/users.ts`; the INSERT writes
   `NULL` for `avatar_url` and the `ON CONFLICT` sets `avatar_url = NULL` (keep the column list so
   the SQL matches the schema). Update the comment ("refreshing email/name/avatar") to say the
   picture link is never kept. In `src/auth-routes.ts` remove `picture` from the claims type and
   stop passing `picture: claims.picture`. Do **not** change the OAuth scope.
3. `SCHEMA.md`: wherever `users.avatar_url` is described (if it is), note it is unused and
   always NULL since 2026-12-01 (column kept so no migration is needed). Leave `db/schema.sql`
   byte-identical.
4. `npm test && npm run typecheck`, commit.

## Task 2: One-off SQL to clear existing picture links

**Files:** `db/ops/2026-12-clear-picture-links.sql`, `test/opsClearPictureLinks.test.ts`.

1. Failing test first, modelled on `test/opsM44Owner.test.ts` (`?raw` import, `schemaStatements`
   batch runner): insert two users, one with a fake `avatar_url` and one NULL; run the file; both
   are NULL and every other column of both rows is unchanged; run it again: no error, same
   result (idempotent).
2. Write the file: a header comment (what it does, that it is safe to run more than once, when
   Sam runs it: on production after the deploy of this change, with
   `npx wrangler d1 execute wardforward-db --remote --file=./db/ops/2026-12-clear-picture-links.sql`)
   and exactly `UPDATE users SET avatar_url = NULL WHERE avatar_url IS NOT NULL;`.
3. Do not run it remotely. `npm test && npm run typecheck`, commit.

## Task 3: Volunteer forms store a scrambled email in rate-limit records

**Files:** `src/lib/volSignup.ts` (bucket `'pubmail:' + email`, ~line 485), `src/volRoutes.ts`
(bucket `'access:' + email`, ~line 809), maybe `src/lib/volRate.ts`, tests in
`test/volSignup.test.ts` / `test/volMine.test.ts` (or wherever those limits are already tested).

Decision (spec: "reuse that code"): use the same function the service request form uses,
`sha256Hex` from `src/lib/volSession.ts` (`serviceRoutes.ts:372` buckets
`'req:email:' + sha256Hex(email)`). Hash the normalized address (`email.trim().toLowerCase()`)
so the same email always gives the same bucket. Put the one helper in `src/lib/volRate.ts`, e.g.
`export async function emailBucket(prefix: string, email: string): Promise<string>` returning
`prefix + await sha256Hex(email.trim().toLowerCase())`, and use it at both volunteer call sites.
Leave the request form's existing bucket as it is (its stored keys must not change).

1. Failing tests first:
   - My sign-ups access form (`/vol/:prefix/me` POST, the `access:` bucket): after a request with
     a fake address, no `vol_rate_events.bucket` contains that address (case-insensitive check
     for the local part and the full address), and a bucket starting `access:` followed by 64
     hex characters exists. The limit still trips: the 4th request for the same address in a
     day sends no access email (mirror the existing over-limit test if there is one; if there
     is, keep it passing unchanged), and the same address typed in different case counts toward
     the same limit.
   - Public sign-up confirm-link cap (`pubmail:` bucket): when the cap path is exercised, no
     bucket holds the plain address and the bucket is `pubmail:` + 64 hex; the existing cap
     tests keep passing.
2. Implement the helper and the two call sites. No other bucket changes (`ip:` and `signup:`
   buckets stay as they are).
3. `grep` `src/` for any other `hitLimit(` bucket built from an email and report it (expected:
   none besides these two and the request form's hashed one).
4. `npm test && npm run typecheck`, commit.

## Task 4: Privacy page — exactly two sentences

**Files:** `src/views/privacy.ts`, `test/privacy.test.ts`.

Change only these (every other word stays as approved):

- Sign-in block, before:
  `We keep those and the time you last signed in.`
  after:
  `We keep your name, email address and Google account ID, and the time you last signed in. We don't keep the picture link.`
  (The sentence before it, about what Google sends, stays: Google still sends the link.)
- "Stopping abuse" block, before:
  `For that we briefly record your IP address and the email address typed in.`
  after:
  `For that we briefly record your IP address and a scrambled form of the email address typed in.`
  (`We delete these records after 48 hours.` stays: the hourly cron still deletes
  `vol_rate_events` older than 48 h, `src/lib/volCron.ts`.)

1. Failing test first in `test/privacy.test.ts`: the page contains both new sentences verbatim
   (HTML-escape aware, e.g. `don&#39;t` / `don’t`: check how the view escapes apostrophes and
   match what it renders) and no longer contains either old sentence.
2. Edit the two strings. `npm test && npm run typecheck`, commit.

## Task 5: Docs

- `CLAUDE.md` status line: one short clause, e.g. "Privacy follow-ups (no picture link kept,
  scrambled emails in volunteer rate-limit records) built & local-verified 2026-12-01; Sam runs
  `db/ops/2026-12-clear-picture-links.sql` after deploying it." Nothing else in CLAUDE.md.
- Do not edit `docs/deploy-runbook-2026-12.md` (Sam is running it now); the production steps go
  in the report.
- Commit.

## Done looks like

- `upsertGoogleUser` never writes a picture link and clears an old one on sign-in.
- `db/ops/2026-12-clear-picture-links.sql` exists, is idempotent, and is tested.
- No `vol_rate_events.bucket` written by the volunteer forms contains a typed email; the limits
  trip exactly as before.
- The privacy page differs from main only in the two sentences above.
- `db/schema.sql` unchanged; `npm test && npm run typecheck` green.
