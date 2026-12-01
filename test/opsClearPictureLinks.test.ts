import { describe, it, expect } from 'vitest';
import { env, schemaStatements } from './helpers';
import opsSql from '../db/ops/2026-12-clear-picture-links.sql?raw';

// db/ops/2026-12-clear-picture-links.sql (Sam runs it on production after deploying the
// privacy follow-ups): clears every stored Google profile picture link and nothing else.
async function run(sql: string): Promise<void> {
  await env.DB.batch(schemaStatements(sql).map((s) => env.DB.prepare(s)));
}

async function rows(): Promise<Record<string, unknown>[]> {
  const res = await env.DB.prepare(`SELECT * FROM users ORDER BY id`).all<Record<string, unknown>>();
  return res.results ?? [];
}

describe('db/ops/2026-12-clear-picture-links.sql', () => {
  it('clears every picture link, leaves every other column alone, and is safe to run twice', async () => {
    await env.DB.prepare(
      `INSERT INTO users (id, google_sub, email, name, avatar_url, last_login_at)
       VALUES ('usr_a', 'sub-a', 'a@example.test', 'Has Picture', 'https://example.test/a.png', '2026-11-30 10:00:00'),
              ('usr_b', 'sub-b', 'b@example.test', 'No Picture', NULL, '2026-11-29 09:00:00')`,
    ).run();
    const before = await rows();
    expect(before.find((r) => r.id === 'usr_a')!.avatar_url).toBe('https://example.test/a.png');
    const expected = before.map((r) => ({ ...r, avatar_url: null }));

    await run(opsSql);
    expect(await rows()).toEqual(expected);

    await run(opsSql);
    expect(await rows()).toEqual(expected);
  });

  it('is exactly one UPDATE of users.avatar_url: no DELETE, DROP or INSERT', () => {
    const stmts = schemaStatements(opsSql);
    expect(stmts).toEqual(['UPDATE users SET avatar_url = NULL WHERE avatar_url IS NOT NULL']);
  });
});
