# Google-only portal: the small picture square comes from the drawing (design)

Status: APPROVED to build, 2026-12-01 (Sam, in chat: "Yes, make the square come from the drawing").
Coordinator: session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–35. This is
decision 36, version 2.10.2.

## Why

The ward's category pictures (2400 × 600 or 2000 × 500, 4:1) are drawn with the picture on the
left and words on the right. The square thumbnail (`.gp-pic-thumb`, object-fit cover) is cut from
the centre, so it shows swirls and part of a word. Tried on the first picture: a square taken 20%
of the way in shows the drawing whole.

## Change

- `.gp-pic-thumb img { object-position: 20% center; }` in `google-portal/pages/gp.css` (the top
  strip `.gp-pic-top` stays as it is; at 4:1 it shows the whole picture anyway).
- Docs that describe the picture (Picture FIELD_NOTES, SETTINGS-MANUAL "Picture", SETUP-GUIDE)
  say: the wide strip shows the whole picture; the small square is cut from the left part, about a
  fifth of the way in, so put the drawing on the left and any words on the right.
- A test pinning the rule. `npm run gp:build`, GP_VERSION unchanged. Sam's steps: paste, deploy,
  Set up (to refresh the note), Make hub files (every page inlines gp.css).
