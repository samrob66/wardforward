# Google-only portal 2.11.1: a banner on the leader page and a breadcrumb back to the hub — plan

> **For agentic workers:** this plan is run by the orchestrator skill (one implementer for the
> whole plan, one reviewer). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Settings `leader_banner_url` puts a wide 4:1 picture at the top of the leader page, and
Settings `hub_url` puts a breadcrumb back to the hub at the top of the five hub pages (serve, post,
me, confirm, leader).

**Architecture:** both are drawn at render time in `renderPage_` (`apps-script/10-web.js`), like
the theme and the icon, so the exec page and Make hub files' copies get them alike. The markup is
inserted just before the page's `<header class="gp-head` and its CSS goes into `<head>` as its own
`<style>` block, only when the setting is set, so a page with both settings blank is byte-identical
to 2.11. No page template, `gp.css` or `gp.js` change.

**Tech Stack:** Google Apps Script source in `google-portal/apps-script/NN-*.js`, pages in
`google-portal/pages/`, Vitest in Node (`npm run gp:test`), built to committed `google-portal/dist/`.

**Spec:** `docs/superpowers/specs/2026-12-01-google-portal-leader-banner-design.md` (decision 39,
approved by Sam 2026-12-01).

All paths below are under `google-portal/` unless they start with `docs/` or `CLAUDE.md`.

## Global Constraints

- GP_VERSION becomes `'phase-2.11.1'`; the upgrade adds the `leader_banner_url` Settings row as a
  plain-text cell (`TEXT_SETTINGS`) with its FIELD_NOTES.
- Both settings blank (and `hub_url` blank or unsafe): every rendered page (exec and hub copies,
  all five) is byte-identical to 2.11's output. `hub-sections.html` never changes.
- Banner: `<img>` with `alt="<ward name> leaders"` (ward name blank: `alt="Leaders"`), address
  HTML-escaped, `width: 100%`, `aspect-ratio: 4 / 1`, `object-fit: cover`, rounded like the
  category pictures (use the same radius as `.gp-pic-top` in gp.css), hidden in print. Leader page
  only.
- Breadcrumb: `<nav class="gp-crumbs" aria-label="Breadcrumb">` with an `<ol>`; separator "›" is
  decoration (`aria-hidden="true"`); the last part (the current page) is a `<span
  aria-current="page">`, never a link; earlier parts are links. One line; the last part shortens
  with an ellipsis on a narrow screen. Hidden in print. Texts, exactly:
  - first part: `<ward name> links` (ward name blank: `Home`), linking to `hub_url` as written
    (trimmed);
  - serve: first › `Service Opportunities`;
  - post: first › `Service Opportunities` (link to `<hub_url without trailing slashes>/serve.html`)
    › the opportunity's title;
  - me: first › `My sign-ups`;
  - leader: first › `Leaders`;
  - confirm: the first part only (a link; no `aria-current`).
- Links are absolute (the pages already have `<base target="_top">`, so they leave Google's frame
  on exec pages).
- No real member data in tests or docs (Handbook 38.8.48.3): example wards only
  (Riverbend 1st Ward, `https://rb1.example.test/links/`).
- Every waiting button keeps `GP.busyCall` (no new buttons here); the Sheets-call guard
  (`test/sheets-call-counts.test.mjs`) must not grow: both features read only `settings_()`, which
  every render already reads.
- `dist/` is generated (`npm run gp:build`), never hand-edited, and committed.

## Review Focus

1. **The post title is untrusted text** (a leader types it). It reaches the crumb only by
   `textContent`, never `innerHTML`; a title like `<img src=x onerror=alert(1)>` shows as text.
   Test in Task 2.
2. **`hub_url` with odd characters** (quotes, spaces, `javascript:`, `http:`): no breadcrumb at all,
   and Check health names it once. Test in Task 2.
3. **The leader page hides its header once signed in** (`gp-head` gets `gp-hidden`, leader.html
   ~line 696): the banner and breadcrumb sit outside the header, so they stay on the signed-in
   screens and the sign-in screen. Test in Task 3 with the leader DOM harness
   (`test/leader-dom.mjs`).
4. **A ward name with `&`, `<` or quotes** in the crumb text and the banner `alt`: escaped. Tests in
   Tasks 1 and 2.
5. **`hub_url` with or without a trailing slash** (`…/links` vs `…/links/`): the serve link is
   `…/links/serve.html` either way, never `//serve.html`. Test in Task 2.

---

### Task 1: `leader_banner_url` setting and the banner

**Files:**
- Modify: `apps-script/00-config.js` (GP_VERSION; Settings defaults list next to
  `theme_icon_url`; `TEXT_SETTINGS`; `FIELD_NOTES.Settings`)
- Modify: `apps-script/10-web.js` (`themeOf_`, `renderPage_`, new `bannerHtml_`)
- Modify: `apps-script/12-setup.js` only if the 2.10.2 `theme_icon_url` upgrade path needs a line
  for the new row (follow exactly how `theme_icon_url` was added by the `phase-2.10.2` upgrade)
- Test: new `test/leader-banner.test.mjs`; update any test pinning GP_VERSION or the Settings row
  list / FIELD_NOTES keys

**Interfaces:**
- Produces: `themeOf_(s).leaderBanner` (string, '' when blank or bad); a bad value pushes
  `'leader_banner_url must be a full https address of a picture (no spaces or quotes); it is ignored.'`
  onto `problems` (Check health already prints `themeOf_(s).problems`, 12-setup.js ~line 817).
- Produces: `bannerHtml_(t, s)` → `''` or the `<img class="gp-banner" …>` markup.
- Produces: `insertBeforeHeader_(html, markup)` → `html` with `markup` inserted just before the
  first `<header class="gp-head` (that line's indentation kept); Task 2 uses it too.

- [ ] **Step 1: Write the failing tests** in `test/leader-banner.test.mjs` (use the harness the
  2.10.2 icon tests use in `test/theme.test.mjs`):
  - `blank leaves every page byte-identical`: for each of serve, post, me, confirm, leader,
    `renderPage_(name, s, true)` and `(…, false)` with `leader_banner_url: ''` equal the same calls
    with the key absent (and with `hub_url` blank).
  - `set puts one picture at the top of the leader page`: `leader_banner_url:
    'https://rb1.example.test/links/pictures/leaders.png'`, `ward_name: 'Riverbend 1st Ward'` →
    exactly one `<img class="gp-banner"`, its `src` is that address, `alt="Riverbend 1st Ward
    leaders"`, and it comes after `<main` and before `<header class="gp-head`.
  - `escapes`: `ward_name: 'R & <B>'` → `alt="R &amp; &lt;B&gt; leaders"`; an address with `&` in
    its query (`https://rb1.example.test/b.png?a=1&b=2`) appears as `a=1&amp;b=2` in `src`.
  - `only the leader page`: serve/post/me/confirm with the banner set contain no `gp-banner`.
  - `bad address is ignored and reported`: `'http://x.test/a.png'` and
    `'https://x.test/a b.png'` → no `gp-banner`, and `themeOf_(s).problems` contains the
    leader_banner_url line.
  - `CSS`: with the banner set, the leader page's head has a `<style id="gp-banner-css">`
    with `aspect-ratio: 4 / 1`, `width: 100%`, `object-fit: cover`, and an `@media print` rule
    hiding `.gp-banner`.
  - `upgrade`: running the phase-2.11.1 upgrade on a 2.11 Settings tab adds a
    `leader_banner_url` row whose value cell is plain text (`@`) and whose key has the FIELD_NOTES
    note (follow the 2.10.2 `theme_icon_url` upgrade test).
- [ ] **Step 2: Run** `npx vitest run --config vitest.config.mjs test/leader-banner.test.mjs`
  (from `google-portal/`). Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `00-config.js`: `GP_VERSION = 'phase-2.11.1'`; Settings default row
    `['leader_banner_url', '', 'Optional wide picture across the top of the leader page: a full https address, 4:1 (2400 x 600 or 1600 x 400). Blank: no picture. Run Make hub files after a change.']`
    right after `theme_icon_url`; add the key to `TEXT_SETTINGS`; FIELD_NOTES
    `leader_banner_url: ['Optional (2.11.1): a wide picture across the top of the leader page, the full width of the page. A full https address of a picture 4:1, like the Categories pictures (2400 × 600 or 1600 × 400); the whole picture shows, so words may sit anywhere.', 'Blank: no picture. A bad value: Check health says so and no picture is shown. Run Make hub files after a change.', 'Example: https://rb1.example.test/links/pictures/leaders.png']`.
  - `10-web.js` `themeOf_`: add `leaderBanner: ''` to `t`; check `leader_banner_url` exactly like
    `theme_icon_url`.
  - `bannerHtml_(t, s)`: `''` when `!t.leaderBanner`; else
    `'<img class="gp-banner" src="' + esc(t.leaderBanner) + '" alt="' + esc((s.ward_name ? s.ward_name + ' leaders' : 'Leaders')) + '">\n'`.
  - `renderPage_`: for `name === 'leader'` only, insert `bannerHtml_` before the first
    `<header class="gp-head` (keeping that line's indentation) and add the `gp-banner-css` style
    to `head`. The CSS block (exact):
    ```css
    .gp-banner { display: block; width: 100%; aspect-ratio: 4 / 1; object-fit: cover; border-radius: <the .gp-pic-top radius>; margin: 0 0 0.8rem; }
    @media print { .gp-banner { display: none; } }
    ```
    Insert into the filled page after `fillTemplate_` (so nothing in it is read as a placeholder),
    the same way the theme head is, and with a replace function (not a replacement string, so `$`
    in an address is literal).
- [ ] **Step 4: Run** the test file and `npm run gp:test`. Expected: PASS, nothing else fails.
- [ ] **Step 5: Commit** `google-portal 2.11.1: leader_banner_url banner on the leader page`.

### Task 2: the breadcrumb on the five hub pages

**Files:**
- Modify: `apps-script/10-web.js` (new `crumbsOf_`, `crumbsHtml_`; `renderPage_`)
- Modify: `apps-script/12-setup.js` Check health (the `hub_url` line, ~line 653) only to report an
  unsafe `hub_url`
- Test: new `test/hub-breadcrumb.test.mjs`

**Interfaces:**
- Consumes: `isSafeHubLink_(u)` (10-web.js ~line 500), `esc`, Task 1's insert-before-header helper.
- Produces: `crumbsOf_(s)` → `{ home: '<hub_url trimmed>', serve: '<hub_url without trailing
  slashes>/serve.html' }` or `null` when `hub_url` is blank or fails `isSafeHubLink_` (trimmed).
- Produces: `crumbsHtml_(name, s)` → `''` or the `<nav class="gp-crumbs" …>` markup (plus, on
  post, the inline title script below).

- [ ] **Step 1: Write the failing tests** in `test/hub-breadcrumb.test.mjs`:
  - `hub_url blank: byte-identical` for all five pages, exec and hub (covered with Task 1's test
    too; keep one here for hub_url alone).
  - `serve/me/leader/post/confirm parts`: with `hub_url: 'https://rb1.example.test/links/'`,
    `ward_name: 'Riverbend 1st Ward'`, parse the `<nav class="gp-crumbs" aria-label="Breadcrumb">`
    and assert the exact visible parts and links listed in Global Constraints; the last part has
    `aria-current="page"` and is not a link (confirm: one link part, no `aria-current`); separators
    carry `aria-hidden="true"`; the nav comes after `<main` and before `<header class="gp-head`;
    on leader with a banner set too, the order is nav, then banner, then header.
  - `trailing slash`: `hub_url` `'https://rb1.example.test/links'` and `'…/links/'` both give
    serve link `https://rb1.example.test/links/serve.html`; the home link is the address as written.
  - `ward name blank`: first part reads `Home`.
  - `escapes`: `ward_name: 'R & <B>'` → `R &amp; &lt;B&gt; links`.
  - `unsafe hub_url`: `'http://rb1.example.test/'`, `'javascript:alert(1)'`,
    `'https://rb1.example.test/a b'`, `'https://rb1.example.test/"x'` → no `gp-crumbs` on any
    page, and Check health has one line `PROBLEM hub_url must be a full https address (letters,
    digits, dots, dashes and slashes); the breadcrumb is left out.` (match the existing PROBLEM
    line style; if Check health already reports a bad hub_url, reuse that line and don't add a
    second).
  - `CSS`: a `<style id="gp-crumbs-css">` in the head with `white-space: nowrap`, `text-overflow:
    ellipsis` on the last part, and `@media print { .gp-crumbs { display: none; } }`.
  - `post title follows the page` (DOM, with the jsdom-style harness the pages tests use): render
    post with hub set; after the page sets `#gp-title` to `'<img src=x onerror=alert(1)>'`, the
    crumb's current part's `textContent` equals that string and contains no element.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `crumbsHtml_(name, s)`: build
    ```html
    <nav class="gp-crumbs" aria-label="Breadcrumb"><ol>
    <li><a href="HOME">WARD links</a></li>
    <li><span class="gp-crumb-sep" aria-hidden="true">›</span><span aria-current="page">Service Opportunities</span></li>
    </ol></nav>
    ```
    per page, every value through `esc`. Post's middle part is a link to `serve`; its last part is
    `<span id="gp-crumb-here" aria-current="page">Service Opportunity</span>` (the page's own
    starting title), followed by this inline script (exact; it mirrors `#gp-title`, which post.html
    sets from the API at line ~252, by `textContent` only):
    ```html
    <script>(function () { var h = document.getElementById('gp-title'), c = document.getElementById('gp-crumb-here'); if (!h || !c || !window.MutationObserver) return; var sync = function () { c.textContent = h.textContent; }; new MutationObserver(sync).observe(h, { childList: true, characterData: true, subtree: true }); sync(); })();</script>
    ```
    Because the nav sits before the `<h1 id="gp-title">`, the script must run after the h1 exists:
    put the script right after `</header>` (insert it after the first `</header>`), not inside the
    nav.
  - CSS block `gp-crumbs-css` (exact apart from colours, which use gp.css variables already used
    for small text, e.g. `--gp-muted` and `--gp-link`; check the names in gp.css):
    ```css
    .gp-crumbs { margin: 0 0 0.6rem; font-size: 0.9rem; }
    .gp-crumbs ol { display: flex; list-style: none; margin: 0; padding: 0; white-space: nowrap; overflow: hidden; }
    .gp-crumbs li { flex: none; }
    .gp-crumbs li:last-child { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .gp-crumb-sep { margin: 0 0.4em; }
    @media print { .gp-crumbs { display: none; } }
    ```
  - `renderPage_`: insert `crumbsHtml_` before the header for all five pages (before the banner on
    leader), and the CSS into `head`. Unsafe/blank `hub_url`: nothing.
- [ ] **Step 4: Run** the file and `npm run gp:test`. Expected: PASS (call-count guard unchanged).
- [ ] **Step 5: Commit** `google-portal 2.11.1: breadcrumb back to the hub on every hub page`.

### Task 3: leader page screens, docs, build, verify

**Files:**
- Test: `test/leader-banner.test.mjs` (DOM case)
- Modify: `SETTINGS-MANUAL.md`, `SETUP-GUIDE.md`, `CLAUDE.md` (repo root), `dist/` (generated)

- [ ] **Step 1: Leader screens test** (with `test/leader-dom.mjs`): render leader with banner and
  hub set; run the page to the sign-in screen, then to a signed-in tab (the harness's usual boot
  fakes); on both, `.gp-banner` and `.gp-crumbs` are present and not inside an element with
  `gp-hidden`. Run; it passes (or fix Task 1/2's insertion point until it does). Commit.
- [ ] **Step 2: SETTINGS-MANUAL.md**: a `leader_banner_url` entry next to `theme_icon_url`, in the
  same style (what it does, size 4:1 2400 × 600 or 1600 × 400, the whole picture shows, put it in
  the hub's `pictures/` folder, blank = none, bad value = Check health, run Make hub files); and in
  the `hub_url` entry one sentence: when set, every hub page shows a breadcrumb back to the hub.
- [ ] **Step 3: SETUP-GUIDE.md**: an **"If you already run 2.11"** box above the 2.10.3 one, same
  style: (1) paste the new `Code.gs`, Save (`appsscript.json` unchanged: verify); (2) Deploy >
  Manage deployments > pencil > New version > Deploy; (3) Service Portal > Set up once (the
  upgrade adds the `leader_banner_url` row); (4) put the banner (4:1, 2400 × 600 or 1600 × 400) in
  the hub's `pictures/` folder and paste its full address into `leader_banner_url`; (5) Make hub
  files and give the hub owner the five page files (`serve.html`, `post.html`, `confirm.html`,
  `leader.html`, `me.html`; `hub-sections.html` unchanged: verify against the built output);
  (6) try it: the leader page shows the picture; Service Opportunities shows "<ward> links ›
  Service Opportunities" and the first part goes back to the hub. Point "coming from before 2.11"
  at the 2.11 box.
- [ ] **Step 4: Build** `npm run gp:build` (from the repo root), then `npm run gp:build:check`.
- [ ] **Step 5: CLAUDE.md**: after the 2.11 paragraph add a `**2.11.1 (decision 39; plan
  docs/superpowers/plans/2026-12-01-google-portal-2.11.1-banner-breadcrumb.md, spec
  docs/superpowers/specs/2026-12-01-google-portal-leader-banner-design.md):**` paragraph: Settings
  `leader_banner_url` (plain text, `isThemeImageUrl_`, Check health) draws a 4:1 `.gp-banner` at
  the top of the leader page (exec and hub, outside the header, not printed, `alt` "<ward>
  leaders"); a safe `hub_url` (`isSafeHubLink_`) draws `<nav class="gp-crumbs"
  aria-label="Breadcrumb">` on serve, post, me, confirm and leader (texts as built; post mirrors
  `#gp-title` by `textContent`); both via `renderPage_` with their own `<style>` blocks, so blank
  settings keep every page byte-identical; GP_VERSION `phase-2.11.1` (the upgrade adds the row).
  Also update the Status line only if it names the latest google-portal version.
- [ ] **Step 6: Verify** from the repo root: `npm run gp:test`, `npm test`, `npm run typecheck`,
  `npm run gp:build:check`. All pass.
- [ ] **Step 7: Commit** `google-portal 2.11.1: docs, CLAUDE.md, dist`.
