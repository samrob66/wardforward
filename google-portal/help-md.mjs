// 2.12 (decision 40): turns LEADER-GUIDE.md and SETTINGS-MANUAL.md into the leader page's Help.
//
// A small Markdown converter with no dependencies. Every character of the source is escaped first
// (& < > " ' and the braces, so a {{PLACEHOLDER}} in a guide is never filled in by the script);
// then only the markup listed below is added, so no raw HTML from a guide can reach the page.
//
// Supported (anything else is an escaped paragraph): # (the guide's title line: dropped), ##
// and ### headings (collapsible sections), paragraphs, - / * bullet lists and N. numbered lists
// (an indented line continues its item), pipe tables, **bold**, *italic* and _italic_ (word-
// bounded underscores only), `code` (nothing inside is formatted), [text](https://…) links and
// bare https:// addresses. Only https: targets become links. A --- rule is dropped.
//
// Known limits (none met by the current guides; output stays escaped, with no attributes, either
// way): a | inside a code span in a table cell splits the cell; overlapping emphasis such as
// **a *b** c* nests wrongly; a trailing _ is cut from a bare URL (left as text after the link).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

/** The two guides, in the order Help shows them. */
export const HELP_GUIDES = [
  { file: 'LEADER-GUIDE.md', prefix: 'lg', guide: 'leader', title: 'Leader Guide' },
  { file: 'SETTINGS-MANUAL.md', prefix: 'sm', guide: 'settings', title: 'Settings manual' },
];

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '{': '&#123;', '}': '&#125;' };

function esc(s) {
  return String(s).replace(/[&<>"'{}]/g, (c) => ENTITIES[c]);
}

/** A heading as an id part: lowercase, no accents, every other run of characters a single -. */
export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const LINK_ATTRS = ' target="_blank" rel="noopener noreferrer"';

/** Bold and italic on escaped text (no links or code in it). */
function emphasis(s) {
  return s
    .replace(/\*\*(?=\S)([\s\S]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?=[^\s*])([^*]+?)\*(?![*\w])/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_(?=[^\s_])([^_]+?)_(?!\w)/g, '$1<em>$2</em>');
}

/**
 * One paragraph's (or list item's, or table cell's) text as inline HTML. Code spans are cut out
 * first; in the rest, links become tokens before emphasis so nothing touches an href.
 */
function inline(raw) {
  const tokens = [];
  const keep = (html) => {
    tokens.push(html);
    return '\u0000' + (tokens.length - 1) + '\u0000';
  };
  // Code first (an unmatched backtick stays a backtick), so **bold around `code`** still works.
  let s = String(raw).replace(/\u0000/g, '').replace(/`([^`]*)`/g, (m, code) => keep('<code>' + esc(code) + '</code>'));
  s = s.replace(/\[([^\]]+)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)/g, (m, text, url) => {
    const label = emphasis(esc(text));
    if (!/^https:\/\/[^\s\u0000]+$/i.test(url)) return keep(label);
    return keep('<a href="' + esc(url) + '"' + LINK_ATTRS + '>' + label + '</a>');
  });
  s = s.replace(/https:\/\/[^\s\u0000]+/gi, (m) => {
    const t = /[.,;:!?)*_]+$/.exec(m);
    const url = t ? m.slice(0, m.length - t[0].length) : m;
    if (url.length <= 'https://'.length) return m;
    return keep('<a href="' + esc(url) + '"' + LINK_ATTRS + '>' + esc(url) + '</a>') + (t ? t[0] : '');
  });
  s = emphasis(esc(s));
  // A link's label may hold code: restore until no token is left.
  while (/\u0000\d+\u0000/.test(s)) s = s.replace(/\u0000(\d+)\u0000/g, (m, n) => tokens[Number(n)]);
  return s;
}

/** A heading's text for its button: no markup, just the words. */
function headingText(raw) {
  return esc(String(raw).replace(/\*\*|`/g, '').trim());
}

const TABLE_SEP = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const BULLET = /^[-*] (.*)$/;
const NUMBER = /^\d+\. (.*)$/;

function cells(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

/** The blocks (paragraphs, lists, tables) of one run of lines, as HTML lines. */
function blocks(lines) {
  const out = [];
  let para = null;
  let list = null; // {tag, items: [[line, ...], ...]}
  const flushPara = () => {
    if (para) out.push('<p>' + inline(para.join(' ')) + '</p>');
    para = null;
  };
  const flushList = () => {
    if (list) out.push('<' + list.tag + '>' + list.items.map((it) => '<li>' + inline(it.join(' ')) + '</li>').join('') + '</' + list.tag + '>');
    list = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushList();
      continue;
    }
    if (/^-{3,}$/.test(trimmed) && !list) {
      flushPara();
      continue;
    }
    if (trimmed.startsWith('|') && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1].trim())) {
      flushPara();
      flushList();
      const head = cells(trimmed);
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]));
      i--;
      out.push(
        '<div class="gp-h-table" role="region" aria-label="Table" tabindex="0"><table>' +
          '<thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead>' +
          '<tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody>' +
          '</table></div>'
      );
      continue;
    }
    const indented = /^\s/.test(line);
    const bullet = !indented && BULLET.exec(line);
    const number = !indented && NUMBER.exec(line);
    if (bullet || number) {
      flushPara();
      const tag = bullet ? 'ul' : 'ol';
      if (list && list.tag !== tag) flushList();
      if (!list) list = { tag, items: [] };
      list.items.push([(bullet || number)[1]]);
      continue;
    }
    if (list && indented) {
      list.items[list.items.length - 1].push(trimmed);
      continue;
    }
    flushList();
    (para = para || []).push(trimmed);
  }
  flushPara();
  flushList();
  return out;
}

/**
 * One guide as Help HTML: {html, anchors}. ## and ### headings are collapsible sections (ids
 * <prefix>-<slug>, a repeat gets -2, -3); the guide itself is <section id="<prefix>">.
 */
export function mdToHelpHtml(md, opts) {
  const { prefix, guide, title } = opts;
  const lines = String(md).replace(/\r\n?/g, '\n').split('\n');
  const intro = [];
  const sections = []; // {level, text, lines}
  for (const line of lines) {
    const h = /^(#{1,3}) +(.*?)\s*#*\s*$/.exec(line);
    if (h && h[1].length === 1) continue;
    if (h) {
      sections.push({ level: h[1].length, text: h[2], lines: [] });
      continue;
    }
    (sections.length ? sections[sections.length - 1].lines : intro).push(line);
  }
  const used = new Map();
  const anchors = [];
  const idFor = (text) => {
    const base = prefix + '-' + (slugify(text) || 'section');
    const n = (used.get(base) || 0) + 1;
    used.set(base, n);
    const id = n === 1 ? base : base + '-' + n;
    anchors.push(id);
    return id;
  };
  const out = ['<section class="gp-hg" id="' + esc(prefix) + '" data-guide="' + esc(guide) + '">', '<h2 class="gp-hg-title">' + esc(title) + '</h2>'];
  const introHtml = blocks(intro);
  if (introHtml.length) out.push('<div class="gp-hg-intro">', ...introHtml, '</div>');
  const open = []; // levels of the sections still open
  const close = (downTo) => {
    while (open.length && open[open.length - 1] >= downTo) {
      open.pop();
      out.push('</div>', '</section>');
    }
  };
  for (const s of sections) {
    close(s.level);
    const id = idFor(s.text);
    const h = s.level === 2 ? 'h3' : 'h4';
    out.push(
      '<section class="gp-hs gp-hs' + s.level + '" id="' + id + '">',
      '<' + h + ' class="gp-hs-h"><button type="button" class="gp-hs-btn" aria-expanded="false" aria-controls="' + id + '-body">' + headingText(s.text) + '</button></' + h + '>',
      '<div class="gp-hs-body" id="' + id + '-body" hidden>',
      ...blocks(s.lines)
    );
    open.push(s.level);
  }
  close(0);
  out.push('</section>');
  return { html: out.join('\n'), anchors };
}

/** Both guides as Help HTML, in HELP_GUIDES order. readFile(name) gives a guide's Markdown. */
export function buildHelpHtml(readFile) {
  const read = readFile || ((name) => readFileSync(join(HERE, name), 'utf8'));
  return HELP_GUIDES.map((g) => mdToHelpHtml(read(g.file), g).html).join('\n');
}
