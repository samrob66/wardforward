// 2.13 (decision 42): Copy for email puts a formatted email (text/html) and the plain text
// (text/plain) on the clipboard through a ClipboardItem made inside the click; falls back to the
// plain text, then to a preview box built as DOM nodes. Invented data only.
import { describe, it, expect } from 'vitest';
import { openLeader, storage, OLD, BOOT, RELINK, postOf, later, settle } from './leader-dom.mjs';

const URL_ = 'https://hub.example.test/post.html#p=pub1';
const PARTS = {
  title: 'Meals for Mom and Dad Sample',
  picture: 'https://pic.example.test/moon.jpg',
  alt: 'Meals for New Moms',
  greeting: 'Mom and Dad Sample just welcomed their sweet baby!',
  when: '3 dates between Dec 7 and Dec 11',
  url: URL_,
  signoff: ['Questions? Just click "reply." Thank you!', '', 'The service committee'],
};
const EMAIL = [
  PARTS.title,
  '',
  PARTS.greeting,
  '',
  'When: ' + PARTS.when,
  'Sign up: Tap the link to see available spots: ' + URL_,
  '',
  ...PARTS.signoff,
].join('\n');

/**
 * The leader page with a fake rich clipboard. write: 'ok' | 'refuse' | 'none' (no write / no
 * ClipboardItem); writeText: 'ok' | 'refuse'. answer: the shareText answer (or a function).
 */
async function emailPage({ answer = { ok: true, discord: 'D', email: EMAIL, parts: PARTS }, write = 'ok', writeText = 'ok' } = {}) {
  const page = await openLeader(
    {
      boot: BOOT({ posts: [postOf()] }),
      shareText: answer,
      setProgress: (d) => ({ ok: true, progress: [{ key: d.key, label: 'x', done: true, by: 'Bishop Example', at: '2026-12-01 10:00' }] }),
      listPosts: { ok: true, posts: [postOf()] },
    },
    { hash: '#k=' + OLD, store: storage(), focus: true }
  );
  // The page's selection: what selectAllChildren was given.
  const selection = [];
  page.ctx.window.getSelection = () => ({ selectAllChildren: (n) => selection.push(n) });
  page.selection = selection;
  const items = [];
  const written = [];
  const plain = [];
  const clipboard = {
    writeText: (t) => {
      if (writeText === 'refuse') return Promise.reject(new Error('NotAllowedError'));
      plain.push(t);
      return Promise.resolve();
    },
  };
  if (write !== 'none') {
    clipboard.write = async (list) => {
      const item = list[0];
      const html = await (await item.items['text/html']).text();
      const text = await (await item.items['text/plain']).text();
      if (write === 'refuse') throw new Error('NotAllowedError');
      written.push({ html, text, types: item.types });
    };
    page.ctx.ClipboardItem = class {
      constructor(map) {
        this.items = map;
        this.types = Object.keys(map);
        items.push(this);
      }
    };
  }
  page.ctx.Blob = Blob;
  page.ctx.navigator = { clipboard };
  Object.assign(page, { items, written, plain });
  return page;
}
const openCard = (page) => page.click(page.all().find((n) => n.className === 'gp-pcard'));
const copyEmail = async (page) => {
  await openCard(page);
  await page.menu('Copy for email');
  await settle();
  await settle();
};
const preview = (page) => page.all().find((n) => n.className === 'gp-email-preview');
const under = (node) => [node, ...node.all()];

describe('Copy for email, formatted (2.13)', () => {
  it('ClipboardItem path: html and plain text on the clipboard, then Did you post it?', async () => {
    const page = await emailPage();
    await copyEmail(page);
    expect(page.written).toHaveLength(1);
    const { html, text, types } = page.written[0];
    expect(types).toEqual(['text/html', 'text/plain']);
    expect(text).toBe(EMAIL);
    expect(html.startsWith('<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#222222">')).toBe(true);
    expect(html).toContain('<strong style="font-size:20px">Meals for Mom and Dad Sample</strong>');
    expect(html).toContain('<img src="https://pic.example.test/moon.jpg" alt="Meals for New Moms" width="600"');
    expect(html).toContain('<strong>When:</strong> 3 dates between Dec 7 and Dec 11<br>');
    expect(html).toContain('<strong>Sign up:</strong> Tap the link to see available spots: <a href="' + URL_ + '">' + URL_ + '</a>');
    expect(html).toContain('<p style="margin:0">Questions? Just click &quot;reply.&quot; Thank you!<br><br>The service committee</p>');
    expect(html).not.toMatch(/class=|id=|<script/);
    expect(page.plain).toEqual([]);
    expect(page.text()).toContain('Copied.');
    expect(page.text()).toContain('Did you post it?');
    await page.click(page.button('Yes'));
    expect(page.calls.find((c) => c[0] === 'setProgress')[1]).toMatchObject({ key: 'ward_email', done: true });
  });

  it('escapes every part', async () => {
    const parts = { ...PARTS, title: '<script>alert(1)</script> & Co', greeting: 'a < b & "c"\nline two', signoff: ['<b>Sam</b>'], alt: '"x" <y>' };
    const page = await emailPage({ answer: { ok: true, discord: 'D', email: 'E', parts } });
    await copyEmail(page);
    const { html } = page.written[0];
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; Co');
    expect(html).toContain('a &lt; b &amp; &quot;c&quot;<br>line two');
    expect(html).toContain('&lt;b&gt;Sam&lt;/b&gt;');
    expect(html).toContain('alt="&quot;x&quot; &lt;y&gt;"');
    expect(html).not.toMatch(/<script|<b>|<y>/);
  });

  it('no picture: no img; an http picture or a non-http link is not made live', async () => {
    for (const picture of ['', 'http://pic.example.test/moon.jpg', 'javascript:alert(1)']) {
      const page = await emailPage({ answer: { ok: true, discord: 'D', email: 'E', parts: { ...PARTS, picture } } });
      await copyEmail(page);
      expect(page.written[0].html, picture).not.toContain('<img');
    }
    const page = await emailPage({ answer: { ok: true, discord: 'D', email: 'E', parts: { ...PARTS, url: 'javascript:alert(1)', when: '', signoff: [] } } });
    await copyEmail(page);
    const { html } = page.written[0];
    expect(html).not.toContain('<a ');
    expect(html).toContain('Tap the link to see available spots: javascript:alert(1)</p>');
    expect(html).not.toContain('When:');
    expect(html).not.toContain('<p style="margin:0">');
  });

  it('the ClipboardItem is created inside the click, before shareText answers', async () => {
    const held = later();
    const page = await emailPage({ answer: () => held });
    await openCard(page);
    await page.menu('Copy for email');
    expect(page.calls.some((c) => c[0] === 'shareText')).toBe(true);
    expect(page.items).toHaveLength(1);
    expect(page.written).toHaveLength(0);
    held.resolve({ ok: true, discord: 'D', email: EMAIL, parts: PARTS });
    await settle();
    await settle();
    expect(page.written).toHaveLength(1);
    expect(page.text()).toContain('Did you post it?');
  });

  it('the busy state lasts until the copy is done', async () => {
    const page = await emailPage();
    const gate = later();
    const write = page.ctx.navigator.clipboard.write;
    page.ctx.navigator.clipboard.write = async (list) => {
      await gate;
      return write(list);
    };
    await openCard(page);
    const more = page.all().find((n) => n.attrs['aria-label'] === 'More actions');
    await page.menu('Copy for email');
    expect(more.disabled).toBe(true);
    expect(page.text()).not.toContain('Did you post it?');
    gate.resolve();
    await settle();
    await settle();
    expect(more.disabled).toBe(false);
    expect(page.text()).toContain('Did you post it?');
  });

  it('write refused: the plain text by copyText, Copied.', async () => {
    const page = await emailPage({ write: 'refuse' });
    await copyEmail(page);
    expect(page.written).toEqual([]);
    expect(page.plain).toEqual([EMAIL]);
    expect(page.text()).toContain('Copied.');
    expect(preview(page)).toBeUndefined();
  });

  it('no ClipboardItem at all: the plain text by copyText', async () => {
    const page = await emailPage({ write: 'none' });
    await copyEmail(page);
    expect(page.plain).toEqual([EMAIL]);
    expect(page.text()).toContain('Copied.');
  });

  it('both refused: the preview box (DOM nodes) and the plain text; Yes ticks ward_email', async () => {
    const parts = { ...PARTS, title: '<script>alert(1)</script>' };
    const page = await emailPage({ answer: { ok: true, discord: 'D', email: EMAIL, parts }, write: 'refuse', writeText: 'refuse' });
    await copyEmail(page);
    expect(page.text()).toContain('Your browser did not let the page copy it. Select it and copy:');
    expect(page.text()).toContain('Or the plain text:');
    expect(page.text()).not.toContain('Copied.');
    const box = preview(page);
    expect(box.attrs.role).toBe('group');
    expect(box.attrs['aria-label']).toBe('Email preview');
    const nodes = under(box);
    expect(nodes.some((n) => n.tagName === 'script')).toBe(false);
    const strong = nodes.find((n) => n.tagName === 'strong');
    expect(strong.textContent).toBe('<script>alert(1)</script>');
    const img = nodes.find((n) => n.tagName === 'img');
    expect(img.attrs.src).toBe(PARTS.picture);
    expect(img.attrs.alt).toBe(PARTS.alt);
    const a = nodes.find((n) => n.tagName === 'a');
    expect(a.attrs.href).toBe(URL_);
    expect(a.attrs.target).toBe('_blank');
    expect(a.attrs.rel).toBe('noopener noreferrer');
    expect(a.textContent).toBe(URL_);
    expect(box.textContent).toContain('When: 3 dates between Dec 7 and Dec 11');
    expect(box.textContent).toContain('Sign up: Tap the link to see available spots: ' + URL_);
    expect(box.textContent).toContain('The service committee');
    expect(nodes.filter((n) => n.tagName === 'br').length).toBeGreaterThanOrEqual(3);
    const ta = page.all().find((n) => n.tagName === 'textarea');
    expect(ta.value).toBe(EMAIL);
    expect(ta.attrs.readonly).toBe('');
    await page.click(page.button('Yes'));
    expect(page.calls.find((c) => c[0] === 'setProgress')[1]).toMatchObject({ key: 'ward_email', done: true });
  });

  it('preview shown: its contents are selected, not the plain-text box', async () => {
    const page = await emailPage({ write: 'refuse', writeText: 'refuse' });
    await copyEmail(page);
    const ta = page.all().find((n) => n.tagName === 'textarea');
    expect(page.selection).toEqual([preview(page)]);
    expect(ta.selected).toBeUndefined();
    expect(page.ctx.document.activeElement).not.toBe(ta);
  });

  it('no preview (older answer) and Discord: the box text is focused and selected as in 2.11', async () => {
    const old = await emailPage({ answer: { ok: true, discord: 'D', email: 'Meals\n\nE-TEXT' }, write: 'refuse', writeText: 'refuse' });
    await copyEmail(old);
    const ta = old.all().find((n) => n.tagName === 'textarea');
    expect(ta.selected).toBe(true);
    expect(old.ctx.document.activeElement).toBe(ta);
    expect(old.selection).toEqual([]);
    const dis = await emailPage({ answer: { ok: true, discord: '**Meals**\nD-TEXT', email: EMAIL, parts: PARTS }, write: 'refuse', writeText: 'refuse' });
    await openCard(dis);
    await dis.menu('Copy for Discord');
    await settle();
    const dta = dis.all().find((n) => n.tagName === 'textarea');
    expect(dta.value).toBe('**Meals**\nD-TEXT');
    expect(dta.selected).toBe(true);
    expect(dis.ctx.document.activeElement).toBe(dta);
    expect(dis.selection).toEqual([]);
  });

  it('the preview shows no img for an http picture', async () => {
    const page = await emailPage({ answer: { ok: true, discord: 'D', email: EMAIL, parts: { ...PARTS, picture: 'http://pic.example.test/moon.jpg' } }, write: 'refuse', writeText: 'refuse' });
    await copyEmail(page);
    expect(under(preview(page)).some((n) => n.tagName === 'img')).toBe(false);
  });

  it('shareText refused after the ClipboardItem: error shown, nothing copied', async () => {
    for (const answer of [{ ok: false, error: 'Not allowed.' }, RELINK]) {
      const page = await emailPage({ answer });
      await openCard(page);
      const more = page.all().find((n) => n.attrs['aria-label'] === 'More actions');
      await page.menu('Copy for email');
      await settle();
      await settle();
      expect(page.items).toHaveLength(1);
      expect(page.written).toEqual([]);
      expect(page.plain).toEqual([]);
      expect(page.text()).not.toContain('Did you post it?');
      if (answer === RELINK) expect(page.text()).toContain('no longer works');
      else expect(page.text()).toContain('Not allowed.');
      expect(more.disabled).toBe(false);
      expect(more.attrs['aria-busy']).not.toBe('true');
    }
  });

  it('an older answer without parts: copies the email text as 2.11 did', async () => {
    const page = await emailPage({ answer: { ok: true, discord: 'D', email: 'Meals\n\nE-TEXT' } });
    await copyEmail(page);
    expect(page.written).toEqual([]);
    expect(page.plain).toEqual(['Meals\n\nE-TEXT']);
    expect(page.text()).toContain('Copied.');
  });

  it('an older answer, clipboard refused: the 2.11 box, no preview', async () => {
    const page = await emailPage({ answer: { ok: true, discord: 'D', email: 'Meals\n\nE-TEXT' }, write: 'refuse', writeText: 'refuse' });
    await copyEmail(page);
    expect(preview(page)).toBeUndefined();
    expect(page.all().find((n) => n.tagName === 'textarea').value).toBe('Meals\n\nE-TEXT');
  });

  it('Copy for Discord never uses the rich clipboard', async () => {
    const page = await emailPage({ answer: { ok: true, discord: '**Meals**\nD-TEXT', email: EMAIL, parts: PARTS } });
    await openCard(page);
    await page.menu('Copy for Discord');
    await settle();
    expect(page.items).toEqual([]);
    expect(page.plain).toEqual(['**Meals**\nD-TEXT']);
    expect(preview(page)).toBeUndefined();
  });
});
