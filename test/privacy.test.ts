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

describe('/privacy: the 2026-12-01 privacy follow-ups', () => {
  // Sign-in no longer keeps the picture link; volunteer rate limits keep a scrambled email.
  // The page writes apostrophes as ’ throughout, so the new sentence does too.
  it('says the picture link is not kept and the typed email is scrambled; the old sentences are gone', async () => {
    const { html } = await get('http://wardforward.com/privacy');
    expect(html).toContain(
      'We keep your name, email address and Google account ID, and the time you last signed in. We don’t keep the picture link.',
    );
    expect(html).toContain('For that we briefly record your IP address and a scrambled form of the email address typed in.');
    expect(html).not.toContain('We keep those and the time you last signed in.');
    expect(html).not.toContain('For that we briefly record your IP address and the email address typed in.');
    // The surrounding approved sentences stay.
    expect(html).toContain('Google sends us your name, email address, a Google account ID, and a link to your Google profile picture.');
    expect(html).toContain('We delete these records after 48 hours.');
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

describe('the approved privacy text (Sam, 2026-12-01)', () => {
  const HEADINGS = [
    'Who we are',
    'Leaders who sign in with Google',
    'Your ward',
    'What leaders build',
    'Volunteer sign-ups',
    'Requests for help',
    'Invitation emails and unsubscribing',
    'Cookies',
    'Who can see what',
    'Services we use',
    'Stopping abuse',
    'How long we keep things',
    'Getting a copy or deleting your information',
    'Changes',
  ];

  it('has every section heading, in order, as an h2, and no placeholder', async () => {
    const { html } = await get('http://wardforward.com/privacy');
    const found = [...html.matchAll(/<h2>([^<]*)<\/h2>/g)].map((m) => m[1]);
    expect(found).toEqual(HEADINGS);
    expect(html).not.toContain('PRIVACY TEXT PENDING');
    expect(html).not.toContain('Notes for Sam');
    expect(html).toMatch(/<h1>WardForward Privacy<\/h1>/);
  });

  it('carries the effective date and Sam\'s changes', async () => {
    mutable.CONTACT_EMAIL = 'contact@wardforward.com';
    const { html } = await get('http://wardforward.com/privacy');
    expect(html).toContain('Effective date: December 1, 2026');
    expect(html).toContain('On this page, &quot;we&quot; and &quot;us&quot; mean the WardForward operator.');
    expect(html).toContain('while your ward uses WardForward, or until you ask us to delete it');
    expect(html).toContain('within 30 days');
    expect(html).toContain('WardForward is meant for adults. A parent may give a child’s first name when signing the child up.');
    expect(html).toContain('We never sell your information.');
    expect(html).toContain('We delete these records after 48 hours.');
    // Both contact lines are mailto links to the configured address.
    expect(html.match(/href="mailto:contact@wardforward\.com"/g)?.length).toBe(3); // 2 in the text + footer
  });

  it('says who sees everything in a ward, right after the spaces bullet (Sam, 2026-12-01)', async () => {
    const { html } = await get('http://wardforward.com/privacy');
    const spaces =
      '<li>Inside a ward, a leader sees what belongs to the spaces they’re part of. Being higher up doesn’t automatically show everything.</li>';
    const admins =
      '<li>Each ward has one or more administrators (usually the leader who set the ward up). They can see everything in that ward, including sensitive requests. The bishopric sees every request that isn’t marked sensitive.</li>';
    expect(html).toContain(spaces + admins);
  });

  it('with no CONTACT_EMAIL, both contact lines name the operator instead', async () => {
    mutable.CONTACT_EMAIL = '';
    const { html } = await get('http://wardforward.com/privacy');
    expect(html).toContain('Questions? Ask the WardForward operator.');
    expect(html).toContain('Ask the WardForward operator and tell us your ward');
  });
});
