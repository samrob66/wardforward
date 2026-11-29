// 2.7 (decision 29): forms through leaders, no public Request Help page.
// Spec docs/superpowers/specs/2026-11-29-google-portal-leader-forms-design.md;
// plan docs/superpowers/plans/2026-11-29-google-portal-2.7-leader-forms.md.
import { describe, it, expect } from 'vitest';
import { loadPortal } from './harness.mjs';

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
