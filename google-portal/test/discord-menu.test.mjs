// 2.11 (decision 38): Service Portal > Discord: set a category's channel… / Discord: list channels,
// and the Check health lines. Every webhook here is invented.
import { describe, it, expect } from 'vitest';
import { loadPortal, setSetting } from './harness.mjs';

const HOOK = 'https://discord.com/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123';
const TOKEN = 'TESTtokenNotReal_abcDEF-123';
const TEST_TEXT = 'WardForward Service Portal is connected to this channel for Meals.';
const REMINDER =
  'Tick its Discord box and set Settings discord to on right away: while this channel is saved and either is off, every Meals opportunity that is open on the Service Opportunities page is marked not posted within 10 minutes and is never posted, even after you turn them on.';

function setup({ discord = 'on', box = true } = {}) {
  const gp = loadPortal({ seed: true });
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
  setSetting(gp, 'discord', discord);
  const ct = gp.serviceTab_('Categories');
  ct.update(ct.find('Id', 'meals'), { Discord: box });
  gp.gpBegin_();
  gp.answer = () => ({ code: 200, text: '{"id":"t1"}' });
  gp.fakes.state.fetch = (url, opts) => (String(url).includes('discord') ? gp.answer(url, opts) : { code: 200, text: JSON.stringify({ ok: true, build: gp.GP_BUILD }) });
  return gp;
}
const discordFetches = (gp) => gp.fakes.fetches.filter(([u]) => String(u).includes('discord'));
const lastAlert = (gp) => gp.fakes.alerts.at(-1);
const setMenu = (gp, ...answers) => {
  gp.fakes.state.promptAnswers = answers;
  gp.gpMenuDiscordSet();
};

describe('the menu', () => {
  it('has both Discord items after Check health', () => {
    const gp = setup();
    gp.onOpen();
    const items = gp.fakes.menus.at(-1).items;
    const i = items.findIndex((x) => x[0] === 'Check health');
    expect(items[i + 1]).toEqual(["Discord: set a category's channel…", 'gpMenuDiscordSet']);
    expect(items[i + 2]).toEqual(['Discord: list channels', 'gpMenuDiscordList']);
  });
});

describe('Discord: set a category\'s channel…', () => {
  it('saves the hook and channel name, posts the exact test message, and says it worked', () => {
    const gp = setup();
    setMenu(gp, 'meals', HOOK + '?x=1', '#rs-test');
    expect(gp.fakes.props.get('DISCORD_HOOK_meals')).toBe(HOOK);
    expect(gp.fakes.props.get('DISCORD_NAME_meals')).toBe('#rs-test');
    const f = discordFetches(gp);
    expect(f).toHaveLength(1);
    expect(f[0][0]).toBe(HOOK + '?wait=true');
    const body = JSON.parse(f[0][1].payload);
    expect(body.content).toBe(TEST_TEXT);
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(lastAlert(gp)).toContain('Connected: the test message is in the channel.');
    expect(gp.fakes.prompts).toHaveLength(3);
    expect(lastAlert(gp)).not.toContain(TOKEN);
  });

  it('finds the category by Name too (any case)', () => {
    const gp = setup();
    setMenu(gp, 'MEALS', HOOK, '');
    expect(gp.fakes.props.get('DISCORD_HOOK_meals')).toBe(HOOK);
    expect(gp.fakes.props.has('DISCORD_NAME_meals')).toBe(false);
  });

  it('a refused address: nothing saved, no call, says the form expected', () => {
    const gp = setup();
    setMenu(gp, 'meals', 'https://example.test/api/webhooks/1/abc', '#x');
    expect(gp.fakes.props.has('DISCORD_HOOK_meals')).toBe(false);
    expect(discordFetches(gp)).toHaveLength(0);
    expect(lastAlert(gp)).toContain('One starts with https://discord.com/api and comes from Copy Webhook URL in Discord');
    expect(lastAlert(gp)).toMatch(/Nothing was saved/);
  });

  it('an empty address removes the channel', () => {
    const gp = setup();
    gp.setDiscordHook_('meals', HOOK, '#rs-test');
    setMenu(gp, 'meals', '');
    for (const k of ['DISCORD_HOOK_meals', 'DISCORD_NAME_meals']) expect(gp.fakes.props.has(k)).toBe(false);
    expect(lastAlert(gp)).toMatch(/[Rr]emoved/);
    expect(discordFetches(gp)).toHaveLength(0);
  });

  it('an unknown category: nothing saved, nothing more asked', () => {
    const gp = setup();
    setMenu(gp, 'no-such-thing', HOOK, '#x');
    expect([...gp.fakes.props.keys()].some((k) => k.startsWith('DISCORD_'))).toBe(false);
    expect(gp.fakes.prompts).toHaveLength(1);
    expect(lastAlert(gp)).toMatch(/no-such-thing/);
  });

  it('Cancel at any step saves nothing', () => {
    for (const answers of [[], ['meals'], ['meals', HOOK]]) {
      const gp = setup();
      setMenu(gp, ...answers);
      expect(gp.fakes.props.has('DISCORD_HOOK_meals')).toBe(false);
      expect(discordFetches(gp)).toHaveLength(0);
    }
  });

  it('an Archived or unticked category, or the switch off: saved, with a warning', () => {
    const gp = setup({ discord: 'off', box: false });
    const ct = gp.serviceTab_('Categories');
    ct.update(ct.find('Id', 'meals'), { Archived: true });
    gp.gpBegin_();
    setMenu(gp, 'meals', HOOK, '#rs-test');
    expect(gp.fakes.props.get('DISCORD_HOOK_meals')).toBe(HOOK);
    const a = lastAlert(gp);
    expect(a).toMatch(/Archived/);
    expect(a).toMatch(/Discord box is not ticked/);
    expect(a).toMatch(/Settings discord is off/);
    expect(a).toContain(REMINDER);
  });

  it('D1: the reminder shows when the box or the switch is off, and not when both are on', () => {
    for (const [opt, want] of [[{ box: false }, true], [{ discord: 'off' }, true], [{}, false]]) {
      const gp = setup(opt);
      setMenu(gp, 'meals', HOOK, '#rs-test');
      expect(lastAlert(gp).includes(REMINDER)).toBe(want);
    }
  });

  it('a channel name that is the webhook address again: refused and asked again', () => {
    const gp = setup();
    setMenu(gp, 'meals', HOOK, HOOK, '#rs-test');
    expect(gp.fakes.prompts).toHaveLength(4);
    expect(gp.fakes.prompts[3]).toMatch(/^Discord: set a category's channel \| That looks like the webhook address, not the channel's name\./);
    expect(gp.fakes.props.get('DISCORD_NAME_meals')).toBe('#rs-test');
    expect(lastAlert(gp)).not.toContain('TESTtoken');
  });

  it('three times the address as the name: nothing saved', () => {
    const gp = setup();
    setMenu(gp, 'meals', HOOK, HOOK, 'https://example.test/x', 'webhooks/1/abc');
    expect([...gp.fakes.props.keys()].some((k) => k.startsWith('DISCORD_'))).toBe(false);
    expect(discordFetches(gp)).toHaveLength(0);
    expect(lastAlert(gp)).toMatch(/Nothing was saved/);
  });

  it('Discord answers an error: saved, and says the code', () => {
    const gp = setup();
    gp.answer = () => ({ code: 404, text: '{"message":"Unknown Webhook"}' });
    setMenu(gp, 'meals', HOOK, '#rs-test');
    expect(gp.fakes.props.get('DISCORD_HOOK_meals')).toBe(HOOK);
    expect(lastAlert(gp)).toContain('Saved, but Discord answered 404. Check the address and try again.');
  });

  it('a fetch that throws with the address: the alert holds no token', () => {
    const gp = setup();
    gp.answer = () => {
      throw new Error('Exception: DNS error: ' + HOOK);
    };
    setMenu(gp, 'meals', HOOK, '#rs-test');
    expect(lastAlert(gp)).not.toContain(TOKEN);
    expect(lastAlert(gp)).toMatch(/Saved, but/);
  });
});

describe('Discord: list channels', () => {
  it('one line per opportunity category, never an address', () => {
    const gp = setup();
    gp.setDiscordHook_('meals', HOOK, '#rs-test');
    gp.gpMenuDiscordList();
    const a = lastAlert(gp);
    const lines = a.split('\n');
    expect(lines[0]).toBe('Settings discord: on');
    expect(lines).toContain('Meals (meals): channel set (#rs-test); Discord box ticked');
    expect(lines).toContain('Service project (service-project): not set; Discord box not ticked');
    expect(a).not.toContain(TOKEN);
    expect(a).not.toContain('/api/webhooks/');
    expect(discordFetches(gp)).toHaveLength(0);
  });
});

describe('Check health', () => {
  const health = (gp) => {
    gp.gpBegin_();
    return gp.healthLines_({ job: false });
  };

  it('the switch, and a ticked category with its channel', () => {
    const gp = setup();
    gp.setDiscordHook_('meals', HOOK, '#rs-test');
    const lines = health(gp);
    expect(lines).toContain('OK Discord switch: on');
    expect(lines).toContain('OK Meals: Discord channel set (#rs-test)');
    expect(JSON.stringify(lines)).not.toContain(TOKEN);
    expect(discordFetches(gp)[0][1].method).toBe('get');
  });

  it('a ticked category with no channel', () => {
    const gp = setup();
    expect(health(gp)).toContain("PROBLEM Meals: no Discord channel set (Service Portal > Discord: set a category's channel…)");
  });

  it('a webhook Discord no longer knows (404 / 401)', () => {
    for (const code of [404, 401]) {
      const gp = setup();
      gp.setDiscordHook_('meals', HOOK, '#rs-test');
      gp.answer = () => ({ code, text: '{}' });
      expect(health(gp)).toContain('PROBLEM Meals: Discord channel no longer works; set it again');
    }
  });

  it('the last error, code and time only', () => {
    const gp = setup();
    gp.setDiscordHook_('meals', HOOK, '#rs-test');
    gp.fakes.props.set('DISCORD_ERR_meals', '429 2026-12-01 09:50');
    const lines = health(gp);
    expect(lines).toContain('PROBLEM Meals: last Discord error 429 at 2026-12-01 09:50');
    // Check health only looks: it never clears the error.
    expect(gp.fakes.props.get('DISCORD_ERR_meals')).toBe('429 2026-12-01 09:50');
  });

  it('calls not authorized yet', () => {
    const gp = setup();
    gp.setDiscordHook_('meals', HOOK, '#rs-test');
    gp.answer = () => {
      throw new Error('You do not have permission to call UrlFetchApp.fetch. Required permissions: https://www.googleapis.com/auth/script.external_request ' + HOOK);
    };
    const lines = health(gp);
    expect(lines).toContain('PROBLEM Discord calls are not authorized yet: run Discord: list channels once and accept');
    expect(JSON.stringify(lines)).not.toContain(TOKEN);
  });

  it('switch off and nothing ticked: one OK line', () => {
    const gp = setup({ discord: 'off', box: false });
    const lines = health(gp).filter((l) => /Discord/.test(l));
    expect(lines).toEqual(['OK Discord switch: off']);
  });
});
