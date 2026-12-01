import { describe, it, expect } from 'vitest';
import wranglerToml from '../wrangler.toml?raw';
import devVarsExample from '../.dev.vars.example?raw';
import seedM44 from '../db/seed-m44.sql?raw';

// The committed wrangler.toml is the production config (spec 2026-12-01 deploy prep). Local dev
// overrides it from .dev.vars; tests override it from vitest.config.ts miniflare.bindings.

// The file without comments: whole-line comments and trailing " # ..." comments removed.
function code(text: string): string {
  return text
    .split(/\r?\n/)
    .map((l) => (/^\s*#/.test(l) ? '' : l.replace(/\s+#.*$/, '')))
    .join('\n');
}

const toml = code(wranglerToml);

describe('production config', () => {
  it('names the wirebriar Cloudflare account', () => {
    expect(toml).toMatch(/^account_id = "32118fd8b743720b15d9351b76701cc4"$/m);
  });

  it('[vars] hold the production values', () => {
    expect(toml).toMatch(/^APP_URL = "https:\/\/app\.wardforward\.com"$/m);
    expect(toml).toMatch(/^OPERATOR_EMAILS = "sam\.roberts@wirebriar\.com"$/m);
    expect(toml).toMatch(/^CONTACT_EMAIL = "contact@wardforward\.com"$/m);
    expect(toml).toMatch(/^TURNSTILE_SITE_KEY = "0x4AAAAAAGbnwyTT8znTvEWv"$/m);
  });

  it('has no local or test values outside comments and the local-only [dev] table', () => {
    const deployed = toml.replace(/^\[dev\]\s*$[\s\S]*?(?=^\[)/m, '');
    expect(deployed).not.toContain('[dev]');
    for (const bad of ['localhost', '127.0.0.1', '1x00000000000000000000AA', 'DEV_LOGIN', 'EMAIL_DELIVERY', 'DONATE_URL']) {
      expect(deployed, bad).not.toContain(bad);
    }
  });

  it('serves the three hostnames as Workers Custom Domains, not zone routes', () => {
    const routes = toml.split(/^\[\[routes\]\]\s*$/m).slice(1).map((r) => r.split(/^\[/m)[0]!);
    expect(routes).toHaveLength(3);
    const patterns = routes.map((r) => {
      expect(r).toMatch(/^custom_domain = true$/m);
      return /^pattern = "([^"]+)"$/m.exec(r)?.[1];
    });
    expect(patterns.sort()).toEqual(['app.wardforward.com', 'wardforward.com', 'www.wardforward.com']);
    expect(toml).not.toContain('zone_name');
    expect(toml).not.toMatch(/^route\s*=/m);
    for (const r of routes) expect(r).not.toContain('/*');
  });

  it('keeps `wrangler dev` on the app surface at localhost despite the routes', () => {
    // Without [dev] host, wrangler dev rewrites every request's host to the first route
    // (wardforward.com, the landing) and http://localhost:8787/p/m44 404s.
    const dev = toml.split(/^\[dev\]\s*$/m)[1]?.split(/^\[/m)[0] ?? '';
    expect(dev).toMatch(/^host = "localhost"$/m);
    expect(dev).toMatch(/^upstream_protocol = "http"$/m);
  });

  it('has no *.workers.dev copy and no per-version preview URLs', () => {
    // Unset, preview_urls keeps whatever the Worker already has (runbook step 4 can create the
    // Worker through `secret put` before the first deploy).
    expect(toml).toMatch(/^workers_dev = false$/m);
    expect(toml).toMatch(/^preview_urls = false$/m);
  });

  it('serves the theme fonts from public/ as static assets, through the Worker (host split first)', () => {
    const assets = toml.split(/^\[assets\]\s*$/m)[1]?.split(/^\[/m)[0] ?? '';
    expect(assets).toMatch(/^directory = "public"$/m);
    expect(assets).toMatch(/^binding = "ASSETS"$/m);
    // Without it Cloudflare would answer any public/ path on every host (the landing too)
    // before the Worker's host split in src/index.ts ran.
    expect(assets).toMatch(/^run_worker_first = true$/m);
  });

  it('keeps the storage names', () => {
    expect(toml).toMatch(/^bucket_name = "wardforward-files"$/m);
    expect(toml).toMatch(/^database_name = "wardforward-db"$/m);
  });

  it('.dev.vars.example pins the Turnstile test site key for local dev', () => {
    expect(devVarsExample).toMatch(/^TURNSTILE_SITE_KEY=1x00000000000000000000AA(\s|$)/m);
  });
});

describe('M44 seed', () => {
  it('carries the real unit number, not the placeholder', () => {
    expect(seedM44).toMatch(/INSERT OR IGNORE INTO wards[^;]*'wrd_m44', 'Mapleton 44th Ward', '2331349', 'm44'/);
    expect(seedM44).not.toContain('TBD-M44');
    expect(seedM44).not.toContain('NOTE (O2)');
  });
});
