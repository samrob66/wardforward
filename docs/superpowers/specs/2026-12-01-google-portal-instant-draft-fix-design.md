# Google-only portal: instant Make opportunity finds the Service Sheet (fix)

Status: APPROVED to build, 2026-12-01 (Sam reported "nothing is happening" after ticking Make
opportunity; coordinator diagnosed from the live Log). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Version 2.12.2 (bug fix; decision 34's instant draft).

## The bug

Live System Log, 2026-12-01:
- 18:59 `request edit error | Tab "Categories" is missing. Run Service Portal > Set up.`
- 19:03 `draft from request error | meal-baby-request | Tab "Posts" is missing. Run Service Portal > Set up.`
- 19:03 `request edit error | meal-baby-request: Tab "Posts" is missing. …`

`gpOnRequestEdit` is an installable onEdit trigger **on each request spreadsheet**. Inside it,
`SpreadsheetApp.getActiveSpreadsheet()` returns that **request** spreadsheet, and `serviceSs_()`
(03-store.js) takes the active spreadsheet as the Service Sheet whenever there is one, so every
Service Sheet tab looks missing. Time-driven jobs have no active spreadsheet and fall back to
`SERVICE_ID`, which is why the hourly backstop still works. Any other trigger bound to a
non-Service spreadsheet (e.g. `gpOnSheetChange` on the System Sheet, form-submit triggers) may have
the same flaw: check each.

## Fix

- `serviceSs_()` uses the active spreadsheet only when its id equals Script Property `SERVICE_ID`
  (or when `SERVICE_ID` is not set yet, i.e. first Set up from the Service Sheet); otherwise
  `openById(SERVICE_ID)`. Same rule for `systemSs_()` if it has the same pattern.
- Audit every trigger entry point (`gpOnRequestEdit`, `gpOnSheetChange` on both spreadsheets,
  `gpOnRequestSubmit`, menus) for the active-spreadsheet assumption; fix any that would misread.
- Tests: a fake where the active spreadsheet is a request sheet → `makeDraftsFromRequests_` via
  `gpOnRequestEdit` makes the draft in the Service Sheet's Posts; the same for `gpOnSheetChange`
  fired on the System Sheet; existing tests unchanged. The Sheets-call guard may grow by the one
  `openById` in trigger contexts only.
- CLAUDE.md line, SETUP-GUIDE "If you already run 2.12.1" box (paste, deploy; no Set up needed
  unless GP_VERSION changes; none expected).
