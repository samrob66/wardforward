// 2.9.1 (decision 32): every answer on a request form is kept, and form titles belong to the ward.
// Spec docs/superpowers/specs/2026-11-29-google-portal-keep-every-answer-design.md;
// plan docs/superpowers/plans/2026-11-29-google-portal-2.9.1-keep-every-answer.md.
import { describe, it, expect } from 'vitest';
import { loadPortal, setSetting } from './harness.mjs';
import { formSubmitEvent, respondTo } from './fakes.mjs';

const GIVING = 'christmas-giving';
const BABY = 'meal-baby-request';
const HARDSHIP = 'meal-hardship-request';
const GIVE = 'What would you like to give?';
const COORDS = 'sister.gifts@example.test';

/** A portal after a full Set up, with a Christmas gift coordinator typed on the giving row. */
function ward() {
  const gp = loadPortal({ seed: true });
  const t = gp.serviceTab_('Categories');
  t.update(t.find('Id', GIVING), { Coordinators: COORDS });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.gpBegin_();
  gp.fakes.mail.sent.length = 0;
  return gp;
}
const sysOf = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const fileOf = (gp, id) => sysOf(gp).rowsOf('Request files').find((f) => f['Category id'] === id);
const formOf = (gp, id) => gp.fakes.forms.get(fileOf(gp, id)['Form id']);
const sheetOf = (gp, id) => gp.fakes.spreadsheets.get(fileOf(gp, id)['Sheet id']).getSheetByName('Requests');
const rowsOf = (gp, id) => gp.fakes.spreadsheets.get(fileOf(gp, id)['Sheet id']).rowsOf('Requests');
const headersOf = (gp, id) => gp.table_(sheetOf(gp, id)).headers;
/** The note on a request sheet header ('' when none). */
function noteOf(gp, id, header) {
  const sh = sheetOf(gp, id);
  const col = gp.table_(sh).headers.indexOf(header) + 1;
  return col ? sh.getRange(1, col).getNote() : null;
}
/** The giving form's own questions by title. */
function q(form, title) {
  return form.items.find((i) => i.title === title);
}
/** A giving offer with the portal's own questions plus pairs [[item, answer], ...] of added ones. */
function offer(gp, extra = [], responseId = 'resp-1', base = {}) {
  const form = formOf(gp, GIVING);
  const pairs = [
    [q(form, 'Name'), base.Name || 'Sister Giver'],
    [q(form, 'Phone or email'), base.contact || '555-0199'],
    [q(form, GIVE), base.offer || 'Gifts for two children'],
    ...extra,
  ];
  gp.gpOnRequestSubmit(respondTo(form, pairs, responseId));
  gp.gpBegin_();
  return form;
}

// ---------- task 1: every answer is kept ----------

describe('task 1: an answer the portal does not know is kept in its own column', () => {
  it('an added question lands under its title, with a note saying which question; the known columns are as before', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const deliver = form.addTextItem().setTitle('Can you deliver?');
    offer(gp, [[deliver, 'Yes, after 5 pm']], 'resp-g');
    const [row] = rowsOf(gp, GIVING);
    expect(row).toMatchObject({ Kind: 'Christmas giving offers', Name: 'Sister Giver', 'Phone or email': '555-0199', Offer: 'Gifts for two children', Status: 'New', 'Can you deliver?': 'Yes, after 5 pm' });
    expect(headersOf(gp, GIVING)).toEqual([...gp.REQUEST_HEADERS, 'Can you deliver?']);
    expect(noteOf(gp, GIVING, 'Can you deliver?').split('\n')[0]).toBe('Form question: Can you deliver?');
    expect(form.deletedResponses).toEqual(['resp-g']);
  });

  it('a title that is a standard or meals column, or that a hand column already uses, gets Form: (then 2, 3)', () => {
    const gp = ward();
    // A column a leader added by hand, with the same name as a question added later.
    const sh = sheetOf(gp, GIVING);
    const n = gp.table_(sh).headers.length;
    sh.getRange(1, n + 1).setValue('Delivered?');
    const form = formOf(gp, GIVING);
    const status = form.addTextItem().setTitle('Status');
    const address = form.addParagraphTextItem().setTitle('Address');
    const lower = form.addTextItem().setTitle('note');
    const delivered = form.addTextItem().setTitle('Delivered?');
    const c1 = form.addTextItem().setTitle('Comments');
    const c2 = form.addTextItem().setTitle('Comments');
    const c3 = form.addTextItem().setTitle('Comments');
    offer(gp, [[status, 'Ready'], [address, '1 Example Way'], [lower, 'lower case'], [delivered, 'Not yet'], [c1, 'one'], [c2, 'two'], [c3, 'three']]);
    const [row] = rowsOf(gp, GIVING);
    expect(row.Status).toBe('New');
    expect(row['Form: Status']).toBe('Ready');
    expect(row['Form: Address']).toBe('1 Example Way'); // a meals column, never used by a giving row
    expect(row).not.toHaveProperty('Address');
    expect(row['Form: note']).toBe('lower case'); // Note is a standard column (any case)
    expect(row['Delivered?']).toBe(''); // the hand column is left alone
    expect(row['Form: Delivered?']).toBe('Not yet');
    expect([row.Comments, row['Form: Comments'], row['Form: Comments 2']]).toEqual(['one', 'two', 'three']);
    expect(noteOf(gp, GIVING, 'Form: Comments').split('\n')[0]).toBe('Form question: Comments (question 2 with this title)');
    expect(noteOf(gp, GIVING, 'Delivered?')).toBe('');
  });

  it('a meals form: an added question that collides with a meals column of the other kind gets Form:', () => {
    const gp = ward();
    const form = formOf(gp, HARDSHIP);
    const extra = form.addTextItem().setTitle("Mom's name");
    const pairs = [
      [q(form, 'Your name'), 'Carla Example'],
      [q(form, 'Your phone'), '555-0102'],
      [q(form, 'Address'), '9 Sample Court'],
      [extra, 'Stray'],
    ];
    gp.gpOnRequestSubmit(respondTo(form, pairs));
    gp.gpBegin_();
    const [row] = rowsOf(gp, HARDSHIP);
    expect(row).toMatchObject({ Name: 'Carla Example', 'Adult name': 'Carla Example', Address: '9 Sample Court', "Form: Mom's name": 'Stray' });
    expect(row).not.toHaveProperty("Mom's name");
  });

  it('long titles are clipped to 100 characters (Form: and a number included); long answers to 1,000', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const long = 'Q'.repeat(150);
    const a = form.addTextItem().setTitle(long + ' first');
    const b = form.addTextItem().setTitle(long + ' second');
    const c = form.addTextItem().setTitle(long + ' third');
    offer(gp, [[a, 'x'.repeat(1500)], [b, 'b'], [c, 'c']]);
    const extras = headersOf(gp, GIVING).slice(gp.REQUEST_HEADERS.length);
    expect(extras).toEqual(['Q'.repeat(100), 'Form: ' + 'Q'.repeat(94), 'Form: ' + 'Q'.repeat(92) + ' 2']);
    for (const h of extras) expect(h.length).toBeLessThanOrEqual(100);
    const [row] = rowsOf(gp, GIVING);
    expect(row['Q'.repeat(100)]).toBe('x'.repeat(1000));
    expect(row['Form: ' + 'Q'.repeat(94)]).toBe('b');
    // The note keeps the whole title, so each question keeps its column.
    expect(noteOf(gp, GIVING, 'Q'.repeat(100)).split('\n')[0]).toBe('Form question: ' + long + ' first');
  });

  it('an answered question with no title is kept as Form: (untitled question N); section headers and images never count', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    form.addItemOfType('SECTION_HEADER', '');
    const blank = form.addTextItem().setTitle('   ');
    form.addItemOfType('IMAGE', '');
    const blank2 = form.addTextItem().setTitle('');
    const kept = form.addTextItem().setTitle('Kept');
    offer(gp, [[blank, 'first untitled'], [blank2, 'second untitled'], [kept, 'yes']], 'r1');
    expect(headersOf(gp, GIVING)).toEqual([...gp.REQUEST_HEADERS, 'Form: (untitled question 1)', 'Form: (untitled question 2)', 'Kept']);
    expect(noteOf(gp, GIVING, 'Form: (untitled question 2)').split('\n')[0]).toBe('Form question: (untitled question 2)');
    // The second untitled question alone keeps its own column.
    offer(gp, [[blank2, 'again']], 'r2');
    expect(rowsOf(gp, GIVING).map((r) => [r['Form: (untitled question 1)'], r['Form: (untitled question 2)'], r.Kept])).toEqual([
      ['first untitled', 'second untitled', 'yes'],
      ['', 'again', ''],
    ]);
    expect(formOf(gp, GIVING).deletedResponses).toEqual(['r1', 'r2']);
  });

  it('a REQ_MAP title counts only on the kind whose form asks it; elsewhere it is kept whole under Form:', () => {
    const gp = ward();
    // Giving: Date, For, Moving in or out are not its questions.
    const giving = formOf(gp, GIVING);
    const date = giving.addTextItem().setTitle('Date');
    const forWhom = giving.addTextItem().setTitle('For');
    const moving = giving.addTextItem().setTitle('Moving in or out');
    const longDate = 'Any Saturday in December, after 2 pm';
    const longFor = 'Two families in the Primary, ages 3 to 9';
    offer(gp, [[date, longDate], [forWhom, longFor], [moving, 'Neither']]);
    const [g] = rowsOf(gp, GIVING);
    // Date and For are portal column names, so they get Form:; Moving in or out is not one.
    expect([g['Form: Date'], g['Form: For'], g['Moving in or out']]).toEqual([longDate, longFor, 'Neither']);
    expect([g['Moving date'], g.For, g.Moving]).toEqual(['', '', '']);
    // Meals: Name and Phone or email are not meals questions; the mother's stay in Name.
    const baby = formOf(gp, BABY);
    const name = baby.addTextItem().setTitle('Name');
    const phone = baby.addTextItem().setTitle('Phone or email');
    gp.gpOnRequestSubmit(
      respondTo(baby, [
        [q(baby, "Mom's name"), 'Anna Sample'],
        [q(baby, "Mom's phone"), '555-0100'],
        [name, 'Grandma Sample, who is helping out'],
        [phone, 'grandma.sample@example.test'],
        [q(baby, 'Note'), 'Thanks'],
      ])
    );
    gp.gpBegin_();
    const [m] = rowsOf(gp, BABY);
    expect(m).toMatchObject({ Name: 'Anna Sample', 'Phone or email': '555-0100', Note: 'Thanks', 'Form: Name': 'Grandma Sample, who is helping out', 'Form: Phone or email': 'grandma.sample@example.test' });
    // Moving and Christmas help still fill their own columns.
    const mv = formOf(gp, 'moving');
    gp.gpOnRequestSubmit(respondTo(mv, [[q(mv, 'Name'), 'Sister Mover'], [q(mv, 'Phone or email'), '555-0142'], [q(mv, 'Moving in or out'), 'Moving in'], [q(mv, 'Date'), '2026-12-20']]));
    const ch = formOf(gp, 'christmas');
    gp.gpOnRequestSubmit(respondTo(ch, [[q(ch, 'Name'), 'Sister Private'], [q(ch, 'Phone or email'), '555-0150'], [q(ch, 'For'), 'My family']]));
    gp.gpBegin_();
    expect(rowsOf(gp, 'moving')[0]).toMatchObject({ Moving: 'Moving in', 'Moving date': '2026-12-20' });
    expect(headersOf(gp, 'moving')).not.toContain('Form: Date');
    expect(rowsOf(gp, 'christmas')[0]).toMatchObject({ For: 'My family' });
  });

  it("each kind's form asks exactly the REQ_MAP questions requestFormTitles_ names (one source of truth)", () => {
    const gp = loadPortal({ seed: true });
    gp.serviceTab_('Categories').append({ Id: 'yard', Name: 'Yard work', Icon: '🌿', Kind: 'Request', 'Owning organizations': 'Elders Quorum' });
    gp.gpBegin_();
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpBegin_();
    const reqTitles = gp.REQ_MAP.map((m) => m[0]);
    for (const id of ['moving', 'christmas', 'other', GIVING, BABY, HARDSHIP, 'yard']) {
      const asked = formOf(gp, id).items.map((i) => i.title).filter((t) => reqTitles.includes(t));
      expect([id, asked]).toEqual([id, JSON.parse(JSON.stringify(gp.requestFormTitles_(id)))]);
    }
    expect(JSON.parse(JSON.stringify(gp.requestFormTitles_('yard')))).toEqual(['Name', 'Phone or email', 'Note']);
  });

  it('Make opportunity uses a Date answer as the moving date only on Moving', () => {
    const gp = loadPortal({ seed: true });
    // A hand-added kind whose drafts go to the Moving category, with a Date question added by hand.
    gp.serviceTab_('Categories').append({ Id: 'lend', Name: 'Lend a hand', Icon: '🤝', Kind: 'Request', 'Owning organizations': 'Elders Quorum', 'Opportunity category': 'moving-help' });
    gp.gpBegin_();
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpBegin_();
    const lend = formOf(gp, 'lend');
    const date = lend.addDateItem().setTitle('Date');
    gp.gpOnRequestSubmit(respondTo(lend, [[q(lend, 'Name'), 'Sister Lender'], [q(lend, 'Phone or email'), '555-0160'], [date, '2026-12-20']]));
    const mv = formOf(gp, 'moving');
    gp.gpOnRequestSubmit(respondTo(mv, [[q(mv, 'Name'), 'Sister Mover'], [q(mv, 'Phone or email'), '555-0142'], [q(mv, 'Moving in or out'), 'Moving in'], [q(mv, 'Date'), '2026-12-20']]));
    gp.gpBegin_();
    expect(rowsOf(gp, 'lend')[0]).toMatchObject({ 'Moving date': '', 'Form: Date': '2026-12-20' });
    for (const id of ['lend', 'moving']) {
      const t = gp.table_(sheetOf(gp, id));
      t.update(t.rows()[0], { 'Make opportunity': true });
    }
    gp.gpBegin_();
    expect(gp.makeDraftsFromRequests_()).toBe(2);
    gp.gpBegin_();
    const posts = gp.fakes.spreadsheet.rowsOf('Posts');
    const slots = gp.fakes.spreadsheet.rowsOf('Slots');
    const dateOf = (catId) => slots.find((s) => s['Post id'] === posts.find((p) => p['Created by'] === 'request ' + rowsOf(gp, catId)[0]['Request id'])['Post id']).Date;
    expect(dateOf('moving')).toBe('2026-12-20');
    expect(dateOf('lend')).toBe('2026-12-08'); // a week out, not the added Date answer
  });

  it('a noted column a leader renamed to a portal name (Status) is never written again; a new column takes over', () => {
    const gp = ward();
    const extra = formOf(gp, GIVING).addTextItem().setTitle('Anything else?');
    offer(gp, [[extra, 'first']], 'r1');
    const sh = sheetOf(gp, GIVING);
    const col = gp.table_(sh).headers.indexOf('Anything else?') + 1;
    sh.getRange(1, col).setValue('Status');
    offer(gp, [[extra, 'second']], 'r2');
    offer(gp, [[extra, 'third']], 'r3');
    // (Read through table_: the sheet now has two Status headers, and the first is the portal's.)
    const rows = gp.table_(sh).rows();
    expect(rows.map((r) => r.Status)).toEqual(['New', 'New', 'New']);
    expect(rows.map((r) => r['Anything else?'])).toEqual(['', 'second', 'third']);
    expect(sh.raw()[0].filter((h) => h === 'Anything else?')).toHaveLength(1);
    // Closing and the purge still work on the real Status column.
    const t = gp.table_(sh);
    for (const r of t.rows()) t.update(r, { Status: 'Done', 'Closed on': '2026-12-01' });
    gp.fakes.setNow('2026-12-31 02:00');
    gp.gpBegin_();
    gp.dailyRequests_();
    expect(rowsOf(gp, GIVING)).toEqual([]);
  });

  it('the error log never holds an added answer, even clipped to 1,000 characters', () => {
    const gp = ward();
    const extra = formOf(gp, GIVING).addParagraphTextItem().setTitle('Long story');
    const story = 'Secret story ' + 'y'.repeat(1200);
    const real = gp.requestTable_;
    gp.requestTable_ = (ss, row, id, extras) => {
      throw new Error('could not write ' + extras.map((x) => x.text).join(' '));
    };
    offer(gp, [[extra, story]], 'r-fail');
    gp.requestTable_ = real;
    const log = JSON.stringify(sysOf(gp).rowsOf('Log'));
    expect(log).toContain('request error');
    expect(log).not.toContain('Secret story');
    expect(formOf(gp, GIVING).deletedResponses).toEqual([]);
  });

  it('withLock_ flushes the sheets before letting the lock go, and a failing flush never escapes', () => {
    const gp = ward();
    const before = gp.fakes.state.flushes || 0;
    expect(gp.withLock_(() => 7)).toBe(7);
    expect(gp.fakes.state.flushes).toBe(before + 1);
    const flush = gp.SpreadsheetApp.flush;
    gp.SpreadsheetApp.flush = () => {
      throw new Error('flush failed');
    };
    expect(gp.withLock_(() => 8)).toBe(8);
    gp.SpreadsheetApp.flush = flush;
    expect(gp.withLock_(() => 9)).toBe(9);
  });

  it('checkboxes and lists are joined with commas; grids name their rows', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const kinds = form.addCheckboxItem().setTitle('Kinds of gifts').setChoiceValues(['Toys', 'Books', 'Clothes']);
    const days = form.addItemOfType('CHECKBOX_GRID', 'When can you deliver?').setRows(['Monday', 'Tuesday', 'Wednesday']);
    const sizes = form.addItemOfType('GRID', 'Sizes').setRows(['Shirt', 'Shoes']);
    offer(gp, [[kinds, ['Toys', 'Books']], [days, [['Morning', 'Evening'], null, ['Evening']]], [sizes, ['M', null]]]);
    const [row] = rowsOf(gp, GIVING);
    expect(row['Kinds of gifts']).toBe('Toys, Books');
    expect(row['When can you deliver?']).toBe('Monday: Morning, Evening; Wednesday: Evening');
    expect(row.Sizes).toBe('Shirt: M');
  });

  it('a file upload is kept as links to the files (text only)', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const up = form.addItemOfType('FILE_UPLOAD', 'A picture of the gift');
    offer(gp, [[up, ['file-a1', 'file-b2']]]);
    expect(rowsOf(gp, GIVING)[0]['A picture of the gift']).toBe('https://drive.google.com/open?id=file-a1, https://drive.google.com/open?id=file-b2');
  });

  it('formula-looking answers and titles are neutralised, like every other request value', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const a = form.addTextItem().setTitle('Link');
    const b = form.addTextItem().setTitle('Phone');
    const c = form.addTextItem().setTitle('Handle');
    const d = form.addTextItem().setTitle('=HYPERLINK("https://example.test")');
    const e = form.addTextItem().setTitle('2026-12-24'); // a date-like title stays text
    offer(gp, [[a, '=IMPORTXML("https://example.test")'], [b, '+1 555 0100'], [c, '@giver'], [d, '-5'], [e, '  =1+1']]);
    const raw = sheetOf(gp, GIVING).raw();
    const [row] = rowsOf(gp, GIVING);
    expect(row.Link).toBe('\'=IMPORTXML("https://example.test")');
    expect(row.Phone).toBe("'+1 555 0100");
    expect(row.Handle).toBe("'@giver");
    expect(row['Form: =HYPERLINK("https://example.test")']).toBe("'-5");
    expect(row['2026-12-24']).toBe("'=1+1");
    // No header cell starts with a formula character.
    for (const h of raw[0]) expect(String(h)).not.toMatch(/^[=+\-@']/);
    expect(gp.table_(sheetOf(gp, GIVING)).headers).toContain('2026-12-24');
  });

  it('meals and giving rows are unchanged for the questions the portal knows', () => {
    const plainGp = ward();
    offer(plainGp);
    const withExtra = ward();
    const extra = formOf(withExtra, GIVING).addTextItem().setTitle('Anything else?');
    offer(withExtra, [[extra, 'More']]);
    const strip = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => !['Request id', 'Anything else?'].includes(k)));
    expect(strip(rowsOf(withExtra, GIVING)[0])).toEqual(strip(rowsOf(plainGp, GIVING)[0]));

    // Meals: the same baby answer with and without an added question files the same known columns.
    const answers = { "Mom's name": 'Anna Sample', "Mom's phone": '555-0100', 'Due date': '2027-01-15', Address: '123 Example Lane', 'How often?': 'Daily', 'Drop-off': 'Quiet drop-off (text on arrival)', Note: 'Thanks' };
    const m1 = ward();
    m1.gpOnRequestSubmit(formSubmitEvent(formOf(m1, BABY), answers));
    m1.gpBegin_();
    const m2 = ward();
    m2.gpOnRequestSubmit(formSubmitEvent(formOf(m2, BABY), { ...answers, 'Hospital name': 'Example General' }));
    m2.gpBegin_();
    const strip2 = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => !['Request id', 'Hospital name'].includes(k)));
    expect(strip2(rowsOf(m2, BABY)[0])).toEqual(strip2(rowsOf(m1, BABY)[0]));
    expect(rowsOf(m2, BABY)[0]['Hospital name']).toBe('Example General');
  });

  it('the response is deleted only after the row is written; when the write fails it stays on the form', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const extra = form.addTextItem().setTitle('Anything else?');
    const seen = [];
    const realDelete = form.deleteResponse.bind(form);
    form.deleteResponse = (id) => {
      seen.push(rowsOf(gp, GIVING).length);
      return realDelete(id);
    };
    offer(gp, [[extra, 'More']], 'resp-ok');
    expect(seen).toEqual([1]); // the row was already there when the response was deleted
    expect(form.deletedResponses).toEqual(['resp-ok']);

    // The sheet can't be opened: nothing is deleted, the log and alert carry no answer text.
    gp.fakes.spreadsheets.delete(fileOf(gp, GIVING)['Sheet id']);
    gp.fakes.mail.sent.length = 0;
    offer(gp, [[extra, 'Private extra words']], 'resp-fail');
    expect(form.deletedResponses).toEqual(['resp-ok']);
    const log = JSON.stringify(sysOf(gp).rowsOf('Log'));
    expect(log).toContain('request error');
    expect(log).not.toContain('Private extra words');
    expect(JSON.stringify(gp.fakes.mail.sent)).not.toContain('Private extra words');
  });

  it('notices are unchanged and never carry an added answer or its question', () => {
    const plainGp = ward();
    offer(plainGp);
    const a = plainGp.fakes.mail.sent.map((m) => [m.to, m.subject, m.body]);
    const gp = ward();
    const extra = formOf(gp, GIVING).addTextItem().setTitle('Secret question title');
    offer(gp, [[extra, 'Secret extra answer']]);
    const b = gp.fakes.mail.sent.map((m) => [m.to, m.subject, m.body]);
    expect(b).toEqual(a);
    expect(b.length).toBeGreaterThan(0);
    expect(JSON.stringify(gp.fakes.mail.sent)).not.toMatch(/Secret extra answer|Secret question title/);
  });

  it('the 30-day purge removes the whole row, added columns included', () => {
    const gp = ward();
    const extra = formOf(gp, GIVING).addTextItem().setTitle('Anything else?');
    offer(gp, [[extra, 'Purge me']]);
    const t = gp.table_(sheetOf(gp, GIVING));
    t.update(t.rows()[0], { Status: 'Done', 'Closed on': '2026-12-01' });
    gp.fakes.setNow('2026-12-31 02:00'); // 30 days after closing, same month
    gp.gpBegin_();
    gp.dailyRequests_();
    expect(rowsOf(gp, GIVING)).toEqual([]);
    expect(JSON.stringify(sheetOf(gp, GIVING).raw())).not.toContain('Purge me');
  });

  it('Make opportunity copies nothing from an added column (decision 19; meals keep decision 28)', () => {
    const gp = ward();
    // Moving: an added question with private words.
    const moving = formOf(gp, 'moving');
    const extra = moving.addParagraphTextItem().setTitle('Anything we should know?');
    const addr = moving.addTextItem().setTitle('Address');
    gp.gpOnRequestSubmit(
      respondTo(moving, [
        [q(moving, 'Name'), 'Sister Mover'],
        [q(moving, 'Phone or email'), '555-0142'],
        [q(moving, 'Moving in or out'), 'Moving in'],
        [extra, 'Private moving words'],
        [addr, '7 Private Road'],
      ])
    );
    gp.gpBegin_();
    let t = gp.table_(sheetOf(gp, 'moving'));
    t.update(t.rows()[0], { 'Make opportunity': true, 'Copy contact to private details': true });
    // Meals: an added question on the baby form.
    const baby = formOf(gp, BABY);
    const hosp = baby.addTextItem().setTitle('Hospital name');
    gp.gpOnRequestSubmit(
      respondTo(baby, [
        [q(baby, "Mom's name"), 'Anna Sample'],
        [q(baby, "Mom's phone"), '555-0100'],
        [q(baby, 'Address'), '123 Example Lane'],
        [q(baby, 'Allergies, restrictions or dislikes'), 'No peanuts'],
        [hosp, 'Private hospital words'],
      ])
    );
    gp.gpBegin_();
    t = gp.table_(sheetOf(gp, BABY));
    t.update(t.rows()[0], { 'Make opportunity': true });
    gp.gpBegin_();
    expect(gp.makeDraftsFromRequests_()).toBe(2);
    gp.gpBegin_();
    const posts = gp.fakes.spreadsheet.rowsOf('Posts');
    expect(posts).toHaveLength(2);
    const all = JSON.stringify(posts) + JSON.stringify(gp.fakes.spreadsheet.rowsOf('Slots'));
    for (const bad of ['Private moving words', '7 Private Road', 'Private hospital words']) expect(all).not.toContain(bad);
    // The known fields still flow as before.
    expect(posts.find((p) => p.Category === 'moving-help')['Private details']).toBe('Requested by Sister Mover, 555-0142');
    expect(posts.find((p) => p.Allergies)).toMatchObject({ Allergies: 'No peanuts' });
  });

  it('the same question always goes to the same column: across submissions, an unanswered twin, a renamed header', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const c1 = form.addTextItem().setTitle('Comments');
    const c2 = form.addTextItem().setTitle('Comments');
    const other = form.addTextItem().setTitle('Other');
    offer(gp, [[c1, 'one'], [c2, 'two'], [other, 'o1']], 'r1');
    // Only the second Comments question answered this time: it keeps its own column.
    offer(gp, [[c2, 'second only']], 'r2');
    // A leader renames the Other column's header: answers still go there (the note says which question).
    const sh = sheetOf(gp, GIVING);
    const col = gp.table_(sh).headers.indexOf('Other') + 1;
    sh.getRange(1, col).setValue('Other (renamed)');
    offer(gp, [[other, 'o3']], 'r3');
    const rows = rowsOf(gp, GIVING);
    expect(rows.map((r) => [r.Comments, r['Form: Comments'], r['Other (renamed)']])).toEqual([
      ['one', 'two', 'o1'],
      ['', 'second only', ''],
      ['', '', 'o3'],
    ]);
    expect(gp.table_(sheetOf(gp, GIVING)).headers).not.toContain('Other');
    expect(headersOf(gp, GIVING).filter((h) => /Comments/.test(h))).toEqual(['Comments', 'Form: Comments']);
  });

  it('a new month carries the added columns (headers, notes, rows), so answers keep their column', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const extra = form.addTextItem().setTitle('Anything else?');
    offer(gp, [[extra, 'December answer']], 'r1');
    const before = fileOf(gp, GIVING)['Sheet id'];
    gp.fakes.setNow('2027-01-01 02:30');
    gp.gpBegin_();
    gp.dailyRequests_();
    gp.gpBegin_();
    expect(fileOf(gp, GIVING)['Sheet id']).not.toBe(before);
    expect(headersOf(gp, GIVING)).toEqual([...gp.REQUEST_HEADERS, 'Anything else?']);
    expect(noteOf(gp, GIVING, 'Anything else?').split('\n')[0]).toBe('Form question: Anything else?');
    // A standard column keeps its field note.
    expect(noteOf(gp, GIVING, 'Offer')).toContain('Christmas giving offers');
    offer(gp, [[extra, 'January answer']], 'r2');
    expect(rowsOf(gp, GIVING).map((r) => r['Anything else?'])).toEqual(['December answer', 'January answer']);
    expect(headersOf(gp, GIVING).filter((h) => /Anything else/.test(h))).toEqual(['Anything else?']);
  });

  it('a request sheet grows past 26 columns: the sheet is widened first', () => {
    const gp = ward();
    const form = formOf(gp, GIVING);
    const items = Array.from({ length: 12 }, (_, i) => form.addTextItem().setTitle('Added question ' + (i + 1)));
    offer(gp, items.map((it, i) => [it, 'answer ' + (i + 1)]));
    const sh = sheetOf(gp, GIVING);
    expect(gp.table_(sh).headers).toHaveLength(gp.REQUEST_HEADERS.length + 12);
    expect(sh.columnInserts).toBeTruthy();
    expect(sh.getMaxColumns()).toBeGreaterThanOrEqual(gp.REQUEST_HEADERS.length + 12);
    expect(rowsOf(gp, GIVING)[0]['Added question 12']).toBe('answer 12');
  });

  it('ensureTab_ widens a sheet before writing headers past its last column', () => {
    const gp = loadPortal();
    const ss = gp.SpreadsheetApp.create('Wide');
    const headers = Array.from({ length: 30 }, (_, i) => 'H' + (i + 1));
    gp.ensureTab_(ss, 'Wide', headers);
    const sh = ss.getSheetByName('Wide');
    expect(sh.columnInserts).toEqual([[26, 4]]);
    expect(sh.raw()[0]).toEqual(headers);
  });
});

// ---------- task 2: form titles and descriptions belong to the ward ----------

describe('task 2: Set up never changes a form that exists; new forms carry the Categories Name only', () => {
  it('new forms are titled with the Categories Name, no ward name (generic kinds, giving, meals, a hand-added kind)', () => {
    const gp = loadPortal({ seed: true });
    gp.serviceTab_('Categories').append({ Id: 'yard', Name: 'Yard work', Icon: '🌿', Kind: 'Request', 'Owning organizations': 'Elders Quorum' });
    gp.gpBegin_();
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpBegin_();
    const names = Object.fromEntries(gp.serviceTab_('Categories').rows().map((c) => [c.Id, c.Name]));
    for (const id of ['moving', 'christmas', 'other', GIVING, BABY, HARDSHIP, 'yard']) {
      expect(formOf(gp, id).getTitle()).toBe(names[id]);
      expect(formOf(gp, id).getTitle()).not.toContain('Riverbend');
    }
  });

  it('a template copy is titled with the Name only too', () => {
    const gp = loadPortal({ seed: true });
    const template = gp.FormApp.create('Branded template');
    setSetting(gp, 'form_template_url', template.getEditUrl());
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    gp.gpBegin_();
    expect(formOf(gp, 'moving').getTitle()).toBe('Moving help');
    expect(gp.fakes.drive.copies.length).toBeGreaterThan(0);
  });

  it('a hand-edited title and description survive Set up, the upgrade, Install triggers, Make hub files and rotation', () => {
    const gp = ward();
    const mine = new Map();
    for (const f of gp.fakes.forms.values()) {
      f.setTitle('Our own title ' + f.id);
      f.setDescription('Our own description ' + f.id);
      mine.set(f.id, [f.title, f.description]);
    }
    // Renaming a kind, the ward name and the contact no longer reach an existing form either.
    const t = gp.serviceTab_('Categories');
    t.update(t.find('Id', GIVING), { Name: 'Christmas Giving & Service' });
    setSetting(gp, 'ward_name', 'Riverbend 2nd Ward (example)');
    setSetting(gp, 'contact_email', 'new.contact@example.test');
    gp.gpBegin_();
    gp.gpMenuSetUp();
    gp.gpBegin_();
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.6');
    gp.ensureUpgraded_();
    gp.gpBegin_();
    gp.gpMenuInstallTriggers();
    gp.gpMenuMakeHubFiles();
    gp.fakes.setNow('2027-01-01 02:30');
    gp.gpBegin_();
    gp.dailyRequests_();
    gp.gpBegin_();
    for (const [id, [title, description]] of mine) {
      const f = gp.fakes.forms.get(id);
      expect([f.title, f.description]).toEqual([title, description]);
    }
    expect(gp.fakes.alerts.join('\n')).not.toMatch(/Updated the wording/);
    // The renamed kind shows its new Name in the portal: the Kind of new rows and the new month's sheet.
    offer(gp);
    expect(rowsOf(gp, GIVING).at(-1).Kind).toBe('Christmas Giving & Service');
    expect(gp.fakes.spreadsheets.get(fileOf(gp, GIVING)['Sheet id']).getName()).toBe('Requests – Christmas Giving & Service – 2027-01');
    // Its folder keeps the name it was made with (found by id, so renaming it by hand is safe).
    expect(gp.fakes.drive.folders.get(fileOf(gp, GIVING)['Folder id']).name).toBe('Requests – Christmas giving offers');
  });
});
