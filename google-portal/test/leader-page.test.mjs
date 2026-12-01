// The leader page's own script on a small fake DOM.
// 2.3.2 (decision 22): Approve / Decline / Remove / Cancel this date on one line in that order; a
// stale link shows the relink box above the page without losing the form.
// 2.5 (decision 24): the Meadow layout (tabs along the bottom, a post's own screen with the day strip
// and •••, the full-screen form with Once / Pick days / Every week, Change and skip) and the 2.4
// parts (Volunteers for every leader, the pre-approve list, status marks).
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPage, GP_DIR } from '../build.mjs';
import { loadPortal, seedPost } from './harness.mjs';

class FakeNode {
  constructor(tag, text) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.className = '';
    this.listeners = {};
    this.value = '';
    this.checked = false;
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
  /** Only what the page asks for: [data-focus="key"]. */
  querySelector(sel) {
    const m = /^\[data-focus="(.+)"\]$/.exec(sel);
    return m ? this.all().find((n) => n.attrs['data-focus'] === m[1]) || null : null;
  }
  focus() {
    FakeNode.active = this;
  }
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
  click() {
    this.clicks = (this.clicks || 0) + 1;
  }
  /** A canvas (2.7: the QR code Download) records what is drawn. */
  getContext(kind) {
    if (this.tagName !== 'canvas' || kind !== '2d') return null;
    if (!this.ctx) {
      const node = this;
      this.ctx = {
        fillStyle: '',
        fills: [],
        fillRect(x, y, w, h) {
          this.fills.push([this.fillStyle, x, y, w, h, node.width, node.height]);
        },
      };
    }
    return this.ctx;
  }
  toDataURL(type) {
    if (this.tagName !== 'canvas') throw new Error('not a canvas');
    return 'data:' + type + ';base64,RkFLRQ==';
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() {
  for (let i = 0; i < 10; i++) await tick();
}

const WHOAMI = {
  ok: true,
  leader: { name: 'Brother Example', calling: 'Executive Secretary', organization: 'Bishopric' },
  access: { isBishopric: true, isCouncil: true, canApprove: true, createOrgs: ['Bishopric', 'Relief Society'], baseCreateOrgs: ['Bishopric', 'Relief Society'], editOrgs: ['Bishopric', 'Relief Society'], catOrgs: { 'service-project': ['Bishopric', 'Relief Society'] }, coordinates: [] },
  organizations: ['Bishopric', 'Relief Society'],
  categories: [{ id: 'service-project', name: 'Service project', icon: '', audiences: [] }],
  defaults: { cutoffHours: 24 },
};

function post(over = {}) {
  return {
    postId: 'p1',
    publicId: 'pub1',
    publicUrl: 'https://script.example.test/exec?page=post#p=pub1',
    title: 'Test – meal for a family',
    organization: 'Bishopric',
    category: 'service-project',
    audiences: ['Sisters'],
    status: 'Open',
    hasPrivateDetails: true,
    fromRequest: false,
    canEdit: true,
    firstDate: '2026-12-03',
    slots: [
      { slotId: 's1', date: '2026-12-03', start: '', end: '', role: 'Bring a meal', needed: 2, filled: 1, waiting: 1 },
      { slotId: 's2', date: '2026-12-03', start: '', end: '', role: 'Set up', needed: 1, filled: 0, waiting: 0 },
      { slotId: 's3', date: '2026-12-05', start: '', end: '', role: 'Bring a meal', needed: 2, filled: 1, waiting: 1 },
    ],
    signups: [
      { signupId: 'u1', slotId: 's1', name: 'Sister One', label: 'Sister One', status: 'Confirmed', canDecide: false, email: 'one@example.test' },
      { signupId: 'u2', slotId: 's1', name: 'Brother New', label: 'Brother New', status: 'Waiting-approval', canDecide: true, email: 'new@example.test' },
      { signupId: 'u3', slotId: 's3', name: 'Sister Two', label: 'Sister Two', status: 'Confirmed', canDecide: false, email: 'two@example.test' },
      { signupId: 'u4', slotId: 's3', name: 'Sister Late', label: 'Sister Late', status: 'Waiting-email', canDecide: false, email: 'late@example.test' },
    ],
    ...over,
  };
}

/**
 * Loads leader.html with a fake DOM. answers is {action: answer | (data) => answer}; or pass
 * opts.call to answer every action yourself (the real script, below).
 */
async function openLeader(answers, opts = {}) {
  const nodes = { 'gp-main': new FakeNode('div'), 'gp-footer': new FakeNode('footer'), 'gp-head': new FakeNode('header') };
  const docListeners = {};
  const winListeners = {};
  const calls = [];
  const document = {
    createElement: (tag) => new FakeNode(tag),
    createTextNode: (t) => new FakeNode('#text', t),
    getElementById: (id) => nodes[id] || null,
    addEventListener: (t, fn) => (docListeners[t] = docListeners[t] || []).push(fn),
    visibilityState: 'visible',
    get activeElement() {
      return FakeNode.active || null;
    },
  };
  FakeNode.active = null;
  const window = {
    location: { hash: opts.hash || '#k=leaderlink' },
    confirm: () => true,
    scrollTo: () => {},
    printed: 0,
    print() {
      this.printed++;
    },
    addEventListener: (t, fn) => (winListeners[t] = winListeners[t] || []).push(fn),
  };
  const ctx = vm.createContext({ document, window, console, setTimeout, Promise });
  const scripts = [...buildPage('leader').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) =>
    m[1].replace(/\{\{FALLBACK\}\}/g, 'false').replace(/\{\{WEB_APP_URL\}\}/g, '"https://script.example.test/exec"').replace(/\{\{[A-Z_]+\}\}/g, '"x"')
  );
  vm.runInContext(scripts[0], ctx);
  ctx.GP.call = (action, data) => {
    calls.push([action, JSON.parse(JSON.stringify(data || {}))]);
    if (opts.call) return Promise.resolve(opts.call(action, data));
    const a = answers[action];
    return Promise.resolve(typeof a === 'function' ? a(data) : a || { ok: true });
  };
  ctx.GP.copyText = (text, label) => {
    (ctx.copied = ctx.copied || []).push(text);
  };
  vm.runInContext(scripts[1], ctx);
  await settle();
  const main = nodes['gp-main'];
  const page = {
    main,
    calls,
    answers,
    window,
    ctx,
    GP: ctx.GP,
    find: (pred) => main.all().find(pred),
    findAll: (pred) => main.all().filter(pred),
    button: (label) => main.all().find((n) => n.tagName === 'button' && n.textContent === label),
    /** A bottom tab by its label (the Waiting tab also carries its count). */
    tab: (label) => main.all().find((n) => n.tagName === 'nav').children.find((b) => b && b.textContent.replace(/\d+$/, '') === label),
    click: async (node) => {
      node.fire('click');
      await settle();
    },
    focus: async () => {
      for (const fn of winListeners.focus || []) fn();
      await settle();
    },
    settle,
  };
  page.openPost = async (title) => {
    const card = page.find((n) => n.tagName === 'button' && n.className === 'gp-pcard' && (!title || n.textContent.includes(title)));
    await page.click(card);
  };
  return page;
}

const rowButtons = (row) => row.all().filter((n) => n.tagName === 'button').map((n) => n.textContent);
const personRows = (page) => page.findAll((n) => n.className === 'gp-person');
const chipOf = (row) => row.all().find((n) => /^gp-chip /.test(n.className));

describe('leader page: the action inventory', () => {
  it('every action the page used before 2.5 (and the 2.4 ones) is still called', () => {
    const src = buildPage('leader');
    for (const a of ['whoami', 'requestLeaderLink', 'signOutEverywhere', 'waiting', 'needsHelp', 'volunteers', 'listPosts', 'getPost', 'savePost', 'cancelDate', 'cancelPost', 'removeSignup', 'decide', 'bishopric', 'listVolunteers', 'decideVolunteer', 'preapproveCount', 'preapproveAdd', 'preapproveClear', 'listForms']) {
      expect(src).toContain(`'${a}'`);
    }
    expect(src).toContain("mode: 'close'");
  });
});

describe("leader page: buttons on a person's line", () => {
  it("Approve, Decline, Remove, then Cancel this date on the date's last line, in that order", async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] } });
    await page.openPost();
    const rows = personRows(page).map((r) => [r.children[0].textContent, rowButtons(r)]);
    expect(rows).toEqual([
      // Dec 3, Bring a meal
      ['Sister One', ['Remove']],
      ['Brother New', ['Approve', 'Decline', 'Remove']],
      // Dec 3, Set up: nobody yet, and it is the date's last line
      ['No one yet.', ['Cancel this date']],
      // Dec 5
      ['Sister Two', ['Remove']],
      ['Sister Late', ['Remove', 'Cancel this date']],
    ]);
    // The buttons sit together in one group at the end of the line (it wraps under the name below 560px).
    for (const r of personRows(page)) {
      const groups = r.children.filter((c) => c.className === 'gp-actions');
      expect(groups.length).toBeLessThanOrEqual(1);
      if (groups.length) expect(r.children.at(-1)).toBe(groups[0]);
    }
    const css = readFileSync(join(GP_DIR, 'pages', 'gp.css'), 'utf8');
    expect(css).toMatch(/@media \(max-width: 559px\)\s*\{\s*\.gp-actions\s*\{\s*flex-basis:\s*100%/);
  });

  it('status marks: Needs approval, Email not confirmed, and Approved for a confirmed sign-up; 2.4 volunteerStatus wins', async () => {
    const p = post();
    p.signups[2] = { ...p.signups[2], volunteerStatus: 'leader' };
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [p] } });
    await page.openPost();
    const marks = personRows(page)
      .filter((r) => chipOf(r))
      .map((r) => [r.children[0].textContent, chipOf(r).textContent]);
    expect(marks).toEqual([
      ['Sister One', 'Approved'],
      ['Brother New', 'Needs approval'],
      ['Sister Two', 'Leader'],
      ['Sister Late', 'Email not confirmed'],
    ]);
    // A status word the page doesn't know shows as it is.
    const odd = post();
    odd.signups = [{ ...odd.signups[0], status: 'Something-new' }];
    const page2 = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [odd] } });
    await page2.openPost();
    expect(chipOf(personRows(page2)[0]).textContent).toBe('Something-new');
    expect(chipOf(personRows(page2)[0]).className).toBe('gp-chip gp-chip-neutral');
  });

  it('no Approve/Decline without canDecide; a post seen only through approving (canEdit false) has no Remove, Cancel or •••', async () => {
    const p = post({ canEdit: false });
    p.signups = p.signups.map((s) => ({ ...s, email: undefined, canDecide: s.signupId === 'u2' }));
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [p] } });
    await page.openPost();
    const rows = personRows(page).map((r) => [r.children[0].textContent, rowButtons(r)]);
    expect(rows).toEqual([
      ['Sister One', []],
      ['Brother New', ['Approve', 'Decline']],
      ['No one yet.', []],
      ['Sister Two', []],
      ['Sister Late', []],
    ]);
    expect(page.find((n) => n.attrs['aria-label'] === 'More actions')).toBeUndefined();
    expect(page.main.textContent).not.toContain('@example.test');
  });

  it('a single-date post has no Cancel this date', async () => {
    const p = post({ slots: post().slots.slice(0, 2), signups: post().signups.slice(0, 2) });
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [p] } });
    await page.openPost();
    expect(page.button('Cancel this date')).toBeUndefined();
    expect(page.find((n) => n.className === 'gp-strip')).toBeUndefined();
  });

  it('Approve on the post calls decide with the sign-up id (never an address) and reloads', async () => {
    let lists = 0;
    const page = await openLeader({
      whoami: WHOAMI,
      listPosts: () => {
        lists++;
        return { ok: true, posts: [post()] };
      },
      decide: { ok: true, message: 'Approved. 2 sign-ups now count. We emailed Brother New.' },
    });
    await page.openPost();
    const before = lists;
    const row = personRows(page).find((r) => r.children[0].textContent === 'Brother New');
    row.all().find((n) => n.textContent === 'Approve').fire('click');
    await page.settle();
    expect(page.calls.find((c) => c[0] === 'decide')[1]).toEqual({ signupId: 'u2', decision: 'approve', k: 'leaderlink' });
    expect(lists).toBe(before + 1);
    expect(page.main.textContent).toContain('Approved. 2 sign-ups now count.');
  });
});

describe('leader page: the Meadow layout', () => {
  it('tabs along the bottom by access; a Waiting count and a banner that opens Waiting', async () => {
    const waiting = { ok: true, volunteers: [1, 2].map((i) => ({ email: `w${i}@example.test`, name: 'Waiting ' + i, firstPost: 'Meals', firstPostOrganization: 'Relief Society', signups: [] })) };
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] }, waiting });
    const nav = page.find((n) => n.tagName === 'nav');
    expect(nav.children.map((b) => b.textContent)).toEqual(['Opportunities', 'Waiting2', 'New', 'Short soon', 'Volunteers', 'Forms']);
    const banner = page.find((n) => n.className === 'gp-banner');
    expect(banner.textContent).toContain('2 people need approval');
    await page.click(banner);
    expect(page.main.textContent).toContain('Waiting 1');
    expect(page.find((n) => n.tagName === 'h1').textContent).toBe('Waiting for approval');

    const coord = await openLeader({ whoami: { ...WHOAMI, access: { ...WHOAMI.access, isBishopric: false, isCouncil: false, canApprove: false } }, listPosts: { ok: true, posts: [] } });
    expect(coord.find((n) => n.tagName === 'nav').children.filter(Boolean).map((b) => b.textContent)).toEqual(['Opportunities', 'New', 'Volunteers', 'Forms']);
    expect(coord.calls.some((c) => c[0] === 'waiting')).toBe(false);
  });

  it('a multi-date post shows the day strip: one date at a time, each with its weekday', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] } });
    await page.openPost();
    const strip = page.find((n) => n.className === 'gp-strip');
    expect(strip.children.map((b) => b.textContent)).toEqual(['All 2', 'THU3Dec', 'SAT5Dec']);
    await page.click(strip.children[2]);
    expect(page.findAll((n) => n.className === 'gp-dayhead').map((n) => n.textContent)).toEqual(['Saturday, December 5']);
    expect(personRows(page).map((r) => r.children[0].textContent)).toEqual(['Sister Two', 'Sister Late']);
  });

  it('••• on a post: Edit, Copy the link, Copy this post, Close, Cancel this opportunity', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] } });
    await page.openPost();
    await page.click(page.find((n) => n.attrs['aria-label'] === 'More actions'));
    const opts = page.findAll((n) => /^gp-opt/.test(n.className)).map((n) => n.textContent);
    expect(opts).toEqual(['Edit', 'Copy the link', 'Copy for Discord', 'Copy for email', 'Copy this post', 'Close (still happening, no new sign-ups)', 'Cancel this opportunity', 'Close this menu']);
    // Cancel this opportunity asks first, with an optional note.
    await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === 'Cancel this opportunity'));
    expect(page.button('Yes, cancel it')).toBeTruthy();
    expect(page.findAll((n) => /^gp-opt/.test(n.className))).toEqual([]);
  });

  it('leaving the Edit form (×) goes back to the post it came from', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] }, getPost: { ok: true, post: { ...post(), publicNote: '', privateDetails: '', cutoffHours: 24 } } });
    await page.openPost();
    await page.click(page.find((n) => n.attrs['aria-label'] === 'More actions'));
    await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === 'Edit'));
    expect(page.find((n) => n.tagName === 'h1').textContent).toBe('Edit opportunity');
    await page.click(page.find((n) => n.attrs['aria-label'] === 'Close the form'));
    expect(page.find((n) => n.tagName === 'h1').textContent).toBe('Test – meal for a family');
    expect(page.main.textContent).not.toContain('no longer on your list');
  });

  it('••• moves focus into the sheet, Escape closes it and gives focus back to •••', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] } });
    await page.openPost();
    const more = page.find((n) => n.attrs['aria-label'] === 'More actions');
    more.focus();
    await page.click(more);
    expect(FakeNode.active.textContent).toBe('Edit');
    page.find((n) => n.className === 'gp-sheet').fire('keydown', { key: 'Escape' });
    expect(page.findAll((n) => /^gp-opt/.test(n.className))).toEqual([]);
    expect(FakeNode.active).toBe(more);
  });

  it('the page-level ••• has Sign out everywhere', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, signOutEverywhere: { ok: true, message: 'Signed out. A new link is on its way.' } });
    await page.click(page.find((n) => n.attrs['aria-label'] === 'More actions'));
    await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === 'Sign out everywhere'));
    expect(page.calls.some((c) => c[0] === 'signOutEverywhere')).toBe(true);
    expect(page.main.textContent).toContain('Signed out. A new link is on its way.');
  });
});

// ---------- the scheduler ----------

const inside = (node, pred) => node.all().find(pred);
async function newForm(page) {
  await page.click(page.tab('New'));
  const title = page.find((n) => n.id === 'gp-title-in');
  title.value = 'Test – meals';
  title.fire('input');
}
async function pickHow(page, label) {
  await page.click(page.find((n) => n.attrs.role === 'radio' && n.textContent === label));
}
async function setDate(page, id, value) {
  const input = page.find((n) => n.id === id);
  input.value = value;
  input.fire('change');
  await page.settle();
}
function setRole(node, value) {
  const input = inside(node, (n) => n.tagName === 'input' && n.attrs.placeholder === 'e.g. Bring dinner');
  input.value = value;
  input.fire('input');
}
async function everyMonWedFri(page) {
  await pickHow(page, 'Every week');
  const days = page.find((n) => n.className === 'gp-days');
  for (const d of ['Mon', 'Wed', 'Fri']) await page.click(days.children.find((b) => b.textContent === d));
  // Mon, Mar 1, 2027 to Fri, Mar 12
  await setDate(page, 'gp-from', '2027-03-01');
  await setDate(page, 'gp-until', '2027-03-12');
}
const saved = (page) => page.calls.filter((c) => c[0] === 'savePost').at(-1)[1];

describe('leader page: the scheduler', () => {
  const base = () => ({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, savePost: { ok: true, postId: 'pnew', publicUrl: 'https://x.example.test/p' } });

  it('Every week Mon/Wed/Fri shows the dates at once, grouped by week, then saves those dates with the shared roles', async () => {
    const page = await openLeader(base());
    await newForm(page);
    await everyMonWedFri(page);
    const weeks = page.findAll((n) => n.className === 'gp-wk');
    expect(weeks.map((w) => w.children[0].textContent)).toEqual(['Week of Feb 28', 'Week of Mar 7']);
    expect(page.findAll((n) => /^gp-drow-t/.test(n.className)).map((n) => n.textContent)).toEqual(['MonMar 1', 'WedMar 3', 'FriMar 5', 'MonMar 8', 'WedMar 10', 'FriMar 12']);
    setRole(page.find((n) => n.attrs['aria-label'] === 'Roles on every date'), 'Bring dinner');
    await page.click(page.button('Publish'));
    const s = saved(page);
    expect(s.mode).toBe('publish');
    expect(s.post.slots.map((x) => [x.date, x.role, x.slotId])).toEqual([
      ['2027-03-01', 'Bring dinner', ''],
      ['2027-03-03', 'Bring dinner', ''],
      ['2027-03-05', 'Bring dinner', ''],
      ['2027-03-08', 'Bring dinner', ''],
      ['2027-03-10', 'Bring dinner', ''],
      ['2027-03-12', 'Bring dinner', ''],
    ]);
  });

  it('a weekday, a skip switch or a calendar day keeps focus after the form redraws', async () => {
    const page = await openLeader(base());
    await newForm(page);
    await everyMonWedFri(page);
    const tue = page.find((n) => n.className === 'gp-days').children.find((b) => b.textContent === 'Tue');
    tue.focus();
    await page.click(tue);
    expect(FakeNode.active).not.toBe(tue); // the form was redrawn...
    expect(FakeNode.active.attrs['data-focus']).toBe('wd-2'); // ...and focus is back on Tue
    expect(FakeNode.active.attrs['aria-pressed']).toBe('true');
    const sw = page.find((n) => n.attrs.role === 'switch' && n.attrs['aria-label'] === 'Wednesday, March 3');
    sw.focus();
    await page.click(sw);
    expect(FakeNode.active.attrs['data-focus']).toBe('sw-2027-03-03');
    expect(FakeNode.active.attrs['aria-checked']).toBe('false');
  });

  it('skip one date: it stays listed (struck through) but is not saved', async () => {
    const page = await openLeader(base());
    await newForm(page);
    await everyMonWedFri(page);
    await page.click(page.find((n) => n.attrs.role === 'switch' && n.attrs['aria-label'] === 'Wednesday, March 3'));
    expect(page.find((n) => n.className === 'gp-drow gp-off').textContent).toContain('Mar 3');
    expect(page.main.textContent).toContain('5 dates (1 skipped)');
    await page.click(page.button('Save draft'));
    expect(saved(page).post.slots.map((x) => x.date)).toEqual(['2027-03-01', '2027-03-05', '2027-03-08', '2027-03-10', '2027-03-12']);
    expect(saved(page).mode).toBe('draft');
  });

  it('Until before From and more than 60 dates: a clear message, no dates', async () => {
    const page = await openLeader(base());
    await newForm(page);
    await everyMonWedFri(page);
    await setDate(page, 'gp-until', '2027-02-01');
    expect(page.main.textContent).toContain('Until is before From.');
    expect(page.findAll((n) => n.className === 'gp-wk')).toEqual([]);
    await setDate(page, 'gp-until', '2028-03-01');
    expect(page.main.textContent).toContain('That is more than 60 dates; pick a shorter range.');
  });

  it('Change on one date gives it its own roles: only that date\'s slots differ', async () => {
    const page = await openLeader(base());
    await newForm(page);
    await everyMonWedFri(page);
    setRole(page.find((n) => n.attrs['aria-label'] === 'Roles on every date'), 'Bring dinner');
    const row = page.findAll((n) => /^gp-drow( |$)/.test(n.className)).find((r) => r.textContent.includes('Mar 5'));
    await page.click(inside(row, (n) => n.tagName === 'button' && n.textContent === 'Change'));
    const own = page.find((n) => n.attrs['aria-label'] === 'Roles on Fri, Mar 5');
    expect(own).toBeTruthy();
    setRole(own, 'Bring dessert');
    await page.click(page.button('Publish'));
    expect(saved(page).post.slots.map((x) => [x.date, x.role])).toEqual([
      ['2027-03-01', 'Bring dinner'],
      ['2027-03-03', 'Bring dinner'],
      ['2027-03-05', 'Bring dessert'],
      ['2027-03-08', 'Bring dinner'],
      ['2027-03-10', 'Bring dinner'],
      ['2027-03-12', 'Bring dinner'],
    ]);
  });

  it('Pick days: a dot marks a day that already has an opportunity (from the list already loaded)', async () => {
    const other = post({ postId: 'p9', slots: [{ slotId: 'z1', date: '2027-03-10', start: '', end: '', role: 'Help', needed: 1, filled: 0, waiting: 0 }], signups: [] });
    const page = await openLeader({ ...base(), listPosts: { ok: true, posts: [other] } });
    const before = page.calls.length;
    await newForm(page);
    await pickHow(page, 'Pick days');
    for (let i = 0; i < 30 && page.find((n) => n.tagName === 'strong' && /\d{4}$/.test(n.textContent)).textContent !== 'March 2027'; i++) {
      await page.click(page.find((n) => n.attrs['aria-label'] === 'Next month'));
    }
    const day = page.find((n) => n.attrs['data-d'] === '2027-03-10');
    expect(day.children.some((c) => c && c.className === 'gp-dots')).toBe(true);
    expect(day.attrs['aria-label']).toBe('Wednesday, March 10, 1 other opportunity');
    expect(page.find((n) => n.attrs['data-d'] === '2027-03-11').children.some((c) => c && c.className === 'gp-dots')).toBe(false);
    // Tapping days chooses them; × removes one; no new call was needed for the dots.
    await page.click(page.find((n) => n.attrs['data-d'] === '2027-03-11'));
    await page.click(page.find((n) => n.attrs['data-d'] === '2027-03-12'));
    expect(page.findAll((n) => /^gp-drow-t/.test(n.className)).map((n) => n.textContent)).toEqual(['ThuMar 11', 'FriMar 12']);
    await page.click(page.find((n) => n.attrs['aria-label'] === 'Remove Thursday, March 11'));
    expect(page.findAll((n) => /^gp-drow-t/.test(n.className)).map((n) => n.textContent)).toEqual(['FriMar 12']);
    expect(page.calls.slice(before).filter((c) => c[0] === 'listPosts')).toEqual([]);
  });

  describe('editing an existing post round-trips (Review Focus 1)', () => {
    const slotsOf = (over = {}) => [
      { slotId: 'a1', date: '2027-03-01', start: '17:30', end: '', role: 'Bring dinner', needed: 1, filled: 1, waiting: 0, roleNote: '', bringingPrompt: 'What are you bringing?' },
      { slotId: 'a2', date: '2027-03-03', start: '17:30', end: '', role: 'Bring dinner', needed: 1, filled: 0, waiting: 0, roleNote: '', bringingPrompt: 'What are you bringing?' },
      { slotId: 'a3', date: '2027-03-05', start: '17:30', end: '', role: 'Bring dinner', needed: 1, filled: 0, waiting: 0, roleNote: '', bringingPrompt: 'What are you bringing?' },
      { slotId: 'a4', date: '2027-03-05', start: '18:00', end: '', role: 'Clean up', needed: 2, filled: 0, waiting: 0, roleNote: 'Bring gloves', bringingPrompt: '' },
      ...(over.extra || []),
    ];
    const getPost = (slots) => ({ ok: true, post: { postId: 'p1', publicId: 'pub1', organization: 'Bishopric', category: 'service-project', title: 'Test – meals', audiences: ['Sisters'], publicNote: 'Note', privateDetails: '', cutoffHours: 24, status: 'Open', fromRequest: false, slots } });
    const strip = (s) => ({ slotId: s.slotId, date: s.date, start: s.start, end: s.end, role: s.role, needed: s.needed, roleNote: s.roleNote, bringingPrompt: s.bringingPrompt });
    async function openEdit(slots) {
      const listed = post({ slots: slots.map((s) => ({ ...s })), signups: [] });
      const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [listed] }, getPost: getPost(slots), savePost: { ok: true, postId: 'p1', publicUrl: 'https://x.example.test/p' } });
      await page.openPost();
      await page.click(page.find((n) => n.attrs['aria-label'] === 'More actions'));
      await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === 'Edit'));
      return page;
    }

    it('saving with no change sends the same slots with the same slot ids; it opens in Pick days', async () => {
      const slots = slotsOf();
      const page = await openEdit(slots);
      expect(page.find((n) => n.attrs.role === 'radio' && n.attrs['aria-checked'] === 'true').textContent).toBe('Pick days');
      await page.click(page.button('Save changes'));
      const s = saved(page);
      expect(s.mode).toBe('publish');
      expect(s.post.postId).toBe('p1');
      expect(s.post.slots).toEqual(slots.map(strip));
    });

    it('Change on one date keeps every slot id; skipping by × only drops that date', async () => {
      const slots = slotsOf();
      const page = await openEdit(slots);
      const row = () => page.findAll((n) => /^gp-drow( |$)/.test(n.className)).find((r) => r.textContent.includes('Mar 1'));
      await page.click(inside(row(), (n) => n.tagName === 'button' && n.textContent === 'Change'));
      const own = page.find((n) => n.attrs['aria-label'] === 'Roles on Mon, Mar 1');
      const needed = inside(own, (n) => n.tagName === 'input' && n.attrs['aria-label'] === 'How many people');
      needed.value = '3';
      needed.fire('input');
      await page.click(page.find((n) => n.attrs['aria-label'] === 'Remove Wednesday, March 3'));
      await page.click(page.button('Save changes'));
      const out = saved(page).post.slots;
      expect(out.map((x) => [x.slotId, x.date, x.role, String(x.needed)])).toEqual([
        ['a1', '2027-03-01', 'Bring dinner', '3'],
        ['a3', '2027-03-05', 'Bring dinner', '1'],
        ['a4', '2027-03-05', 'Clean up', '2'],
      ]);
    });

    it('"Same as the others" on a date with its own roles keeps the matching slot id', async () => {
      const slots = slotsOf();
      const page = await openEdit(slots);
      const row = page.findAll((n) => /^gp-drow( |$)/.test(n.className)).find((r) => r.textContent.includes('Mar 5'));
      const back = inside(row, (n) => n.tagName === 'button' && n.textContent === 'Same as the others');
      expect(back).toBeTruthy();
      await page.click(back);
      await page.click(page.button('Save changes'));
      expect(saved(page).post.slots.map((x) => [x.slotId, x.date, x.role])).toEqual([
        ['a1', '2027-03-01', 'Bring dinner'],
        ['a2', '2027-03-03', 'Bring dinner'],
        ['a3', '2027-03-05', 'Bring dinner'],
      ]);
    });

    it('a one-date post opens in Once and moving its date keeps its slot ids', async () => {
      const slots = slotsOf().filter((s) => s.date === '2027-03-05');
      const page = await openEdit(slots);
      expect(page.find((n) => n.attrs.role === 'radio' && n.attrs['aria-checked'] === 'true').textContent).toBe('Once');
      await setDate(page, 'gp-once', '2027-03-06');
      await page.click(page.button('Save changes'));
      expect(saved(page).post.slots.map((x) => [x.slotId, x.date, x.role])).toEqual([
        ['a3', '2027-03-06', 'Bring dinner'],
        ['a4', '2027-03-06', 'Clean up'],
      ]);
    });

    it('Copy this post sends no slot ids', async () => {
      const slots = slotsOf();
      const listed = post({ slots: slots.map((s) => ({ ...s })), signups: [] });
      const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [listed] }, getPost: getPost(slots), savePost: { ok: true, postId: 'p2', publicUrl: 'x' } });
      await page.openPost();
      await page.click(page.find((n) => n.attrs['aria-label'] === 'More actions'));
      await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === 'Copy this post'));
      await page.click(page.button('Save draft'));
      const s = saved(page).post;
      expect(s.postId).toBe('');
      expect(s.title).toBe('Copy of Test – meals');
      expect(s.slots.map((x) => x.slotId)).toEqual(['', '', '', '']);
      expect(s.slots.map((x) => x.role)).toEqual(['Bring dinner', 'Bring dinner', 'Bring dinner', 'Clean up']);
    });
  });
});

describe('leader page: a stale link', () => {
  const RELINK = { ok: false, error: 'This leader link has expired or is no longer valid. Ask for a new one.', relink: true };

  it('opening New checks the link: the relink box shows above the form, before anyone types', async () => {
    const answers = { whoami: WHOAMI, listPosts: { ok: true, posts: [] } };
    const page = await openLeader(answers);
    answers.whoami = RELINK;
    // 2.10: asked when no call with the link worked in the last minute (see speed-pages.test.mjs).
    vm.runInContext(
      '(function () { var R = Date; function D() { if (!arguments.length) return new R(R.now() + 61000); return new (Function.prototype.bind.apply(R, [null].concat([].slice.call(arguments))))(); } D.now = function () { return R.now() + 61000; }; D.UTC = R.UTC; D.parse = R.parse; D.prototype = R.prototype; Date = D; })();',
      page.ctx
    );
    await page.click(page.tab('New'));
    const box = page.find((n) => n.id === 'gp-relink');
    expect(box).toBeTruthy();
    expect(box.textContent).toContain('Email me a leader link');
    expect(page.main.children[0]).toBe(box);
    // The form is still there below it.
    expect(page.find((n) => n.id === 'gp-title-in')).toBeTruthy();
  });

  it('a save answered with relink keeps what was typed (dates and roles too) and shows the box', async () => {
    const answers = { whoami: WHOAMI, listPosts: { ok: true, posts: [] }, savePost: RELINK };
    const page = await openLeader(answers);
    await newForm(page);
    await everyMonWedFri(page);
    setRole(page.find((n) => n.attrs['aria-label'] === 'Roles on every date'), 'Bring dinner');
    await page.click(page.button('Save draft'));
    expect(page.find((n) => n.id === 'gp-relink')).toBeTruthy();
    expect(page.find((n) => n.id === 'gp-title-in').value).toBe('Test – meals');
    expect(page.find((n) => n.id === 'gp-from').value).toBe('2027-03-01');
    expect(page.findAll((n) => /^gp-drow-t/.test(n.className))).toHaveLength(6);
    expect(inside(page.find((n) => n.attrs['aria-label'] === 'Roles on every date'), (n) => n.attrs.placeholder === 'e.g. Bring dinner').value).toBe('Bring dinner');
  });

  it('coming back to the page checks the link at most once a minute', async () => {
    const answers = { whoami: WHOAMI, listPosts: { ok: true, posts: [] } };
    const page = await openLeader(answers);
    const whoamis = () => page.calls.filter((c) => c[0] === 'whoami').length;
    expect(whoamis()).toBe(1);
    await page.focus();
    expect(whoamis()).toBe(1); // just loaded: no second check within the minute
  });
});

// ---------- 2.4: Volunteers for every leader, the pre-approve list ----------
// 2.10.1 (decision 35): one line per volunteer that opens; chips wrap; no Sort.

const SU = (title, date, over = {}) => ({ title, date, start: '', role: 'Helper', status: 'confirmed', child: '', ...over });
const VOL = (over) => ({ vid: 'v-' + over.name.split(' ')[0].toLowerCase(), upcomingCount: 1, firstSignup: { title: 'Meals', date: '2026-12-02' }, children: [], upcoming: [], past: [], ...over });
const TWELVE_PAST = Array.from({ length: 12 }, (_, i) => SU('Moving day ' + (i + 1), '2026-11-' + String(20 - i).padStart(2, '0')));
// In the answer's own order (needs approval first, then email not confirmed, then the rest).
const ANY_LEADER = {
  ok: true,
  canSeeEmails: false,
  canAct: false,
  volunteers: [
    VOL({ name: 'Marcus Example', status: 'needs_approval', upcoming: [SU('Meals', '2026-12-02', { start: '17:00', role: 'Bring a meal', status: 'waiting_approval' })] }),
    VOL({ name: 'Jonah Example', status: 'email_not_confirmed', upcomingCount: 0, upcoming: [SU('Meals', '2026-12-04', { role: 'Set up', status: 'waiting_email' })] }),
    VOL({
      name: 'Ruth Example',
      status: 'approved',
      children: ['Ana', 'Mateo'],
      firstSignup: { title: 'Nativity set-up', date: '2026-12-12' },
      upcoming: [SU('Nativity set-up', '2026-12-12'), SU('Primary activity', '2026-12-13', { start: '10:00', status: 'waiting_approval', child: 'Ana' })],
      past: [SU('Meals', '2026-11-20', { start: '17:00', role: 'Bring a meal' })],
    }),
    VOL({ name: 'Felix Example', status: 'declined', upcomingCount: 0, firstSignup: { title: 'Moving', date: '2026-11-20' }, past: TWELVE_PAST }),
    VOL({ name: 'Wendell Example', status: 'revoked', upcomingCount: 0, firstSignup: null }),
    VOL({ name: 'Grace Example', status: 'leader', upcoming: [SU('Meals', '2026-12-02')] }),
  ],
};
const BISHOPRIC = {
  ...ANY_LEADER,
  canSeeEmails: true,
  canAct: true,
  volunteers: ANY_LEADER.volunteers.map((v) => ({
    ...v,
    email: v.name.split(' ')[0].toLowerCase() + '@example.test',
    decidedBy: v.status === 'approved' ? 'Pre-approve list' : v.status === 'declined' || v.status === 'revoked' ? 'Bishop Example' : '',
    decidedAt: v.decidedBy ? '2026-11-20 10:00' : '',
    actions: { needs_approval: ['approve', 'decline'], approved: ['revoke'], declined: ['undo'], revoked: ['undo'] }[v.status] || [],
  })),
};
const vrows = (page) => page.findAll((n) => n.className === 'gp-vrow');
const vname = (row) => row.all().find((n) => n.className === 'gp-vname').textContent;
const vhead = (row) => row.all().find((n) => n.className === 'gp-vhead');
const vpanel = (row) => row.all().find((n) => n.className === 'gp-vpanel');
const vrow = (page, name) => vrows(page).find((r) => vname(r) === name);
const panelButtons = (row) => vpanel(row).all().filter((n) => n.tagName === 'button').map((n) => n.textContent);
const entries = (row, label) => {
  const ul = vpanel(row).all().find((n) => n.tagName === 'ul' && n.attrs['aria-label'] === label);
  return ul ? ul.children.map((li) => li.textContent) : null;
};
async function openRow(page, name) {
  await page.click(vhead(vrow(page, name)));
  return vrow(page, name);
}
const NOT_BISHOPRIC = { ...WHOAMI, access: { ...WHOAMI.access, isBishopric: false, canApprove: false } };

describe('leader page: Volunteers (2.4, 2.10.1)', () => {
  it('no Sort control; the chips wrap', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, listVolunteers: ANY_LEADER });
    await page.click(page.tab('Volunteers'));
    expect(page.find((n) => n.id === 'gp-vsort')).toBeUndefined();
    expect(page.find((n) => n.tagName === 'select')).toBeUndefined();
    expect(page.main.textContent).not.toMatch(/\bSort\b/);
    const chips = page.find((n) => n.className === 'gp-vfilters');
    expect(chips.children.map((b) => b.textContent)).toEqual(['All', 'Approved', 'Needs approval', 'Email not confirmed', 'Declined or revoked', 'Leaders']);
    // The tab's own CSS lives in leader.html (gp.css is untouched): the chips wrap, never scroll.
    const html = buildPage('leader');
    const own = html.slice(html.indexOf('<style id="gp-leader-css">'));
    expect(own).toMatch(/\.gp-vfilters\s*\{[^}]*flex-wrap:\s*wrap/);
    expect(own).toMatch(/\.gp-vfilters\s*\{[^}]*overflow-x:\s*visible/);
  });

  it('a long email shortens with an ellipsis; a long name wraps; the mark and the chevron never shrink', () => {
    const html = buildPage('leader');
    const own = html.slice(html.indexOf('<style id="gp-leader-css">'), html.indexOf('</style>', html.indexOf('<style id="gp-leader-css">')));
    const rule = (sel) => (new RegExp(sel.replace(/[.*]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(own) || [])[1] || '';
    const mail = rule('#gp-vlist .gp-vmail');
    for (const d of ['flex: 1', 'min-width: 0', 'overflow: hidden', 'text-overflow: ellipsis', 'white-space: nowrap']) expect(mail).toContain(d);
    // Review round 1: the name may shrink (and wraps, never an ellipsis) so the row never overflows.
    const name = rule('#gp-vlist .gp-vname');
    expect(name).toContain('flex: 0 1 auto');
    expect(name).toContain('min-width: 0');
    expect(name).toContain('overflow-wrap: anywhere');
    expect(name).not.toContain('flex: none');
    expect(name).not.toContain('max-width');
    expect(name).not.toContain('ellipsis');
    expect(rule('#gp-vlist .gp-vchev')).toContain('flex: none');
    expect(rule('#gp-vlist .gp-vhead .gp-chip')).toContain('flex: none');
    expect(rule('#gp-vlist .gp-vhead')).toContain('flex-wrap: nowrap');
  });

  it('one line per volunteer, in the answer\'s order; panels closed; no emails, who decided or actions for any leader', async () => {
    const page = await openLeader({ whoami: NOT_BISHOPRIC, listPosts: { ok: true, posts: [] }, listVolunteers: ANY_LEADER });
    await page.click(page.tab('Volunteers'));
    expect(page.calls.some((c) => c[0] === 'listVolunteers')).toBe(true);
    const rows = vrows(page);
    // Kept in the answer's order, not re-sorted by name.
    expect(rows.map((r) => [vname(r), chipOf(r).textContent])).toEqual([
      ['Marcus Example', 'Needs approval'],
      ['Jonah Example', 'Email not confirmed'],
      ['Ruth Example', 'Approved'],
      ['Felix Example', 'Declined'],
      ['Wendell Example', 'Revoked'],
      ['Grace Example', 'Leader'],
    ]);
    // Red Declined and Revoked for every leader.
    expect(chipOf(rows[3]).className).toBe('gp-chip gp-chip-bad');
    expect(chipOf(rows[4]).className).toBe('gp-chip gp-chip-bad');
    for (const r of rows) {
      const head = vhead(r);
      const panel = vpanel(r);
      expect(head.tagName).toBe('button');
      expect(head.attrs.type).toBe('button');
      expect(head.attrs['aria-expanded']).toBe('false');
      expect(head.attrs['aria-controls']).toBe(panel.id);
      expect(panel.hidden).toBe(true);
      expect(head.textContent).toBe(vname(r) + chipOf(r).textContent);
    }
    for (const t of ['coming up', 'first:', 'First sign-up', 'decided by', 'approved by', 'Upcoming', 'Past']) expect(page.main.textContent).not.toContain(t);
    expect(page.find((n) => n.className === 'gp-vkids')).toBeUndefined();
    expect(page.main.textContent).not.toContain('@example.test');
    expect(page.main.textContent).not.toContain('Pre-approve list');
    expect(page.calls.some((c) => c[0] === 'preapproveCount')).toBe(false);
    // Opened, any leader sees the sign-ups and children, but no buttons or who decided.
    const ruth = await openRow(page, 'Ruth Example');
    expect(panelButtons(ruth)).toEqual([]);
    expect(vpanel(ruth).textContent).toContain('Children: Ana, Mateo');
    expect(vpanel(ruth).textContent).not.toContain('approved by');
    expect(vpanel(ruth).textContent).not.toContain('@');
    expect(vpanel(ruth).textContent).not.toContain('Email:');
  });

  it('opening a row shows upcoming then past, waiting marked, one open at a time', async () => {
    const page = await openLeader({ whoami: NOT_BISHOPRIC, listPosts: { ok: true, posts: [] }, listVolunteers: ANY_LEADER });
    await page.click(page.tab('Volunteers'));
    let ruth = await openRow(page, 'Ruth Example');
    expect(vhead(ruth).attrs['aria-expanded']).toBe('true');
    expect(vpanel(ruth).hidden).toBe(false);
    expect(entries(ruth, 'Upcoming sign-ups')).toEqual([
      'Nativity set-up — Sat, Dec 12 · Helper',
      'Primary activity — Sun, Dec 13, 10:00 AM · Helper · for Ana · waiting for approval',
    ]);
    expect(entries(ruth, 'Past sign-ups')).toEqual(['Meals — Fri, Nov 20, 5:00 PM · Bring a meal']);
    const text = vpanel(ruth).textContent;
    expect(text.indexOf('Upcoming')).toBeLessThan(text.indexOf('Past'));
    expect(text).toContain('First sign-up: Nativity set-up, Sat, Dec 12');
    // Opening another closes the first.
    const marcus = await openRow(page, 'Marcus Example');
    ruth = vrow(page, 'Ruth Example');
    expect(vhead(ruth).attrs['aria-expanded']).toBe('false');
    expect(vpanel(ruth).hidden).toBe(true);
    expect(vhead(marcus).attrs['aria-expanded']).toBe('true');
    expect(entries(marcus, 'Upcoming sign-ups')).toEqual(['Meals — Wed, Dec 2, 5:00 PM · Bring a meal · waiting for approval']);
    const jonah = await openRow(page, 'Jonah Example');
    expect(entries(jonah, 'Upcoming sign-ups')).toEqual(['Meals — Fri, Dec 4 · Set up · email not confirmed']);
    // Tapping the open one closes it.
    await page.click(vhead(jonah));
    expect(vhead(vrow(page, 'Jonah Example')).attrs['aria-expanded']).toBe('false');
    expect(vpanel(vrow(page, 'Jonah Example')).hidden).toBe(true);
  });

  it('past shows 10 then Show all', async () => {
    const page = await openLeader({ whoami: NOT_BISHOPRIC, listPosts: { ok: true, posts: [] }, listVolunteers: ANY_LEADER });
    await page.click(page.tab('Volunteers'));
    const felix = await openRow(page, 'Felix Example');
    expect(entries(felix, 'Past sign-ups')).toHaveLength(10);
    expect(entries(felix, 'Past sign-ups')[0]).toBe('Moving day 1 — Fri, Nov 20 · Helper');
    const more = vpanel(felix).all().find((n) => n.tagName === 'button' && n.textContent === 'Show all (12)');
    expect(more).toBeTruthy();
    const before = page.calls.length;
    await page.click(more);
    const after = vrow(page, 'Felix Example');
    expect(entries(after, 'Past sign-ups')).toHaveLength(12);
    expect(page.calls.length).toBe(before); // local: no call
    expect(vpanel(after).all().some((n) => n.tagName === 'button' && /^Show all/.test(n.textContent))).toBe(false);
    expect(entries(after, 'Upcoming sign-ups')).toBeNull();
  });

  it('no sign-ups you can see', async () => {
    const page = await openLeader({ whoami: NOT_BISHOPRIC, listPosts: { ok: true, posts: [] }, listVolunteers: ANY_LEADER });
    await page.click(page.tab('Volunteers'));
    const w = await openRow(page, 'Wendell Example');
    expect(vpanel(w).textContent).toContain('No sign-ups you can see.');
    expect(vpanel(w).textContent).not.toContain('Upcoming');
    expect(vpanel(w).textContent).not.toContain('undefined');
    const r = await openRow(page, 'Ruth Example');
    expect(vpanel(r).textContent).not.toContain('No sign-ups you can see.');
  });

  it('bishopric or approver: the email on the line; who decided and the actions inside the opened row; Approve calls decideVolunteer', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, listVolunteers: BISHOPRIC, decideVolunteer: { ok: true, message: 'Approved.' } });
    await page.click(page.tab('Volunteers'));
    const ruth0 = vrow(page, 'Ruth Example');
    expect(vhead(ruth0).textContent).toBe('Ruth ExampleApprovedruth@example.test');
    expect(vhead(ruth0).all().find((n) => n.className === 'gp-vmail').textContent).toBe('ruth@example.test');
    // Closed rows carry no action buttons at all.
    expect(vrows(page).flatMap((r) => vpanel(r).all().filter((n) => n.tagName === 'button'))).toEqual([]);
    expect((await openRow(page, 'Marcus Example')) && panelButtons(vrow(page, 'Marcus Example'))).toEqual(['Approve', 'Decline']);
    expect(panelButtons(await openRow(page, 'Ruth Example'))).toEqual(['Revoke']);
    expect(vpanel(vrow(page, 'Ruth Example')).textContent).toContain('approved by Pre-approve list');
    // Review round 1: the full address in the opened row (the line may shorten it to "…").
    const addr = vpanel(vrow(page, 'Ruth Example')).all().find((n) => n.className === 'gp-vmeta gp-vaddr');
    expect(addr.textContent).toBe('Email: ruth@example.test');
    expect(panelButtons(await openRow(page, 'Felix Example'))).toEqual(['Show all (12)', 'Undo decline']);
    expect(panelButtons(await openRow(page, 'Wendell Example'))).toEqual(['Undo revoke']);
    expect(panelButtons(await openRow(page, 'Grace Example'))).toEqual([]);
    const marcus = await openRow(page, 'Marcus Example');
    await page.click(vpanel(marcus).all().find((n) => n.tagName === 'button' && n.textContent === 'Approve'));
    expect(page.calls.find((c) => c[0] === 'decideVolunteer')[1]).toEqual({ vid: 'v-marcus', decision: 'approve', k: 'leaderlink' });
    expect(page.main.textContent).toContain('Approved.');
    // The list is drawn again; the row that was open is open again while it is shown.
    expect(vhead(vrow(page, 'Marcus Example')).attrs['aria-expanded']).toBe('true');
  });

  it('after an action the volunteer may be filtered out: nothing throws, and the open row is forgotten', async () => {
    let approved = false;
    const answer = () => (approved ? { ...BISHOPRIC, volunteers: BISHOPRIC.volunteers.map((v) => (v.vid === 'v-marcus' ? { ...v, status: 'approved', actions: ['revoke'] } : v)) } : BISHOPRIC);
    const page = await openLeader({
      whoami: WHOAMI,
      listPosts: { ok: true, posts: [] },
      listVolunteers: answer,
      decideVolunteer: () => {
        approved = true;
        return { ok: true, message: 'Approved.' };
      },
    });
    await page.click(page.tab('Volunteers'));
    await page.click(page.button('Needs approval'));
    const marcus = await openRow(page, 'Marcus Example');
    await page.click(vpanel(marcus).all().find((n) => n.tagName === 'button' && n.textContent === 'Approve'));
    expect(page.main.textContent).toContain('Approved.');
    expect(vrow(page, 'Marcus Example')).toBeUndefined();
    await page.click(page.button('All'));
    expect(vhead(vrow(page, 'Marcus Example')).attrs['aria-expanded']).toBe('false');
    expect(vpanel(vrow(page, 'Marcus Example')).hidden).toBe(true);
  });

  it('search (children too) and the status filter keep the open row while it is shown', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, listVolunteers: ANY_LEADER });
    await page.click(page.tab('Volunteers'));
    await openRow(page, 'Ruth Example');
    const q = page.find((n) => n.id === 'gp-vq');
    q.value = 'mate';
    q.fire('input');
    expect(vrows(page).map(vname)).toEqual(['Ruth Example']);
    expect(vhead(vrow(page, 'Ruth Example')).attrs['aria-expanded']).toBe('true');
    q.value = '';
    q.fire('input');
    await page.click(page.button('Declined or revoked'));
    expect(vrows(page).map(vname)).toEqual(['Felix Example', 'Wendell Example']);
    expect(page.main.textContent).toContain('2 of 6 people');
    await page.click(page.button('All'));
    expect(vhead(vrow(page, 'Ruth Example')).attrs['aria-expanded']).toBe('false');
  });

  it('an answer without the lists (a script before 2.10.1) still opens: the count, details and actions, no "undefined"', async () => {
    const strip = (v) => {
      const { upcoming, past, ...rest } = v;
      return rest;
    };
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, listVolunteers: { ...BISHOPRIC, volunteers: BISHOPRIC.volunteers.map(strip) } });
    await page.click(page.tab('Volunteers'));
    const ruth = await openRow(page, 'Ruth Example');
    const text = vpanel(ruth).textContent;
    expect(text).toContain('1 coming up');
    expect(text).toContain('First sign-up: Nativity set-up, Sat, Dec 12');
    expect(text).not.toContain('No sign-ups you can see.');
    expect(text).not.toContain('undefined');
    expect(panelButtons(ruth)).toEqual(['Revoke']);
  });

  it("Sam's live 2.3.3 script: listVolunteers is unknown, so the bishopric's old list is used", async () => {
    const page = await openLeader({
      whoami: WHOAMI,
      listPosts: { ok: true, posts: [] },
      listVolunteers: { ok: false, error: 'Not found.' },
      volunteers: { ok: true, volunteers: [
        { email: 'a@example.test', name: 'A Person', status: 'Declined', decidedBy: 'Bishop Example', decidedAt: '2026-12-01 10:00', emailConfirmed: true, firstPost: 'Meals' },
        { email: 'b@example.test', name: 'B Person', status: 'Approved', decidedBy: 'Sister Example', decidedAt: '2026-12-01 10:00', emailConfirmed: true, firstPost: 'Meals' },
        { email: 'c@example.test', name: 'C Person', status: 'Pending', decidedBy: '', decidedAt: '', emailConfirmed: false, firstPost: 'Meals' },
      ] },
      bishopric: { ok: true, message: 'Undone.' },
    });
    await page.click(page.tab('Volunteers'));
    expect(vrows(page).map((r) => [vname(r), chipOf(r).textContent])).toEqual([
      ['A Person', 'Declined'],
      ['B Person', 'Approved'],
      ['C Person', 'Email not confirmed'],
    ]);
    const buttons = [];
    for (const name of ['A Person', 'B Person', 'C Person']) buttons.push(panelButtons(await openRow(page, name)));
    expect(buttons).toEqual([['Undo decline'], ['Revoke'], []]);
    const a = await openRow(page, 'A Person');
    const text = vpanel(a).textContent;
    expect(text).toContain('First sign-up: Meals');
    expect(text).toContain('decided by Bishop Example, 2026-12-01 10:00');
    expect(text).not.toContain('undefined');
    expect(text).not.toContain('No sign-ups you can see.');
    await page.click(vpanel(a).all().find((n) => n.tagName === 'button' && n.textContent === 'Undo decline'));
    expect(page.calls.find((c) => c[0] === 'bishopric')[1]).toEqual({ email: 'a@example.test', decision: 'undo', k: 'leaderlink' });
  });

  it('the pre-approve list: only with canManagePreapprove; paste, Add, the total, Clear with a confirm; addresses never shown back', async () => {
    let pasted = null;
    const page = await openLeader({
      whoami: { ...WHOAMI, access: { ...WHOAMI.access, isApprover: true, canManagePreapprove: true } },
      listPosts: { ok: true, posts: [] },
      listVolunteers: BISHOPRIC,
      preapproveCount: { ok: true, total: 3, canManage: true },
      preapproveAdd: (d) => {
        pasted = d.emails;
        return { ok: true, added: 2, already: 1, invalid: 1, total: 5 };
      },
      preapproveClear: { ok: true, removed: 5 },
    });
    await page.click(page.tab('Volunteers'));
    const box = page.find((n) => n.className === 'gp-preapprove');
    expect(box.textContent).toContain('Pre-approve list');
    expect(box.textContent).toContain('3 addresses are on the list.');
    const paste = page.find((n) => n.id === 'gp-pre-paste');
    paste.value = 'new.one@example.test, new.two@example.test\nold@example.test; not-an-email';
    await page.click(page.button('Add'));
    expect(pasted).toBe('new.one@example.test, new.two@example.test\nold@example.test; not-an-email');
    expect(paste.value).toBe('');
    expect(box.textContent).toContain('Added 2. Already on the list: 1. Not an email address: 1.');
    expect(box.textContent).toContain('5 addresses are on the list.');
    expect(box.textContent).not.toContain('new.one@example.test');
    await page.click(page.button('Clear the list'));
    expect(page.calls.some((c) => c[0] === 'preapproveClear')).toBe(true);
    expect(box.textContent).toContain('0 addresses are on the list.');
  });
});

// ---------- against the real script (2.4 on main) ----------

describe('leader page against the real script answers (2.4)', () => {
  const NEW = 'brother.new@example.test';
  const LATE = 'sister.late@example.test';
  const plain = (x) => JSON.parse(JSON.stringify(x));
  const linkFor = (gp, email) => gp.issueToken_('leader', email, '2027-01-01 00:00');

  function setup() {
    const gp = loadPortal({ seed: true });
    seedPost(gp, {}, [
      { 'Slot id': 'm1', Date: '2026-12-03', Needed: 1 },
      { 'Slot id': 'm2', Date: '2026-12-04', Needed: 5 },
    ]);
    gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm2', name: 'Brother New', email: NEW });
    const t = new RegExp('confirm[^\\s"]*#t=([0-9a-f]{64})').exec(gp.fakes.mail.sent.find((m) => m.to === NEW).body)[1];
    expect(plain(gp.apiConfirm_({ t })).ok).toBe(true);
    gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm2', name: 'Sister Late', email: LATE });
    gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm1', name: 'Approved Volunteer', email: 'brother.volunteer@example.test' });
    gp.gpBegin_();
    return gp;
  }
  const realCall = (gp) => (action, data) => {
    gp.gpBegin_();
    return plain(gp.gpApi({ ...data, action }));
  };

  it('a post: marks from volunteerStatus, Approve / Decline where canDecide; Volunteers without emails for an Org editor', async () => {
    const gp = setup();
    const k = linkFor(gp, 'sister.example@example.test');
    const page = await openLeader({}, { hash: '#k=' + k, call: realCall(gp) });
    await page.openPost('Meals for the Sample family');
    const listed = plain(gp.apiListPosts_({ k })).posts[0].signups;
    expect(listed.map((s) => s.volunteerStatus)).toEqual(['needs_approval', 'email_not_confirmed', 'approved']);
    const rows = personRows(page).filter((r) => chipOf(r));
    expect(rows.map((r) => [r.children[0].textContent, chipOf(r).textContent])).toEqual([
      ['Approved Volunteer', 'Approved'],
      ['Brother New', 'Needs approval'],
      ['Sister Late', 'Email not confirmed'],
    ]);
    expect(rowButtons(rows[1]).slice(0, 2)).toEqual(['Approve', 'Decline']);
    await page.click(page.tab('Volunteers'));
    const vs = plain(gp.apiListVolunteers_({ k }));
    expect(vs.canSeeEmails).toBe(false);
    expect(vrows(page).length).toBe(vs.volunteers.length);
    expect(vrows(page).map((r) => chipOf(r).textContent)).toContain('Needs approval');
    expect(page.findAll((n) => n.className === 'gp-vrow').some((r) => r.textContent.includes('@'))).toBe(false);
    expect(page.find((n) => n.className === 'gp-preapprove')).toBeUndefined();
    // 2.10.1: opened, the row shows the sign-up on her organization's post, still no address or buttons.
    const opened = await openRow(page, 'Brother New');
    expect(entries(opened, 'Upcoming sign-ups')).toEqual(['Meals for the Sample family — Fri, Dec 4, 5:00 PM · Bring a meal · waiting for approval']);
    expect(opened.textContent).not.toContain('@');
    expect(panelButtons(opened)).toEqual([]);
  });

  it('the bishop: Volunteers with emails and actions, and approving there works', async () => {
    const gp = setup();
    const k = linkFor(gp, 'bishop.example@example.test');
    const page = await openLeader({}, { hash: '#k=' + k, call: realCall(gp) });
    await page.click(page.tab('Volunteers'));
    expect(vhead(vrow(page, 'Brother New')).textContent).toContain(NEW);
    const row = await openRow(page, 'Brother New');
    expect(panelButtons(row)).toEqual(['Approve', 'Decline']);
    expect(page.find((n) => n.className === 'gp-preapprove')).toBeTruthy();
    await page.click(vpanel(row).all().find((n) => n.tagName === 'button' && n.textContent === 'Approve'));
    expect(gp.fakes.spreadsheet.rowsOf('Volunteers').find((v) => v.Email === NEW).Status).toBe('Approved');
    expect(chipOf(vrows(page).find((r) => vname(r) === 'Brother New')).textContent).toBe('Approved');
  });
});

// ---------- 2.7 (decision 29): the Forms tab ----------

const FORMS = [
  { id: 'moving', name: 'Moving help', icon: '🚚', url: 'https://forms.example.test/short-moving', ready: true },
  { id: 'meal-baby-request', name: 'Meals for New Moms & Dads', icon: '🍼', url: 'https://forms.example.test/short-baby', ready: true },
  { id: 'christmas', name: 'Christmas help', icon: '🎄', url: '', ready: false },
];
const FORMS_HINT = "Send a form only after you've talked with the member. Their answers come to you and the people this kind notifies.";
const formRows = (page) => page.findAll((n) => /\bgp-form-row\b/.test(n.className));
const darkCount = (qr) => qr.modules.reduce((n, r) => n + r.filter(Boolean).length, 0);
/** Records every canvas the page makes. */
function watchCanvases(page) {
  const made = [];
  const make = page.ctx.document.createElement;
  page.ctx.document.createElement = (tag) => {
    const n = make(tag);
    if (tag === 'canvas') made.push(n);
    return n;
  };
  return made;
}

describe('leader page: the Forms tab (2.7)', () => {
  async function openForms(answer = { ok: true, forms: FORMS }, who = WHOAMI) {
    const page = await openLeader({ whoami: who, listPosts: { ok: true, posts: [] }, listForms: answer });
    await page.click(page.tab('Forms'));
    return page;
  }

  it('every leader has it: each form with its icon, name, Copy link and QR code; a not-ready form says so; the hint under the list', async () => {
    const coord = { ...WHOAMI, access: { ...WHOAMI.access, isBishopric: false, isCouncil: false, canApprove: false } };
    const page = await openForms(undefined, coord);
    expect(page.calls.filter((c) => c[0] === 'listForms')).toHaveLength(1);
    expect(page.find((n) => n.tagName === 'h1').textContent).toBe('Request forms');
    const rows = formRows(page);
    expect(rows.map((r) => r.all().find((n) => n.tagName === 'strong').textContent)).toEqual(['Moving help', 'Meals for New Moms & Dads', 'Christmas help']);
    expect(rows[0].textContent).toContain('🚚');
    expect(rowButtons(rows[0])).toEqual(['Copy link', 'QR code']);
    expect(rowButtons(rows[1])).toEqual(['Copy link', 'QR code']);
    expect(rowButtons(rows[2])).toEqual([]);
    expect(rows[2].textContent).toContain('Form not ready: run Set up');
    const hint = page.find((n) => n.tagName === 'p' && n.textContent === FORMS_HINT);
    expect(hint).toBeTruthy();
    const all = page.main.all();
    expect(all.indexOf(hint)).toBeGreaterThan(all.indexOf(rows[2])); // under the list
    expect(all.some((n) => n.tagName === 'img')).toBe(false); // no picture from anywhere else
  });

  it('Copy link copies the form link', async () => {
    const page = await openForms();
    await page.click(formRows(page)[1].all().find((n) => n.tagName === 'button' && n.textContent === 'Copy link'));
    expect(page.ctx.copied).toEqual(['https://forms.example.test/short-baby']);
  });

  it('QR code opens a large code drawn in the page from the link, with the link, Download, Print and Close', async () => {
    const page = await openForms();
    await page.click(formRows(page)[0].all().find((n) => n.textContent === 'QR code'));
    const view = page.find((n) => n.attrs.role === 'dialog');
    expect(view.attrs['aria-modal']).toBe('true');
    expect(view.attrs['aria-label']).toBe('QR code: Moving help');
    expect(view.textContent).toContain('Moving help');
    expect(view.textContent).toContain('https://forms.example.test/short-moving');
    const qr = page.ctx.GPQR.encode('https://forms.example.test/short-moving', { ecc: 'M', border: 4 });
    const svg = view.all().find((n) => n.tagName === 'svg');
    expect(svg.attrs.viewBox).toBe(`0 0 ${qr.size} ${qr.size}`);
    expect(svg.attrs.role).toBe('img');
    const path = svg.all().find((n) => n.tagName === 'path');
    expect((path.attrs.d.match(/M/g) || []).length).toBe(darkCount(qr));
    expect(rowButtons(view)).toEqual(['Download', 'Print', 'Close']);
    // While it is open, printing prints only the code (the print CSS keys on this class).
    expect(page.main.className).toContain('gp-print-qr');
  });

  it('Download makes a PNG of the code (white margin, black modules) and saves it under the form name', async () => {
    const page = await openForms();
    await page.click(formRows(page)[1].all().find((n) => n.textContent === 'QR code'));
    const canvases = watchCanvases(page);
    const view = page.find((n) => n.attrs.role === 'dialog');
    await page.click(view.all().find((n) => n.tagName === 'button' && n.textContent === 'Download'));
    const a = view.all().find((n) => n.tagName === 'a' && n.attrs.download);
    expect(a.attrs.download).toBe('meals-for-new-moms-dads-qr.png');
    expect(a.attrs.href).toBe('data:image/png;base64,RkFLRQ==');
    expect(a.clicks).toBe(1);
    expect(canvases).toHaveLength(1);
    const c = canvases[0];
    const qr = page.ctx.GPQR.encode('https://forms.example.test/short-baby', { ecc: 'M', border: 4 });
    const fills = c.ctx.fills;
    expect(fills[0].slice(0, 5)).toEqual(['#ffffff', 0, 0, c.width, c.height]);
    expect(c.width).toBe(c.height);
    expect(c.width).toBeGreaterThanOrEqual(600);
    expect(c.width % qr.size).toBe(0);
    expect(fills.slice(1).every((f) => f[0] === '#000000')).toBe(true);
    expect(fills.length - 1).toBe(darkCount(qr));
  });

  it('Print prints; Close and Escape close the code and clear the print mode', async () => {
    const page = await openForms();
    await page.click(formRows(page)[0].all().find((n) => n.textContent === 'QR code'));
    let view = page.find((n) => n.attrs.role === 'dialog');
    await page.click(view.all().find((n) => n.tagName === 'button' && n.textContent === 'Print'));
    expect(page.window.printed).toBe(1);
    await page.click(view.all().find((n) => n.tagName === 'button' && n.textContent === 'Close'));
    expect(page.find((n) => n.attrs.role === 'dialog')).toBeUndefined();
    expect(page.main.className).not.toContain('gp-print-qr');
    await page.click(formRows(page)[0].all().find((n) => n.textContent === 'QR code'));
    view = page.find((n) => n.attrs.role === 'dialog');
    view.fire('keydown', { key: 'Escape' });
    await page.settle();
    expect(page.find((n) => n.attrs.role === 'dialog')).toBeUndefined();
    expect(page.main.className).not.toContain('gp-print-qr');
  });

  it('a browser without a canvas gets a plain message instead of a download', async () => {
    const page = await openForms();
    await page.click(formRows(page)[0].all().find((n) => n.textContent === 'QR code'));
    const view = page.find((n) => n.attrs.role === 'dialog');
    const make = page.ctx.document.createElement;
    page.ctx.document.createElement = (tag) => (tag === 'canvas' ? make('div') : make(tag));
    await page.click(view.all().find((n) => n.tagName === 'button' && n.textContent === 'Download'));
    expect(view.textContent).toContain("can't make the picture");
    expect(view.all().some((n) => n.tagName === 'a' && n.attrs.download)).toBe(false);
  });

  it('no forms yet, or an error: a clear line, no crash', async () => {
    const none = await openForms({ ok: true, forms: [] });
    expect(none.main.textContent).toContain('No request forms yet');
    expect(none.main.textContent).toContain(FORMS_HINT);
    const bad = await openForms({ ok: false, error: 'Busy, please try again.' });
    expect(bad.main.textContent).toContain('Busy, please try again.');
  });

  it('against the real script: the Forms tab lists the ward forms with their short links', async () => {
    const gp = loadPortal({ seed: true });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpBegin_();
    const k = gp.issueToken_('leader', 'sister.helper@example.test', '2027-01-01 00:00');
    const real = (action, data) => {
      gp.gpBegin_();
      return JSON.parse(JSON.stringify(gp.gpApi({ ...data, action })));
    };
    const page = await openLeader({}, { hash: '#k=' + k, call: real });
    await page.click(page.tab('Forms'));
    const want = JSON.parse(JSON.stringify(gp.apiListForms_({ k }))).forms;
    expect(want.length).toBeGreaterThan(3);
    const rows = formRows(page);
    expect(rows.map((r) => r.all().find((n) => n.tagName === 'strong').textContent)).toEqual(want.map((f) => f.name));
    await page.click(rows[0].all().find((n) => n.textContent === 'Copy link'));
    expect(page.ctx.copied).toEqual([want[0].url]);
    expect(want[0].url).toMatch(/^https:\/\/forms\.example\.test\/short-/);
  });
});

// ---------- 2.9.2 (decision 33): every button that waits on the script says so ----------

function deferred() {
  let resolve;
  const promise = new Promise((a) => {
    resolve = a;
  });
  return { promise, resolve };
}

describe('leader page: buttons show they are working (2.9.2)', () => {
  const ready = async (page) => {
    await newForm(page);
    await everyMonWedFri(page);
    setRole(page.find((n) => n.attrs['aria-label'] === 'Roles on every date'), 'Bring dinner');
  };

  it('Publish: "Publishing…" with Save draft held too; a second press, Enter on it or Save draft sends nothing; then the page moves on', async () => {
    const d = deferred();
    const answers = { whoami: WHOAMI, listPosts: { ok: true, posts: [] }, savePost: () => d.promise };
    const page = await openLeader(answers);
    await ready(page);
    const publish = page.button('Publish');
    const draft = page.button('Save draft');
    await page.click(publish);
    expect(publish.disabled).toBe(true);
    expect(publish.textContent).toBe('Publishing…');
    expect(publish.getAttribute('aria-busy')).toBe('true');
    expect(draft.disabled).toBe(true);
    // Enter on a focused button is its click; the other save button does nothing either.
    await page.click(publish);
    await page.click(draft);
    expect(page.calls.filter((c) => c[0] === 'savePost')).toHaveLength(1);
    d.resolve({ ok: true, postId: 'pnew', publicUrl: 'https://x.example.test/p' });
    await page.settle();
    expect(page.main.textContent).toContain('Published. Share this link: https://x.example.test/p');
    expect(publish.textContent).toBe('Publish');
    expect(publish.disabled).toBe(false);
    expect(draft.disabled).toBe(false);
  });

  it('Save draft says "Saving…"', async () => {
    const d = deferred();
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, savePost: () => d.promise });
    await ready(page);
    const draft = page.button('Save draft');
    await page.click(draft);
    expect(draft.textContent).toBe('Saving…');
    expect(page.button('Publish').disabled).toBe(true);
    d.resolve({ ok: true, postId: 'pnew', publicUrl: '' });
    await page.settle();
  });

  it('a save answered with relink gives the button back, form and all, even when the page is not redrawn', async () => {
    const RELINK = { ok: false, error: 'This leader link has expired or is no longer valid. Ask for a new one.', relink: true };
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, savePost: RELINK });
    await ready(page);
    await page.click(page.button('Publish'));
    expect(page.find((n) => n.id === 'gp-relink')).toBeTruthy();
    // The relink box is already up: this time call() throws { handled: true } and nothing redraws.
    const publish = page.button('Publish');
    await page.click(publish);
    expect(page.calls.filter((c) => c[0] === 'savePost')).toHaveLength(2);
    expect(page.button('Publish')).toBe(publish);
    expect(publish.disabled).toBe(false);
    expect(publish.textContent).toBe('Publish');
    expect(publish.getAttribute('aria-busy')).not.toBe('true');
    expect(page.button('Save draft').disabled).toBe(false);
    expect(page.find((n) => n.id === 'gp-title-in').value).toBe('Test – meals');
  });

  it('Approve says "Approving…" and sends one decide however often it is pressed', async () => {
    const d = deferred();
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] }, decide: () => d.promise });
    await page.openPost();
    const row = personRows(page).find((r) => r.children[0].textContent === 'Brother New');
    const approve = row.all().find((n) => n.tagName === 'button' && n.textContent === 'Approve');
    approve.fire('click');
    approve.fire('click');
    await page.settle();
    expect(approve.textContent).toBe('Approving…');
    expect(approve.disabled).toBe(true);
    expect(page.calls.filter((c) => c[0] === 'decide')).toHaveLength(1);
    d.resolve({ ok: true, message: 'Approved.' });
    await page.settle();
    expect(page.main.textContent).toContain('Approved.');
  });

  it('pre-approve Add says "Saving…"; Sign out everywhere shows a spinner on the ••• that opened it', async () => {
    const add = deferred();
    const page = await openLeader({
      whoami: { ...WHOAMI, access: { ...WHOAMI.access, isApprover: true, canManagePreapprove: true } },
      listPosts: { ok: true, posts: [] },
      listVolunteers: BISHOPRIC,
      preapproveCount: { ok: true, total: 3, canManage: true },
      preapproveAdd: () => add.promise,
    });
    await page.click(page.tab('Volunteers'));
    const addBtn = page.button('Add');
    page.find((n) => n.id === 'gp-pre-paste').value = 'new.one@example.test';
    addBtn.fire('click');
    addBtn.fire('click');
    await page.settle();
    expect(addBtn.textContent).toBe('Saving…');
    expect(page.calls.filter((c) => c[0] === 'preapproveAdd')).toHaveLength(1);
    add.resolve({ ok: true, added: 1, already: 0, invalid: 0, total: 4 });
    await page.settle();
    expect(addBtn.textContent).toBe('Add');

    const out = deferred();
    page.answers.signOutEverywhere = () => out.promise;
    const more = page.find((n) => n.attrs['aria-label'] === 'More actions');
    await page.click(more);
    await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === 'Sign out everywhere'));
    // An icon-only button shows the spinner alone (the words would not fit in 44px).
    expect(more.textContent).toBe('');
    expect(more.children.map((c) => c.className)).toEqual(['gp-spin']);
    expect(more.disabled).toBe(true);
    // ••• pressed again while signing out does nothing (and never throws).
    await page.click(more);
    expect(page.calls.filter((c) => c[0] === 'signOutEverywhere')).toHaveLength(1);
    out.resolve({ ok: true, message: 'Signed out. A new link is on its way.' });
    await page.settle();
    expect(page.main.textContent).toContain('Signed out. A new link is on its way.');
  });

  it('Show on Service Opportunities page: the switch is held while saving and comes back after an error', async () => {
    const d = deferred();
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post({ showOnServe: true })] }, setShowOnServe: () => d.promise });
    await page.openPost();
    const sw = page.find((n) => n.attrs.role === 'switch');
    expect(sw).toBeTruthy();
    sw.fire('click');
    sw.fire('click');
    await page.settle();
    expect(sw.disabled).toBe(true);
    expect(sw.getAttribute('aria-busy')).toBe('true');
    expect(page.calls.filter((c) => c[0] === 'setShowOnServe')).toHaveLength(1);
    d.resolve({ ok: false, error: 'Busy, please try again.' });
    await page.settle();
    expect(sw.disabled).toBe(false);
    expect(sw.getAttribute('aria-checked')).toBe('true');
  });
});

describe('leader page: review round 1 (2.9.2)', () => {
  it('Add dates says "Opening…" while the post loads, sends one getPost, then opens the form', async () => {
    const d = deferred();
    const empty = post({ slots: [], signups: [], status: 'Draft' });
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [empty] }, getPost: () => d.promise });
    await page.openPost();
    const add = page.button('Add dates');
    add.fire('click');
    add.fire('click');
    await page.settle();
    expect(add.textContent).toBe('Opening…');
    expect(add.disabled).toBe(true);
    expect(page.calls.filter((c) => c[0] === 'getPost')).toHaveLength(1);
    d.resolve({ ok: true, post: empty });
    await page.settle();
    expect(page.find((n) => n.id === 'gp-title-in')).toBeTruthy();
  });

  for (const label of ['Edit', 'Copy this post']) {
    it(`••• > ${label}: the ••• shows a spinner while the post loads; one getPost`, async () => {
      const d = deferred();
      const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] }, getPost: () => d.promise });
      await page.openPost();
      const more = page.find((n) => n.attrs['aria-label'] === 'More actions');
      await page.click(more);
      await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === label));
      expect(more.disabled).toBe(true);
      expect(more.children.map((c) => c.className)).toEqual(['gp-spin']);
      // ••• again while it loads: nothing opens, nothing is sent.
      await page.click(more);
      expect(page.calls.filter((c) => c[0] === 'getPost')).toHaveLength(1);
      d.resolve({ ok: true, post: post() });
      await page.settle();
      expect(page.find((n) => n.id === 'gp-title-in')).toBeTruthy();
    });
  }

  it('while Approve waits, Decline on the same line is held and sends nothing', async () => {
    const d = deferred();
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] }, decide: () => d.promise });
    await page.openPost();
    const row = personRows(page).find((r) => r.children[0].textContent === 'Brother New');
    const approve = row.all().find((n) => n.tagName === 'button' && n.textContent === 'Approve');
    const decline = row.all().find((n) => n.tagName === 'button' && n.textContent === 'Decline');
    let asked = 0;
    page.window.confirm = () => {
      asked++;
      return true;
    };
    approve.fire('click');
    await page.settle();
    expect(decline.disabled).toBe(true);
    decline.fire('click');
    await page.settle();
    expect(asked).toBe(0);
    expect(page.calls.filter((c) => c[0] === 'decide')).toHaveLength(1);
    d.resolve({ ok: false, error: 'Busy, please try again.' });
    await page.settle();
  });

  it('a failed Approve gives both buttons back', async () => {
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [post()] }, decide: () => Promise.reject(new Error('offline')) });
    await page.openPost();
    const row = personRows(page).find((r) => r.children[0].textContent === 'Brother New');
    const approve = row.all().find((n) => n.tagName === 'button' && n.textContent === 'Approve');
    const decline = row.all().find((n) => n.tagName === 'button' && n.textContent === 'Decline');
    approve.fire('click');
    await page.settle();
    expect(approve.disabled).toBe(false);
    expect(approve.textContent).toBe('Approve');
    expect(decline.disabled).toBe(false);
  });

  it('Volunteers: while Revoke waits, the row\'s other buttons are held', async () => {
    const d = deferred();
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, listVolunteers: BISHOPRIC, decideVolunteer: () => d.promise });
    await page.click(page.tab('Volunteers'));
    const row = await openRow(page, 'Marcus Example');
    const [approve, decline] = vpanel(row).all().filter((n) => n.tagName === 'button');
    expect([approve.textContent, decline.textContent]).toEqual(['Approve', 'Decline']);
    decline.fire('click');
    await page.settle();
    expect(decline.textContent).toBe('Working…');
    expect(approve.disabled).toBe(true);
    approve.fire('click');
    await page.settle();
    expect(page.calls.filter((c) => c[0] === 'decideVolunteer')).toHaveLength(1);
    d.resolve({ ok: true, message: 'Declined.' });
    await page.settle();
  });

  it('Volunteers (2.10.1): Approve inside the opened row goes busy and sends once', async () => {
    const d = deferred();
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, listVolunteers: BISHOPRIC, decideVolunteer: () => d.promise });
    await page.click(page.tab('Volunteers'));
    const row = await openRow(page, 'Marcus Example');
    const approve = vpanel(row).all().find((n) => n.tagName === 'button' && n.textContent === 'Approve');
    approve.fire('click');
    approve.fire('click');
    await page.settle();
    expect(approve.textContent).toBe('Approving…');
    expect(approve.disabled).toBe(true);
    expect(page.calls.filter((c) => c[0] === 'decideVolunteer')).toEqual([['decideVolunteer', { vid: 'v-marcus', decision: 'approve', k: 'leaderlink' }]]);
    d.resolve({ ok: true, message: 'Approved.' });
    await page.settle();
    expect(page.main.textContent).toContain('Approved.');
  });

  it('••• after Sign out on this device does nothing and never throws', async () => {
    const d = deferred();
    const page = await openLeader({ whoami: WHOAMI, listPosts: { ok: true, posts: [] }, signOutDevice: () => d.promise });
    const more = page.find((n) => n.attrs['aria-label'] === 'More actions');
    await page.click(more);
    await page.click(page.findAll((n) => /^gp-opt/.test(n.className)).find((n) => n.textContent === 'Sign out on this device'));
    expect(() => more.fire('click')).not.toThrow();
    await page.settle();
    expect(page.findAll((n) => /^gp-opt/.test(n.className))).toEqual([]);
    d.resolve({ ok: true });
    await page.settle();
    expect(page.main.textContent).toContain('You are signed out on this device.');
  });
});
