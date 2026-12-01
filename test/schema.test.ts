import { describe, it, expect } from 'vitest';
import schemaSql from '../db/schema.sql?raw';
import themesUpgradeSql from '../db/upgrade-2026-12-ward-themes.sql?raw';
import { env, makeWard, schemaStatements } from './helpers';
import { newId } from '../src/lib/ids';

const VOL_TABLES = [
  'vol_posts', 'vol_dates', 'vol_roles', 'volunteers', 'vol_signups', 'vol_editors', 'vol_tokens', 'vol_rate_events',
];

describe('test harness', () => {
  it('uses the test bindings, never the local .dev.vars secrets', () => {
    expect(env.EMAIL_DELIVERY).toBe('');
    expect(env.DISCORD_BOT_TOKEN).toBe('test');
    expect(env.SESSION_SECRET).toBe('test-session-secret-0123456789abcdef');
  });

  it('intercepts outbound fetch', async () => {
    const { sentFetches } = await import('./helpers');
    const r = await fetch('https://discord.com/api/v10/users/@me/channels', { method: 'POST', body: '{"a":1}', headers: { 'content-type': 'application/json' } });
    expect(r.ok).toBe(true);
    expect(sentFetches()).toHaveLength(1);
    expect(sentFetches()[0]!.body).toEqual({ a: 1 });
  });
});

describe('volunteer schema', () => {
  it('every vol table carries ward_id', async () => {
    for (const t of VOL_TABLES) {
      const cols = (await env.DB.prepare(`PRAGMA table_info(${t})`).all<{ name: string }>()).results.map((c) => c.name);
      expect(cols, t).toContain('ward_id');
    }
  });

  it('wards default to America/Denver', async () => {
    const { wardId } = await makeWard(env);
    const row = await env.DB.prepare('SELECT timezone FROM wards WHERE id=?').bind(wardId).first<{ timezone: string }>();
    expect(row!.timezone).toBe('America/Denver');
  });

  it('one active sign-up per volunteer per role', async () => {
    const { wardId, spaces } = await makeWard(env);
    const postId = newId('vp');
    const dateId = newId('vd');
    const roleId = newId('vr');
    const volId = newId('vv');
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO vol_posts (id, ward_id, space_id, public_id, title) VALUES (?, ?, ?, ?, 'T')`)
        .bind(postId, wardId, spaces['elders-quorum'], newId('pub')),
      env.DB.prepare(`INSERT INTO vol_dates (id, ward_id, post_id, date) VALUES (?, ?, ?, '2026-12-06')`)
        .bind(dateId, wardId, postId),
      env.DB.prepare(`INSERT INTO vol_roles (id, ward_id, post_id, date_id, name, needed) VALUES (?, ?, ?, ?, 'Movers', 2)`)
        .bind(roleId, wardId, postId, dateId),
      env.DB.prepare(`INSERT INTO volunteers (id, ward_id, email, name) VALUES (?, ?, 'a@example.test', 'A')`)
        .bind(volId, wardId),
    ]);
    const ins = (status: string) =>
      env.DB.prepare(
        `INSERT INTO vol_signups (id, ward_id, post_id, role_id, volunteer_id, status) VALUES (?, ?, ?, ?, ?, ?)`,
      )
        .bind(newId('vs'), wardId, postId, roleId, volId, status)
        .run();
    await ins('waiting');
    await expect(ins('waiting')).rejects.toThrow();
    await expect(ins('confirmed')).rejects.toThrow();
    // An ended sign-up doesn't block a new one.
    await env.DB.prepare(`UPDATE vol_signups SET status = 'cancelled' WHERE role_id = ?`).bind(roleId).run();
    await ins('waiting');
    await expect(ins('bogus')).rejects.toThrow();
  });

  it('one active sign-up per volunteer, role and child name (case-insensitive)', async () => {
    const { wardId, spaces } = await makeWard(env);
    const postId = newId('vp');
    const dateId = newId('vd');
    const roleId = newId('vr');
    const volId = newId('vv');
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO vol_posts (id, ward_id, space_id, public_id, title) VALUES (?, ?, ?, ?, 'T')`)
        .bind(postId, wardId, spaces['primary'], newId('pub')),
      env.DB.prepare(`INSERT INTO vol_dates (id, ward_id, post_id, date) VALUES (?, ?, ?, '2026-12-06')`)
        .bind(dateId, wardId, postId),
      env.DB.prepare(`INSERT INTO vol_roles (id, ward_id, post_id, date_id, name, needed) VALUES (?, ?, ?, ?, 'Helpers', 5)`)
        .bind(roleId, wardId, postId, dateId),
      env.DB.prepare(`INSERT INTO volunteers (id, ward_id, email, name) VALUES (?, ?, 'p@example.test', 'P')`)
        .bind(volId, wardId),
    ]);
    const ins = (child: string) =>
      env.DB.prepare(
        `INSERT INTO vol_signups (id, ward_id, post_id, role_id, volunteer_id, status, child_name) VALUES (?, ?, ?, ?, ?, 'confirmed', ?)`,
      )
        .bind(newId('vs'), wardId, postId, roleId, volId, child)
        .run();
    await ins(''); // the parent
    await ins('Ana');
    await expect(ins('Ana')).rejects.toThrow();
    await expect(ins('ana')).rejects.toThrow();
    await expect(ins('')).rejects.toThrow();
    await ins('Ben');
  });

  it('every service table carries ward_id', async () => {
    for (const t of [
      'service_categories', 'service_category_spaces', 'service_delegates', 'service_warn_prefs', 'service_warn_others',
      'vol_warn_sent', 'service_requests', 'request_tokens', 'invite_batches', 'invite_recipients', 'invite_suppressions',
      'invite_daily_counts', 'portal_sections',
    ]) {
      const cols = (await env.DB.prepare(`PRAGMA table_info(${t})`).all<{ name: string }>()).results.map((c) => c.name);
      expect(cols, t).toContain('ward_id');
    }
  });
});

describe('db/upgrade-2026-12-ward-themes.sql', () => {
  it('brings a wards table made from the previous schema to the same columns as db/schema.sql', async () => {
    const create = schemaStatements(schemaSql).find((s) => /^CREATE TABLE wards\s*\(/.test(s))!;
    expect(create).toContain('theme_accent');
    const probe = `wards_upgrade_probe_${newId('x').replace(/[^a-z0-9]/gi, '')}`;
    // The previous schema: the same table without any theme_ column.
    const old = create
      .replace(/^CREATE TABLE wards/, `CREATE TABLE ${probe}`)
      .split('\n')
      .filter((l) => !/^\s*theme_/.test(l))
      .join('\n');
    expect(old).not.toContain('theme_');
    await env.DB.prepare(old).run();
    const upgrade = schemaStatements(themesUpgradeSql);
    expect(upgrade).toHaveLength(9);
    for (const s of upgrade) {
      // Plain, additive, nullable: no NOT NULL, DEFAULT or CHECK.
      expect(s).toMatch(/^ALTER TABLE wards ADD COLUMN theme_\w+ (TEXT|INTEGER)$/);
      await env.DB.prepare(s.replace(/\bwards\b/g, probe)).run();
    }
    const cols = async (t: string) =>
      (await env.DB.prepare(`PRAGMA table_info(${t})`).all<{ name: string; type: string; notnull: number; dflt_value: unknown }>()).results
        .map((c) => `${c.name}:${c.type}:${c.notnull}:${String(c.dflt_value)}`)
        .sort();
    expect(await cols(probe)).toEqual(await cols('wards'));
    await env.DB.prepare(`DROP TABLE ${probe}`).run();
  });

  it('a ward made before any theme is set has every theme column NULL', async () => {
    const { wardId } = await makeWard(env);
    const row = await env.DB.prepare(`SELECT * FROM wards WHERE id = ?`).bind(wardId).first<Record<string, unknown>>();
    const theme = Object.entries(row!).filter(([k]) => k.startsWith('theme_'));
    expect(theme).toHaveLength(9);
    for (const [k, v] of theme) expect(v, k).toBeNull();
  });
});
