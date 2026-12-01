import { env } from 'cloudflare:workers';
import type { Env } from '../types';
import { esc } from '../lib/html';

// General Handbook 38.8.21.2: an online resource made to help with callings must say it is not
// an official, Church-sponsored product, and should give contact information. Every page shell
// (landing, layout, portal, print, not-found, privacy) renders siteFooter(); every email gets
// the same text from src/lib/mail.ts.
export const DISCLAIMER =
  'WardForward is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.';

// CONTACT_EMAIL ([vars] in wrangler.toml); "" hides the contact link (the Privacy link stays).
// Read from the Worker's env (the `cloudflare:workers` import is the same per-deployment env
// every handler gets), so page shells need no env threaded through every view.
export function contactEmail(e: Pick<Env, 'CONTACT_EMAIL'> = env as unknown as Env): string {
  return (e.CONTACT_EMAIL ?? '').trim();
}

// The privacy page lives on the landing host (src/views/privacy.ts; also served on the app host).
// Absolute, so the same footer works on both hosts and in print.
export const PRIVACY_URL = 'https://wardforward.com/privacy';

export function siteFooter(o: { print?: boolean } = {}): string {
  const contact = contactEmail();
  const style = o.print
    ? 'margin:1.2em auto 0;max-width:60em;font-size:.55em;color:#6b7a8d;text-align:center;line-height:1.4'
    : 'max-width:44rem;margin:2.5rem auto 1.5rem;padding:0 1.25rem;font-size:.75rem;color:#6b7a8d;text-align:center;line-height:1.5';
  const contactPart = contact
    ? ` · Contact: <a href="mailto:${esc(contact)}">${esc(contact)}</a>`
    : '';
  const line = `<p><a href="${esc(PRIVACY_URL)}">Privacy</a>${contactPart}</p>`;
  return `<footer class="wf-footer" style="${style}"><p>${esc(DISCLAIMER)}</p>${line}</footer>`;
}
