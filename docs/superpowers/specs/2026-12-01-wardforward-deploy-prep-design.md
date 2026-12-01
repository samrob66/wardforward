# WardForward: first production deploy (design)

Status: APPROVED to build, 2026-12-01 (Sam: "I'll work on the WardForward deploy next"; answers
below). Coordinator: session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Roadmap item 2
(IMPLEMENTATION.md §10), §5b deploy steps, owner tasks §2.

## 1. Where the owner steps stand (2026-12-01)

- Done by Sam: O8 Workers Paid; O9 wardforward.com on Cloudflare (NS gwen/jerome); O10
  `send.wardforward.com` onboarded for Email Sending; O11 repo renamed; wardforward.com added to
  the wirebriar.com Google Workspace (apex MX `smtp.google.com`, Google SPF; never touch the apex
  MX); `contact@wardforward.com` alias; O4 Google OAuth client created (Testing mode; Branding
  privacy link set to `https://wardforward.com/privacy`, which doesn't exist yet); O3 `wrangler
  login` as the wirebriar account, Cloudflare account id `32118fd8b743720b15d9351b76701cc4`;
  Turnstile widget made, site key `0x4AAAAAAGbnwyTT8znTvEWv` (public).
- Sam's answers: O2 unit number **2331349**; O6b contact **contact@wardforward.com** ("You're
  right, contact@wardforward.com might be better"); O6 donate: no link yet, "Maybe have a 'coming
  soon' button for the donate link".
- Still Sam's: the Discord app redirect `https://app.wardforward.com/vol/discord/callback`
  (steps given); secrets typed in his own terminal; publishing the OAuth app once /privacy is
  live.

## 2. Code and config changes (build session, on a branch, reviewed, then merged)

1. `wrangler.toml`: `account_id`; `CONTACT_EMAIL = "contact@wardforward.com"`;
   `TURNSTILE_SITE_KEY` = the real site key (the test key stays in `.dev.vars` / local config if
   local dev needs it: local dev must keep working with Cloudflare's test keys); the
   `wardforward.com` + `app.wardforward.com` routes uncommented (check the zone and route shape
   against current Cloudflare docs: custom domains vs routes); the D1 `database_id` filled once
   Sam has created the database (§3); R2 bucket name `wardforward-files`. Check nothing else in
   `[vars]` still points at localhost or a test value.
2. `db/seed-m44.sql`: unit number `2331349` (replace `TBD-M44`); remove the O2 note.
3. Landing page: Donate becomes a visibly disabled **"Donate (coming soon)"** button (not a link,
   `aria-disabled`, no `href="#"`); one place to switch it to a real link later (a `[vars]`
   `DONATE_URL`, empty = coming soon).
4. **Privacy page** at `https://wardforward.com/privacy` (landing host; also reachable on the app
   host or linked from it), linked from `siteFooter()` on every page shell and from the landing
   page. Plain, short, accurate to what the code stores: Google sign-in (name, email, Google
   account id), ward and membership data, spaces/portals/deliverables and uploaded files (R2),
   volunteer sign-ups (name, email, optional phone/child first name, Discord id if connected),
   service requests (deleted 30 days after closing), invitation emails and unsubscribes,
   session cookies (no ads, no tracking, no selling), who can see what (ward = visibility
   boundary), email through Cloudflare, how to ask for deletion (contact@wardforward.com), the
   independence disclaimer. Every claim must match the code; the build lists any it can't
   verify. **Draft the text first as a .docx for Sam** (`drafts\` in the repo, per Sam's global
   rule) and wait for his OK (relayed by the coordinator) before it goes in the page.
5. Docs: IMPLEMENTATION.md §1/§2/§5b/§10 item 2 and CLAUDE.md status reflect what's done.
6. Tests: privacy page renders with the footer and is linked; donate disabled state; seed value;
   `npm test && npm run typecheck` green.

## 3. Production steps: Sam runs them in his own terminal

The build session does **not** run anything against production. It writes one runbook
(`docs/deploy-runbook-2026-12.md`, or a .docx if long) with each command, the folder, what Sam
should see, and what to do if not, in order:

1. `npx wrangler d1 create wardforward-db` → Sam sends the database id (not secret); the build
   puts it in `wrangler.toml` (or Sam pastes it, as the runbook says).
2. `npx wrangler r2 bucket create wardforward-files`.
3. Remote schema + seeds: `db/schema.sql`, `db/seed-m44.sql`, `db/seed-solutions.sql`,
   `db/seed-start-here.sql` (and anything else a fresh DB needs; the upgrade-*.sql files are for
   old local DBs only, confirm).
4. Secrets with `npx wrangler secret put <NAME>` (Sam types each value; never in chat or a file):
   `SESSION_SECRET` (the runbook gives a command to generate a random one locally),
   `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TURNSTILE_SECRET_KEY`, `DISCORD_BOT_TOKEN`,
   `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, plus any other the code reads (the build lists
   them from `src/`). Confirm `EMAIL_DELIVERY` is not set in production.
5. `npx wrangler deploy`.
6. Checks with Sam: `https://wardforward.com` and `/privacy` load with the footer; Google sign-in
   on `https://app.wardforward.com` (Sam is a Testing-mode test user); an invite email arrives
   from `no-reply@send.wardforward.com`; the M44 portal `/p/m44` shows; a volunteer form shows
   the real Turnstile; cron triggers listed in the dashboard. Then Sam publishes the OAuth app.
7. Rollback: how to roll back to the previous version (`wrangler rollback` / versions) and that
   the first deploy has none.

## 3b. Builder-check answers (coordinator, 2026-12-01)

- **OPERATOR_EMAILS** (`[vars]`, not a secret): the Google address(es) Sam will sign in with as
  operator; pending Sam's answer (the coordinator relays it). Without it nobody can approve wards.
- **Custom domains, not zone routes:** `wardforward.com`, `app.wardforward.com` and
  `www.wardforward.com` as Workers Custom Domains (`custom_domain = true`; Cloudflare makes the
  DNS records). Check first that no A/AAAA/CNAME exists on those names (the apex has only Google's
  MX/TXT, which stay untouched); `www` redirects to the apex (as `src/index.ts` already handles).
- **Fresh DB order:** `schema.sql`, `seed-m44.sql`, `seed-solutions.sql`, `seed-start-here.sql`.
  Never run the `upgrade-*.sql` files on a fresh DB. Run `npm run seed:start-here:check` first.
- **Sam's access to M44:** the runbook has a step after Sam's first sign-in: a one-off SQL
  (written by the build, run by Sam with `wrangler d1 execute --remote`) that adds his user to
  `wrd_m44` as a ward administrator / the owner of its spaces, the same rows the ward-request
  approval would make. Not a seed (users key on `google_sub`).
- **Discord secrets are set at the first deploy** (the app exists; Sam adds the redirect).
- Runbook lists both OAuth redirects (Google `/auth/callback`, Discord `/vol/discord/callback`)
  and the Turnstile widget's hostnames (`app.wardforward.com`, `wardforward.com`).
- **Privacy** is served by both host routers; `siteFooter()` links to the absolute
  `https://wardforward.com/privacy`.
- `DEV_LOGIN` and `EMAIL_DELIVERY` stay unset in production. Runbook adds `wrangler d1 export`
  before any later schema change (D1 has no automatic rollback; `wrangler rollback` is code only).

## 3c. Sam's answers after the check (2026-12-01; override §2 item 3 and §3b)

- **OPERATOR_EMAILS = `sam.roberts@wirebriar.com`** (Sam: "Yes"). Runbook: add it as a Test user
  on the OAuth app while it's in Testing.
- **No Donate button at all** (Sam: "Is the Donate button for the Christmas giving thing? Not sure
  we want that anyway"). Remove it from the landing page; no `DONATE_URL`. O6 is closed as "not
  wanted for now"; update IMPLEMENTATION.md §2/§10 accordingly.

## 4. Rules that bite

- Never commit or print secrets (`.dev.vars`, client secret, Turnstile secret, Discord token).
- No real member data in repo, tests, seeds or screenshots (Handbook 38.8.48.3); M44's six
  zippa.run links and the unit number are the only M44 facts in the seed.
- Never touch the apex MX or Google's DNS records for wardforward.com.
- Merge to main only after review PASS; production commands only by Sam.
