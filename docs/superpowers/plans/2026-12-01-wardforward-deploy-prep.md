# WardForward first production deploy — prep and runbook Implementation Plan

> **For agentic workers:** this plan is run by the orchestrator skill: one implementer builds the whole plan, one reviewer reviews the branch. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Make the repo deploy-ready for `wardforward.com` / `app.wardforward.com` (config, seed, landing, privacy page, ops SQL) and write the runbook Sam follows to run every production command himself.

**Architecture:** Config lives in `wrangler.toml` `[vars]` + Workers Custom Domains; local dev keeps Cloudflare's Turnstile test keys through `.dev.vars` and the vitest `miniflare.bindings`. A new `/privacy` page is served by both host routers and linked from `siteFooter()`. Nothing runs against production: the runbook (`docs/deploy-runbook-2026-12.md`) holds every remote command for Sam.

**Tech Stack:** Cloudflare Workers (Hono), D1, R2, Email Sending binding, Wrangler 4.157.0, Vitest + `@cloudflare/vitest-plugin`.

**Spec:** `docs/superpowers/specs/2026-12-01-wardforward-deploy-prep-design.md` — §3b and §3c answers override §2 and §3.

## Global Constraints

- NEVER run anything against production: no `--remote`, no `wrangler deploy`, no `wrangler secret put`, no `d1 create`, no `r2 bucket create`, no `wrangler login`. Sam runs every production command from the runbook.
- Never print or commit secrets (`.dev.vars`, client secrets, tokens). Public values that may be committed: account id `32118fd8b743720b15d9351b76701cc4`, Turnstile site key `0x4AAAAAAGbnwyTT8znTvEWv`, the D1 database id.
- Never touch the apex MX or Google's DNS records for wardforward.com.
- No real member data in repo, tests, seeds (Handbook 38.8.48.3); M44's six zippa.run links and unit number `2331349` are the only M44 facts in the seed.
- Local dev must keep working with Cloudflare's Turnstile test keys (site `1x00000000000000000000AA`).
- `OPERATOR_EMAILS = "sam.roberts@wirebriar.com"`; `CONTACT_EMAIL = "contact@wardforward.com"`.
- No Donate button at all, no `DONATE_URL` (spec §3c).
- Custom domains, not zone routes: `wardforward.com`, `app.wardforward.com`, `www.wardforward.com` (`custom_domain = true`).
- `DEV_LOGIN` and `EMAIL_DELIVERY` stay unset in production.
- `npm test && npm run typecheck` and `npm run seed:start-here:check` green before every commit.

## Review Focus

- `npx wrangler dev` with an existing `.dev.vars` that lacks `TURNSTILE_SITE_KEY`: the real site key would load on localhost and the widget fails → `.dev.vars.example` carries the test key line and the runbook/CLAUDE.md say to add it (Task 1).
- `https://www.wardforward.com/some/path?x=1` → 301 to `https://wardforward.com/some/path?x=1` (path and query kept), not a second copy of the landing (Task 3).
- `/privacy` on the app host for a signed-out visitor → 200, no sign-in redirect; on the landing host → 200 (Task 3).
- Print pages and the error pages also carry the privacy link via `siteFooter()`; the print variant stays small (Task 3).
- `CONTACT_EMAIL` empty (tests, local) → the privacy page still names a way to ask for deletion and never renders `mailto:` with an empty address (Task 3).

---

### Task 1: Production config in `wrangler.toml` (+ local-dev guard)

**Files:**
- Modify: `wrangler.toml`, `.dev.vars.example`
- Test: `test/deployConfig.test.ts` (new; import `wrangler.toml` as text the way `test/raw.d.ts` allows, or `?raw`; follow the existing raw-import pattern)

- [ ] **Step 1: Write the failing test** `test/deployConfig.test.ts`, `describe('production config')`:
  - `account_id = "32118fd8b743720b15d9351b76701cc4"` present.
  - `[vars]`: `APP_URL = "https://app.wardforward.com"`, `OPERATOR_EMAILS = "sam.roberts@wirebriar.com"`, `CONTACT_EMAIL = "contact@wardforward.com"`, `TURNSTILE_SITE_KEY = "0x4AAAAAAGbnwyTT8znTvEWv"`.
  - No `localhost`, `127.0.0.1`, `1x00000000000000000000AA`, `DEV_LOGIN`, `EMAIL_DELIVERY` anywhere outside comment lines.
  - Three `[[routes]]` with `custom_domain = true` for `wardforward.com`, `app.wardforward.com`, `www.wardforward.com`; no `zone_name` route and no `/*` pattern.
  - `bucket_name = "wardforward-files"`, `database_name = "wardforward-db"`.
  - `.dev.vars.example` contains `TURNSTILE_SITE_KEY=1x00000000000000000000AA` (read it the same way; if the test runtime can't import a dotfile, assert on it in a Node-side check instead and say which in the report).
- [ ] **Step 2: Run** `npx vitest run test/deployConfig.test.ts` → FAIL.
- [ ] **Step 3: Edit `wrangler.toml`.** Add `account_id`; set the four `[vars]`; replace the commented zone routes with three Custom Domain routes (`[[routes]] pattern = "wardforward.com" custom_domain = true`, etc.; check the shape against current Wrangler 4 docs); keep `database_id` as the placeholder `00000000-0000-0000-0000-000000000000` with a comment saying Sam's `d1 create` id replaces it (runbook step) unless the orchestrator hands you the real id before you finish, in which case put it in. Update stale comments (owner-task wording, "test key" comment). Add `TURNSTILE_SITE_KEY=1x00000000000000000000AA` to `.dev.vars.example` with a comment: local dev must override the real site key, which only works on the production hostnames. Leave `vitest.config.ts` bindings as they are (they already pin the test key).
- [ ] **Step 4: Run** `npx vitest run test/deployConfig.test.ts` → PASS; then `npm test && npm run typecheck` (the full suite must not depend on the real key or contact).
- [ ] **Step 5: Smoke** `npx wrangler dev` with your local `.dev.vars` (add the site-key line if missing; never print or commit the file): `/p/m44` loads and a volunteer form's page source shows the test site key. Stop the server.
- [ ] **Step 6: Commit** `deploy: production wrangler.toml (account, vars, custom domains), local Turnstile test key`.

### Task 2: M44 seed unit number

**Files:** Modify `db/seed-m44.sql:9,16`; Test: extend the existing seed/schema test (`test/schema.test.ts` or wherever seeds are applied; if no test applies `seed-m44.sql`, add one in `test/deployConfig.test.ts` that reads the file as text).

- [ ] **Step 1: Failing test:** the seed contains `'2331349'`, not `TBD-M44`, and no `NOTE (O2)` line.
- [ ] **Step 2: Run → FAIL.**
- [ ] **Step 3:** Replace `'TBD-M44'` with `'2331349'`, remove the O2 note. Keep the seed idempotent as it is now.
- [ ] **Step 4:** Apply locally to a scratch DB to prove it still runs: `npx wrangler d1 execute wardforward-db --local --persist-to <scratchpad dir> --file=./db/schema.sql` then the four seeds in order (`seed-m44.sql`, `seed-solutions.sql`, `seed-start-here.sql`; check `package.json` for the exact seed file names). All succeed.
- [ ] **Step 5: Run tests → PASS. Commit** `seed: M44 unit number 2331349`.

### Task 3: Landing (no Donate, real sign-in link, www redirect) + privacy page + footer link

**Files:**
- Modify: `src/views/landing.ts`, `src/landing.ts`, `src/index.ts`, `src/views/footer.ts`, the app router (`src/app.ts`) for `/privacy`
- Create: `src/views/privacy.ts` (`renderPrivacy(): string`, a full page shell with `siteFooter()`)
- Test: `test/privacy.test.ts` (new), `test/footer.test.ts` (extend)

**Interfaces:**
- Produces: `export const PRIVACY_URL = 'https://wardforward.com/privacy'` in `src/views/footer.ts`; `renderPrivacy(): string` in `src/views/privacy.ts`.

- [ ] **Step 1: Failing tests** in `test/privacy.test.ts`:
  - `GET http://wardforward.com/privacy` → 200, `text/html`, contains `<h1>` "Privacy", the disclaimer text, `<meta name="robots"` is NOT `noindex` (the page must be findable by Google's OAuth review).
  - `GET http://localhost/privacy` (app host, signed out) → 200, same body, no redirect.
  - Landing `/` has a link to `/privacy` (relative on the landing host is fine) and contains no `Donate` text at all and no `href="#"`.
  - Landing's sign-in is `<a ... href="https://app.wardforward.com/">Sign in</a>` built from `APP_URL` (the vitest binding value), not a disabled span. (Orchestrator decision: the site goes live, so "coming soon" goes; flagged to Sam.)
  - `GET http://www.wardforward.com/a/b?x=1` → 301, `location: https://wardforward.com/a/b?x=1`.
  - With `CONTACT_EMAIL = ''` the privacy page contains no `mailto:` with an empty address and still gives a deletion route (the sentence names "contact@wardforward.com" only when set; otherwise "the operator" — exact wording comes with the approved text in Task 7); with `CONTACT_EMAIL = 'contact@wardforward.com'` it has `mailto:contact@wardforward.com`.
  - In `test/footer.test.ts`: `siteFooter()` and `siteFooter({ print: true })` both contain `href="https://wardforward.com/privacy"`; the landing, an app layout page, a portal, a print page and the 404 page all contain it.
- [ ] **Step 2: Run → FAIL.**
- [ ] **Step 3: Implement.**
  - `footer.ts`: add `PRIVACY_URL` and a `Privacy` link (absolute) in the footer, on the contact line or its own line; esc() everything.
  - `privacy.ts`: page shell styled like the landing (reuse its palette; no external scripts or fonts), `<title>Privacy — WardForward</title>`, the body text is a single exported constant block (`PRIVACY_SECTIONS`) holding a clearly marked placeholder (`<!-- PRIVACY TEXT PENDING SAM'S OK -->` plus one sentence) until Task 7. Contact sentence built from `contactEmail()`.
  - `landing.ts` (router): `GET /privacy`. App router: `GET /privacy` before any auth middleware that would redirect.
  - `index.ts`: host `www.wardforward.com` → 301 to `https://wardforward.com` + same path + query; `wardforward.com` → landing as today.
  - `views/landing.ts`: remove the Donate button and the O6 comment; Sign in becomes a link to `APP_URL` + `/` (read via the same `cloudflare:workers` env pattern `contactEmail()` uses, or pass it in); add a small `Privacy` link near the CTA (the footer has one too, fine).
- [ ] **Step 4: Run** `npm test && npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `landing: no Donate, sign-in link, www→apex; /privacy page shell on both hosts; footer privacy link`.

### Task 4: One-off SQL giving Sam M44 access

**Files:** Create `db/ops/2026-12-m44-owner.sql`; Test: `test/opsM44Owner.test.ts`.

- [ ] **Step 1: Find** what ward-request approval writes (search `src/` for the operator approve route: the membership / ward-admin / space-owner rows it creates for the requester). This SQL must make the same rows for `wrd_m44` and its spaces for the user whose email is `sam.roberts@wirebriar.com`, selected by email from `users` (users key on `google_sub`, so it runs only after Sam's first sign-in). Idempotent (`INSERT OR IGNORE` / `WHERE NOT EXISTS`), touches nothing if the user doesn't exist, and writes the audit rows the app writes for that action if any.
- [ ] **Step 2: Failing test:** on a test D1 with `schema.sql` + `seed-m44.sql` applied, (a) running the file with no such user changes no row counts; (b) after inserting a user with that email, running it twice gives exactly the rows approval would (assert by calling the same access check the app uses: the user can open `/w/wrd_m44` and is ward admin / space owner, using `asUser`); (c) the file contains no `DELETE`/`DROP`/`UPDATE` of other users' rows.
- [ ] **Step 3: Write the SQL** with a header comment: what it does, when to run (after Sam's first sign-in), the exact runbook command.
- [ ] **Step 4: Run tests → PASS. Commit** `ops: one-off SQL giving the operator M44 admin after first sign-in`.

### Task 5: The runbook

**Files:** Create `docs/deploy-runbook-2026-12.md`.

Each step: the command in its own fenced `powershell` block, the folder (`F:\!SLRFam\AI\Claude-Apps\Wardest.com`, on `main` after this branch merges), what Sam should see, what to do if not. Order:

- [ ] **Step 1: Write it**, sections:
  0. Before you start: `git pull` on main; `npx wrangler whoami` shows the wirebriar account `32118fd8…`; `npm ci`; `npm test` green; `npm run seed:start-here:check`. Check in the Cloudflare dashboard that **no** A/AAAA/CNAME exists on `wardforward.com`, `app`, `www` (apex keeps only Google's MX/TXT: do not touch them).
  1. `npx wrangler d1 create wardforward-db` → put the id in `wrangler.toml` `database_id` (skip if already filled), commit it, send the id to the coordinator.
  2. `npx wrangler r2 bucket create wardforward-files`.
  3. Remote schema + seeds in order: `db/schema.sql`, `db/seed-m44.sql`, `db/seed-solutions.sql`, `db/seed-start-here.sql` with `npx wrangler d1 execute wardforward-db --remote --file=...`. Never the `upgrade-*.sql` files on a fresh DB. Expected output and a read-only check (`SELECT id, unit_number FROM wards`).
  4. Secrets, one `npx wrangler secret put <NAME>` each, value typed only at the prompt, never in chat or a file. The complete list from `src/` (`env.*` reads): `SESSION_SECRET` (with a local generator command, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`, piped straight in, not printed, if possible), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TURNSTILE_SECRET_KEY`, `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`. Then `npx wrangler secret list` shows those seven names. Say plainly: never set `DEV_LOGIN` or `EMAIL_DELIVERY` in production; `APP_URL`, `OPERATOR_EMAILS`, `CONTACT_EMAIL`, `TURNSTILE_SITE_KEY` are `[vars]`.
  5. Outside settings to check: Google OAuth client redirect `https://app.wardforward.com/auth/callback` (verify the path in `src/`), test user `sam.roberts@wirebriar.com`; Discord app redirect `https://app.wardforward.com/vol/discord/callback`; Turnstile widget hostnames `app.wardforward.com` and `wardforward.com`; Email Sending on `send.wardforward.com` verified.
  6. `npx wrangler deploy` → expected: the three custom domains and the two crons listed.
  7. Checks (plain clicks, what Sam should see): `https://wardforward.com` and `/privacy` with the footer; `https://www.wardforward.com` redirects; Google sign-in on `https://app.wardforward.com`; operator page reachable; run `db/ops/2026-12-m44-owner.sql` with `--remote`, then `/w/wrd_m44` opens; `/p/m44` shows the six links; an invite email arrives from `no-reply@send.wardforward.com`; a volunteer form shows the real Turnstile; cron triggers in the dashboard; `npx wrangler tail` while clicking shows no errors.
  8. Then publish the OAuth app (Google Cloud console → Audience → Publish), once `/privacy` is live.
  9. Rollback: code with `npx wrangler deployments list` / `npx wrangler rollback` (the first deploy has nothing to roll back to); data: D1 has no automatic undo, so before any later schema change run `npx wrangler d1 export wardforward-db --remote --output=backup-<date>.sql` (and keep the file out of git).
  10. "What Sam must decide" box (anything open).
- [ ] **Step 2: Verify** every command and path in it against `package.json`, `src/` and current Wrangler 4 CLI help (`npx wrangler <cmd> --help` locally is fine; it doesn't touch production).
- [ ] **Step 3: Commit** `docs: production deploy runbook`.

### Task 6: Docs status

**Files:** Modify `IMPLEMENTATION.md` (§1, §2 O2/O3/O4/O6/O6b/O8–O11 status, §5b, §10 item 2), `CLAUDE.md` (status line; landing has no Donate; privacy page; `.dev.vars` needs `TURNSTILE_SITE_KEY` test key; runbook path).

- [ ] **Step 1:** O2 done (2331349); O6 closed "not wanted for now"; O6b done (contact@); O4 created, Testing mode, publish after /privacy is live; deploy ready, runbook path; production steps Sam's.
- [ ] **Step 2: Commit** `docs: deploy prep status`.

### Task 7: Privacy text (only after the orchestrator relays Sam's OK)

**Files:** Modify `src/views/privacy.ts`; Test: `test/privacy.test.ts`.

- [ ] **Step 1:** The orchestrator gives you the approved text (from `F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\WardForward-Privacy-Page-DRAFT-*.docx`, with Sam's changes). Do not start this task without it.
- [ ] **Step 2: Failing test:** each section heading of the approved text appears; the placeholder comment is gone; the effective date is the one given.
- [ ] **Step 3:** Put the text in `PRIVACY_SECTIONS` (escaped; headings `<h2>`), no new claims.
- [ ] **Step 4:** `npm test && npm run typecheck` → PASS. **Commit** `privacy: approved page text`.
