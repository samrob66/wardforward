// 2.11 (decision 38): the Discord embed and the 10-minute job's discord part. Every webhook is
// invented; a fake fetch stands in for Discord.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, setSetting } from './harness.mjs';

const HOOK = 'https://discord.com/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123';
const HOOK2 = 'https://discord.com/api/webhooks/223456789012345678/TESTotherNotReal_xyz-456';
const NOTE = 'Thank you for helping a family in our ward.';

/** A portal with Discord on for meals (box ticked, hook saved) and a fake Discord. */
function setup({ discord = 'on', box = true, hook = true } = {}) {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
  setSetting(gp, 'hub_url', 'https://hub.example.org/');
  setSetting(gp, 'discord', discord);
  const ct = gp.serviceTab_('Categories');
  ct.update(ct.find('Id', 'meals'), { Discord: box });
  if (hook) gp.setDiscordHook_('meals', HOOK, '#rs-test');
  gp.gpBegin_();
  gp.discordAnswer = (url, opts) => ({ code: 200, text: JSON.stringify({ id: 'm' + (gp.fakes.fetches.length), channel_id: '1' }) });
  gp.fakes.state.fetch = (url, opts) => gp.discordAnswer(url, opts);
  return gp;
}

const post = (gp, over = {}, slots = [{ Date: '2026-12-09', Needed: 10, Filled: 4 }]) =>
  seedPost(gp, { 'Public id': 'pub123', Title: 'Meals for a new mom', 'Public note': NOTE, ...over }, slots);

const run = (gp) => {
  gp.gpBegin_();
  return gp.discordSync_();
};
const discordFetches = (gp) => gp.fakes.fetches.filter(([u]) => String(u).includes('discord'));
const state = (gp, id = 'p1') => {
  const raw = gp.fakes.spreadsheet.rowsOf('Posts').find((r) => r['Post id'] === id)['Discord message'];
  return raw ? JSON.parse(raw) : null;
};
const posts = (gp) => discordFetches(gp).filter(([, o]) => o.method === 'post');
const patches = (gp) => discordFetches(gp).filter(([, o]) => o.method === 'patch');
const bodyOf = (f) => JSON.parse(f[1].payload);
const logOf = (gp) => gp.fakes.system.rowsOf('Log');

describe('spotsLine_ and discordEmbed_', () => {
  const gp = loadPortal({ seed: true });
  setSetting(gp, 'hub_url', 'https://hub.example.org/');
  const s = gp.settings_();
  const sl = (Date, Needed, Filled) => ({ Date, Needed, Filled });

  it('one date: N of M spots open; several dates: Spots open on X of Y dates; Full; blank or 0 Needed is full', () => {
    expect(gp.spotsLine_([sl('2026-12-09', 10, 4)])).toBe('6 of 10 spots open');
    expect(gp.spotsLine_([sl('2026-12-09', 6, 1), sl('2026-12-09', 4, 3)])).toBe('6 of 10 spots open');
    expect(gp.spotsLine_([sl('2026-12-09', 1, 0)])).toBe('1 of 1 spot open');
    expect(gp.spotsLine_([sl('2026-12-09', 10, 10)])).toBe('Full, thank you!');
    expect(gp.spotsLine_([sl('2026-12-09', 2, 5)])).toBe('Full, thank you!');
    // Blank or 0 Needed: full, as the post page and sign-up say (canSignUp, publicPost).
    expect(gp.spotsLine_([sl('2026-12-09', '', 3)])).toBe('Full, thank you!');
    expect(gp.spotsLine_([sl('2026-12-09', 0, 0)])).toBe('Full, thank you!');
    expect(gp.spotsLine_([sl('2026-12-09', 2, 2), sl('2026-12-09', '', 0)])).toBe('Full, thank you!');
    expect(gp.spotsLine_([sl('2026-12-09', 3, 1), sl('2026-12-09', '', 0)])).toBe('2 of 3 spots open');
    const many = [sl('2026-12-09', 2, 2), sl('2026-12-11', 2, 1), sl('2026-12-16', 2, 0), sl('2026-12-18', 1, 1), sl('2026-12-23', '', 0), sl('2027-01-03', 2, 2)];
    expect(gp.spotsLine_(many)).toBe('Spots open on 2 of 6 dates');
    expect(gp.spotsLine_([sl('2026-12-09', 2, 2), sl('2026-12-11', 1, 1)])).toBe('Full, thank you!');
    expect(gp.spotsLine_([])).toBe('');
    for (const x of [[sl('2026-12-09', 0, 0)], [sl('2026-12-09', '', '')]]) expect(gp.spotsLine_(x)).not.toMatch(/0 of 0|Spots open/);
  });

  it('the fixed live embed, never pinging, linked to the public page', () => {
    const p = { 'Public id': 'pub123', Title: 'Meals for a new mom', 'Public note': NOTE, Status: 'Open', Category: 'meals' };
    const e = gp.discordEmbed_(s, p, [sl('2026-12-09', 10, 4)], { Id: 'meals', Name: 'Meals' }, 'live');
    expect(JSON.parse(JSON.stringify(e))).toEqual({
      embeds: [
        {
          title: 'Meals for a new mom',
          url: 'https://hub.example.org/post.html#p=pub123',
          description: NOTE + '\n\nWhen: Wed, Dec 9\n6 of 10 spots open',
        },
      ],
      allowed_mentions: { parse: [] },
    });
  });

  it('blank note: the category name; Closed; cancelled; ended; picture only when it is a safe https image', () => {
    const p = { 'Public id': 'pub123', Title: 'Meals for a new mom', 'Public note': '', Status: 'Open', Category: 'meals' };
    const cat = { Id: 'meals', Name: 'Meals', Picture: 'https://img.example.test/meals.jpg' };
    const live = gp.discordEmbed_(s, p, [sl('2026-12-09', 10, 4)], cat, 'live').embeds[0];
    expect(live.description).toBe('Meals\n\nWhen: Wed, Dec 9\n6 of 10 spots open');
    expect(live.image).toEqual({ url: 'https://img.example.test/meals.jpg' });
    expect(gp.discordEmbed_(s, p, [], { ...cat, Picture: 'javascript:alert(1)' }, 'live').embeds[0].image).toBeUndefined();
    const closed = gp.discordEmbed_(s, { ...p, Status: 'Closed' }, [sl('2026-12-09', 10, 4)], cat, 'live').embeds[0];
    expect(closed.description).toBe('Meals\n\nWhen: Wed, Dec 9\nSign-ups are closed.');
    const c = gp.discordEmbed_(s, p, [], cat, 'cancelled').embeds[0];
    expect(c.title).toBe('Cancelled: Meals for a new mom');
    expect(c.description).toBe('This opportunity was cancelled.');
    const en = gp.discordEmbed_(s, p, [], cat, 'ended').embeds[0];
    expect(en.title).toBe('Meals for a new mom');
    expect(en.description).toBe('This opportunity has ended. Thank you!');
  });

  it('clips the title to 256 and the description to 4,000; never private or meal fields', () => {
    const p = {
      'Public id': 'pub123',
      Title: 'T'.repeat(300),
      'Public note': 'N'.repeat(5000),
      Status: 'Open',
      'Private details': 'PRIVATE-MARK',
      'Family emails': 'fam.mark@example.test',
      'Coordinate with': 'COORD-MARK',
      Allergies: 'ALLERGY-MARK',
      'Food likes': 'LIKES-MARK',
    };
    const e = gp.discordEmbed_(s, p, [sl('2026-12-09', 10, 4)], { Id: 'meals', Name: 'Meals' }, 'live');
    expect(e.embeds[0].title.length).toBe(256);
    expect(e.embeds[0].description.length).toBe(4000);
    expect(JSON.stringify(e)).not.toMatch(/MARK|fam\.mark/);
  });
});

describe('discordSync_', () => {
  it('posts once when shown; stores {cat, id, fp, state}; ticks Progress discord by Discord auto-post', () => {
    const gp = setup();
    post(gp);
    run(gp);
    expect(posts(gp)).toHaveLength(1);
    const [url, opts] = posts(gp)[0];
    expect(url).toBe(HOOK + '?wait=true');
    const body = JSON.parse(opts.payload);
    expect(body.embeds[0].description).toBe(NOTE + '\n\nWhen: Wed, Dec 9\n6 of 10 spots open');
    expect(body.allowed_mentions).toEqual({ parse: [] });
    const st = state(gp);
    expect(st).toEqual({ cat: 'meals', id: 'm1', fp: st.fp, state: 'live' });
    expect(st.fp).toMatch(/^[0-9a-f]{16}$/);
    const prog = JSON.parse(gp.fakes.spreadsheet.rowsOf('Posts')[0].Progress);
    expect(prog.discord).toEqual({ by: 'Discord auto-post', at: '2026-12-01 10:00' });
    expect(logOf(gp).some((l) => l.What === 'discord posted' && l.Detail === 'cat=meals status=200')).toBe(true);
    // Nothing changed: no call.
    const n = gp.fakes.fetches.length;
    run(gp);
    expect(gp.fakes.fetches.length).toBe(n);
  });

  it('a tick already there (or taken off by hand later) is left alone', () => {
    const gp = setup();
    post(gp, { Progress: JSON.stringify({ discord: { by: 'Sister Example', at: '2026-11-30 09:00' } }) });
    run(gp);
    expect(JSON.parse(gp.fakes.spreadsheet.rowsOf('Posts')[0].Progress).discord.by).toBe('Sister Example');
  });

  it('a change in Filled: one PATCH to /messages/<id> with the new spots line', () => {
    const gp = setup();
    post(gp);
    run(gp);
    const slots = gp.serviceTab_('Slots');
    slots.update(slots.rows()[0], { Filled: 9 });
    run(gp);
    expect(patches(gp)).toHaveLength(1);
    expect(patches(gp)[0][0]).toBe(HOOK + '/messages/m1');
    expect(bodyOf(patches(gp)[0]).embeds[0].description).toMatch(/1 of 10 spots open$/);
    expect(state(gp).state).toBe('live');
    expect(logOf(gp).some((l) => l.What === 'discord edited' && l.Detail === 'cat=meals status=200')).toBe(true);
    run(gp);
    expect(patches(gp)).toHaveLength(1);
  });

  it('no POST when the switch is off, the box is unticked or no hook is saved (the first two: skipped)', () => {
    for (const [opt, want] of [[{ discord: 'off' }, 'skipped'], [{ box: false }, 'skipped'], [{ hook: false }, null]]) {
      const gp = setup(opt);
      post(gp);
      run(gp);
      expect(discordFetches(gp)).toHaveLength(0);
      if (want) expect(state(gp).state).toBe(want);
      else expect(state(gp)).toBeNull();
    }
  });

  it('no POST for a Draft, a Closed, a hidden post, a post whose dates are all past, or one with no dates', () => {
    const cases = [
      [{ Status: 'Draft' }, undefined],
      [{ Status: 'Closed' }, undefined],
      [{ 'Show on Serve': 'No' }, undefined],
      [{}, [{ Date: '2026-11-30', Needed: 2 }]],
      [{}, []],
    ];
    for (const [over, slots] of cases) {
      const gp = setup();
      post(gp, over, slots);
      run(gp);
      expect(discordFetches(gp)).toHaveLength(0);
    }
  });

  it('a hidden meals post posts when it is first shown', () => {
    const gp = setup();
    post(gp, { 'Show on Serve': 'No' });
    run(gp);
    expect(posts(gp)).toHaveLength(0);
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { 'Show on Serve': 'Yes' });
    run(gp);
    expect(posts(gp)).toHaveLength(1);
  });

  it('Cancelled: one PATCH saying so, then no more calls', () => {
    const gp = setup();
    post(gp);
    run(gp);
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { Status: 'Cancelled' });
    run(gp);
    expect(patches(gp)).toHaveLength(1);
    const e = bodyOf(patches(gp)[0]).embeds[0];
    expect(e.title).toBe('Cancelled: Meals for a new mom');
    expect(e.description).toBe('This opportunity was cancelled.');
    expect(state(gp).state).toBe('cancelled');
    const n = gp.fakes.fetches.length;
    run(gp);
    expect(gp.fakes.fetches.length).toBe(n);
  });

  it('last date yesterday (or Status Past): one ended PATCH, then no more calls', () => {
    const gp = setup();
    post(gp);
    run(gp);
    gp.fakes.setNow('2026-12-10 08:00');
    run(gp);
    expect(patches(gp)).toHaveLength(1);
    expect(bodyOf(patches(gp)[0]).embeds[0].description).toBe('This opportunity has ended. Thank you!');
    expect(state(gp).state).toBe('ended');
    const n = gp.fakes.fetches.length;
    run(gp);
    expect(gp.fakes.fetches.length).toBe(n);

    const gp2 = setup();
    post(gp2, {}, [{ Date: '2026-12-09', Needed: 2 }]);
    run(gp2);
    const pt = gp2.serviceTab_('Posts');
    pt.update(pt.rows()[0], { Status: 'Past' });
    run(gp2);
    expect(state(gp2).state).toBe('ended');
  });

  it('a Closed post that was posted keeps being edited', () => {
    const gp = setup();
    post(gp);
    run(gp);
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { Status: 'Closed' });
    run(gp);
    expect(patches(gp)).toHaveLength(1);
    expect(bodyOf(patches(gp)[0]).embeds[0].description).toMatch(/Sign-ups are closed\.$/);
    expect(state(gp).state).toBe('live');
  });

  it('25 eligible posts: 20 calls this run, the rest the next', () => {
    const gp = setup();
    for (let i = 1; i <= 25; i++) post(gp, { 'Post id': 'p' + i, 'Public id': 'pub' + i, Title: 'Meals ' + i });
    run(gp);
    expect(posts(gp)).toHaveLength(20);
    run(gp);
    expect(posts(gp)).toHaveLength(25);
    for (let i = 1; i <= 25; i++) expect(state(gp, 'p' + i).state).toBe('live');
  });

  it('429 with a long retry_after stops Discord work for the run; a short one waits once and retries', () => {
    const gp = setup();
    post(gp);
    post(gp, { 'Post id': 'p2', 'Public id': 'pub2' });
    gp.discordAnswer = () => ({ code: 429, text: JSON.stringify({ retry_after: 5 }) });
    run(gp);
    expect(posts(gp)).toHaveLength(1);
    expect(state(gp)).toBeNull();
    expect(state(gp, 'p2')).toBeNull();
    // Short: one sleep, one retry.
    const gp2 = setup();
    post(gp2);
    let n = 0;
    const slept = [];
    const realSleep = gp2.Utilities.sleep;
    gp2.Utilities.sleep = (ms) => slept.push(ms);
    gp2.discordAnswer = () => (++n === 1 ? { code: 429, text: JSON.stringify({ retry_after: 1.5 }) } : { code: 200, text: '{"id":"m9"}' });
    run(gp2);
    gp2.Utilities.sleep = realSleep;
    expect(slept).toEqual([1500]);
    expect(posts(gp2)).toHaveLength(2);
    expect(state(gp2).id).toBe('m9');
  });

  it('a 2xx POST answer with no message id: never posted again (no id to edit, so gone)', () => {
    const gp = setup();
    post(gp);
    gp.discordAnswer = () => ({ code: 200, text: 'not json' });
    run(gp);
    expect(posts(gp)).toHaveLength(1);
    expect(state(gp)).toMatchObject({ cat: 'meals', id: '', state: 'gone' });
    const slots = gp.serviceTab_('Slots');
    slots.update(slots.rows()[0], { Filled: 9 });
    run(gp);
    run(gp);
    expect(discordFetches(gp)).toHaveLength(1);
  });

  it('404 on a PATCH: gone, no more edits for that post, and not a category error (the message is gone, not the channel)', () => {
    const gp = setup();
    post(gp);
    run(gp);
    const slots = gp.serviceTab_('Slots');
    slots.update(slots.rows()[0], { Filled: 5 });
    gp.discordAnswer = () => ({ code: 404, text: '{"message":"Unknown Message","code":10008}' });
    run(gp);
    expect(state(gp).state).toBe('gone');
    expect(gp.fakes.props.has('DISCORD_ERR_meals')).toBe(false);
    expect(logOf(gp).some((l) => l.What === 'discord gone' && l.Detail === 'cat=meals status=404')).toBe(true);
    slots.update(slots.rows()[0], { Filled: 6 });
    const n = gp.fakes.fetches.length;
    run(gp);
    expect(gp.fakes.fetches.length).toBe(n);
  });

  it('a failed POST leaves the post unposted, to be tried again next run', () => {
    const gp = setup();
    post(gp);
    gp.discordAnswer = () => ({ code: 500, text: 'oops' });
    run(gp);
    expect(state(gp)).toBeNull();
    gp.discordAnswer = () => ({ code: 200, text: '{"id":"m7"}' });
    run(gp);
    expect(state(gp).id).toBe('m7');
  });

  it('switched off after posting: still edited; moved to another category: edited through the old hook', () => {
    const gp = setup();
    post(gp);
    run(gp);
    setSetting(gp, 'discord', 'off');
    const slots = gp.serviceTab_('Slots');
    slots.update(slots.rows()[0], { Filled: 7 });
    run(gp);
    expect(patches(gp)).toHaveLength(1);
    gp.setDiscordHook_('activity', HOOK2, '#activities');
    setSetting(gp, 'discord', 'on');
    const ct = gp.serviceTab_('Categories');
    ct.update(ct.find('Id', 'activity'), { Discord: true });
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { Category: 'activity' });
    slots.update(slots.rows()[0], { Filled: 8 });
    run(gp);
    expect(patches(gp)).toHaveLength(2);
    expect(patches(gp)[1][0]).toBe(HOOK + '/messages/m1');
    expect(posts(gp)).toHaveLength(1);
  });

  it('a stored category whose hook is gone: state unchanged, logged once a day', () => {
    const gp = setup();
    post(gp);
    post(gp, { 'Post id': 'p2', 'Public id': 'pub2' });
    run(gp);
    gp.clearDiscordHook_('meals');
    gp.setDiscordHook_('activity', HOOK2, '');
    const slots = gp.serviceTab_('Slots');
    for (const r of slots.rows()) slots.update(r, { Filled: 5 });
    const n = gp.fakes.fetches.length;
    run(gp);
    expect(gp.fakes.fetches.length).toBe(n);
    expect(state(gp).state).toBe('live');
    expect(logOf(gp).filter((l) => l.What === 'discord no channel')).toHaveLength(1);
    run(gp);
    gp.fakes.setNow('2026-12-01 23:50');
    run(gp);
    expect(logOf(gp).filter((l) => l.What === 'discord no channel')).toHaveLength(1);
    gp.fakes.setNow('2026-12-02 08:00');
    run(gp);
    expect(logOf(gp).filter((l) => l.What === 'discord no channel')).toHaveLength(2);
  });

  // ---------- fix round 1 ----------

  it('D1: an opportunity open while its category has a channel but is not ready is marked skipped and never posted', () => {
    const cases = [
      ['box off', (gp) => { const ct = gp.serviceTab_('Categories'); ct.update(ct.find('Id', 'meals'), { Discord: false }); }],
      ['switch off', (gp) => setSetting(gp, 'discord', 'off')],
      ['Archived', (gp) => { const ct = gp.serviceTab_('Categories'); ct.update(ct.find('Id', 'meals'), { Archived: true }); }],
    ];
    for (const [what, off] of cases) {
      const gp = setup();
      off(gp);
      post(gp);
      run(gp);
      expect(discordFetches(gp), what).toHaveLength(0);
      expect(state(gp), what).toMatchObject({ cat: 'meals', id: '', state: 'skipped' });
      // Ready again (the next opportunity needs it): still never posted.
      const ct = gp.serviceTab_('Categories');
      ct.update(ct.find('Id', 'meals'), { Discord: true, Archived: false });
      setSetting(gp, 'discord', 'on');
      run(gp);
      run(gp);
      expect(discordFetches(gp), what).toHaveLength(0);
      expect(state(gp).state, what).toBe('skipped');
      // A new opportunity published now is posted.
      post(gp, { 'Post id': 'p2', 'Public id': 'pub2' });
      run(gp);
      expect(posts(gp), what).toHaveLength(1);
      expect(state(gp, 'p2').state, what).toBe('live');
    }
  });

  it('D1: skipping makes no Discord call and does not count toward the 20 calls', () => {
    const gp = setup();
    gp.setDiscordHook_('activity', HOOK2, '#activities');
    for (let i = 1; i <= 25; i++) post(gp, { 'Post id': 'a' + i, 'Public id': 'puba' + i, Category: 'activity' });
    for (let i = 1; i <= 20; i++) post(gp, { 'Post id': 'p' + i, 'Public id': 'pub' + i });
    run(gp);
    for (let i = 1; i <= 25; i++) expect(state(gp, 'a' + i).state).toBe('skipped');
    expect(posts(gp)).toHaveLength(20);
  });

  it('D1: a category with no channel saved marks nothing (and a hidden, Draft or past post is left too)', () => {
    const gp = setup();
    post(gp, { Category: 'activity' });
    post(gp, { 'Post id': 'p2', 'Public id': 'pub2', 'Show on Serve': 'No' });
    post(gp, { 'Post id': 'p3', 'Public id': 'pub3', Status: 'Draft' });
    setSetting(gp, 'discord', 'off');
    run(gp);
    expect(state(gp)).toBeNull();
    expect(state(gp, 'p2')).toBeNull();
    expect(state(gp, 'p3')).toBeNull();
  });

  it('D1: a stale posting claim on a not-ready category is skipped for good (a fresh claim is left)', () => {
    const gp = setup({ box: false });
    post(gp, { 'Discord message': JSON.stringify({ cat: 'meals', id: '', fp: '', state: 'posting', at: '2026-12-01 09:00' }) });
    post(gp, { 'Post id': 'p2', 'Public id': 'pub2', 'Discord message': JSON.stringify({ cat: 'meals', id: '', fp: '', state: 'posting', at: '2026-12-01 09:50' }) });
    run(gp);
    expect(state(gp)).toMatchObject({ cat: 'meals', id: '', state: 'skipped' });
    expect(state(gp, 'p2').state).toBe('posting');
    const ct = gp.serviceTab_('Categories');
    ct.update(ct.find('Id', 'meals'), { Discord: true });
    run(gp);
    expect(posts(gp)).toHaveLength(0);
    expect(state(gp).state).toBe('skipped');
  });

  it('D1: a post that another run already claimed is not skipped over', () => {
    const gp = setup({ box: false });
    post(gp);
    gp.gpBegin_();
    const plan = gp.discordPlan_();
    expect(plan.map((x) => x.kind)).toEqual(['skip']);
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { 'Discord message': JSON.stringify({ cat: 'meals', id: 'm5', fp: 'x', state: 'live' }) });
    gp.discordRun_(plan);
    expect(state(gp).state).toBe('live');
  });

  it('D2: a live post hidden from the Serve page gets one No longer available edit, without a link, then nothing', () => {
    const gp = setup();
    post(gp);
    run(gp);
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { 'Show on Serve': 'No' });
    run(gp);
    expect(patches(gp)).toHaveLength(1);
    const body = bodyOf(patches(gp)[0]);
    expect(body.embeds[0].title).toBe('No longer available: Meals for a new mom');
    expect(body.embeds[0].description).toBe('This opportunity is no longer available.');
    expect(body.embeds[0].url).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/https:\/\/hub\.example\.org|pub123/);
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(state(gp)).toMatchObject({ cat: 'meals', id: 'm1', state: 'withdrawn' });
    // Shown again: no repost, no edit.
    pt.update(pt.rows()[0], { 'Show on Serve': 'Yes' });
    const n = gp.fakes.fetches.length;
    run(gp);
    run(gp);
    expect(gp.fakes.fetches.length).toBe(n);
  });

  it('D2: a live post moved back to Draft is withdrawn; published again: no call', () => {
    const gp = setup();
    post(gp);
    run(gp);
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { Status: 'Draft' });
    run(gp);
    expect(patches(gp)).toHaveLength(1);
    expect(bodyOf(patches(gp)[0]).embeds[0].title).toBe('No longer available: Meals for a new mom');
    expect(state(gp).state).toBe('withdrawn');
    pt.update(pt.rows()[0], { Status: 'Open' });
    const n = gp.fakes.fetches.length;
    run(gp);
    expect(gp.fakes.fetches.length).toBe(n);
  });

  it('D2: cancelled and ended come before withdrawn', () => {
    const gp = setup();
    post(gp);
    run(gp);
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { Status: 'Cancelled', 'Show on Serve': 'No' });
    run(gp);
    expect(state(gp).state).toBe('cancelled');
    const gp2 = setup();
    post(gp2);
    run(gp2);
    const pt2 = gp2.serviceTab_('Posts');
    pt2.update(pt2.rows()[0], { 'Show on Serve': 'No' });
    gp2.fakes.setNow('2026-12-10 08:00');
    run(gp2);
    expect(state(gp2).state).toBe('ended');
  });

  it('the posting claim: another run holding it (under 30 minutes) means no POST', () => {
    const gp = setup();
    post(gp, { 'Discord message': JSON.stringify({ cat: 'meals', id: '', fp: '', state: 'posting', at: '2026-12-01 09:45' }) });
    run(gp);
    expect(discordFetches(gp)).toHaveLength(0);
    expect(state(gp).state).toBe('posting');
  });

  it('the posting claim: older than 30 minutes is taken again', () => {
    const gp = setup();
    post(gp, { 'Discord message': JSON.stringify({ cat: 'meals', id: '', fp: '', state: 'posting', at: '2026-12-01 09:20' }) });
    run(gp);
    expect(posts(gp)).toHaveLength(1);
    expect(state(gp)).toMatchObject({ id: 'm1', state: 'live' });
  });

  it('the posting claim: a first POST whose fetch throws is cleared, so the next run tries again', () => {
    const gp = setup();
    post(gp);
    gp.discordAnswer = () => {
      throw new Error('Address unavailable');
    };
    gp.gpBegin_();
    expect(() => gp.discordSync_()).toThrow(/Discord call failed \(category meals\)/);
    expect(state(gp)).toBeNull();
    gp.discordAnswer = () => ({ code: 200, text: '{"id":"m8"}' });
    run(gp);
    expect(state(gp).id).toBe('m8');
  });

  it('another run already took the post (under the lock): no second POST', () => {
    const gp = setup();
    post(gp);
    gp.gpBegin_();
    const plan = gp.discordPlan_();
    expect(plan.filter((x) => x.kind === 'post')).toHaveLength(1);
    // The other run's write, after this run read the Posts tab.
    const pt = gp.serviceTab_('Posts');
    pt.update(pt.rows()[0], { 'Discord message': JSON.stringify({ cat: 'meals', id: 'other', fp: 'x', state: 'live' }) });
    gp.discordRun_(plan);
    expect(posts(gp)).toHaveLength(0);
    expect(state(gp).id).toBe('other');
    expect(logOf(gp).some((l) => l.What === 'discord duplicate skipped' && l.Detail === 'cat=meals')).toBe(true);
  });

  it('an unreadable Discord message cell is never posted over', () => {
    const gp = setup();
    post(gp, { 'Discord message': 'not json' });
    run(gp);
    expect(discordFetches(gp)).toHaveLength(0);
  });

  it('gpTenMinute runs discord after counts and reads Posts once for it', () => {
    const gp = setup();
    post(gp);
    gp.gpTenMinute({});
    expect(posts(gp)).toHaveLength(1);
    // A Sign-ups change only (nothing Discord shows): one read of the Posts rows in the part.
    const sh = gp.fakes.spreadsheet.getSheetByName('Posts');
    let reads = 0;
    const orig = sh.getRange.bind(sh);
    sh.getRange = (r, ...rest) => {
      const range = orig(r, ...rest);
      if (r >= 2) {
        const g = range.getValues.bind(range);
        range.getValues = () => {
          reads++;
          return g();
        };
      }
      return range;
    };
    gp.serviceTab_('Sign-ups').append({ 'Sign-up id': 'u9', 'Post id': 'p2', 'Slot id': 'x', Email: 'a@example.test', Name: 'A', Status: 'Confirmed' });
    gp.gpBegin_();
    gp.discordSync_();
    expect(reads).toBe(1);
    expect(gp.fakes.fetches.length).toBe(1);
  });

  it('the part list: outbox, leader links, counts, discord, needs help soon', () => {
    const gp = setup();
    const names = [];
    const real = gp.runParts_;
    gp.runParts_ = (job, parts) => {
      names.push(...parts.map((p) => p[0]));
    };
    gp.gpTenMinute({});
    gp.runParts_ = real;
    expect(names).toEqual(['outbox', 'leader links', 'counts', 'discord', 'needs help soon']);
  });

  it('no Discord hook at all: the part makes no Sheets call', () => {
    const gp = setup({ hook: false });
    post(gp);
    gp.gpBegin_();
    const before = JSON.stringify([...gp.fakes.spreadsheets.values()].map((s) => s.counters));
    gp.discordSync_();
    expect(JSON.stringify([...gp.fakes.spreadsheets.values()].map((s) => s.counters))).toBe(before);
  });
});
