// 2.11 (decision 38): the webhook address is a password. With an (invented) webhook saved, run
// everything that touches Discord or shows a post, then look for the address everywhere the portal
// writes or answers: every tab of every spreadsheet (cells and notes), the Log, the Outbox, every
// email, the cache, every alert and prompt, and every API answer. Only Script Properties may hold it.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, setSetting } from './harness.mjs';

const HOOK = 'https://discord.com/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123';
const TOKEN = 'TESTtokenNotReal_abcDEF-123';

describe('the webhook address never leaves Script Properties', () => {
  it('menus, Check health, every job, the leader and public answers', () => {
    const gp = loadPortal({ seed: true });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpMenuSetUp();
    setSetting(gp, 'hub_url', 'https://hub.example.org/');
    setSetting(gp, 'discord', 'on');
    const ct = gp.serviceTab_('Categories');
    ct.update(ct.find('Id', 'meals'), { Discord: true });
    gp.gpBegin_();

    // Discord, as a fake: each test step sets what it answers. Other addresses (the web app's
    // ping, the hub) answer as usual.
    let discord = () => ({ code: 200, text: JSON.stringify({ id: 'm' + gp.fakes.fetches.length, token: TOKEN, url: HOOK }) });
    gp.fakes.state.fetch = (url, opts) => {
      if (String(url).includes('discord')) return discord(url, opts);
      return { code: 200, text: JSON.stringify({ ok: true, build: gp.GP_BUILD }) };
    };

    // The menus: a bad address (echoes nothing), the real one, the list.
    gp.fakes.state.promptAnswers = [
      HOOK,
      'meals', 'nope ' + HOOK.replace('https', 'http'),
      'meals', HOOK, HOOK, HOOK, HOOK,
      'meals', HOOK + '?thread=1', HOOK, '#rs-test',
    ];
    gp.gpMenuDiscordSet(); // the address typed where the category goes: "no category" (scrubbed)
    gp.gpMenuDiscordSet(); // a refused address
    gp.gpMenuDiscordSet(); // the address pasted as the channel name three times: nothing saved
    expect(gp.fakes.props.has('DISCORD_HOOK_meals')).toBe(false);
    gp.gpMenuDiscordSet(); // pasted twice (as the name too): asked again, saved with the real name
    expect(gp.fakes.props.get('DISCORD_HOOK_meals')).toBe(HOOK);
    expect(gp.fakes.props.get('DISCORD_NAME_meals')).toBe('#rs-test');
    // Even when set directly, a name that is the address is never kept.
    gp.setDiscordHook_('activity', HOOK, HOOK);
    expect(gp.fakes.props.has('DISCORD_NAME_activity')).toBe(false);
    gp.clearDiscordHook_('activity');
    gp.gpMenuDiscordList();

    // Posts to share and to auto-post.
    seedPost(gp, { 'Post id': 'p1', 'Public id': 'pub1', 'Private details': 'Gate 1234' }, [{ Date: '2026-12-09', Needed: 4 }]);
    seedPost(gp, { 'Post id': 'p2', 'Public id': 'pub2' }, [{ Date: '2026-12-10', Needed: 2 }]);
    gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);

    // 10-minute job: post both; then a 404 edit and a 429; then a fetch that throws with the address.
    gp.gpTenMinute({});
    const slots = gp.serviceTab_('Slots');
    for (const r of slots.rows()) slots.update(r, { Needed: 5 }); // the counts part rewrites Filled
    let n = 0;
    discord = () => (++n === 1 ? { code: 404, text: JSON.stringify({ message: 'Unknown Message ' + HOOK }) } : { code: 429, text: JSON.stringify({ retry_after: 9, message: HOOK }) });
    gp.gpTenMinute({});
    discord = () => {
      throw new Error('Exception: Address unavailable: ' + HOOK + '/messages/m2');
    };
    gp.gpTenMinute({});
    gp.gpHourly({});
    gp.gpDaily({});
    discord = () => ({ code: 404, text: HOOK });
    gp.gpMenuCheckHealth();

    // Leader and public answers.
    const k = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
    const answers = [];
    for (const [action, data] of [
      ['boot', { k }],
      ['whoami', { k }],
      ['listPosts', { k }],
      ['getPost', { k, postId: 'p1' }],
      ['shareText', { k, postId: 'p1' }],
      ['serve', {}],
      ['post', { p: 'pub1' }],
    ]) {
      gp.gpBegin_();
      const a = gp.dispatch_(action, data);
      expect(a.ok, action + ' ' + JSON.stringify(a)).toBe(true);
      answers.push(JSON.stringify(a));
    }

    // Everything the portal wrote, showed or answered.
    const places = {
      sheets: [...gp.fakes.spreadsheets.values()]
        .map((ss) => ss.sheets.map((sh) => JSON.stringify(sh.raw()) + JSON.stringify([...sh.notes.values()])).join('\n'))
        .join('\n'),
      log: JSON.stringify(gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID')).rowsOf('Log')),
      outbox: JSON.stringify(gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID')).rowsOf('Outbox')),
      mail: JSON.stringify(gp.fakes.mail.sent),
      cache: JSON.stringify([...gp.fakes.cache.entries()]),
      alerts: JSON.stringify(gp.fakes.alerts),
      prompts: JSON.stringify(gp.fakes.prompts),
      toasts: JSON.stringify([...gp.fakes.spreadsheets.values()].map((s) => s.toasts)),
      answers: answers.join('\n'),
    };
    for (const [where, text] of Object.entries(places)) {
      expect(text, where).not.toContain(TOKEN);
      expect(text, where).not.toContain('/api/webhooks/');
      expect(text, where).not.toContain('123456789012345678');
    }
    // It did run: posted, edited (gone), the throw logged and alerted, Check health looked.
    const log = gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID')).rowsOf('Log');
    expect(log.some((l) => l.What === 'discord posted')).toBe(true);
    expect(log.some((l) => l.What === 'discord gone')).toBe(true);
    expect(log.some((l) => /Discord call failed/.test(l.Detail))).toBe(true);
    expect(gp.fakes.alerts.some((a) => /Discord channel no longer works/.test(a))).toBe(true);
    expect(gp.fakes.mail.sent.some((m) => /Discord call failed/.test(m.text || m.body || ''))).toBe(true);
    // Only Script Properties hold it.
    expect(gp.fakes.props.get('DISCORD_HOOK_meals')).toBe(HOOK);
  });
});
