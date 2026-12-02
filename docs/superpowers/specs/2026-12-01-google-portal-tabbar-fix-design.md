# Google-only portal: the leader page's bottom tab bar stays readable (fix)

Status: APPROVED to build, 2026-12-01 (Sam, with a screenshot of the hub's leader.html: "When
scrolling down on the Leader page, the disclaimer gets in the way of the bottom menu because the
menu is transparent."). Coordinator: session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Version
2.12.3 (pages only; GP_VERSION unchanged).

## The bug

On the leader page (Meadow layout, tabs along the bottom: Opportunities, Waiting, + New, Short
soon, Volunteers, Forms), the fixed bottom bar has no opaque background, so the page's footer (the
independence disclaimer and Contact line) shows through it and the words overlap the tab labels and
the + button. The footer can also end up under the bar with no way to scroll it clear.

## Fix

- The bottom tab bar gets an opaque background (the page's paper colour, the same token the page
  body uses), a top border/shadow so it reads as a bar, and a z-index above page content and the
  footer. Respect `env(safe-area-inset-bottom)` on phones.
- The page reserves space at the bottom equal to the bar's height (plus the safe area), so the
  last card and the footer scroll fully above the bar; nothing is ever hidden under it.
- Check the same on every leader-page screen that shows the bar (all main tabs, the opened
  opportunity, Help when open, the form sheet's own save bar if it overlaps) and on the sign-in
  screen (no bar). Phone width (375 px) and desktop. Print unchanged (the bar is already hidden).
- Tests: the bar's CSS has an opaque background and z-index; the content has bottom padding at
  least the bar height; a pages test renders the leader page and checks the footer is not covered
  (as far as the fake DOM allows). `npm run gp:build`; Sam's steps: paste, deploy, Make hub files
  (leader.html changes).
