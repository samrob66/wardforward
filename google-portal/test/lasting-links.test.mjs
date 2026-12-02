// 2.12.1 (decision 41): saved leader pages keep working. A leader link's expiry slides to 90 days
// after its last use (renewed at most once a day, only when the stored expiry is less than 89 days
// away), a leader keeps up to 10 live links and an 11th ends the least recently used one. Sign out
// everywhere, Sign out on this device and removal from the Leaders tab still end links at once.
import { describe, it, expect } from 'vitest';
import { loadPortal, handEdited } from './harness.mjs';

const plain = (o) => JSON.parse(JSON.stringify(o));
const BISHOP = 'bishop.example@example.test';

function setup() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.fakes.mail.sent.length = 0;
  gp.fakes.setNow('2026-12-01 10:00');
  return gp;
}

const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const tokensSheet = (gp) => sys(gp).getSheetByName('Tokens');
const leaderTokens = (gp, subject = BISHOP) => sys(gp).rowsOf('Tokens').filter((t) => t.Kind === 'leader' && t.Subject === subject);
/** Ward time n days after 2026-12-01 (at hh:mm, 10:00 by default). */
const day = (gp, n, hm = '10:00') => gp.addDays('2026-12-01', n) + ' ' + hm;
/** One leader call as its own execution (as a page call is). */
const call = (gp, action, data) => {
  gp.gpBegin_();
  return plain(gp.dispatch_(action, data));
};
const works = (gp, k) => call(gp, 'whoami', { k }).ok === true;
const issueAt = (gp, at, email = BISHOP) => {
  gp.fakes.setNow(at);
  gp.gpBegin_();
  return gp.issueLeaderToken_(gp.leaderByEmail_(email));
};
const rowOf = (gp, k) => sys(gp).rowsOf('Tokens').find((t) => t.Hash === gp.sha256Hex_(k));
const writes = (gp) => tokensSheet(gp).setValuesCalls || 0;

describe('sliding leader-link life (2.12.1)', () => {
  it('the cap is a named limit of 10 and the life stays 90 days', () => {
    const gp = loadPortal();
    expect(gp.LIMITS.leaderTokensPerLeader).toBe(10);
    expect(gp.LEADER_LINK_DAYS).toBe(90);
  });

  it('a link used on day 80 still works on day 150', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 80));
    expect(works(gp, k)).toBe(true);
    expect(rowOf(gp, k).Expires).toBe(day(gp, 170));
    gp.fakes.setNow(day(gp, 150));
    expect(works(gp, k)).toBe(true);
  });

  it('a link unused for 91 days stops working', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 91));
    const res = call(gp, 'whoami', { k });
    expect(res.ok).toBe(false);
    expect(res.relink).toBe(true);
    // An ended link is never renewed.
    expect(rowOf(gp, k).Expires).toBe(day(gp, 90));
  });

  it('renews at most once a day', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    const before = writes(gp);
    gp.fakes.setNow(day(gp, 5, '09:00'));
    expect(works(gp, k)).toBe(true);
    gp.fakes.setNow(day(gp, 5, '18:00'));
    expect(works(gp, k)).toBe(true);
    expect(writes(gp) - before).toBe(1);
    expect(rowOf(gp, k).Expires).toBe(day(gp, 95, '09:00'));
    // A link made today is not renewed today (its expiry is not less than 89 days away).
    const fresh = issueAt(gp, day(gp, 5, '19:00'));
    const mid = writes(gp);
    gp.fakes.setNow(day(gp, 5, '23:00'));
    expect(works(gp, fresh)).toBe(true);
    expect(writes(gp)).toBe(mid);
    expect(rowOf(gp, fresh).Expires).toBe(day(gp, 95, '19:00'));
  });

  it('ten links all live', () => {
    const gp = setup();
    const ks = Array.from({ length: 10 }, (_, i) => issueAt(gp, day(gp, 0, '10:0' + i)));
    expect(ks.every((k) => works(gp, k))).toBe(true);
    expect(leaderTokens(gp)).toHaveLength(10);
  });

  it('the eleventh link ends the least recently used one', () => {
    const gp = setup();
    const ks = Array.from({ length: 10 }, (_, i) => issueAt(gp, day(gp, i)));
    // Link #1 is the oldest by creation, but it was used on day 20.
    gp.fakes.setNow(day(gp, 20));
    expect(works(gp, ks[0])).toBe(true);
    const eleventh = issueAt(gp, day(gp, 20, '11:00'));
    expect(leaderTokens(gp)).toHaveLength(10);
    // #2 (earliest Expires: least recently used) is gone; #1 still works.
    expect(works(gp, ks[1])).toBe(false);
    expect(works(gp, ks[0])).toBe(true);
    expect([...ks.slice(2), eleventh].every((k) => works(gp, k))).toBe(true);
  });

  it('links with the same last use go by when they were made, then row order', () => {
    const gp = setup();
    const ks = Array.from({ length: 11 }, () => issueAt(gp, day(gp, 0)));
    expect(works(gp, ks[0])).toBe(false);
    expect(ks.slice(1).every((k) => works(gp, k))).toBe(true);
  });

  it('Sign out everywhere ends renewed links', () => {
    const gp = setup();
    const ks = [0, 1, 2].map((i) => issueAt(gp, day(gp, 0, '10:0' + i)));
    gp.fakes.setNow(day(gp, 10));
    expect(ks.every((k) => works(gp, k))).toBe(true);
    expect(rowOf(gp, ks[0]).Expires).toBe(day(gp, 100));
    expect(call(gp, 'signOutEverywhere', { k: ks[1] }).ok).toBe(true);
    for (const k of ks) expect(call(gp, 'whoami', { k }).relink).toBe(true);
  });

  it('Sign out on this device ends only that renewed link', () => {
    const gp = setup();
    const phone = issueAt(gp, day(gp, 0));
    const laptop = issueAt(gp, day(gp, 0, '10:01'));
    gp.fakes.setNow(day(gp, 10));
    expect(works(gp, phone) && works(gp, laptop)).toBe(true);
    expect(call(gp, 'signOutDevice', { k: laptop }).ok).toBe(true);
    expect(call(gp, 'whoami', { k: laptop }).relink).toBe(true);
    expect(works(gp, phone)).toBe(true);
  });

  it('removing the leader row ends a renewed link', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    expect(works(gp, k)).toBe(true);
    const t = gp.serviceTab_('Leaders');
    t.remove(t.find('Email', BISHOP));
    expect(call(gp, 'whoami', { k }).relink).toBe(true);
  });

  it("unticking every box takes the boxes' access away at once from a renewed link (as before 2.12.1)", () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    const before = call(gp, 'whoami', { k });
    expect(before.access.isBishopric).toBe(true);
    const t = gp.serviceTab_('Leaders');
    t.update(t.find('Email', BISHOP), { Bishopric: false, 'Ward council': false, 'Org editor': false, Coordinator: false });
    const after = call(gp, 'whoami', { k });
    expect(after.access.isBishopric).toBe(false);
    expect(after.access.isCouncil).toBe(false);
    expect(after.access.canApprove).toBe(false);
    expect(after.access.createOrgs).toEqual([]);
  });

  it('renewal after a revoke writes nothing (the row is found again under the lock by its hash)', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    const other = issueAt(gp, day(gp, 0, '10:01'));
    gp.fakes.setNow(day(gp, 10));
    // Another run signs this link out between the token check and the renewal's lock.
    const getLock = gp.LockService.getScriptLock;
    let fired = false;
    gp.LockService.getScriptLock = () => {
      const lock = getLock();
      return {
        ...lock,
        tryLock: (ms) => {
          if (!fired) {
            fired = true;
            const sh = tokensSheet(gp);
            const hash = gp.sha256Hex_(k);
            const i = sh.data.findIndex((row) => row[0] === hash);
            sh.data.splice(i, 1);
            // What that run's write does to the cross-call cache.
            gp.cacheBump_('Tokens');
          }
          return lock.tryLock(ms);
        },
      };
    };
    const rowsBefore = sys(gp).rowsOf('Tokens').length;
    const w = writes(gp);
    const res = call(gp, 'whoami', { k });
    gp.LockService.getScriptLock = getLock;
    expect(fired).toBe(true);
    // This call already passed the check, so it answers; but nothing was written or re-created.
    expect(res.ok).toBe(true);
    expect(writes(gp)).toBe(w);
    expect(sys(gp).rowsOf('Tokens').length).toBe(rowsBefore - 1);
    expect(rowOf(gp, k)).toBeUndefined();
    expect(call(gp, 'whoami', { k }).relink).toBe(true);
    expect(works(gp, other)).toBe(true);
  });

  it('two due calls at the same moment write once (the second finds it no longer due under the lock)', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    const hash = gp.sha256Hex_(k);
    // Call A has seen the link as due; before A gets the lock, call B renews it.
    const getLock = gp.LockService.getScriptLock;
    let fired = false;
    gp.LockService.getScriptLock = () => {
      const lock = getLock();
      return {
        ...lock,
        tryLock: (ms) => {
          if (!fired) {
            fired = true;
            gp.renewLeaderToken_(hash); // call B, whole
          }
          return lock.tryLock(ms);
        },
      };
    };
    const w = writes(gp);
    const res = call(gp, 'whoami', { k });
    gp.LockService.getScriptLock = getLock;
    expect(fired).toBe(true);
    expect(res.ok).toBe(true);
    expect(writes(gp) - w).toBe(1);
    expect(rowOf(gp, k).Expires).toBe(day(gp, 100));
    expect(works(gp, k)).toBe(true);
    expect(writes(gp) - w).toBe(1);
  });

  it('a revoke between the lock and the cache put still fails the very next call (the stamps are read under the lock)', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    const hash = gp.sha256Hex_(k);
    const put = gp.tokenCachePut_;
    let fired = false;
    gp.tokenCachePut_ = (h, row) => {
      fired = true;
      // Another run signs the link out after this run let the lock go: its row goes and the cache's
      // Tokens stamp changes (not this run's own copy of it).
      const sh = tokensSheet(gp);
      sh.data.splice(sh.data.findIndex((r) => r[0] === hash), 1);
      const e = gp.fakes.cache.get('gp_gen_Tokens');
      gp.fakes.cache.set('gp_gen_Tokens', { v: 'revokedgen01', until: e ? e.until : gp.fakes.nowMs() + 3600000 });
      return put(h, row);
    };
    expect(works(gp, k)).toBe(true);
    gp.tokenCachePut_ = put;
    expect(fired).toBe(true);
    expect(call(gp, 'whoami', { k }).relink).toBe(true);
  });

  it('the renewal waits for the lock only RENEW_LOCK_WAIT_MS, never the full LOCK_WAIT_MS', () => {
    const gp = setup();
    expect(gp.RENEW_LOCK_WAIT_MS).toBe(1000);
    expect(gp.LOCK_WAIT_MS).toBe(10000);
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    const getLock = gp.LockService.getScriptLock;
    const waits = [];
    gp.LockService.getScriptLock = () => {
      const lock = getLock();
      return {
        ...lock,
        tryLock: (ms) => {
          waits.push(ms);
          return lock.tryLock(ms);
        },
      };
    };
    expect(works(gp, k)).toBe(true);
    // Busy: the call answers after the short wait, without the renewal.
    gp.fakes.lockBusy(true);
    gp.fakes.setNow(day(gp, 12));
    const res = call(gp, 'whoami', { k });
    gp.fakes.lockBusy(false);
    gp.LockService.getScriptLock = getLock;
    expect(res.ok).toBe(true);
    expect(waits.length).toBeGreaterThanOrEqual(2);
    expect(waits.slice(0, 2)).toEqual([1000, 1000]);
    expect(waits).not.toContain(10000);
    expect(rowOf(gp, k).Expires).toBe(day(gp, 100));
    // Every other caller keeps the full wait.
    const others = [];
    gp.LockService.getScriptLock = () => {
      const lock = getLock();
      return { ...lock, tryLock: (ms) => (others.push(ms), lock.tryLock(ms)) };
    };
    gp.gpBegin_();
    gp.issueLeaderToken_(gp.leaderByEmail_(BISHOP));
    gp.LockService.getScriptLock = getLock;
    expect(others).toEqual([10000]);
  });

  it('a blank or non-date stored expiry never renews (the link is ended, as before)', () => {
    for (const bad of ['', 'soon']) {
      const gp = setup();
      const k = issueAt(gp, day(gp, 0));
      const sh = tokensSheet(gp);
      const hash = gp.sha256Hex_(k);
      const r = sh.data.findIndex((row) => row[0] === hash) + 1;
      sh.getRange(r, 4).setValue(bad);
      handEdited(gp, true);
      const w = writes(gp);
      gp.fakes.setNow(day(gp, 10));
      expect(call(gp, 'whoami', { k }).relink).toBe(true);
      expect(writes(gp)).toBe(w);
      expect(rowOf(gp, k).Expires).toBe(bad);
    }
  });

  it('the next call after a renewal reads no Tokens rows and sees the new expiry', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    expect(works(gp, k)).toBe(true);
    const reads = sys(gp).counters.reads;
    gp.gpBegin_();
    expect(gp.readToken_(k, 'leader').expires).toBe(day(gp, 100));
    expect(works(gp, k)).toBe(true);
    expect(sys(gp).counters.reads).toBe(reads);
    // A revoke after the renewal still fails on the very next call.
    expect(call(gp, 'signOutDevice', { k }).ok).toBe(true);
    expect(call(gp, 'whoami', { k }).relink).toBe(true);
  });

  it('a busy lock skips the renewal and the call still answers', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    gp.fakes.lockBusy(true);
    const res = call(gp, 'whoami', { k });
    gp.fakes.lockBusy(false);
    expect(res.ok).toBe(true);
    expect(rowOf(gp, k).Expires).toBe(day(gp, 90));
    // The next call renews it.
    expect(works(gp, k)).toBe(true);
    expect(rowOf(gp, k).Expires).toBe(day(gp, 100));
  });

  it('deviceLink gives the new token now + 90 days', () => {
    const gp = setup();
    const emailed = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 30));
    const dev = call(gp, 'deviceLink', { k: emailed }).k;
    expect(rowOf(gp, dev).Expires).toBe(day(gp, 120));
    // Opening it was a use of the emailed link too.
    expect(rowOf(gp, emailed).Expires).toBe(day(gp, 120));
  });

  it('renewal never logs or caches a raw token', () => {
    const gp = setup();
    const k = issueAt(gp, day(gp, 0));
    gp.fakes.setNow(day(gp, 10));
    expect(works(gp, k)).toBe(true);
    gp.fakes.lockBusy(true);
    gp.fakes.setNow(day(gp, 12));
    call(gp, 'whoami', { k });
    gp.fakes.lockBusy(false);
    gp.fakes.setNow(day(gp, 13));
    expect(works(gp, k)).toBe(true);
    const logText = JSON.stringify(sys(gp).rowsOf('Log'));
    expect(logText).not.toContain(k);
    for (const [key, e] of gp.fakes.cache) {
      expect(key).not.toContain(k);
      expect(String(e.v)).not.toContain(k);
    }
  });

  it('the leader-link email says it keeps working while used', () => {
    const gp = setup();
    gp.sendLeaderLink_(gp.leaderByEmail_(BISHOP));
    const body = gp.fakes.mail.sent.at(-1).body;
    expect(body).toContain('It keeps working as long as you use it at least once every 90 days.');
    expect(body).not.toContain('It works for 90 days.');
  });
});
