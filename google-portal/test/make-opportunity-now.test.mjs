// 2.10 (decision 34, spec 5.1): ticking Make opportunity on a request sheet makes the Draft at once
// through an installable onEdit trigger (gpOnRequestEdit), by the hourly job's rules, only for that
// row, never twice. The hourly job stays the backstop.
import { describe, it, expect } from 'vitest';
import { loadPortal } from './harness.mjs';
import { formSubmitEvent } from './fakes.mjs';

const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const fileFor = (gp, catId) => sys(gp).rowsOf('Request files').find((f) => f['Category id'] === catId);
const requestSs = (gp, catId) => gp.fakes.spreadsheets.get(fileFor(gp, catId)['Sheet id']);
const drafts = (gp) => gp.fakes.spreadsheet.rowsOf('Posts').filter((p) => String(p['Created by']).startsWith('request '));

function ward() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.gpMenuInstallTriggers();
  gp.gpBegin_();
  return gp;
}

function submit(gp, catId, answers) {
  const form = gp.fakes.forms.get(fileFor(gp, catId)['Form id']);
  gp.gpOnRequestSubmit(formSubmitEvent(form, answers));
  gp.gpBegin_();
}

/** Ticks a cell by hand and sends the onEdit event Google sends for it. */
function tickByHand(gp, catId, rowIndex, column = 'Make opportunity', value = true) {
  const ss = requestSs(gp, catId);
  const sh = ss.getSheetByName('Requests');
  const col = sh.raw()[0].indexOf(column) + 1;
  const r = rowIndex + 2;
  sh.getRange(r, col).setValue(value);
  return { source: ss, range: sh.getRange(r, col), value: String(value).toUpperCase(), triggerUid: 'x' };
}

const MOVER = { Name: 'Sister Mover', 'Phone or email': '555-0100', Note: 'Boxes', 'Moving date': '2026-12-12' };

describe('gpOnRequestEdit', () => {
  it('ticking makes the draft at once: Draft post, box unticked, Posted as set', () => {
    const gp = ward();
    submit(gp, 'moving', MOVER);
    gp.gpOnRequestEdit(tickByHand(gp, 'moving', 0));
    const made = drafts(gp);
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ Status: 'Draft', Category: 'moving-help', 'Public note': '' });
    const req = requestSs(gp, 'moving').rowsOf('Requests')[0];
    expect(req['Make opportunity']).toBe(false);
    expect(req['Posted as']).toContain('Draft made 2026-12-01');
    expect(req['Posted as']).toContain(made[0]['Post id']);
  });

  it('not twice: the same event twice, then the hourly job, make one Draft', () => {
    const gp = ward();
    submit(gp, 'moving', MOVER);
    const ev = tickByHand(gp, 'moving', 0);
    gp.gpOnRequestEdit(ev);
    gp.gpOnRequestEdit(ev);
    gp.gpHourly();
    expect(drafts(gp)).toHaveLength(1);
    // Ticked again by hand later: still one (Posted as says it was made).
    gp.gpOnRequestEdit(tickByHand(gp, 'moving', 0));
    gp.gpHourly();
    expect(drafts(gp)).toHaveLength(1);
  });

  it('other edits do nothing (no Posts read, no draft)', () => {
    const gp = ward();
    submit(gp, 'moving', MOVER);
    const posts = gp.fakes.spreadsheet.getSheetByName('Posts');
    let postReads = 0;
    const getRange = posts.getRange.bind(posts);
    posts.getRange = (...a) => {
      postReads++;
      return getRange(...a);
    };
    gp.gpOnRequestEdit(tickByHand(gp, 'moving', 0, 'Leader note', 'Called her'));
    // Unticking is an edit of the column too, but nothing is ticked.
    gp.gpOnRequestEdit(tickByHand(gp, 'moving', 0, 'Make opportunity', false));
    expect(postReads).toBe(0);
    expect(drafts(gp)).toHaveLength(0);
    // A visitor's made-up event does nothing.
    gp.gpOnRequestEdit({ source: {}, range: {} });
    gp.gpOnRequestEdit({ triggerUid: 'guess' });
    gp.gpOnRequestEdit();
    expect(drafts(gp)).toHaveLength(0);
  });

  it('only that row: two ticked rows, the event for one makes only that one; the hourly job makes the other', () => {
    const gp = ward();
    submit(gp, 'moving', MOVER);
    submit(gp, 'moving', { ...MOVER, Name: 'Brother Mover' });
    tickByHand(gp, 'moving', 0); // ticked, but its event was missed
    gp.gpOnRequestEdit(tickByHand(gp, 'moving', 1));
    expect(drafts(gp)).toHaveLength(1);
    const rows = requestSs(gp, 'moving').rowsOf('Requests');
    expect(rows[0]['Make opportunity']).toBe(true);
    expect(rows[0]['Posted as']).toBe('');
    expect(rows[1]['Posted as']).toContain('Draft made');
    gp.gpHourly();
    expect(drafts(gp)).toHaveLength(2);
  });

  it('a paste over several rows makes every ticked one', () => {
    const gp = ward();
    submit(gp, 'moving', MOVER);
    submit(gp, 'moving', { ...MOVER, Name: 'Brother Mover' });
    const ss = requestSs(gp, 'moving');
    const sh = ss.getSheetByName('Requests');
    const col = sh.raw()[0].indexOf('Make opportunity') + 1;
    sh.getRange(2, col, 2, 1).setValues([[true], [true]]);
    gp.gpOnRequestEdit({ source: ss, range: sh.getRange(1, col - 1, 3, 2) });
    expect(drafts(gp)).toHaveLength(2);
  });

  it('rotation moves the trigger to the new month\'s sheet', () => {
    const gp = ward();
    const oldId = fileFor(gp, 'moving')['Sheet id'];
    const edits = () => gp.fakes.triggers.filter((t) => t.handler === 'gpOnRequestEdit').map((t) => t.detail.sheetId);
    expect(edits()).toContain(oldId);
    const before = edits().length;
    gp.fakes.setNow('2027-01-01 02:30');
    gp.gpDaily();
    const newId = fileFor(gp, 'moving')['Sheet id'];
    expect(newId).not.toBe(oldId);
    expect(edits()).not.toContain(oldId);
    expect(edits()).toContain(newId);
    expect(edits().length).toBe(before);
  });
});

describe('Install triggers and Check health', () => {
  it('one edit trigger per request sheet whose kind has an Opportunity category, within 20', () => {
    const gp = ward();
    gp.gpMenuInstallTriggers(); // re-running replaces, never adds
    const files = sys(gp).rowsOf('Request files');
    const kinds = Object.fromEntries(gp.fakes.spreadsheet.rowsOf('Categories').map((c) => [c.Id, c]));
    const want = files.filter((f) => String(kinds[f['Category id']]?.['Opportunity category'] || '').trim()).map((f) => f['Sheet id']);
    expect(want.length).toBe(3); // moving, meals for new moms and dads, meals in hardship
    const edits = gp.fakes.triggers.filter((t) => t.handler === 'gpOnRequestEdit');
    expect(edits.map((t) => t.kind)).toEqual(['ON_EDIT', 'ON_EDIT', 'ON_EDIT']);
    expect(edits.map((t) => t.detail.sheetId).sort()).toEqual(want.sort());
    expect(gp.fakes.triggers.length).toBeLessThanOrEqual(20);
    expect(gp.fakes.alerts.at(-1)).toContain('and 3 Make opportunity trigger(s).');
    const line = gp.healthLines_({ job: false }).find((l) => /Triggers:/.test(l));
    expect(line).toMatch(/^OK Triggers: .*gpOnRequestEdit 3 of 3 \(14 of 20 triggers in all\)\.$/);
  });

  it('over 20: the edit triggers past the limit are skipped and the alert says how many', () => {
    const gp = ward();
    // Eight more request kinds with an Opportunity category, each with its own form and sheet.
    const cats = gp.serviceTab_('Categories');
    for (let i = 1; i <= 8; i++) cats.append({ Id: `extra-${i}`, Name: `Extra ${i}`, Kind: 'Request', 'Owning organizations': 'Relief Society', 'Opportunity category': 'moving-help' });
    gp.gpBegin_();
    gp.gpMenuSetUp();
    gp.gpMenuInstallTriggers();
    expect(gp.fakes.triggers.length).toBe(20);
    // 3 timed + 14 form + 2 change = 19: room for one edit trigger of 11.
    expect(gp.fakes.triggers.filter((t) => t.handler === 'gpOnRequestEdit')).toHaveLength(1);
    expect(gp.fakes.alerts.at(-1)).toContain('and 1 Make opportunity trigger(s). 10 request sheet(s) got no Make opportunity trigger');
    const line = gp.healthLines_({ job: false }).find((l) => /Triggers:/.test(l));
    expect(line).toMatch(/^OK Triggers: .*gpOnRequestEdit 1 of 11 \(20 of 20 triggers in all; the other request sheets get their drafts from the hourly job\)\.$/);
    // A missing edit trigger (room for it) is a problem.
    gp.fakes.triggers.splice(gp.fakes.triggers.findIndex((t) => t.handler === 'gpOnRequestEdit'), 1);
    expect(gp.healthLines_({ job: false }).find((l) => /Triggers:/.test(l))).toMatch(/^PROBLEM Triggers: .*gpOnRequestEdit 0 of 11.*Run Install triggers\.$/);
  });
});
