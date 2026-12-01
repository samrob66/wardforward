# Google portal 2.9.2: every button shows it's working — Implementation Plan

> Run by the orchestrator skill (one implementer, one reviewer). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Every button or control on every portal page that waits on the Apps Script shows it is
working (disabled, spinner, working label, `aria-busy`, live-region text) until the answer comes,
so nobody clicks twice.

**Architecture:** One shared helper `GP.busy(control, label)` in `google-portal/pages/gp.js`
returns a `done()` that restores the control; CSS for the spinner lives in `gp.css`. Every
click/submit/change handler that calls the script (`GP.call`, or the leader page's own `call`)
wraps the call with it. Pages are inlined into `dist/Code.gs` by `build.mjs` and into the hub
files by Make hub files, so no other wiring is needed.

**Tech Stack:** plain ES5 browser JS (no build step beyond inlining), CSS, Vitest in Node with
`node:vm` and hand-made DOM fakes (pattern: `google-portal/test/gp-helpers.test.mjs`).

**Spec:** `docs/superpowers/specs/2026-11-30-google-portal-busy-buttons-design.md` (decision 33).

## Global Constraints

- Pages only: no change to `apps-script/` behaviour, the API, columns, emails or `GP_VERSION`
  (`GP_BUILD` changes through the build, as usual).
- `google-portal/dist/` is generated and committed: run `npm run gp:build`, never hand-edit;
  `npm run gp:build:check` must pass.
- `gp.js` stays ES5-style (`var`, `function`), as today; it must never contain `</script`.
- Data reaches the page only through `textContent`, never HTML (the label too).
- Working labels (exact): "Publishing…", "Saving…", "Approving…", "Confirming…", "Signing up…",
  "Sending…", generic "Working…". Slow suffix after 8 seconds: " still working…" (so
  "Publishing… still working…"). Use the single character `…` (U+2026).
- No timeout ever cancels or changes the request itself.
- Links that only navigate are unchanged; calls made on page load or in the background (not by a
  person's click) are unchanged.
- Spinner respects `prefers-reduced-motion: reduce` with a non-moving cue (e.g. a static dot or
  "…" mark, no animation).
- No real names or emails of ward members anywhere (code, tests, docs, commits).
- Before reporting: `npm test && npm run typecheck` from the repo root.

## Review Focus

1. **The page replaces the button on success** (e.g. post.html swaps the form for the thanks
   sentence; leader page re-renders): `done()` on a detached or replaced control must not throw
   and must not resurrect old state. Test: `done()` after the node is detached is a no-op-safe
   call.
2. **`done()` called twice** (success path then a `.finally`-style path, or error after a
   relink `{ handled: true }` throw): second call is harmless and the 8-second timer is cleared
   (no "still working…" appearing on a restored button later). Test in Task 1.
3. **A control that was already disabled before busy** (e.g. a Publish button disabled until the
   form is valid): `done()` restores *its* disabled state, not `false`. Test in Task 1.
4. **Enter in a form while busy:** the leader full-screen form and the public sign-up/email forms
   must not send a second call by Enter. Test per page in Task 2 and Task 1
   (`GP.isBusy`).
5. **Leader relink path:** `call()` throws `{ handled: true }`; the busy control must still be
   restored (the page stays as it is, form and all). Covered by wrapping in a then/catch that
   always calls `done()`; test in Task 2.

---

### Task 1: `GP.busy` helper and spinner CSS

**Files:**
- Modify: `google-portal/pages/gp.js` (new section after "talking to the script"; export in the
  returned object near `call: call`)
- Modify: `google-portal/pages/gp.css` (`.gp-busy` and spinner, reduced-motion rule, a
  visually-hidden live region class if none exists)
- Test: `google-portal/test/busy-buttons.test.mjs` (new; reuse the `loadGP`/`FakeNode` pattern
  from `test/gp-helpers.test.mjs`, extended with `disabled`, `classList`-free `className`,
  `removeAttribute`, `parentNode`, and fake timers via `vi.useFakeTimers()` passed into the vm
  context as `setTimeout`/`clearTimeout`)

**Interfaces:**
- Produces:
  - `GP.busy(control, label) -> done` — `control` is a button, checkbox or select element (or
    null/undefined, then a no-op `done`); `label` a string (default `'Working…'`). Effects on
    call: remembers `disabled`, the label text and `aria-busy`; sets `disabled = true`,
    `aria-busy="true"`, adds class `gp-busy`; for a `BUTTON`/`input[type=submit|button]` replaces
    its visible text with a spinner span (`class="gp-spin"`, `aria-hidden="true"`) plus the label
    (for inputs: `value`); for a checkbox/select leaves its text alone. Writes the label into one
    shared polite live region (`role="status"`, `aria-live="polite"`, visually hidden, created on
    first use and appended to `document.body`). After 8000 ms, if not done, the label becomes
    `label + ' still working…'` (button text and live region). `done()` clears the timer,
    restores the original children/value, `disabled` and `aria-busy` exactly, removes `gp-busy`,
    and is safe to call twice or after the control left the page.
  - `GP.isBusy(control) -> boolean` — true while a `busy` is outstanding on it (so a second
    click or Enter can return early).
  - `GP.busyCall(control, label, promiseFn) -> Promise` — convenience: if `isBusy(control)`
    returns a promise that never fires the handler twice (resolve `undefined` without calling
    `promiseFn`); otherwise `busy`, then `promiseFn()`, and `done()` on settle (both outcomes),
    passing through the result / rethrowing the error.
  - `GP.BUSY_SLOW_MS = 8000`.
  - `GP.LABELS = { publish: 'Publishing…', save: 'Saving…', approve: 'Approving…', confirm:
    'Confirming…', signup: 'Signing up…', send: 'Sending…', work: 'Working…' }`.

- [ ] **Step 1: Write the failing tests** in `test/busy-buttons.test.mjs`:
  - `busy disables, labels and marks aria-busy`: after `GP.busy(btn, 'Publishing…')`,
    `btn.disabled === true`, `btn.getAttribute('aria-busy') === 'true'`, `btn.textContent`
    contains `'Publishing…'`, a child has class `gp-spin`, live region text is `'Publishing…'`.
  - `done restores label and state on success and on failure`: via `GP.busyCall` with a
    resolving and a rejecting promise; after settle the text equals the original
    (`'Publish'`), `disabled === false`, `aria-busy` absent, no `gp-busy` class; the rejection
    still reaches the caller.
  - `done keeps a control that was disabled before` (Review Focus 3).
  - `second click while busy sends no second call`: `busyCall` twice on the same button; the
    `promiseFn` spy is called once.
  - `slow answer adds still working after 8 seconds`: fake timers, advance 7999 → no suffix;
    advance 1 → `'Publishing… still working…'`; after `done()`, advance more → text stays
    `'Publish'` (Review Focus 2).
  - `done twice and done after detach are harmless` (Review Focus 1, 2).
  - `checkbox keeps its label`: `busy` on an `INPUT type=checkbox` disables and sets aria-busy
    without touching any text.
  - `default label is Working…` and `null control gives a no-op done`.
  - `gp.css has a reduced-motion rule for the spinner`: read `pages/gp.css`, expect
    `/@media \(prefers-reduced-motion: reduce\)[^}]*\.gp-spin/` (or equivalent nested match) and a
    `.gp-spin` animation outside it.
- [ ] **Step 2: Run** `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/busy-buttons.test.mjs` from the repo root — expect FAIL (`GP.busy` undefined).
- [ ] **Step 3: Implement** the interfaces above in `gp.js` and the CSS in `gp.css` (spinner:
  a small `border`-ring `::before`/span with `@keyframes gp-spin` rotate; under reduced motion,
  no animation and a static cue). Use only `createElement`/`textContent`/`appendChild` — no
  `innerHTML`.
- [ ] **Step 4: Run** the same command — expect PASS; then `npm run gp:test` — expect all pass.
- [ ] **Step 5: Commit** `google-portal 2.9.2: GP.busy, the shared working-on-it helper`.

### Task 2: Use it on every page

**Files:**
- Modify: `google-portal/pages/leader.html`, `post.html`, `confirm.html`, `me.html`,
  `serve.html`; `hub-sections.html` only if it calls the script from a click (today it does not).
- Test: `google-portal/test/busy-buttons.test.mjs` (page tests), plus existing page tests must
  stay green.

**Interfaces:**
- Consumes: `GP.busy`, `GP.busyCall`, `GP.isBusy`, `GP.LABELS` from Task 1.

Which calls get it (from `grep -n "call(" pages/*.html` at 0e2d263; re-check line numbers):
- **leader.html** — every call started by a person's click/submit/change:
  `requestLeaderLink` (Email me a leader link: Sending…), `signin` only if started by a click
  (it runs on load from the pass: leave it), `signOutEverywhere` and Sign out on this device
  (Working…), `preapproveAdd` (Saving…), `preapproveClear` (Working…), `savePost` from the
  full-screen form (Publishing… for publish/new, Saving… for edit/draft — choose by the form's
  mode), `savePost` close (Working…), `setShowOnServe` and `setProgress` (checkbox controls,
  Saving…), `removeSignup` (Working…), approve/decline in Volunteers (`decideVolunteer`,
  Approving… / Working…), the request inbox actions if any, and any other click-started call
  found. Existing ad-hoc `x.disabled = true` code in those handlers is replaced by the helper
  (no double bookkeeping). Load-time and background calls (`whoami`, `waiting`, `needsHelp`,
  `listForms`, `listVolunteers`, `listPosts`, `getPost`, `preapproveCount`, `deviceLink`,
  background `signOutDevice`) are unchanged.
- **post.html** — Sign up (`signup`: Signing up…). The follow-up `post` reload after it is part
  of the same wait.
- **confirm.html** — the action button (`kind.action`: Confirming… for confirm, Working… for
  others such as cancel/withdraw; use the kind's own word if one fits).
- **me.html** — Email me my link (`requestMeLink`: Sending…), Resend confirmation
  (`resendConfirm`: Sending…), Cancel (`cancelMine`: Working…).
- **serve.html** — only the load call today; unchanged unless a click calls the script.

- [ ] **Step 1: Write the failing guard test** `every click-started script call is wrapped`: for
  each page file, find each `GP.call(` / `call(` occurrence inside a function registered with
  `addEventListener('click'|'submit'|'change'` or an `onclick`/`onsubmit`/`onchange` property,
  and assert the same handler body uses `GP.busy` or `GP.busyCall`. A small allow-list (with a
  one-line reason each) names handlers that are not a person's wait (e.g. the background
  `signOutDevice`). If a precise parser is impractical, use a pragmatic text scan per handler
  block; document its limits in the test's header comment.
- [ ] **Step 2: Write behavioural page tests** using the existing page-test harness (see how
  `test/pages.test.mjs`, `test/me.test.mjs`, `test/leader-page.test.mjs` load pages and stub
  `GP.call`/fetch): at least post.html Sign up (button disabled with "Signing up…" while the
  stubbed call is pending; a second click sends no second call; restored after a rejected call),
  me.html Email me my link, confirm.html action, and leader.html Publish in the full-screen form
  including Enter-to-submit while busy (Review Focus 4) and the relink `{ handled: true }` path
  restoring the button (Review Focus 5). If a page's existing harness can't drive clicks, extend
  it minimally rather than inventing a second harness.
- [ ] **Step 3: Run** `npm run gp:test` — expect the new tests FAIL.
- [ ] **Step 4: Wrap the calls** listed above. Errors still show as they do today; on success a
  page that replaces the control keeps doing so (calling `done()` before or after the swap is
  fine because `done` is safe on detached nodes). Forms: the submit handler returns early when
  `GP.isBusy(submitButton)`, after `preventDefault()`.
- [ ] **Step 5: Run** `npm run gp:test` — expect PASS.
- [ ] **Step 6: Commit** `google-portal 2.9.2: every script-calling button shows it's working`.

### Task 3: Build, docs, full verification

**Files:**
- Regenerate: `google-portal/dist/Code.gs` (and `dist/signin/` only if the build changes it) via
  `npm run gp:build`.
- Modify: `CLAUDE.md` (Google-only portal section: a short **2.9.2 (decision 33; plan …, spec …)**
  note after the 2.9.1 note: `GP.busy` / `GP.busyCall` in gp.js, every click-started script call
  wrapped, 8 s "still working…", reduced motion, pages only, GP_VERSION unchanged).
- Modify: `google-portal/SETUP-GUIDE.md` (an upgrade box "If you already run 2.9.1", above the
  2.9.1 box, in the same style: paste the new Code.gs, Deploy > Manage deployments > New version,
  run Service Portal > Make hub files and replace the hub's page files, then click Publish once
  and see the spinner; nothing else changes).
- Modify: `google-portal/README.md` and `google-portal/LEADER-GUIDE.md` only if they list
  versions/behaviour where a one-line mention belongs (LEADER-GUIDE: "buttons show Working… while
  the portal answers; wait for it").
- Modify: the spec's decision list if the project keeps decisions in the spec of record (check
  how decision 32 was recorded in `docs/superpowers/specs/2026-11-24-google-only-alternative-design.md`
  §12 and add decision 33 the same way).

- [ ] **Step 1:** `npm run gp:build`, then `npm run gp:build:check` — clean.
- [ ] **Step 2:** Docs edits above.
- [ ] **Step 3:** From the repo root: `npm test && npm run typecheck` — all pass; note the
  Workers and google-portal counts for the report.
- [ ] **Step 4: Commit** `google-portal 2.9.2 docs and build: busy buttons, decision 33`.
- [ ] **Step 5:** In the report, list (a) DRAFT-11 test-plan rows: one per button family (leader
  Publish, Edit Save, Approve, pre-approve Add, Show on Serve tick, Remove sign-up, Sign out;
  public Sign up, Confirm my email, Email me my link, Resend, Cancel), each "click once: the
  button greys out with a spinner and '<label>'; clicking again does nothing; when the answer
  comes it returns (or the page moves on)", plus one reduced-motion row and one "wait over 8
  seconds: still working…" row; (b) Sam's steps after merge (paste Code.gs, new deployment
  version, Make hub files, update hub pages).

### Task 4 (scope addition, coordinator 2026-11-30): `theme_background_position`

Sam: "the background image on the leader portal needs to be moved down so you can see the
lambs". The band (`body::before` in `gp.css`, `background-position: center`, `cover`) shows only
the picture's middle. This task changes the Global Constraints above for itself only: it adds a
Settings row, so **GP_VERSION goes from `phase-2.9` to `phase-2.9.2`** and `ensureUpgraded_` adds
the row (as 2.9 did for the christmas_card_* rows).

**Files:**
- Modify: `google-portal/apps-script/00-config.js` (GP_VERSION; Settings default row
  `['theme_background_position', '', '<note>']` after `theme_background_url`; FIELD_NOTES entry:
  'Optional: which part of the background picture shows in the top band.', 'Blank: the middle
  (center).', 'Example: bottom, top, center or a percent such as 85%' — wording may be tightened)
- Modify: `google-portal/apps-script/10-web.js` (`themeOf_` reads and checks it; `themeHead_`
  emits it), `08-api-public.js` (wherever theme is handed to hub pages, so the hub copies get it
  too), `12-setup.js` (upgrade adds the row as plain text; Check health already lists
  `themeOf_(s).problems`), `pages/gp.css` / `gp.js` only if the hub path applies the theme
  client-side.
- Test: a new or the existing theme test file (`google-portal/test/theme.test.mjs`).

**Interfaces:**
- `themeOf_(s)` gains `t.backgroundPosition` (string, `''` when blank or bad). Accepted
  (trimmed, case-insensitive for words): `top`, `center`, `bottom`, or a whole or decimal percent
  0–100 followed by `%` (`0%`, `85%`, `100%`, `12.5%`). Anything else → `''` and the problem
  line `theme_background_position must be top, center, bottom or a percent from 0% to 100%; it
  is ignored.`
- Applied value: `background-position: center <value>` on the band, on every page (exec pages
  and hub pages), only when a picture is set; blank → no rule (today's `center`).

- [ ] **Step 1: Failing tests:** `bottom` → head CSS contains `background-position: center
  bottom`; `85%` → `center 85%`; blank → no `background-position` override; `101%`, `-5%`,
  `left`, `bottom; color:red`, `85` (no %), `</style>` → ignored with the problem line (and
  nothing of the bad value in the page); hub page data carries it the same way; upgrade from a
  `phase-2.9` sheet adds the row (plain text) with its FIELD_NOTES note and keeps existing rows;
  Check health shows the problem line for a bad value.
- [ ] **Step 2:** Run `npm run gp:test` — new tests fail.
- [ ] **Step 3:** Implement as above.
- [ ] **Step 4:** `npm run gp:test` — pass; `npm run gp:build`.
- [ ] **Step 5:** Docs: SETUP-GUIDE 2.9.2 upgrade box gains "set theme_background_position to
  bottom to show the bottom of your picture" and the box says Set up / the upgrade adds the row;
  the Settings reference (where theme_* rows are documented) gets the row; CLAUDE.md 2.9.2 note
  mentions it and the GP_VERSION bump; decision 33 record mentions it. Report gains a DRAFT-11
  row: "Settings theme_background_position = bottom: the top band shows the bottom of the
  picture on the leader page and the public pages; a bad value is ignored and Check health names
  it".
- [ ] **Step 6: Commit** `google-portal 2.9.2: theme_background_position for the top band`.

### Task 5 (scope addition, coordinator 2026-11-30): FIELD_NOTES that disagree with the code

Notes only; no behaviour change. `origin/main` moved to a585feb (docs only:
`google-portal/SETTINGS-MANUAL.md` plus one line each in SETUP-GUIDE and LEADER-GUIDE): **rebase
the branch onto origin/main before the final verification and report** (then `npm run gp:build`
if needed and re-run everything).

**Files:** `google-portal/apps-script/00-config.js` (FIELD_NOTES), `google-portal/SETUP-GUIDE.md`
§9, `google-portal/SETTINGS-MANUAL.md` (keep in step wherever it repeats these notes), rebuilt
`dist/`.

1. Categories **Also warn**: the note says "Blank: only the coordinators (or owners)". The code
   warns only Coordinators plus Also warn, so with both blank nobody is warned. Say that (check
   the fill-warning code to confirm before writing).
2. Settings **ward_prefix**: no script, page or build reads it. Call it a label for the ward's
   own reference (confirm with a grep first).
3. Leaders **Calling**: the note says the match is "exact", but matching ignores capitals. Say
   that (confirm in the matching code).
4. SETUP-GUIDE §9 says the Volunteers tab is bishopric-only; since 2.5 every leader sees it. Fix
   it.

- [ ] Step 1: confirm each claim in code; if any is not true, stop and report it as Blocked.
- [ ] Step 2: edit the notes and docs; update any test that pins the old note text (FIELD_NOTES
  are rewritten by Set up and the upgrade, so the new text reaches sheets with the 2.9.2 upgrade).
- [ ] Step 3: `npm run gp:build`, `npm run gp:test`.
- [ ] Step 4: Commit `google-portal 2.9.2: field notes match the code`.
