// The Theme page: save, uploads, remove, reset, preview, and who may use it (plan
// 2026-12-01-wardforward-ward-themes, Task 8). Names and addresses are invented.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { SELF } from 'cloudflare:test';
import { asUser, env, interceptDb, makeLeader, makeWard, uniqueEmail } from './helpers';
import { file, jpegBytes, pngBytes, SVG_BYTES, HTML_BYTES, webpBytes } from './themeFixtures';
import { BAND_MAX_BYTES, ACCENT_TOO_LIGHT } from '../src/lib/theme';

afterEach(() => vi.restoreAllMocks());

type Row = Record<string, unknown>;

async function row(wardId: string): Promise<Row> {
  return (await env.DB.prepare(`SELECT * FROM wards WHERE id = ?`).bind(wardId).first<Row>())!;
}

function themeCols(r: Row): Row {
  return Object.fromEntries(Object.entries(r).filter(([k]) => k.startsWith('theme_') || k === 'updated_at'));
}

async function r2Keys(wardId: string): Promise<string[]> {
  return (await env.FILES.list({ prefix: `themes/${wardId}/` })).objects.map((o) => o.key).sort();
}

function form(fields: Record<string, string | File>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
}

const BASE = { accent: '', fonts: '', band_position: 'center', band_fade: '0' };

async function send(path: string, cookie: string | null, fields: Record<string, string | File> = {}) {
  return SELF.fetch(`http://localhost${path}`, {
    method: 'POST',
    redirect: 'manual',
    headers: cookie ? { cookie } : {},
    body: form({ ...BASE, ...fields }),
  });
}

async function setup() {
  const w = await makeWard(env);
  const superCookie = await asUser(w.founderId);
  const member = await makeLeader(env, w.wardId, { email: uniqueEmail('member'), name: 'Mo Member' });
  const other = await makeWard(env);
  return { ...w, superCookie, memberCookie: await asUser(member), otherSuperCookie: await asUser(other.founderId) };
}

describe('Theme page: save', () => {
  it('a superadmin saves accent, fonts, band, position and fade; the portal wears it', async () => {
    const w = await setup();
    const res = await send(`/w/${w.wardId}/theme`, w.superCookie, {
      accent: ' #1D5C3A ', fonts: 'classic', band: file(jpegBytes(500), 'band.jpg', 'image/jpeg'), band_position: 'bottom', band_fade: '40',
    });
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(`/w/${w.wardId}/theme?ok=1`);
    const r = await row(w.wardId);
    expect(r.theme_accent).toBe('#1d5c3a');
    expect(r.theme_fonts).toBe('classic');
    expect(r.theme_band_type).toBe('image/jpeg');
    expect(r.theme_band_position).toBe('bottom');
    expect(r.theme_band_fade).toBe(40);
    expect(r.theme_band_hash).toMatch(/^[0-9a-f]{16}$/);
    expect(r.theme_updated_by_user_id).toBe(w.founderId);
    expect(r.theme_updated_at).toBeTruthy();
    const obj = await env.FILES.get(`themes/${w.wardId}/band-${r.theme_band_hash}`);
    expect(obj?.httpMetadata?.contentType).toBe('image/jpeg');
    await obj?.arrayBuffer();
    const portal = await (await SELF.fetch(`http://localhost/p/${w.prefix}`)).text();
    expect(portal).toContain(`/theme/${w.wardId}/band/${r.theme_band_hash}`);
    expect(portal).toContain('rgba(238,242,248,0.4)');
    expect(portal).toContain('background-position:center bottom');
    const page = await (await SELF.fetch(`http://localhost/w/${w.wardId}/theme?ok=1`, { headers: { cookie: w.superCookie } })).text();
    expect(page).toContain('Saved.');
    expect(page).toContain('value="#1d5c3a"');
    expect(page).toContain('<style id="wf-accent">');
  });

  it('a second band deletes the first object (its URL 404s); Remove icon deletes it and clears the hash', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, {
      band: file(jpegBytes(400), 'a.jpg', 'image/jpeg'), icon: file(pngBytes(32, 32), 'i.png', 'image/png'),
    });
    const first = await row(w.wardId);
    expect((await SELF.fetch(`http://localhost/theme/${w.wardId}/band/${first.theme_band_hash}`)).status).toBe(200);
    await send(`/w/${w.wardId}/theme`, w.superCookie, { band: file(webpBytes(400), 'b.webp', 'image/webp') });
    const second = await row(w.wardId);
    expect(second.theme_band_hash).not.toBe(first.theme_band_hash);
    expect(second.theme_band_type).toBe('image/webp');
    expect(second.theme_icon_hash).toBe(first.theme_icon_hash); // untouched
    expect(await r2Keys(w.wardId)).toEqual(
      [`themes/${w.wardId}/band-${second.theme_band_hash}`, `themes/${w.wardId}/icon-${first.theme_icon_hash}`].sort(),
    );
    const old = await SELF.fetch(`http://localhost/theme/${w.wardId}/band/${first.theme_band_hash}`);
    expect(old.status).toBe(404);
    await old.text();

    // Re-uploading the very same bytes keeps the object (same hash).
    await send(`/w/${w.wardId}/theme`, w.superCookie, { band: file(webpBytes(400), 'b.webp', 'image/webp') });
    expect(await r2Keys(w.wardId)).toContain(`themes/${w.wardId}/band-${second.theme_band_hash}`);

    await send(`/w/${w.wardId}/theme`, w.superCookie, { icon_remove: '1' });
    const third = await row(w.wardId);
    expect(third.theme_icon_hash).toBeNull();
    expect(third.theme_band_hash).toBe(second.theme_band_hash);
    expect(await r2Keys(w.wardId)).toEqual([`themes/${w.wardId}/band-${second.theme_band_hash}`]);
  });

  it('blank accent and WardForward fonts store NULL', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a', fonts: 'modern' });
    await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '  ', fonts: '' });
    const r = await row(w.wardId);
    expect(r.theme_accent).toBeNull();
    expect(r.theme_fonts).toBeNull();
  });

  it('refuses a bad choice with its message, writing nothing to D1 or R2', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a', band: file(jpegBytes(300), 'a.jpg', 'image/jpeg') });
    const before = themeCols(await row(w.wardId));
    const keys = await r2Keys(w.wardId);
    const cases: Array<[Record<string, string | File>, string]> = [
      [{ band: file(SVG_BYTES, 'evil.png', 'image/png') }, 'The band picture must be a JPEG, PNG or WebP file.'],
      [{ band: file(SVG_BYTES, 'evil.svg', 'image/svg+xml') }, 'The band picture must be a JPEG, PNG or WebP file.'],
      [{ band: file(HTML_BYTES, 'page.png', 'image/png') }, 'The band picture must be a JPEG, PNG or WebP file.'],
      [{ band: file(jpegBytes(), 'photo.png', 'image/png') }, 'The band picture must be a JPEG, PNG or WebP file.'],
      [{ band: file(jpegBytes(BAND_MAX_BYTES + 1), 'big.jpg', 'image/jpeg') }, 'The band picture must be 2 MB or smaller.'],
      [{ icon: file(pngBytes(64, 32), 'i.png', 'image/png') }, 'The icon must be square.'],
      [{ icon: file(SVG_BYTES, 'i.png', 'image/png') }, 'The icon must be a PNG file.'],
      [{ accent: '#ffff00' }, ACCENT_TOO_LIGHT],
      [{ accent: '"; } body{display:none' }, 'That colour isn’t a hex colour like #1d5c3a.'],
      [{ accent: 'red' }, 'That colour isn’t a hex colour like #1d5c3a.'],
      [{ fonts: 'comic' }, 'Pick one of the font choices.'],
      [{ band_fade: '95' }, 'The fade must be a whole number from 0 to 90.'],
      [{ band_fade: '-5' }, 'The fade must be a whole number from 0 to 90.'],
      [{ band_fade: '12.5' }, 'The fade must be a whole number from 0 to 90.'],
      [{ band_position: 'left' }, 'Pick top, center or bottom for the band picture.'],
      // A valid band with a bad accent: still nothing written (the band is not stored either).
      [{ accent: '#ffff00', band: file(jpegBytes(777), 'new.jpg', 'image/jpeg') }, ACCENT_TOO_LIGHT],
    ];
    for (const [fields, msg] of cases) {
      const res = await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a', ...fields });
      expect(res.status, msg).toBe(302);
      expect(decodeURIComponent(res.headers.get('location')!.split('?err=')[1] ?? ''), JSON.stringify(Object.keys(fields))).toBe(msg);
      expect(themeCols(await row(w.wardId)), msg).toEqual(before);
      expect(await r2Keys(w.wardId), msg).toEqual(keys);
    }
    // An empty file input is "no new picture", not an error.
    const empty = await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a', band: file(new Uint8Array(0), '', 'application/octet-stream') });
    expect(empty.headers.get('location')).toBe(`/w/${w.wardId}/theme?ok=1`);
    expect(await r2Keys(w.wardId)).toEqual(keys);
  });

  it('logs one audit line per change', async () => {
    const w = await setup();
    const log = vi.spyOn(console, 'log');
    await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a' });
    await send(`/w/${w.wardId}/theme/reset`, w.superCookie);
    const lines = log.mock.calls.map((c) => String(c[0])).filter((s) => s.includes('"audit"'));
    expect(lines.map((s) => JSON.parse(s))).toEqual([
      { audit: 'ward.theme.update', wardId: w.wardId, userId: w.founderId },
      { audit: 'ward.theme.reset', wardId: w.wardId, userId: w.founderId },
    ]);
  });
});

describe('Theme page: reset', () => {
  it('clears every theme column and deletes both pictures', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, {
      accent: '#1d5c3a', fonts: 'elegant', band: file(jpegBytes(300), 'a.jpg', 'image/jpeg'), band_position: 'top', band_fade: '20',
      icon: file(pngBytes(16, 16), 'i.png', 'image/png'),
    });
    expect(await r2Keys(w.wardId)).toHaveLength(2);
    const res = await send(`/w/${w.wardId}/theme/reset`, w.superCookie);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(`/w/${w.wardId}/theme?ok=1`);
    const r = await row(w.wardId);
    for (const c of ['theme_accent', 'theme_fonts', 'theme_band_hash', 'theme_band_type', 'theme_band_position', 'theme_band_fade', 'theme_icon_hash']) {
      expect(r[c], c).toBeNull();
    }
    expect(r.theme_updated_by_user_id).toBe(w.founderId);
    expect(await r2Keys(w.wardId)).toEqual([]);
    const portal = await (await SELF.fetch(`http://localhost/p/${w.prefix}`)).text();
    expect(portal).not.toContain('wf-theme');
  });
});

// Review round 1: a save or reset racing another change, and R2 failing after the row is saved.
const RACE_MSG = 'Someone else changed the theme while you were saving. Please check it and save again.';

// Runs `fn` with the DB binding wrapped so that `meanwhile` runs just before the first statement
// containing `marker` (the route's guarded UPDATE): another save landing in between.
async function withRace(marker: string, meanwhile: () => Promise<void>, fn: () => Promise<Response>): Promise<Response> {
  const e = env as unknown as { DB: D1Database };
  const original = e.DB;
  e.DB = interceptDb(original, marker, { before: meanwhile });
  try {
    return await fn();
  } finally {
    e.DB = original;
  }
}

// Every R2 delete throws (the row is already saved by then).
async function withFailingDeletes<T>(fn: () => Promise<T>): Promise<T> {
  const e = env as unknown as { FILES: R2Bucket };
  const original = e.FILES;
  e.FILES = new Proxy(original, {
    get(t, p) {
      if (p === 'delete') return async () => { throw new Error('r2 unavailable'); };
      const v = Reflect.get(t, p, t);
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });
  try {
    return await fn();
  } finally {
    e.FILES = original;
  }
}

describe('Theme page: saves that race, and R2 failing after the save', () => {
  it('a save whose pictures changed under it writes nothing, removes what it uploaded and says so', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { band: file(jpegBytes(400), 'a.jpg', 'image/jpeg') });
    const h1 = (await row(w.wardId)).theme_band_hash as string;
    // Meanwhile another save replaces the band with h2 (and its object).
    const h2 = 'abababababababab';
    const res = await withRace('theme_accent = ?,', async () => {
      await env.FILES.put(`themes/${w.wardId}/band-${h2}`, jpegBytes(500), { httpMetadata: { contentType: 'image/jpeg' } });
      await env.DB.prepare(`UPDATE wards SET theme_band_hash = ? WHERE id = ?`).bind(h2, w.wardId).run();
      await env.FILES.delete(`themes/${w.wardId}/band-${h1}`);
    }, () => send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a', icon: file(pngBytes(8, 8), 'i.png', 'image/png') }));
    expect(res.status).toBe(302);
    expect(decodeURIComponent(res.headers.get('location')!.split('?err=')[1] ?? '')).toBe(RACE_MSG);
    const r = await row(w.wardId);
    expect(r.theme_band_hash).toBe(h2); // the other save stands; h1 was not written back
    expect(r.theme_accent).toBeNull();
    expect(r.theme_icon_hash).toBeNull();
    // The icon this save uploaded is gone again; the other save's band is untouched.
    expect(await r2Keys(w.wardId)).toEqual([`themes/${w.wardId}/band-${h2}`]);
    const band = await SELF.fetch(`http://localhost/theme/${w.wardId}/band/${h2}`);
    expect(band.status).toBe(200);
    await band.arrayBuffer();
  });

  it('a reset racing a new picture leaves the new picture alone and says so', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a', band: file(jpegBytes(400), 'a.jpg', 'image/jpeg') });
    const h1 = (await row(w.wardId)).theme_band_hash as string;
    const h2 = 'cdcdcdcdcdcdcdcd';
    const res = await withRace('theme_accent = NULL', async () => {
      await env.FILES.put(`themes/${w.wardId}/band-${h2}`, jpegBytes(500), { httpMetadata: { contentType: 'image/jpeg' } });
      await env.DB.prepare(`UPDATE wards SET theme_band_hash = ? WHERE id = ?`).bind(h2, w.wardId).run();
      await env.FILES.delete(`themes/${w.wardId}/band-${h1}`);
    }, () => send(`/w/${w.wardId}/theme/reset`, w.superCookie));
    expect(decodeURIComponent(res.headers.get('location')!.split('?err=')[1] ?? '')).toBe(RACE_MSG);
    const r = await row(w.wardId);
    expect(r.theme_band_hash).toBe(h2);
    expect(r.theme_accent).toBe('#1d5c3a');
    expect(await r2Keys(w.wardId)).toEqual([`themes/${w.wardId}/band-${h2}`]);
  });

  it('a failed R2 delete after the save still answers Saved and logs the audit line', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { band: file(jpegBytes(400), 'a.jpg', 'image/jpeg') });
    const log = vi.spyOn(console, 'log');
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const saved = await withFailingDeletes(() =>
      send(`/w/${w.wardId}/theme`, w.superCookie, { band: file(webpBytes(400), 'b.webp', 'image/webp') }),
    );
    expect(saved.status).toBe(302);
    expect(saved.headers.get('location')).toBe(`/w/${w.wardId}/theme?ok=1`);
    expect((await row(w.wardId)).theme_band_type).toBe('image/webp');
    const reset = await withFailingDeletes(() => send(`/w/${w.wardId}/theme/reset`, w.superCookie));
    expect(reset.headers.get('location')).toBe(`/w/${w.wardId}/theme?ok=1`);
    expect((await row(w.wardId)).theme_band_hash).toBeNull();
    const audits = log.mock.calls.map((c) => String(c[0])).filter((s) => s.includes('"audit"')).map((s) => JSON.parse(s).audit);
    expect(audits).toEqual(['ward.theme.update', 'ward.theme.reset']);
    // Each failed delete is logged by key (no secrets in a key).
    expect(err.mock.calls.map((c) => String(c[0])).filter((s) => s.includes('[theme] could not delete'))).toHaveLength(2);
  });
});

describe('Theme page: preview', () => {
  it('its error page keeps the ward’s accent on the top bar', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a' });
    const res = await send(`/w/${w.wardId}/theme/preview`, w.superCookie, { accent: '#1d5c3a', band: file(SVG_BYTES, 'x.png', 'image/png') });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain('<style id="wf-accent">.nav{background:#1d5c3a;');
  });

  it('renders the real portal with the unsaved choices (a new band as a data: URL) and writes nothing', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { icon: file(pngBytes(16, 16), 'i.png', 'image/png') });
    const before = themeCols(await row(w.wardId));
    const keys = await r2Keys(w.wardId);
    const res = await send(`/w/${w.wardId}/theme/preview`, w.superCookie, {
      accent: '#8a3a20', fonts: 'garamond', band: file(jpegBytes(64), 'new.jpg', 'image/jpeg'), band_position: 'top', band_fade: '30',
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
    const html = await res.text();
    expect(html).toContain('Preview — not saved');
    expect(html).toContain('noindex');
    expect(html).toContain('#8a3a20');
    expect(html).toContain('eb-garamond-400.woff2');
    expect(html).toContain('url("data:image/jpeg;base64,');
    expect(html).toContain('background-position:center top');
    // The saved icon still shows.
    expect(html).toContain(`/theme/${w.wardId}/icon/${before.theme_icon_hash}`);
    expect(themeCols(await row(w.wardId))).toEqual(before);
    expect(await r2Keys(w.wardId)).toEqual(keys);
  });

  it('Remove in the preview hides the saved picture; nothing set shows the default look', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { icon: file(pngBytes(16, 16), 'i.png', 'image/png') });
    const html = await (await send(`/w/${w.wardId}/theme/preview`, w.superCookie, { icon_remove: '1' })).text();
    expect(html).toContain('Preview — not saved');
    expect(html).not.toContain('wf-theme');
    expect(html).not.toContain('rel="icon"');
    expect(await r2Keys(w.wardId)).toHaveLength(1);
  });

  it('a bad choice answers with an error page, not a redirect', async () => {
    const w = await setup();
    const res = await send(`/w/${w.wardId}/theme/preview`, w.superCookie, { band: file(SVG_BYTES, 'x.png', 'image/png') });
    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).toContain('The band picture must be a JPEG, PNG or WebP file.');
    expect(html).not.toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>');
  });
});

describe('Theme page: who may use it', () => {
  it('a plain member and another ward’s superadmin get 403 on GET and every POST; nothing changes', async () => {
    const w = await setup();
    await send(`/w/${w.wardId}/theme`, w.superCookie, { accent: '#1d5c3a', band: file(jpegBytes(300), 'a.jpg', 'image/jpeg') });
    const before = themeCols(await row(w.wardId));
    const keys = await r2Keys(w.wardId);
    for (const cookie of [w.memberCookie, w.otherSuperCookie]) {
      const g = await SELF.fetch(`http://localhost/w/${w.wardId}/theme`, { headers: { cookie } });
      expect(g.status).toBe(403);
      await g.text();
      for (const p of ['', '/preview', '/reset']) {
        const r = await send(`/w/${w.wardId}/theme${p}`, cookie, { accent: '#000000', band: file(jpegBytes(301), 'b.jpg', 'image/jpeg') });
        expect(r.status, p).toBe(403);
        await r.text();
      }
    }
    expect(themeCols(await row(w.wardId))).toEqual(before);
    expect(await r2Keys(w.wardId)).toEqual(keys);
  });

  it('signed out: sent to sign in', async () => {
    const w = await setup();
    const g = await SELF.fetch(`http://localhost/w/${w.wardId}/theme`, { redirect: 'manual' });
    expect(g.status).toBe(302);
    expect(g.headers.get('location')).toContain('/auth/login');
    for (const p of ['', '/preview', '/reset']) {
      const r = await send(`/w/${w.wardId}/theme${p}`, null, { accent: '#000000' });
      expect(r.status, p).toBe(302);
      expect(r.headers.get('location'), p).toContain('/auth/login');
    }
    expect((await row(w.wardId)).theme_accent).toBeNull();
  });

  it('the ward page shows the Theme link to superadmins only', async () => {
    const w = await setup();
    const sup = await (await SELF.fetch(`http://localhost/w/${w.wardId}`, { headers: { cookie: w.superCookie } })).text();
    expect(sup).toContain(`href="/w/${w.wardId}/theme"`);
    const mem = await (await SELF.fetch(`http://localhost/w/${w.wardId}`, { headers: { cookie: w.memberCookie } })).text();
    expect(mem).not.toContain(`/w/${w.wardId}/theme`);
  });

  it('the GET page shows the form with the current choices', async () => {
    const w = await setup();
    const html = await (await SELF.fetch(`http://localhost/w/${w.wardId}/theme`, { headers: { cookie: w.superCookie } })).text();
    expect(html).toContain('enctype="multipart/form-data"');
    expect(html).toContain(`formaction="/w/${w.wardId}/theme/preview"`);
    expect(html).toContain('formtarget="_blank"');
    expect(html).toContain(`action="/w/${w.wardId}/theme/reset"`);
    expect(html).toContain('2400 × 1000');
    expect(html).toContain('WardForward’s look');
    expect(html).not.toContain('wf-accent');
  });
});
