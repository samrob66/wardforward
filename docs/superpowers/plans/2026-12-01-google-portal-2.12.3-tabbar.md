# google-portal 2.12.3: the leader page's bottom tab bar stays readable (fix) — plan

Spec: `docs/superpowers/specs/2026-12-01-google-portal-tabbar-fix-design.md` (approved 2026-12-01).
Pages only; GP_VERSION unchanged. Run by the orchestrator skill (one implementer, one reviewer).

## Root cause (found while planning)

`gp.css` already gives `.gp-tabs` an opaque `background: var(--gp-paper)` and `z-index: 15`. The
bar is not transparent; it is painted *under* the footer. The bar is rendered inside
`<main class="gp-wrap gp-app">`, and `.gp-wrap` is `position: relative; z-index: 1`, which makes
`main` a stacking context: the bar's `z-index: 15` only counts inside `main`. `<footer
class="gp-footer">` is `main`'s next sibling with the same `position: relative; z-index: 1`, so it
paints above all of `main`, fixed bar included, wherever the two overlap (Sam's screenshot: the
footer text over the tab labels and the + button). `.gp-app ~ .gp-footer { margin-bottom: 96px; }`
already reserves room below the footer, but not the phone safe area.

## Task 1 — failing tests (google-portal/test/leader-tabbar.test.mjs, new)

Read `google-portal/pages/leader.html` (and the built page via the existing helpers where useful).
Parse the CSS in `leader.html`'s own `<style id="gp-leader-css">` plus `gp.css` and assert:

1. The leader page's footer stacks *below* the main column: a rule in `gp-leader-css` for
   `.gp-app ~ .gp-footer` (or `#gp-footer` on the leader page) sets `z-index: 0` (strictly less
   than `.gp-wrap`'s `z-index: 1`), so the fixed `.gp-tabs` inside `main` paints over it.
2. `.gp-tabs` keeps an opaque background (`var(--gp-paper)` or a hex with no alpha), a top border,
   and a `z-index` ≥ 15, and its bottom padding includes `env(safe-area-inset-bottom)`.
3. The space reserved below the footer is at least the bar's height plus the safe area:
   the leader rule's `margin-bottom` is `calc(<n>px + env(safe-area-inset-bottom))` with n ≥ 90
   (the 6-tab bar is about 54 px buttons + 0.3rem + 0.4rem padding + border, about 66 px; the
   + button rises 24 px above it but is inside the bar's box at the top, so 96 px stays).
4. Print unchanged: `.gp-tabs` is still in the `@media print` `display: none` list.
5. Through `test/leader-dom.mjs` (`openLeader`), a signed-in leader page renders `nav.gp-tabs`
   inside `main.gp-wrap`, and `#gp-footer` comes after `main` (documents the DOM the CSS relies on).
   The fake DOM has no layout; say so in a comment rather than faking geometry.

Run `npm run gp:test` and see 1 and 3 fail.

## Task 2 — the fix (google-portal/pages/leader.html only)

In `<style id="gp-leader-css">` add:

```css
/* 2.12.3: the footer is main's sibling with the same z-index, so it painted over the fixed tab
   bar (inside main's stacking context). Keep it under main, and clear the bar and the phone's
   safe area below it. */
.gp-app ~ .gp-footer { z-index: 0; margin-bottom: calc(96px + env(safe-area-inset-bottom)); }
```

No gp.css change (it would reach every page). The footer still paints above `body::before` (the
band, `z-index: 0`, earlier in the document). Check the form screen's sticky `.gp-savebar` and the
Help overlay (`z-index: 50`, appended to `<body>`) are unaffected. Then `npm run gp:build` and
commit `dist/` with the change.

## Task 3 — docs

- `CLAUDE.md`: a **2.12.3** line after 2.12.2 (bug fix to decision 25's Meadow layout; plan and spec
  paths; the root cause in one sentence; pages only; GP_VERSION unchanged).
- `google-portal/SETUP-GUIDE.md`: a new top box "**If you already run 2.12.2**, 2.12.3 …": paste the
  new `Code.gs`, Deploy > Manage deployments > edit > New version, then **Make hub files** and copy
  the new `leader.html` to the hub (leader.html changes).
- `google-portal/README.md` plan line if the README lists plans (follow 2.12.2's pattern).

## Verification

From the worktree root: `npm run gp:test`, `npm test`, `npm run gp:build`, `npm run gp:build:check`,
`npm run typecheck`. Then render a static copy of the built leader page (e.g. extract it from
`dist/Code.gs`'s `GP_PAGES` with placeholders filled, open it in the browser pane with a stub page
state that shows the tab bar) at 375 px and desktop width, scrolled to the bottom, and confirm the
footer sits fully above the bar and never shows through it.

## Task 4 — tab order (added scope, Sam via the coordinator, 2026-12-01)

Reorder the leader page's bottom tab bar to **Opportunities, + New, Short soon, Volunteers,
Waiting, Forms** (was Opportunities, Waiting, + New, Short soon, Volunteers, Forms). The "Short
soon" label stays as it is (no rename).

- DOM order is the order (Tab order and aria follow it); `aria-current`, the `gp-tabs-6` class
  logic and tabs some leaders don't see (Waiting: approvers only; Short soon: ward council) keep
  working; with fewer tabs the relative order is the same.
- Failing test first (through `test/leader-dom.mjs`): the rendered order for a leader who sees all
  six, and for one who sees neither Waiting nor Short soon; update tests that assume the old order.
- + New moves to second place: check the raised `.gp-plus` (margin-top: -24px) at 375 px and
  desktop in the visual check (nothing clipped, the active-tab underline lines up). Any style
  change goes in leader.html's own style block.
- LEADER-GUIDE.md wherever it lists the tabs in order (Help is built from it: rebuild dist);
  SETTINGS-MANUAL / SETUP-GUIDE only if they list the order. Mention the reorder in the CLAUDE.md
  2.12.3 line and the SETUP-GUIDE "If you already run 2.12.2" box.
