import { esc } from '../lib/html';
import { contactEmail, siteFooter } from './footer';

// The privacy page, https://wardforward.com/privacy (spec 2026-12-01 deploy prep §2 item 4).
// Served by both host routers (src/landing.ts, src/app.ts), public and indexable: Google's OAuth
// consent screen links to it. Styled like the landing; no external scripts or fonts.
//
// The text is Sam's approved draft (drafts/WardForward-Privacy-Page-DRAFT-1.docx, approved
// 2026-12-01) with his five changes: "we" defined as the WardForward operator, the keeping
// wording, deletion "within 30 days", the line about adults and children, and the effective
// date; plus one bullet Sam added the same day (ward administrators and the bishopric, under
// "Who can see what"). Every claim was checked against the code in the draft's notes; change the text only
// with Sam's OK, and keep it matching what the code does.

export const PRIVACY_EFFECTIVE_DATE = 'December 1, 2026';

// A paragraph of plain text, a bullet list, or trusted markup built here (the contact lines).
type Block = string | { ul: string[] } | { html: string };

interface Section {
  heading: string;
  blocks: Block[];
}

// "Email contact@… " when CONTACT_EMAIL is set, otherwise the operator (never an empty mailto).
function mailto(email: string): string {
  return `<a href="mailto:${esc(email)}">${esc(email)}</a>`;
}

function questionsLine(email: string): string {
  return email ? `Questions? Email ${mailto(email)}.` : 'Questions? Ask the WardForward operator.';
}

function deletionLine(email: string): string {
  const start = email ? `Email ${mailto(email)}` : 'Ask the WardForward operator';
  return `${start} and tell us your ward and what you’d like: a copy of your information, a correction, or deletion. We’ll take care of it within 30 days and let you know when it’s done.`;
}

const INTRO: string[] = [
  'WardForward helps ward leaders set up simple tools, share links and QR codes, and organize service. This page explains what we keep, why, who can see it, and how long we keep it.',
  'The short version: we keep only what the tool needs to work. We show no ads. We use no analytics or tracking. We never sell your information.',
];

function sections(email: string): Section[] {
  return [
    {
      heading: 'Who we are',
      blocks: [
        'On this page, "we" and "us" mean the WardForward operator.',
        'WardForward is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.',
        { html: questionsLine(email) },
      ],
    },
    {
      heading: 'Leaders who sign in with Google',
      blocks: [
        'Leaders sign in with their Google account. We ask Google only for your basic profile. Google sends us your name, email address, a Google account ID, and a link to your Google profile picture. We keep your name, email address and Google account ID, and the time you last signed in. We don’t keep the picture link. We never see your Google password.',
      ],
    },
    {
      heading: 'Your ward',
      blocks: [
        'For each ward we keep its name, unit number, short name (like "m44") and time zone. For each leader we keep which wards and spaces they belong to, their role, and their calling. When a leader invites someone, we keep that person’s email address and calling so the invitation can be accepted. When someone asks to start or join a ward, we keep their name, email, calling and unit number for the review.',
      ],
    },
    {
      heading: 'What leaders build',
      blocks: [
        'Leaders add spaces, portals, notes, tasks, progress on catalog items, links, short links, and uploaded files and pictures. Uploaded files are stored with Cloudflare.',
      ],
    },
    {
      heading: 'Volunteer sign-ups',
      blocks: [
        'You don’t need a Google account to volunteer. When you sign up, we keep your name and email address, what you signed up for, and what you said you’d bring. If you sign up a child, we keep the child’s first name. We also keep whether a leader has approved you.',
        'WardForward is meant for adults. A parent may give a child’s first name when signing the child up.',
        'If you choose "Connect Discord," we keep only your Discord user ID so we can send your confirmations and reminders there too. Those messages can include the event details the leader added (for example, an address). You can disconnect Discord at any time from My sign-ups, and we erase the ID.',
      ],
    },
    {
      heading: 'Requests for help',
      blocks: [
        'When you ask your ward for help, we keep your name, email address, phone number if you give one, and a short note. Some kinds of request ask one or two more things, like a moving date. The email leaders get says only that a request came in, not what it says. We delete a request 30 days after it is closed. We delete a request you never confirmed by email after 7 days.',
      ],
    },
    {
      heading: 'Invitation emails and unsubscribing',
      blocks: [
        'A leader may send invitations to a service opportunity. We delete the list of addresses once the invitations have gone out. Every invitation has a one-click unsubscribe link. If you use it, we keep a scrambled code made from your address (not the address itself) so that ward never sends you another invitation. Unsubscribing doesn’t stop emails about sign-ups you made yourself.',
      ],
    },
    {
      heading: 'Cookies',
      blocks: [
        'We use only the cookies sign-in needs:',
        {
          ul: [
            'wardforward_session: keeps a leader signed in, for up to 7 days.',
            'wardforward_oauth: used for 10 minutes during Google sign-in.',
            'wardforward_vol: keeps a volunteer signed in to My sign-ups, for up to 14 days.',
            'wardforward_vol_dc: used for 10 minutes while you connect Discord.',
          ],
        },
        'We have no advertising, analytics or tracking cookies.',
      ],
    },
    {
      heading: 'Who can see what',
      blocks: [
        {
          ul: [
            'Your ward is the boundary. Nothing you add is shown to another ward.',
            'Inside a ward, a leader sees what belongs to the spaces they’re part of. Being higher up doesn’t automatically show everything.',
            'Each ward has one or more administrators (usually the leader who set the ward up). They can see everything in that ward, including sensitive requests. The bishopric sees every request that isn’t marked sensitive.',
            'A public portal can be seen by anyone with the link. We ask search engines not to list it. Short links are public too, because they exist to be shared.',
            'The public sign-up page never shows volunteers’ names or email addresses. Private details, like an address, go only to approved, confirmed volunteers and to leaders.',
            'A day-before reminder lists the names of the others helping with the same opportunity.',
            'A request for help is seen only by the leaders responsible for that kind of request. Christmas and other sensitive requests are seen by even fewer.',
          ],
        },
      ],
    },
    {
      heading: 'Services we use',
      blocks: [
        'Cloudflare runs WardForward: its servers, database, file storage and email (Cloudflare Email Service). Cloudflare Turnstile checks that public forms are filled in by a person; it receives your IP address for that check. Google handles leader sign-in. Discord is used only if you connect it. Each service handles your information only to do its job for us.',
      ],
    },
    {
      heading: 'Stopping abuse',
      blocks: [
        'Public forms send email, so we limit how often they can be used. For that we briefly record your IP address and a scrambled form of the email address typed in. We delete these records after 48 hours.',
      ],
    },
    {
      heading: 'How long we keep things',
      blocks: [
        'Requests for help and abuse-protection records are deleted on the schedules above. Everything else is kept while your ward uses WardForward, or until you ask us to delete it.',
      ],
    },
    {
      heading: 'Getting a copy or deleting your information',
      blocks: [{ html: deletionLine(email) }],
    },
    {
      heading: 'Changes',
      blocks: ['If we change how we handle information, we’ll update this page and its effective date.'],
    },
  ];
}

function renderBlock(b: Block): string {
  if (typeof b === 'string') return `<p>${esc(b)}</p>`;
  if ('ul' in b) return `<ul>${b.ul.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>`;
  return `<p>${b.html}</p>`;
}

// The page text (a function, not a constant: the contact address is read per request).
export function privacySections(): string {
  const email = contactEmail();
  const intro = INTRO.map((p) => `<p>${esc(p)}</p>`).join('\n  ');
  const body = sections(email)
    .map((s) => `<h2>${esc(s.heading)}</h2>\n  ${s.blocks.map(renderBlock).join('\n  ')}`)
    .join('\n  ');
  return `<p class="effective">Effective date: ${esc(PRIVACY_EFFECTIVE_DATE)}</p>
  ${intro}
  ${body}`;
}

export function renderPrivacy(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Privacy — WardForward</title>
<meta name="description" content="What WardForward stores, who can see it, and how to ask for it to be deleted.">
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Georgia,serif;color:#2c3a4a;min-height:100vh;
    background:linear-gradient(160deg,#eef2f8,#dbe3ef);padding:3rem 1.25rem;line-height:1.6}
  main{max-width:40rem;margin:0 auto}
  .home{font-size:.9rem;color:#4a6fa5;text-decoration:none}
  h1{font-size:2rem;color:#1d3557;margin-top:1rem}
  .divider{width:64px;height:3px;background:#c9b882;border-radius:2px;margin:1.2rem 0 1.6rem}
  h2{font-size:1.2rem;color:#1d3557;margin:1.8rem 0 .4rem}
  p,li{color:#2c3a4a;margin-top:.6rem}
  ul{padding-left:1.3rem}
  a{color:#4a6fa5;overflow-wrap:anywhere}
  .effective{font-size:.9rem;color:#4a5a6d;margin-top:0}
</style>
</head>
<body>
<main>
  <a class="home" href="https://wardforward.com/">WardForward</a>
  <h1>WardForward Privacy</h1>
  <div class="divider"></div>
  ${privacySections()}
</main>
  ${siteFooter()}
</body>
</html>`;
}
