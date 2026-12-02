# google-portal: the Google-only volunteer portal

A ward's Service Opportunities sign-ups and request forms built only from the ward's own
Google account (Sheets, Forms, Drive, Apps Script, Gmail) plus its hub page, with no WardForward
app and no outside service. Since 2.7 request forms are shared only by leaders, from the leader
page's Forms tab (there is no public Request Help page). Spec:
`docs/superpowers/specs/2026-11-24-google-only-alternative-design.md`. Phase 1 plan:
`docs/superpowers/plans/2026-11-24-google-portal-phase-1.md`. 1.1 plan (the whole bishopric
edits the Service Sheet and reads the Christmas and Other requests; spec §12 decisions 14–17, with the Christmas gift coordinators, Notify and the Christmas giving form, which 1.1.1 can show on the Service Opportunities page):
`docs/superpowers/plans/2026-11-24-google-portal-1.1-bishopric.md`.
Phase 2 plan (confirm your address, first-time approval, waiting counts, over-limit and
withdraw, nudges and lapses, My sign-ups, children, coordinators and fill warnings, Needs help
soon, the daily health email): `docs/superpowers/plans/2026-11-24-google-portal-phase-2.md`.
2.2 plan (turn a request into a draft opportunity from its request sheet; spec §12 decision 19):
`docs/superpowers/plans/2026-11-24-google-portal-2.2-turn-into-opportunity.md`.
2.3 plan (the ward's look on pages and request forms; spec §12 decision 20):
`docs/superpowers/plans/2026-11-24-google-portal-2.3-branding-and-test-plan.md`.
2.3.1 plan (test mode: Settings test_mail_only; spec §12 decision 21):
`docs/superpowers/plans/2026-11-25-google-portal-2.3.1-test-mail-only.md`.
2.3.2 plan (Approve on the post, the leader-page button line, stale-link warning; spec §12 decision 22):
`docs/superpowers/plans/2026-11-27-google-portal-2.3.2-approve-on-post.md`.
2.3.3 plan (multi-audience posts once, under Everyone; spec §12 decision 23):
`docs/superpowers/plans/2026-11-27-google-portal-2.3.3-everyone-section.md`.
2.4 plan (Approvers per category, the Pre-approve list, volunteer status data for the leader
page; spec §12 decision 24):
`docs/superpowers/plans/2026-11-27-google-portal-2.4-approvers-preapprove-status.md`.
2.6 plan (Meals for new parents and members in hardship, server half; spec
`docs/superpowers/specs/2026-11-28-google-portal-meals-design.md`, §12 decision 28):
`docs/superpowers/plans/2026-11-28-google-portal-2.6-meals.md`.
2.7 plan (forms through leaders: no public Request Help page, the leader page's Forms tab with
in-page QR codes, two plain meals forms, existing forms never rebuilt; spec
`docs/superpowers/specs/2026-11-29-google-portal-leader-forms-design.md`, decision 29):
`docs/superpowers/plans/2026-11-29-google-portal-2.7-leader-forms.md`.
2.8 plan (leaders sign in with Google through a second, separate sign-in project; spec
`docs/superpowers/specs/2026-11-29-google-portal-google-signin-design.md`, decision 30):
`docs/superpowers/plans/2026-11-29-google-portal-2.8-google-signin.md`.
2.8.1 plan (a leader stays signed in on up to 5 devices: a new leader link no longer ends the
older ones, a 6th ends the oldest, Sign out everywhere ends all; decision 30's 2.8.1 note):
`docs/superpowers/plans/2026-11-29-google-portal-2.8.1-five-devices.md`.
2.8.2 plan (the leader page remembers its link on each device, each device with a link of its
own even from one email, so one device holds one of the 5; Sign out on this device; decision
30's 2.8.2 note):
`docs/superpowers/plans/2026-11-29-google-portal-2.8.2-remember-device.md`.
2.9 plan (the hub section in the hub page's own card style, and an "Offer to give at
Christmas" card on the hub in season, Settings `christmas_card_from` / `christmas_card_to`;
spec `docs/superpowers/specs/2026-11-29-google-portal-hub-card-christmas-design.md`, decision
31): `docs/superpowers/plans/2026-11-29-google-portal-2.9-hub-card-christmas.md`.
2.9.1 plan (every answer on a request form is kept, a question the ward adds by hand in a column
of its own; Set up no longer changes a form's title or description, and new forms are titled
with the Categories Name only; spec
`docs/superpowers/specs/2026-11-29-google-portal-keep-every-answer-design.md`, decision 32):
`docs/superpowers/plans/2026-11-29-google-portal-2.9.1-keep-every-answer.md`.
2.9.2 plan (every button that waits on the portal shows it is working: `GP.busy` /
`GP.busyCall` in `pages/gp.js`; and Settings `theme_background_position` for the top band; spec
`docs/superpowers/specs/2026-11-30-google-portal-busy-buttons-design.md`, decision 33):
`docs/superpowers/plans/2026-11-30-google-portal-2.9.2-busy-buttons.md`.
2.10 plan (faster answers: a per-call table, properties and quota memo, a batched Log, notices to
leaders through the Outbox, Settings / Leaders / Categories / token look-ups cached across calls
with `gpOnSheetChange`, the leader page's one `boot` call and device list, the public post
answer cached; and Sam's additions: Make opportunity at once through `gpOnRequestEdit`, the Show
on Serve wording, Pick days first, meals drafts with a blank Public note, Settings
`theme_background_fade`, a Leader sign-in link; spec
`docs/superpowers/specs/2026-11-30-google-portal-speed-design.md`, decision 34):
`docs/superpowers/plans/2026-11-30-google-portal-2.10-speed.md`.
2.10.1 plan (a tidier Volunteers tab: no Sort, wrapping status buttons, one line per person that
opens to their upcoming and past sign-ups, details and buttons, from `upcoming` / `past` on each
`listVolunteers` item; and Sam's addition: Categories pictures 1600 × 400, `.gp-pic-top`
`aspect-ratio: 4 / 1`; spec `docs/superpowers/specs/2026-12-01-google-portal-volunteers-tab-design.md`,
decision 35): `docs/superpowers/plans/2026-12-01-google-portal-2.10.1-volunteers-tab.md`.
2.12.2 fix (bug fix to decision 34: `serviceSs_` takes the active spreadsheet only when it is the
Service Sheet, so the instant Make opportunity in a request sheet's `gpOnRequestEdit` finds the
Service Sheet's tabs; spec `docs/superpowers/specs/2026-12-01-google-portal-instant-draft-fix-design.md`):
`docs/superpowers/plans/2026-12-01-google-portal-2.12.2-instant-draft-fix.md`.
2.12.3 fix (bug fix to decision 25's Meadow layout: the leader page's footer stacks under the
fixed bottom tab bar and scrolls clear of it and the phone's safe area; tabs reordered to
Opportunities, New, Short soon, Volunteers, Waiting, Forms; spec
`docs/superpowers/specs/2026-12-01-google-portal-tabbar-fix-design.md`):
`docs/superpowers/plans/2026-12-01-google-portal-2.12.3-tabbar.md`.

- **Setting it up:** [SETUP-GUIDE.md](SETUP-GUIDE.md) (for the Executive Secretary, all in a
  browser).
- **Using it as a leader:** [LEADER-GUIDE.md](LEADER-GUIDE.md).

## What is here

| Path | What |
|---|---|
| `apps-script/NN-*.js` | The Apps Script source, one concern per file, loaded in numeric order into one global scope (`03b-cache.js`, 2.10: the cross-call cache, sorts between 03 and 04) |
| `apps-script/appsscript.json` | The manifest (V8, Drive v3 advanced service, web app as the owner for anyone) |
| `pages/*.html`, `gp.css`, `gp.js` | The serve, post, confirm (confirm / withdraw / cancel links), leader and me (My sign-ups) pages and their shared look and code |
| `pages/qr.js` | The vendored QR encoder (MIT, an ES5 port of uqr) for the leader page's Forms tab; the build inlines it into `leader.html` only (`<!-- GP:JS+QR -->`) |
| `pages/hub-sections.html` | The Service Opportunities section the ward pastes into its hub page (2.9: the hub's own card style, plus the in-season Christmas giving card) |
| `signin-script/NN-*.js`, `signin-script/appsscript.json` | The **sign-in project** (2.8): a second, separate Apps Script project, deployed *User accessing* / *Anyone with Google account*, whose only scope is `userinfo.email`. It shows *Signed in as …* and hands the leader page a signed pass after `#`. It uses no Sheet, Drive, Gmail, Forms, cache or lock and writes nothing |
| `build.mjs` | Builds `dist/` from the sources |
| `dist/Code.gs`, `dist/appsscript.json` | **Generated and committed.** What gets pasted into the Apps Script editor. Never edit by hand |
| `dist/signin/Code.gs`, `dist/signin/appsscript.json` | **Generated and committed.** What gets pasted into the sign-in project. Never edit by hand |
| `test/` | Vitest tests (Node). `fakes.mjs` fakes every Google service in memory; `harness.mjs` loads the generated `Code.gs` into a `vm` context |

## Commands (from the repository root)

- `npm run gp:build`: rebuild `dist/` after changing anything in `apps-script/` or `pages/`.
- `npm run gp:build:check`: fails when `dist/` is out of date (the tests check this too).
- `npm run gp:test`: this folder's tests only. `npm test` runs the Workers suite, then these.

## Rules

- Tests never call Google and never sign in anywhere: every Google service is an in-memory fake.
- No real member data or real account addresses in any file: use the invented Riverbend 1st
  Ward (example), prefix `rb1`, and `@example.test` / `riverbend.example` addresses.
- Every page and email carries the independence notice and the ward's contact. Never use the
  Church's name as branding or any of its symbols.
- A public sign-up always answers the same sentence; whether the address was new, waiting,
  approved, declined, a duplicate or on a full role is told only by email to that address.
  Every attempt counts toward the limits the same way: per address, the different roles tried
  today (System Sheet Counters tab, salted hashes, kept one day); per post, attempts this minute
  (script cache).
- Sheet changes and their links (tokens) are made inside the script lock; emails go out after
  it, and a failed email is logged without changing the answer. Jobs and web calls first bring
  a sheet set up by an older version up to date (`ensureUpgraded_`).
- Private details go only to a Confirmed sign-up of an Approved volunteer (or a Leaders-tab
  address), only in the confirmation, the reminder and My sign-ups, and only until the date is
  over.
- Every top-level function either ends in `_` or is on the reviewed list in
  `test/web-exposure.test.mjs` (a web visitor can call any other one).
- Google sign-in (2.8): the pass (`b64url(email|exp|nonce).b64url(HMAC-SHA256)`, 5 minutes)
  travels only after `#` and in POST bodies, never in a query string; its signature is compared
  in constant time (`safeEqual_`), its nonce is kept only as a SHA-256 in Tokens (Kind
  `signin`, absolute expiry time in Subject) until an hour after it expired, expiry re-checked under
  the lock, and the secret (`SIGNIN_SECRET`, Script Properties in
  both projects), the pass and the nonce never reach the Log, Outbox, Counters, cache, an email
  or an answer. A good pass gets an ordinary leader link (`issueLeaderToken_`). Every leader
  link, emailed or from a sign-in, follows one rule (2.8.1; 2.12.1): up to
  `LIMITS.leaderTokensPerLeader` (10) stay live per leader, an 11th ends the least recently used,
  Sign out everywhere ends them all. 2.12.1 (decision 41): a link's expiry slides to 90 days
  after its last use, renewed under the lock at most once a day (`renewLeaderToken_`, found again
  by hash; nothing is written for a link signed out meanwhile).
  `leader.html` remembers its link (2.8.2) in `localStorage` under `gp_leader_k_` + a short
  hash of the web app address (one key per portal), every access in try/catch; once kept, `#k`
  leaves the address bar. An emailed link is swapped for the device's own (`deviceLink {k}`:
  a fresh leader token for the same leader, under the lock, the cap applying,
  `LIMITS.deviceLinksPerLeaderPerDay` a day; the emailed one stays live for other devices), so
  each device is signed in on its own, even from one email. A device link gets the full 90 days
  from now (2.12.1: opening the page is a use; before, it inherited the email's expiry).
  The emailed link stays live (and in the browser's history), so on a shared computer leaders
  use Google sign-in, or Sign out everywhere / clear the history after an emailed link. A new link on a device that kept
  another ends the old one (`signOutDevice`, after the new one works), and **Sign out on this
  device** ends exactly that link (`signOutDevice {k}`, under the lock). The main tabs show
  **Signed in as** the leader. Any page on the hub's origin can read the stored link: keep that
  origin for the hub only, with no third-party scripts. Blocked storage keeps the 2.8.1 behaviour (`#k`
  stays). A link goes only after `#` or in a POST body, never in a query string or a log.
- The hub section (`pages/hub-sections.html`, 2.9) wears the hub page's own classes; every
  style rule of its own starts with `.gp-svc` (a test fails on any other selector), so pasting
  it never restyles the rest of the hub. Its Christmas card is written hidden and shown only by
  its inline script, by the visitor's own date; every link in it passes `isSafeHubLink_` /
  `isQrSafeShortLink_` before it goes into an `onclick`.
- Every page call a person starts runs inside `GP.busyCall` (2.9.2): the control is disabled
  with a spinner, a working label, `aria-busy` and a polite live region until the answer comes
  (8 s: "still working…"); a second press or Enter sends nothing. A test scans the page
  scripts and fails on a script call outside it that isn't on its short list of load and
  background calls.
- Every sheet write goes through `table_()` in `03-store.js` (columns by header name, formula
  text neutralized, dates kept as text). 2.10: `tabOf_` remembers each tab for the execution
  (one read until a write, a header change or the script lock drops it), and every write to
  Settings, Leaders, Categories, Tokens, Posts, Slots or Sign-ups bumps that tab's cache stamp
  (`03b-cache.js`) at once and again after the flush, just before the lock is let go. A test counts the main actions'
  Sheets calls (`test/sheets-call-counts.test.mjs`) and fails if they grow back.
- Every answer on a request form is kept (2.9.1): a question the ward added by hand gets a
  column of its own at the end of the request sheet, found again by its header note
  (`Form question: <title>`), never one of the portal's own columns. Set up never changes a form
  that exists, not even its title or description. Every email goes through `sendOrQueue_()` in
  `06-mail.js` (one recipient, footer, daily reserve).
