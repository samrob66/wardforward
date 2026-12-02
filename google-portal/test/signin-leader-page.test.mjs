// 2.8 (decision 30): the leader page takes a Google sign-in pass from after #, removes it from the
// address bar at once, POSTs it (signin), and carries on as if opened from an emailed link. The
// no-link screen gets a Sign in with Google button when Settings signin_url is set.
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPage, GP_DIR } from '../build.mjs';
import { loadPortal, setSetting, SIGNIN_SECRET, SIGNIN_URL } from './harness.mjs';

class FakeNode {
  constructor(tag, text) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.className = '';
    this.listeners = {};
    this.value = '';
    this.disabled = false;
    this.text = text === undefined ? '' : text;
  }
  appendChild(c) {
    this.children.push(c);
    return c;
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k === 'id') this.id = String(v);
  }
  getAttribute(k) {
    return k in this.attrs ? this.attrs[k] : null;
  }
  addEventListener(type, fn) {
    (this.listeners[type] = this.listeners[type] || []).push(fn);
  }
  querySelector() {
    return null;
  }
  focus() {}
  set innerHTML(v) {
    if (v === '') this.children = [];
  }
  set textContent(v) {
    this.children = [];
    this.text = String(v);
  }
  get textContent() {
    return this.text + this.children.map((c) => c.textContent).join('');
  }
  all() {
    return this.children.flatMap((c) => [c, ...c.all()]);
  }
}

const settle = async () => {
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
};

const WHOAMI = {
  ok: true,
  leader: { name: 'Bishop Example', calling: 'Bishop', organization: 'Bishopric' },
  access: { isBishopric: true, isCouncil: true, canApprove: true, createOrgs: ['Bishopric'], baseCreateOrgs: ['Bishopric'], editOrgs: ['Bishopric'], catOrgs: {}, coordinates: [] },
  organizations: ['Bishopric'],
  categories: [],
  defaults: { cutoffHours: 24 },
};
const CHOOSER = 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent(SIGNIN_URL);
const PASS = 'cGF5bG9hZA.c2lnbmF0dXJl';
const NOTE = 'Google uses the first account you signed in to in this browser. Open the leader page in a private (incognito) window and sign in there with your leader account, or sign out of Google and sign in with your leader account first. Or use "Email me a leader link" instead.';

/**
 * Opens leader.html on a fake DOM. answers: {action: answer | (data) => answer | 'reject'}.
 * opts: {hash, fallback, call}. events records address-bar changes and calls in order.
 */
async function open(answers, opts = {}) {
  const main = new FakeNode('div');
  const nodes = { 'gp-main': main, 'gp-footer': new FakeNode('footer'), 'gp-head': new FakeNode('header') };
  const events = [];
  const location = { hash: opts.hash ?? '', pathname: '/links/leader.html', search: '' };
  const window = {
    location,
    history: {
      replaceState(state, title, url) {
        events.push(['address', url]);
        const i = url.indexOf('#');
        location.hash = i < 0 ? '' : url.slice(i);
      },
    },
    confirm: () => true,
    scrollTo: () => {},
    addEventListener: () => {},
  };
  const document = {
    createElement: (tag) => new FakeNode(tag),
    createTextNode: (t) => new FakeNode('#text', t),
    getElementById: (id) => nodes[id] || null,
    addEventListener: () => {},
    visibilityState: 'visible',
    activeElement: null,
  };
  const google = {
    script: {
      url: { getLocation: (cb) => cb({ hash: (opts.hash ?? '').replace(/^#/, '') }) },
      history: {
        replace(state, params, hash) {
          events.push(['fallback-address', JSON.parse(JSON.stringify(params)), hash]);
        },
      },
    },
  };
  const ctx = vm.createContext({ document, window, google, console, setTimeout, Promise });
  const scripts = [...buildPage('leader').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) =>
    m[1]
      .replace(/\{\{FALLBACK\}\}/g, opts.fallback ? 'true' : 'false')
      .replace(/\{\{WEB_APP_URL\}\}/g, '"https://script.example.test/exec"')
      .replace(/\{\{[A-Z_]+\}\}/g, '"x"')
  );
  vm.runInContext(scripts[0], ctx);
  ctx.GP.call = (action, data) => {
    events.push(['call', action, JSON.parse(JSON.stringify(data || {}))]);
    if (opts.call) return Promise.resolve(opts.call(action, data));
    const a = answers[action];
    if (a === 'reject') return Promise.reject(new Error('offline'));
    return Promise.resolve(typeof a === 'function' ? a(data) : a || { ok: true });
  };
  vm.runInContext(scripts[1], ctx);
  await settle();
  const all = () => main.all();
  return {
    main,
    events,
    location,
    calls: () => events.filter((e) => e[0] === 'call').map((e) => [e[1], e[2]]),
    link: (label) => all().find((n) => n.tagName === 'a' && n.textContent === label) || null,
    text: () => main.textContent,
    all,
  };
}

describe('leader page: a Google sign-in pass after #', () => {
  it('removes the pass from the address bar before anything else, POSTs it, then carries on with the leader link', async () => {
    const page = await open({ signin: { ok: true, k: 'f'.repeat(64) }, whoami: WHOAMI, listPosts: { ok: true, posts: [] } }, { hash: '#pass=' + PASS });
    expect(page.events[0]).toEqual(['address', '/links/leader.html']);
    expect(page.events[1]).toEqual(['call', 'signin', { pass: PASS }]); // no k, nothing else
    expect(page.events[2]).toEqual(['address', '#k=' + 'f'.repeat(64)]); // as if opened from an emailed link
    expect(page.calls()[1]).toEqual(['boot', { k: 'f'.repeat(64) }]); // 2.10: then whoami for an older script
    expect(page.location.hash).toBe('#k=' + 'f'.repeat(64));
    expect(page.text()).toContain('Opportunities');
    expect(JSON.stringify(page.events.slice(2))).not.toContain(PASS);
  });

  it('not on the leader list: names the address, then the Wrong account? note, Sign in with Google and the email form; never asks whoami', async () => {
    const error = "Google signed you in as nobody@example.test, which isn't on the ward leader list.";
    const page = await open({ signin: { ok: false, error, wrongAccount: true, signinUrl: SIGNIN_URL, chooserUrl: CHOOSER } }, { hash: '#pass=' + PASS });
    const text = page.text();
    expect(text.startsWith(error)).toBe(true);
    const order = [error, 'Wrong account?', NOTE, 'Email me a leader link'].map((t) => text.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const button = page.link('Sign in with Google');
    expect(button.attrs.href).toBe(SIGNIN_URL);
    const els = page.all();
    const noteAt = els.findIndex((n) => n.textContent === NOTE);
    expect(noteAt).toBeGreaterThanOrEqual(0);
    expect(noteAt).toBeLessThan(els.indexOf(button));
    expect(els.indexOf(button)).toBeLessThan(els.findIndex((n) => n.tagName === 'form'));
    // The chooser address the script still sends is never shown (Google ignores it for web apps).
    expect(page.link('Use a different account')).toBe(null);
    expect(JSON.stringify(els.map((n) => n.attrs))).not.toContain('AccountChooser');
    expect(page.calls().map((c) => c[0])).toEqual(['signin']);
    expect(page.location.hash).toBe('');
  });

  it('any other refused pass: its message, Sign in with Google and the email form, no Wrong account? note', async () => {
    const page = await open({ signin: { ok: false, error: 'This sign-in was already used. Please sign in with Google again.', signinUrl: SIGNIN_URL, chooserUrl: CHOOSER } }, { hash: '#pass=' + PASS });
    expect(page.text()).toContain('This sign-in was already used.');
    expect(page.text()).not.toContain('Wrong account?');
    expect(page.link('Sign in with Google').attrs.href).toBe(SIGNIN_URL);
    expect(page.link('Use a different account')).toBe(null);
  });

  it('a refusal without links (signin_url not set) shows only the message and the email form', async () => {
    const page = await open({ signin: { ok: false, error: "Google sign-in isn't set up yet; use your emailed leader link." } }, { hash: '#pass=' + PASS });
    expect(page.text()).toContain("Google sign-in isn't set up yet");
    expect(page.link('Use a different account')).toBe(null);
    expect(page.link('Sign in with Google')).toBe(null);
    expect(page.text()).toContain('Email me a leader link');
  });

  it("can't reach the script: the retry link carries no pass", async () => {
    const page = await open({ signin: 'reject' }, { hash: '#pass=' + PASS });
    expect(page.text()).toContain("Can't load right now");
    expect(page.text()).not.toContain(PASS);
    expect(JSON.stringify(page.all().map((n) => n.attrs))).not.toContain(PASS);
  });

  it('the fallback page (served by the script) changes the address with google.script.history, keeping ?page=leader', async () => {
    const page = await open({ signin: { ok: true, k: 'e'.repeat(64) }, whoami: WHOAMI, listPosts: { ok: true, posts: [] } }, { hash: '#pass=' + PASS, fallback: true });
    const moves = page.events.filter((e) => e[0] === 'fallback-address');
    expect(moves).toEqual([
      ['fallback-address', { page: 'leader' }, ''],
      ['fallback-address', { page: 'leader' }, 'k=' + 'e'.repeat(64)],
    ]);
    expect(page.events.findIndex((e) => e[0] === 'fallback-address')).toBeLessThan(page.events.findIndex((e) => e[1] === 'signin'));
  });

  it('end to end with the real script: the pass from the sign-in page opens the leader page, once', async () => {
    const gp = loadPortal({ seed: true });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.fakes.props.set('SIGNIN_SECRET', SIGNIN_SECRET);
    setSetting(gp, 'signin_url', SIGNIN_URL);
    const { loadSignin } = await import('./harness.mjs');
    const signinPage = loadSignin({ props: { SIGNIN_SECRET, LEADER_PAGE_URL: 'https://rb1.example.test/links/leader.html', SIGNIN_URL }, nowMs: gp.fakes.nowMs() });
    const href = /href="([^"]*#pass=[^"]*)"/.exec(signinPage.doGet({}).html)[1];
    const hash = href.slice(href.indexOf('#'));
    const real = (action, data) => JSON.parse(JSON.stringify(gp.dispatch_(action, JSON.parse(JSON.stringify(data)))));
    const page = await open({}, { hash, call: real });
    expect(page.text()).toContain('Opportunities');
    const again = await open({}, { hash, call: real });
    expect(again.text()).toContain('This sign-in was already used. Please sign in with Google again.');
    expect(again.link('Sign in with Google').attrs.href).toBe(SIGNIN_URL);
  });
});

describe('leader page: the no-link screen', () => {
  it('with signin_url: a primary Sign in with Google button above the email form', async () => {
    const page = await open({ signinInfo: { ok: true, signinUrl: SIGNIN_URL, chooserUrl: CHOOSER } });
    expect(page.calls()).toEqual([['signinInfo', {}]]);
    const button = page.link('Sign in with Google');
    expect(button.attrs.href).toBe(SIGNIN_URL);
    expect(button.attrs.target).toBe('_top');
    expect(button.className).toMatch(/gp-btn/);
    const order = page.all().filter((n) => n === button || n.tagName === 'form');
    expect(order[0]).toBe(button); // the button comes before the form
    expect(page.text()).toContain('Email me a leader link');
  });

  it('without signin_url (or when the script cannot be reached): no button, the emailed-link screen as before', async () => {
    for (const info of [{ ok: true, signinUrl: '', chooserUrl: '' }, 'reject']) {
      const page = await open({ signinInfo: info });
      expect(page.link('Sign in with Google')).toBe(null);
      expect(page.text()).toContain('Leaders open this page with a personal link sent by email. Type your email and we will send you one.');
      expect(page.text()).toContain('Email me a leader link');
    }
  });

  it('a dead emailed link: the server text, then the button and the email box', async () => {
    const relink = { ok: false, error: 'This leader link no longer works. Sign in again to keep going.', relink: true, signinUrl: SIGNIN_URL, chooserUrl: CHOOSER };
    const page = await open({ whoami: relink, boot: relink }, { hash: '#k=' + 'a'.repeat(64) });
    expect(page.text().startsWith('This leader link no longer works. Sign in again to keep going.')).toBe(true);
    expect(page.link('Sign in with Google').attrs.href).toBe(SIGNIN_URL);
    expect(page.text()).toContain('Email me a leader link');
    expect(page.link('Use a different account')).toBe(null);
  });

  it('the old "Ask for a new one" wording is gone from the built script', () => {
    const code = readFileSync(new URL('../dist/Code.gs', import.meta.url), 'utf8');
    expect(code).not.toContain('Ask for a new one');
    expect(code).toContain('This leader link no longer works. Sign in again to keep going.');
  });
});

describe('GP.call sends the pass only in a POST body', () => {
  it('signin goes by POST to the bare web app address', async () => {
    const fetches = [];
    const ctx = vm.createContext({
      window: { location: { hash: '' } },
      document: {},
      console,
      Promise,
      fetch: (url, o) => (fetches.push([url, o]), Promise.resolve({ ok: true, json: () => ({ ok: true }) })),
    });
    vm.runInContext(readFileSync(join(GP_DIR, 'pages', 'gp.js'), 'utf8'), ctx);
    ctx.GP.init({ page: 'leader', webAppUrl: 'https://script.example.test/exec' });
    await ctx.GP.call('signin', { pass: PASS });
    expect(fetches).toHaveLength(1);
    expect(fetches[0][0]).toBe('https://script.example.test/exec');
    expect(fetches[0][1].method).toBe('POST');
    expect(JSON.parse(fetches[0][1].body)).toEqual({ action: 'signin', pass: PASS });
  });
});
