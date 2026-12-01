// 2.11 (decision 38): Copy for Discord / Copy for email, built server-side by the shareText action.
// Invented fixtures only.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, setSetting } from './harness.mjs';

const linkFor = (gp, email) => gp.issueToken_('leader', email, '2027-01-01 00:00');
const EDITOR = 'sister.example@example.test';
const OTHER = 'sister.helper@example.test'; // Primary org editor: can't edit a Relief Society post
const DATES = ['2026-12-09', '2026-12-11', '2026-12-16', '2026-12-18', '2026-12-23', '2027-01-03'];

function setup(post = {}, dates = DATES) {
  const gp = loadPortal({ seed: true });
  setSetting(gp, 'hub_url', 'https://hub.example.org/');
  seedPost(
    gp,
    { 'Public id': 'pub123', Title: 'Meals for a new mom', 'Public note': 'Thank you for helping a family in our ward.', ...post },
    dates.map((d) => ({ Date: d }))
  );
  return gp;
}

const DISCORD = [
  '**Meals for a new mom**',
  'Thank you for helping a family in our ward.',
  'When: 6 dates, Dec 9 – Jan 3',
  'Tap the link to see open spots.',
  'https://hub.example.org/post.html#p=pub123',
].join('\n');
const EMAIL = [
  'Meals for a new mom',
  '',
  'Thank you for helping a family in our ward.',
  '',
  'When: 6 dates, Dec 9 – Jan 3',
  'Open the link to see open spots.',
  'https://hub.example.org/post.html#p=pub123',
].join('\n');

describe('datesLine_', () => {
  const gp = loadPortal({ seed: true });
  it('one date, a run of days, a run across months, scattered dates, none', () => {
    expect(gp.datesLine_(['2026-12-09'])).toBe('Wed, Dec 9');
    expect(gp.datesLine_(['2026-12-09', '2026-12-09'])).toBe('Wed, Dec 9');
    expect(gp.datesLine_(['2026-12-12', '2026-12-10', '2026-12-09', '2026-12-11'])).toBe('Dec 9–12');
    expect(gp.datesLine_(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])).toBe('Dec 30 – Jan 2');
    expect(gp.datesLine_(DATES.slice().reverse())).toBe('6 dates, Dec 9 – Jan 3');
    expect(gp.datesLine_(['2026-12-09', '2026-12-18'])).toBe('2 dates, Dec 9 – Dec 18');
    expect(gp.datesLine_([])).toBe('');
    expect(gp.datesLine_(['', 'nope'])).toBe('');
  });
});

describe('discordEscape_', () => {
  const gp = loadPortal({ seed: true });
  it('escapes markdown and breaks @everyone / @here', () => {
    const out = gp.discordEscape_('*Snacks* for @everyone and @here_ ~x~ |y| > `z` \\');
    expect(out).toContain('\\*Snacks\\*');
    expect(out).not.toMatch(/@everyone|@here/);
    expect(out).toContain('@​everyone');
    expect(out).toContain('\\~x\\~');
    expect(out).toContain('\\|y\\|');
    expect(out).toContain('\\>');
    expect(out).toContain('\\`z\\`');
    expect(out).toContain('\\\\');
  });

  it('leaves http(s) links as they are (Discord links them before it reads escapes)', () => {
    const link = 'https://docs.example.test/forms/d/e/1FAIpQL_ab_c/viewform?usp=pp_url#top';
    const out = gp.discordEscape_('Sign up *here*: ' + link + ' or <http://example.test/a_b>');
    expect(out).toContain(link);
    expect(out).toContain('http://example.test/a_b');
    expect(out).toContain('\\*here\\*');
    expect(out.startsWith('Sign up')).toBe(true);
  });

  it('a link never carries a live @everyone or @here', () => {
    for (const input of ['https://x.example/@everyone', 'http://@here', 'xhttp://@everyone hi']) {
      const out = gp.discordEscape_(input);
      expect(out, input).not.toMatch(/@(everyone|here)/i);
    }
    expect(gp.discordEscape_('https://x.example/@everyone')).toBe('https://x.example/%40everyone');
    expect(gp.discordEscape_('http://@here')).toBe('http://%40here');
    // "xhttp://" is not a link (no word boundary): escaped as text, the mention broken.
    expect(gp.discordEscape_('xhttp://@everyone hi')).toBe('xhttp://@​everyone hi');
  });
});

describe('shareText', () => {
  it('gives the fixed Discord and email texts for an editor', () => {
    const gp = setup();
    const r = gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'p1' });
    expect(r.ok).toBe(true);
    expect(r.discord).toBe(DISCORD);
    expect(r.email).toBe(EMAIL);
  });

  it('only dates from today on; none left leaves out the When line', () => {
    const gp = setup({}, ['2026-11-20', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']);
    const r = gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'p1' });
    expect(r.discord).toContain('When: Dec 1–3');
    expect(r.email).toContain('When: Dec 1–3');
    const gp2 = setup({}, ['2026-11-20', '2026-11-30']);
    const r2 = gp2.dispatch_('shareText', { k: linkFor(gp2, EDITOR), postId: 'p1' });
    expect(r2.discord).not.toContain('When:');
    expect(r2.email).not.toContain('When:');
    expect(r2.discord.split('\n')).toHaveLength(4);
  });

  it('a link in the Public note survives in the Discord text', () => {
    const link = 'https://docs.example.test/forms/d/e/1FAIpQL_ab_c/viewform#top';
    const gp = setup({ 'Public note': 'Questions? ' + link });
    const r = gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'p1' });
    expect(r.discord).toContain(link);
  });

  it('a blank Public note uses the category Name; no slots leaves out the When line', () => {
    const gp = setup({ 'Public note': '' }, []);
    const r = gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'p1' });
    expect(r.discord).toBe(['**Meals for a new mom**', 'Meals', 'Tap the link to see open spots.', 'https://hub.example.org/post.html#p=pub123'].join('\n'));
    expect(r.email).toBe(['Meals for a new mom', '', 'Meals', '', 'Open the link to see open spots.', 'https://hub.example.org/post.html#p=pub123'].join('\n'));
  });

  it('never holds private fields, meal fields, family emails or a spots count; email has no markdown', () => {
    const gp = setup({
      'Private details': 'PRIVATE-MARK-1',
      'Family emails': 'family.mark@example.test',
      'Coordinate with': 'COORD-MARK-3',
      Allergies: 'ALLERGY-MARK-4',
      'Food likes': 'LIKES-MARK-5',
      Serves: 'SERVES-MARK-6',
      'Drop-off window': 'WINDOW-MARK-7',
    });
    const r = gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'p1' });
    for (const t of [r.discord, r.email]) {
      expect(t).not.toMatch(/MARK|family\.mark/);
      expect(t).not.toMatch(/\d+ of \d+/);
    }
    expect(r.email).not.toContain('**');
  });

  it('escapes a title with markdown and @everyone in the Discord text only', () => {
    const gp = setup({ Title: '*Snacks* for @everyone' });
    const r = gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'p1' });
    expect(r.discord.split('\n')[0]).toBe('**\\*Snacks\\* for @​everyone**');
    expect(r.discord).not.toMatch(/@everyone/);
    expect(r.email.split('\n')[0]).toBe('*Snacks* for @everyone');
  });

  it('refuses a leader who cannot edit the post, and a dead link', () => {
    const gp = setup();
    expect(gp.dispatch_('shareText', { k: linkFor(gp, OTHER), postId: 'p1' })).toEqual({ ok: false, error: gp.TEXT.notAllowed });
    expect(gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'nope' })).toEqual({ ok: false, error: gp.TEXT.notAllowed });
    expect(gp.dispatch_('shareText', { k: 'f'.repeat(64), postId: 'p1' }).relink).toBe(true);
  });

  it('works for a Draft and a hidden post', () => {
    const gp = setup({ Status: 'Draft', 'Show on Serve': 'No' });
    const r = gp.dispatch_('shareText', { k: linkFor(gp, EDITOR), postId: 'p1' });
    expect(r.ok).toBe(true);
    expect(r.discord).toBe(DISCORD);
  });

  it('is a POST action', () => {
    const gp = loadPortal();
    expect(gp.POST_ACTIONS).toContain('shareText');
  });
});
