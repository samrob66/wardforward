# google-portal 2.12.4: meals open on Pick days, and Pick days comes first (fix) — plan

Spec: `docs/superpowers/specs/2026-12-02-google-portal-pick-days-first-design.md` (approved 2026-12-02).
Pages only; GP_VERSION unchanged. Run by the orchestrator skill (one implementer, one reviewer).
Branch `claude/gp-2124-pick-days-first`, cut from origin/main 34a11ea.

## Where the code is

- `google-portal/pages/leader.html`
  - `blankForm` (~line 2518): `how: 'days'` for a new post (2.10). Unchanged.
  - `toForm` (~line 2589): `how: dates.length > 1 ? 'days' : 'once'`. A zero-date Draft (e.g. Make
    opportunity's meals drafts; its non-meal drafts carry one date) therefore opens on Once. The comment above it (~line
    2548) says "An existing post opens in Once (one date) or Pick days, never guessed back into
    Every week."
  - The How often segmented control (~line 2955): `[['once', 'Once'], ['days', 'Pick days'],
    ['week', 'Every week']]`, a `div.gp-segc` `role="radiogroup"`. Check how arrow keys move
    between its buttons (they must follow DOM order after the change; if the handler uses a
    hard-coded order list, update it too).
- Tests live in `google-portal/test/` (`leader-dom.mjs` `openLeader` drives the real page in a
  fake DOM; `leader-meals.test.mjs`, `leader-page.test.mjs` show how a post is opened for Edit
  and how the form is read).

## Task 1 — failing tests (new file `google-portal/test/leader-pick-days-first.test.mjs`)

Through `openLeader` (as the existing leader tests do), assert:

1. A zero-date **meal** Draft (as Make opportunity makes it: Draft, hidden, category
   `meals-new-moms`, no slots/dates) opened for Edit shows When on **Pick days** (the `days`
   button is the checked one / `aria-checked="true"`, and the Pick days calendar is shown).
2. A zero-date **non-meal** Draft "From a request" opens on **Pick days** too.
3. A post with exactly **one** date opens on **Once**, with that date.
4. A post with **several** dates opens on **Pick days** with all of them.
5. **New** still starts on Pick days.
6. The How often control's buttons are, in DOM order, **Pick days, Once, Every week** (labels
   unchanged), and arrow-key movement (Right/Down from Pick days) goes to Once, then Every week,
   if the page implements arrow keys on this control (test what exists; don't invent behaviour).
7. Switching to Once on a zero-date post still works (no date chosen; Once shows its empty date
   field) — regression guard for the `if (x[0] === 'once' && !f.one)` line.

Use invented data only (no real names or addresses). Run `npm run gp:test` and see 1, 2 and 6
fail; commit the tests.

## Task 2 — the fix (`google-portal/pages/leader.html` only)

1. `toForm`: `how: dates.length === 1 ? 'once' : 'days'`. Update the comment above it: an existing
   post opens on Once only for exactly one date; no dates or several open on Pick days; never
   guessed into Every week.
2. Reorder the control to `[['days', 'Pick days'], ['once', 'Once'], ['week', 'Every week']]`
   (and any order list a keyboard handler uses). No CSS or label change.
3. No change to `blankForm`, the API, gp.css, gp.js or any other page. Busy-buttons scan
   (`test/busy-buttons.test.mjs`) and Sheets-call guard (`test/sheets-call-counts.test.mjs`)
   unchanged and green.

Fix any existing test that asserted the old order or the old zero-date behaviour, saying which in
the report. Commit.

## Task 3 — guides

- `google-portal/LEADER-GUIDE.md`:
  - The When list (~line 163): say it starts on **Pick days** (a new opportunity, and a draft
    with no dates yet such as a meals draft); tap **Once** or **Every week** to change it; list
    the bullets in the new order **Pick days**, **Once**, **Every week**.
  - "Change a post" (~line 194): it opens in **Once** only for a post with one date; otherwise in
    **Pick days**.
  - Check the Make opportunity / Meals sections (~lines 430–495) and say, where they describe
    editing a draft or adding dates, that it opens on Pick days (keep it short; don't rewrite).
- `google-portal/SETUP-GUIDE.md`: a new **"If you already run 2.12.3"** box above the 2.12.3 box
  (same shape as it): meals drafts (and any draft with no dates) now open on Pick days, and Pick
  days is the first of the three choices; only the leader page changes, no Set up or Install
  triggers; steps: paste the new main `Code.gs` (section 2, steps 12–14) and Save; Deploy > Manage
  deployments > pencil > New version > Deploy; Service Portal > Make hub files and give the hub
  owner the new `leader.html`; to check: open a meals draft's Edit and see Pick days selected and
  first; if Settings **leader_guide_url** points to a Leader Guide PDF, remake it from the new
  LEADER-GUIDE.md. Also update any other SETUP-GUIDE line that lists the three choices in the old
  order (e.g. ~line 512 "Every week / Pick days" is fine as history; change only lists that
  describe the current control).
- Commit.

## Task 4 — build, CLAUDE.md, verify

1. `npm run gp:build` (the leader page and Help change, so `google-portal/dist/` changes); commit
   the generated `dist/`.
2. `CLAUDE.md`: add a **2.12.4** paragraph after the 2.12.3 one, in its style: "(bug fix to
   decision 34's Pick days default; plan `docs/superpowers/plans/2026-12-02-google-portal-2.12.4-pick-days-first.md`,
   spec `docs/superpowers/specs/2026-12-02-google-portal-pick-days-first-design.md`):" then what
   changed (`toForm` opens on Once only for exactly one date, so Make opportunity's zero-date
   drafts, meals included, open on Pick days; the How often control is Pick days, Once, Every week
   in DOM order; LEADER-GUIDE / Help and SETUP-GUIDE's "If you already run 2.12.3" box; the new
   test file). Pages only; GP_VERSION unchanged.
3. Verify, all green: `npm run gp:build:check`, `npm run gp:test`, `npm test`, `npm run typecheck`.
   Commit. Never push or merge.
