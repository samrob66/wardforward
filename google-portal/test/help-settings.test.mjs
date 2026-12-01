// 2.12 (decision 40): Settings leader_guide_url and settings_manual_url give Help its PDF links.
// The values reach the leader page only as HTML-escaped data attributes, and only when they are
// plain https addresses; a bad value is ignored and named by Check health.
import { describe, it, expect } from 'vitest';
import { loadPortal, setSetting, versionAtLeast } from './harness.mjs';

const KEYS = ['leader_guide_url', 'settings_manual_url'];
const DATA = { leader_guide_url: 'data-leader', settings_manual_url: 'data-settings' };
const PDF = 'https://drive.google.com/file/d/abc/view';
const BAD = ['http://x.y/a.pdf', 'javascript:alert(1)', 'https://a.b/"onmouseover=x', 'https://a.b/a pdf'];
const problemOf = (key) => key + ' must be a full https address (no spaces or quotes); it is ignored.';

function base(gp, over = {}) {
  return { ...gp.settings_(), ward_name: 'Riverbend 1st Ward', hub_url: '', leader_guide_url: '', settings_manual_url: '', ...over };
}

/** The #gp-help-pdfs element's attribute, as written in the page. */
function attr(html, name) {
  const m = new RegExp('<div id="gp-help-pdfs" hidden data-leader="([^"]*)" data-settings="([^"]*)"></div>').exec(html);
  expect(m, 'gp-help-pdfs').not.toBeNull();
  return name === 'data-leader' ? m[1] : m[2];
}

describe('Help PDF links in Settings (2.12)', () => {
  it('GP_VERSION is phase-2.12', () => {
    const gp = loadPortal({ seed: true });
    expect(gp.GP_VERSION).toBe('phase-2.12');
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.12')).toBe(true);
  });

  it('Set up adds both rows, blank, as plain text, with their notes, after leader_banner_url', () => {
    const gp = loadPortal({ seed: true });
    const keys = gp.SETTINGS_ROWS.map((r) => r[0]);
    expect(keys.indexOf('leader_guide_url')).toBe(keys.indexOf('leader_banner_url') + 1);
    expect(keys.indexOf('settings_manual_url')).toBe(keys.indexOf('leader_banner_url') + 2);
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    for (const key of KEYS) {
      expect(gp.TEXT_SETTINGS).toContain(key);
      const i = rows.findIndex((r) => r.Key === key);
      expect(i, key).toBeGreaterThan(-1);
      expect(rows[i].Value).toBe('');
      expect(sh.formats.get(`${i + 2},2`)).toBe('@');
      expect(sh.getRange(i + 2, 1).getNote()).toBe([].concat(gp.FIELD_NOTES.settings[key]).join('\n'));
    }
    const lg = [].concat(gp.FIELD_NOTES.settings.leader_guide_url).join('\n');
    expect(lg).toContain('Optional. The https link to the Leader Guide PDF in the Service Portal\'s Drive folder (shared with leaders).');
    expect(lg).toContain('Blank: Help shows no PDF link.');
    expect(lg).toContain('Run Make hub files after changing it.');
    const sm = [].concat(gp.FIELD_NOTES.settings.settings_manual_url).join('\n');
    expect(sm).toContain('Settings manual PDF');
    expect(sm).toContain('shown to the bishopric only');
  });

  it('the upgrade from phase-2.11.1 adds them once', () => {
    const gp = loadPortal({ seed: true });
    const t = gp.serviceTab_('Settings');
    for (const key of KEYS) t.remove(t.find('Key', key));
    t.update(t.find('Key', 'theme_accent'), { Value: '#2f5d50' });
    for (let run = 0; run < 2; run++) {
      gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.11.1');
      gp.gpBegin_();
      gp.ensureUpgraded_();
      expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    }
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    for (const key of KEYS) {
      expect(rows.filter((r) => r.Key === key)).toHaveLength(1);
      const i = rows.findIndex((r) => r.Key === key);
      expect(sh.formats.get(`${i + 2},2`)).toBe('@');
      expect(sh.getRange(i + 2, 1).getNote()).toBe([].concat(gp.FIELD_NOTES.settings[key]).join('\n'));
    }
    expect(rows.find((r) => r.Key === 'theme_accent').Value).toBe('#2f5d50');
  });

  it('isHelpPdfUrl_ takes only plain https addresses', () => {
    const gp = loadPortal({ seed: true });
    expect(gp.isHelpPdfUrl_(PDF)).toBe(true);
    for (const v of BAD.concat(['', 'https://', 'https://a.b/' + 'x'.repeat(500)])) expect(gp.isHelpPdfUrl_(v), v).toBe(false);
  });

  it('the leader page carries the addresses as data attributes', () => {
    const gp = loadPortal({ seed: true });
    for (const fb of [true, false]) {
      const html = gp.renderPage_('leader', base(gp, { leader_guide_url: PDF, settings_manual_url: PDF + '?x=1&y=2' }), fb);
      expect(attr(html, 'data-leader')).toBe(PDF);
      expect(attr(html, 'data-settings')).toBe(PDF + '?x=1&amp;y=2');
      const blank = gp.renderPage_('leader', base(gp), fb);
      expect(attr(blank, 'data-leader')).toBe('');
      expect(attr(blank, 'data-settings')).toBe('');
    }
    expect(gp.themeOf_(base(gp, { leader_guide_url: ' ' + PDF + ' ' })).helpLeaderPdf).toBe(PDF);
  });

  for (const key of KEYS) {
    it(`a bad ${key} shows no link and Check health names it`, () => {
      for (const v of BAD) {
        const gp = loadPortal({ seed: true });
        const t = gp.themeOf_(base(gp, { [key]: v }));
        expect(t.helpLeaderPdf).toBe('');
        expect(t.helpSettingsPdf).toBe('');
        expect(t.problems).toContain(problemOf(key));
        const html = gp.renderPage_('leader', base(gp, { [key]: v }), false);
        expect(attr(html, DATA[key])).toBe('');
        expect(html).not.toContain('onmouseover');
        expect(html).toBe(gp.renderPage_('leader', base(gp), false));
        setSetting(gp, key, v);
        expect(gp.gpMenuCheckHealth().filter((l) => l.includes(key))).toEqual(['PROBLEM ' + problemOf(key)]);
      }
    });
  }

  it('a good address is no Check health problem', () => {
    const gp = loadPortal({ seed: true });
    setSetting(gp, 'leader_guide_url', PDF);
    setSetting(gp, 'settings_manual_url', PDF);
    expect(gp.gpMenuCheckHealth().filter((l) => /leader_guide_url|settings_manual_url/.test(l))).toEqual([]);
  });

  it('the other pages are unchanged by the two rows', () => {
    const gp = loadPortal({ seed: true });
    for (const name of ['serve', 'post', 'me', 'confirm']) {
      for (const fb of [true, false]) {
        const set = gp.renderPage_(name, base(gp, { leader_guide_url: PDF, settings_manual_url: PDF }), fb);
        expect(set).toBe(gp.renderPage_(name, base(gp), fb));
        expect(set).not.toContain('gp-help');
      }
    }
  });
});
