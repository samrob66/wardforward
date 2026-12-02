// 2.8.1 (decision 30, 2.8.1 note): a leader stays signed in on several devices (5; 10 since 2.12.1,
// decision 41). Every new leader token (Google sign-in, emailed link, Send leader links, Request a
// leader link) keeps the leader's other live ones; an 11th revokes the least recently used live
// one (earliest Expires, which moves with use; then earliest Created; then row order). Sign out
// everywhere ends them all.
import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadPortal, setSetting, SIGNIN_SECRET, SIGNIN_URL } from './harness.mjs';

const plain = (o) => JSON.parse(JSON.stringify(o));
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const linkFrom = (text) => /#k=([0-9a-f]{64})/.exec(text)[1];

let seq = 0;
function pass(gp, email = 'bishop.example@example.test') {
  const exp = Math.floor(gp.fakes.nowMs() / 1000) + 300;
  const nonce = 'five' + String(++seq).padStart(4, '0') + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef';
  const payload = b64url(Buffer.from(`${email}|${exp}|${nonce}`, 'utf8'));
  const sig = b64url(createHmac('sha256', SIGNIN_SECRET).update(payload).digest());
  return payload + '.' + sig;
}

/** A seeded portal with a System Sheet and Google sign-in set up. */
function setup() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.fakes.props.set('SIGNIN_SECRET', SIGNIN_SECRET);
  setSetting(gp, 'signin_url', SIGNIN_URL);
  gp.fakes.mail.sent.length = 0;
  return gp;
}

const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const leaderTokens = (gp, subject) => sys(gp).rowsOf('Tokens').filter((t) => t.Kind === 'leader' && (!subject || t.Subject === subject));
const leader = (gp, email) => gp.leaderByEmail_(email);
const works = (gp, k) => plain(gp.apiWhoami_({ k })).ok === true;

/** Issues a leader token for `email` at ward time `at` (yyyy-MM-dd HH:mm). */
function issueAt(gp, at, email = 'bishop.example@example.test') {
  gp.fakes.setNow(at);
  return gp.issueLeaderToken_(leader(gp, email));
}

const TEN = ['10:00', '10:01', '10:02', '10:03', '10:04', '10:05', '10:06', '10:07', '10:08', '10:09'];

describe('several devices (2.8.1; 10 since 2.12.1)', () => {
  it('the cap is a named limit of 10', () => {
    const gp = loadPortal();
    expect(gp.LIMITS.leaderTokensPerLeader).toBe(10);
  });

  it('two Google sign-ins on two devices both keep working', () => {
    const gp = setup();
    const phone = gp.apiSignin_({ pass: pass(gp) });
    gp.fakes.setNow('2026-12-01 10:05');
    const computer = gp.apiSignin_({ pass: pass(gp) });
    expect(phone.ok && computer.ok).toBe(true);
    expect(works(gp, phone.k)).toBe(true);
    expect(works(gp, computer.k)).toBe(true);
  });

  it('an emailed link and a Google sign-in both keep working, in either order', () => {
    const gp = setup();
    gp.sendLeaderLink_(leader(gp, 'bishop.example@example.test'));
    const emailed = linkFrom(gp.fakes.mail.sent.at(-1).body);
    const signedIn = gp.apiSignin_({ pass: pass(gp) }).k;
    expect(works(gp, emailed)).toBe(true);
    expect(works(gp, signedIn)).toBe(true);
    // A link asked for on the leader page (Request a leader link) doesn't sign the others out either.
    gp.requestLeaderLink_('bishop.example@example.test');
    const requested = linkFrom(gp.fakes.mail.sent.at(-1).body);
    expect(requested).not.toBe(emailed);
    expect([emailed, signedIn, requested].every((k) => works(gp, k))).toBe(true);
  });

  it('a second emailed link keeps the first (the old one-link rule is gone)', () => {
    const gp = setup();
    gp.sendLeaderLink_(leader(gp, 'sister.example@example.test'));
    gp.sendLeaderLink_(leader(gp, 'sister.example@example.test'));
    const [k1, k2] = gp.fakes.mail.sent.map((m) => linkFrom(m.body));
    expect(gp.leaderFromLink_(k1).Name).toBe('Sister Example');
    expect(gp.leaderFromLink_(k2).Name).toBe('Sister Example');
  });

  it('an 11th token revokes exactly the oldest live one, so 10 remain', () => {
    const gp = setup();
    const ks = TEN.map((m) => issueAt(gp, '2026-12-01 ' + m));
    expect(ks.every((k) => works(gp, k))).toBe(true);
    const eleventh = issueAt(gp, '2026-12-01 10:10');
    expect(works(gp, ks[0])).toBe(false);
    expect(ks.slice(1).every((k) => works(gp, k))).toBe(true);
    expect(works(gp, eleventh)).toBe(true);
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(10);
    const twelfth = issueAt(gp, '2026-12-01 10:11');
    expect(works(gp, ks[1])).toBe(false);
    expect([...ks.slice(2), eleventh, twelfth].every((k) => works(gp, k))).toBe(true);
  });

  it('tokens made in the same minute go oldest-first by the order they were made', () => {
    const gp = setup();
    const ks = Array.from({ length: 11 }, () => issueAt(gp, '2026-12-01 10:00'));
    expect(works(gp, ks[0])).toBe(false);
    expect(ks.slice(1).every((k) => works(gp, k))).toBe(true);
  });

  it('the oldest goes by its expiry and when it was made, not by where its row sits', () => {
    const gp = setup();
    const ks = TEN.map((m) => issueAt(gp, '2026-12-01 ' + m));
    // Someone sorts the Tokens tab: the newest row now sits first.
    const sh = sys(gp).getSheetByName('Tokens');
    const raw = sh.raw();
    sh.data = [raw[0], ...raw.slice(1).reverse()];
    gp.gpBegin_();
    issueAt(gp, '2026-12-01 10:10');
    expect(works(gp, ks[0])).toBe(false);
    expect(ks.slice(1).every((k) => works(gp, k))).toBe(true);
  });

  it('expired tokens are not counted (and are cleared); revoked ones are gone already', () => {
    const gp = setup();
    // Two tokens that have expired by 2027-03-02 (90 days).
    issueAt(gp, '2026-12-01 10:00');
    issueAt(gp, '2026-12-01 10:01');
    const live = ['12-05 10:00', '12-06 10:00', '12-07 10:00', '12-08 10:00'].map((d) => issueAt(gp, '2026-' + d));
    gp.fakes.setNow('2027-03-02 09:00');
    expect(live.every((k) => works(gp, k))).toBe(true);
    // 4 live + 1 new = 5: nothing live goes.
    const fifth = issueAt(gp, '2027-03-02 09:00');
    expect([...live, fifth].every((k) => works(gp, k))).toBe(true);
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(5);
  });

  it('Sign out everywhere ends all 5, then emails one new link', () => {
    const gp = setup();
    const ks = ['10:00', '10:01', '10:02', '10:03', '10:04'].map((m) => issueAt(gp, '2026-12-01 ' + m));
    gp.fakes.mail.sent.length = 0;
    const r = plain(gp.apiSignOutEverywhere_({ k: ks[2] }));
    expect(r.ok).toBe(true);
    expect(ks.some((k) => works(gp, k))).toBe(false);
    const fresh = linkFrom(gp.fakes.mail.sent[0].body);
    expect(works(gp, fresh)).toBe(true);
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(1);
  });

  it("another leader's tokens are untouched by the cap and by Sign out everywhere", () => {
    const gp = setup();
    const theirs = ['09:00', '09:01', '09:02'].map((m) => issueAt(gp, '2026-12-01 ' + m, 'sister.example@example.test'));
    const mine = [...TEN, '10:10'].map((m) => issueAt(gp, '2026-12-01 ' + m));
    expect(theirs.every((k) => works(gp, k))).toBe(true);
    expect(works(gp, mine[0])).toBe(false);
    gp.apiSignOutEverywhere_({ k: mine[10] });
    expect(theirs.every((k) => works(gp, k))).toBe(true);
    expect(leaderTokens(gp, 'sister.example@example.test')).toHaveLength(3);
  });

  it('tokens group by the normalized email (case and spaces)', () => {
    const gp = setup();
    // A row whose Subject has another spelling (e.g. typed by hand) is the same leader's.
    const odd = gp.issueToken_('leader', 'Bishop.Example@Example.TEST', '2027-03-01 10:00');
    expect(works(gp, odd)).toBe(true);
    const ks = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
      gp.fakes.setNow('2026-12-01 10:0' + i);
      return gp.apiSignin_({ pass: pass(gp, i % 2 ? 'Bishop.Example@Example.TEST' : 'bishop.example@example.test') }).k;
    });
    expect([odd, ...ks].every((k) => works(gp, k))).toBe(true);
    expect(leaderTokens(gp, 'bishop.example@example.test')).toHaveLength(9);
    gp.fakes.setNow('2026-12-01 10:10');
    gp.issueLeaderToken_({ Email: '  BISHOP.example@example.test ' });
    expect(works(gp, odd)).toBe(false);
    expect(ks.every((k) => works(gp, k))).toBe(true);
  });

  it('Sign out everywhere also ends a row whose Subject is spelled differently', () => {
    const gp = setup();
    const odd = gp.issueToken_('leader', ' Bishop.Example@Example.TEST', '2027-03-01 10:00');
    const k = issueAt(gp, '2026-12-01 10:01');
    gp.apiSignOutEverywhere_({ k });
    expect(works(gp, odd)).toBe(false);
    expect(works(gp, k)).toBe(false);
  });

  it("the leader page's Sign out everywhere box says every device", () => {
    const html = readFileSync(new URL('../pages/leader.html', import.meta.url), 'utf8');
    expect(html).toContain("window.confirm('Sign out everywhere? You will be signed out on every device, and we will email you a new leader link.')");
    expect(html).not.toContain('Your current link stops working');
  });

  it('My sign-ups links still keep one per address (only leader tokens changed)', () => {
    const gp = setup();
    const a = gp.issueToken_('me', 'brother.volunteer@example.test', '2027-01-01 23:59');
    const b = gp.issueToken_('me', 'brother.volunteer@example.test', '2027-01-01 23:59');
    expect(gp.readToken_(a, 'me')).toBeNull();
    expect(gp.readToken_(b, 'me')).not.toBeNull();
  });
});
