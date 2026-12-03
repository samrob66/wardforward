# Service Portal setup guide (phase 2)

For the Executive Secretary. Everything happens in a web browser: no command line, no installs.
It takes about two hours the first time. Do each numbered step in order; each one is a single
action and says what you should see.

**Already running phase 1?** Don't start over: follow **section 11, Upgrading from phase 1**,
then the test checklist in section 9.

The examples use an invented ward, **Riverbend 1st Ward (example)**, with the short prefix
**rb1**. Use your own ward's details where the examples show Riverbend's.

**Every setting and column, explained:** `SETTINGS-MANUAL.md` (beside this guide) has one entry each.

What you are building:

- a **Service Sheet** (a Google Sheet) with the portal's script inside it;
- a public **Service Opportunities** page where members sign up, one short Google Form per
  kind of request (shared only by leaders, from the leader page's **Forms** tab, after they
  have talked with the member: there is no public Request Help page), and a **leader page**
  where leaders create opportunities, approve first-time volunteers, see who signed up and send
  request forms;
- a **My sign-ups** page each volunteer reaches from their emails;
- private **request folders**, one per kind of request, that only the right leaders can open;
- optionally, a small **sign-in project** so leaders can sign in with their Google account
  instead of using an emailed link (section 12, after everything else works).

How a volunteer is known (no Google account needed):

- **First time**, the sign-up waits. The volunteer gets a *Please confirm your email* message
  and clicks **Confirm my address**. Then a leader of the organization whose opportunity they
  first signed up for (or the bishopric) sees them under **Waiting for approval** (or on the
  post itself, on the person's line), checks the ward directory, and clicks **Approve** or
  **Decline**. The leader's name and the time are recorded.
- **Approved volunteers and leaders** count at once. Their confirmation email carries the
  private details (an address, a gate code), a **See all your sign-ups** button (My sign-ups)
  and, below it, a plain *Can't make it? Cancel my sign-up* link.
- **The page never says which of these happened.** Every sign-up answers *Thanks. Check your
  email to finish or see your sign-up.* so nobody can learn anything about an address by typing
  it. The email tells the real owner.

> **If you already run 2.13**, 2.13.1 makes a meals request answered *Both Mom & Dad* (or any
> answer with the word *Both*, in any capitals, e.g. *Both of us*) coordinate with both people: the
> draft from **Make opportunity** names both, with both phones in Private details and both emails in
> **Family emails**. Before, such an answer named nobody. Do this once, signed in to the shared
> account in a private window:
> 1. Paste the new main `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` and the sign-in project haven't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Set up** once (it rewrites the **Coordinate with** column's note on the
>    meals request sheets). Your rows are kept.
> 4. If you changed *Who should the sisters coordinate with?* to multiple choice, make **Other** a
>    plain choice spelled `Other` (not Google Forms' write-in *Other:* option, which sends the
>    typed text instead) and keep the questions `Other contact: name` and `Other contact: phone`.
> 5. No page changes, but the leader page's Help is built from the guides: run **Service Portal >
>    Make hub files** and give the hub owner the new `leader.html` if you want its Help to have the
>    new line (the other pages are unchanged).
> 6. If Settings **leader_guide_url** or **settings_manual_url** points to a PDF, remake it from
>    the new `LEADER-GUIDE.md` / `SETTINGS-MANUAL.md` and replace the file it points to.

> **If you already run 2.12.4**, 2.13 makes **Copy for email** copy a formatted email (bold
> title, the category's picture, the public note, bold **When:** and **Sign up:** with the link,
> then the category's sign-off) and lets a meals draft from **Make opportunity** start with a
> greeting naming the family. It adds two Categories columns, **Email sign-off** and **Greeting
> template**. Do this once, signed in to the shared account in a private window:
> 1. Paste the new main `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` and the sign-in project haven't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Set up** once (or just open the leader page: the upgrade adds the two
>    columns by itself). Your Categories rows are kept.
> 4. On the meals rows (**meals-new-moms**, **meals-hardship**), fill in **Email sign-off** (e.g.
>    `Questions? Just click "reply." Thank you!`, then Ctrl+Enter, then `The service committee`)
>    and **Greeting template** (e.g. `{names} just welcomed their sweet baby! Let's show them love
>    and support by dropping off some meals.`). Other opportunity rows may have an Email sign-off
>    too. See `SETTINGS-MANUAL.md`.
> 5. Run **Service Portal > Make hub files** and give the hub owner the new `leader.html` (the
>    other pages are unchanged).
> 6. To check: on the leader page, open a meals opportunity, **•••** > **Copy for email**, and
>    paste into a new Gmail message: the picture, bold title and labels, and the link come through.
> 7. If Settings **leader_guide_url** or **settings_manual_url** points to a PDF, remake it from
>    the new `LEADER-GUIDE.md` / `SETTINGS-MANUAL.md` and replace the file it points to.

> **If you already run 2.12.3**, 2.12.4 fixes the leader page's **When** for a draft with no
> dates yet: a meals draft from **Make opportunity** (and any other draft with no dates) now opens
> on **Pick days** instead of **Once**, and **Pick days** is now the first of the three choices:
> **Pick days**, **Once**, **Every week**. A post with one date still opens on **Once**. Only the
> leader page changes; nothing in the sheets changes, so no Set up or Install triggers is needed.
> Do this once, signed in to the shared account in a private window:
> 1. Paste the new main `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` and the sign-in project haven't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Make hub files** and give the hub owner the new `leader.html` (the
>    other pages are unchanged).
> 4. To check: open a meals draft on the leader page, then **•••** > **Edit** (or **Add dates**).
>    Under **When**, **Pick days** is selected and is the first of the three choices.
> 5. If Settings **leader_guide_url** points to a Leader Guide PDF, remake that PDF from the new
>    `LEADER-GUIDE.md` (the When choices changed) and replace the file it points to.

> **If you already run 2.12.2**, 2.12.3 fixes the leader page's tab bar along the bottom: the
> small print (*This page is an independent tool…*) no longer shows through the tab names and the
> **+ New** button, and it now scrolls up clear of the bar, on phones and computers. The tabs are
> also in a new order: **Opportunities**, **New**, **Short soon**, **Volunteers**, **Waiting**,
> **Forms** (leaders who don't see Waiting or Short soon keep the same order without them). Only
> the leader page changes; nothing in the sheets changes, so no Set up or Install triggers is
> needed. Do this once, signed in to the shared account in a private window:
> 1. Paste the new main `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` and the sign-in project haven't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Make hub files** and give the hub owner the new `leader.html` (the
>    other pages are unchanged).
> 4. To check: open the leader page on a phone and scroll to the bottom. The small print sits
>    above the tab bar and never shows through it, and the tabs read Opportunities, New, Short
>    soon, Volunteers, Waiting, Forms (the ones you can see).
> 5. If Settings **leader_guide_url** points to a Leader Guide PDF, remake that PDF from the new
>    `LEADER-GUIDE.md` (the tab order changed) and replace the file it points to.

> **If you already run 2.12.1**, 2.12.2 fixes ticking **Make opportunity** on a request sheet: the
> draft now appears within a few seconds, as 2.10 meant, instead of waiting for the hourly job (the
> System Log showed *request edit error … Tab "Posts" is missing*). Nothing in the sheets changes,
> so no Set up, Install triggers or Make hub files is needed. Do this once, signed in to the shared
> account in a private window:
> 1. Paste the new main `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` and the sign-in project haven't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. To check: tick **Make opportunity** on a request row. Within a few seconds **Posted as** says
>    *Draft made …* and the Draft is on the Posts tab; the System Sheet's **Log** has no
>    *request edit error*. (Delete the test Draft afterwards.)

> **If you already run 2.12**, 2.12.1 keeps saved leader pages working: a leader's sign-in on a
> device (and their emailed link) now keeps working as long as it is used at least once every 90
> days, a leader can be signed in on up to 10 devices (an 11th signs out the one used longest
> ago), and a device whose sign-in has ended says *This device was signed out. Sign in again to
> keep going.* above **Sign in with Google**. The sign-in page no longer offers *Use a different
> account* (Google ignores it and keeps the browser's first account); it shows a *Wrong account?*
> note instead, and the leader page names the address Google gave when it isn't on the Leaders
> tab. A new Settings row, **sheet_viewers**, lists helpers who only read the Service Sheet, so
> Sync sharing keeps them instead of removing them. Do this once, signed in to the shared account
> in a private window. Nothing you typed changes:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. If you set up Google sign-in (section 12): open the sign-in project, paste the new
>    `dist/signin/Code.gs` over its `Code.gs` and Save (its `appsscript.json` hasn't changed),
>    then **Deploy > Manage deployments > pencil > Version: New version > Deploy** there too. Its
>    **SIGNIN_URL** Script Property is no longer used; you may delete it.
> 4. Run **Service Portal > Set up** once. It adds the Settings row **sheet_viewers**, blank, as
>    plain text, with its note (hover the key). (The portal also does this by itself the next
>    time a page or the ten-minute job asks the script for anything.) Optional: type a helper's
>    address there, then run **Service Portal > Sync sharing**.
> 5. Run **Service Portal > Make hub files** and give the hub owner the new `leader.html` (the
>    other pages are unchanged).
> 6. Check each leader's Leaders-tab **Email**: for **Sign in with Google** it must be their
>    Google account's **main** address. Google gives the sign-in page only that one, so an alias
>    (e.g. the same name at a second domain) won't match, and the leader page then says *Google
>    signed you in as <main address>, which isn't on the ward leader list*. Put the main address
>    in **Email** (their emailed links follow it).
> 7. Send the leaders the new LEADER-GUIDE (*Signing in*): bookmark the leader page; it stays
>    signed in while it is used.

> **If you already run 2.11.1**, 2.12 adds Help to the leader page: a **?** button at the top of
> every screen (and on the sign-in screen) opens the Leader Guide inside the page, with a search
> box, sections that open and close, and a list of contents; the bishopric also get the Settings
> manual (`SETTINGS-MANUAL.md`). Small **?** links beside Show on Service Opportunities page, the Discord line, Progress,
> Waiting, the Pre-approve list and the Forms tab open Help at the right place. Help comes from
> the guides themselves, so it always matches them. Do this once, signed in to the shared account
> in a private window. Nothing you typed changes:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed, and the sign-in project is unchanged.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Set up** once. It adds two Settings rows, **leader_guide_url** and
>    **settings_manual_url**, blank, as plain text, with their notes (hover the key). (The portal
>    also does this by itself the next time a page or the ten-minute job asks the script for
>    anything.)
> 4. Optional: save the Leader Guide and the Settings manual (`SETTINGS-MANUAL.md`) as PDFs in the Service Portal's
>    Drive folder, shared with leaders, and paste each file's link (**Share > Copy link**) into its
>    row. Help then ends with *Print or download: Leader Guide (PDF)* and, for the bishopric,
>    *Settings manual (PDF)*. Blank rows show no line. Run **Service Portal > Check health**: a
>    *leader_guide_url* or *settings_manual_url* PROBLEM line means the link isn't a plain
>    `https://` one.
> 5. Run **Service Portal > Make hub files** and give the hub owner the new `leader.html` (the
>    other pages are unchanged).
> 6. Try it: open the leader page, tap **?** at the top, and search *Discord*.

> **If you already run 2.11**, 2.11.1 can put a wide picture across the top of the leader page
> (a new Settings row, **leader_banner_url**), and every hub page gets a small line at the top
> back to the hub's home page, e.g. *Riverbend 1st Ward links › Service Opportunities* (it uses
> Settings **hub_url**, which you already have). Both are drawn only when their setting is set: with
> **leader_banner_url** blank and no **hub_url**, every page is exactly as before. Do this once,
> signed in to the shared account in a private window. Nothing you typed changes, and the sign-in
> project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Set up** once. It adds the **leader_banner_url** row, blank, as plain
>    text at the bottom of the Settings tab, with its note (hover the key). (The portal also does
>    this by itself the next time a page or the ten-minute job asks the script for anything.)
> 4. For the banner: make a 4:1 picture (2400 × 600 or 1600 × 400 pixels; the whole picture
>    shows, so words may sit anywhere), have the hub owner put it in the hub's `pictures/` folder,
>    and paste its full address into Settings **leader_banner_url**, e.g.
>    `https://rb1.example.test/links/pictures/leaders.png`. Run **Service Portal > Check health**:
>    a *leader_banner_url* PROBLEM line means the address isn't a plain `https://` one.
> 5. Run **Service Portal > Make hub files** and give the hub owner the five page files
>    (`serve.html`, `post.html`, `confirm.html`, `leader.html`, `me.html`) to replace the hub's
>    copies (section 6, steps 1–3). The hub section (`hub-sections.html`) hasn't changed.
> 6. Try it: open the hub's leader page; the picture is across the top. Open Service
>    Opportunities from the hub; the top line reads *<ward> links › Service Opportunities*, and
>    tapping its first part goes back to the hub's home page.
>
> Coming from before 2.11: do the 2.11 box (below) first; its steps 1–2 cover steps 1–2 here,
> and its Make hub files step can wait for step 5 here.

> **If you already run 2.10.3**, 2.11 adds **Copy for Discord** and **Copy for email** to an
> opportunity's **•••** menu on the leader page: a ready-made message to paste into an
> organization's Discord channel or a ward email, then *Did you post it?* ticks the post's
> checklist. It can also post each new opportunity to an organization's own Discord channel by
> itself and keep its spots up to date as people sign up (section 13; optional, off until you set
> it up; read its *Not ready means not posted, for good* paragraph first). Do this once, signed in to the shared account in a private window. Nothing you typed
> changes, and the sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Reload the Service Sheet so its **Service Portal** menu shows the two new items, then run
>    **Service Portal > Discord: list channels** once. If Google asks for permission, click
>    through and **Allow** (the portal may now send messages to Discord). The list shows each
>    opportunity category as *not set*.
> 4. Run **Service Portal > Set up**. It adds the **Discord message** column at the end of the
>    **Posts** tab (the script fills it; leave it alone) and rewrites the notes on Settings
>    **discord** and the Categories **Discord** header (hover them). (The portal also does this by
>    itself the next time a page or the ten-minute job asks the script for anything.)
> 5. Run **Service Portal > Make hub files** and give the hub owner `leader.html` to replace the
>    hub's copy (section 6, steps 1–3). The four other page files changed only in a shared part
>    they don't use, so replacing all five is fine too. The hub section (`hub-sections.html`)
>    hasn't changed.
> 6. Try it: open an opportunity on the leader page and tap **•••** > **Copy for Discord**.
>    *Copied.* and *Did you post it?* appear; paste into a note to see the message, then tap
>    **Not yet**. Nothing is posted to Discord until you follow section 13.
>
> Coming from before 2.10.3: do the 2.10.2 box (below) first; its steps 1–2 cover steps 1–2
> here, and its Make hub files step can wait for step 5 here.

> **If you already run 2.10.2**, 2.10.3 puts an opportunity's **Public note** (the greeting, e.g.
> *Let's show them love and support by dropping off some meals!*) right under the organization
> line at the top of the opportunity page, before the meal details (Allergies, Favorite foods,
> Serves and so on), instead of at the bottom just above **Sign up**. It also spells the meal
> label **Favorite foods** the US way (on the opportunity page and the leader page's form). Do
> this once, signed in to the shared account in a private window. Nothing you typed changes,
> nothing in the sheets changes, and the sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Make hub files** and give the hub owner **all five page files**
>    (`serve.html`, `post.html`, `confirm.html`, `leader.html`, `me.html`) to replace the hub's
>    copies (section 6, steps 1–3). The hub section (`hub-sections.html`) hasn't changed.
> 4. Try it: open a meal opportunity from the Service Opportunities page. The greeting is right
>    under the organization line, above **Allergies**, and the next row says **Favorite foods**.
>
> Coming from before 2.10.2: do the 2.10.1 box (below) first; its steps 1–2 cover steps 1–2
> here, and its Make hub files step can wait for step 3 here.

> **If you already run 2.10.1**, 2.10.2 moves the small square on the Service Opportunities card:
> it is now cut from the left part of the Categories **Picture**, about a fifth of the way in,
> where the drawing is, instead of from the centre (the wide strip at the top of a post is
> unchanged). It also gives the pages an icon: a new Settings row, **theme_icon_url**, puts the
> ward's icon on the browser tab and on a phone's home screen when a leader adds the page there,
> and the **Allergies** row on meal opportunities is now gold (`#f2d884`) instead of pale red.
> Do this once, signed in to the shared account in a private window. Nothing you typed changes,
> and the sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. The version has changed, so the portal upgrades itself the next time a page asks the script
>    for anything or the ten-minute job runs (a page that has only just opened may not have yet).
>    It adds the **theme_icon_url** row, blank, as plain text at the bottom of the Settings tab
>    (or run **Service Portal > Set up** to add it now) and rewrites the note on the Categories
>    **Picture** header (hover it: it now says to put the drawing on the left). Check the row is
>    there before step 4.
> 4. Make the icon: a square PNG at least 180 × 180 pixels with a solid background (not
>    transparent: an iPhone fills transparent corners with black). Put it on the hub next to the
>    background picture, and type its full address in Settings **theme_icon_url**, e.g.
>    `https://rb1.example.test/icon-180.png`. (Leave it blank for no icon.) Run **Check health**:
>    a *theme_icon_url* PROBLEM line means the address isn't a plain `https://` one.
> 5. Run **Service Portal > Make hub files** and give the hub owner **all five page files**
>    (`serve.html`, `post.html`, `confirm.html`, `leader.html`, `me.html`) to replace the hub's
>    copies (section 6, steps 1–3). The hub section (`hub-sections.html`) hasn't changed.
> 6. Try it: open the Service Opportunities page from the hub. Each card's small square now shows
>    the drawing (pictures need not be remade), and the browser tab shows the icon. On an iPhone,
>    open the leader page from the hub and use **Share > Add to Home Screen**: the icon is on the
>    home screen. Open a meal opportunity: its **Allergies** row is now gold (`#f2d884`).
>
> Coming from before 2.10.1: do the 2.10 box (below) first; its steps 1–2 cover steps 1–2 here,
> and its Set up and Make hub files steps can wait for steps 3–5 here.

> **If you already run 2.10**, 2.10.1 tidies the leader page's **Volunteers** tab: no **Sort**
> box, the status buttons wrap onto a second line on a phone, and each person is one line (name,
> mark and, for the bishopric and the approvers, the address). Tap a name to open it: their
> upcoming and past sign-ups (only on opportunities that leader can see), first sign-up, who
> decided, children, the whole address and the buttons. Categories pictures are now 1600 × 400
> (the size of a Google Forms header picture). Do this once, signed in to the shared account in a
> private window. Nothing you typed changes, and the sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Open the Service Sheet and run **Service Portal > Set up** once. It only rewrites the note on
>    the Categories **Picture** header (hover it: it now gives the 1600 × 400 size). The version
>    hasn't changed, so the upgrade won't do this for you.
> 4. Run **Service Portal > Make hub files** and give the hub owner **all five page files**
>    (`serve.html`, `post.html`, `confirm.html`, `leader.html`, `me.html`) to replace the hub's
>    copies (section 6, steps 1–3). The hub section (`hub-sections.html`) hasn't changed.
> 5. Pictures made for the old, taller box now show as a thinner strip (the middle of the
>    picture). Make each Categories **Picture** again at 1600 × 400 pixels with the drawing on the
>    left and any words on the right (the Service Opportunities card shows a small square cut
>    from the left part, about a fifth of the way in), put it
>    back on the hub at the same address, and it shows at once.
> 6. Try it: open the leader page from the hub on a phone, tap **Volunteers**, tap a name: their
>    sign-ups open under it; tap it again to close it.
> 7. Send the leaders the new LEADER-GUIDE (*Volunteers*).
>
> Coming from before 2.10: do the 2.10 box (below) first; its steps 1–2 cover steps 1–2 here.

> **If you already run 2.9.2**, 2.10 makes every page answer faster: the portal reads each tab
> once per visit, keeps Settings, Leaders, Categories and its link checks for up to 2 minutes
> between visits, writes its Log in one go, and the leader page opens with one call and shows
> the list it saw last while it updates. Emails to leaders (someone waiting for approval, a post
> fully filled, a cancellation) and the family's sign-up notices now go out with the
> ten-minute job, up to 10 minutes later. Ticking **Make opportunity** makes the draft within
> seconds. And four small things: two lines under **Show on Service Opportunities page** say what
> it means, a new opportunity's **When** starts on **Pick days**, a meals draft's public note
> starts blank, and a small **Leader sign-in** link sits at the foot of the hub's Service
> Opportunities section and of the Service Opportunities page. One new Settings row,
> **theme_background_fade**, washes out the band picture. Do this once, signed in to the shared
> account in a private window. Nothing you typed changes, and the sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Open the Service Sheet and run **Service Portal > Install triggers** (section 5). It now
>    also makes two change triggers (one on the Service Sheet, one on the System Sheet: when you
>    edit Settings, Leaders, Categories or the System Sheet by hand, the pages use the change at
>    once instead of within 2 minutes) and one **Make opportunity** trigger on each request sheet
>    whose kind has an **Opportunity category**. If Google asks you to allow the script again,
>    allow it. Its message says how many it made (about 14 to 16 triggers in all for most
>    wards; Google allows 20, and any Make opportunity trigger past that is left out: the hourly
>    job makes those drafts).
> 4. The first job or page visit adds the Settings row **theme_background_fade**, blank, as
>    plain text (or run **Service Portal > Set up** to add it now). Blank (or `0`) shows the
>    picture as before. To wash it out, type a percent from `0%` to `90%`; `50%` is a good start
>    (section 6, step 8). Check health says PROBLEM for any other value, and the picture then
>    shows as it is.
> 5. Run **Service Portal > Make hub files** and give the hub owner **all six files** (the five
>    pages and `hub-sections.html`, which now has the **Leader sign-in** link at its foot) to
>    replace the hub's copies (section 6, steps 1–3). Run it again after any change to
>    theme_background_fade.
> 6. Run **Service Portal > Check health**: the **Triggers** line is OK and says
>    *gpOnSheetChange 2 of 2* and *gpOnRequestEdit n of n* (one per request sheet whose kind has
>    an Opportunity category: Moving and the meals kinds, so usually 3, or 4 with the old 2.6
>    Meals sheet).
> 7. Try it: click **Leader sign-in** on the hub. A leader on the Leaders tab gets in from there
>    (**Sign in with Google** when signin_url is set, or **Email me a leader link**);
>    **Service Portal > Send leader links now** still sends links too. Open the leader page twice:
>    the second time the list shows at once, marked *Updating…*. On a test request row tick
>    **Make opportunity**: within a few seconds **Posted as** says *Draft made …*. Then delete the
>    test draft's post (Cancel this opportunity) and the test request row.
> 8. Send the leaders the new LEADER-GUIDE (*Getting in*, *Faster pages*, *Emails to leaders come
>    within 10 minutes*).
>
> Coming from before 2.9.2: do the 2.9.2 box (below) first; its steps 1–2 cover steps 1–2 here.

> **If you already run 2.9.1**, 2.9.2 makes every button that waits on the portal show it is
> working: it greys out, shows a small turning ring (a still, dotted one for people who turn
> animation off) and says what it is doing (*Publishing…*, *Saving…*, *Approving…*,
> *Confirming…*, *Signing up…*, *Sending…*, *Working…*), so nobody clicks twice; after 8
> seconds it adds *still working…*. It also adds a Settings row, **theme_background_position**,
> that chooses which part of the background picture shows in the band across the top of every
> page. Do this once, signed in to the shared account in a private window. Nothing you typed
> changes, and the sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Open the Service Sheet. The first job or page visit adds the Settings row
>    **theme_background_position**, blank, as plain text (or run **Service Portal > Set up** to
>    add it now). Blank shows the middle of the picture, as before. To see more of the bottom of
>    the picture (the lambs, say), set it to `bottom`, or a percent such as `85%` (`0%` is the
>    top, `100%` the bottom); `top` and `center` work too (section 6, step 8). Check health says
>    PROBLEM for any other value, and the page then shows the middle.
> 4. Run **Service Portal > Make hub files** and give the hub owner **all five page files**
>    (`serve.html`, `post.html`, `confirm.html`, `me.html`, `leader.html`) to replace the hub's
>    copies (section 6, steps 1–3). The hub section (`hub-sections.html`) hasn't changed. Run it
>    again after any change to theme_background_position.
> 5. Open the leader page from the hub, start a test opportunity and click **Publish** once: the
>    button greys out with the ring and *Publishing…* until the answer comes. Then Cancel the
>    test opportunity. Check the band at the top shows the part of the picture you chose.
> 6. Send the leaders the new LEADER-GUIDE (*Buttons show they are working*).
>
> Coming from before 2.9.1: do the 2.9.1 box (below) first; its steps 1–2 cover steps 1–2 here.

> **If you already run 2.9**, 2.9.1 keeps every answer on a request form, also answers to
> questions you add to a form yourself, and Set up no longer changes a form's title or
> description (they are yours to edit in Google Forms, like the header picture). Do this once,
> signed in to the shared account in a private window. Nothing in the sheets changes, and the
> sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.) From then on an answer to a question the portal doesn't
>    read lands in a column of its own at the end of the request sheet (section 10, *Your own
>    questions on a request form*).
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**. (Check health says *The web app is an
>    older version* until you do.)
> 3. Nothing else is needed: no Set up, no Make hub files. Running Set up stays safe: it never
>    touches a form's title, description, questions or picture.
> 4. Your forms keep the titles they have now (forms made before 2.9.1 were titled
>    *<Name> — <ward name>* unless you changed them). New forms get the Categories **Name** only.
>    To rename one, rename it in Google Forms **and** change its Categories **Name** to match
>    (section 10, *Renaming a request form*).
> 5. Optional: bring the Christmas coordinators' own questions into the portal's giving form and
>    rename it (section 10, *Moving a separate form's questions into a portal form*).
> 6. Send the leaders the new LEADER-GUIDE (*Answers to questions you added*).
>
> Coming from before 2.9: do the 2.9 box (below) first; its steps 1–2 cover steps 1–2 here.

> **If you already run 2.8.2** (or any earlier 2.x), 2.9 restyles the hub's Service
> Opportunities part in the hub page's own card style and adds an **Offer to give at Christmas**
> card beside it in the Christmas season. Do this once, signed in to the shared account in a
> private window. Nothing you typed changes, and the sign-in project is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Open the Service Sheet. The first job or page visit adds two Settings rows,
>    **christmas_card_from** (`11-15`) and **christmas_card_to** (`12-25`) (or run **Service
>    Portal > Set up** to add them now). They are the first and last day, as month-day, that
>    the hub shows the Christmas card. Change them if you like (the last day may be in January,
>    e.g. `01-06`), or empty both for no Christmas card on the hub.
> 4. Run **Make hub files**. Its message says whether `hub-sections.html` has the Christmas
>    card and its dates (it has one when the **christmas-giving** row has a form and is not
>    Archived; **On Serve page** does not matter for the hub).
> 5. Give the hub owner the new `hub-sections.html`. They replace the old Service Portal part
>    of `index.html`, everything from `BEGIN` to `END`, with the new one (section 6, step 3).
>    No page file changed.
> 6. Check: on a computer, the hub's home page shows SERVICE OPPORTUNITIES over two cards in
>    season (*Ways to serve in …* and the red *Offer to give at Christmas*), as wide as Ward
>    Links and Interviews together, and one centred card out of season; on a phone the cards
>    stack. **Show QR Code** on the Christmas card opens the giving form's code.
> 7. **Check health**: no line about the Christmas dates. After Make hub files there is an
>    **OK Hub Christmas card** line (when the hub part has a Christmas card; otherwise there
>    is no line).

> **If you already run 2.8.1** (up to 5 devices), 2.8.2 makes the leader page remember the
> leader on each device: a bare visit to `leader.html` opens their page, the link leaves the
> address bar, each device takes one of the 5 slots with a sign-in of its own (even one emailed
> link opened on two devices), the main tabs say **Signed in as** the leader, and the ••• menu
> gets **Sign out on this device** (for a shared computer). Do this once, signed in to the shared account in a private
> window. Nothing in the sheets changes, every leader link keeps working, and the sign-in
> project (`dist/signin/`) is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.) It adds the **Sign out on this device** action.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Make hub files** and give the hub owner the new `leader.html` (section 6, steps
>    1–3). Remembering works best there; the script's own page (`…/exec?page=leader`) may not
>    remember anyone. The remembered sign-in can be read by any page on the hub's web address,
>    so keep the hub's GitHub account for the hub only (or give the hub its own domain) and add
>    no third-party scripts (analytics, widgets) to any page there (section 6).
> 4. Run section 12's **Remembered**, **One device, one slot** and **Sign out on this device**
>    tests, then send the leaders the new LEADER-GUIDE (*This device remembers you*, *On a
>    shared computer*). Tell them: on a shared computer, get in with **Sign in with Google**
>    (it leaves no link behind); if they opened their emailed link there, **Sign out
>    everywhere** when done, or clear that browser's history (the emailed link keeps working
>    and the history holds it). A device's sign-in from an emailed link lasts no longer than
>    that link.
> Coming from 2.8: this box covers 2.8.1 too (the steps are the same); also run section 12's
> **Up to 10 devices** test (*Up to 5 devices* before 2.12.1).

> **If you already run 2.8** (Google sign-in), 2.8.1 keeps a leader signed in on up to 5
> devices instead of one. Do this once, signed in to the shared account in a private window.
> Nothing in the sheets changes, every leader link keeps working, and the sign-in project
> (`dist/signin/`) is unchanged:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Make hub files** and give the hub owner the new `leader.html` (section 6, steps
>    1–3). Only its **Sign out everywhere** question changed (it now says every device).
> 4. Run section 12's **Up to 10 devices** test (*Up to 5 devices* before 2.12.1), then send the
>    leaders the new LEADER-GUIDE (*Up to 10 devices*).

> **If you already set up before 2.8** (before leaders could sign in with Google), do this once,
> signed in to the shared account in a private window. Nothing you typed changes, and every
> emailed leader link keeps working:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save. (Its
>    `appsscript.json` hasn't changed.)
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Set up**. It adds the Settings row **signin_url** (blank) and makes
>    the sign-in secret once (kept in the script's own properties, never in a sheet). Reload the
>    Service Sheet: the menu now ends with **Show sign-in secret**.
> 4. Run **Make hub files** and give the hub owner the new `leader.html` (section 6, steps
>    1–3). It is the page that takes the leader in after Google sign-in and shows the **Sign in
>    with Google** button.
> 5. Optional: set up Google sign-in (section 12). Until you do, leaders see no difference.
> 6. When section 12's test passes, send the leaders the new LEADER-GUIDE (*Getting in*).

> **If you already set up before 2.7** (before the Forms tab: no public Request Help page, and
> two meals forms instead of one), do this once, signed in to the shared account in a private
> window. Nothing you typed is removed:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Set up**. It adds two Categories rows, **Meals for New Moms &
>    Dads** (`meal-baby-request`) and **Meals for Members in Hardship**
>    (`meal-hardship-request`), and makes their two forms, folders and month sheets. It ticks
>    **Archived** on the old **Meals** row (`meal-request`): its form is no longer offered, but
>    its folder, its sheet and the requests already in it stay (Make opportunity still works on
>    them, and they are removed 30 days after they close, as always). It ends by listing every
>    request form's link.
> 4. In **Categories**, type the three meal coordinators' emails in **Coordinators** on the two
>    new rows (as on the old Meals row).
> 5. Run **Service Portal > Install triggers** (the two new forms need their triggers) and
>    **Sync sharing** (the coordinators get the two new folders).
> 6. **Header pictures:** open each new form in Google Forms and add its header picture by
>    hand (section 6, step 9). Set up never touches a form again once it exists, so the
>    picture stays.
> 7. Run **Make hub files** and give the hub owner the new `serve.html`, `leader.html`, the
>    other page files and the new `hub-sections.html` part (section 6, steps 1–3). The Service
>    Requests card is gone from the hub part, so the hub owner replaces the old part between
>    `BEGIN` and `END`, and **deletes `help.html`** from the hub. Make hub files also moves the
>    old `help.html` in its Drive folder to the Trash.
> 8. Settings **help_short_link** is no longer used: leave the row or clear it (nothing reads
>    it). If you made a `<prefix>Help` short link on app.zippa.run, delete it or point it at
>    `serve.html`. The Categories column **On Help page** is no longer used either; leave it.
> 9. Optional: archive request kinds you no longer want leaders to send (tick **Archived**),
>    e.g. **Other help** or a hand-added kind.
> 10. Send the leaders the new LEADER-GUIDE (*Request forms*).
>
> If your ward is also before 2.6, do that box too (below); this box's Set up covers its rows.

> **If you already set up before 2.6** (before Meals for new parents and members in hardship),
> do this once, signed in to the shared account in a private window:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**.
> 3. Run **Service Portal > Set up**. It adds two Categories columns (**Picture**, **Sign-up
>    notices to**), nine Posts columns (Show on Serve, the meal fields, Family emails,
>    Progress), and four Categories rows: the **Meals for New Moms & Dads** and **Meals for
>    Members in Hardship** request kinds (2.7) and the **Meals for New Moms** and **Meals for
>    Members in Hardship** opportunity categories. It makes the two meals forms, their Requests
>    folders and month sheets, and adds a note on every new header. Your old **Meals**
>    opportunity row stays as it is.
> 4. Fill in the meals rows as in section 3, step 6 (*Meals*): the three meal coordinators in
>    **Coordinators** on all four rows (and a **Leaders** row each), the coordinators' Google
>    Group in **Sign-up notices to** on the two opportunity rows, and a **Picture** for each.
> 5. Run **Service Portal > Install triggers** (the meals forms need their triggers) and **Sync
>    sharing** (the coordinators get the meals folders).
> 6. Run **Make hub files** and give the hub owner the new page files (section 6, steps 1–3).
> 7. Send the leaders and coordinators the new LEADER-GUIDE (*Meals*).
>
> If your ward is also before 2.5, do that box too (below).

> **If you already set up before 2.5** (before the new look: the picture as a band across the
> top, tabs along the bottom of the leader page, Every week / Pick days with Change and skip),
> do this once, signed in to the shared account in a private window. Nothing in the Sheet
> changes: no new tab, column or Settings row, and Set up isn't needed.
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy**. The script's own pages (`…/exec?page=…`)
>    show the new look at once.
> 3. Run **Service Portal > Make hub files** and give the hub owner **all the page files** and
>    the new `hub-sections.html` part (section 6, steps 1–3). The hub's pages change only once
>    they are replaced.
> 4. Optional, for the hub owner: the hub's own QR pop-up can have a **Print** button that makes
>    a one-link poster (section 6, step 10).
> 5. Send the leaders the new LEADER-GUIDE (*Finding your way*, *Create an opportunity*).
>
> If your ward is also before 2.4, do that box too (below).

> **If you already set up before 2.5.2** (when the *needs attention* emails went to both the
> bishop and the Executive Secretary), do this once, signed in to the shared account in a
> private window:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy** (skip if you haven't deployed yet).
> 3. Run **Service Portal > Set up**. It adds a blank **admin_alerts_to** row to Settings. Left
>    blank, the *needs attention* emails now go only to the Leaders row whose Calling is
>    `Executive Secretary` (the bishop only if there is none).
> 4. Optional: type the address(es) that should get them instead in **admin_alerts_to**, e.g.
>    your own. Run **Check health**: no line should mention admin_alerts_to.
>
> If your ward is also before 2.4, do that box too (below).

> **If you already set up before 2.4** (before you could choose who approves first-time
> volunteers, or pre-approve members), do this once, signed in to the shared account in a
> private window:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy** (skip if you haven't deployed yet).
> 3. Run **Service Portal > Set up**. It adds an **Approvers** column (last) to the Categories
>    tab, a **default_approvers** row to Settings, and a **Preapproved** tab to the private
>    System Sheet. All start blank, so approval emails keep going where they go today.
> 4. Choose who approves (section 3, step 6, *Approvers*): type emails in **Approvers** on the
>    Opportunity rows you want, and/or in **default_approvers** in Settings. Give each of those
>    people a **Leaders** row (no role box needed) and send them their leader link (section 7).
> 5. Run **Service Portal > Check health**: no line should say *Approver … is not on the
>    Leaders tab*.
> 6. Optional: pre-approve members you already know (section 3, *The Pre-approve list*). This
>    needs the new leader page (the hub owner's next `leader.html`); until then, skip it.
>
> If your ward is also before 2.3, do that box too (below).

> **If you already set up before 2.3** (before the pages and forms could take the ward's look),
> do this once, signed in to the shared account in a private window:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy** (skip if you haven't deployed yet).
> 3. Run **Service Portal > Set up**. It adds five Settings rows, all blank: **theme_background_url**,
>    **theme_accent**, **theme_font**, **theme_heading_font** and **form_template_url**. Blank
>    keeps today's look.
> 4. Fill them in as in section 6, step 8 (*The ward's look*), and theme the request forms you
>    already have by hand (section 6, step 9).
> 5. Run **Service Portal > Check health**: no line about theme_ or form_template_url should say
>    PROBLEM.
> 6. Only if you already gave the hub owner the hub files: run **Make hub files** and give them
>    all the new page files (section 6, steps 1–3). The hub's pages carry the look only once they
>    are replaced.
>
> If your ward is also before 2.2, do that box too (below).

> **If you already set up before 2.2** (before a request could be turned into an opportunity),
> do this once, signed in to the shared account in a private window:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy** (skip if you haven't deployed yet).
> 3. Run **Service Portal > Set up**. It adds the **Opportunity category** column to the
>    Categories tab (the **moving** row gets `moving-help` if it was blank) and the **Make
>    opportunity**, **Copy contact to private details** and **Posted as** columns to every
>    request sheet.
> 4. In **Categories**, fill in **Opportunity category** for each request kind that may be
>    turned into an opportunity (section 3, step 6), e.g. a **lend-a-hand** request row →
>    `lend-a-hand-service`. If that Opportunity row isn't there yet, add it first: Id
>    `lend-a-hand-service`, Name `Lend a hand`, Kind `Opportunity`, Owning organizations
>    `Relief Society`, Default audiences `Sisters`. Leave Christmas, Other and Christmas giving
>    offers blank.
> 5. Only if you already gave the hub owner the hub files: run **Make hub files** and give them
>    the new `leader.html` (section 6, steps 1–3). It shows the *From a request* label.
> 6. Send the leaders the new LEADER-GUIDE (*Turning a request into an opportunity*).
>
> If your ward is also before 2.1, do that box too (below).

> **If you already set up before 2.1** (before the bishopric could open every request folder,
> Moving included), do this once, signed in to the shared account in a private window:
> 1. Paste the new `Code.gs` over the old one (section 2, steps 12–14) and Save.
> 2. **Deploy > Manage deployments**, select the deployment, click the **pencil**, set
>    **Version** to **New version**, click **Deploy** (skip if you haven't deployed yet).
> 3. Run **Service Portal > Set up**. It sets the **moving** row's **Notify** to
>    `Owners, Coordinators` (only if that cell was blank), so Moving emails keep going to the
>    Elders Quorum and Relief Society leaders and the coordinators, not the whole bishopric.
>    Since 2.9.1 Set up no longer changes a form's wording: if you want the new sentence on the
>    Moving form, type it into that form's description in Google Forms yourself (*Only the
>    bishopric, the Elders Quorum and Relief Society leaders and the people they name see this
>    request.*).
> 4. Run **Service Portal > Sync sharing**. The whole bishopric now gets the Moving folder.
>
> If your ward is also before 1.1 or still on phase 1, do the box below or section 11 first;
> their Set up and Sync sharing steps cover these.

> **If you set up before 1.1** (before the whole bishopric could edit the Service Sheet and
> read the Christmas and Other requests), do this once, signed in to the shared account in a
> private window. **Going to phase 2 at the same time?** Follow section 11 instead: it pastes
> the script and runs Set up in the safe order and tells you which of these steps to add.
> 1. Copy the new `Code.gs` and paste it over the old one: section 2, steps 12–14 (open it
>    from the Service Sheet with **Extensions > Apps Script**). Save.
> 2. Only if you already deployed the web app: **Deploy > Manage deployments**, select the
>    deployment, click the **pencil**, set **Version** to **New version**, click **Deploy**.
>    (If you haven't deployed yet, skip this; section 4 does it.)
> 3. Reload the Service Sheet, then in the **Leaders** tab tick **Bishopric** for the bishop,
>    both counselors, the Executive Secretary and the Ward Clerk (add a row for anyone missing),
>    and for nobody else.
> 4. Run **Service Portal > Set up**. It keeps everything you typed and makes whatever is still
>    missing (this is also section 3, step 7). It adds three Categories columns: **Notify** (the
>    **other** row gets `Bishop`), **On Help page** (not used since 2.7; left blank) and **On
>    Serve page** (unticked). It adds a new row, **Christmas giving offers**, and makes its
>    form, folder and sheet, and ends by listing the giving form's link. Since 2.9.1 it no
>    longer updates the wording of forms it made before: if you want the new sentence, type it
>    into the Christmas help and Other help forms' descriptions in Google Forms yourself
>    (*Only the bishopric and the Christmas gift coordinators see this request.* on Christmas
>    help, *Only the bishopric and the people they name see this request.* on Other help).
> 5. In the **Categories** tab, type the Christmas gift coordinators' emails in
>    **Coordinators** on both the **christmas** and **christmas-giving** rows, and decide whether
>    to tick **On Serve page** on the christmas-giving row (section 3, step 6).
> 6. Only if you had already run Install triggers: run **Service Portal > Install triggers**
>    again (section 5, step 1), so the new giving form gets its trigger. Otherwise skip this.
> 7. Only if you had already run Sync sharing: run **Service Portal > Sync sharing** (section
>    5, step 2), and make the giving short link (section 6, step 7). If you hadn't reached those
>    sections yet, skip this; they come up in order.
> 8. Only if you already gave the hub owner the hub files: run **Make hub files** and give them
>    the new `serve.html` (section 6, steps 1–3). The giving card needs it.
> 9. Carry on from where you stopped.

---

## 1. Before you start

1. **Get the bishop's approval.** General Handbook 38.8.21.2 asks for the bishop's approval
   before a ward uses an internet tool in a calling. Every page and email the portal sends
   already carries this notice and the ward's contact address:
   > This page is an independent tool made by Church members. It is not an official product
   > of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.
2. **Choose the account.** Do every step signed in to **the bishopric's shared account**. That
   account will own every file, form, script and trigger. Never do these steps signed in as
   yourself: anything you install under your own account stops working when you are released.
3. **Check the interview router's daily runtime.** Scripts on one Google account share 90
   minutes of trigger time a day, and the interview router already runs every minute on the
   shared account. The portal adds about 15 minutes a day.
   1. Signed in to the shared account, open **script.google.com**.
   2. Click the interview router project, then **Executions** (the list icon on the left).
   3. Look at the **Duration** column for a few recent runs. Multiply a typical duration by
      1,440 (runs a day). Example: 2 seconds × 1,440 = 48 minutes.
   4. If that number plus 15 minutes is more than about **70 minutes**, stop here: set the
      portal up on a **second bishopric-owned Google account** instead (it also doubles the
      email allowance). Everything below is the same on that account.
4. **Name two administrators**: the bishop and the Executive Secretary. Both should know how to
   sign in to the shared account (password and 2-step verification recovery). The portal's alert
   (*needs attention*) emails go to the Executive Secretary, or to the addresses in Settings
   **admin_alerts_to** (step 3.4); the bishop gets them only when no Leaders row is the Executive
   Secretary. In the Leaders tab (step 3.5) their Calling must say exactly `Bishop` and
   `Executive Secretary`.
5. **The bishopric edits the Service Sheet and reads the confidential requests.** The whole
   bishopric (the bishop, both counselors, the Executive Secretary and the Ward Clerk) can edit
   the Service Sheet and open the Christmas and Other request folders, so the counselors can act
   when the bishop is away. You give them this by ticking **Bishopric** on their Leaders rows
   (step 3.5); the Calling text doesn't matter for it. Anyone who can edit the Service Sheet can
   also change the script inside it, which can open every request sheet, so tick Bishopric only
   for those five callings. The other ward council members can view the Service Sheet, and ask
   the Executive Secretary to change Settings, Leaders or Categories.
6. **Agree on the Gemini rule** with every leader who will see portal data. It is also written
   in the Service Sheet's Read me tab:
   > Do not ask Gemini to read, summarize or draft from the Service Sheet, the request sheets or request notices.

---

## 2. Make the Service Sheet and paste the script

You need two files from this repository folder, `google-portal/dist/`:
**`appsscript.json`** and **`Code.gs`**. (On Sam's computer they are in
`F:\!SLRFam\AI\Claude-Apps\Wardest.com\google-portal\dist\`.) To copy one: open it on GitHub,
click **Raw**, press **Ctrl+A** (Mac: **Cmd+A**) to select everything, then **Ctrl+C**
(**Cmd+C**) to copy. Or open it from the folder in Notepad and do the same.

**Use a browser window signed in only to the shared account.** If your browser is signed in to
several Google accounts, Google can quietly run things as a different one. Open a private window
(Chrome: **Ctrl+Shift+N**), sign in there to the shared account only, and do this whole guide
in that window. The Service Sheet will belong to the shared account, and the **Service Portal**
menu then works only for the account that owns the Service Sheet. If it ever says *The Service
Portal menu works only for the account that owns this Service Sheet*, you are in a window that
is using another account: close it, open a private window, sign in to just the shared account,
and open the Service Sheet again. If a dialog stays blank or authorization keeps looping in the
private window, use a separate Chrome profile signed in only to the shared account instead.

1. In the browser, go to **sheets.new**. A blank spreadsheet opens.
2. Click **Untitled spreadsheet** at the top left, type `Service Sheet`, press **Enter**.
3. Click **File > Settings**. Under **Time zone** pick your ward's time zone (for example
   `(GMT-07:00) Denver`). Click **Save settings**.
4. Click **Extensions > Apps Script**. A new tab opens with the script editor and a file called
   `Code.gs`.
5. Click **Untitled project** at the top, type `Service Portal`, click **Rename**.
6. Click the **gear** (Project Settings) in the left bar.
7. Tick **Show "appsscript.json" manifest file in editor**.
8. Under **Time zone**, pick the same time zone as in step 3. (If there is no Time zone
   setting here, the manifest you paste in step 11 sets it; Check health will tell you if it
   doesn't match.)
9. Click the **< >** (Editor) icon in the left bar. You now see `appsscript.json` and `Code.gs`.
10. Copy **`appsscript.json`** from the repository (see above).
11. Click **appsscript.json** in the editor, press **Ctrl+A**, then **Ctrl+V**. If your ward is
    not in Denver's time zone, change `"America/Denver"` on the second line to yours (for
    example `"America/Phoenix"`), keeping the quotes.
12. Copy **`Code.gs`** from the repository. It is long; that is expected.
13. Click **Code.gs** in the editor, press **Ctrl+A**, then **Ctrl+V**. The first line should
    start with `// GENERATED FILE: do not edit.`
14. Press **Ctrl+S** (or click the disk icon). No red error bar should appear.
15. Go back to the Service Sheet tab and **reload the page** (F5). After a few seconds a new
    menu, **Service Portal**, appears to the right of **Help**.

---

## 3. Run Set up, fill Settings and Leaders

1. Click **Service Portal > Set up**.
2. **Authorize the script (first time only).** A box says *Authorization required*:
   1. Click **Continue** (or **Review permissions**).
   2. Choose the **shared account**.
   3. Google shows *Google hasn't verified this app*. This is normal for a ward's own script.
      Click **Advanced**, then **Go to Service Portal (unsafe)**.
   4. Read the list (Sheets, Drive, Forms, sending email, running when you're away, connecting
      to the web). If Google shows tick boxes, tick **Select all**. Click **Allow** (or
      **Continue**).
   Only the shared account ever does this. Leaders never authorize the script.
3. Click **Service Portal > Set up** again. It makes the tabs (Read me, Settings, Leaders,
   Categories, Posts, Slots, Sign-ups, Volunteers, Needs help soon) and then says:
   *Fill in Settings (ward name, time zone, contact email) and the Leaders tab, then run Set up
   again.* Click **OK**.
4. Open the **Settings** tab and type into the **Value** column (leave Key and Help alone).
   Hover a header or a setting to see what it means (the notes are rewritten by Set up).

   | Key | What to type | Riverbend example |
   |---|---|---|
   | ward_name | The ward name as members know it | `Riverbend 1st Ward (example)` |
   | ward_prefix | A label for your own reference: the prefix of the ward's short links (nothing reads it) | `rb1` |
   | time_zone | The same zone as steps 2.3 and 2.8, as a name | `America/Denver` |
   | contact_email | The address members may write to | `help@riverbend.example` |
   | hub_url | The hub folder address (where `index.html` lives); blank if no hub | `https://example.github.io/rb1links/` |
   | web_app_url | Leave blank for now (step 4). Later: the **Web app URL** from the Deploy box, ending in `/exec` — not a form link (docs.google.com/forms/…) | |
   | signin_url | Optional: leave blank. Only for Google sign-in (section 12): the **sign-in project's** Web app URL, ending in `/exec` | (blank) |
   | preview_image_url | Optional picture for link previews | (blank) |
   | serve_short_link | Leave blank for now (step 6) | |
   | christmas_card_from | First day the hub shows the *Offer to give at Christmas* card, as month-day (section 6, step 7). Empty both Christmas dates for no card | `11-15` (the default) |
   | christmas_card_to | Last day the hub shows it, month-day, inclusive; it may be in January | `12-25` (the default) |
   | reminder_hour | Hour reminders go out the day before (0–23) | `18` |
   | default_cancel_cutoff_hours | Hours before a role when a cancel makes you "short" | `24` |
   | email_reserve | Emails kept back each day for reminders and leader notices | `30` |
   | signup_limit_per_day | Most sign-up attempts accepted in one day, all posts together (refused and repeated ones count too) | `80` |
   | confirm_limit_per_day | Most *Please confirm your email* messages in one day (first-timers) | `20` |
   | organizations | Organizations, separated by commas | (keep the list given) |
   | discord | `on` posts each new opportunity of a category with a Discord channel to that channel (section 13). Leave `off` for now | `off` |
   | theme_background_url | Optional background picture for every portal page (section 6, step 8) | `https://example.github.io/rb1links/background.png` |
   | theme_icon_url | Optional page icon for the browser tab and a phone's home screen: a square PNG at least 180 × 180 with a solid background (section 6, step 8) | (blank for now) |
   | leader_banner_url | Optional wide picture across the top of the leader page: 4:1, 2400 × 600 or 1600 × 400 (section 6, step 8) | (blank for now) |
   | theme_background_position | Optional: which part of that picture the top band shows: `top`, `center`, `bottom` or a percent (blank: the middle) | (blank) |
   | theme_accent | Optional accent colour, as `#` and six letters or digits | `#2f5d50` |
   | theme_font | Optional Google Fonts family name for the pages | `Lora` |
   | theme_heading_font | Optional Google Fonts name for headings (blank: the same as theme_font) | (blank) |
   | form_template_url | Optional edit link of the ward's branded Google Form (section 6, step 8) | (blank for now) |
   | default_approvers | Optional emails, separated by commas: who gets the *Waiting for approval* emails for every opportunity category whose **Approvers** cell is blank (step 6). Blank keeps the usual rule | `brother.counselor@example.test` |
   | admin_alerts_to | Optional emails, separated by commas: who gets the *needs attention* emails (the daily health email, job failures, request and form problems). Blank: the Executive Secretary (the bishop if there is no Executive Secretary row). An entry that isn't an address is ignored and the Executive Secretary gets them; Check health says so | `exec.home@example.test` |
   | test_mail_only | **Test mode**: leave empty, except while testing (section 9, *Test mode*) | (blank) |

5. Open the **Leaders** tab. One row per leader:

   | Column | What to type |
   |---|---|
   | Name | e.g. `Sister Example` |
   | Email | The address their leader link goes to |
   | Calling | e.g. `Relief Society President`. The bishop's row must say `Bishop` and the Executive Secretary's `Executive Secretary` (capitals don't matter, but nothing else may be added) (the Executive Secretary gets the alert emails unless Settings admin_alerts_to names others; the bishop only when there is no Executive Secretary row) |
   | Organization | Pick from the list |
   | Bishopric | Tick for the bishop, both counselors, the Executive Secretary and the Ward Clerk, and nobody else. They edit the Service Sheet, read the Christmas and Other requests, and on the leader page see and edit every opportunity, approve any volunteer, and can undo a decline or revoke an approval (see section 1, step 5) |
   | Ward council | Tick for ward council members: they see every opportunity and its names, edit their own organization's, approve volunteers whose first sign-up was in their organization, and see **Needs help soon** |
   | Org editor | Tick for leaders who make opportunities for their organization (they see only their own organization's names) and approve its first-timers |
   | Coordinator | Tick for someone who runs a kind of opportunity (a meal coordinator, a building specialist). The tick is a reminder only: what they may do comes from the **Coordinators** column of an opportunity row in the Categories tab (step 6); an opportunity coordinator needs this Leaders row for their leader link. Coordinators don't approve volunteers |
   | Send leader link | Leave for now (step 7) |
   | Link sent | The script fills this |

   **Your own row:** add yourself, with Calling `Executive Secretary`, Organization `Bishopric`,
   and **Bishopric** and **Ward council** ticked. Without a role box ticked, the leader page answers *Your leader
   role can't create opportunities yet* and you can't do the test in section 9.

6. Open the **Categories** tab and check the owners. Request kinds (`moving`, `christmas`,
   `other`, `christmas-giving`) decide who reads each request folder. The whole bishopric
   (every Leaders row with **Bishopric** ticked) can open **every** request folder; the rows
   decide who else can:
   - **Moving help**: the Elders Quorum and Relief Society leaders (Owning organizations) and
     anyone in its **Coordinators**. The same goes for any request kind you add later.
   - **Christmas help** and **Other help** are **Confidential**: only the bishopric (every
     Leaders row with **Bishopric** ticked) and anyone listed in **Coordinators** (emails,
     separated by commas). No other ward council member sees them unless you list them there.
   - **Christmas giving offers** (`christmas-giving`) is the form where families offer gifts.
     It is Confidential: only the bishopric and its Coordinators see the answers. Leaders send
     it from the **Forms** tab like every request form, and you may also offer it on the
     Service Opportunities page with its **On Serve page** box (if the column isn't there, run
     Set up, which adds it):
     - **Ticked**: the Service Opportunities page shows a small *🎁 Offer to give at Christmas*
       card at the top, linking to the form. Once the hub has the current `serve.html` (from
       **Make hub files**, section 6), it appears (or goes) within a minute; no Set up needed.
     - **Unticked** (the default): it is not on the Service Opportunities page; leaders share
       its link or QR code from the Forms tab (section 6, step 7).
     On Serve page means nothing on any other row. The hub's home page has its own *Offer to
     give at Christmas* card in the Christmas season (section 6, step 7), whatever this box says.
   - **Christmas gift coordinators.** If a couple outside the bishopric is called to match
     Christmas requests with givers, type both their emails in **Coordinators** on **both** the
     **christmas** and the **christmas-giving** rows, for example
     `brother.example.gifts@example.test, sister.example.gifts@example.test` (Riverbend's
     invented Brother and Sister Example). They need no Leaders row. They get those two folders
     and their emails, and nothing else: not the Service Sheet, not Moving or Other.
   - **Notify** says who gets the short *New … request* email. Blank means everyone who can
     open that kind's folder, which now includes the whole bishopric. Otherwise type names
     separated by commas: `Bishop` (the Leaders row whose Calling is `Bishop`), `Owners` (the
     owning organizations' leaders with **Org editor** or **Ward council** ticked),
     `Coordinators` (the people in that row's Coordinators), or email addresses. The rows start
     like this:
     - **other**: `Bishop`. Other requests email only the bishop, while the whole bishopric can
       still open the Other folder. To widen it later, clear the cell (the whole bishopric is
       emailed) or add addresses, e.g. `Bishop, brother.counselor@example.test`.
     - **christmas-giving**: `Coordinators`. Offers email the Christmas gift coordinators. Until
       you type their emails, the bishopric gets them.
     - **moving**: `Owners, Coordinators`. Moving requests email the Elders Quorum and
       Relief Society leaders and the coordinators, not the whole bishopric (who can still open
       the folder).
     - **christmas**: blank (everyone who can open the folder: the bishopric and the Christmas
       gift coordinators).
     A request kind you add later starts blank, so its emails go to the whole bishopric too;
     type `Owners, Coordinators` if you don't want that.
     Only people who can open the folder are ever emailed; Sync sharing lists anyone in Notify
     who can't.
   - **There is no public Request Help page** (since 2.7). Members go to their ministering
     brothers or sisters or an organization leader (the Executive Secretary to see the bishop);
     the leader talks it through and only then sends the right form from the leader page's
     **Forms** tab (copy its link, or show, download or print its QR code). Every leader sees
     every request form there, in Categories row order; a kind you add later appears there after
     Set up makes its form, and an **Archived** kind disappears. **On Help page** is not used;
     leave it blank.
   - **Opportunity category** (request rows): the **Id** of the opportunity category a request
     of this kind can be turned into, as a **Draft** a leader finishes and publishes (see the
     LEADER-GUIDE, *Turning a request into an opportunity*). The **moving** row starts as
     `moving-help`. A ward with a **Lend a hand** request kind (Id `lend-a-hand`, owned by the
     Relief Society) adds an opportunity row for it, e.g. Id `lend-a-hand-service`, Name
     `Lend a hand`, Kind `Opportunity`, Owning organizations `Relief Society`, Default audiences
     `Sisters`, and types `lend-a-hand-service` here. Leave it blank where a request must never
     become an opportunity: **christmas**, **other** and **christmas-giving** start blank.
   The **Opportunity** rows (Meals, Moving, Service project, …) are the categories leaders pick
   when they make an opportunity, and each shows its **Icon** on the Service Opportunities page.
   For each one you may fill in:

   | Column | What it does | Example (Meals) |
   |---|---|---|
   | Owning organizations | The organizations its opportunities belong to. Without coordinators, those organizations' leaders (Org editor or Ward council ticked) make its opportunities; leave it blank and any leader who can make opportunities may | `Relief Society` |
   | Default audiences | Ticked for a new opportunity in it | `Sisters` |
   | Coordinators | Emails, separated by commas. Each person must also have a row in **Leaders** (that is where their leader link comes from). Once a category has coordinators it is theirs: only they, the bishopric, and the ward council when the next column is ticked make and edit its opportunities (anyone still edits what they made themselves). Coordinators see and edit every opportunity in it, whatever its organization (any organization when it has no owner), and get its *Fully filled*, *Still short* and cancellation emails | `sister.coordinator@example.test` |
   | Any ward council may create | Tick to let every ward council member make opportunities in it | (blank) |
   | Warn hours | How many hours before a date to warn if a role is still short. Blank means 48; `0` turns warnings off | `72` |
   | Also warn | More emails for that warning, separated by commas | `brother.clerk@example.test` |
   | Approvers | Emails, separated by commas: who gets the *Waiting for approval* email and the 48-hour reminder when someone's first sign-up is in this category, and who may approve them. Blank uses **default_approvers** (Settings); if that is blank too, the usual rule: the leaders of the opportunity's organization and the bishopric. Each person needs a row in **Leaders** (no role box needed); anyone who isn't there is skipped, and Check health names them. The bishopric can always approve, but isn't emailed when a list is set | `sister.example@example.test` |
   | Picture | A picture shown at the top of this category's posts (post page, Service Opportunities card, leader page): a full `https://` address of an image, e.g. a file on the hub next to the background picture, 1600 × 400 (a Google Forms header's size). The card's small square is cut from the left part, about a fifth of the way in, so put the drawing on the left and any words on the right. Blank: no picture. Anything else is ignored and Check health says so | `https://rb1.example.test/links/meals-baby.jpg` |
   | Sign-up notices to | Emails or a Google Group, separated by commas: each gets an email for **every** sign-up and **every** cancellation in this category (the volunteer's first name, the date and the role; never their email). No Leaders row needed. These emails count against the day's 100 | `rb1-meals@example.test` |

   **Approvers see the opportunities they approve for.** A listed approver who doesn't otherwise
   lead that category sees its opportunities on the leader page, with the names and an
   **Approve** / **Decline** line for each first-timer, but can't edit or cancel them and sees no
   email addresses there.

   **The Pre-approve list.** The bishopric and every approver can paste members' email
   addresses on the leader page (*Pre-approve*), e.g. from the ward's own email list, with the
   bishop's permission. When one of those addresses signs up, it counts at once: no *Please
   confirm your email*, no waiting for approval, and the Volunteers tab records *Decided by:
   Pre-approve list*. Someone who was declined or revoked is never approved this way. The
   addresses are **never stored**: the private System Sheet's **Preapproved** tab keeps only a
   scrambled fingerprint of each (a salted hash), who added it and when, so nobody can read the
   list back. To take someone off, clear the whole list and paste it again without them.

   **Meals** (2.6, two forms since 2.7). Four rows work together; Set up adds them once:
   - **Meals for New Moms & Dads** (`meal-baby-request`) and **Meals for Members in
     Hardship** (`meal-hardship-request`): Request kinds owned by the Relief Society, Notify
     `Coordinators`, each with its own plain form. The baby form opens with congratulations and
     asks about Mom, Dad, the due date and the baby; the hardship form opens with *We're so
     sorry you're going through a hard time. Fill this in and the Relief Society will be in
     touch.* and asks about the person and an optional second adult. Each has its own
     **Opportunity category** (`meals-new-moms`, `meals-hardship`), and its own request sheet
     with only its own columns (the baby sheet also has the hand-filled Baby's name, Gender,
     Birth date, Photo link and **Shared with RS**). Requests email only the coordinators; the
     bishopric and the Relief Society leaders can open the folders.
   - **Meals for New Moms** (`meals-new-moms`) and **Meals for Members in Hardship**
     (`meals-hardship`): Opportunity rows, Relief Society, Default audiences Sisters.
   - A ward set up on 2.6 also has the old **Meals** row (`meal-request`); 2.7 ticks its
     **Archived** box once (its old requests keep working). Don't untick it.
   - Type the three meal coordinators' emails in **Coordinators** on **all four** rows, e.g.
     `sister.meals1@example.test, sister.meals2@example.test, sister.meals3@example.test`, and
     give each a **Leaders** row (Organization Relief Society, Coordinator ticked) so they get a
     leader link. Put the coordinators' Google Group in **Sign-up notices to** on both
     opportunity rows, and a **Picture** on each (the generic *Welcome, sweet baby!* picture for
     new moms, the gentle one for hardship).
   - A meal post starts **hidden** (*Show on Serve* off): the coordinators send its link to the
     parents and the ministering sisters first, then show it on the Service Opportunities page.
     The family's addresses on the post (*Family emails*) hear about every sign-up and
     cancellation, like Meal Train. The ward list (about 200 addresses) is never emailed by the
     portal: send the link from Gmail (Bcc) or a Google Group, and paste the same addresses into
     the Pre-approve list once. The portal never stores ministering assignments.

   Do not change the **Id** column.
7. Click **Service Portal > Set up** again. It makes the **Service Portal** folder in Drive,
   moves the Service Sheet into it, makes the private **System Sheet**, and makes one request
   form, folder and month sheet for each request kind. It ends with *Set up is done.* and the
   link of every request form (leaders find the same links on the leader page's **Forms**
   tab). If it
   also mentions the **time zone**, follow its words (Extensions > Apps Script > Project
   Settings > Time zone) and run Set up again.

You can run Set up any time; it never makes a second copy of anything.

---

## 4. Deploy the web app

1. Click **Extensions > Apps Script**.
2. Click **Deploy > New deployment** (top right).
3. Click the **gear** next to *Select type* and choose **Web app**.
4. Description: `Service Portal`.
5. **Execute as**: **Me** (the shared account).
6. **Who has access**: **Anyone**.
7. Click **Deploy**. If asked, authorize again as in step 3.2.
8. Copy the **Web app URL** from the Deploy box, ending in `/exec` — not a form link (docs.google.com/forms/…). Click **Done**.
9. In the Service Sheet, paste it into Settings **web_app_url**.
10. Check it: open a new browser tab and go to that same address (the **Web app URL** from the Deploy box, ending in `/exec` — not a form link (docs.google.com/forms/…)) with `?api=ping` added at the end, for example
    `https://script.google.com/macros/s/…/exec?api=ping`. You should see
    `{"ok":true,"at":"…","build":"…"}`.

**Updating later without changing the address** (when you paste a new `Code.gs`): **Deploy >
Manage deployments**, select the deployment, click the **pencil** (Edit), set **Version** to
**New version**, click **Deploy**. Never use *New deployment* again: that makes a new address
and the old links stop working.

---

## 5. Install triggers, then Sync sharing

1. Click **Service Portal > Install triggers**. It says *Triggers installed: every 10 minutes,
   hourly, daily at 2 am, 6 request form trigger(s), 2 change triggers (Service Sheet and System
   Sheet), and 3 Make opportunity trigger(s).* (2.10: the change triggers make a hand edit to
   Settings, Leaders, Categories or the System Sheet show on the pages at once; each Make
   opportunity trigger makes a draft within seconds of ticking **Make opportunity** in that
   request sheet.)
2. Click **Service Portal > Sync sharing**. It shares, with Google's share emails turned off:
   - the **Service Sheet**: the bishopric (Bishopric ticked) can edit; every other ward
     council member can view (editors can also change the script inside it, which can open
     every request sheet, so Bishopric stays ticked for the five bishopric callings only);
   - each **request folder**: the whole bishopric, plus the leaders who read that kind of
     request (they can edit the request sheet: Status, Assigned to, Leader note). Moving (and any
     kind you add): also its owning organizations' leaders and its Coordinators. Christmas,
     Other and Christmas giving offers: only the bishopric and that kind's Coordinators;
   - the **System Sheet** and the **Service Portal** folder: nobody but the shared account
     (any link sharing is turned off);
   - and it **protects** Posts, Slots, Sign-ups, Volunteers and Needs help soon so only the
     script writes them.
3. Read the summary. If it lists **Problems**: a person whose address has no Google account
   cannot be given a file. Either they make a free Google account with that same address, or
   you change their email in Leaders to one that has a Google account, then run Sync sharing
   again. (Their leader link works either way; only the files need a Google account.)

Run **Sync sharing** again whenever the Leaders or Categories tab changes.

---

## 6. The hub pages, short links and QR codes

The public pages are sub-pages of the ward's hub (the ward's link page), like its Interviews
pages. The hub belongs to the ward; its owner adds the files.

1. Click **Service Portal > Make hub files**. It says the files are ready and gives a folder
   link. Click the link.
2. In that Drive folder, download each of the six files (right-click > **Download**):
   `serve.html`, `post.html`, `confirm.html`, `leader.html`, `me.html`, `hub-sections.html`.
   They already contain the ward name, the web app address and the contact. (There is no
   `help.html` since 2.7; if the hub still has one, the hub owner deletes it.)
3. Give them to the **hub owner**, who, in the hub's GitHub repository:
   1. clicks **Add file > Upload files**, drags in the five page files (not
      `hub-sections.html`), and clicks **Commit changes**; they sit next to `index.html`;
   2. opens `index.html`, clicks the **pencil** (Edit), pastes the part of `hub-sections.html`
      between `BEGIN` and `END` where the comment at its top says (above the ward's own
      sections; in place of an older Service Portal part, from its `BEGIN` to its `END`), and
      clicks **Commit changes**. The part uses the hub page's own card style (from 2.9), so it
      looks like the hub's other links; it changes nothing else on the page.

   **Keep the hub's web address for the hub only.** From 2.8.2 the leader page remembers each
   leader's sign-in in the browser, and any page on the same web address can read it. On
   GitHub Pages every repository of one account shares the address `<account>.github.io`, so
   keep that GitHub account for the hub only (or give the hub its own domain), and add no
   third-party scripts (analytics, chat or other widgets) to any page there.
4. Make one short link on **app.zippa.run** (as for the hub's other links):
   `<prefix>Serve` → `<hub_url>serve.html`
   (Riverbend: `zippa.run/rb1Serve` → `https://example.github.io/rb1links/serve.html`).
5. Paste it into Settings **serve_short_link**, run **Make hub files** again, and give the hub
   owner the new `hub-sections.html` part.
6. QR codes: nothing to make or upload. The Service Opportunities card has a **Show QR Code**
   button that opens the hub's own QR pop-up with its short link, like the hub's other cards.
   It shows the button only once the short link is in Settings (step 5). The Christmas card
   (step 7) has its own button with the giving form's link. If the hub has no QR
   pop-up, the hub owner leaves the button out (the comment at the top of `hub-sections.html`
   says how). Request forms have their own QR codes on the leader page's **Forms** tab, drawn
   in the page (nothing is sent to an outside QR service).
7. **The Christmas giving form.** Leaders send it from the **Forms** tab like every request
   form (copy the link, or download the QR code for the bulletin). You may also tick **On
   Serve page** on the **christmas-giving** row (section 3, step 6) so the Service
   Opportunities page shows an *Offer to give at Christmas* card; the card links straight to
   the form itself. Optional: make a `<prefix>Give` short link on **app.zippa.run** pointing at
   the link the Forms tab copies (Riverbend: `zippa.run/rb1Give`); nothing goes into Settings
   for it. Share it only in a ward email with addresses in **Bcc**, or in the bulletin.

   **On the hub, in the Christmas season (2.9).** When the **christmas-giving** row has a form
   and is not Archived, `hub-sections.html` also holds an *Offer to give at Christmas* card
   (warm red and green, with a small holly sprig) beside *Ways to serve*: side by side on a
   computer, stacked on a phone. It links straight to the giving form (the short `forms.gle`
   link, as the Forms tab copies) and has its own **Show QR Code**. It shows only from Settings
   **christmas_card_from** to **christmas_card_to** (month-day, both days included, by each
   visitor's own date; e.g. `12-01` to `01-06` runs past New Year), and the rest of the year
   the hub shows the one *Ways to serve* card. Empty both dates for no Christmas card at all.
   A date the script can't read (e.g. `13-40`) is replaced by its default (`11-15` or
   `12-25`) and Check health says so. **On Serve page** decides only the card on the Service
   Opportunities page, not this one.
   - The form's link and the two dates are written into `hub-sections.html`. **After the
     giving form is remade** (a new form means a new link) **or the dates change, run Make
     hub files again** and give the hub owner the new part. Check health reminds you: its
     **Hub Christmas card** line says PROBLEM until you do.
   - Without the hub's page script (very rare) the card simply stays hidden.

8. **The ward's look.** The portal's pages can wear the same background, colour and font as the
   hub, and new request forms can copy the look of the ward's branded Google Form. Each of these
   Settings rows is optional; blank keeps the standard look.
   - **theme_background_url**: the full `https://` address of the background picture. For a
     hub on GitHub Pages, use the full address of the hub's own background image: open the hub,
     right-click its background (or ask the hub owner for the file name) and put the file name
     after the hub address, e.g. `https://example.github.io/rb1links/background.png`. The
     picture is a band across the top of every page (taller on a computer, cropped to fit);
     text sits on plain paper below it, so any picture works. Blank shows a drawn landscape.
   - **theme_background_position** (2.9.2): which part of the picture the band shows. Blank
     shows the middle. `bottom` shows the bottom of the picture, `top` the top; a percent from
     `0%` (top) to `100%` (bottom), e.g. `85%`, picks a point in between. Anything else is
     ignored (Check health says so). Run **Make hub files** again after changing it.
   - **theme_background_fade** (2.10): washes out the picture with a pale veil of the page colour,
     so the title over the band reads easily. A percent from `0%` (as it is) to `90%` (nearly
     white); `50%` is a good start. Blank or `0` keeps the picture as it is; anything else is
     ignored (Check health says so). Run **Make hub files** again after changing it.
   - **theme_icon_url** (2.10.2): the ward's page icon, shown on the browser tab and, when
     someone adds a page to a phone's home screen (**Share > Add to Home Screen** on an iPhone),
     as its icon. The full `https://` address of a square PNG at least 180 × 180 pixels with a
     solid background (not transparent: an iPhone fills transparent corners with black), e.g. a
     file on the hub next to the background picture: `https://rb1.example.test/icon-180.png`.
     The hub's copies of the pages get both; the script's own pages get the browser-tab icon
     only. Blank: no icon. Anything else is ignored (Check health says so). Run **Make hub
     files** again after changing it.
   - **leader_banner_url** (2.11.1): a wide picture across the top of the leader page, above its
     title, on the sign-in screen and every tab (not printed). The full `https://` address of a
     4:1 picture, like the Categories pictures (2400 × 600 or 1600 × 400 pixels; the whole
     picture shows, so words may sit anywhere), e.g. a file in the hub's `pictures/` folder:
     `https://rb1.example.test/links/pictures/leaders.png`. Blank: no picture. Anything else is
     ignored (Check health says so). Run **Make hub files** again after changing it.
   - **theme_accent**: the hub's main colour as `#` and six letters or digits, e.g. `#2f5d50`.
     It colours the heading lines and fill bars; a dark enough colour also colours links and
     buttons (a light one would be hard to read, so it is left off them).
   - **theme_font** and **theme_heading_font**: a family name from fonts.google.com, e.g.
     `Lora` (letters, digits and spaces only).
   - **form_template_url**: open the ward's branded Google Form in the Forms editor (signed in to
     the shared account, or make a copy of it into the shared account's Drive first: in the
     form, **⋮ > Make a copy**), and paste the address from the browser's address bar. It looks
     like `https://docs.google.com/forms/d/…/edit`. **Not** the link you send people (that
     one has `/forms/d/e/…/viewform` and is refused). From then on Set up makes each **new**
     request form as a copy of it, so it keeps the header picture, colours and fonts, and then
     puts in the portal's own questions and wording.
   - Run **Check health**: a value it can't use shows as a **PROBLEM** line naming the row, and
     the pages simply leave that part as standard.
   - Run **Make hub files** and give the hub owner the new page files; the script's own pages
     (`…/exec?page=…`) show the look at once.
9. **Header pictures and themes, by hand, after Set up.** Once Set up has made a form, nothing
   the script does ever changes it again (since 2.9.1 not even its title or description): no
   new copy, no theme change, no deleting its questions (a new form would get a new address,
   breaking the links and QR codes leaders have shared, and need new triggers). So add each form's header picture
   by hand, once, after Set up makes the form; it stays. For each form in Drive > **Service
   Portal** (Moving help, Christmas help, Other help, Christmas giving offers, Meals for New
   Moms & Dads, Meals for Members in Hardship, and any you added):
   1. In another tab, open the **branded** form in the editor and click the **palette** icon
      (*Customize theme*) at the top. Note its **Header** picture, **Colour** and the **Font
      style** of the header, questions and text.
   2. Open the portal's form, click the **palette** icon, and set the same: **Header > Choose
      image** (upload the same picture, or pick it from your Drive or Photos), **Colour**, and
      **Font style** for Header, Question and Text. Close the panel; it saves by itself.
   The form's link stays the same.
10. **Print a QR poster (hub owner, optional).** The hub's own **Show QR Code** pop-up can carry
   a **Print** button that opens a one-page poster of that one link: its title, a big QR code,
   the short link and the ward's name, portrait on A4 or Letter. It lives in the hub's
   `index.html`, which belongs to the ward, so the hub owner adds it; the Service Portal files
   don't change it.

**If there is no hub, or the hub test in Check health fails:** skip this step, leave
**hub_url** blank, and point the short link at the web app's own page instead:
`<web_app_url>?page=serve` (web_app_url being the **Web app URL** from the Deploy box, ending in `/exec` — not a form link (docs.google.com/forms/…)). These pages work the same but show
Google's notice *This application was created by a Google Apps Script user* at the top.

---

## 7. Send leader links

1. In the Leaders tab, tick **Send leader link** for each leader.
2. Click **Service Portal > Send leader links now**. It says how many it sent, unticks the boxes
   and fills **Link sent**. (Ticks left alone are also sent within 10 minutes.)

Each leader gets an email with their personal link to the leader page. It keeps working as long
as it is used at least once every 90 days (2.12.1). A leader can get a new one any time by opening `leader.html` and typing their email. Removing a
leader from the Leaders tab stops all of their links at once.

With Google sign-in set up (section 12), leaders don't need the email at all: on the leader
page they click **Sign in with Google**. The leader-link email then adds one line, *Or sign in
with Google any time: <address>*. The emailed link stays as the backup.

---

## 8. Check health

Click **Service Portal > Check health**. Every line should start with **OK**. For a
**PROBLEM**:

| Line | What to do |
|---|---|
| Settings | Fill in the keys it names. |
| Web app does not answer | Step 4: Execute as **Me**, access **Anyone**; web_app_url must be the **Web app URL** from the Deploy box, ending in `/exec` — not a form link (docs.google.com/forms/…). |
| The web app is an older version | The script was saved but the web app still runs an earlier version: **Deploy > Manage deployments**, select it, click the **pencil**, **Version: New version**, **Deploy**. (The nightly health email says this too.) |
| Hub serve.html not reachable | The hub owner hasn't uploaded the pages yet, or hub_url is wrong (it must be the folder that holds `index.html`). Or use the no-hub way in step 6. |
| Settings christmas_card_from / christmas_card_to … is not a month-day, or … is empty but … is not | Type both as month-day, e.g. `11-15` and `12-25` (or `12-01` and `01-06`), or empty both for no Christmas card. Then run **Make hub files** and give the hub owner the new `hub-sections.html` (section 6, step 7). Until then the default is used. |
| Hub Christmas card: … changed after Make hub files made hub-sections.html | Since the hub part was made, the giving form was remade or made for the first time, the Christmas dates changed (or were filled in or emptied), or the christmas-giving row was archived or un-archived. Run **Make hub files** and give the hub owner the new `hub-sections.html` part (section 6, steps 1–3). The OK line says the hub part is current (when the hub part has a Christmas card; otherwise there is no line); there is no line before the first Make hub files of 2.9. |
| Hub Christmas card: hub-sections.html has no Christmas card but one is expected | When Make hub files last ran, a card was due (the same giving form and dates as now) but it couldn't open the giving form or use its link, so it left the card out. Run **Make hub files** again and read the end of its message; if this line stays, open the giving form (Drive > Service Portal) and check it still exists and is published. If something changed since (the row un-archived, the dates filled in, Set up made the form), the line above shows instead. |
| Triggers | Run **Install triggers** (signed in as the shared account). The line counts each kind: *gpOnRequestSubmit n of m* (one per request form), *gpOnSheetChange n of 2* (2.10: the Service Sheet and System Sheet change triggers) and *gpOnRequestEdit n of m* (2.10: one per request sheet whose kind has an Opportunity category), and *(… of 20 triggers in all)*. Google allows 20, so Install triggers makes them in order (jobs, change triggers, form triggers, then Make opportunity) and names what didn't fit. When there is no room for every Make opportunity trigger, the line stays OK and says the other request sheets get their drafts from the hourly job. When a request form has no trigger, the line is a PROBLEM and names it (*No form trigger for: …*): its answers wait in the form, not filed; archive request kinds you no longer use (Categories **Archived**, and turn off *Accepting responses* in the form), then run **Install triggers**. |
| Triggers belong to … (this account) | Always OK: it names the account whose triggers are listed and each one's kind (CLOCK for the timed jobs, FORMS for the request forms). Google only lists the triggers of the account running Check health, so a trigger someone made while signed in as themselves never shows here and looks missing: run **Install triggers** in a window signed in only to the shared account. |
| gpTenMinute / gpHourly / gpDaily last ran … more than … minutes ago, or has not run | That job has stopped (every 10 minutes, every hour, once a night). Open **Extensions > Apps Script > Executions** and look at its recent runs and errors. Then run **Install triggers** again in a window signed in only to the shared account. Right after installing, *has not run yet* is normal. |
| Any menu item: *works only for the account that owns this Service Sheet* | See the box at the start of section 2: use a private window signed in only to the shared account. |
| System Sheet missing / Request forms | Run **Set up**. |
| … Notify says Bishop, but no Leaders row has Calling Bishop | Type `Bishop` in the bishop's **Calling** in Leaders, or change that row's **Notify** in Categories. |
| Email left today | Today's 100 emails are nearly used. Wait a day; queued mail goes out by itself. |
| Outbox failed | Open the System Sheet's Outbox tab and read the Error column (often a mistyped address). |
| Time zone | Do what the line says (Project Settings, or File > Settings in the Sheet). |
| theme_background_url / theme_icon_url / leader_banner_url / theme_background_position / theme_accent / theme_font / theme_heading_font … ignored | Fix the value in Settings as the line says (section 6, step 8), or empty the cell. |
| hub_url must be a full https address … the breadcrumb is left out | Settings **hub_url** has something other than a plain `https://` folder address (a space, a quote, `http://`). Fix it (section 6); until then the hub pages show no breadcrumb back to the hub. |
| form_template_url … | Paste the branded form's **edit** link from the form editor's address bar (section 6, step 8), or empty the cell. |
| Settings admin_alerts_to: "…" is not an email address | Alerts go to the Executive Secretary until you fix or remove that entry in Settings **admin_alerts_to**. |
| Google sign-in not set up (optional) / Google sign-in set up | Always OK. Google sign-in is optional (section 12). |
| Settings signin_url is not a sign-in project address | Paste the sign-in project's **Web app URL** (section 12, step 6), which looks like `https://script.google.com/macros/s/…/exec`, or empty the cell. Until then leaders see no Sign in with Google button. |
| Google sign-in: signin_url is set but this script has no sign-in secret | Run **Service Portal > Show sign-in secret** (it makes one) and paste it into the sign-in project's **SIGNIN_SECRET** (section 12, steps 7–8). |
| Test mode: … / test_mail_only … | Test mode is on (section 9). Fine while testing; empty **test_mail_only** before going live. A line about an entry that isn't an address: fix or remove that entry. |

**The daily health email.** Every night the daily job runs these same checks. If any line is a
**PROBLEM**, the Executive Secretary (or whoever Settings **admin_alerts_to** names) gets one
email, *Service Portal: needs attention*, listing only the PROBLEM lines (counts only: never a volunteer's name or a
request). If everything is OK, nobody gets anything. From the nightly job there is one more
line: **Timed jobs run as …, not as the Service Sheet owner** means the triggers were installed
while signed in as someone else: sign in as the shared account, run **Install triggers**, then
remove the other account's triggers (Extensions > Apps Script > Triggers, signed in as that
account).

---

## 9. Test checklist

You need three email addresses you can read:

- **your own** (it is on the Leaders tab, so it skips approval);
- **test address A** and **test address B**: two addresses that are **not** on the Leaders tab
  (a spare address of your own, or a family member's who will forward you the emails).

Do the volunteer steps in a **private (incognito) window** so nothing is remembered. Tick each
box as it passes. To run a timed job now instead of waiting, signed in to the **shared
account** (in a private window, on a computer), open **Extensions > Apps Script**, pick the job
(**gpHourly**, **gpTenMinute** or **gpDaily**) in the function list at the top and click
**Run**. Never run it from your own account: a job run by anyone but the Service Sheet's owner
does nothing.

**Turn test mode on first** (see *Test mode* below) so the test emails reach only you, not the
bishopric, coordinators or leaders. Turn it off again when you finish.

### Test mode (send all email only to yourself)

While you test, the portal would email real people: the bishopric (*Waiting for approval*,
request notices), coordinators, leaders and the administrators. Test mode stops that.

**Turn it on.** Signed in to the shared account, open the Service Sheet > **Settings** tab, find
the row **test_mail_only**, and type into its **Value** cell the addresses that may still get
email, separated by commas, **yours first**. For example:
`brother.example@example.test, sister.example@example.test, test.b@example.test, test.b+c@example.test, test.b+d@example.test`.

- Each address must be written out in full. Gmail's `+` variants (`name+c@…`) count as
  different addresses, so list each one you use; there is no wildcard.
- Capital letters and spaces don't matter.

**What it does.** Every email the portal sends (sign-ups, approvals, reminders, request notices,
leader links, alerts, the daily health email, and anything waiting in the Outbox):

- to an address on the list: goes to that address as normal;
- to anyone else: goes to the **first** address on the list instead, with
  `[TEST for <their address>]` in front of the subject, so you can see who it would have gone to.
  It is still one email per person, as it would be for real;
- if an entry on the list isn't an email address, **every** email goes to the first valid
  address with that prefix (even those to listed addresses), until you fix it;
- if no entry is a valid address, **nothing** is sent at all (each email is written in the
  System Sheet's Log as *test mode: not sent*); email already waiting in the Outbox from before
  stays there, unsent, until you fix the list.

An email that has to wait in the Outbox (when the day's email allowance runs low) is stored
already addressed to you with the *[TEST for …]* subject, so it can't reach the real person even
if you turn test mode off before it goes. The Log shows the real recipient and *redirected to
test address*. Nothing else changes: who can open which folder, who would be told, approvals and
limits all work as for real.

**Don't forward a *[TEST for …]* email.** It still holds the real recipient's working links
(a leader link, a cancel link): whoever gets it can use them.

**Check it.** Run **Service Portal > Check health**: it shows *PROBLEM Test mode: email to anyone
not in test_mail_only goes to <your address>*. That line (also in the daily health email) is
there all the time test mode is on, so you can't forget it.

**Turn it off.**
1. Run **Service Portal > Check health** and find the *Outbox* line. It should say **0
   waiting**. If not, run **gpTenMinute** (signed in to the shared account: Extensions > Apps
   Script, pick **gpTenMinute**, **Run**) and check again.
2. Settings > **test_mail_only**: delete everything in its Value cell, so it is empty.
3. Run **Check health**: the Test mode line is gone, and email goes to everyone as normal.

Do this before the ward starts using the portal.

**A. Make a test opportunity**

- [ ] Open your leader link. The page says *Signed in as …* and shows the tabs along the
      bottom: **Opportunities**, **New**, **Short soon** (ward council and bishopric),
      **Volunteers**, **Waiting** (leaders who approve) and **Forms** (every leader).
- [ ] **New**: Category **Service project** (Category comes first; it has no
      owning organization, so any leader who makes opportunities may use it), tick **Sisters**,
      a title, two dates (**tomorrow** and **in three days**), each with role `Bring a meal`,
      how many `1`, and private details `Test address`. **Save draft**. It shows under
      **Opportunities** as **Draft** and is not on the serve page.
- [ ] Open it, **•••** > **Edit**, and **Publish**. Copy the public link.
- [ ] Open the serve page (short link) **on a phone**: the card shows the Service project icon 🛠️ above
      its title and a fill bar. A post for **one** audience shows under that audience (on a
      computer **Brothers** and **Sisters** sit side by side; on the phone they are stacked). A
      post for **more than one** audience shows once, at the top under **Everyone**, with a line
      such as *Brothers · Sisters* under its title.

**B. A first-timer (test address A): confirm, approve, over the number, withdraw**

- [ ] With test address A, sign up for **tomorrow's** role. The page says *Thanks. Check your
      email to finish or see your sign-up.* The role still shows **0 of 1** (a waiting sign-up
      doesn't hold a place).
- [ ] On the leader page the role shows **0 of 1 · 1 waiting**, with the name and the tag
      *Waiting for their email click*.
- [ ] Address A gets *Please confirm your email* with **no** private details. Click **Confirm
      my address**, then the button on the page: *Thank you. Your address is confirmed…*.
      Click the email's link again: *Your address is already confirmed.*
- [ ] The organization's leaders and the bishopric each get *Waiting for approval: <name>*
      (no email address in it).
- [ ] Now take the place yourself: with **your own** address, sign up for tomorrow's role. The
      page says the very same sentence, and you get *You're signed up* at once, with **Test
      address** in it (leaders skip approval). The role shows **Filled ✓**.
- [ ] Leader page > **Waiting**: test address A is listed with its email and
      *first signed up for* your test post. Click **Approve** (or click it on the person's line
      on the post under **Opportunities**: the same thing). It says *Approved. 1 sign-up
      now counts.* In the Service Sheet's **Volunteers** tab, A's row says **Approved**, with
      your name in **Decided by** and the time in **Decided at**.
- [ ] Address A gets *You're approved to serve* and *Thank you: … already has the people it
      needs* (A counted after the role filled), with the private details, a **See all your
      sign-ups** button and a plain *Rather step back? Withdraw my offer* link. The public page shows
      **Filled ✓ · 2 of 1**; the leader page shows **2 of 1** and the tag *Over the number*.
- [ ] Click **Withdraw my offer**, then the button on the page: *Your offer is withdrawn.*
      Nobody gets an email (the role is still full). (Once the role has started, the withdraw
      link says it has expired.)
- [ ] With address A, sign up for the **in three days** role. A is approved now, so *You're
      signed up* arrives at once, with **Test address**, **Cancel my sign-up**, **See all your
      sign-ups** and **Other ways to serve** (other open opportunities with how full they are,
      no names).

**C. My sign-ups**

- [ ] From A's email, click **See all your sign-ups**. *Coming up* lists only A's sign-ups,
      with the private details, *Also serving:* and first names only, and a **Cancel** button.
      **Other ways to serve** lists other open opportunities with fill bars.
- [ ] Open `me.html` from the hub with nothing after it (or the link from an older email): it
      offers **Email me my link**. Type address A: *If that address has signed up for
      something, a link to your sign-ups is on its way.* The email arrives; the older link now
      says it has expired or is no longer valid. Type an address that never signed up: the
      same sentence, and no email.

**D. Decline, nudge, lapse (test address B)**

- [ ] Make a second test opportunity for **tomorrow**, how many `2`. With test address B,
      sign up, but don't click the confirm email yet.
- [ ] Open `me.html` with nothing after it and ask for B's link (**Email me my link**). B's My
      sign-ups shows the sign-up as *Waiting: please click the link in your confirm email* and a
      **Send the confirm email again** button: click it, a new confirm email arrives, and the
      first one no longer works. (Signing up again for the same role does the same.) Now click
      **Confirm my address** in the newest email.
- [ ] Run **gpHourly**. Because B's role starts within 48 hours, the organization's leaders
      and the bishopric each get *Urgent: waiting for approval* (no names). Run **gpHourly**
      again: no second one.
- [ ] Leader page > **Waiting** > **Decline** B. B gets *About your sign-up*
      (*Please contact … to sign up*); B's sign-up leaves the leader page.
- [ ] With B, sign up again, twice: the page says the same sentence as always, nothing is
      added, and B gets at most one more *About your sign-up* email that day.
- [ ] Bishopric member: leader page > **Volunteers** > **Undo decline** for B. **Revoke** on an
      approved volunteer says how many of their sign-ups are still to come.
- [ ] Lapse: with B (undone, so waiting again), sign up for tomorrow's role and leave it
      waiting. The day after tomorrow it is gone from the leader page (Sign-ups tab:
      **Lapsed**) and B got no email about it.

**E. Children, coordinators, warnings, Needs help soon**

- [ ] Make an opportunity with audience **Children** (category Primary help). The New
      opportunity form shows the *Who is serving* note. On its public page choose **My
      child**, type a first name (for example `Ana`) and your own name and email: the leader
      page shows *Ana (signed up by …)*, and every email goes to you. Sign up two more
      children for the same role: a parent may sign up any number of children for one role.
- [ ] Categories tab: put your email in **Meals**' **Coordinators**, **Warn hours** `48`,
      and test address A in **Also warn**. Reload the leader page: **New** now
      offers **Meals** (for Relief Society). Make a Meals opportunity for tomorrow, publish it
      and leave it short. Run **gpHourly**: you and A each get *Still short: …* listing the
      short roles. Run it again: no second one. (Meals is now the coordinators': the Relief
      Society's leaders can't make or edit Meals opportunities they didn't make.)
- [ ] Fill every role of a new Meals opportunity: its creator, its organization's editors and
      you (as coordinator) get *Fully filled: …* once (one email each). Cancel one of those
      sign-ups: you get the *Cancellation:* email too.
- [ ] Leader page > **Short soon**: short roles in the next 14 days, soonest first. Run
      **gpTenMinute**: the Service Sheet's **Needs help soon** tab shows the same rows.

**F. Cancelling, reminders and the phase 1 checks**

- [ ] Click **Cancel my sign-up** in a confirmation email, then the button on the page. The
      leaders get a **Cancellation:** email. Cancelling a sign-up that is still waiting tells
      nobody.
- [ ] Reminder: in Settings set **reminder_hour** to the current hour and run **gpHourly**.
      Tomorrow's approved volunteers get *Reminder: …* **with the private details**. Set
      reminder_hour back.
- [ ] On the leader page, **Remove** a sign-up. The person gets *Your sign-up was removed* and
      the role opens again.
- [ ] On the leader page, open the **Forms** tab (as any leader). Every request form is listed
      with **Copy link** and **QR code**; a form not made yet says *Form not ready: run Set up*.
      Open a QR code: **Download** saves a PNG named after the form, **Print** prints just the
      code and its link; scan it with a phone and the form opens.
- [ ] In a private window, open each form from its copied link (Moving, Christmas, Other, the
      two meals forms) and submit it with test words. The right leaders each get a *New …
      request* email that names only the kind of request and the folder link, nothing from the
      form. The hub no longer has `help.html`, and `?page=help` shows only Not found.
- [ ] Open the **Christmas giving offers** form from the Forms tab and submit a test offer. It
      lands in the **Requests – Christmas giving offers** sheet with **Offer** filled; only the
      Christmas gift coordinators get the email (or the bishopric, if no coordinators are typed
      yet).
- [ ] Run **Make hub files**. Its message ends *hub-sections.html has the Christmas card (Offer
      to give at Christmas): it shows from 11-15 to 12-25* (or your dates). Then **Check
      health** has *OK Hub Christmas card*. (How the card looks is checked on the hub itself,
      after the hub owner pastes the new part.)
- [ ] Each request appears in its folder's sheet (Drive > Service Portal > Requests – …). Open
      the form itself (Drive > Service Portal > the form > **Responses** tab): it shows **0**.
      If a form says it is not accepting responses, open it and click **Publish**.
- [ ] Set a test request's **Status** to **Done**. Next day its **Closed on** date is filled.
- [ ] **Close vs Cancel**: Close stops new sign-ups but the event still happens and people
      still get their reminder; Cancel this opportunity means it isn't happening and everyone
      signed up is told (people still waiting simply drop off). Click **Cancel this
      opportunity** on a test post (add a short note): the people signed up get the
      *Cancelled:* email with your note, and the post leaves the serve page (it moves to
      **Show past opportunities**).
- [ ] **Check health**: every line OK, including *Triggers belong to* the shared account.
- [ ] Health email: the next morning nobody got *needs attention* (all OK). (To see one, empty
      Settings **web_app_url**, run **gpDaily**, and put the address back.)
- [ ] Cancel the test opportunities and set the test requests to **Done** (they leave after
      30 days).

---

## 10. Day to day, hand-off and updates

**Day to day.** Leaders work on the leader page: they approve first-timers under **Waiting for
approval** (and get an urgent email when someone still waits 48 hours before serving), and the
ward council watches **Needs help soon**. When a member asks for help, a leader talks it
through first and then sends the right form from the **Forms** tab (link or QR code); there is
no public request page. Request leaders open their Requests folder. Alert
emails go to the Executive Secretary (or Settings **admin_alerts_to**) when something needs a
person (at most one a day per job), and the nightly health email arrives only when a check fails.

**When a calling changes.** Edit the Leaders tab (and Categories coordinators), then run
**Sync sharing**. Leader links follow the Leaders tab by themselves.

**Requests and privacy.** Requests are removed 30 days after they are marked Done or
Declined. On the 1st of each month the script starts a new request sheet in each folder,
carries over everything still open or recently closed, and permanently deletes the old file,
so old requests leave version history too. Opportunities, sign-ups and the Volunteers record are
never rotated or deleted. Private details go only to approved volunteers (and leaders), only by
email and My sign-ups, and only until the date is over. Remember the Gemini rule above.

**Your own questions on a request form (2.9.1).** You may add questions to any request form in
Google Forms, by hand or with **Import questions** (the icon in the toolbar beside the form, in
the editor) to copy them from another form. Every answer is kept:
- An answer to a question the portal doesn't read goes into the request sheet, in a column
  named after the question (at most 100 characters), added at the end of the sheet the first
  time someone answers it. When that name is already one of the portal's columns (e.g.
  **Status** or **Address**) or a column you added by hand, the column is called
  **Form: <question>** instead (then **Form: <question> 2**, …); so is a question whose title
  starts with `=`, `+`, `-`, `@` or `'`. Hover over the column's header: its note names the
  question. Answers keep going to that column even if you rename it, as long as the note stays
  (but not to one of the portal's own column names, such as **Status**: then a new column takes
  over); the next month's sheet keeps the column and its note. A question with no title is kept
  as **Form: (untitled question 1)**, 2 and so on.
- Answers are kept as text: ticked boxes joined with commas, a grid as *Row: answer; …*, at most
  1,000 characters each. They have the same readers as the rest of the row, never appear on a
  page or in an email, are never copied by **Make opportunity**, and go with their row 30 days
  after it is **Done** or **Declined**.
- Don't add a **File upload** question. Google keeps the files in the form owner's Drive, outside
  the private Requests folder; the 30-day clean-up never removes them, the readers may not be able
  to open them (the sheet only gets links), and everyone filling in the form must sign in to Google.
- **Keep the questions the portal reads**, with their titles exactly as they are, their choices
  and their length limits (the portal keeps at most the characters it allows, e.g. 80 for Name,
  100 for Phone or email, 300 for the offer, 200 for Note). You may move them or change their help
  text. A renamed one is kept as an added question, and the portal's own column stays empty.
  - Moving help: **Name**, **Phone or email**, **Moving in or out**, **Date** (the moving date a
    draft opportunity uses), **Note**.
  - Christmas help: **Name**, **Phone or email**, **For**, **Note**.
  - Christmas giving (`christmas-giving`): **Name**, **Phone or email**, **What would you like to
    give?** (the **Offer** column), **Note**.
  - Other help, and any request kind you added: **Name**, **Phone or email**, **Note**.
  - Meals for New Moms & Dads: **Mom's name**, **Mom's phone**, **Mom's email**, **Dad's name**,
    **Dad's phone**, **Dad's email**, **Address**, **Due date**, **Induction date (if
    planned)**, **Boy, girl or surprise?**, **When should meals start?**, **How often?**,
    **Which dates? (only for specific dates)**, **Best drop-off time window**, **Drop-off**,
    **Who should the sisters coordinate with?**, **Other contact: name**, **Other contact:
    phone**, **How many adults should the meals feed?**, **How many kids?**, **Allergies,
    restrictions or dislikes**, **Favorite foods or cuisines**, **Note**.
  - Meals for Members in Hardship: **Your name**, **Your phone**, **Your email**, **Second
    adult's name**, **Second adult's phone**, **Second adult's email**, then the same questions
    as New Moms & Dads from **Address** on, without **Due date**, **Induction date (if
    planned)** and **Boy, girl or surprise?**.
  The meal draft is built from the meals questions: keep the choices of *Who should the sisters
  coordinate with?* and *Drop-off*.
- A question with one of those titles on a form whose kind doesn't ask it (a **Date** on the
  giving form, a **Name** on a meals form) is an added question like any other, kept whole: its
  column is **Form: <title>** when the title is one of the portal's column names. On a form that
  does ask it, don't add a second question with the same title: the first one on the form fills
  the portal's column, and the other goes into **Form: <title>**.

**Renaming a request form.** Since 2.9.1 Set up never changes a form's title or description:
they are yours, like its header picture. A new form gets the Categories **Name** as its title.
To rename one:
1. Open the form in Google Forms (signed in to the shared account) and change the title at the
   top. Its link and every QR code stay the same.
2. In **Categories**, change that row's **Name** to the same words. Never change its **Id**.
   The Name is what the portal shows: the leader page's **Forms** tab, the new-request emails
   (*New … request*), the **Kind** of new rows, Set up's list of form links, and the name of
   next month's request sheet.
3. Optional: rename its **Requests – …** folder in Drive to match. The portal finds the folder
   by its id, so this is safe. This month's sheet keeps its name until the 1st, and rows already
   in it keep the old **Kind**.

The form's description stays as you leave it too. If you change who reads a kind (its **Owning
organizations**, **Confidential** or **Coordinators**) or Settings **contact_email**, change the
sentence about who sees the request, or the *Contact:* line, in the form's description yourself.

**Moving a separate form's questions into a portal form** (e.g. the Christmas coordinators'
own giving form). The portal's form keeps its link, triggers and private folder; the other form
is retired.
1. Signed in to the shared account, open the portal's giving form in Google Forms (Drive >
   **Service Portal**; the leader page's **Forms** tab lists it as **Christmas giving offers**).
2. Click **Import questions**, choose the coordinators' form, tick the questions you want and
   click **Import questions**. Skip the ones the portal's form already asks (**Name**, **Phone or
   email**, **What would you like to give?**, **Note**); keep the portal's own.
3. Change the form's title to the new name, e.g. **Christmas Giving & Service**. Change the
   description if you like, but keep who sees it and the independence notice at the end.
4. In **Categories**, change the **christmas-giving** row's **Name** to the same words. Its Id
   stays `christmas-giving`.
5. Test it: send the form to yourself from the **Forms** tab, answer every question, and check
   the row in **Requests – Christmas giving offers**: the portal's columns as before, and one
   column per imported question at the end. Set the test row's **Status** to **Done** (it goes
   in 30 days).
6. Retire the separate form: if it has any answers, copy them into the request sheet by hand,
   then in that form turn off **Responses > Accepting responses** (or move it to the Trash).
   Don't share its link again.

**Handing off to the next Executive Secretary.** Everything lives on the shared account, so
nothing moves. Hand over the account (password and 2-step recovery), update Leaders and run
Sync sharing, open **Extensions > Apps Script > Triggers** (the clock icon) and check every
trigger's owner is the shared account, and walk the new Executive Secretary through Check
health. Add the portal to the ward's hand-off note.

**Updating the script.** When a new version is released: copy the new `Code.gs` (and
`appsscript.json` if it changed), paste over the old one as in section 2 (steps 10–14), save,
run **Set up** straight away (it adds any new columns, and the timed jobs use the new script as
soon as it is saved), then **Deploy > Manage deployments > pencil > Version: New version >
Deploy**. If the pages changed too, run **Make hub files** and give the hub owner the new files;
until they are uploaded, empty **hub_url** in Settings so emails use the script's own pages
(section 11 shows how, for the phase 2 upgrade).

---

## 11. Upgrading from phase 1

Do this once, in one sitting, in a browser window signed in only to the shared account. Nothing
you or the leaders made is lost: posts, sign-ups, requests and leader links all carry on. Keep
to this order: the timed jobs start using the new script the moment you save it, and the
public pages keep using the old one until step 4.

1. **Point emails at the script's own pages for now.** In Settings, copy the **hub_url** value
   somewhere safe (a note), then **empty** that cell. Until the hub owner has uploaded the new
   pages (step 7), emails then link to the script's own pages (`…/exec?page=confirm`,
   `?page=me`, …), which are always the current version. The old hub pages would show a
   *Confirm my address* link as *already cancelled* and have no My sign-ups page.
2. **Paste the new script.** Copy the new **`Code.gs`** (and **`appsscript.json`**) from
   `google-portal/dist/` and paste each over the old one, as in section 2 steps 10–14. Save.
3. **Run Set up right away** (Service Portal > Set up). It adds what phase 2 needs by itself:
   **Email confirmed at** in Volunteers, the **Needs help soon** columns, the System Sheet's
   **Counters** tab, and **confirm_limit_per_day** in Settings. It marks everyone who already
   has a **Confirmed** sign-up from phase 1 as **Approved** (Decided by *Phase 1 sign-up*), so
   people you already accepted don't wait for approval and their reminders keep the private
   details. If it asks to authorize again, do it as in section 3 step 2. (If a timed job runs
   before you get here, it makes the same changes itself first, so nothing goes out wrong.)
   **If your ward set up before 1.1**, this Set up also makes the 1.1 changes (the **Notify**
   column, the unused **On Help page** column, the **Christmas giving offers** row and its form) and
   lists the giving form's link; a ward already on 1.1 just sees *Request forms: already made*.
   It also adds the 1.1.1 **On Serve page** column (left unticked). A ward that already ticked
   it on the christmas-giving row keeps its tick.
4. **New version of the web app.** **Deploy > Manage deployments**, select the deployment,
   click the **pencil**, set **Version** to **New version**, click **Deploy**. (Not *New
   deployment*: that changes the address and breaks every link.)
5. **Install triggers again** (Service Portal > Install triggers), then **run Set up once
   more**: it approves anyone who signed up through the old page in the minutes between steps 2
   and 4.
6. **Categories and coordinators.** Fill in **Coordinators**, **Warn hours** and **Also warn**
   for the opportunity categories as in section 3 step 6, add a **Leaders** row for each
   coordinator, tick **Send leader link** for them, then run **Sync sharing**. (Coordinators
   of the request kinds, such as the Christmas gift coordinators, need no Leaders row and
   aren't changed by phase 2; **Notify** still applies only to request kinds.) **If your ward
   set up before 1.1**, first do steps 3 and 5 of the *If you set up before 1.1* box at the top
   (tick **Bishopric** for the whole bishopric; the Christmas gift coordinators), and after Sync
   sharing make the giving short link (section 6, step 7). Remember that a
   category with coordinators is theirs: from then on only they, the bishopric (and the ward
   council, if *Any ward council may create* is ticked) make and edit its opportunities.
7. **New hub pages.** Run **Make hub files** and give the hub owner all five page files,
   **including the new `me.html`** (the My sign-ups page); the other four changed too, so they
   replace the old ones, and the hub owner deletes the old `help.html` (2.7). The new `serve.html` draws the Brothers and Sisters side by side, the
   category icons and, when **On Serve page** is ticked on the christmas-giving row (section 3,
   step 6), the *🎁 Offer to give at Christmas* card at the top. To show that card, tick the box
   now (or later; the page picks it up within a minute). **Once the hub owner says they are uploaded**, put the **hub_url** you
   saved in step 1 back into Settings and run **Check health** (the *Hub serve.html* line must
   be OK). Until then, members simply see the script's own pages, which work the same.
8. **Tell the leaders.** Send them the new LEADER-GUIDE: first-timers now wait under **Waiting
   for approval**, and there is no more *Send details* button (approved volunteers get the
   details in their confirmation).
9. **If signup_limit_per_day still says 40, change it to 80** (Settings tab): phase 2 counts every attempt.
10. **Check health**, then go through the test checklist in section 9.

---

## 12. Google sign-in for leaders (optional)

With this, a leader opens the leader page, clicks **Sign in with Google**, and lands on their
own leader page: no emailed link needed. The emailed link stays as the backup (section 7), and
**Send leader links** and **Sign out everywhere** work as before. A leader stays signed in on
up to 10 devices at once (2.8.1; 10 since 2.12.1), however each one got in, and the leader page
remembers them on each device (2.8.2): one device, one slot, kept as long as it is used at least
once every 90 days. The leader's Google address must be the one on the Leaders tab, and it must be
the Google account's **main** address (an alias of the same account, such as a second domain,
won't match).

It uses a **second, small Apps Script project, the sign-in project**. It is separate from the
Service Sheet's script on purpose: it asks Google only for the leader's email address, so it
can't open the Service Sheet, Drive, Gmail or Forms, and leaders are never asked for those.
It shows one short page: *Signed in as <address>.*, a big **Open my leader page** button, and a
short *Wrong account?* note (2.12.1: Google runs the page as the browser's first signed-in
account and doesn't let it switch, so the note says to use a private window, sign out of Google
first, or use *Email me a leader link*). The button opens the leader page with a pass that works once,
for 5 minutes; the leader page checks it with the Service Sheet's script and opens as if from
an emailed link.

What a leader sees the first time (Google's screens, not ours): *<project name> (Unverified)*,
*needs your permission to access your data on Google*, **Cancel** / **Review permissions**
(click **Review permissions**); then the ordinary **Sign in with Google** screen asking only
for the email address (click **Continue**). Every page from script.google.com carries Google's
banner *This application was created by a Google Apps Script user*; that is why the sign-in
page is only one button and the leader works on our own page.

Do steps 1–9 on a computer, in a private window signed in only to the shared account.

1. Go to **script.google.com** and click **New project**.
2. Click **Untitled project** at the top and name it **`<ward> Service Portal sign-in`**, e.g.
   `Riverbend 1st Ward (example) Service Portal sign-in`. Leaders see this name on Google's
   screen, so never leave it *Untitled project*.
3. In **Code.gs**, select everything and delete it. Paste the whole of
   **`google-portal/dist/signin/Code.gs`** (not the Service Sheet's `Code.gs`). Press **Ctrl+S**.
4. Click the gear **Project Settings** and tick **Show "appsscript.json" manifest file in
   editor**. Back in the **Editor** (`<>`), click **appsscript.json**, select everything and
   paste **`google-portal/dist/signin/appsscript.json`** over it. **Ctrl+S**. (It asks Google
   for one thing only: the email address.)
5. **Deploy > New deployment**, click the gear next to *Select type*, choose **Web app**.
   Description `Service Portal sign-in`. **Execute as: User accessing the web app.** **Who has
   access: Anyone with Google account.** Click **Deploy**, and authorize as the shared account
   (**Review permissions**, then **Continue**).
6. Copy the **Web app URL** (it ends in `/exec`; keep it in a note) and click **Done**. In the
   Service Sheet, paste it into Settings **signin_url**.
7. In the Service Sheet, click **Service Portal > Show sign-in secret** and copy the long secret
   from the box (select it, **Ctrl+C**). It is a password between the two projects: never put it
   in a sheet, an email or a chat. (Set up made it once; the menu item shows it again whenever
   you need it.)
8. Back in the sign-in project: **Project Settings > Script Properties > Add script property**,
   twice, then **Save script properties**:

   | Property | Value | Riverbend example |
   |---|---|---|
   | `SIGNIN_SECRET` | The secret from step 7 | (64 letters and digits) |
   | `LEADER_PAGE_URL` | The leader page: hub_url followed by `leader.html`; with no hub, web_app_url followed by `?page=leader` | `https://example.github.io/rb1links/leader.html` |

   Properties need no new deployment.
9. Run **Service Portal > Check health**: the line **OK Google sign-in set up (…)** should show.
   Make sure the hub owner has uploaded the 2.8 `leader.html` (Make hub files) first; the old
   page ignores the sign-in. Until then (and while you test with hub_url empty), set
   **LEADER_PAGE_URL** to web_app_url followed by `?page=leader`, and change it to the hub's
   `leader.html` once the hub has the new page.

**Test it** (once now, and after any change). Write down what happens at each step.

- [ ] **Computer.** In a private window signed in to **your own** Google account (the address
  on the Leaders tab), open `leader.html` with no link. You see **Sign in with Google** above
  *Email me a leader link*. Click it: Google's two screens the first time, then *Signed in as
  <you>.* Click **Open my leader page**: your leader page opens, and the address ends in
  `leader.html` with nothing after it (2.8.2: the page remembers you instead). It never shows
  `#pass=…`. (A private window that blocks storage shows `#k=…` instead; that is fine.)
- [ ] **Used once.** On the sign-in page, right-click **Open my leader page** and copy the link
  address, then click the button. Paste the copied address into a new tab: *This sign-in was
  already used. Please sign in with Google again.*
- [ ] **Expired.** Open the sign-in page, wait 7 minutes, then click **Open my leader page**:
  *This sign-in has expired. Please sign in with Google again.*
- [ ] **Not a leader.** Sign in with a Google account that is **not** on the Leaders tab: *Google
  signed you in as <address>, which isn't on the ward leader list.*, then the *Wrong account?*
  note, **Sign in with Google** and **Email me a leader link**.
- [ ] **Phone with two Google accounts.** On a phone signed in to two Google accounts, open the
  leader page and tap **Sign in with Google**. Google uses the first account signed in on that
  browser (2.12.1: the page no longer offers *Use a different account*, which Google ignored). If
  it is the wrong one, the page's *Wrong account?* note says what to do: open the leader page in
  a private window and sign in there with the leader account, or sign out of Google first, or use
  *Email me a leader link*.
- [ ] **Up to 10 devices.** With the computer's leader page still open, sign in on the phone and
  open your leader page there. Then on the computer tap **New**: the form opens as usual (the
  computer is still signed in). A leader stays signed in on up to 10 devices; an 11th sign-in or
  new emailed link signs out the one used longest ago.
- [ ] **Remembered** (2.8.2). On the phone, close the leader page's tab, then open
  `leader.html` again from the hub (no link, no sign-in): your Opportunities open at once and
  the address has nothing after `leader.html`. Add it to the home screen and open it from
  there: the same.
- [ ] **One device, one slot** (2.8.2). Optional, for whoever maintains the portal. In the
  System Sheet's **Tokens** tab, count the rows with **Kind** `leader` and your address in
  **Subject** (3 or fewer). Ask for a new emailed link (type your email under **Email me a
  leader link** in a private window): the count goes up by one. Open that email's link on the
  phone (already remembered): your page opens, and the count is still just one more than at
  the start, not two (the phone swapped its old sign-in for a new one of its own; the extra
  row is the email's link, which another device could still open). Then open the same email's
  link on the computer: the count stays the same, or goes up by one only if the computer was
  not signed in (a signed-in computer swaps its sign-in for one of its own from this email).
- [ ] **Sign out on this device** (2.8.2). On the computer tap **•••** > **Sign out on this
  device**: *You are signed out on this device.* above **Sign in with Google** and **Email me
  a leader link**; since the computer opened the emailed link, a second sentence says the
  emailed link still works and to use **Sign out everywhere** or clear the history on a
  shared computer. Reload `leader.html`: the same sign-in screen (it forgot you). On the phone
  tap **New**: the form opens (the phone is still signed in, even though both opened the same
  email). Sign in on the computer again. Opportunities says **Signed in as** your name under
  its title.
- [ ] **Sign out everywhere.** On the phone tap **•••** > **Sign out everywhere** (and OK). On
  the computer tap **New** again: a box says *This leader link no longer works. Sign in again to
  keep going.* and offers **Sign in with Google**. Reload `leader.html` on the computer: the sign-in screen, with no error (it forgot
  the old link). Sign in there again; the computer opens Opportunities.
- [ ] **The script's own page** (2.8.2). Open `<web_app_url>?page=leader` (the address ending
  in `/exec`) and sign in or open your emailed link there. Read the address bar: write down
  whether `#k=…` left it (it should, once the page remembers you; if it stays, the page could
  not remember you there). Close the tab and open `<web_app_url>?page=leader` again. Write down
  whether it opened your page or showed the sign-in screen: Google's frame may not let the page
  remember you; both are fine, the hub's `leader.html` is the one leaders use.

**Updating the sign-in project later** (only when a release says `dist/signin/` changed): paste
the new `dist/signin/Code.gs` over its `Code.gs`, Save, then **Deploy > Manage deployments >
pencil > Version: New version > Deploy**.

**A new secret** (if anyone saw it): in the Service Sheet open **Extensions > Apps Script >
Project Settings > Script Properties**, delete **SIGNIN_SECRET**, run **Service Portal > Show
sign-in secret** (it makes a new one) and paste it over the sign-in project's
**SIGNIN_SECRET**. Leader links already given keep working; only sign-in pages opened before
the change stop working.

**Turning it off:** empty Settings **signin_url** (the button and the email line go away). To
stop it completely, also archive the sign-in deployment (Deploy > Manage deployments > Archive).


## 13. Post opportunities to an organization's Discord channel (optional)

Each organization can have its own Discord channel and audience, so the portal posts to one
channel per **category**, not to one ward channel. Once a category's channel is set, each new
opportunity in it is posted there by itself, as one message: the title (linked to the
opportunity's page), the public note, the dates from today on and how many spots are open. Every
10 minutes the portal updates that same message as people sign up (*6 of 10 spots open*, *Spots
open on 4 of 6 dates*, *Full, thank you!*; a role whose number needed is blank or 0 counts as
full, as on the opportunity page), says *Sign-ups are closed.* after **Close**, and says so when
the opportunity is cancelled or has ended. If the opportunity is hidden from the Service
Opportunities page again, or moved back to **Draft**, the message changes once to *No longer
available: <title>* / *This opportunity is no longer available.*, without its link, and is never
posted or changed again, even if it is shown or published again later. The message never pings
anyone, and never holds private details, names, email addresses or meal details. Leaders can
still use **Copy for Discord** for any channel (leader guide).

A category posts only when all of these are true: Settings **discord** is `on`, the category's
**Discord** box is ticked, the row is not **Archived**, and its channel is set. An opportunity is
posted once it is **Open** (published), **Show on Service Opportunities page** is on and it has
a date today or later; a hidden meal post is posted when it is turned on. At most 20 Discord
messages are sent or updated in one ten-minute run; the rest wait for the next run.

**Not ready means not posted, for good.** While a category's channel is set but the category is
not ready (its Discord box unticked, Settings **discord** off, or the row Archived), every
opportunity of it that is open to members is marked *not posted* within 10 minutes (its Posts
**Discord message** says `skipped`) and is never posted, even after the box or the switch is
turned on again. That is how a leader keeps one opportunity off Discord: untick the box before
publishing it, and tick it again after the next ten-minute run. A category with no channel set
marks nothing.

**The channel's webhook address is a password.** Anyone who has it can post in that channel. The
portal keeps it only in the script's own settings (Script Properties), never in a sheet, a log, an
email or a page. Never paste it into the Service Sheet, an email or a chat.

1. In Discord, signed in as someone with **Manage Webhooks** on that channel (a server admin has
   it): hover the channel, click its gear (**Edit Channel**) > **Integrations** > **Webhooks** >
   **New Webhook**. (Or **Server Settings > Integrations > Webhooks > New Webhook**, then pick the
   channel.)
2. Click the new webhook. Name it, e.g. **Service Opportunities** (messages show that name),
   check that the channel is the right one, click **Save Changes**, then **Copy Webhook URL**.
3. In the **Categories** tab, tick that row's **Discord** box (and make sure **Archived** isn't
   ticked). Do this before step 5, so the category is ready the moment its channel is set.
4. In **Settings**, set **discord** to `on` (once: it is the switch for every category).
5. In the Service Sheet: **Service Portal > Discord: set a category's channel…**. It asks three
   things; click **OK** after each:
   - the category's **Id** or **Name** from the Categories tab, e.g. `meals-new-moms`;
   - the webhook address you copied (paste it; it starts with `https://discord.com/api`);
   - the channel's name as people know it, e.g. `#relief-society` (leaders see it on the leader
     page; it may be blank). If the webhook address is pasted here by mistake, it asks again.
   The portal saves them and sends a test message to the channel: *WardForward Service Portal is
   connected to this channel for Meals for New Moms.* It then says *Connected: the test message
   is in the channel.* If it says *Saved, but Discord answered 404* (or another number), the
   address is wrong: copy it again in Discord and repeat this step. When the category is
   Archived, its Discord box isn't ticked or Settings **discord** is off, it says so; for the box
   or the switch it adds *Tick its Discord box and set Settings discord to on right away: while
   this channel is saved and either is off, every <Name> opportunity that is open on the Service
   Opportunities page is marked not posted within 10 minutes and is never posted, even after you
   turn them on.* Every opportunity of the category that is already open and shown (with a date
   today or later) is posted within 10 minutes.
6. Check: **Service Portal > Discord: list channels** shows each opportunity category, *channel
   set (#relief-society)* or *not set*, and whether its box is ticked. **Check health** says
   *OK Discord switch: on* and, for each ticked category, *OK <Name>: Discord channel set (…)*, or
   a PROBLEM line when its channel isn't set, no longer works (the webhook was deleted in
   Discord) or had an error.
7. Try it: publish a test opportunity in that category with **Show on Service Opportunities
   page** on. Within 10 minutes the message is in the channel, and the post's **Posted on
   Discord** is ticked *by Discord auto-post*. Sign up for it with a test address and approve
   it: within 10 minutes the spots line changes. Turn **Show on Service Opportunities page** off:
   the message says it is no longer available. Publish another and cancel it: the message says it
   was cancelled.

**Another category, another channel.** Repeat steps 1–5 for each organization's category (a
category can have one channel; two categories may share one).

**Changing or removing a channel.** Run **Discord: set a category's channel…** again with the new
address; leave the address empty to remove the channel. Messages already posted through the old
address stop updating (a new webhook can't edit the old one's messages; once a new address is
set, each such message is marked `gone` the next time it would change). If anyone saw the address, delete that webhook in
Discord (**Edit Channel > Integrations > Webhooks**, the webhook, **Delete Webhook**) and set a
new one.

**Turning it off.** Settings **discord** `off`, or a category's box unticked: nothing new is
posted, and while a channel is still set, opportunities that are open meanwhile are marked not
posted for good (above). Messages already posted keep updating until their opportunity ends. To
stop everything for a category, remove its channel.
