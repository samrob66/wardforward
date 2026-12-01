# Google-only portal: a tidier Volunteers tab (design)

Status: APPROVED to build, 2026-12-01 (Sam, in chat). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–34. This is decision 35,
version 2.10.1.

## 1. Why

Sam, with a phone-width screenshot of the leader page's Volunteers tab: "the "Email not confirmed"
button is cut off, and there's a weird "Sort" word after it (just make the buttons be the sort?)
Also, make the Volunteers themselves a single line with just Name, status, and email. Clicking on
the row could expand it to show the service opportunities they have volunteered for, both past and
upcoming."

In the screenshot the filter chips (All / Approved / Needs approval / Email not confirmed) run off
the right edge under a "Sort" label and a Name dropdown, and each volunteer takes three or four
lines (status, "1 coming up · first: … · decided by … , date time", email, Revoke).

## 2. The change (leader page, Volunteers tab only)

- **No Sort control.** Remove the "Sort" label and dropdown. The chips are the only control
  above the list; they wrap onto a second line when the screen is narrow, so none is ever cut
  off. The list keeps the current order (`VOLUNTEER_LIST_ORDER`: those needing a decision first),
  then by name.
- **One line per volunteer:** name, the status icon and word as today, and the email (only to
  those who see emails today: `item.email` is sent only to approvers, unchanged). On a narrow
  screen the email shortens with an ellipsis rather than wrapping; the name and status never
  shorten. A small chevron shows the row opens.
- **Tap a row to open it** (a real button: keyboard and screen reader, `aria-expanded`; one open
  at a time is fine). Opened, it shows:
  - **Upcoming:** each sign-up from today on, soonest first: opportunity title, date, role, and
    the child's first name when it's a child's sign-up; a waiting or unconfirmed sign-up says so.
  - **Past:** earlier sign-ups, most recent first (the last 10, with "Show all" if more).
    Cancelled, withdrawn and lapsed sign-ups are left out.
  - The details that today sit on the row: first opportunity, decided by and when.
  - The actions (Approve / Decline / Revoke / Undo), moved inside the opened row, with their
    busy behaviour unchanged.
- **Who sees which sign-ups:** a leader sees, in an opened row, only sign-ups on opportunities
  whose sign-ups they can already see on the leader page today; the build uses the existing rule
  and fails closed. Nothing new about a volunteer is shown to anyone.
- **Speed:** the server already reads every sign-up in `apiListVolunteers_`; include each
  volunteer's list in the same answer (no extra call or Sheets read per row). Keep the answer
  lean (title, date, role, status word, child first name; no private details, no emails of
  others).
- Pre-approve list and everything else on the tab are unchanged. No column, Settings or
  GP_VERSION change.

## 3. Tests and docs

- Node tests: the answer carries each volunteer's upcoming and past sign-ups in the right order
  and leaves out cancelled ones; a leader without sight of a post doesn't get its sign-ups;
  emails still only to approvers; Sheets-call count for listVolunteers does not grow (the 2.10
  counting test); the page has no Sort control, the chips wrap, rows open with `aria-expanded`,
  actions work from the opened row through `GP.busyCall`.
- LEADER-GUIDE's Volunteers section updated. DRAFT-11 rows and Sam's steps (paste, deploy, Make
  hub files: only leader.html changes on the hub).
