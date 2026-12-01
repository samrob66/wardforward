# Google-only portal 2.10.1: a tidier Volunteers tab — Implementation Plan

> Built by the orchestrator skill (one implementer, one reviewer). Steps use checkbox (`- [ ]`) syntax.

**Goal:** On the leader page's Volunteers tab, drop the Sort control, let the filter chips wrap,
show each volunteer on one line (name, status, email), and open a row to see that volunteer's
upcoming and past sign-ups, details and actions.

**Architecture:** `apiListVolunteers_` (`google-portal/apps-script/09-api-leader.js`) already reads
every sign-up; it adds each volunteer's visible sign-ups (`upcoming`, `past`) to the same answer,
filtered by the same post rule `apiListPosts_` uses. `drawVolunteers` in
`google-portal/pages/leader.html` draws one-line rows that open (one at a time) as disclosure
buttons. The tab's new CSS lives in a `<style>` block in `leader.html` itself so `gp.css` stays
byte-identical and only `leader.html` changes on the hub.

**Tech Stack:** Google Apps Script (plain ES5-style JS), Vitest in Node with in-memory Google fakes
(`google-portal/test/`), `npm run gp:build` → committed `google-portal/dist/`.

**Spec:** `docs/superpowers/specs/2026-12-01-google-portal-volunteers-tab-design.md` (decision 35).

## Global Constraints

- No Sheets column, Settings row, FIELD_NOTES or `GP_VERSION` change (stays `phase-2.10`).
- `gp.css` and every page other than `leader.html` stay byte-identical (Sam replaces only
  `leader.html` on the hub).
- Fail closed: a sign-up appears in a volunteer's lists only when its post passes
  `canSeePost(lc.access, p) || canEditPost(lc.access, lc.email, p)` (the `apiListPosts_` rule).
  A missing post or slot → the sign-up is left out.
- `item.email`, `decidedBy`, `decidedAt`, `actions` still only when `lc.access.isApprover`
  (unchanged). The new lists never carry an email, name of another person, private details or
  sign-up id.
- No extra Sheets read per row or per volunteer: build the lists from the `d.posts`, `d.slots`,
  `d.signups` already in hand.
- Never real member data in code, tests, fixtures or commits: fixture names are `… Example` /
  `@example.test` as the suite already does.
- `dist/` is generated: change sources, run `npm run gp:build`, commit `dist/`.
- Every click-started call stays inside `GP.busyCall` (the existing `act()` does this);
  `test/busy-buttons.test.mjs` must stay green.

## Review Focus

1. A leader who sees no posts at all (e.g. a plain Org editor of another organization) opens a
   row: `upcoming` and `past` are empty, and the opened row says "No sign-ups you can see."
   rather than an empty box — test in Task 1 (server) and Task 2 (page).
2. Sign-ups on a **Cancelled** post, or with status Cancelled / Removed / Withdrawn / Lapsed, never
   appear (past or upcoming) — Task 1.
3. A long email on a 360 px screen doesn't push the status off the line: the email cell has
   `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap`, name and chip
   are `flex: none` — Task 2 asserts the CSS rule text exists in the built page.
4. The legacy answer (`fromOldVolunteers`, Sam's pre-2.4 script) has no `upcoming`/`past`: opening
   a row still works and shows details and actions, no "undefined" — Task 2.
5. After an action from an opened row (Approve etc.) the list re-renders; the same row must not
   throw if the volunteer is now filtered out, and the open row is remembered by `vid` only while
   it is still shown — Task 2.

---

### Task 1: Server — each volunteer's visible sign-ups in `listVolunteers`

**Files:**
- Modify: `google-portal/apps-script/09-api-leader.js` (`apiListVolunteers_`, ~line 948)
- Modify: `google-portal/test/call-counts.mjs`, `google-portal/test/sheets-call-counts.test.mjs`
- Test: `google-portal/test/volunteers-tab.test.mjs` (new)

**Interfaces:**
- Produces: each `listVolunteers` item gains
  `upcoming: [{title, date, start, role, status, child}]` and `past: [same]`, for every leader
  (approver or not). `status` is `'confirmed' | 'waiting_approval' | 'waiting_email'` (from
  `Confirmed` / `Waiting-approval` / `Waiting-email`); `start` is the slot's Start or `''`;
  `child` is `Child first name` trimmed or `''`. `upcoming` = slot Date ≥ `todayLocal_()`, sorted
  by date then start ascending; `past` = earlier, sorted by date then start descending, **all** of
  them (the page truncates to 10). Only `ACTIVE_SIGNUP_STATUSES`; post Status ≠ `Cancelled`; post
  visible by the Global Constraints rule. `upcomingCount`, `firstSignup`, `children` unchanged.

- [ ] **Step 0: Measure the base.** Before changing `09-api-leader.js`, add a `'listVolunteers'`
  action to `test/call-counts.mjs` (one execution through `dispatch_` as the bishopric with a warm
  cache, like `listPosts`) and record its total and lock count. Add it to `MEASURED` in
  `sheets-call-counts.test.mjs` with a comment "measured on 8e4270e before 2.10.1"; do not add it
  to `BEFORE` and keep the "every action is cheaper than before 2.10" test limited to the actions
  that have a `BEFORE` entry. Add `it('listVolunteers does not grow in 2.10.1')` asserting
  `got.listVolunteers.total <= MEASURED.listVolunteers.total` exactly (no 10%).

- [ ] **Step 1: Write the failing tests** in `test/volunteers-tab.test.mjs`, reusing the fixture
  style of `test/approvers-preapprove.test.mjs` (`busyWard`-like setup, `linkFor`, `plain`), with
  two organizations and posts on both:
  - `upcoming and past, in order, active only`: a volunteer with a future Confirmed, a future
    Waiting-approval (child `Ana`), a past Confirmed two dates, a Cancelled, a Withdrawn, a
    Lapsed, a Removed, and one on a Cancelled post → `upcoming` equals
    `[{title, date: soonest, …, status: 'confirmed', child: ''}, {…, status: 'waiting_approval', child: 'Ana'}]`
    in date order; `past` is the two past ones most recent first; nothing else.
  - `bishopric sees every post's sign-ups; another organization's Org editor sees only its own`:
    the second leader's item for the same volunteer has only the sign-ups on posts of its
    organization (and none when it sees none: `upcoming: [], past: []`).
  - `lists carry no addresses or ids`: `JSON.stringify(item.upcoming.concat(item.past))` does not
    contain `@`, `Sign-up id` values or `Private details` text; the keys of each entry are exactly
    `['title','date','start','role','status','child']`.
  - `emails still only to approvers`: non-approver items have no `email`, `decidedBy`, `actions`
    keys (as today).

- [ ] **Step 2: Run** `cd google-portal && npx vitest run --config vitest.config.mjs test/volunteers-tab.test.mjs` — FAIL (no `upcoming`).

- [ ] **Step 3: Implement** in `apiListVolunteers_`: compute `canSee(postId)` once per post
  (memo object keyed by Post id) with the Global Constraints rule; for each known volunteer, map
  `k.signups` through that filter into the entry shape and split by `todayLocal_()`. Put the
  helper as `volunteerSignupLists_(signups, postsById, slotsById, canSee, today)` →
  `{upcoming, past}` in the same file.

- [ ] **Step 4: Run** the new file, `test/approvers-preapprove.test.mjs` and
  `test/sheets-call-counts.test.mjs` — PASS.

- [ ] **Step 5: Commit** `google-portal 2.10.1: listVolunteers carries each volunteer's visible sign-ups`
  (include this plan file in the first commit).

### Task 2: Page — one-line rows that open, chips that wrap, no Sort

**Files:**
- Modify: `google-portal/pages/leader.html` (`drawVolunteers`, `state.vol`, ~lines 984–1155; a new
  `<style>` block right after `<!-- GP:CSS -->`)
- Test: `google-portal/test/leader-page.test.mjs` (Volunteers describe block, ~lines 690–800 and
  the `BISHOPRIC` / `ANY_LEADER` fixtures; give some fixture volunteers `upcoming` / `past`)

**Interfaces:**
- Consumes: Task 1's `upcoming` / `past` (absent on the legacy answer).

Design (what each row is):
- Row = `div.gp-vrow` holding a `button.gp-vhead` (`type=button`, `aria-expanded`,
  `aria-controls` → the panel id) containing `span.gp-vname`, `GP.statusChip(v)`,
  `span.gp-vmail` (only when `res.canSeeEmails && v.email`) and a chevron (`GP.icon` of an
  existing chevron icon, or a `span.gp-vchev` with `aria-hidden="true"`). Flex, `nowrap`; name and
  chip `flex: none`; email `flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap`.
- Panel = `div.gp-vpanel` (`id`, `hidden` unless open). Opened it shows, in order:
  **Upcoming** heading + list (`title — Sat, Dec 12[, start] · role[ · for Ana]`, plus
  " · waiting for approval" / " · email not confirmed" for those statuses); **Past** heading +
  the first 10 of `past` and a `Show all (N)` button when more (local, no call); "No sign-ups you
  can see." when both are empty (only when the answer has the lists); then a details line: first
  sign-up (title, date), and for approvers "approved by / decided by … , when" as today, and the
  children ("Children: Ana, Mateo") when any; then the action buttons from today's
  `actionButtons(v, out)` and the `out` message box.
- One row open at a time: `state.vol.open = vid`; opening another closes the first; tapping the
  open one closes it. Kept across filter / search redraws while the row is shown.
- Remove the Sort `<select>`, its label, `vs.sort` and the client-side sort: rows show in the
  answer's order (server: `VOLUNTEER_LIST_ORDER`, then name), filtered. Search box and chips stay;
  the chips' container wraps (`flex-wrap: wrap`, no `overflow-x`), so all six show at 360 px.
- Remove the old row meta line and the `gp-vkids` list (their content moved into the panel).
- Copy at the top updates to: approvers "Everyone who has signed up. Tap a name to see their
  sign-ups, who decided, and the actions." / others "Everyone who has signed up, with their
  status. Tap a name to see their sign-ups. Emails and actions are for the bishopric and the
  leaders who approve."
- CSS goes in the new `<style>` block in `leader.html`, scoped to `#gp-vlist` and `.gp-vfilters`
  overrides (`flex-wrap: wrap; overflow-x: visible`), and `.gp-vrow2` no longer laid out for a
  Sort label. `gp.css` is not edited.

- [ ] **Step 1: Write the failing tests** (rewrite the existing Volunteers tests to the new shape;
  keep their names where they still apply):
  - `no Sort control; the chips wrap`: no node with id `gp-vsort`, no text `Sort`; the built page
    (`buildPage('leader')`) contains a `.gp-vfilters` rule with `flex-wrap: wrap`; all six chip
    labels present.
  - `one line per volunteer`: each `.gp-vrow`'s head button text is name + chip (+ email for
    approvers); no `coming up`, `first:` or `decided by` text outside an open panel; panels are
    `hidden`; head buttons have `aria-expanded="false"`.
  - `opening a row shows upcoming then past, waiting marked, one open at a time`: click Ruth →
    `aria-expanded="true"`, panel visible with Upcoming entries in fixture order, a child's entry
    contains `for Ana`, a waiting one contains `waiting for approval`; click Marcus → Ruth's panel
    hidden again.
  - `past shows 10 then Show all`: fixture with 12 past → 10 entries and `Show all (12)`; click →
    12.
  - `no sign-ups you can see`: a volunteer with `upcoming: [], past: []` → that sentence.
  - `actions inside the opened row, through busyCall`: Approve/Decline/Revoke/Undo buttons are
    only inside the panel; clicking Approve calls `decideVolunteer` `{vid, decision:'approve', k}`
    and the button goes busy (reuse the existing busy assertion at ~line 1250).
  - `answer order kept`: rows appear in the fixture's order (needs approval first), not
    re-sorted by name.
  - `legacy answer`: the 2.3.3 path still opens a row with details and actions and no
    `undefined` text.
  - Update `busy-buttons` expectations only if a call site moved (it should not: `act()` is
    unchanged).

- [ ] **Step 2: Run** `cd google-portal && npx vitest run --config vitest.config.mjs test/leader-page.test.mjs test/busy-buttons.test.mjs test/pages.test.mjs` — new tests FAIL.

- [ ] **Step 3: Implement** the design above in `drawVolunteers`.

- [ ] **Step 4: Run** the same files — PASS. Then `npm run gp:test` — all PASS.

- [ ] **Step 5: Commit** `google-portal 2.10.1: one-line volunteer rows that open; chips wrap; no Sort`.

### Task 3: Build, docs, full verification

**Files:**
- Modify: `google-portal/dist/Code.gs` (generated), `google-portal/LEADER-GUIDE.md` (the
  **Volunteers.** paragraph, ~line 196), `CLAUDE.md` (google-portal section: a `**2.10.1
  (decision 35; plan …, spec …):**` paragraph after 2.10's, a few lines, in the house style).

- [ ] **Step 1:** LEADER-GUIDE: replace "how many sign-ups they have coming up, their first
  sign-up, and the children they signed up, listed under them. Search by name, filter by mark,
  and sort by name or most recent." with one line per person (name, mark, and the address for
  the bishopric and approvers); tap a name to open it: their upcoming sign-ups (soonest first,
  waiting ones marked, a child's name when it's a child's), the last 10 past ones (Show all), first
  sign-up, who decided, children, and the buttons; only sign-ups on opportunities you can see;
  search by name (children too) and filter by mark. Keep the buttons sentence.
- [ ] **Step 2:** CLAUDE.md 2.10.1 note: Sort gone, chips wrap, one-line rows (`button.gp-vhead`,
  `aria-expanded`), panel with `upcoming` / `past` from `listVolunteers` (filter = listPosts'
  rule, active sign-ups only, not on Cancelled posts, past sent whole, page shows 10), CSS in
  `leader.html`'s own `<style>` so only leader.html changes on the hub, `listVolunteers` added to
  the Sheets-call guard, GP_VERSION unchanged.
- [ ] **Step 3:** `npm run gp:build`, then from the repo root: `npm run gp:build:check`,
  `npm run gp:test`, `npm test`, `npm run typecheck` — all PASS. Confirm with
  `git diff --stat 8e4270e -- google-portal/pages` that only `leader.html` changed under `pages/`,
  and that in `dist/Code.gs` only the `leader` page string and the `09-api-leader.js` section and
  `GP_BUILD` changed.
- [ ] **Step 4: Commit** `google-portal 2.10.1: build, LEADER-GUIDE, CLAUDE.md`.
