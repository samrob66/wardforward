# Google-only portal: Discord and email copy, and auto-posts per category (design)

Status: APPROVED to build, 2026-12-01 (Sam, in chat). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–37. This is decision 38,
version 2.11.

## 1. Why

Sam: "every org has their own Discord channel (and audience), so publishing all of them to a single
channel won't work. It would be better to give them something they can copy/paste to their
channel." Then, on the spots count: "we were going to configure it to update itself periodically
(so it would change when spots were filled)". A pasted message can never be edited by anyone but
the person who pasted it, so Sam chose: "auto-post per category in addition to the Copy button. We
can test this out with one private channel address so I can see how hard it is to create the
webhook (I would likely set it up for them). I'm an admin in Discord."

Sam's answers: a Copy for email button too ("Yes"); the count should update itself; the buttons are
for anyone who can edit that opportunity ("Yes").

Today the portal has placeholders that do nothing: Settings `discord` ("Discord announcements
(phase 2). Leave off."), the Categories **Discord** checkbox ("Not used yet"), and the Progress
step `discord` ("Posted on Discord").

## 2. Copy for Discord and Copy for email (leader page)

- On an opportunity in the leader page, for anyone who can edit it (the existing `canEditPost`
  rule): **Copy for Discord** and **Copy for email** (in the opportunity's view or its ••• menu;
  the build picks the place that fits the Meadow layout).
- Each copies a ready-made message to the clipboard:
  - Discord: the title in bold, the Public note (greeting), the dates in one short line (one date,
    a range, or "N dates from … to …"), and the sign-up link on its own line (Discord shows the
    link's preview card).
  - Email: the same as plain text (no Markdown), with the link written out.
  - The link is the opportunity's public page on the hub (the same address the Service
    Opportunities page links to).
  - **No spots count** in copied text (it would go stale); instead one line: "Tap the link to see
    open spots." (Discord) / "Open the link to see open spots." (email).
  - Never: Private details, family emails, volunteer names, Coordinate with, anything not already
    on the public post page. Allergies and other meal fields are not included (they are on the
    page behind the link).
- After a copy works, the page asks "Did you post it?" with Yes / Not yet. Yes ticks the
  Progress step (`discord` for Discord, `ward_email` for email) through the existing Progress
  save (same rules, same busy behaviour). If the clipboard is blocked, show the text in a box to
  select by hand, and still offer the question.
- Works for a hidden (Show on Serve off) or Draft opportunity too (meals go to the parents and
  ministering sisters first).

## 3. Auto-post to a category's Discord channel

### Turning it on

- A category posts to Discord only when **all** of: Settings `discord` is `on`; that category's
  **Discord** box is ticked; a webhook is saved for that category.
- Webhook addresses are kept **only in Script Properties** (one per category, e.g.
  `DISCORD_HOOK_<category id>`), never in a Sheet, the Log, the Outbox, an email, the cache or an
  answer. Anyone holding one can post in that channel.
- New Service Portal menu items (sheet menus run only for those who can edit the Service Sheet):
  - **Discord: set a category's channel…** asks for the category (by Id or Name), then the webhook
    address; accepts only `https://discord.com/api/webhooks/<id>/<token>` (also `discordapp.com`,
    `ptb.` / `canary.` hosts); saving an empty answer removes it. It then sends a test message
    ("WardForward Service Portal is connected to this channel for <category name>.") and says
    whether it worked.
  - **Discord: list channels** shows each category with "set" / "not set" and whether the box and
    the switch are on (never the address).
- Notes: Settings `discord` and the Categories Discord column get new FIELD_NOTES (what they do
  now, and "the channel is set from the Service Portal menu, not here"). SETTINGS-MANUAL too.

### What gets posted

- **When:** once, the first time an opportunity in such a category is open to members: Status is
  the published / open status and Show on Serve is on (and not Cancelled). A hidden meals post
  posts when it is first shown. Checked by the 10-minute job (and may also run right after a
  leader publishes or turns Show on Serve on, if cheap; the job is the backstop).
- **One message per opportunity**, sent with `?wait=true` so the message id comes back; stored
  in a new script-only Posts column **Discord message** (the message id only; never the webhook).
  Its Progress step `discord` is ticked "by Discord auto-post" with the time.
- **Content:** one embed: title (linked to the public page), the Public note, the dates line, the
  category Picture as the embed image when set, and a **spots line**: "6 of 10 spots open" for one
  date; for several dates something compact such as "Spots open on 4 of 6 dates" (the build
  chooses a clear wording; Sam sees it in the test). When nothing is open: "Full, thank you!". No
  Private details, names, emails or meal fields; `allowed_mentions: {parse: []}` so it never
  pings anyone.
- **Updates:** the 10-minute job edits that same message (PATCH
  `webhooks/<id>/<token>/messages/<message id>`) only when its text would change (keep a short
  fingerprint of the last text sent, e.g. in the same column or a System Sheet row). Cancelled →
  the message says it was cancelled, then no more edits. After the opportunity's last date → it
  says it has ended, then no more edits.
- **Limits:** at most a fixed number of Discord calls per job run (e.g. 20); a 429 answer stops
  Discord work for that run (the next run continues). A 404 (message or webhook deleted) stops
  edits for that post and is logged; a deleted webhook is reported by Check health ("<category>:
  Discord channel no longer works; set it again").
- A leader who doesn't want one opportunity posted turns the category off before publishing;
  no per-post switch in this version.

## 4. Check health, docs, version

- Check health: one line per category with the box ticked: channel set / not set / last error
  (never the address); and the master switch state.
- SETUP-GUIDE: a short section "Post opportunities to an organization's Discord channel": in
  Discord, Server Settings > Integrations > Webhooks (or the channel's Edit Channel >
  Integrations) > New Webhook, pick the channel, name it (e.g. "Service Opportunities"), Copy
  Webhook URL; then the menu item. Needs "Manage Webhooks" on that channel.
- LEADER-GUIDE: the Copy buttons and the "Did you post it?" question.
- GP_VERSION `phase-2.11` (the Posts column and new notes); the upgrade adds the column as plain
  text. `npm run gp:build`; Sam's steps: paste, deploy, Set up (or the upgrade), Make hub files
  only if a hub page changed.

## 4b. Builder-check answers (coordinator, 2026-12-01; these override §2–§4 where they differ)

1. **Statuses:** post only when Status is Open, Show on Serve is on and at least one slot is
   today or later. Open and Closed messages keep being edited (spots change). "Ended" = the last
   slot date is before today (or Status Past), decided by date in the Discord part, not by waiting
   for the hourly job. Cancelled → cancelled text, then no edits.
2. **State:** one script-only Posts column **Discord message** holding JSON
   `{cat, id, fp, state}` (category id whose hook posted it, message id, fingerprint of the last
   text sent, `live` / `cancelled` / `ended` / `gone`). In the upgrade and TEXT_COLS.
3. **10-minute job:** Discord is its own `runParts_` part, run **after** `counts` (fresh Filled).
   Read Posts, do each fetch outside the lock, then write that post's state under `withLock_`
   right after each successful call (re-read the row under the lock; if another run already
   posted it, don't post again). A crash after a POST can at worst repeat once; the write
   immediately after the call keeps that window tiny.
4. **Permission:** `UrlFetchApp` to Discord may need re-authorization after the paste; Sam's steps
   and the SETUP-GUIDE say to run one menu item (e.g. the Discord list) once and accept. A scope
   failure fails only the Discord part, and Check health reports it.
5. **Secret hygiene:** one `discordCall_` wrapper for every Discord request: errors and response
   bodies are scrubbed of the webhook URL and token before any log line, alert, Outbox email,
   cache or answer; logs carry category id and HTTP status only. The test scan covers Log,
   alerts, Outbox, cache and answers.
6. **Copy text is built server-side:** new leader action `shareText {postId}` (same
   `canEditPost` check, same `pageUrl_` link as the Serve page), returning `{discord, email}`.
7. **Wording:** dates in the ward's time zone like the post page ("Tue, Dec 9" / "Dec 9–12" /
   "6 dates, Dec 9 – Jan 3"); a blank Public note falls back to the category name line; embed
   title clipped to 256, description to 4,000; the category Picture is used as the embed image
   only when it passes `isThemeImageUrl_`, else no image. The plan includes one fixed example of
   each copy text and the embed, and Sam sees the real thing in his test channel.
8. **Rules:** the menu saves a hook for an Archived or unticked category but warns. Last error per
   category in Script Property `DISCORD_ERR_<id>` (code and time only). A 429 honours
   `retry_after` only if short (≤ 2 s) within the run, else stops Discord work for that run; the
   per-run cap counts calls. A category switched off (box or switch) after posting: existing
   messages keep being edited until ended/cancelled; only new posts stop. A post moved to another
   category keeps editing through its stored `cat`'s hook. The `discord` Progress step is a plain
   record: auto-post ticks it once when it posts; a manual untick is left alone.

## 4c. Sam's addition (2026-12-01): say where it will post

Sam: "Maybe we should add a note that reminds them that 'clicking this will post this
opportunity to Discord to the ______ channel'".

- The menu item that saves a category's webhook also asks for the channel's name as people know
  it (e.g. `#relief-society`), stored with the hook in Script Properties (the name is not secret;
  it may be shown).
- On the leader page, wherever turning an opportunity on for the Serve page happens (the Show on
  Serve toggle, and publishing an opportunity whose Show on Serve is already on), when that
  opportunity's category would auto-post and it hasn't been posted yet, show one line next to it:
  "Turning this on also posts this opportunity to the Discord channel #relief-society." (no
  channel name saved: "…to this category's Discord channel."). Once posted: "Posted to Discord
  (#relief-society); the message updates as spots fill." The leader API sends only the channel
  name and a posted yes/no, never the address.

## 5. Tests (Node, fakes)

- Copy text: Discord and email forms, link, no private fields, no count, plain text has no
  Markdown; "Did you post it?" ticks the right step through `GP.busyCall`.
- Auto-post: posts once when shown; not when the switch, the box or the hook is missing; never
  for hidden/Draft; message id stored; edits only when text changes; Full; Cancelled and ended
  stop edits; 429 stops the run; 404 stops that post and is reported; per-run cap.
- The webhook never appears in any Sheet write, Log line, cache entry, email or API answer (scan
  the fakes' writes for the token).
- Menu validation of webhook addresses; removing one.
- The Sheets-call guard (`test/sheets-call-counts.test.mjs`) for the main actions does not grow;
  the 10-minute job reads Posts once per run for Discord work.
