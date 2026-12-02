# google-portal 2.12.2: instant Make opportunity finds the Service Sheet (plan)

Spec: `docs/superpowers/specs/2026-12-01-google-portal-instant-draft-fix-design.md` (approved
2026-12-01). Bug fix to decision 34 (2.10); GP_VERSION unchanged (`phase-2.12.1`).

**Goal:** `serviceSs_()` (google-portal/apps-script/03-store.js) stops trusting
`SpreadsheetApp.getActiveSpreadsheet()` when the active spreadsheet is not the Service Sheet, so
`gpOnRequestEdit` (installable onEdit on a request spreadsheet) and any other trigger bound to a
non-Service spreadsheet read and write the real Service Sheet.

**Rules:** never sign in to Google or touch real data; `dist/` is generated (`npm run gp:build`),
never hand-edited, and committed; the Sheets-call guard (`test/sheets-call-counts.test.mjs`) may
grow only by the one `openById` in a trigger context whose active spreadsheet is not the Service
Sheet (existing counts unchanged, the growth stated in the test like 2.12.1's); tests first.

## Task 1: failing tests (TDD)

New file `google-portal/test/trigger-active-sheet.test.mjs` (use the existing harness/fakes; extend
`test/fakes.mjs` only as needed so a test can set which spreadsheet `getActiveSpreadsheet()`
returns, including `null`):

1. Active spreadsheet = a request spreadsheet (the meals kind, e.g. `meal-baby-request`, and one
   ordinary request kind with an Opportunity category). Tick Make opportunity on a row and call
   `gpOnRequestEdit` with an edit event for that sheet → a Draft appears in the **Service Sheet's**
   Posts, the request row is marked as before, and no `request edit error` / `draft from request
   error` Log line. Assert the test fails on the current code with `Tab "Posts" is missing` (or
   `Categories`).
2. Active spreadsheet = the System Sheet: `gpOnSheetChange` fired with `e.source` = System Sheet
   bumps only the system stamps (as today) and nothing reads Service tabs from the wrong file; a
   helper that calls `serviceTab_('Posts')` in that context returns the Service Sheet's tab.
3. `gpOnRequestSubmit` with the active spreadsheet = the request spreadsheet (form-submit trigger
   context) still files the answer and sends notices (reads Settings / Categories / Leaders from the
   Service Sheet).
4. Active = Service Sheet → `serviceSs_()` returns it without `openById` (no extra call). Active =
   null (time-driven) → `openById(SERVICE_ID)` as today. `SERVICE_ID` unset + active present (first
   Set up) → the active spreadsheet.

Commit: tests only, failing.

## Task 2: the fix

- `serviceSs_()`: take the active spreadsheet only when `SERVICE_ID` is unset or equals its id;
  otherwise `openById(SERVICE_ID)`. If `SERVICE_ID` is unset and there is no active spreadsheet,
  same error as today. Memoised in `GP_MEMO_.serviceSs` as today.
- `systemSs_()` already opens by `SYSTEM_ID`: leave it.
- Audit every other `getActiveSpreadsheet()` use and trigger entry point: `menuStart_`
  (01-platform.js, owner check), `gpMenuSetUp` (12-setup.js), `gpOnSheetChange` (03b-cache.js),
  `gpOnRequestEdit` / `gpOnRequestSubmit` / `makeDraftsFromRequests_` (11-requests.js), the hourly
  / ten-minute jobs. Menus run only from the Service Sheet (the bound container) so they may keep
  the active spreadsheet; anything reachable from a trigger on another spreadsheet must go through
  `serviceSs_()` / `SERVICE_ID`. Fix any that would misread and note each in the report.
- Run task 1's tests: they pass. Update `test/sheets-call-counts.test.mjs` only if a measured count
  changes, and only for the trigger-context openById.

Commit.

## Task 3: docs, build, verify

- `CLAUDE.md` (repo root): one **2.12.2** line after the 2.12.1 paragraph (decision 42 if the spec
  records decisions; otherwise "bug fix to decision 34"): `serviceSs_` uses the active spreadsheet
  only when it is the Service Sheet (or `SERVICE_ID` is unset), else opens `SERVICE_ID`, so
  `gpOnRequestEdit` makes the Draft at once; GP_VERSION unchanged.
- `google-portal/SETUP-GUIDE.md`: an "If you already run 2.12.1" box: paste the new main
  `Code.gs`, Deploy > Manage deployments > New version; no Set up and no Install triggers needed;
  then tick Make opportunity on a request row and the Draft appears within a few seconds (System
  Log has no `request edit error`).
- Spec decisions list / version notes in the google-portal docs, where earlier fixes recorded them.
- `npm run gp:build`, then from the repo root: `npm run gp:test`, `npm test`,
  `npm run gp:build:check`, `npm run typecheck`. Commit with dist rebuilt.
