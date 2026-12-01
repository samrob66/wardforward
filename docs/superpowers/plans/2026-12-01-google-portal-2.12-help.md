# Google-only portal 2.12: Help inside the leader page — Implementation Plan

> **For agentic workers:** run by the orchestrator skill (one implementer for the whole plan, one
> reviewer). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Help screen on the leader page, built at `npm run gp:build` from `LEADER-GUIDE.md`
and `SETTINGS-MANUAL.md` into safe HTML, with search, collapsible sections, a table of contents,
context "?" links and optional PDF links.

**Architecture:** A small, dependency-free Markdown converter (`google-portal/help-md.mjs`)
escapes every character of the source and then adds only the markup it knows, so no raw HTML can
pass through. `build.mjs` replaces a `<!-- GP:HELP -->` marker in `leader.html` with the two
converted guides, so the Help text ships inside `GP_PAGES.leader` and `gp:build:check` catches a
stale build. `leader.html` gets a full-screen Help overlay (its own script and its own
`<style id="gp-help-css">`) that never calls the server. Two Settings rows add PDF links, filled
into the page at render time like 2.11.1's banner.

**Tech Stack:** Apps Script (V8) source in `google-portal/apps-script/`, plain HTML/JS pages,
Node build script, Vitest with jsdom-based page tests (`test/leader-dom.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-01-google-portal-help-design.md` (decision 40).

## Global Constraints

- GP_VERSION `phase-2.12` (`apps-script/00-config.js:10`).
- No new npm dependency: the converter is hand-written in `google-portal/help-md.mjs`.
- No raw HTML from the Markdown reaches the page. The guides contain angle-bracket placeholders
  (`<title>`, `<hub_url>`, `<your address>`, …): they must show as literal text.
- Help makes no server calls: no `call(` / `GP.call(` in any Help code path; the busy-buttons
  scan (`test/busy-buttons.test.mjs`, `NOT_A_CLICK` list) and the Sheets-call guard
  (`test/sheets-call-counts.test.mjs` MEASURED numbers) stay unchanged.
- `gp.css`, `gp.js`, `serve.html`, `post.html`, `me.html`, `confirm.html` and
  `hub-sections.html` are unchanged (those pages stay byte-identical). Help's CSS lives in
  `leader.html`'s own `<style id="gp-help-css">`; the "?" icon is an inline SVG drawn by a
  helper inside `leader.html` (gp.js `ICONS` has no help icon and is not touched).
- Mobile first: 375px wide, 16px gutters, no horizontal page scroll; tables scroll inside their
  own box; long words, URLs and code wrap (`overflow-wrap: anywhere`).
- Reduced motion respected (no transition/animation under `prefers-reduced-motion: reduce`).
  Help is not printed with the page; printing while Help is open prints only Help's text.
- Copy (exact): button label / `aria-label` "Help"; overlay heading "Help"; close button
  `aria-label` "Close Help"; search label "Search Help"; empty result
  `No help matches “<query>”.`; guide titles "Leader Guide" and "Settings manual"; PDF line
  `Print or download: Leader Guide (PDF)` and, bishopric only, `Settings manual (PDF)`.
- Never sign in to Google; no real member data in tests or docs. Build sessions never deploy.
- `google-portal/dist/` is generated and committed: run `npm run gp:build` after every source
  change and commit the result.

## Review Focus

1. **A background refresh re-renders the screen while Help is open** (the page refreshes behind
   the screen after actions, 2.10): Help must stay open with its search text and open sections,
   and on close focus goes to the opener if still in the document, else to the current screen's
   Help button. Test in Task 4.
2. **Angle-bracket placeholders and pasted HTML in the guides** (`*Signed in as <your
   address>*`, `<hub_url>/serve.html`): shown literally, never as tags; a `javascript:` link
   never becomes an `<a>`. Tests in Task 1.
3. **A non-bishopric leader searching for a Settings word** (e.g. "default_approvers") must get
   "No help matches", not a hidden match: the Settings manual is removed from the DOM, not just
   hidden. Test in Task 4.
4. **A bad or non-https PDF address** in Settings (`http://…`, `javascript:…`, text with a quote)
   shows no link, and Check health names it; never reaches an `href`. Test in Task 3.
5. **Search with accents and case** ("cafe" finds "Café", "DISCORD" finds "Discord") and
   clearing the search restores the table of contents with every section collapsed as before.
   Test in Task 4.

---

## File structure

- Create `google-portal/help-md.mjs` — the converter: `slugify`, `mdToHelpHtml`, `buildHelpHtml`,
  `HELP_GUIDES`.
- Modify `google-portal/build.mjs` — `buildPage('leader')` replaces `<!-- GP:HELP -->` with
  `buildHelpHtml()`.
- Modify `google-portal/LEADER-GUIDE.md` — add `##` group headings and turn each bold lead-in
  paragraph into a `###` heading (wording otherwise unchanged).
- Modify `google-portal/pages/leader.html` — Help button, overlay, its script and CSS, "?" links,
  `#gp-help-pdfs` placeholder element.
- Modify `google-portal/apps-script/00-config.js` — two Settings rows, TEXT_SETTINGS,
  FIELD_NOTES, GP_VERSION.
- Modify `google-portal/apps-script/10-web.js` — `isHelpPdfUrl_`, `themeOf_` (or a sibling
  `helpPdfsOf_`) and the leader branch of `renderPage_`.
- Docs: `SETTINGS-MANUAL.md`, `SETUP-GUIDE.md`, `LEADER-GUIDE.md`, root `CLAUDE.md`.
- Tests: create `test/help-md.test.mjs`, `test/help-build.test.mjs`, `test/help-settings.test.mjs`,
  `test/leader-help.test.mjs`.

---

### Task 1: The Markdown converter

**Files:**
- Create: `google-portal/help-md.mjs`
- Test: `google-portal/test/help-md.test.mjs`

**Interfaces:**
- Produces:
  - `slugify(text: string): string` — lowercase, NFD + strip `̀-ͯ`, every run of
    non-`[a-z0-9]` becomes `-`, trimmed of `-`. `"1. Settings tab"` → `"1-settings-tab"`.
  - `mdToHelpHtml(md: string, opts: {prefix: string, guide: string, title: string}): {html: string, anchors: string[]}`
  - `HELP_GUIDES: Array<{file: string, prefix: string, guide: string, title: string}>` =
    `[{file:'LEADER-GUIDE.md', prefix:'lg', guide:'leader', title:'Leader Guide'}, {file:'SETTINGS-MANUAL.md', prefix:'sm', guide:'settings', title:'Settings manual'}]`
  - `buildHelpHtml(readFile?: (name) => string): string` — both guides in `HELP_GUIDES` order,
    joined with `\n`; default `readFile` reads from `google-portal/`.

**Supported Markdown (the whole list; anything else is an escaped paragraph):** ATX headings
`#` (the guide's title line: dropped, the guide's `title` is used instead), `##`, `###`;
paragraphs (consecutive non-blank lines joined with a space); `- ` / `* ` bullet lists and
`N. ` numbered lists (a line indented under an item continues it); pipe tables (header row,
`|---|` separator, body rows); `**bold**`; `*italic*` and `_italic_` (word-bounded underscores
only, so `leader_banner_url` stays as is); `` `code` `` (no formatting inside code);
`[text](https://…)` links; bare `https://…` URLs autolinked, trailing `.,;:!?)` left outside the
link. Links get `target="_blank" rel="noopener noreferrer"`; only `https:` targets become
links (any other `[text](url)` renders as its escaped text). Escaping (`& < > " '`) happens on
the raw text before any markup is added.

**Output shape** (one guide; ids are `<prefix>-<slugify(heading)>`, a repeated id gets `-2`,
`-3`; the guide id is the prefix itself):

```html
<section class="gp-hg" id="lg" data-guide="leader">
<h2 class="gp-hg-title">Leader Guide</h2>
<div class="gp-hg-intro">…text before the first ## …</div>
<section class="gp-hs gp-hs2" id="lg-signing-in">
<h3 class="gp-hs-h"><button type="button" class="gp-hs-btn" aria-expanded="false" aria-controls="lg-signing-in-body">Signing in</button></h3>
<div class="gp-hs-body" id="lg-signing-in-body" hidden>
  …paragraphs before the first ###…
  <section class="gp-hs gp-hs3" id="lg-getting-in">
  <h4 class="gp-hs-h"><button … aria-controls="lg-getting-in-body">Getting in</button></h4>
  <div class="gp-hs-body" id="lg-getting-in-body" hidden>…</div>
  </section>
</div>
</section>
</section>
```

A table is wrapped `<div class="gp-h-table" role="region" aria-label="Table" tabindex="0"><table>…</table></div>`.
`anchors` lists every section id (both levels) in document order. Output is deterministic (no
dates, no randomness).

- [ ] **Step 1: Write the failing tests** in `test/help-md.test.mjs`:
  - `slugify('1. Settings tab') === '1-settings-tab'`, `slugify('Café — Ünïcode!') === 'cafe-unicode'`.
  - Escaping: `mdToHelpHtml('# T\n\nA *Signed in as <your address>* and <script>alert(1)</script> <img src=x onerror=y>', o).html`
    contains `&lt;your address&gt;`, `&lt;script&gt;`, `&lt;img` and no `<script`, `<img`,
    `onerror=` outside escaped text (assert `!/<(script|img|iframe|style)/i.test(html)`).
  - `[x](javascript:alert(1))` → no `href`, text `x` kept; `[x](http://a.b)` → no `<a`;
    `[Docs](https://a.b/c)` → `<a href="https://a.b/c" target="_blank" rel="noopener noreferrer">Docs</a>`.
  - Bare URL `see https://a.b/x.` → link to `https://a.b/x`, the `.` after `</a>`; a URL with
    `"` cannot break the attribute (it is `&quot;` inside).
  - `leader_banner_url` stays literal (no `<em>`); `**Copy**` → `<strong>Copy</strong>`;
    `` `a*b*c` `` → `<code>a*b*c</code>`.
  - Lists: three `- ` lines → one `<ul>` with three `<li>`; `1. a\n2. b` → `<ol>`; an indented
    continuation line joins its item.
  - Table: `| A | B |\n|---|---|\n| 1 | 2 |` → wrapper `div.gp-h-table` with `<th>A</th>` and
    `<td>2</td>`.
  - Sections: `## One\n### Two\n## One` → anchors `['lg-one','lg-two','lg-one-2']`; buttons have
    `aria-expanded="false"` and `aria-controls` equal to an existing `-body` id; bodies `hidden`.
  - Tag whitelist: every tag in the output of a mixed sample is one of `section div h2 h3 h4 p
    ul ol li table thead tbody tr th td strong em code a button` (regex over `<\/?([a-z0-9]+)`).
- [ ] **Step 2:** Run `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/help-md.test.mjs` — FAIL (module missing).
- [ ] **Step 3:** Implement `google-portal/help-md.mjs` (ES module, no dependencies).
- [ ] **Step 4:** Run the same command — PASS.
- [ ] **Step 5:** Commit `google-portal 2.12: Markdown-to-Help converter`.

### Task 2: Guides into the build

**Files:**
- Modify: `google-portal/LEADER-GUIDE.md`, `google-portal/build.mjs` (`buildPage`, build.mjs:46-56),
  `google-portal/pages/leader.html` (placeholder only in this task)
- Test: `google-portal/test/help-build.test.mjs`

**Interfaces:**
- Consumes: `buildHelpHtml`, `mdToHelpHtml`, `HELP_GUIDES` (Task 1).
- Produces: in the built leader page, `#gp-help-src` holds both guides; these section ids
  exist (the context-link targets, used by Task 4 as `HELP_ANCHORS`):
  `lg-getting-in`, `lg-show-on-service-opportunities-page`, `lg-copy-for-discord-and-copy-for-email`,
  `lg-who-gets-the-approval-emails`, `lg-pre-approving-members`,
  `lg-request-forms-the-forms-tab`, `lg-progress`.

LEADER-GUIDE.md restructuring rules: add `##` group headings (your choice of grouping and
names, e.g. Signing in / Opportunities / Volunteers and approval / Requests and forms / Meals /
Christmas / The Service Sheet); turn each paragraph-leading bold lead-in `**X.** rest` into
`### X` followed by `rest` (drop the trailing period; `**Copy for Discord and Copy for email**
(2.11).` → `### Copy for Discord and Copy for email` then `(2.11). On a post…` rephrased only as
little as needed to read as a sentence). In the meals list (around lines 384–391), split the
**Show on Service Opportunities page** and **Progress** bullets into their own `###` sections
(`### Show on Service Opportunities page`, `### Progress`) with the bullet text as paragraphs.
No other wording change. Keep the `#` title line.

- [ ] **Step 1: Write the failing tests** in `test/help-build.test.mjs`:
  - `buildPage('leader')` (as other page tests import it) contains `id="gp-help-src"`, `id="lg"`
    and `id="sm"`, and does not contain `<!-- GP:HELP -->`.
  - Each id in the Task 2 Produces list is in the built page.
  - The Help part of the built page (between the `gp-help-src` open tag and its close) passes the
    Task 1 tag whitelist and contains `&lt;hub_url&gt;` (a placeholder from the guides) and no
    `<script`.
  - `dist/Code.gs` equals `buildCode()` (already in build.test.mjs; keep) and contains
    `lg-getting-in` (so the committed dist carries Help).
  - Staleness: `buildHelpHtml(name => original(name) + '\n\n## Zzz new section\n')` differs from
    `buildHelpHtml()` and contains `lg-zzz-new-section` (proves the guide text feeds the build).
  - `buildPage('serve')`, `post`, `me`, `confirm` equal their output before this change: assert
    none contains `gp-help`.
- [ ] **Step 2:** Run `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/help-build.test.mjs` — FAIL.
- [ ] **Step 3:** Restructure LEADER-GUIDE.md as above; add to `leader.html` (inside `<main>`,
  after the existing screens) `<div id="gp-help-src" hidden><!-- GP:HELP --></div>`; in
  `buildPage`, for `leader` only, replace `<!-- GP:HELP -->` with `buildHelpHtml()` (a function
  replacement, so `$` in the guides is literal).
- [ ] **Step 4:** Run the test — PASS. Run `npm run gp:build` then `npm run gp:test` — all PASS.
- [ ] **Step 5:** Commit `google-portal 2.12: guides built into the leader page` (with `dist/`).

### Task 3: PDF link Settings rows

**Files:**
- Modify: `google-portal/apps-script/00-config.js` (SETTINGS_ROWS :218-251, TEXT_SETTINGS :253,
  FIELD_NOTES.settings :263-290, GP_VERSION :10), `google-portal/apps-script/10-web.js`
  (`themeOf_` :370-416, `renderPage_` :547-575), `google-portal/pages/leader.html`
- Test: `google-portal/test/help-settings.test.mjs`

**Interfaces:**
- Produces:
  - Settings rows `leader_guide_url` and `settings_manual_url` (default `''`, in TEXT_SETTINGS,
    FIELD_NOTES: "Optional. The https link to the Leader Guide PDF in the Service Portal's Drive
    folder (shared with leaders). Blank: Help shows no PDF link. Run Make hub files after
    changing it." and the same for the Settings manual, "shown to the bishopric only").
  - `isHelpPdfUrl_(u: string): boolean` — same rule as `isThemeImageUrl_` (https, ≤ 500,
    `/^https:\/\/[^\s"'()<>\\]+$/i`); may simply delegate to it.
  - `themeOf_` result gains `helpLeaderPdf` and `helpSettingsPdf` (`''` when blank or bad); a bad
    non-blank value adds a Check health problem line naming the row, like `leader_banner_url`
    (10-web.js:387-390).
  - The leader page carries `<div id="gp-help-pdfs" hidden data-leader="{{HELP_LEADER_PDF}}"
    data-settings="{{HELP_SETTINGS_PDF}}"></div>` (outside any `<script>`, so `fillTemplate_`
    HTML-escapes the values); `renderPage_` passes both values for `name === 'leader'`.
    Task 4 reads `dataset.leader` / `dataset.settings`.
  - GP_VERSION `'phase-2.12'`.

- [ ] **Step 1: Write the failing tests** in `test/help-settings.test.mjs` (use the harness the
  existing `leader-banner.test.mjs` / `theme.test.mjs` use):
  - Set up on a fresh install adds both rows as plain text with their notes; the upgrade from
    `phase-2.11.1` adds them once (running it twice adds no duplicates).
  - Rendered leader page with `leader_guide_url = https://drive.google.com/file/d/abc/view` has
    `data-leader="https://drive.google.com/file/d/abc/view"`; blank → `data-leader=""`.
  - `http://x.y/a.pdf`, `javascript:alert(1)`, `https://a.b/"onmouseover=x` → `data-leader=""`
    and Check health output contains a PROBLEM naming `leader_guide_url`; same for
    `settings_manual_url`.
  - Rendered `serve`, `post`, `me`, `confirm` pages are unchanged by setting both rows.
  - `GP_VERSION === 'phase-2.12'`.
- [ ] **Step 2:** Run `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/help-settings.test.mjs` — FAIL.
- [ ] **Step 3:** Implement as in Interfaces. Update `test/field-notes.test.mjs` only if it lists
  keys explicitly.
- [ ] **Step 4:** Run the test, then `npm run gp:build` and `npm run gp:test` — PASS
  (sheets-call-counts unchanged).
- [ ] **Step 5:** Commit `google-portal 2.12: PDF link settings for Help` (with `dist/`).

### Task 4: The Help screen

**Files:**
- Modify: `google-portal/pages/leader.html`
- Test: `google-portal/test/leader-help.test.mjs` (uses `openLeader`, `BOOT`, `WHOAMI`,
  `postOf` from `test/leader-dom.mjs`; built page via `opts.html` where Settings matter)

**Interfaces:**
- Consumes: `#gp-help-src` and the anchor ids (Task 2); `#gp-help-pdfs` (Task 3);
  `me.access.isBishopric` from the boot/whoami answer (09-api-leader.js:53-72).
- Produces (page-internal):
  - `HELP_ANCHORS = {signin:'lg-getting-in', showOnServe:'lg-show-on-service-opportunities-page', discord:'lg-copy-for-discord-and-copy-for-email', approvers:'lg-who-gets-the-approval-emails', preapprove:'lg-pre-approving-members', forms:'lg-request-forms-the-forms-tab', progress:'lg-progress'}`
  - `openHelp(anchorId?: string, opener?: Element): void`, `closeHelp(): void`,
    `helpButton(): HTMLButtonElement` (the header "?" button, `data-help-btn`),
    `helpLink(key: keyof HELP_ANCHORS, label: string): HTMLButtonElement` (small "?" button,
    `class="gp-helplink"`, `aria-label` = `Help: <label>`).

**Behavior:**
- **Help button** (`aria-label="Help"`, inline "?" SVG, `.gp-icbtn`) in every app bar the page
  draws (each main tab, the post screen, the form screen) and in the sign-in header `#gp-head`.
- **Overlay** `div#gp-help.gp-help` appended once to `document.body` (outside `render()`'s
  container, so re-renders never touch it), `role="dialog"`, `aria-modal="true"`,
  `aria-labelledby` its "Help" heading; full screen like `.gp-form-screen`; app bar with "Help"
  and a close button (`aria-label="Close Help"`). Open: page behind gets `inert` (or
  `aria-hidden`) and no body scroll; focus moves to the search box (or, opened at an anchor, to
  that section's button). Escape closes; Tab stays inside the overlay; on close, focus returns to
  the opener if it is still in the document, else to the current screen's `[data-help-btn]`.
- **Content:** on first open, clone `#gp-help-src`'s children into the overlay body. Signed in:
  remove the `[data-guide="settings"]` guide unless `me.access.isBishopric === true`. Signed out
  (sign-in screen): show only section `lg-getting-in` (and its parent heading), expanded; no
  search, no table of contents, no PDF line.
- **Table of contents** at the top (signed in): per remaining guide, its title and a list of its
  `##` sections as buttons; activating one opens that section and moves focus to its button.
- **Sections:** clicking `.gp-hs-btn` toggles its body's `hidden` and `aria-expanded`
  (event delegation on the overlay). `openHelp(anchor)` opens the section and every ancestor,
  then scrolls it into view (`block: 'start'`, `behavior: 'auto'`).
- **Search** (`<input type="search">`, label "Search Help"): on `input`, normalize query and
  text with `toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')`; match on a
  section's heading or own text (`###` sections, and `##` sections with no `###`). Matching
  sections show, opened, with their ancestors opened; others hide; the table of contents hides.
  No match: a `p` with `textContent` `No help matches “<query>”.` (never `innerHTML`). Empty
  query: restore the table of contents and the open/closed state from before the search began.
- **PDF line** at the bottom (signed in): `Print or download: ` + link `Leader Guide (PDF)` when
  `dataset.leader` is non-empty, and for the bishopric ` · ` + `Settings manual (PDF)` when
  `dataset.settings` is non-empty; links built with `createElement` + `href` +
  `target="_blank" rel="noopener noreferrer"`; no line when neither shows.
- **Context "?" links** (`helpLink`) next to: the Show on Serve switch (`showSwitch`, ~:1800)
  and the form's `#gp-show` box (`shareBlock`, ~:2379) → `showOnServe`; the Discord line
  (`discordNote`, ~:1792) → `discord`; the pre-approve box heading (`preapproveBox`, ~:1261) →
  `preapprove`; the Waiting tab's heading → `approvers`; the Forms tab heading (`renderForms`,
  ~:880) → `forms`; the Progress summary (`progressBlock`, ~:1851; the "?" sits beside the
  summary, not inside it, so it does not toggle the details) → `progress`. Each calls
  `openHelp(HELP_ANCHORS[key], button)`.
- **CSS** in `<style id="gp-help-css">`: 16px side gutters, max-width matching the app column,
  `.gp-h-table { overflow-x: auto }`, `overflow-wrap: anywhere` on body text, `code` and links;
  no transitions under `prefers-reduced-motion: reduce`; `@media print`: when Help is open,
  print only `#gp-help` (hide everything else, hide its app bar, search and buttons' chrome);
  when closed, `#gp-help` is not printed.

- [ ] **Step 1: Write the failing tests** in `test/leader-help.test.mjs`:
  - Signed in (BOOT, non-bishopric): every main tab's app bar has `[data-help-btn]`; clicking it
    opens `#gp-help` with `role="dialog"`, focus in the search box; Escape closes it and focus is
    back on that button.
  - Non-bishopric: `#gp-help [data-guide="settings"]` is absent; searching `default_approvers`
    shows `No help matches “default_approvers”.`; bishopric (`access.isBishopric: true`): the
    Settings guide is present and the same search shows at least one section.
  - Search `discord` (and `DISCORD`) shows `#lg-copy-for-discord-and-copy-for-email` opened;
    clearing restores the table of contents and all sections collapsed.
  - Accent: inject a section whose heading text is `Café` into `#gp-help-src` before opening
    (or use `opts.html` with a test guide) and search `cafe` finds it.
  - Toggling a section flips `aria-expanded` and `hidden`.
  - Each context link exists where expected for an editor (post with `canEdit: true`, Discord
    data as in `leader-discord.test.mjs`; `canManagePreapprove: true`; Forms tab) and opens Help
    with its anchor section un-hidden.
  - Every value of `HELP_ANCHORS` is an id in the built page (fails if a guide heading is renamed).
  - Background re-render while open (call the page's refresh path, e.g. trigger an action whose
    answer re-renders): `#gp-help` still open with the same search text; close focuses the
    current screen's `[data-help-btn]` when the opener was replaced.
  - Sign-in screen (RELINK / no link): `#gp-head` has `[data-help-btn]`; Help shows
    `#lg-getting-in` expanded and no search box, no table of contents, no PDF line.
  - PDF line: built page with both data attributes set — non-bishopric sees only
    `Leader Guide (PDF)`, bishopric sees both; both blank → no PDF line.
  - No server calls: the recorded actions while opening, searching, toggling, following a "?"
    link and closing Help are none.
  - CSS: the built page's `#gp-help-css` contains `overflow-x: auto` for `.gp-h-table`, a
    `prefers-reduced-motion` block and an `@media print` block.
- [ ] **Step 2:** Run `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/leader-help.test.mjs` — FAIL.
- [ ] **Step 3:** Implement in `leader.html`.
- [ ] **Step 4:** Run the test, then `npm run gp:build` and `npm run gp:test` — PASS, with
  `busy-buttons.test.mjs` and `sheets-call-counts.test.mjs` unchanged and green.
- [ ] **Step 5:** Commit `google-portal 2.12: Help screen on the leader page` (with `dist/`).

### Task 5: Docs and full verification

**Files:**
- Modify: `google-portal/SETTINGS-MANUAL.md` (### entries for `leader_guide_url` and
  `settings_manual_url` in section 1, next to `leader_banner_url`), `google-portal/SETUP-GUIDE.md`
  (new box above the 2.11 box at line 42, same blockquote format), `google-portal/LEADER-GUIDE.md`
  (a short `### Help` section near the top: the "?" button, search, the "?" links),
  root `CLAUDE.md` (a **2.12 (decision 40; …)** paragraph after 2.11.1's, listing the converter
  file, the marker, the anchors, the two rows, GP_VERSION, and that Help makes no server calls).

SETUP-GUIDE box text — "**If you already run 2.11.1**, 2.12 adds Help to the leader page …" with
steps: 1. paste the new `Code.gs` and Save (`appsscript.json` unchanged; sign-in project
unchanged); 2. Deploy > Manage deployments > pencil > New version > Deploy; 3. run Service Portal
> Set up once (adds `leader_guide_url` and `settings_manual_url`, blank, plain text, with notes);
4. optional: save the Leader Guide and Settings manual as PDFs in the Service Portal's Drive
folder shared with leaders, and paste each file's link into its row; 5. run Make hub files and
replace `leader.html` on the hub (the other pages are unchanged); 6. Try it: open the leader page,
tap "?", search "Discord".

- [ ] **Step 1:** Write the docs.
- [ ] **Step 2:** Run `npm run gp:build`, then `npm run gp:build:check`, `npm run gp:test`,
  `npm test`, `npm run typecheck` — all pass (docs feed Help, so dist changes).
- [ ] **Step 3:** Commit `google-portal 2.12: docs, CLAUDE.md, dist`.
