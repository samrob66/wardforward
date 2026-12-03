# Service Portal settings manual

For the Executive Secretary and the bishopric. This manual covers every setting you type, every
column a leader fills in, the Script Properties you set by hand, and the **Service Portal** menu.
It has one entry for each, saying what it does and how to fill it in. The cell notes in the Service Sheet (hover a
key or a header) are the short version; this is the long one. For first-time setup, follow the
SETUP-GUIDE; for the leader page, the LEADER-GUIDE.

The examples use an invented ward, **Riverbend 1st Ward (example)**, prefix **rb1**, and invented
addresses ending in `example.test`. Use your own ward's details.

## How to read this manual

**Lists.** Wherever a cell takes several things (email addresses, organizations, audiences), separate
them with commas: `sister.example@example.test, brother.example@example.test`. Spaces around the
commas don't matter, and neither do capital letters in an email address.

**Blank.** Every entry says what an empty cell means. For the number settings, a blank cell or
anything that isn't a number uses the default.

**When a change takes effect.** Most changes work the next time someone opens a page or the next
time a job runs. A few need one more step:

| What you changed | What else to do |
|---|---|
| Most Settings rows, and the Leaders and Categories tabs | Nothing: the next page visit, email or job uses it. (2.10: the portal keeps a copy of these tabs for up to 2 minutes; the change triggers that **Install triggers** makes forget it as soon as you edit, so with them it is at once.) |
| Who may **open** files: the Leaders tab, or Categories **Owning organizations**, **Coordinators**, **Confidential** | Run **Service Portal > Sync sharing**. |
| Settings **organizations** | Run **Set up** (it refreshes the Organization dropdown on the Leaders tab). |
| A new request kind (a new **Request** row in Categories) | Run **Set up** (it makes the form, folder and sheet), then **Install triggers** (so the form files its answers), then **Sync sharing**. |
| Anything that is written into the hub's page files: **ward_name**, **contact_email**, **web_app_url**, **preview_image_url**, **serve_short_link**, the **theme_** rows, the Christmas card dates, or the giving form | Run **Make hub files** and give the hub owner the new files. The script's own pages (`…/exec?page=…`) change at once. |

**The timed jobs.** Three jobs run on their own once **Install triggers** has run (it also makes,
from 2.10, a change trigger on the Service Sheet and on the System Sheet, so a hand edit shows on
the pages at once, and a **Make opportunity** trigger on each request sheet whose kind has an
**Opportunity category**, so ticking it makes the draft within seconds):

- **every 10 minutes** (`gpTenMinute`): sends email waiting in the Outbox, sends the leader links you ticked, recounts every role, and rewrites the **Needs help soon** tab;
- **every hour** (`gpHourly`): ends waiting sign-ups whose date has passed, sends the day-before reminders, the 48-hour *Urgent: waiting for approval* emails and the *Still short* warnings, marks finished opportunities Past, and makes Drafts from request rows with **Make opportunity** ticked that the Make opportunity trigger missed;
- **every night at 2 am** ward time (`gpDaily`): stamps **Closed on** in the request sheets, removes requests closed 30 days ago, starts each month's new request sheet (on the 1st), clears old links and log lines, and emails *needs attention* if any Check health line is a PROBLEM.

**Email allowance.** The shared Google account may send about 100 emails a day. When it runs short,
email waits in the System Sheet's **Outbox** and goes out within 10 minutes once Google allows more
(at the latest, the next day). Nothing is lost.

**Test mode.** While Settings **test_mail_only** has addresses in it, only those addresses get email;
everyone else's email goes to the first address, marked *[TEST for …]*. Everything else
(who would be told, approvals, limits) works as for real. See **test_mail_only** below.

---

## 1. Settings tab

Type only in the **Value** column. Never change a **Key** (the script finds each setting by its key).
Leave **Help** alone: Set up rewrites it. The rows are listed here in the order a new sheet has them;
a sheet set up on an older version has the newer rows at the bottom (Set up and the upgrade add them).

### ward_name

The ward's name as members know it, e.g. `Riverbend 1st Ward (example)`.

**Where it shows.** The title of every portal page, the sender name of every email
(*Riverbend 1st Ward (example) Service*), the subject of the leader-link and *needs attention*
emails, the *Ways to serve in …* heading on the hub, and the name of the System Sheet when Set up
first makes it.

**Required.** Set up stops and asks for it, and Check health says *Settings: fill in ward_name*.

**After a change:** run **Make hub files** and give the hub owner the new files (the name is
written into them). Emails and the script's own pages use the new name at once. The System
Sheet keeps the name it was made with; that's fine.

### ward_prefix

A short label for your ward, e.g. `rb1`, used when you name the ward's zippa.run short links
(`rb1Serve`, `rb1Give`).

**What the script does with it:** nothing. No page, email or job reads it. It is a note to
yourself (and the next Executive Secretary) about which prefix the ward's short links use. The
short links themselves go in **serve_short_link** and are made by hand on app.zippa.run.

**Blank:** fine.

### time_zone

The ward's time zone, as a name Google knows, e.g. `America/Denver` or `America/Phoenix`.

**What it decides.** Every date and time the portal reads or writes is in this zone: when a
role starts, when reminders go out (**reminder_hour**), "today" for lapses, Past posts and Needs
help soon, the **Closed on** dates, and the 2 am nightly job.

**Required.** Set up stops without it, and stops if Google doesn't know the name ("not a time zone
Google knows"; use the `Area/City` form, not `MST` or `GMT-7`).

**It must match two other places**, or Check health shows a PROBLEM *Time zone* line:
1. the script's own time zone: **Extensions > Apps Script > Project Settings (gear) > Time zone**;
2. the Service Sheet's: **File > Settings > Time zone**.

**Common mistake:** changing only this cell. Change all three together, then run Check health.

### contact_email

The address members may write to, e.g. `help@riverbend.example.test`. Usually a bishopric or
Executive Secretary address that is watched.

**Where it shows.** The *Contact:* line at the foot of every page and every email, the
**Reply-To** of every email (a member who clicks Reply writes to this address, not to the shared
account), the error messages on the public pages (*…please try again later or contact …*), the
*Please contact … to sign up* email a declined volunteer gets, and the *Contact:* line in a new
request form's description.

**Required.** Set up stops without it, and Check health asks for it.

**After a change:** run **Make hub files** (it is written into the page files). Forms already
made keep the old *Contact:* line in their description: since 2.9.1 the script never changes a
form after making it, so edit each form's description yourself in Google Forms.

### hub_url

The address of the hub folder: the folder on the ward's hub site that holds `index.html` and the
portal's page files, e.g. `https://example.github.io/rb1links/`. A slash at the end is optional.

**What it decides.** Where the links in emails point. Set: links open the hub's pages
(`…/rb1links/confirm.html#…`, `…/me.html#…`, `…/leader.html#…`). Blank: links open the script's
own pages (`<web_app_url>?page=confirm`, …), which work the same but carry Google's banner *This
application was created by a Google Apps Script user*.

**Check health** fetches `<hub_url>/serve.html` and says PROBLEM *Hub serve.html not reachable*
if it can't (the hub owner hasn't uploaded the pages yet, or the address is wrong).

**When to empty it on purpose:** while the hub still has older page files after an update (the
SETUP-GUIDE says when). Emails then use the script's own pages, which are always current. Put it
back once the hub owner has uploaded the new files.

**The breadcrumb (from 2.11.1).** When set, every page the portal makes for the hub (Service
Opportunities, an opportunity, My sign-ups, Your Sign-up and the leader page) shows a small line
at the top, e.g. *Riverbend 1st Ward links › Service Opportunities*, whose first part goes back to
the hub's home page. It needs a plain `https://` address (letters, digits, dots, dashes and
slashes); anything else shows no breadcrumb, and Check health says PROBLEM *hub_url must be a full
https address …*.

**Common mistake:** pasting the address of a page (`…/index.html` or `…/serve.html`) instead of
the folder.

### web_app_url

The address of the deployed web app, from **Deploy** in the Apps Script editor. It ends in
`/exec`, e.g. `https://script.google.com/macros/s/EXAMPLE/exec`.

**What it decides.** Every page (hub copy or script copy) talks to the script through this
address, and emails use it when **hub_url** is blank.

**Required once you have deployed.** **Make hub files** refuses to run without it, and Check
health asks for it. Check health also visits `<web_app_url>?api=ping`: PROBLEM *Web app does not
answer* means the address is wrong or the deployment isn't *Execute as: Me*, *Who has access:
Anyone*; PROBLEM *The web app is an older version* means you pasted a new script but didn't make
a **New version** of the deployment.

**Common mistakes:** pasting a form link (`docs.google.com/forms/…`) or the editor's address
(`…/edit`); making a *New deployment* when you update (that gives a new address and breaks every
link). Always **Manage deployments > pencil > New version**.

**After a change:** run **Make hub files** and give the hub owner the new files.

### signin_url

Optional. The web app address of the separate **sign-in project** (SETUP-GUIDE section 12), e.g.
`https://script.google.com/macros/s/EXAMPLESIGNIN/exec`. Not the Service Sheet's own web app
address.

**Set:** the leader page shows **Sign in with Google**, and every leader-link email adds *Or sign in
with Google any time: <address>*. The emailed links keep working as the backup.

**Blank:** no Google sign-in; leaders use their emailed links.

**Also needed:** the sign-in project's three Script Properties (section 7 below), with the same
**SIGNIN_SECRET** as the Service Sheet's script. Check health says PROBLEM *signin_url is not a
sign-in project address* when the value doesn't look like `https://script.google.com/macros/s/…/exec`
(the button then stays hidden), and PROBLEM *signin_url is set but this script has no sign-in
secret* when the secret is missing (run **Show sign-in secret**, which makes one).

**When it takes effect:** at once; no Make hub files needed.

**To turn Google sign-in off:** empty this cell.

### preview_image_url

Optional. A picture shown when someone shares a portal page's link in a text message or chat
(the "link preview"), e.g. `https://example.github.io/rb1links/preview.png`. Use a full `https://`
address of an image file.

**Blank:** no preview picture.

**After a change:** run **Make hub files** and give the hub owner the new files. The script does
not check this address, so open it in a browser first to be sure it shows the picture.

### serve_short_link

The ward's short link to the Service Opportunities page, made by hand on app.zippa.run, e.g.
`https://zippa.run/rb1Serve` (pointing at `<hub_url>serve.html`).

**Where it shows.** On the hub's *Ways to serve* card: the small short-link line under it and the
**Show QR Code** button (the QR code is of this short link). The card's main link always opens
`serve.html` itself.

**Blank:** the card has no short-link line and no Show QR Code button; everything else works.
A value with characters a short link can't have is treated as blank.

**After a change:** run **Make hub files** and give the hub owner the new `hub-sections.html` part.

### christmas_card_from

The first day of the year the hub's home page shows the **Offer to give at Christmas** card beside
*Ways to serve*, as month-day: `11-15` (the default). `11/15` and `1-6` also work.

**How it works.** The card links to the Christmas giving offers form. It is written into
`hub-sections.html` hidden, and the visitor's own browser shows it from **christmas_card_from** to
**christmas_card_to**, both days included, by the visitor's own date.

**Also needed for a card:** the **christmas-giving** row in Categories has a form (Set up made it)
and is not **Archived**. Its **On Serve page** box doesn't matter for the hub (that box is only for
the Service Opportunities page).

**Blank:** if **both** Christmas dates are empty, there is no Christmas card on the hub at all.
If only one is empty, or one isn't a month-day the script can read (e.g. `13-40`), its default is
used and Check health says so.

**After a change:** run **Make hub files** and give the hub owner the new `hub-sections.html` part.
Until you do, Check health says PROBLEM *Hub Christmas card: … changed after Make hub files made
hub-sections.html*. The same happens when the giving form is remade or the row is archived or
un-archived.

**Common mistake:** Sheets turns `11-15` into a date. The script reads a date cell as its month
and day, so it still works, but plain text is clearer: Set up and the upgrade write these two
cells as plain text.

### christmas_card_to

The last day the hub shows the Christmas card, month-day, included: `12-25` (the default). It may
be earlier in the year than **christmas_card_from**: then the card runs past New Year (e.g.
`12-01` to `01-06`).

Everything else is as for **christmas_card_from**: empty both for no card, run **Make hub files**
after a change.

### reminder_hour

The hour of the day (0 to 23, ward time) when the day-before reminders go out: `18` (the default)
means from 6 pm the evening before.

**How it works.** The hourly job sends each **Confirmed** sign-up for tomorrow one reminder, the
first time it runs at or after this hour. The reminder has the role, a fresh cancel link, a My
sign-ups link and, for approved volunteers and leaders, the private details. Someone who signs up
for tomorrow after the reminder hour gets theirs on the next hourly run. Sign-ups still waiting
(email click or approval) get no reminder, and neither do sign-ups on a Past or Cancelled
opportunity; a **Closed** opportunity still reminds (Close only stops new sign-ups).

**Blank or not a number:** 18.

**Common mistake:** a number above 23. No hour of the day reaches it, so no reminders go out at all.

### default_cancel_cutoff_hours

Hours before a role starts after which a cancellation counts as late: `24` (the default).

**How it works.** When a confirmed volunteer cancels, the post's leaders (its creator, its
organization's Org editors and its category's Coordinators) always get a *Cancellation:* email.
If the cancellation comes later than this many hours before the role starts, and the role is now
short, the email says plainly that they are short.

**Where it applies.** Each opportunity has its own **Cancel cutoff hours** (0 to 168) on the
leader page; this setting is the number the leader page starts with, and the number used when that
field is left blank. It is **saved into** each opportunity when the opportunity is saved, and into
Drafts made from requests. So changing this setting changes new and re-saved opportunities only,
not ones already saved.

**Blank or not a number:** 24.

### email_reserve

How many of the day's emails are kept back for urgent mail: `30` (the default).

**How it works.** Every email is either **urgent** (reminders, cancellation notices, *Cancelled:*
emails, new-request notices, *Urgent: waiting for approval*, *Still short* warnings, alerts) or
**everyday** (sign-up confirmations, *Please confirm your email*, *Waiting for approval*, leader
links, *Fully filled*, family sign-up notices and the like). Everyday email is sent only while
more than this many emails are left for the day; after that it waits in the Outbox and goes out
when Google allows more. Urgent email is sent as long as any are left.

**Check health** says PROBLEM *Email left today* when the day's remaining emails are at or below
this number.

**Blank or not a number:** 30. Lower it only if everyday email often waits until the next day and
reminders have never been short.

### signup_limit_per_day

The most sign-up attempts the ward accepts in one day, all opportunities together: `80` (the
default). Refused and repeated attempts count too.

**How it works.** It stops a flood (someone or something submitting the sign-up form over and
over). Once the day's count is reached, every sign-up that day gets *Too many sign-ups right now.
Please try again later or contact <contact_email>.* Two limits are built in and can't be changed:
one address may try at most 3 different roles a day, and one opportunity takes at most 10
attempts a minute.

**Blank or not a number:** 80. Raise it for a big event (a ward party with 150 sign-ups in a day).
A ward upgraded from phase 1 may still have `40`: change it to `80`.

### confirm_limit_per_day

The most *Please confirm your email* messages (the first email a first-time volunteer gets) sent in
one day, all addresses together: `20` (the default). Each address gets at most 3 a day.

**When the limit is reached:** the sign-up is still saved, waiting for its email click, but no
confirm email goes out. The page says the same sentence as always. The volunteer can ask for the
email again from My sign-ups the next day (*Send the confirm email again*); if nobody does, the
sign-up lapses after its date.

**Blank or not a number:** 20.

### organizations

The ward's organizations, separated by commas. It starts as `Bishopric, Elders Quorum, Relief
Society, Young Men, Young Women, Primary, Sunday School, Ward Mission, Temple and Family History,
Activities`.

**What it decides.** The Organization dropdown on the Leaders tab, the organizations a leader can
make opportunities for, and the names **Owning organizations** in Categories may use.

**Blank:** the starting list.

**After a change:** run **Set up** to refresh the Leaders dropdown.

**Common mistakes:**
- Renaming an organization here (e.g. `Activities` to `Activities Committee`) without changing the
  Leaders rows and the Categories **Owning organizations** that use the old name. A leader whose
  Organization isn't on this list can't make or edit their organization's opportunities, and an
  owning organization that isn't on the list is ignored.
- Opportunities already made keep the organization they were made with.

### discord

The switch for posting opportunities to Discord (2.11, setup section 13). `on`: each category
with its **Discord** box ticked, not Archived, and a channel set (**Service Portal > Discord: set a
category's channel…**) posts each new opportunity to that channel once it is Open, shown on the
Service Opportunities page and has a date today or later, and the portal updates that message
every 10 minutes as spots fill. `off`: nothing new is posted; messages already posted keep
updating until their opportunity ends. While it is off, every opportunity open to members in a
category that has a channel set is marked *not posted* for good (`skipped`) and is never posted,
even after you turn it on, so turn it on right after setting a channel.

The channel's address is never typed here: it is a password, kept only in the script's own
settings. **Service Portal > Discord: list channels** shows which categories have one.

**Blank:** off. **Example:** `on`

### theme_background_url

Optional. The picture for the band across the top of every portal page, as a full `https://`
address of an image, e.g. `https://example.github.io/rb1links/background.png` (the hub's own
background is a good choice).

**How it looks.** The picture fills a band across the top (taller on a computer, cropped to fit);
the page's text sits on plain paper below it, so any picture works. Which part of the picture
shows is set by **theme_background_position**.

**Blank:** a drawn landscape.

**A value the script can't use** (not `https://`, spaces or quotes in it, over 500 characters) is
ignored, and Check health names it.

**After a change:** run **Make hub files** and give the hub owner the new files. The script's own
pages show it at once.

### theme_icon_url (from 2.10.2)

Optional. The ward's page icon: it shows on the browser tab and, when someone adds a page to a
phone's home screen (**Share > Add to Home Screen** on an iPhone), as the home-screen icon. A full
`https://` address of a picture, e.g. `https://rb1.example.test/icon-180.png` (a file on the hub
next to the background picture works well).

**The picture:** a square PNG at least 180 × 180 pixels, with a solid background. Not
transparent: an iPhone fills transparent corners with black, so put the icon on white (or the
ward's colour) first.

**Where it shows.** The hub's copies of the pages (from **Make hub files**) carry it for the
browser tab and the home screen. The script's own pages (`…/exec?page=…`) run inside Google's
frame, so they get it on the browser tab only.

**Blank:** no icon: the pages carry no icon tags at all.

**A value the script can't use** (not `https://`, spaces or quotes in it, over 500 characters) is
ignored, and Check health names it. The cell is plain text.

**After a change:** run **Make hub files** and give the hub owner the new files. The script's own
pages show it at once.

### leader_banner_url (from 2.11.1)

Optional. A wide picture across the top of the leader page, the full width of the page, above
the page's title, on the sign-in screen and every tab. A full `https://` address of a picture,
e.g. `https://rb1.example.test/links/pictures/leaders.png` (put it in the hub's `pictures/`
folder, next to the Categories pictures).

**The picture:** 4:1, like the Categories pictures: 2400 × 600 or 1600 × 400 pixels. The whole
picture shows (nothing is cut off), so words may sit anywhere on it. Screen readers read it as
*<ward name> leaders*; the page's own title stays the heading.

**Where it shows.** The leader page only: the hub's copy (from **Make hub files**) and the
script's own page (`…/exec?page=leader`) alike. It is not printed.

**Blank:** no picture: the leader page is exactly as before.

**A value the script can't use** (not `https://`, spaces or quotes in it, over 500 characters) is
ignored, and Check health names it. The cell is plain text.

**After a change:** run **Make hub files** and give the hub owner the new `leader.html`. The
script's own page shows it at once.

### leader_guide_url (from 2.12)

Optional. The link to a PDF of the Leader Guide, for leaders who want to print it or keep a copy.
Save the guide as a PDF in the Service Portal's Drive folder, share it with the leaders (or with
anyone who has the link), then **Share > Copy link** and paste it here, e.g.
`https://drive.google.com/file/d/EXAMPLE/view`.

**Where it shows.** At the bottom of Help on the leader page: *Print or download: Leader Guide
(PDF)*, for every leader.

**Blank:** Help shows no PDF link (Help itself is always there).

**A value the script can't use** (not `https://`, spaces or quotes in it, over 500 characters) is
ignored, and Check health names it. The cell is plain text.

**After a change:** run **Make hub files** and give the hub owner the new `leader.html`. The
script's own page shows it at once.

### settings_manual_url (from 2.12)

Optional. The link to a PDF of this Settings manual, saved and shared the same way as
**leader_guide_url**.

**Where it shows.** At the bottom of Help on the leader page, *Settings manual (PDF)*, to the
bishopric only (the people who edit the Service Sheet), like the manual itself in Help.

**Blank:** no link. **A value the script can't use** is ignored, and Check health names it. The
cell is plain text.

**After a change:** run **Make hub files** and give the hub owner the new `leader.html`.

### sheet_viewers (from 2.12.1)

Optional. Email addresses, separated by commas, of helpers who only need to read the Service
Sheet, e.g. someone checking the setup: `helper.one@example.test, helper.two@example.test`.

**What it does.** **Sync sharing** keeps each address as a **viewer** of the Service Sheet and
never removes it (without this row, Sync sharing takes away everyone who isn't on the Leaders
tab). Only the Service Sheet: never an editor, never the System Sheet, the request folders or the
Service Portal folder.

**A viewer can read every tab of the Service Sheet**, including volunteers' names and email
addresses and the Leaders and Settings tabs, so list only people you trust with all of that.

**They are not leaders:** no leader link, no emails, no leader page (typing their address under
*Email me a leader link* sends nothing). Someone who also has a Leaders row keeps that row's
access (a bishopric member stays an editor). The shared account itself is never changed.

**Blank:** only the Leaders tab decides who opens the Sheet, as before.

**An entry that isn't an email address** is skipped; Sync sharing's message and Check health say
*sheet_viewers: skipped, not email addresses: …*. The cell is plain text.

**After a change:** run **Service Portal > Sync sharing** (nothing happens until it runs).

### theme_background_position (from 2.9.2)

Optional. Which part of the **theme_background_url** picture shows in the top band. The band is
wide and short, so only a strip of the picture fits.

**Fill it in** with `top`, `center` or `bottom`, or a percent from `0%` (the very top) to `100%`
(the very bottom), e.g. `85%`. Example: Riverbend's picture has lambs near the bottom, so it uses
`bottom`.

**Blank:** the middle (center).

**A value the script can't use** (`left`, `85` without the `%`, `101%`) is ignored, and Check
health names it. It does nothing without a picture in **theme_background_url**.

**After a change:** run **Make hub files** and give the hub owner the new files.

### theme_background_fade (from 2.10)

Optional. Washes out the **theme_background_url** picture with a pale veil of the page colour, so
the ward name and title over the band read easily and the picture sits back like a watermark.

**Fill it in** with a percent from `0%` (the picture as it is) to `90%` (nearly white), e.g. `50%`
(a good start). The `%` sign is optional and decimals work (`50`, `37.5%`).

**Blank or 0:** the picture as it is (the look before 2.10).

**A value the script can't use** (`95%`, `abc`, `-10%`) is ignored, and Check health names it. It
does nothing without a picture in **theme_background_url**. The cell is plain text, so `50%` stays
`50%`.

**After a change:** run **Make hub files** and give the hub owner the new files. The script's own
pages show it at once.

### theme_accent

Optional. The ward's accent colour, as `#` and six letters or digits, e.g. `#2f5d50` (copy it from
the hub's design or a colour picker).

**How it looks.** It colours the heading lines and the fill bars. A colour dark enough to read on
white also colours links and buttons; a light one is left off them, so text stays readable.

**Blank:** the standard colours. **A value that isn't a `#rrggbb` colour** (`green`, `#2f5`) is
ignored, and Check health names it.

**After a change:** run **Make hub files**.

### theme_font

Optional. A font family name from fonts.google.com for the pages' text, e.g. `Lora`. Letters,
digits and spaces only, at most 40 characters, spelled as Google Fonts spells it.

**Blank:** the standard font. **A name with other characters** is ignored, and Check health names
it. A name Google Fonts doesn't have simply shows the standard font.

**After a change:** run **Make hub files**.

### theme_heading_font

Optional. A Google Fonts family name for headings only, e.g. `Playfair Display`. Same rules as
**theme_font**.

**Blank:** headings use **theme_font** (or the standard font when that is blank too).

### default_approvers

Who gets the *Waiting for approval* emails, and may approve first-time volunteers, for every
opportunity category whose own **Approvers** cell is blank.

**Fill it in** with one or more email addresses, separated by commas, e.g. the Executive
Secretary's: `exec.home@example.test`, or with a backup: `exec.home@example.test,
brother.counselor@example.test`.

**Each address must also be on the Leaders tab** (no role box needed). An address that isn't is
skipped, and Check health names it (*Approver … is not on the Leaders tab*). If **none** of the
addresses is on the Leaders tab, the list is ignored and the usual rule applies (below).

**What wins.** A category's own **Approvers** cell wins over this setting for that category. Use
the category cell only when one category should go to someone else, e.g. the Relief Society
president for meals.

**Blank:** the usual rule: the *Waiting for approval* emails go to the leaders of the organization
of the opportunity the volunteer first signed up for (Leaders rows in that organization with **Org
editor** or **Ward council** ticked) and the whole bishopric.

**What happens once it's set.** The *Waiting for approval* email, and the *Urgent: waiting for
approval* email 48 hours before the role, go only to these people. Listed approvers also see, on
the leader page, the opportunities they approve for, with an **Approve** / **Decline** line for
each first-timer, and may keep the Pre-approve list. **Who else can still approve** from the
leader page, without being emailed: the whole bishopric, and the leaders of the first opportunity's
organization (Org editor or Ward council).

**When it takes effect:** the next approval email; nothing to run.

### admin_alerts_to

Who gets the *needs attention* emails: the nightly health email (only when a Check health line is
a PROBLEM), a timed job that failed, a request form that ran into a problem, the nightly list of
emails the Outbox gave up on (after 7 days of failing), and the note that an old month's request
sheet could only be moved to the Trash (empty it from Drive > Trash).

**Fill it in** with email addresses, separated by commas, e.g. `exec.home@example.test`. They don't
need to be on the Leaders tab.

**Blank:** the Leaders rows whose **Calling** is `Executive Secretary`; if there is none, the
Leaders rows whose Calling is `Bishop`.

**If any entry isn't an email address**, the whole list is ignored and the alerts go to the
Executive Secretary (or bishop) instead, until you fix it. Check health says so.

**How often:** at most one email a day for each kind of alert (a failing request form: at most 3 a
day). They never hold a request's words or a volunteer's name; the health email holds counts only,
and the list of failed emails shows each one's address and subject so you can fix a mistyped
address.

### test_mail_only

**Test mode.** Leave it empty except while you test.

**Fill it in** (to turn test mode on) with the addresses that may still get email, separated by
commas, **yours first**, e.g. `exec.home@example.test, test.a@example.test, test.b@example.test`.
Write each address in full: Gmail's `name+tag@` variants count as different addresses, and there is
no wildcard.

**What it does** to every email the portal sends, including leader links, alerts and email already
waiting in the Outbox:
- to an address on the list: sent as normal;
- to anyone else: sent to the **first** address instead, with `[TEST for <their address>]` at the
  front of the subject (still one email per person, so you see exactly who would have been told);
- if any entry isn't an email address: **every** email goes to the first valid address with that
  prefix, until you fix it;
- if no entry is a valid address: **nothing** is sent (each email is logged as *test mode: not
  sent*), and email already in the Outbox stays there.

An email that waits in the Outbox during test mode is stored already addressed to you, so it can't
reach the real person even if you turn test mode off before it goes.

**Check health** shows *PROBLEM Test mode: …* the whole time it is on (in the nightly health email
too), so you can't forget it.

**To turn it off:** check that Check health's *Outbox* line says **0 waiting** (run `gpTenMinute`
if not), then delete everything in the cell.

**Don't forward a *[TEST for …]* email:** it holds the real person's working links.

### form_template_url

Optional. The **edit** link of the ward's branded Google Form, copied from the form editor's address
bar, e.g. `https://docs.google.com/forms/d/EXAMPLE/edit`. The form must be in, or shared with, the
shared account (or make a copy into its Drive first: in the form, **⋮ > Make a copy**).

**What it does.** From then on, Set up makes each **new** request form as a copy of this form, so
it keeps its header picture, colours and fonts, then puts in the portal's own questions and
wording. Forms that already exist are never changed (add their header picture by hand; SETUP-GUIDE
section 6, step 9).

**Blank:** new forms are plain Google Forms.

**Common mistake:** pasting the link you send people (`…/forms/d/e/…/viewform`). It is refused, and
Check health says to paste the edit link. If the copy fails, Set up makes a plain form instead and
says so.

---

## 2. Leaders tab

One row per leader. Being on this tab does four things: the person can get a leader link (or sign in
with Google), their own sign-ups count at once (no confirm email, no approval), the role boxes
decide what they see and do on the leader page, and **Sync sharing** decides which files they can
open. Leader links follow this tab: delete a row and every one of that person's links stops at
once. After any change here, run **Sync sharing**.

### Name

The leader's name as other leaders should see it, e.g. `Sister Example`. It shows as **Decided by**
when they approve or decline someone, as **Last changed by** on opportunities, and as *Signed in as*
on their leader page.

### Email

The one address their leader link goes to, e.g. `sister.example@example.test`. If they use Google
sign-in or open their request folders, it must be the address of their Google account (a free
Google account made with any address works). For **Sign in with Google** it must be the account's
**main** address: Google gives the sign-in page only that one, so an alias of the same account
(e.g. the same name at a second domain) doesn't match, and the leader page says *Google signed you
in as <main address>, which isn't on the ward leader list*. Put the main address here.

**Common mistakes:** two addresses in one cell (the row then has no valid address: no link, and
**Link sent** says *Not sent: check the email*); a leader who has two rows with different
addresses gets the rights of whichever row their link came from.

### Calling

Their calling, e.g. `Relief Society President`. Mostly a label, with two exceptions:
- `Bishop`: the row that **Notify** `Bishop` means, and the fallback for alert emails when there is
  no Executive Secretary row.
- `Executive Secretary`: gets the *needs attention* alerts when **admin_alerts_to** is blank.

Type those two words as shown (capital letters don't matter, but extra words do:
`Bishop (Riverbend)` is not `Bishop`). Check health and Sync sharing say so when **Notify** says
`Bishop` and no row's Calling is `Bishop`.

**The Calling never gives rights.** What a leader may do comes from the boxes below.

### Organization

Their organization, picked from the dropdown (the Settings **organizations** list). It decides which
opportunities they edit (with **Ward council** or **Org editor**), which first-timers they approve,
and which request folders they open (a non-confidential request kind is opened by every Leaders row
whose Organization owns it, role boxes or not).

**Blank or not on the list:** no organization rights.

### Bishopric

Tick for the bishop, both counselors, the Executive Secretary and the Ward Clerk, **and nobody
else**.

**What it gives.** They edit the Service Sheet (everyone else can only view it), open every request
folder including the confidential Christmas and Other ones, see and edit every opportunity, approve
or decline any volunteer, undo a decline or revoke an approval on the leader page's **Volunteers**
tab, keep the Pre-approve list, and see **Needs help soon**.

**Why only those five:** anyone who can edit the Service Sheet can also change the script inside
it, and the script can open every request sheet.

**Unticked:** not bishopric. Run **Sync sharing** after a change.

### Ward council

Tick for ward council members.

**What it gives.** They see every opportunity and who signed up, make and edit their own
organization's opportunities, approve first-timers whose first sign-up was in their organization,
see **Needs help soon**, and can view the Service Sheet. With a category's **Any ward council may
create** ticked, they may make opportunities in it too.

**Unticked:** not ward council.

### Org editor

Tick for leaders who make opportunities for their organization but aren't on the ward council (e.g.
a Relief Society counselor or secretary, or an activities chair).

**What it gives.** They make and edit their organization's opportunities, see only those
opportunities' names, approve first-timers whose first sign-up was in their organization, and get
the *Fully filled* and cancellation emails for their organization's opportunities.

**Unticked:** no organization editing. A leader with none of Bishopric, Ward council or Org editor
ticked (and listed in no category) sees *Your leader role can't create opportunities yet*.

### Coordinator

A reminder only. It gives nothing by itself. What a coordinator may do comes from the
**Coordinators** column of a Categories row. Tick it so you remember why a meal coordinator or
building specialist has a row here. Coordinators don't approve volunteers (unless they are also an
Org editor or ward council member).

### Send leader link

Tick it to email this leader a new leader link. Then run **Service Portal > Send leader links now**,
or leave it: the 10-minute job sends ticked links by itself.

**What happens.** The leader gets *Your leader link: … Service Portal* (it keeps working as long
as it is used at least once every 90 days), the box unticks itself and **Link sent** gets the
time. A leader stays signed in on up to 10 devices (2.12.1); an 11th link signs out the one used
longest ago. Leaders can also get a new link themselves by
opening `leader.html` and typing their email.

### Link sent

Written by the script: when the last leader link was sent, or *Not sent: check the email* when the
**Email** cell isn't one valid address. Don't type in it.

---

## 3. Categories tab

Each row is either an **Opportunity** category (what leaders pick when they make an opportunity
for volunteers) or a **Request** kind (a Google Form a leader sends a member who needs help, filing
into a private folder). Some columns apply only to one kind; each entry says which. Set up seeds the
usual rows once; you may add rows, but never change an **Id** once it is in use.

### Id

The category's fixed name inside the script: lower-case letters, digits and hyphens, e.g. `meals`,
`moving-help`, `lend-a-hand`. Opportunities, request folders and the **Opportunity category** column
all point at it.

**Never change it** once the row is in use: its opportunities and request folder would lose their
category. To rename what people see, change **Name**. To retire a row, tick **Archived**.

### Name

The name people see, e.g. `Meals` or `Moving help`: on the Service Opportunities cards, the leader
page's category picker and **Forms** tab, the *New … request* emails, the **Kind** of new request
rows, and the name of next month's request sheet. A new request form is titled with it.

**Renaming a request kind:** rename the form in Google Forms too (the script never changes a form
after making it), so the two match. Rows already filed keep the old Kind.

### Icon

An emoji shown with the category on the Service Opportunities cards, the leader page and the Forms
tab, e.g. `🍲`. **Blank:** no icon.

### Kind

`Opportunity` or `Request`, from the dropdown. It decides which other columns matter. Don't change
the Kind of a row that is in use.

### Owning organizations

The organizations the category belongs to, separated by commas, e.g. `Relief Society` or `Elders
Quorum, Relief Society`. Use names from Settings **organizations**.

- **Opportunity rows:** without Coordinators, these organizations' leaders (Org editor or Ward
  council ticked) make its opportunities, and the opportunity is filed under one of them. **Blank:**
  any leader who makes opportunities may use it, for their own organization.
- **Request rows:** these organizations' leaders (every Leaders row in them) open the kind's folder
  and read its requests, unless the row is **Confidential**. **Notify** `Owners` means the ones with
  Org editor or Ward council ticked. Run **Sync sharing** after a change. (For a request kind the
  bishopric always opens the folder, whatever this says.)

### Default audiences

**Opportunity rows:** the audiences ticked when a leader starts a new opportunity in this category:
`Brothers`, `Sisters`, `Youth`, `Children`, separated by commas, e.g. `Sisters`. The leader can
change them. Drafts made from requests use them too.

**Blank:** nothing ticked (a draft from a request then gets Sisters for a Relief Society category,
Brothers for an Elders Quorum one, or all four).

### Coordinators

Email addresses, separated by commas, e.g. `sister.meals1@example.test,
sister.meals2@example.test`. It means something different on each kind of row:

- **Opportunity rows:** the people who run this category (meal coordinators, a building specialist).
  Once a category has coordinators **it is theirs**: only they, the bishopric, and ward council
  members when **Any ward council may create** is ticked make its opportunities and edit them
  (anyone still edits what they made themselves). Coordinators see and edit every opportunity in it,
  of any organization, and get its *Fully filled*, *Still short* and cancellation emails. **Each
  coordinator needs a Leaders row** (that's where their leader link comes from; tick **Coordinator**
  there as a reminder).
- **Request rows:** these people also open the kind's folder and read its requests, even on a
  Confidential row, and **Notify** `Coordinators` means them. They **don't** need a Leaders row
  (e.g. the Christmas gift coordinators: put both their emails on both the `christmas` and the
  `christmas-giving` rows). Run **Sync sharing** after a change.

**Blank:** no coordinators.

### Any ward council may create

**Opportunity rows:** tick to let every ward council member make opportunities in this category
(for an owning organization, or their own when it has none), even when it has Coordinators.

**Unticked:** only its owners (or its coordinators, once it has some) and the bishopric.

### Confidential

**Request rows:** tick to keep the kind's requests to the bishopric and that row's **Coordinators**
only. The owning organizations' leaders no longer open the folder. Christmas help, Other help and
Christmas giving offers start ticked.

**Unticked:** the owning organizations' leaders read it too.

**After a change:** run **Sync sharing**. The sentence about who sees the request in the form's
description doesn't change by itself: edit it in Google Forms.

**Opportunity rows:** not used.

### Warn hours

**Opportunity rows:** how many hours before an opportunity's date to send a *Still short* warning
if any role on that date still needs people, e.g. `72`.

**Who gets it:** the row's **Coordinators** and **Also warn**, once per opportunity and date, from
the hourly job. If both are blank, nobody is warned.

**Blank:** 48. **`0`** (or anything that isn't a number) turns warnings off for this category. The
most is 336 (two weeks).

### Also warn

**Opportunity rows:** more email addresses for the *Still short* warning, separated by commas, e.g.
`brother.clerk@example.test`. No Leaders row needed.

**Blank:** only the Coordinators. (A category with no Coordinators and nothing here sends no
warnings.)

### Discord

**Opportunity rows** (2.11): ticked, with Settings **discord** on, the row not Archived and a
channel set for this row (**Service Portal > Discord: set a category's channel…**, setup section
13), each new opportunity in this category is posted to that Discord channel and its message is
updated as spots fill.

**Unticked:** nothing new is posted; messages already posted keep updating until their
opportunity ends. While a channel is set and the box is unticked, every opportunity of this
category that is open to members is marked *not posted* for good (`skipped`): that is how one
opportunity is kept off Discord (untick before it is published, tick again after the next
ten-minute run). **Request rows:** not used. The channel itself is set from the menu, never in
the sheet (its address is a password). **Example:** ticked

### Archived

Tick to retire a row without losing its history.

- **Opportunity rows:** it leaves the New opportunity category picker. Opportunities already made
  in it stay where they are (an open one still shows on the Service Opportunities page until it is
  closed or past).
- **Request rows:** the form leaves the leader page's **Forms** tab, Check health stops counting it,
  and it never becomes a draft target. **The form itself still takes answers** from anyone who has
  its old link: to stop that, open the form and turn off **Responses > Accepting responses**.

**Unticked:** in use. Untick to bring it back.

### Notify

**Request rows:** who gets the short *New … request* email (it names only the kind and links the
folder; nothing from the form).

**Fill it in** with any of these, separated by commas:
- `Bishop`: the Leaders row whose Calling is `Bishop`;
- `Owners`: the owning organizations' leaders with **Org editor** or **Ward council** ticked;
- `Coordinators`: the people in this row's **Coordinators**;
- email addresses, e.g. `brother.counselor@example.test`.

Example: `Bishop, brother.counselor@example.test`.

**Only people who can open the folder are ever emailed.** Anyone else in the list is left out, and
**Sync sharing** names them. If nobody is left (e.g. `Coordinators` with no coordinators typed yet),
everyone who can open the folder is emailed, so a request is never missed.

**Blank:** everyone who can open the folder, which always includes the whole bishopric. The seeded
rows start as: `other`: `Bishop`; `moving`: `Owners, Coordinators`; `christmas-giving` and both
meals kinds: `Coordinators`; `christmas`: blank. A kind you add starts blank.

**Opportunity rows:** not used.

### On Help page

Not used since 2.7 (there is no public Request Help page). Leave it blank.

### On Serve page

**The christmas-giving row only.** Ticked: the Service Opportunities page shows a small *🎁 Offer to
give at Christmas* card at the top, linking to the giving form. It appears or goes within a minute.

**Unticked (the default):** not on that page; leaders share the form from the **Forms** tab.

It means nothing on any other row, and it doesn't control the hub's Christmas card (the
**christmas_card_from** / **christmas_card_to** dates do).

### Opportunity category

**Request rows:** the **Id** of the Opportunity row a request of this kind can be turned into with
**Make opportunity**, e.g. `moving-help` on the `moving` row, `meals-new-moms` on
`meal-baby-request`.

**It must be** the Id of an Opportunity row that isn't Archived. Otherwise ticking Make opportunity
writes *Not made: set Opportunity category for …* in **Posted as**.

**Blank:** this kind is never turned into an opportunity. Keep it blank for `christmas`, `other` and
`christmas-giving`.

### Approvers

**Opportunity rows:** who gets the *Waiting for approval* emails (and the 48-hour *Urgent* one) when
a volunteer's **first** sign-up is in this category, and may approve them. Email addresses,
separated by commas, e.g. `sister.rspresident@example.test`.

**What wins.** This cell wins over Settings **default_approvers** for this category. Fill it in only
when one category should go to someone other than the default, e.g. Relief Society meals to the
Relief Society president.

**Each address needs a Leaders row** (no role box needed); one that isn't there is skipped, and Check
health names it. If none is there, **default_approvers** is used, and if that is blank or has
nobody on the Leaders tab either, the usual rule: the first opportunity's organization leaders and
the bishopric.

**Blank:** Settings **default_approvers**, else the usual rule.

Listed approvers see this category's opportunities on the leader page, with the names and an
**Approve** / **Decline** line for each first-timer, but can't edit or cancel them. The bishopric
and the first opportunity's organization leaders can still approve without being emailed.

### Picture

**Opportunity rows:** a picture shown at the top of this category's opportunities (the post page,
the Service Opportunities card and the leader page), as a full `https://` address of an image, e.g.
`https://example.github.io/rb1links/meals-baby.jpg` (a file on the hub next to the background
picture works well).

**Size:** 1600 × 400 pixels (the same as a Google Forms header picture), so it shows whole across
the top of the post page and the leader page. The Service Opportunities card shows a small
square cut from the left part, about a fifth of the way in, so put the drawing on the left and
any words on the right.

**Blank:** no picture. **Anything that isn't a plain `https://` address** is ignored, and Check health
names the row. Works at once; no Make hub files needed.

### Sign-up notices to

**Opportunity rows:** who gets an email for **every** sign-up that counts and **every** cancellation
in this category, with only the volunteer's first name, the date and the role (never their email).
Email addresses or a Google Group, separated by commas, e.g. `rb1-meals@example.test`. No Leaders row
needed.

Each opportunity's own **Family emails** (meals) get the same emails. These count against the day's
email allowance (sign-up notices are everyday email; cancellation notices are urgent).

**Blank:** nobody beyond the usual leader notices.

### Email sign-off

**Opportunity rows** (2.13): the closing lines of **Copy for email** for this category's
opportunities, after the link, kept as typed. Press **Ctrl+Enter** (**⌘+Enter** on a Mac) for a
new line inside the cell. Example, two lines: `Questions? Just click "reply." Thank you!` and
`The service committee`.

Never in the Discord text and never on any page: only in the email a leader copies.

**Blank:** no sign-off.

### Greeting template

**Meals opportunity rows only** (2.13): the greeting **Make opportunity** puts in a new meals
draft's **Public note**. `{names}` becomes the family's names (new baby: Mom's and Dad's names;
hardship: the adult or two adults named):
- the same last name: *Mary and Gary Sample*;
- different last names: *Mary Sample and Gary Testing*;
- one person named: the name as typed (*Mary Sample*, or *Mary*);
- first names only: *Mary and Gary*.

Example: `{names} just welcomed their sweet baby! Let's show them love and support by dropping
off some meals.` Only `{names}` is filled (written exactly so); anything else in braces stays as
typed.

A draft already made is never changed: editing the template changes only drafts made after it.
Meals categories are **meals-new-moms**, **meals-hardship** and any category a meals request
kind's **Opportunity category** names. Other categories ignore it (their drafts carry nothing
from a request), and Check health names any that has one.

**Blank:** the Public note starts blank.

---

## 4. Posts tab (read only)

The **Posts** tab holds every opportunity. Only the script writes it (Sync sharing protects it):
make and change opportunities on the leader page. Reading it is safe. One line per column:

- **Post id**: the opportunity's internal id.
- **Public id**: the random id in its public link (`post.html#p=…`).
- **Organization**: the organization it belongs to.
- **Category**: its Categories **Id**.
- **Title**: what people see, up to 100 characters.
- **Audiences**: Brothers, Sisters, Youth, Children. Children and youth can be signed up by a parent
  only on opportunities for Youth or Children.
- **Public note**: anyone can read it. Never a family's name, address or situation.
- **Private details**: an address or gate code. Only approved volunteers who are signed up (by
  email and My sign-ups, until the date is over) and the leaders who can edit it see it.
- **Cancel cutoff hours**: see Settings **default_cancel_cutoff_hours**.
- **Status**: Draft (not public yet), Open, Closed (no new sign-ups; the event still happens and
  reminders still go), Past (every date is over; set by the hourly job) or Cancelled (not happening;
  everyone signed up was told).
- **Created by** / **Created at**: who made it and when (`request r…` for a draft made from a
  request).
- **Last changed by** / **Last changed at**: who changed it last and when.
- **Show on Serve**: the leader page's **Show on Service Opportunities page** switch. **No**
  (turned OFF): members can't see it yet unless we send them the link directly (this lets us hold
  off sign-ups until the parents have approved, the baby has arrived, and the ministering circle
  has had the chance to sign up); its own link still works. **Yes** or blank (turned ON): the rest
  of the members see it in the Service Portal (the Service Opportunities page, *Other ways to
  serve* and Needs help soon), but we still send out the link by Discord and email. Meal posts
  start at No.
- **Allergies**, **Food likes**, **Serves**, **Drop-off window**, **Drop-off**, **Coordinate with**:
  meals only; public on the post. **Coordinate with** names the people the family ticked; an
  answer with the word *Both* (e.g. **Both Mom & Dad**, **Both of us**) names both (2.13.1).
- **Family emails**: meals only; the family's addresses (up to 10). Each gets the same sign-up and
  cancellation emails as **Sign-up notices to**.
- **Progress**: the post's checklist (Parents reviewed, Sent to ministering sisters, Shown on
  portal, Ward email sent, Posted on Discord), with who ticked each step and when. *Shown on portal*
  follows **Show on Serve** by itself. *Ward email sent* and *Posted on Discord* are also ticked
  by **Yes** after **Copy for email** / **Copy for Discord** on the leader page (2.11), and
  *Posted on Discord* ticks itself, *by Discord auto-post*, when the portal posts the opportunity
  to its category's channel (taking the tick off later is left alone).
- **Discord message** (2.11): script only. Which Discord message shows this opportunity: the
  category whose channel posted it, the message id, a short fingerprint of the text last sent, and
  its state, e.g. `{"cat":"meals","id":"1234567890","fp":"3f9a0c1d2b4e5f60","state":"live"}`.
  `live`: updated as spots fill. `cancelled`, `ended`, `withdrawn` (hidden from the Service
  Opportunities page or moved back to Draft: the message says it is no longer available) and
  `gone` (deleted in Discord, or no message id came back): never changed again. `skipped`: it was
  open while its category had a channel but was switched off, so it is never posted. `posting`:
  for a moment while the first message goes. Never the channel's address. Blank: not posted yet.
  Don't change it: emptied, the opportunity could be posted again.

The **Slots** (each date and role), **Sign-ups** (each person signed up) and **Needs help soon**
(open roles still short in the next 14 days, rewritten every 10 minutes) tabs are read only too;
their header notes say what each column holds.

---

## 5. Volunteers tab (read only)

One row per person who has signed up while not on the Leaders tab (leaders skip approval and get no
row). Only the script writes it: approve and decline on the leader page (**Waiting for approval**,
or the person's line on the opportunity); the bishopric undoes a decline or revokes an approval on
the **Volunteers** tab.

- **Email**: the volunteer's address (a parent's, for a child they signed up).
- **Name**: their name as they last typed it.
- **Status**: Pending (waiting for their email click or a leader), Approved (their sign-ups count at
  once from now on), Declined (they are asked to contact the ward; the bishopric can undo it) or
  Revoked (an approval the bishopric took back).
- **Decided by** / **Decided at**: the leader who approved or declined them, and when. *Pre-approve
  list* means their address was on the leader page's Pre-approve list when they signed up; *Leader
  list* means they signed up again after being added to the Leaders tab; *Phase 1 sign-up* means
  they were accepted before approvals existed.
- **First post**: the opportunity of their first sign-up. Its organization's leaders may approve
  them, and its category's approvers are emailed.
- **Email confirmed at**: when they clicked **Confirm my address**. Blank: not yet.

---

## 6. Request sheets: the columns leaders fill in

Each request kind has a private folder (Drive > **Service Portal** > *Requests – …*) with one sheet
per month (*Requests – Moving help – 2026-12*). The leaders who read that kind can edit it. The first
columns are the member's answers (their header notes say what each holds); leaders fill in these:

### Status

`New` (every request starts here), `In progress`, `Done` or `Declined`, from the dropdown. You set it.

**What it starts.** The night after a row is set to Done or Declined, the nightly job fills **Closed
on**. **30 days after Closed on, the row is deleted** for good (on the 1st of each month the old
month's file is deleted too, so it leaves version history). Set it back to New or In progress
before then and **Closed on** is cleared, so it stays.

### Assigned to

Who is handling it, as you like to write it, e.g. `Brother Sample`. A note for the other leaders;
the script doesn't read it.

### Leader note

A short note for the other leaders, e.g. `Called Tuesday; truck booked.` Never copied anywhere else.
Keep private details here to a minimum: it is deleted with the row.

### Closed on

Written by the nightly job: the day the row was first seen as Done or Declined. Don't type in it.

### Make opportunity

Tick it to turn this request into a **Draft** opportunity, within a few seconds (2.10: the Make
opportunity trigger that **Install triggers** makes; the hourly job makes any it missed, within the
hour). Only for kinds whose Categories row has an **Opportunity category**.

**What the draft gets.** Nothing from the request goes on any public field:
- most kinds: the opportunity category's Name as its title, its first owning organization, its
  **Default audiences**, one date (the request's **Moving date** when it is today or later, else a
  week from today), one role *Help* for 1 person, and nothing private unless **Copy contact to
  private details** is ticked;
- the two meals kinds: a hidden draft (*Show on Serve* No) titled from the family's names, with no
  dates yet, the meal fields filled from the answers, a blank Public note (2.10: when meals start
  and how often stay in the request sheet), the address and the phones of the people they ticked to coordinate with in Private details
  (the Copy contact box doesn't apply), and their emails in **Family emails**. An answer to
  *Who should the sisters coordinate with?* with the word *Both* (e.g. **Both Mom & Dad**, any
  capitals) counts as both people (2.13.1). If the ward changes that question to multiple choice,
  make **Other** a plain choice spelled `Other` (Google Forms' own write-in *Other:* option sends
  the typed text instead, so the Other contact wouldn't be picked up), and keep the Other contact
  questions titled `Other contact: name` and `Other contact: phone`.

The kind's **Notify** people who can edit the draft (or, if none can, the draft organization's Org
editors) get *Draft opportunity from a … request*, which says nothing about the request. A leader then finishes it (dates, roles, wording) and publishes it on
the leader page. The box unticks itself and **Posted as** says what happened. A row is made into a
draft once: ticking it again after *Draft made …* does nothing.

### Copy contact to private details

Tick it **with** Make opportunity (not the meals kinds) to put *Requested by <Name>, <Phone or
email>* in the draft's Private details, for volunteers who need to call the family. Only approved
volunteers who sign up see Private details.

**Unticked:** the draft has no private details; add them yourself on the leader page if needed.

### Posted as

Written by the script after Make opportunity:
- *Draft made 2026-12-01 — finish and publish it on the leader page (Moving, p1a2b3)*: done; find
  the draft under My opportunities;
- *Not made: set Opportunity category for … to the Id of an Opportunity row in Categories (now:
  …)*: fix that row's **Opportunity category** (or untick its Opportunity row's **Archived**), then
  tick Make opportunity again.

### Meals sheets: the hand-filled columns

The *Meals for New Moms & Dads* sheet ends with **Baby's name**, **Gender**, **Birth date**
(YYYY-MM-DD) and **Photo link**, which the coordinators fill in after the birth, and **Shared with
RS**: tick it when the baby is here, the row is complete, and the Relief Society presidency has been
told they can open it. These are records only; the script doesn't read them.

### Columns for questions you added

Since 2.9.1 an answer to a question you added to a form yourself lands in a column of its own at the
end of the sheet, named after the question (or *Form: <question>*). Leave those headers' notes
alone: the note is how answers find their column. SETUP-GUIDE section 10, *Your own questions on a
request form*, has the details.

---

## 7. Script Properties you set by hand

Script Properties live in the Apps Script editor: **Project Settings (gear) > Script Properties**.
The Service Sheet's script keeps many of its own there (folder and file ids, when jobs last ran);
**never edit or delete those**. You only ever touch these:

### In the Service Sheet's script: SIGNIN_SECRET

The password the two projects share for Google sign-in. **Set up makes it**; you don't type it.
**Service Portal > Show sign-in secret** shows it (and makes one if it is missing), to paste into the
sign-in project.

**To change it** (if anyone saw it): delete **SIGNIN_SECRET** here, run **Show sign-in secret** (it
makes a new one), and paste it over the sign-in project's **SIGNIN_SECRET**. Leader links already
given keep working; only sign-in pages opened before the change stop working.

Never put it in a sheet, an email or a chat.

### In the sign-in project: SIGNIN_SECRET

The secret from **Show sign-in secret**, pasted exactly (64 letters and digits). It must be the same
as the Service Sheet's. Missing or shorter than 32 characters: the sign-in page says it isn't set
up.

### In the sign-in project: LEADER_PAGE_URL

The leader page the sign-in button opens: `hub_url` followed by `leader.html`, e.g.
`https://example.github.io/rb1links/leader.html`. With no hub, or while the hub has an older
`leader.html`: `web_app_url` followed by `?page=leader`. It must start with `https://`; anything else
counts as missing.

### In the sign-in project: SIGNIN_URL (not used since 2.12.1)

Before 2.12.1 this was for a **Use a different account** link. Google runs the sign-in page as the
browser's first signed-in account and ignores the account chooser, so the link is gone and the
sign-in page shows a *Wrong account?* note instead. A **SIGNIN_URL** left from before changes
nothing; you may delete it.

Properties take effect at once; no new deployment is needed.

---

## 8. The Service Portal menu

The menu works only for the account that owns the Service Sheet (the shared account). Use a private
window signed in to just that account. Every item is safe to run again.

- **Set up**: makes or brings up to date everything the portal needs: the tabs and their columns,
  the Settings rows, the cell notes and dropdowns, the Read me tab, the Service Portal folder, the
  System Sheet, and a form, folder and sheet for each request kind that has none. Run it first, after
  pasting a new script, after changing **organizations**, and after adding a request kind. It never
  makes a second copy of anything, and never changes a form that exists.
- **Sync sharing**: makes who can open each file match the Leaders and Categories tabs (share emails
  off): the bishopric edits the Service Sheet and other ward council members view it, and (2.12.1)
  the Settings **sheet_viewers** view it too; each request folder goes to its readers; the System Sheet and the Service Portal folder stay private; the tabs
  only the script writes are protected. Run it after any change to Leaders, Owning organizations,
  Coordinators or Confidential. Read its **Problems** (usually an address with no Google account).
- **Install triggers**: (re)installs the 10-minute, hourly and 2 am jobs, one trigger per request
  form, and (2.10) two change triggers (Service Sheet and System Sheet) and one Make opportunity
  trigger per request sheet whose kind has an **Opportunity category**. Google allows 20 triggers,
  so it makes them in this order: the three jobs, the two change triggers, the request form triggers
  (kinds not Archived first), then the Make opportunity triggers. Its message names whatever didn't
  fit (and Check health does too): a Make opportunity trigger left out only means the hourly job
  makes that draft, but answers to a form with no trigger wait in the form, not filed, so archive
  request kinds you no longer use and run Install triggers again. Run it once at setup, after adding a request kind, after
  a new version that says so, and whenever Check health says a trigger or job is missing. Always
  signed in as the shared account.
- **Make hub files**: writes the page files and the `hub-sections.html` part, with the ward's
  settings filled in, into a Drive folder for the hub owner. Run it after a new version, and after
  changing any setting the hub's files carry (see *When a change takes effect*). Its message says
  whether the Christmas card is in it.
- **Send leader links now**: emails a leader link to every Leaders row with **Send leader link**
  ticked, now instead of within 10 minutes.
- **Check health**: one OK or PROBLEM line per part (settings, web app, hub, triggers and jobs, forms,
  approvers, alerts, test mode, theme, sign-in, email left, Outbox, time zone). Run it after any change
  and before going live. The same checks run every night, and the PROBLEM lines are emailed to the
  **admin_alerts_to** people.
- **Show sign-in secret**: shows the Google sign-in secret (making it if needed) to paste into the
  sign-in project. Only needed for Google sign-in.

---

## 9. Common recipes

**Approvals to the Executive Secretary only.** Settings **default_approvers**: the Executive
Secretary's address (a backup after a comma if you like), each with a Leaders row. Leave every
category's **Approvers** blank, except one that should go to someone else (e.g. meals to the Relief
Society president). From the next sign-up on, *Waiting for approval* emails go only to them; the
bishopric and the organization's leaders can still approve from the leader page.

**Alerts to the Executive Secretary's home address.** Settings **admin_alerts_to**:
`exec.home@example.test`. Run Check health: no *admin_alerts_to* PROBLEM line means it was taken.

**Test before going live.** Settings **test_mail_only**: your address first, then any test
addresses. Test. Then run Check health until the *Outbox* line says *0 waiting*, empty the cell, and
run Check health again: the *Test mode* line is gone.

**The Christmas card on the hub.** On: the **christmas-giving** row has a form and isn't Archived,
and both **christmas_card_from** / **christmas_card_to** hold month-days (e.g. `12-01` and `01-06`).
Off: empty both dates. Either way, run **Make hub files** and give the hub owner the new
`hub-sections.html` part. The Service Opportunities page's own card is the row's **On Serve page**
box, separately.

**Hiding a category until it's needed.** Opportunity category: tick **Archived**; it leaves the
New opportunity picker (opportunities already made stay). Untick it when you need it again. Request
kind: tick **Archived** (it leaves the Forms tab) **and** turn off **Accepting responses** in the form,
since old links still work.

**Washing out the band picture** (from 2.10). Settings **theme_background_fade**: `50%` (up to
`90%`; blank or `0` is the picture as it is). Run **Make hub files** and give the hub owner the new
files.

**Moving the band picture so the right part shows** (from 2.9.2). Settings
**theme_background_position**: `bottom` (or `top`, or a percent like `85%`). Run **Make hub files**
and give the hub owner the new files; the script's own pages change at once.

**A new leader.** Add their Leaders row (Name, Email, Calling, Organization, the right boxes), tick
**Send leader link**, and run **Sync sharing**. The link arrives within 10 minutes.

**A released leader.** Delete their Leaders row (their links stop at once; within 2 minutes if the
change triggers aren't installed), take their address out
of any Categories **Coordinators**, **Approvers**, **Also warn**, **Notify** and **Sign-up notices
to**, and out of Settings **default_approvers** / **admin_alerts_to**, then run **Sync sharing**.

**A new request kind** (e.g. Lend a hand). Add a Request row: Id `lend-a-hand`, Name, Icon, Kind
`Request`, Owning organizations, Notify (e.g. `Owners, Coordinators`). If it should become
opportunities, add an Opportunity row too (e.g. Id `lend-a-hand-service`) and type that Id in the
request row's **Opportunity category**. Then run **Set up**, **Install triggers** and **Sync
sharing**. The form appears on every leader's Forms tab.

**Meal coordinators.** Put the coordinators' addresses in **Coordinators** on all four meals rows
(both request kinds and both opportunity categories), give each a Leaders row (Organization Relief
Society, **Coordinator** ticked) and a leader link, put their Google Group in **Sign-up notices
to** on both opportunity rows, and run **Sync sharing**.
