// 2.11 (decision 38): Copy for Discord / Copy for email on the leader page, "Did you post it?",
// and the line by Show on Serve that says where the post goes on Discord (§4c). Invented data only.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, setSetting } from './harness.mjs';
import { openLeader, storage, OLD, BOOT, WHOAMI, postOf } from './leader-dom.mjs';

const HOOK = 'https://discord.com/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123';
const linkFor = (gp, email) => gp.issueToken_('leader', email, '2027-01-01 00:00');
const WILL = 'Turning this on also posts this opportunity to the Discord channel #rs-test within 10 minutes.';
const WILL_NONAME = "Turning this on also posts this opportunity to this category's Discord channel within 10 minutes.";
const POSTED = 'Posted to Discord (#rs-test); the message updates as spots fill.';
const POSTED_NONAME = 'Posted to Discord; the message updates as spots fill.';

describe('listPosts carries where a post goes on Discord, never the address', () => {
  function portal() {
    const gp = loadPortal({ seed: true });
    gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
    setSetting(gp, 'discord', 'on');
    const ct = gp.serviceTab_('Categories');
    ct.update(ct.find('Id', 'meals'), { Discord: true });
    gp.setDiscordHook_('meals', HOOK, '#rs-test');
    seedPost(gp, {}, [{ Date: '2026-12-09' }]);
    seedPost(gp, { 'Post id': 'p2', 'Public id': 'pub2', 'Discord message': JSON.stringify({ cat: 'meals', id: 'm1', fp: 'abc', state: 'live' }) }, [{ Date: '2026-12-09' }]);
    seedPost(gp, { 'Post id': 'p3', 'Public id': 'pub3', Category: 'activity' }, [{ Date: '2026-12-09' }]);
    return gp;
  }

  it('will (ready, not posted), posted (an id), nothing otherwise', () => {
    const gp = portal();
    const res = JSON.parse(JSON.stringify(gp.dispatch_('listPosts', { k: linkFor(gp, 'sister.example@example.test') })));
    const by = Object.fromEntries(res.posts.map((p) => [p.postId, p]));
    expect(by.p1.discord).toEqual({ will: true, posted: false, channel: '#rs-test' });
    expect(by.p2.discord).toEqual({ will: false, posted: true, channel: '#rs-test' });
    expect(by.p3.discord).toBeUndefined();
    const all = JSON.stringify(res);
    expect(all).not.toContain('discord.com');
    expect(all).not.toContain('TESTtoken');
  });

  it('boot and whoami: a ready category carries its channel name only', () => {
    const gp = portal();
    const res = JSON.parse(JSON.stringify(gp.dispatch_('boot', { k: linkFor(gp, 'bishop.example@example.test') })));
    expect(res.categories.find((c) => c.id === 'meals').discord).toEqual({ channel: '#rs-test' });
    expect(res.categories.find((c) => c.id === 'activity').discord).toBeUndefined();
    expect(JSON.stringify(res)).not.toMatch(/discord\.com|TESTtoken/);
  });

  it('a switch turned off: nothing will post', () => {
    const gp = portal();
    setSetting(gp, 'discord', 'off');
    const res = JSON.parse(JSON.stringify(gp.dispatch_('listPosts', { k: linkFor(gp, 'sister.example@example.test') })));
    expect(res.posts.find((p) => p.postId === 'p1').discord).toBeUndefined();
    expect(res.posts.find((p) => p.postId === 'p2').discord.posted).toBe(true);
  });

  it('D5: posted only while live; any other state (posting, skipped, gone, ended, cancelled, withdrawn) is neither, but marked as set', () => {
    for (const state of ['posting', 'skipped', 'gone', 'ended', 'cancelled', 'withdrawn']) {
      const gp = portal();
      const pt = gp.serviceTab_('Posts');
      pt.update(pt.find('Post id', 'p2'), { 'Discord message': JSON.stringify({ cat: 'meals', id: state === 'skipped' ? '' : 'm1', fp: 'x', state }) });
      gp.gpBegin_();
      const res = JSON.parse(JSON.stringify(gp.dispatch_('listPosts', { k: linkFor(gp, 'sister.example@example.test') })));
      expect(res.posts.find((p) => p.postId === 'p2').discord, state).toEqual({ will: false, posted: false, channel: '#rs-test' });
    }
  });

  it('D6: an Archived category will not post', () => {
    const gp = portal();
    const ct = gp.serviceTab_('Categories');
    ct.update(ct.find('Id', 'meals'), { Archived: true });
    gp.gpBegin_();
    const res = JSON.parse(JSON.stringify(gp.dispatch_('listPosts', { k: linkFor(gp, 'sister.example@example.test') })));
    expect(res.posts.find((p) => p.postId === 'p1').discord).toBeUndefined();
  });
});

/** The leader page with a fake clipboard. copy: 'ok' | 'refuse'. */
async function leader(posts, { copy = 'ok', categories = [] } = {}) {
  const copied = [];
  const page = await openLeader(
    {
      boot: BOOT({ posts, categories }),
      shareText: { ok: true, discord: '**Meals**\nD-TEXT', email: 'Meals\n\nE-TEXT' },
      setProgress: (d) => ({ ok: true, progress: [{ key: d.key, label: 'x', done: true, by: 'Bishop Example', at: '2026-12-01 10:00' }] }),
      listPosts: { ok: true, posts },
    },
    { hash: '#k=' + OLD, store: storage() }
  );
  page.ctx.navigator = {
    clipboard: {
      writeText: (t) => {
        if (copy === 'refuse') return Promise.reject(new Error('NotAllowedError'));
        copied.push(t);
        return Promise.resolve();
      },
    },
  };
  page.copied = copied;
  return page;
}
const openCard = (page) => page.click(page.all().find((n) => n.className === 'gp-pcard'));
const menuLabels = async (page) => {
  await page.click(page.all().find((n) => n.attrs['aria-label'] === 'More actions'));
  const labels = page.all().filter((n) => /^gp-opt/.test(n.className)).map((n) => n.textContent);
  await page.click(page.all().find((n) => /^gp-opt/.test(n.className) && n.textContent === 'Close this menu'));
  return labels;
};

describe('the ••• menu: Copy for Discord / Copy for email', () => {
  it('an editor gets both, right after Copy the link; Draft posts too', async () => {
    const page = await leader([postOf()]);
    await openCard(page);
    const labels = await menuLabels(page);
    const i = labels.indexOf('Copy the link');
    expect(labels.slice(i + 1, i + 3)).toEqual(['Copy for Discord', 'Copy for email']);
    const draft = await leader([postOf({ status: 'Draft' })]);
    await openCard(draft);
    expect(await menuLabels(draft)).toEqual(expect.arrayContaining(['Copy for Discord', 'Copy for email']));
  });

  it('someone who cannot edit gets neither', async () => {
    const page = await leader([postOf({ canEdit: false })]);
    await openCard(page);
    expect(page.all().find((n) => n.attrs['aria-label'] === 'More actions')).toBeUndefined();
    expect(page.text()).not.toMatch(/Copy for Discord|Copy for email/);
  });

  it('Copy for Discord asks shareText, copies the Discord text, asks Did you post it?, and Yes ticks discord', async () => {
    const page = await leader([postOf()]);
    await openCard(page);
    await page.menu('Copy for Discord');
    expect(page.calls.find((c) => c[0] === 'shareText')[1]).toMatchObject({ postId: 'p1' });
    expect(page.copied).toEqual(['**Meals**\nD-TEXT']);
    expect(page.text()).toContain('Copied.');
    expect(page.text()).toContain('Did you post it?');
    await page.click(page.button('Yes'));
    const sp = page.calls.filter((c) => c[0] === 'setProgress');
    expect(sp).toHaveLength(1);
    expect(sp[0][1]).toMatchObject({ postId: 'p1', key: 'discord', done: true });
  });

  it('Copy for email copies the email text; Yes ticks ward_email; Not yet closes the question', async () => {
    const page = await leader([postOf()]);
    await openCard(page);
    await page.menu('Copy for email');
    expect(page.copied).toEqual(['Meals\n\nE-TEXT']);
    await page.click(page.button('Not yet'));
    expect(page.text()).not.toContain('Did you post it?');
    expect(page.calls.filter((c) => c[0] === 'setProgress')).toHaveLength(0);
    await page.menu('Copy for email');
    await page.click(page.button('Yes'));
    expect(page.calls.find((c) => c[0] === 'setProgress')[1]).toMatchObject({ postId: 'p1', key: 'ward_email', done: true });
  });

  it('the clipboard refused (Safari after a call): a read-only box holds the text and Yes still works', async () => {
    const page = await leader([postOf()], { copy: 'refuse' });
    await openCard(page);
    await page.menu('Copy for Discord');
    const ta = page.all().find((n) => n.tagName === 'textarea' && n.value === '**Meals**\nD-TEXT');
    expect(ta).toBeTruthy();
    expect(ta.attrs.readonly).toBe('');
    expect(page.text()).not.toContain('Copied.');
    expect(page.text()).toContain('Did you post it?');
    await page.click(page.button('Yes'));
    expect(page.calls.find((c) => c[0] === 'setProgress')[1]).toMatchObject({ key: 'discord', done: true });
  });

  it('no clipboard at all: the same box', async () => {
    const page = await leader([postOf()]);
    page.ctx.navigator = {};
    await openCard(page);
    await page.menu('Copy for Discord');
    expect(page.all().find((n) => n.tagName === 'textarea' && n.value === '**Meals**\nD-TEXT')).toBeTruthy();
  });
});

describe('the Discord line by Show on Serve (§4c)', () => {
  const card = async (over) => {
    const page = await leader([postOf({ showOnServe: false, progress: [], ...over })]);
    await openCard(page);
    return page.text();
  };

  it('on the post: will, posted, with and without a channel name; none otherwise', async () => {
    expect(await card({ discord: { will: true, posted: false, channel: '#rs-test' } })).toContain(WILL);
    expect(await card({ discord: { will: true, posted: false, channel: '' } })).toContain(WILL_NONAME);
    expect(await card({ discord: { will: false, posted: true, channel: '#rs-test' } })).toContain(POSTED);
    expect(await card({ discord: { will: false, posted: true, channel: '' } })).toContain(POSTED_NONAME);
    const none = await card({});
    expect(none).not.toMatch(/Discord channel|Posted to Discord/);
    // A Draft needs publishing too: the switch alone posts nothing.
    expect(await card({ status: 'Draft', discord: { will: true, posted: false, channel: '#rs-test' } })).not.toContain(WILL);
  });

  it('in the form: a new post in a ready category with Show on Serve on', async () => {
    const cats = [{ id: 'service-project', name: 'Service project', icon: '', audiences: [], discord: { channel: '#rs-test' } }];
    const page = await openLeader(
      {
        boot: BOOT({
          categories: cats,
          access: { ...WHOAMI.access, baseCreateOrgs: [], createOrgs: [], catOrgs: { 'service-project': ['Bishopric'] } },
        }),
      },
      { hash: '#k=' + OLD, store: storage() }
    );
    await page.click(page.all().find((n) => n.tagName === 'nav').children.find((b) => b && /New/.test(b.textContent)));
    expect(page.text()).toContain(WILL);
    const box = page.all().find((n) => n.id === 'gp-show');
    box.checked = false;
    box.fire('change');
    expect(page.text()).not.toContain(WILL);
    box.checked = true;
    box.fire('change');
    expect(page.text()).toContain(WILL);
  });

  it('in the form: editing a posted post says it is posted', async () => {
    const one = postOf({ discord: { will: false, posted: true, channel: '#rs-test' } });
    const page = await openLeader(
      { boot: BOOT({ posts: [one] }), getPost: { ok: true, post: { ...one, publicNote: '', privateDetails: '', cutoffHours: 24, showOnServe: true } } },
      { hash: '#k=' + OLD, store: storage() }
    );
    await openCard(page);
    await page.menu('Edit');
    expect(page.text()).toContain(POSTED);
  });

  it('D5: a post whose cell is set but not live (skipped, gone, withdrawn…) shows neither line, even in a ready category', async () => {
    const cats = [{ id: 'meals', name: 'Meals', icon: '', audiences: [], discord: { channel: '#rs-test' } }];
    const one = postOf({ showOnServe: true, discord: { will: false, posted: false, channel: '#rs-test' } });
    const page = await openLeader(
      {
        boot: BOOT({ posts: [one], categories: cats, access: { ...WHOAMI.access, catOrgs: { meals: ['Relief Society'] } } }),
        getPost: { ok: true, post: { ...one, publicNote: '', privateDetails: '', cutoffHours: 24 } },
      },
      { hash: '#k=' + OLD, store: storage() }
    );
    await openCard(page);
    expect(page.text()).not.toMatch(/Turning this on also posts|Posted to Discord/);
    await page.menu('Edit');
    expect(page.text()).not.toMatch(/Turning this on also posts|Posted to Discord/);
  });
});
