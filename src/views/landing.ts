import { env } from 'cloudflare:workers';
import type { Env } from '../types';
import { esc } from '../lib/html';
import { siteFooter } from './footer';

// The app's home page (APP_URL, [vars] in wrangler.toml), read from the Worker's env the way
// contactEmail() reads CONTACT_EMAIL.
export function appHome(e: Pick<Env, 'APP_URL'> = env as unknown as Env): string {
  return (e.APP_URL ?? '').trim().replace(/\/+$/, '') + '/';
}

// wardforward.com static landing: Sign in goes to the app; no Donate (spec 2026-12-01 §3c).
export function renderLanding(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WardForward — tools for ward leaders</title>
<meta name="description" content="Self-hosted tools for Latter-day Saint ward leaders: curated solutions and shareable, printable portal pages.">
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Georgia,serif;color:#2c3a4a;min-height:100vh;
    background:linear-gradient(160deg,#eef2f8,#dbe3ef);
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    text-align:center;padding:3rem 1.25rem;line-height:1.6}
  h1{font-size:2.4rem;color:#1d3557;letter-spacing:.01em}
  .tag{font-size:1.05rem;color:#4a5a6d;max-width:36rem;margin:1rem auto 0}
  .divider{width:64px;height:3px;background:#c9b882;border-radius:2px;margin:1.6rem auto}
  .cta{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center;margin-top:.5rem}
  .btn{display:inline-block;padding:.7rem 1.5rem;border-radius:24px;text-decoration:none;font-size:.95rem}
  .btn-primary{background:#1d3557;color:#fff}
  .privacy{font-size:.85rem;margin-top:1.2rem}
  .privacy a{color:#4a6fa5}
</style>
</head>
<body>
  <h1>WardForward</h1>
  <p class="tag">Self-hosted tools for ward leaders — curated solutions, tracked and assembled
     into shareable, printable portal pages.</p>
  <p class="tag">New Executive Secretary? Your first move is to sign in and request your ward. An operator approves each ward, and then your setup steps are waiting under Start here.</p>
  <div class="divider"></div>
  <div class="cta">
    <a class="btn btn-primary" href="${esc(appHome())}">Sign in</a>
  </div>
  <p class="privacy"><a href="/privacy">Privacy</a></p>
  ${siteFooter()}
</body>
</html>`;
}
