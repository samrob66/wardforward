// 2.10 (decision 34, spec sections 2 and 4.3): the leader page's one boot call, the device list
// (titles, dates and counts only, cleared on sign out, relink and another leader), no re-fetching
// of what the page holds, the public post answer cached for a minute, and the sign-up page's
// thanks without a second call.
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { buildPage } from '../build.mjs';
import { loadPortal, seedPost } from './harness.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));

// ---------- server: boot and the post cache ----------

function portal() {
  const gp = loadPortal({ seed: true });
  seedPost(gp, {}, [{ 'Slot id': 'm1', Date: '2026-12-03', Needed: 3 }]);
  seedPost(gp, { 'Post id': 'p2', 'Public id': 'pubprimary', Organization: 'Primary', Category: 'children', Title: 'Primary activity helpers' }, [{ 'Slot id': 'c1', Date: '2026-12-05', Needed: 2 }]);
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
  gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm1', name: 'Brother Volunteer', email: 'brother.volunteer@example.test', bringing: 'Soup' });
  gp.gpBegin_();
  return gp;
}

describe('boot', () => {
  it('answers whoami, listPosts\' posts and the waiting count, from one leader check', () => {
    const gp = portal();
    const k = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
    gp.fakes.cache.clear(); // cold: nothing cached across calls yet
    gp.gpBegin_();
    let lookups = 0;
    const real = gp.tokenLookup_;
    gp.tokenLookup_ = (h) => {
      lookups++;
      return real(h);
    };
    const leaders = gp.fakes.spreadsheet.getSheetByName('Leaders');
    let leaderReads = 0;
    const gr = leaders.getRange.bind(leaders);
    leaders.getRange = (r, ...a) => {
      const range = gr(r, ...a);
      if (r >= 2) {
        const gv = range.getValues.bind(range);
        range.getValues = () => {
          leaderReads++;
          return gv();
        };
      }
      return range;
    };
    const boot = plain(gp.dispatch_('boot', { k }));
    expect(lookups).toBe(1);
    expect(leaderReads).toBe(1);
    gp.tokenLookup_ = real;
    gp.gpBegin_();
    const who = plain(gp.apiWhoami_({ k }));
    gp.gpBegin_();
    const list = plain(gp.apiListPosts_({ k }));
    gp.gpBegin_();
    const waiting = plain(gp.apiWaiting_({ k }));
    for (const key of Object.keys(who)) expect(boot[key]).toEqual(who[key]);
    expect(boot.posts).toEqual(list.posts);
    expect(boot.posts.length).toBe(2);
    expect(boot.waiting).toBe(waiting.volunteers.length);
    expect(boot.who).toBe(gp.sha256Hex_('gp-who|bishop.example@example.test').slice(0, 16));
    expect(boot.who).toMatch(/^[0-9a-f]{16}$/);
    expect(Object.keys(boot).sort()).toEqual([...Object.keys(who), 'posts', 'waiting', 'who'].sort());
  });

  it('a dead link gets exactly whoami\'s relink answer; boot is a POST action', () => {
    const gp = portal();
    expect(plain(gp.dispatch_('boot', { k: 'f'.repeat(64) }))).toEqual(plain(gp.dispatch_('whoami', { k: 'f'.repeat(64) })));
    expect(plain(gp.dispatch_('boot', {})).relink).toBe(true);
    expect(gp.POST_ACTIONS).toContain('boot');
  });
});

describe('the public post answer is cached for a minute', () => {
  it('a second call reads no Posts rows; a sign-up clears it; after 61 s it is read again', () => {
    const gp = portal();
    const posts = gp.fakes.spreadsheet.getSheetByName('Posts');
    let reads = 0;
    const gr = posts.getRange.bind(posts);
    posts.getRange = (...a) => {
      const range = gr(...a);
      const gv = range.getValues.bind(range);
      range.getValues = () => {
        reads++;
        return gv();
      };
      return range;
    };
    const filled = (r) => r.post.slots.find((s) => s.slotId === 'm1').filled;
    gp.gpBegin_();
    const first = plain(gp.apiPost_('pubmeals01'));
    expect(filled(first)).toBe(1);
    const r1 = reads;
    gp.gpBegin_();
    expect(plain(gp.apiPost_('pubmeals01'))).toEqual(first);
    expect(reads).toBe(r1);
    // A sign-up to that post: the next answer shows the new count at once.
    gp.gpBegin_();
    gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm1', name: 'Sister Volunteer', email: 'sister.volunteer@example.test', bringing: 'Rolls' });
    gp.gpBegin_();
    expect(filled(plain(gp.apiPost_('pubmeals01')))).toBe(2);
    const r2 = reads;
    gp.gpBegin_();
    gp.apiPost_('pubmeals01');
    expect(reads).toBe(r2);
    gp.fakes.state.nowMs += 61 * 1000;
    gp.gpBegin_();
    gp.apiPost_('pubmeals01');
    expect(reads).toBeGreaterThan(r2);
    // A post that isn't found is never cached; a made-up id never builds a key.
    expect(plain(gp.apiPost_('nope')).ok).toBe(false);
    expect([...gp.fakes.cache.keys()].some((key) => key.startsWith('gp_post_nope'))).toBe(false);
    expect(plain(gp.apiPost_('a b"<')).ok).toBe(false);
  });

  it('a leader publishing a change to the post is seen at once', () => {
    const gp = portal();
    const k = gp.issueToken_('leader', 'sister.example@example.test', '2027-01-01 00:00');
    gp.gpBegin_();
    expect(plain(gp.apiPost_('pubmeals01')).post.title).toBe('Meals for the Sample family');
    gp.gpBegin_();
    const edit = plain(gp.apiGetPost_({ k, postId: 'p1' })).post;
    gp.gpBegin_();
    const saved = plain(
      gp.apiSavePost_({
        k,
        mode: 'publish',
        post: { postId: 'p1', organization: edit.organization, category: edit.category, title: 'Dinners for the Sample family', audiences: edit.audiences, publicNote: '', privateDetails: '', cutoffHours: 24, slots: edit.slots.map((s) => ({ slotId: s.slotId, date: s.date, start: s.start, end: s.end, role: s.role, needed: s.needed, roleNote: '', bringingPrompt: s.bringingPrompt })) },
      })
    );
    expect(saved.ok).toBe(true);
    gp.gpBegin_();
    expect(plain(gp.apiPost_('pubmeals01')).post.title).toBe('Dinners for the Sample family');
  });
});

// ---------- pages ----------

class FakeNode {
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

function storage(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

/** A promise the test resolves later: a call still on its way. */
function later() {
  let resolve;
  const p = new Promise((r) => (resolve = r));
  p.resolve = resolve;
  return p;
}

const HUB = 'https://script.example.test/exec';
const OLD = 'a'.repeat(64);
const WHOAMI = {
  ok: true,
  leader: { name: 'Bishop Example', calling: 'Bishop', organization: 'Bishopric' },
  access: { isBishopric: true, isCouncil: true, canApprove: true, createOrgs: ['Bishopric'], baseCreateOrgs: ['Bishopric'], editOrgs: ['Bishopric'], catOrgs: {}, coordinates: [] },
  organizations: ['Bishopric'],
  categories: [],
  defaults: { cutoffHours: 24 },
};
const RELINK = { ok: false, error: 'This leader link has expired or is no longer valid. Ask for a new one.', relink: true };
const WHO_A = '0123456789abcdef';
const WHO_B = 'fedcba9876543210';

function postOf(over = {}) {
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
const BOOT = (over = {}) => ({ ...WHOAMI, posts: [postOf()], waiting: 1, who: WHO_A, ...over });

/** leader.html on a fake DOM with a fake localStorage. answers: {action: answer | (data) => answer}. */
async function openLeader(answers, opts = {}) {
  const main = new FakeNode('div');
  const nodes = { 'gp-main': main, 'gp-footer': new FakeNode('footer'), 'gp-head': new FakeNode('header') };
  const calls = [];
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
    getElementById: (id) => nodes[id] || null,
    addEventListener: () => {},
    visibilityState: 'visible',
    activeElement: null,
  };
  const ctx = vm.createContext({ document, window, console, setTimeout, Promise });
  const scripts = [...buildPage('leader').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) =>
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
    all,
    text: () => main.textContent,
    names: () => calls.map((c) => c[0]),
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

/** The key the page keeps its list under, and the link key, for a store a page wrote. */
const listKey = (store) => [...store.map.keys()].find((k) => /^gp_leader_list_/.test(k));
const linkKey = (store) => [...store.map.keys()].find((k) => /^gp_leader_k_[0-9a-z]+$/.test(k));

/** A store holding OLD and the list a boot answer left (written by a first visit). */
async function visited(boot = BOOT()) {
  const store = storage();
  await openLeader({ boot }, { hash: '#k=' + OLD, store });
  expect(linkKey(store)).toBeTruthy();
  expect(listKey(store)).toBeTruthy();
  return store;
}

describe('leader page: boot', () => {
  it('one call on load (no whoami, listPosts or waiting): the list and the waiting count from its answer', async () => {
    const page = await openLeader({ boot: BOOT() }, { hash: '#k=' + OLD, store: storage() });
    expect(page.names().filter((n) => n !== 'deviceLink')).toEqual(['boot']);
    expect(page.text()).toContain('Meals for the Sample family');
    expect(page.text()).toContain('1 person needs approval');
    expect(page.text()).toContain('Signed in as Bishop Example');
  });

  it('fallback on Not found (an older script): whoami, then listPosts and waiting as before', async () => {
    const page = await openLeader(
      { boot: { ok: false, error: 'Not found.' }, whoami: WHOAMI, listPosts: { ok: true, posts: [postOf()] }, waiting: { ok: true, volunteers: [{ email: 'x@example.test', name: 'X', signups: [] }] } },
      { hash: '#k=' + OLD, store: storage() }
    );
    expect(page.names().filter((n) => n !== 'deviceLink')).toEqual(['boot', 'whoami', 'listPosts', 'waiting']);
    expect(page.text()).toContain('Meals for the Sample family');
    expect(page.text()).toContain('1 person needs approval');
  });

  it('open post uses state.posts: no listPosts before the post shows', async () => {
    const page = await openLeader({ boot: BOOT() }, { hash: '#k=' + OLD, store: storage() });
    const before = page.calls.length;
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    expect(page.calls.slice(before).map((c) => c[0])).toEqual([]);
    expect(page.text()).toContain('Sister Private');
    expect(page.text()).toContain('Brother Hidden');
    // Back to the list: drawn at once again.
    await page.click(page.all().find((n) => n.attrs['aria-label'] === 'Back'));
    expect(page.calls.slice(before).map((c) => c[0])).toEqual([]);
    expect(page.text()).toContain('Coming up');
  });

  it('after Approve the screen shows at once and the list is fetched behind it', async () => {
    let lists = 0;
    const listed = later();
    const page = await openLeader(
      {
        boot: BOOT(),
        decide: { ok: true, message: 'Approved. 1 sign-up now counts. We emailed Brother Hidden.' },
        listPosts: () => {
          lists++;
          return listed;
        },
        waiting: { ok: true, volunteers: [] },
      },
      { hash: '#k=' + OLD, store: storage() }
    );
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    await page.click(page.button('Approve'));
    // The answer shows; the person's buttons are gone at once; the list call is still on its way.
    expect(page.text()).toContain('Approved. 1 sign-up now counts.');
    expect(page.button('Approve')).toBeNull();
    expect(lists).toBe(1);
    expect(page.text()).toContain('Brother Hidden');
    const now = postOf();
    now.signups[1] = { ...now.signups[1], status: 'Confirmed', canDecide: false };
    now.slots[0] = { ...now.slots[0], filled: 2, waiting: 0 };
    listed.resolve({ ok: true, posts: [now] });
    await settle();
    expect(page.text()).toContain('Brother Hidden');
    expect(page.text()).not.toContain('Needs approval');
  });

  it('opening New right after a call that worked asks nothing (no whoami)', async () => {
    const page = await openLeader({ boot: BOOT() }, { hash: '#k=' + OLD, store: storage() });
    await page.click(page.all().find((n) => n.tagName === 'nav').children.find((b) => b && /New/.test(b.textContent)));
    expect(page.names()).not.toContain('whoami');
  });
});

describe('leader page: the device list', () => {
  it('shows at once (marked Updating…, nothing to press) and is replaced by the boot answer', async () => {
    const store = await visited();
    const boot = later();
    const page = await openLeader({ boot: () => boot }, { store });
    expect(page.text()).toContain('Updating…');
    expect(page.text()).toContain('Meals for the Sample family');
    expect(page.text()).toContain('1 of 3');
    expect(page.all().filter((n) => n.tagName === 'button')).toEqual([]);
    boot.resolve(BOOT({ posts: [postOf({ title: 'Dinners for the Example family' })] }));
    await settle();
    expect(page.text()).not.toContain('Updating…');
    expect(page.text()).toContain('Dinners for the Example family');
    expect(page.text()).not.toContain('Meals for the Sample family');
    expect(JSON.parse(store.map.get(listKey(store))).posts.map((p) => p.title)).toEqual(['Dinners for the Example family']);
  });

  it('allowed fields only: titles, dates and counts, never names, emails, notes or details', async () => {
    const store = await visited();
    const kept = JSON.parse(store.map.get(listKey(store)));
    expect(Object.keys(kept).sort()).toEqual(['at', 'posts', 'who']);
    expect(kept.who).toBe(WHO_A);
    expect(kept.posts).toHaveLength(1);
    expect(Object.keys(kept.posts[0]).sort()).toEqual(['category', 'dates', 'filled', 'id', 'needed', 'status', 'title', 'waiting']);
    expect(kept.posts[0]).toEqual({ id: 'p1', title: 'Meals for the Sample family', status: 'Open', category: 'meals', dates: ['2026-12-03', '2026-12-05'], filled: 1, needed: 3, waiting: 1 });
    const raw = store.map.get(listKey(store));
    for (const bad of ['Sister Private', 'Brother Hidden', '@example.test', 'Lasagna', 'Peanuts', 'Quiet', 'pub1', OLD]) expect(raw).not.toContain(bad);
  });

  it('cleared on Sign out on this device', async () => {
    const store = await visited();
    const page = await openLeader({ boot: BOOT(), signOutDevice: { ok: true } }, { store });
    await page.menu('Sign out on this device');
    expect(listKey(store)).toBeUndefined();
    expect(store.map.size).toBe(0);
  });

  it('cleared on relink: at load, and while the page is open', async () => {
    let store = await visited();
    await openLeader({ boot: RELINK, signinInfo: { ok: true, signinUrl: '' } }, { store });
    expect(listKey(store)).toBeUndefined();
    store = await visited();
    let dead = false;
    const page = await openLeader({ boot: BOOT(), listPosts: () => (dead ? RELINK : { ok: true, posts: [] }) }, { store });
    expect(listKey(store)).toBeTruthy();
    dead = true;
    await page.click(page.button('Show past opportunities'));
    expect(listKey(store)).toBeUndefined();
    expect(page.all().some((n) => n.id === 'gp-relink')).toBe(true);
  });

  it('a different leader on the same device: their own list replaces it (never merged)', async () => {
    const store = await visited();
    const other = later();
    const page = await openLeader({ boot: () => other }, { hash: '#k=' + 'b'.repeat(64), store });
    // A new link from the address bar may be another leader's: the kept list is not shown first.
    expect(page.text()).not.toContain('Meals for the Sample family');
    other.resolve(BOOT({ who: WHO_B, leader: { name: 'Sister Example', calling: 'Relief Society President', organization: 'Relief Society' }, posts: [postOf({ postId: 'p9', title: 'Relief Society service night' })] }));
    await settle();
    const kept = JSON.parse(store.map.get(listKey(store)));
    expect(kept.who).toBe(WHO_B);
    expect(kept.posts.map((p) => p.id)).toEqual(['p9']);
  });

  it('blocked storage: the page works as before and keeps nothing', async () => {
    const page = await openLeader({ boot: BOOT() }, { hash: '#k=' + OLD, store: undefined });
    expect(page.text()).toContain('Meals for the Sample family');
  });
});

// ---------- post.html: the thanks without the second call ----------

describe('post.html', () => {
  it('shows the thanks sentence before the background post call answers', async () => {
    const doc = { ids: {}, title: '' };
    const make = (tag) => {
      const n = new FakeNode(tag);
      const set = n.setAttribute.bind(n);
      n.setAttribute = (k, v) => {
        set(k, v);
        if (k === 'id') doc.ids[v] = n;
      };
      return n;
    };
    doc.createElement = make;
    doc.createTextNode = (t) => new FakeNode('#text', t);
    doc.getElementById = (id) => doc.ids[id] || null;
    for (const id of ['gp-main', 'gp-title', 'gp-back', 'gp-footer', 'gp-pic']) make('div').setAttribute('id', id);
    const POST = { publicId: 'pubkids', title: 'Primary activity', organization: 'Primary', audiences: ['Sisters'], publicNote: 'Games night.', cutoffHours: 24, status: 'Open', slots: [{ slotId: 's1', date: '2026-12-03', start: '17:00', end: '18:00', role: 'Help with games', needed: 10, filled: 2, roleNote: '', bringingPrompt: '', full: false, past: false }] };
    const second = later();
    let posts = 0;
    const THANKS = 'Thanks. Check your email to finish or see your sign-up.';
    const ctx = vm.createContext({ document: doc, window: { location: { hash: '#p=pubkids' }, confirm: () => true, scrollTo() {} }, console, setTimeout, Promise });
    const scripts = [...buildPage('post').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1].replace(/\{\{FALLBACK\}\}/g, 'false').replace(/\{\{WEB_APP_URL\}\}/g, JSON.stringify(HUB)).replace(/\{\{[A-Z_]+\}\}/g, '"x"'));
    vm.runInContext(scripts[0], ctx);
    ctx.GP.call = (action) => {
      if (action === 'post') return ++posts === 1 ? Promise.resolve({ ok: true, ward: { name: 'x' }, post: POST }) : second;
      if (action === 'signup') return Promise.resolve({ ok: true, message: THANKS });
      return Promise.resolve({ ok: false });
    };
    vm.runInContext(scripts[1], ctx);
    await settle();
    const main = doc.ids['gp-main'];
    const nodes = main.all();
    nodes.find((n) => n.tagName === 'input' && n.attrs.name === 'gp-slot').listeners.change[0]();
    doc.ids['gp-name'].value = 'Sister Volunteer';
    doc.ids['gp-email'].value = 'sister.volunteer@example.test';
    nodes.find((n) => n.tagName === 'form').listeners.submit[0]({ preventDefault() {} });
    await settle();
    expect(posts).toBe(2); // the background call is on its way...
    expect(main.textContent).toContain(THANKS); // ...and the thanks already shows
    second.resolve({ ok: true, ward: { name: 'x' }, post: { ...POST, slots: [{ ...POST.slots[0], filled: 3 }] } });
    await settle();
    expect(main.textContent).toContain(THANKS);
  });
});
