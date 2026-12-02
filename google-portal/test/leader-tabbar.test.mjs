// 2.12.3 (fix to decision 25's Meadow layout): the leader page's fixed bottom tab bar stays
// readable. The bar is inside <main class="gp-wrap gp-app">, a stacking context (position:
// relative; z-index: 1), and the footer is main's next sibling: with the same z-index it painted
// over the bar. The leader page's own CSS keeps the footer under main and clears the bar and the
// phone's safe area below it. Also the new tab order (Sam, 2026-12-01). Invented data only.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GP_DIR, buildPage } from '../build.mjs';
import { openLeader, storage, OLD, BOOT, WHOAMI } from './leader-dom.mjs';

const LEADER = readFileSync(join(GP_DIR, 'pages', 'leader.html'), 'utf8');
const GP_CSS = readFileSync(join(GP_DIR, 'pages', 'gp.css'), 'utf8');

/** The text of <style id="…"> in a page. */
function styleBlock(html, id) {
  const m = html.match(new RegExp('<style id="' + id + '">([\\s\\S]*?)</style>'));
  return m ? m[1] : '';
}

/** Top-level rules (outside any @media) as [{selectors, decls}], comments dropped. */
function topRules(css) {
  const out = [];
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let i = 0;
  while (i < src.length) {
    const open = src.indexOf('{', i);
    if (open < 0) break;
    const head = src.slice(i, open).trim();
    if (head.startsWith('@')) {
      // skip the whole at-block (nested braces)
      let depth = 0;
      let j = open;
      for (; j < src.length; j++) {
        if (src[j] === '{') depth++;
        else if (src[j] === '}' && --depth === 0) break;
      }
      i = j + 1;
      continue;
    }
    const close = src.indexOf('}', open);
    const decls = {};
    for (const d of src.slice(open + 1, close).split(';')) {
      const k = d.indexOf(':');
      if (k > 0) decls[d.slice(0, k).trim()] = d.slice(k + 1).trim();
    }
    out.push({ selectors: head.split(',').map((s) => s.trim().replace(/\s+/g, ' ')), decls });
    i = close + 1;
  }
  return out;
}

/** The last value a selector's top-level rules give a property, or undefined. */
function prop(css, selector, name) {
  let v;
  for (const r of topRules(css)) if (r.selectors.includes(selector) && name in r.decls) v = r.decls[name];
  return v;
}

const LEADER_CSS = styleBlock(LEADER, 'gp-leader-css');
const FOOTER_SELECTORS = ['.gp-app ~ .gp-footer', '#gp-footer'];
const leaderFooter = (name) => FOOTER_SELECTORS.map((s) => prop(LEADER_CSS, s, name)).filter((v) => v !== undefined).pop();

describe('the tab bar paints over the footer (2.12.3)', () => {
  it('1. the leader footer stacks below main: z-index under .gp-wrap’s', () => {
    const wrap = Number(prop(GP_CSS, '.gp-wrap', 'z-index'));
    expect(wrap).toBe(1);
    expect(prop(GP_CSS, '.gp-wrap', 'position')).toBe('relative');
    const z = leaderFooter('z-index');
    expect(z, 'a z-index for the leader footer in gp-leader-css').toBeDefined();
    expect(Number(z)).toBeLessThan(wrap);
    expect(Number(z)).toBe(0);
  });

  it('2. .gp-tabs stays opaque, bordered, on top and clears the safe area', () => {
    const bg = prop(GP_CSS, '.gp-tabs', 'background');
    expect(bg === 'var(--gp-paper)' || /^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(bg)).toBe(true);
    expect(prop(GP_CSS, '.gp-tabs', 'border-top')).toMatch(/^1px solid /);
    expect(Number(prop(GP_CSS, '.gp-tabs', 'z-index'))).toBeGreaterThanOrEqual(15);
    expect(prop(GP_CSS, '.gp-tabs', 'padding')).toContain('env(safe-area-inset-bottom)');
    // The leader page doesn't make the bar see-through or lower it.
    for (const name of ['background', 'opacity', 'z-index']) expect(prop(LEADER_CSS, '.gp-tabs', name)).toBeUndefined();
  });

  it('3. the room below the footer is the bar’s height plus the safe area', () => {
    const mb = leaderFooter('margin-bottom');
    expect(mb, 'a margin-bottom for the leader footer in gp-leader-css').toBeDefined();
    const m = mb.match(/^calc\((\d+)px \+ env\(safe-area-inset-bottom\)\)$/);
    expect(m, mb).not.toBeNull();
    expect(Number(m[1])).toBeGreaterThanOrEqual(90);
  });

  it('4. print still hides the bar', () => {
    const print = GP_CSS.slice(GP_CSS.indexOf('@media print'));
    const line = print.split('\n').find((l) => /display:\s*none/.test(l) && l.includes('.gp-tabs'));
    expect(line).toBeDefined();
  });

  it('the built leader page carries the rule (dist is built from the page)', () => {
    expect(styleBlock(buildPage('leader'), 'gp-leader-css')).toBe(LEADER_CSS);
  });

  it('5. the DOM the CSS relies on: the bar inside main.gp-wrap, the footer main’s next sibling', async () => {
    // The page markup: #gp-main inside <main class="gp-wrap gp-app">, then the footer right after it.
    const body = LEADER.slice(LEADER.indexOf('<body>'));
    const mainOpen = body.indexOf('<main class="gp-wrap gp-app">');
    const mainClose = body.indexOf('</main>');
    expect(mainOpen).toBeGreaterThanOrEqual(0);
    const gpMain = body.indexOf('<div id="gp-main">');
    expect(gpMain > mainOpen && gpMain < mainClose).toBe(true);
    expect(body.slice(mainClose + '</main>'.length).trimStart().startsWith('<footer class="gp-footer" id="gp-footer">')).toBe(true);
    // The fake DOM has no layout or stacking, so this checks only where the bar is drawn: inside
    // #gp-main (and so inside main), never in the footer or on <body>.
    const page = await openLeader({ boot: BOOT(), listPosts: { ok: true, posts: BOOT().posts }, waiting: { ok: true, volunteers: [] } }, { hash: '#k=' + OLD, store: storage() });
    const nav = page.all().find((n) => n.tagName === 'nav');
    expect(nav).toBeDefined();
    expect(nav.className).toMatch(/\bgp-tabs\b/);
    expect(page.main.contains(nav)).toBe(true);
    expect(page.nodes['gp-footer'].contains(nav)).toBe(false);
    expect(page.body.contains(nav)).toBe(false);
  });
});

describe('the tab order (2.12.3, Task 4)', () => {
  const labels = (page) =>
    page
      .all()
      .find((n) => n.tagName === 'nav')
      .children.filter(Boolean)
      .map((b) => b.textContent.replace(/\d+$/, ''));
  const open = (access) =>
    openLeader(
      { boot: BOOT({ access: { ...WHOAMI.access, ...access } }), listPosts: { ok: true, posts: BOOT().posts }, waiting: { ok: true, volunteers: [] } },
      { hash: '#k=' + OLD, store: storage() }
    );

  it('all six: Opportunities, New, Short soon, Volunteers, Waiting, Forms', async () => {
    const page = await open({});
    expect(labels(page)).toEqual(['Opportunities', 'New', 'Short soon', 'Volunteers', 'Waiting', 'Forms']);
    expect(page.all().find((n) => n.tagName === 'nav').className).toBe('gp-tabs gp-tabs-6');
  });

  it('fewer tabs keep the same relative order', async () => {
    expect(labels(await open({ isCouncil: false }))).toEqual(['Opportunities', 'New', 'Volunteers', 'Waiting', 'Forms']);
    expect(labels(await open({ canApprove: false, isBishopric: false }))).toEqual(['Opportunities', 'New', 'Short soon', 'Volunteers', 'Forms']);
    const few = await open({ canApprove: false, isCouncil: false, isBishopric: false });
    expect(labels(few)).toEqual(['Opportunities', 'New', 'Volunteers', 'Forms']);
    expect(few.all().find((n) => n.tagName === 'nav').className).toBe('gp-tabs');
  });

  it('aria-current follows the open tab in its new place', async () => {
    const page = await open({});
    const nav = () => page.all().find((n) => n.tagName === 'nav');
    expect(nav().children.filter(Boolean)[0].attrs['aria-current']).toBe('page');
    await page.click(nav().children.filter(Boolean).find((b) => b.textContent.startsWith('Waiting')));
    const btns = nav().children.filter(Boolean);
    expect(btns[4].textContent.startsWith('Waiting')).toBe(true);
    expect(btns[4].attrs['aria-current']).toBe('page');
    expect(btns.filter((b) => b.attrs['aria-current'] === 'page').length).toBe(1);
  });
});
