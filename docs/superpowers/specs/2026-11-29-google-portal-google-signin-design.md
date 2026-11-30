# Google-only portal: leaders sign in with Google (design)

Status: APPROVED to build, 2026-11-29. Sam ran the sign-in test (`drafts/google-signin-spike/`)
the same day and answered the follow-up questions in chat. Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–29
(`2026-11-24-google-only-alternative-design.md`, `2026-11-28-google-portal-meals-design.md`,
`2026-11-29-google-portal-leader-forms-design.md`). This is decision 30, version 2.8.

## 1. Why

Leaders reach the leader page only through a personal emailed link that lasts 90 days. Sam:
leaders already use their Gmail address, so they should sign in with Google and land on their
own leader page. Sam: "Can't we just log them in and then use our own app pages instead of
Google pages?"

## 2. What the test showed (real Google, 2026-11-29)

A tiny script whose only scope is `userinfo.email`, deployed "Execute as: User accessing the web
app" and "Anyone with Google account", opened by a Gmail account that does not own it:
- Screen 1: "<project name> (Unverified)", "needs your permission to access your data on
  Google", with Cancel / **Review permissions**. No "Advanced → Go to (unsafe)" step.
- Screen 2: the ordinary **Sign in with Google** screen asking only for the email address,
  Cancel / **Continue**.
- Then the page showed the right email.
- Every page served from script.google.com carries Google's banner "This application was
  created by a Google Apps Script user"; reload and browser restart didn't remove it. So the
  Google page is used for the sign-in moment only; the leader then works on our own page.

Not tested, by Sam's choice: phones, and several Google accounts signed in at once. The design
covers that with a "Use a different account" link (§4).

## 3. The pieces

- **A second, separate Apps Script project: the sign-in script.** Owned by the same shared
  account as the Service Sheet. Its manifest asks for `userinfo.email` only (plus whatever the
  minimum is to serve HTML); it reads no sheet, Drive, Gmail or Forms. Deployed as a web app,
  Execute as **User accessing the web app**, Who has access **Anyone with Google account**. It
  must stay a separate project: a user-accessing deployment of the main script would ask every
  leader for Drive, Gmail and Sheets permission.
  - Its source lives in the repo beside the main script and `npm run gp:build` writes a second
    paste-ready pair (Code.gs + appsscript.json) to `dist/`, with the same build-check and Node
    tests.
  - The SETUP-GUIDE tells Sam to name the project "<ward> Service Portal sign-in" so Google's
    screen doesn't say "Untitled project".
- **A shared secret.** The main script's Set up makes a random secret once (Script Properties)
  and shows Sam where to copy it; Sam pastes it into the sign-in project's Script Properties.
  Settings gets `signin_url` (the sign-in script's /exec address). Check health reports whether
  sign-in is set up: `signin_url` present and well-formed, the secret present on the main side.
  (It can't read the sign-in project's properties; a round-trip "test sign-in" is a manual SETUP
  step.)

## 4. The sign-in page (Google's page, as short as possible)

- Opening `signin_url` runs Google's consent the first time (the two screens in §2), then shows
  one small page in the Hymnal look (no app data on it):
  - "Signed in as **<email>**."
  - a large button **Open my leader page** (`target="_top"`), linking to the hub's
    `leader.html` with a signed hand-off pass after `#`;
  - a link **Use a different account**, which sends them through Google's account chooser and
    back to `signin_url` (the build finds the right Google address for this and the SETUP-GUIDE
    test step confirms it on a phone);
  - If Google gives a blank email, the page says so, offers Use a different account, and points
    to the emailed link (Request a leader link on the leader page).
- **The pass:** email + expiry (5 minutes) + a random nonce, HMAC-SHA256 signed with the shared
  secret, web-safe base64, carried after `#` only (never in a query string or log).
- An automatic redirect is optional: if the page can't safely navigate the top window by
  itself, the button is enough.

## 5. Our leader page accepts the pass

- `leader.html` (hub page, and the /exec fallback) sees a pass after `#`, removes it from the
  address bar at once, and POSTs it to the main web app (new action, e.g. `signin`).
- The main script checks, failing closed with one plain message each:
  - signature (constant-time compare) with its secret; no secret set → "Google sign-in isn't set
    up yet; use your emailed leader link";
  - not expired (allow a minute of clock skew);
  - nonce not seen before: stored hashed in the System Sheet (Tokens or a new small tab) until
    it would have expired, so a pass works once;
  - the email (normalized like every other leader address) has a Leaders row → issue an ordinary
    **leader token** exactly as an emailed link does today (same lifetime, `LEADER_LINK_DAYS`,
    same storage, revoked by Sign out everywhere), and the page carries on as if opened from an
    emailed link. Logged like a link request (no secret, no pass in the log).
  - no Leaders row → "This Google account (<email>) isn't on the leaders list. Use a different
    account, or ask the Executive Secretary to add you." with the Use a different account link
    (to `signin_url`'s chooser).
- **Where leaders find it:** the leader page with no link (today's "request a leader link"
  screen) gets a primary **Sign in with Google** button (to `signin_url`) above the existing
  "email me a link" form, when `signin_url` is set. Leader-link emails add one line: "Or sign
  in with Google any time: <signin_url>". The hub sections card and LEADER-GUIDE mention it.
- **Emailed leader links stay** exactly as they are (Sam: "Yes" to keeping them as a backup).
- **2.8.1 (later the same day):** a new leader token no longer ends the older one. A leader stays
  signed in on up to 5 devices (emailed links and Google sign-ins alike); a 6th ends the oldest;
  Sign out everywhere ends them all. See decision 30's 2.8.1 note in
  `2026-11-24-google-only-alternative-design.md`.
- **2.8.2 (later the same day):** the leader page remembers its link on each device, and each
  device gets a link of its own even from one emailed link (`deviceLink`), so one device holds
  one of the 5; the ••• menu gets Sign out on this device (`signOutDevice`). See
  decision 30's 2.8.2 note.

## 6. Not changing

Who is a leader (the Leaders tab), what each leader may do, the leader page itself, the 90-day
leader token, Send leader links, Sign out everywhere, every public page.

## 7. Docs and tests

- SETUP-GUIDE: making the sign-in project (name it, paste its Code.gs and manifest, deploy as
  User accessing / Anyone with Google account, copy the secret, paste the /exec address into
  Settings `signin_url`), a 2.8 upgrade box, and a manual test: sign in on a computer, then on a
  phone with two Google accounts, using Use a different account.
- LEADER-GUIDE: "Sign in with Google" as the normal way in; the emailed link as the backup.
- Node tests for the pass (sign, verify, expiry, skew, replay, wrong secret, tampering, unknown
  leader, blank email) and the leader page's no-link screen.
- The build lists the test-plan rows to add or change (DRAFT-7 → DRAFT-8), including real-Google
  rows only Sam can run (phone, several accounts, Use a different account).
