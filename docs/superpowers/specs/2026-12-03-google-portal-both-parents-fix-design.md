# Google-only portal: meals read a "Both" choice for Coordinate with (fix)

Status: APPROVED to build, 2026-12-03 (Sam: "Yes, fix it"). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Version 2.13.1 (script only; GP_VERSION unchanged).

## Why

The ward edited the live Meals for New Moms & Dads form by hand: "Who should the sisters
coordinate with?" is now **multiple choice** (one answer) so that **Other** can route to a new
section holding the Other contact's questions, and a new choice **Both Mom & Dad** replaces ticking
both boxes. Sam: "Please let us know if that will break anything that we need to update".

`mealDraftFromRequest_` (`google-portal/apps-script/11-requests.js`) matches each answer exactly
against `MEAL_COORD_BABY` (`Mom`, `Dad`, `Other`) / `MEAL_COORD_HARDSHIP` /
`MEAL_COORD_OLD_HARDSHIP`. "Both Mom & Dad" matches nobody, so `ticked` is empty: phones and Family
emails still fall back to both parents (`reach`), but the draft's public **Coordinate with** comes
out blank.

## Change

1. In `mealDraftFromRequest_`, an answer that contains the word **both** (case-insensitive, whole
   word) ticks both people, for new-baby and hardship alike (so a later "Both of us" on the hardship
   form works too). Everything else unchanged: exact `Mom` / `Dad` / `You` / `Second adult` / `Me` /
   `The second adult` / `Other` as today; Other's contact lines still need the answer `Other`.
   Result for "Both Mom & Dad": Coordinate with `Anna and Ben`, both phones in Private details, both
   emails in Family emails (same as ticking Mom and Dad on the old checkbox form).
2. The form builder for new installs is NOT changed (it still makes checkboxes); Set up never
   touches an existing form.
3. Request sheet FIELD_NOTES `Coordinate with` (00-config.js) mentions that a "Both …" choice counts
   as both people. Set up / the upgrade rewrites notes as today. LEADER-GUIDE / SETTINGS-MANUAL: one
   line where Coordinate with is described, plus a note that Other must be a plain choice spelled
   `Other` (Google Forms' write-in "Other:" option sends the typed text instead) and that the Other
   contact questions must keep the titles `Other contact: name` / `Other contact: phone`.
   SETUP-GUIDE: an "If you already run 2.13" box: paste Code.gs, New version, Set up once (for the
   note). No pages change, so no Make hub files.

## Tests

- New baby: `Both Mom & Dad` (string answer, as multiple choice sends) → Coordinate with both first
  names, both phones, both emails; `Mom` alone and `Dad` alone as multiple-choice strings; `Other`
  with the contact answers → Other contact line, and reach falls back to both parents as today.
- Hardship: `Both of us` → both adults.
- An answer like `Bothwell` (no whole word) does not tick both.
- Existing meals tests unchanged; Sheets-call guard unchanged.
- `npm run gp:build`, `gp:build:check`, `gp:test`, `npm test`, `typecheck`.

## Hand check (Sam, after paste and deploy)

Submit the edited new-baby form once with "Both Mom & Dad" and once with "Other"; Make opportunity
drafts show both first names / the Other contact in Private details.
