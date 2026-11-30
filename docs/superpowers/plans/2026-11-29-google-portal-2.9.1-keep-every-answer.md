# Google-only portal 2.9.1: keep every answer on a request form (decision 32)

> Orchestrator flow: one implementer ("Plan 2.9.1: keep every answer"), one reviewer.
> Branch `claude/google-portal-2.9.1`, cut from the rebased 2.9 head (on origin/main 4187fd6).
> Spec: docs/superpowers/specs/2026-11-29-google-portal-keep-every-answer-design.md.
> Rules:
> - No real names or emails anywhere (example.test / example.com).
> - Additive sheet changes only. Bump GP_VERSION only if something in the sheet changes.
> - dist/ is generated and committed.
> - No hub repo changes, no Word automation, no merge.

Sam (verbatim): "I think the Christmas Coordinators built it, so I don't want to lose their fields"
and "No, the Holiday Giving & Service form is owned by the [bishopric shared] user".

## Tasks
1. **gpOnRequestSubmit (11-requests.js) keeps every answer.** An answer whose question title the
   portal doesn't know (not in REQ_MAP or the meals maps) goes into the request sheet under a
   column named for the title.
   - **Column names:** the trimmed title, at most 100 characters. On a collision with a
     standard or meals column used for something else, or a column already holding a different
     question, use `Form: <title>`, then ` 2`, ` 3`… Skip empty titles (section headers, images).
   - **Values:** text, with lists joined by ", ", clipped at 1,000 characters. A file upload is
     stored as its file ids/links text. Values are never interpreted, never shown publicly and
     never put in a notice; notices stay unchanged.
   - **Keep the order:** write the row first, then delete the response from the form. If the
     write fails, the response must stay on the form.
   - **Columns:** extra columns are added by requestTable_, additive only. Keep a stable mapping
     from question to column within a sheet, so the same question always lands in the same
     column.
   - **Month rotation:** a new month starts with the standard columns. If simple, carry the
     previous month's extra headers over; say what you chose.
   - **Privacy:** the same readers and the 30-day purge. Make opportunity copies nothing from
     extra columns (decision 19). Meals keep decision 28's fields.
   - **Values that could be formulas:** guard against formula injection in a sheet cell (a value
     starting with `=`, `+`, `-` or `@`). Check how existing request values are written and do the
     same; if they're unguarded, guard both.
2. **Form titles belong to the ward (coordinator's scope addition, replaces spec §3).**
   Sam (verbatim): "Woe! I just renamed many of the forms because I didn't know Setup resets a
   form's title to match its Categories name (I removed " - <ward>" on all of them). I
   also want to rename this one from "Holiday Giving & Service" to "Christmas Giving & Service"".
   (Never copy the ward name from this quote into code, tests or docs.)
   - Set up no longer changes an existing form's title or description: refreshRequestForm_ stops
     rewriting them. A form's title and description are set only when the portal makes the form.
     After that they're the ward's to edit in Google Forms, like the header picture.
   - Update:
     - the comment;
     - 2.7's task-5 test that pins what Set up may do to an existing form (now: nothing at all,
       not even the title or description, apart from appending a missing question if that still
       exists — check);
     - any Check health, Set up or alert wording that promises a refresh.
   - New forms are titled with the Categories Name only, with no " — <ward name>" suffix. Check
     every place a form title is built (giving, meals, generic kinds).
   - If anything relied on the refresh to bring new description wording to older wards (e.g. the
     2.6/2.7 meals openings, the hardship opening), list it in the report. Don't add a
     replacement.
   - Check what a Categories Name change does to the request sheet and folder names. Document it;
     don't change the behaviour unless it's broken.
   - Tests:
     - a hand-edited title and description survive Set up, the upgrade, Install triggers, Make hub
       files and rotation;
     - new forms have the Name only, with no ward suffix.
   - SETUP-GUIDE: rename a form in Google Forms. The Categories Name is what the portal shows (the
     Forms tab, notices, the sheet's Kind), so change both to match. Replace the spec §3 text
     accordingly in the docs commit.
3. **Docs.**
   - SETUP-GUIDE:
     - adding your own questions is safe (Google Forms Import questions);
     - for each kind, the questions the portal reads, which must stay (e.g. giving's "What would
       you like to give?");
     - where extra answers land;
     - renaming: rename the form in Google Forms and the Categories Name to match (Set up never
       touches the title or description now);
     - a short how-to: import the coordinators' form's questions into the portal's giving form,
       rename it (form and Categories Name), then retire the separate form;
     - a 2.9.1 box.
   - LEADER-GUIDE if leaders see the extra columns.
   - README, the CLAUDE.md paragraph, decision 32 in 2026-11-24-google-only-alternative-design.md §12.
4. **Test plan.** List the DRAFT-10 rows to add (exact wording) and Sam's steps after the merge.
   Read the latest draft in F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\ as text only (python
   zipfile); never write it.

## Tests (Node)
- An unknown question is kept.
- Collision naming against a standard column, a meals column, and another question.
- Clipping of long titles and long values.
- Empty titles skipped.
- Multi-choice and checkbox-grid answers joined.
- File upload stored as text.
- Formula-looking values are neutralised.
- Meals and giving rows are unchanged for known questions.
- The response is deleted only after the write; on a write failure the response stays.
- Notice text is unchanged and never includes extra answers.
- The purge covers the extra columns.
- Make opportunity ignores the extras.
- The same question goes to the same column across submissions.
- The month rotation behaviour.
- Hand-edited form titles and descriptions survive everything.
- New form titles have no ward suffix.

## Verification
`npm run gp:build`, `node google-portal/build.mjs --check`, `npm test && npm run typecheck`.
