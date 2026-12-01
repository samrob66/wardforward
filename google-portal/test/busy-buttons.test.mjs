// 2.9.2 (decision 33): every button or control that waits on the script shows it is working.
// Part 1: the shared helper GP.busy / GP.busyCall / GP.isBusy in gp.js, on a small fake DOM.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { GP_DIR, PAGE_NAMES } from '../build.mjs';
import { scriptCalls, pageScripts, mask } from './busy-scan.mjs';

const read = (f) => readFileSync(join(GP_DIR, 'pages', f), 'utf8');

class FakeNode {
  constructor(doc, tag) {
    Object.assign(this, { doc, tagName: tag, children: [], attrs: {}, listeners: {}, className: '', _text: '', value: '', checked: false, disabled: false, parentNode: null });
  }
  appendChild(c) {
    if (c.parentNode) c.parentNode.removeChild(c);
    this.children.push(c);
    c.parentNode = this;
    return c;
  }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i >= 0) this.children.splice(i, 1);
    c.parentNode = null;
    return c;
  }
  insertBefore(c, ref) {
    if (!ref) return this.appendChild(c);
    if (c.parentNode) c.parentNode.removeChild(c);
    this.children.splice(this.children.indexOf(ref), 0, c);
    c.parentNode = this;
    return c;
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const sibs = this.parentNode.children;
    return sibs[sibs.indexOf(this) + 1] || null;
  }
  get childNodes() {
    return this.children.slice();
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  getAttribute(k) {
    return k in this.attrs ? this.attrs[k] : null;
  }
  removeAttribute(k) {
    delete this.attrs[k];
  }
  addEventListener(t, f) {
    (this.listeners[t] = this.listeners[t] || []).push(f);
  }
  set textContent(v) {
    for (const c of this.children) c.parentNode = null;
    this.children = [];
    this._text = String(v);
  }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set innerHTML(v) {
    this.textContent = '';
  }
  all() {
    return [this, ...this.children.flatMap((c) => c.all())];
  }
}

function loadGP() {
  const doc = {};
  doc.createElement = (t) => new FakeNode(doc, t);
  doc.createTextNode = (t) => {
    const n = new FakeNode(doc, '#text');
    n._text = String(t);
    return n;
  };
  doc.body = new FakeNode(doc, 'body');
  const ctx = vm.createContext({
    window: {},
    document: doc,
    console,
    Promise,
    setTimeout: (...a) => setTimeout(...a),
    clearTimeout: (...a) => clearTimeout(...a),
  });
  vm.runInContext(read('gp.js'), ctx);
  return { GP: ctx.GP, doc };
}

const live = (doc) => doc.body.all().find((n) => n.getAttribute && n.getAttribute('role') === 'status');
const hasClass = (n, c) => (' ' + n.className + ' ').indexOf(' ' + c + ' ') >= 0;
const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

afterEach(() => {
  vi.useRealTimers();
});

describe('GP.busy: the shared working-on-it helper (2.9.2)', () => {
  it('exports the labels and the 8-second slow mark', () => {
    const { GP } = loadGP();
    expect(GP.BUSY_SLOW_MS).toBe(8000);
    expect(JSON.parse(JSON.stringify(GP.LABELS))).toEqual({
      publish: 'Publishing…',
      save: 'Saving…',
      approve: 'Approving…',
      confirm: 'Confirming…',
      signup: 'Signing up…',
      send: 'Sending…',
      work: 'Working…',
    });
  });

  it('busy disables, labels and marks aria-busy', () => {
    const { GP, doc } = loadGP();
    const btn = GP.el('button', { type: 'button' }, 'Publish');
    doc.body.appendChild(btn);
    GP.busy(btn, 'Publishing…');
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('true');
    expect(btn.textContent).toContain('Publishing…');
    expect(btn.textContent).not.toContain('Publish…');
    const spin = btn.children.find((c) => hasClass(c, 'gp-spin'));
    expect(spin).toBeTruthy();
    expect(spin.getAttribute('aria-hidden')).toBe('true');
    expect(hasClass(btn, 'gp-busy')).toBe(true);
    const region = live(doc);
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.textContent).toBe('Publishing…');
    expect(GP.isBusy(btn)).toBe(true);
  });

  it('done restores label and state on success and on failure', async () => {
    const { GP, doc } = loadGP();
    for (const outcome of ['ok', 'fail']) {
      const btn = GP.el('button', { type: 'button', class: 'gp-light' }, [GP.icon('send'), 'Publish']);
      doc.body.appendChild(btn);
      const before = btn.children.slice();
      let settle;
      const p = GP.busyCall(btn, 'Publishing…', () => new Promise((res, rej) => (settle = outcome === 'ok' ? () => res('answer') : () => rej(new Error('boom')))));
      expect(btn.disabled).toBe(true);
      settle();
      if (outcome === 'ok') expect(await p).toBe('answer');
      else await expect(p).rejects.toThrow('boom');
      expect(btn.textContent).toBe('Publish');
      expect(btn.children).toEqual(before);
      expect(btn.disabled).toBe(false);
      expect(btn.getAttribute('aria-busy')).toBe(null);
      expect(btn.className).toBe('gp-light');
      expect(GP.isBusy(btn)).toBe(false);
    }
  });

  it('done keeps a control that was disabled before, and its own aria-busy', () => {
    const { GP } = loadGP();
    const btn = GP.el('button', { type: 'button' }, 'Publish');
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'false');
    const done = GP.busy(btn, 'Publishing…');
    expect(btn.disabled).toBe(true);
    done();
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('false');
  });

  it('second click while busy sends no second call', async () => {
    const { GP } = loadGP();
    const btn = GP.el('button', { type: 'button' }, 'Sign up');
    let settle;
    const fn = vi.fn(() => new Promise((res) => (settle = res)));
    const first = GP.busyCall(btn, 'Signing up…', fn);
    const second = GP.busyCall(btn, 'Signing up…', fn);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(await second).toBe(undefined);
    settle({ ok: true });
    expect(await first).toEqual({ ok: true });
    expect(btn.textContent).toBe('Sign up');
    // Once it's back, a new click works again.
    GP.busyCall(btn, 'Signing up…', fn);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('slow answer adds still working after 8 seconds, and never after done', () => {
    vi.useFakeTimers();
    const { GP, doc } = loadGP();
    const btn = GP.el('button', { type: 'button' }, 'Publish');
    const done = GP.busy(btn, 'Publishing…');
    vi.advanceTimersByTime(7999);
    expect(btn.textContent).toBe('Publishing…');
    vi.advanceTimersByTime(1);
    expect(btn.textContent).toBe('Publishing… still working…');
    expect(live(doc).textContent).toBe('Publishing… still working…');
    done();
    expect(btn.textContent).toBe('Publish');
    vi.advanceTimersByTime(60000);
    expect(btn.textContent).toBe('Publish');
    // A fresh busy that ends early never shows the slow mark later.
    const done2 = GP.busy(btn, 'Saving…');
    vi.advanceTimersByTime(100);
    done2();
    vi.advanceTimersByTime(60000);
    expect(btn.textContent).toBe('Publish');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('done twice and done after detach are harmless', () => {
    vi.useFakeTimers();
    const { GP, doc } = loadGP();
    const holder = GP.el('div');
    const btn = GP.el('button', { type: 'button' }, 'Sign up');
    holder.appendChild(btn);
    doc.body.appendChild(holder);
    const done = GP.busy(btn, 'Signing up…');
    // The page swaps the form for its thanks sentence while the call runs.
    GP.show(holder, GP.el('p', {}, 'Thanks.'));
    expect(() => done()).not.toThrow();
    expect(() => done()).not.toThrow();
    expect(holder.textContent).toBe('Thanks.');
    expect(GP.isBusy(btn)).toBe(false);
    // A later busy on the same button is not undone by the old done.
    const done2 = GP.busy(btn, 'Saving…');
    done();
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toBe('Saving…');
    done2();
    expect(btn.textContent).toBe('Sign up');
    vi.advanceTimersByTime(60000);
    expect(btn.textContent).toBe('Sign up');
  });

  it('a busy on a control that is already busy gives a harmless done', () => {
    const { GP } = loadGP();
    const btn = GP.el('button', { type: 'button' }, 'Approve');
    const outer = GP.busy(btn, 'Approving…');
    const inner = GP.busy(btn, 'Working…');
    inner();
    expect(btn.textContent).toBe('Approving…');
    expect(btn.disabled).toBe(true);
    outer();
    expect(btn.textContent).toBe('Approve');
  });

  it('checkbox keeps its label; a spinner sits beside it until done', () => {
    const { GP } = loadGP();
    const box = GP.el('input', { type: 'checkbox', checked: true });
    box.type = 'checkbox';
    const row = GP.el('label', {}, [box, GP.el('span', {}, 'Family contacted')]);
    const done = GP.busy(box, 'Saving…');
    expect(box.disabled).toBe(true);
    expect(box.getAttribute('aria-busy')).toBe('true');
    expect(box.checked).toBe(true);
    expect(box.value).toBe('');
    expect(row.textContent).toBe('Family contacted');
    expect(row.children.some((c) => hasClass(c, 'gp-spin'))).toBe(true);
    done();
    expect(box.disabled).toBe(false);
    expect(row.children.some((c) => hasClass(c, 'gp-spin'))).toBe(false);
    expect(row.textContent).toBe('Family contacted');
  });

  it('a switch button keeps its own look (no label inside it)', () => {
    const { GP } = loadGP();
    const sw = GP.el('button', { type: 'button', class: 'gp-sw', role: 'switch', 'aria-checked': 'true' });
    const row = GP.el('div', {}, [GP.el('span', {}, 'Show'), sw]);
    const done = GP.busy(sw, 'Saving…');
    expect(sw.disabled).toBe(true);
    expect(sw.children).toEqual([]);
    expect(row.children.some((c) => hasClass(c, 'gp-spin'))).toBe(true);
    done();
    expect(row.children.some((c) => hasClass(c, 'gp-spin'))).toBe(false);
    expect(sw.disabled).toBe(false);
  });

  it('an icon-only button (the •••) shows the spinner alone; the live region says the label', () => {
    vi.useFakeTimers();
    const { GP, doc } = loadGP();
    const more = GP.el('button', { type: 'button', class: 'gp-icbtn', 'aria-label': 'More actions' }, [GP.el('svg', { class: 'gp-ic' })]);
    const icon = more.children[0];
    const done = GP.busy(more, 'Working…');
    expect(more.textContent).toBe('');
    expect(more.children.map((c) => c.className)).toEqual(['gp-spin']);
    expect(more.getAttribute('aria-label')).toBe('More actions');
    expect(live(doc).textContent).toBe('Working…');
    vi.advanceTimersByTime(8000);
    expect(more.textContent).toBe('');
    expect(live(doc).textContent).toBe('Working… still working…');
    done();
    expect(more.children).toEqual([icon]);
    expect(more.disabled).toBe(false);
  });

  it('an input button shows the label as its value', () => {
    const { GP } = loadGP();
    const inp = GP.el('input', { type: 'submit', value: 'Send' });
    inp.type = 'submit';
    const done = GP.busy(inp, 'Sending…');
    expect(inp.value).toBe('Sending…');
    done();
    expect(inp.value).toBe('Send');
  });

  it('default label is Working…, and a null control gives a no-op done', async () => {
    const { GP, doc } = loadGP();
    const btn = GP.el('button', { type: 'button' }, 'Go');
    const done = GP.busy(btn);
    expect(btn.textContent).toBe('Working…');
    expect(live(doc).textContent).toBe('Working…');
    done();
    expect(live(doc).textContent).toBe('');
    const noop = GP.busy(null, 'Saving…');
    expect(() => noop()).not.toThrow();
    expect(GP.isBusy(null)).toBe(false);
    // busyCall without a control still runs the call once and passes its answer through.
    expect(await GP.busyCall(null, 'Saving…', () => Promise.resolve(7))).toBe(7);
    // A call that throws at once still gives the control back.
    await expect(GP.busyCall(btn, 'Saving…', () => { throw new Error('sync'); })).rejects.toThrow('sync');
    expect(btn.textContent).toBe('Go');
    expect(btn.disabled).toBe(false);
  });

  it('uses one live region for the whole page', () => {
    const { GP, doc } = loadGP();
    const a = GP.el('button', {}, 'A');
    const b = GP.el('button', {}, 'B');
    GP.busy(a, 'Saving…');
    GP.busy(b, 'Sending…');
    const regions = doc.body.all().filter((n) => n.getAttribute && n.getAttribute('role') === 'status');
    expect(regions).toHaveLength(1);
    expect(regions[0].textContent).toBe('Sending…');
    expect(hasClass(regions[0], 'gp-sr')).toBe(true);
  });

  it('works on a page fake with no body, no removeAttribute and no timers', () => {
    const doc = { createElement: (t) => ({ tagName: t, children: [], attrs: {}, className: '', appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, addEventListener() {}, set textContent(v) { this.children = []; this._t = String(v); }, get textContent() { return (this._t || '') + this.children.map((c) => c.textContent || '').join(''); } }) };
    doc.createTextNode = (t) => ({ textContent: String(t) });
    const ctx = vm.createContext({ window: {}, document: doc, console, Promise });
    vm.runInContext(read('gp.js'), ctx);
    const btn = ctx.GP.el('button', {}, 'Go');
    const done = ctx.GP.busy(btn, 'Saving…');
    expect(btn.textContent).toBe('Saving…');
    done();
    expect(btn.textContent).toBe('Go');
    expect(btn.getAttribute('aria-busy')).toBe('false');
  });
});

describe('gp.css: the spinner', () => {
  const css = read('gp.css');
  it('has a turning spinner and a non-moving cue under reduced motion', () => {
    expect(css).toMatch(/@keyframes gp-spin/);
    expect(css).toMatch(/\.gp-spin\s*\{[^}]*animation:\s*gp-spin/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.gp-spin[^{]*\{[^}]*animation:\s*none/);
  });
  it('the spinner fits inside a 44px icon button', () => {
    expect(css).toMatch(/\.gp-icbtn \.gp-spin\s*\{[^}]*margin:\s*0/);
  });
  it('marks a busy control as waiting', () => {
    expect(css).toMatch(/\.gp-busy[^{]*\{[^}]*cursor:\s*progress/);
  });
  it('gp.js never holds a closing script tag', () => {
    expect(read('gp.js')).not.toMatch(/<\/script/i);
  });
});

// ---------- Part 2: every script call a person starts is wrapped (a text scan; see busy-scan.mjs) ----------

// Calls that are not a person's wait: made on page load, to fill a screen that says Loading…, or in
// the background. Keyed "<enclosing function>:<action>"; each with its reason.
const NOT_A_CLICK = {
  leader: {
    'call:<action>': "the page's own wrapper of GP.call; each caller is checked where it calls it",
    'checkLink:whoami': 'background link check when a form opens or the page comes back into view',
    'remember:signOutDevice': 'background: ends an older link this device kept',
    'ownDeviceLink:deviceLink': 'on load: swaps an emailed link for this device’s own',
    'ownDeviceLink:signOutDevice': 'background: ends the older link once the new one works',
    'askForLink:signinInfo': 'fills the no-link screen',
    'signIn:signin': 'on load, from the sign-in pass (no button)',
    'loadWaitingCount:waiting': 'background count on the Waiting tab',
    'renderWaiting:waiting': 'fills the Waiting screen (Loading…)',
    'renderNeeds:needsHelp': 'fills the Short soon screen (Loading…)',
    'renderForms:listForms': 'fills the Forms screen (Loading…)',
    'renderVolunteers:listVolunteers': 'fills the Volunteers screen (Loading…)',
    'renderVolunteers:volunteers': 'fills the Volunteers screen from an older script (Loading…)',
    'preapproveBox:preapproveCount': 'fills the pre-approve total (Loading…)',
    'renderList:listPosts': 'fills the Opportunities screen (Loading…)',
    'renderPost:listPosts': 'fills a post screen (Loading…)',
    // 2.10 (decision 34)
    'start:boot': 'on load: who is signed in, the list and the waiting count in one call',
    'startOld:whoami': 'on load, when the script is older than 2.10 (boot not found)',
    'refreshPosts:listPosts': 'background: the list again behind a screen that already shows it',
  },
  post: { '<top>:post': 'on load', 'refreshPost:post': 'background: the counts again after the thanks already shows' },
  confirm: { '<top>:tokenInfo': 'on load' },
  me: { 'load:me': 'on load; after Cancel it is the reload inside the Cancel wait (its promise is returned there)' },
  serve: { '<top>:serve': 'on load' },
};

describe('every click-started script call shows it is working (2.9.2)', () => {
  for (const name of PAGE_NAMES) {
    it(`${name}.html: each script call is inside GP.busyCall or is listed as not a click`, () => {
      const calls = scriptCalls(pageScripts(read(`${name}.html`)));
      expect(calls.length).toBeGreaterThan(0);
      const allowed = NOT_A_CLICK[name] || {};
      const bad = calls.filter((c) => !c.wrapped && !allowed[c.fn + ':' + c.action]).map((c) => `${c.fn}:${c.action} (script line ${c.line})`);
      expect(bad).toEqual([]);
      // Every allow-list entry is still used (a stale entry could hide a new click handler).
      const seen = new Set(calls.filter((c) => !c.wrapped).map((c) => c.fn + ':' + c.action));
      expect(Object.keys(allowed).filter((k) => !seen.has(k))).toEqual([]);
    });
  }

  it('the click-started calls named in the plan are wrapped', () => {
    const wrapped = (name) => new Set(scriptCalls(pageScripts(read(`${name}.html`))).filter((c) => c.wrapped).map((c) => c.action));
    const leader = wrapped('leader');
    for (const a of ['requestLeaderLink', 'signOutEverywhere', 'signOutDevice', 'preapproveAdd', 'preapproveClear', 'savePost', 'setShowOnServe', 'setProgress', 'removeSignup', '<action>']) expect(leader.has(a)).toBe(true);
    expect(wrapped('post').has('signup')).toBe(true);
    expect(wrapped('confirm').has('<kind.action>')).toBe(true);
    for (const a of ['requestMeLink', 'resendConfirm', 'cancelMine']) expect(wrapped('me').has(a)).toBe(true);
  });

  it('no page keeps its own disabled bookkeeping around a call', () => {
    for (const name of PAGE_NAMES) {
      const src = pageScripts(read(`${name}.html`));
      expect(src).not.toMatch(/(button|resend|add|clearBtn|yes|sw|box)\.disabled = (true|false);\s*\n\s*(GP\.)?call\(/);
    }
  });

  it('the hub sections snippet calls no script from a click', () => {
    expect(read('hub-sections.html')).not.toMatch(/GP\.call|google\.script/);
  });

  it('the scanner finds wrapped and unwrapped calls and skips strings and comments', () => {
    const src = [
      "function a() { GP.call('x', {}); }",
      "function b() { GP.busyCall(btn, 'Saving…', function () { return call('y', { s: ')' }); }); }",
      "// call('z')",
      "var s = \"call('w')\"; var r = /\(/;",
    ].join('\n');
    const found = scriptCalls(src).map((c) => [c.fn, c.action, c.wrapped]);
    expect(found).toEqual([
      ['a', 'x', false],
      ['b', 'y', true],
    ]);
    expect(mask("'a(b'").length).toBe(5);
  });
});
