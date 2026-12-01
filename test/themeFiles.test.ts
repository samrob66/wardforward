// GET /theme/:wardId/:kind/:version: a ward's band picture and icon (plan
// 2026-12-01-wardforward-ward-themes, Task 7). Public for active wards only; the version must be
// the stored hash; Content-Type comes from our own check, never the R2 object's metadata.
import { describe, it, expect } from 'vitest';
import { SELF } from 'cloudflare:test';
import { countQueries, env, makeWard } from './helpers';
import { jpegBytes, pngBytes } from './themeFixtures';

async function themed(bandHash = 'aaaabbbbccccdddd', iconHash = '1111222233334444') {
  const w = await makeWard(env);
  const band = jpegBytes(300);
  const icon = pngBytes(64, 64, 200);
  // Deliberately wrong metadata on the object: the route must not trust it.
  await env.FILES.put(`themes/${w.wardId}/band-${bandHash}`, band, { httpMetadata: { contentType: 'text/html' } });
  await env.FILES.put(`themes/${w.wardId}/icon-${iconHash}`, icon, { httpMetadata: { contentType: 'image/svg+xml' } });
  await env.DB.prepare(`UPDATE wards SET theme_band_hash = ?, theme_band_type = 'image/jpeg', theme_icon_hash = ? WHERE id = ?`)
    .bind(bandHash, iconHash, w.wardId)
    .run();
  return { ...w, band, icon, bandHash, iconHash };
}

async function get(path: string, headers: Record<string, string> = {}) {
  const res = await SELF.fetch(`http://localhost${path}`, { headers, redirect: 'manual' });
  return { res, body: new Uint8Array(await res.arrayBuffer()) };
}

describe('GET /theme/:wardId/:kind/:version', () => {
  it('serves the band and the icon with our type, nosniff, a year immutable cache and noindex', async () => {
    const w = await themed();
    const b = await get(`/theme/${w.wardId}/band/${w.bandHash}`);
    expect(b.res.status).toBe(200);
    expect(b.res.headers.get('content-type')).toBe('image/jpeg');
    expect(b.res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(b.res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(b.res.headers.get('x-robots-tag')).toBe('noindex');
    expect([...b.body]).toEqual([...w.band]);
    const i = await get(`/theme/${w.wardId}/icon/${w.iconHash}`);
    expect(i.res.status).toBe(200);
    expect(i.res.headers.get('content-type')).toBe('image/png');
    expect(i.res.headers.get('x-content-type-options')).toBe('nosniff');
    expect([...i.body]).toEqual([...w.icon]);
  });

  it('reads one D1 row and no session', async () => {
    const w = await themed();
    const n = await countQueries(async () => {
      await get(`/theme/${w.wardId}/band/${w.bandHash}`, { cookie: 'wardforward_session=x' });
    });
    expect(n).toBe(1);
  });

  it('404s: wrong version, unknown kind, the other kind’s hash, another ward, suspended ward, missing object, landing host', async () => {
    const w = await themed();
    const other = await themed('9999888877776666', '5555666677778888');
    const notFound = [
      `/theme/${w.wardId}/band/0000000000000000`,
      `/theme/${w.wardId}/logo/${w.bandHash}`,
      `/theme/${w.wardId}/icon/${w.bandHash}`,
      `/theme/${w.wardId}/band/${w.iconHash}`,
      `/theme/${other.wardId}/band/${w.bandHash}`,
      `/theme/${w.wardId}/band/${w.bandHash.toUpperCase()}`,
      `/theme/wrd_nope/band/${w.bandHash}`,
    ];
    for (const p of notFound) expect((await get(p)).res.status, p).toBe(404);

    // The stored hash with its R2 object gone.
    await env.FILES.delete(`themes/${w.wardId}/icon-${w.iconHash}`);
    expect((await get(`/theme/${w.wardId}/icon/${w.iconHash}`)).res.status).toBe(404);

    // A band type that is not one of ours (set by hand): not served.
    await env.DB.prepare(`UPDATE wards SET theme_band_type = 'image/svg+xml' WHERE id = ?`).bind(other.wardId).run();
    expect((await get(`/theme/${other.wardId}/band/${other.bandHash}`)).res.status).toBe(404);

    // Suspended.
    await env.DB.prepare(`UPDATE wards SET status = 'suspended' WHERE id = ?`).bind(w.wardId).run();
    expect((await get(`/theme/${w.wardId}/band/${w.bandHash}`)).res.status).toBe(404);
    await env.DB.prepare(`UPDATE wards SET status = 'active' WHERE id = ?`).bind(w.wardId).run();
    expect((await get(`/theme/${w.wardId}/band/${w.bandHash}`)).res.status).toBe(200);

    // Landing host.
    expect((await get(`/theme/${w.wardId}/band/${w.bandHash}`, { host: 'wardforward.com' })).res.status).toBe(404);
  });
});
