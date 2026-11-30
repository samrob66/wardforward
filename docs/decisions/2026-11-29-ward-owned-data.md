# Decision: each ward owns its own account and data

Date: 2026-11-29. Decided by Sam (Executive Secretary, Mapleton 44th Ward), the project's owner.
Applies to: the Service Portal (Google-only version, `google-portal/`) and every ward that uses it
after M44.

## The decision

Out of an abundance of caution, we chose to have **every ward run its own copy of the Service
Portal on its own role-based Google account** (the bishopric's shared account), so that **each
ward is responsible for its own users and its own data, and we never see any ward's member
data.**

What we provide is the means, not the custody:
- the script and the forms, which a ward copies into its own Google account;
- the setup guide and help;
- if useful, one shared copy of the public page files (the Service Opportunities, opportunity,
  My sign-ups and leader pages) on a WardForward web address. Those files hold only page code.
  When a member opens one, their browser talks **directly** to that ward's own Google script;
  sign-ups, requests, names and emails never pass through, and are never stored on, anything we
  run. Sign-in passes and private links travel after the `#` in the address, which browsers
  never send to the server that hosts the page.

## Why

1. **Member information belongs with the ward.** The General Handbook asks leaders to protect
   members' confidential information and to keep it within the Church's own systems where it can
   (38.8.32). The portal handles exactly that kind of information: requests for help, meals after
   a birth or a hardship, who signed up to serve. Keeping it in the ward's own account, next to
   the ward's other working files, keeps it with the people who already hold that trust.
2. **We are not the Church, and we don't presume to act as it.** We're Church members who built
   an independent tool (Handbook 38.8.21.2; every page and email says so). Holding many wards'
   member data in one place we run would make us a service provider to those wards. That's a
   step we haven't been asked or authorized to take.
3. **Fewer hands on the data.** Each ward's data is held by Google under the ward's own account,
   as its Ward Workbook already is. No third party is added, and no single place holds many
   wards' information.
4. **The account goes with the calling.** A role-based account passes from one Executive
   Secretary or bishop to the next. When leaders change, the data stays with the ward, not with
   a person, and not with us.
5. **The ward stays in control.** A ward can see everything it holds, export it, change who can
   open it, or switch the portal off and delete it, without asking anyone.
6. **It keeps working without us.** If we stop maintaining the portal, each ward's copy keeps
   running in its own account.

## What it costs

We chose this knowing the trade-offs:
- **Setup per ward.** Each ward copies the sheet and script, deploys the web app and answers
  Google's permission screens. We'll work to bring this down to about an hour (a "Make a copy"
  link, one Set up that does everything, safe defaults).
- **Updates per ward.** A new version is pasted into each ward's copy; it doesn't reach every
  ward at once.
- **Google's limits.** Each ward's account has its own daily email quota, and Google shows its
  own banner and permission screens on script pages.
- **No cross-ward view.** We can't see how wards use it, so help depends on what a ward tells us.

## If the Church wants it

If the Church ever wished to adopt this idea and own it, running it centrally on its own systems
would be far more convenient: one sign-in with Church accounts, leaders and members from the
Church's own records, no setup per ward, and updates for everyone at once. We'd gladly explain
how it works and hand over what we've learned. We didn't assume we could go that far on our own.

## Related

- `docs/superpowers/specs/2026-11-24-google-only-alternative-design.md` §8 (privacy, Handbook
  sections) and §12 (decisions).
- WardForward's full hosted app (`src/`, Cloudflare) stays built but is not offered to other
  wards on this basis.
