# WardForward per-ward themes Implementation Plan

> **For agentic workers:** this plan is run by the orchestrator skill: ONE implementer builds every
> task in order, then one reviewer reviews the branch. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Each ward's public WardForward pages can wear the ward's own theme (band picture, accent
colour, self-hosted font pair, icon), set by ward superadmins on a new Theme page; leader pages get
only the accent on the top bar; no theme = today's pages byte-for-byte.

**Architecture:** Theme settings are nullable columns on `wards`, read by widening the ward
selects each page already runs (no new statements). One module `src/lib/theme.ts` validates and
normalises everything (colour, contrast, fonts, image sniffing) and turns a ward row into a
`WardTheme | null`; one view module `src/views/theme.ts` turns a `WardTheme` into a `<style>` block,
font-face rules, icon links and the band. `layout()` and the portal shell take an optional
`theme`; leader pages pass only `accent`. Pictures live in R2 under `themes/<wardId>/…` and are
served by `GET /theme/:wardId/:kind/:version`; fonts are woff2 files in Workers static assets
(`public/assets/fonts/`), served only on the app host.

**Tech Stack:** Cloudflare Workers + Hono, D1, R2 (`FILES`), Workers static assets (`ASSETS`),
Vitest in the Workers runtime (`@cloudflare/vitest-plugin`), TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-01-wardforward-ward-themes-design.md` — read it in full,
**including "§ Builder-check answers" at the end, which overrides the body where they differ.**

## Global Constraints

- WardForward is IN PRODUCTION. Schema changes go in `db/schema.sql` AND the additive
  `db/upgrade-2026-12-ward-themes.sql` (plain `ALTER TABLE wards ADD COLUMN …`, nullable, no
  CHECK). Never run `--remote`, `wrangler deploy` or `wrangler secret put`.
- No page may load anything from another site because of a theme: fonts are self-hosted woff2 under
  `/assets/fonts/`, pictures come from `/theme/…` on the app domain. (Turnstile's existing script is
  unchanged and out of scope.)
- Never accept or serve SVG. Uploads: band JPEG/PNG/WebP ≤ 2 MB (2 × 1024 × 1024 bytes); icon PNG
  ≤ 512 KB (512 × 1024 bytes), square. Type is decided by magic bytes and must agree with the
  declared type.
- Colours are parsed and re-serialised (`#rrggbb` lowercase), never pasted raw into CSS. Accent must
  reach ≥ 4.5:1 against `#ffffff`.
- Only OFL fonts; each listed in `public/assets/fonts/LICENSES.md`.
- No theme set = every page byte-identical to today; no font CSS emitted at all.
- Every page shell still renders `siteFooter()`. The landing, `/privacy`, operator pages, error /
  not-found pages and the portal print page never change.
- `test/accessQueryCount.test.ts` budgets and counts do not move. No real member data in tests or
  fixtures (Handbook 38.8.48.3); invented names and `example.com`-style addresses only.
- `npm test && npm run typecheck` green before every commit. If `src/lib/serviceAccess.ts` or
  `src/lib/volAccess.ts` change, also run `npm run test:equiv`.

## Decisions this plan makes (where the spec left them open)

- **Storage:** columns on `wards` (builder-check 4): one ward row read already happens on every
  page, so the theme rides along with zero new statements; a `ward_themes` table would need a join
  or a second query on every shape of ward read.
- **Audit:** the codebase has **no audit table** (SCHEMA.md §"Audit log": "`created_by`/timestamps
  only for now"); the other ward settings only set `wards.updated_at`. So a theme change sets
  `updated_at`, `theme_updated_at` and `theme_updated_by_user_id`, and logs one structured line
  `console.log(JSON.stringify({ audit: 'ward.theme.update' | 'ward.theme.reset', wardId, userId }))`
  (Workers Logs). No new audit table.
- **Columns** (all nullable): `theme_accent TEXT` (`#rrggbb`), `theme_fonts TEXT` (a pair id),
  `theme_band_hash TEXT`, `theme_band_type TEXT`, `theme_band_position TEXT`
  (`top`|`center`|`bottom`; null = `center`), `theme_band_fade INTEGER` (0–90; null = 0),
  `theme_icon_hash TEXT`, `theme_updated_at TEXT`, `theme_updated_by_user_id TEXT`. The R2 key is
  derived: `themes/<wardId>/<kind>-<hash>`; `hash` = first 16 hex chars of SHA-256 of the bytes and
  is also the URL version. Icon type is always `image/png`.
- **Font pairs** (id → heading / body; all OFL, latin subset, from the `@fontsource/*` npm packages,
  copied once into `public/assets/fonts/` and committed; the packages are NOT runtime deps — add them
  as devDependencies only if a copy script is kept, otherwise copy and record versions in
  LICENSES.md):
  - `classic` → Gelasio 700 / Gelasio 400+700 (metric-compatible with Georgia, closest to M44)
  - `elegant` → Playfair Display 700 / Source Serif 4 400+700
  - `garamond` → Cormorant Garamond 700 / EB Garamond 400+700
  - `modern` → Montserrat 700 / Inter 400+700
  - `friendly` → Nunito 800 / Nunito Sans 400+700
  File names `<family-slug>-<weight>.woff2` (e.g. `gelasio-400.woff2`). Fallback stacks: serif pairs
  end in `Georgia, serif`, sans pairs in `system-ui, sans-serif`. `font-display: swap`.
- **Static assets:** `[assets] directory = "public"`, `binding = "ASSETS"`, `run_worker_first = true`
  so the host split in `src/index.ts` decides: the app router serves `GET /assets/fonts/:file` via
  `env.ASSETS.fetch`, with `Cache-Control: public, max-age=31536000, immutable`; the landing host
  has no such route (404). If `@cloudflare/vitest-plugin` cannot provide `ASSETS` in tests, say so in
  the report and test the route with a stub binding — do not drop the route test.
- **Band placement:** an empty, decorative `<div class="wf-band" aria-hidden="true">` directly
  after the top bar (layout shell) / at the top of `<body>` (portal shell), height
  `clamp(120px, 26vw, 300px)`, `background-size: cover`, `background-position: center <pos>`, and
  the veil as a first background layer `linear-gradient(rgba(238,242,248,f),rgba(238,242,248,f))`
  with `f = fade/100`. It never holds text (builder-check 7).
- **Public pages' top bar** takes the accent too (same as leader pages), with text colour from
  `readableOn(accent)`.
- **Preview:** the Theme form has a second submit button (`formaction=/w/:wardId/theme/preview`,
  `formtarget=_blank`). The preview renders the ward's real public portal with the posted accent /
  fonts / position / fade; a band or icon file chosen in the form but not saved is validated the
  same way and shown as a `data:` URL (never stored); otherwise the saved pictures are used. Nothing
  is written. The preview page carries a "Preview — not saved" notice and `noindex`.

## Review Focus

1. **A ward with no theme after the upgrade** (all new columns NULL, as every production ward will
   be) must render every public and leader page byte-identically — pinned by Task 1's golden files,
   re-checked in Tasks 5 and 6.
2. **A crafted upload** (SVG renamed `.png`, HTML with a PNG content type, a JPEG declared as PNG, a
   2 MB + 1 byte file, a non-square icon, an empty file input) is refused with a message and nothing
   is written to R2 or D1 — Task 8 tests.
3. **Another ward's superadmin, a plain member, or a signed-out visitor** posting to
   `/w/<otherWard>/theme`, `/theme/preview` or `/theme/reset` gets 403/redirect and changes nothing;
   `/theme/:wardId/:kind/:version` with a stale version, another ward's hash, or a suspended ward
   gives 404 — Tasks 7 and 8.
4. **Colour input variants** (`#ABC`, `abc`, ` #a1b2c3 `, `#a1b2c3ff`, `red`, `#ffff00` (too
   light), `"; } body{display:none`) — accepted only when they parse to `#rrggbb` and pass contrast;
   never reach CSS raw — Task 3.
5. **Replacing or removing a picture** deletes the old R2 object and the old URL 404s; reset removes
   both objects and every theme column — Task 8.

---

### Task 1: Golden no-theme snapshots (before any change)

**Files:**
- Create: `test/themeGolden.test.ts`, `test/__golden__/*.html` (written by the first run)

**Interfaces:**
- Produces: golden files that later tasks must keep passing unchanged.

- [ ] **Step 1:** Write `test/themeGolden.test.ts` that renders, with **fixed inputs** (no random
  ids, a fixed `now`, invented names), each view whose output a theme will touch and compares it
  with `expect(html).toMatchFileSnapshot('./__golden__/<name>.html')`:
  `layout()` (leader-style call with `userEmail`), `renderPortal`, `renderPortalPrint`,
  `renderServePage`, `renderHelpPage`, `renderHelpForm`, `renderHelpNote`, `renderPublicPost`,
  `renderSignupResult`, `renderConfirmAction`, `renderPublicNote`, `renderMineSignedOut`,
  `renderLinkSent`, `renderMine`, `renderUnsubConfirm`, `renderWardPage`, and one route-level fetch
  of `/p/<prefix>` for a `makeWard` ward with ids normalised out (replace the ward id / prefix
  with placeholders before snapshotting).
- [ ] **Step 2:** Run `npx vitest run test/themeGolden.test.ts` on the untouched code; it writes the
  golden files. Run it again: PASS.
- [ ] **Step 3:** Commit (`test: golden no-theme snapshots for themed views`). From here on these
  files are never regenerated; `-u` is forbidden on this file for the rest of the plan.

### Task 2: Schema, upgrade file, ward selects widened, `themeFor`

**Files:**
- Modify: `db/schema.sql` (wards table), `src/lib/wards.ts` (`WardRow`, `getWardById`,
  `getWardByUnitNumber` if it shares the column list), `src/lib/db.ts` (`Ward`, `getWardByPrefix`),
  `src/serviceRoutes.ts` (`PublicWard`, `publicWard`), `src/lib/volPosts.ts` (`WardInfo`, the
  `loadFull` ward select), `src/lib/volSession.ts` (session ward select), `src/app.ts`
  (`loadPortal`'s second wards query), the token queries that already join `wards`
  (`src/lib/serviceRequests.ts` ~173, `src/lib/volSignup.ts` ~598, the `/unsub/:token` lookup)
- Create: `db/upgrade-2026-12-ward-themes.sql`, `src/lib/theme.ts` (types + `themeFor` + SQL
  fragment; Task 3 adds the validators to the same file)
- Test: `test/schema.test.ts`, `test/theme.test.ts`

**Interfaces:**
- Produces (in `src/lib/theme.ts`):
  - `export type ThemeCols = { theme_accent: string | null; theme_fonts: string | null; theme_band_hash: string | null; theme_band_type: string | null; theme_band_position: string | null; theme_band_fade: number | null; theme_icon_hash: string | null }`
  - `export const THEME_COLS: string` — `'theme_accent, theme_fonts, theme_band_hash, theme_band_type, theme_band_position, theme_band_fade, theme_icon_hash'`
  - `export function themeColsAs(alias: string): string` — same list prefixed `alias.`
  - `export type FontPairId = 'classic' | 'elegant' | 'garamond' | 'modern' | 'friendly'`
  - `export type WardTheme = { wardId: string; accent: string | null; fonts: FontPairId | null; band: { url: string; position: 'top' | 'center' | 'bottom'; fade: number } | null; iconUrl: string | null }`
  - `export function themeFor(w: { id: string } & Partial<ThemeCols>): WardTheme | null` — null when
    every field is blank or invalid (bad stored values are ignored, never thrown); band URL
    `/theme/<id>/band/<hash>`, icon URL `/theme/<id>/icon/<hash>`.
  - Every widened ward shape (`WardRow`, db.ts `Ward`, `PublicWard`, `WardInfo`, session ward)
    gains `ThemeCols` (or `Partial<ThemeCols>` where a shape is built by hand in tests).

- [ ] **Step 1: failing tests.** In `test/schema.test.ts`: the upgrade test, using the
  `test/startHere.test.ts:114-136` probe pattern — build `wards_upgrade_probe_<id>` from the
  `CREATE TABLE wards` in `schema.sql` with every `theme_` line removed, apply each statement of the
  upgrade file with `wards` replaced by the probe name, and assert `PRAGMA table_info` (name, type,
  notnull, dflt) equals the real `wards`; drop the probe. In `test/theme.test.ts`: `themeFor` returns
  null for a row with all theme columns null / empty strings; returns the accent only for
  `{theme_accent:'#1d5c3a'}`; ignores `theme_fonts:'comic'`, `theme_band_position:'left'` (→
  `center`), `theme_band_fade: 95` (→ clamped to 90) and `-5` (→ 0); band URL uses the hash; band is
  null when `theme_band_hash` is set but `theme_band_type` is not one of the three image types.
- [ ] **Step 2:** run them; they fail.
- [ ] **Step 3:** add the nine columns of "Decisions → Columns" to `wards` in `schema.sql` (with a
  comment block like the service-links one) and write `db/upgrade-2026-12-ward-themes.sql` (header
  comment: run once with `--local`/`--remote`, not re-runnable, take a backup first); implement
  `src/lib/theme.ts` types + `themeFor`; widen every ward select listed under Files using
  `THEME_COLS` / `themeColsAs('w')` (same statement, more columns — no new statement).
- [ ] **Step 4:** `npm test && npm run typecheck` — all pass, `accessQueryCount` unchanged, Task 1
  golden files unchanged.
- [ ] **Step 5:** commit.

### Task 3: Validation — colour, contrast, fonts, image sniffing

**Files:**
- Modify: `src/lib/theme.ts`
- Test: `test/theme.test.ts`

**Interfaces:**
- Produces:
  - `export function parseHexColor(input: string): string | null` — trims; accepts `#rgb`, `rgb`,
    `#rrggbb`, `rrggbb` (any case); returns `#rrggbb` lowercase; anything else null.
  - `export function contrastRatio(a: string, b: string): number` — WCAG 2.x relative luminance.
  - `export function accentError(hex: string): string | null` — null when
    `contrastRatio(hex,'#ffffff') >= 4.5`, else the message
    `"That colour is too light to read on white. Pick a darker one (it needs 4.5:1 contrast)."`
  - `export function readableOn(hex: string): '#ffffff' | '#1a1a1a'` — whichever has the higher
    contrast against `hex`.
  - `export const FONT_PAIRS: Record<FontPairId, { label: string; heading: { family: string; file: string; weight: number }; body: { family: string; files: { file: string; weight: number }[] }; fallback: string }>` per "Decisions → Font pairs".
  - `export function sniffImage(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null`
    — PNG `89 50 4E 47 0D 0A 1A 0A`; JPEG `FF D8 FF`; WebP `RIFF????WEBP`. Nothing else (SVG, GIF,
    HTML → null).
  - `export function pngSize(bytes: Uint8Array): { width: number; height: number } | null` — from
    IHDR.
  - `export const BAND_MAX_BYTES = 2 * 1024 * 1024`, `export const ICON_MAX_BYTES = 512 * 1024`.
  - `export type UploadCheck = { ok: true; type: string; bytes: Uint8Array; hash: string } | { ok: false; error: string }`
  - `export async function checkUpload(kind: 'band' | 'icon', file: File): Promise<UploadCheck>` —
    band: sniffed type ∈ {png, jpeg, webp}, declared `file.type` must equal the sniffed type, size ≤
    `BAND_MAX_BYTES`; icon: sniffed and declared `image/png`, ≤ `ICON_MAX_BYTES`, width === height.
    `hash` = first 16 hex of SHA-256. Error messages name the rule in plain words
    (`"The band picture must be a JPEG, PNG or WebP file."`, `"The band picture must be 2 MB or
    smaller."`, `"The icon must be a PNG file."`, `"The icon must be 512 KB or smaller."`, `"The icon
    must be square."`).

- [ ] **Step 1: failing tests** — `parseHexColor`: `'#ABC'→'#aabbcc'`, `'abc'→'#aabbcc'`,
  `' #A1B2C3 '→'#a1b2c3'`, and null for `'#a1b2c3ff'`, `'red'`, `''`, `'#ggg000'`,
  `'"; } body{display:none'`. `contrastRatio('#ffffff','#000000')` ≈ 21 (±0.01);
  `accentError('#1d3557')` null; `accentError('#ffff00')` is the message; `readableOn('#1d3557')` is
  `#ffffff`; `readableOn('#f5f5f5')` is `#1a1a1a`. `sniffImage` on tiny byte fixtures for each type
  and on `<svg …>` text, a GIF header and `<!doctype html>` → null. `checkUpload`: SVG renamed with
  type `image/png` refused; JPEG bytes declared `image/png` refused; band of `BAND_MAX_BYTES + 1`
  refused; icon 2×1 PNG refused; icon 1×1 PNG accepted with a 16-char hex hash. Build the PNG/JPEG/
  WebP fixtures in a small helper in the test (minimal valid headers; no binary files needed).
- [ ] **Step 2:** run, fail. **Step 3:** implement. **Step 4:** run, pass; typecheck. **Step 5:**
  commit.

### Task 4: Self-hosted fonts as static assets

**Files:**
- Create: `public/assets/fonts/*.woff2` (the files named in "Decisions → Font pairs"),
  `public/assets/fonts/LICENSES.md` (each family: licence = SIL OFL 1.1, copyright line, source
  package + version)
- Modify: `wrangler.toml` (`[assets]`), `src/types.ts` (`ASSETS: Fetcher`), `src/app.ts` (font
  route on the app router), `test/deployConfig.test.ts`
- Test: `test/themeFonts.test.ts`

**Interfaces:**
- Produces: `GET /assets/fonts/:file` on the app host only; `FONT_PAIRS` file names (Task 3) must
  each exist on disk.

- [ ] **Step 1: failing tests** — deployConfig: `[assets]` has `directory = "public"`,
  `binding = "ASSETS"`, `run_worker_first = true`. themeFonts: every file named in `FONT_PAIRS`
  exists (import list via a Vite `import.meta.glob('../public/assets/fonts/*.woff2', …)` or check
  the route returns 200); `GET http://localhost/assets/fonts/gelasio-400.woff2` → 200,
  `content-type` `font/woff2`, `cache-control` `public, max-age=31536000, immutable`;
  `GET /assets/fonts/../wrangler.toml` and `/assets/fonts/nope.woff2` → 404; a request with
  `Host: wardforward.com` for the same font path → 404 (landing). LICENSES.md mentions every family
  in `FONT_PAIRS`.
- [ ] **Step 2:** run, fail.
- [ ] **Step 3:** copy the latin woff2 files from the `@fontsource/*` packages (npm), write
  LICENSES.md, add `[assets]`, the binding type and the route (accept only `^[a-z0-9-]+\.woff2$`,
  then `c.env.ASSETS.fetch(new Request(new URL('/assets/fonts/' + file, c.req.url)))`, 404 on
  non-200, set the two headers). Register the route before `appSite.use('*', loadUser())` so it
  costs no D1 read.
- [ ] **Step 4:** run, pass; `npx wrangler dev` starts and serves one font locally (say in the
  report what you saw). **Step 5:** commit.

### Task 5: Theme rendering in `layout()` and the portal shell

**Files:**
- Create: `src/views/theme.ts`
- Modify: `src/views/layout.ts`, `src/views/portal.ts` (shell only)
- Test: `test/themeViews.test.ts`, `test/themeGolden.test.ts` (unchanged, must still pass)

**Interfaces:**
- Consumes: `WardTheme`, `FONT_PAIRS`, `readableOn` (Tasks 2–3).
- Produces:
  - `export function themeHead(theme: WardTheme, shell: 'layout' | 'portal'): string` — one
    `<style id="wf-theme">` (font-face rules only for the chosen pair, `url(/assets/fonts/<file>)`;
    accent overrides for every hard-coded navy `#1d3557` / link blue `#4a6fa5` / gold nav-link use in
    that shell's CSS — `.nav`, `.nav a`, `.brand`, `h1`, `h2`, `a`, `.btn` (text `readableOn`),
    `.badge.super`, the portal's `.master` and section headings, `PUBLIC_SERVICE_CSS` / `qrFooter`
    boxes, `VOL_CSS` accent uses; body and heading `font-family` from the pair; `.wf-band` rules) plus
    `<link rel="icon" type="image/png" href>` and `<link rel="apple-touch-icon" href>` when an icon is
    set. Only parsed values reach it.
  - `export function bandHtml(theme: WardTheme): string` — `''` when no band.
  - `export function accentBarCss(accent: string): string` — `<style id="wf-accent">` for `.nav`,
    `.nav a`, `.brand` only.
  - `layout(o)` gains `theme?: WardTheme | null` and `accent?: string | null`. `theme` → append
    `themeHead(theme,'layout')` **after** `o.head` (so it overrides `VOL_CSS`) and `bandHtml` right
    after the nav div. `accent` (used only when `theme` is absent) → append `accentBarCss` after
    `o.head`. Both absent/null → output identical to before.
  - `renderPortal(data)`: `PortalData` gains `theme?: WardTheme | null`; same insertion (head end,
    band first in `<body>`). `renderPortalPrint` ignores it.

- [ ] **Step 1: failing tests** — for a theme `{accent:'#1d5c3a', fonts:'classic', band:{…,
  position:'bottom', fade:40}, iconUrl}`: `layout({...,theme})` contains `@font-face` with
  `/assets/fonts/gelasio-400.woff2`, `#1d5c3a`, `background-position:center bottom` (or the exact
  string you emit), `rgba(238,242,248,0.4)`, `class="wf-band"`, `rel="icon"`, `rel="apple-touch-icon"`,
  `siteFooter`'s text, and no `http://`/`https://` URL that the theme added (compare URL count with
  and without theme); the theme `<style>` comes after `VOL_CSS` when both are given. A theme with
  only `accent` emits no `@font-face`, no band, no icon link. `layout({..., accent:'#1d5c3a'})`
  contains `id="wf-accent"` and no `@font-face`. `renderPortal({...,theme})` has the band and font
  CSS; `renderPortalPrint` with the same data equals its golden file. Golden file test still passes
  untouched.
- [ ] **Step 2:** fail. **Step 3:** implement. **Step 4:** pass + typecheck. **Step 5:** commit.

### Task 6: Wire the theme into every public page, the accent into every leader page

**Files:**
- Modify: `src/app.ts` (`/p/:prefix`, leader handlers), `src/serviceRoutes.ts`, `src/volRoutes.ts`,
  `src/views/serve.ts`, `src/views/help.ts`, `src/views/volPublic.ts`, `src/views/volMine.ts`,
  `src/views/invite.ts` (unsub pages), and the leader views `pages.ts`, `spaceportal.ts`,
  `service.ts`, `volLeader.ts`, `catalog.ts`, `requests.ts`, `invite.ts`, `startHere.ts`;
  `src/lib/serviceAccess.ts` only if a leader page has no ward row besides the access snapshot
- Test: `test/themeRoutes.test.ts`, `test/accessQueryCount.test.ts` (add public-page guards; existing
  numbers unchanged)

**Interfaces:**
- Consumes: `themeFor`, widened ward rows (Task 2); `layout({theme, accent})`, `PortalData.theme`
  (Task 5).
- Produces: each public render function listed in builder-check 1 takes an optional
  `theme?: WardTheme | null` in its options object and passes it to `layout()`; each leader render
  function takes `accent?: string | null` and passes it to `layout()`.

Which pages, exactly (builder-check 1): `/p/:prefix` (not print); `/serve/:prefix`;
`/help/:prefix`, `/help/:prefix/:slug` GET and POST answers; `/v/:publicId` and its signup POST
answer; `/vol/:prefix/me` and its POST answers; `/vol/cancel|withdraw/:token` GET/POST (ward from
`linkedSignup`'s `getWardById`); `/vol/discord/callback` (session ward); `/help/verify/:token` POST
answer and `/unsub/:token` pages **only** if their existing query already joins `wards` (extend its
select; otherwise default look); `/vol/verify/:token` and `/help/verify/:token` GET stay default
(no ward read). Leader pages: every `/w/:wardId/*` page that already holds a `WardRow` passes
`accent: themeFor(ward)?.accent ?? null`. Landing, `/privacy`, operator pages, error/not-found pages
and portal print: untouched.

- [ ] **Step 1: failing tests** (themeRoutes, via `SELF.fetch` with a `makeWard` ward whose theme
  columns are set by a direct `UPDATE wards SET theme_accent='#1d5c3a', theme_fonts='classic',
  theme_band_hash='0123456789abcdef', theme_band_type='image/jpeg', theme_icon_hash='fedcba9876543210'`):
  each public URL above (build fixtures with `test/volFixtures.ts` / `test/serviceCast.ts` helpers)
  contains `id="wf-theme"`, `/theme/<wardId>/band/0123456789abcdef` and the icon link; the same URLs
  for a second ward with no theme contain none of `wf-theme`, `wf-accent`, `@font-face`, `wf-band`;
  `/w/<wardId>` and `/w/<wardId>/service` for the themed ward contain `id="wf-accent"` and not
  `wf-theme`; `/p/<prefix>/print`, `/privacy`, the landing (Host `wardforward.com`) and a 404 path
  contain none of them. Statement-count guards (new `describe` in accessQueryCount): `/p/<prefix>`,
  `/serve/<prefix>`, `/help/<prefix>`, `/v/<publicId>`, `/vol/<prefix>/me` (signed-in volunteer)
  count the same statements with and without a theme.
- [ ] **Step 2:** fail. **Step 3:** wire it. **Step 4:** `npm test && npm run typecheck` (and
  `npm run test:equiv` if an access file changed); existing accessQueryCount numbers unchanged;
  golden files unchanged. **Step 5:** commit.

### Task 7: Serving theme pictures — `GET /theme/:wardId/:kind/:version`

**Files:**
- Modify: `src/app.ts` (route, registered before `loadUser()`)
- Test: `test/themeFiles.test.ts`

**Interfaces:**
- Consumes: `theme_band_hash`, `theme_band_type`, `theme_icon_hash`; R2 key
  `themes/<wardId>/<kind>-<hash>`.
- Produces: the route. One D1 read: `SELECT status, theme_band_hash, theme_band_type,
  theme_icon_hash FROM wards WHERE id = ?`. 404 unless the ward exists, `status = 'active'`, `kind`
  ∈ {band, icon}, `version` equals the stored hash for that kind and the R2 object exists. 200 body
  = object; headers `Content-Type` = stored type (`image/png` for icons), `X-Content-Type-Options:
  nosniff`, `Cache-Control: public, max-age=31536000, immutable`, `X-Robots-Tag: noindex`. Never
  `Content-Type` from the R2 object's own metadata.

- [ ] **Step 1: failing tests** — put an object in `env.FILES` and set the columns directly: 200 with
  the four headers and the same bytes; wrong version → 404; `kind=logo` → 404; other ward's id with
  this hash → 404; ward set to `status='suspended'` → 404; stored hash with the R2 object missing →
  404; landing host → 404.
- [ ] **Step 2:** fail. **Step 3:** implement. **Step 4:** pass + typecheck. **Step 5:** commit.

### Task 8: The Theme settings page — save, uploads, reset, preview

**Files:**
- Create: `src/views/themeSettings.ts`
- Modify: `src/app.ts` (routes), `src/views/pages.ts` (a "Theme" link in the superadmin settings
  block of `renderWardPage`)
- Test: `test/themeSettings.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces (all superadmin-only via the existing inline `wardRole(...) !== 'superadmin'` → 403
  pattern; signed-out → the usual `requireAuth` redirect):
  - `GET /w/:wardId/theme` → `renderThemeSettings({ user, ward, theme, ok?, err? })` with
    `layout({accent})`: accent text field (+ `<input type="color">` mirror is fine), font pair radio
    list (labels from `FONT_PAIRS`, plus "WardForward's look"), band upload + current picture
    thumbnail + "Remove", position select (top/center/bottom), fade number 0–90 (step 5), icon upload
    + "Remove", help text (band 2400 × 1000 or wider, JPEG/PNG/WebP, 2 MB; icon square PNG, 512 KB),
    Save, Preview (`formaction`/`formtarget=_blank`), and a separate "Reset to WardForward's look"
    form. `enctype="multipart/form-data"`.
  - `POST /w/:wardId/theme` → validate everything first (`parseHexColor`+`accentError`, font id,
    position, fade integer 0–90, `checkUpload` for any non-empty file); on any error redirect
    `/w/:wardId/theme?err=<message>` with nothing written. Otherwise: `FILES.put` new objects
    (`httpMetadata.contentType` = sniffed type), one `UPDATE wards SET … , theme_updated_at =
    datetime('now'), theme_updated_by_user_id = ?, updated_at = datetime('now') WHERE id = ?`, then
    `FILES.delete` the replaced/removed old objects (after the UPDATE succeeds), audit log line
    `ward.theme.update`, redirect `?ok=1`. Blank accent / "WardForward's look" fonts store NULL.
  - `POST /w/:wardId/theme/reset` → all nine theme columns NULL except `theme_updated_at/by` set;
    delete both R2 objects; audit `ward.theme.reset`; redirect `?ok=1`.
  - `POST /w/:wardId/theme/preview` → same validation; on error a plain error page (not a
    redirect); on success the ward's real public portal (`loadPortal` data) rendered with
    `themeFor` of the merged unsaved values; unsaved pictures as `data:<type>;base64,…`; a visible
    "Preview — not saved" banner; writes nothing to D1 or R2.

- [ ] **Step 1: failing tests** (multipart via `FormData` + `File` in `SELF.fetch`, `redirect:
  'manual'`): superadmin saves accent `#1D5C3A` + fonts `classic` + band JPEG fixture + position
  `bottom` + fade 40 → 302 `?ok=1`, ward row has `#1d5c3a` etc., R2 holds
  `themes/<id>/band-<hash>` with content type `image/jpeg`, `/p/<prefix>` shows it; saving a second
  band deletes the first object (and its URL 404s); "Remove" icon deletes it and NULLs the hash;
  each Review Focus 2 upload is refused with its message and the row and R2 are unchanged;
  `#ffff00` refused with the contrast message; `fonts=comic` and fade `95` refused; a plain member
  and another ward's superadmin get 403 on all three POSTs and GET, nothing changes; signed out →
  redirect to sign-in; reset clears columns and both objects; preview returns 200 containing the
  posted accent and (for an unsaved band) a `data:image/jpeg;base64,` URL, and afterwards D1 and R2
  are unchanged; the ward page shows the Theme link to superadmins only; an audit line is logged
  (spy on `console.log`).
- [ ] **Step 2:** fail. **Step 3:** implement. **Step 4:** `npm test && npm run typecheck`; check
  the page by hand with `npm run dev` + `/auth/dev-login` (save, preview, reset) and say what you
  saw. **Step 5:** commit.

### Task 9: Docs and runbook

**Files:**
- Modify: `docs/deploy-runbook-2026-12.md` (new "Later deploys" section), `CLAUDE.md` (status line +
  an Architecture bullet "Per-ward themes"), `SCHEMA.md` (wards theme columns), `IMPLEMENTATION.md`
  §10 (mark the item built & local-verified 2026-12-01), `README`-style notes only where these files
  already describe ward settings.

- [ ] **Step 1:** Runbook "Later deploys" section, in order, each with its exact command:
  1. Backup: `npx wrangler d1 export wardforward-db --remote --output "S:\Data\Backups\WardForward\wardforward-db-<YYYY-MM-DD>.sql"`
  2. Upgrade: `npx wrangler d1 execute wardforward-db --remote --file=./db/upgrade-2026-12-ward-themes.sql` (run once; not re-runnable)
  3. Deploy from main: `npx wrangler deploy` (first deploy with `[assets]`: Wrangler uploads `public/`)
  4. Checks: `https://app.wardforward.com/p/m44` loads unchanged with no theme;
     `https://app.wardforward.com/assets/fonts/gelasio-400.woff2` → 200 `font/woff2`;
     `https://wardforward.com/assets/fonts/gelasio-400.woff2` → 404; Theme page opens for a
     superadmin.
  5. Rollback: `npx wrangler rollback` (the added columns are harmless to the old version).
- [ ] **Step 2:** CLAUDE.md, SCHEMA.md, IMPLEMENTATION.md updates (short, in the files' existing
  style). **Step 3:** `npm test && npm run typecheck`. **Step 4:** commit.
