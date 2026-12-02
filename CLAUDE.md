# CLAUDE.md

Renamed from Wardest to WardForward on 2026-11-22.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status: Phase 0 + 1 + 2 + 3 COMPLETE, built & local-verified; built-in shortener retired (2026-10, short links are pasted `zippa.run` links). Volunteer sign-ups built & local-verified 2026-11-21 (IMPLEMENTATION.md §10 item 9; Turnstile + Discord owner steps pending). Renamed to WardForward and email moved to Cloudflare Email Service 2026-11-22. Service opportunities, requests, bulk invitations and portal sections built & local-verified 2026-11-22 (IMPLEMENTATION.md §10 item 10). Executive Secretary Start here track phase A (page, home card, setup_step, 14-step seed with placeholder how-tos) built & local-verified 2026-11-23 (IMPLEMENTATION.md §10 item 3; content phases B–D next). **DEPLOYED to production 2026-12-01** (wardforward.com, app., www.; runbook `docs/deploy-runbook-2026-12.md`; version 4aabd1b4 from main c5d099d, which includes the privacy follow-ups: no picture link kept, scrambled emails in volunteer rate-limit records; `db/ops/2026-12-clear-picture-links.sql` and `db/ops/2026-12-m44-owner.sql` run; all 7 secrets set; Google sign-in, invite email and Turnstile checked live; Google OAuth app published). Per-ward themes built & local-verified 2026-12-01 (IMPLEMENTATION.md §10 item 11; not deployed: production needs `db/upgrade-2026-12-ward-themes.sql` then a deploy, runbook "Later deploys"). Every later deploy: `npx wrangler deploy` from main, `wrangler d1 export` to `S:\Data\Backups\WardForward` before any schema change. Next: see IMPLEMENTATION.md §10 (roadmap)

Reading order: `BLUEPRINT.md` (what WardForward is) → `SCHEMA.md` + `db/schema.sql` (data model +
canonical visibility rules) → `IMPLEMENTATION.md` (the execution playbook: stack decisions,
engineering rules, phase milestones, owner-task blockers). `HANDOFF.md` is historical; where docs
disagree, blueprint wins on product, IMPLEMENTATION.md on build order. This file is the quick
operational reference. The strategy is settled — don't re-open settled decisions.

## What WardForward is (one line)

WardForward teaches ward leaders how to stand up a curated set of (mostly Google-based) digital solutions,
tracks which they've implemented, and assembles the resulting links / files / QR codes into shareable,
printable **portal** pages scoped to the right audience. Two halves: **Learn & Build** (catalog +
implementation tracker) and **Publish & Share** (portals).

## Surfaces

- `wardforward.com` — the landing (served by the Worker): a Sign in link to `APP_URL`, a Privacy
  link, no Donate (closed 2026-12-01). `www.wardforward.com` 301s to it (path and query kept).
- `wardforward.com/privacy` — the privacy page (`src/views/privacy.ts`), served by both host
  routers, public and indexable (Google's OAuth consent screen links it); `siteFooter()` links
  `PRIVACY_URL` (absolute) on every page shell, print included.
- `app.wardforward.com` — the authenticated app.
- `zippa.run` — short links for deliverables and portals (e.g. `zippa.run/m44Links`). A **separate,
  live project** (`../zipa.run`), not part of this Worker. It has no API by design (its decision
  0008), so WardForward can't create links there. Instead it's multi-user (its decision 0019): a
  ward's Exec Sec asks to join on `app.zippa.run`, the operator approves and binds them to the
  ward's prefix, and they create that prefix's links themselves (any other slug is a second
  request the operator approves). `go4.cc` is dead (the domain was never transferred).

## Architecture (all Cloudflare)

- **Workers** — the app (one Worker: `app.wardforward.com` + the `wardforward.com` landing). It stores
  pasted short links (`deliverables.short_url`, `spaces.share_url`) and derives QR codes from
  them; it never creates or serves short links. (The Phase 0–3 `go4.cc` shortener was retired
  in 2026-10.)
- **D1** (SQLite) — structured data: wards, users, memberships, spaces, solutions, implementations,
  portals, tasks. **Row-level tenancy** (`ward_id` on every row); one DB, not one-per-ward.
- **R2** — uploaded files/images (free egress).
- **Custom Domains** — the same Worker serves `wardforward.com` (landing, `/privacy`),
  `app.wardforward.com` and `www.wardforward.com` (301 to the apex) as Workers Custom Domains
  (`wrangler.toml` `[[routes]]`, `custom_domain = true`); no Cloudflare Pages project, no
  `*.workers.dev` copy or preview URLs.
- **Auth: Sign in with Google (OAuth/OIDC) implemented in-app.** NOT Cloudflare Access (50-user free
  cap; can't do per-space authz). We manage sessions + authorization; Google manages credentials.
- **Email: Cloudflare Email Service** (Email Sending) through the `EMAIL` `send_email` binding in
  `wrangler.toml` — no API key; needs the Workers Paid plan and `send.wardforward.com` onboarded
  (subdomain so Google keeps the apex MX). `src/lib/mail.ts` is the only code that sends email.
  Two streams: `notify` (`WardForward <no-reply@send.wardforward.com>`: invites, volunteer
  messages) and `invitations` (`WardForward invitations <invite@send.wardforward.com>`: the coming
  bulk invitations). Every message has exactly one recipient (a multi-address `to` is refused);
  headers are allow-listed (`List-Unsubscribe`, `List-Unsubscribe-Post`, `X-*`); `sendMailBatch`
  sends many, bounded concurrency, never throws. Locally `EMAIL_DELIVERY=log` (in `.dev.vars`)
  prints every email (with its links) to the `wrangler dev` console; without it the local binding
  is Wrangler's simulator (logs, saves to files, never sends). With no binding, mail prints only
  when `APP_URL` is localhost/127.0.0.1; anywhere else it is refused (`no_binding`, logged as
  `[mail] EMAIL binding missing`) and never printed, since it can hold sign-in links. Tests swap `EMAIL` for a recording
  fake (`sentEmails()` / `mockEmail()` in `test/helpers.ts`).
- **Volunteer sign-ups** (spec `docs/superpowers/specs/2026-11-21-volunteer-signups-design.md`).
  Routes live in `src/volRoutes.ts`: leader pages `/w/:wardId/vol/*` and `/w/:wardId/volunteers`
  (Google session), the public post page `/v/:publicId` (random id, `noindex`, never names /
  emails / private details), and volunteer pages `/vol/*` (verify, cancel, withdraw, My sign-ups
  at `/vol/:prefix/me`, Discord connect). Volunteers sign in by emailed link into a separate
  `wardforward_vol` cookie (path `/vol`). Every permission decision goes through
  `src/lib/volAccess.ts` (fail closed). Domain functions return messages; `deliver()` in
  `src/lib/volMessages.ts` sends them (email via `src/lib/mail.ts`, plus a best-effort Discord DM). An hourly **Cron
  Trigger** (`wrangler.toml [triggers]`, `src/lib/volCron.ts`) sends day-before reminders and 48h
  approval nudges and lapses stale waiting sign-ups, in each ward's `wards.timezone`. Public
  forms are protected by **Cloudflare Turnstile** (`TURNSTILE_SITE_KEY` var, `TURNSTILE_SECRET_KEY`
  secret; test keys locally) plus D1 rate limits. **Discord** DMs use one WardForward application
  (`DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` secrets). Emailed links open
  a page whose button POSTs (mail scanners prefetch links).
- **Service opportunities, requests and portal sections** (spec
  `docs/superpowers/specs/2026-11-22-service-opportunities-requests-design.md`). Routes in
  `src/serviceRoutes.ts`: leader pages `/w/:wardId/service` (hub), `/w/:wardId/service/category/:id`
  (managers: settings, delegates, fill warnings, Discord webhook), `/w/:wardId/service/mine`,
  `/w/:wardId/requests[/:id]` (inbox), `/w/:wardId/vol/:postId/invite/*` (bulk invitations); public
  `/serve/:prefix` (open opportunities by brothers/sisters/youth/children), `/help/:prefix[/:slug]`
  (request tiles and minimal forms), `/help/verify/:token`, `/unsub/:token` (RFC 8058 one-click).
  Every category/delegate/request decision goes through `src/lib/serviceAccess.ts` (posts still
  through `src/lib/volAccess.ts`); both fail closed, and confidential request categories (Christmas,
  Other) are hidden from bishopric members who don't own the space. Every post has a
  `service_categories` category and audiences; `vol_signups.child_name` lets a parent sign up a
  child. New requests notify leaders by email with no details; requests are purged 30 days after
  they close. Invitations go out on the `invitations` stream, one recipient each, pumped from D1 by
  an every-minute cron (`src/lib/invitations.ts`) under a per-ward daily ceiling
  (`wards.invite_daily_cap`, operator-editable). The public portal starts with the Service
  Opportunities and Service Requests sections (ward settings: short links, on/off), then the ward's
  `portal_sections`, then "Links". The hourly cron also sends fill warnings
  (`src/lib/serviceWarnings.ts`) and purges requests.
- **Per-ward themes** (spec `docs/superpowers/specs/2026-12-01-wardforward-ward-themes-design.md`).
  Ward superadmins set a band picture, accent colour, font pair and icon on `/w/:wardId/theme`
  (save, preview of the real portal, reset). Nine nullable `wards.theme_*` columns, read with
  the ward row each page already loads (`THEME_COLS`, `themeFor`, all in `src/lib/theme.ts`,
  the only code that checks theme values); `src/views/theme.ts` renders them. The ward's public
  pages pass `theme` to `layout()` / `renderPortal`; leader pages pass only `accent` (top bar);
  landing, `/privacy`, operator, error and print pages never change, and a ward with no theme
  renders byte-identically (`test/themeGolden.test.ts`; its `test/__golden__/` files are never
  regenerated). Pictures: R2 `themes/<wardId>/<band|icon>-<hash>`, served by
  `GET /theme/:wardId/:kind/:hash` (active wards only, nosniff, immutable; never SVG). Fonts:
  self-hosted OFL woff2 in `public/assets/fonts/` (`LICENSES.md`), Workers static assets
  (`[assets]`, `run_worker_first = true`) served by `GET /assets/fonts/:file` on the app host
  only, so a themed page loads nothing from another site. No audit table: a change sets
  `theme_updated_at/by` and logs one `{"audit":"ward.theme.update|reset"}` line.
- **Independence disclaimer** (General Handbook 38.8.21.2). Every page shell (landing, `layout()`,
  portal, print, not-found) renders `siteFooter()` from `src/views/footer.ts`: "WardForward is an
  independent tool made by Church members. It is not an official product of, or sponsored by, The
  Church of Jesus Christ of Latter-day Saints." plus `Contact: <mailto>` when the `CONTACT_EMAIL`
  var is set (`""` hides it). `src/lib/mail.ts` appends the same text (and contact) to the html
  and text of every email. New page shells must render `siteFooter()` too. Never use the Church's
  official name as our branding, or its wordmark or symbol. Unknown paths and uncaught errors
  on both hosts get branded 404/500 pages (`installErrorPages`, `src/views/errorPages.ts`).

Key invariants: **ward = visibility boundary**, **individual = edit/ownership boundary**. Spaces are
opt-in shared audiences with **no automatic top-down visibility**. Public portals are `noindex` but
otherwise public; short links are inherently public (they exist to be shared). Every pasted link
is http(s)-only, normalized on write and guarded on render (`src/lib/urls.ts`).

## Repo contents

- `BLUEPRINT.md` — full product spec + phase plan.
- `SCHEMA.md` + `db/schema.sql` — D1 data model, audit trail, canonical visibility algorithm.
- `IMPLEMENTATION.md` — execution playbook (stack, rules, milestones, owner blockers).
- `HANDOFF.md` — historical original spec.
- `src/` (Hono Worker) + `wrangler.toml` + `db/` (schema + seeds; `db/seed-m44.sql` carries M44's
  six real zippa.run links).
- `google-portal/` — the Google-only portal (see below).

## Google-only portal (`google-portal/`)

A separate, Google-only build of the volunteer sign-ups and service requests for a ward that
stays on its own Google account (Apps Script bound to a "Service Sheet", Google Forms for
requests, hub sub-pages that call the script's web app). Phase 1 built & tested in Node
2026-11-24; nothing has been created in Google yet (Sam does every Google step in a browser
with `google-portal/SETUP-GUIDE.md`). Spec
`docs/superpowers/specs/2026-11-24-google-only-alternative-design.md`; plan
`docs/superpowers/plans/2026-11-24-google-portal-phase-1.md`, then 1.1
(`docs/superpowers/plans/2026-11-24-google-portal-1.1-bishopric.md`, spec §12 decision 14): every
Leaders row with **Bishopric** ticked (bishop, both counselors, Executive Secretary, Ward Clerk)
edits the Service Sheet and reads the confidential requests (Christmas, Other) with that kind's
Coordinators; `bishopricEmails()` decides, never the Calling text. Alert ("needs attention") emails go to
Settings `admin_alerts_to` when it holds only valid addresses, else Calling `Executive Secretary`, else Calling `Bishop` (`adminEmails`; decision 26, 2.5.2). Categories also carry **Notify** (who gets a kind's notice: blank = every reader, else `Bishop` / `Coordinators` / emails, always limited to readers; decision 15). The Christmas giving offers form (read by the bishopric and the Christmas gift coordinators; decision 16) has an **On Serve page** box (that row only) that shows an "Offer to give at Christmas" card on the Service Opportunities page (decision 17, 1.1.1).
**2.7 (decision 29; plan `docs/superpowers/plans/2026-11-29-google-portal-2.7-leader-forms.md`, spec `docs/superpowers/specs/2026-11-29-google-portal-leader-forms-design.md`):** there is no public Request Help page (`help.html`, the `help` action and Settings `help_short_link` are gone; `?page=help` is not found; Categories **On Help page** stays as a column but is unused). Every leader sends request forms from the leader page's **Forms** tab (`listForms`: every non-archived Request row with a form, short `forms.gle` link via `shortenFormUrl`, cached 6 h; Copy link, and a QR code drawn in the page by the vendored MIT encoder `pages/qr.js`, inlined into `leader.html` only, with Download PNG and Print). Meals are two plain forms, `meal-baby-request` and `meal-hardship-request`, each with its own sheet columns and opportunity category; the 2.6 `meal-request` row is archived once by the upgrade and its rows keep working. A form that exists is never copied, re-themed, emptied or replaced (Sam adds header pictures by hand); only its title and description are refreshed (until 2.9.1; since then not even those). From 2.1 the bishopric opens every request folder, Moving included; Notify also takes `Owners` (owning organizations' Org editor / Ward council leaders), and Moving is seeded `Owners, Coordinators` (decision 18). From 2.2 a request row's **Make opportunity** box (request sheet) makes a Draft opportunity in the kind's **Opportunity category** on the next hourly job (`makeDraftsFromRequests_`), with nothing from the request on any public field (decision 19). From 2.3 optional Settings theme_* rows put the ward's background, accent and Google Fonts on every page (`themeOf_` / `themeHead_`, checked, bad values ignored and reported by Check health), and form_template_url makes new request forms as Drive copies of a branded form (decision 20). From 2.3.1 Settings test_mail_only is test mode: only listed addresses get email, everyone else's goes to the first one with a "[TEST for …]" subject (the switch is in `sendMailNow_`, the only sender; decision 21). From 2.4 a Categories **Approvers** column and Settings `default_approvers` choose who gets approval emails and may approve (`approverEmailsFor`, Leaders-tab addresses only, else the old rule); the bishopric and approvers keep a **Pre-approve list** stored only as salted hashes (System Sheet `Preapproved`, Script Property `PREAPPROVE_SALT`); and the leader API gains `listVolunteers`, `decideVolunteer`, `preapprove*` and a `volunteerStatus` word on listPosts sign-ups (their `status` keeps the sign-up's own value) for the 2.5 leader UI (decision 24). From 2.5.3 every Settings key and row-1 header carries a cell note from `FIELD_NOTES` (00-config.js), rewritten by Set up and the upgrade (decision 27). From 2.6 meals (decision 28, spec `docs/superpowers/specs/2026-11-28-google-portal-meals-design.md`): the `meal-request` kind's one branching form (two prefilled Help tiles) files into a per-answer request sheet; Make opportunity makes a hidden, zero-date Draft in `meals-new-moms` / `meals-hardship` with public meal fields (decision 19 changes for meals only); Posts gain Show on Serve, Progress and Family emails, Categories gain Picture and Sign-up notices to, and every sign-up and cancellation emails the family and that address (first name only). From 2.5 every page wears the v4 Hymnal design (gp.css; Settings theme_background_url fills the top band via `--gp-band`), the leader page uses the Meadow layout (tabs along the bottom, full-screen form with Once / Pick days / Every week, Change per date, skip, day strip, ••• menus) and draws the 2.4 data (Volunteers for every leader, pre-approve list), Service Opportunities has audience filters, and shared helpers live in gp.js (`GP.icon`, `GP.chip`, `GP.signupKind`, `GP.sched`); UI only, no column or API change (decision 25).
**2.8 (decision 30; plan `docs/superpowers/plans/2026-11-29-google-portal-2.8-google-signin.md`, spec `docs/superpowers/specs/2026-11-29-google-portal-google-signin-design.md`):** leaders sign in with Google. A second, separate Apps Script project, the **sign-in project** (`google-portal/signin-script/`, built to the committed `dist/signin/Code.gs` + `appsscript.json`), runs *User accessing* / *Anyone with Google account* with only the `userinfo.email` scope and no Sheet, Drive, Gmail or Forms; it opens the leader page (Script Property `LEADER_PAGE_URL`) with a pass after `#` (b64url `email|exp|nonce` + HMAC-SHA256, 5 min). `leader.html` removes it from the address bar at once and POSTs `signin`; the main script checks it (`verifyPass_`, `safeEqual_` constant time, 60 s skew, nonce SHA-256 in Tokens Kind `signin` under the lock) and gives a Leaders-tab address an ordinary leader link (`issueLeaderToken_`). `SIGNIN_SECRET` lives only in both projects' Script Properties (Set up makes it; Service Portal > Show sign-in secret shows it) and, with the pass and nonce, never reaches Log, Outbox, Counters, cache, email or an answer. Settings `signin_url` adds the Sign in with Google button (`signinInfo`, relink answers) and a line in leader-link emails; emailed links stay the backup. SETUP-GUIDE section 12 makes the sign-in project. From 2.8.1 a leader keeps up to `LIMITS.leaderTokensPerLeader` (5) live leader links (a 6th ends the oldest; Sign out everywhere ends all). From 2.8.2 `leader.html` remembers its link per device in `localStorage` (`gp_leader_k_` + a hash of the web app address, every access in try/catch; blocked storage keeps `#k` in the address bar), drops `#k` once it is kept, swaps an emailed link for the device's own (`deviceLink {k}`, so one email opened on two devices gives two links), ends a device's older link when a new one works there, shows **Signed in as** on the main tabs, and has **Sign out on this device** (`signOutDevice {k}` ends exactly that link).
**2.9 (decision 31; plan `docs/superpowers/plans/2026-11-29-google-portal-2.9-hub-card-christmas.md`, spec `docs/superpowers/specs/2026-11-29-google-portal-hub-card-christmas-design.md`):** `pages/hub-sections.html` uses the hub page's own card markup (`.columns` / `.column-heading` / `.card` / `.main-link` / `.qr-btn` / `.tiny-url`, outline hand-and-heart icon, "Ways to serve in <ward>"); its own CSS is scoped under `.gp-svc` (a test rejects any other selector), and the heading is as wide as the hub's columns (one column, both in season). When the `christmas-giving` row has a form and is not Archived, `renderHubSections_` adds a hidden, festive **Offer to give at Christmas** card (the form's short link via `formPublicUrl_`, its own Show QR Code) that a small inline script shows by the visitor's own date between Settings `christmas_card_from` and `christmas_card_to` (month-day, inclusive, defaults 11-15 / 12-25, may cross New Year; `christmasWindow_`; both empty = no card; bad values use the defaults and Check health says so). On Serve page still decides only the Serve page's card. Make hub files stores the card's form id and dates in Script Property `HUB_XMAS`; Check health says PROBLEM when they no longer match (`hubXmasLine_`). GP_VERSION `phase-2.9` adds the two Settings rows (plain-text cells) and their FIELD_NOTES.
**2.9.1 (decision 32; plan `docs/superpowers/plans/2026-11-29-google-portal-2.9.1-keep-every-answer.md`, spec `docs/superpowers/specs/2026-11-29-google-portal-keep-every-answer-design.md`):** `gpOnRequestSubmit` keeps every answer: the portal's own questions (the first of each title that kind's form asks: `requestFormTitles_`, the one list that also builds the form, plus the meals map on meals kinds) fill their columns as before; an untitled answered question is kept as `Form: (untitled question N)`; any other question gets a column of its own at the end of the request sheet, named for its title (at most 100 characters; `Form: <title>`, then ` 2`, ` 3`, when the name is a portal column (`isReservedRequestColumn_`), already in the sheet in any case, or starts like a formula). The header note's first line `Form question: <title>` (plus `(question N with this title)`, counted in form order) is how an answer finds its column again, so a renamed header keeps its answers (unless renamed to a portal name, which is then skipped), and `rotateRequestFile_` carries the notes (`carryExtraColumns_`). `withLock_` flushes the sheets before releasing the lock. Values are text (lists joined, grids by row, uploads as Drive links), clipped at 1,000, through `sanitizeCell`; the row is written before the response is deleted; notices, readers, the purge and Make opportunity are unchanged (an added column can never take a name the drafts read). Set up no longer changes an existing form at all, title and description included (`refreshRequestForm_` is gone); new forms are titled with the Categories Name only. `ensureTab_` widens a sheet past its last column (`ensureColumns_`) and writes headers as plain text. GP_VERSION unchanged.
**2.9.2 (decision 33; plan `docs/superpowers/plans/2026-11-30-google-portal-2.9.2-busy-buttons.md`, spec `docs/superpowers/specs/2026-11-30-google-portal-busy-buttons-design.md`):** every button or control that waits on the script shows it is working. `GP.busy(control, label)` / `GP.busyCall(control, label, fn)` / `GP.isBusy` in gp.js: disabled, spinner (`.gp-spin`; still and dotted under reduced motion), working label, `aria-busy`, one polite live region, " still working…" after 8 s (`GP.BUSY_SLOW_MS`; never touches the request); `done()` restores the control exactly and is safe twice or on a replaced control. Every click/submit/change-started call on leader, post, confirm and me runs inside `GP.busyCall` (a second press or Enter sends nothing; the other save or decision buttons in the same group are held; a ••• menu option's wait shows as a spinner alone on the •••); `test/busy-buttons.test.mjs` scans the page scripts (`test/busy-scan.mjs`) and fails on an unwrapped call not on its explained load/background list. Also Settings `theme_background_position` (`top` / `center` / `bottom` / a percent 0–100%, `themeBandPosition_`; bad values ignored and named by Check health) sets `body::before { background-position: center <value> }` in the theme block when a picture is set, on exec and hub pages; it is the one sheet change, so GP_VERSION is `phase-2.9.2` and the upgrade adds the row as plain text (`TEXT_SETTINGS`). Otherwise pages only.
**2.10 (decision 34; plan `docs/superpowers/plans/2026-11-30-google-portal-2.10-speed.md`, spec `docs/superpowers/specs/2026-11-30-google-portal-speed-design.md`):** faster answers. Per execution: `tabOf_` remembers one `table_` per spreadsheet id + tab (one read of its rows, fresh row objects each `rows()`, dropped by a write through it, by `ensureTab_` header changes, and whenever the top-level script lock is taken, so nothing read before the lock is acted on under it); Script Properties through `prop_` / `setProp_` / `deleteProp_` (one `getProperties`, also dropped at the lock); `mailQuota_` asked once. Log lines buffer (`logBegin_` / `logFlush_` in `dispatch_`, `runJob_`, `gpOnRequestSubmit`, `gpOnRequestEdit`; menus still write at once) and go out with one append; a line logged while the lock is held is written before the lock is let go, and `loggedEver_` / `loggedToday_` read the buffer. `table_.update` writes one `setValues` per run of adjacent changed columns (never an unchanged cell). Notices to leaders, approvers, coordinators and the family (`tplWaitingNotice_`, `tplFullyFilled_`, `tplCancelNotice_`, `tplFamilyNotice_`) are `mailMsg_(…, queue)` and go to the Outbox (one `appendMany` per call in `sendAll_`) for the ten-minute job; the email the person at the page waits for stays immediate. `03b-cache.js` (build.mjs takes `NNx-` names): Settings, Leaders and Categories rows (`cachedRows_`, `categories_()`, `categoryById_`, `leaders_()`, `settings_()`) and token look-ups by SHA-256 hash (`tokenLookup_`) in CacheService for 120 s under generation stamps (`gp_gen_<group>`: service, system, Settings, Leaders, Categories, Tokens, posts); every table write bumps its tab's stamp at once and again after the flush, just before the lock is released (so a revoked link fails on the very next call); `gpOnSheetChange` (installable onChange on both spreadsheets) bumps a spreadsheet's stamps on a hand edit; menus, Set up, Sync sharing and the upgrade bump all; raw tokens, passes, nonces, `SIGNIN_SECRET` and `PREAPPROVE_SALT` are never cached. The public `post` answer is cached 60 s (cleared by any Posts / Slots / Sign-ups write and `clearServeCache_`). New leader action `boot` (whoami + listPosts' posts + waiting count + `who`, one leader check); `leader.html` opens with it (falls back to whoami on Not found), keeps a device list in `localStorage` (`gp_leader_list_` + portal key: id, title, status, category, dates, counts only; shown marked Updating… on the device's own link; cleared by Sign out on this device, any relink, replaced for another `who`), opens posts from the list it holds, refreshes behind the screen after actions, and skips the link check within 60 s of a call that worked; `post.html` shows the thanks as soon as `signup` answers. Sam's additions: `gpOnRequestEdit` (installable onEdit per request sheet whose kind has an Opportunity category) runs `makeDraftsFromRequests_({sheetId, rows})` at once (hourly stays the backstop; rotation moves the trigger); Install triggers makes 2 `gpOnSheetChange` + those edit triggers within Google's 20 (Check health counts both and the total); the Show on Serve toggle shows Sam's two lines (and the Posts column note says the same); a new post's When starts on Pick days; meals drafts leave Public note blank; Settings `theme_background_fade` (0–90%, `themeBandFade_`, plain text; a `rgba(238, 240, 237, f)` veil over the band picture, 0/blank byte-identical; bad values ignored and named by Check health); a quiet **Leader sign-in** link at the foot of the hub snippet (inside `.gp-svc`) and serve.html. GP_VERSION `phase-2.10`. `test/sheets-call-counts.test.mjs` guards the main actions' fake Sheets calls (measured 2.10 + 10%). Review round 1: the second stamp bump is before `releaseLock`; `sendAll_` sends a call's queued emails at once when the Outbox append fails (`sendQueuedNow_`, Log `outbox unavailable`); `requestLeaderLink_` counts and logs under the lock; jobs write the Log after each part and the buffer never holds more than `LOG_BATCH_MAX` (20); test mode (`liveTestMailOnly_`) reads test_mail_only from the Settings tab once per execution, never from the cache; `who` is salted with the System Sheet id; Install triggers makes triggers in priority order (timed, change, forms with non-Archived kinds first, edit) within 20, never fails half-way on Google's refusal, and the alert and Check health name what was left out.
**2.10.1 (decision 35; plan `docs/superpowers/plans/2026-12-01-google-portal-2.10.1-volunteers-tab.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-volunteers-tab-design.md`):** a tidier Volunteers tab on the leader page. No Sort control (rows keep the answer's order: `VOLUNTEER_LIST_ORDER`, then name); the status chips wrap. One line per volunteer, a `button.gp-vhead` (`aria-expanded`, `aria-controls`) with name (shrinks and wraps, never an ellipsis), mark and, for approvers, the email (ellipsis on a narrow screen; the whole address is an "Email:" line in the opened row); it opens a `div.gp-vpanel` (one at a time, built once so a waiting action keeps its busy button; remembered by vid only while shown) with Upcoming, Past (10, then a local Show all), "No sign-ups you can see." when both are empty, first sign-up, who decided, children and the actions (`act()` / `GP.busyCall`, unchanged). `listVolunteers` items gain `upcoming` / `past` (`volunteerSignupLists_`: `{title, date, start, role, status, child}`, active sign-ups only, never on a Cancelled post or a missing post/slot, filtered by listPosts' rule `canSeePost || canEditPost` decided once per post; past sent whole) for every leader, built from rows already read: `listVolunteers` is in the Sheets-call guard at its 8e4270e count (20) and must not grow. An answer without the lists (older script, 2.3.3 list) still opens with its count, details and actions. The tab's CSS is in `leader.html`'s own `<style id="gp-leader-css">`. Sam's addition: Categories pictures are 1600 × 400 like Google Forms headers (`.gp-pic-top` `aspect-ratio: 4 / 1`, the one gp.css change, so every page inlining gp.css changes on the hub; the square `.gp-pic-thumb` is cut from the centre), with the size in the Picture FIELD_NOTES (Set up rewrites it), SETTINGS-MANUAL and SETUP-GUIDE (whose "If you already run 2.10" box says to run Set up once and remake old pictures). GP_VERSION unchanged.
**2.10.2 (decision 36; plan `docs/superpowers/plans/2026-12-01-google-portal-2.10.2-thumb.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-thumb-from-drawing-design.md`):** the square category thumbnail is cut 20% across (`.gp-pic-thumb img { object-position: 20% center }`, the one gp.css change), where the ward's artist draws; Picture FIELD_NOTES, SETTINGS-MANUAL and SETUP-GUIDE (new "If you already run 2.10.1" box) say to put the drawing on the left and words on the right. Sam's addition: Settings `theme_icon_url` (plain text, checked like `theme_background_url` by `isThemeImageUrl_`; bad values ignored and named by Check health) puts `<link rel="icon">` and `<link rel="apple-touch-icon">` (HTML-escaped, `iconHead_`) in every page shell, hub copies and exec pages alike (blank: byte-identical), and `doGet` also calls `setFaviconUrl` (in try/catch) since exec pages run in Google's frame; `hub-sections.html` gets nothing. Sam's second addition: the Allergies meal row (`.gp-meal-row.gp-allergy`) is `#f2d884` with a `#c9a74a` border and a `#8a3a20` label (5.52:1; the value stays `--gp-ink`, 8.24:1), that block only (`--gp-warn-bg` unchanged; a pages test computes the contrast from gp.css). GP_VERSION `phase-2.10.2` (the upgrade adds the row and rewrites the Picture note).
**2.10.3 (decision 37; plan `docs/superpowers/plans/2026-12-01-google-portal-2.10.3-greeting.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-greeting-first-design.md`):** `post.html` shows the Public note (the greeting) right after the organization / audiences line, before the meal block; "Favourite foods" is "Favorite foods". Pages only; GP_VERSION unchanged.
**2.11 (decision 38; plan `docs/superpowers/plans/2026-12-01-google-portal-2.11-discord.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-discord-design.md`):** Discord copy and auto-post. Leader action `shareText {k, postId}` (`canEditPost`, Draft and hidden posts too; `06b-share.js`: `shareText_`, `datesLine_` one date / run / "6 dates, Dec 9 – Jan 3", `discordEscape_` backslash-escapes markdown outside http(s) links and breaks `@everyone` / `@here`, `publicPostUrl_`) answers `{discord, email}`: title, Public note (blank: the category Name), the dates from today on (none: no When line) and the public link, with "Tap / Open the link to see open spots." and never a spots count, private, family or meal field; the leader page's ••• has **Copy for Discord** / **Copy for email** for editors (`GP.busyCall`; `GP.copyText(text, button, onResult)` reports a refused clipboard, which shows a read-only box) and then **Did you post it?** (Yes = `setProgress` `discord` / `ward_email`). Auto-post: a category posts only when Settings `discord` is on, its **Discord** box is ticked, it is not Archived and a webhook is saved (`discordReady_`). Webhooks live only in Script Properties `DISCORD_HOOK_<category id>` (channel name `DISCORD_NAME_<id>`, last error `DISCORD_ERR_<id>` = code and time), set by **Service Portal > Discord: set a category's channel…** (`normDiscordHook_`: https, four Discord hosts, query and trailing slash dropped; empty removes; a channel name that is a webhook address is refused and asked again, and `discordNameOk_` keeps `setDiscordHook_` from storing one; posts the test message; reminds to tick the box and turn the switch on at once) and shown by **Discord: list channels** (never the address). `13b-discord.js`: every request goes through `discordCall_` (reads only `id` and `retry_after`, forces `allowed_mentions {parse: []}`, rethrows fetch errors scrubbed; `get` and a 404 on a `patch` never touch `DISCORD_ERR_`), and `scrubDiscord_` cleans `runParts_` / `runJob_` errors and (patterns only) every Log line. The 10-minute job's `discord` part (after `counts`; nothing, not even a Sheet read, while no hook is saved) plans from one read of Posts and Slots (`discordPlan_`): POST once for an Open, shown post with a date today or later (claimed under the lock first, state `posting`, so overlapping runs never post twice; a claim older than 30 min is free), PATCH a live message only when its fingerprint changes (`discordEmbed_`: title linked to the public page, note, dates from today, `spotsLine_` where blank or 0 Needed is full, Picture when `isThemeImageUrl_`), through the stored category's hook; checked in order cancelled, ended, withdrawn (Sam, review 1 D2: Show on Serve off or back to Draft: one "No longer available: <title>" edit with no url), each then never edited or reposted; review 1 D1 (Sam): an unposted Open, shown post with a date ahead whose category has a hook but is not ready is marked `skipped` under the lock (no call, outside the cap) and never posted, so unticking the box before publishing keeps it off Discord; a stored category with no hook logs `discord no channel` at most once a day (`DISCORD_NOCH_<cat>`); at most `DISCORD_LIMITS.callsPerRun` (20) calls, a 429 waits `retry_after` once when ≤ 2 s else stops the run, 404 on an edit is `gone`. State is the script-only Posts column **Discord message** (JSON `{cat, id, fp, state}`, state `live` / `cancelled` / `ended` / `withdrawn` / `gone` / `skipped` / `posting`), written under `withLock_` right after each call; the first POST ticks Progress `discord` by "Discord auto-post". listPosts / getPost carry `discord {will, posted, channel}` for editors (posted only while `live`; present with will false whenever the cell is set, so the page never promises a post) and whoami's categories a ready category's channel name, for Sam's line by Show on Serve and in the form (§4c). Check health: the switch, each ticked category's channel (one GET), the last error and missing authorization. `test/discord-secret-scan.test.mjs` scans every sheet, Log, Outbox, email, cache entry, alert, prompt and answer for the invented token. GP_VERSION `phase-2.11` (the upgrade adds the column as plain text and refreshes the old `discord` Help).
**2.11.1 (decision 39; plan `docs/superpowers/plans/2026-12-01-google-portal-2.11.1-banner-breadcrumb.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-leader-banner-design.md`):** Settings `leader_banner_url` (plain text, `TEXT_SETTINGS`, checked by `isThemeImageUrl_` in `themeOf_`, a bad value ignored and named by Check health) draws a 4:1 `<img class="gp-leader-banner">` (`bannerHtml_`; not `.gp-banner`, which gp.css already uses for the leader page's waiting button) at the top of the leader page only, exec and hub copy alike, directly in `<main>` before the header (so it stays when the signed-in page hides `#gp-head`), `alt` "<ward> leaders" (blank ward: "Leaders"), rounded like `.gp-pic-top`, not printed. A safe `hub_url` (`crumbsOf_`: trimmed, `isSafeHubLink_`; serve link `<hub_url without trailing slashes>/serve.html`) draws `<nav class="gp-crumbs" aria-label="Breadcrumb">` (`crumbsHtml_`) before the header (and before the banner) on serve, post, me, confirm and leader: "<ward> links" (blank ward: "Home") › Service Opportunities / My sign-ups / Leaders, post "… › Service Opportunities (link) › <title>", confirm the first part only; separators `aria-hidden`, the last part `aria-current="page"`, one line with an ellipsis; post's last part (`#gp-crumb-here`) follows `#gp-title` by `textContent` through a small inline MutationObserver script after `</header>`; an unsafe `hub_url` shows none and Check health says PROBLEM once. Both are inserted by `renderPage_` after `fillTemplate_` (`insertBeforeHeader_`, replace functions) with their own `<style id="gp-crumbs-css">` / `<style id="gp-leader-banner-css">` only when set, so blank settings keep every page byte-identical; no template, gp.css or gp.js change; `hub-sections.html` unchanged. GP_VERSION `phase-2.11.1` (the upgrade adds the row as plain text with its FIELD_NOTES). `test/leader-dom.mjs` `openLeader` takes `opts.html` (a rendered page) and records the ids the page looks up.
**2.12 (decision 40; plan `docs/superpowers/plans/2026-12-01-google-portal-2.12-help.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-help-design.md`):** Help inside the leader page, built from the guides. `google-portal/help-md.mjs` (no dependency: `slugify`, `mdToHelpHtml`, `buildHelpHtml`, `HELP_GUIDES`) escapes every character of `LEADER-GUIDE.md` and `SETTINGS-MANUAL.md` (`& < > " '` and the braces, so no `{{…}}` is ever filled) and adds only its own markup: `##` / `###` as collapsible `section.gp-hs` with `button.gp-hs-btn` (`aria-expanded`, `aria-controls`) and hidden `div.gp-hs-body`, ids `lg-…` / `sm-…` from the heading (`-2` on a repeat), paragraphs, lists, pipe tables in a scrolling `div.gp-h-table`, bold / italic / code, and https links only (`target="_blank" rel="noopener noreferrer"`); the `#` title line and `---` are dropped. `build.mjs` replaces the leader page's `<!-- GP:HELP -->` (inside `<div id="gp-help-src" hidden>`) with both guides, so a guide change makes `dist/` stale (`gp:build:check`). LEADER-GUIDE.md has `##` groups (Signing in, The leader page, Opportunities, Volunteers and approval, Requests and forms, Meals, Christmas, Sheets and settings) and a `###` per former bold lead-in. `leader.html` (its own `<style id="gp-help-css">`; gp.css, gp.js and the other pages unchanged): a Help button (`[data-help-btn]`, inline "?" SVG) in every app bar and in `#gp-head`; one overlay `div#gp-help` (`role="dialog"`, `aria-modal`) appended to `<body>` on first open (a redraw of `#gp-main` never touches it; the page behind is `inert`; Escape / Close Help give focus back to the opener, else the current screen's Help button; Tab stays inside); the source is taken out of the page the first time (no id twice) and cloned per viewer: signed out only `lg-getting-in` and its group, opened; a leader the Leader Guide; `me.access.isBishopric` also the Settings manual (left out, not hidden, so a search can't find it). Search (`#gp-help-q`, case and accents folded) shows matching sections opened with their groups, hides the contents, says `No help matches “…”.` by `textContent`; empty restores the contents and each section's open state. `HELP_ANCHORS` (signin, showOnServe, discord, approvers, preapprove, forms, progress) back the small `.gp-helplink` "?" buttons beside the Show on Serve switch and form box, the Discord line, Progress (beside the summary, outside the details), Waiting's first line, the Pre-approve heading and the Forms hint; a test fails if an anchor is missing from the built page. Settings `leader_guide_url` / `settings_manual_url` (plain text, `TEXT_SETTINGS`, FIELD_NOTES; `isHelpPdfUrl_`, as `isThemeImageUrl_`; `themeOf_` `helpLeaderPdf` / `helpSettingsPdf`, a bad value ignored and named by Check health) fill `#gp-help-pdfs` `data-leader` / `data-settings` (HTML-escaped by `fillTemplate_`) for Help's *Print or download* line (the Settings manual PDF for the bishopric only). Help makes no server calls (busy-buttons scan and Sheets-call guard unchanged). `renderPage_` drops the preview-image line with a line-anchored regex (same result; the old one was quadratic on the bigger page). GP_VERSION `phase-2.12` (the upgrade adds the two rows). `test/leader-dom.mjs` gains `parseHtml` / `elementOf`, parents, `cloneNode`, `isConnected`, `document.body` and opt-in focus tracking (`opts.focus`).
**2.12.1 (decision 41; plan `docs/superpowers/plans/2026-12-01-google-portal-2.12.1-lasting-links.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-lasting-leader-links-design.md`):** saved leader pages keep working. Sliding life: every working leader call (`leaderFromLink_`) renews its link when the stored Expires is a real date-time less than 89 days away (`leaderLinkDue_`, so at most once a day): `renewLeaderToken_` finds the Tokens row again by hash under the lock and, only while it is still a live leader row, sets Expires to now + `LEADER_LINK_DAYS` (90, `leaderLinkExpiry_`); a row signed out meanwhile is never re-created or written; under the lock it also checks the row is still due (two calls at once write once) and caches the Subject read there; the lock is waited for only `RENEW_LOCK_WAIT_MS` (1 s, `withLock_(fn, waitMs)`; every other caller keeps `LOCK_WAIT_MS`), and a busy lock only skips it (noted in the execution log, since a Log line would wait for the lock; other errors log `leader link renew skipped`, no token material). The stamps are read under that lock so `tokenCachePut_` (03b-cache.js, key `tokenCacheKey_`: hash + System + Tokens stamps) puts the new expiry under exactly the lock's own bumps: the next call reads no Tokens rows, and a later revoke still fails on the very next call. A blank or hand-typed Expires never renews. `LIMITS.leaderTokensPerLeader` 5 → 10; `leaderTokensToDrop_` ends the least recently used (earliest Expires, then Created, then row order). `deviceLink` gives the new token now + 90 days (opening the page is a use; no longer the email's expiry). The leader-link email says it keeps working as long as it is used at least once every 90 days. `test/sheets-call-counts.test.mjs` states the one allowed growth: a renewing call costs the fresh-link count + 1 Tokens read under the lock (the table: 2 getValues, 3 meta) + 1 write (1 setValues, 1 format) + 1 lock take, all on the System Sheet; existing counts unchanged. Wording: `TEXT.leaderRelink` is `This leader link no longer works. Sign in again to keep going.`; a dead kept link on the leader page says `This device was signed out. Sign in again to keep going.` above Sign in with Google and the email box (`deadStart`, `SIGNED_OUT_TEXT`). Google runs the sign-in web app as the browser's first account and ignores the account chooser, so nothing offers "Use a different account": the sign-in project drops `chooserUrl_` / `isSigninUrl_` / `SIGNIN_URL` and shows a `Wrong account?` note (`WRONG_ACCOUNT_HEADING` / `WRONG_ACCOUNT`, word for word `TEXT.wrongAccountHeading` / `TEXT.wrongAccount`, test-checked); a refused sign-in for an address not on the Leaders tab says `Google signed you in as <email>, which isn't on the ward leader list.` with `wrongAccount: true` (the address only in that answer; Log keeps `addrTag_`), and `leader.html` shows the same note after it (`showSigninRefused`); signed-out Help keeps Getting in, Wrong account? and Signed out on this device (`HELP_SIGNED_OUT`); the main script still sends `chooserUrl`, which the page ignores. Settings `sheet_viewers` (plain text, `TEXT_SETTINGS`, FIELD_NOTES, after `settings_manual_url`; `sheetViewers_` in 12-setup.js): Sync sharing keeps each valid address as a reader of the Service Sheet only (never the System Sheet, request folders or portal folder) and never removes it; a leader's own role wins (a bishopric editor stays writer), the owner is never touched; bad entries are named once (`sheet_viewers: skipped, not email addresses: …`) in the summary and Check health; the note and SETTINGS-MANUAL warn that a viewer reads every tab (volunteers' names and addresses, Leaders, Settings); blank keeps the old summary byte for byte. Viewers are not leaders (`leaders_()` never reads the row). SETUP-GUIDE's "If you already run 2.12" box: both Code.gs files, New version on both, Set up once, Make hub files, and a leader's Leaders-tab Email must be their Google account's main address (an alias won't match). GP_VERSION `phase-2.12.1`.
**2.12.2 (bug fix to decision 34; plan `docs/superpowers/plans/2026-12-01-google-portal-2.12.2-instant-draft-fix.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-instant-draft-fix-design.md`):** `serviceSs_` (03-store.js) uses the active spreadsheet only when its id is Script Property `SERVICE_ID` (or `SERVICE_ID` is not set yet: the first Set up), else `openById(SERVICE_ID)`, since inside a trigger bound to another spreadsheet (a request sheet's `gpOnRequestEdit`, the System Sheet's `gpOnSheetChange`) the active spreadsheet is that one: `gpOnRequestEdit` now makes the Draft at once instead of logging `Tab "Posts" is missing`. Menus (`menuStart_`'s owner check, `gpMenuSetUp`) still read the active spreadsheet, as they run only from the Service Sheet. `test/trigger-active-sheet.test.mjs` (fakes `setActive`); Sheets-call guard unchanged (openById isn't counted; pages and jobs never take the new branch). GP_VERSION unchanged.
**2.12.3 (bug fix to decision 25's Meadow layout; plan `docs/superpowers/plans/2026-12-01-google-portal-2.12.3-tabbar.md`, spec `docs/superpowers/specs/2026-12-01-google-portal-tabbar-fix-design.md`):** the leader page's footer disclaimer painted over the fixed bottom tab bar, because the bar is inside `main.gp-wrap` (a stacking context, `position: relative; z-index: 1`) and `#gp-footer` is main's next sibling with the same `z-index: 1`; `leader.html`'s own `<style id="gp-leader-css">` now sets `.gp-app ~ .gp-footer { z-index: 0; margin-bottom: calc(96px + env(safe-area-inset-bottom)); }`, so the bar paints over it and it scrolls clear of the bar and the phone's safe area (gp.css unchanged; the band, Help overlay and save bar are unaffected). Sam's addition: the tabs are now Opportunities, New, Short soon, Volunteers, Waiting, Forms (DOM order, so Tab order follows; Waiting still only for approvers, Short soon for ward council, same relative order with fewer; `gp-tabs-6` unchanged); LEADER-GUIDE (and so Help) and SETUP-GUIDE's checklist list the new order. `test/leader-tabbar.test.mjs`. Pages only; GP_VERSION unchanged.
**2.12.4 (bug fix to decision 34's Pick days default; plan `docs/superpowers/plans/2026-12-02-google-portal-2.12.4-pick-days-first.md`, spec `docs/superpowers/specs/2026-12-02-google-portal-pick-days-first-design.md`):** `toForm` (`leader.html`) opens an existing post's When on Once only when it has exactly one date (`dates.length === 1 ? 'once' : 'days'`), so Make opportunity's zero-date meals drafts (and any draft with no dates) open on Pick days like a new post (`blankForm`, unchanged); a non-meal draft from a request carries one date (a week out, or its Moving date) and still opens on Once. The How often control (`div.gp-segc` radiogroup) is Pick days, Once, Every week in DOM order (no keyboard handler of its own, so Tab follows it); labels unchanged. LEADER-GUIDE (and so Help) lists the new order and says a draft with no dates opens on Pick days; SETUP-GUIDE's "If you already run 2.12.3" box (paste, New version, Make hub files). `test/leader-pick-days-first.test.mjs`; `leader-meals`' Add dates test now expects focus on `how-days`. Pages only; GP_VERSION unchanged.
Phase 2 (confirm-your-address and first-time approval with records, waiting counts,
over-limit with withdraw, 48 h nudges, lapses, My sign-ups `me.html`, children, category
coordinators and fill warnings, Needs help soon, daily health email) built & tested in Node
2026-11-24 on top of 1.1.1 (plan `docs/superpowers/plans/2026-11-24-google-portal-phase-2.md`;
SETUP-GUIDE section 11 upgrades a phase 1, 1.1 or 1.1.1 install).
- Every public sign-up answers the same sentence (`TEXT.signupThanks`); what happened goes
  only by email. Private details reach only Confirmed sign-ups of Approved volunteers or
  Leaders-tab addresses (confirmation, reminder, My sign-ups). Approval is by the first post's
  organization's leaders or the bishopric (`canApprove`, the Bishopric tick). Coordinators of
  opportunity categories come from the Categories tab's Coordinators column: they own their
  categories' posts and don't approve. Notify applies only to request kinds.
- Source: `google-portal/apps-script/NN-*.js` + `pages/` (and `signin-script/` for the 2.8
  sign-in project). `npm run gp:build` writes the paste-ready `google-portal/dist/Code.gs` +
  `appsscript.json` and `dist/signin/Code.gs` + `appsscript.json`, which are **generated and
  committed** (never hand-edited); `npm run gp:build:check` (and the gp tests) fail when `dist/`
  is stale. `npm run gp:test` runs its Vitest suite in Node (`google-portal/vitest.config.mjs`,
  in-memory Google fakes, no network); `npm test` runs it after the Workers suite, and
  `vitest.config.ts` excludes `google-portal/**`.
- Independent of `src/`: it shares no code with the Worker and touches no D1 data.

## Build order (see BLUEPRINT.md §14 for detail)

- **Phase 0** — M44 public portal (auto SVG QR, poster print). Its `go4.cc` shortener was
  retired in 2026-10 for pasted zippa.run links.
- **Phase 1** — Google auth, tenancy, spaces, onboarding + email invites.
- **Phase 2** — solutions catalog + implementation tracker.
- **Phase 3** — full portal builder (rich-text, tasks, per-portal share links).
- **Phase 4** — onboard other wards + polish. (Shortener abuse controls are zippa.run's job and
  already built there.)

## Deploy / develop

Cloudflare Wrangler (Wrangler ≥ 3.60.0 uses space-separated subcommands; the colon form is
deprecated). Prefix with `npx ` if not installed globally. The lockfile pins **wrangler 4.157.0**
(miniflare 5.20261103.0-beta), pulled in with the test harness in 2026-11.

- Local: `npm run db:init:local` → `npm run db:seed:local` → `npm run db:seed:solutions:local` →
  `npm run db:seed:start-here:local` → `npm run dev` (portal at `http://localhost:8787/p/m44`;
  `/auth/dev-login?email=…` needs `.dev.vars`). `wrangler.toml` is the **production** config, so
  `.dev.vars` must override it: `APP_URL=http://localhost:8787` and the Turnstile test keys
  `TURNSTILE_SITE_KEY=1x00000000000000000000AA` / `TURNSTILE_SECRET_KEY=1x0000…AA` (copy the
  lines from `.dev.vars.example`; the real site key fails on localhost). With the Custom Domain
  routes, `wrangler dev` would rewrite every host to `wardforward.com`; `[dev] host = "localhost"`
  keeps it on the app surface, so the landing is checked by the tests, not locally. `db/schema.sql` has no `IF NOT EXISTS`, so to
  reset, delete `.wrangler/state` first — or point at a scratch DB with `--persist-to <dir>` on
  both `d1 execute` and `dev`.
  An existing local DB made before 2026-11-22 needs
  `npx wrangler d1 execute wardforward-db --local --file=./db/upgrade-2026-11-22-service.sql`
  (service categories, requests, invitations, portal sections; run once), and one made before
  2026-11-23 needs `.../db/upgrade-2026-11-23-start-here.sql` (`solutions.setup_step`; run
  once), or delete `.wrangler/state` to reset.
- Start here steps (spec `docs/superpowers/specs/2026-11-23-execsec-start-here-design.md`): the
  14 Executive Secretary steps are Markdown in `content/start-here/NN-<slug>.md`;
  `npm run seed:start-here` regenerates `db/seed-start-here.sql` (committed, idempotent:
  re-running refreshes text and `setup_step`), and `npm run seed:start-here:check` fails when it
  is out of date. Never edit the generated SQL by hand. The page is `/w/:wardId/start`
  (`src/lib/startHere.ts`, `src/views/startHere.ts`); operators change a step's order with the
  solution form's Setup step field. Template files live in `templates/` (the one editable copy);
  `*.gs` is bundled as text by the `wrangler.toml` `rules` entry and served without sign-in, e.g.
  `GET /templates/interview-router.gs` (step 6's template; calendar IDs are `PASTE_…`
  placeholders and tags are callings, never M44 data). A solution's template link may be a
  `/templates/<file>` path (`templateHref`, `src/lib/urls.ts`); everything else stays http(s).
- `npm run typecheck` — `tsc --noEmit`.
- `npm test` — Vitest inside the Workers runtime (`@cloudflare/vitest-plugin`); applies
  `db/schema.sql` to a test D1, intercepts every outbound fetch and fakes the `EMAIL` binding. Run `npm test && npm run
  typecheck` before committing. Rules that keep it green on a busy machine (2026-11-22 flake fix):
  work a route hands to `waitUntil` is awaited with `settle()` (`test/helpers.ts`), never polled,
  and setup settles after every test; a test that runs on the real clock uses `futureDate()` or
  passes `now`, never a fixed calendar date. Permission checks decide from one per-request
  snapshot (`loadAccess`, `src/lib/serviceAccess.ts`; 2026-11-23), so a leader page runs ~10–30
  D1 statements however many categories or posts the ward has (My service opportunities alone
  grows by ~7 statements per post, by design: it reads each post in full);
  `test/accessQueryCount.test.ts` fails if a page's count grows again, so a new loop over
  categories or posts passes one snapshot to every check. Aim for new tests to take under ~0.5 s
  with their file run alone; several existing ones take more. The 2,000-invitation volume test
  has its own measured timeout. A test's time tracks the D1 statements it runs and grows up to
  ~25× when the machine is busy (2026-12-01: every flake was a timeout of a 240–400-statement
  test), so `vitest.config.ts` sets a measured 20 s `testTimeout` (never raise one test's
  instead) and fixtures stay lean: a test that only needs another ward uses `makeWard`, not a
  second full `fixture()` (86 statements).
- `npm run test:equiv` — the access equivalence harness (`test/accessEquivalence*.test.ts`, left
  out of `npm test`; ~20 s): the snapshot must decide exactly as the old per-query rules, frozen
  in `test/reference/`. Run it whenever `serviceAccess.ts` or `volAccess.ts` change in a
  refactor. A DELIBERATE permission-rule change retires the harness instead: delete
  `test/reference/*`, the `test/accessEquivalence*` files, `vitest.equiv.config.ts` and
  `test:equiv` in that same commit; never edit the reference.
- Cron locally: `npx wrangler dev --test-scheduled`, then
  `curl "http://localhost:8787/__scheduled?cron=0+*+*+*+*"` (hourly: reminders, nudges, lapses,
  fill warnings, request purges) or `cron=*+*+*+*+*` (every minute: the invitation pump).
- `wrangler deploy` — deploy. **Production commands are Sam's**: the first deploy, in order, is
  `docs/deploy-runbook-2026-12.md` (D1 + R2 create, remote schema + three seeds, seven secrets,
  deploy, checks, `db/ops/2026-12-m44-owner.sql`, publish the OAuth app, rollback / D1 backups).
  Build sessions never run `--remote`, `deploy` or `secret put`.
- `wrangler d1 execute wardforward-db --remote --file=<sql>` — run schema/seeds against prod D1.
  One-off production SQL lives in `db/ops/` (never a seed).
- `wrangler email sending enable send.wardforward.com` — onboard the sending domain (owner, once).

## Anti-abuse posture

Ward creation is gated by a **request → operator approves** step (gatekeep spam; do NOT try to verify
callings). Duplicate wards prevented by matching **unit number**. Link abuse is handled on the
zippa.run side (join requests the operator approves, creators bound to a ward prefix, Web Risk
destination scanning).

## Related project — M44 Link in Bio (the pattern WardForward generalizes)

`F:\!SLRFam\AI\Claude-Apps\M44 Link in Bio` is the Mapleton 44th Ward build that WardForward is the
generalized product of. It has grown well past the old "one `index.html`" description — see its
`HANDOFF-TO-WARDEST.md` (2026-10-06) for the authoritative current state. Today it has:
- a **two-column link hub** (Ward Links / Interviews) + 4 interview sub-pages, live at
  `m44ward.github.io/m44links/` (repo `github.com/m44ward/m44links`) — still the visual reference
  for the Phase-0 public portal, just richer.
- **self-scheduled per-leader interviews**: Google Appointment Schedules + a per-minute Google
  Apps Script "router" that files each booking onto the right leader's calendar via the
  *decline-the-host* trick (frees the shared base calendar while keeping the member's cancel link
  working). Durable copies staged beside the handoff: `WardLinksPlaybook.html` (full how-to) and
  `InterviewRouter.gs.txt` (the production script).
- **Zoom-based virtual interviews** with a confidentiality posture.
- Short links on **`zippa.run`** (master `zippa.run/m44Links`) — their permanent home, not an
  interim. (The handoff's "migrate to go4.cc" step is void.)

The M44 site is **the ward's property** (repo owned by the ward's role account), so it is never
migrated into WardForward and never edited from here. WardForward needs its own **demo / example copy**
for new wards (roadmap). The Playbook feeds WardForward's **Solutions catalog** as Executive-Secretary
+ Bishopric how-tos (the interview router is a solution's template asset).

## Related tools — the assignment rotation trackers

The **Bishopric Meeting** and **Ward Council Assignment Rotation** trackers (built with Claude,
2026-07-04/05) live outside any repo, in `S:\Data\App Data\Assignments - Bishopric Mtg\` and
`...\Assignments - Ward Council\`. Each recommends who gives the opening prayer, spiritual thought
and closing prayer, choosing whoever has done that item least (ties go to fewest assignments
overall, then longest since their last turn, then calling order). It also keeps standings and
history. Each comes in two versions:
- a **standalone HTML** page (a Claude design export; data in the browser's `localStorage`, plus
  JSON backup/restore). The Ward Council copy's default list holds M44's real names, so never
  ship it.
- an **Apps Script version** (`AppScript Version\*.zip` = `Code.gs` + `Index.html`, plus a 7-step
  setup guide as PDF + .pptx). It's a web app over a Sheet the ward owns (tabs Members / History /
  Config / Editors). Anyone with the link can view; editing needs a PIN, or being on the Editors
  list (Workspace domains only). **This is the catalog asset** (roadmap item 5).

Treat these folders as read-only originals; generalized copies go in this repo.

## Heads-up

`wardforward.com` DNS goes on Cloudflare (owner step, if it isn't already). Sam adds
wardforward.com to Google Workspace as an alias domain himself, so Google owns the apex MX — don't
touch it. Cloudflare Email Sending's records (SPF/DKIM, bounce MX) live on the `send.` subdomain.
