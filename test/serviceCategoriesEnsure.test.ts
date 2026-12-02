// ensureServiceCategories writes a ward's missing default categories in one batch (2026-12-01
// flaky-tests plan, Task 1). The rows it leaves must be exactly what the old one-category-at-a-time
// loop left: same columns, owners, positions, "Turn into" link and race guard; only the number of
// round trips to D1 changes.
import { describe, it, expect } from 'vitest';
import { env, makeWard, hookDb } from './helpers';
import { newId } from '../src/lib/ids';
import { DEFAULT_CATEGORIES, ensureServiceCategories } from '../src/lib/serviceCategories';
import type { Env } from '../src/types';

interface Row {
  id: string;
  kind: string;
  slug: string;
  name: string;
  icon: string;
  default_audiences: string;
  council_may_create: number;
  confidential: number;
  opportunity_category_id: string | null;
  position: number;
  archived: number;
  discord_webhook_url: string | null;
}

async function rows(wardId: string): Promise<Record<string, Row>> {
  const r = await env.DB.prepare(
    `SELECT id, kind, slug, name, icon, default_audiences, council_may_create, confidential, opportunity_category_id,
            position, archived, discord_webhook_url
       FROM service_categories WHERE ward_id = ? ORDER BY position`,
  )
    .bind(wardId)
    .all<Row>();
  return Object.fromEntries(r.results.map((x) => [x.slug, x]));
}

// slug -> sorted owner space slugs, plus the owner row ids (to see that nothing was rewritten).
async function owners(wardId: string): Promise<{ bySlug: Record<string, string[]>; ids: string[] }> {
  const r = await env.DB.prepare(
    `SELECT cs.id AS id, c.slug AS cat, s.slug AS space FROM service_category_spaces cs
       JOIN service_categories c ON c.id = cs.category_id
       JOIN spaces s ON s.id = cs.space_id
      WHERE cs.ward_id = ? ORDER BY c.slug, s.slug`,
  )
    .bind(wardId)
    .all<{ id: string; cat: string; space: string }>();
  const bySlug: Record<string, string[]> = {};
  for (const x of r.results) (bySlug[x.cat] ??= []).push(x.space);
  return { bySlug, ids: r.results.map((x) => x.id).sort() };
}

// Round trips: each run()/first()/all()/raw() of a statement is one, and so is a whole batch().
function roundTripDb(db: D1Database): { db: D1Database; trips: () => number } {
  let n = 0;
  const real = new WeakMap<object, D1PreparedStatement>();
  const wrap = (st: D1PreparedStatement): D1PreparedStatement => {
    const p = new Proxy(st, {
      get(target, prop) {
        if (prop === 'bind') return (...args: unknown[]) => wrap(target.bind(...args));
        if (prop === 'run' || prop === 'first' || prop === 'all' || prop === 'raw') {
          const fn = Reflect.get(target, prop, target) as (...a: unknown[]) => unknown;
          return (...a: unknown[]) => (n++, fn.apply(target, a));
        }
        const v = Reflect.get(target, prop, target);
        return typeof v === 'function' ? v.bind(target) : v;
      },
    });
    real.set(p, st);
    return p;
  };
  const wrapped = new Proxy(db, {
    get(target, prop) {
      if (prop === 'prepare') return (sql: string) => wrap(target.prepare(sql));
      if (prop === 'batch') return (stmts: D1PreparedStatement[]) => (n++, target.batch(stmts.map((s) => real.get(s) ?? s)));
      const v = Reflect.get(target, prop, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
  return { db: wrapped, trips: () => n };
}

// What every default must look like on a ward whose spaces are the defaults (none archived).
function expectDefaults(r: Record<string, Row>, o: Record<string, string[]>) {
  expect(Object.keys(r)).toEqual(DEFAULT_CATEGORIES.map((d) => d.slug));
  DEFAULT_CATEGORIES.forEach((d, i) => {
    const row = r[d.slug]!;
    expect(row, d.slug).toMatchObject({
      kind: d.kind,
      name: d.name,
      icon: d.icon,
      default_audiences: d.audiences,
      council_may_create: d.council_may_create ? 1 : 0,
      confidential: d.confidential ? 1 : 0,
      position: i,
      archived: 0,
      discord_webhook_url: null,
      opportunity_category_id: d.opportunity ? r[d.opportunity]!.id : null,
    });
    expect(row.id, d.slug).toMatch(/^scat_[0-9a-f-]{36}$/);
    expect(o[d.slug] ?? [], d.slug).toEqual([...d.owners].sort());
  });
}

// A ward with every default category deleted (their owner rows go with them).
async function bareWard() {
  const w = await makeWard(env);
  await env.DB.prepare(`DELETE FROM service_categories WHERE ward_id = ?`).bind(w.wardId).run();
  return w;
}

describe('ensureServiceCategories: same rows, fewer round trips', () => {
  it('a new ward gets every default with its owners, position, flags and Turn-into link', async () => {
    const w = await makeWard(env);
    expectDefaults(await rows(w.wardId), (await owners(w.wardId)).bySlug);
  });

  it('a ward missing every default gets them all back the same way, in at most 4 round trips', async () => {
    const w = await bareWard();
    const counted = roundTripDb(env.DB);
    await ensureServiceCategories({ ...env, DB: counted.db } as Env, w.wardId);
    expectDefaults(await rows(w.wardId), (await owners(w.wardId)).bySlug);
    // Read existing, read spaces, one batch of inserts, read posts to backfill.
    expect(counted.trips()).toBeLessThanOrEqual(4);
  });

  it('a second call changes nothing and writes nothing', async () => {
    const w = await makeWard(env);
    const before = { r: await rows(w.wardId), o: await owners(w.wardId) };
    const counted = roundTripDb(env.DB);
    await ensureServiceCategories({ ...env, DB: counted.db } as Env, w.wardId);
    expect(counted.trips()).toBe(2); // read existing, read posts to backfill
    expect(await rows(w.wardId)).toEqual(before.r);
    expect(await owners(w.wardId)).toEqual(before.o);
  });

  it('only the missing defaults are added; the others keep their ids, edits and owners', async () => {
    const w = await makeWard(env);
    const r0 = await rows(w.wardId);
    await env.DB.prepare(`UPDATE service_categories SET name = 'Meals', archived = 1 WHERE id = ?`).bind(r0.meal!.id).run();
    await env.DB.prepare(`DELETE FROM service_categories WHERE ward_id = ? AND slug IN ('activity', 'req-christmas')`).bind(w.wardId).run();
    const o0 = await owners(w.wardId);
    await ensureServiceCategories(env, w.wardId);
    const r1 = await rows(w.wardId);
    expect(Object.keys(r1)).toEqual(DEFAULT_CATEGORIES.map((d) => d.slug));
    for (const slug of Object.keys(r0).filter((s) => s !== 'activity' && s !== 'req-christmas')) {
      expect(r1[slug]!.id, slug).toBe(r0[slug]!.id);
    }
    expect(r1.meal).toMatchObject({ name: 'Meals', archived: 1 });
    expect(r1.activity!.id).not.toBe(r0.activity!.id);
    expect(r1.activity).toMatchObject({ position: 2, kind: 'opportunity', name: 'Help with an Activity' });
    expect(r1['req-christmas']).toMatchObject({ position: 9, confidential: 1, opportunity_category_id: null });
    const o1 = await owners(w.wardId);
    expect(o1.bySlug.activity).toEqual(['activities-committee']);
    expect(o1.bySlug['req-christmas']).toEqual(['bishopric']);
    // Every owner row that was there is still there, untouched.
    for (const id of o0.ids) expect(o1.ids).toContain(id);
    expect(o1.ids).toHaveLength(o0.ids.length + 2);
  });

  it('a re-added request links to the existing opportunity category; a re-added pair links to the new one', async () => {
    const w = await makeWard(env);
    const r0 = await rows(w.wardId);
    await env.DB.prepare(`DELETE FROM service_categories WHERE ward_id = ? AND slug = 'req-moving'`).bind(w.wardId).run();
    await ensureServiceCategories(env, w.wardId);
    expect((await rows(w.wardId))['req-moving']!.opportunity_category_id).toBe(r0.move!.id);
    await env.DB.prepare(`DELETE FROM service_categories WHERE ward_id = ? AND slug IN ('move', 'req-moving')`).bind(w.wardId).run();
    await ensureServiceCategories(env, w.wardId);
    const r2 = await rows(w.wardId);
    expect(r2.move!.id).not.toBe(r0.move!.id);
    expect(r2['req-moving']!.opportunity_category_id).toBe(r2.move!.id);
  });

  it('a removed request whose opportunity category was archived still links to it', async () => {
    const w = await makeWard(env);
    const r0 = await rows(w.wardId);
    await env.DB.prepare(`UPDATE service_categories SET archived = 1 WHERE id = ?`).bind(r0.move!.id).run();
    await env.DB.prepare(`DELETE FROM service_categories WHERE ward_id = ? AND slug = 'req-moving'`).bind(w.wardId).run();
    await ensureServiceCategories(env, w.wardId);
    expect((await rows(w.wardId))['req-moving']!.opportunity_category_id).toBe(r0.move!.id);
  });

  it('archived owner spaces are skipped; none left -> the bishopric', async () => {
    const w = await bareWard();
    await env.DB.prepare(`UPDATE spaces SET archived = 1 WHERE id IN (?, ?)`).bind(w.spaces['relief-society'], w.spaces['activities-committee']).run();
    await ensureServiceCategories(env, w.wardId);
    const o = (await owners(w.wardId)).bySlug;
    expect(o.meal).toEqual(['bishopric']);
    expect(o.activity).toEqual(['bishopric']);
    expect(o['clean-temple']).toEqual(['elders-quorum']);
  });

  it('race: a default another request inserted first is kept as it is, with only its own owners, and the request links to it', async () => {
    const w = await bareWard();
    const theirMeal = newId('scat');
    const theirMove = newId('scat');
    const theirOwner = newId('scs');
    // Just before our first write, another request inserts "meal" (owned by the bishopric) and
    // "move" (no owners yet).
    const racing = hookDb(env.DB, 'INSERT OR IGNORE INTO service_categories', async () => {
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO service_categories (id, ward_id, kind, slug, name, icon, default_audiences, position)
           VALUES (?, ?, 'opportunity', 'meal', 'Their Meal', 'meal', 'sisters', 0)`,
        ).bind(theirMeal, w.wardId),
        env.DB.prepare(`INSERT INTO service_category_spaces (id, ward_id, category_id, space_id) VALUES (?, ?, ?, ?)`)
          .bind(theirOwner, w.wardId, theirMeal, w.spaces.bishopric),
        env.DB.prepare(
          `INSERT INTO service_categories (id, ward_id, kind, slug, name, icon, default_audiences, position)
           VALUES (?, ?, 'opportunity', 'move', 'Their Move', 'moving', 'brothers', 7)`,
        ).bind(theirMove, w.wardId),
      ]);
    });
    await ensureServiceCategories({ ...env, DB: racing } as Env, w.wardId);
    const r = await rows(w.wardId);
    const o = await owners(w.wardId);
    expect(Object.keys(r)).toEqual(DEFAULT_CATEGORIES.map((d) => d.slug));
    expect(r.meal).toMatchObject({ id: theirMeal, name: 'Their Meal' });
    expect(o.bySlug.meal).toEqual(['bishopric']);
    expect(r.move).toMatchObject({ id: theirMove, name: 'Their Move' });
    expect(o.bySlug.move).toBeUndefined();
    expect(r['req-moving']!.opportunity_category_id).toBe(theirMove);
    expect(o.bySlug['req-moving']).toEqual(['elders-quorum']);
    expect(o.bySlug['clean-temple']).toEqual(['elders-quorum', 'relief-society']);
  });
});
