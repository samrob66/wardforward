// 2.11.1 (decision 39): a safe Settings hub_url puts a breadcrumb back to the hub at the top of
// the five hub pages (serve, post, me, confirm, leader), drawn at render time (renderPage_).
import vm from 'node:vm';
import { describe, it, expect } from 'vitest';
import { loadPortal, setSetting } from './harness.mjs';

const PAGES = ['serve', 'post', 'me', 'confirm', 'leader'];
const HUB = 'https://rb1.example.test/links/';
const SERVE = 'https://rb1.example.test/links/serve.html';
const PROBLEM = 'hub_url must be a full https address (letters, digits, dots, dashes and slashes); the breadcrumb is left out.';

function base(gp, over = {}) {
  return { ...gp.settings_(), ward_name: 'Riverbend 1st Ward', hub_url: '', leader_banner_url: '', ...over };
}

/** The breadcrumb's parts: [{text, href}] or [{text, current, id}], separators checked on the way. */
function crumbs(html) {
  const navs = html.match(/<nav class="gp-crumbs"[\s\S]*?<\/nav>/g) || [];
  if (!navs.length) return null;
  expect(navs).toHaveLength(1);
  const nav = navs[0];
  expect(nav.startsWith('<nav class="gp-crumbs" aria-label="Breadcrumb"><ol>')).toBe(true);
  const items = [...nav.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  return items.map((li, i) => {
    let rest = li;
    if (i > 0) {
      const sep = '<span class="gp-crumb-sep" aria-hidden="true">›</span>';
      expect(rest.startsWith(sep)).toBe(true);
      rest = rest.slice(sep.length);
    } else {
      expect(rest).not.toContain('gp-crumb-sep');
    }
    let m = /^<a href="([^"]*)">([^<]*)<\/a>$/.exec(rest);
    if (m) return { text: m[2], href: m[1] };
    m = /^<span( id="gp-crumb-here")? aria-current="page">([^<]*)<\/span>$/.exec(rest);
    expect(m).not.toBeNull();
    return { text: m[2], current: true, ...(m[1] ? { id: 'gp-crumb-here' } : {}) };
  });
}

describe('hub breadcrumb (2.11.1)', () => {
  it('hub_url blank or spaces: every page byte-identical (exec and hub copies)', () => {
    const gp = loadPortal({ seed: true });
    const without = base(gp);
    delete without.hub_url;
    for (const name of PAGES) {
      for (const fb of [true, false]) {
        for (const v of ['', '   ']) {
          const html = gp.renderPage_(name, base(gp, { hub_url: v }), fb);
          expect(html).toBe(gp.renderPage_(name, without, fb));
          expect(html).not.toContain('gp-crumb');
        }
      }
    }
  });

  it('the parts of each page, exact', () => {
    const gp = loadPortal({ seed: true });
    const home = { text: 'Riverbend 1st Ward links', href: HUB };
    const want = {
      serve: [home, { text: 'Service Opportunities', current: true }],
      post: [home, { text: 'Service Opportunities', href: SERVE }, { text: 'Service Opportunity', current: true, id: 'gp-crumb-here' }],
      me: [home, { text: 'My sign-ups', current: true }],
      leader: [home, { text: 'Leaders', current: true }],
      confirm: [home],
    };
    for (const name of PAGES) {
      for (const fb of [true, false]) {
        const html = gp.renderPage_(name, base(gp, { hub_url: HUB }), fb);
        expect(crumbs(html), name).toEqual(want[name]);
        const nav = html.indexOf('<nav class="gp-crumbs"');
        expect(nav).toBeGreaterThan(html.indexOf('<main'));
        expect(nav).toBeLessThan(html.indexOf('<header class="gp-head'));
        if (name === 'confirm') expect(/<nav class="gp-crumbs"[\s\S]*?<\/nav>/.exec(html)[0]).not.toContain('aria-current');
      }
    }
  });

  it('on the leader page with a banner too: nav, then banner, then header', () => {
    const gp = loadPortal({ seed: true });
    const html = gp.renderPage_('leader', base(gp, { hub_url: HUB, leader_banner_url: 'https://rb1.example.test/links/pictures/leaders.png' }), false);
    const nav = html.indexOf('<nav class="gp-crumbs"');
    const img = html.indexOf('<img class="gp-leader-banner"');
    const head = html.indexOf('<header class="gp-head');
    expect(nav).toBeGreaterThan(-1);
    expect(nav).toBeLessThan(img);
    expect(img).toBeLessThan(head);
    expect(html).toContain('<style id="gp-crumbs-css">');
    expect(html).toContain('<style id="gp-leader-banner-css">');
  });

  it('with or without a trailing slash: the serve link is …/links/serve.html; home is as written', () => {
    const gp = loadPortal({ seed: true });
    for (const hub of ['https://rb1.example.test/links', 'https://rb1.example.test/links/', 'https://rb1.example.test/links//', '  https://rb1.example.test/links/  ']) {
      const parts = crumbs(gp.renderPage_('post', base(gp, { hub_url: hub }), false));
      expect(parts[0].href).toBe(hub.trim());
      expect(parts[1].href).toBe(SERVE);
    }
  });

  it('ward name blank: the first part reads Home', () => {
    const gp = loadPortal({ seed: true });
    expect(crumbs(gp.renderPage_('serve', base(gp, { hub_url: HUB, ward_name: '' }), false))[0]).toEqual({ text: 'Home', href: HUB });
  });

  it('escapes the ward name', () => {
    const gp = loadPortal({ seed: true });
    const html = gp.renderPage_('me', base(gp, { hub_url: HUB, ward_name: 'R & <B> "q"' }), false);
    expect(crumbs(html)[0].text).toBe('R &amp; &lt;B&gt; &quot;q&quot; links');
  });

  it('an unsafe hub_url: no breadcrumb anywhere, and Check health says so once', () => {
    for (const v of ['http://rb1.example.test/', 'javascript:alert(1)', 'https://rb1.example.test/a b', 'https://rb1.example.test/"x', "https://rb1.example.test/'x", 'https://rb1.example.test/<x>']) {
      const gp = loadPortal({ seed: true });
      expect(gp.crumbsOf_(base(gp, { hub_url: v }))).toBeNull();
      for (const name of PAGES) {
        for (const fb of [true, false]) {
          const html = gp.renderPage_(name, base(gp, { hub_url: v }), fb);
          expect(html).not.toContain('gp-crumb');
          expect(html).toBe(gp.renderPage_(name, base(gp), fb));
        }
      }
      setSetting(gp, 'hub_url', v);
      expect(gp.gpMenuCheckHealth().filter((l) => l === 'PROBLEM ' + PROBLEM)).toHaveLength(1);
    }
  });

  it('a safe hub_url: Check health has no breadcrumb problem', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'hub_url', HUB);
    expect(gp.gpMenuCheckHealth().filter((l) => l.includes('breadcrumb'))).toEqual([]);
  });

  it('CSS: its own style block in the head; one line, the last part shortens, not printed', () => {
    const gp = loadPortal({ seed: true });
    for (const name of PAGES) {
      const html = gp.renderPage_(name, base(gp, { hub_url: HUB }), false);
      const head = html.slice(0, html.indexOf('</head>'));
      const m = /<style id="gp-crumbs-css">([\s\S]*?)<\/style>/.exec(head);
      expect(m, name).not.toBeNull();
      const css = m[1];
      expect(css).toMatch(/\.gp-crumbs ol \{[^}]*white-space: nowrap/);
      expect(css).toMatch(/\.gp-crumbs li:last-child \{[^}]*text-overflow: ellipsis/);
      expect(css).toContain('@media print { .gp-crumbs { display: none; } }');
      expect(css).toMatch(/var\(--gp-(muted|link)\)/);
      // The leader page's column (.gp-wrap.gp-app) has no padding: the crumb pads itself there.
      expect(css).toContain('.gp-app > .gp-crumbs { padding: 0.75rem 1.25rem 0; }');
      if (name === 'leader') expect(html).toMatch(/<main class="gp-wrap gp-app">\n  <nav class="gp-crumbs"/);
    }
  });

  it('Make hub files writes the breadcrumb into the five pages, and nothing into hub-sections.html', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'hub_url', HUB);
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpMenuMakeHubFiles();
    const file = (name) => [...gp.fakes.drive.files.values()].find((x) => x.name === name && !x.trashed).content;
    for (const name of PAGES) expect(file(name + '.html')).toContain('<nav class="gp-crumbs" aria-label="Breadcrumb">');
    expect(file('hub-sections.html')).not.toContain('gp-crumb');
  });

  it('post: the current part follows #gp-title by textContent only (a title with markup shows as text)', () => {
    const gp = loadPortal({ seed: true });
    const html = gp.renderPage_('post', base(gp, { hub_url: HUB }), false);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const sync = scripts.filter((s) => s.includes('gp-crumb-here'));
    expect(sync).toHaveLength(1);
    expect(sync[0]).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML|document\.write/);
    // It runs after the title exists: right after the header, before the page's own scripts.
    const at = html.indexOf(sync[0]);
    expect(at).toBeGreaterThan(html.indexOf('</header>'));
    expect(at).toBeGreaterThan(html.indexOf('<h1 id="gp-title">'));

    // A fake DOM: elements hold text only (textContent replaces children); the observer's callback
    // is run by hand after the page's own script sets the title.
    const node = (text) => ({ text, children: [], get textContent() { return this.text; }, set textContent(v) { this.children = []; this.text = String(v); } });
    const h1 = node('Service Opportunity');
    const here = node('Service Opportunity');
    let observed = null;
    class MutationObserver {
      constructor(fn) { this.fn = fn; }
      observe(target, opts) { observed = { target, opts, fn: this.fn }; }
    }
    const document = { getElementById: (id) => ({ 'gp-title': h1, 'gp-crumb-here': here })[id] || null };
    const ctx = vm.createContext({ document, window: { MutationObserver }, MutationObserver });
    vm.runInContext(sync[0], ctx);
    expect(observed.target).toBe(h1);
    expect(observed.opts).toMatchObject({ childList: true, characterData: true, subtree: true });
    const evil = '<img src=x onerror=alert(1)>';
    h1.textContent = evil; // what post.html does: GP.$('gp-title').textContent = post.title
    observed.fn();
    expect(here.textContent).toBe(evil);
    expect(here.children).toEqual([]);

    // No MutationObserver (an old browser): nothing breaks, the crumb keeps the page's own title.
    const old = node('Service Opportunity');
    const ctx2 = vm.createContext({ document: { getElementById: (id) => ({ 'gp-title': h1, 'gp-crumb-here': old })[id] || null }, window: {} });
    vm.runInContext(sync[0], ctx2);
    expect(old.textContent).toBe('Service Opportunity');
  });
});
