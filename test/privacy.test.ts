import { describe, it, expect, afterEach } from 'vitest';
import { SELF } from 'cloudflare:test';
import { env } from './helpers';

// The privacy page (spec 2026-12-01 deploy prep §2 item 4, §3b): served by both host routers,
// public (Google's OAuth review must find it), linked from the landing and every footer.
const DISCLAIMER =
  'WardForward is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.';

const mutable = env as unknown as { CONTACT_EMAIL?: string };
afterEach(() => {
  mutable.CONTACT_EMAIL = '';
});

async function get(url: string): Promise<{ res: Response; html: string }> {
  const res = await SELF.fetch(url, { redirect: 'manual' });
  return { res, html: await res.text() };
}

describe('/privacy', () => {
  it('is served on the landing host, indexable, with the footer', async () => {
    const { res, html } = await get('http://wardforward.com/privacy');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type') ?? '').toContain('text/html');
    expect(res.headers.get('x-robots-tag')).toBeNull();
    expect(html).toMatch(/<h1>[^<]*Privacy[^<]*<\/h1>/);
    expect(html).toContain(DISCLAIMER);
    expect(html).not.toMatch(/<meta name="robots"[^>]*noindex/);
    expect(html).toContain('<title>Privacy — WardForward</title>');
  });

  it('is served on the app host to a signed-out visitor, same page, no sign-in redirect', async () => {
    const landing = await get('http://wardforward.com/privacy');
    const app = await get('http://localhost/privacy');
    expect(app.res.status).toBe(200);
    expect(app.res.headers.get('location')).toBeNull();
    expect(app.html).toBe(landing.html);
  });

  it('with no CONTACT_EMAIL: no empty mailto, still says how to ask for deletion', async () => {
    mutable.CONTACT_EMAIL = '';
    const { html } = await get('http://wardforward.com/privacy');
    expect(html).not.toContain('mailto:');
    expect(html).toMatch(/delet/i);
    expect(html).toContain('the WardForward operator');
  });

  it('with CONTACT_EMAIL set: a mailto link to it', async () => {
    mutable.CONTACT_EMAIL = 'contact@wardforward.com';
    const { html } = await get('http://wardforward.com/privacy');
    expect(html).toContain('href="mailto:contact@wardforward.com"');
  });
});

describe('landing page', () => {
  it('links to /privacy, has no Donate and no dead links', async () => {
    const { res, html } = await get('http://wardforward.com/');
    expect(res.status).toBe(200);
    expect(html).toMatch(/href="\/privacy"/);
    expect(html).not.toMatch(/donate/i);
    expect(html).not.toContain('href="#"');
    expect(html).not.toContain('aria-disabled');
  });

  it('signs in through the app (APP_URL), not a disabled "coming soon" span', async () => {
    const { html } = await get('http://wardforward.com/');
    expect(env.APP_URL).toBe('http://localhost:8787');
    expect(html).toMatch(/<a class="btn btn-primary" href="http:\/\/localhost:8787\/">Sign in<\/a>/);
    expect(html).not.toContain('coming soon');
  });
});

describe('www.wardforward.com', () => {
  it('301s to the apex, keeping path and query', async () => {
    const { res } = await get('http://www.wardforward.com/a/b?x=1');
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://wardforward.com/a/b?x=1');
  });

  it('301s the bare host to the apex root', async () => {
    const { res } = await get('http://www.wardforward.com/');
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://wardforward.com/');
  });
});
