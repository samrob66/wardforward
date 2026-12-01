import { describe, it, expect, beforeAll } from 'vitest';
import { SELF } from 'cloudflare:test';
import { env, asUser, schemaStatements } from './helpers';
import seedSql from '../db/seed-m44.sql?raw';
import opsSql from '../db/ops/2026-12-m44-owner.sql?raw';
import { upsertGoogleUser } from '../src/lib/users';
import { wardRole } from '../src/lib/wards';

// db/ops/2026-12-m44-owner.sql (runbook step 7, after Sam's first Google sign-in): gives the
// operator the rows ward-request approval gives a requester (createWard in src/lib/wards.ts:
// one ward_memberships row, role superadmin), for the seeded wrd_m44.
const OPERATOR = 'sam.roberts@wirebriar.com';

async function run(sql: string): Promise<void> {
  await env.DB.batch(schemaStatements(sql).map((s) => env.DB.prepare(s)));
}

async function counts(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const t of ['users', 'wards', 'spaces', 'ward_memberships', 'space_memberships']) {
    out[t] = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first<{ n: number }>())!.n;
  }
  return out;
}

beforeAll(async () => {
  await run(seedSql);
});

describe('db/ops/2026-12-m44-owner.sql', () => {
  it('changes nothing when the operator has not signed in yet', async () => {
    const before = await counts();
    await run(opsSql);
    expect(await counts()).toEqual(before);
  });

  it('after the first sign-in, run twice: exactly one superadmin membership of wrd_m44', async () => {
    const uid = await upsertGoogleUser(env, { sub: 'google-sub-operator', email: 'Sam.Roberts@wirebriar.com', name: 'Operator' });
    const before = await counts();
    await run(opsSql);
    await run(opsSql);
    const after = await counts();
    expect(after).toEqual({ ...before, ward_memberships: before.ward_memberships! + 1 });
    expect(await wardRole(env, 'wrd_m44', uid)).toBe('superadmin');
    const rows = await env.DB.prepare(`SELECT ward_id, role FROM ward_memberships WHERE user_id = ?`).bind(uid).all();
    expect(rows.results).toEqual([{ ward_id: 'wrd_m44', role: 'superadmin' }]);

    const cookie = await asUser(uid);
    for (const path of ['/w/wrd_m44', '/w/wrd_m44/space/spc_m44_bishopric', '/w/wrd_m44/start']) {
      const res = await SELF.fetch('http://localhost' + path, { headers: { cookie }, redirect: 'manual' });
      expect(res.status, path).toBe(200);
      await res.text();
    }
  });

  it('upgrades an existing plain membership to superadmin, and only the operator\'s', async () => {
    const other = await upsertGoogleUser(env, { sub: 'google-sub-other', email: 'other@example.test', name: 'Other' });
    await env.DB.prepare(`INSERT INTO ward_memberships (id, ward_id, user_id, role) VALUES ('wm_other', 'wrd_m44', ?, 'member')`).bind(other).run();
    const uid = (await env.DB.prepare(`SELECT id FROM users WHERE email = ?`).bind(OPERATOR).first<{ id: string }>())!.id;
    await env.DB.prepare(`UPDATE ward_memberships SET role = 'member' WHERE user_id = ?`).bind(uid).run();
    await run(opsSql);
    expect(await wardRole(env, 'wrd_m44', uid)).toBe('superadmin');
    expect(await wardRole(env, 'wrd_m44', other)).toBe('member');
  });

  it('only inserts (or upgrades the operator\'s own row): no DELETE, DROP or plain UPDATE', () => {
    const code = schemaStatements(opsSql).join(';\n');
    expect(code).not.toMatch(/\bDELETE\b/i);
    expect(code).not.toMatch(/\bDROP\b/i);
    expect(code.replace(/\bDO UPDATE SET\b/gi, '')).not.toMatch(/\bUPDATE\b/i);
    expect(code).toContain(OPERATOR);
  });
});
