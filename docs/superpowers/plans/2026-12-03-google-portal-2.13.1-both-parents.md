# Google portal 2.13.1: meals read a "Both" choice for Coordinate with — implementation plan

**Goal:** a meals request whose "Who should the sisters coordinate with?" answer contains the whole
word *both* (e.g. `Both Mom & Dad` from the ward's hand-edited multiple-choice form, or `Both of us`)
makes a draft that coordinates with both people, for new-baby and hardship alike.

**Spec:** `docs/superpowers/specs/2026-12-03-google-portal-both-parents-fix-design.md` (approved
2026-12-03, Sam: "Yes, fix it").

**Architecture:** one change in `mealDraftFromRequest_` (`google-portal/apps-script/11-requests.js`),
plus the request-sheet FIELD_NOTES line, the guides, SETUP-GUIDE's upgrade box, CLAUDE.md, and the
rebuilt `google-portal/dist/`. No page, no form-builder, no column and no GP_VERSION change.

**Tech:** Apps Script source in `google-portal/apps-script/NN-*.js`, built by `npm run gp:build`;
Vitest in Node (`npm run gp:test`, in-memory Google fakes).

**Rules that bite:** no real member names, addresses or phones (Anna / Ben Sample-style fakes,
555-01xx phones, `example.test` emails); `google-portal/dist/` is generated (never hand-edited, always
rebuilt and committed); never run anything `--remote`, `deploy` or `secret put`; GP_VERSION unchanged;
the Sheets-call guard (`google-portal/test/sheets-call-counts.test.mjs`) must not change.

---

## Task 1: "both" ticks both people (TDD)

**Files:** `google-portal/apps-script/11-requests.js` (`mealDraftFromRequest_`, ~line 771);
tests in `google-portal/test/meals.test.mjs` (follow its existing Make opportunity / meals-draft
tests, ~lines 230–520, for fixtures and how a draft is made and read).

1. Write failing tests (new `describe` block, e.g. "2.13.1: Coordinate with a Both choice"):
   - New baby, `Coordinate with` = `Both Mom & Dad` (a plain string, as a multiple-choice answer
     arrives), Mom Anna Sample 555-0100 anna.sample@example.test, Dad Ben Sample 555-0101
     ben.sample@example.test → draft's **Coordinate with** names both first names (whatever the
     existing Mom+Dad test expects, e.g. `Anna and Ben`), Private details hold both phone lines,
     Family emails hold both addresses — i.e. identical to the existing `Mom, Dad` result.
   - Case: `both mom & dad` and `BOTH` behave the same.
   - New baby `Mom` alone and `Dad` alone (strings) → only that parent named, only their phone,
     only their email (pin the multiple-choice shape; likely passes already).
   - New baby `Other` with `Other contact name` / `Other contact phone` filled → the
     `Other contact: …` line is in Private details, Coordinate with names nobody, and phones /
     emails fall back to both parents (reach = everyone), as today.
   - Hardship `Both of us` → both adults (Adult + Second adult) named, both phones, both emails.
   - `Bothwell` (and e.g. `Mom, Bothwell`) does **not** tick both: `Bothwell` alone → nobody
     ticked (fallback as today, blank Coordinate with); `Mom, Bothwell` → Mom only.
   Run `npm run gp:test` and see the new "both" tests fail for the right reason.
2. Implement: in `mealDraftFromRequest_`, after `var ticks = splitList(v('Coordinate with'));`,
   compute `var both = ticks.some(function (t) { return /\bboth\b/i.test(t); });` (or test the whole
   raw answer; whole-word, case-insensitive), and make `ticked` = `people` when `both` is true, else
   the existing exact-match filter. Do not change how `Other` is detected (still exact `Other` in
   `ticks`) or anything else in the function. A one-line comment citing 2.13.1 (spec) is enough.
   Note: `\b` treats `&` and spaces as boundaries, so `Both Mom & Dad` matches and `Bothwell` doesn't.
3. Run `npm run gp:test`: all pass, existing meals tests and the Sheets-call guard unchanged.
4. Commit: `Service Portal 2.13.1: a Both answer to Coordinate with ticks both people`.

## Task 2: field note, guides, SETUP-GUIDE box, CLAUDE.md, dist

**Files:** `google-portal/apps-script/00-config.js`, `google-portal/LEADER-GUIDE.md`,
`google-portal/SETTINGS-MANUAL.md`, `google-portal/SETUP-GUIDE.md`, `CLAUDE.md`, `google-portal/dist/`.

1. `00-config.js` request-sheet FIELD_NOTES `'Coordinate with'` (~line 538, the request one, not the
   Posts one at ~397): add that an answer with the word "Both" (e.g. `Both Mom & Dad`) counts as both
   people. Keep the note's existing shape (sentences, `Blank: …`, `Example: …`). If any test asserts
   this note's exact text, update it.
2. `LEADER-GUIDE.md`: one line where the draft's "who to coordinate with" is described (Make
   opportunity, ~line 470): a *Both …* answer (e.g. **Both Mom & Dad**) names both people.
3. `SETTINGS-MANUAL.md`, where meals drafts' Coordinate with / the meals forms are described
   (~lines 1052 and 1142): the same Both line, plus: if the ward changes the question to multiple
   choice, **Other** must be a plain choice spelled `Other` (Google Forms' write-in "Other:" option
   sends the typed text instead, so the Other contact wouldn't be picked up), and the Other contact
   questions must keep the titles `Other contact: name` / `Other contact: phone`.
4. `SETUP-GUIDE.md`: a new box **above** "If you already run 2.12.4", in the same style:
   "> **If you already run 2.13**, 2.13.1 makes a meals request answered *Both Mom & Dad* (or any
   answer with the word *Both*) coordinate with both people…" Steps: paste the new main `Code.gs`
   (section 2, steps 12–14) and Save (its `appsscript.json` and the sign-in project haven't changed);
   Deploy > Manage deployments > pencil > New version > Deploy; run **Service Portal > Set up** once
   (rewrites the Coordinate with note); the Other note above; no pages change, so no Make hub files;
   if `leader_guide_url` / `settings_manual_url` point to a PDF, remake it from the new guides.
5. `CLAUDE.md`: add a `**2.13.1 (bug fix to decision 28's meals drafts; plan
   docs/superpowers/plans/2026-12-03-google-portal-2.13.1-both-parents.md, spec
   docs/superpowers/specs/2026-12-03-google-portal-both-parents-fix-design.md):**` paragraph after the
   2.13 paragraph, in that file's terse style: the whole-word, case-insensitive *both* rule in
   `mealDraftFromRequest_` (both kinds), Other still exact, form builder unchanged, the note and
   guides, SETUP-GUIDE box, GP_VERSION unchanged.
6. `npm run gp:build`, then `npm run gp:build:check` (guides feed Help, so `dist/` changes).
7. Verify: `npm run gp:build:check`, `npm run gp:test`, `npm test`, `npm run typecheck` all pass.
8. Commit: `Build dist, guides and CLAUDE.md for Service Portal 2.13.1`.

## Done

Both commits on the branch; the four commands pass; no real names; dist rebuilt; GP_VERSION and the
Sheets-call guard unchanged.
