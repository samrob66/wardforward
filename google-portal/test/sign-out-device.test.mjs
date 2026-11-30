// 2.8.2 (decision 30, 2.8.2 note): Sign out on this device. The leader page remembers its leader
// token on each device; signOutDevice {k} revokes exactly that one token (the device's slot of the
// 5), under the lock, after the same checks as every other leader action.
import { describe, it, expect } from 'vitest';
import { loadPortal } from './harness.mjs';

const plain = (o) => JSON.parse(JSON.stringify(o));

function setup() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.fakes.mail.sent.length = 0;
  return gp;
}

const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const leaderTokens = (gp) => sys(gp).rowsOf('Tokens').filter((t) => t.Kind === 'leader');
const works = (gp, k) => plain(gp.apiWhoami_({ k })).ok === true;
const issue = (gp, email, at) => {
  gp.fakes.setNow(at);
  return gp.issueLeaderToken_(gp.leaderByEmail_(email));
};

describe('signOutDevice (2.8.2)', () => {
  it('is a POST action the web app and the fallback channel both accept', () => {
    const gp = setup();
    expect(gp.POST_ACTIONS).toContain('signOutDevice');
    const k = issue(gp, 'bishop.example@example.test', '2026-12-01 10:00');
    const viaPost = plain(JSON.parse(gp.doPost({ postData: { contents: JSON.stringify({ action: 'signOutDevice', k }) } }).getContent()));
    expect(viaPost.ok).toBe(true);
    const k2 = issue(gp, 'bishop.example@example.test', '2026-12-01 10:01');
    expect(plain(gp.gpApi({ action: 'signOutDevice', k: k2 })).ok).toBe(true);
  });

  it('revokes only that token: the leader\'s other devices and other leaders keep working', () => {
    const gp = setup();
    const phone = issue(gp, 'bishop.example@example.test', '2026-12-01 10:00');
    const laptop = issue(gp, 'bishop.example@example.test', '2026-12-01 10:01');
    const other = issue(gp, 'sister.example@example.test', '2026-12-01 10:02');
    const res = plain(gp.dispatch_('signOutDevice', { k: laptop }));
    expect(res).toEqual({ ok: true, message: 'You are signed out on this device.' });
    expect(works(gp, laptop)).toBe(false);
    expect(works(gp, phone)).toBe(true);
    expect(works(gp, other)).toBe(true);
    expect(leaderTokens(gp)).toHaveLength(2);
    // It frees that slot and sends nothing.
    expect(gp.fakes.mail.sent).toEqual([]);
  });

  it('a bad, unknown, expired or already revoked k gets the relink answer and removes nothing', () => {
    const gp = setup();
    const live = issue(gp, 'bishop.example@example.test', '2026-12-01 10:00');
    const gone = issue(gp, 'bishop.example@example.test', '2026-12-01 10:01');
    gp.dispatch_('signOutDevice', { k: gone });
    const before = leaderTokens(gp).length;
    for (const k of [undefined, '', 'nope', 'A'.repeat(64), '0'.repeat(64), gone, { k: live }]) {
      const res = plain(gp.dispatch_('signOutDevice', { k }));
      expect(res.ok).toBe(false);
      expect(res.relink).toBe(true);
    }
    expect(leaderTokens(gp).length).toBe(before);
    expect(works(gp, live)).toBe(true);
    // Expired: past its date, it is refused like any leader action.
    gp.fakes.setNow('2027-06-01 10:00');
    expect(plain(gp.dispatch_('signOutDevice', { k: live })).relink).toBe(true);
  });

  it('a link whose email left the Leaders tab is refused (same check as every leader action)', () => {
    const gp = setup();
    const k = issue(gp, 'sister.example@example.test', '2026-12-01 10:00');
    const t = gp.serviceTab_('Leaders');
    t.update(t.find('Email', 'sister.example@example.test'), { Email: 'someone.else@example.test' });
    expect(plain(gp.dispatch_('signOutDevice', { k })).relink).toBe(true);
    expect(leaderTokens(gp).some((r) => r.Subject === 'sister.example@example.test')).toBe(true);
  });

  it('a token of another kind (My sign-ups) is not a leader token and stays', () => {
    const gp = setup();
    gp.fakes.setNow('2026-12-01 10:00');
    const me = gp.issueToken_('me', 'bishop.example@example.test', '2026-12-31 23:59');
    expect(plain(gp.dispatch_('signOutDevice', { k: me })).relink).toBe(true);
    expect(sys(gp).rowsOf('Tokens').some((r) => r.Kind === 'me')).toBe(true);
  });

  it('runs under the lock: while it is busy, nothing is removed and the busy answer comes back', () => {
    const gp = setup();
    const k = issue(gp, 'bishop.example@example.test', '2026-12-01 10:00');
    gp.fakes.lockBusy(true);
    const res = plain(gp.dispatch_('signOutDevice', { k }));
    gp.fakes.lockBusy(false);
    expect(res.ok).toBe(false);
    expect(res.error).toBe(gp.TEXT.busy);
    expect(works(gp, k)).toBe(true);
  });

  it('never writes the token (or its hash) to the Log tab', () => {
    const gp = setup();
    const k = issue(gp, 'bishop.example@example.test', '2026-12-01 10:00');
    const hash = sys(gp).rowsOf('Tokens').find((r) => r.Kind === 'leader').Hash;
    gp.dispatch_('signOutDevice', { k });
    gp.dispatch_('signOutDevice', { k });
    const log = JSON.stringify(sys(gp).rowsOf('Log'));
    expect(log).not.toContain(k);
    expect(log).not.toContain(hash);
  });
});
