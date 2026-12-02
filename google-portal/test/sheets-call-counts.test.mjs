// 2.10 (decision 34): a guard that fails when the main actions' Sheets calls grow back. Each action
// runs as its own execution through dispatch_ (test/call-counts.mjs says what is counted). The
// ceilings are the counts measured for 2.10 plus 10% (rounded down), lock takes included.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost } from './harness.mjs';
import { measureAll, ACTIONS } from './call-counts.mjs';

/**
 * Measured on this branch (2.10): total Sheets calls and script lock takes per action. (Review
 * round 1: an action that sends email reads test_mail_only from the Settings tab, +5 calls.)
 */
const MEASURED = {
  'leader load': { total: 20, locks: 0 },
  listPosts: { total: 20, locks: 0 },
  'savePost publish': { total: 44, locks: 1 },
  signup: { total: 92, locks: 2 },
  confirm: { total: 44, locks: 2 },
  'decideVolunteer approve': { total: 82, locks: 2 },
  post: { total: 15, locks: 0 },
  'post again': { total: 0, locks: 0 },
  me: { total: 25, locks: 0 },
  // Measured on 8e4270e before 2.10.1 (decision 35): the Volunteers tab now carries each
  // volunteer's sign-ups, built from rows already read, so this must not grow at all.
  listVolunteers: { total: 20, locks: 0 },
};

/**
 * The same script on the code before 2.10 (172b002, run in a scratch worktree with these fakes),
 * for the record: leader load was whoami + listPosts + waiting (three calls). Not asserted.
 */
export const BEFORE = {
  'leader load': { total: 110, locks: 0 },
  listPosts: { total: 45, locks: 0 },
  'savePost publish': { total: 75, locks: 1 },
  signup: { total: 106, locks: 2 },
  confirm: { total: 92, locks: 5 },
  'decideVolunteer approve': { total: 139, locks: 3 },
  post: { total: 25, locks: 0 },
  'post again': { total: 25, locks: 0 },
  me: { total: 35, locks: 0 },
};

const ceiling = (n) => Math.floor(n * 1.1);

describe('Sheets calls of the main actions (2.10 guard)', () => {
  const got = measureAll(loadPortal, seedPost);

  it('measures every main action', () => {
    expect(Object.keys(got).sort()).toEqual([...ACTIONS].sort());
  });

  for (const action of ACTIONS) {
    it(`${action}: at most ${ceiling(MEASURED[action].total)} Sheets calls and ${ceiling(MEASURED[action].locks)} lock takes`, () => {
      expect(got[action].total).toBeLessThanOrEqual(ceiling(MEASURED[action].total));
      expect(got[action].locks).toBeLessThanOrEqual(ceiling(MEASURED[action].locks));
    });
  }

  it('every action is cheaper than before 2.10', () => {
    for (const action of ACTIONS.filter((a) => BEFORE[a])) expect(MEASURED[action].total).toBeLessThan(BEFORE[action].total);
  });

  it('listVolunteers does not grow in 2.10.1', () => {
    expect(got.listVolunteers.total).toBeLessThanOrEqual(MEASURED.listVolunteers.total);
    expect(got.listVolunteers.locks).toBe(0);
  });

  it('confirm sends nothing inline to the approvers (their notices wait in the Outbox)', () => {
    expect(got.confirm.mails).toBe(0);
  });
});

/**
 * 2.12.1 (decision 41): the once-a-day renewal; the only growth the spec allows. A leader call on
 * a link whose expiry is less than 89 days away renews it under the lock: one Tokens read (the
 * Tokens table opened again under the lock, as every table is: its header row and its rows, 2
 * getValues and 3 meta calls) and one write (the Expires cell: 1 setValues and its plain-text
 * format), plus that lock take. Nothing else, and only on the System Sheet. The next call that
 * day costs exactly what a fresh link does.
 */
const RENEWAL = { reads: 2, writes: 1, deletes: 0, meta: 3, formats: 1, locks: 1 };

describe('Sheets calls of the once-a-day leader-link renewal (2.12.1)', () => {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
  gp.fakes.props.set('PHASE2_WEB_AT', '2026-11-01 00:00');
  // Now is 2026-12-01 10:00: 90 days away is not due; 31 days away is.
  const fresh = gp.issueToken_('leader', 'bishop.example@example.test', '2027-03-01 10:00');
  const due = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
  gp.gpBegin_();
  gp.dispatch_('whoami', { k: fresh });
  // Both links' look-ups warm in the cross-call cache, as a page that called before would leave them.
  gp.gpBegin_();
  gp.tokenLookup_(gp.sha256Hex_(due));
  const systemSs = gp.fakes.system;
  const snap = () => {
    const s = { reads: 0, writes: 0, deletes: 0, meta: 0, formats: 0, sysReads: 0, sysWrites: 0 };
    for (const ss of gp.fakes.spreadsheets.values()) for (const k of ['reads', 'writes', 'deletes', 'meta', 'formats']) s[k] += ss.counters[k] || 0;
    s.sysReads = systemSs.counters.reads || 0;
    s.sysWrites = systemSs.counters.writes || 0;
    s.locks = gp.fakes.state.lockTakes || 0;
    return s;
  };
  const measure = (k) => {
    gp.gpBegin_();
    const a = snap();
    const res = JSON.parse(JSON.stringify(gp.dispatch_('boot', { k })));
    if (!res.ok) throw new Error('boot failed: ' + JSON.stringify(res));
    const b = snap();
    const d = {};
    for (const x of Object.keys(a)) d[x] = b[x] - a[x];
    return d;
  };
  const freshCost = measure(fresh);
  const dueCost = measure(due);
  const dueAgain = measure(due);

  it('a fresh link costs what the 2.10 guard measured (leader load)', () => {
    expect(freshCost.reads + freshCost.writes + freshCost.deletes + freshCost.meta + freshCost.formats).toBeLessThanOrEqual(ceiling(MEASURED['leader load'].total));
    expect(freshCost.locks).toBe(0);
    expect(freshCost.sysReads).toBe(0);
  });

  it('the renewing call costs exactly the fresh-link count + 1 Tokens read under the lock + 1 write', () => {
    for (const k of Object.keys(RENEWAL)) expect(dueCost[k] - freshCost[k]).toBe(RENEWAL[k]);
    // All of it on the System Sheet (the Tokens tab).
    expect(dueCost.sysReads - freshCost.sysReads).toBe(RENEWAL.reads);
    expect(dueCost.sysWrites - freshCost.sysWrites).toBe(RENEWAL.writes);
  });

  it('the next call the same day costs exactly what a fresh link does', () => {
    expect(dueAgain).toEqual(freshCost);
  });
});
