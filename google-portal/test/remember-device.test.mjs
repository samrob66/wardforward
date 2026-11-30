// 2.8.2 (decision 30, 2.8.2 note; Sam: "Yes, remember it"): the leader page remembers its leader
// link on each device, so "up to 5 devices" means devices. It keeps the token in localStorage
// under one key per web app, takes #k=… out of the address bar once it is stored, uses the stored
// token on a bare visit, replaces (and revokes) an older stored token only after the new one
// works, and forgets it on Sign out on this device, Sign out everywhere and a dead stored token.
// Blocked storage keeps the 2.8.1 behaviour: the token lives only in #k.
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { buildPage } from '../build.mjs';
import { loadPortal } from './harness.mjs';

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
    if (k === 'class') this.className = String(v);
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
  fire(type, ev = {}) {
    for (const fn of this.listeners[type] || []) fn({ preventDefault() {}, target: this, ...ev });
  }
}

const settle = async () => {
  for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0));
};

const WHOAMI = {
  ok: true,
  leader: { name: 'Bishop Example', calling: 'Bishop', organization: 'Bishopric' },
  access: { isBishopric: true, isCouncil: true, canApprove: true, createOrgs: ['Bishopric'], baseCreateOrgs: ['Bishopric'], editOrgs: ['Bishopric'], catOrgs: {}, coordinates: [] },
  organizations: ['Bishopric'],
  categories: [],
  defaults: { cutoffHours: 24 },
};
const SIGNIN_URL = 'https://script.example.test/macros/s/SIGNIN/exec';
const RELINK = { ok: false, error: 'This leader link has expired or is no longer valid. Ask for a new one.', relink: true, signinUrl: SIGNIN_URL, chooserUrl: '' };
const OLD = 'a'.repeat(64);
const NEW = 'b'.repeat(64);
const PASS = 'cGF5bG9hZA.c2lnbmF0dXJl';
const HUB = 'https://script.example.test/exec';

/**
 * A fake localStorage. mode: 'ok' (default), 'throws' (every call throws), 'noPersist' (setItem
 * silently keeps nothing, as some sandboxed frames do).
 */
function storage(init = {}, mode = 'ok') {
  const map = new Map(Object.entries(init));
  const guard = () => {
    if (mode === 'throws') throw new Error('SecurityError: storage is blocked');
  };
  return {
    map,
    getItem(k) {
      guard();
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      guard();
      if (mode !== 'noPersist') map.set(k, String(v));
    },
    removeItem(k) {
      guard();
      map.delete(k);
    },
  };
}

/** The only key a portal at this web app address uses (read back from what the page wrote). */
const keysOf = (store) => [...store.map.keys()];

/**
 * Opens leader.html on a fake DOM. answers: {action: answer | (data) => answer | 'reject'}.
 * opts: {hash, fallback, store (a storage() or 'blocked' for a throwing window.localStorage
 * getter), webAppUrl, fetch (use the real GP.call over this fetch), console}.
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
  if (opts.store === 'blocked') {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('SecurityError: The operation is insecure.');
      },
    });
  } else if (opts.store) {
    window.localStorage = opts.store;
  }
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
  const ctx = vm.createContext({ document, window, google, console: opts.console || console, setTimeout, Promise, fetch: opts.fetch });
  const scripts = [...buildPage('leader').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) =>
    m[1]
      .replace(/\{\{FALLBACK\}\}/g, opts.fallback ? 'true' : 'false')
      .replace(/\{\{WEB_APP_URL\}\}/g, JSON.stringify(opts.webAppUrl || HUB))
      .replace(/\{\{[A-Z_]+\}\}/g, '"x"')
  );
  vm.runInContext(scripts[0], ctx);
  if (!opts.fetch) {
    ctx.GP.call = (action, data) => {
      events.push(['call', action, JSON.parse(JSON.stringify(data || {}))]);
      const a = answers[action];
      if (a === 'reject') return Promise.reject(new Error('offline'));
      return Promise.resolve(typeof a === 'function' ? a(data) : a || { ok: true });
    };
  }
  vm.runInContext(scripts[1], ctx);
  await settle();
  const all = () => main.all();
  const page = {
    main,
    events,
    location,
    calls: () => events.filter((e) => e[0] === 'call').map((e) => [e[1], e[2]]),
    link: (label) => all().find((n) => n.tagName === 'a' && n.textContent === label) || null,
    button: (label) => all().find((n) => n.tagName === 'button' && n.textContent === label) || null,
    text: () => main.textContent,
    all,
    click: async (node) => {
      node.fire('click');
      await settle();
    },
    menu: async (label) => {
      await page.click(all().find((n) => n.attrs['aria-label'] === 'More actions'));
      const opt = all().find((n) => /^gp-opt/.test(n.className) && n.textContent === label);
      if (!opt) throw new Error('no menu option ' + label + ' in ' + all().filter((n) => /^gp-opt/.test(n.className)).map((n) => n.textContent));
      await page.click(opt);
    },
  };
  return page;
}

/** whoami answers: ok for the tokens in `good`, relink for the others. */
const whoamiFor = (good) => (data) => (good.includes(data.k) ? WHOAMI : RELINK);
const LIST = { ok: true, posts: [] };

/** A store holding `token` under the key a page for HUB writes (found by letting one page write it). */
async function storeWith(token, webAppUrl = HUB) {
  const store = storage();
  await open({ whoami: WHOAMI, listPosts: LIST }, { hash: '#k=' + token, store, webAppUrl });
  expect(keysOf(store)).toHaveLength(1);
  return store;
}

describe('remember this device (2.8.2): storing and using the token', () => {
  it('an emailed #k link that works is stored, and #k leaves the address bar', async () => {
    const store = storage();
    const page = await open({ whoami: whoamiFor([NEW]), listPosts: LIST }, { hash: '#k=' + NEW, store });
    expect(page.text()).toContain('Opportunities');
    expect([...store.map.values()]).toEqual([NEW]);
    expect(keysOf(store)[0]).toMatch(/^gp_leader_k_[0-9a-z]+$/);
    expect(page.location.hash).toBe('');
    expect(page.events.filter((e) => e[0] === 'address')).toEqual([['address', '/links/leader.html']]);
    // Taken out only after whoami said the link works.
    const iWho = page.events.findIndex((e) => e[1] === 'whoami');
    const iAddr = page.events.findIndex((e) => e[0] === 'address');
    expect(iWho).toBeLessThan(iAddr);
  });

  it('a bare visit (no #k, no #pass) uses the stored token', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: whoamiFor([OLD]), listPosts: LIST }, { store });
    expect(page.calls()[0]).toEqual(['whoami', { k: OLD }]);
    expect(page.text()).toContain('Opportunities');
    expect(page.calls().some((c) => c[0] === 'signinInfo')).toBe(false);
    expect(page.calls().some((c) => c[0] === 'signOutDevice')).toBe(false);
    expect(page.events.filter((e) => e[0] === 'address')).toEqual([]); // the address bar is left alone
  });

  it('a stored value that is not a token is dropped and the no-link screen shows', async () => {
    const store = await storeWith(OLD);
    store.map.set(keysOf(store)[0], 'not-a-token');
    const page = await open({ signinInfo: { ok: true, signinUrl: SIGNIN_URL, chooserUrl: '' } }, { store });
    expect(page.calls()).toEqual([['signinInfo', {}]]);
    expect(store.map.size).toBe(0);
    expect(page.text()).toContain('Email me a leader link');
  });

  it('a new #k on a device with a different stored token: stores the new one, then revokes the old one, only after the new one works', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: whoamiFor([OLD, NEW]), listPosts: LIST, signOutDevice: { ok: true } }, { hash: '#k=' + NEW, store });
    expect([...store.map.values()]).toEqual([NEW]);
    const iWho = page.events.findIndex((e) => e[1] === 'whoami' && e[2].k === NEW);
    const iRevoke = page.events.findIndex((e) => e[1] === 'signOutDevice');
    expect(iWho).toBeGreaterThanOrEqual(0);
    expect(iRevoke).toBeGreaterThan(iWho);
    expect(page.events[iRevoke]).toEqual(['call', 'signOutDevice', { k: OLD }]);
    expect(page.calls().filter((c) => c[0] === 'signOutDevice')).toHaveLength(1);
    expect(page.location.hash).toBe('');
  });

  it('reopening the same link that is already stored revokes nothing', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: whoamiFor([OLD]), listPosts: LIST }, { hash: '#k=' + OLD, store });
    expect(page.calls().some((c) => c[0] === 'signOutDevice')).toBe(false);
    expect([...store.map.values()]).toEqual([OLD]);
    expect(page.location.hash).toBe('');
  });

  it('a dead new #k leaves the stored one alone (not revoked, not replaced) and the page opens with it', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: whoamiFor([OLD]), listPosts: LIST }, { hash: '#k=' + NEW, store });
    expect([...store.map.values()]).toEqual([OLD]);
    expect(page.calls().some((c) => c[0] === 'signOutDevice')).toBe(false);
    expect(page.calls().filter((c) => c[0] === 'whoami').map((c) => c[1].k)).toEqual([NEW, OLD]);
    expect(page.text()).toContain('Opportunities');
    expect(page.location.hash).toBe(''); // the dead link is not left in the address bar
  });

  it('a dead new #k and a dead stored token: storage is cleared and the no-link screen shows, once', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: RELINK }, { hash: '#k=' + NEW, store });
    expect(store.map.size).toBe(0);
    expect(page.calls().filter((c) => c[0] === 'whoami')).toHaveLength(2);
    expect(page.link('Sign in with Google').attrs.href).toBe(SIGNIN_URL);
    expect(page.text()).toContain('Email me a leader link');
  });

  it('a Google sign-in pass stores the new token, revokes the old stored one, and never puts #k in the address bar', async () => {
    const store = await storeWith(OLD);
    const page = await open({ signin: { ok: true, k: NEW }, whoami: whoamiFor([OLD, NEW]), listPosts: LIST, signOutDevice: { ok: true } }, { hash: '#pass=' + PASS, store });
    expect([...store.map.values()]).toEqual([NEW]);
    expect(page.events[0]).toEqual(['address', '/links/leader.html']); // the pass leaves first, as in 2.8
    expect(page.events.filter((e) => e[0] === 'address').every((e) => !e[1].includes('#k='))).toBe(true);
    const iSignin = page.events.findIndex((e) => e[1] === 'signin');
    const iRevoke = page.events.findIndex((e) => e[1] === 'signOutDevice');
    expect(iRevoke).toBeGreaterThan(iSignin);
    expect(page.events[iRevoke]).toEqual(['call', 'signOutDevice', { k: OLD }]);
    expect(page.calls().find((c) => c[0] === 'whoami')).toEqual(['whoami', { k: NEW }]);
    expect(page.text()).toContain('Opportunities');
  });

  it('a refused pass leaves the stored token alone', async () => {
    const store = await storeWith(OLD);
    const page = await open({ signin: { ok: false, error: 'This sign-in was already used. Please sign in with Google again.' } }, { hash: '#pass=' + PASS, store });
    expect([...store.map.values()]).toEqual([OLD]);
    expect(page.calls().map((c) => c[0])).toEqual(['signin']);
    expect(page.text()).toContain('This sign-in was already used');
  });
});

describe('remember this device (2.8.2): blocked storage keeps the 2.8.1 behaviour', () => {
  for (const [name, store] of [
    ['window.localStorage itself throws', () => 'blocked'],
    ['every storage call throws', () => storage({}, 'throws')],
    ['storage keeps nothing (a sandboxed frame)', () => storage({}, 'noPersist')],
    ['no localStorage at all', () => undefined],
  ]) {
    it(`${name}: #k stays in the address bar and nothing is revoked`, async () => {
      const page = await open({ whoami: whoamiFor([NEW]), listPosts: LIST }, { hash: '#k=' + NEW, store: store() });
      expect(page.text()).toContain('Opportunities');
      expect(page.location.hash).toBe('#k=' + NEW);
      expect(page.events.filter((e) => e[0] === 'address')).toEqual([]);
      expect(page.calls().map((c) => c[0])).not.toContain('signOutDevice');
    });

    it(`${name}: a pass sign-in keeps #k in the address bar, as in 2.8.1`, async () => {
      const page = await open({ signin: { ok: true, k: NEW }, whoami: WHOAMI, listPosts: LIST }, { hash: '#pass=' + PASS, store: store() });
      expect(page.events.filter((e) => e[0] === 'address').map((e) => e[1])).toEqual(['/links/leader.html', '#k=' + NEW]);
      expect(page.location.hash).toBe('#k=' + NEW);
      expect(page.calls().map((c) => c[0])).not.toContain('signOutDevice');
    });

    it(`${name}: a bare visit shows the no-link screen`, async () => {
      const page = await open({ signinInfo: { ok: true, signinUrl: SIGNIN_URL, chooserUrl: '' } }, { store: store() });
      expect(page.calls()).toEqual([['signinInfo', {}]]);
      expect(page.text()).toContain('Email me a leader link');
    });
  }

  it('the fallback page (served by the script) with working storage takes #k out with google.script.history', async () => {
    const store = storage();
    const page = await open({ whoami: WHOAMI, listPosts: LIST }, { hash: '#k=' + NEW, store, fallback: true });
    expect([...store.map.values()]).toEqual([NEW]);
    expect(page.events.filter((e) => e[0] === 'fallback-address')).toEqual([['fallback-address', { page: 'leader' }, '']]);
  });

  it('the fallback page whose storage keeps nothing: #k stays, exactly as in 2.8.1', async () => {
    const page = await open({ whoami: WHOAMI, listPosts: LIST }, { hash: '#k=' + NEW, store: storage({}, 'noPersist'), fallback: true });
    expect(page.events.filter((e) => e[0] === 'fallback-address')).toEqual([]);
    expect(page.text()).toContain('Opportunities');
  });
});

describe('remember this device (2.8.2): a dead stored token', () => {
  it('on a bare visit: storage is cleared and the normal no-link screen shows, with no error and no loop', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: RELINK }, { store });
    await settle();
    expect(store.map.size).toBe(0);
    expect(page.calls()).toEqual([['whoami', { k: OLD }]]); // tried once, never again
    expect(page.link('Sign in with Google').attrs.href).toBe(SIGNIN_URL);
    expect(page.text()).toContain('Email me a leader link');
    expect(page.text()).not.toContain('expired');
    expect(page.text()).not.toContain("Can't load");
  });

  it('while the page is open (signed out from another device): storage is cleared and the relink box shows above the page', async () => {
    const store = await storeWith(OLD);
    let dead = false;
    const page = await open({ whoami: () => (dead ? RELINK : WHOAMI), listPosts: () => (dead ? RELINK : LIST) }, { store });
    expect(page.text()).toContain('Opportunities');
    dead = true;
    await page.click(page.all().find((n) => n.tagName === 'nav').children.find((b) => b && /Opportunities/.test(b.textContent)));
    expect(store.map.size).toBe(0);
    expect(page.all().some((n) => n.id === 'gp-relink')).toBe(true);
  });

  it('a relink for a token another tab has already replaced does not clear the newer stored one', async () => {
    const store = await storeWith(OLD);
    let dead = false;
    const page = await open({ whoami: () => (dead ? RELINK : WHOAMI), listPosts: () => (dead ? RELINK : LIST) }, { store });
    store.map.set(keysOf(store)[0], NEW); // another tab stored a newer link
    dead = true;
    await page.click(page.all().find((n) => n.tagName === 'nav').children.find((b) => b && /Opportunities/.test(b.textContent)));
    expect([...store.map.values()]).toEqual([NEW]);
  });
});

describe('remember this device (2.8.2): signing out', () => {
  it('the ••• menu has Sign out on this device next to Sign out everywhere', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: WHOAMI, listPosts: LIST }, { store });
    await page.click(page.all().find((n) => n.attrs['aria-label'] === 'More actions'));
    const opts = page.all().filter((n) => /^gp-opt/.test(n.className)).map((n) => n.textContent);
    expect(opts.slice(0, 2)).toEqual(['Sign out on this device', 'Sign out everywhere']);
  });

  it('Sign out on this device calls signOutDevice with this token, clears storage and shows the no-link screen', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: WHOAMI, listPosts: LIST, signOutDevice: { ok: true, message: 'You are signed out on this device.' }, signinInfo: { ok: true, signinUrl: SIGNIN_URL, chooserUrl: '' } }, { store });
    await page.menu('Sign out on this device');
    expect(page.calls().filter((c) => c[0] === 'signOutDevice')).toEqual([['signOutDevice', { k: OLD }]]);
    expect(store.map.size).toBe(0);
    expect(page.text()).toContain('You are signed out on this device.');
    expect(page.text()).toContain('Email me a leader link');
    expect(page.link('Sign in with Google').attrs.href).toBe(SIGNIN_URL);
    expect(page.text()).not.toContain('Opportunities');
  });

  for (const [name, answer] of [
    ["the portal can't be reached", 'reject'],
    ['the portal says no (an older web app)', { ok: false, error: 'Not found.' }],
  ]) {
    it(`Sign out on this device when ${name}: storage is still cleared, and the page says so plainly`, async () => {
      const store = await storeWith(OLD);
      const page = await open({ whoami: WHOAMI, listPosts: LIST, signOutDevice: answer, signinInfo: 'reject' }, { store });
      await page.menu('Sign out on this device');
      expect(store.map.size).toBe(0);
      expect(page.text()).toContain("This device has forgotten your sign-in, but we couldn't reach the portal to end the link.");
      expect(page.text()).toContain('Email me a leader link');
    });
  }

  it('Sign out on this device with storage blocked: the #k leaves the address bar too', async () => {
    const page = await open({ whoami: WHOAMI, listPosts: LIST, signOutDevice: { ok: true, message: 'You are signed out on this device.' } }, { hash: '#k=' + NEW, store: 'blocked' });
    await page.menu('Sign out on this device');
    expect(page.calls().filter((c) => c[0] === 'signOutDevice')).toEqual([['signOutDevice', { k: NEW }]]);
    expect(page.location.hash).toBe('');
    expect(page.text()).toContain('You are signed out on this device.');
  });

  it('Sign out everywhere keeps its server call and also clears this device', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: WHOAMI, listPosts: LIST, signOutEverywhere: { ok: true, message: 'You are signed out on every device. We emailed you a new leader link.' } }, { store });
    await page.menu('Sign out everywhere');
    expect(page.calls().filter((c) => c[0] === 'signOutEverywhere')).toEqual([['signOutEverywhere', { k: OLD }]]);
    expect(store.map.size).toBe(0);
    expect(page.text()).toContain('You are signed out on every device.');
  });

  it('Sign out everywhere that cannot reach the portal keeps the token, so it can be tried again', async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: WHOAMI, listPosts: LIST, signOutEverywhere: 'reject' }, { store });
    await page.menu('Sign out everywhere');
    expect([...store.map.values()]).toEqual([OLD]);
    expect(page.text()).toContain("Can't load right now");
  });
});

describe('remember this device (2.8.2): one key per portal', () => {
  it('two portals on one hub origin keep separate tokens', async () => {
    const store = storage();
    const A = 'https://script.example.test/macros/s/WARD-A/exec';
    const B = 'https://script.example.test/macros/s/WARD-B/exec';
    await open({ whoami: WHOAMI, listPosts: LIST }, { hash: '#k=' + OLD, store, webAppUrl: A });
    await open({ whoami: WHOAMI, listPosts: LIST }, { hash: '#k=' + NEW, store, webAppUrl: B });
    expect(store.map.size).toBe(2);
    expect(keysOf(store).every((k) => /^gp_leader_k_/.test(k))).toBe(true);
    expect(new Set(store.map.values())).toEqual(new Set([OLD, NEW]));
    // A bare visit to portal A uses A's token, not B's; neither revokes the other.
    const page = await open({ whoami: WHOAMI, listPosts: LIST }, { store, webAppUrl: A });
    expect(page.calls()[0]).toEqual(['whoami', { k: OLD }]);
    expect(page.calls().some((c) => c[0] === 'signOutDevice')).toBe(false);
  });

  it('the same portal always uses the same key', async () => {
    const s1 = await storeWith(OLD);
    const s2 = await storeWith(NEW);
    expect(keysOf(s1)).toEqual(keysOf(s2));
  });
});

describe('remember this device (2.8.2): the token never goes in a query string or a log', () => {
  it('with the real GP.call (hub page): every request carries the token only in a POST body; nothing is logged', async () => {
    const store = await storeWith(OLD);
    const fetches = [];
    const logged = [];
    const quiet = { log: (...a) => logged.push(a), info: (...a) => logged.push(a), warn: (...a) => logged.push(a), error: (...a) => logged.push(a), debug: (...a) => logged.push(a) };
    const answer = (body) => {
      const req = JSON.parse(body);
      if (req.action === 'whoami') return req.k === NEW ? WHOAMI : RELINK;
      if (req.action === 'listPosts') return LIST;
      return { ok: true, message: 'You are signed out on this device.' };
    };
    const fetch = (url, o) => {
      fetches.push([url, o]);
      return Promise.resolve({ ok: true, json: () => answer(o.body) });
    };
    const page = await open({}, { hash: '#k=' + NEW, store, fetch, console: quiet });
    await page.menu('Sign out on this device');
    expect(fetches.length).toBeGreaterThanOrEqual(3);
    for (const [url, o] of fetches) {
      expect(url).toBe(HUB);
      expect(url).not.toContain(OLD);
      expect(url).not.toContain(NEW);
      expect(o.method).toBe('POST');
    }
    const bodies = fetches.map(([, o]) => JSON.parse(o.body));
    expect(bodies[0].action).toBe('whoami');
    expect(bodies.map((b) => b.action)).toContain('listPosts');
    expect(bodies.find((b) => b.action === 'whoami').k).toBe(NEW);
    expect(bodies.filter((b) => b.action === 'signOutDevice').map((b) => b.k)).toEqual([OLD, NEW]);
    expect(JSON.stringify(logged)).not.toContain(OLD);
    expect(JSON.stringify(logged)).not.toContain(NEW);
  });

  it("can't reach the portal: the retry link keeps the token after #, never in ?", async () => {
    const store = await storeWith(OLD);
    const page = await open({ whoami: 'reject' }, { store });
    const retry = page.all().find((n) => n.tagName === 'a' && /\?page=leader/.test(n.attrs.href || ''));
    expect(retry.attrs.href).toBe(HUB + '?page=leader#k=' + OLD);
    expect(retry.attrs.href.split('#')[0]).not.toContain(OLD);
  });

  it('the page source never builds a URL with k= after ?', () => {
    const src = buildPage('leader');
    expect(src).not.toMatch(/[?&]k=/);
  });
});

describe('remember this device (2.8.2): end to end with the real script', () => {
  it('a new link on a remembered device frees the old slot, and Sign out on this device frees the new one', async () => {
    const gp = loadPortal({ seed: true });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    const leader = gp.leaderByEmail_('bishop.example@example.test');
    const first = gp.issueLeaderToken_(leader);
    const second = gp.issueLeaderToken_(leader);
    const real = (action, data) => JSON.parse(JSON.stringify(gp.dispatch_(action, JSON.parse(JSON.stringify(data)))));
    const sys = () => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
    const live = () => sys().rowsOf('Tokens').filter((t) => t.Kind === 'leader').length;
    const store = storage();
    const answers = new Proxy({}, { get: (t, action) => (data) => real(action, data) });
    await open(answers, { hash: '#k=' + first, store });
    expect(live()).toBe(2);
    const page = await open(answers, { hash: '#k=' + second, store });
    expect(live()).toBe(1); // the device's old link was revoked: one device, one slot
    expect(gp.leaderFromLink_(first)).toBe(null);
    expect([...store.map.values()]).toEqual([second]);
    await page.menu('Sign out on this device');
    expect(live()).toBe(0);
    expect(store.map.size).toBe(0);
  });
});
