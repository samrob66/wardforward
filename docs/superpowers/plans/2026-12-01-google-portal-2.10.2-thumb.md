# Google-only portal 2.10.2: the picture square comes from the drawing — plan

Spec: `docs/superpowers/specs/2026-12-01-google-portal-thumb-from-drawing-design.md` (decision 36,
approved by Sam 2026-12-01: "Yes, make the square come from the drawing"). GP_VERSION unchanged
(`phase-2.10`); no sheet column, Settings row or API change.

**Goal:** the square category thumbnail (`.gp-pic-thumb`) is cut from about a fifth of the way
across the 4:1 picture (where the ward's artist draws), not from the centre. The wide strip
(`.gp-pic-top`) is unchanged.

All paths below are under `google-portal/` unless they start with `docs/` or `CLAUDE.md`.

## Task 1 — the CSS rule, test first

1. In `test/pages.test.mjs` (next to the existing 2.10.1 `.gp-pic-top` / `aspect-ratio: 4 / 1`
   assertion), add a test that reads `pages/gp.css` and asserts:
   - a rule `.gp-pic-thumb img { ... object-position: 20% center; ... }` exists (match tolerant of
     whitespace);
   - `.gp-pic-top` still has `aspect-ratio: 4 / 1` and no `object-position` is set on
     `.gp-pic-top img` (the strip stays as it is);
   - the general `.gp-pic img` rule still has `object-fit: cover`.
   Run it; it must fail.
2. In `pages/gp.css`, in the 2.6 meals block, directly after `.gp-pic-thumb { width: 72px; ... }`,
   add a one-line comment and the rule:
   ```css
   /* 2.10.2 (decision 36): the square comes from the drawing, about a fifth of the way in. */
   .gp-pic-thumb img { object-position: 20% center; }
   ```
   Nothing else in gp.css changes.
3. Run the test; it passes. Commit.

## Task 2 — the docs say where the square is cut

Replace "keep the subject in the middle (… a square from the centre)" wording, keeping the
1600 × 400 size and each place's own style:

- `apps-script/00-config.js` `FIELD_NOTES` Categories `Picture` (first string): the wide strip shows
  the whole picture; the small square on the Serve card is cut from the left part, about a fifth of
  the way in, so put the drawing on the left and any words on the right.
- `SETTINGS-MANUAL.md` "### Picture", **Size:** paragraph: same meaning.
- `SETUP-GUIDE.md` Categories table row for Picture (~line 676): same meaning.
- `SETUP-GUIDE.md` "If you already run 2.10" box, step 5: change "with the subject in the middle
  (… square cut from the centre)" to the new wording.
- `SETUP-GUIDE.md`: add an **"If you already run 2.10.1"** box just above the 2.10 one, in the
  same style: (1) paste the new `Code.gs` and Save (`appsscript.json` unchanged); (2) Deploy >
  Manage deployments > pencil > New version > Deploy; (3) Service Sheet > Service Portal > Set up
  once (only rewrites the Categories **Picture** header note; the version hasn't changed, so the
  upgrade won't); (4) Service Portal > Make hub files, give the hub owner all five page files
  (`serve.html`, `post.html`, `confirm.html`, `leader.html`, `me.html`; `hub-sections.html`
  unchanged — verify this against the built output and say so correctly); (5) try it: the Service
  Opportunities card's small square now shows the drawing. Pictures need not be remade.
- Any existing test that pins the old FIELD_NOTES text is updated to the new text (not deleted).

Commit.

## Task 3 — build, CLAUDE.md, verify

1. `npm run gp:build`; commit `google-portal/dist/` (generated, never hand-edited).
2. `CLAUDE.md` (repo root), google-portal section, after the 2.10.1 paragraph, add one line:
   `**2.10.2 (decision 36; plan docs/superpowers/plans/2026-12-01-google-portal-2.10.2-thumb.md, spec docs/superpowers/specs/2026-12-01-google-portal-thumb-from-drawing-design.md):** the square category thumbnail is cut 20% across (`.gp-pic-thumb img { object-position: 20% center }`, the one gp.css change), where the ward's artist draws; Picture FIELD_NOTES, SETTINGS-MANUAL and SETUP-GUIDE say to put the drawing on the left and words on the right. GP_VERSION unchanged.`
3. Run, from the repo root: `npm run gp:build:check`, `npm run gp:test`, `npm test`,
   `npm run typecheck`. All pass. Commit.

## Rules

- Never copy real member data into the repo (examples stay `example.test` / placeholders).
- `dist/` is generated; never hand-edit it.
- Never touch Google or the live Sheet.
- Don't push, merge or open a PR.

## Task 4 — page icon (scope addition, Sam via coordinator 2026-12-01)

Sam: "The leader hub needs an icon. We already created one for 44th ward (we could use the same
one, with a white background maybe?)" Today no page has a `<link rel="icon">` or
apple-touch-icon. This changes the version: **GP_VERSION becomes `phase-2.10.2`** (overrides
"GP_VERSION unchanged" above, in this plan and in the CLAUDE.md line).

1. Tests first (set / blank / unsafe / Check health), then:
2. New Settings key **`theme_icon_url`** in `apps-script/00-config.js` next to
   `theme_background_url`: default `''`, short description ending "Run Make hub files after a
   change.", added to `TEXT_SETTINGS` (plain-text cell), and a `FIELD_NOTES` entry saying: a
   square PNG at least 180 × 180 with a solid (not transparent) background, since iPhones fill
   transparent corners with black; shown as the browser-tab icon and the Add to Home Screen icon;
   blank: no icon; run Make hub files after a change; example on `example.test`.
3. The upgrade adds the row (the same way earlier versions added theme rows; follow
   `theme_background_position` in 2.9.2) — bump GP_VERSION to `phase-2.10.2`.
4. Validation exactly like `theme_background_url` (`10-web.js` theme reading): a safe plain
   `https://` address (no spaces or quotes) is used; blank or anything else gives no icon, and a
   non-blank bad value is named by Check health.
5. Every page shell — the hub copies made by Make hub files (`leader`, `serve`, `post`, `confirm`,
   `me`) and the pages the web app serves itself — emits, in `<head>`, with the URL HTML-escaped:
   `<link rel="icon" href="…">` and `<link rel="apple-touch-icon" href="…">`. Blank/unsafe: no
   tags, output byte-identical to today. Note: pages served from the Apps Script web app run in
   Google's sandbox iframe, so `<link>` tags there don't reach the browser tab; for those also call
   `HtmlOutput.setFaviconUrl(url)` when the icon is set (check the in-memory fakes support it; add
   it to the fake if not). Say in your report what the exec pages actually get.
   `hub-sections.html` (a snippet inside the hub's own page) gets nothing.
6. Docs: SETTINGS-MANUAL entry for `theme_icon_url` (with the theme rows; in the "Run Make hub
   files after a change" group); SETUP-GUIDE: fold into the new "If you already run 2.10.1" box —
   the upgrade now runs on its own after deploy and adds the row, so Set up is not needed just for
   the note; add a step "type the icon's address in Settings theme_icon_url" before Make hub
   files; keep the steps accurate to what the code does. No real addresses in the repo (use
   `example.test`).
7. Update the CLAUDE.md 2.10.2 line to mention `theme_icon_url` and `phase-2.10.2`. Keep
   `test/sheets-call-counts.test.mjs` green (no new Sheets calls on the main actions). Rebuild dist,
   run all four verification commands, commit.

## Task 5 — Allergies row colour (scope addition, Sam via coordinator 2026-12-01)

Sam: "We need to change the background color of the "Allergies" field (which is currently
slightly red) to instead be this color: #f2d884."

1. Test first: pin that `.gp-meal-row.gp-allergy` in `pages/gp.css` has `background: #f2d884`
   and that `--gp-warn-bg` itself is unchanged.
2. In `pages/gp.css` (~line 458) change `.gp-meal-row.gp-allergy` from `var(--gp-warn-bg)` to
   `#f2d884`. Don't change `--gp-warn-bg` (other warnings use it).
3. Keep the label and value text readable: compute the contrast of the colours used in that block
   against #f2d884 and meet WCAG AA for the font size (4.5:1 for normal text). If not met, darken
   the colour for this block only. If the border looks wrong against yellow, use a darker gold
   border for this block only. Say the ratios in the report.
4. Docs that describe the allergy row's colour (grep), CLAUDE.md 2.10.2 line gets a few words.
   Rebuild dist, run the four verification commands, commit.
