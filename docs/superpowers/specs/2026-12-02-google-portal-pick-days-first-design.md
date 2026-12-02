# Google-only portal: meals open on Pick days, and Pick days comes first (fix)

Status: APPROVED to build, 2026-12-02 (Sam, relaying Lori: "when we tried to create a Meal
opportunity, the select 1 day was still default instead of multiple days. Didn't we already fix
that? Also, she wishes that 'multiple days' would be the first of the 3 options/buttons").
Coordinator: session `local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Version 2.12.4 (pages only;
GP_VERSION unchanged).

## The bug

2.10 made a **new** opportunity's When start on Pick days (`blankForm`, `how: 'days'`). A meal
opportunity is not new in the form's eyes: Make opportunity creates a zero-date Draft, and the
leader opens that existing post. `toForm` (`google-portal/pages/leader.html`) sets
`how: dates.length > 1 ? 'days' : 'once'`, so a post with **no** dates opens on Once.

## Fix

1. `toForm`: open on Once only when the post has exactly one date; zero dates or several dates
   open on Pick days (`dates.length === 1 ? 'once' : 'days'`). Never guessed into Every week
   (unchanged).
2. The How often segmented control's order becomes **Pick days, Once, Every week** (DOM order, so
   arrow keys and Tab follow). Labels unchanged.
3. LEADER-GUIDE (and so Help, via the build) and SETUP-GUIDE wherever they list the three choices
   in the old order or say what a draft from a request opens on; "If you already run 2.12.3" box:
   paste, deploy, Make hub files (leader.html changes).
4. Tests: a zero-date Draft (from a request, meal and non-meal) opens on Pick days; a one-date post
   opens on Once; a many-date post on Pick days; a new post still on Pick days; the control's
   button order. Busy-buttons scan and Sheets-call guard unchanged. `npm run gp:build`.
