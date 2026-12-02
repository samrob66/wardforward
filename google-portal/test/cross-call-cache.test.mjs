// 2.10 (decision 34, spec section 4.2): Settings, Leaders, Categories and token look-ups cached
// across calls. The script's own writes forget them at once (a revoked link fails on the very next
// call), a hand edit through the onChange trigger or within the 2-minute expiry, and nothing secret
// is ever put in the cache.
import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { loadPortal, seedPost, setSetting, handEdited, SIGNIN_SECRET, SIGNIN_URL } from './harness.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));
const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const linkFor = (gp, email) => gp.issueToken_('leader', email, '2027-01-01 00:00');
const RELINK = 'This leader link has expired or is no longer valid. Ask for a new one.';

function setup() {
  const gp = loadPortal({ seed: true });
  seedPost(gp, {}, [{ 'Slot id': 'm1', Date: '2026-12-03', Needed: 3 }]);
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
  gp.gpBegin_();
  return gp;
}

/** Counts getValues on the named tabs (Service Sheet tabs, and Tokens on the System Sheet). */
function spyReads(gp, names) {
  const seen = {};
  for (const name of names) {
    const sh = (name === 'Tokens' ? sys(gp) : gp.fakes.spreadsheet).getSheetByName(name);
    seen[name] = 0;
    const getRange = sh.getRange.bind(sh);
    sh.getRange = (...a) => {
      const range = getRange(...a);
      const gv = range.getValues.bind(range);
      range.getValues = () => {
        seen[name]++;
        return gv();
      };
      return range;
    };
  }
  return seen;
}

/** A new execution of a page call. */
const call = (gp, fn) => {
  gp.gpBegin_();
  return plain(fn());
};

describe('cache hit', () => {
  it('a second leader call in a new execution reads no Leaders, Categories, Settings or Tokens rows', () => {
    const gp = setup();
    const k = linkFor(gp, 'bishop.example@example.test');
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    const seen = spyReads(gp, ['Leaders', 'Categories', 'Settings', 'Tokens']);
    const again = call(gp, () => gp.apiWhoami_({ k }));
    expect(again.ok).toBe(true);
    expect(again.leader.name).toBe('Bishop Example');
    expect(seen).toEqual({ Leaders: 0, Categories: 0, Settings: 0, Tokens: 0 });
  });
});

describe('invalidation', () => {
  it('own write: a Categories change by the script is seen by the next call', () => {
    const gp = setup();
    const k = linkFor(gp, 'sister.example@example.test');
    const names = (r) => r.categories.map((c) => c.name);
    expect(names(call(gp, () => gp.apiWhoami_({ k })))).toContain('Meals');
    gp.gpBegin_();
    const t = gp.serviceTab_('Categories');
    t.update(t.find('Id', 'meals'), { Name: 'Dinners' });
    const after = names(call(gp, () => gp.apiWhoami_({ k })));
    expect(after).toContain('Dinners');
    expect(after).not.toContain('Meals');
  });

  it('own write: Set up (any menu item) reads everything fresh', () => {
    const gp = setup();
    const k = linkFor(gp, 'sister.example@example.test');
    call(gp, () => gp.apiWhoami_({ k }));
    // A hand edit with no trigger installed yet...
    const sh = gp.fakes.spreadsheet.getSheetByName('Categories');
    const head = sh.raw()[0];
    const r = sh.raw().findIndex((row) => row[head.indexOf('Id')] === 'meals') + 1;
    sh.getRange(r, head.indexOf('Name') + 1).setValue('Suppers');
    expect(call(gp, () => gp.apiWhoami_({ k })).categories.map((c) => c.name)).toContain('Meals');
    // ...then the owner runs a menu item: fresh from then on.
    gp.gpMenuCheckHealth();
    expect(call(gp, () => gp.apiWhoami_({ k })).categories.map((c) => c.name)).toContain('Suppers');
  });

  it('hand edit via onChange: a leader removed by hand loses access on the next call', () => {
    const gp = setup();
    const k = linkFor(gp, 'sister.example@example.test');
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    const sh = gp.fakes.spreadsheet.getSheetByName('Leaders');
    const head = sh.raw()[0];
    const r = sh.raw().findIndex((row) => row[head.indexOf('Email')] === 'sister.example@example.test') + 1;
    sh.deleteRow(r);
    // Cached: still in until the trigger runs or the entry expires.
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    gp.gpOnSheetChange({ source: gp.fakes.spreadsheet });
    expect(call(gp, () => gp.apiWhoami_({ k }))).toEqual({ ok: false, error: RELINK, relink: true });
  });

  it('hand edit by expiry: without the trigger, within 2 minutes', () => {
    const gp = setup();
    const k = linkFor(gp, 'sister.example@example.test');
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    const sh = gp.fakes.spreadsheet.getSheetByName('Leaders');
    const head = sh.raw()[0];
    const r = sh.raw().findIndex((row) => row[head.indexOf('Email')] === 'sister.example@example.test') + 1;
    sh.deleteRow(r);
    const settings = gp.fakes.spreadsheet.getSheetByName('Settings');
    const keys = settings.raw().map((row) => row[0]);
    settings.getRange(keys.indexOf('contact_email') + 1, 2).setValue('new.contact@example.test');
    gp.fakes.state.nowMs += 60 * 1000;
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    expect(call(gp, () => gp.settings_()).contact_email).toBe('help@riverbend.example');
    gp.fakes.state.nowMs += 61 * 1000;
    expect(call(gp, () => gp.apiWhoami_({ k })).relink).toBe(true);
    expect(call(gp, () => gp.settings_()).contact_email).toBe('new.contact@example.test');
  });

  it('a hand edit to the System Sheet (a token row deleted) through onChange, also by trigger id alone', () => {
    const gp = setup();
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpMenuInstallTriggers();
    const k = linkFor(gp, 'sister.example@example.test');
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    const tok = sys(gp).getSheetByName('Tokens');
    tok.deleteRow(tok.getLastRow());
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true); // cached
    // A visitor's made-up event changes nothing.
    gp.gpOnSheetChange({ triggerUid: 'guess' });
    gp.gpOnSheetChange({ source: {} });
    expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    const trig = gp.fakes.triggers.find((t) => t.handler === 'gpOnSheetChange' && t.detail.sheetId === gp.fakes.props.get('SYSTEM_ID'));
    gp.gpOnSheetChange({ triggerUid: trig.getUniqueId(), changeType: 'REMOVE_ROW' });
    expect(call(gp, () => gp.apiWhoami_({ k })).relink).toBe(true);
  });
});

describe('two writes to one tab under one lock', () => {
  it('the run reads its own second write (no cached copy is used while the tab is written)', () => {
    const gp = setup();
    gp.gpBegin_();
    const names = gp.withLock_(() => {
      const t = gp.serviceTab_('Categories');
      t.update(t.find('Id', 'meals'), { Name: 'First' });
      const a = gp.categoryById_('meals').Name;
      t.update(gp.serviceTab_('Categories').find('Id', 'meals'), { Name: 'Second' });
      const b = gp.categoryById_('meals').Name;
      const tok = gp.issueToken_('leader', 'sister.example@example.test', '2027-01-01 00:00');
      const first = !!gp.readToken_(tok, 'leader');
      gp.revokeLeaderToken_(tok);
      return [a, b, first, !!gp.readToken_(tok, 'leader')];
    });
    expect(names).toEqual(['First', 'Second', true, false]);
    gp.gpBegin_();
    expect(gp.categoryById_('meals').Name).toBe('Second');
  });
});

describe('revoked link fails at once', () => {
  it('Sign out everywhere, with a warm cache', () => {
    const gp = setup();
    const k = linkFor(gp, 'sister.example@example.test');
    call(gp, () => gp.apiWhoami_({ k }));
    call(gp, () => gp.apiWhoami_({ k }));
    expect(call(gp, () => gp.apiSignOutEverywhere_({ k })).ok).toBe(true);
    expect(call(gp, () => gp.apiWhoami_({ k }))).toEqual({ ok: false, error: RELINK, relink: true });
  });

  it('Sign out on this device, with a warm cache', () => {
    const gp = setup();
    const k1 = linkFor(gp, 'sister.example@example.test');
    const k2 = linkFor(gp, 'sister.example@example.test');
    call(gp, () => gp.apiWhoami_({ k: k2 }));
    call(gp, () => gp.apiWhoami_({ k: k2 }));
    expect(call(gp, () => gp.apiSignOutDevice_({ k: k2 })).ok).toBe(true);
    expect(call(gp, () => gp.apiWhoami_({ k: k2 })).relink).toBe(true);
    expect(call(gp, () => gp.apiWhoami_({ k: k1 })).ok).toBe(true);
  });

  it('an 11th device ends the least recently used, with a warm cache (2.12.1: cap 10)', () => {
    const gp = setup();
    const ks = [];
    for (let i = 0; i < 10; i++) {
      ks.push(gp.issueLeaderToken_({ Email: 'sister.example@example.test' }));
      gp.fakes.state.nowMs += 60 * 1000;
    }
    for (const k of ks) expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
    gp.gpBegin_();
    const k11 = gp.issueLeaderToken_({ Email: 'sister.example@example.test' });
    expect(call(gp, () => gp.apiWhoami_({ k: ks[0] })).relink).toBe(true);
    for (const k of ks.slice(1).concat([k11])) expect(call(gp, () => gp.apiWhoami_({ k })).ok).toBe(true);
  });

  it('an entry another run filled while the lock was held is never read after the lock is let go', () => {
    const gp = setup();
    const k = linkFor(gp, 'sister.example@example.test');
    call(gp, () => gp.apiWhoami_({ k }));
    gp.gpBegin_();
    const hash = gp.sha256Hex_(k);
    gp.withLock_(() => {
      gp.revokeLeaderToken_(k);
      // Another run, reading before this run's writes were flushed, puts the old row back under
      // the stamps it sees now.
      const g = gp.cacheGens_();
      gp.cache_().put('gp_tok_' + hash + '_' + g.system + '_' + g.Tokens, JSON.stringify({ kind: 'leader', subject: 'sister.example@example.test', expires: '2027-01-01 00:00' }), 120);
    });
    expect(call(gp, () => gp.apiWhoami_({ k })).relink).toBe(true);
  });
});

describe('nothing secret in the cache', () => {
  let seq = 0;
  const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function makePass(gp, email) {
    const nowS = Math.floor(gp.fakes.nowMs() / 1000);
    const nonce = 'cachenonce' + String(++seq).padStart(4, '0') + 'ABCDEFGHIJKLMNOPQRSTUVW';
    const payload = b64url(Buffer.from(`${email}|${nowS + 300}|${nonce}`, 'utf8'));
    const sig = b64url(createHmac('sha256', SIGNIN_SECRET).update(payload).digest());
    return { pass: payload + '.' + sig, nonce };
  }

  it('after sign-in, sign-up, confirm and decide: no raw token, pass, nonce, secret or salt', () => {
    const gp = loadPortal({ seed: true });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.fakes.props.set('SIGNIN_SECRET', SIGNIN_SECRET);
    setSetting(gp, 'signin_url', SIGNIN_URL);
    seedPost(gp, {}, [{ 'Slot id': 'm1', Date: '2026-12-03', Needed: 3 }]);
    gp.fakes.mail.sent.length = 0;
    const p = makePass(gp, 'bishop.example@example.test');
    gp.gpBegin_();
    const signed = plain(gp.dispatch_('signin', { pass: p.pass }));
    expect(signed.ok).toBe(true);
    gp.gpBegin_();
    expect(plain(gp.dispatch_('whoami', { k: signed.k })).ok).toBe(true);
    gp.gpBegin_();
    expect(plain(gp.dispatch_('signup', { publicId: 'pubmeals01', slotId: 'm1', name: 'Brother New', email: 'brother.new@example.test' })).ok).toBe(true);
    const confirmT = /#t=([0-9a-f]{64})/.exec(gp.fakes.mail.sent.find((m) => m.to === 'brother.new@example.test').body)[1];
    gp.gpBegin_();
    expect(plain(gp.dispatch_('tokenInfo', { t: confirmT })).ok).toBe(true);
    gp.gpBegin_();
    expect(plain(gp.dispatch_('confirm', { t: confirmT })).ok).toBe(true);
    gp.gpBegin_();
    const vid = gp.volunteerId_('brother.new@example.test');
    gp.gpBegin_();
    expect(plain(gp.dispatch_('decideVolunteer', { k: signed.k, vid, decision: 'approve' })).ok).toBe(true);
    gp.drainOutbox_();
    const raws = new Set([signed.k, confirmT]);
    for (const m of gp.fakes.mail.sent) for (const x of String(m.body).matchAll(/#[tk]=([0-9a-f]{64})/g)) raws.add(x[1]);
    expect(raws.size).toBeGreaterThan(3);
    const secrets = [...raws, p.pass, p.nonce, SIGNIN_SECRET, gp.fakes.props.get('PREAPPROVE_SALT')];
    expect(gp.fakes.cache.size).toBeGreaterThan(5);
    for (const [key, e] of gp.fakes.cache) {
      for (const s of secrets) {
        expect(key).not.toContain(s);
        expect(e.v).not.toContain(s);
      }
    }
    // Token entries are keyed by the hash the Tokens tab stores.
    const hashes = new Set(sys(gp).rowsOf('Tokens').map((r) => r.Hash));
    const tokKeys = [...gp.fakes.cache.keys()].filter((key) => key.startsWith('gp_tok_'));
    expect(tokKeys.length).toBeGreaterThan(0);
    for (const key of tokKeys) expect(/^gp_tok_([0-9a-f]{64})_/.test(key)).toBe(true);
    expect(tokKeys.some((key) => hashes.has(key.slice(7, 71)))).toBe(true);
  });
});

describe('too big falls back', () => {
  it('a Categories tab whose JSON is over 90,000 characters is never put; it is read every call', () => {
    const gp = setup();
    const t = gp.serviceTab_('Categories');
    const rows = t.rows();
    for (let i = 0; i < 4; i++) t.update(rows[i], { Coordinators: 'x'.repeat(30000) });
    gp.gpBegin_();
    expect(gp.categories_().length).toBe(rows.length);
    expect([...gp.fakes.cache.keys()].some((k) => k.startsWith('gp_rows_Categories_'))).toBe(false);
    const seen = spyReads(gp, ['Categories']);
    gp.gpBegin_();
    gp.categories_();
    gp.categories_(); // once per execution
    expect(seen.Categories).toBeGreaterThan(0);
    const once = seen.Categories;
    gp.gpBegin_();
    gp.categories_();
    expect(seen.Categories).toBeGreaterThan(once);
  });
});

describe('triggers', () => {
  it('Install triggers makes the two change triggers; Check health counts them', () => {
    const gp = setup();
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpMenuInstallTriggers();
    const ch = gp.fakes.triggers.filter((t) => t.handler === 'gpOnSheetChange');
    expect(ch.map((t) => t.kind)).toEqual(['ON_CHANGE', 'ON_CHANGE']);
    let line = gp.healthLines_({ job: false }).find((l) => /^(OK|PROBLEM) Triggers:/.test(l));
    expect(line).toMatch(/^OK Triggers: .*gpOnSheetChange 2 of 2/);
    gp.fakes.triggers.splice(gp.fakes.triggers.indexOf(ch[1]), 1);
    line = gp.healthLines_({ job: false }).find((l) => /^(OK|PROBLEM) Triggers:/.test(l));
    expect(line).toMatch(/^PROBLEM Triggers: .*gpOnSheetChange 1 of 2.*Run Install triggers/);
  });
});

describe('harness hand edits', () => {
  it('handEdited forgets the Service Sheet', () => {
    const gp = setup();
    expect(gp.settings_().ward_name).toBe('Riverbend 1st Ward (example)');
    setSetting(gp, 'ward_name', 'Riverbend 2nd Ward (example)');
    expect(gp.settings_().ward_name).toBe('Riverbend 2nd Ward (example)');
    handEdited(gp);
  });
});
