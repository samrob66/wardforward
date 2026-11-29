# Google-only portal 2.7 — forms through leaders, no public Help page (decision 29)

> Orchestrator flow, one implementer ("Plan 2.7: forms through leaders"), one reviewer.
> Branch off origin/main 8f07a45. This build owns ALL of google-portal/ (server and pages).
> Spec: docs/superpowers/specs/2026-11-29-google-portal-leader-forms-design.md.
> Sam's sheet is live: additive sheet changes only (never delete columns/rows), bump GP_VERSION,
> FIELD_NOTES for every new/changed header. No real names/emails anywhere (example.test only).
> Don't touch the hub repo. Don't automate Word.

Sam's answers (verbatim): "1. Yes, everyone sees them 2. We can just upload the header pictures
manually after the forms are created 3. We don't need to preserve the link (nobody has seen this
yet) 4. Yes".

## Tasks
1. **Remove the Help page** (spec §2): delete `pages/help.html`; remove the `help` GET action from
   doGet/gpApi/dispatch and gp.js, its cache key(s), `TITLES.help`, `PAGE_NAMES`'s help entry,
   Make hub files' help output; the Settings default row `help_short_link` and its FIELD_NOTE
   (an existing row in a live sheet stays, is ignored, and no Check health line mentions it);
   hub-sections loses the "Service Requests" card; serve.html loses its "Request help or service"
   button. `?page=help` / `api=help` → the ordinary not-found answer. Categories **On Help page**:
   kept as a column, ignored everywhere; FIELD_NOTE "Not used since 2.7; leave blank." Remove the
   help-specific code paths (apiHelp_, help tiles/prefill, seedHelpPage_ effects that no longer
   matter) without breaking older sheets. Update/remove help tests accordingly; web-exposure
   allow-list updated.
2. **listForms API** (spec §3): new leader action `listForms {k}` → `{ok, forms: [{id, name, icon,
   url, ready}]}` for every non-Archived Request row with a form, in Categories row order (giving
   form included). Any valid leader. `url` = `form.shortenFormUrl(published)` when it works, else
   the published URL; cache per form 6 h (cleared by Set up). A form that can't be opened →
   `{ready:false, url:''}`. `privateFormLines_` (Set up alert) lists every form's link plainly.
3. **Forms tab** (leader.html, gp.js/gp.css): a "Forms" tab for every leader: per form the icon +
   name, **Copy link**, **QR code** (drawn in the page by a vendored MIT QR encoder inlined by the
   build — no outside service; large view with **Download** PNG and **Print**), and the hint line
   "Send a form only after you've talked with the member. Their answers come to you and the people
   this kind notifies." Not-ready forms show "Form not ready: run Set up". Phone-friendly; matches
   2.5's look.
4. **Two meal forms** (spec §4): seed `meal-baby-request` "Meals for New Moms & Dads"
   (Opportunity category `meals-new-moms`) and `meal-hardship-request` "Meals for Members in
   Hardship" (`meals-hardship`), Relief Society, Notify Coordinators, Kind Request, once by Id.
   Upgrade: tick Archived on `meal-request` once (flag), keeping its folder/sheet/history and purge.
   Fresh install seeds only the two new rows. Each form plain (no branching, no prefill): baby =
   decision 28's baby questions + opening + P.S.; hardship = the opening "We're so sorry you're
   going through a hard time. Fill this in and the Relief Society will be in touch.", your name/
   phone/email, optional second adult, address, start, how often, window, Regular/Quiet,
   coordinate with You / Second adult / Other (+ name, phone), adults/kids, allergies, favourites,
   note; no baby items, no P.S. Request sheets: each kind only its own columns; baby keeps Baby's
   name, Gender, Birth date, Photo link, Shared with RS. Make opportunity works for both into their
   own category (hardship maps You/Second adult like Mom/Dad). The old meal-request path keeps
   working for any rows already in its sheet.
5. **Never rebuild an existing form** (spec §4 header pictures): confirm and pin with tests that
   after a form exists, Set up/upgrade never copies it, re-themes it, deletes its items or
   replaces it (title/description refresh is the only change allowed; adding a missing question
   appends). If current code deletes/recreates anything for an existing form, fix it.
6. **Docs**: SETUP-GUIDE (drop Help page + help_short_link steps; the Forms tab; adding header
   pictures by hand after Set up; a "before 2.7" upgrade box), LEADER-GUIDE (the Forms tab: copy,
   QR, download for the bulletin; send only after talking with the member), the google-portal
   paragraph in CLAUDE.md, spec cross-check, README. FIELD_NOTES updated.
7. **Test-plan impact list** (no docx edit): read
   `F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\Service-Portal-Test-Plan-DRAFT-6.docx`
   (read-only, extract text; don't open Word) and list every row that changes or goes, with the
   new wording to use, for the coordinator's DRAFT-7.

## Tests
Help removed (not-found answers, no help in hub files, hub-sections has no requests card, serve
has no help button, no Check health line about help_short_link even with the row present);
listForms shape/order/archived skipped/not-ready/any leader/relink; QR encoder output decodes
(test against known vectors) and the Forms tab renders (fake DOM: copy, QR, download, print
controls, hint, not-ready); two meal rows seeded once, meal-request archived once on upgrade,
fresh install has only the two; each form's questions (no branching/prefill); sheets' columns
per kind; Make opportunity for both; existing forms never copied/re-themed/items deleted;
FIELD_NOTES complete; GP_VERSION upgrade; web-exposure green.
