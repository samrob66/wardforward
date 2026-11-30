# Google-only portal: keep every answer on a request form (design)

Status: APPROVED to build, 2026-11-29 (Sam, in chat). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–31. This is decision 32,
version 2.9.1.

## 1. Why

The ward's Christmas coordinators made their own form, "Holiday Giving & Service", on the
bishopric's shared account, with fields of their own. Sam likes it better than the portal's
"Christmas giving offers" form and doesn't want to lose their fields. Its link hasn't gone out
yet.

Today `gpOnRequestSubmit` (11-requests.js) keeps only answers whose question title is in
`REQ_MAP` (or the meals map), then deletes the response from the form. Any question a ward adds
to a portal form by hand is silently lost. That's wrong for every request kind, not just giving.

## 2. The change

- **Every answer is kept.** An answer whose question title isn't one the portal knows goes into
  the request sheet in a column named after the question title, added the first time it's needed
  (`requestTable_` already adds missing columns). The response is still deleted from the form
  only after the row is written.
- **Column names:** the question title, trimmed, at most 100 characters. If it collides with a
  standard or meals column the portal uses for something else, or with a column already holding
  a different question, use `Form: <title>` (then a number if needed). Empty titles (section
  headers, images) are skipped.
- **Values:** text as today (lists joined with ", "), clipped at 1,000 characters; a file-upload
  answer is stored as its file links/ids text. Nothing is ever interpreted, shown publicly, or put
  in a notice email; notices stay as today (no details).
- **Month rotation:** a new month's sheet starts with the standard columns; extra columns are
  added again as answers arrive. (Optional if simple: carry the previous month's extra headers
  over so the columns line up.)
- **Same privacy and clean-up** as the rest of the row: the same readers, the 30-day purge after
  closing, Make opportunity copies nothing from extra columns (decision 19 stands, meals keep
  decision 28's own fields).

## 3. Renaming a request kind

- A form's title comes from the Categories **Name** (Set up re-applies it, `refreshRequestForm_`),
  so the way to rename the giving form is to change the `christmas-giving` row's **Name** to
  "Holiday Giving & Service" (Id unchanged). The SETUP-GUIDE says so, and says a hand-edited form
  title is overwritten by Set up.

## 4. Docs

- SETUP-GUIDE: adding your own questions to a portal form is safe (Google Forms' **Import
  questions** can copy them from another form); keep the questions the portal reads (named in
  the guide for each kind, e.g. giving's "What would you like to give?"); where extra answers
  land; renaming a kind through Categories Name.
- A short how-to for Sam: retire the coordinators' separate form after importing its questions
  into the portal's giving form.
- Node tests: unknown question kept; collision naming; long title and value clipping; empty
  title skipped; multi-choice joined; meals and giving unaffected; response deleted only after
  the write; notice text unchanged.
- The build lists any test-plan rows to add (DRAFT-10) and Sam's steps after the merge.
