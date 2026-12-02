// 2.13 (decision 42): the Categories Greeting template and Email sign-off columns, the names rule
// and the meals draft's greeting. Spec docs/superpowers/specs/2026-12-02-google-portal-meal-email-design.md.
import { describe, it, expect } from 'vitest';
import { loadPortal, versionAtLeast } from './harness.mjs';
import { formSubmitEvent } from './fakes.mjs';

const text = (lines) => [].concat(lines).join('\n');
const BABY = 'meal-baby-request';
const HARDSHIP = 'meal-hardship-request';
const TEMPLATE = '{names} just welcomed their sweet baby!';

describe('greetingNames_', () => {
  const gp = loadPortal();
  const n = (list) => gp.greetingNames_(list);

  it('follows the name rule', () => {
    expect(n(['Mary Sample', 'Gary Sample'])).toBe('Mary and Gary Sample');
    expect(n(['Mary Ann Sample', 'Gary Sample'])).toBe('Mary Ann and Gary Sample');
    expect(n(['Mary Sample', 'Gary Testing'])).toBe('Mary Sample and Gary Testing');
    expect(n(['Mary Sample', ''])).toBe('Mary Sample');
    expect(n(['Mary', ''])).toBe('Mary');
    expect(n(['Mary', 'Gary'])).toBe('Mary and Gary');
    expect(n(['Mary Sample', 'Gary'])).toBe('Mary Sample and Gary');
    expect(n([])).toBe('');
    expect(n(['', '  '])).toBe('');
    expect(n([null, undefined])).toBe('');
  });

  it('same last name in any case', () => {
    expect(n(['  Mary   Sample ', 'Gary sample'])).toBe('Mary and Gary Sample');
    expect(n(['  Mary   Sample '])).toBe('Mary Sample');
  });
});

describe('fillGreeting_', () => {
  const gp = loadPortal();

  it('only exact {names} is filled, every time', () => {
    expect(gp.fillGreeting_('{names}! {Names} { names } {names}', ['Mary', 'Gary'])).toBe('Mary and Gary! {Names} { names } Mary and Gary');
  });

  it('a name with $ patterns is put in as typed', () => {
    expect(gp.fillGreeting_('Hi {names}', ["Mary $& $' Sample"])).toBe("Hi Mary $& $' Sample");
  });

  it('blank template or nobody named gives blank', () => {
    expect(gp.fillGreeting_('', ['Mary'])).toBe('');
    expect(gp.fillGreeting_('   ', ['Mary'])).toBe('');
    expect(gp.fillGreeting_(null, ['Mary'])).toBe('');
    expect(gp.fillGreeting_(TEMPLATE, ['', ' '])).toBe('');
  });

  it('a formula-like start is sanitized; the length is the Public note limit', () => {
    expect(gp.fillGreeting_('=HYPERLINK({names})', ['Mary']).startsWith("'=")).toBe(true);
    const long = gp.fillGreeting_('x'.repeat(3000) + '{names}', ['Mary']);
    expect(long.length).toBeLessThanOrEqual(2000);
    const longFormula = gp.fillGreeting_('=' + 'x'.repeat(3000), ['Mary']);
    expect(longFormula.length).toBeLessThanOrEqual(2001);
  });
});

// ---------- the meals draft ----------

const sysOf = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const fileOf = (gp, kind) => sysOf(gp).rowsOf('Request files').find((f) => f['Category id'] === kind);
const postsOf = (gp) => gp.fakes.spreadsheet.rowsOf('Posts');

function ward(templates = {}) {
  const gp = loadPortal({ seed: true });
  const t = gp.serviceTab_('Categories');
  for (const [id, tpl] of Object.entries(templates)) t.update(t.find('Id', id), { 'Greeting template': tpl });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.gpBegin_();
  return gp;
}

/** Submits answers to kind's form, ticks Make opportunity on the row and runs the job. Returns the draft. */
function draftFrom(gp, kind, answers) {
  const file = fileOf(gp, kind);
  gp.gpOnRequestSubmit(formSubmitEvent(gp.fakes.forms.get(file['Form id']), answers));
  const t = gp.table_(gp.fakes.spreadsheets.get(file['Sheet id']).getSheetByName('Requests'));
  const rows = t.rows();
  t.update(rows[rows.length - 1], { 'Make opportunity': true });
  gp.gpBegin_();
  gp.makeDraftsFromRequests_();
  gp.gpBegin_();
  const id = t.rows()[rows.length - 1]['Request id'];
  return postsOf(gp).find((p) => p['Created by'] === 'request ' + id);
}

const BABY_ANSWERS = { "Mom's name": 'Mary Sample', "Mom's email": 'mary.sample@example.test', "Dad's name": 'Gary Sample', Address: '1 Example Lane' };
const HARDSHIP_ANSWERS = { 'Your name': 'Mary Sample', 'Your email': 'mary.sample@example.test', Address: '2 Example Lane' };

describe('Make opportunity fills a meals draft from the Greeting template', () => {
  it('new baby: Mom and Dad', () => {
    const gp = ward({ 'meals-new-moms': TEMPLATE });
    expect(draftFrom(gp, BABY, BABY_ANSWERS)['Public note']).toBe('Mary and Gary Sample just welcomed their sweet baby!');
  });

  it('hardship: the one adult named', () => {
    const gp = ward({ 'meals-hardship': 'Let us help {names}.' });
    expect(draftFrom(gp, HARDSHIP, HARDSHIP_ANSWERS)['Public note']).toBe('Let us help Mary Sample.');
    expect(draftFrom(gp, HARDSHIP, { ...HARDSHIP_ANSWERS, "Second adult's name": 'Gary Testing' })['Public note']).toBe('Let us help Mary Sample and Gary Testing.');
  });

  it('template blank: the Public note stays blank', () => {
    const gp = ward();
    expect(draftFrom(gp, BABY, BABY_ANSWERS)['Public note']).toBe('');
  });

  it('nobody named: blank', () => {
    const gp = ward({ 'meals-new-moms': TEMPLATE });
    expect(draftFrom(gp, BABY, { ...BABY_ANSWERS, "Mom's name": '', "Dad's name": '' })['Public note']).toBe('');
  });

  it('a non-meal draft never uses a Greeting template (decision 19)', () => {
    const gp = ward({ 'moving-help': 'Help {names} move!' });
    const p = draftFrom(gp, 'moving', { Name: 'Sister Testing', 'Phone or email': '555-0100', 'Moving in or out': 'Moving in', Note: 'Boxes' });
    expect(p.Category).toBe('moving-help');
    expect(p['Public note']).toBe('');
  });

  it('a draft already made is not changed when the template is edited and the job runs again', () => {
    const gp = ward({ 'meals-new-moms': TEMPLATE });
    const p = draftFrom(gp, BABY, BABY_ANSWERS);
    const t = gp.serviceTab_('Categories');
    t.update(t.find('Id', 'meals-new-moms'), { 'Greeting template': 'Changed {names}' });
    gp.gpBegin_();
    gp.makeDraftsFromRequests_();
    gp.gpHourly();
    const again = postsOf(gp).find((x) => x['Post id'] === p['Post id']);
    expect(again['Public note']).toBe('Mary and Gary Sample just welcomed their sweet baby!');
    expect(postsOf(gp).filter((x) => x.Category === 'meals-new-moms')).toHaveLength(1);
  });
});

describe('Check health: a Greeting template on a non-meals category', () => {
  it('names each non-meals category once; meals categories (by Id or a meals kind) give none', () => {
    const gp = loadPortal();
    const cats = [
      { Id: 'meals-new-moms', Name: 'Meals for New Moms', Kind: 'Opportunity', 'Greeting template': 'x' },
      { Id: 'our-meals', Name: 'Our meals', Kind: 'Opportunity', 'Greeting template': 'x' },
      { Id: BABY, Name: 'Meals request', Kind: 'Request', 'Opportunity category': 'our-meals' },
      { Id: 'moving-help', Name: 'Moving help', Kind: 'Opportunity', 'Greeting template': 'Hi {names}' },
      { Id: 'yard', Name: '', Kind: 'Opportunity', 'Greeting template': 'Hi' },
      { Id: 'blank', Name: 'Blank', Kind: 'Opportunity', 'Greeting template': '  ' },
    ];
    expect(JSON.parse(JSON.stringify(gp.greetingHealthLines_(cats)))).toEqual([
      'Moving help has a Greeting template, but only meals categories use it; it is ignored.',
      'yard has a Greeting template, but only meals categories use it; it is ignored.',
    ]);
  });

  it('Check health shows the line as a problem', () => {
    const gp = ward({ 'moving-help': 'Hi {names}' });
    const cat = gp.fakes.spreadsheet.rowsOf('Categories').find((c) => c.Id === 'moving-help');
    expect(gp.healthLines_({ job: false })).toContain('PROBLEM ' + cat.Name + ' has a Greeting template, but only meals categories use it; it is ignored.');
  });
});

describe('the columns and the upgrade', () => {
  it('GP_VERSION is phase-2.13; both columns come after Sign-up notices to, as plain text, with notes', () => {
    const gp = loadPortal();
    expect(gp.GP_VERSION).toBe('phase-2.13');
    expect(versionAtLeast(gp.GP_VERSION, 'phase-2.12.1')).toBe(true);
    const h = gp.SERVICE_HEADERS.Categories;
    expect(h.slice(-3)).toEqual(['Sign-up notices to', 'Email sign-off', 'Greeting template']);
    expect(gp.TEXT_COLS).toContain('Email sign-off');
    expect(gp.TEXT_COLS).toContain('Greeting template');
    const so = text(gp.FIELD_NOTES.tabs.Categories['Email sign-off']);
    expect(so).toContain('Never in Discord text or on any page.');
    expect(so).toContain('Blank: no sign-off.');
    const gt = text(gp.FIELD_NOTES.tabs.Categories['Greeting template']);
    expect(gt).toContain('{names}');
    expect(gt).toContain('Mary and Gary Sample');
    expect(gt).toContain('Blank: the Public note stays blank.');
  });

  it('the upgrade from phase-2.12.1 adds both columns at the end, as plain text with notes, keeping every cell', () => {
    const gp = loadPortal({ seed: true });
    const sh = gp.fakes.spreadsheet.getSheetByName('Categories');
    for (const name of ['Greeting template', 'Email sign-off']) {
      const col = sh.raw()[0].indexOf(name) + 1;
      expect(col).toBeGreaterThan(0);
      sh.data.forEach((row) => row.splice(col - 1, 1));
      for (const k of [...sh.formats.keys()]) if (k.endsWith(',' + col)) sh.formats.delete(k);
      sh.notes.delete(`1,${col}`);
    }
    const before = sh.raw();
    expect(before[0]).not.toContain('Email sign-off');
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.12.1');
    gp.gpBegin_();
    gp.ensureUpgraded_();
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe('phase-2.13');
    const after = sh.raw();
    const head = after[0];
    expect(head.slice(-2)).toEqual(['Email sign-off', 'Greeting template']);
    for (const name of ['Email sign-off', 'Greeting template']) {
      const c = head.indexOf(name) + 1;
      expect(sh.getRange(1, c).getNote()).toBe(text(gp.FIELD_NOTES.tabs.Categories[name]));
      expect(sh.formats.get(`2,${c}`)).toBe('@');
    }
    // Every existing cell unchanged.
    before.forEach((row, r) => row.forEach((v, c) => expect(after[r][c]).toBe(v)));
  });
});
