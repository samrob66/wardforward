// 2.12.1 (decision 41): Settings sheet_viewers. Sync sharing keeps each valid address there as a
// viewer of the Service Sheet only (never an editor, never the System Sheet, request folders or
// the portal folder) and never removes it. A leader's own role wins, the owner is never touched,
// and bad entries are skipped and named once by Sync sharing and Check health. They are not
// leaders: no leader link, no email, no leader page.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadPortal, setSetting, versionAtLeast } from './harness.mjs';
import { OWNER_EMAIL } from './fakes.mjs';

const plain = (o) => JSON.parse(JSON.stringify(o));
const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const VIEWER = 'helper.view@example.test';

function afterSetUp() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  return gp;
}

const perms = (gp, id) => Object.fromEntries([...gp.fakes.drive.permsOf(id).values()].map((p) => [p.emailAddress, p.role]));
const serviceId = (gp) => gp.fakes.spreadsheet.getId();
const sync = (gp) => {
  gp.gpBegin_();
  gp.gpMenuSyncSharing();
  return gp.fakes.alerts.at(-1);
};
const count = (text, part) => text.split(part).length - 1;

describe('Settings sheet_viewers (2.12.1)', () => {
  it('GP_VERSION is at least phase-2.12.1 (phase-2.13 since decision 42); the row comes after settings_manual_url, blank, as plain text, with its note', () => {
    const gp = loadPortal({ seed: true });
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.12.1')).toBe(true);
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.12')).toBe(true);
    const keys = gp.SETTINGS_ROWS.map((r) => r[0]);
    expect(keys.indexOf('sheet_viewers')).toBe(keys.indexOf('settings_manual_url') + 1);
    expect(gp.TEXT_SETTINGS).toContain('sheet_viewers');
    const note = [].concat(gp.FIELD_NOTES.settings.sheet_viewers).join('\n');
    expect(note).toContain('Service Sheet');
    expect(note).toContain('viewer');
    expect(note).toContain('not leaders');
    // Review 1: a viewer reads every tab, so the note warns who to list.
    expect(note).toContain("A viewer can read every tab, including volunteers' names and email addresses and the Leaders and Settings tabs");
    const manual = readFileSync(new URL('../SETTINGS-MANUAL.md', import.meta.url), 'utf8');
    expect(manual).toContain('**A viewer can read every tab of the Service Sheet**');
    expect(note).toContain('Example: ');
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    const i = rows.findIndex((r) => r.Key === 'sheet_viewers');
    expect(i).toBeGreaterThan(-1);
    expect(rows[i].Value).toBe('');
    expect(sh.formats.get(`${i + 2},2`)).toBe('@');
    expect(sh.getRange(i + 2, 1).getNote()).toBe(note);
  });

  it('the upgrade from phase-2.12 adds sheet_viewers once, as plain text with its FIELD_NOTE', () => {
    const gp = loadPortal({ seed: true });
    const t = gp.serviceTab_('Settings');
    t.remove(t.find('Key', 'sheet_viewers'));
    t.update(t.find('Key', 'theme_accent'), { Value: '#2f5d50' });
    for (let run = 0; run < 2; run++) {
      gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.12');
      gp.gpBegin_();
      gp.ensureUpgraded_();
      expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    }
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const rows = gp.fakes.spreadsheet.rowsOf('Settings');
    expect(rows.filter((r) => r.Key === 'sheet_viewers')).toHaveLength(1);
    const i = rows.findIndex((r) => r.Key === 'sheet_viewers');
    expect(sh.formats.get(`${i + 2},2`)).toBe('@');
    expect(sh.getRange(i + 2, 1).getNote()).toBe([].concat(gp.FIELD_NOTES.settings.sheet_viewers).join('\n'));
    expect(rows.find((r) => r.Key === 'theme_accent').Value).toBe('#2f5d50');
  });

  it('sheetViewers_: normalized, de-duplicated addresses, and the rest (clipped) as bad', () => {
    const gp = loadPortal({ seed: true });
    const long = 'x'.repeat(100);
    expect(plain(gp.sheetViewers_({ sheet_viewers: ` ${VIEWER}, HELPER.View@Example.test ; other.view@example.test\nnope, nope, ${long}` }))).toEqual({
      emails: [VIEWER, 'other.view@example.test'],
      bad: ['nope', gp.clip(long, 80)],
    });
    expect(plain(gp.sheetViewers_({ sheet_viewers: '' }))).toEqual({ emails: [], bad: [] });
    expect(plain(gp.sheetViewers_({}))).toEqual({ emails: [], bad: [] });
  });

  it('a viewer is kept as a reader of the Service Sheet, and the summary says so', () => {
    const gp = afterSetUp();
    setSetting(gp, 'sheet_viewers', VIEWER);
    const alert = sync(gp);
    expect(perms(gp, serviceId(gp))[VIEWER]).toBe('reader');
    expect(alert).toContain('Extra viewers (sheet_viewers): 1 kept.');
  });

  it('a viewer is not removed by a second sync', () => {
    const gp = afterSetUp();
    setSetting(gp, 'sheet_viewers', VIEWER);
    sync(gp);
    const alert = sync(gp);
    expect(perms(gp, serviceId(gp))[VIEWER]).toBe('reader');
    expect(alert).toContain('Extra viewers (sheet_viewers): 1 kept.');
  });

  it('a viewer is never on the System Sheet, a request folder or the portal folder', () => {
    const gp = afterSetUp();
    setSetting(gp, 'sheet_viewers', VIEWER);
    sync(gp);
    expect(perms(gp, gp.fakes.props.get('SYSTEM_ID'))).toEqual({ [OWNER_EMAIL]: 'owner' });
    expect(perms(gp, gp.portalFolder_().getId())[VIEWER]).toBeUndefined();
    for (const f of sys(gp).rowsOf('Request files')) {
      if (f['Folder id']) expect(perms(gp, f['Folder id'])[VIEWER], f['Category id']).toBeUndefined();
    }
  });

  it("a leader's own role wins: a bishopric member listed stays an editor, a ward council member stays a viewer", () => {
    const gp = afterSetUp();
    setSetting(gp, 'sheet_viewers', 'bishop.example@example.test, sister.example@example.test');
    const alert = sync(gp);
    const p = perms(gp, serviceId(gp));
    expect(p['bishop.example@example.test']).toBe('writer');
    expect(p['sister.example@example.test']).toBe('reader');
    expect(alert).toContain('Extra viewers (sheet_viewers): 0 kept.');
  });

  it('the owner listed is untouched', () => {
    const gp = afterSetUp();
    setSetting(gp, 'sheet_viewers', OWNER_EMAIL + ', ' + VIEWER);
    const alert = sync(gp);
    const p = perms(gp, serviceId(gp));
    expect(p[OWNER_EMAIL]).toBe('owner');
    expect(p[VIEWER]).toBe('reader');
    expect(alert).toContain('Extra viewers (sheet_viewers): 1 kept.');
  });

  it('bad and duplicate entries are named once, in the summary and in Check health', () => {
    const gp = afterSetUp();
    setSetting(gp, 'sheet_viewers', `${VIEWER}, HELPER.view@example.test, nope, nope, half@`);
    const alert = sync(gp);
    const line = 'sheet_viewers: skipped, not email addresses: nope, half@.';
    expect(count(alert, line)).toBe(1);
    expect(alert).toContain('Extra viewers (sheet_viewers): 1 kept.');
    expect(perms(gp, serviceId(gp))[VIEWER]).toBe('reader');
    expect(perms(gp, serviceId(gp)).nope).toBeUndefined();
    gp.gpBegin_();
    const lines = gp.gpMenuCheckHealth();
    expect(lines.filter((l) => l === 'PROBLEM ' + line)).toHaveLength(1);
  });

  it('blank sheet_viewers: the same sharing and summary as before 2.12.1', () => {
    const a = afterSetUp();
    const b = afterSetUp();
    const t = b.serviceTab_('Settings');
    t.remove(t.find('Key', 'sheet_viewers'));
    b.gpBegin_();
    const alertA = sync(a);
    const alertB = sync(b);
    expect(alertA).not.toContain('sheet_viewers');
    expect(alertA).toBe(alertB);
    expect(perms(a, serviceId(a))).toEqual(perms(b, serviceId(b)));
    a.gpBegin_();
    expect(a.gpMenuCheckHealth().some((l) => l.includes('sheet_viewers'))).toBe(false);
  });

  it('a viewer is not a leader: requestLeaderLink answers as for anyone else and sends nothing; no leader link works for them', () => {
    const gp = afterSetUp();
    setSetting(gp, 'sheet_viewers', VIEWER);
    sync(gp);
    gp.fakes.mail.sent.length = 0;
    gp.gpBegin_();
    const viewer = plain(gp.dispatch_('requestLeaderLink', { email: VIEWER }));
    gp.gpBegin_();
    const stranger = plain(gp.dispatch_('requestLeaderLink', { email: 'stranger@example.test' }));
    expect(viewer).toEqual(stranger);
    expect(gp.fakes.mail.sent).toEqual([]);
    expect(gp.leaderByEmail_(VIEWER)).toBeNull();
    // Even a token row made by hand for the address opens nothing.
    const k = gp.issueToken_('leader', VIEWER, '2027-03-01 10:00');
    gp.gpBegin_();
    expect(plain(gp.dispatch_('whoami', { k })).relink).toBe(true);
  });
});
