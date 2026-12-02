// 2.12.2 (bug fix to decision 34): inside a trigger bound to another spreadsheet (a request sheet's
// onEdit, the System Sheet's onChange), SpreadsheetApp.getActiveSpreadsheet() is THAT spreadsheet.
// serviceSs_() takes the active spreadsheet only when it is the Service Sheet (or SERVICE_ID is not
// set yet), else opens SERVICE_ID, so the instant Make opportunity finds the Service Sheet's tabs.
import { describe, it, expect } from 'vitest';
import { loadPortal } from './harness.mjs';
import { formSubmitEvent } from './fakes.mjs';

const BABY = 'meal-baby-request';
const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const fileFor = (gp, catId) => sys(gp).rowsOf('Request files').find((f) => f['Category id'] === catId);
const requestSs = (gp, catId) => gp.fakes.spreadsheets.get(fileFor(gp, catId)['Sheet id']);
const drafts = (gp) => gp.fakes.spreadsheet.rowsOf('Posts').filter((p) => String(p['Created by']).startsWith('request '));
const logLines = (gp) => sys(gp).rowsOf('Log');
const errorLines = (gp) => logLines(gp).filter((l) => /error/.test(String(l.What)));

function ward() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.gpMenuInstallTriggers();
  gp.gpBegin_();
  gp.fakes.mail.sent.length = 0;
  return gp;
}

/** The form-submit trigger, run as Google runs it: the active spreadsheet is `active`. */
function submit(gp, catId, answers, active) {
  const form = gp.fakes.forms.get(fileFor(gp, catId)['Form id']);
  if (active !== undefined) gp.fakes.setActive(active);
  gp.gpOnRequestSubmit(formSubmitEvent(form, answers));
  gp.fakes.setActive(gp.fakes.spreadsheet);
  gp.gpBegin_();
}

/** Ticks Make opportunity by hand on a request sheet, then runs gpOnRequestEdit inside that sheet. */
function tickInRequestSheet(gp, catId, rowIndex) {
  const ss = requestSs(gp, catId);
  const sh = ss.getSheetByName('Requests');
  const col = sh.raw()[0].indexOf('Make opportunity') + 1;
  const r = rowIndex + 2;
  sh.getRange(r, col).setValue(true);
  gp.gpBegin_();
  gp.fakes.setActive(ss); // as Google does in the request spreadsheet's onEdit trigger
  try {
    gp.gpOnRequestEdit({ source: ss, range: sh.getRange(r, col), value: 'TRUE', triggerUid: 'x' });
  } finally {
    gp.fakes.setActive(gp.fakes.spreadsheet);
  }
}

const MOVER = { Name: 'Sister Mover', 'Phone or email': '555-0100', Note: 'Boxes', 'Moving date': '2026-12-12' };
const BABY_ANSWERS = {
  "Mom's name": 'Anna Sample',
  "Mom's phone": '555-0100',
  "Mom's email": 'anna.sample@example.test',
  'Due date': '2027-01-15',
  Address: '123 Example Lane',
  'How often?': 'Every other day',
  'How many adults should the meals feed?': '2',
};

describe('gpOnRequestEdit inside a request spreadsheet (2.12.2)', () => {
  it('an ordinary kind: the Draft goes into the Service Sheet\'s Posts, row marked, no error logged', () => {
    const gp = ward();
    submit(gp, 'moving', MOVER);
    tickInRequestSheet(gp, 'moving', 0);
    expect(errorLines(gp)).toEqual([]);
    const made = drafts(gp);
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ Status: 'Draft', Category: 'moving-help' });
    const req = requestSs(gp, 'moving').rowsOf('Requests')[0];
    expect(req['Make opportunity']).toBe(false);
    expect(req['Posted as']).toContain(made[0]['Post id']);
    // Nothing was written into the request spreadsheet as if it were the Service Sheet.
    expect(requestSs(gp, 'moving').getSheetByName('Posts')).toBeFalsy();
  });

  it('the meals kind (meal-baby-request): the meal Draft goes into the Service Sheet\'s Posts', () => {
    const gp = ward();
    submit(gp, BABY, BABY_ANSWERS);
    tickInRequestSheet(gp, BABY, 0);
    expect(errorLines(gp)).toEqual([]);
    const made = drafts(gp);
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ Status: 'Draft', Category: 'meals-new-moms' });
    expect(requestSs(gp, BABY).rowsOf('Requests')[0]['Posted as']).toContain(made[0]['Post id']);
  });
});

describe('gpOnRequestSubmit inside the request spreadsheet (2.12.2)', () => {
  it('files the answer and sends the notices from the Service Sheet settings, Categories and Leaders', () => {
    const notices = (gp) => gp.fakes.mail.sent.length + sys(gp).rowsOf('Outbox').length;
    const base = ward(); // the active spreadsheet is the Service Sheet, as every older test
    submit(base, 'moving', MOVER);
    expect(notices(base)).toBeGreaterThan(0);

    const gp = ward();
    submit(gp, 'moving', MOVER, requestSs(gp, 'moving'));
    expect(errorLines(gp)).toEqual([]);
    const rows = requestSs(gp, 'moving').rowsOf('Requests');
    expect(rows).toHaveLength(1);
    expect(rows[0].Name).toBe('Sister Mover');
    expect(notices(gp)).toBe(notices(base));
  });
});

describe('the System Sheet as the active spreadsheet (2.12.2)', () => {
  it('gpOnSheetChange on the System Sheet bumps the system stamp, not the service one; serviceTab_ still reads the Service Sheet', () => {
    const gp = ward();
    const stamps = () => ({ service: gp.fakes.cache.get('gp_gen_service'), posts: gp.fakes.cache.get('gp_gen_posts'), system: gp.fakes.cache.get('gp_gen_system') });
    const before = stamps();
    gp.fakes.setActive(sys(gp));
    try {
      gp.gpOnSheetChange({ source: sys(gp) });
      expect(stamps().service).toEqual(before.service);
      // (posts is bumped by clearServeCache_ on every change, as before 2.12.2)
      expect(stamps().system).not.toEqual(before.system);
      gp.gpBegin_();
      const posts = gp.serviceTab_('Posts');
      expect(posts).toBeTruthy();
      expect(gp.serviceSs_().getId()).toBe(gp.fakes.spreadsheet.getId());
    } finally {
      gp.fakes.setActive(gp.fakes.spreadsheet);
    }
  });
});

describe('serviceSs_ (2.12.2)', () => {
  const opened = (gp) => (gp.fakes.state.openByIds || []).filter((id) => id === gp.fakes.spreadsheet.getId()).length;

  it('active = the Service Sheet: returned with no openById', () => {
    const gp = loadPortal({ seed: true });
    gp.gpBegin_();
    gp.fakes.state.openByIds = [];
    expect(gp.serviceSs_().getId()).toBe(gp.fakes.spreadsheet.getId());
    expect(opened(gp)).toBe(0);
  });

  it('no active spreadsheet (a timed job): openById(SERVICE_ID)', () => {
    const gp = loadPortal({ seed: true });
    gp.gpBegin_();
    gp.fakes.state.openByIds = [];
    gp.fakes.setActive(null);
    expect(gp.serviceSs_().getId()).toBe(gp.fakes.spreadsheet.getId());
    expect(opened(gp)).toBe(1);
  });

  it('active = another spreadsheet: openById(SERVICE_ID) once per execution', () => {
    const gp = ward();
    gp.fakes.state.openByIds = [];
    gp.fakes.setActive(requestSs(gp, 'moving'));
    expect(gp.serviceSs_().getId()).toBe(gp.fakes.spreadsheet.getId());
    expect(gp.serviceSs_().getId()).toBe(gp.fakes.spreadsheet.getId());
    expect(opened(gp)).toBe(1);
  });

  it('SERVICE_ID not set yet (first Set up): the active spreadsheet', () => {
    const gp = loadPortal();
    gp.fakes.props.delete('SERVICE_ID');
    gp.gpBegin_();
    gp.fakes.state.openByIds = [];
    expect(gp.serviceSs_().getId()).toBe(gp.fakes.spreadsheet.getId());
    expect(opened(gp)).toBe(0);
  });

  it('SERVICE_ID not set and no active spreadsheet: the same error as before', () => {
    const gp = loadPortal();
    gp.fakes.props.delete('SERVICE_ID');
    gp.gpBegin_();
    gp.fakes.setActive(null);
    expect(() => gp.serviceSs_()).toThrow('Service Sheet not found');
  });
});
