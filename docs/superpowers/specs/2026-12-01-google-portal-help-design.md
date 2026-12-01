# Google-only portal: Help inside the leader page (design)

Status: APPROVED to build, 2026-12-01 (Sam: "Yes, build Help that way"). Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on decisions 1–39. This is decision 40,
version 2.12. **Build after 2.11.1 (banner + breadcrumb) is merged**: same page.

## Why

Sam, on the Settings manual: "Any chance we could include it in the app somewhere?" and then: "I
was hoping you could create an actual 'Help' within the app, not just a download of a PDF
(although the PDF is also nice)." The guides go in the Service Portal's Drive folder as PDFs,
shared with leaders ("Yes, the guides should be in the Service Portal's Drive folder, shared with
leaders").

## Change

- **Help screen on the leader page**, opened by a Help (?) button in the page header (on every
  signed-in tab; on the sign-in screen too, showing only the sign-in part). Full-screen like the
  Meadow form sheet, with a close button, Escape closes, focus returns to the button.
- **Content comes from the guides at build time:** `npm run gp:build` turns
  `google-portal/LEADER-GUIDE.md` and `google-portal/SETTINGS-MANUAL.md` into safe HTML
  (headings, paragraphs, lists, tables, code, links; no raw HTML passes through) inlined into
  `leader.html`, so Help never drifts from the guides. `gp:build:check` fails when it is stale.
- **Who sees what:** every leader sees the Leader Guide. The Settings manual's sections show only
  when the boot answer says Bishopric (the people who edit the Sheet). Nothing in either guide is
  secret (they ship in the page for everyone); the split is only to keep Help short for most
  leaders.
- **Finding things:** a search box at the top filters sections as you type (title and text, case
  and accent insensitive), with "No help matches …" when nothing does. Sections are collapsible
  (`<details>`-like, real buttons with `aria-expanded`); a table of contents at the top jumps to
  each guide's sections.
- **Context links:** small "?" links next to the trickiest controls open Help at the right
  section: the Show on Serve switch, the Discord line / Copy buttons (2.11), Approvers /
  pre-approve list on the Volunteers tab, the Forms tab, and Progress. Each link names its section
  by a stable anchor id taken from the guide heading (a test fails if an anchor is missing).
- **PDF copies:** two Settings rows, `leader_guide_url` and `settings_manual_url` (plain text,
  https; blank = no link; FIELD_NOTES), show "Print or download: Leader Guide (PDF)" and, for the
  bishopric, "Settings manual (PDF)" at the bottom of Help. Sam saves the PDFs in the Service
  Portal Drive folder shared with leaders.
- Mobile first (phone width, 16px gutters, no horizontal scroll; wide tables scroll inside their
  own box), Hymnal styling, reduced motion respected, not printed with the page (Help has its own
  print style if printed).
- GP_VERSION `phase-2.12` (the two Settings rows); SETUP-GUIDE "If you already run 2.11.1" box:
  paste, deploy, Set up or the upgrade, save the two PDFs to Drive and paste their links, Make hub
  files (leader.html changes).

## Tests

- Build output: both guides converted, no raw HTML/script from the Markdown, stale build fails
  the check; every context-link anchor exists.
- Page: Help opens/closes with keyboard and focus return; search filters and shows "No help
  matches"; non-bishopric leaders don't see the Settings manual sections; PDF links appear only
  when set; no horizontal scroll at 375px.
- The busy-buttons scan and the Sheets-call guard are unchanged (Help makes no server calls).
