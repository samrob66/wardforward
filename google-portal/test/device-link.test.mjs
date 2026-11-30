// 2.8.2 fix round 1 (option b1): every device gets its own leader token, even from one emailed
// link. deviceLink {k} checks k like every leader action and issues a fresh leader token for the
// same leader (the 5-cap applies), leaving k itself live, at most LIMITS.deviceLinksPerLeaderPerDay
// times a day per leader.
import { describe, it, expect } from 'vitest';
import { loadPortal } from './harness.mjs';

const plain = (o) => JSON.parse(JSON.stringify(o));

function setup() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.fakes.mail.sent.length = 0;
  gp.fakes.setNow('2026-12-01 10:00');
  return gp;
}

const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const leaderTokens = (gp, subject) => sys(gp).rowsOf('Tokens').filter((t) => t.Kind === 'leader' && (!subject || t.Subject === subject));
const works = (gp, k) => plain(gp.apiWhoami_({ k })).ok === true;
const issue = (gp, email) => gp.issueLeaderToken_(gp.leaderByEmail_(email));

describe('deviceLink (2.8.2, b1)', () => {
  it('is a POST action the web app and the fallback channel both accept', () => {
    const gp = setup();
    expect(gp.POST_ACTIONS).toContain('deviceLink');
    const k = issue(gp, 'bishop.example@example.test');
    const viaPost = plain(JSON.parse(gp.doPost({ postData: { contents: JSON.stringify({ action: 'deviceLink', k }) } }).getContent()));
    expect(viaPost.ok).toBe(true);
    expect(plain(gp.gpApi({ action: 'deviceLink', k })).ok).toBe(true);
  });

  it('gives a fresh token for the same leader and leaves the emailed one live', () => {
    const gp = setup();
    const emailed = issue(gp, 'bishop.example@example.test');
    const res = plain(gp.dispatch_('deviceLink', { k: emailed }));
    expect(Object.keys(res).sort()).toEqual(['k', 'ok']);
    expect(res.k).toMatch(/^[0-9a-f]{64}$/);
    expect(res.k).not.toBe(emailed);
    expect(gp.leaderFromLink_(res.k).Name).toBe('Bishop Example');
    expect(works(gp, emailed)).toBe(true);
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(2);
    expect(gp.fakes.mail.sent).toEqual([]);
  });

  it('a device token never outlives the token it came from (it inherits its expiry)', () => {
    const gp = setup();
    const emailed = issue(gp, 'bishop.example@example.test'); // 2026-12-01 10:00 + 90 days
    const expires = (k) => gp.readToken_(k, 'leader').expires;
    gp.fakes.setNow('2027-02-20 09:00'); // 10 days before the email's link ends
    const dev = plain(gp.dispatch_('deviceLink', { k: emailed })).k;
    expect(expires(dev)).toBe(expires(emailed));
    expect(expires(dev)).toBe('2027-03-01 10:00');
    gp.fakes.setNow('2027-03-01 10:01');
    expect(works(gp, emailed)).toBe(false);
    expect(works(gp, dev)).toBe(false);
  });

  it('chained deviceLink calls never extend access past the original expiry', () => {
    const gp = setup();
    let k = issue(gp, 'bishop.example@example.test');
    const original = gp.readToken_(k, 'leader').expires;
    for (const at of ['2026-12-20 10:00', '2027-01-15 10:00', '2027-02-10 10:00', '2027-02-28 23:00']) {
      gp.fakes.setNow(at);
      k = plain(gp.dispatch_('deviceLink', { k })).k;
      expect(gp.readToken_(k, 'leader').expires).toBe(original);
    }
    gp.fakes.setNow('2027-03-01 10:01');
    expect(works(gp, k)).toBe(false);
    expect(plain(gp.dispatch_('deviceLink', { k })).relink).toBe(true);
  });

  it('one emailed link opened on two devices: two different tokens; signing one out leaves the other working', () => {
    const gp = setup();
    const emailed = issue(gp, 'bishop.example@example.test');
    const phone = plain(gp.dispatch_('deviceLink', { k: emailed })).k;
    const laptop = plain(gp.dispatch_('deviceLink', { k: emailed })).k;
    expect(phone).not.toBe(laptop);
    expect(plain(gp.dispatch_('signOutDevice', { k: laptop })).ok).toBe(true);
    expect(works(gp, phone)).toBe(true);
    expect(works(gp, laptop)).toBe(false);
  });

  it('the 5-cap still holds: the emailed token, as the oldest, is ended first', () => {
    const gp = setup();
    const emailed = issue(gp, 'bishop.example@example.test');
    const devices = [];
    for (let i = 0; i < 4; i++) {
      gp.fakes.setNow('2026-12-01 10:0' + (i + 1));
      devices.push(plain(gp.dispatch_('deviceLink', { k: emailed })).k);
    }
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(5);
    gp.fakes.setNow('2026-12-01 10:09');
    const fifth = plain(gp.dispatch_('deviceLink', { k: devices[0] })).k;
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(5);
    expect(works(gp, emailed)).toBe(false);
    expect([...devices, fifth].every((k) => works(gp, k))).toBe(true);
  });

  it('a bad, unknown, revoked or expired k gets the relink answer and issues nothing', () => {
    const gp = setup();
    const gone = issue(gp, 'bishop.example@example.test');
    gp.dispatch_('signOutDevice', { k: gone });
    const before = sys(gp).rowsOf('Tokens').length;
    for (const k of [undefined, '', 'nope', '0'.repeat(64), gone]) {
      const res = plain(gp.dispatch_('deviceLink', { k }));
      expect(res.ok).toBe(false);
      expect(res.relink).toBe(true);
      expect(res.k).toBeUndefined();
    }
    const live = issue(gp, 'bishop.example@example.test');
    gp.fakes.setNow('2027-06-01 10:00');
    expect(plain(gp.dispatch_('deviceLink', { k: live })).relink).toBe(true);
    expect(sys(gp).rowsOf('Tokens').length).toBe(before + 1);
  });

  it('is limited per leader per day; over the limit it answers no token', () => {
    const gp = setup();
    let k = issue(gp, 'sister.example@example.test');
    const other = issue(gp, 'bishop.example@example.test');
    const n = gp.LIMITS.deviceLinksPerLeaderPerDay;
    expect(n).toBe(20);
    for (let i = 0; i < n; i++) {
      // Each time from the newest token (the 5-cap ends the oldest ones as it goes).
      const res = plain(gp.dispatch_('deviceLink', { k }));
      expect(res.ok).toBe(true);
      k = res.k;
    }
    const over = plain(gp.dispatch_('deviceLink', { k }));
    expect(over.ok).toBe(false);
    expect(over.k).toBeUndefined();
    expect(over.relink).toBeUndefined();
    // Another leader has their own count.
    expect(plain(gp.dispatch_('deviceLink', { k: other })).ok).toBe(true);
  });

  it('runs under the lock: while it is busy nothing is issued', () => {
    const gp = setup();
    const k = issue(gp, 'bishop.example@example.test');
    const before = leaderTokens(gp).length;
    gp.fakes.lockBusy(true);
    const res = plain(gp.dispatch_('deviceLink', { k }));
    gp.fakes.lockBusy(false);
    expect(res.ok).toBe(false);
    expect(res.error).toBe(gp.TEXT.busy);
    expect(leaderTokens(gp).length).toBe(before);
  });

  it('never writes either token (or a hash of one) to the Log or Counters tabs', () => {
    const gp = setup();
    const k = issue(gp, 'bishop.example@example.test');
    const fresh = plain(gp.dispatch_('deviceLink', { k })).k;
    const hashes = sys(gp).rowsOf('Tokens').map((r) => r.Hash);
    const logs = JSON.stringify([sys(gp).rowsOf('Log'), sys(gp).rowsOf('Counters')]);
    for (const s of [k, fresh, ...hashes]) expect(logs).not.toContain(s);
    expect(logs).not.toContain('bishop.example@example.test');
  });
});
