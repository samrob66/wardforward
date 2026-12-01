// 2.3: the ward's look on every portal page (decision 20). Settings theme_background_url,
// theme_accent, theme_font and theme_heading_font; blank keeps today's look.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPortal, setSetting, versionAtLeast } from './harness.mjs';
import { GP_DIR, PAGE_NAMES } from '../build.mjs';

const BG = 'https://example.github.io/rb1links/background.png';

function themed(values = {}) {
  const gp = loadPortal({ seed: true });
  const v = { theme_background_url: BG, theme_accent: '#2f5d50', theme_font: 'Lora', ...values };
  for (const [k, val] of Object.entries(v)) setSetting(gp, k, val);
  return gp;
}

describe('theme settings', () => {
  it('Set up adds the five rows (blank)', () => {
    const gp = loadPortal({ seed: true });
    const keys = gp.fakes.spreadsheet.rowsOf('Settings').map((r) => r.Key);
    for (const k of ['theme_background_url', 'theme_accent', 'theme_font', 'theme_heading_font', 'form_template_url']) expect(keys).toContain(k);
    const s = gp.settings_();
    for (const k of ['theme_background_url', 'theme_accent', 'theme_font', 'theme_heading_font', 'form_template_url']) expect(s[k]).toBe('');
  });

  it('a ward on 2.2 that only pastes Code.gs gets the rows from its next job', () => {
    const gp = loadPortal({ seed: true });
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const t = gp.table_(sh);
    t.removeMany(t.rows().filter((r) => String(r.Key).startsWith('theme_') || r.Key === 'form_template_url'));
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.2');
    gp.gpBegin_();
    gp.gpTenMinute();
    const keys = gp.fakes.spreadsheet.rowsOf('Settings').map((r) => r.Key);
    expect(keys).toContain('theme_background_url');
    expect(keys).toContain('form_template_url');
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
  });

  it('blank keeps today\'s look: no theme block, no font link', () => {
    const gp = loadPortal({ seed: true });
    for (const name of PAGE_NAMES) {
      const html = gp.renderPage_(name, gp.settings_(), false);
      expect(html).not.toContain('fonts.googleapis.com');
      expect(html).not.toContain('id="gp-theme"');
    }
  });

  it('valid values reach every page as CSS variables, with one Google Fonts link', () => {
    const gp = themed({ theme_heading_font: 'Playfair Display' });
    for (const name of PAGE_NAMES) {
      const html = gp.renderPage_(name, gp.settings_(), name === 'leader');
      expect(html).toContain('<style id="gp-theme">');
      expect(html).not.toContain('url(&quot;'); // CSS is not HTML-escaped inside <style>
      // 2.5: the picture is the band across the top; text sits on plain paper below it.
      expect(html).toContain(`--gp-band: url("${BG}")`);
      expect(html).not.toContain('--gp-bg:');
      expect(html).not.toContain('--gp-panel');
      expect(html).toContain('--gp-accent: #2f5d50');
      expect(html).toContain("--gp-font: 'Lora', Georgia, 'Times New Roman', serif");
      expect(html).toContain("--gp-heading-font: 'Playfair Display', Georgia, 'Times New Roman', serif");
      const links = html.match(/<link [^>]*fonts\.googleapis\.com[^>]*>/g) || [];
      expect(links).toEqual(['<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lora&amp;family=Playfair+Display&amp;display=swap">']);
      // The theme comes after gp.css, inside <head>.
      expect(html.indexOf('id="gp-theme"')).toBeGreaterThan(html.indexOf('--gp-ink'));
      expect(html.indexOf('id="gp-theme"')).toBeLessThan(html.indexOf('</head>'));
    }
  });

  it('a dark accent also colours links and buttons; a light one only rules and bars', () => {
    const dark = themed().renderPage_('serve', themed().settings_(), false);
    expect(dark).toContain('--gp-link: #2f5d50');
    expect(dark).toContain('--gp-button: #2f5d50');
    const gp = themed({ theme_accent: '#c9e8d0' });
    const light = gp.renderPage_('serve', gp.settings_(), false);
    expect(light).toContain('--gp-accent: #c9e8d0');
    expect(light).toContain('--gp-bar: #c9e8d0');
    expect(light).not.toContain('--gp-link: #c9e8d0');
    expect(light).not.toContain('--gp-button: #c9e8d0');
  });

  it('only one value set: only that one is used', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'theme_accent', '#2f5d50');
    const html = gp.renderPage_('confirm', gp.settings_(), false);
    expect(html).toContain('--gp-accent: #2f5d50');
    expect(html).not.toContain('--gp-band: url("http'); // gp.css's own drawn band only
    expect(html).not.toContain('fonts.googleapis.com');
  });

  it('bad values are ignored (nothing injected) and Check health reports each as PROBLEM', () => {
    const bad = {
      theme_background_url: 'https://example.test/a.png");}body{color:red',
      theme_accent: 'red',
      theme_font: 'Lora;}</style><script>x()</script>',
      theme_heading_font: 'A very long font name that goes past forty characters',
    };
    const gp = themed(bad);
    const html = gp.renderPage_('serve', gp.settings_(), false);
    expect(html).not.toContain('id="gp-theme"');
    expect(html).not.toContain('color:red');
    expect(html).not.toContain('x()');
    expect(html).not.toContain('fonts.googleapis.com');
    const lines = gp.gpMenuCheckHealth().filter((l) => /theme_/.test(l));
    expect(lines).toHaveLength(4);
    for (const l of lines) expect(l).toMatch(/^PROBLEM /);
    for (const k of Object.keys(bad)) expect(lines.some((l) => l.includes(k))).toBe(true);
  });

  it('only https pictures: javascript:, data: and http: are refused', () => {
    for (const u of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'http://example.test/a.png', 'https://exa mple.test/a.png', "https://example.test/a'.png", 'https://example.test/a\\b.png']) {
      const gp = themed({ theme_background_url: u });
      const html = gp.renderPage_('serve', gp.settings_(), false);
      expect(html).not.toContain('--gp-band: url("' + u);
      expect(html.match(/--gp-band:/g)).toHaveLength(1); // gp.css's own drawn band only
      expect(gp.gpMenuCheckHealth().some((l) => l.startsWith('PROBLEM') && l.includes('theme_background_url'))).toBe(true);
    }
  });

  it('valid theme values give no theme PROBLEM line in Check health', () => {
    const gp = themed({ theme_heading_font: 'Playfair Display' });
    expect(gp.gpMenuCheckHealth().filter((l) => /theme_/.test(l) && l.startsWith('PROBLEM'))).toEqual([]);
  });

  it('Make hub files writes the themed pages', () => {
    const gp = themed();
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpMenuMakeHubFiles();
    const serve = [...gp.fakes.drive.files.values()].find((f) => f.name === 'serve.html' && !f.trashed).content;
    expect(serve).toContain('id="gp-theme"');
    expect(serve).toContain(BG);
  });

  it('gp.css draws the band from --gp-band (a drawn stand-in by default) and uses the theme variables', () => {
    const css = readFileSync(join(GP_DIR, 'pages', 'gp.css'), 'utf8');
    expect(css).toMatch(/--gp-band:\s*url\("data:image\/svg\+xml,/);
    expect(css).toMatch(/body::before\s*\{[^}]*height:\s*300px/);
    expect(css).toMatch(/body::before\s*\{[^}]*background-image:\s*var\(--gp-band\)/);
    expect(css).toMatch(/@media \(min-width: 900px\)\s*\{\s*body::before\s*\{\s*height:\s*380px/);
    expect(css).toMatch(/var\(--gp-button, var\(--gp-heading\)\)/);
    expect(css).toMatch(/var\(--gp-heading-font, var\(--gp-font\)\)/);
    expect(css).toMatch(/@media print\s*\{[^]*body::before/);
  });

  it('touch targets: the skip switch and calendar days are 44px tall; the form\'s audience picker has its own class', () => {
    const css = readFileSync(join(GP_DIR, 'pages', 'gp.css'), 'utf8');
    expect(css).toMatch(/\.gp-sw \{[^}]*height: 44px[^}]*min-height: 44px/);
    expect(css).toMatch(/\.gp-cal-day \{[^}]*min-height: 44px/);
    expect(css).toMatch(/\.gp-aud-pick \{/);
    expect(css).not.toMatch(/\.gp-aud label/);
  });

  it('nothing from a real ward is in the portal sources', () => {
    for (const f of ['gp.css', ...PAGE_NAMES.map((n) => n + '.html')]) {
      // The real ward's short name, town and background picture, spelled indirectly so this
      // file stays clean for the same search.
      const banned = new RegExp(['bTQ0', 'bWFwbGV0b24=', 'cGFzdHVyZXM='].map((b) => Buffer.from(b, 'base64').toString()).join('|'), 'i');
      expect(readFileSync(join(GP_DIR, 'pages', f), 'utf8')).not.toMatch(banned);
    }
  });
});


// ---------- 2.9.2: theme_background_position (which part of the picture the top band shows) ----------

describe('theme_background_position (2.9.2)', () => {
  const POS_PROBLEM = 'theme_background_position must be top, center, bottom or a percent from 0% to 100%; it is ignored.';
  const head = (gp) => {
    const m = /<style id="gp-theme">([\s\S]*?)<\/style>/.exec(gp.renderPage_('leader', gp.settings_(), false));
    return m ? m[1] : '';
  };

  it('bottom, top, center and percents put the band\'s picture there, on every page', () => {
    for (const [v, want] of [['bottom', 'center bottom'], ['Bottom ', 'center bottom'], ['TOP', 'center top'], ['center', 'center center'], ['85%', 'center 85%'], ['0%', 'center 0%'], ['100%', 'center 100%'], ['12.5%', 'center 12.5%']]) {
      const gp = themed({ theme_background_position: v });
      expect(gp.themeOf_(gp.settings_()).backgroundPosition).toBe(want.slice(7));
      for (const name of PAGE_NAMES) {
        const html = gp.renderPage_(name, gp.settings_(), name === 'leader');
        expect(html).toContain(`background-position: ${want}`);
      }
      expect(gp.gpMenuCheckHealth().filter((l) => l.includes('theme_background_position'))).toEqual([]);
    }
  });

  it('blank keeps the middle: no background-position override', () => {
    const gp = themed();
    expect(gp.themeOf_(gp.settings_()).backgroundPosition).toBe('');
    expect(head(gp)).toContain('--gp-band');
    expect(head(gp)).not.toContain('background-position');
  });

  it('no picture: no override even with a position', () => {
    const gp = themed({ theme_background_url: '', theme_background_position: 'bottom' });
    expect(gp.renderPage_('serve', gp.settings_(), false)).not.toContain('center bottom');
  });

  it('a bad value is ignored, nothing of it reaches the page, and Check health names it', () => {
    for (const v of ['101%', '-5%', 'left', 'bottom; color:red', '85', '</style><script>x()</script>', '50 %', '1e2%', 0.85]) {
      const gp = themed({ theme_background_position: v });
      expect(gp.themeOf_(gp.settings_()).backgroundPosition).toBe('');
      expect(gp.themeOf_(gp.settings_()).problems).toEqual([POS_PROBLEM]);
      const html = gp.renderPage_('serve', gp.settings_(), false);
      expect(html).not.toMatch(/body::before \{ background-position/);
      for (const bit of ['color:red', 'x()', '101%', '-5%']) expect(html).not.toContain(bit);
      const lines = gp.gpMenuCheckHealth().filter((l) => l.includes('theme_background_position'));
      expect(lines).toEqual(['PROBLEM ' + POS_PROBLEM]);
    }
  });

  it('Make hub files writes the hub pages with the position too', () => {
    const gp = themed({ theme_background_position: 'bottom' });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpMenuMakeHubFiles();
    for (const name of PAGE_NAMES) {
      const f = [...gp.fakes.drive.files.values()].find((x) => x.name === name + '.html' && !x.trashed).content;
      expect(f).toContain('background-position: center bottom');
    }
  });

  it('Set up and the phase-2.9.2 upgrade add the row as plain text with its note; other rows are kept', () => {
    const gp = loadPortal({ seed: true });
    const rows0 = gp.fakes.spreadsheet.rowsOf('Settings');
    expect(rows0.map((r) => r.Key)).toContain('theme_background_position');
    const t = gp.serviceTab_('Settings');
    t.remove(t.find('Key', 'theme_background_position'));
    t.update(t.find('Key', 'theme_accent'), { Value: '#2f5d50' });
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.9');
    gp.gpBegin_();
    gp.ensureUpgraded_();
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.9.2')).toBe(true);
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    const i = rows.findIndex((r) => r.Key === 'theme_background_position');
    expect(i).toBeGreaterThan(-1);
    expect(rows[i].Value).toBe('');
    expect(sh.formats.get(`${i + 2},2`)).toBe('@');
    expect(sh.getRange(i + 2, 1).getNote()).toBe([].concat(gp.FIELD_NOTES.settings.theme_background_position).join('\n'));
    expect(rows.filter((r) => r.Key === 'theme_accent')).toEqual([expect.objectContaining({ Value: '#2f5d50' })]);
    expect(rows.filter((r) => r.Key === 'theme_background_position')).toHaveLength(1);
  });

  it('its field note says what it does, the default and an example', () => {
    const gp = loadPortal({ seed: true });
    const note = [].concat(gp.FIELD_NOTES.settings.theme_background_position).join('\n');
    expect(note).toMatch(/band/);
    expect(note).toMatch(/Blank/);
    expect(note).toMatch(/Example: .*bottom/);
  });
});

// ---------- 2.10.2: theme_icon_url (the page icon: browser tab and Add to Home Screen) ----------

describe('theme_icon_url (2.10.2)', () => {
  const ICON = 'https://rb1.example.test/icon-180.png';
  const ICON_PROBLEM = 'theme_icon_url must be a full https address of a picture (no spaces or quotes); it is ignored.';
  const tags = (u) => `<link rel="icon" href="${u}">\n<link rel="apple-touch-icon" href="${u}">\n`;
  const hubFile = (gp, name) => [...gp.fakes.drive.files.values()].find((x) => x.name === name && !x.trashed).content;

  it('set: every page shell carries both icon links inside <head>, the address HTML-escaped', () => {
    const gp = themed({ theme_icon_url: ICON });
    expect(gp.themeOf_(gp.settings_()).icon).toBe(ICON);
    for (const name of PAGE_NAMES) {
      for (const fallback of [false, true]) {
        const html = gp.renderPage_(name, gp.settings_(), fallback);
        const i = html.indexOf(tags(ICON));
        expect(i).toBeGreaterThan(-1);
        expect(i).toBeLessThan(html.indexOf('</head>'));
        expect(html.split('rel="apple-touch-icon"')).toHaveLength(2);
      }
    }
    const amp = themed({ theme_icon_url: 'https://rb1.example.test/icon.png?v=2&s=180' });
    expect(amp.renderPage_('serve', amp.settings_(), false)).toContain(tags('https://rb1.example.test/icon.png?v=2&amp;s=180'));
    expect(gp.gpMenuCheckHealth().filter((l) => l.includes('theme_icon_url'))).toEqual([]);
  });

  it('set, with no other theme value: the icon links still go in (and no theme block)', () => {
    const gp = themed({ theme_background_url: '', theme_accent: '', theme_font: '', theme_icon_url: ICON });
    const html = gp.renderPage_('leader', gp.settings_(), false);
    expect(html).toContain(tags(ICON));
    expect(html).not.toContain('gp-theme');
  });

  it("the web app page gets the links and setFaviconUrl (the tab is outside Google's frame)", () => {
    const gp = themed({ theme_icon_url: ICON });
    const out = gp.doGet({ parameter: { page: 'serve' } });
    expect(out.favicon).toBe(ICON);
    expect(out.html).toContain(tags(ICON));
  });

  it('a refused setFaviconUrl never breaks the page', () => {
    const gp = themed({ theme_icon_url: ICON });
    const make = gp.HtmlService.createHtmlOutput;
    gp.HtmlService.createHtmlOutput = (h) => {
      const o = make(h);
      o.setFaviconUrl = () => {
        throw new Error('Invalid argument: url');
      };
      return o;
    };
    const out = gp.doGet({ parameter: { page: 'post' } });
    expect(out.html).toContain(tags(ICON));
    expect(out.title).toContain('·');
    // Logged at most once an hour, not on every page view.
    for (let n = 0; n < 4; n++) gp.doGet({ parameter: { page: n % 2 ? 'serve' : 'post' } });
    const refused = () => gp.fakes.system.rowsOf('Log').filter((l) => l.What === 'favicon refused');
    expect(refused()).toHaveLength(1);
    expect(String(refused()[0].Detail)).toContain('Invalid argument');
  });

  it('blank: no icon tags, no favicon, pages byte-identical to a sheet without the row', () => {
    const gp = themed({ theme_icon_url: '' });
    const s = gp.settings_();
    const without = { ...s };
    delete without.theme_icon_url;
    for (const name of PAGE_NAMES) {
      const html = gp.renderPage_(name, s, false);
      expect(html).toBe(gp.renderPage_(name, without, false));
      expect(html).not.toMatch(/rel="(icon|apple-touch-icon)"/);
    }
    expect(gp.doGet({ parameter: { page: 'serve' } }).favicon).toBeUndefined();
    expect(gp.themeOf_(s).problems).toEqual([]);
  });

  it('unsafe: ignored, nothing of it reaches the page, no favicon, and Check health names it', () => {
    for (const v of ['http://rb1.example.test/icon.png', 'javascript:alert(1)', 'data:image/png;base64,AAAA', 'https://rb1.example.test/a b.png', 'https://rb1.example.test/"><script>x()</script>', "https://rb1.example.test/a'.png", 'icon.png']) {
      const gp = themed({ theme_icon_url: v });
      expect(gp.themeOf_(gp.settings_()).icon).toBe('');
      expect(gp.themeOf_(gp.settings_()).problems).toEqual([ICON_PROBLEM]);
      const html = gp.renderPage_('serve', gp.settings_(), false);
      expect(html).not.toMatch(/rel="(icon|apple-touch-icon)"/);
      for (const bit of ['x()', 'alert(1)', 'base64']) expect(html).not.toContain(bit);
      expect(gp.doGet({ parameter: { page: 'serve' } }).favicon).toBeUndefined();
      expect(gp.gpMenuCheckHealth().filter((l) => l.includes('theme_icon_url'))).toEqual(['PROBLEM ' + ICON_PROBLEM]);
    }
  });

  it('Make hub files writes the icon into all five pages, and nothing into hub-sections.html', () => {
    const gp = themed({ theme_icon_url: ICON });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpMenuMakeHubFiles();
    for (const name of ['leader', 'serve', 'post', 'confirm', 'me']) expect(hubFile(gp, name + '.html')).toContain(tags(ICON));
    expect(hubFile(gp, 'hub-sections.html')).not.toMatch(/rel="(icon|apple-touch-icon)"|icon-180/);
  });

  it('GP_VERSION is phase-2.10.2: the upgrade from phase-2.10 adds the row as plain text with its note and rewrites the Picture note', () => {
    const gp = loadPortal({ seed: true });
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.10.2')).toBe(true);
    const keys = gp.SETTINGS_ROWS.map((r) => r[0]);
    expect(keys.indexOf('theme_icon_url')).toBe(keys.indexOf('theme_background_url') + 1);
    expect(gp.TEXT_SETTINGS).toContain('theme_icon_url');
    const t = gp.serviceTab_('Settings');
    t.remove(t.find('Key', 'theme_icon_url'));
    t.update(t.find('Key', 'theme_accent'), { Value: '#2f5d50' });
    const cats = gp.fakes.spreadsheet.getSheetByName('Categories');
    const pcol = cats.raw()[0].indexOf('Picture') + 1;
    cats.getRange(1, pcol).setNote('old note');
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.10');
    gp.gpBegin_();
    gp.ensureUpgraded_();
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    const i = rows.findIndex((r) => r.Key === 'theme_icon_url');
    expect(i).toBeGreaterThan(-1);
    expect(rows.filter((r) => r.Key === 'theme_icon_url')).toHaveLength(1);
    expect(rows[i].Value).toBe('');
    expect(sh.formats.get(`${i + 2},2`)).toBe('@');
    expect(sh.getRange(i + 2, 1).getNote()).toBe([].concat(gp.FIELD_NOTES.settings.theme_icon_url).join('\n'));
    expect(rows.find((r) => r.Key === 'theme_accent').Value).toBe('#2f5d50');
    expect(cats.getRange(1, pcol).getNote()).toBe([].concat(gp.FIELD_NOTES.tabs.Categories.Picture).join('\n'));
  });

  it('its Help and field note say: square PNG, 180 x 180, solid background, where it shows, blank, Make hub files, an example', () => {
    const gp = loadPortal({ seed: true });
    const help = gp.SETTINGS_ROWS.find((r) => r[0] === 'theme_icon_url');
    expect(help[1]).toBe('');
    expect(help[2]).toMatch(/Run Make hub files after a change\.$/);
    const note = [].concat(gp.FIELD_NOTES.settings.theme_icon_url).join('\n');
    for (const re of [/square PNG/, /180 × 180/, /solid/, /transparent/, /black/, /tab/, /Add to Home Screen/, /Blank: no icon/, /Make hub files/, /Example: https:\/\/[a-z0-9.]*example\.test\//]) expect(note).toMatch(re);
  });
});
