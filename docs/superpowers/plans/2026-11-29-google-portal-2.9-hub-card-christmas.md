# Google-only portal 2.9: hub card in the hub's style, and a Christmas giving card (decision 31)

> Orchestrator flow: one implementer ("Plan 2.9: hub card and Christmas card"), one reviewer.
> Branch `claude/google-portal-2.9`, cut from origin/main AFTER 2.8.2 merges (the coordinator says
> which commit).
> Spec: docs/superpowers/specs/2026-11-29-google-portal-hub-card-christmas-design.md.
> Mockups (read-only): F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\hub-icons\
> (a-outline.html, a-christmas.html, final-index.html give the hub markup, classes and icons; the PNGs
> show the look).
> Rules:
> - No real names or emails anywhere. Example ward names only: never the M44 ward name, even though
>   the spec quotes it. Addresses are example.test / example.com.
> - Additive sheet changes only; bump GP_VERSION; add FIELD_NOTES for the new Settings keys.
> - dist/ is generated and committed.
> - Don't touch the hub repo. Don't automate Word. No merge.

Sam (verbatim): "A, and the sprout is fine"; Christmas card: "Yes".

## Tasks
1. **Restyle `pages/hub-sections.html` (out of season).**
   - One SERVICE OPPORTUNITIES heading over one centred card in the hub's own markup
     (`.column` / `.card` / `.main-link` / `.qr-btn`, as in final-index.html).
   - The hand-holding-a-heart outline SVG icon; the title "Ways to serve in <ward name>"; the short
     link line (Settings `serve_short_link`); Show QR Code (`openQR`, the hub's own function).
   - Blank or unsafe short link: no QR button and no link line (the 2.5.1 rule).
   - Keep the BEGIN/END markers.
   - Snippet styles are scoped inside the snippet, so the rest of the hub doesn't change. Icons are
     inline SVG matching the hub set.
   - The heading and gold rule are as wide as the Ward Links / Interviews columns. Fix the mockup's
     too-wide in-season heading.
2. **In season.**
   - A second card, **Offer to give at Christmas**, in the mockup's festive treatment: warm
     cream-to-blush card, deep red title, small evergreen "Christmas season" line, red gift icon
     with green ribbon, small holly sprig on the top edge. No Santa, no crosses.
   - It links to the `christmas-giving` form (the short forms.gle link when Google gives one, via
     2.7's `formPublicUrl_`), with its own Show QR Code and link line.
   - Layout: side by side on a computer, stacked on a phone.
3. **When it shows.**
   - New Settings `christmas_card_from` (default `11-15`) and `christmas_card_to` (default `12-25`):
     month-day, inclusive, with FIELD_NOTES.
   - Bad values: Check health warns and the defaults are used.
   - Make hub files writes the link and the two dates into the snippet. A tiny inline script decides
     by the viewer's own date; the window may cross New Year (e.g. 12-01 to 01-06). Without script,
     the card stays hidden: it is in the markup but hidden.
   - No card at all when the giving row is Archived, has no form, or both dates are blank.
   - On Serve page still controls only the Service Opportunities page card (decision 17).
4. **Stale link.**
   - If practical, Check health's hub line warns when the written hub file's giving link no longer
     matches the current form link (for example, by storing the written link in Script Properties
     at Make hub files and comparing).
   - Otherwise the SETUP-GUIDE says to re-run Make hub files after remaking the giving form. Say
     which you chose.
5. **Docs.**
   - SETUP-GUIDE: the new snippet, the two Settings keys, re-running Make hub files after remaking
     the giving form, a 2.9 upgrade box.
   - README; the CLAUDE.md google-portal paragraph; decision 31 in
     2026-11-24-google-only-alternative-design.md §12.
6. **Test plan.**
   - List the DRAFT-9 rows to add or change, with exact wording.
   - Read the latest draft in F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\ as text only (python
     zipfile); never write it.
   - Also give Sam's steps after the merge.

## Tests (Node)
- Snippet out of season.
- In season (both cards, festive classes, the giving link, its QR).
- A New Year window.
- The edges of a same-year window (inclusive).
- Archived giving row / no form / both dates blank → no card markup.
- Blank and unsafe short links.
- The no-script fallback: the card is in the markup but hidden.
- Bad Settings dates → defaults plus a Check health line.
- Run the inline script in a fake DOM with fixed dates.
- Scoped CSS: no global selectors that would restyle the hub.
- Escaping of the ward name and links.
- The stale-link health check (if built).
- FIELD_NOTES complete; the GP_VERSION upgrade adds the two rows; web-exposure green.

## Verification
`npm run gp:build`, `node google-portal/build.mjs --check`, `npm test && npm run typecheck`.
