# Google portal 2.10: faster answers (+ Sam's scope additions) — Implementation Plan

> Run by the orchestrator skill (one implementer for the whole plan, one reviewer, up to 3 fix
> rounds). Ignore any "REQUIRED SUB-SKILL" convention. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Cut the waiting on every Google-only portal page (fewer Sheets calls, fewer locks and
flushes, notices to leaders through the Outbox, config and token look-ups cached across calls, a
single leader boot call, no re-fetching on the pages), and ship Sam's six scope additions
(instant Make opportunity, Show on Serve wording, Pick days default, meals Public note blank,
`theme_background_fade`, Leader sign-in link).

**Architecture:** Server speed lives in four layers in `google-portal/apps-script/`: a
per-execution table memo and properties memo (`01-platform.js`, `03-store.js`), a batched Log
(`06-mail.js`, flushed by the entry points), a cross-call CacheService layer for Settings /
Leaders / Categories / token look-ups keyed by per-tab generation stamps that the script's own
writes and two installable `onChange` triggers bump, and an Outbox flag on notice emails. Page
speed lives in `pages/leader.html` (boot call, device list, local updates) and `pages/post.html`.
Scope additions are small edits in `11-requests.js`, `10-web.js`, `00-config.js`,
`12-setup.js`, `13-jobs.js` and the pages.

**Tech Stack:** Google Apps Script (V8, ES5-style source), plain ES5 browser JS, Vitest in Node
with the in-memory Google fakes in `google-portal/test/fakes.mjs` + `harness.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-30-google-portal-speed-design.md` (decision 34). Also
read the audit it names:
`C:\Users\samro\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_a8b6bffb-9340-4139-aeaa-52d78581c2e0\speed-audit.md`
(per-action cost breakdown and the ranked list #1–#14 this plan refers to).

## Global Constraints

- `GP_VERSION` becomes `'phase-2.10'` (new Settings row + new triggers). The upgrade
  (`ensureUpgraded_`) adds the `theme_background_fade` row as a plain-text cell
  (`TEXT_SETTINGS`) with its FIELD_NOTES note, and rewrites the Show on Serve header note.
- `google-portal/dist/` is generated and committed: `npm run gp:build`, never hand-edit;
  `npm run gp:build:check` must pass.
- No behaviour a person can see changes except speed, the notice delay (§4.1) and the §5 items.
  Every existing test keeps passing; change a test only where this plan changes the behaviour it
  pins (e.g. a notice that now queues), and say so in the report.
- Never in CacheService, the Log, the Outbox, an answer or `localStorage`: raw tokens, passes,
  nonces, `SIGNIN_SECRET`, `PREAPPROVE_SALT`. Tokens may be cached only keyed by the SHA-256 hash
  the Tokens tab already stores.
- Under the script lock a call never acts on per-execution memo rows read before it took the lock
  (memo cleared when the top-level lock is taken).
- No real ward member names, emails or phones anywhere (code, tests, docs, commits); use
  `example.test` addresses.
- Pages stay ES5 (`var`, `function`), data only through `textContent`, every `localStorage`
  access in try/catch, `gp.js` never contains `</script`.
- Every new click-started page call runs inside `GP.busyCall`; load/background calls go on the
  explained list in `test/busy-scan.mjs` (2.9.2 rule).
- Exact copy (spec §5.2), shown as two lines under the Show on Serve toggle:
  - `Turned OFF: Members can't see it yet unless we send them the link directly (this lets us hold off sign-ups until the parents have approved, the baby has arrived, and the ministering circle has had the chance to sign up).`
  - `Turned ON: The rest of the members see it in the Service Portal (but we still want to send out the link via Discord and email).`
- Leader sign-in link text: `Leader sign-in` (small, quiet; not a button).
- `theme_background_fade`: percent 0–90% (`%` optional, integer or decimal), blank = 0 = today's
  look; anything else ignored and named by Check health.
- Cross-call cache expiry: 120 s for data entries. Public `post` answer cache: 60 s.
- Before reporting: from the repo root `npm run gp:build`, `npm run gp:build:check`,
  `npm run gp:test`, `npm test`, `npm run typecheck` all pass.

## Review Focus

1. **Revocation is immediate.** Sign out everywhere, Sign out on this device and a 6th device
   ending the oldest must make the old link fail on the very next call, even with a warm token
   cache. Test in Task 4 (`token cache: revoked link fails at once`).
2. **Stale rows under the lock.** A sign-up for the last place, raced by another sign-up between
   the first (pre-lock) read and the lock, must still see the other sign-up and answer "full"
   (memo cleared at lock). Test in Task 1 (`memo is dropped when the lock is taken`).
3. **The fully-filled notice goes once.** With Log batching, `loggedEver_('filled notice')` must
   see a line buffered earlier in the same execution, so two sign-ups confirmed in one approve do
   not send two notices. Test in Task 2.
4. **Hand edit to Leaders/Settings shows up.** A leader removed by hand from the Leaders tab loses
   access on the next call after `gpOnSheetChange` runs (and within 120 s without it). Test in
   Task 4 (both paths).
5. **Device list holds nothing private and goes away.** After a boot answer with volunteer names
   in it, `localStorage` contains only titles, dates, counts; it is cleared by Sign out on this
   device, a relink (link no longer works) and a different leader on the same device. Test in
   Task 6.

---

### Task 1: Per-execution memo — tables, properties, quota (audit #3, #4)

**Files:**
- Modify: `google-portal/apps-script/01-platform.js` (`gpBegin_`, `withLock_`, `props_`, `mailQuota_`)
- Modify: `google-portal/apps-script/03-store.js` (`table_`, `tabOf_`, `serviceTab_`, `systemTab_`)
- Modify: `google-portal/apps-script/08-api-public.js` (`preapproveSalt_`)
- Test: `google-portal/test/speed-memo.test.mjs` (new)

**Interfaces:**
- Produces: `tabOf_(ss, name)` returns the same `table_` object for the same spreadsheet id +
  tab name within one execution; its `rows()` reads the sheet once and returns the cached array
  until a write. Any `append/appendMany/update/remove/removeMany` on it drops its cached rows
  (next `rows()` re-reads). `gpMemoDrop_()` clears every table memo (called by `withLock_` when
  depth goes 0→1, and by `gpBegin_`). Code that changes headers (`ensureTab_`, `ensureColumns_`,
  request column adds) calls `gpMemoDrop_()` afterwards.
- Produces: `prop_(key)` / `setProp_(key, value)` / `deleteProp_(key)` — `getProperties()` once
  per execution into `GP_MEMO_.props`, written through. Replace every `props_().getProperty` /
  `setProperty` / `deleteProperty` call site with these (keep `props_()` for anything else).
- Produces: `mailQuota_()` memoised per execution and decremented by one after each
  `MailApp.sendEmail` in `sendMailNow_`.

- [ ] **Step 1: Write failing tests** in `speed-memo.test.mjs` using the harness:
  - `same tab is read once per call`: within one `gpBegin_()`, two `serviceTab_('Posts').rows()`
    → the fake's `counters.reads` grows by the cost of one read, not two.
  - `a write drops that tab's rows`: `rows()`, `append(x)`, `rows()` → second result contains `x`.
  - `memo is dropped when the lock is taken`: read Sign-ups, then the fake sheet gets a row
    appended directly (another execution), then `withLock_(() => rows())` sees the new row.
    Also a nested `withLock_` does not drop.
  - `properties are read once`: 50 calls to `volunteerId_(...)` with different addresses →
    the fake PropertiesService sees one `getProperties` and zero `getProperty('PREAPPROVE_SALT')`.
  - `setProp_ writes through`: `setProp_('X','1')` then `prop_('X') === '1'` and the fake store has it.
- [ ] **Step 2: Run** `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/speed-memo.test.mjs` → FAIL.
- [ ] **Step 3: Implement** as in Interfaces. The memo key for request sheets is
  `ss.getId() + '|' + name`. Headers are memoised with the table.
- [ ] **Step 4: Run** `npm run gp:test` → all pass (fix callers that relied on re-reading
  without a write, by calling `gpMemoDrop_()` where headers change).
- [ ] **Step 5: Commit** `google-portal 2.10: per-execution table, properties and quota memo`.

### Task 2: Batched Log, leader check once, row writes in one go (audit #6, #13, lc pass-through)

**Files:**
- Modify: `google-portal/apps-script/06-mail.js` (`log_`), `08-api-public.js` (`loggedToday_`, `loggedEver_`)
- Modify: `google-portal/apps-script/10-web.js` (`dispatch_` and the doGet/doPost error path), `13-jobs.js` (`runJob_`), `11-requests.js` (`gpOnRequestSubmit`), `12-setup.js` (menu entry points via `menuStart_` or one wrapper)
- Modify: `google-portal/apps-script/09-api-leader.js` (`apiDecideVolunteer_` → `apiDecide_`)
- Modify: `google-portal/apps-script/03-store.js` (`table_.update`)
- Test: `google-portal/test/speed-log.test.mjs` (new)

**Interfaces:**
- Produces: `logBegin_()` starts a buffer; `log_(what, detail)` pushes `{At, What, Detail}` onto
  it when a buffer is active, else writes at once as today; `logFlush_()` writes the buffer with
  one `appendMany` under `withLock_` (never throws; on failure `console.error` each line) and
  ends the buffer. Every web/job/trigger entry point calls `logBegin_()` after `gpBegin_()` and
  `logFlush_()` in a `finally`.
- `loggedToday_` / `loggedEver_` also look in the active buffer.
- `apiDecide_(data, lc)` accepts an optional ready `lc`; `apiDecideVolunteer_` passes its own.
  Any other path that builds `leaderCtx_` twice in one call does the same.
- `table_.update(rowObj, changes)` writes the changed cells as one `setValues` over the span
  from the first to the last changed column (unchanged cells in the span written back with
  their current values and formats preserved), one `setNumberFormat` call for the span's
  text-typed columns.

- [ ] **Step 1: Failing tests:** `one Log write per call` (a sign-up that logs ≥3 lines → Log tab
  gets them all, in order, via one append; the lock is taken once for the Log);
  `error path still logs` (an action that throws after logging → lines are in Log);
  `filled notice once with buffer` (approve confirming two sign-ups that fill one post → exactly
  one `tplFullyFilled_` per recipient); `decideVolunteer builds access once` (spy count of
  Leaders-tab reads + Tokens look-ups during one `decideVolunteer` = one each);
  `update writes one range` (updating 5 columns of a row → one `setValues` on the fake range,
  values correct, a text column keeps format `@`).
- [ ] **Step 2: Run** the file → FAIL.
- [ ] **Step 3: Implement** as above.
- [ ] **Step 4: Run** `npm run gp:test` → pass.
- [ ] **Step 5: Commit** `google-portal 2.10: batched Log, leader check once, one-range row updates`.

### Task 3: Leader notices through the Outbox (spec §4.1)

**Files:**
- Modify: `google-portal/apps-script/08-api-public.js` (`mailMsg_`, `approverMsgs_`, `familyNoticeMsgs_`, `filledMsgsLocked_`, `cancelNoticeMsgs_`)
- Modify: `google-portal/apps-script/06-mail.js` (`sendOrQueue_`)
- Test: `google-portal/test/notice-outbox.test.mjs` (new); adjust existing tests that asserted these went out inline

**Interfaces:**
- `mailMsg_(to, t, priority, queue)` — `queue: true` marks a notice. `sendOrQueue_` with
  `msg.queue` skips the send attempt and goes straight to the existing queue branch (test-mode
  route decided at queue time, Priority kept, Status `Queued`, returns `'queued'`); it does not
  log a line per queued notice beyond what the queue branch logs today.
- Queued (notices to leaders, approvers, coordinators, family / Sign-up notices to):
  `tplWaitingNotice_` (approverMsgs_), `tplFullyFilled_` (filledMsgsLocked_),
  `tplCancelNotice_` (cancelNoticeMsgs_, stays `high`), `tplFamilyNotice_` (both counted and
  cancelled; cancelled stays `high`).
- Immediate (unchanged): `tplConfirmAddress_`, `tplLeaderLink_`, `tplSignupConfirmed_`,
  `tplOverLimit_`, `tplApproved_`, `tplContactToSignUp_`, `tplRoleFull_`, `tplMeLink_`,
  `tplRemoved_`, `tplPostCancelled_` (to volunteers), and everything jobs or triggers send
  (`tplReminder_`, `tplNudge_`, `tplWarning_`, `tplRequestNotice_`, `tplDraftFromRequest_`,
  `tplAdminAlert_`, job notices) — nobody waits on those at a page.

- [ ] **Step 1: Failing tests:** for each queued template, the action that causes it (confirm
  with approvers; approve that fills a post; cancel from My sign-ups; sign-up counted on a post
  with Family emails) → zero `MailApp.sendEmail` to those recipients, Outbox rows `Queued` with
  the right Priority; then `gpTenMinute` drains them through `sendMailNow_`. For each immediate
  template, the person's own email is sent inline. `test mode through the Outbox`: with
  `test_mail_only` set, a queued notice is stored addressed to the test address with
  `[TEST for …]` and drains there; with no valid test address, nothing is queued (`dropped`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4:** `npm run gp:test` → pass.
- [ ] **Step 5: Commit** `google-portal 2.10: leader notices go through the Outbox`.

### Task 4: Cross-call cache for Settings, Leaders, Categories and tokens + `gpOnSheetChange` (spec §4.2)

**Files:**
- Create: `google-portal/apps-script/03b-cache.js` (name must sort between 03 and 04; check
  `build.mjs` concatenation order and the build test's file list)
- Modify: `03-store.js` (`settings_`, a `leaders_()` / categories read path), `07-tokens.js`
  (`tokenRow_`, `issueToken_`, `revoke*`), `09-api-leader.js` (`leaderCtx_`,
  `opportunityCategories_`), `12-setup.js` (Install triggers, Check health trigger line, Set up /
  Sync sharing clear the cache), `13-jobs.js` (daily token prune bumps the tokens stamp)
- Test: `google-portal/test/cross-call-cache.test.mjs` (new); the fake CacheService must support
  `get/put/remove/getAll/putAll/removeAll` with expiry driven by the fake clock (extend
  `fakes.mjs` if needed)

**Interfaces:**
- `cacheGen_(group)` — group is `'service'` or `'system'` or a tab name; the stamp lives in
  CacheService key `gp_gen_<group>` (random, 6 h expiry; a missing stamp is created fresh, which
  is a miss for every entry). `cacheBump_(group)` puts a new random stamp.
- `cachedRows_(tabName)` for `TAB.settings`, `TAB.leaders`, `TAB.categories`: CacheService key
  `gp_rows_<tab>_<gen(service)>_<gen(tab)>`, JSON of plain row objects, 120 s. On a miss, read
  the tab (Task 1 memo) and `put`; if the JSON is over 90,000 characters, do not cache (read
  the tab every time). Read-only: callers that `update`/`remove` rows keep using `serviceTab_`.
  Any write through a `table_` for one of these tabs calls `cacheBump_(tab)`.
- `tokenLookup_(hash)` used by `tokenRow_` and the leader-link check: key
  `gp_tok_<hash>_<gen(system)>_<gen('Tokens')>` → `{kind, subject, expires}` or `{none:true}`,
  120 s. Every script write to Tokens (`issueToken_`, `revokeTokens_`, `revokeLeaderToken_`,
  `revokeSignupTokens_`, sign-in nonce rows, daily prune, anything else that appends/removes
  there — grep `SYS_TAB.tokens`) calls `cacheBump_('Tokens')` inside its lock. Never cache by
  raw token.
- `gpOnSheetChange(e)` — installable `onChange` on the Service Sheet and on the System Sheet:
  bumps `service` or `system` by `e.source.getId()` (unknown source: bump both), also calls
  `clearServeCache_()` and the post cache clear (Task 6). Must never throw.
- Install triggers adds two `gpOnSheetChange` triggers (`forSpreadsheet(id).onChange()`); add
  `gpOnSheetChange` to `JOB_HANDLERS` (or the list Install triggers deletes) so re-running
  replaces them. Check health's Triggers line reports `gpOnSheetChange n of 2` and fails below 2.
- Set up and Sync sharing bump both groups at the end.

- [ ] **Step 1: Failing tests:** `cache hit` (two leader calls in two executions: the second
  reads no Leaders/Categories/Settings/Tokens rows from the fake sheet); `own write
  invalidates` (leader edits nothing, but Set up / a Categories write by the script → next call
  reads fresh); `hand edit via onChange` (fake sheet edited directly + `gpOnSheetChange({source})`
  → next call sees it); `hand edit by expiry` (edit directly, advance fake clock 121 s → seen);
  `revoked link fails at once` (warm cache, Sign out everywhere / Sign out on this device / 6th
  device → old `k` gets the relink answer on the next call); `nothing secret in the cache` (after
  sign-in, sign-up, confirm, decide: no cache value or key contains a raw token from the run,
  `SIGNIN_SECRET`, `PREAPPROVE_SALT`, a pass or a nonce); `too big falls back` (a Categories tab
  whose JSON > 90,000 chars is never put); `triggers` (Install triggers creates 2
  `gpOnSheetChange`; Check health counts them).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4:** `npm run gp:test` → pass.
- [ ] **Step 5: Commit** `google-portal 2.10: cache Settings, Leaders, Categories and token look-ups across calls`.

### Task 5: Make opportunity at once — `gpOnRequestEdit` (spec §5.1)

**Files:**
- Modify: `google-portal/apps-script/11-requests.js` (`makeDraftsFromRequests_` gains a filter;
  new `gpOnRequestEdit`; `rotateRequestFile_` moves the trigger), `12-setup.js` (Install
  triggers, Check health), `00-config.js` (`JOB_HANDLERS` or equivalent)
- Test: `google-portal/test/make-opportunity-now.test.mjs` (new)

**Interfaces:**
- `makeDraftsFromRequests_(only)` — `only` optional `{sheetId, rows: [rowNumber…]}`; without it,
  the hourly behaviour is unchanged. With it, opens only that file and handles only those
  ticked rows, under the same lock, same "never twice" rules (Posted as / Created by), same
  notices. Returns what it returns today.
- `gpOnRequestEdit(e)` — installable `onEdit` on each request sheet whose kind has an
  **Opportunity category**: when the edited range on `REQUEST_TAB` covers the `Make opportunity`
  column and any covered cell is now ticked, calls `makeDraftsFromRequests_({sheetId, rows})`.
  Other edits: returns at once. Never throws (errors logged). Runs `gpBegin_`/`logBegin_`/`logFlush_`.
- Install triggers: one `gpOnRequestEdit` per current request file (Request files tab) whose
  kind has an Opportunity category. `rotateRequestFile_` (runs as the owner in the daily job)
  deletes the old sheet's `gpOnRequestEdit` trigger and makes one for the new sheet.
- Trigger budget: Google allows 20 triggers per user per script. Install triggers counts what it
  would create; if over 20, it skips `gpOnRequestEdit` triggers past the limit (hourly backstop
  covers them) and its alert says how many were skipped. Check health reports
  `gpOnRequestEdit n of m` (m = files whose kind has an Opportunity category) and the total.

- [ ] **Step 1: Failing tests:** `ticking makes the draft at once` (fake onEdit event on a
  Moving request row's Make opportunity cell → Draft post exists, box unticked, Posted as set);
  `not twice` (fire the event twice, and then run the hourly job → one Draft); `other edits do
  nothing` (editing another column → no Posts read beyond nothing, no draft); `only that row`
  (two ticked rows, event for one → only that one made now; hourly makes the other);
  `rotation moves the trigger`; `install triggers within 20`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4:** `npm run gp:test` → pass.
- [ ] **Step 5: Commit** `google-portal 2.10: Make opportunity makes the draft at once`.

### Task 6: Public post cache, boot call, page speed and device list (spec §2 pages, §4.3)

**Files:**
- Modify: `google-portal/apps-script/08-api-public.js` (`post` answer cached 60 s, key per
  public id + `gen(service)`; cleared by `clearServeCache_` and by any script write to that post,
  its slots or its sign-ups)
- Modify: `google-portal/apps-script/09-api-leader.js` + `10-web.js` (new leader action `boot`)
- Modify: `google-portal/pages/leader.html`, `google-portal/pages/post.html`, `test/busy-scan.mjs`
- Test: `google-portal/test/speed-pages.test.mjs` (new), plus updates to leader-page tests

**Interfaces:**
- `boot {k, past?}` → `{ok:true, ...everything whoami answers, posts: <exactly listPosts'
  posts>, waiting: <count waiting answers>, who: <first 16 hex of SHA-256 of 'gp-who|' +
  normalized email>}` using one `leaderCtx_`. Relink answer exactly as whoami's.
- `leader.html` start: if a device list exists for this web app and its `who` is unknown or
  matches, draw it at once marked `Updating…` (no buttons that act on stale data: opening a
  post waits for boot); call `boot`; on answer replace the screen and save the device list; on
  `Not found` (old deployment) fall back to `whoami` then `listPosts` + `waiting` as today.
- Device list: `localStorage` key `GP.portalKey('gp_leader_list_')`, value JSON
  `{who, at, posts:[{id, title, status, category, dates:[…], filled, needed, waiting}]}` —
  only those fields (no names, emails, phones, addresses, notes, Public note, private details).
  Cleared by Sign out on this device, by any relink answer, and replaced (not merged) when `who`
  differs.
- Opening a post uses the post from `state.posts` at once and refreshes `getPost`/`listPosts`
  behind it; after Publish / Save / Approve / decide / remove, update the item on screen from the
  answer when the answer carries it, and refresh the list in the background (no blocking
  spinner); `checkLink(true)`'s `whoami` is skipped when a call succeeded in the last 60 s.
- `post.html`: after `signup` answers ok, show `TEXT.signupThanks` at once; refresh counts in
  the background (the `GP.call('post', …)` at line ~192 no longer gates the thanks).

- [ ] **Step 1: Failing tests:** `boot answer shape` (fields of whoami + posts equal to
  listPosts' + waiting count; one Tokens look-up and one Leaders read); `boot relink`;
  `post answer cached 60 s` (two `post` calls: second reads no Posts rows; a sign-up to that
  post clears it so the next `post` shows the new count; after 61 s fake clock it re-reads);
  page tests with the node:vm DOM fakes: `thanks without the second call` (post.html shows the
  thanks sentence before the background `post` call resolves); `device list shows at once then
  replaced`; `device list allowed fields only` (boot answer containing names/emails → stored
  JSON has none of them; assert key set); `cleared on sign out on this device`, `on relink`,
  `on different who`; `open post uses state.posts` (no `listPosts` call before the post shows);
  `fallback on Not found`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4:** `npm run gp:test` → pass
  (busy-scan: `boot` and background refreshes on the explained list).
- [ ] **Step 5: Commit** `google-portal 2.10: boot call, device list, no re-fetching, post cache`.

### Task 7: Sam's small items — toggle text, Pick days, meals Public note, band fade, Leader sign-in

**Files:**
- Modify: `google-portal/pages/leader.html` (Show on Serve toggle lines; new opportunity's When
  starts on Pick days; editing keeps the post's own kind)
- Modify: `google-portal/apps-script/11-requests.js` (`mealDraftFromRequest_` writes no
  `Public note`; lines ~735–753)
- Modify: `google-portal/apps-script/00-config.js` (Settings row + FIELD_NOTES for
  `theme_background_fade`; `TEXT_SETTINGS` gains it; Show on Serve header FIELD_NOTE gets the
  §5.2 meaning; `GP_VERSION = 'phase-2.10'`)
- Modify: `google-portal/apps-script/10-web.js` (`themeBandFade_(v)`, `themeOf_`, `themeHead_`),
  `12-setup.js` (upgrade adds the row; Check health names a bad fade)
- Modify: `google-portal/pages/hub-sections.html` (inside `.gp-svc`, at the foot) and
  `google-portal/pages/serve.html` (at the foot): `<a class="gp-leader-in" href="leader.html">Leader sign-in</a>`
  (hub copy relative like `serve.html`; the exec copy uses the page URL the other links use),
  small muted style scoped under `.gp-svc` in the hub snippet.
- Test: `google-portal/test/scope-2-10.test.mjs` (new), update `theme.test.mjs`, `field-notes.test.mjs`, `meals.test.mjs`, `hub-christmas.test.mjs` where they pin old behaviour

**Interfaces:**
- `themeBandFade_(v)` → number 0–90 or `null` for bad; blank → 0. In `themeHead_`, when a
  background picture is set and fade > 0, the band's `background-image` becomes a layered
  veil over the picture: `linear-gradient(<veil>, <veil>), url(<picture>)` where `<veil>` is the
  page background colour at fade/100 opacity (`color-mix(in srgb, <bg> <fade>%, transparent)`
  or an rgba from the hex; the implementer picks one and tests the exact string). Same on exec
  and hub pages. Fade 0 output is byte-identical to today's.

- [ ] **Step 1: Failing tests:** toggle shows the two exact lines; new post's When is Pick days,
  an edited Once post stays Once; a meals Make opportunity draft has blank Public note and every
  other field as before; fade `50%` → veil in the head at 0.5, `0`/blank → today's head exactly,
  `95%`/`abc` → ignored + Check health line names it; upgrade from `phase-2.9.2` adds the row as
  text with its note; hub snippet and serve page contain the `Leader sign-in` link (hub one inside
  `.gp-svc`, CSS scoped test still passes).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4:** `npm run gp:test` → pass.
- [ ] **Step 5: Commit** `google-portal 2.10: toggle wording, Pick days, meals note, band fade, Leader sign-in`.

### Task 8: Call-count guard, build, docs

**Files:**
- Create: `google-portal/test/sheets-call-counts.test.mjs`
- Modify: `google-portal/dist/*` (via `npm run gp:build`), `CLAUDE.md` (google-portal 2.10
  note, same style as 2.9.2's), `google-portal/SETUP-GUIDE.md` (upgrade box for 2.10: paste
  Code.gs, deploy New version, Install triggers, set `theme_background_fade`, Make hub files;
  a leader on the Leaders tab gets in from the Leader sign-in link; Send leader links still
  works), `google-portal/LEADER-GUIDE.md` (Leader sign-in link; notices arrive up to 10 minutes
  later; list shows at once and updates; Make opportunity is instant), `google-portal/SETTINGS-MANUAL.md`
  (`theme_background_fade` entry; Show on Serve meaning), `google-portal/README.md` if it lists versions

**Interfaces:**
- The guard test runs the main actions on the harness — leader load (`boot`), `listPosts`,
  `savePost` publish, `decideVolunteer` approve, `signup`, `confirm`, `post`, `me` — counts
  fake Sheets calls (`counters.reads + writes + deletes` plus metadata calls if the fakes count
  them) and Log-lock takes, and asserts each ≤ a ceiling = measured 2.10 count + 10%. Record the
  before numbers by running the same script on `origin/main` (checkout in a scratch worktree, or
  stash-free temporary copy) and put before/after in the report.

- [ ] **Step 1:** Write the guard test; measure before (main) and after (branch).
- [ ] **Step 2:** `npm run gp:build`; `npm run gp:build:check`.
- [ ] **Step 3:** Docs as listed.
- [ ] **Step 4:** From the repo root: `npm run gp:test`, `npm test`, `npm run typecheck` → pass.
- [ ] **Step 5: Commit** `google-portal 2.10: call-count guard, build, docs`.

## Report extras (the implementer includes these)

- Which templates queue vs send at once (final list).
- Before/after fake Sheets-call counts per main action.
- Any trigger-count numbers (what Install triggers creates for the seeded kinds).
