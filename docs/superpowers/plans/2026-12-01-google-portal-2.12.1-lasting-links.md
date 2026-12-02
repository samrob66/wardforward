# Google portal 2.12.1: lasting leader links — Implementation Plan

> **For agentic workers:** this plan is run by the orchestrator skill (one implementer for the
> whole plan, one reviewer). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A leader's saved leader page keeps working while it is used (sliding 90 days, cap 10
ended by last use), a dead device link leads clearly back to sign-in, the Google sign-in pages tell
the truth about Google's first-account rule, and Settings `sheet_viewers` survive Sync sharing.

**Architecture:** All in `google-portal/`. Renewal lives in the leader-link check (`07-tokens.js`)
and writes the Tokens row's `Expires` under the lock at most once a day per link; "last use" is
read from `Expires` itself (no new column). Wording changes in `00-config.js` TEXT, the sign-in
project's page (`signin-script/00-signin.js`) and `pages/leader.html`. `sheet_viewers` is a new
Settings row read by `gpMenuSyncSharing` (`12-setup.js`) and Check health. Rebuild `dist/`.

**Tech Stack:** Google Apps Script (V8) source as plain JS, built by `google-portal/build.mjs`;
Vitest in Node with in-memory Google fakes (`google-portal/test/`).

**Spec:** `docs/superpowers/specs/2026-12-01-google-portal-lasting-leader-links-design.md` (all
three sections: Change, "Use a different account", extra viewers).

## Global Constraints

- `LEADER_LINK_DAYS` stays 90. Renew only when the stored expiry is **less than 89 days** away;
  new expiry = now + 90 days (same `addDays(now.slice(0,10), 90) + now.slice(10)` form as
  `issueLeaderToken_`).
- `LIMITS.leaderTokensPerLeader` 5 → **10**; the 11th ends the oldest **by last use**.
- Sign out everywhere, Sign out on this device, removal from the Leaders tab, and unticking all
  boxes still end links at once.
- Raw tokens, passes, nonces, `SIGNIN_SECRET`, `PREAPPROVE_SALT` are never cached, logged, or put
  in an answer beyond today's rules. Cache keys stay hash-based (`gp_tok_<hash>_…`).
- The Sheets-call guard (`test/sheets-call-counts.test.mjs`) may grow only by the renewal on the
  first call of a day for a link; the test states the bound in a comment and an assertion.
- Every waiting button uses `GP.busyCall` (the busy-buttons scan must stay green).
- Help is built from `LEADER-GUIDE.md` / `SETTINGS-MANUAL.md`: edit those, then `npm run gp:build`.
- No real member data or real addresses: `example.test` addresses only.
- `GP_VERSION` → `'phase-2.12.1'` (the `sheet_viewers` row needs the upgrade).
- Exact copy (spec):
  - Dead kept link on this device: `This device was signed out. Sign in again to keep going.`
  - Server relink text (`TEXT.leaderRelink`, any dead link): `This leader link no longer works. Sign in again to keep going.`
  - Not on the list: `Google signed you in as <email>, which isn't on the ward leader list.`
  - Wrong-account note (sign-in project page and leader page, same words): heading
    `Wrong account?` then `Google uses the first account you signed in to in this browser. Open the leader page in a private (incognito) window and sign in there with your leader account, or sign out of Google and sign in with your leader account first. Or use "Email me a leader link" instead.`
  - Leader-link email: replace "It works for 90 days." with `It keeps working as long as you use it at least once every 90 days.`

## Review Focus

1. **A link renewed while another request revokes it** (Sign out everywhere at the same moment):
   the renewal must find the row under the lock by hash and do nothing if it is gone — never
   re-create it or write another row. Test in Task 1.
2. **The Tokens cache after a renewal:** the next call must see the new expiry without an extra
   Sheets read, and a revoke after a renewal must still fail on the very next call. Test in Task 1.
3. **A stored expiry that is blank or not a date-time string** (hand edit): treated as expired as
   today, never renewed. Test in Task 1.
4. **The device-link call (`deviceLink`)**: it creates a new token; with sliding life the new
   token gets the full now + 90 days (it is a use), and the 10-cap drops by last use, so the
   emailed link a second device is about to open is not the one dropped when it was just used.
   Test in Task 1.
5. **`sheet_viewers` listing a leader, the owner, or a bishopric member:** the leader's own role
   wins (a bishopric editor is never downgraded to viewer; the owner is never touched), and a
   duplicate or bad address is named once. Test in Task 3.

---

### Task 1: Sliding expiry, cap 10 by last use

**Files:**
- Modify: `google-portal/apps-script/00-config.js` (`LIMITS.leaderTokensPerLeader: 10`; comments)
- Modify: `google-portal/apps-script/07-tokens.js` (`leaderTokensToDrop_`, `leaderFromLink_`, new `renewLeaderToken_`, comments)
- Modify: `google-portal/apps-script/03b-cache.js` (new `tokenCachePut_`)
- Modify: `google-portal/apps-script/09-api-leader.js` (`apiDeviceLink_`: new token gets now + 90; its doc comment)
- Modify: `google-portal/apps-script/06-mail.js:564` (email wording)
- Test: `google-portal/test/lasting-links.test.mjs` (new); update `test/five-devices.test.mjs`, `test/tokens.test.mjs`, `test/device-link.test.mjs`, `test/sheets-call-counts.test.mjs` where they pin 5 or the old ordering/inheritance.

**Interfaces:**
- Produces: `renewLeaderToken_(hash: string, row: {kind, subject, expires}) -> void` — called from
  `leaderFromLink_` only when `row.expires` is a valid local date-time string less than 89 days
  from `nowLocal_()`. Under `withLock_`: `systemTab_(SYS_TAB.tokens).find('Hash', hash)`; if
  missing or no longer `Kind === 'leader'`, return; else `update` its `Expires` to now + 90 days.
  After the lock returns, `tokenCachePut_(hash, {kind, subject, expires: newExpires})`.
  Any thrown error (including the busy lock) is swallowed and logged as `leader link renew
  skipped` with no token material — the call still succeeds with the unrenewed link.
- Produces: `tokenCachePut_(hash: string, row: {kind, subject, expires}) -> void` in
  `03b-cache.js`: writes the same key `tokenLookup_` reads (`gp_tok_<hash>_<system gen>_<Tokens gen>`,
  gens read fresh with `cacheGens_()` after the lock's bumps), in try/catch.
- `leaderTokensToDrop_` live order: earliest `Expires` first (= least recently used), then earliest
  `Created`, then row order.

- [ ] **Step 1: Write failing tests** in `test/lasting-links.test.mjs` using the existing harness
  (see `five-devices.test.mjs` / `sign-out-device.test.mjs` for how the clock and leaders are set):
  - `link used on day 80 still works on day 150` — issue on day 0, `whoami` on day 80 ok, `whoami` on day 150 ok.
  - `link unused for 91 days stops working` — issue day 0, `whoami` day 91 → `relink: true`.
  - `renews at most once a day` — two calls on day 5 → exactly one Tokens `Expires` write; a call
    on day 5 for a link issued day 5 → no write (expiry not < 89 days away).
  - `eleventh link ends the least recently used` — 10 links issued days 0..9; link #1 used on
    day 20 (renewed); issue an 11th on day 20 → link #2 (oldest by Expires) is gone, #1 still works.
  - `ten links all live` — 10 issued, all 10 work.
  - `sign out everywhere ends renewed links`, `sign out on this device ends only that renewed link`,
    `removing the leader row ends a renewed link`, `unticking every box ends a renewed link` (copy
    what each already means from the existing tests; renew first, then revoke, then the next call relinks).
  - `renewal after revoke writes nothing` — revoke the row between the token lookup and the lock
    (stub so `find` returns null under the lock) → no row appended or updated.
  - `bad stored expiry never renews` — hand-set `Expires` to `''` and to `'soon'` → relink, no write.
  - `next call after renewal reads no Tokens rows` — after a renewing call, the next `whoami` makes
    zero Tokens reads (count via the fake's call log as `sheets-call-counts.test.mjs` does).
  - `deviceLink gives the new token now + 90 days`.
  - `renewal never logs or caches a raw token` — scan Log rows and every cache value for the raw `k`.
- [ ] **Step 2:** `cd google-portal && npx vitest run test/lasting-links.test.mjs` → FAIL.
- [ ] **Step 3:** Implement per Interfaces; update the 5 → 10 limit, the drop order, the device-link
  expiry, comments that say "5" / "6th ends the oldest" / "inherits the presented one's expiry",
  and the email sentence.
- [ ] **Step 4:** In `test/sheets-call-counts.test.mjs` add a case: a leader action on a link whose
  expiry is < 89 days away costs exactly the fresh-link count **+ 1 Tokens read under the lock + 1
  write**, with a comment "2.12.1 (decision 41): the once-a-day renewal; the only growth the spec
  allows". Existing cases (fresh links) must keep their counts unchanged. If the measured
  growth differs from +1 read +1 write, stop and report it under `## Blocked` rather than
  loosening other bounds.
- [ ] **Step 5:** `npm run gp:test` → all pass. Commit `google-portal 2.12.1: leader links renew on use, cap 10 by last use`.

### Task 2: Clearer re-sign-in and honest "wrong account" wording

**Files:**
- Modify: `google-portal/apps-script/00-config.js` (`TEXT.leaderRelink`, `signinNotLeaderText_`, a new `TEXT.wrongAccount` holding the note)
- Modify: `google-portal/apps-script/14-signin.js` (not-on-list answer adds `wrongAccount: true`)
- Modify: `google-portal/signin-script/00-signin.js` (`signinPage_`: no "Use a different account" link or "Not you?"; the `Wrong account?` note in `ok` and `blank` states; leave `chooserUrl_` only if still used elsewhere, else remove it and its `SIGNIN_URL` comment line)
- Modify: `google-portal/pages/leader.html` (`deadStart`, `showSigninRefused`, `requestParts` order)
- Test: `test/signin-script.test.mjs`, `test/signin-leader-page.test.mjs`, `test/leader-page.test.mjs` (update), new cases in them.

**Interfaces:**
- Consumes: answers from `signin` (`{ok:false, error, wrongAccount?, signinUrl?, chooserUrl?}`) and relink answers.
- The leader page no longer shows any "Use a different account" link (the chooser URL is ignored if sent).

- [ ] **Step 1: Write failing tests:**
  - `dead kept link shows the signed-out screen` — stored link answers relink → `#gp-main` text
    starts with `This device was signed out. Sign in again to keep going.`; with `signin_url` set the
    first control is the `Sign in with Google` link (`a.gp-btn`), then the email form; the stored
    link is forgotten (localStorage key removed, as today).
  - `dead kept link without signin_url shows only the email box` — no `Sign in with Google`.
  - `dead emailed link shows the server text` — `This leader link no longer works. Sign in again to keep going.`; no `Ask for a new one` anywhere in `dist/Code.gs`.
  - `not on the leader list names the address and shows the note` — leader page after a refused
    `signin` with `wrongAccount: true`: shows `Google signed you in as nobody@example.test, which isn't on the ward leader list.`,
    then `Wrong account?` note, then Sign in with Google (when set) and the email box; no `Use a different account`.
  - Sign-in project page: `ok` state shows `Signed in as …`, the button, `The button works for 5 minutes.`, then the `Wrong account?` note; no `Not you?`, no `Use a different account`; `blank` state shows the note and the leader-page line.
  - The address in the refusal appears only in that answer: not in Log (the existing `addrTag_` log line stays).
- [ ] **Step 2:** run those test files → FAIL.
- [ ] **Step 3:** Implement with the exact copy from Global Constraints. All text via `textContent` / existing `el()` (no innerHTML of the email).
- [ ] **Step 4:** `npm run gp:test` → pass. Commit `google-portal 2.12.1: clearer sign-in-again screen and wrong-account note`.

### Task 3: Settings `sheet_viewers` kept by Sync sharing

**Files:**
- Modify: `google-portal/apps-script/00-config.js` (`SETTINGS_ROWS` entry after `settings_manual_url`, `TEXT_SETTINGS`, `FIELD_NOTES`, `GP_VERSION = 'phase-2.12.1'`)
- Modify: `google-portal/apps-script/12-setup.js` (`gpMenuSyncSharing`, `healthLines_`, the upgrade as for 2.12's rows)
- Test: new `test/sheet-viewers.test.mjs`; update `test/field-notes.test.mjs` / version tests if they pin the list.

**Interfaces:**
- Produces: `sheetViewers_(s) -> {emails: string[], bad: string[]}` in `12-setup.js`:
  `splitList(s.sheet_viewers)`, normalized, de-duplicated; `isEmail` ones in `emails`, the rest
  (clipped to 80 chars) in `bad`.
- In `gpMenuSyncSharing`: each `emails` entry not already in `sheetWant` is added as `'reader'`
  (Service Sheet only). Summary line: `Extra viewers (sheet_viewers): N kept.` and, when `bad`,
  a problem `sheet_viewers: skipped, not email addresses: <list>.`. Check health prints the same
  problem. Viewers are never added to request folders, the System Sheet or the portal folder, and
  get no leader link, email or leader-page access (they are not read by `leaders_()`).

- [ ] **Step 1: Write failing tests:** `viewer kept as reader on Service Sheet`, `viewer not removed on a second sync`,
  `viewer never on System Sheet / folders`, `bishopric member in sheet_viewers stays writer`,
  `owner in sheet_viewers untouched`, `bad and duplicate entries named once in summary and Check health`,
  `blank sheet_viewers = today's sharing`, `viewer cannot use requestLeaderLink` (answers like any
  non-leader), `upgrade adds sheet_viewers as plain text with its FIELD_NOTE`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npm run gp:test` → pass. Commit
  `google-portal 2.12.1: sheet_viewers kept by Sync sharing`.

### Task 4: Docs, Help rebuild, dist

**Files:**
- Modify: `google-portal/LEADER-GUIDE.md` (Signing in group: bookmark the leader page; it stays signed in while used at least once every 90 days, up to 10 devices; the signed-out screen; the wrong-account advice)
- Modify: `google-portal/SETTINGS-MANUAL.md` (`sheet_viewers` entry: "for a helper who only needs to read the Sheet, e.g. someone checking the setup"; not a leader)
- Modify: `google-portal/SETUP-GUIDE.md` ("If you already run 2.12" box: paste both Code.gs files (main and sign-in project, since the sign-in page changed), Save, Deploy > Manage deployments > New version on both, run the upgrade/Set up once for the new row, Make hub files; note: a leader's Leaders-tab Email must be their Google account's main address for Sign in with Google — an alias such as a second domain won't match)
- Modify: `CLAUDE.md` (a `**2.12.1 (decision 41; plan …, spec …):**` paragraph after 2.12, same style)
- Regenerate: `google-portal/dist/**` via `npm run gp:build`

- [ ] **Step 1:** Edit docs. **Step 2:** `npm run gp:build` then `npm run gp:build:check` → up to date.
- [ ] **Step 3:** Full verification (below) → all green. Commit `google-portal 2.12.1: docs, CLAUDE.md, dist`.

## Verification (run from the worktree root)

`npm run gp:build:check`, `npm run gp:test`, `npm test`, `npm run typecheck` — all must pass.
