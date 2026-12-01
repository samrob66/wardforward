# Google-only portal: faster answers, the safe bundle (design)

Status: APPROVED to build, 2026-11-30 (Sam asked for speed in chat; this part needs no decision of
his). Coordinator: session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–33.
This is decision 34, version 2.10.

## 1. Why

Sam: "Is there any way to speed up this app? It's very slowwww."

A read-only audit (`speed-audit.md` in the coordinator's side-session notes folder:
`C:\Users\samro\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_a8b6bffb-9340-4139-aeaa-52d78581c2e0\speed-audit.md`;
the build reads it first) estimated: leader load 7–9 s, open a post ~5 s, Publish until the list
is back 9–10 s, Approve 13–20 s, sign-up until "thanks" 8–10 s, Confirm 8–14 s. The causes: each
table read costs ~4 Sheets calls and nothing is reused within one call; every leader call checks
the link from scratch (System Sheet, Tokens, Leaders, Settings, Categories), twice in
decideVolunteer; Log lines each take the lock and flush; Script Properties read many times
(PREAPPROVE_SALT once per volunteer); the pages wait on calls in series and re-fetch what they
already hold. The floor is ~1–1.5 s per /exec round trip.

## 2. The change (the audit's "quick bundle"; no behaviour change a person can see except speed)

- **One read per tab per call.** Remember each tab's rows for the rest of the execution; the
  memo is dropped whenever the lock is taken and after the script's own writes to that tab, so
  a call never acts on rows older than its own lock.
- **Script Properties read once per call** (`getProperties()` into a memo, written through on
  set); the salt is read once, not per volunteer.
- **Log lines batched:** one write per call at the end (and in the error path), not one lock and
  flush per line. Nothing that matters for safety moves out of the lock.
- **The leader check once per call:** decideVolunteer (and anything else that repeats it) passes
  the access snapshot through instead of rebuilding it.
- **Leader page:** one combined "boot" call on load (who am I + the lists the first screen
  shows), in place of whoami then listPosts; opening a post uses the post already in the list and
  refreshes behind it; after an action, update the item on screen from the answer instead of
  reloading the whole list where the answer already has it.
- **Sign-up page:** show the sign-up sentence (`TEXT.signupThanks`) as soon as the sign-up call
  answers, without waiting for a second post call.
- **Public post answer cached 60 s** (CacheService), cleared by the script's own writes to that
  post and its sign-ups, so a viewer never sees their own sign-up missing.
- Anything else the audit lists as low risk with no GP_VERSION bump and no Sam step beyond the
  usual paste, deploy and Make hub files.

Not in this version (waiting on Sam, see §4): leader notices through the Outbox, caching Settings /
Leaders / Categories / tokens across calls, the device keeping the last list.

## 3. Tests and docs

- Node tests: memo reuse and invalidation (after the lock, after a write), properties memo,
  batched log (incl. error path), decideVolunteer builds access once, boot call answer shape,
  sign-up shows thanks without the second call, post cache cleared by a sign-up; a test that
  counts fake Sheets calls for the main actions and fails if they grow back.
- The build lists DRAFT-11 rows (timings Sam can compare in Apps Script > Executions) and Sam's
  steps after the merge.

## 4. Open for Sam (a later 2.10.x)

1. Leader notices (e.g. "waiting for approval") through the Outbox, arriving up to 10 minutes
   later; emails a volunteer is waiting for stay immediate.
2. Cache Settings, Leaders, Categories and tokens across calls, cleared on hand edits; a rare
   hand change could lag ~2 minutes.
3. The leader page shows the last list from the device at once (titles, dates and counts only;
   cleared by Sign out on this device).
