// 2.11.1 (decision 39): Settings leader_banner_url puts a wide 4:1 picture at the top of the
// leader page, drawn at render time (renderPage_), so a blank setting changes nothing.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPortal, setSetting, versionAtLeast } from './harness.mjs';
import { GP_DIR } from '../build.mjs';

const PAGES = ['serve', 'post', 'me', 'confirm', 'leader'];
const BANNER = 'https://rb1.example.test/links/pictures/leaders.png';
const PROBLEM = 'leader_banner_url must be a full https address of a picture (no spaces or quotes); it is ignored.';

function base(gp, over = {}) {
  return { ...gp.settings_(), ward_name: 'Riverbend 1st Ward', hub_url: '', leader_banner_url: '', ...over };
}

describe('leader_banner_url (2.11.1)', () => {
  it('blank leaves every page byte-identical (exec and hub copies)', () => {
    const gp = loadPortal({ seed: true });
    const blank = base(gp);
    const without = { ...blank };
    delete without.leader_banner_url;
    for (const name of PAGES) {
      for (const fb of [true, false]) {
        expect(gp.renderPage_(name, blank, fb)).toBe(gp.renderPage_(name, without, fb));
        expect(gp.renderPage_(name, { ...blank, leader_banner_url: '   ' }, fb)).toBe(gp.renderPage_(name, without, fb));
      }
    }
  });

  it('set puts one picture at the top of the leader page', () => {
    const gp = loadPortal({ seed: true });
    expect(gp.themeOf_(base(gp, { leader_banner_url: BANNER })).leaderBanner).toBe(BANNER);
    for (const fb of [true, false]) {
      const html = gp.renderPage_('leader', base(gp, { leader_banner_url: BANNER }), fb);
      expect(html.split('<img class="gp-leader-banner"')).toHaveLength(2);
      expect(html).toContain(`<img class="gp-leader-banner" src="${BANNER}" alt="Riverbend 1st Ward leaders">`);
      const img = html.indexOf('<img class="gp-leader-banner"');
      expect(img).toBeGreaterThan(html.indexOf('<main'));
      expect(img).toBeLessThan(html.indexOf('<header class="gp-head'));
      // On its own line, with the header's indentation.
      expect(html).toContain(`\n  <img class="gp-leader-banner" src="${BANNER}" alt="Riverbend 1st Ward leaders">\n  <header class="gp-head`);
    }
  });

  it('ward name blank: alt is Leaders', () => {
    const gp = loadPortal({ seed: true });
    const html = gp.renderPage_('leader', base(gp, { ward_name: '', leader_banner_url: BANNER }), false);
    expect(html).toContain(`alt="Leaders"`);
  });

  it('escapes the ward name in alt and the address in src; a $ in the address is literal', () => {
    const gp = loadPortal({ seed: true });
    const html = gp.renderPage_('leader', base(gp, { ward_name: 'R & <B> "x"', leader_banner_url: 'https://rb1.example.test/b.png?a=1&b=2' }), false);
    expect(html).toContain('alt="R &amp; &lt;B&gt; &quot;x&quot; leaders"');
    expect(html).toContain('src="https://rb1.example.test/b.png?a=1&amp;b=2"');
    const dollar = gp.renderPage_('leader', base(gp, { leader_banner_url: 'https://rb1.example.test/$&$1$`.png' }), false);
    expect(dollar).toContain('src="https://rb1.example.test/$&amp;$1$`.png"');
  });

  it('only the leader page', () => {
    const gp = loadPortal({ seed: true });
    for (const name of ['serve', 'post', 'me', 'confirm']) {
      for (const fb of [true, false]) {
        const s = base(gp, { leader_banner_url: BANNER });
        const html = gp.renderPage_(name, s, fb);
        expect(html).not.toContain('gp-leader-banner');
        expect(html).toBe(gp.renderPage_(name, base(gp), fb));
      }
    }
  });

  it('a bad address is ignored and reported by Check health', () => {
    for (const v of ['http://x.test/a.png', 'https://x.test/a b.png', 'javascript:alert(1)', 'https://x.test/"><script>x()</script>']) {
      const gp = loadPortal({ seed: true });
      const s = base(gp, { leader_banner_url: v });
      expect(gp.themeOf_(s).leaderBanner).toBe('');
      expect(gp.themeOf_(s).problems).toContain(PROBLEM);
      const html = gp.renderPage_('leader', s, false);
      expect(html).not.toContain('gp-leader-banner');
      expect(html).toBe(gp.renderPage_('leader', base(gp), false));
      setSetting(gp, 'leader_banner_url', v);
      expect(gp.gpMenuCheckHealth().filter((l) => l.includes('leader_banner_url'))).toEqual(['PROBLEM ' + PROBLEM]);
    }
  });

  it('CSS: its own style block in the head, 4:1, full width, cover, rounded, not printed', () => {
    const gp = loadPortal({ seed: true });
    const html = gp.renderPage_('leader', base(gp, { leader_banner_url: BANNER }), false);
    const head = html.slice(0, html.indexOf('</head>'));
    const m = /<style id="gp-leader-banner-css">([\s\S]*?)<\/style>/.exec(head);
    expect(m).not.toBeNull();
    const css = m[1];
    expect(css).toContain('aspect-ratio: 4 / 1');
    expect(css).toContain('width: 100%');
    expect(css).toContain('object-fit: cover');
    expect(css).toContain('border-radius: 4px');
    expect(css).toMatch(/@media print \{ \.gp-leader-banner \{ display: none; \} \}/);
    expect(gp.renderPage_('leader', base(gp), false)).not.toContain('gp-leader-banner-css');
  });

  it("its class is its own: gp.css's .gp-banner (the waiting button) is neither reused nor restyled", () => {
    const gp = loadPortal({ seed: true });
    const css = readFileSync(join(GP_DIR, 'pages', 'gp.css'), 'utf8');
    expect(css).not.toContain('gp-leader-banner');
    const html = gp.renderPage_('leader', base(gp, { leader_banner_url: BANNER }), false);
    const block = /<style id="gp-leader-banner-css">([\s\S]*?)<\/style>/.exec(html)[1];
    expect(block).not.toMatch(/\.gp-banner\b/);
    expect(html).not.toMatch(/<img class="gp-banner"/);
  });

  it('Make hub files carries the banner into leader.html only', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'leader_banner_url', BANNER);
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpMenuMakeHubFiles();
    const file = (name) => [...gp.fakes.drive.files.values()].find((x) => x.name === name && !x.trashed).content;
    expect(file('leader.html')).toContain('<img class="gp-leader-banner"');
    for (const name of ['serve.html', 'post.html', 'me.html', 'confirm.html', 'hub-sections.html']) expect(file(name)).not.toContain('gp-leader-banner');
  });

  it('GP_VERSION is phase-2.11.1: the upgrade from phase-2.11 adds the row as plain text with its note', () => {
    const gp = loadPortal({ seed: true });
    expect(gp.GP_VERSION).toBe('phase-2.11.1');
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.11.1')).toBe(true);
    const keys = gp.SETTINGS_ROWS.map((r) => r[0]);
    expect(keys.indexOf('leader_banner_url')).toBe(keys.indexOf('theme_icon_url') + 1);
    expect(gp.TEXT_SETTINGS).toContain('leader_banner_url');
    const t = gp.serviceTab_('Settings');
    t.remove(t.find('Key', 'leader_banner_url'));
    t.update(t.find('Key', 'theme_accent'), { Value: '#2f5d50' });
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.11');
    gp.gpBegin_();
    gp.ensureUpgraded_();
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    const i = rows.findIndex((r) => r.Key === 'leader_banner_url');
    expect(i).toBeGreaterThan(-1);
    expect(rows.filter((r) => r.Key === 'leader_banner_url')).toHaveLength(1);
    expect(rows[i].Value).toBe('');
    expect(sh.formats.get(`${i + 2},2`)).toBe('@');
    expect(sh.getRange(i + 2, 1).getNote()).toBe([].concat(gp.FIELD_NOTES.settings.leader_banner_url).join('\n'));
    expect(rows.find((r) => r.Key === 'theme_accent').Value).toBe('#2f5d50');
  });

  it('its Help and field note say: 4:1, the sizes, blank, Make hub files, an example', () => {
    const gp = loadPortal({ seed: true });
    const help = gp.SETTINGS_ROWS.find((r) => r[0] === 'leader_banner_url');
    expect(help[1]).toBe('');
    expect(help[2]).toContain('4:1 (2400 x 600 or 1600 x 400)');
    expect(help[2]).toContain('Run Make hub files after a change.');
    const note = [].concat(gp.FIELD_NOTES.settings.leader_banner_url).join('\n');
    expect(note).toContain('2400 × 600 or 1600 × 400');
    expect(note).toContain('Blank: no picture.');
    expect(note).toContain('Example: https://rb1.example.test/links/pictures/leaders.png');
  });
});

// ---------- Task 3: the leader page's screens (sign-in and signed in) ----------

/** The elements open at index i of html (outermost first): [{tag, attrs}]. Scripts, styles and comments skipped. */
function ancestorsAt(html, i) {
  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
  const src = html
    .slice(0, i)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const stack = [];
  for (const m of src.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g)) {
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const at = stack.map((e) => e.tag).lastIndexOf(tag);
      if (at >= 0) stack.length = at;
    } else if (!VOID.has(tag) && !m[3].endsWith('/')) stack.push({ tag, attrs: m[3] });
  }
  return stack;
}

describe('the leader page screens keep the banner and the breadcrumb (2.11.1)', () => {
  it('sign-in screen and signed-in tabs: both stay outside the header the page hides and outside #gp-main', async () => {
    const { openLeader, storage, BOOT, OLD } = await import('./leader-dom.mjs');
    const gp = loadPortal({ seed: true });
    const html = gp.renderPage_('leader', base(gp, { hub_url: 'https://rb1.example.test/links/', leader_banner_url: BANNER }), false);
    for (const marker of ['<nav class="gp-crumbs"', '<img class="gp-leader-banner"']) {
      const at = html.indexOf(marker);
      expect(at).toBeGreaterThan(-1);
      const anc = ancestorsAt(html, at);
      expect(anc.map((e) => e.tag)).toEqual(['html', 'body', 'main']);
      // No ancestor has an id or the hidden class, so nothing the page looks up by id can hide them.
      for (const e of anc) {
        expect(e.attrs).not.toMatch(/\bid=/);
        expect(e.attrs).not.toContain('gp-hidden');
      }
    }

    // The sign-in screen (no link on this device).
    const signin = await openLeader({ signinInfo: { ok: true, signinUrl: '', chooserUrl: '' } }, { html, store: storage() });
    expect(signin.nodes['gp-head'].className).toBe('gp-head gp-signin');
    expect(signin.names()).toEqual(['signinInfo']);
    expect(signin.text()).toMatch(/\S/);
    // Signed in, on the main tabs: the header is hidden, the banner and the breadcrumb are not in it.
    const tabs = await openLeader({ boot: BOOT(), listPosts: { ok: true, posts: BOOT().posts } }, { html, hash: '#k=' + OLD, store: storage() });
    expect(tabs.nodes['gp-head'].className).toBe('gp-head gp-signin gp-hidden');
    expect(tabs.names()).toContain('boot');
    // The page reaches elements only by these ids; none of them holds the banner or the breadcrumb.
    for (const page of [signin, tabs]) {
      for (const id of page.asked) {
        expect(['gp-main', 'gp-head', 'gp-footer']).toContain(id);
      }
    }
  });
});
