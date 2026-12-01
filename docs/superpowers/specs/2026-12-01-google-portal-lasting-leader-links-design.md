# Google-only portal: saved leader pages keep working (design)

Status: APPROVED to build, 2026-12-01 (Sam: "Yes please"). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–40. This is decision 41,
version 2.12.1. **Build after 2.12 (Help) is merged**: same page.

## Why

Sam, with a screenshot of "This leader link has expired or is no longer valid. Ask for a new one.":
"Once leaders bookmark their leader page, they aren't going to want it to change. Can we change it
so it doesn't change?" The bookmark (leader.html) never changes; the device's kept leader link
(2.8.2) ended, most likely through the 5-links-per-leader cap (`LIMITS.leaderTokensPerLeader`,
2.8.1: the 6th ends the oldest) after a day of emailed links and sign-ins on several browsers, or
the fixed 90-day life (`LEADER_LINK_DAYS`).

## Change

1. **Sliding life:** a leader link's expiry moves to 90 days after its **last successful use**
   (any leader call that checks the link). To keep Sheets writes low, renew at most once a day
   per link (only when the stored expiry is less than 89 days away), inside the existing token
   check, no extra Sheets read; the Sheets-call guard for the main actions may grow by at most the
   one write on the first call of a day, and the test says so.
2. **Cap 10:** `LIMITS.leaderTokensPerLeader` 5 → 10 (the 11th still ends the oldest **by last
   use**, not by creation, so the link a device uses daily is never the one ended).
3. **A clearer way back:** when a device's kept link no longer works, the page says "This device
   was signed out. Sign in again to keep going." with **Sign in with Google** as the main button
   (when `signin_url` is set) and the email box below; the old "Ask for a new one" wording goes.
   The device's dead link is forgotten (as today).
4. Sign out everywhere, Sign out on this device, removing someone from the Leaders tab, and
   unticking them all still end links at once (unchanged; tests prove it with sliding expiry).
5. Docs: LEADER-GUIDE (bookmark the page; it stays signed in while used at least every 90 days),
   SETTINGS-MANUAL / SETUP-GUIDE ("If you already run 2.12" box: paste, deploy, Make hub files).
   Also note in SETUP-GUIDE: a leader's Leaders-tab Email must be their Google account's main
   address for Sign in with Google (an alias like a second domain won't match), the problem Sam
   hit. No GP_VERSION change unless a sheet change is needed.

## Also: "Use a different account" (Sam, 2026-12-01, screenshot: "It won't let go of this email")

On the sign-in project's page, "Signed in as <another Google account>. … Not you? Use a different
account" keeps coming back with the same account: Google runs Apps Script web apps as the
browser's **first (default)** signed-in Google account and ignores the account chooser for them.
Fix the page's wording instead of promising what Google won't do:
- Replace "Not you? Use a different account" with a short "Wrong account?" note: Google uses the
  first account you signed in to in this browser. Open the leader page in a private (incognito)
  window and sign in there with your leader account, or sign out of Google and sign in with your
  leader account first; or use "Email me a leader link" instead.
- When the signed-in address isn't on the Leaders tab, the leader page's refusal names that
  address ("Google signed you in as …, which isn't on the ward leader list") and shows the same
  note plus the email box. (The sign-in project's answer already carries the email inside the
  signed pass; never show it anywhere else or log it beyond today's rules.)
- Check the claim in a test fixture only; nothing here signs in to Google.

## Also: extra viewers that Sync sharing keeps (Sam, 2026-12-01)

Sam: "I think it's going to unshare with you ... every time I sync sharing, correct?" Yes: Sync
sharing makes the Service Sheet's sharing match the Leaders tab (bishopric edit, ward council
view) and removes everyone else.
- New Settings row **`sheet_viewers`** (plain text; comma-separated addresses; FIELD_NOTE): Sync
  sharing keeps each valid address as a **viewer** of the Service Sheet only (never an editor, never
  the System Sheet, request folders or the portal folder), and never removes them. Invalid entries
  are skipped and named in Sync sharing's summary and Check health. They are not leaders: no
  leader link, no emails, no access through the leader page. Blank: today's behaviour.
- GP_VERSION bump (the upgrade adds the row as plain text); SETTINGS-MANUAL entry ("for a helper
  who only needs to read the Sheet, e.g. someone checking the setup").

## Tests

- A link used on day 80 still works on day 150; one unused for 91 days doesn't.
- Renewal writes at most once a day per link; the guard test states the bound.
- Cap 10, oldest-by-last-use ended; Sign out everywhere / device / Leaders removal still end links.
- The expired screen's text and button order; with no `signin_url`, the email box only.
