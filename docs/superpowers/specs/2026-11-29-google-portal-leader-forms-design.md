# Google-only portal: forms through leaders, no public Help page (design)

Status: APPROVED to build, 2026-11-29. Sam and Sam's wife decided it on a recorded call the same day;
Sam answered the follow-up questions in chat. Coordinator: session
`local_a8b6bffb-9340-4139-aeaa-52d78581c2e0`. Builds on
`2026-11-24-google-only-alternative-design.md` (decisions 1–27) and
`2026-11-28-google-portal-meals-design.md` (decision 28). This is decision 29, version 2.7.

## 1. Why

The public Request Help page changes how the ward works. Members are meant to go to their
ministering brothers or sisters, or their organization leader (to the Executive Secretary to see
the bishop). The leader talks it through, decides whether there is a real need, and only then
sends a form or makes an opportunity. A public page that anyone can fill in floods presidents and
the bishop with requests they must approve or turn down without that conversation.

Sam: "We want the Elders Quorum president to have this link to send them. In fact, we would like
to have a page for all the leaders to see that has all of these links for forms that need to be
filled out, but not expose them to the public, not expose them to the ward."

The Service Opportunities page stays exactly as it is: only opportunities a leader made show
there.

## 2. Remove the public Request Help page

- The Help page goes away completely: `pages/help.html`, the `help` GET action (web app and
  `gp.js`), its cache, `TITLES.help`, and the Settings key `help_short_link` (its default row and
  field note; an existing row in a live sheet is left alone and ignored, and Check health must
  not complain about it).
- `hub-sections.html` loses its "Service Requests" card; only Service Opportunities stays.
- `serve.html` loses its "Request help or service" button.
- Make hub files no longer outputs `help.html`.
- No replacement page or message: nobody has used the link yet (Sam). An old `?page=help` or
  `api=help` gets the ordinary not-found answer.
- The Categories column **On Help page** is retired: it no longer does anything. Set up does not
  delete the column from an existing sheet; its field note says "Not used since 2.7; leave
  blank." Decision 16 (private forms) is superseded: every request form is now shared only by
  leaders.
- The hub branch's `help.html` (repo m44ward/m44links, branch `service-portal-pages`) is deleted
  by the coordinator after the merge, not by the build.

Sam's wife asked to keep the hub home's own links (interview with the bishop and the rest) as they are.
Nothing here touches them.

## 3. A Forms tab on the leader page

- A new tab on the leader page, **Forms**, seen by **every leader** (anyone with a working leader
  link: bishopric, ward council, org editors and coordinators alike; Sam: "Yes, everyone sees
  them").
- It lists every Request row that is not Archived and has a form, in Categories row order,
  including the Christmas giving offers form. Each item shows:
  - the category's icon and name;
  - **Copy link**: copies the form's public link (the short forms.gle link when Google gives one,
    else the published link);
  - **QR code**: shows the code large, with **Download** (a PNG the leader can put in the
    bulletin) and **Print**. The code is drawn in the page; the link is never sent to an outside
    QR service.
  - a one-line hint under the list: "Send a form only after you've talked with the member. Their
    answers come to you and the people this kind notifies."
- The list comes from a new leader API action (read-only, any valid leader). A form whose link
  can't be read shows its name with "Form not ready: run Set up" instead of failing the tab.
- Set up's existing alert that lists private form links (`privateFormLines_`) now lists every
  form's link the same way, with no "on the Help page" wording.
- The Christmas giving card on the Service Opportunities page (decision 17, **On Serve page** on
  the giving row) stays as it is; Sam can untick it if the bulletin is enough.

## 4. Two meal forms instead of one

Sam: "Maybe this should just be two different forms ... customized to a baby with the baby thing
at the top ... and the same thing for the other one."

- The one `meal-request` Request row with a branching form (decision 28 §2) becomes **two Request
  rows**, each with its own plain form, no branching and no prefilled first question:
  - `meal-baby-request`: **Meals for New Moms & Dads**. Opportunity category `meals-new-moms`.
  - `meal-hardship-request`: **Meals for Members in Hardship**. Opportunity category
    `meals-hardship`.
  - Both: Owning organizations Relief Society, Notify Coordinators, Kind Request.
- **The baby form** keeps decision 28's baby wording and questions (congratulations opening; mom
  and dad; address; due date, induction date, boy/girl/surprise; when to start; how often;
  drop-off window; Regular/Quiet drop-off; coordinate with Mom/Dad/Other; adults and kids;
  allergies; favourites; note; the P.S. closing line about sharing a photo).
- **The hardship form** opens with: "We're so sorry you're going through a hard time. Fill this in
  and the Relief Society will be in touch." It asks: your name, phone, email; an optional second
  adult (name, phone, email); address; when to start; how often; drop-off window; Regular/Quiet
  drop-off; coordinate with (You / Second adult / Other, Other asking name and phone); adults and
  kids; allergies; favourites; note. Nothing about a baby, and no P.S.
- Each kind's request sheet has only its own columns. The baby sheet keeps the hand-filled
  Baby's name, Gender, Birth date, Photo link and **Shared with RS** columns; the hardship sheet
  has none of those.
- **Make opportunity** works as in decision 28 §4 for both, each into its own opportunity
  category: public meal fields, private address and phones, title "Meals for the ___ family", no
  dates, hidden from the Serve page until shown, Progress checklist, Family emails from the
  coordinate-with choices. For hardship, "coordinate with" maps You / Second adult the way Mom /
  Dad map for the baby form.
- **Header pictures:** Sam uploads each form's header image by hand in Google Forms after Set up
  makes the forms. So nothing the script does after a form exists may replace, rebuild or
  re-theme it (no new copy, no theme change, no deleting its items). If a later upgrade must add a
  question, it adds to the existing form. The build confirms this holds today and adds a test.
- **Upgrade of an existing install** (Sam's test sheet has `meal-request` with its form and some
  test answers): the upgrade adds the two new rows once (keyed by Id, like `seedMeals_`), and ticks
  **Archived** on `meal-request` so its tiles and form stop being offered; its folder, sheet and
  history stay and the 30-day purge still applies. A fresh install seeds only the two new rows.
- Decision 28's Help-page tiles and prefill links are gone with the Help page.

## 5. Not changing

- How requests are stored, notified, turned into opportunities and purged.
- The Service Opportunities page, post pages, sign-ups, approvals, reminders, meals sign-up
  notices.
- Moving help, Christmas help and Christmas giving forms (now shared from the Forms tab).
- Sam archives **Other help** and his hand-added **Lend a hand** row himself (Archived tick); no
  code change. The seeded `other` row stays in the defaults for other wards.

## 6. Docs and tests

- SETUP-GUIDE: drop the Help page and `help_short_link` steps; explain the Forms tab and adding
  header pictures by hand; the 2.7 upgrade section.
- LEADER-GUIDE: the Forms tab (copy, QR, download for the bulletin; send only after talking with
  the member).
- The build reports which test-plan rows (`drafts\Service-Portal-Test-Plan-DRAFT-6.docx`) change,
  so the coordinator can make DRAFT-7.
