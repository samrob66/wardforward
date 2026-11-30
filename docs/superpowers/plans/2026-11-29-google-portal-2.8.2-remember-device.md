# Google-only portal 2.8.2: the leader page remembers its sign-in on each device

> Orchestrator flow: one implementer ("Plan 2.8.2: remember this device"), one reviewer.
> Branch `claude/google-portal-2.8.2`, cut from origin/main d2373e7 (2.8.1 merged).
> Rules:
> - No real names or emails anywhere (example.test / example.com only).
> - Additive sheet changes only.
> - dist/ is generated and committed.
> - No hub repo changes, no Word automation, no merge.

Sam (verbatim): "Yes, remember it". The question was whether the leader page should remember the
sign-in on each device, so that "5 devices" really means devices.

## Behaviour

1. **Remember.**
   - leader.html stores the leader token in `localStorage` once it has a working token, from an
     emailed `#k=` link or a successful `signin` pass.
   - Use one key per web app, e.g. `gp_leader_k_<short hash of the web app URL or ward>`, so two
     portals on one hub origin don't collide.
   - On a later visit with no `#k`/`#pass`, it uses the stored token.
   - Every storage read and write is wrapped in try/catch. If storage is blocked, the page behaves
     exactly as in 2.8.1: the token lives only in the `#k` address.
2. **Address bar.**
   - Once the token is stored successfully, remove `#k=…` from the address
     (history.replaceState / google.script.history.replace on the fallback), so bookmarks and
     shared screens don't carry it.
   - If storing failed, keep `#k` as today so a reload still works.
   - Tokens never go in a query string or a log.
3. **One device = one slot.**
   - When a fresh, valid token arrives on a device that already has a different stored token
     (new `#k` link or a new sign-in pass), store the new one and revoke the old one server-side.
   - Revoke the old one only after the new one is confirmed working (whoami or the signin answer),
     so a dead new link never strands the device.
4. **Sign out on this device.**
   - Add a new leader action, e.g. `signOutDevice {k}` → `{ok}`. It revokes exactly that one token,
     under the lock, with the same token checks as other leader actions.
   - leader.html gets a **Sign out on this device** button in the ••• menu next to Sign out
     everywhere. It calls the action, clears storage and shows the no-link sign-in screen.
   - If the server call fails, still clear storage and say so plainly.
5. **Sign out everywhere** keeps its server behaviour (ends all, emails one new link) and also
   clears this device's storage.
6. **Expired or revoked stored token** (relink answer): clear storage and show the normal no-link
   screen (Sign in with Google + email me a link). Never loop and never show an error page. A
   stored token is tried at most once per page load.
7. **/exec fallback page (sandboxed iframe):**
   - Try localStorage. If it throws or doesn't persist, degrade silently to the 2.8.1 behaviour.
   - Write in SETUP-GUIDE and LEADER-GUIDE that remembering works best on the hub page.
   - List it in "only real Google can confirm".
8. Nothing else changes: no sheet change, no GP_VERSION bump unless something server-side needs
   it, and the sign-in project is unchanged unless strictly needed.

## Tasks
1. **Server:** the `signOutDevice` action, added to POST_ACTIONS, the dispatcher and the
   web-exposure list, with tests (revokes only that token; others live; bad or expired k → relink;
   not logged with the token).
2. **leader.html / gp.js:** storage helpers with try/catch, remember, strip #k, replace and revoke
   the old token, the Sign out on this device button, Sign out everywhere clearing storage, and
   self-clearing on relink.
   - Fake-DOM tests:
     - a stored token is used on a bare visit;
     - a new #k replaces it and revokes the old one, only after the new one works;
     - a dead new #k leaves the stored one alone;
     - a pass sign-in stores the token and revokes the old one;
     - blocked storage keeps 2.8.1 behaviour (with #k kept);
     - a relink clears storage and shows the sign-in screen once, with no loop;
     - Sign out on this device calls the action, clears storage, and still clears when the call fails;
     - Sign out everywhere clears storage;
     - the per-portal key;
     - the token is never in a query string.
3. **Docs:**
   - LEADER-GUIDE: the page remembers you on this device; bookmark it or add it to the home screen;
     on a shared computer use Sign out on this device; each device takes one of the 5 slots.
   - SETUP-GUIDE: a 2.8.2 box and the §12 tests.
   - README.
   - A 2.8.2 note in decision 30 with Sam's quote.
   - The CLAUDE.md google-portal paragraph, if it describes how leaders sign in.
4. **DRAFT-8 wording:** the final wording for ALL rows changed by 2.8.1 and 2.8.2 together. That
   means 24.10, 24.11, 1.3, 1.5, the intro line, and any rows that now behave differently (reload,
   bare-page visits, Sign out everywhere, the new Sign out on this device row(s), and a
   shared-computer check).
   - The 2.8.1 wording is in
     C:\Users\samro\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_a8b6bffb-9340-4139-aeaa-52d78581c2e0\2-8-1-report.md.
   - The 2.8 rows are in 2-8-report.md in the same folder.
   - Read the latest draft in F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\ as text only (python
     zipfile); never write it.

## Verification
`npm run gp:build`, `node google-portal/build.mjs --check`, `npm test && npm run typecheck`.
