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

Also in this version (approved by Sam, see §4): leader notices through the Outbox, caching
Settings / Leaders / Categories / tokens across calls, the device keeping the last list.

## 3. Tests and docs

- Node tests: memo reuse and invalidation (after the lock, after a write), properties memo,
  batched log (incl. error path), decideVolunteer builds access once, boot call answer shape,
  sign-up shows thanks without the second call, post cache cleared by a sign-up; a test that
  counts fake Sheets calls for the main actions and fails if they grow back.
- The build lists DRAFT-11 rows (timings Sam can compare in Apps Script > Executions) and Sam's
  steps after the merge.

## 4. Added to 2.10 (Sam, 2026-11-30: "yes, yes, and yes", then "start 2.10")

Sam approved all three before the build started, so they are part of this version, not a later
2.10.x. §2's "Not in this version" line no longer applies.

1. **Leader notices through the Outbox.** Emails to leaders, approvers, category coordinators and
   Sign-up notices to / family addresses that a public or leader call causes today (e.g. "waiting
   for approval", new sign-up, cancellation notices) are queued in the Outbox and sent by the
   ten-minute job, arriving up to 10 minutes later. Emails the person in front of the page is
   waiting for stay immediate: confirm-your-address, leader links, the volunteer's own
   confirmation, cancellation and approval-result emails. The build lists which template goes
   which way in its report. Test mode (`test_mail_only`) still applies, since the Outbox drains
   through `sendMailNow_`; an Outbox failure is retried and reported as today.
2. **Cache Settings, Leaders, Categories and tokens across calls** (CacheService script cache).
   Cleared by the script's own writes to those tabs and on hand edits to the Service Sheet or
   System Sheet (the build chooses how: an edit trigger, a version stamp, or both); a short
   expiry (about 2 minutes) is the backstop, so a rare hand change may lag that long. Revoking a
   leader link (Sign out everywhere, Sign out on this device, a 6th device) takes effect at once
   because it is the script's own write. Never cache raw tokens, passes, nonces, the sign-in
   secret or the salt; tokens only in the hashed form the Tokens tab already stores. A cached
   value too large for one entry falls back to reading the tab. If a trigger is added, Install
   triggers and Check health's trigger count include it, GP_VERSION is bumped if the upgrade must
   do anything, and Sam's steps say to run Install triggers.
3. **The leader page shows the last list from the device at once**, marked as updating until the
   boot call answers, then replaced. Kept in `localStorage` beside the device link (same per-web-app
   key scheme, every access in try/catch): titles, dates and counts only, never names, emails,
   phones, addresses, notes or private details. Cleared by Sign out on this device, by a link
   that no longer works, and when a different leader signs in on that device.

Tests for these: which templates queue and which send at once (incl. test mode through the
Outbox); cache hit, invalidation by own write, by hand edit, by expiry, revocation immediate,
nothing secret in the cache; device list holds only the allowed fields and is cleared in each
case above. DRAFT-11 rows cover the 10-minute delay and a hand edit showing up.

## 5. Scope additions (Sam, 2026-11-30, while 2.10 was starting)

1. **Make opportunity at once.** Sam: "Is there any way, when the opportunities box is checked,
   that it doesn't have to wait for the trigger? Can it just automatically create the opportunity
   in real time?" Ticking **Make opportunity** on a request sheet makes the Draft within seconds,
   through an installable on-edit trigger (owner's authority, the same `makeDraftsFromRequests_`
   rules and lock, only for that row; never twice for one row). The hourly job stays as the
   backstop for anything the edit trigger missed. This can be the same edit trigger as §4.2's
   cache clearing. Install triggers and Check health's count include it; Sam's steps say to run
   Install triggers.
2. **The "Show on Serve" toggle's description** on the leader page's opportunity form, in Sam's
   words (his parenthesis closed): "Turned OFF: Members can't see it yet unless we send them the
   link directly (this lets us hold off sign-ups until the parents have approved, the baby has
   arrived, and the ministering circle has had the chance to sign up). Turned ON: The rest of the
   members see it in the Service Portal (but we still want to send out the link via Discord and
   email)." Show it as two short lines (Off / On) under the toggle. The Show on Serve column's
   field note gets the same meaning.
3. **"When" starts on Pick days** for a new opportunity (Once / Pick days / Every week). Editing
   an existing post keeps its own kind.
4. **Meals drafts leave Public note blank.** Sam: "The Public note is pulling things in like
   'Meals start... and how often.' That information doesn't need to be pulled over at all (you
   can leave it in the spreadsheet)." `mealDraftFromRequest_` stops writing Public note; the
   request row keeps those answers. Every other field it fills is unchanged.
5. **Washed-out band picture.** Sam: "The background image (you just lowered) needs to be
   watermarked to make it washed out." New Settings `theme_background_fade`: a percent 0–90%
   (blank = 0, today's look) that lays a pale veil of the page's background colour over the band
   picture, on every page (exec and hub copies), keeping text over it readable. Bad values are
   ignored and named by Check health; plain-text cell, field note, SETTINGS-MANUAL entry; the
   upgrade adds the row (GP_VERSION bump). Sam will set it (start at 50%).
6. **A way in for leaders.** Sam: "I keep forgetting how to give a leader their link. Any chance
   we could add a 'Leaders Log in' (or similar) button somewhere?" Add a small, quiet **Leader
   sign-in** link (not a big button; members are the audience) at the foot of the hub Service
   Portal snippet (`pages/hub-sections.html`, inside `.gp-svc`) and of the Service Opportunities
   page, opening the leader page, whose no-link screen already offers Sign in with Google (when
   `signin_url` is set) and "email me a link". The LEADER-GUIDE and SETUP-GUIDE say: a leader on
   the Leaders tab gets in from that link; Service Portal > Send leader links still sends them.
