// 2.8.2 fix round 1 (option b1): every device gets its own leader token, even from one emailed
// link. deviceLink {k} checks k like every leader action and issues a fresh leader token for the
// same leader (the cap applies: 10 since 2.12.1), leaving k itself live, at most
// LIMITS.deviceLinksPerLeaderPerDay times a day per leader. 2.12.1 (decision 41): the new token gets
// the full 90 days from now (opening the page is a use), no longer the presented one's expiry.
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

  it('a device token gets the full 90 days from now (2.12.1: opening the page is a use)', () => {
    const gp = setup();
    const emailed = issue(gp, 'bishop.example@example.test'); // 2026-12-01 10:00 + 90 days
    const expires = (k) => gp.readToken_(k, 'leader').expires;
    gp.fakes.setNow('2027-02-20 09:00'); // 10 days before the email's link would have ended unused
    gp.gpBegin_();
    const dev = plain(gp.dispatch_('deviceLink', { k: emailed })).k;
    expect(expires(dev)).toBe('2027-05-21 09:00');
    // The emailed link was used too, so it was renewed as well.
    expect(expires(emailed)).toBe('2027-05-21 09:00');
    gp.fakes.setNow('2027-05-21 09:01');
    gp.gpBegin_();
    expect(works(gp, emailed)).toBe(false);
    expect(works(gp, dev)).toBe(false);
  });

  it('chained deviceLink calls keep the link alive only while it is used', () => {
    const gp = setup();
    let k = issue(gp, 'bishop.example@example.test');
    for (const at of ['2026-12-20 10:00', '2027-01-15 10:00', '2027-02-10 10:00', '2027-02-28 23:00']) {
      gp.fakes.setNow(at);
      gp.gpBegin_();
      k = plain(gp.dispatch_('deviceLink', { k })).k;
      expect(gp.readToken_(k, 'leader').expires).toBe(gp.addDays(at.slice(0, 10), 90) + at.slice(10));
    }
    // Unused for 90 days after the last one, it ends.
    gp.fakes.setNow('2027-05-29 23:01');
    gp.gpBegin_();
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

  it('the 10-cap still holds: the emailed token, least recently used, is ended first', () => {
    const gp = setup();
    const emailed = issue(gp, 'bishop.example@example.test');
    const devices = [];
    for (let i = 0; i < 9; i++) {
      gp.fakes.setNow('2026-12-01 10:0' + (i + 1));
      devices.push(plain(gp.dispatch_('deviceLink', { k: emailed })).k);
    }
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(10);
    gp.fakes.setNow('2026-12-01 10:19');
    const tenth = plain(gp.dispatch_('deviceLink', { k: devices[0] })).k;
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(10);
    expect(works(gp, emailed)).toBe(false);
    expect([...devices, tenth].every((k) => works(gp, k))).toBe(true);
  });

  it('an emailed link just opened is not the one the cap ends (2.12.1: by last use)', () => {
    const gp = setup();
    const emailed = issue(gp, 'bishop.example@example.test');
    const devices = [];
    for (let i = 0; i < 9; i++) {
      gp.fakes.setNow('2026-12-01 10:0' + (i + 1));
      devices.push(plain(gp.dispatch_('deviceLink', { k: emailed })).k);
    }
    // Three days later another device opens the same email: the emailed link is renewed by that
    // use, so the cap ends the least recently used device link instead.
    gp.fakes.setNow('2026-12-04 08:00');
    gp.gpBegin_();
    const late = plain(gp.dispatch_('deviceLink', { k: emailed })).k;
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(10);
    expect(works(gp, devices[0])).toBe(false);
    expect(works(gp, emailed)).toBe(true);
    expect([late, ...devices.slice(1)].every((k) => works(gp, k))).toBe(true);
    // And yet another device can still open it.
    gp.fakes.setNow('2026-12-04 08:05');
    expect(plain(gp.dispatch_('deviceLink', { k: emailed })).ok).toBe(true);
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
