# WardForward: two privacy follow-ups after the first deploy (design)

Status: APPROVED to build, 2026-12-01 (Sam, in chat). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Follows the deploy prep
(`2026-12-01-wardforward-deploy-prep-design.md`); the first production deploy runs from main
67d411a while this is built, so **production already has the current schema**.

## 1. Stop storing the Google profile picture link

Sam: "Yes, stop storing the profile picture link". Nothing in the app shows it.

- Sign-in stops writing the picture address (and any code that reads it goes).
- **No schema change** (production's D1 already has the column; `db/schema.sql` has no
  migrations path for this): leave the column, write NULL. Add a one-off, idempotent
  `db/ops/2026-12-clear-picture-links.sql` (`UPDATE users SET <column> = NULL WHERE <column> IS
  NOT NULL`) for Sam to run on production after the deploy of this change; the runbook-style
  steps go in the report.
- Privacy page: remove the picture link from what WardForward keeps (keep every other approved
  word unchanged).

## 2. Scramble the typed email in volunteer-form abuse records

Sam: "Yes, Scramble the typed email in volunteer-form abuse records." The service request form
already stores a hashed / scrambled value for its rate-limit / abuse records; the volunteer forms
store the typed email for 48 hours.

- Volunteer forms store the same kind of keyed hash as the request form (reuse that code), never
  the typed email. Rate limits and abuse checks keep working (same email → same key).
- Existing rows age out in 48 hours; no migration needed.
- Privacy page: the abuse-record sentence says the email is stored scrambled (keep the 48 hours if
  still true).

## Tests and rules

- Tests: sign-in writes no picture link; volunteer rate-limit rows hold no plain email and limits
  still trip; privacy page text matches.
- `npm test && npm run typecheck`; no production commands (Sam runs the SQL file and the deploy);
  no secrets; no real member data.
