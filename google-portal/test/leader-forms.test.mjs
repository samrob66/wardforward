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
