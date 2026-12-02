# Google-only portal: a formatted Copy for email, greeting templates and sign-offs (design)

Status: APPROVED to build, 2026-12-02 (Sam: "Yes to 3, go ahead and build it"). Coordinator:
session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–41 and 2.12.4. This is
decision 42, version 2.13.

## Why

The Relief Society meal coordinators email every sister about a meal opportunity through a Google
Group: on groups.google.com they open the sisters group (only managers may post), click New
conversation and paste the text from **Copy for email** (2.11). The group's custom reply-to is a
second group of coordinators only, so a sister's Reply reaches the coordinators and nobody else.
Sam: "Is there a way that we could create a better 'Copy for email' that has the default image at
the top (of the baby sleeping on the moon, the same one that shows on the service portal) and a
little better formatting, so we could just copy/paste?"

The coordinators' wished-for email (Sam's picture, names replaced):

> **Meals for Mom and Dad Sample**
>
> [the category picture]
>
> Mom and Dad Sample just welcomed their sweet baby! Let's show them love and support by dropping
> off some meals during this wonderful, busy time.
>
> **When:** 3 dates between Dec 7 and Dec 11
> **Sign up:** Tap the link to see available spots: https://…/post.html#p=…
>
> Questions? Just click "reply." Thank you! 🧡
>
> <names>, RS Service Committee

Sam's decisions: the title stays first (the coordinator cuts it into the Subject box); "When" is
worked out from the dates each time; "spots", not "slots"; yes to a greeting template that fills
the meals draft's greeting with the family's names.

## Change

### 1. Two Categories columns (GP_VERSION `phase-2.13`; the upgrade adds both as plain text with FIELD_NOTES)

- **Email sign-off** (multi-line text; blank = none): the closing lines of that category's Copy for
  email, kept as typed (line breaks kept). Example in the note: `Questions? Just click "reply."
  Thank you!` / `The service committee`. Never in Discord text, never on any page.
- **Greeting template** (text; blank = today's behaviour): used only by Make opportunity for a
  **meals** draft (the two meals opportunity categories, or any category a meals request kind
  points to). The one placeholder `{names}` becomes the family's names worked out like the meal
  title (`familyName_` / `mealTitle_`'s rules):
  - same last name: `Mary and Gary Jones`;
  - different last names: `Mary Jones and Gary Smith`;
  - one person named: `Mary Jones` (one-word name: `Mary`);
  - first names only: `Mary and Gary`.
  New baby uses Mom's and Dad's names; hardship uses the adult(s) named. When nobody is named, or
  the template is blank, the Public note stays blank (today). Any other `{…}` text is left as
  typed. The result goes through `sanitizeCell` and the Public note's length limit. Non-meal drafts
  never use it (decision 19: nothing from a request on their public fields); Check health says so
  once if a non-meals category has a template. A draft already made is never changed.

### 2. Copy for email, formatted

- `shareText {k, postId}` keeps `discord` unchanged and changes the email: it answers the parts
  (title, picture URL when the category Picture passes `isThemeImageUrl_`, greeting = Public note
  or the category Name as today, when, url, sign-off) plus the plain `email` text, so the page
  builds the HTML itself with its own escaping (no server HTML is ever put into the page unescaped).
- **When (email only):** one date `Dec 7`; two or more `N dates between Dec 7 and Dec 11` (dates
  from today on, as today; none: no When line). Discord's wording unchanged.
- **Plain text** (`email`), blank lines as shown:
  `Title` / blank / `Greeting` / blank / `When: …` / `Sign up: Tap the link to see available spots: <url>` /
  blank / sign-off lines. No picture line.
- **HTML** (built in `leader.html`): email-safe, inline styles only, no classes or scripts; a
  sans-serif like the picture; in order: the title in bold, the picture (`<img>` with the https URL,
  `alt` = category Name, width 600, `max-width:100%`, `height:auto`), the greeting paragraph,
  **When:** and **Sign up:** as bold labels on two lines with the URL as a link, then each sign-off
  line. Every text part escaped.
- **Copying:** one **Copy for email** item (••• menu, editors, `GP.busyCall` as today) puts both
  `text/html` and `text/plain` on the clipboard (`navigator.clipboard.write` with a
  `ClipboardItem` created inside the click, its blobs as promises that resolve when `shareText`
  answers, so Safari keeps the user gesture). Where that is refused or unsupported, fall back to
  `GP.copyText` of the plain text; and when even that is refused, today's read-only box shows the
  formatted preview (built as DOM nodes, not `innerHTML` of text) plus the plain text, with "Select
  it and copy". Then **Did you post it?** as today.
- Works the same on the hub copy and the exec page (the exec page runs in Google's frame, where the
  clipboard may be refused: the fallbacks above cover it).

### 3. Docs

- LEADER-GUIDE (and so Help) under Meals: **Emailing the sisters about a meal**: on
  groups.google.com open the sisters group, New conversation, Copy for email on the opportunity's
  •••, paste, cut the bold title into Subject, Post, then Yes on Did you post it? Group settings
  once: the sisters group (who can post: managers; who can view conversations and members:
  managers; custom reply-to: the coordinators' group address) and the coordinators' group (who can
  post: anyone on the web, so sisters' replies get in; who can view conversations: members). Check
  the members against the ward list now and then (the group's footer lets anyone leave). No real
  addresses or names.
- LEADER-GUIDE Meals: a tip to add the description "First and last name" under the meals forms'
  "Mom's name" / "Dad's name" (and the hardship names) by hand in Google Forms, never renaming the
  question (answers find their column by the question's title).
- SETTINGS-MANUAL: the two columns. SETUP-GUIDE "If you already run 2.12.4" box: paste, New
  version, Set up once (or the upgrade), fill the two columns, Make hub files.

## Tests

- `{names}` for each case above, new baby and hardship; blank template, nobody named, non-meal
  category (ignored), a template with a formula-like start (sanitized), length limit.
- `shareText`: Discord text byte-identical to 2.12.4; email When wording (one / several / none);
  plain text layout exactly; sign-off lines kept; no Picture when not an https image.
- Page: the HTML escapes every part (a title with `<script>` and `&`), picture only when given,
  bold labels, link; the ClipboardItem path, the copyText fallback and the preview box; busy-buttons
  scan and Sheets-call guard unchanged (shareText already reads the category).
- Upgrade adds both columns as plain text with notes; existing sheets keep their data.
- `npm run gp:build`, `gp:build:check`, `gp:test`, `npm test`, `typecheck`.

## Hand check (Sam, after paste and deploy)

Copy for email on a meals opportunity, paste into a Groups New conversation (and into Gmail):
the picture, bold title and labels and the link survive; the title cuts into Subject cleanly.
