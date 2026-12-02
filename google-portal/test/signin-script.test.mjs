// 2.8 (decision 30): the sign-in project, a second Apps Script project that only asks Google who
// the visitor is and hands a signed pass to the leader page. It reads no sheet, Drive, Gmail or Forms.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHmac } from 'node:crypto';
import { buildSigninCode, buildSigninManifest, GP_DIR } from '../build.mjs';
import { loadSignin, loadPortal, SIGNIN_SECRET, SIGNIN_URL } from './harness.mjs';

const LEADER_PAGE = 'https://rb1.example.test/links/leader.html';
const PROPS = { SIGNIN_SECRET, LEADER_PAGE_URL: LEADER_PAGE, SIGNIN_URL };
const T0 = Date.UTC(2026, 11, 1, 17, 0, 0);
const NOTE_HTML = 'Google uses the first account you signed in to in this browser. Open the leader page in a private (incognito) window and sign in there with your leader account, or sign out of Google and sign in with your leader account first. Or use &quot;Email me a leader link&quot; instead.';

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');

/** The href of the first <a> whose text is label. */
function hrefOf(html, label) {
  const m = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].find((x) => x[2].replace(/<[^>]+>/g, '').trim() === label);
  return m ? m[1].replace(/&amp;/g, '&') : null;
}

describe('the sign-in project manifest', () => {
  const m = JSON.parse(buildSigninManifest());

  it('asks Google for the email address only', () => {
    expect(m.oauthScopes).toEqual(['https://www.googleapis.com/auth/userinfo.email']);
  });

  it('runs as the visitor, for anyone with a Google account (ANYONE, not ANYONE_ANONYMOUS)', () => {
    expect(m.webapp).toEqual({ executeAs: 'USER_ACCESSING', access: 'ANYONE' });
    expect(m.runtimeVersion).toBe('V8');
    expect(m.dependencies).toBeUndefined(); // no advanced services
  });
});

describe('the sign-in project source', () => {
  const dir = join(GP_DIR, 'signin-script');
  const sources = readdirSync(dir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n');

  it('uses no sheet, Drive, mail, Forms, fetch, cache, lock or trigger service and writes no property', () => {
    for (const bad of ['SpreadsheetApp', 'DriveApp', 'Drive.', 'GmailApp', 'MailApp', 'FormApp', 'DocumentApp', 'UrlFetchApp', 'CacheService', 'LockService', 'ScriptApp', 'CalendarApp', 'ContentService']) {
      expect(sources).not.toContain(bad);
    }
    expect(sources).not.toMatch(/setProperty|setProperties|deleteProperty|deleteAllProperties|getUserProperties|getDocumentProperties/);
    expect(sources).not.toMatch(/Logger\.|console\./); // nothing is logged, so the pass never is
  });

  it('runs in a context that has only Session, read-only Script Properties, Utilities and HtmlService', () => {
    const gp = loadSignin({ props: PROPS });
    expect(() => gp.doGet({ parameter: {} })).not.toThrow();
    expect(gp.doGet({}).html).toContain('Open my leader page');
  });

  it('has exactly one public function, doGet (anything else not ending in _ could be called by a visitor)', () => {
    const gp = loadSignin({ props: PROPS });
    const notOurs = new Set(['Session', 'PropertiesService', 'Utilities', 'HtmlService', '__gpNowMs', 'Date', 'setNow', 'props']);
    const names = Object.getOwnPropertyNames(gp).filter((n) => typeof gp[n] === 'function' && !notOurs.has(n) && !n.endsWith('_'));
    expect(names).toEqual(['doGet']);
  });

  it('dist/signin is generated from it', () => {
    const lf = (s) => s.replace(/\r\n/g, '\n');
    expect(lf(readFileSync(join(GP_DIR, 'dist', 'signin', 'Code.gs'), 'utf8'))).toBe(buildSigninCode());
    expect(lf(readFileSync(join(GP_DIR, 'dist', 'signin', 'appsscript.json'), 'utf8'))).toBe(buildSigninManifest());
    expect(buildSigninCode().split('\n')[0]).toMatch(/GENERATED FILE/);
  });

  it('carries the same independence notice as the portal pages', () => {
    const main = loadPortal();
    const gp = loadSignin({ props: PROPS });
    expect(gp.SIGNIN_FOOTER).toBe(main.PAGE_FOOTER);
    expect(gp.doGet({}).html).toContain(main.PAGE_FOOTER);
  });

  it('2.12.1: has no account chooser (Google runs the web app as the first signed-in account and ignores it)', () => {
    const gp = loadSignin({ props: PROPS });
    expect(gp.chooserUrl_).toBeUndefined();
    expect(gp.isSigninUrl_).toBeUndefined();
    expect(gp.ACCOUNT_CHOOSER).toBeUndefined();
    expect(buildSigninCode()).not.toContain('AccountChooser');
    expect(buildSigninCode()).not.toContain('SIGNIN_URL');
  });

  it('2.12.1: the Wrong account? note is word for word the main script\'s (TEXT.wrongAccount), as the leader page shows it', () => {
    const main = loadPortal();
    const gp = loadSignin({ props: PROPS });
    expect(main.TEXT.wrongAccountHeading).toBe('Wrong account?');
    expect(main.TEXT.wrongAccount).toBe('Google uses the first account you signed in to in this browser. Open the leader page in a private (incognito) window and sign in there with your leader account, or sign out of Google and sign in with your leader account first. Or use "Email me a leader link" instead.');
    expect(gp.WRONG_ACCOUNT_HEADING).toBe(main.TEXT.wrongAccountHeading);
    expect(gp.WRONG_ACCOUNT).toBe(main.TEXT.wrongAccount);
  });
});

describe('the pass', () => {
  it('is web-safe base64 of email|exp|nonce, a dot, and the web-safe base64 HMAC-SHA256 of that with the secret', () => {
    const gp = loadSignin({ props: PROPS });
    const pass = gp.makePass_('bishop.example@example.test', SIGNIN_SECRET, T0, 'NONCEnonce0123456789AB');
    const [payload, sig] = pass.split('.');
    expect(pass.split('.')).toHaveLength(2);
    expect(payload).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(sig).toBe(b64url(createHmac('sha256', SIGNIN_SECRET).update(payload).digest()));
    expect(fromB64url(payload)).toBe('bishop.example@example.test|' + (T0 / 1000 + 300) + '|NONCEnonce0123456789AB');
  });

  it('a fresh nonce each time: at least 16 random bytes, web-safe', () => {
    const gp = loadSignin({ props: PROPS });
    const a = gp.newNonce_();
    const b = gp.newNonce_();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{22,}$/);
    expect(Buffer.from(a.replace(/-/g, '+').replace(/_/g, '/'), 'base64').length).toBeGreaterThanOrEqual(16);
  });
});

describe('the sign-in page', () => {
  it('signed in: the email, Open my leader page (top window) with the pass after #, then the Wrong account? note', () => {
    const gp = loadSignin({ props: PROPS });
    const out = gp.doGet({ parameter: {} });
    expect(out.title).toBe('Leader sign-in · Service Portal');
    expect(out.metas).toContainEqual(['viewport', 'width=device-width, initial-scale=1']);
    const html = out.html;
    expect(html).toContain('Signed in as <strong>bishop.example@example.test</strong>.');
    expect(html).toContain('<base target="_top">');
    const open = hrefOf(html, 'Open my leader page');
    expect(open.startsWith(LEADER_PAGE + '#pass=')).toBe(true);
    expect(open).not.toContain('?'); // never a query string
    expect(html).toMatch(/<a [^>]*target="_top"[^>]*>Open my leader page<\/a>/);
    // 2.12.1: no promise Google won't keep.
    expect(html).not.toContain('Use a different account');
    expect(html).not.toContain('Not you?');
    expect(html).not.toContain('AccountChooser');
    const order = ['Signed in as', 'Open my leader page', 'The button works for 5 minutes.', 'Wrong account?', NOTE_HTML].map((t) => html.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // The pass in the link verifies with the main script's check.
    const main = loadPortal();
    const v = main.verifyPass_(decodeURIComponent(open.split('#pass=')[1]), SIGNIN_SECRET, T0);
    expect(v.ok).toBe(true);
    expect(v.email).toBe('bishop.example@example.test');
  });

  it('a leader page address with its own # part keeps only one #pass', () => {
    const gp = loadSignin({ props: { ...PROPS, LEADER_PAGE_URL: 'https://script.google.com/macros/s/EXAMPLE/exec?page=leader#k=old' } });
    const open = hrefOf(gp.doGet({}).html, 'Open my leader page');
    expect(open.startsWith('https://script.google.com/macros/s/EXAMPLE/exec?page=leader#pass=')).toBe(true);
    expect(open).not.toContain('k=old');
  });

  it('blank email: says so, shows the Wrong account? note, points to the emailed link; no pass', () => {
    const gp = loadSignin({ email: '', props: PROPS });
    const html = gp.doGet({}).html;
    expect(html).toContain("Google didn't tell us which account you're signed in with.");
    expect(html).not.toContain('Use a different account');
    expect(html).toContain('Wrong account?');
    expect(html).toContain(NOTE_HTML);
    expect(html).toContain('Email me a leader link');
    expect(hrefOf(html, 'Open the leader page')).toBe(LEADER_PAGE);
    expect(html).not.toContain('#pass=');
    expect(html).not.toContain('Open my leader page');
  });

  it('no secret (or a short one, or no leader page address): not set up yet, use the emailed link; no pass', () => {
    for (const props of [{ LEADER_PAGE_URL: LEADER_PAGE, SIGNIN_URL }, { ...PROPS, SIGNIN_SECRET: 'short' }, { ...PROPS, LEADER_PAGE_URL: '' }, { ...PROPS, LEADER_PAGE_URL: 'javascript:alert(1)' }, { ...PROPS, LEADER_PAGE_URL: 'http://rb1.example.test/leader.html' }]) {
      const html = loadSignin({ props }).doGet({}).html;
      expect(html).toContain("Google sign-in isn't set up yet; use your emailed leader link.");
      expect(html).not.toContain('#pass=');
      expect(html).not.toContain('Open my leader page');
      expect(html).not.toContain('javascript:');
    }
  });

  it('a SIGNIN_URL property left from 2.12 changes nothing', () => {
    const without = loadSignin({ props: { SIGNIN_SECRET, LEADER_PAGE_URL: LEADER_PAGE } }).doGet({}).html;
    const withIt = loadSignin({ props: PROPS }).doGet({}).html;
    expect(withIt.replace(/#pass=[^"]*/, '')).toBe(without.replace(/#pass=[^"]*/, ''));
    expect(hrefOf(without, 'Open my leader page')).toMatch(/#pass=/);
  });

  it('escapes every value it shows', () => {
    const gp = loadSignin({ email: 'x"><script>alert(1)</script>@example.test', props: PROPS });
    const html = gp.doGet({}).html;
    expect(html).not.toContain('<script>alert(1)');
    expect(html).toContain('x&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;@example.test');
  });

  it('has no app data, theme or ward data on it, and nothing from the request', () => {
    const gp = loadSignin({ props: PROPS });
    const html = gp.doGet({ parameter: { pass: 'x', k: 'y' }, queryString: 'pass=x' }).html;
    expect(html).not.toMatch(/Riverbend|pass=x|k=y/);
  });
});
