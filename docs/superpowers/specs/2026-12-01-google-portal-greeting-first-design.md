# Google-only portal: the greeting comes first on an opportunity (design)

Status: APPROVED to build, 2026-12-01 (Sam, in chat, with a screenshot of a meals opportunity).
Coordinator: session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–36. This
is decision 37, version 2.10.3 (pages only; GP_VERSION unchanged).

## Why

Sam: "On the opportunity page (as seen by members), the greeting section needs to be at the top."
The greeting is the post's **Public note** (e.g. "<family> recently welcomed sweet baby! Let's show
them love and support by dropping off some meals!"). Today `post.html`'s intro card shows the
organization / audiences line, then the meal block (Allergies, Favourite foods, Serves, Drop-off
window, Drop-off, Coordinate with), then the note last, just above Sign up.

## Change

- In the intro card on `post.html`, the Public note comes right after the organization / audiences
  line, before the meal block. Same for every opportunity, meals or not.
- Wherever else the same card is drawn for a member or as a preview of the member view (e.g. a
  leader page preview of the opportunity, if one shows the note and meal block together), use the
  same order so they match.
- Copy fix while there: "Favourite foods" → "Favorite foods" (the ward is in the US; `gp.js`
  meal block and the leader form's label). No column, Settings or API change.
- Tests: the note precedes the meal block in the rendered card; label text. `npm run gp:build`.
  Sam's steps: paste, deploy, Make hub files (post.html and any page inlining gp.js change).
