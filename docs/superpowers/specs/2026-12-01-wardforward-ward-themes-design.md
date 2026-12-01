# WardForward: per-ward themes (design)

Status: APPROVED to build, 2026-12-01 (Sam: "Why not give WardForward per-ward themes? Let's do
it"). Coordinator: session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. WardForward is **in
production** since 2026-12-01, so this ships with a database upgrade file and runbook steps.

## Why

Sam noticed WardForward's volunteer page (`/vol/m44/me`) has WardForward's own navy look, while
M44's Service Portal pages wear the ward's theme (band picture, fonts, colours). Each ward should be
able to make its public WardForward pages look like its own.

## Decisions (coordinator's, from the Service Portal's theme work; Sam may change any)

1. **Which pages:** the ward's **public** pages get the full theme: the public portal `/p/<prefix>`
   (not its print page), `/serve/<prefix>`, `/help/<prefix>[/<slug>]`, the public post page
   `/v/<publicId>`, and the volunteer pages `/vol/<prefix>/*` and `/vol/*` pages tied to that
   ward. The ward's **leader** pages (`/w/<wardId>/*`) keep WardForward's look, with the ward's
   accent colour on the top bar only, so the app stays recognisable. The landing, `/privacy`,
   operator and error pages never change.
2. **Settings** (ward superadmins only), on a new **Theme** page linked from the ward page:
   - **Band picture:** an upload (JPEG/PNG/WebP, at most 2 MB), stored in R2 and served from the
     app's own domain; shown as the band across the top of public pages, like the Service
     Portal's. Recommended size in the help text: 2400 × 1000 or wider; position **top / center /
     bottom** and **fade** 0–90% (a pale veil so text stays readable).
   - **Accent colour:** a hex colour, used for buttons, links and headings. Rejected (with a
     message) unless it reaches 4.5:1 contrast against white (and the button text colour is chosen
     for contrast automatically).
   - **Fonts:** one of a short list of heading / body pairs (e.g. 4–6, including a Georgia-like
     serif pair close to M44's), **self-hosted** woff2 files in the Worker's static assets, so no
     page loads anything from Google or any other site (keeps the zero-external-requests rule and
     needs no privacy-page change).
   - **Icon:** optional square upload (PNG, at most 512 KB) for the browser tab and phone home
     screen on the ward's public pages.
   - A **preview** of the public portal with the unsaved choices, and **Reset to WardForward's
     look**. Blank everything = today's look, byte-identical.
3. **Safety:** uploads are checked by content type and magic bytes, stored under a ward-scoped R2
   key, served with `Content-Type` from the check, `X-Content-Type-Options: nosniff` and a long
   cache with a version in the URL; never SVG. Colours are parsed, never pasted into CSS raw.
   Every change is in the audit trail like other ward settings. A suspended ward's theme is not
   served.
4. **Data:** new nullable columns on `wards` (or one `ward_themes` row per ward; the build
   chooses and says why), added to `db/schema.sql` for fresh databases **and** a new
   `db/upgrade-2026-12-ward-themes.sql` for production (additive `ALTER TABLE` / `CREATE TABLE`
   only, safe to run once; a test applies it to a database made from the previous schema).

## Production (Sam's words: "you can do the rest"; the coordinator runs these after merge)

Runbook addition in `docs/deploy-runbook-2026-12.md` (a short "Later deploys" section): export a
backup to `S:\Data\Backups\WardForward\wardforward-db-<date>.sql`, run the upgrade file with
`--remote`, then `npx wrangler deploy`, then check `/p/m44` still loads with no theme set.

## Tests

- No theme: every public page byte-identical to today.
- With a theme: band, accent, fonts and icon appear on each public page; leader pages get only the
  accent bar; landing/privacy/operator/error pages unchanged.
- Uploads: wrong type, too big, SVG, fake magic bytes all refused; only ward superadmins can set;
  another ward can't read or change it.
- Contrast rule; colour parsing; reset; preview shows unsaved choices without saving.
- The upgrade file applies cleanly to the old schema; `accessQueryCount` budgets don't grow
  (load the theme with the ward row, not as an extra query per page if avoidable).
- `npm test && npm run typecheck`.
