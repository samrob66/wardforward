// 2.12 (decision 40): the Help screen on the leader page. Help is built from the guides at
// gp:build (help-md.mjs) and never calls the portal. Invented data only.
import { describe, it, expect } from 'vitest';
import { buildPage } from '../build.mjs';
import { mdToHelpHtml } from '../help-md.mjs';
import { loadPortal } from './harness.mjs';
import { openLeader, storage, later, OLD, BOOT, WHOAMI, postOf } from './leader-dom.mjs';

const PDF_LG = 'https://drive.google.com/file/d/leaderguide/view';
const PDF_SM = 'https://drive.google.com/file/d/settingsmanual/view';
const NOT_BISHOPRIC = { ...WHOAMI.access, isBishopric: false };
const TAB_ANSWERS = {
  waiting: { ok: true, volunteers: [] },
  needsHelp: { ok: true, rows: [] },
  listVolunteers: { ok: true, volunteers: [], canSeeEmails: false },
  listForms: { ok: true, forms: [] },
  preapproveCount: { ok: true, canManage: true, total: 0 },
};

async function signedIn(boot = BOOT(), answers = {}, opts = {}) {
  return openLeader({ boot, listPosts: { ok: true, posts: boot.posts }, ...TAB_ANSWERS, ...answers }, { hash: '#k=' + OLD, store: storage(), focus: true, ...opts });
}

const isHelpBtn = (n) => n.attrs && n.attrs['data-help-btn'] !== undefined;
const helpBtnIn = (root) => root.all().find(isHelpBtn) || null;
const overlay = (page) => page.body.children.find((n) => n.id === 'gp-help') || null;
const byId = (root, id) => root.all().find((n) => n.attrs && n.attrs.id === id) || null;
const isOpen = (page) => !!overlay(page) && !overlay(page).hasAttribute('hidden');
const searchBox = (page) => byId(overlay(page), 'gp-help-q');
const section = (page, id) => byId(overlay(page), id);
const sectionBtn = (sec) => sec.all().find((n) => n.className === 'gp-hs-btn');
const sectionBody = (sec) => sec.children.find((n) => n.className === 'gp-hs-body');
const opened = (sec) => sectionBtn(sec).attrs['aria-expanded'] === 'true' && !sectionBody(sec).hasAttribute('hidden');
const toc = (page) => overlay(page).all().find((n) => n.className === 'gp-help-toc') || null;
const shown = (n) => {
  for (let x = n; x; x = x.parentNode) if (x.hasAttribute && x.hasAttribute('hidden')) return false;
  return true;
};
const allSections = (page) => overlay(page).all().filter((n) => /(^| )gp-hs( |$)/.test(n.className));
const type = (page, text) => {
  const q = searchBox(page);
  q.value = text;
  q.fire('input');
};
const escape = (page) => overlay(page).fire('keydown', { key: 'Escape' });
const helpLinks = (page) => page.main.all().filter((n) => n.className === 'gp-helplink');
const tabButton = (page, label) => page.all().find((n) => n.tagName === 'nav').children.find((b) => b && b.textContent.includes(label));

describe('the Help button and the overlay', () => {
  it('every main tab, the post and the form have a Help button in their app bar; it opens Help and Escape gives focus back', async () => {
    const page = await signedIn();
    for (const label of ['Opportunities', 'Waiting', 'Short soon', 'Volunteers', 'Forms']) {
      await page.click(tabButton(page, label));
      const bar = page.main.all().find((n) => n.tagName === 'header' && n.className === 'gp-appbar');
      const btn = helpBtnIn(bar);
      expect(btn, label).not.toBeNull();
      expect(btn.attrs['aria-label']).toBe('Help');
      expect(btn.tagName).toBe('button');
      await page.click(btn);
      expect(isOpen(page), label).toBe(true);
      const o = overlay(page);
      expect(o.attrs.role).toBe('dialog');
      expect(o.attrs['aria-modal']).toBe('true');
      expect(byId(o, o.attrs['aria-labelledby']).textContent).toBe('Help');
      expect(o.all().find((n) => n.attrs['aria-label'] === 'Close Help')).toBeTruthy();
      expect(page.ctx.document.activeElement).toBe(searchBox(page));
      escape(page);
      expect(isOpen(page)).toBe(false);
      expect(page.ctx.document.activeElement).toBe(btn);
    }
    // The post screen and the form screen.
    await page.click(tabButton(page, 'Opportunities'));
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    expect(helpBtnIn(page.main.all().find((n) => n.className === 'gp-appbar'))).not.toBeNull();
    await page.click(tabButton(page, 'New'));
    const formBar = page.main.all().find((n) => n.className === 'gp-appbar');
    const formBtn = helpBtnIn(formBar);
    expect(formBtn).not.toBeNull();
    await page.click(formBtn);
    expect(isOpen(page)).toBe(true);
    // The close button closes too.
    await page.click(overlay(page).all().find((n) => n.attrs['aria-label'] === 'Close Help'));
    expect(isOpen(page)).toBe(false);
    expect(page.ctx.document.activeElement).toBe(formBtn);
  });

  it('one overlay, outside the page, reused; the page behind is locked while it is open', async () => {
    const page = await signedIn();
    await page.click(helpBtnIn(page.main));
    expect(page.body.className).toContain('gp-help-open');
    escape(page);
    expect(page.body.className).not.toContain('gp-help-open');
    await page.click(helpBtnIn(page.main));
    expect(page.body.children.filter((n) => n.id === 'gp-help')).toHaveLength(1);
    expect(page.main.all().find((n) => n.id === 'gp-help')).toBeUndefined();
  });

  it('Tab stays inside the overlay', async () => {
    const page = await signedIn();
    await page.click(helpBtnIn(page.main));
    const o = overlay(page);
    const close = o.all().find((n) => n.attrs['aria-label'] === 'Close Help');
    // Shift+Tab from the first control (Close Help) wraps to the last one; Tab from the last to the first.
    page.ctx.document.activeElement = close;
    let prevented = false;
    o.fire('keydown', { key: 'Tab', shiftKey: true, preventDefault: () => (prevented = true) });
    expect(prevented).toBe(true);
    const last = page.ctx.document.activeElement;
    expect(last).not.toBe(close);
    expect(o.contains(last)).toBe(true);
    prevented = false;
    o.fire('keydown', { key: 'Tab', shiftKey: false, preventDefault: () => (prevented = true) });
    expect(prevented).toBe(true);
    expect(page.ctx.document.activeElement).toBe(close);
  });
});

describe('who sees what', () => {
  it('a leader outside the bishopric gets no Settings manual, and a Settings word finds nothing', async () => {
    const page = await signedIn(BOOT({ access: NOT_BISHOPRIC }));
    await page.click(helpBtnIn(page.main));
    expect(overlay(page).all().find((n) => n.attrs['data-guide'] === 'settings')).toBeUndefined();
    expect(overlay(page).all().find((n) => n.attrs['data-guide'] === 'leader')).toBeTruthy();
    type(page, 'default_approvers');
    expect(overlay(page).textContent).toContain('No help matches “default_approvers”.');
    expect(allSections(page).filter(shown)).toHaveLength(0);
  });

  it('the bishopric gets the Settings manual, and the same search finds it', async () => {
    const page = await signedIn();
    await page.click(helpBtnIn(page.main));
    expect(overlay(page).all().find((n) => n.attrs['data-guide'] === 'settings')).toBeTruthy();
    type(page, 'default_approvers');
    expect(overlay(page).textContent).not.toContain('No help matches');
    expect(allSections(page).filter(shown).some((s) => s.attrs.id === 'sm-default-approvers')).toBe(true);
  });

  it('the sign-in screen: Help in the header shows only Getting in, Wrong account? and Signed out on this device, opened, with no search, contents or PDF line', async () => {
    const page = await openLeader({ signinInfo: { ok: true, signinUrl: '', chooserUrl: '' } }, { store: storage(), focus: true });
    const btn = helpBtnIn(page.nodes['gp-head']);
    expect(btn).not.toBeNull();
    expect(btn.attrs['aria-label']).toBe('Help');
    await page.click(btn);
    expect(isOpen(page)).toBe(true);
    const ids = allSections(page).map((s) => s.attrs.id);
    expect(ids).toEqual(['lg-signing-in', 'lg-getting-in', 'lg-wrong-account', 'lg-signed-out-on-this-device']);
    for (const id of ids) expect(opened(section(page, id)), id).toBe(true);
    // 2.12.1: the wrong-account advice and the signed-out screen are there for the signed-out reader.
    expect(overlay(page).textContent).toContain('open the leader page in a private (incognito)');
    expect(overlay(page).textContent).toContain('This device was signed out. Sign in again to keep going.');
    // Nothing points at a section they can't see.
    expect(section(page, 'lg-getting-in').textContent).not.toContain('(below)');
    expect(overlay(page).textContent).not.toContain('This device remembers you');
    expect(searchBox(page)).toBeNull();
    expect(toc(page)).toBeNull();
    expect(overlay(page).all().find((n) => n.className === 'gp-help-pdfs')).toBeUndefined();
    expect(overlay(page).all().find((n) => n.attrs['data-guide'] === 'settings')).toBeUndefined();
    escape(page);
    expect(page.ctx.document.activeElement).toBe(btn);
  });

  it('after a dead link, the sign-in screen has the Help button too', async () => {
    const page = await openLeader({ boot: { ok: false, error: 'This leader link has expired.', relink: true } }, { hash: '#k=' + OLD, store: storage(), focus: true });
    expect(helpBtnIn(page.nodes['gp-head'])).not.toBeNull();
  });
});

describe('finding things', () => {
  it('search is case-insensitive and opens what it finds; clearing restores the contents and the open sections', async () => {
    const page = await signedIn();
    await page.click(helpBtnIn(page.main));
    expect(toc(page)).not.toBeNull();
    expect(allSections(page).every((s) => !opened(s))).toBe(true);
    // Open one section by hand before searching: clearing puts it back as it was.
    const faster = section(page, 'lg-faster-pages');
    await page.click(sectionBtn(faster));
    expect(opened(faster)).toBe(true);
    for (const q of ['discord', 'DISCORD', '  Discord ']) {
      type(page, q);
      const d = section(page, 'lg-copy-for-discord-and-copy-for-email');
      expect(shown(d), q).toBe(true);
      expect(opened(d)).toBe(true);
      expect(opened(section(page, 'lg-opportunities'))).toBe(true);
      expect(shown(section(page, 'lg-getting-in'))).toBe(false);
      expect(shown(toc(page))).toBe(false);
      expect(searchBox(page).value).toBe(q);
    }
    type(page, '');
    expect(shown(toc(page))).toBe(true);
    // No section is hidden by the search any more (collapsed ones stay inside their closed parents).
    expect(allSections(page).every((s) => !s.hasAttribute('hidden'))).toBe(true);
    expect(overlay(page).all().filter((n) => n.attrs['data-guide']).every(shown)).toBe(true);
    expect(allSections(page).filter(opened).map((s) => s.attrs.id)).toEqual(['lg-faster-pages']);
    expect(overlay(page).textContent).not.toContain('No help matches');
  });

  it('accents: "cafe" finds "Café"', async () => {
    const extra = mdToHelpHtml('## Café\n\nCoffee and cake.', { prefix: 'tx', guide: 'leader', title: 'Extra' }).html;
    const html = buildPage('leader').replace('<div id="gp-help-src" hidden>', (m) => m + extra + '\n');
    const page = await signedIn(BOOT({ access: NOT_BISHOPRIC }), {}, { html });
    await page.click(helpBtnIn(page.main));
    type(page, 'cafe');
    expect(shown(section(page, 'tx-cafe'))).toBe(true);
    expect(opened(section(page, 'tx-cafe'))).toBe(true);
  });

  it('no match says so as text, never as markup', async () => {
    const page = await signedIn();
    await page.click(helpBtnIn(page.main));
    type(page, '<b>zzqx</b>');
    const p = overlay(page).all().find((n) => n.className === 'gp-help-empty');
    expect(shown(p)).toBe(true);
    expect(p.textContent).toBe('No help matches “<b>zzqx</b>”.');
    expect(p.children.every((c) => c.tagName === '#text')).toBe(true);
  });

  it('a section button toggles aria-expanded and hidden', async () => {
    const page = await signedIn();
    await page.click(helpBtnIn(page.main));
    const sec = section(page, 'lg-getting-in');
    expect(opened(sec)).toBe(false);
    expect(sectionBody(sec).hasAttribute('hidden')).toBe(true);
    await page.click(sectionBtn(sec));
    expect(sectionBtn(sec).attrs['aria-expanded']).toBe('true');
    expect(sectionBody(sec).hasAttribute('hidden')).toBe(false);
    await page.click(sectionBtn(sec));
    expect(sectionBtn(sec).attrs['aria-expanded']).toBe('false');
    expect(sectionBody(sec).hasAttribute('hidden')).toBe(true);
  });

  it('the contents list each guide and open the section they name', async () => {
    const page = await signedIn();
    await page.click(helpBtnIn(page.main));
    const t = toc(page);
    expect(t.textContent).toContain('Leader Guide');
    expect(t.textContent).toContain('Settings manual');
    const entry = t.all().find((n) => n.tagName === 'button' && n.textContent === 'Meals');
    await page.click(entry);
    const meals = section(page, 'lg-meals');
    expect(opened(meals)).toBe(true);
    expect(page.ctx.document.activeElement).toBe(sectionBtn(meals));
    expect(meals.scrolledInto).toEqual({ block: 'start', behavior: 'auto' });
  });
});

describe('context "?" links', () => {
  async function expectOpens(page, link, anchor) {
    expect(link, anchor).toBeTruthy();
    await page.click(link);
    expect(isOpen(page)).toBe(true);
    const sec = section(page, anchor);
    expect(opened(sec), anchor).toBe(true);
    expect(shown(sec)).toBe(true);
    expect(page.ctx.document.activeElement).toBe(sectionBtn(sec));
    escape(page);
    expect(page.ctx.document.activeElement).toBe(link);
  }
  const linkFor = (page, label) => helpLinks(page).find((n) => n.attrs['aria-label'] === 'Help: ' + label);

  it('on a post: Show on Serve, the Discord line and Progress', async () => {
    const one = postOf({ showOnServe: true, discord: { will: false, posted: true, channel: '#rs-test' }, isMeal: false, progress: [{ key: 'ward_email', label: 'Ward email sent', done: false }] });
    const page = await signedIn(BOOT({ posts: [one] }));
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    await expectOpens(page, linkFor(page, 'Show on Service Opportunities page'), 'lg-show-on-service-opportunities-page');
    await expectOpens(page, linkFor(page, 'Discord'), 'lg-copy-for-discord-and-copy-for-email');
    const progress = linkFor(page, 'Progress');
    // Beside the summary, not inside the details (so it never toggles them).
    for (let x = progress; x; x = x.parentNode) expect(x.tagName).not.toBe('details');
    await expectOpens(page, progress, 'lg-progress');
  });

  it('in the form: the Show on Service Opportunities page box', async () => {
    const page = await signedIn();
    await page.click(tabButton(page, 'New'));
    await expectOpens(page, linkFor(page, 'Show on Service Opportunities page'), 'lg-show-on-service-opportunities-page');
  });

  it('Waiting, the pre-approve list and the Forms tab', async () => {
    const page = await signedIn(BOOT({ access: { ...WHOAMI.access, canManagePreapprove: true } }));
    await page.click(tabButton(page, 'Waiting'));
    await expectOpens(page, linkFor(page, 'Who gets the approval emails'), 'lg-who-gets-the-approval-emails');
    await page.click(tabButton(page, 'Volunteers'));
    await expectOpens(page, linkFor(page, 'Pre-approve list'), 'lg-pre-approving-members');
    await page.click(tabButton(page, 'Forms'));
    await expectOpens(page, linkFor(page, 'Request forms'), 'lg-request-forms-the-forms-tab');
  });

  it('a "?" link opened during a search shows its section, the search cleared', async () => {
    const page = await signedIn();
    await page.click(tabButton(page, 'Forms'));
    await page.click(helpBtnIn(page.main));
    type(page, 'gemini');
    escape(page);
    await page.click(linkFor(page, 'Request forms'));
    expect(searchBox(page).value).toBe('');
    expect(shown(section(page, 'lg-request-forms-the-forms-tab'))).toBe(true);
    expect(opened(section(page, 'lg-request-forms-the-forms-tab'))).toBe(true);
  });

  it('every HELP_ANCHORS value is a section of the built page', () => {
    const page = buildPage('leader');
    const m = /var HELP_ANCHORS = (\{[^}]*\});/.exec(page);
    expect(m).not.toBeNull();
    const anchors = Function('return ' + m[1])();
    expect(Object.keys(anchors).sort()).toEqual(['approvers', 'discord', 'forms', 'preapprove', 'progress', 'showOnServe', 'signin']);
    for (const id of Object.values(anchors)) expect(page, id).toContain(`<section class="gp-hs gp-hs3" id="${id}">`);
  });
});

describe('a refresh behind Help', () => {
  it('keeps Help open with its search; closing focuses the current screen when the opener was replaced', async () => {
    const pending = later();
    let lists = 0;
    const page = await signedIn(BOOT(), {
      decide: { ok: true, message: 'Approved.' },
      listPosts: () => (++lists === 1 ? pending : { ok: true, posts: [] }),
    });
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    // Approve on the post: the screen redraws at once and the list is fetched again behind it.
    await page.click(page.button('Approve'));
    const opener = helpBtnIn(page.main);
    await page.click(opener);
    type(page, 'discord');
    // The list comes back without the post: the page goes back to Opportunities (render()).
    pending.resolve({ ok: true, posts: [] });
    await new Promise((r) => setTimeout(r, 0));
    for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0));
    expect(page.text()).toContain('That opportunity is no longer on your list.');
    expect(opener.isConnected).toBe(false);
    expect(isOpen(page)).toBe(true);
    expect(searchBox(page).value).toBe('discord');
    expect(opened(section(page, 'lg-copy-for-discord-and-copy-for-email'))).toBe(true);
    escape(page);
    const now = helpBtnIn(page.main);
    expect(now).not.toBe(opener);
    expect(page.ctx.document.activeElement).toBe(now);
  });
});

describe('PDF links', () => {
  function rendered(over) {
    const gp = loadPortal({ seed: true });
    return gp.renderPage_('leader', { ...gp.settings_(), ward_name: 'Riverbend 1st Ward', hub_url: '', ...over }, false);
  }
  const pdfLine = (page) => overlay(page).all().find((n) => n.className === 'gp-help-pdfs') || null;

  it('both set: a leader sees the Leader Guide, the bishopric both', async () => {
    const html = rendered({ leader_guide_url: PDF_LG, settings_manual_url: PDF_SM });
    const leader = await signedIn(BOOT({ access: NOT_BISHOPRIC }), {}, { html });
    await leader.click(helpBtnIn(leader.main));
    expect(pdfLine(leader).textContent).toBe('Print or download: Leader Guide (PDF)');
    const a = pdfLine(leader).all().find((n) => n.tagName === 'a');
    expect(a.attrs.href).toBe(PDF_LG);
    expect(a.attrs.target).toBe('_blank');
    expect(a.attrs.rel).toBe('noopener noreferrer');
    const bishop = await signedIn(BOOT(), {}, { html });
    await bishop.click(helpBtnIn(bishop.main));
    expect(pdfLine(bishop).textContent).toBe('Print or download: Leader Guide (PDF) · Settings manual (PDF)');
    expect(pdfLine(bishop).all().filter((n) => n.tagName === 'a').map((n) => n.attrs.href)).toEqual([PDF_LG, PDF_SM]);
  });

  it('only the Settings manual set: the bishopric sees it alone, a leader sees no line', async () => {
    const html = rendered({ settings_manual_url: PDF_SM });
    const bishop = await signedIn(BOOT(), {}, { html });
    await bishop.click(helpBtnIn(bishop.main));
    expect(pdfLine(bishop).textContent).toBe('Print or download: Settings manual (PDF)');
    const leader = await signedIn(BOOT({ access: NOT_BISHOPRIC }), {}, { html });
    await leader.click(helpBtnIn(leader.main));
    expect(pdfLine(leader)).toBeNull();
  });

  it('both blank (and the unfilled template): no line', async () => {
    for (const html of [rendered({}), buildPage('leader')]) {
      const page = await signedIn(BOOT(), {}, { html });
      await page.click(helpBtnIn(page.main));
      expect(pdfLine(page)).toBeNull();
    }
  });
});

describe('no server calls, and the CSS', () => {
  it('opening, searching, toggling, a "?" link and closing call nothing', async () => {
    const one = postOf({ showOnServe: true });
    const page = await signedIn(BOOT({ posts: [one] }));
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    const before = page.calls.length;
    await page.click(helpBtnIn(page.main));
    type(page, 'discord');
    type(page, '');
    await page.click(sectionBtn(section(page, 'lg-getting-in')));
    await page.click(toc(page).all().find((n) => n.tagName === 'button'));
    escape(page);
    await page.click(helpLinks(page)[0]);
    escape(page);
    expect(page.calls.slice(before)).toEqual([]);
  });

  it('gp-help-css: tables scroll in their box, reduced motion, print', () => {
    const page = buildPage('leader');
    const m = /<style id="gp-help-css">([\s\S]*?)<\/style>/.exec(page);
    expect(m).not.toBeNull();
    const css = m[1];
    expect(css).toMatch(/\.gp-h-table \{[^}]*overflow-x: auto/);
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media print');
    expect(css).toContain('overflow-wrap: anywhere');
    // The overlay is the page's own: nothing in gp.css or gp.js changes.
    expect(page.split('<style id="gp-help-css">')).toHaveLength(2);
  });
});
