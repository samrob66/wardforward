# WardForward first production deploy: runbook (December 2026)

Sam runs every command here in his own terminal. Nothing in this runbook was run by a build
session. Spec: `docs/superpowers/specs/2026-12-01-wardforward-deploy-prep-design.md`.

**Folder for every command:** `F:\!SLRFam\AI\Claude-Apps\Wardest.com`, on `main`, after the
`wf-deploy-prep` branch is merged. Commands are PowerShell; each one is safe to paste on its own.

**Never** type a secret value into chat, a file, or a command line. Secrets are typed only at
the `wrangler secret put` prompt (or piped straight in, step 4).

What the deploy gives you:

| Hostname | What it serves |
|---|---|
| `https://wardforward.com` | landing page, `/privacy` |
| `https://www.wardforward.com` | 301 redirect to `https://wardforward.com` (path and query kept) |
| `https://app.wardforward.com` | the app (sign-in, wards, portals `/p/<prefix>`, volunteers, service); also `/privacy` |

All three are Workers **Custom Domains** (`wrangler.toml` `[[routes]]` with
`custom_domain = true`): Cloudflare makes their DNS records and certificates during the deploy.
The `*.workers.dev` address and per-version preview URLs are off (`workers_dev = false`,
`preview_urls = false`).

---

## 0. Before you start

```powershell
git checkout main
git pull
```
You should see `wrangler.toml` with `account_id = "32118fd8b743720b15d9351b76701cc4"` and three
`[[routes]]` blocks. If not, the branch isn't merged yet: stop.

```powershell
npx wrangler whoami
```
You should see you're logged in, and the account list shows id
`32118fd8b743720b15d9351b76701cc4` (the wirebriar account). If it's another account or "not
authenticated", run `npx wrangler login` and pick the wirebriar account, then check again.

```powershell
npm ci
npm test
npm run typecheck
npm run seed:start-here:check
```
You should see every test file pass, no typecheck errors, and
`db/seed-start-here.sql is up to date`. If anything fails, stop and send the output to the
coordinator.

**DNS check (dashboard, read only).** Cloudflare dashboard → `wardforward.com` → DNS → Records.
There must be **no** A, AAAA or CNAME record named `wardforward.com` (the apex, shown as `@`),
`app` or `www`. The apex keeps Google's **MX** and **TXT** records (mail and SPF for
Google Workspace): **do not touch them**, and do not touch anything on `send` (Email Sending).
If an A/AAAA/CNAME exists on one of those three names, stop and ask the coordinator: the deploy
would fail on that name, and the record may be in use.

**Local dev (your own machine, not production).** Your `.dev.vars` needs the two Turnstile test
lines from `.dev.vars.example`, because `wrangler.toml` now holds the real site key, which only
works on the production hostnames:
```
TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
```
(These are Cloudflare's published always-pass test keys, not secrets.) Add them with a text
editor; this does not affect production.

---

## 1. Create the D1 database

```powershell
npx wrangler d1 create wardforward-db
```
You should see `Successfully created DB 'wardforward-db'` and a block with
`database_id = "<a long id>"`. If it says the name already exists, run
`npx wrangler d1 list` and use the `wardforward-db` row's id (don't make a second one).

Put that id in `wrangler.toml`, replacing the placeholder:
```toml
database_id = "00000000-0000-0000-0000-000000000000"
```
Then commit it (the id is not a secret):
```powershell
git add wrangler.toml
git commit -m "deploy: production D1 database id"
git push
```
Send the id to the coordinator too, so the repo and the build sessions agree. If the
`d1 create` output offers to update the config file for you, answering yes is fine as long as
the result is the one `[[d1_databases]]` block with `binding = "DB"`; check with
`git diff wrangler.toml` before committing.

## 2. Create the R2 bucket

```powershell
npx wrangler r2 bucket create wardforward-files
```
You should see `Created bucket 'wardforward-files'`. If it says the bucket already exists,
that's fine: carry on.

## 3. Schema and seeds on the production database

In this order, one at a time (a fresh database needs exactly these four; **never** run the
`db/upgrade-*.sql` files on it, they are only for old local databases):

```powershell
npx wrangler d1 execute wardforward-db --remote --file=./db/schema.sql
```
```powershell
npx wrangler d1 execute wardforward-db --remote --file=./db/seed-m44.sql
```
```powershell
npx wrangler d1 execute wardforward-db --remote --file=./db/seed-solutions.sql
```
```powershell
npx wrangler d1 execute wardforward-db --remote --file=./db/seed-start-here.sql
```
Each may ask you to confirm running against the remote database: answer yes. You should see it
finish with a success line (queries executed, rows written). If `schema.sql` fails with
"table … already exists", the schema is already there: stop and ask the coordinator before
going on (don't re-run it; it has no `IF NOT EXISTS`).

Read-only check:
```powershell
npx wrangler d1 execute wardforward-db --remote --command "SELECT id, unit_number, prefix FROM wards"
```
You should see one row: `wrd_m44`, `2331349`, `m44`.

## 4. Secrets

One command per secret. Wrangler asks for the value: paste or type it **at that prompt only**.
If it asks whether to create a new Worker called `wardforward` (the Worker doesn't exist until
the first secret or deploy), answer yes.

Where each value comes from:

| Secret | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | Google Cloud console → APIs & Services → Credentials → the WardForward OAuth web client → Client ID |
| `GOOGLE_CLIENT_SECRET` | same client → Client secret |
| `TURNSTILE_SECRET_KEY` | Cloudflare dashboard → Turnstile → the WardForward widget (site key `0x4AAAAAAGbnwyTT8znTvEWv`) → Secret key |
| `DISCORD_CLIENT_ID` | Discord Developer Portal → the WardForward application → OAuth2 → Client ID |
| `DISCORD_CLIENT_SECRET` | same page → Client Secret (reset it if you can't see it) |
| `DISCORD_BOT_TOKEN` | same application → Bot → Token (reset it if you can't see it) |
| `SESSION_SECRET` | a new random value made on your machine (below); never reuse the local one |

```powershell
npx wrangler secret put GOOGLE_CLIENT_ID
```
```powershell
npx wrangler secret put GOOGLE_CLIENT_SECRET
```
```powershell
npx wrangler secret put TURNSTILE_SECRET_KEY
```
```powershell
npx wrangler secret put DISCORD_CLIENT_ID
```
```powershell
npx wrangler secret put DISCORD_CLIENT_SECRET
```
```powershell
npx wrangler secret put DISCORD_BOT_TOKEN
```
`SESSION_SECRET` is made and piped straight in, so it is never shown or saved:
```powershell
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))" | npx wrangler secret put SESSION_SECRET
```
Each should end with `Success! Uploaded secret <NAME>`. If the piped one asks a question it
can't answer (for example about creating the Worker), press Ctrl+C, run any other secret first,
then run it again.

Check the names (values are never shown):
```powershell
npx wrangler secret list
```
You should see exactly these seven names: `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`,
`DISCORD_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`,
`TURNSTILE_SECRET_KEY`.

**Never** set `DEV_LOGIN` or `EMAIL_DELIVERY` in production (`DEV_LOGIN=1` would let anyone sign
in as anyone; `EMAIL_DELIVERY=log` would print emails instead of sending them). If either shows
in `secret list`, delete it with `npx wrangler secret delete <NAME>`. `APP_URL`,
`OPERATOR_EMAILS`, `CONTACT_EMAIL` and `TURNSTILE_SITE_KEY` are not secrets: they are `[vars]` in
`wrangler.toml` and go out with the deploy.

## 5. Outside settings to check (browser)

- **Google OAuth client** (Google Cloud console → APIs & Services → Credentials → the web client):
  Authorized redirect URIs contains exactly `https://app.wardforward.com/auth/callback`
  (the app builds it as `APP_URL` + `/auth/callback`, `src/auth-routes.ts`). Keep
  `http://localhost:8787/auth/callback` too if you sign in locally with Google.
  Audience (OAuth consent screen): publishing status **Testing**, and Test users includes
  `sam.roberts@wirebriar.com` (the operator address, `OPERATOR_EMAILS`). Branding: privacy policy
  link `https://wardforward.com/privacy`.
- **Discord application** (Developer Portal → OAuth2 → Redirects): contains
  `https://app.wardforward.com/vol/discord/callback` (`src/lib/discord.ts`). Keep the localhost
  one for local dev.
- **Turnstile widget** (Cloudflare dashboard → Turnstile → the widget → Hostnames): includes
  `app.wardforward.com` and `wardforward.com`.
- **Email Sending:** read-only check,
  ```powershell
  npx wrangler email sending list wardforward.com
  ```
  shows `send.wardforward.com` enabled/verified. If it isn't, stop and ask the coordinator
  (don't change DNS on the apex).

## 6. Deploy

Optional dry run first (builds and checks the config, uploads nothing):
```powershell
npx wrangler deploy --dry-run
```
You should see the bindings (DB, FILES, EMAIL, the four vars) and no error.

```powershell
npx wrangler deploy
```
You should see `Uploaded wardforward`, then `Deployed wardforward triggers` listing:
- `wardforward.com (custom domain)`
- `app.wardforward.com (custom domain)`
- `www.wardforward.com (custom domain)`
- `schedule: 0 * * * *`
- `schedule: * * * * *`

and a `Current Version ID`. Write the version id down.

If it fails on a hostname ("already has externally managed DNS records" or similar), a DNS record
exists on that name: stop and ask the coordinator. If it fails on the D1 binding, step 1's
`database_id` isn't in `wrangler.toml` yet. New custom domains can take a few minutes to get
their certificate: if a page shows a certificate or 5xx error in the first minutes, wait 5
minutes and reload.

## 7. Checks (plain clicks)

Open a second terminal in the same folder and watch the logs while you click:
```powershell
npx wrangler tail
```
It should show each request with `Ok`, and no `Exception` or `[error]` lines. Ctrl+C when done.

1. `https://wardforward.com` → the landing page, a **Sign in** button (no Donate), a Privacy
   link, and the footer: the independence sentence, `Privacy · Contact: contact@wardforward.com`.
2. `https://wardforward.com/privacy` → the privacy page with the same footer.
3. `https://www.wardforward.com/anything?x=1` → the address bar ends up at
   `https://wardforward.com/anything?x=1` (then a branded "doesn't exist" page; that's expected).
4. Click **Sign in** → `https://app.wardforward.com` → Sign in with Google as
   `sam.roberts@wirebriar.com` → you're back on the app's home page, signed in. If Google says
   the app is in testing and you're not a test user, fix step 5's Test users.
5. `https://app.wardforward.com/operator` → the operator page (pending ward requests, wards
   list with Mapleton 44th Ward). "Forbidden" means `OPERATOR_EMAILS` doesn't match the address
   you signed in with.
6. Give yourself M44 (run only after step 4's first sign-in; safe to run twice):
   ```powershell
   npx wrangler d1 execute wardforward-db --remote --file=./db/ops/2026-12-m44-owner.sql
   ```
   Then check (read only):
   ```powershell
   npx wrangler d1 execute wardforward-db --remote --command "SELECT m.role, u.email FROM ward_memberships m JOIN users u ON u.id = m.user_id WHERE m.ward_id = 'wrd_m44'"
   ```
   You should see one row: `superadmin`, `sam.roberts@wirebriar.com`. No row means you hadn't
   signed in yet (or with another address): sign in, then run the file again.
   Then `https://app.wardforward.com/w/wrd_m44` opens the M44 ward page.
7. `https://app.wardforward.com/p/m44` → the M44 public portal with its six links (Bulletin,
   New Member Form, Discord, Interview, Setting Apart, Stake) and their QR codes.
8. On the M44 ward page, invite **another address of your own** (not a ward member's) → that
   inbox gets an invitation from `no-reply@send.wardforward.com` with the independence sentence
   at the bottom. Check spam if it isn't there in a few minutes; `npx wrangler tail` shows a
   `[mail]` line if sending failed.
9. `https://app.wardforward.com/vol/m44/me` (signed out, or in a private window) → the "My
   sign-ups" page with the real Turnstile check (it may pass on its own without a checkbox).
   An "Invalid domain" Turnstile error means step 5's widget hostnames are missing
   `app.wardforward.com`.
10. Cloudflare dashboard → Workers & Pages → `wardforward` → Settings → the triggers section
    (Cron Triggers): `0 * * * *` and `* * * * *`. The every-minute one runs at once; the hourly
    one runs at the top of the next hour (`npx wrangler tail` shows both as scheduled events).

If a check fails and you can't tell why, send the coordinator the page address, what you saw,
and the `wrangler tail` lines from that moment (they hold no secrets; don't paste cookies).

## 8. Publish the OAuth app

Once `https://wardforward.com/privacy` is live (check 2): Google Cloud console → APIs & Services
→ OAuth consent screen → Audience → **Publish app**. With only the `openid email profile`
scopes Google normally publishes without a review; if it asks for verification, send the
coordinator what it asks for. Until it's published, only Test users can sign in.

## 9. Rollback

**Code.** Every deploy is a Worker version.
```powershell
npx wrangler deployments list
```
lists recent deployments with their version ids. To go back to the previous one:
```powershell
npx wrangler rollback
```
(or `npx wrangler rollback <version-id>` for a specific version; it asks you to confirm). The **first** deploy has nothing to roll back to: if it's broken,
fix forward, or take the site down by removing the custom domains in the dashboard
(Workers & Pages → `wardforward` → Settings → Domains & Routes).

A rollback never touches the database. It does go back to everything that version was deployed
with: its code, its `[vars]` and its secret values. If any secret has changed since that version,
Wrangler lists them and asks: "The following secrets have changed since version … was deployed.
Please confirm you wish to continue with the rollback".
- If you changed a secret on purpose since then (for example, replaced a leaked one), answer
  **no**: going ahead would bring the old value back. Ask the coordinator, and fix forward
  instead.
- If you're not sure why a secret is listed, answer **no** and ask the coordinator.
- Only answer **yes** when you're sure the old values are fine to use again. If one isn't, set it
  again afterwards with `npx wrangler secret put <NAME>` (which deploys a new version).

**Data.** D1 changes are not undone by a rollback. Two tools:
- **Before any later schema change or data fix**, export a backup:
  ```powershell
  npx wrangler d1 export wardforward-db --remote --output=<backup folder>\wardforward-db-2026-12-01.sql
  ```
  (use that day's date). Keep backups **outside the repo** (they hold ward data; never commit
  them).
- **D1 Time Travel** can restore the whole database to any minute in the last 30 days:
  `npx wrangler d1 time-travel info wardforward-db` shows the current bookmark, and
  `npx wrangler d1 time-travel restore wardforward-db --timestamp=<RFC3339 time>` restores
  (it overwrites everything written since; ask the coordinator first).

---

## What Sam must decide

- **Backup folder** for `d1 export` files (step 9): somewhere outside the repo and outside
  any synced public folder, e.g. a private folder on your own drive.
- **Testing → Published** timing for the OAuth app (step 8): right after check 2, or after more
  testing with Test users only.
- **Discord secrets** are set at this first deploy (step 4). If the Discord app isn't ready,
  you can skip those three `secret put` lines: volunteer email still works; Discord connect
  and DMs stay off until they're set.

---

## Later deploys

Every deploy after the first is `npx wrangler deploy` from `main`. When a deploy carries a
database upgrade file, run these in order (PowerShell, from the repo folder on `main`).

### 2026-12 ward themes (`db/upgrade-2026-12-ward-themes.sql`)

1. **Backup** (use that day's date):
   ```powershell
   npx wrangler d1 export wardforward-db --remote --output "S:\Data\Backups\WardForward\wardforward-db-<YYYY-MM-DD>.sql"
   ```
2. **Upgrade** the production database (once; it is not re-runnable: a second run fails with
   "duplicate column name" and changes nothing):
   ```powershell
   npx wrangler d1 execute wardforward-db --remote --file=./db/upgrade-2026-12-ward-themes.sql
   ```
3. **Deploy** from `main`:
   ```powershell
   npx wrangler deploy
   ```
   This is the first deploy with `[assets]`: Wrangler uploads `public/` (the theme fonts) with
   the Worker.
4. **Checks** (browser or `curl -I`):
   - `https://app.wardforward.com/p/m44` loads and looks exactly as before (no theme is set yet).
   - `https://app.wardforward.com/assets/fonts/gelasio-400.woff2` → 200, `content-type: font/woff2`.
   - `https://wardforward.com/assets/fonts/gelasio-400.woff2` → 404 (the landing never serves them).
   - Signed in as an M44 superadmin, the ward page shows **Theme**, and `/w/wrd_m44/theme` opens.
5. **Rollback** if something is wrong: `npx wrangler rollback` (step 9 above). The added columns
   are all NULL and harmless to the previous version, so the database needs no change.
