# Google-only portal: every button shows it's working (design)

Status: APPROVED to build, 2026-11-30 (Sam, in chat). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–32. This is decision 33,
version 2.9.2 (pages only; GP_VERSION unchanged).

## 1. Why

Sam, testing the meals flow on the live hub: "When you hit the "Publish" button on a new
opportunity (and Edit Opportunity), we need the button to spin or look like it's working, because
it takes so long that I'm sure they'll try clicking twice otherwise. Actually, all of the
buttons... like "Confirm my email"... and the "Approve" button... they all wait a long time, so I
wish that all buttons had a "working on it" indicator of some kind."

Apps Script answers take several seconds. Some leader-page buttons already disable themselves
while waiting (e.g. leader.html around the pre-approve and switch handlers); most show nothing,
and the public pages (post, confirm, me, serve) show nothing.

## 2. The change

- **One shared helper in `pages/gp.js`** (e.g. `GP.busy(button, workingLabel)` returning a
  `done()`), used by every button and control on every page that waits on the script (`GP.call`
  or the leader page's `call`): leader.html, post.html, confirm.html, me.html, serve.html, and
  any other page that calls the script.
- **While waiting:** the button is disabled (a second click does nothing), shows a small spinner
  (CSS only, in `gp.css`, respecting `prefers-reduced-motion` with a non-moving cue instead) and a
  working label ("Publishing…", "Saving…", "Approving…", "Confirming…", "Signing up…",
  "Sending…"; a generic "Working…" where no better word fits). `aria-busy="true"` and a polite
  live-region update for screen readers.
- **When the answer comes,** success or failure, the button returns to its own label and state
  (unless the page replaces it, as today). Errors still show as they do now.
- **Forms:** submitting a form by Enter is blocked the same way while its submit is busy.
- **Slow answers:** after about 8 seconds the label may add "still working…" so people don't give
  up; no timeout changes the request itself.
- Links that only navigate (not calls to the script) are unchanged. No change to the script,
  the API, columns or emails.

## 3. Tests and docs

- Node tests (the existing page tests): the helper disables, labels and restores (on success
  and on failure); a second click while busy sends no second call; each page's script-calling
  buttons use it (a test that fails if a page calls the script from a click handler without it,
  if practical).
- `npm run gp:build` and the hub page copies as usual; Make hub files output picks it up.
- The build lists test-plan rows to add (DRAFT-11) and Sam's steps after the merge (paste the
  new Code.gs, deploy a new version, run Make hub files and update the hub pages).
