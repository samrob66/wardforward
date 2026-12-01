// 2.9 (decision 31): the hub section in the hub's own card style, and the Christmas giving card.
// Spec docs/superpowers/specs/2026-11-29-google-portal-hub-card-christmas-design.md;
// plan docs/superpowers/plans/2026-11-29-google-portal-2.9-hub-card-christmas.md.
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPortal, setSetting, versionAtLeast } from './harness.mjs';
import { FakeForm } from './fakes.mjs';

const TEMPLATE = readFileSync(fileURLToPath(new URL('../pages/hub-sections.html', import.meta.url)), 'utf8');
const plain = (x) => JSON.parse(JSON.stringify(x));

/** A portal after a full Set up (System Sheet, request forms and sheets, the giving form too). */
function afterSetUp() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.gpBegin_();
  setSetting(gp, 'serve_short_link', 'https://zippa.run/rb1Serve');
  return gp;
}

const sysFiles = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID')).rowsOf('Request files');
const givingId = (gp) => sysFiles(gp).find((f) => f['Category id'] === 'christmas-giving')['Form id'];

/** The part a hub owner pastes: from BEGIN to END. */
const snippetOf = (html) => html.slice(html.indexOf('<!-- BEGIN Service Portal sections -->'), html.indexOf('<!-- END Service Portal sections -->'));
/** The pasted part's markup, after its styles. */
const markupOf = (html) => snippetOf(html).slice(snippetOf(html).indexOf('</style>'));

/** Runs the snippet's inline script against a tiny DOM, as if today were month-day `md` (e.g. '12-25'). */
function runScript(html, md, year = 2026) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  expect(scripts).toHaveLength(1);
  const [mo, d] = md.split('-').map(Number);
  const card = { hidden: true, className: 'card gp-festive' };
  const wrap = { className: 'columns gp-svc' };
  const RealDate = Date;
  function FakeDate(...a) {
    return a.length ? new RealDate(...a) : new RealDate(year, mo - 1, d, 12, 0, 0);
  }
  const document = { getElementById: (id) => ({ 'gp-svc-xmas': card, 'gp-svc': wrap })[id] || null };
  vm.runInContext(scripts[0], vm.createContext({ document, Date: FakeDate }));
  return { shown: card.hidden === false, two: /(^|\s)gp-svc-two(\s|$)/.test(wrap.className) };
}

// ---------- task 1: the hub's own card style, out of season ----------

describe('task 1: the snippet uses the hub page\'s own card markup', () => {
  it('keeps the BEGIN/END markers and the hub classes, with no Hymnal gp-hub-* classes, PNGs or images', () => {
    expect(TEMPLATE).toContain('<!-- BEGIN Service Portal sections -->');
    expect(TEMPLATE).toContain('<!-- END Service Portal sections -->');
    const s = snippetOf(TEMPLATE);
    for (const c of ['class="column-heading">Service Opportunities</div>', 'class="card"', 'class="card-top"', '<a class="main-link" href="serve.html">', 'class="link-icon"', 'class="link-label"', '<button class="qr-btn" type="button"', '<div class="tiny-url">{{SERVE_SHORT_LINK}}</div>']) {
      expect(s).toContain(c);
    }
    expect(s).toMatch(/class="columns gp-svc"/);
    expect(s).toMatch(/class="column gp-svc-col"/);
    expect(TEMPLATE).not.toMatch(/gp-hub-/);
    expect(TEMPLATE).not.toMatch(/\.png|<img/i);
    expect(s).toContain(`onclick="openQR('Service Opportunities','https://{{SERVE_SHORT_LINK}}')"`);
    expect(s).toMatch(/Show<br\s*\/?>QR Code/);
  });

  it('has the hand-holding-a-heart outline icon in place of the arrow', () => {
    const s = snippetOf(TEMPLATE);
    expect(s).toContain('M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16');
    expect(s).toContain('M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7');
    expect(s).not.toContain('M9 6l6 6-6 6'); // the old › arrow
  });

  it('scopes every style rule inside .gp-svc, so nothing else on the hub page changes', () => {
    const css = TEMPLATE.slice(TEMPLATE.indexOf('<style>') + 7, TEMPLATE.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(TEMPLATE.match(/<style>/g)).toHaveLength(1);
    // Selectors are whatever comes before a "{" that is not an at-rule.
    const selectors = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((sel) => !sel.startsWith('@'));
    expect(selectors.length).toBeGreaterThan(8);
    for (const sel of selectors) for (const part of sel.split(',')) expect(part.trim()).toMatch(/^\.gp-svc($|[\s.[:])/);
    expect(css).not.toMatch(/\bbody\b|\bhtml\b|:root/);
  });

  it('lines the heading up with the Ward Links / Interviews columns: one column out of season, both columns in season', () => {
    const css = TEMPLATE.slice(TEMPLATE.indexOf('<style>'), TEMPLATE.indexOf('</style>'));
    // The hub's columns are at most 460px, 1.25rem apart (final-index.html).
    expect(css).toMatch(/\.gp-svc \.gp-svc-col\s*\{[^}]*max-width:\s*460px/);
    expect(css).toMatch(/\.gp-svc\.gp-svc-two \.gp-svc-col\s*\{[^}]*max-width:\s*calc\(920px \+ 1\.25rem\)/);
    expect(css).toMatch(/\.gp-svc\.gp-svc-two \.gp-svc-cards\s*\{[^}]*grid-template-columns:\s*1fr 1fr[^}]*gap:\s*1\.25rem/);
    // Phone: stacked, as wide as the hub's phone columns.
    expect(css).toMatch(/@media \(max-width: 760px\)\s*\{[^@]*max-width:\s*480px[^@]*grid-template-columns:\s*1fr;/);
  });

  it('renders one centred Ways to serve card out of season, with the short link and Show QR Code', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'serve_short_link', 'https://zippa.run/rb1Serve');
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).toContain('<span class="link-label">Ways to serve in Riverbend 1st Ward (example)</span>');
    expect(html).toContain(`onclick="openQR('Service Opportunities','https://zippa.run/rb1Serve')"`);
    expect(html).toContain('<div class="tiny-url">zippa.run/rb1Serve</div>');
    expect(html.match(/class="card"/g)).toHaveLength(1);
    expect(markupOf(html)).not.toMatch(/gp-festive|Offer to give|<script|Christmas card/);
    expect(html).not.toContain('{{');
  });

  it('a blank short link: no QR button and no short-link line, the link to serve.html stays', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'serve_short_link', '');
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).not.toContain('class="qr-btn"');
    expect(html).not.toContain('class="tiny-url"');
    expect(html).not.toContain("'https://'");
    expect(html).toContain('href="serve.html"');
    expect(html).not.toContain('{{');
  });

  it('an unsafe short link: no QR button and no short-link line', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'serve_short_link', "https://short.example.test/x');alert(1);//");
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).not.toContain("openQR('Service Opportunities'");
    expect(html).not.toMatch(/alert/);
    expect(html).not.toContain('class="tiny-url"');
    expect(html).toContain('href="serve.html"');
  });

  it('escapes the ward name; a blank one says just "Ways to serve"', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'ward_name', '<Riverbend & Co>');
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).toContain('Ways to serve in &lt;Riverbend &amp; Co&gt;');
    expect(html).not.toContain('<Riverbend');
    setSetting(gp, 'ward_name', '');
    expect(gp.renderHubSections_(gp.settings_())).toContain('<span class="link-label">Ways to serve</span>');
  });
});

// ---------- task 2: in season ----------

describe('task 2: the Christmas giving card', () => {
  it('after Set up (default dates) the snippet has both cards; the giving card is festive, links the short form link and has its own QR', () => {
    const gp = afterSetUp();
    const id = givingId(gp);
    const link = `https://forms.example.test/short-${id}`;
    const html = gp.renderHubSections_(gp.settings_());
    const s = snippetOf(html);
    expect(s.match(/<div class="card( gp-festive)?"/g)).toHaveLength(2);
    expect(s).toContain('<div class="card gp-festive" id="gp-svc-xmas" hidden>');
    expect(s).toContain(`<a class="main-link" href="${link}" target="_blank" rel="noopener">`);
    expect(s).toContain(`onclick="openQR('Offer to give at Christmas','${link}')"`);
    expect(s).toContain(`<div class="tiny-url">forms.example.test/short-${id}</div>`);
    expect(s).toMatch(/Offer to give at Christmas <span class="gp-season">Christmas season<\/span>/);
    expect(s).toMatch(/<svg class="gp-sprig"/); // the holly sprig on the top edge
    expect(s).toMatch(/<g class="gp-ribbon">/); // the gift's green ribbon
    expect(s).not.toMatch(/santa|cross/i);
    // The Ways to serve card is still first, with its own QR.
    expect(s.indexOf('Ways to serve')).toBeLessThan(s.indexOf('Offer to give'));
    expect(s).toContain(`openQR('Service Opportunities','https://zippa.run/rb1Serve')`);
    expect(html).not.toContain('{{');
  });

  it('the festive styles: warm card, deep red title, evergreen season line, red gift, green ribbon', () => {
    const css = TEMPLATE.slice(TEMPLATE.indexOf('<style>'), TEMPLATE.indexOf('</style>'));
    expect(css).toMatch(/\.gp-svc \.card\.gp-festive\s*\{[^}]*linear-gradient\(135deg, #fffaf3 0%, #fdf1ee 100%\)/);
    expect(css).toMatch(/\.gp-svc \.gp-festive \.main-link\s*\{[^}]*color:\s*#8b1e1e/);
    expect(css).toMatch(/\.gp-svc \.gp-festive \.gp-season\s*\{[^}]*color:\s*#2f5d3a/);
    expect(css).toMatch(/\.gp-svc \.gp-festive \.gp-ribbon\s*\{[^}]*stroke:\s*#2f5d3a/);
    expect(css).toMatch(/\.gp-svc \.gp-festive \.gp-sprig\s*\{[^}]*position:\s*absolute/);
    expect(css).toMatch(/\.gp-svc \[hidden\]\s*\{\s*display:\s*none !important/);
  });

  it('writes the two dates into the inline script as JSON strings', () => {
    const gp = afterSetUp();
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).toMatch(/var from = "11-15", to = "12-25";/);
  });

  it('works with the published link when Google gives no short link', () => {
    const gp = afterSetUp();
    const id = givingId(gp);
    gp.fakes.forms.get(id).failShorten = true;
    gp.fakes.cache.clear();
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).toContain(`openQR('Offer to give at Christmas','https://docs.example.test/forms/d/e/pub-${id}/viewform')`);
  });

  it('escapes a link query; a giving link that is not a plain address gives no card', () => {
    const gp = afterSetUp();
    const id = givingId(gp);
    gp.fakes.cache.set('form_url_' + id, { v: 'https://forms.example.test/x?a=1&b=2', until: Infinity });
    let html = gp.renderHubSections_(gp.settings_());
    expect(html).toContain('href="https://forms.example.test/x?a=1&amp;b=2"');
    gp.fakes.cache.set('form_url_' + id, { v: "https://forms.example.test/x');alert(1);//", until: Infinity });
    html = gp.renderHubSections_(gp.settings_());
    expect(html).not.toMatch(/alert/);
    expect(markupOf(html)).not.toMatch(/gp-festive/);
  });

  for (const [what, change] of [
    ['the giving row is Archived', (gp) => { const t = gp.serviceTab_('Categories'); t.update(t.find('Id', 'christmas-giving'), { Archived: true }); }],
    ['the giving row has no form', (gp) => { const t = gp.systemTab_('Request files'); t.remove(t.find('Category id', 'christmas-giving')); }],
    ['the giving row is gone', (gp) => { const t = gp.serviceTab_('Categories'); t.remove(t.find('Id', 'christmas-giving')); }],
    ['both dates are blank', (gp) => { setSetting(gp, 'christmas_card_from', ''); setSetting(gp, 'christmas_card_to', ''); }],
  ]) {
    it(`no card markup at all when ${what}`, () => {
      const gp = afterSetUp();
      change(gp);
      gp.gpBegin_();
      const html = gp.renderHubSections_(gp.settings_());
      expect(markupOf(html)).not.toMatch(/gp-festive|gp-svc-xmas|Offer to give|<script|Christmas card/);
      expect(html.match(/class="card"/g)).toHaveLength(1);
      expect(html).not.toContain('{{');
    });
  }

  it('On Serve page does not decide the hub card (decision 17 stays the Serve page\'s switch)', () => {
    const gp = afterSetUp();
    const t = gp.serviceTab_('Categories');
    t.update(t.find('Id', 'christmas-giving'), { 'On Serve page': false });
    gp.gpBegin_();
    expect(gp.renderHubSections_(gp.settings_())).toContain('gp-festive');
    t.update(t.find('Id', 'christmas-giving'), { 'On Serve page': true });
    gp.gpBegin_();
    expect(gp.renderHubSections_(gp.settings_())).toContain('gp-festive');
  });

  it('a blank serve short link keeps the giving card and its QR', () => {
    const gp = afterSetUp();
    setSetting(gp, 'serve_short_link', '');
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).not.toContain("openQR('Service Opportunities'");
    expect(html).toContain("openQR('Offer to give at Christmas'");
    expect(html.match(/class="tiny-url"/g)).toHaveLength(1);
  });
});

// ---------- task 3: when it shows ----------

describe('task 3: the viewer\'s own date decides', () => {
  it('without script the card is in the markup but hidden, and the layout stays one card wide', () => {
    const gp = afterSetUp();
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).toMatch(/<div class="card gp-festive" id="gp-svc-xmas" hidden>/);
    expect(html).toContain('<div class="columns gp-svc" id="gp-svc">');
    expect(html).not.toMatch(/class="[^"]*gp-svc-two/);
  });

  it('a same-year window, edges included', () => {
    const gp = afterSetUp();
    const html = gp.renderHubSections_(gp.settings_()); // 11-15 to 12-25
    expect(runScript(html, '11-14')).toEqual({ shown: false, two: false });
    expect(runScript(html, '11-15')).toEqual({ shown: true, two: true });
    expect(runScript(html, '12-01')).toEqual({ shown: true, two: true });
    expect(runScript(html, '12-25')).toEqual({ shown: true, two: true });
    expect(runScript(html, '12-26')).toEqual({ shown: false, two: false });
    expect(runScript(html, '07-04')).toEqual({ shown: false, two: false });
    expect(runScript(html, '01-01')).toEqual({ shown: false, two: false });
  });

  it('a window across New Year (12-01 to 01-06)', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_from', '12-01');
    setSetting(gp, 'christmas_card_to', '01-06');
    const html = gp.renderHubSections_(gp.settings_());
    expect(runScript(html, '11-30').shown).toBe(false);
    expect(runScript(html, '12-01').shown).toBe(true);
    expect(runScript(html, '12-31').shown).toBe(true);
    expect(runScript(html, '01-01', 2027).shown).toBe(true);
    expect(runScript(html, '01-06', 2027).shown).toBe(true);
    expect(runScript(html, '01-07', 2027).shown).toBe(false);
    expect(runScript(html, '06-15').shown).toBe(false);
  });

  it('a one-day window', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_from', '12-24');
    setSetting(gp, 'christmas_card_to', '12-24');
    const html = gp.renderHubSections_(gp.settings_());
    expect(runScript(html, '12-23').shown).toBe(false);
    expect(runScript(html, '12-24').shown).toBe(true);
    expect(runScript(html, '12-25').shown).toBe(false);
  });

  it('reads month-day as typed (1-6 too), or a date Sheets made of it', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_from', '12-1');
    setSetting(gp, 'christmas_card_to', '1-6');
    expect(plain(gp.christmasWindow_(gp.settings_()))).toEqual({ on: true, from: '12-01', to: '01-06', problems: [] });
    setSetting(gp, 'christmas_card_from', new Date(2026, 10, 20));
    setSetting(gp, 'christmas_card_to', ' 12/25 ');
    expect(plain(gp.christmasWindow_(gp.settings_()))).toEqual({ on: true, from: '11-20', to: '12-25', problems: [] });
  });
});

describe('task 3: the two Settings keys', () => {
  it('are Settings rows with defaults 11-15 and 12-25, and field notes', () => {
    const gp = loadPortal();
    const rows = Object.fromEntries(plain(gp.SETTINGS_ROWS).map((r) => [r[0], r]));
    expect(rows.christmas_card_from[1]).toBe('11-15');
    expect(rows.christmas_card_to[1]).toBe('12-25');
    for (const k of ['christmas_card_from', 'christmas_card_to']) {
      const note = plain(gp.FIELD_NOTES.settings[k]).join('\n');
      expect(note).toMatch(/month-day/);
      expect(note).toMatch(/Make hub files/);
      expect(note).toMatch(/Example: \d\d-\d\d/);
    }
    expect(plain(gp.FIELD_NOTES.settings.christmas_card_to).join('\n')).toMatch(/New Year/);
  });

  it('bad values: the defaults are used and Check health says so', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_from', '13-40');
    setSetting(gp, 'christmas_card_to', 'Christmas');
    const w = plain(gp.christmasWindow_(gp.settings_()));
    expect(w).toMatchObject({ on: true, from: '11-15', to: '12-25' });
    const html = gp.renderHubSections_(gp.settings_());
    expect(html).toMatch(/var from = "11-15", to = "12-25";/);
    const lines = gp.healthLines_({ job: false });
    expect(lines).toContain('PROBLEM Settings christmas_card_from: "13-40" is not a month-day like 11-15, so 11-15 is used. Fix it, or empty both Christmas dates for no card.');
    expect(lines).toContain('PROBLEM Settings christmas_card_to: "Christmas" is not a month-day like 11-15, so 12-25 is used. Fix it, or empty both Christmas dates for no card.');
  });

  it('02-30 is not a date; 02-29 is', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_from', '02-30');
    setSetting(gp, 'christmas_card_to', '02-29');
    const w = plain(gp.christmasWindow_(gp.settings_()));
    expect(w.from).toBe('11-15');
    expect(w.to).toBe('02-29');
    expect(w.problems).toHaveLength(1);
  });

  it('only one date blank: its default is used and Check health says so', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_to', '');
    expect(plain(gp.christmasWindow_(gp.settings_()))).toMatchObject({ on: true, from: '11-15', to: '12-25' });
    expect(gp.healthLines_({ job: false })).toContain(
      'PROBLEM Settings christmas_card_to is empty but christmas_card_from is not, so 12-25 is used. Fill in both, or empty both for no Christmas card on the hub.'
    );
  });

  it('both blank: no card and no health line about the dates', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_from', '');
    setSetting(gp, 'christmas_card_to', '');
    expect(plain(gp.christmasWindow_(gp.settings_()))).toEqual({ on: false, from: '', to: '', problems: [] });
    expect(gp.healthLines_({ job: false }).join('\n')).not.toMatch(/christmas_card/);
  });

  it('Set up writes the two rows with their defaults as plain text (so Sheets never makes them dates)', () => {
    const gp = afterSetUp();
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    for (const [k, v] of [['christmas_card_from', '11-15'], ['christmas_card_to', '12-25']]) {
      const i = rows.findIndex((r) => r.Key === k);
      expect(rows[i].Value).toBe(v);
      expect(sh.formats.get(`${i + 2},2`)).toBe('@');
    }
  });

  it('the GP_VERSION upgrade adds the two rows to an older sheet; a value Sam typed is kept', () => {
    const gp = loadPortal({ seed: true });
    const t = gp.serviceTab_('Settings');
    t.remove(t.find('Key', 'christmas_card_to'));
    t.update(t.find('Key', 'christmas_card_from'), { Value: '12-01' });
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.8');
    gp.gpBegin_();
    gp.ensureUpgraded_();
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.9')).toBe(true);
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    expect(rows.filter((r) => r.Key === 'christmas_card_from')).toEqual([expect.objectContaining({ Value: '12-01' })]);
    expect(rows.filter((r) => r.Key === 'christmas_card_to')).toEqual([expect.objectContaining({ Value: '12-25' })]);
  });
});

// ---------- task 4: a stale giving link in the hub file ----------

describe('task 4: Check health says when the hub file\'s Christmas card is out of date', () => {
  const hubLine = (gp) => gp.healthLines_({ job: false }).filter((l) => /Hub Christmas card/.test(l));

  it('says nothing before Make hub files has run (since 2.9)', () => {
    const gp = afterSetUp();
    expect(hubLine(gp)).toEqual([]);
  });

  it('OK after Make hub files; PROBLEM once the giving form is remade, the dates change or the row is archived; OK again after Make hub files', () => {
    const gp = afterSetUp();
    gp.gpMenuMakeHubFiles();
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual(['OK Hub Christmas card: hub-sections.html has the current giving form and dates.']);
    const stale = [
      'PROBLEM Hub Christmas card: the giving form, the Christmas dates or whether the card shows changed after Make hub files made hub-sections.html. Run Service Portal > Make hub files and give the hub owner the new hub-sections.html part.',
    ];
    // The giving form remade (a new form id).
    const files = gp.systemTab_('Request files');
    const f = files.find('Category id', 'christmas-giving');
    const old = f['Form id'];
    files.update(f, { 'Form id': 'form-remade' });
    expect(old).not.toBe('form-remade');
    gp.fakes.forms.set('form-remade', new FakeForm('form-remade', 'Christmas giving offers'));
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual(stale);
    gp.gpMenuMakeHubFiles();
    gp.gpBegin_();
    expect(hubLine(gp)[0]).toMatch(/^OK /);
    const live = [...gp.fakes.drive.files.values()].find((x) => x.name === 'hub-sections.html' && !x.trashed);
    expect(live.content).toContain('forms.example.test/short-form-remade');
    // The dates changed.
    setSetting(gp, 'christmas_card_to', '01-06');
    expect(hubLine(gp)).toEqual(stale);
    gp.gpMenuMakeHubFiles();
    gp.gpBegin_();
    expect(hubLine(gp)[0]).toMatch(/^OK /);
    // Archived: the hub file still has a card it should not.
    const c = gp.serviceTab_('Categories');
    c.update(c.find('Id', 'christmas-giving'), { Archived: true });
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual(stale);
    gp.gpMenuMakeHubFiles();
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual([]); // no card made, none expected
  });

  it('says the card is missing but expected when Make hub files could not open the giving form', () => {
    const gp = afterSetUp();
    const id = givingId(gp);
    const form = gp.fakes.forms.get(id);
    gp.fakes.forms.delete(id); // the form can't be opened while the hub files are made
    gp.fakes.cache.clear();
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.alerts.at(-1)).toMatch(/hub-sections\.html has no Christmas card: its form could not be opened/);
    expect(gp.fakes.props.get('HUB_XMAS')).toBe(`nocard|${id}|11-15|12-25`);
    gp.fakes.forms.set(id, form);
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual([
      "PROBLEM Hub Christmas card: hub-sections.html has no Christmas card but one is expected (Make hub files couldn't open the giving form or use its link). Run Service Portal > Make hub files again; if this stays, check the giving form.",
    ]);
    gp.gpMenuMakeHubFiles();
    gp.gpBegin_();
    expect(hubLine(gp)[0]).toMatch(/^OK Hub Christmas card/);
  });

  const CHANGED =
    'PROBLEM Hub Christmas card: the giving form, the Christmas dates or whether the card shows changed after Make hub files made hub-sections.html. Run Service Portal > Make hub files and give the hub owner the new hub-sections.html part.';

  it('(A) un-archiving the giving row after Make hub files is a change, not a form that could not be opened', () => {
    const gp = afterSetUp();
    const c = gp.serviceTab_('Categories');
    c.update(c.find('Id', 'christmas-giving'), { Archived: true });
    gp.gpBegin_();
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.props.get('HUB_XMAS')).toBe('none');
    c.update(c.find('Id', 'christmas-giving'), { Archived: false });
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual([CHANGED]);
  });

  it('(B) filling in both dates after Make hub files ran with them empty is a change', () => {
    const gp = afterSetUp();
    setSetting(gp, 'christmas_card_from', '');
    setSetting(gp, 'christmas_card_to', '');
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.props.get('HUB_XMAS')).toBe('none');
    setSetting(gp, 'christmas_card_from', '12-01');
    setSetting(gp, 'christmas_card_to', '01-06');
    expect(hubLine(gp)).toEqual([CHANGED]);
  });

  it('(C) Set up making the giving form after Make hub files is a change', () => {
    const gp = afterSetUp();
    const files = gp.systemTab_('Request files');
    const row = files.find('Category id', 'christmas-giving');
    const formId = row['Form id'];
    files.update(row, { 'Form id': '' }); // as before Set up made the form
    gp.gpBegin_();
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.props.get('HUB_XMAS')).toBe('none');
    files.update(files.find('Category id', 'christmas-giving'), { 'Form id': formId });
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual([CHANGED]);
  });

  it('a form that could not be opened, then new dates: a change, not "could not open"', () => {
    const gp = afterSetUp();
    const id = givingId(gp);
    const form = gp.fakes.forms.get(id);
    gp.fakes.forms.delete(id);
    gp.fakes.cache.clear();
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.props.get('HUB_XMAS')).toBe(`nocard|${id}|11-15|12-25`);
    gp.fakes.forms.set(id, form);
    setSetting(gp, 'christmas_card_to', '01-06');
    expect(hubLine(gp)).toEqual([CHANGED]);
  });

  it('a plain none stamp from before review round 2, with a card due now, says changed', () => {
    const gp = afterSetUp();
    gp.fakes.props.set('HUB_XMAS', 'none');
    gp.gpBegin_();
    expect(hubLine(gp)).toEqual([CHANGED]);
  });

  it('Make hub files says whether hub-sections.html has the Christmas card, and why not', () => {
    const gp = afterSetUp();
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.alerts.at(-1)).toContain('hub-sections.html has the Christmas card (Offer to give at Christmas): it shows from 11-15 to 12-25 (month-day, by each visitor\'s own date). After the giving form is remade or the dates change, run Make hub files again.');
    setSetting(gp, 'christmas_card_from', '');
    setSetting(gp, 'christmas_card_to', '');
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.alerts.at(-1)).toContain('hub-sections.html has no Christmas card: Settings christmas_card_from and christmas_card_to are empty.');
    setSetting(gp, 'christmas_card_from', '11-15');
    setSetting(gp, 'christmas_card_to', '12-25');
    const files = gp.systemTab_('Request files');
    files.remove(files.find('Category id', 'christmas-giving')); // as before Set up made the form
    gp.gpBegin_();
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.alerts.at(-1)).toContain('hub-sections.html has no Christmas card: the christmas-giving form is not made yet (run Set up).');
    const c = gp.serviceTab_('Categories');
    c.update(c.find('Id', 'christmas-giving'), { Archived: true });
    gp.gpBegin_();
    gp.gpMenuMakeHubFiles();
    expect(gp.fakes.alerts.at(-1)).toContain('hub-sections.html has no Christmas card: the christmas-giving row is Archived.');
  });

  it('versionAtLeast (test helper) compares GP_VERSION part by part as numbers, so phase-2.10 comes after phase-2.9', () => {
    expect(versionAtLeast('phase-2.10', 'phase-2.9')).toBe(true);
    expect(versionAtLeast('phase-2.9', 'phase-2.10')).toBe(false);
    expect(versionAtLeast('phase-2.9', 'phase-2.8')).toBe(true);
    expect(versionAtLeast('phase-2.9', 'phase-2.9')).toBe(true);
    expect(versionAtLeast('phase-2.5', 'phase-2.5.3')).toBe(false);
    expect(versionAtLeast('phase-3', 'phase-2.10.1')).toBe(true);
  });

  it('a fresh Set up with Make hub files still has no PROBLEM line in Check health', () => {
    const gp = afterSetUp();
    gp.gpMenuInstallTriggers();
    gp.gpMenuMakeHubFiles();
    gp.gpBegin_();
    gp.fakes.state.fetch = (url) => ({ code: 200, text: JSON.stringify(url.endsWith('?api=ping') ? { ok: true, at: 'x', build: gp.GP_BUILD } : {}) });
    expect(gp.healthLines_({ job: false }).filter((l) => l.startsWith('PROBLEM'))).toEqual([]);
  });
});
