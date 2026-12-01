// 2.10 (decision 34), Task 2: Log lines batched per call (one append at the end, lines written
// under the lock go out before it is let go), the leader check made once per call, and a row
// update written as one range per run of adjacent columns.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, setSetting } from './harness.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));
const tokenFrom = (text, page = '') => new RegExp(page + '[^\\s"]*#t=([0-9a-f]{64})').exec(text)[1];
const logSheet = (gp) => gp.fakes.system.getSheetByName('Log');
const logRows = (gp) => gp.fakes.system.rowsOf('Log');

function setup(settings = {}) {
  const gp = loadPortal({ seed: { settings } });
  seedPost(gp, { 'Family emails': 'family.one@example.test, family.two@example.test' }, [
    { 'Slot id': 'm1', Date: '2026-12-03', Needed: 1 },
    { 'Slot id': 'm2', Date: '2026-12-04', Needed: 1 },
    { 'Slot id': 'm3', Date: '2026-12-05', Needed: 5 },
  ]);
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION); // already upgraded: no 'upgraded' line
  gp.fakes.mail.sent.length = 0;
  return gp;
}

/** A new address signed up for m1 and m2, confirmed its email: waiting for approval on both. */
function waitingOnTwo(gp, email = 'brother.new@example.test') {
  for (const slotId of ['m1', 'm2']) {
    expect(plain(gp.dispatch_('signup', { publicId: 'pubmeals01', slotId, name: 'Brother New', email, bringing: 'Soup' })).ok).toBe(true);
  }
  const confirm = gp.fakes.mail.sent.filter((m) => m.to === email).pop();
  gp.gpBegin_();
  expect(plain(gp.dispatch_('confirm', { t: tokenFrom(confirm.body, 'confirm') })).ok).toBe(true);
  gp.gpBegin_();
  gp.fakes.mail.sent.length = 0;
}

describe('batched Log', () => {
  it('one Log write per call: every line, in order, with one append', () => {
    const gp = setup({ test_mail_only: 'tester@example.test' });
    const sh = logSheet(gp);
    const before = logRows(gp).length;
    const writes = sh.setValuesCalls || 0;
    gp.gpBegin_();
    // A leader's sign-up counts at once: their confirmation and the two family notices, each
    // redirected to the test address and logged.
    const r = plain(gp.dispatch_('signup', { publicId: 'pubmeals01', slotId: 'm3', name: 'Sister Example', email: 'sister.example@example.test', bringing: 'Rolls' }));
    expect(r.ok).toBe(true);
    const added = logRows(gp).slice(before);
    expect(added.length).toBeGreaterThanOrEqual(3);
    expect(added.every((l) => /redirected to test address/.test(l.Detail))).toBe(true);
    expect((sh.setValuesCalls || 0) - writes).toBe(1);
  });

  it('error path still logs', () => {
    const gp = setup();
    const before = logRows(gp).length;
    gp.apiWhoami_ = () => {
      gp.log_('before the error', 'x');
      throw new Error('boom');
    };
    gp.gpBegin_();
    const r = plain(gp.dispatch_('whoami', { k: 'x' }));
    expect(r.ok).toBe(false);
    expect(logRows(gp).slice(before).map((l) => [l.What, String(l.Detail).slice(0, 13)])).toEqual([
      ['before the error', 'x'],
      ['api error', 'whoami | boom'],
    ]);
  });

  it('a line logged under the lock is in the Log before the lock is let go', () => {
    const gp = setup();
    gp.gpBegin_();
    gp.logBegin_();
    let seenInside = null;
    gp.withLock_(() => {
      gp.log_('under the lock', 'x');
    });
    // The lock is free again: another run taking it now must see the line.
    seenInside = logRows(gp).some((l) => l.What === 'under the lock');
    gp.log_('after the lock', 'y');
    expect(logRows(gp).some((l) => l.What === 'after the lock')).toBe(false);
    gp.logFlush_();
    expect(seenInside).toBe(true);
    expect(logRows(gp).some((l) => l.What === 'after the lock')).toBe(true);
  });

  it('loggedEver_ and loggedToday_ see lines not written yet', () => {
    const gp = setup();
    gp.gpBegin_();
    gp.logBegin_();
    gp.log_('filled notice', 'p1');
    expect(gp.loggedEver_('filled notice', 'p1')).toBe(true);
    expect(gp.loggedToday_('filled notice', 'p1')).toBe(true);
    gp.logFlush_();
    expect(logRows(gp).filter((l) => l.What === 'filled notice')).toHaveLength(1);
  });

  it('filled notice once with buffer', () => {
    const gp = setup();
    waitingOnTwo(gp);
    const vid = gp.volunteerId_('brother.new@example.test');
    const k = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
    gp.gpBegin_();
    // m3 also needs to be full for the post to be fully filled.
    gp.serviceTab_('Slots').update(gp.serviceTab_('Slots').find('Slot id', 'm3'), { Needed: 0 });
    gp.gpBegin_();
    const r = plain(gp.dispatch_('decideVolunteer', { k, vid, decision: 'approve' }));
    expect(r.ok).toBe(true);
    expect(r.message).toMatch(/^Approved\. 2 sign-ups now count/);
    // Fully-filled notices: sent now or waiting in the Outbox (2.10 Task 3), one per recipient.
    const filled = gp.fakes.mail.sent
      .filter((m) => /^Fully filled:/.test(m.subject))
      .map((m) => m.to)
      .concat(gp.fakes.system.rowsOf('Outbox').filter((m) => /^Fully filled:/.test(m.Subject)).map((m) => m.To));
    expect(filled.length).toBeGreaterThan(0);
    expect(new Set(filled).size).toBe(filled.length);
    expect(logRows(gp).filter((l) => l.What === 'filled notice' && l.Detail === 'p1')).toHaveLength(1);
    // And inside one call, a second check for the same post sends nothing.
    gp.gpBegin_();
    gp.logBegin_();
    const twice = gp.withLock_(() => {
      const d = gp.volunteerData_();
      return [gp.filledMsgsLocked_(['p1'], d).length, gp.filledMsgsLocked_(['p1'], d).length];
    });
    gp.logFlush_();
    expect(twice).toEqual([0, 0]);
  });
});

describe('the leader check once per call', () => {
  it('decideVolunteer builds access once', () => {
    const gp = setup();
    waitingOnTwo(gp);
    const vid = gp.volunteerId_('brother.new@example.test');
    const k = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
    gp.gpBegin_();
    const leadersSheet = gp.fakes.spreadsheet.getSheetByName('Leaders');
    let leaderReads = 0;
    const getRange = leadersSheet.getRange.bind(leadersSheet);
    leadersSheet.getRange = (r, c, nr, nc) => {
      const range = getRange(r, c, nr, nc);
      if (r >= 2) {
        const gv = range.getValues.bind(range);
        range.getValues = () => {
          leaderReads++;
          return gv();
        };
      }
      return range;
    };
    let lookups = 0;
    const readToken = gp.readToken_;
    gp.readToken_ = (...a) => {
      lookups++;
      return readToken(...a);
    };
    const tokenRow = gp.tokenRow_;
    gp.tokenRow_ = (...a) => {
      lookups++;
      return tokenRow(...a);
    };
    const r = plain(gp.dispatch_('decideVolunteer', { k, vid, decision: 'approve' }));
    expect(r.ok).toBe(true);
    // At most one read of the Leaders tab (none once the cross-call cache holds it) and one look-up
    // of the link.
    expect(leaderReads).toBeLessThanOrEqual(1);
    expect(lookups).toBe(1);
  });
});

describe('row updates in one go', () => {
  it('update writes one range for adjacent columns, a text column keeps @', () => {
    const gp = setup();
    gp.gpBegin_();
    const t = gp.serviceTab_('Posts');
    const sh = gp.fakes.spreadsheet.getSheetByName('Posts');
    const p = t.find('Post id', 'p1');
    const calls = sh.setValuesCalls || 0;
    t.update(p, { Title: '=Not a formula', Audiences: 'Sisters', 'Public note': 'New note', 'Private details': '9 Example Way', 'Cancel cutoff hours': 12 });
    expect((sh.setValuesCalls || 0) - calls).toBe(1);
    const row = gp.fakes.spreadsheet.rowsOf('Posts')[0];
    expect(row).toMatchObject({ Title: "'=Not a formula", Audiences: 'Sisters', 'Public note': 'New note', 'Private details': '9 Example Way', 'Cancel cutoff hours': 12 });
    const col = sh.raw()[0].indexOf('Title') + 1;
    expect(sh.formats.get(`${p._row},${col}`)).toBe('@');
    expect(gp.serviceTab_('Posts').find('Post id', 'p1').Title).toBe('=Not a formula');
  });

  it('a cell between two changed columns is never written', () => {
    const gp = setup();
    gp.gpBegin_();
    const t = gp.serviceTab_('Posts');
    const sh = gp.fakes.spreadsheet.getSheetByName('Posts');
    const p = t.find('Post id', 'p1');
    const audCol = sh.raw()[0].indexOf('Audiences') + 1;
    sh.data[p._row - 1][audCol - 1] = 'Hand edit';
    const calls = sh.setValuesCalls || 0;
    t.update(p, { Title: 'A', 'Public note': 'B' });
    expect((sh.setValuesCalls || 0) - calls).toBe(2);
    expect(gp.fakes.spreadsheet.rowsOf('Posts')[0]).toMatchObject({ Title: 'A', Audiences: 'Hand edit', 'Public note': 'B' });
  });
});
