# Google-only portal: a banner at the top of the leader page (design)

Status: APPROVED to build, 2026-12-01 (Sam, in chat). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–38. This is decision 39,
version 2.11.1. **Build after 2.11 (Discord) is merged**: both touch `leader.html` and
`00-config.js`.

## Why

Sam: "I think we should brand the Leaders' page (https://m44ward.github.io/m44links/leader.html) as
well. Can I provide an image for you to include at the top?" Asked banner or logo: "Yes a wide
banner".

## Also in 2.11.1: a way back to the hub's home page

Sam: "I just noticed that once the user on the link hub gets to Service Opportunities, they can't
get back to the home page. Shall we build a breadcrumb?"

- When Settings `hub_url` is set, the hub pages the portal makes (serve, post, me, confirm,
  leader) show a small breadcrumb at the top, above the page title: "<ward name> links ›
  Service Opportunities" on serve; "<ward name> links › Service Opportunities › <opportunity
  title>" on post (each earlier part a link: the first to `hub_url`, the second to the serve
  page); "<ward name> links › My sign-ups" on me; "<ward name> links › Leaders" on leader;
  confirm shows only the first part. On a phone it stays one line (the last part shortens with
  an ellipsis). `hub_url` blank: no breadcrumb.
- The exec pages (script.google.com) show the same breadcrumb (links are absolute). Not printed.
  A real `<nav aria-label="Breadcrumb">` with `aria-current="page"` on the last part.

## Change

- New Settings row **`leader_banner_url`** (plain text; added by the upgrade with a FIELD_NOTE):
  the address of a wide picture, 4:1 like the Categories pictures (2400 × 600 or 1600 × 400;
  words may sit anywhere, nothing is cropped). Checked like `theme_background_url`
  (`isThemeImageUrl_`); a bad value is ignored and named by Check health.
- When set, `leader.html` shows it at the top of the page, full width of the content column,
  above the page's own header, on the signed-in screens and the sign-in screen. Its height comes
  from the picture (`aspect-ratio: 4 / 1`, `width: 100%`, `object-fit: cover`, rounded like the
  category pictures); `alt` is "<ward name> leaders" (the picture's words are decoration for
  sighted readers; the page title stays the heading). Not printed. Blank: the page is
  byte-identical to today.
- Only the leader page; the hub copy of `leader.html` and the exec page both get it (it is drawn
  at render time like the theme, `themeOf_` / `renderPage_`, so Make hub files carries it).
- GP_VERSION `phase-2.11.1`; SETTINGS-MANUAL and SETUP-GUIDE ("If you already run 2.11" box:
  paste, deploy, Set up or the upgrade, put the picture in the hub's `pictures/` folder, paste its
  address into `leader_banner_url`, Make hub files).
- Tests: blank → unchanged output; set → one `<img>` at the top with the address escaped; bad
  URL ignored and reported; print hides it.
