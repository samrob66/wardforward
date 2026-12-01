# Google portal 2.10.3: greeting first on an opportunity (plan)

Spec: `docs/superpowers/specs/2026-12-01-google-portal-greeting-first-design.md` (decision 37, approved).
Pages only; GP_VERSION unchanged. One implementer, one reviewer (orchestrator skill).

**Goal:** on the member opportunity page (`google-portal/pages/post.html`) the post's Public note (the
greeting) shows right after the organization / audiences line and before the meal block. Fix the
"Favourite foods" label to "Favorite foods".

**Found while planning:** the leader page's post view (`leader.html` ~1571–1581) draws the meal block
but not the Public note, and the leader form's "Note on this post" (`requestNote`) is a form hint, not a
member-view preview. So no other card needs reordering. Neither changes.

## Task 1: note before the meal block (`post.html`)

- Test first (`google-portal/test/pages.test.mjs`, near the existing meals post test ~line 724, which
  has `publicNote: 'Thank you!'` and `meal: MEAL`): in `.gp-intro`, the children order is `.gp-meta`,
  then `.gp-note`, then the meal block; with no note, `.gp-meta` is followed directly by the meal block
  and there is no `.gp-note`; a post without `meal` still shows meta then note. Watch it fail.
- In `render()` (~line 261) move `post.publicNote ? el('p', { class: 'gp-note' }, post.publicNote) : null`
  to directly after the `gp-meta` paragraph, before `GP.mealBlock(post.meal)`. Update the 2.6 comment.
- Check `gp.css` for any rule that depends on `.gp-note` being last in `.gp-intro` (e.g. margins via
  `:last-child` / adjacent selectors); adjust only if the new order looks wrong (spacing between the
  note and the meal block). Keep any CSS change minimal and say what it was.
- Commit.

## Task 2: "Favorite foods"

- Change the label in `pages/gp.js` `mealBlock` (~line 770) and the leader form (`leader.html`
  ~line 2255). Update the tests that assert the old text (`test/gp-helpers.test.mjs` 228–242) and grep
  the whole repo (pages, apps-script, tests, `google-portal/*.md` docs such as SETTINGS-MANUAL /
  SETUP-GUIDE) for "Favourite" and fix every member- or leader-facing occurrence. Do not change
  column names, Settings keys, API field names (`likes`) or any form question title that the
  request-sheet mapping reads; if the word appears in one of those, leave it and report it.
- Commit.

## Task 3: build, docs, verify

- `npm run gp:build` (regenerates `google-portal/dist/`; never hand-edit dist). Commit dist.
- Add one line to the project `CLAUDE.md` google-portal section after the 2.10.2 paragraph:
  `**2.10.3 (decision 37; plan docs/superpowers/plans/2026-12-01-google-portal-2.10.3-greeting.md, spec docs/superpowers/specs/2026-12-01-google-portal-greeting-first-design.md):** post.html shows the Public note (the greeting) right after the organization / audiences line, before the meal block; "Favourite foods" is "Favorite foods". Pages only; GP_VERSION unchanged.`
- If SETUP-GUIDE has "If you already run 2.10.x" boxes, add a short 2.10.2 → 2.10.3 box in the same
  style: paste the new Code.gs, deploy a new version, run Make hub files and upload the changed hub
  files. Name which hub files change (find out from what Make hub files writes: every page that
  inlines `gp.js` changes because of the label).
- Run, all must pass: `npm run gp:build:check`, `npm run gp:test`, `npm test`, `npm run typecheck`.
- Commit. Do not push, merge or touch Google.

## Rules

- Never copy real member data into the repo (test names like "Example family" only).
- `google-portal/dist/` is generated; never hand-edit it.
- Never touch Google or the live Sheet.
