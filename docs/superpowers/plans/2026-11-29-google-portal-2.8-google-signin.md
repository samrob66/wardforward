# Google-only portal 2.8: leaders sign in with Google (decision 30)

> Run by the orchestrator. One implementer ("Plan 2.8: Google sign-in"), one reviewer.
> Branch claude/google-portal-2.8, cut from origin/main 97142b3. This build owns ALL of google-portal/.
> Spec: docs/superpowers/specs/2026-11-29-google-portal-google-signin-design.md.
> Reference: the tested spike in F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\google-signin-spike\
> (Code.gs, appsscript.json, STEPS.md). Read-only. It is a starting point, not final code. Never copy
> any real address from it or its screenshots.
> Sam's sheet is live, so changes are additive only. Bump GP_VERSION. Add FIELD_NOTES for every new
> Settings key or tab header. No real names or emails anywhere (example.test / example.com only).
> Don't touch the hub repo. Don't automate Word.

Sam (verbatim): "Can't we just log them in and then use our own app pages instead of Google pages?"
On the three questions: "1. No, the account I used was not the owner account of the test script.
2. No, let's go forward without testing and just proactively add a "use a different account" on
the sign-in page 3. Yes". Answer 3 means emailed leader links stay as the backup.

## Tasks

### 1. The sign-in script source and build
- New source folder beside the main script, e.g. `google-portal/signin-script/` with
  `NN-*.js` and `appsscript.json`.
- `npm run gp:build` also writes `google-portal/dist/signin/Code.gs` and `dist/signin/appsscript.json`.
  `--check` covers them too.
- Manifest:
  - oauthScopes: `https://www.googleapis.com/auth/userinfo.email` only, plus anything strictly
    needed to serve HTML. Prove in a test that the scope list is exactly that.
  - webapp `executeAs: USER_ACCESSING`, `access: ANYONE`. "ANYONE" means anyone with a Google
    account in the manifest's terms; confirm against the spike.
- It uses no SpreadsheetApp, DriveApp, GmailApp, MailApp, FormApp or PropertiesService writes. Its
  only read is the secret, from Script Properties `SIGNIN_SECRET`. Add a test that scans its
  source for the forbidden services.

### 2. The sign-in page (spec §4)
- doGet reads `Session.getActiveUser().getEmail()`. The page is small, in the Hymnal look, with
  no app data on it. It shows:
  - "Signed in as <email>."
  - A big button **Open my leader page** (`target="_top"`) → the hub leader.html URL `#pass=<pass>`.
    The hub URL comes from a Script Property `LEADER_PAGE_URL`, which Sam pastes in. Prefer one
    property to paste. If the main /exec fallback is used instead, document that choice.
  - A link **Use a different account** → Google's account chooser, continuing back to the
    signin_url. Use `https://accounts.google.com/AccountChooser?continue=<encoded signin_url>`
    (or the current equivalent). Document it and mark it for a real-phone check.
- Blank email: say so, offer Use a different account, and point to the emailed link.
- Secret missing: "Google sign-in isn't set up yet; use your emailed leader link."
- Every value is HTML-escaped. Carry the independence notice footer like other pages.
- **The pass** = web-safe base64 of `email|exp|nonce`, followed by `.` and the web-safe base64
  HMAC-SHA256 with the secret. Expiry is now+5 min; the nonce is 16+ random bytes. It travels only
  after `#`, never in a query string or a log.

### 3. Main script: the `signin` action (spec §5)
- New public POST action `signin {pass}`, added to the dispatch/POST list and the web-exposure
  allow-list. The verify functions are pure and testable.
- Checks, failing closed with one plain message each:
  - **Signature**: constant-time compare, with Settings/Script Property `SIGNIN_SECRET` on the main
    side. No secret → the "isn't set up yet" message.
  - **Expiry**: exp ≥ now − 60 s skew. The pass lasts 5 min.
  - **Nonce**: unseen. Store sha256(nonce) in the System Sheet (a new small tab or Tokens) until
    exp + skew, then purge it. Replay → refused. Use a lock so two POSTs can't both pass.
  - **Email**: normEmail. A Leaders row → issue an ordinary leader token, exactly like an emailed
    link today (same function, LEADER_LINK_DAYS, same storage, revoked by Sign out everywhere).
    Return `{ok:true, k:<token>}` in whatever shape the page uses after an emailed link.
  - No Leaders row → "This Google account (<email>) isn't on the leaders list. Use a different
    account, or ask the Executive Secretary to add you." plus `signinUrl` for the chooser link.
- Rate limit like the other public actions.
- Log it like a link request: the leader email is fine, as today. Never log the pass, the secret
  or the nonce.

### 4. Set up, Settings and Check health
- Set up creates `SIGNIN_SECRET` once (random, 32+ bytes) in the main Script Properties. Its alert
  says how to copy it into the sign-in project. Never write the secret to a sheet, log or email.
  Showing it to the owner in the Set up alert or a menu item ("Show sign-in secret") is fine; pick
  one and document it.
- New Settings row `signin_url` with a FIELD_NOTE. Validate it as an https
  `script.google.com/macros/s/.../exec` address (or https generally; decide and document).
- Check health:
  - signin_url blank → INFO/OK "Google sign-in not set up (optional)".
  - set but malformed → PROBLEM.
  - set but no secret → PROBLEM.
  - set and secret present → OK.
- Bump GP_VERSION to phase-2.8 so a pasted Code.gs adds the row.

### 5. Leader page and email
- leader.html (hub and /exec fallback) sees `#pass=…`, removes it from the address bar at once
  (history.replaceState) and POSTs `signin`. On success it carries on as if opened from an emailed
  link (stores k the same way). On failure it shows the message, plus Use a different account when
  given.
- The no-link screen gets a primary **Sign in with Google** button (to signin_url) above the
  existing "email me a link" form, but only when signin_url is set. The page learns signin_url from
  a public read (e.g. wardInfo/theme); a fetchable URL is fine, since it's public.
- Leader-link emails add "Or sign in with Google any time: <signin_url>" when it's set.
- Hub-sections card: mention sign-in, but only if the card already speaks to leaders. Otherwise
  leave it.

### 6. Docs
- SETUP-GUIDE:
  - Make the sign-in project: name it "<ward> Service Portal sign-in", paste its Code.gs and
    manifest, deploy as User accessing / Anyone with Google account, set LEADER_PAGE_URL and
    SIGNIN_SECRET, and paste /exec into Settings signin_url.
  - A 2.8 upgrade box.
  - A manual test: a computer, then a phone with two Google accounts, using Use a different account.
- LEADER-GUIDE: Sign in with Google is the normal way in; the emailed link is the backup.
- The README and the CLAUDE.md google-portal paragraph. Spec decision 30 goes in
  2026-11-24-google-only-alternative-design.md §12.

### 7. Test-plan impact list (DRAFT-7 → DRAFT-8)
- Read the latest draft in `F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\` as text only (zipfile),
  not with Word.
- List rows to add or change with exact wording, including real-Google rows only Sam can run:
  phone, several accounts, Use a different account, replay of an old pass, and a non-leader account.

## Tests (Node fakes)
- Pass:
  - sign→verify round trip;
  - expired;
  - inside and outside the skew;
  - replay refused (and purged after expiry);
  - wrong secret;
  - tampered email, exp, nonce or signature;
  - malformed input;
  - no secret;
  - unknown leader;
  - blank email page;
  - an email that normalizes to a leader.
- Constant-time compare used (a unit test on the helper).
- Pass/secret/nonce never appear in Log, Outbox, Counters or cache.
- The sign-in script: manifest scopes exactly userinfo.email (plus the minimum); no forbidden
  services; page escaping; the Use a different account href; blank-email and no-secret pages.
- Leader page (fake DOM): the pass is removed from the URL, signin is POSTed, success stores k,
  failure shows the message and link; the no-link screen shows the button only with signin_url.
- Email line present only with signin_url.
- Check health lines.
- GP_VERSION upgrade adds signin_url; FIELD_NOTES complete; web-exposure green; dist pair
  build-check.

## Verification
`npm run gp:build`, `node google-portal/build.mjs --check`, `npm test && npm run typecheck`
