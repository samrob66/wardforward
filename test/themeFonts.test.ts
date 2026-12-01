// Self-hosted theme fonts (plan 2026-12-01-wardforward-ward-themes, Task 4): woff2 files in
// public/assets/fonts/, served by the app router through the ASSETS binding, never on the landing.
import { describe, it, expect } from 'vitest';
import { SELF } from 'cloudflare:test';
import licenses from '../public/assets/fonts/LICENSES.md?raw';
import { FONT_PAIRS, fontFiles } from '../src/lib/theme';
import { countQueries } from './helpers';

describe('GET /assets/fonts/:file', () => {
  it('serves every font file a pair names, as font/woff2 with a long immutable cache', async () => {
    expect(fontFiles()).toHaveLength(14);
    for (const f of fontFiles()) {
      const res = await SELF.fetch(`http://localhost/assets/fonts/${f}`);
      expect(res.status, f).toBe(200);
      expect(res.headers.get('content-type'), f).toBe('font/woff2');
      expect(res.headers.get('cache-control'), f).toBe('public, max-age=31536000, immutable');
      expect(res.headers.get('x-content-type-options'), f).toBe('nosniff');
      const body = new Uint8Array(await res.arrayBuffer());
      // woff2 magic: 'wOF2'
      expect([...body.slice(0, 4)], f).toEqual([0x77, 0x4f, 0x46, 0x32]);
    }
  });

  it('reads no D1 row (registered before the session middleware)', async () => {
    const n = await countQueries(async () => {
      const res = await SELF.fetch('http://localhost/assets/fonts/gelasio-400.woff2', {
        headers: { cookie: 'wardforward_session=not-a-real-session' },
      });
      await res.arrayBuffer();
    });
    expect(n).toBe(0);
  });

  it('404s for anything that is not a known woff2 file name', async () => {
    for (const p of [
      '/assets/fonts/nope.woff2',
      '/assets/fonts/LICENSES.md',
      '/assets/fonts/../wrangler.toml',
      '/assets/fonts/%2e%2e%2fwrangler.toml',
      '/assets/fonts/Gelasio-400.woff2',
      '/assets/fonts/gelasio-400.woff2.map',
      '/assets/LICENSES.md',
    ]) {
      const res = await SELF.fetch(`http://localhost${p}`);
      expect(res.status, p).toBe(404);
      await res.arrayBuffer();
    }
  });

  it('is not served on the landing host', async () => {
    for (const host of ['wardforward.com', 'www.wardforward.com']) {
      const res = await SELF.fetch('http://localhost/assets/fonts/gelasio-400.woff2', { headers: { host }, redirect: 'manual' });
      expect(res.status, host).not.toBe(200);
      await res.arrayBuffer();
    }
  });
});

describe('public/assets/fonts/LICENSES.md', () => {
  it('lists every family in FONT_PAIRS and every file, under the SIL OFL 1.1', () => {
    for (const p of Object.values(FONT_PAIRS)) {
      expect(licenses).toContain(`| ${p.heading.family} |`);
      expect(licenses).toContain(`| ${p.body.family} |`);
    }
    for (const f of fontFiles()) expect(licenses).toContain(f);
    expect(licenses).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });
});
