// Every public page of a themed ward wears its theme; leader pages get only the accent bar;
// the landing, /privacy, print and error pages never change (plan 2026-12-01-wardforward-ward-themes,
// Task 6). Names and addresses are invented.
import { describe, it, expect, beforeAll } from 'vitest';
import { SELF } from 'cloudflare:test';
import { asUser, env, makeLeader, sentEmails, uniqueEmail } from './helpers';
import { fixture, futureDate, type Fx } from './volFixtures';
import { submitSignup } from '../src/lib/volSignup';
import { cancelUrl, withdrawUrl } from '../src/lib/volSignup';
import { makeLinkToken } from '../src/lib/volSession';
import { unsubUrl } from '../src/lib/invitations';

const FUTURE = futureDate();
const BAND = '0123456789abcdef';
const ICON = 'fedcba9876543210';
const MARKS = ['wf-theme', 'wf-accent', '@font-face', 'wf-band'];

async function setTheme(wardId: string): Promise<void> {
  await env.DB.prepare(
    `UPDATE wards SET theme_accent = '#1d5c3a', theme_fonts = 'classic', theme_band_hash = ?, theme_band_type = 'image/jpeg',
            theme_icon_hash = ? WHERE id = ?`,
  )
    .bind(BAND, ICON, wardId)
    .run();
}

let ipN = 0;
function post(path: string, data: Record<string, string>, headers: Record<string, string> = {}) {
  return SELF.fetch(`http://localhost${path}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'cf-connecting-ip': `203.0.113.${++ipN % 250}`, ...headers },
    body: new URLSearchParams(data).toString(),
  });
}

async function get(path: string, headers: Record<string, string> = {}): Promise<{ status: number; html: string }> {
  const res = await SELF.fetch(`http://localhost${path}`, { redirect: 'manual', headers });
  return { status: res.status, html: await res.text() };
}

// A leader who signs up is a verified, approved volunteer at once (no verify email).
async function memberVolunteer(fx: Fx, name: string) {
  const email = uniqueEmail(name.split(' ')[0]!.toLowerCase());
  await makeLeader(env, fx.wardId, { email, name });
  await submitSignup(env, { wardId: fx.wardId, postId: fx.postId, roleId: fx.bigRoleId, name, email, bringing: null, now: new Date() });
  const v = await env.DB.prepare(`SELECT id FROM volunteers WHERE ward_id = ? AND email = ?`).bind(fx.wardId, email.toLowerCase()).first<{ id: string }>();
  const s = await env.DB.prepare(`SELECT id FROM vol_signups WHERE ward_id = ? AND volunteer_id = ?`).bind(fx.wardId, v!.id).first<{ id: string }>();
  return { email: email.toLowerCase(), id: v!.id, signupId: s!.id };
}

async function volCookie(fx: Fx, volunteerId: string): Promise<string> {
  const tok = await makeLinkToken(env, { typ: 'vacc', wardId: fx.wardId, id: volunteerId });
  const res = await SELF.fetch(`http://localhost/vol/access/${tok}`, { redirect: 'manual' });
  expect(res.status).toBe(302);
  return `wardforward_vol=${(res.headers.get('set-cookie') ?? '').match(/wardforward_vol=([^;]+)/)![1]}`;
}

// Every public page of the ward, as [label, status, html].
async function publicPages(fx: Fx): Promise<Array<[string, number, string]>> {
  const out: Array<[string, number, string]> = [];
  const add = async (label: string, p: Promise<{ status: number; html: string }> | Promise<Response>) => {
    const r = await p;
    if (r instanceof Response) out.push([label, r.status, await r.text()]);
    else out.push([label, r.status, r.html]);
  };
  await add('portal', get(`/p/${fx.prefix}`));
  await add('serve', get(`/serve/${fx.prefix}`));
  await add('help', get(`/help/${fx.prefix}`));
  await add('help form', get(`/help/${fx.prefix}/req-moving`));
  await add('help form error', post(`/help/${fx.prefix}/req-moving`, { 'cf-turnstile-response': 'fail', name: 'Ann Example' }));
  const reqEmail = uniqueEmail('requester');
  await add('help sent', post(`/help/${fx.prefix}/req-moving`, { 'cf-turnstile-response': 'ok', name: 'Ann Example', email: reqEmail, moving_dir: 'in' }));
  const verify = sentEmails().find((m) => m.to === reqEmail)!.html.match(/\/help\/verify\/([^"]+)"/)![1]!;
  await add('help verified', post(`/help/verify/${verify}`, {}));
  await add('post', get(`/v/${fx.publicId}`));
  const volEmail = uniqueEmail('volunteer');
  await add('signup result', post(`/v/${fx.publicId}/signup`, { 'cf-turnstile-response': 'ok', role_id: fx.bigRoleId, name: 'Val Sample', email: volEmail }));
  const s = await submitSignup(env, { wardId: fx.wardId, postId: fx.postId, roleId: fx.bigRoleId, name: 'Vic Sample', email: uniqueEmail('vic'), bringing: null, now: new Date() });
  const vTok = s.messages[0]!.html.match(/\/vol\/verify\/([^"]+)"/)![1]!;
  await add('vol verified', post(`/vol/verify/${vTok}`, {}));
  await add('mine signed out', get(`/vol/${fx.prefix}/me`));
  await add('link sent', post(`/vol/${fx.prefix}/me/link`, { 'cf-turnstile-response': 'ok', email: uniqueEmail('nobody') }));
  const m = await memberVolunteer(fx, 'Mae Example');
  const cookie = await volCookie(fx, m.id);
  await add('mine', get(`/vol/${fx.prefix}/me`, { cookie }));
  await add('discord callback', get('/vol/discord/callback', { cookie }));
  const cancel = new URL(await cancelUrl(env, fx.wardId, m.signupId, new Date())).pathname;
  await add('cancel', get(cancel));
  const withdraw = new URL(await withdrawUrl(env, fx.wardId, m.signupId, new Date())).pathname;
  await add('withdraw', get(withdraw));
  await add('cancelled', post(cancel, {}));
  const unsub = new URL(await unsubUrl(env, fx.wardId, 'someone@example.com')).pathname;
  await add('unsub', get(unsub));
  await add('unsubscribed', post(unsub, {}));
  return out;
}

describe('a themed ward', () => {
  let fx: Fx;
  let plain: Fx;
  beforeAll(async () => {
    fx = await fixture({ date: FUTURE });
    plain = await fixture({ date: FUTURE });
    await setTheme(fx.wardId);
  });

  it('every public page wears the theme (style, band, icon)', async () => {
    const pages = await publicPages(fx);
    expect(pages.length).toBe(19);
    for (const [label, status, html] of pages) {
      expect(status, label).toBeLessThan(500);
      expect(html, label).toContain('id="wf-theme"');
      expect(html, label).toContain(`url("/theme/${fx.wardId}/band/${BAND}")`);
      expect(html, label).toContain('<div class="wf-band" aria-hidden="true"></div>');
      expect(html, label).toContain(`<link rel="icon" type="image/png" href="/theme/${fx.wardId}/icon/${ICON}">`);
      expect(html, label).toContain('url(/assets/fonts/gelasio-400.woff2)');
      expect(html, label).not.toContain('wf-accent');
    }
  }, 60_000);

  it('a ward with no theme: none of it, anywhere', async () => {
    for (const [label, , html] of await publicPages(plain)) {
      for (const m of MARKS) expect(html, `${label}: ${m}`).not.toContain(m);
    }
  }, 60_000);

  it('leader pages get the accent bar only', async () => {
    const cookie = await asUser(fx.eqPres);
    for (const path of [`/w/${fx.wardId}`, `/w/${fx.wardId}/service`, `/w/${fx.wardId}/vol/${fx.postId}`, `/w/${fx.wardId}/catalog`]) {
      const { status, html } = await get(path, { cookie });
      expect(status, path).toBe(200);
      expect(html, path).toContain('<style id="wf-accent">.nav{background:#1d5c3a;color:#ffffff}');
      expect(html, path).not.toContain('wf-theme');
      expect(html, path).not.toContain('@font-face');
      expect(html, path).not.toContain('wf-band');
    }
    const other = await get(`/w/${plain.wardId}`, { cookie: await asUser(plain.eqPres) });
    expect(other.status).toBe(200);
    for (const m of MARKS) expect(other.html, m).not.toContain(m);
  });

  it('print, privacy, landing and error pages never change', async () => {
    const pages = [
      await get(`/p/${fx.prefix}/print`),
      await get('/privacy'),
      await get('/', { host: 'wardforward.com' }),
      await get('/privacy', { host: 'wardforward.com' }),
      await get(`/p/${fx.prefix}/nothing-here`),
      await get('/v/no-such-post'),
      await get(`/vol/cancel/not-a-token`),
    ];
    for (const { html } of pages) for (const m of MARKS) expect(html, m).not.toContain(m);
  });

  it('a suspended ward: its public pages are not found, unthemed', async () => {
    const s = await fixture({ date: FUTURE });
    await setTheme(s.wardId);
    await env.DB.prepare(`UPDATE wards SET status = 'suspended' WHERE id = ?`).bind(s.wardId).run();
    for (const path of [`/p/${s.prefix}`, `/serve/${s.prefix}`, `/help/${s.prefix}`, `/v/${s.publicId}`, `/vol/${s.prefix}/me`]) {
      const { status, html } = await get(path);
      expect(status, path).toBe(404);
      expect(html, path).not.toContain('wf-theme');
    }
    const unsub = new URL(await unsubUrl(env, s.wardId, 'someone@example.com')).pathname;
    expect((await get(unsub)).html).not.toContain('wf-theme');
  });
});
