# Service Portal 2.13: formatted Copy for email, greeting templates, sign-offs — Implementation Plan

> **For agentic workers:** this plan is run by the orchestrator skill (one implementer for the whole
> plan, one reviewer). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Copy for email puts a formatted email (bold title, category picture, greeting, bold When /
Sign up labels with a link, the category's sign-off) on the clipboard as HTML plus plain text, and
Make opportunity fills a meals draft's Public note from the category's Greeting template.

**Architecture:** Two new Categories columns (`Email sign-off`, `Greeting template`). The server
(`06b-share.js`) answers the email's *parts* plus the plain text; the leader page builds the HTML
itself with its own escaping and writes a `ClipboardItem` created inside the click. The meals draft
(`11-requests.js`) fills `{names}` with a new name rule. GP_VERSION `phase-2.13`.

**Tech Stack:** Google Apps Script (ES5-style JS in `google-portal/apps-script/`), pages in
`google-portal/pages/`, Vitest in Node with in-memory Google fakes (`google-portal/test/`).

**Spec:** `docs/superpowers/specs/2026-12-02-google-portal-meal-email-design.md` (decision 42). Read it first.

## Global Constraints

- GP_VERSION `phase-2.13` (today `phase-2.12.1`); the upgrade adds both columns as plain text (`TEXT_COLS`) with FIELD_NOTES; existing Categories data is kept.
- Discord text from `shareText_` stays byte-identical to today.
- Email wording, exactly: `When: Dec 7` (one date); `When: 3 dates between Dec 7 and Dec 11` (two or more); `Sign up: Tap the link to see available spots: <url>`. "spots", never "slots".
- No server HTML is ever put into the page; the page escapes every text part it puts in HTML. The preview box is built as DOM nodes (`el()`/text), never `innerHTML` of text.
- Email sign-off never appears in Discord text or on any page.
- Non-meal drafts never use Greeting template (decision 19). A draft already made is never changed.
- No real member names or addresses anywhere: use Sample/Testing names and `example.test`.
- `npm run gp:build` and commit the generated `google-portal/dist/`; `gp:build:check`, `gp:test`, `npm test`, `npm run typecheck` green before reporting. Never push or merge.
- Busy-buttons scan (`test/busy-buttons.test.mjs`) and the Sheets-call guard (`test/sheets-call-counts.test.mjs`) unchanged.

## Review Focus

1. A `shareText` refusal (not allowed / relink) after the ClipboardItem was already created: no unhandled rejection, nothing copied, the error flash shows, the button un-busies. → Task 3 test `shareText refused after the ClipboardItem: error shown, nothing copied`.
2. A sign-off typed with Windows line endings and trailing blank lines: lines kept, `\r` dropped, trailing blank lines dropped, inner blank lines kept. → Task 2 test `sign-off: CRLF and trailing blanks`.
3. A Greeting template with `{Names}` / `{ names }` / `{names}` twice: only exact `{names}` replaced (every occurrence), the rest left as typed. → Task 1 test `only exact {names} is filled, every time`.
4. Last names that differ only in case (`Sample` / `sample`) or names with extra spaces: treated as the same last name, first person's spelling, spaces collapsed. → Task 1 test `same last name in any case`.
5. A category Picture that is `http://` or not an image address: no `<img>`, no picture part. → Task 2 test `no picture unless an https image` and Task 3 HTML test.

---

### Task 1: Columns, upgrade, names rule and the meals greeting

**Files:**
- Modify: `google-portal/apps-script/00-config.js` (GP_VERSION; `Categories` headers after `'Sign-up notices to'`: `'Email sign-off', 'Greeting template'`; both in `TEXT_COLS`; FIELD_NOTES for both, beside `Picture` / `Sign-up notices to`)
- Modify: `google-portal/apps-script/11-requests.js` (new `greetingNames_`, `fillGreeting_`, `greetingHealthLines_`; `mealDraftFromRequest_` Public note)
- Modify: `google-portal/apps-script/12-setup.js` (`healthLines_` includes `greetingHealthLines_`)
- Modify: tests that pin `phase-2.12.1` as the current version (`test/sheet-viewers.test.mjs`, `test/help-settings.test.mjs` if needed) so they still state their own decision but accept 2.13.
- Test: `google-portal/test/greeting-template.test.mjs` (new)

**Interfaces:**
- Produces: `greetingNames_(names: string[]) -> string`; `fillGreeting_(template: string, names: string[]) -> string` (already clipped to 2000 and through `sanitizeCell`; `''` when template blank or nobody named); `greetingHealthLines_(categories: object[]) -> string[]`.

FIELD_NOTES text (three-part form like the others):
- `Email sign-off`: `['Opportunity rows: the closing lines of Copy for email for this category\'s opportunities, kept as typed (press Ctrl+Enter / ⌘+Enter for a new line in the cell). Never in Discord text or on any page.', 'Blank: no sign-off.', 'Example: Questions? Just click "reply." Thank you! / The service committee (two lines)']`
- `Greeting template`: `['Meals opportunity rows only: the greeting Make opportunity puts in a new meals draft\'s Public note. {names} becomes the family\'s names (Mary and Gary Sample; Mary Sample and Gary Testing; one name as typed). A draft already made is never changed; other categories ignore it.', 'Blank: the Public note stays blank.', 'Example: {names} just welcomed their sweet baby! Let\'s show them love and support by dropping off some meals.']`

Name rule (`greetingNames_`), on trimmed, space-collapsed, non-blank names:
- none → `''`; one → that name as typed (`Mary Sample`, `Mary`);
- every name has 2+ words and the last words match ignoring case → given names (all words but the last) joined by `joinNames_`, then a space and the first person's last word: `Mary and Gary Sample`, `Mary Ann and Gary Sample`;
- every name is one word → `joinNames_`: `Mary and Gary`;
- otherwise (different last names, or a mix of one-word and full names) → the full names joined: `Mary Sample and Gary Testing`, `Mary Sample and Gary`.

`fillGreeting_`: blank template or `greetingNames_` `''` → `''`; else replace every exact `{names}` (split/join, not a regex with user text), trim, `clip(…, 2000)` (the Public note limit in `04-rules.js`), `sanitizeCell`.

`mealDraftFromRequest_`: `'Public note': fillGreeting_(oc['Greeting template'], people.map(p => p.name))` (baby: Mom's then Dad's name; hardship: Adult then Second adult). Update the 2.10 comment. `draftFromRequest_` is untouched.

`greetingHealthLines_`: a meals category is an Id in `MEAL_CATEGORY_IDS` or the `Opportunity category` of any Categories row where `isMealRequestKind_(row.Id)`. One line per other category with a non-blank Greeting template: `<Name or Id> has a Greeting template, but only meals categories use it; it is ignored.`

- [ ] **Step 1: Write the failing tests** in `test/greeting-template.test.mjs` (use the harness the other tests use, e.g. `meals.test.mjs` / `make-opportunity-now.test.mjs` for drafts, `field-notes.test.mjs` for the upgrade):
  - `greetingNames_`: `['Mary Sample','Gary Sample']`→`'Mary and Gary Sample'`; `['Mary Sample','Gary Testing']`→`'Mary Sample and Gary Testing'`; `['Mary Sample','']`→`'Mary Sample'`; `['Mary','']`→`'Mary'`; `['Mary','Gary']`→`'Mary and Gary'`; `['Mary Sample','Gary']`→`'Mary Sample and Gary'`; `[]`/`['','  ']`→`''`.
  - `same last name in any case`: `['  Mary   Sample ','Gary sample']`→`'Mary and Gary Sample'`.
  - `only exact {names} is filled, every time`: `fillGreeting_('{names}! {Names} { names } {names}', ['Mary','Gary'])` → `'Mary and Gary! {Names} { names } Mary and Gary'`.
  - `fillGreeting_`: blank template → `''`; nobody named → `''`; `'=HYPERLINK({names})'` → starts with `"'="`; a 3000-char template → length ≤ 2001 (2000 + the sanitize quote only when it starts with a formula character; assert `≤ 2000` for a plain one).
  - Make opportunity, new baby (Mom `Mary Sample`, Dad `Gary Sample`, template `{names} just welcomed their sweet baby!` on `meals-new-moms`): the draft's Public note is `Mary and Gary Sample just welcomed their sweet baby!`; hardship (Adult `Mary Sample`, Second adult blank, template on `meals-hardship`): `Mary Sample …`; template blank → Public note `''`.
  - Non-meal draft: a non-meals opportunity category with a Greeting template → the draft's Public note is not the template (unchanged from today).
  - A draft already made is not changed when the template is edited and the job runs again.
  - Check health: a non-meals category with a template gives exactly one line naming it; meals categories (by Id and via a meals kind's Opportunity category) give none.
  - Upgrade: an install at `phase-2.12.1` whose Categories lack both columns gets them at the end, as plain-text format with their header notes, every existing cell unchanged; `SCHEMA_VERSION` becomes `phase-2.13`.
- [ ] **Step 2: Run** `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/greeting-template.test.mjs` — expect FAIL (functions not defined).
- [ ] **Step 3: Implement** as specified above.
- [ ] **Step 4: Run** the new file, then `npm run gp:test` — expect PASS (fix version-pinning tests as noted).
- [ ] **Step 5: Commit** `Service Portal 2.13: Greeting template and Email sign-off columns; meals drafts greet the family`.

### Task 2: shareText answers the email parts and the new plain text

**Files:**
- Modify: `google-portal/apps-script/06b-share.js` (`SHARE_TEXT.emailCta`, new `emailWhen_`, `signoffLines_`, `shareText_` return)
- Modify: `google-portal/apps-script/09-api-leader.js` (`apiShareText_` answers `parts` too)
- Modify: `google-portal/test/share-text.test.mjs` (email expectations change; Discord ones must not)

**Interfaces:**
- Consumes: `categoryPicture_(category)` (08-api-public.js; `''` unless an https image).
- Produces: `emailWhen_(dates: string[]) -> string` (`''`, `'Dec 7'`, `'3 dates between Dec 7 and Dec 11'`; unique, sorted, uses `fmtMonthDay_`); `signoffLines_(text) -> string[]` (split on `\r?\n`, each line right-trimmed, leading and trailing blank lines dropped, inner blanks kept); `shareText_(s, post, slots, category) -> {discord, email, parts}` where `parts = {title, picture, alt, greeting, when, url, signoff: string[]}` (`alt` = category Name trimmed, `''` when none; `when` is the `emailWhen_` text without `When: `). Leader answer: `{ok, discord, email, parts}`.

`SHARE_TEXT.emailCta = 'Tap the link to see available spots:'`. Plain `email`: `[title, '']` if title; `[greeting, '']` if greeting; `'When: ' + when` if when; `'Sign up: ' + emailCta + ' ' + url`; then, if any sign-off lines, `''` and the lines; joined with `\n`. No picture line.

- [ ] **Step 1: Write the failing tests** in `share-text.test.mjs`:
  - `Discord text byte-identical to 2.12.4`: keep every existing Discord expectation unchanged and add one exact `toBe` for a post with title, note, several dates and a sign-off (sign-off absent from `discord`).
  - `email When wording`: one future date → `When: Dec 7`; dates Dec 7, 9, 11 (+ a past date and a repeat) → `When: 3 dates between Dec 7 and Dec 11`; none from today → no When line. (Use dates from `todayLocal_` forward or the file's existing clock fake; never a fixed past calendar date.)
  - `plain text layout exactly`: title `Meals for Mom and Dad Sample`, note, one date, url, sign-off `Questions? Just click "reply." Thank you!\nThe service committee` → `toBe(['Meals for Mom and Dad Sample','','<note>','','When: Dec 7','Sign up: Tap the link to see available spots: <url>','','Questions? Just click "reply." Thank you!','The service committee'].join('\n'))`; blank note → the category Name as today.
  - `sign-off: CRLF and trailing blanks`: `'\r\nLine one\r\n\r\nLine two  \r\n\r\n'` → `parts.signoff` `['Line one','','Line two']`.
  - `no picture unless an https image`: Picture `http://x.example.test/a.jpg` → `parts.picture === ''`; `https://x.example.test/a.jpg` → that address, `alt` = category Name.
  - `apiShareText_` answers `parts` and still refuses a non-editor.
- [ ] **Step 2: Run** `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/share-text.test.mjs` — expect FAIL.
- [ ] **Step 3: Implement** as specified.
- [ ] **Step 4: Run** the file and `npm run gp:test` (Sheets-call guard must not move) — expect PASS.
- [ ] **Step 5: Commit** `Service Portal 2.13: shareText answers the email parts; When as "N dates between"`.

### Task 3: Leader page — formatted Copy for email

**Files:**
- Modify: `google-portal/pages/leader.html` (`shareCopy` email path, new `emailHtml(parts)`, `emailPreview(parts)`, `askPosted` preview)
- Test: `google-portal/test/leader-email-copy.test.mjs` (new; build on `leader-discord.test.mjs`'s fake clipboard, extend `test/leader-dom.mjs` only if it lacks what a `ClipboardItem` / `Blob` test needs)

**Interfaces:**
- Consumes: the leader answer `{ok, discord, email, parts}` from Task 2; `GP.copyText`, `GP.busyCall`, `GP.isBusy`, `askPosted`.
- Produces (page-local): `emailHtml(parts) -> string`; `emailPreview(parts) -> Element`.

`emailHtml`: escape every text with the page's escaper (`&<>"'`); inline styles only, no class, id or script. Outer `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#222222">`; title `<p style="margin:0 0 16px"><strong style="font-size:20px">…</strong></p>`; picture only when `parts.picture` starts with `https://`: `<p style="margin:0 0 16px"><img src="…" alt="…" width="600" style="display:block;width:600px;max-width:100%;height:auto;border:0"></p>`; greeting `<p style="margin:0 0 16px">` with its newlines as `<br>`; `<p style="margin:0 0 16px"><strong>When:</strong> …<br><strong>Sign up:</strong> Tap the link to see available spots: <a href="URL">URL</a></p>` (When line only when given; link only when the url is http(s), else plain escaped text); sign-off `<p style="margin:0">` with lines joined by `<br>` (blank line → `<br>`), only when any.

Copy flow for `kind === 'email'` (Discord path unchanged): inside the `GP.busyCall` function and before `call('shareText')` (so still in the click), when `window.ClipboardItem` and `navigator.clipboard.write` exist, make two deferred promises and `new ClipboardItem({'text/html': htmlP, 'text/plain': textP})`, start `navigator.clipboard.write([item])` (in try/catch; a throw = refused). When `shareText` answers ok, resolve the deferreds with `new Blob([emailHtml(parts)], {type:'text/html'})` / `new Blob([email], {type:'text/plain'})`; when it fails, reject them, swallow the write's rejection, flash the error as today. Write resolved → `askPosted(p, 'email', text, true)`. Write refused or unsupported → `GP.copyText(text, null, cb)`; copied → `askPosted(…, true)`; refused → `askPosted(…, false, emailPreview(parts))`. The busy state lasts until the copy outcome is known. An answer without `parts` (older script) copies the plain `email` with `GP.copyText` as 2.11 did.

`askPosted(p, kind, text, copied, preview)`: when not copied and `preview` is given, the box reads `Your browser did not let the page copy it. Select it and copy:` then the preview (`div.gp-email-preview` with `role="group"` and `aria-label="Email preview"`, built with `el()` and text nodes: bold title, `img` when https, greeting paragraphs, bold labels, `a` with `href` = url, `target="_blank"`, `rel="noopener noreferrer"`, sign-off lines), then the read-only textarea with the plain text (its label `Or the plain text:`). Small CSS for `.gp-email-preview` (border, padding, img max-width 100%) in `leader.html`'s own `<style id="gp-leader-css">`; gp.css unchanged. Discord's box unchanged.

- [ ] **Step 1: Write the failing tests** in `leader-email-copy.test.mjs`:
  - `ClipboardItem path`: fake `ClipboardItem` records its types; fake `clipboard.write` awaits both blobs → html contains `<strong style="font-size:20px">Meals for Mom and Dad Sample</strong>`, `<img src="https://pic.example.test/moon.jpg"`, `width="600"`, `<strong>When:</strong>`, `<strong>Sign up:</strong>`, `<a href="https://hub.example.test/post.html#p=pub1">`; contains no `class=`, `id=` or `<script`; text/plain equals the server's `email`; then `Did you post it?` shows with `Copied.`
  - `escapes every part`: title `<script>alert(1)</script> & Co`, greeting `a < b & "c"`, sign-off `<b>Sam</b>` → html has `&lt;script&gt;`, `&amp; Co`, `&lt;b&gt;Sam&lt;/b&gt;` and no `<script` / `<b>`.
  - `no picture`: `parts.picture` `''` → no `<img`.
  - `the ClipboardItem is created inside the click`: it exists before the `shareText` answer is released (fake `call` held open).
  - `write refused → copyText fallback`: `clipboard.write` rejects, `writeText` ok → plain text copied, `Copied.`
  - `both refused → preview box`: preview `.gp-email-preview` holds the title as text (a `<script>` title stays text, no element made), an `img` only when https, the `a` with the url; the textarea holds the plain text; Yes ticks `ward_email`.
  - `shareText refused after the ClipboardItem: error shown, nothing copied`: answer `{ok:false,error:'Not allowed.'}` → flash shows it, no unhandled rejection, the menu control is not busy afterwards.
  - `older answer without parts`: copies `email` via `writeText`.
  - Discord copy unchanged (existing `leader-discord.test.mjs` stays green unedited).
- [ ] **Step 2: Run** `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/leader-email-copy.test.mjs` — expect FAIL.
- [ ] **Step 3: Implement** as specified.
- [ ] **Step 4: Run** the file, `leader-discord`, `busy-buttons` and `npm run gp:test` — expect PASS.
- [ ] **Step 5: Commit** `Leader page: Copy for email puts a formatted email and plain text on the clipboard`.

### Task 4: Guides, CLAUDE.md, dist

**Files:**
- Modify: `google-portal/LEADER-GUIDE.md` (under `## Meals`: new `### Emailing the sisters about a meal`; a tip in the meals section on adding the description "First and last name" under "Mom's name" / "Dad's name" / "Adult name" / "Second adult name" in Google Forms by hand, never renaming the question, because answers find their column by the question's title)
- Modify: `google-portal/SETTINGS-MANUAL.md` (the two Categories columns: what, blank, example, meals-only, the `{names}` cases)
- Modify: `google-portal/SETUP-GUIDE.md` (new top box `> **If you already run 2.12.4**, 2.13 …`: paste both… (only the main Code.gs changes unless the build says otherwise), New version, Set up once (or let the upgrade run), fill Email sign-off and Greeting template on the meals rows, Make hub files)
- Modify: `CLAUDE.md` (a `**2.13 (decision 42; plan …, spec …):**` paragraph after 2.12.4, in the house style)
- Regenerate: `google-portal/dist/` via `npm run gp:build`

Emailing section content (from the spec, no real addresses or names; use e.g. `sisters@example.test`-style placeholders only if an example is needed): on groups.google.com open the sisters group, New conversation, Copy for email on the opportunity's •••, paste, cut the bold title into Subject, Post, then Yes on Did you post it? Group settings once: sisters group (who can post: managers; who can view conversations and members: managers; custom reply-to: the coordinators' group address); coordinators' group (who can post: anyone on the web; who can view conversations: members). Check the members against the ward list now and then (the group's footer lets anyone leave). The Help overlay is built from LEADER-GUIDE, so `help-build` / `help-md` tests must stay green and `HELP_ANCHORS` targets must still exist.

- [ ] **Step 1:** Write the guide changes and the CLAUDE.md paragraph.
- [ ] **Step 2:** `npm run gp:build`, then `npm run gp:build:check` — expect clean.
- [ ] **Step 3:** `npm run gp:test`, `npm test`, `npm run typecheck` — expect all PASS.
- [ ] **Step 4: Commit** `Build dist, guides and CLAUDE.md for Service Portal 2.13`.
