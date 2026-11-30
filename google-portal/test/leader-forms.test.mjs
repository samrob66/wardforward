// 2.7 (decision 29): forms through leaders, no public Request Help page.
// Spec docs/superpowers/specs/2026-11-29-google-portal-leader-forms-design.md;
// plan docs/superpowers/plans/2026-11-29-google-portal-2.7-leader-forms.md.
import { describe, it, expect } from 'vitest';
import { loadPortal, setSetting } from './harness.mjs';
import { formSubmitEvent } from './fakes.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));

/** A portal after a full Set up (System Sheet, request forms and sheets). */
function afterSetUp() {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp();
  gp.gpBegin_();
  return gp;
}

// ---------- task 1: the Help page is gone ----------

describe('task 1: no Request Help page', () => {
  it('help_short_link is no longer a setting and has no field note', () => {
    const gp = loadPortal();
    expect(plain(gp.SETTINGS_ROWS).map((r) => r[0])).not.toContain('help_short_link');
    expect(gp.FIELD_NOTES.settings.help_short_link).toBeUndefined();
    expect(gp.TEXT).not.toHaveProperty('help');
  });

  it("a live sheet's existing help_short_link row is left alone, ignored, and never named by Check health", () => {
    const gp = afterSetUp();
    gp.serviceTab_('Settings').append({ Key: 'help_short_link', Value: 'https://zippa.run/rb1Help', Help: 'zippa.run short link to the Request Help page.' });
    gp.gpBegin_();
    gp.gpEnsureTabs_(gp.fakes.spreadsheet);
    gp.gpMenuSetUp();
    gp.gpBegin_();
    const rows = gp.fakes.spreadsheet.rowsOf('Settings').filter((r) => r.Key === 'help_short_link');
    expect(rows).toEqual([{ Key: 'help_short_link', Value: 'https://zippa.run/rb1Help', Help: 'zippa.run short link to the Request Help page.' }]);
    expect(gp.settings_()).not.toHaveProperty('help_short_link');
    const lines = gp.healthLines_({ job: false });
    expect(lines.join('\n')).not.toMatch(/help_short_link|Help page|rb1Help/);
    expect(JSON.stringify(plain(gp.apiServe_()))).not.toMatch(/rb1Help|helpLink/);
    expect(gp.renderHubSections_(gp.settings_())).not.toContain('rb1Help');
  });

  it('On Help page keeps its column but its note says it is not used', () => {
    const gp = loadPortal({ seed: true });
    expect(gp.SERVICE_HEADERS.Categories).toContain('On Help page');
    expect(plain(gp.FIELD_NOTES.tabs.Categories['On Help page'])).toEqual([
      'Not used since 2.7 (there is no public Request Help page; leaders share request forms from the leader page Forms tab).',
      'Leave blank.',
    ]);
    // Nothing seeds it any more.
    for (const r of gp.fakes.spreadsheet.rowsOf('Categories')) expect(r['On Help page']).toBe(false);
  });

  it('the Read me no longer describes a public Help page', () => {
    const gp = loadPortal({ seed: true });
    const text = plain(gp.readMeLines_(gp.settings_())).join('\n');
    expect(text).not.toMatch(/public Request Help page\./);
    expect(text).toContain('there is no public Request Help page (since 2.7)');
    expect(text).toContain('Forms tab');
  });
});

// ---------- task 2: the listForms leader action ----------

const linkFor = (gp, email) => gp.issueToken_('leader', email, '2027-01-01 00:00');
const sysOf = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const fileOf = (gp, id) => sysOf(gp).rowsOf('Request files').find((f) => f['Category id'] === id);
const formOf = (gp, id) => gp.fakes.forms.get(fileOf(gp, id)['Form id']);
/** Request rows (not archived) in Categories order. */
const requestIds = (gp) => gp.fakes.spreadsheet.rowsOf('Categories').filter((c) => c.Kind === 'Request' && !c.Archived).map((c) => c.Id);

describe('task 2: listForms', () => {
  it('every request form not archived, in Categories row order, giving form included; short links', () => {
    const gp = afterSetUp();
    const r = plain(gp.apiListForms_({ k: linkFor(gp, 'bishop.example@example.test') }));
    expect(r.ok).toBe(true);
    expect(r.forms.map((f) => f.id)).toEqual(requestIds(gp));
    expect(r.forms.map((f) => f.id)).toContain('christmas-giving');
    const moving = r.forms.find((f) => f.id === 'moving');
    expect(moving).toEqual({ id: 'moving', name: 'Moving help', icon: '🚚', url: `https://forms.example.test/short-${fileOf(gp, 'moving')['Form id']}`, ready: true });
    for (const f of r.forms) expect(Object.keys(f).sort()).toEqual(['icon', 'id', 'name', 'ready', 'url']);
    // Nothing from a request, a folder or a sheet.
    expect(JSON.stringify(r)).not.toMatch(/Folder|Sheet|drive|spreadsheets/i);
  });

  it('any valid leader sees the same list (a coordinator with no role boxes too); a bad link is asked to relink', () => {
    const gp = afterSetUp();
    const bishop = plain(gp.apiListForms_({ k: linkFor(gp, 'bishop.example@example.test') }));
    for (const email of ['sister.helper@example.test', 'sister.coordinator@example.test', 'brother.sample@example.test']) {
      expect(plain(gp.apiListForms_({ k: linkFor(gp, email) }))).toEqual(bishop);
    }
    expect(plain(gp.apiListForms_({ k: 'nope' }))).toEqual({ ok: false, error: 'This leader link has expired or is no longer valid. Ask for a new one.', relink: true });
    expect(plain(gp.apiListForms_({}))).toMatchObject({ ok: false, relink: true });
    // Through the web app too: listForms is a POST action.
    const out = JSON.parse(gp.doPost({ postData: { contents: JSON.stringify({ action: 'listForms', k: linkFor(gp, 'sister.helper@example.test') }) } }).getContent());
    expect(out).toEqual(bishop);
    expect(gp.gpApi({ action: 'listForms', k: 'nope' }).relink).toBe(true);
  });

  it('archived rows, opportunity rows and request rows with no form yet are left out', () => {
    const gp = afterSetUp();
    const t = gp.serviceTab_('Categories');
    t.update(t.find('Id', 'other'), { Archived: true });
    t.append({ Id: 'lend-a-hand', Name: 'Lend a hand', Icon: '🤲', Kind: 'Request', 'Owning organizations': 'Relief Society' }); // no Set up yet
    gp.gpBegin_();
    const ids = plain(gp.apiListForms_({ k: linkFor(gp, 'bishop.example@example.test') })).forms.map((f) => f.id);
    expect(ids).not.toContain('other');
    expect(ids).not.toContain('lend-a-hand');
    expect(ids).not.toContain('meals');
    expect(ids).not.toContain('moving-help');
  });

  it("a form that can't be opened is listed as not ready, with no link, and the rest still answer", () => {
    const gp = afterSetUp();
    gp.fakes.forms.delete(fileOf(gp, 'christmas')['Form id']);
    gp.fakes.cache.clear(); // (a cached link would still show for up to 6 hours)
    const r = plain(gp.apiListForms_({ k: linkFor(gp, 'bishop.example@example.test') }));
    expect(r.ok).toBe(true);
    expect(r.forms.find((f) => f.id === 'christmas')).toEqual({ id: 'christmas', name: 'Christmas help', icon: '🎄', url: '', ready: false });
    expect(r.forms.find((f) => f.id === 'moving').ready).toBe(true);
  });

  it('when Google gives no short link, the published link is used', () => {
    const gp = afterSetUp();
    const form = formOf(gp, 'moving');
    form.failShorten = true;
    gp.fakes.cache.clear();
    const f = plain(gp.apiListForms_({ k: linkFor(gp, 'bishop.example@example.test') })).forms.find((x) => x.id === 'moving');
    expect(f).toMatchObject({ url: form.getPublishedUrl(), ready: true });
  });

  it('links are cached per form for 6 hours; Set up clears them', () => {
    const gp = afterSetUp();
    const k = linkFor(gp, 'bishop.example@example.test');
    const form = formOf(gp, 'moving');
    gp.fakes.cache.clear();
    form.shortenCalls = 0;
    gp.apiListForms_({ k });
    gp.gpBegin_();
    gp.apiListForms_({ k });
    expect(form.shortenCalls).toBe(1);
    // Still cached a little under 6 hours later; gone after.
    gp.fakes.setNow('2026-12-01 15:30');
    gp.gpBegin_();
    gp.apiListForms_({ k });
    expect(form.shortenCalls).toBe(1);
    gp.fakes.setNow('2026-12-01 16:30');
    gp.gpBegin_();
    gp.apiListForms_({ k });
    expect(form.shortenCalls).toBe(2);
    // Set up forgets the cached link (so a remade form shows its new link at once): here Google
    // stops giving a short link, and after Set up the published link shows.
    form.failShorten = true;
    gp.gpBegin_();
    expect(plain(gp.apiListForms_({ k })).forms.find((x) => x.id === 'moving').url).toMatch(/^https:\/\/forms\.example\.test\//);
    gp.gpMenuSetUp();
    gp.gpBegin_();
    expect(plain(gp.apiListForms_({ k })).forms.find((x) => x.id === 'moving').url).toBe(form.getPublishedUrl());
  });

  it("Set up's alert lists every form with the same link the Forms tab shows", () => {
    const gp = afterSetUp();
    const forms = plain(gp.apiListForms_({ k: linkFor(gp, 'bishop.example@example.test') })).forms;
    gp.gpMenuSetUp();
    const alert = gp.fakes.alerts.at(-1);
    for (const f of forms) {
      const name = gp.fakes.spreadsheet.rowsOf('Categories').find((c) => c.Id === f.id).Name;
      expect(alert).toContain(name + ': ' + f.url);
    }
  });
});

// ---------- task 4: two meals forms; the upgrade from 2.6 ----------

const BABY = 'meal-baby-request';
const HARDSHIP = 'meal-hardship-request';
const OLD = 'meal-request';
const OLD_ROW = { Id: OLD, Name: 'Meals', Icon: '🍲', Kind: 'Request', 'Owning organizations': 'Relief Society', Notify: 'Coordinators', 'Opportunity category': 'meals-new-moms, meals-hardship' };
const OLD_BABY = {
  'What are the meals for?': 'A new baby',
  "Mom's name": 'Anna Sample',
  "Mom's phone": '555-0100',
  "Mom's email": 'anna.sample@example.test',
  "Dad's name": 'Ben Sample',
  "Dad's phone": '555-0101',
  'Who should the sisters coordinate with?': ['Mom', 'Dad'],
  Address: '123 Example Lane',
  'How often?': 'Every other day',
  'Drop-off': 'Quiet drop-off (text on arrival)',
};
const OLD_HARDSHIP = {
  'What are the meals for?': 'A member in hardship',
  'Your name': 'Carla Example',
  'Your phone': '555-0102',
  'Your email': 'carla.example@example.test',
  'Who should the sisters coordinate with?': ['Me'],
  Address: '9 Sample Court',
  'How often?': 'Daily',
  'Drop-off': 'Regular drop-off (knock or doorbell)',
};
const rowsOfKind = (gp, id) => gp.fakes.spreadsheets.get(fileOf(gp, id)['Sheet id']).rowsOf('Requests');
const catRow = (gp, id) => gp.fakes.spreadsheet.rowsOf('Categories').find((c) => c.Id === id);

/**
 * A ward set up by 2.6: the one meals kind (meal-request) with its form, sheet and two test
 * answers (one new baby, one hardship), and no 2.7 meals kinds; SCHEMA_VERSION phase-2.6.
 */
function install26() {
  const gp = loadPortal({ seed: true });
  const t = gp.serviceTab_('Categories');
  for (const id of [BABY, HARDSHIP]) t.remove(t.find('Id', id));
  t.append(OLD_ROW);
  gp.gpBegin_();
  gp.fakes.props.delete('SYSTEM_ID');
  gp.gpMenuSetUp(); // (MEAL_FORMS_SEEDED is already set by the seed, so nothing is archived yet)
  gp.gpBegin_();
  const form = formOf(gp, OLD);
  gp.gpOnRequestSubmit(formSubmitEvent(form, OLD_BABY, 'resp-a'));
  gp.gpOnRequestSubmit(formSubmitEvent(form, OLD_HARDSHIP, 'resp-b'));
  gp.gpBegin_();
  gp.fakes.props.delete('MEAL_FORMS_SEEDED');
  gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.6');
  gp.fakes.mail.sent.length = 0;
  return gp;
}

describe('task 4: the 2.6 meals kind becomes two plain forms', () => {
  it('the upgrade adds the two kinds once and ticks Archived on meal-request once; its form, folder, sheet and rows stay', () => {
    const gp = install26();
    const before = { file: { ...fileOf(gp, OLD) }, forms: gp.fakes.forms.size, rows: rowsOfKind(gp, OLD).length };
    expect(before.rows).toBe(2);
    gp.ensureUpgraded_();
    gp.gpBegin_();
    expect(gp.fakes.props.get('SCHEMA_VERSION')).toBe(gp.GP_VERSION);
    expect(catRow(gp, OLD).Archived).toBe(true);
    expect(catRow(gp, BABY)).toMatchObject({ Name: 'Meals for New Moms & Dads', 'Opportunity category': 'meals-new-moms', Notify: 'Coordinators', Archived: false });
    expect(catRow(gp, HARDSHIP)).toMatchObject({ Name: 'Meals for Members in Hardship', 'Opportunity category': 'meals-hardship', Notify: 'Coordinators', Archived: false });
    expect({ ...fileOf(gp, OLD) }).toEqual(before.file);
    expect(gp.fakes.forms.has(before.file['Form id'])).toBe(true);
    expect(rowsOfKind(gp, OLD)).toHaveLength(2);
    // Again (and Set up): no second copy of either row.
    gp.gpEnsureTabs_(gp.fakes.spreadsheet);
    gp.gpMenuSetUp();
    gp.gpBegin_();
    for (const id of [BABY, HARDSHIP, OLD]) expect(gp.fakes.spreadsheet.rowsOf('Categories').filter((c) => c.Id === id)).toHaveLength(1);
  });

  it('Archived is ticked only once: un-ticked by hand, it stays un-ticked', () => {
    const gp = install26();
    gp.ensureUpgraded_();
    const t = gp.serviceTab_('Categories');
    t.update(t.find('Id', OLD), { Archived: false });
    gp.gpEnsureTabs_(gp.fakes.spreadsheet);
    gp.gpBegin_();
    expect(catRow(gp, OLD).Archived).toBe(false);
  });

  it('Set up after the upgrade makes the two new forms and sheets, and never touches the archived form', () => {
    const gp = install26();
    gp.ensureUpgraded_();
    const old = formOf(gp, OLD);
    const oldState = { title: old.title, description: old.description, items: old.items.length };
    const before = gp.fakes.forms.size;
    gp.gpMenuSetUp();
    gp.gpBegin_();
    expect(gp.fakes.forms.size).toBe(before + 2);
    expect({ title: old.title, description: old.description, items: old.items.length }).toEqual(oldState);
    expect(formOf(gp, BABY).items.map((i) => i.title)).toContain('Due date');
    expect(formOf(gp, HARDSHIP).items.map((i) => i.title)).toContain('Your name');
    expect(gp.fakes.alerts.at(-1)).toContain('New request forms: Meals for New Moms & Dads, Meals for Members in Hardship.');
    // The Forms tab offers the two new forms, not the archived one.
    const ids = plain(gp.apiListForms_({ k: linkFor(gp, 'sister.example@example.test') })).forms.map((f) => f.id);
    expect(ids).toEqual(expect.arrayContaining([BABY, HARDSHIP]));
    expect(ids).not.toContain(OLD);
  });

  it("the old sheet's rows keep working: Make opportunity makes a new-baby and a hardship draft", () => {
    const gp = install26();
    gp.ensureUpgraded_();
    gp.gpMenuSetUp();
    gp.gpBegin_();
    const ss = gp.fakes.spreadsheets.get(fileOf(gp, OLD)['Sheet id']);
    const t = gp.table_(ss.getSheetByName('Requests'));
    for (const r of t.rows()) t.update(r, { 'Make opportunity': true });
    gp.gpBegin_();
    expect(gp.makeDraftsFromRequests_()).toBe(2);
    gp.gpBegin_();
    const posts = gp.fakes.spreadsheet.rowsOf('Posts');
    const baby = posts.find((p) => p.Category === 'meals-new-moms');
    const hardship = posts.find((p) => p.Category === 'meals-hardship');
    expect(baby).toMatchObject({ Title: 'Meals for the Sample family', 'Coordinate with': 'Anna and Ben', 'Drop-off': 'Quiet', 'Show on Serve': 'No', Status: 'Draft' });
    expect(hardship).toMatchObject({ Title: 'Meals for the Example family', 'Coordinate with': 'Carla', 'Family emails': 'carla.example@example.test', 'Drop-off': 'Regular' });
    expect(hardship['Private details']).toBe('Address: 9 Sample Court\nCarla: 555-0102');
  });

  it('an answer still sent to the old form is filed into its sheet the old way (with Meals for)', () => {
    const gp = install26();
    gp.ensureUpgraded_();
    gp.gpBegin_();
    gp.gpOnRequestSubmit(formSubmitEvent(formOf(gp, OLD), OLD_HARDSHIP, 'resp-c'));
    const rows = rowsOfKind(gp, OLD);
    expect(rows).toHaveLength(3);
    expect(rows[2]).toMatchObject({ Kind: 'Meals', Name: 'Carla Example', 'Meals for': 'A member in hardship', 'Coordinate with': 'Me' });
  });

  it("the old sheet's closed rows are still purged after 30 days", () => {
    const gp = install26();
    gp.ensureUpgraded_();
    gp.gpBegin_();
    const ss = gp.fakes.spreadsheets.get(fileOf(gp, OLD)['Sheet id']);
    const t = gp.table_(ss.getSheetByName('Requests'));
    t.update(t.rows()[0], { Status: 'Done', 'Closed on': '2026-10-20' });
    gp.gpBegin_();
    gp.dailyRequests_();
    expect(rowsOfKind(gp, OLD).map((r) => r.Name)).toEqual(['Carla Example']);
  });

  it('Check health counts request forms per kind: exact after the 2.6 upgrade (the archived form not counted)', () => {
    const gp = install26();
    gp.ensureUpgraded_();
    gp.gpMenuSetUp();
    gp.gpBegin_();
    expect(fileOf(gp, OLD)['Form id']).toBeTruthy(); // the archived kind still has its form
    const lines = gp.healthLines_({ job: false });
    expect(lines).toContain('OK Request forms: 6 of 6.');
    expect(lines.join('\n')).not.toMatch(/has no form yet/);
  });

  it('a Request row with no form yet makes Check health warn, naming the kind, even with the archived form around', () => {
    const gp = install26();
    gp.ensureUpgraded_();
    gp.gpMenuSetUp();
    gp.gpBegin_();
    gp.serviceTab_('Categories').append({ Id: 'lend-a-hand', Name: 'Lend a hand', Icon: '🤲', Kind: 'Request', 'Owning organizations': 'Relief Society' });
    gp.gpBegin_();
    const lines = gp.healthLines_({ job: false });
    expect(lines).toContain('PROBLEM Request forms: 6 of 7. Run Set up.');
    expect(lines).toContain("PROBLEM Request kind Lend a hand has no form yet, so leaders don't see it on the Forms tab. Run Service Portal > Set up.");
    // Set up makes it; the warning goes.
    gp.gpMenuSetUp();
    gp.gpBegin_();
    const after = gp.healthLines_({ job: false });
    expect(after).toContain('OK Request forms: 7 of 7.');
    expect(after.join('\n')).not.toMatch(/has no form yet/);
  });

  it('a fresh install seeds only the two new kinds (no meal-request, nothing archived)', () => {
    const gp = loadPortal({ seed: true });
    const ids = gp.fakes.spreadsheet.rowsOf('Categories').map((c) => c.Id);
    expect(ids).toContain(BABY);
    expect(ids).toContain(HARDSHIP);
    expect(ids).not.toContain(OLD);
    expect(gp.fakes.spreadsheet.rowsOf('Categories').filter((c) => c.Archived)).toEqual([]);
  });

  it('every meals sheet column has a field note; the Meals for and Coordinate with notes name both versions', () => {
    const gp = loadPortal();
    for (const h of [...gp.MEAL_BABY_HEADERS, ...gp.MEAL_HARDSHIP_HEADERS]) expect(gp.FIELD_NOTES.requestSheet[h]).toBeTruthy();
    expect(plain(gp.FIELD_NOTES.requestSheet['Meals for']).join(' ')).toContain('Old Meals form only (before 2.7)');
    expect(plain(gp.FIELD_NOTES.requestSheet['Coordinate with']).join(' ')).toContain('You, Second adult, Other');
  });
});

// ---------- task 5: a form that exists is never rebuilt or re-themed ----------

/**
 * Form methods that may run on a form after it exists: reading, short links, deleting a filed
 * answer. 2.9.1 (decision 32): not even the title or description is set again (they are the
 * ward's to edit in Google Forms). No version appends a question to an existing form yet.
 */
const ALLOWED_ON_EXISTING = new Set(['getId', 'getTitle', 'getDescription', 'getItems', 'getPublishedUrl', 'getEditUrl', 'shortenFormUrl', 'deleteResponse', 'getResponses']);

/** Wraps every method of every existing form so each call is recorded as [formId, method]. */
function recordFormCalls(gp) {
  const calls = [];
  for (const form of gp.fakes.forms.values()) {
    const proto = Object.getPrototypeOf(form);
    for (const name of Object.getOwnPropertyNames(proto)) {
      if (name === 'constructor' || typeof proto[name] !== 'function') continue;
      const real = proto[name];
      form[name] = function (...args) {
        calls.push([form.id, name]);
        return real.apply(this, args);
      };
    }
  }
  return calls;
}

describe('task 5: an existing form is never copied, re-themed, emptied or replaced', () => {
  it('Set up again (new template, new ward name, renamed kind), the upgrade, the jobs and the Forms tab leave every form exactly as it is, title and description included', () => {
    const gp = afterSetUp();
    // Sam's hand work in Google Forms after Set up: a header picture, a theme, and (2.9.1) his own title and description.
    const snapshot = new Map();
    for (const f of gp.fakes.forms.values()) {
      f.headerImage = 'header-' + f.id + '.png';
      f.theme = 'sam-theme';
      f.title = 'Hand title ' + f.id;
      f.description = 'Hand description ' + f.id;
      snapshot.set(f.id, { items: f.items.slice(), types: f.items.map((i) => [i.type, i.title, i.required, (i.choices || []).join('|')]), confirmation: f.confirmation, accepting: f.accepting, published: f.published, collectEmail: f.collectEmail, title: f.title, description: f.description });
    }
    const filesBefore = sysOf(gp).rowsOf('Request files').map((r) => ({ ...r }));
    const template = gp.FormApp.create('Branded template');
    template.theme = 'template-theme';
    template.addTextItem().setTitle('Leftover question');
    const calls = recordFormCalls(gp);
    const copiesBefore = gp.fakes.drive.copies.length;

    setSetting(gp, 'form_template_url', template.getEditUrl());
    setSetting(gp, 'ward_name', 'Riverbend 2nd Ward (example)');
    const t = gp.serviceTab_('Categories');
    t.update(t.find('Id', 'moving'), { Name: 'Help with a move' });
    gp.gpBegin_();
    gp.gpMenuSetUp();
    gp.gpBegin_();
    gp.fakes.props.set('SCHEMA_VERSION', 'phase-2.6');
    gp.ensureUpgraded_();
    gp.gpMenuInstallTriggers();
    gp.gpMenuMakeHubFiles();
    gp.makeDraftsFromRequests_();
    gp.apiListForms_({ k: linkFor(gp, 'bishop.example@example.test') });
    gp.fakes.setNow('2027-01-01 02:30'); // a new month: the request sheets rotate
    gp.gpBegin_();
    gp.dailyRequests_();
    gp.gpBegin_();

    // No copy of anything, no new form, the same form ids.
    expect(gp.fakes.drive.copies.length).toBe(copiesBefore);
    expect(sysOf(gp).rowsOf('Request files').map((r) => [r['Category id'], r['Form id'], r['Folder id']])).toEqual(filesBefore.map((r) => [r['Category id'], r['Form id'], r['Folder id']]));
    for (const [id, before] of snapshot) {
      const f = gp.fakes.forms.get(id);
      expect(f.headerImage).toBe('header-' + id + '.png');
      expect(f.theme).toBe('sam-theme');
      expect(f.items).toHaveLength(before.items.length);
      f.items.forEach((it, i) => expect(it).toBe(before.items[i])); // the very same questions, none deleted or re-added
      expect(f.items.map((i) => [i.type, i.title, i.required, (i.choices || []).join('|')])).toEqual(before.types);
      expect([f.confirmation, f.accepting, f.published, f.collectEmail]).toEqual([before.confirmation, before.accepting, before.published, before.collectEmail]);
      expect([f.title, f.description]).toEqual([before.title, before.description]);
    }
    // Only reading and short links ran on them: no setTitle or setDescription (2.9.1).
    const other = calls.filter(([, name]) => !ALLOWED_ON_EXISTING.has(name));
    expect(other).toEqual([]);
    expect(calls.some(([, n]) => n === 'deleteItem')).toBe(false);
    expect(calls.some(([, n]) => n === 'getPublishedUrl')).toBe(true); // (the recorder saw the forms being read)
  });

  it("a form Set up can't open is reported, never replaced by a new one", () => {
    const gp = afterSetUp();
    const f = fileOf(gp, 'christmas');
    gp.fakes.forms.delete(f['Form id']);
    const before = gp.fakes.forms.size;
    gp.gpMenuSetUp();
    gp.gpBegin_();
    expect(gp.fakes.forms.size).toBe(before);
    expect(fileOf(gp, 'christmas')['Form id']).toBe(f['Form id']);
    // 2.9.1: Set up no longer opens a form to change it; its list of form links says it.
    expect(gp.fakes.alerts.at(-1)).toContain('Christmas help: could not open its form');
  });
});
