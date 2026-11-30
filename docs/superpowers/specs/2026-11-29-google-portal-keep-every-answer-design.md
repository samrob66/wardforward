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
  over so the columns line up.) Built: the rotation already carried every old header and the
  open rows; 2.9.1 also carries each added column's note (which question it holds) and plain-text
  format, so the columns line up and answers keep their column.
- **Same privacy and clean-up** as the rest of the row: the same readers, the 30-day purge after
  closing, Make opportunity copies nothing from extra columns (decision 19 stands, meals keep
  decision 28's own fields).

## 3. Renaming a request kind

Replaced during the build (coordinator's scope addition, plan task 2; Sam had already renamed
forms by hand, removing the ward name, and wants the giving form called "Christmas Giving &
Service"):

- **A form's title and description belong to the ward.** Set up no longer changes a form that
  exists, not even its title or description (`refreshRequestForm_` is gone). They are set only
  when the portal makes the form; after that the ward edits them in Google Forms, like the
  header picture.
- **New forms are titled with the Categories Name only**, with no " — <ward name>" suffix.
- **To rename a kind,** rename the form in Google Forms and change its Categories **Name** to
  the same words (Id unchanged). The Name is what the portal shows: the leader page's Forms tab,
  the notice emails, the **Kind** of new request rows, Set up's list of links and the next
  month's sheet name. The **Requests – …** folder keeps the name it was made with (the portal
  finds it by id, so renaming it by hand in Drive is safe); this month's sheet keeps its name
  until the 1st, and older rows keep the old Kind. The SETUP-GUIDE says so.
- Anything that used to reach older forms through the refresh (newer description wording, a
  change of readers, Settings **contact_email**) now needs a hand edit of the description; the
  guide's older upgrade boxes say so.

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
