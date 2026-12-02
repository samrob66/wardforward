// A small fake DOM for the leader page (2.10 tests): leader.html's own scripts with GP.call
// answered from a map, and a fake localStorage.
import vm from 'node:vm';
import { buildPage } from '../build.mjs';

export class FakeNode {
  constructor(tag, text) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.className = '';
    this.listeners = {};
    this.value = '';
    this.disabled = false;
    this.checked = false;
    this.text = text === undefined ? '' : text;
  }
  appendChild(c) {
    this.children.push(c);
    c.parentNode = this;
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
  // 2.12 (Help): enough of the DOM for the Help screen: node types, parents, clone, remove.
  get nodeType() {
    return this.tagName === '#text' ? 3 : 1;
  }
  get childNodes() {
    return this.children;
  }
  hasAttribute(k) {
    return k in this.attrs;
  }
  removeAttribute(k) {
    delete this.attrs[k];
    if (k === 'class') this.className = '';
  }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i >= 0) this.children.splice(i, 1);
    if (c.parentNode === this) c.parentNode = null;
    return c;
  }
  cloneNode(deep) {
    const n = new FakeNode(this.tagName, this.text);
    for (const [k, v] of Object.entries(this.attrs)) n.setAttribute(k, v);
    n.className = this.className;
    if (deep) for (const c of this.children) n.appendChild(c.cloneNode(true));
    return n;
  }
  contains(n) {
    for (let x = n; x; x = x.parentNode) if (x === this) return true;
    return false;
  }
  /** In the page: under a root (gp-main, gp-head, gp-footer or body) by its parents. */
  get isConnected() {
    for (let x = this; x; x = x.parentNode) if (x.root) return true;
    return false;
  }
  scrollIntoView(opts) {
    this.scrolledInto = opts || true;
  }
  addEventListener(type, fn) {
    (this.listeners[type] = this.listeners[type] || []).push(fn);
  }
  querySelector() {
    return null;
  }
  // 2.13: a textarea's select() is recorded (the copy box selects its text).
  select() {
    this.selected = true;
  }
  focus() {
    // Opt-in (openLeader opts.focus): document.activeElement follows focus().
    if (FakeNode.focusDoc) FakeNode.focusDoc.activeElement = this;
  }
  set innerHTML(v) {
    if (v === '') this.dropChildren();
  }
  set textContent(v) {
    this.dropChildren();
    this.text = String(v);
  }
  dropChildren() {
    for (const c of this.children) if (c.parentNode === this) c.parentNode = null;
    this.children = [];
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

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"' };
const decode = (s) => s.replace(/&(#\d+|[a-z]+);/g, (m, e) => (e[0] === '#' ? String.fromCharCode(Number(e.slice(1))) : ENTITIES[e] ?? m));

/** Well-formed HTML (the Help markup) as FakeNodes: elements, attributes and text, entities decoded. */
export function parseHtml(html) {
  const top = new FakeNode('#fragment');
  let cur = top;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[a-zA-Z-]+(?:="[^"]*")?)*)\s*>|([^<]+)/g)) {
    if (m[4] !== undefined) {
      cur.appendChild(new FakeNode('#text', decode(m[4])));
    } else if (m[1]) {
      cur = cur.parentNode || top;
    } else {
      const n = new FakeNode(m[2].toLowerCase());
      for (const a of m[3].matchAll(/([a-zA-Z-]+)(?:="([^"]*)")?/g)) n.setAttribute(a[1], a[2] === undefined ? '' : decode(a[2]));
      cur.appendChild(n);
      if (!/^(br|hr|img|input|meta|link)$/.test(n.tagName)) cur = n;
    }
  }
  for (const c of top.children) c.parentNode = null;
  return top.children;
}

/** The element <div id="…" …>…</div> of a page as a FakeNode (its matching close found by depth), or null. */
export function elementOf(html, id) {
  const start = html.search(new RegExp('<div id="' + id + '"[^>]*>'));
  if (start < 0) return null;
  const re = /<(\/?)div\b[^>]*>/g;
  re.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (!depth) return parseHtml(html.slice(start, m.index + m[0].length))[0];
  }
  return null;
}

export const settle = async () => {
  for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0));
};

export function storage(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

/** A promise the test resolves later: a call still on its way. */
export function later() {
  let resolve;
  const p = new Promise((r) => (resolve = r));
  p.resolve = resolve;
  return p;
}

export const HUB = 'https://script.example.test/exec';
export const OLD = 'a'.repeat(64);
export const WHOAMI = {
  ok: true,
  leader: { name: 'Bishop Example', calling: 'Bishop', organization: 'Bishopric' },
  access: { isBishopric: true, isCouncil: true, canApprove: true, createOrgs: ['Bishopric'], baseCreateOrgs: ['Bishopric'], editOrgs: ['Bishopric'], catOrgs: {}, coordinates: [] },
  organizations: ['Bishopric'],
  categories: [],
  defaults: { cutoffHours: 24 },
};
export const RELINK = { ok: false, error: 'This leader link no longer works. Sign in again to keep going.', relink: true };
export const WHO_A = '0123456789abcdef';
export const WHO_B = 'fedcba9876543210';

export function postOf(over = {}) {
  return {
    postId: 'p1',
    publicId: 'pub1',
    publicUrl: HUB + '?page=post#p=pub1',
    title: 'Meals for the Sample family',
    organization: 'Relief Society',
    category: 'meals',
    audiences: ['Sisters'],
    status: 'Open',
    hasPrivateDetails: true,
    fromRequest: false,
    canEdit: true,
    firstDate: '2026-12-03',
    slots: [
      { slotId: 's1', date: '2026-12-03', start: '17:00', end: '', role: 'Bring a meal', needed: 2, filled: 1, waiting: 1, roleNote: '', bringingPrompt: '' },
      { slotId: 's2', date: '2026-12-05', start: '17:00', end: '', role: 'Bring a meal', needed: 1, filled: 0, waiting: 0, roleNote: '', bringingPrompt: '' },
    ],
    signups: [
      { signupId: 'u1', slotId: 's1', name: 'Sister Private', label: 'Sister Private', status: 'Confirmed', bringing: 'Lasagna', canDecide: false, email: 'sister.private@example.test' },
      { signupId: 'u2', slotId: 's1', name: 'Brother Hidden', label: 'Brother Hidden', status: 'Waiting-approval', canDecide: true, email: 'brother.hidden@example.test' },
    ],
    familyEmails: ['family.secret@example.test'],
    meal: { allergies: 'Peanuts', dropoff: 'Quiet' },
    ...over,
  };
}
export const BOOT = (over = {}) => ({ ...WHOAMI, posts: [postOf()], waiting: 1, who: WHO_A, ...over });

/**
 * leader.html on a fake DOM with a fake localStorage. answers: {action: answer | (data) => answer}.
 * opts.html: a rendered page (renderPage_) to run instead of the built template (2.11.1).
 */
export async function openLeader(answers, opts = {}) {
  const main = new FakeNode('div');
  const nodes = { 'gp-main': main, 'gp-footer': new FakeNode('footer'), 'gp-head': new FakeNode('header') };
  const html = opts.html ?? buildPage('leader');
  // 2.12: Help's source and its PDF links, as the page has them (looked up only when Help opens).
  for (const id of ['gp-help-src', 'gp-help-pdfs']) {
    const n = elementOf(html, id);
    if (n) nodes[id] = n;
  }
  const body = new FakeNode('body');
  for (const n of [main, nodes['gp-footer'], nodes['gp-head'], body]) n.root = true;
  if (nodes['gp-help-src']) nodes['gp-help-src'].parentNode = body;
  const calls = [];
  const asked = new Set(); // every id the page looked up (2.11.1)
  const location = { hash: opts.hash ?? '', pathname: '/links/leader.html', search: '' };
  const window = {
    location,
    history: {
      replaceState(state, title, url) {
        const i = url.indexOf('#');
        location.hash = i < 0 ? '' : url.slice(i);
      },
    },
    confirm: () => true,
    scrollTo: () => {},
    addEventListener: () => {},
    localStorage: opts.store,
  };
  const document = {
    createElement: (tag) => new FakeNode(tag),
    createTextNode: (t) => new FakeNode('#text', t),
    getElementById: (id) => {
      asked.add(id);
      return nodes[id] || null;
    },
    addEventListener: () => {},
    visibilityState: 'visible',
    activeElement: null,
    body,
    documentElement: { contains: (n) => !!(n && n.isConnected) },
  };
  FakeNode.focusDoc = opts.focus ? document : null;
  const ctx = vm.createContext({ document, window, console, setTimeout, Promise });
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) =>
    m[1].replace(/\{\{FALLBACK\}\}/g, 'false').replace(/\{\{WEB_APP_URL\}\}/g, JSON.stringify(HUB)).replace(/\{\{[A-Z_]+\}\}/g, '"x"')
  );
  vm.runInContext(scripts[0], ctx);
  ctx.GP.call = (action, data) => {
    calls.push([action, JSON.parse(JSON.stringify(data || {}))]);
    const a = answers[action];
    return Promise.resolve(typeof a === 'function' ? a(data) : a || { ok: true });
  };
  vm.runInContext(scripts[1], ctx);
  await settle();
  const all = () => main.all();
  const page = {
    main,
    calls,
    ctx,
    nodes,
    asked,
    all,
    text: () => main.textContent,
    names: () => calls.map((c) => c[0]),
    body,
    button: (label) => all().find((n) => n.tagName === 'button' && n.textContent === label) || null,
    click: async (node) => {
      node.fire('click');
      await settle();
    },
    menu: async (label) => {
      await page.click(all().find((n) => n.attrs['aria-label'] === 'More actions'));
      await page.click(all().find((n) => /^gp-opt/.test(n.className) && n.textContent === label));
    },
  };
  return page;
}

