# Google-only portal: hub card in the hub's style, and a Christmas giving card (design)

Status: APPROVED to build, 2026-11-29. Sam approved the mockups in chat the same day ("A, and
the sprout is fine"; Christmas card: "Yes"). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–30. This is decision 31,
version 2.9.

## 1. Why

The hub home page (the ward's own `index.html`, repo m44ward/m44links) is being restyled with a
small outline icon on every link (style A) and no Service Requests section (2.7). The part of that
page the portal makes (`pages/hub-sections.html`, output by **Make hub files** between
`<!-- BEGIN Service Portal sections -->` and `<!-- END Service Portal sections -->`) is still in
the portal's Hymnal style (hairline rows, a › arrow, `gp-hub-*` classes), so it no longer matches.

Sam: "I just realized what we could have DURING THE CHRISTMAS SEASON ONLY: an invitation to give
at Christmas. So, we expose just that link, and we make the particular icon and link kind of
festive (more color, etc.) The other link can still say, "Ways to serve in Mapleton 44th Ward").
After Christmas is over, we should do it just the way you said (a single link at the top,
centered)".

## 2. The approved look

Mockups: `drafts/hub-icons/` (`a-outline.html` out of season, `a-christmas.html` in season;
artifact https://claude.ai/artifact/LRuCvSk2MZSpyXWcmPVcXu version 2). The whole style-A hub page
is committed to the hub branch `service-portal-pages` (7d487e2); its portal part between the
markers is a placeholder that Make hub files replaces.

- **Out of season:** one heading, SERVICE OPPORTUNITIES, over one centred card in the hub's own
  card markup (`.column` / `.card` / `.main-link` / `.qr-btn`, as on the hub page), with the
  hand-holding-a-heart outline icon in place of the ›, the title "Ways to serve in <ward name>",
  the short-link line (Settings `serve_short_link`) and Show QR Code (`openQR`). Blank or unsafe
  short link: no QR button and no short-link line, as today (2.5.1).
- **In season:** the same heading over two cards, side by side on a computer and stacked on a
  phone: the Ways to serve card, and **Offer to give at Christmas** in the mockup's festive
  treatment (warm cream-to-blush card, deep red title, small evergreen "Christmas season" line,
  red gift icon with green ribbon, small holly sprig on the top edge; no Santa, no crosses). It
  links to the Christmas giving offers form (row `christmas-giving`) and has its own Show QR Code
  and link line.
- **Width:** the heading and gold rule line up with the Ward Links / Interviews columns below
  (the mockup's in-season heading ran wider; fix that).
- Styles the snippet needs live inside the snippet (scoped, so they don't change the rest of the
  hub page); icons are inline SVG matching the hub page's set.

## 3. When the Christmas card shows

- Settings gets two keys with field notes: `christmas_card_from` (default `11-15`) and
  `christmas_card_to` (default `12-25`), month-day, inclusive. Bad values: Check health warns and
  the defaults are used.
- Make hub files writes the giving form's link (the short forms.gle link when Google gives one,
  as on the Forms tab) and the two dates into the snippet. The page decides by the viewer's own
  date in a tiny inline script; the window may cross New Year (e.g. 12-01 to 01-06). Without
  script, the card stays hidden.
- No card at all (out of season layout always) when the giving row is Archived or has no form,
  or both dates are blank. The giving row's **On Serve page** tick still controls only the card on
  the Service Opportunities page (decision 17), not the hub.
- Because the form link is written into the hub file, a remade giving form needs Make hub files
  again; Check health's hub line says so when the file's link no longer matches (or the
  SETUP-GUIDE says so, if that check isn't practical).

## 4. Not changing

The Service Opportunities page, the giving form, the Forms tab, every other page.

## 5. Docs and tests

- SETUP-GUIDE: the new snippet, the two Settings keys, re-run Make hub files after remaking the
  giving form; the 2.9 upgrade box.
- Node tests: snippet in season / out of season / New Year window / archived giving row / blank
  short link / unsafe short link / no script fallback (markup contains the card hidden).
- The build lists the test-plan rows to add (DRAFT-9) and Sam's steps after the merge.
