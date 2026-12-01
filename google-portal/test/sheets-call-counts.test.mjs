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
