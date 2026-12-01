// 2.10 (decision 34), Task 1: one read per tab per call, Script Properties read once, the mail
// quota asked once. The memo is dropped whenever the script lock is taken, so a call never acts
// under the lock on rows it read before it.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost } from './harness.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));

function setup() {
  const gp = loadPortal({ seed: true });
  seedPost(gp, {}, [{ 'Slot id': 'm1', Date: '2026-12-03', Needed: 1 }]);
  gp.gpBegin_();
  return gp;
}

/** Counts PropertiesService calls by method (and getProperty by key). */
function spyProps(gp) {
  const real = gp.PropertiesService.getScriptProperties;
  const seen = { getProperties: 0, getProperty: {}, setProperty: 0 };
  gp.PropertiesService.getScriptProperties = () => {
    const p = real();
    return {
      getProperty: (k) => {
        seen.getProperty[k] = (seen.getProperty[k] || 0) + 1;
        return p.getProperty(k);
      },
      setProperty: (k, v) => {
        seen.setProperty++;
        return p.setProperty(k, v);
      },
      deleteProperty: (k) => p.deleteProperty(k),
      getProperties: () => {
        seen.getProperties++;
        return p.getProperties();
      },
    };
  };
  return seen;
}

describe('per-execution table memo', () => {
  it('same tab is read once per call', () => {
    const gp = setup();
    const c = gp.fakes.spreadsheet.counters;
    const r0 = c.reads;
    const first = gp.serviceTab_('Posts').rows();
    const r1 = c.reads;
    expect(r1).toBeGreaterThan(r0);
    const second = gp.serviceTab_('Posts').rows();
    expect(c.reads).toBe(r1);
    expect(plain(second)).toEqual(plain(first));
    // Fresh objects each time: changing one never changes the other caller's.
    second[0].Title = 'changed here only';
    expect(gp.serviceTab_('Posts').rows()[0].Title).toBe('Meals for the Sample family');
  });

  it('a write drops that tab\'s rows', () => {
    const gp = setup();
    const t = gp.serviceTab_('Posts');
    expect(t.rows()).toHaveLength(1);
    t.append({ 'Post id': 'p9', 'Public id': 'pub9', Title: 'Another', Status: 'Draft' });
    const ids = gp.serviceTab_('Posts').rows().map((r) => r['Post id']);
    expect(ids).toEqual(['p1', 'p9']);
    const p9 = gp.serviceTab_('Posts').find('Post id', 'p9');
    gp.serviceTab_('Posts').update(p9, { Title: 'Renamed' });
    expect(gp.serviceTab_('Posts').find('Post id', 'p9').Title).toBe('Renamed');
    gp.serviceTab_('Posts').remove(gp.serviceTab_('Posts').find('Post id', 'p9'));
    expect(gp.serviceTab_('Posts').rows().map((r) => r['Post id'])).toEqual(['p1']);
  });

  it('memo is dropped when the lock is taken (a nested lock keeps it)', () => {
    const gp = setup();
    expect(gp.serviceTab_('Sign-ups').rows()).toHaveLength(0);
    // Another execution appends a sign-up between our read and our lock.
    const sh = gp.fakes.spreadsheet.getSheetByName('Sign-ups');
    const headers = sh.raw()[0];
    sh.appendRow(headers.map((h) => ({ 'Sign-up id': 'sX', 'Post id': 'p1', 'Slot id': 'm1', Email: 'other@example.test', Name: 'Other', Status: 'Confirmed' })[h] ?? ''));
    expect(gp.serviceTab_('Sign-ups').rows()).toHaveLength(0); // still the memo outside the lock
    const seen = gp.withLock_(() => {
      const inside = gp.serviceTab_('Sign-ups').rows().length;
      const c = gp.fakes.spreadsheet.counters;
      const r = c.reads;
      const nested = gp.withLock_(() => gp.serviceTab_('Sign-ups').rows().length);
      return { inside, nested, extraReads: c.reads - r };
    });
    expect(seen).toEqual({ inside: 1, nested: 1, extraReads: 0 });
  });

  it('a sign-up for the last place raced between the first read and the lock sees the other one', () => {
    const gp = setup();
    // The first (pre-lock) read, as a page call would do.
    expect(gp.volunteerData_().signups).toHaveLength(0);
    const sh = gp.fakes.spreadsheet.getSheetByName('Sign-ups');
    const headers = sh.raw()[0];
    sh.appendRow(
      headers.map(
        (h) =>
          ({ 'Sign-up id': 'sX', 'Post id': 'p1', 'Slot id': 'm1', Email: 'sister.other@example.test', Name: 'Sister Other', Status: 'Confirmed', 'Signed up at': '2026-12-01 09:59' })[h] ?? ''
      )
    );
    const r = plain(gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm1', name: 'Brother Volunteer', email: 'brother.volunteer@example.test', bringing: 'Soup' }));
    expect(r.ok).toBe(true);
    const mine = gp.fakes.spreadsheet.rowsOf('Sign-ups').filter((s) => s.Email === 'brother.volunteer@example.test');
    expect(mine).toEqual([]);
    expect(gp.fakes.mail.sent.map((m) => m.subject)).toEqual(['This role is already filled: Meals for the Sample family']);
  });

  it('a header change (ensureTab_) is seen by the next tabOf_', () => {
    const gp = setup();
    const before = gp.serviceTab_('Posts').headers.length;
    gp.ensureTab_(gp.fakes.spreadsheet, 'Posts', gp.SERVICE_HEADERS.Posts.concat(['Extra column']));
    expect(gp.serviceTab_('Posts').headers.length).toBe(before + 1);
  });
});

describe('Script Properties memo', () => {
  it('properties are read once', () => {
    const gp = setup();
    gp.gpBegin_();
    const seen = spyProps(gp);
    const ids = new Set();
    for (let i = 0; i < 50; i++) ids.add(gp.volunteerId_(`v${i}@example.test`));
    expect(ids.size).toBe(50);
    expect(seen.getProperties).toBe(1);
    expect(seen.getProperty.PREAPPROVE_SALT || 0).toBe(0);
  });

  it('setProp_ writes through', () => {
    const gp = setup();
    expect(gp.prop_('X_TEST')).toBe(null);
    gp.setProp_('X_TEST', '1');
    expect(gp.prop_('X_TEST')).toBe('1');
    expect(gp.fakes.props.get('X_TEST')).toBe('1');
    gp.deleteProp_('X_TEST');
    expect(gp.prop_('X_TEST')).toBe(null);
    expect(gp.fakes.props.has('X_TEST')).toBe(false);
  });

  it('is read again under the lock', () => {
    const gp = setup();
    gp.gpBegin_();
    expect(gp.prop_('Y_TEST')).toBe(null);
    gp.PropertiesService.getScriptProperties().setProperty('Y_TEST', 'other run');
    expect(gp.withLock_(() => gp.prop_('Y_TEST'))).toBe('other run');
  });
});

describe('mail quota memo', () => {
  it('asks once per call and counts down after each send', () => {
    const gp = setup();
    gp.gpBegin_();
    let asked = 0;
    const real = gp.MailApp.getRemainingDailyQuota;
    gp.MailApp.getRemainingDailyQuota = () => {
      asked++;
      return real();
    };
    const q = gp.mailQuota_();
    gp.sendMailNow_({ to: 'one@example.test', subject: 's', html: 'h', text: 't' });
    gp.sendMailNow_({ to: 'two@example.test', subject: 's', html: 'h', text: 't' });
    expect(gp.mailQuota_()).toBe(q - 2);
    expect(asked).toBe(1);
  });
});
