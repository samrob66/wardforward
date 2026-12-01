// 2.12 (decision 40): the Markdown-to-Help converter. Every character of the guide is escaped
// first; only the markup the converter knows is added, so no raw HTML reaches the leader page.
import { describe, it, expect } from 'vitest';
import { slugify, mdToHelpHtml, buildHelpHtml, HELP_GUIDES } from '../help-md.mjs';

const o = { prefix: 'lg', guide: 'leader', title: 'Leader Guide' };
const html = (md) => mdToHelpHtml(md, o).html;
const ALLOWED = new Set('section div h2 h3 h4 p ul ol li table thead tbody tr th td strong em code a button'.split(' '));
const tagsOf = (h) => [...h.matchAll(/<\/?([a-z0-9]+)/gi)].map((m) => m[1].toLowerCase());

describe('slugify', () => {
  it('lowercases, strips accents and joins words with -', () => {
    expect(slugify('1. Settings tab')).toBe('1-settings-tab');
    expect(slugify('Café — Ünïcode!')).toBe('cafe-unicode');
    expect(slugify('  --Copy for Discord and Copy for email--  ')).toBe('copy-for-discord-and-copy-for-email');
  });
});

describe('mdToHelpHtml: escaping', () => {
  it('shows angle-bracket placeholders and pasted HTML as text', () => {
    const h = html('# T\n\nA *Signed in as <your address>* and <script>alert(1)</script> <img src=x onerror=y>');
    expect(h).toContain('&lt;your address&gt;');
    expect(h).toContain('&lt;script&gt;');
    expect(h).toContain('&lt;img');
    expect(/<(script|img|iframe|style)/i.test(h)).toBe(false);
    expect(h).toContain('<em>Signed in as &lt;your address&gt;</em>');
  });

  it('escapes quotes and ampersands, and braces so no {{PLACEHOLDER}} survives', () => {
    const h = html('## S\n\nTom & "Ann" \'x\' {{WARD_NAME}}');
    expect(h).toContain('Tom &amp; &quot;Ann&quot; &#39;x&#39;');
    expect(h).not.toContain('{{');
    expect(h).toContain('&#123;&#123;WARD_NAME&#125;&#125;');
  });

  it('drops the # title line (the guide title is used instead)', () => {
    const h = html('# Service Portal: a page for leaders\n\nIntro text.');
    expect(h).not.toContain('Service Portal: a page for leaders');
    expect(h).toContain('<h2 class="gp-hg-title">Leader Guide</h2>');
    expect(h).toContain('<div class="gp-hg-intro">');
    expect(h).toContain('<p>Intro text.</p>');
  });
});

describe('mdToHelpHtml: links', () => {
  it('only https targets become links', () => {
    const js = html('[x](javascript:alert(1))');
    expect(js).not.toContain('href');
    expect(js).not.toContain('<a');
    expect(js).toContain('x');
    expect(html('[x](http://a.b)')).not.toContain('<a');
    expect(html('[Docs](https://a.b/c)')).toContain('<a href="https://a.b/c" target="_blank" rel="noopener noreferrer">Docs</a>');
  });

  it('autolinks a bare https URL and leaves trailing punctuation outside', () => {
    const h = html('see https://a.b/x.');
    expect(h).toContain('<a href="https://a.b/x" target="_blank" rel="noopener noreferrer">https://a.b/x</a>.');
  });

  it('a quote in a URL cannot break the attribute', () => {
    const h = html('see https://a.b/"onmouseover=x and [y](https://a.b/"z)');
    expect(h).not.toMatch(/href="[^"]*"[^ >]/);
    expect(h).not.toMatch(/\sonmouseover=/);
    expect(h).toContain('&quot;');
  });

  it('does not autolink http or a URL inside code', () => {
    expect(html('see http://a.b/x')).not.toContain('<a');
    expect(html('see `https://a.b/x`')).toBe(html('see `https://a.b/x`'));
    expect(html('see `https://a.b/x`')).toContain('<code>https://a.b/x</code>');
    expect(html('see `https://a.b/x`')).not.toContain('<a');
  });
});

describe('mdToHelpHtml: inline', () => {
  it('bold, italic, code', () => {
    expect(html('leader_banner_url')).not.toContain('<em>');
    expect(html('leader_banner_url')).toContain('leader_banner_url');
    expect(html('**Copy**')).toContain('<strong>Copy</strong>');
    expect(html('`a*b*c`')).toContain('<code>a*b*c</code>');
    expect(html('an _italic_ word')).toContain('<em>italic</em>');
    expect(html('**Leader\nsign-in** link')).toContain('<strong>Leader sign-in</strong> link');
  });
});

describe('mdToHelpHtml: blocks', () => {
  it('bullet and numbered lists, with indented continuation lines', () => {
    const ul = html('- a\n- b\n* c');
    expect(ul.match(/<ul>/g)).toHaveLength(1);
    expect(ul.match(/<li>/g)).toHaveLength(3);
    const ol = html('1. a\n2. b');
    expect(ol).toContain('<ol>');
    expect(ol).toContain('<li>a</li>');
    const cont = html('- first line\n  goes on\n- second');
    expect(cont).toContain('<li>first line goes on</li>');
    expect(cont).toContain('<li>second</li>');
  });

  it('a paragraph followed directly by a list, and a list followed by a paragraph', () => {
    const h = html('Then:\n- one\n- two\nAfter the list.');
    expect(h).toContain('<p>Then:</p>');
    expect(h).toContain('<ul><li>one</li><li>two</li></ul>');
    expect(h).toContain('<p>After the list.</p>');
  });

  it('pipe tables in a scrolling box', () => {
    const h = html('| A | B |\n|---|---|\n| 1 | 2 |');
    expect(h).toContain('<div class="gp-h-table" role="region" aria-label="Table" tabindex="0"><table>');
    expect(h).toContain('<th>A</th>');
    expect(h).toContain('<td>2</td>');
  });

  it('a --- rule is dropped', () => {
    expect(html('a\n\n---\n\nb')).not.toContain('---');
  });
});

describe('mdToHelpHtml: sections', () => {
  it('ids, repeated ids, collapsed bodies and buttons that control them', () => {
    const r = mdToHelpHtml('## One\n### Two\n## One', o);
    expect(r.anchors).toEqual(['lg-one', 'lg-two', 'lg-one-2']);
    const buttons = [...r.html.matchAll(/<button type="button" class="gp-hs-btn" aria-expanded="false" aria-controls="([^"]+)">/g)];
    expect(buttons).toHaveLength(3);
    for (const b of buttons) expect(r.html).toContain(`<div class="gp-hs-body" id="${b[1]}" hidden>`);
    expect(r.html).toContain('<section class="gp-hg" id="lg" data-guide="leader">');
    expect(r.html).toContain('<section class="gp-hs gp-hs2" id="lg-one">');
    expect(r.html).toContain('<section class="gp-hs gp-hs3" id="lg-two">');
    expect(r.html).toContain('<h3 class="gp-hs-h"><button');
    expect(r.html).toContain('<h4 class="gp-hs-h"><button');
  });

  it('tags open and close in balance', () => {
    const h = html('## A\nText\n### B\n- x\n## C\n| a |\n|---|\n| b |');
    for (const t of ['section', 'div', 'h3', 'h4', 'p', 'ul', 'li', 'table', 'tr', 'button']) {
      const open = (h.match(new RegExp(`<${t}[ >]`, 'g')) || []).length;
      const close = (h.match(new RegExp(`</${t}>`, 'g')) || []).length;
      expect([t, open]).toEqual([t, close]);
    }
  });

  it('only whitelisted tags appear', () => {
    const sample = [
      '# Title',
      'Intro with <b>bold</b> and <a href="javascript:x">a</a>',
      '## Group',
      '### Item <iframe>',
      '**b** *i* `c` [l](https://a.b) https://c.d/e',
      '- one',
      '1. two',
      '| h |',
      '|---|',
      '| <style>x</style> |',
    ].join('\n');
    for (const t of tagsOf(html(sample))) expect(ALLOWED.has(t), t).toBe(true);
  });

  it('is deterministic', () => {
    expect(buildHelpHtml()).toBe(buildHelpHtml());
  });
});

describe('buildHelpHtml', () => {
  it('both guides in order, from HELP_GUIDES', () => {
    expect(HELP_GUIDES.map((g) => g.prefix)).toEqual(['lg', 'sm']);
    const h = buildHelpHtml((name) => (name === 'LEADER-GUIDE.md' ? '# x\n\n## Alpha' : '# y\n\n## Beta'));
    expect(h.indexOf('id="lg"')).toBeLessThan(h.indexOf('id="sm"'));
    expect(h).toContain('id="lg-alpha"');
    expect(h).toContain('id="sm-beta"');
    expect(h).toContain('<h2 class="gp-hg-title">Settings manual</h2>');
    for (const t of tagsOf(buildHelpHtml())) expect(ALLOWED.has(t), t).toBe(true);
  });
});
