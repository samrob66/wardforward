// 2.8 (decision 30): the main script's side of Google sign-in. The sign-in project hands the leader
// page a signed pass; the `signin` action checks it (signature in constant time, expiry with a
// minute of skew, used once) and gives a Leaders-tab address an ordinary leader link.
import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { loadPortal, setSetting, SIGNIN_SECRET, SIGNIN_URL, versionAtLeast } from './harness.mjs';

const plain = (o) => JSON.parse(JSON.stringify(o));
const json = (out) => JSON.parse(out.getContent());
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const CHOOSER = 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent(SIGNIN_URL);

let seq = 0;
/** A pass as the sign-in project makes it. over: {email, exp, nonce, secret, payload}. */
function pass(gp, over = {}) {
  const nowS = Math.floor(gp.fakes.nowMs() / 1000);
  const email = over.email ?? 'bishop.example@example.test';
  const exp = over.exp ?? nowS + 300;
  const nonce = over.nonce ?? 'nonce' + String(++seq).padStart(4, '0') + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcd';
  const payload = over.payload ?? b64url(Buffer.from(`${email}|${exp}|${nonce}`, 'utf8'));
  const sig = b64url(createHmac('sha256', over.secret ?? SIGNIN_SECRET).update(payload).digest());
  return { pass: payload + '.' + sig, payload, sig, nonce, email, exp };
}

/** A seeded portal with the sign-in secret, and signin_url unless opts.url === ''. */
function setup(opts = {}) {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp(); // System Sheet, and the sign-in secret
  gp.fakes.props.set('SIGNIN_SECRET', opts.secret ?? SIGNIN_SECRET);
  if (opts.url !== '') setSetting(gp, 'signin_url', opts.url ?? SIGNIN_URL);
  gp.fakes.mail.sent.length = 0;
  gp.fakes.alerts.length = 0;
  return gp;
}

const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const tokens = (gp) => sys(gp).rowsOf('Tokens');

describe('verifyPass_ (pure)', () => {
  const gp = loadPortal();
  const now = gp.fakes.nowMs();

  it('a pass round-trips: email, expiry and nonce come back', () => {
    const p = pass(gp);
    expect(plain(gp.verifyPass_(p.pass, SIGNIN_SECRET, now))).toEqual({ ok: true, email: p.email, exp: p.exp, nonce: p.nonce });
  });

  it('expiry: good up to a minute after exp (clock skew), refused after', () => {
    const p = pass(gp);
    expect(gp.verifyPass_(p.pass, SIGNIN_SECRET, (p.exp + 59) * 1000).ok).toBe(true);
    expect(gp.verifyPass_(p.pass, SIGNIN_SECRET, (p.exp + 60) * 1000).ok).toBe(true);
    expect(plain(gp.verifyPass_(p.pass, SIGNIN_SECRET, (p.exp + 61) * 1000))).toEqual({ ok: false, why: 'expired' });
    expect(gp.verifyPass_(p.pass, SIGNIN_SECRET, (p.exp + 3600) * 1000).why).toBe('expired');
  });

  it('a pass whose expiry is further ahead than a pass can be is refused', () => {
    const nowS = Math.floor(now / 1000);
    expect(gp.verifyPass_(pass(gp, { exp: nowS + 360 }).pass, SIGNIN_SECRET, now).ok).toBe(true);
    expect(gp.verifyPass_(pass(gp, { exp: nowS + 361 }).pass, SIGNIN_SECRET, now).why).toBe('bad');
    expect(gp.verifyPass_(pass(gp, { exp: nowS + 86400 * 365 }).pass, SIGNIN_SECRET, now).why).toBe('bad');
  });

  it('wrong secret: refused', () => {
    expect(gp.verifyPass_(pass(gp, { secret: 'b'.repeat(64) }).pass, SIGNIN_SECRET, now).why).toBe('bad');
  });

  it('no secret, or one under 32 characters: not set up', () => {
    const p = pass(gp);
    expect(gp.verifyPass_(p.pass, '', now).why).toBe('notSetUp');
    expect(gp.verifyPass_(p.pass, 'short', now).why).toBe('notSetUp');
    expect(gp.verifyPass_(p.pass, null, now).why).toBe('notSetUp');
  });

  it('tampered email, expiry, nonce or signature: refused', () => {
    const p = pass(gp);
    const resign = (text) => b64url(Buffer.from(text, 'utf8')) + '.' + p.sig; // new payload, old signature
    expect(gp.verifyPass_(resign(`brother.counselor@example.test|${p.exp}|${p.nonce}`), SIGNIN_SECRET, now).why).toBe('bad');
    expect(gp.verifyPass_(resign(`${p.email}|${p.exp + 1000}|${p.nonce}`), SIGNIN_SECRET, now).why).toBe('bad');
    expect(gp.verifyPass_(resign(`${p.email}|${p.exp}|${p.nonce}X`), SIGNIN_SECRET, now).why).toBe('bad');
    const flipped = p.sig.slice(0, -2) + (p.sig.at(-2) === 'A' ? 'B' : 'A') + p.sig.at(-1);
    expect(gp.verifyPass_(p.payload + '.' + flipped, SIGNIN_SECRET, now).why).toBe('bad');
    expect(gp.verifyPass_(p.payload + '.' + p.sig.slice(0, -1), SIGNIN_SECRET, now).why).toBe('bad');
    expect(gp.verifyPass_(p.payload + '.' + p.sig + 'A', SIGNIN_SECRET, now).why).toBe('bad');
  });

  it('malformed input: refused, never throws', () => {
    const p = pass(gp);
    const bad = [
      undefined, null, '', 42, {}, [], 'abc', 'a.b.c', p.payload + '.', '.' + p.sig, p.payload + ' .' + p.sig, p.pass + '\n',
      p.payload.replace(/^./, '+') + '.' + p.sig, 'x'.repeat(5000) + '.' + p.sig,
    ];
    for (const b of bad) expect(gp.verifyPass_(b, SIGNIN_SECRET, now)).toMatchObject({ ok: false, why: 'bad' });
    // Correctly signed, but the inside is wrong.
    const nowS = Math.floor(now / 1000);
    for (const text of [
      `${p.email}|${nowS + 300}`, // two parts
      `not-an-email|${nowS + 300}|${p.nonce}`,
      `${p.email}|soon|${p.nonce}`,
      `${p.email}|${nowS + 300}|short`, // nonce under 16 bytes
      `${p.email}|${nowS + 300}|${p.nonce}!`, // not web-safe
      `${p.email}||${p.nonce}`,
    ]) {
      expect(gp.verifyPass_(pass(gp, { payload: b64url(Buffer.from(text, 'utf8')) }).pass, SIGNIN_SECRET, now).why).toBe('bad');
    }
  });

  it('the signature is compared with safeEqual_ (constant time)', () => {
    const g = loadPortal();
    const seen = [];
    const real = g.safeEqual_;
    g.safeEqual_ = (a, b) => (seen.push([a, b]), real(a, b));
    const p = pass(g);
    expect(g.verifyPass_(p.pass, SIGNIN_SECRET, now).ok).toBe(true);
    expect(seen).toEqual([[p.sig, p.sig]]);
  });
});

describe('safeEqual_', () => {
  const gp = loadPortal();
  it('true only for the same text; false for a different length or any different character', () => {
    expect(gp.safeEqual_('abcDEF-_', 'abcDEF-_')).toBe(true);
    expect(gp.safeEqual_('', '')).toBe(true);
    expect(gp.safeEqual_('abcDEF-_', 'Xbc DEF-_'.replace(' ', ''))).toBe(false);
    expect(gp.safeEqual_('abcDEF-_', 'abcDEF-X')).toBe(false);
    expect(gp.safeEqual_('abc', 'abcd')).toBe(false);
    expect(gp.safeEqual_('abcd', 'abc')).toBe(false);
    expect(gp.safeEqual_('abc', '')).toBe(false);
    expect(gp.safeEqual_(null, 'null')).toBe(false);
  });
  it('looks at every character whatever the first difference (no early return)', () => {
    const src = String(gp.safeEqual_);
    expect(src).not.toMatch(/return false/);
    expect(src).toMatch(/\|=/);
  });
});

describe('the signin action', () => {
  it('a Leaders-tab address gets an ordinary leader link, like an emailed one', () => {
    const gp = setup();
    const r = plain(gp.apiSignin_({ pass: pass(gp).pass }));
    expect(Object.keys(r).sort()).toEqual(['k', 'ok']);
    expect(r.ok).toBe(true);
    expect(r.k).toMatch(/^[0-9a-f]{64}$/);
    const row = tokens(gp).find((t) => t.Kind === 'leader');
    expect(row.Subject).toBe('bishop.example@example.test');
    expect(row.Expires).toBe('2027-03-01 10:00'); // LEADER_LINK_DAYS (90) from 2026-12-01 10:00
    expect(gp.leaderFromLink_(r.k).Name).toBe('Bishop Example');
    expect(plain(gp.apiWhoami_({ k: r.k })).ok).toBe(true);
    expect(gp.fakes.mail.sent).toEqual([]); // no email for a Google sign-in
  });

  it('keeps the older leader link working (2.8.1) and is revoked by Sign out everywhere, like an emailed link', () => {
    const gp = setup();
    const emailed = gp.issueLeaderToken_(gp.leaderByEmail_('bishop.example@example.test'));
    const r = gp.apiSignin_({ pass: pass(gp).pass });
    expect(gp.leaderFromLink_(emailed).Name).toBe('Bishop Example');
    gp.apiSignOutEverywhere_({ k: r.k });
    expect(gp.leaderFromLink_(r.k)).toBe(null);
    expect(gp.leaderFromLink_(emailed)).toBe(null);
  });

  it('an address that normalizes to a Leaders row (case, spaces) is that leader', () => {
    const gp = setup();
    const r = gp.apiSignin_({ pass: pass(gp, { email: 'Brother.Counselor@Example.TEST' }).pass });
    expect(r.ok).toBe(true);
    expect(gp.leaderFromLink_(r.k).Name).toBe('Brother Counselor');
    expect(tokens(gp).find((t) => t.Kind === 'leader').Subject).toBe('brother.counselor@example.test');
  });

  it('a pass works once: the replay is refused (and issues nothing)', () => {
    const gp = setup();
    const p = pass(gp);
    expect(gp.apiSignin_({ pass: p.pass }).ok).toBe(true);
    const before = tokens(gp).length;
    expect(plain(gp.apiSignin_({ pass: p.pass }))).toEqual({
      ok: false,
      error: 'This sign-in was already used. Please sign in with Google again.',
      signinUrl: SIGNIN_URL,
      chooserUrl: CHOOSER,
    });
    expect(tokens(gp).length).toBe(before);
  });

  it('the used pass is kept hashed until an hour after it expired (by absolute time), then purged', () => {
    const gp = setup();
    const p = pass(gp);
    gp.apiSignin_({ pass: p.pass });
    const used = tokens(gp).filter((t) => t.Kind === 'signin');
    expect(used).toHaveLength(1);
    expect(used[0].Hash).toMatch(/^[0-9a-f]{64}$/);
    expect(used[0].Hash).not.toContain(p.nonce);
    expect(used[0].Subject).toBe(String(p.exp + 60 + 3600)); // seconds since 1970: exp + skew + an hour
    expect(used[0].Expires).toBe('2026-12-01 11:07'); // the same moment in ward time, for people reading the tab
    // Still within the skew: the replay is refused, and the row is still there.
    gp.fakes.setNow('2026-12-01 10:06');
    gp.gpBegin_();
    expect(gp.apiSignin_({ pass: p.pass }).error).toMatch(/already used/);
    // After the skew: refused as expired; the row stays its extra hour.
    gp.fakes.setNow('2026-12-01 10:08');
    gp.gpBegin_();
    expect(gp.apiSignin_({ pass: p.pass }).error).toBe('This sign-in has expired. Please sign in with Google again.');
    expect(gp.apiSignin_({ pass: pass(gp, { email: 'sister.example@example.test' }).pass }).ok).toBe(true);
    expect(tokens(gp).filter((t) => t.Kind === 'signin')).toHaveLength(2);
    // An hour later: the next sign-in purges the first one.
    gp.fakes.setNow('2026-12-01 11:07');
    gp.gpBegin_();
    expect(gp.apiSignin_({ pass: pass(gp, { email: 'brother.sample@example.test' }).pass }).ok).toBe(true);
    expect(tokens(gp).filter((t) => t.Kind === 'signin').map((t) => t.Expires)).toEqual(['2026-12-01 11:15', '2026-12-01 12:14']);
  });

  it('the night the clocks go back (fall-back), a used pass is never purged early: replays are refused', () => {
    const gp = setup();
    const at = (h, m, s = 0) => {
      gp.fakes.state.nowMs = Date.UTC(2026, 10, 1, h, m, s); // 2026-11-01, UTC; 08:00Z is 02:00 MDT → 01:00 MST
      gp.gpBegin_();
    };
    at(7, 55); // 01:55 MDT
    const p = pass(gp);
    expect(gp.apiSignin_({ pass: p.pass }).ok).toBe(true);
    at(7, 57); // 01:57 MDT: another leader signs in, which runs the purge
    expect(gp.apiSignin_({ pass: pass(gp, { email: 'sister.example@example.test' }).pass }).ok).toBe(true);
    for (const [h, m, s] of [[7, 58, 0], [7, 59, 0], [7, 59, 59], [8, 0, 30], [8, 0, 59]]) {
      at(h, m, s);
      const r = gp.apiSignin_({ pass: p.pass });
      expect(r.ok, `${h}:${m}:${s}Z`).toBe(false);
      expect(r.error).toMatch(/already used|expired/);
    }
    expect(tokens(gp).filter((t) => t.Kind === 'leader').map((t) => t.Subject).sort()).toEqual(['bishop.example@example.test', 'sister.example@example.test']);
    expect(tokens(gp).filter((t) => t.Kind === 'signin')).toHaveLength(2);
  });

  it('a pass that waits for the lock past its expiry is refused, even though the purge minute has passed', () => {
    const gp = setup();
    const t0 = gp.fakes.nowMs();
    const p = pass(gp);
    expect(gp.apiSignin_({ pass: p.pass }).ok).toBe(true);
    const realLock = gp.withLock_;
    const slowLock = (waitS) => {
      let once = true;
      gp.withLock_ = (fn) => {
        if (once) {
          once = false;
          gp.fakes.state.nowMs += waitS * 1000; // the lock was busy this long
        }
        return realLock(fn);
      };
    };
    // The replay arrives at exp + 59 s (still good outside the lock) and gets the lock at exp + 120 s.
    gp.fakes.state.nowMs = t0 + 359 * 1000;
    gp.gpBegin_();
    slowLock(61);
    expect(gp.apiSignin_({ pass: p.pass }).error).toBe('This sign-in has expired. Please sign in with Google again.');
    // A never-used pass that waits past its expiry is refused too, and issues nothing.
    gp.withLock_ = realLock;
    const before = tokens(gp).length;
    const q = pass(gp, { email: 'sister.example@example.test' });
    gp.fakes.state.nowMs += (q.exp - Math.floor(gp.fakes.nowMs() / 1000) + 59) * 1000;
    gp.gpBegin_();
    slowLock(2);
    expect(gp.apiSignin_({ pass: q.pass }).error).toBe('This sign-in has expired. Please sign in with Google again.');
    expect(tokens(gp).length).toBe(before);
    gp.withLock_ = realLock;
  });

  it('signinRowGone_: by the absolute time in Subject; a hand-edited row without one falls back to Expires', () => {
    const gp = loadPortal();
    expect(gp.signinRowGone_({ Subject: '1000', Expires: '2099-01-01 00:00' }, 999, '2000-01-01 00:00')).toBe(false);
    expect(gp.signinRowGone_({ Subject: '1000', Expires: '2000-01-01 00:00' }, 1000, '2099-01-01 00:00')).toBe(true);
    expect(gp.signinRowGone_({ Subject: '', Expires: '2026-12-01 10:00' }, 0, '2026-12-01 09:59')).toBe(false);
    expect(gp.signinRowGone_({ Subject: 'x', Expires: '2026-12-01 10:00' }, 0, '2026-12-01 10:00')).toBe(true);
  });

  it('the daily job also purges used passes', () => {
    const gp = setup();
    gp.apiSignin_({ pass: pass(gp).pass });
    gp.fakes.setNow('2026-12-02 03:00');
    gp.gpBegin_();
    gp.gpDaily(); // the owner in the editor
    expect(tokens(gp).filter((t) => t.Kind === 'signin')).toEqual([]);
  });

  it('expired, wrong secret, tampered or malformed: one plain message each, nothing issued', () => {
    const gp = setup();
    const nowS = Math.floor(gp.fakes.nowMs() / 1000);
    const again = 'Please sign in with Google again.';
    expect(gp.apiSignin_({ pass: pass(gp, { exp: nowS - 61 }).pass }).error).toBe('This sign-in has expired. ' + again);
    expect(gp.apiSignin_({ pass: pass(gp, { secret: 'c'.repeat(64) }).pass }).error).toBe("This sign-in didn't work. " + again);
    expect(gp.apiSignin_({ pass: 'garbage' }).error).toBe("This sign-in didn't work. " + again);
    expect(gp.apiSignin_({}).error).toBe("This sign-in didn't work. " + again);
    expect(gp.apiSignin_(null).error).toBe("This sign-in didn't work. " + again);
    expect(tokens(gp).filter((t) => t.Kind === 'leader' || t.Kind === 'signin')).toEqual([]);
  });

  it('no secret in this script (or a short one): not set up yet, use the emailed link', () => {
    for (const secret of [null, '', 'tooshort']) {
      const gp = setup();
      if (secret === null) gp.fakes.props.delete('SIGNIN_SECRET');
      else gp.fakes.props.set('SIGNIN_SECRET', secret);
      expect(gp.apiSignin_({ pass: pass(gp).pass })).toMatchObject({ ok: false, error: "Google sign-in isn't set up yet; use your emailed leader link." });
      expect(tokens(gp).filter((t) => t.Kind === 'leader')).toEqual([]);
    }
  });

  it('not on the Leaders tab: names the account, says wrongAccount, issues nothing (the pass is still used up)', () => {
    const gp = setup();
    const p = pass(gp, { email: 'stranger@example.test' });
    expect(plain(gp.apiSignin_({ pass: p.pass }))).toEqual({
      ok: false,
      error: "Google signed you in as stranger@example.test, which isn't on the ward leader list.",
      wrongAccount: true,
      signinUrl: SIGNIN_URL,
      chooserUrl: CHOOSER,
    });
    expect(tokens(gp).filter((t) => t.Kind === 'leader')).toEqual([]);
    expect(gp.apiSignin_({ pass: p.pass }).error).toMatch(/already used/);
  });

  it('2.12.1: the refused address is only in that answer, never in the Log (only its salted tag)', () => {
    const gp = setup();
    const out = plain(gp.dispatch_('signin', { pass: pass(gp, { email: 'nobody@example.test' }).pass }));
    expect(out.error).toBe("Google signed you in as nobody@example.test, which isn't on the ward leader list.");
    expect(out.wrongAccount).toBe(true);
    const log = gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID')).rowsOf('Log');
    expect(JSON.stringify(log)).not.toContain('nobody@example.test');
    expect(log.some((r) => r.What === 'google sign-in: not on the leaders list' && r.Detail === gp.addrTag_('nobody@example.test'))).toBe(true);
  });

  it('2.12.1: only a refusal for an address not on the list says wrongAccount', () => {
    const gp = setup();
    expect(plain(gp.apiSignin_({ pass: pass(gp).pass })).wrongAccount).toBeUndefined();
    const p = pass(gp);
    gp.apiSignin_({ pass: p.pass });
    expect(plain(gp.apiSignin_({ pass: p.pass })).wrongAccount).toBeUndefined();
  });

  it('without signin_url the failure has no links (the page shows none)', () => {
    const gp = setup({ url: '' });
    expect(plain(gp.apiSignin_({ pass: pass(gp, { email: 'stranger@example.test' }).pass }))).toEqual({
      ok: false,
      error: "Google signed you in as stranger@example.test, which isn't on the ward leader list.",
      wrongAccount: true,
    });
  });

  it('busy lock: answers Busy and issues nothing (the check and the store happen under the lock)', () => {
    const gp = setup();
    gp.fakes.lockBusy(true);
    expect(plain(gp.dispatch_('signin', { pass: pass(gp).pass }))).toEqual({ ok: false, error: 'Busy, please try again.' });
    gp.fakes.lockBusy(false);
    expect(tokens(gp).filter((t) => t.Kind === 'leader' || t.Kind === 'signin')).toEqual([]);
  });

  it('junk never locks leaders out: bad signatures have their own bucket, checked after the signature', () => {
    const gp = setup();
    const answers = [];
    for (let i = 0; i < 40; i++) answers.push(gp.apiSignin_({ pass: i % 2 ? 'garbage' : pass(gp, { secret: 'e'.repeat(64) }).pass }).error);
    expect(answers.slice(0, 30).every((e) => /didn't work/.test(e))).toBe(true);
    expect(answers.slice(30).every((e) => /Too many sign-ins right now/.test(e))).toBe(true);
    expect(gp.apiSignin_({ pass: pass(gp).pass }).ok).toBe(true);
    expect(sys(gp).rowsOf('Counters')).toHaveLength(1); // only the good sign-in's per-address count
  });

  it('rate limits: 30 well-signed passes a minute for the ward, 20 sign-ins a day per address', () => {
    const gp = setup();
    const nowS = Math.floor(gp.fakes.nowMs() / 1000);
    for (let i = 0; i < 30; i++) expect(gp.apiSignin_({ pass: pass(gp, { exp: nowS - 120 }).pass }).error).toMatch(/expired/);
    expect(gp.apiSignin_({ pass: pass(gp).pass }).error).toBe('Too many sign-ins right now. Please try again in a few minutes.');
    gp.fakes.setNow('2026-12-01 10:01');
    gp.gpBegin_();
    expect(gp.apiSignin_({ pass: pass(gp).pass }).ok).toBe(true);

    const g2 = setup();
    for (let i = 0; i < 20; i++) {
      g2.fakes.setNow(`2026-12-01 ${String(11 + Math.floor(i / 10)).padStart(2, '0')}:${String(i % 10).padStart(2, '0')}`);
      g2.gpBegin_();
      expect(g2.apiSignin_({ pass: pass(g2).pass }).ok).toBe(true);
    }
    g2.fakes.setNow('2026-12-01 14:00');
    g2.gpBegin_();
    // The daily cap has its own words (not the per-minute ones).
    expect(g2.apiSignin_({ pass: pass(g2).pass }).error).toBe("You've signed in many times today. Try again tomorrow, or use your emailed leader link.");
    expect(g2.apiSignin_({ pass: pass(g2, { email: 'sister.example@example.test' }).pass }).ok).toBe(true);
    g2.fakes.setNow('2026-12-02 09:00');
    g2.gpBegin_();
    expect(g2.apiSignin_({ pass: pass(g2).pass }).ok).toBe(true);
  });

  it('logs a sign-in like a link request (the leader address), a refusal by a salted tag only', () => {
    const gp = setup();
    gp.apiSignin_({ pass: pass(gp).pass });
    gp.apiSignin_({ pass: pass(gp, { email: 'stranger@example.test' }).pass });
    const log = sys(gp).rowsOf('Log').filter((r) => /google sign-in/.test(r.What));
    expect(log.map((r) => [r.What, r.Detail])).toEqual([
      ['google sign-in', 'bishop.example@example.test'],
      ['google sign-in: not on the leaders list', gp.addrTag_('stranger@example.test')],
    ]);
  });

  it('the secret, the pass and the nonce never reach the Log, Outbox, Counters, cache, mail or any answer', () => {
    const gp = setup();
    const nowS = Math.floor(gp.fakes.nowMs() / 1000);
    const passes = [
      pass(gp),
      pass(gp, { email: 'stranger@example.test' }),
      pass(gp, { exp: nowS - 600 }),
      pass(gp, { secret: 'd'.repeat(64) }),
    ];
    const answers = [];
    for (const p of passes) {
      answers.push(gp.dispatch_('signin', { pass: p.pass }));
      answers.push(gp.dispatch_('signin', { pass: p.pass })); // replays
      answers.push(json(gp.doPost({ postData: { contents: JSON.stringify({ action: 'signin', pass: p.pass }) } })));
      answers.push(gp.gpApi({ action: 'signin', pass: p.pass }));
    }
    answers.push(gp.dispatch_('signinInfo', {}));
    gp.gpMenuCheckHealth();
    const secrets = [SIGNIN_SECRET, ...passes.flatMap((p) => [p.pass, p.payload, p.sig, p.nonce])];
    const where = {
      answers: JSON.stringify(answers),
      log: JSON.stringify(sys(gp).getSheetByName('Log').raw()),
      outbox: JSON.stringify(sys(gp).getSheetByName('Outbox').raw()),
      counters: JSON.stringify(sys(gp).getSheetByName('Counters').raw()),
      tokens: JSON.stringify(sys(gp).getSheetByName('Tokens').raw()),
      cache: JSON.stringify([...gp.fakes.cache.entries()]),
      mail: JSON.stringify(gp.fakes.mail.sent),
      alerts: JSON.stringify(gp.fakes.alerts),
      service: JSON.stringify(gp.fakes.spreadsheet.sheets ? [...gp.fakes.spreadsheet.sheets.values()].map((s) => s.raw()) : ''),
    };
    for (const [name, text] of Object.entries(where)) for (const s of secrets) expect(text.includes(s), name).toBe(false);
  });
});

describe('signin and signinInfo on the web', () => {
  it('signin is a POST action (doPost and the fallback pages), never a GET', () => {
    const gp = setup();
    expect(gp.POST_ACTIONS).toContain('signin');
    expect(gp.POST_ACTIONS).toContain('signinInfo');
    expect(json(gp.doPost({ postData: { contents: JSON.stringify({ action: 'signin', pass: pass(gp).pass }) } })).ok).toBe(true);
    expect(gp.gpApi({ action: 'signin', pass: pass(gp).pass }).ok).toBe(true);
    expect(json(gp.doGet({ parameter: { api: 'signin', pass: pass(gp).pass } }))).toEqual({ ok: false, error: 'Not found.' });
  });

  it('signinInfo: the sign-in address and its account-chooser link, or blanks', () => {
    const gp = setup();
    expect(plain(gp.dispatch_('signinInfo', {}))).toEqual({ ok: true, signinUrl: SIGNIN_URL, chooserUrl: CHOOSER });
    setSetting(gp, 'signin_url', 'https://example.test/not-a-script');
    expect(plain(gp.dispatch_('signinInfo', {}))).toEqual({ ok: true, signinUrl: '', chooserUrl: '' });
    setSetting(gp, 'signin_url', '');
    expect(plain(gp.dispatch_('signinInfo', {}))).toEqual({ ok: true, signinUrl: '', chooserUrl: '' });
  });

  it('a dead leader link (relink) carries the sign-in links when signin_url is set, and nothing new when not', () => {
    const gp = setup();
    expect(plain(gp.apiWhoami_({ k: 'nope' }))).toEqual({
      ok: false,
      error: 'This leader link no longer works. Sign in again to keep going.',
      relink: true,
      signinUrl: SIGNIN_URL,
      chooserUrl: CHOOSER,
    });
    setSetting(gp, 'signin_url', '');
    expect(plain(gp.apiWhoami_({ k: 'nope' }))).toEqual({ ok: false, error: 'This leader link no longer works. Sign in again to keep going.', relink: true });
  });
});

describe('Settings signin_url, the secret, Check health and the upgrade', () => {
  it('GP_VERSION is phase-2.8 or later and an older install gets the signin_url row (with its note) from the upgrade', () => {
    const gp = loadPortal({ seed: true });
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.8')).toBe(true); // bumped again by later phases (2.9)
    const t = gp.table_(gp.fakes.spreadsheet.getSheetByName('Settings'));
    t.removeMany(t.rows().filter((r) => r.Key === 'signin_url'));
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.7');
    gp.gpBegin_();
    gp.dispatch_('signinInfo', {});
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    const row = rows.find((r) => r.Key === 'signin_url');
    expect(row).toBeTruthy();
    expect(row.Value).toBe('');
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const i = rows.findIndex((r) => r.Key === 'signin_url');
    expect(sh.getRange(i + 2, 1).getNote()).toBe(gp.FIELD_NOTES.settings.signin_url.join('\n'));
  });

  it('Set up makes the sign-in secret once (32+ random bytes, Script Properties only) and says where it is', () => {
    const gp = loadPortal({ seed: true });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    const secret = gp.fakes.props.get('SIGNIN_SECRET');
    expect(secret).toMatch(/^[0-9a-f]{64}$/);
    expect(gp.fakes.alerts.at(-1)).toContain('Service Portal > Show sign-in secret');
    expect(gp.fakes.alerts.at(-1)).not.toContain(secret);
    gp.gpMenuSetUp();
    expect(gp.fakes.props.get('SIGNIN_SECRET')).toBe(secret);
    const everywhere = JSON.stringify([...gp.fakes.spreadsheets.values()].map((ss) => [...ss.sheets.values()].map((s) => s.raw()))) + JSON.stringify(gp.fakes.mail.sent);
    expect(everywhere).not.toContain(secret);
  });

  it('Show sign-in secret shows it to the owner (making it if missing), with where to paste it', () => {
    const gp = loadPortal({ seed: true });
    gp.gpMenuShowSigninSecret();
    const secret = gp.fakes.props.get('SIGNIN_SECRET');
    expect(secret).toMatch(/^[0-9a-f]{64}$/);
    expect(gp.fakes.alerts.at(-1)).toContain(secret);
    expect(gp.fakes.alerts.at(-1)).toContain('SIGNIN_SECRET');
    gp.gpMenuShowSigninSecret();
    expect(gp.fakes.props.get('SIGNIN_SECRET')).toBe(secret);
  });

  it('a web visitor (or an editor who is not the owner) gets nothing from Show sign-in secret', () => {
    const gp = loadPortal({ seed: true });
    gp.fakes.state.webContext = true;
    gp.fakes.state.activeUser = '';
    let out;
    try {
      out = gp.gpMenuShowSigninSecret();
    } catch (e) {
      out = undefined;
    }
    expect(out).toBeUndefined();
    expect(gp.fakes.props.get('SIGNIN_SECRET')).toBeUndefined();
    expect(gp.fakes.alerts).toEqual([]);
    const g2 = loadPortal({ seed: true });
    g2.fakes.state.effectiveUser = 'sister.example@example.test'; // an editor running the menu as themselves
    g2.gpMenuShowSigninSecret();
    expect(g2.fakes.props.get('SIGNIN_SECRET')).toBeUndefined();
    expect(g2.fakes.alerts.join('\n')).toMatch(/only for the account that owns this Service Sheet/);
  });

  it('the menu lists Show sign-in secret', () => {
    const gp = loadPortal({ seed: true });
    gp.onOpen();
    expect(gp.fakes.menus[0].items.map((i) => i[0])).toContain('Show sign-in secret');
  });

  const health = (gp) => gp.gpMenuCheckHealth().filter((l) => /sign-in|signin_url/i.test(l));
  it('Check health: blank is fine (optional)', () => {
    expect(health(setup({ url: '' }))).toEqual(['OK Google sign-in not set up (optional).']);
  });
  it('Check health: a malformed signin_url is a problem', () => {
    const lines = health(setup({ url: 'https://example.test/signin' }));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^PROBLEM Settings signin_url/);
  });
  it('Check health: signin_url with no secret here is a problem', () => {
    const gp = setup();
    gp.fakes.props.delete('SIGNIN_SECRET');
    const lines = health(gp);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^PROBLEM Google sign-in: .*Show sign-in secret/);
  });
  it('Check health: signin_url and the secret: OK', () => {
    const lines = health(setup());
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^OK Google sign-in set up/);
    expect(lines[0]).not.toContain(SIGNIN_SECRET);
  });
});

describe('the leader link email', () => {
  it('adds "Or sign in with Google any time" only when signin_url is set (and valid)', () => {
    const gp = setup();
    gp.sendLeaderLink_(gp.leaderByEmail_('bishop.example@example.test'));
    const m = gp.fakes.mail.sent.at(-1);
    expect(m.body).toContain('Or sign in with Google any time: ' + SIGNIN_URL);
    expect(m.htmlBody).toContain('Or sign in with Google any time:');
    expect(m.htmlBody).toContain('href="' + SIGNIN_URL + '"');

    for (const url of ['', 'https://example.test/not-a-script']) {
      const g = setup({ url });
      g.sendLeaderLink_(g.leaderByEmail_('bishop.example@example.test'));
      const n = g.fakes.mail.sent.at(-1);
      expect(n.body).not.toContain('sign in with Google');
      expect(n.htmlBody).not.toContain('sign in with Google');
    }
  });
});
