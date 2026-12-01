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
