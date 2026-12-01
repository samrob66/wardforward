// 2.10 (decision 34, spec section 5): Sam's small items. The Show on Serve wording (two lines,
// Off then On), a new opportunity's When starts on Pick days, a meals draft's Public note stays
// blank, Settings theme_background_fade washes out the band picture, and a quiet Leader sign-in
// link at the foot of the hub snippet and the Service Opportunities page.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPortal, setSetting, versionAtLeast } from './harness.mjs';
import { GP_DIR, PAGE_NAMES, buildPage } from '../build.mjs';
import { openLeader, storage, OLD, BOOT, postOf } from './leader-dom.mjs';

const SHOW_OFF =
  "Turned OFF: Members can't see it yet unless we send them the link directly (this lets us hold off sign-ups until the parents have approved, the baby has arrived, and the ministering circle has had the chance to sign up).";
const SHOW_ON = 'Turned ON: The rest of the members see it in the Service Portal (but we still want to send out the link via Discord and email).';
const BG = 'https://example.github.io/rb1links/background.png';
const read = (f) => readFileSync(join(GP_DIR, 'pages', f), 'utf8');

describe('Show on Serve wording (spec 5.2)', () => {
  const lines = (node) => node.all().filter((n) => n.tagName === 'p').map((n) => n.textContent);

  it('the new opportunity form shows the two exact lines under the toggle', async () => {
    const page = await openLeader({ boot: BOOT() }, { hash: '#k=' + OLD, store: storage() });
    await page.click(page.all().find((n) => n.tagName === 'nav').children.find((b) => b && /New/.test(b.textContent)));
    const box = page.all().find((n) => n.id === 'gp-show');
    expect(box).toBeTruthy();
    const mean = page.all().find((n) => /gp-showmean/.test(n.className));
    expect(lines(mean)).toEqual([SHOW_OFF, SHOW_ON]);
  });

  it('the switch on a post shows them too', async () => {
    const page = await openLeader({ boot: BOOT({ posts: [postOf({ showOnServe: false, progress: [] })] }) }, { hash: '#k=' + OLD, store: storage() });
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    expect(page.all().find((n) => n.attrs.role === 'switch')).toBeTruthy();
    const mean = page.all().find((n) => /gp-showmean/.test(n.className));
    expect(lines(mean)).toEqual([SHOW_OFF, SHOW_ON]);
  });

  it('the Show on Serve column note says the same', () => {
    const gp = loadPortal();
    const note = [].concat(gp.FIELD_NOTES.tabs.Posts['Show on Serve']).join('\n');
    expect(note).toMatch(/No \(turned OFF\): members can't see it yet unless we send them the link directly/);
    expect(note).toMatch(/Yes \(turned ON\): the rest of the members see it in the Service Portal/);
    expect(note).toMatch(/Discord and email/);
  });
});

describe('When starts on Pick days (spec 5.3)', () => {
  it('a new opportunity starts on Pick days', async () => {
    const page = await openLeader({ boot: BOOT() }, { hash: '#k=' + OLD, store: storage() });
    await page.click(page.all().find((n) => n.tagName === 'nav').children.find((b) => b && /New/.test(b.textContent)));
    const on = page.all().find((n) => n.attrs.role === 'radio' && n.attrs['aria-checked'] === 'true');
    expect(on.textContent).toBe('Pick days');
  });

  it('editing keeps the post\'s own kind: one date opens in Once', async () => {
    const one = postOf({ slots: [postOf().slots[0]], signups: [] });
    const page = await openLeader(
      { boot: BOOT({ posts: [one] }), getPost: { ok: true, post: { ...one, publicNote: '', privateDetails: '', cutoffHours: 24 } } },
      { hash: '#k=' + OLD, store: storage() }
    );
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    await page.menu('Edit');
    expect(page.all().find((n) => n.attrs.role === 'radio' && n.attrs['aria-checked'] === 'true').textContent).toBe('Once');
  });
});

describe('meals drafts leave Public note blank (spec 5.4)', () => {
  it('mealDraftFromRequest_ writes no Public note; every other field as before', () => {
    const gp = loadPortal({ seed: true });
    const kind = { Id: 'meal-baby-request', Name: 'Meals for New Moms & Dads', 'Owning organizations': 'Relief Society' };
    const oc = { Id: 'meals-new-moms', 'Owning organizations': 'Relief Society', 'Default audiences': 'Sisters' };
    const r = {
      'Request id': 'r1',
      "Mom's name": 'Anna Sample',
      "Mom's phone": '555-0100',
      "Mom's email": 'anna.sample@example.test',
      Address: '123 Example Lane',
      'Meals start': '3 days after baby comes',
      'How often': 'Every other day',
      'Specific dates': 'Jan 18',
      Allergies: 'No peanuts',
    };
    const d = JSON.parse(JSON.stringify(gp.mealDraftFromRequest_(gp.settings_(), kind, oc, r, '2026-12-01 10:00')));
    expect(d.post['Public note']).toBe('');
    expect(JSON.stringify(d.post)).not.toMatch(/Meals start|How often|Every other day|Jan 18/);
    expect(d.post).toMatchObject({ Title: 'Meals for the Sample family', Allergies: 'No peanuts', 'Show on Serve': 'No', Status: 'Draft', 'Family emails': 'anna.sample@example.test' });
    expect(d.post['Private details']).toBe('Address: 123 Example Lane\nAnna: 555-0100');
  });
});

describe('theme_background_fade (spec 5.5)', () => {
  function themed(values = {}) {
    const gp = loadPortal({ seed: true });
    for (const [k, v] of Object.entries({ theme_background_url: BG, ...values })) setSetting(gp, k, v);
    return gp;
  }
  const head = (gp, name = 'leader') => {
    const m = /<style id="gp-theme">([\s\S]*?)<\/style>/.exec(gp.renderPage_(name, gp.settings_(), false));
    return m ? m[1] : '';
  };
  const VEIL = (a) => `body::before { background-image: linear-gradient(rgba(238, 240, 237, ${a}), rgba(238, 240, 237, ${a})), url("${BG}"); }`;

  it('50% lays a veil at 0.5 over the picture, on every page (exec and hub copies)', () => {
    const gp = themed({ theme_background_fade: '50%' });
    expect(gp.themeOf_(gp.settings_()).fade).toBe(50);
    for (const name of PAGE_NAMES) {
      expect(head(gp, name)).toContain(VEIL(0.5));
      expect(gp.renderPage_(name, gp.settings_(), true)).toContain(VEIL(0.5));
    }
    for (const [v, a] of [['30', 0.3], ['90%', 0.9], ['12.5%', 0.125], [' 75 % ', 0.75], ['0.5', 0.005]]) {
      const g = themed({ theme_background_fade: v });
      expect(head(g)).toContain(VEIL(a));
    }
    expect(gp.gpMenuCheckHealth().filter((l) => l.includes('theme_background_fade'))).toEqual([]);
  });

  it('0 and blank: the head is exactly today\'s', () => {
    const today = head(themed());
    expect(today).toContain('--gp-band');
    expect(head(themed({ theme_background_fade: '0' }))).toBe(today);
    expect(head(themed({ theme_background_fade: '0%' }))).toBe(today);
    expect(head(themed({ theme_background_fade: '' }))).toBe(today);
    expect(today).not.toContain('linear-gradient');
  });

  it('95% or abc: ignored (today\'s head) and Check health names it', () => {
    const today = head(themed());
    for (const v of ['95%', 'abc', '-10%', '50%%', '1e1', '50; color:red', '</style>']) {
      const gp = themed({ theme_background_fade: v });
      expect(head(gp)).toBe(today);
      expect(gp.gpMenuCheckHealth().filter((l) => l.startsWith('PROBLEM') && l.includes('theme_background_fade'))).toEqual(['PROBLEM theme_background_fade must be a percent from 0% to 90%; it is ignored.']);
    }
  });

  it('no picture: no veil', () => {
    const gp = themed({ theme_background_url: '', theme_background_fade: '50%' });
    expect(gp.renderPage_('serve', gp.settings_(), false)).not.toContain('linear-gradient(rgba');
  });

  it('the veil is the page colour gp.css uses (--gp-page)', () => {
    const gp = loadPortal();
    const hex = /--gp-page:\s*#([0-9a-f]{6})/i.exec(read('gp.css'))[1];
    const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');
    expect(gp.THEME_VEIL_RGB).toBe(rgb);
  });

  it('the upgrade from phase-2.9.2 adds the row as plain text with its note; GP_VERSION is phase-2.10', () => {
    const gp = loadPortal({ seed: true });
    expect(gp.GP_VERSION).toBe('phase-2.10');
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.10')).toBe(true);
    const t = gp.serviceTab_('Settings');
    t.remove(t.find('Key', 'theme_background_fade'));
    t.update(t.find('Key', 'theme_accent'), { Value: '#2f5d50' });
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.9.2');
    gp.gpBegin_();
    gp.ensureUpgraded_();
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe('phase-2.10');
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    const i = rows.findIndex((r) => r.Key === 'theme_background_fade');
    expect(i).toBeGreaterThan(-1);
    expect(rows.filter((r) => r.Key === 'theme_background_fade')).toHaveLength(1);
    expect(sh.formats.get(`${i + 2},2`)).toBe('@');
    expect(sh.getRange(i + 2, 1).getNote()).toBe([].concat(gp.FIELD_NOTES.settings.theme_background_fade).join('\n'));
    expect(rows.find((r) => r.Key === 'theme_accent').Value).toBe('#2f5d50');
    // Typed as text, 50% stays "50%" (Sheets would otherwise make it 0.5).
    sh.getRange(i + 2, 2).setValue('50%');
    expect(sh.raw()[i + 1][1]).toBe('50%');
    // The upgrade also rewrote the Show on Serve header note.
    const posts = gp.fakes.spreadsheet.getSheetByName('Posts');
    const col = posts.raw()[0].indexOf('Show on Serve') + 1;
    expect(posts.getRange(1, col).getNote()).toContain('turned OFF');
  });

  it('its field note and Settings help say what it does, the range and an example', () => {
    const gp = loadPortal();
    const note = [].concat(gp.FIELD_NOTES.settings.theme_background_fade).join('\n');
    expect(note).toMatch(/0%/);
    expect(note).toMatch(/90%/);
    expect(note).toMatch(/Blank/);
    expect(note).toMatch(/Example: 50%/);
    expect(gp.SETTINGS_ROWS.find((r) => r[0] === 'theme_background_fade')).toBeTruthy();
    expect(gp.TEXT_SETTINGS).toContain('theme_background_fade');
  });
});

describe('Leader sign-in link (spec 5.6)', () => {
  it('the hub snippet has it at its foot, inside .gp-svc, relative like serve.html', () => {
    const html = read('hub-sections.html');
    const link = '<a class="gp-leader-in" href="leader.html">Leader sign-in</a>';
    expect(html).toContain(link);
    const start = html.indexOf('<div class="columns gp-svc"');
    const end = html.indexOf('<!-- END Service Portal sections -->');
    expect(html.indexOf(link)).toBeGreaterThan(start);
    expect(html.indexOf(link)).toBeLessThan(end);
    // After the cards (the foot), and its style is scoped to .gp-svc.
    expect(html.indexOf(link)).toBeGreaterThan(html.indexOf('<!-- END Christmas card -->'));
    expect(html).toMatch(/\.gp-svc \.gp-leader-in \{/);
    const gp = loadPortal({ seed: true });
    expect(gp.renderHubSections_(gp.settings_(), null)).toContain(link);
  });

  it('the Service Opportunities page has it at its foot, pointing where the other links go', async () => {
    const html = read('serve.html');
    expect(html).toContain('<a class="gp-leader-in" id="gp-leader-in" href="leader.html">Leader sign-in</a>');
    expect(html.indexOf('gp-leader-in')).toBeGreaterThan(html.indexOf('id="gp-main"'));
    expect(buildPage('serve')).toContain("leaderIn.setAttribute('href', GP.pageUrl('leader'))");
    // It is small and quiet: not a button.
    expect(html).not.toMatch(/<button[^>]*>\s*Leader sign-in/);
    expect(read('gp.css')).toMatch(/\.gp-leader-in \{ color: var\(--gp-muted\); \}/);
  });
});
