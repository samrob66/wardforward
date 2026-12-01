import { esc } from '../lib/html';
import { contactEmail, siteFooter } from './footer';

// The privacy page, https://wardforward.com/privacy (spec 2026-12-01 deploy prep §2 item 4).
// Served by both host routers (src/landing.ts, src/app.ts), public and indexable: Google's OAuth
// consent screen links to it. Styled like the landing; no external scripts or fonts.

// How to reach whoever runs WardForward: a mailto link when CONTACT_EMAIL is set, otherwise
// "the WardForward operator" (never an empty mailto).
function contactHtml(): string {
  const email = contactEmail();
  return email
    ? `the WardForward operator at <a href="mailto:${esc(email)}">${esc(email)}</a>`
    : 'the WardForward operator';
}

// The page text (a function, not a constant: the contact address is read per request). Trusted
// markup (our own constants); anything dynamic is escaped in contactHtml().
export function privacySections(): string {
  return `<!-- PRIVACY TEXT PENDING SAM'S OK -->
  <p>This page will explain what WardForward stores and who can see it. To ask for your data to
  be deleted, write to ${contactHtml()}.</p>`;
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
  a{color:#4a6fa5}
  .effective{font-size:.9rem;color:#4a5a6d}
</style>
</head>
<body>
<main>
  <a class="home" href="https://wardforward.com/">WardForward</a>
  <h1>Privacy</h1>
  <div class="divider"></div>
  ${privacySections()}
</main>
  ${siteFooter()}
</body>
</html>`;
}
