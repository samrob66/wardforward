// 2.11 (decision 38): the Discord message column, its notes, the Discord notes and GP_VERSION.
import { describe, it, expect } from 'vitest';
import { loadPortal, versionAtLeast } from './harness.mjs';

const text = (lines) => [].concat(lines).join('\n');

describe('2.11 config', () => {
  it('GP_VERSION is at least phase-2.11', () => {
    const gp = loadPortal();
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.11')).toBe(true);
  });

  it('Posts ends with Discord message (after Progress), a plain-text column', () => {
    const gp = loadPortal();
    const posts = gp.SERVICE_HEADERS.Posts;
    expect(posts[posts.length - 1]).toBe('Discord message');
    expect(posts[posts.length - 2]).toBe('Progress');
    expect(gp.TEXT_COLS).toContain('Discord message');
  });

  it('DISCORD_LIMITS holds the call cap, the longest retry wait and the embed lengths', () => {
    const gp = loadPortal();
    expect(JSON.parse(JSON.stringify(gp.DISCORD_LIMITS))).toEqual({ callsPerRun: 20, maxRetryAfterMs: 2000, titleMax: 256, descMax: 4000 });
  });

  it('the Settings discord and Categories Discord notes say what they do and where the channel is set', () => {
    const gp = loadPortal();
    const s = text(gp.FIELD_NOTES.settings.discord);
    const c = text(gp.FIELD_NOTES.tabs.Categories.Discord);
    for (const n of [s, c]) {
      expect(n).not.toMatch(/Not used yet/);
      expect(n).toContain("Service Portal > Discord: set a category's channel…");
      expect(n).toMatch(/not (in|here in) (the|this) sheet|never in the sheet|not here/i);
    }
    expect(s).toMatch(/^on: /);
    expect(s).toContain('off: nothing new is posted; messages already posted keep updating until the opportunity ends.');
    const help = gp.SETTINGS_ROWS.find((r) => r[0] === 'discord');
    expect(help[1]).toBe('off');
    expect(help[2]).not.toMatch(/phase 2|Leave off/);
    const m = text(gp.FIELD_NOTES.tabs.Posts['Discord message']);
    expect(m).toContain('Script only: which Discord message shows this opportunity (message id and state, never the channel address).');
  });

  it('the upgrade from phase-2.10.2 adds Discord message as plain text with its note, and refreshes the old discord Help', () => {
    const gp = loadPortal({ seed: true });
    const posts = gp.fakes.spreadsheet.getSheetByName('Posts');
    // An install made by 2.10.2: no Discord message column, the old Help text on the discord row.
    const col = posts.raw()[0].indexOf('Discord message') + 1;
    expect(col).toBeGreaterThan(0);
    posts.data.forEach((row) => row.splice(col - 1, 1));
    for (const k of [...posts.formats.keys()]) if (k.endsWith(',' + col)) posts.formats.delete(k);
    posts.notes.delete(`1,${col}`);
    const settings = gp.fakes.spreadsheet.getSheetByName('Settings');
    const srow = settings.raw().findIndex((r) => r[0] === 'discord') + 1;
    settings.getRange(srow, 3).setValue('Discord announcements (phase 2). Leave off.');
    settings.getRange(srow, 2).setValue('on');
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.10.2');
    gp.gpBegin_();
    expect(posts.raw()[0]).not.toContain('Discord message');
    gp.ensureUpgraded_();
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    const head = posts.raw()[0];
    const c2 = head.indexOf('Discord message') + 1;
    expect(c2).toBe(head.indexOf('Progress') + 2);
    expect(posts.getRange(1, c2).getNote()).toBe(text(gp.FIELD_NOTES.tabs.Posts['Discord message']));
    expect(posts.formats.get(`2,${c2}`)).toBe('@');
    const after = settings.raw()[srow - 1];
    expect(after[2]).toBe(gp.SETTINGS_ROWS.find((r) => r[0] === 'discord')[2]);
    expect(after[1]).toBe('on'); // the value is the ward's
    expect(settings.getRange(srow, 1).getNote()).toBe(text(gp.FIELD_NOTES.settings.discord));
  });

  it('a Help cell someone changed by hand is left alone', () => {
    const gp = loadPortal({ seed: true });
    const settings = gp.fakes.spreadsheet.getSheetByName('Settings');
    const srow = settings.raw().findIndex((r) => r[0] === 'discord') + 1;
    settings.getRange(srow, 3).setValue('Our own words');
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.10.2');
    gp.gpBegin_();
    gp.ensureUpgraded_();
    expect(settings.raw()[srow - 1][2]).toBe('Our own words');
  });
});
