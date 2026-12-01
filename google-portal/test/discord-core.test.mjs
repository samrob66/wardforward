// 2.11 (decision 38): webhook addresses (Script Properties only), their check, and the one wrapper
// every Discord call goes through. Every webhook here is invented.
import { describe, it, expect } from 'vitest';
import { loadPortal, setSetting } from './harness.mjs';

const HOOK = 'https://discord.com/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123';
const TOKEN = 'TESTtokenNotReal_abcDEF-123';

function portal() {
  const gp = loadPortal({ seed: true });
  gp.setDiscordHook_('meals', HOOK, '#rs-test');
  gp.gpBegin_();
  return gp;
}

describe('normDiscordHook_', () => {
  const gp = loadPortal();
  it('accepts the four Discord hosts and a versioned API path, dropping a query and a trailing slash', () => {
    for (const host of ['discord.com', 'discordapp.com', 'ptb.discord.com', 'canary.discord.com']) {
      expect(gp.normDiscordHook_(`https://${host}/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123`)).toBe(
        `https://${host}/api/webhooks/123456789012345678/TESTtokenNotReal_abcDEF-123`
      );
    }
    expect(gp.normDiscordHook_('  https://discord.com/api/v10/webhooks/123456789012345678/TESTtok_x-1/?x=1 ')).toBe(
      'https://discord.com/api/v10/webhooks/123456789012345678/TESTtok_x-1'
    );
    expect(gp.normDiscordHook_(HOOK + '?x=1')).toBe(HOOK);
    expect(gp.normDiscordHook_(HOOK + '/')).toBe(HOOK);
    expect(gp.normDiscordHook_('https://Discord.com/api/webhooks/123456789012345678/TESTtok')).toBe('https://discord.com/api/webhooks/123456789012345678/TESTtok');
  });

  it('refuses anything else', () => {
    for (const bad of [
      '',
      null,
      'http://discord.com/api/webhooks/123456789012345678/TESTtok',
      'https://discord.example.test/api/webhooks/123456789012345678/TESTtok',
      'https://evil.com/discord.com/api/webhooks/123456789012345678/TESTtok',
      'https://discord.com.evil.test/api/webhooks/123456789012345678/TESTtok',
      'https://discord.com/api/webhooks/abc/tok',
      'https://discord.com/api/webhooks/123456789012345678',
      'https://discord.com/api/webhooks/123456789012345678/',
      'https://discord.com/api/webhooks/123456789012345678/tok/messages/1',
      'https://discord.com/api/webhooks/123456789012345678/tok#frag',
      'javascript:alert(1)',
    ]) {
      expect(gp.normDiscordHook_(bad)).toBeNull();
    }
  });
});

describe('hooks in Script Properties', () => {
  it('set, read, ready, clear', () => {
    const gp = loadPortal({ seed: true });
    expect(gp.discordHook_('meals')).toBe('');
    gp.setDiscordHook_('meals', HOOK, '#rs-test');
    expect(gp.fakes.props.get('DISCORD_HOOK_meals')).toBe(HOOK);
    expect(gp.fakes.props.get('DISCORD_NAME_meals')).toBe('#rs-test');
    expect(gp.discordHook_('meals')).toBe(HOOK);
    expect(gp.discordChannelName_('meals')).toBe('#rs-test');
    const cat = { Id: 'meals', Discord: true };
    expect(gp.discordReady_({ discord: true }, cat)).toBe(true);
    expect(gp.discordReady_({ discord: false }, cat)).toBe(false);
    expect(gp.discordReady_({ discord: true }, { Id: 'meals', Discord: false })).toBe(false);
    expect(gp.discordReady_({ discord: true }, { Id: 'activity', Discord: true })).toBe(false);
    expect(gp.discordReady_({ discord: true }, null)).toBe(false);
    expect(gp.discordReady_({ discord: true }, { Id: 'meals', Discord: true, Archived: true })).toBe(false);
    gp.fakes.props.set('DISCORD_ERR_meals', '404 2026-12-01 10:00');
    gp.clearDiscordHook_('meals');
    for (const k of ['DISCORD_HOOK_meals', 'DISCORD_NAME_meals', 'DISCORD_ERR_meals']) expect(gp.fakes.props.has(k)).toBe(false);
    expect(gp.discordHook_('meals')).toBe('');
  });

  it('a channel name that is really a webhook address is never kept', () => {
    const gp = loadPortal({ seed: true });
    for (const bad of [HOOK, 'https://example.test/x', 'discord.com/api/webhooks/1/abc', 'see webhooks/123/TESTtok']) {
      gp.setDiscordHook_('meals', HOOK, bad);
      expect(gp.fakes.props.has('DISCORD_NAME_meals')).toBe(false);
    }
    expect(gp.discordNameOk_('#relief-society')).toBe(true);
    expect(gp.discordNameOk_(HOOK)).toBe(false);
  });

  it('a blank channel name is not kept', () => {
    const gp = loadPortal({ seed: true });
    gp.setDiscordHook_('meals', HOOK, '#old');
    gp.setDiscordHook_('meals', HOOK, '  ');
    expect(gp.fakes.props.has('DISCORD_NAME_meals')).toBe(false);
    expect(gp.discordChannelName_('meals')).toBe('');
  });
});

describe('discordCall_', () => {
  it('POST goes to ?wait=true with JSON that never pings anyone, and answers code and id only', () => {
    const gp = portal();
    gp.fakes.state.fetch = () => ({ code: 200, text: JSON.stringify({ id: 'm1', channel_id: '99', content: 'secret body', webhook_id: '123456789012345678' }) });
    const r = gp.discordCall_('meals', 'post', '', { embeds: [{ title: 'x' }], allowed_mentions: { parse: ['everyone'] } });
    expect(JSON.parse(JSON.stringify(r))).toEqual({ code: 200, id: 'm1', retryAfterMs: 0 });
    const [url, opts] = gp.fakes.fetches.at(-1);
    expect(url).toBe(HOOK + '?wait=true');
    expect(opts.method).toBe('post');
    expect(opts.muteHttpExceptions).toBe(true);
    expect(opts.contentType).toBe('application/json');
    expect(JSON.parse(opts.payload).allowed_mentions).toEqual({ parse: [] });
  });

  it('PATCH goes to /messages/<id>; GET to the hook itself; 204 has no id', () => {
    const gp = portal();
    gp.fakes.state.fetch = () => ({ code: 204, text: '' });
    expect(gp.discordCall_('meals', 'patch', 'm1', { embeds: [] }).code).toBe(204);
    expect(gp.fakes.fetches.at(-1)[0]).toBe(HOOK + '/messages/m1');
    expect(gp.fakes.fetches.at(-1)[1].method).toBe('patch');
    gp.fakes.state.fetch = () => ({ code: 200, text: '{"id":"123456789012345678","token":"' + 'TESTtokenNotReal_abcDEF-123' + '"}' });
    const g = gp.discordCall_('meals', 'get', '', null);
    expect(g.code).toBe(200);
    expect(gp.fakes.fetches.at(-1)[0]).toBe(HOOK);
    expect(gp.fakes.fetches.at(-1)[1].method).toBe('get');
    expect(gp.fakes.fetches.at(-1)[1].payload).toBeUndefined();
    expect(JSON.stringify(g)).not.toContain('TESTtoken');
  });

  it('429 gives retry_after in ms and records the error code and time only', () => {
    const gp = portal();
    gp.fakes.state.fetch = () => ({ code: 429, text: JSON.stringify({ message: 'You are being rate limited.', retry_after: 1.5, global: false }) });
    const r = gp.discordCall_('meals', 'post', '', { embeds: [] });
    expect(r.code).toBe(429);
    expect(r.retryAfterMs).toBe(1500);
    expect(gp.fakes.props.get('DISCORD_ERR_meals')).toBe('429 2026-12-01 10:00');
  });

  it('404 on a post records the error; a later 2xx clears it; 404 on a patch (that message gone) is not recorded', () => {
    const gp = portal();
    gp.fakes.state.fetch = () => ({ code: 404, text: '{"message":"Unknown Message","code":10008}' });
    expect(gp.discordCall_('meals', 'patch', 'm1', { embeds: [] }).code).toBe(404);
    expect(gp.fakes.props.has('DISCORD_ERR_meals')).toBe(false);
    gp.fakes.state.fetch = () => ({ code: 404, text: '{"message":"Unknown Webhook","code":10015}' });
    expect(gp.discordCall_('meals', 'post', '', { embeds: [] }).code).toBe(404);
    expect(gp.fakes.props.get('DISCORD_ERR_meals')).toBe('404 2026-12-01 10:00');
    gp.fakes.state.fetch = () => ({ code: 200, text: '{"id":"m2"}' });
    gp.discordCall_('meals', 'post', '', { embeds: [] });
    expect(gp.fakes.props.has('DISCORD_ERR_meals')).toBe(false);
  });

  it('a fetch that throws with the address in its message: the thrown message holds no token', () => {
    const gp = portal();
    gp.fakes.state.fetch = () => {
      throw new Error('DNS error: ' + HOOK + '?wait=true');
    };
    let msg = '';
    try {
      gp.discordCall_('meals', 'post', '', { embeds: [] });
    } catch (e) {
      msg = e.message;
    }
    expect(msg).toMatch(/^Discord call failed \(category meals\): /);
    expect(msg).not.toContain(TOKEN);
    expect(msg).not.toContain('/api/webhooks/');
    expect(msg).not.toContain('123456789012345678');
    expect(gp.fakes.props.get('DISCORD_ERR_meals')).toBe('0 2026-12-01 10:00');
    expect(gp.fakes.props.get('DISCORD_ERR_meals')).not.toContain(TOKEN);
  });
});

describe('scrubDiscord_', () => {
  it('removes every webhook address and any saved token', () => {
    const gp = portal();
    const t = gp.scrubDiscord_(
      'a ' + HOOK + ' b https://discordapp.com/api/v10/webhooks/1/zzzzzzzzzzzz/messages/5?x=1 c ' + TOKEN + ' d discord.com%2Fapi%2Fwebhooks%2F123456789012345678%2F' + TOKEN
    );
    expect(t).not.toContain(TOKEN);
    expect(t).not.toContain('zzzzzzzzzzzz');
    expect(t).not.toContain('/api/webhooks/');
    expect(t).toMatch(/^a webhooks\/… b webhooks\/… c … d /);
  });

  it('runParts_ errors reach the Log and the alert email scrubbed', () => {
    const gp = portal();
    gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
    gp.logBegin_();
    let thrown = null;
    try {
      gp.runParts_('gpTenMinute', [['x', () => { throw new Error('boom ' + HOOK); }]]);
    } catch (e) {
      thrown = e;
    }
    gp.logFlush_();
    expect(thrown.message).not.toContain(TOKEN);
    // through runJob_: Log line and alert
    gp.fakes.state.fetch = () => {
      throw new Error('Address unavailable: ' + HOOK);
    };
    gp.runJob_('gpTenMinute', {}, () => gp.discordCall_('meals', 'post', '', {}));
    const log = JSON.stringify(gp.fakes.system.rowsOf('Log'));
    expect(log).toContain('Discord call failed');
    expect(log).not.toContain(TOKEN);
    expect(JSON.stringify(gp.fakes.mail.sent)).not.toContain(TOKEN);
  });

  it('runJob_ scrubs a raw error that never went through discordCall_', () => {
    const gp = portal();
    gp.runJob_('gpTenMinute', {}, () => {
      throw new Error('raw ' + HOOK);
    });
    const all = JSON.stringify(gp.fakes.system.rowsOf('Log')) + JSON.stringify(gp.fakes.mail.sent) + JSON.stringify(gp.fakes.system.rowsOf('Outbox'));
    expect(all).toContain('raw webhooks/…');
    expect(all).not.toContain(TOKEN);
  });
});
