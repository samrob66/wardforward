// 2.12 (decision 40): npm run gp:build puts both guides into the leader page as Help, so Help can
// never drift from LEADER-GUIDE.md / SETTINGS-MANUAL.md (gp:build:check fails when it is stale).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPage, buildCode, GP_DIR } from '../build.mjs';
import { buildHelpHtml } from '../help-md.mjs';

const ALLOWED = new Set('section div h2 h3 h4 p ul ol li table thead tbody tr th td strong em code a button'.split(' '));
const HELP_ANCHOR_IDS = [
  'lg-getting-in',
  'lg-show-on-service-opportunities-page',
  'lg-copy-for-discord-and-copy-for-email',
  'lg-who-gets-the-approval-emails',
  'lg-pre-approving-members',
  'lg-request-forms-the-forms-tab',
  'lg-progress',
  // 2.12.1: signed-out Help keeps these two with Getting in (HELP_SIGNED_OUT in leader.html).
  'lg-wrong-account',
  'lg-signed-out-on-this-device',
];
const lf = (s) => s.replace(/\r\n/g, '\n');

/** The Help part of the built leader page: what is inside <div id="gp-help-src" hidden>…</div>. */
function helpPart(page) {
  const open = '<div id="gp-help-src" hidden>';
  const start = page.indexOf(open);
  expect(start).toBeGreaterThan(0);
  let depth = 1;
  const re = /<(\/?)div\b[^>]*>/g;
  re.lastIndex = start + open.length;
  let m;
  while ((m = re.exec(page))) {
    depth += m[1] ? -1 : 1;
    if (!depth) return page.slice(start + open.length, m.index);
  }
  throw new Error('gp-help-src is not closed');
}

describe('Help in the built leader page', () => {
  it('holds both guides where the marker was', () => {
    const page = buildPage('leader');
    expect(page).toContain('id="gp-help-src"');
    expect(page).toContain('id="lg"');
    expect(page).toContain('id="sm"');
    expect(page).not.toContain('<!-- GP:HELP -->');
    expect(helpPart(page)).toBe(buildHelpHtml());
  });

  it('every context-link anchor is a section', () => {
    const page = buildPage('leader');
    for (const id of HELP_ANCHOR_IDS) expect(page, id).toContain(`<section class="gp-hs gp-hs3" id="${id}">`);
  });

  it('only safe tags, the placeholders as text, no script', () => {
    const help = helpPart(buildPage('leader'));
    for (const m of help.matchAll(/<\/?([a-z0-9]+)/gi)) expect(ALLOWED.has(m[1].toLowerCase()), m[1]).toBe(true);
    expect(help).toContain('&lt;hub_url&gt;');
    expect(help).toContain('&lt;your address&gt;');
    expect(help).not.toMatch(/<script/i);
    expect(help).not.toContain('{{');
  });

  it('the committed dist carries Help', () => {
    const code = lf(readFileSync(join(GP_DIR, 'dist', 'Code.gs'), 'utf8'));
    expect(code).toBe(buildCode());
    expect(code).toContain('lg-getting-in');
  });

  it('a change to a guide changes the build', () => {
    const original = (name) => readFileSync(join(GP_DIR, name), 'utf8');
    const changed = buildHelpHtml((name) => original(name) + '\n\n## Zzz new section\n');
    expect(changed).not.toBe(buildHelpHtml());
    expect(changed).toContain('lg-zzz-new-section');
  });

  it('a $ in a guide stays literal in the page', () => {
    expect(buildHelpHtml(() => '## A\n\nCosts $& and $1')).toContain('Costs $&amp; and $1');
  });

  it('the other pages carry no Help', () => {
    for (const name of ['serve', 'post', 'me', 'confirm']) expect(buildPage(name), name).not.toContain('gp-help');
  });
});
