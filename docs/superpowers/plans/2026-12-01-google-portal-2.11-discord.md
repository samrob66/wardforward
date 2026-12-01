# Google portal 2.11: Copy for Discord / email and per-category Discord auto-post — Implementation Plan

> Run by the orchestrator skill: one implementer for the whole plan, one reviewer, up to 3 fix rounds.

**Goal:** Leaders who can edit an opportunity can copy a ready-made Discord or email message for it
and record that they posted it; a category with a Discord webhook gets one auto-posted message per
opportunity, edited every 10 minutes as spots fill.

**Architecture:** Server-side text builders (`shareText_`, `discordEmbed_`) share one dates-line
helper. Every Discord request goes through one wrapper `discordCall_` that never lets the webhook
address out. A new 10-minute job part `discord` (after `counts`) decides post / edit / nothing per
opportunity from a JSON state in a new script-only Posts column **Discord message**. Webhooks and
channel names live only in Script Properties, set from two new Service Portal menu items.

**Tech Stack:** Google Apps Script (V8) source in `google-portal/apps-script/NN-*.js`, pages in
`google-portal/pages/`, Vitest in Node with in-memory fakes (`google-portal/test/fakes.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-01-google-portal-discord-design.md` (decision 38). §4b
overrides §2–§4 where they differ; §4c is Sam's addition. Read the CLAUDE.md google-portal
paragraphs (decisions 1–37) first.

## Global Constraints

- GP_VERSION `phase-2.11`; the upgrade adds the Posts column `Discord message` as plain text (in `TEXT_COLS`).
- A category auto-posts only when **all**: Settings `discord` is on (`s.discord === true`), the category's **Discord** box is ticked, a webhook is saved for it.
- Webhook addresses live **only** in Script Property `DISCORD_HOOK_<category id>`; channel names in `DISCORD_NAME_<category id>`; last error in `DISCORD_ERR_<category id>` as `<code> <yyyy-MM-dd HH:mm>` (code and time only). Never in a Sheet, Log, Outbox, email, CacheService, Check health text or any API answer.
- Accepted webhook form: `https://(discord.com|discordapp.com|ptb.discord.com|canary.discord.com)/api/[v<N>/]webhooks/<digits>/<token>`; query string and trailing slash dropped; anything else refused.
- Copy texts and embeds never contain: Private details, Family emails, volunteer names, Coordinate with, Allergies or any meal field, anything not on the public post page. Copied text never contains a spots count.
- Copy lines (exact): Discord `Tap the link to see open spots.`; email `Open the link to see open spots.`
- Test message (exact): `WardForward Service Portal is connected to this channel for <category name>.`
- Embed: title clipped to 256, description to 4,000; `allowed_mentions: {parse: []}`; image = category Picture only when `isThemeImageUrl_` passes.
- Post only when Status `Open`, Show on Serve on, and at least one slot date is today or later (ward time zone). Open and Closed messages keep being edited. Ended = last slot date before today or Status `Past`. Cancelled → cancelled text, then no more edits.
- Per job run at most `DISCORD_LIMITS.callsPerRun = 20` Discord calls; a 429 waits `retry_after` only if ≤ 2 s (once), else stops Discord work for that run; 404 → state `gone`, no more edits for that post, `DISCORD_ERR_<cat>` = `404 …`.
- Logs about Discord carry category id and HTTP status only.
- Never sign in to Google or Discord; every test webhook is invented (e.g. `https://discord.com/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123`). No real member data anywhere.
- `test/sheets-call-counts.test.mjs` ceilings do not change. Every leader-page control that waits on the script runs inside `GP.busyCall` (`test/busy-buttons.test.mjs`).
- `google-portal/dist` is regenerated with `npm run gp:build` and committed; never hand-edited.

## Review Focus

1. **Webhook leaking through an error message** — `UrlFetchApp.fetch` throws (bad DNS, missing scope, Google quota) with the full URL in the message; that message must be scrubbed before `runParts_` puts it in the Log or the daily alert. Test in Task 3 (`fetch throws with the URL in its message → no token anywhere`).
2. **Two runs racing on one post** — a manual job run and the trigger overlap; the second must not POST a second message. Test in Task 4 (`state already has an id under the lock → no second POST`).
3. **Discord markdown and mentions in leader text** — a title like `*Snacks* for @everyone` must not break bold or ping in the copied text. Test in Task 2.
4. **Slots with no limit / zero Needed and posts with no slots** — spots line must not say `0 of 0` or crash; a post with no future slot never posts. Test in Task 4.
5. **Clipboard blocked after an async call** (Safari loses the user gesture) — the text box fallback appears and the "Did you post it?" question still works. Test in Task 6.

---

### Task 1: Version, Posts column, field notes, upgrade

**Files:**
- Modify: `google-portal/apps-script/00-config.js` (GP_VERSION, `HEADERS.Posts`, `TEXT_COLS`, settings row text for `discord`, `FIELD_NOTES` for Settings `discord`, Categories `Discord`, Posts `Discord message`, new `DISCORD_LIMITS`)
- Modify: `google-portal/apps-script/12-setup.js` (`ensureUpgraded_` if the column add is not already generic)
- Test: `google-portal/test/discord-config.test.mjs` (new), existing `field-notes.test.mjs`

**Interfaces:**
- Produces: `HEADERS.Posts` ends with `'Discord message'` (after `'Progress'`); `DISCORD_LIMITS = { callsPerRun: 20, maxRetryAfterMs: 2000, titleMax: 256, descMax: 4000 }`.

- [ ] **Step 1: Failing tests** — `GP_VERSION === 'phase-2.11'`; `'Discord message'` in `HEADERS.Posts` and `TEXT_COLS`; an install at phase-2.10.2 upgraded by `ensureUpgraded_` has the column with plain-text format and the new header note; FIELD_NOTES for Settings `discord` and Categories `Discord` no longer say "Not used yet" and both say the channel is set from the Service Portal menu (`Discord: set a category's channel…`), not in the sheet; the Settings default row text for `discord` no longer says "(phase 2). Leave off."
- [ ] **Step 2:** run `npx vitest run --config google-portal/vitest.config.mjs google-portal/test/discord-config.test.mjs` → FAIL.
- [ ] **Step 3:** implement. Note wording (Sam reads these in the sheet): Settings `discord`: "on: categories with the Discord box ticked and a channel set (Service Portal > Discord: set a category's channel…) post each new opportunity to that channel and update it as spots fill. off: nothing new is posted; messages already posted keep updating until the opportunity ends." Categories `Discord`: same idea per category. Posts `Discord message`: "Script only: which Discord message shows this opportunity (message id and state, never the channel address)."
- [ ] **Step 4:** run `npm run gp:test` → PASS (fix any test that pins the old header list or version).
- [ ] **Step 5:** commit `google-portal 2.11: Discord message column, notes, phase-2.11`.

### Task 2: Copy text — `shareText` leader action

**Files:**
- Create: `google-portal/apps-script/06b-share.js` (build.mjs accepts `NNx-` names)
- Modify: `google-portal/apps-script/09-api-leader.js` (`apiShareText_`), `google-portal/apps-script/10-web.js` (add `shareText` to the leader action list and `dispatch_`)
- Test: `google-portal/test/share-text.test.mjs` (new)

**Interfaces:**
- Produces (06b-share.js):
  - `datesLine_(dates: string[] /* yyyy-MM-dd, any order, may repeat */) -> string` — ward time zone, same style as the post page: one date `Tue, Dec 9`; consecutive-day run `Dec 9–12` (en dash; across months `Dec 30 – Jan 2`); otherwise `6 dates, Dec 9 – Jan 3`. Empty → `''`.
  - `discordEscape_(text) -> string` — backslash-escapes `\ * _ ~ | > \``; breaks `@everyone` / `@here` with a zero-width space after `@`.
  - `shareText_(s, post, slots, category) -> {discord: string, email: string}`.
  - `publicPostUrl_(s, post) -> string` = `pageUrl_(s, 'post', { p: post['Public id'] })` (the Serve page's link).
- Produces (API): action `shareText {k, postId}` → `{ok: true, discord, email}`; `{ok:false, error: TEXT.notAllowed}` unless `canEditPost`; `relink_()` without a leader. Works for Draft and hidden posts.

Fixed example (title `Meals for a new mom`, note `Thank you for helping a family in our ward.`, dates Dec 9, 11, 16, 18, 23, Jan 3):

Discord:
```
**Meals for a new mom**
Thank you for helping a family in our ward.
When: 6 dates, Dec 9 – Jan 3
Tap the link to see open spots.
https://hub.example.org/post.html#p=pub123
```
Email:
```
Meals for a new mom

Thank you for helping a family in our ward.

When: 6 dates, Dec 9 – Jan 3
Open the link to see open spots.
https://hub.example.org/post.html#p=pub123
```
Blank Public note → the note line is the category Name. Dates use only slots on non-cancelled dates; no slots → the `When:` line is left out.

- [ ] **Step 1: Failing tests** — the two examples above exactly; `datesLine_` for one date, a run, a cross-month run, scattered dates; blank note → category Name; a post whose Private details, Family emails, Coordinate with, Allergies, Food likes contain marker strings → none in either text; no digit-of-digits spots text (`/\d+ of \d+/` absent); email text has no `**`; title `*Snacks* for @everyone` → Discord has `\*Snacks\*` and no plain `@everyone`; non-editor → notAllowed; Draft post → ok.
- [ ] **Step 2:** run the file → FAIL.
- [ ] **Step 3:** implement. One post read via the leader's existing helpers; slots for that post only.
- [ ] **Step 4:** run → PASS; `npm run gp:test` → PASS.
- [ ] **Step 5:** commit `google-portal 2.11: shareText (Copy for Discord / email)`.

### Task 3: Discord core — hooks, validation, the one call wrapper

**Files:**
- Create: `google-portal/apps-script/13b-discord.js`
- Test: `google-portal/test/discord-core.test.mjs` (new); extend `test/fakes.mjs` only if `state.fetch` needs headers (it already records `[url, opts]`)

**Interfaces:**
- Produces:
  - `normDiscordHook_(raw) -> string|null` (Global Constraints form; null when refused).
  - `discordHook_(catId) -> string` ('' when none), `discordChannelName_(catId) -> string`, `setDiscordHook_(catId, url, name)`, `clearDiscordHook_(catId)` (removes hook, name and error).
  - `discordReady_(s, category) -> boolean` = `s.discord && isTicked(category.Discord) && !!discordHook_(category.Id)`.
  - `discordCall_(catId, method /* 'post'|'patch'|'get' */, messageId /* '' for post/get */, payload) -> {code: number, id: string, retryAfterMs: number}` — POST `<hook>?wait=true`, PATCH `<hook>/messages/<id>`, GET `<hook>`; `muteHttpExceptions: true`, JSON body; reads only `id` and `retry_after` from the answer, never returns body text; a thrown fetch error is rethrown as `new Error('Discord call failed (category <catId>): ' + scrubDiscord_(msg))`; records `DISCORD_ERR_<catId>` on any code ≥ 400 or a throw (`0` for a throw), clears it on 2xx.
  - `scrubDiscord_(text) -> string` — removes every `discord(app)?.com/api/.../webhooks/<id>/<token>` (and a bare token of any saved hook) → `webhooks/…`.
- `runParts_` and `runJob_` messages pass through `scrubDiscord_` before Log / alert (one line in each).

- [ ] **Step 1: Failing tests** — `normDiscordHook_` accepts the four hosts and `/api/v10/webhooks/…`, strips `?x=1` and `/`; refuses http, other hosts, `/api/webhooks/abc/tok`, missing token, `javascript:`; `discordCall_` POST URL ends `?wait=true`, body has `allowed_mentions: {parse: []}`; 204/200 → code and id; 429 with `retry_after: 1.5` → `retryAfterMs: 1500`; a fake fetch that throws `Error('DNS error: https://discord.com/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123')` → thrown message has no `TESTtokenNotReal`; `DISCORD_ERR_<cat>` is `0 …` / `404 …` and holds no token.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5:** commit `google-portal 2.11: Discord hooks and the one call wrapper`.

### Task 4: Embed and the 10-minute `discord` part

**Files:**
- Modify: `google-portal/apps-script/13b-discord.js` (embed, state, sync), `google-portal/apps-script/13-jobs.js` (`gpTenMinute` part list)
- Test: `google-portal/test/discord-sync.test.mjs` (new)

**Interfaces:**
- Consumes: Task 2 `datesLine_`, `publicPostUrl_`, `discordEscape_`; Task 3 `discordCall_`, `discordReady_`, `discordHook_`.
- Produces:
  - `discordState_(post) -> {cat, id, fp, state}|null` (parses the column; bad JSON → null); written as `JSON.stringify({cat, id, fp, state})`, `state` ∈ `live|cancelled|ended|gone`.
  - `spotsLine_(slots /* future, non-cancelled */) -> string`: one date → `6 of 10 spots open` (sum over that date's slots of `max(0, Needed − Filled)` of `Needed`); several dates → `Spots open on 4 of 6 dates`; nothing open → `Full, thank you!`; a slot with blank or 0 Needed counts as open with no number (one date, all such → `Spots open`). Status Closed → `Sign-ups are closed.`
  - `discordEmbed_(s, post, slots, category, mode /* 'live'|'cancelled'|'ended' */) -> object` — `{embeds: [{title, url, description, image?}], allowed_mentions: {parse: []}}`; description = note (or category Name) + `\n\nWhen: <datesLine>` + `\n` + spots line. Cancelled: title `Cancelled: <title>`, description `This opportunity was cancelled.` Ended: description `This opportunity has ended. Thank you!` No url-less posts.
  - `discordSync_()` — the job part.
- Fixed example embed (one date Dec 9, Needed 10, Filled 4): title `Meals for a new mom`, url the public link, description `Thank you for helping a family in our ward.\n\nWhen: Tue, Dec 9\n6 of 10 spots open`.

`discordSync_` algorithm (fixed by spec §4b.3):
1. If no Script Property starts with `DISCORD_HOOK_` → return (no Sheet read).
2. Read Posts, Slots, Categories once (outside the lock). For each post, decide: no state and `discordReady_` and Status Open and Show on Serve on and a slot today or later → **post**; state `live` with Status Cancelled → **edit cancelled**; state `live` and ended → **edit ended**; state `live` otherwise → **edit** if `fp` differs from the new payload's fingerprint (`sha256Hex_(JSON.stringify(payload)).slice(0, 16)`); `gone|cancelled|ended` → nothing. Edits use the stored `cat`'s hook (even if the box or switch is now off, or the post moved category); a missing hook → state unchanged, logged once per run per category.
3. Each call outside the lock; stop when 20 calls are made or a 429's `retry_after` > 2 s (≤ 2 s: `Utilities.sleep` once, retry once).
4. Right after a successful call, `withLock_`: re-read the post row; for a POST, if its state already has an id, skip (log `discord duplicate skipped`); write the column; on the first POST also tick Progress `discord` `{by: 'Discord auto-post', at: nowLocal_()}` unless already ticked. 404 on PATCH → state `gone`.
5. Log lines: `discord posted` / `discord edited` / `discord gone` with `cat=<id> status=<code>` only.
- `gpTenMinute` parts: `outbox`, `leader links`, `counts`, `discord`, `needs help soon`.

- [ ] **Step 1: Failing tests** (fake fetch answering `{id: 'm1'}`): posts once when shown, column holds `{cat, id:'m1', fp, state:'live'}`, Progress `discord` by `Discord auto-post`; second run with no change → 0 fetches; a sign-up changing Filled → one PATCH to `/messages/m1`; switch off / box unticked / no hook → no POST; Draft, Show on Serve off, all slots past → no POST; Cancelled → PATCH with `Cancelled:` then later runs 0 calls; last date yesterday → ended PATCH then 0 calls; 25 eligible posts → 20 calls, rest next run; 429 `retry_after: 5` → stops after it; 404 on PATCH → `gone`, `DISCORD_ERR_<cat>` set; switch turned off after posting → still edited; post moved to another category → PATCH to old category's hook; under-lock row already holding an id → no second POST; post with no slots → no POST; slot with blank Needed → `Spots open`; full → `Full, thank you!`; a Sign-ups change only, nothing Discord-relevant → `gpTenMinute` reads Posts once for the discord part (count `getValues` on Posts in the fake); no Discord hook at all → discord part makes 0 Sheets calls.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS; `npm run gp:test` (call-count guard unchanged) → PASS.
- [ ] **Step 5:** commit `google-portal 2.11: Discord auto-post and edits in the 10-minute job`.

### Task 5: Menu items and Check health

**Files:**
- Modify: `google-portal/apps-script/12-setup.js` (`onOpen`, `gpMenuDiscordSet`, `gpMenuDiscordList`, `healthLines_`)
- Test: `google-portal/test/discord-menu.test.mjs` (new)

**Interfaces:**
- Consumes: Task 3 functions.
- Menu items (after Check health): `Discord: set a category's channel…` → `gpMenuDiscordSet`; `Discord: list channels` → `gpMenuDiscordList`.
- `gpMenuDiscordSet`: prompt 1 category Id or Name (any Categories row; unknown → message, stop); prompt 2 webhook address (empty → `clearDiscordHook_`, says removed; refused form → says what form is expected, nothing saved); prompt 3 channel name as people know it (e.g. `#relief-society`, may be blank). Saves, then POSTs the test message (exact text in Global Constraints) and says whether it worked (`Connected: the test message is in the channel.` / `Saved, but Discord answered <code>. Check the address and try again.`). Warns (still saves) when the category is Archived, its Discord box is unticked, or Settings `discord` is off.
- `gpMenuDiscordList`: one line per category: `<Name> (<Id>): channel set (#name) | not set; Discord box ticked|not ticked`; first line `Settings discord: on|off`. Never the address.
- Check health: `Discord switch: on|off`; per category with the box ticked: OK `channel set (#name)`, PROBLEM `no channel set (Service Portal > Discord: set a category's channel…)`, PROBLEM `<Name>: Discord channel no longer works; set it again` when a GET on the hook answers 404/401, PROBLEM `<Name>: last Discord error <code> at <time>` from `DISCORD_ERR_`, PROBLEM `Discord calls are not authorized yet: run Discord: list channels once and accept` when the call throws an authorization error.

- [ ] **Step 1: Failing tests** — set with a valid hook stores `DISCORD_HOOK_<id>` / `DISCORD_NAME_<id>` and makes one POST with the exact test text; invalid → nothing stored, no fetch; empty → removed; unknown category → nothing; archived → saved + warning; list and Check health text never contain the token and show the channel name; Check health 404 → the "no longer works" line.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5:** commit `google-portal 2.11: Discord menu items and Check health`.

### Task 6: Leader page — Copy buttons, "Did you post it?", where it will post

**Files:**
- Modify: `google-portal/apps-script/09-api-leader.js` (`apiListPosts_` / `withPostExtras_`: `discord` field), `google-portal/pages/leader.html`
- Test: `google-portal/test/leader-discord.test.mjs` (new, with `test/leader-dom.mjs`), `test/busy-buttons.test.mjs` must stay green

**Interfaces:**
- Consumes: Task 2 `shareText` action; Task 3 `discordReady_`, `discordChannelName_`; Task 4 `discordState_`; existing `setProgress`.
- listPosts post objects gain `discord: {will: boolean, posted: boolean, channel: string}` — `will` = `discordReady_` for its category and no state yet; `posted` = state with an id; `channel` = saved name or `''`. Present only when `will || posted`. Built from rows and Script Properties already read: the listPosts Sheets-call ceiling (20) must not move.
- ••• post menu, for `canEdit` posts (any status, Draft and hidden included): `Copy for Discord` and `Copy for email` right after `Copy the link`. Each runs `GP.busyCall(opener, GP.LABELS.work, …)` → `call('shareText', {postId})` → `GP.copyText(text)`. Copy worked → flash `Copied.` plus a question block `Did you post it?` with buttons `Yes` / `Not yet`; clipboard refused → a read-only textarea with the text (selected) above the same question. `Yes` → `GP.busyCall` → `call('setProgress', {postId, key: 'discord'|'ward_email', done: true})`, then `markStale()` and refresh; `Not yet` closes the block.
- §4c note, next to the Show on Serve toggle (post view) and in the edit form when publishing with Show on Serve on: `will` → `Turning this on also posts this opportunity to the Discord channel #name within 10 minutes.` (no name: `…to this category's Discord channel within 10 minutes.`); `posted` → `Posted to Discord (#name); the message updates as spots fill.` (no name: `Posted to Discord; the message updates as spots fill.`). Neither → no line.

- [ ] **Step 1: Failing tests** — listPosts answer for a ready category has `discord.will === true` and `channel '#rs-test'`, no `discord.com` anywhere in the JSON; posted post → `posted: true`; sheets-call guard unchanged; DOM: ••• has both Copy items for an editor and not for a non-editor; clicking Copy for Discord calls `shareText` then copies the Discord text; Yes calls `setProgress` with `discord`; Copy for email + Yes → `ward_email`; copy refused → textarea holds the text and Yes still works; the toggle shows each §4c line; busy scan passes.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement (styles in `<style id="gp-leader-css">`). **Step 4:** run → PASS.
- [ ] **Step 5:** commit `google-portal 2.11: Copy for Discord / email and the Discord note on the leader page`.

### Task 7: Secret scan, docs, build

**Files:**
- Test: `google-portal/test/discord-secret-scan.test.mjs` (new)
- Modify: `google-portal/SETUP-GUIDE.md`, `google-portal/SETTINGS-MANUAL.md`, `google-portal/LEADER-GUIDE.md`, `CLAUDE.md`; regenerate `google-portal/dist/`

- [ ] **Step 1: Failing/pinning test** — with the invented hook saved for a category: run set-menu, list-menu, Check health, a full `gpTenMinute` (post, edit, 404, 429, a throwing fetch), `gpHourly`, `gpDaily`, leader `boot`, `listPosts`, `getPost`, `shareText`, public `serve` / `post`; then assert the token `TESTtokenNotReal_abcDEF-123` and `/api/webhooks/` appear in **no** Sheet write (every tab of both spreadsheets), Log row, Outbox row, sent email (MailApp fake), CacheService entry, UI alert/prompt text, or API answer JSON.
- [ ] **Step 2:** run → PASS (fix anything it finds).
- [ ] **Step 3: Docs** —
  - SETUP-GUIDE: new section "Post opportunities to an organization's Discord channel" (Discord: Server Settings > Integrations > Webhooks, or the channel's Edit Channel > Integrations > New Webhook; pick the channel; name it e.g. "Service Opportunities"; Copy Webhook URL; needs Manage Webhooks on that channel; then Service Portal > Discord: set a category's channel…; tick the category's Discord box; set Settings `discord` to on; the address is a password, never paste it in the sheet or an email). New box "If you already run 2.10.3": paste `dist/Code.gs`, Deploy > Manage deployments > new version, run Service Portal > Discord: list channels once and accept any new permission, run Set up (the upgrade adds the Posts column), Make hub files (leader.html changed) and give the files to the hub owner.
  - SETTINGS-MANUAL: Settings `discord`, Categories `Discord`, Posts `Discord message`.
  - LEADER-GUIDE: Copy for Discord / Copy for email, "Did you post it?", the Discord line by Show on Serve, what the auto-post shows and that it updates every 10 minutes.
  - CLAUDE.md: a `**2.11 (decision 38; plan docs/superpowers/plans/2026-12-01-google-portal-2.11-discord.md, spec docs/superpowers/specs/2026-12-01-google-portal-discord-design.md):**` paragraph after 2.10.3 in the same style, naming `shareText`, `discordCall_` / `scrubDiscord_`, the Script Properties, the column JSON, the `discord` part, the menu items, the 20-call cap and GP_VERSION.
- [ ] **Step 4: Verify** — `npm run gp:build`, then `npm run gp:build:check`, `npm run gp:test`, `npm test`, `npm run typecheck` → all pass.
- [ ] **Step 5:** commit `google-portal 2.11: secret scan, docs, rebuild dist`.
