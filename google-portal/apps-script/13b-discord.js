/**
 * Discord (2.11, decision 38): one auto-posted message per opportunity in a category that has a
 * Discord channel, edited as spots fill.
 *
 * A webhook address is a password: anyone holding it can post in that channel. It lives ONLY in
 * the Script Property DISCORD_HOOK_<category id> (the channel's name as people know it in
 * DISCORD_NAME_<id>, the last error as "<code> <yyyy-MM-dd HH:mm>" in DISCORD_ERR_<id>), never in
 * a Sheet, the Log, the Outbox, an email, the cache, Check health or an answer. Every Discord
 * request goes through discordCall_, which reads only the message id and retry_after from an
 * answer, and every error text that could hold an address passes through scrubDiscord_.
 */

var DISCORD_HOOK_PREFIX = 'DISCORD_HOOK_';
var DISCORD_NAME_PREFIX = 'DISCORD_NAME_';
var DISCORD_ERR_PREFIX = 'DISCORD_ERR_';
var DISCORD_HOSTS = ['discord.com', 'discordapp.com', 'ptb.discord.com', 'canary.discord.com'];

/**
 * A webhook address as typed, checked: https://<a Discord host>/api/[v<N>/]webhooks/<digits>/<token>,
 * with any query string and trailing slash dropped and the host in lower case. null when it is
 * anything else.
 */
function normDiscordHook_(raw) {
  var s = String(raw == null ? '' : raw).trim();
  var m = /^https:\/\/([A-Za-z0-9.-]+)\/api\/(v\d{1,3}\/)?webhooks\/(\d{1,25})\/([A-Za-z0-9_-]{1,200})\/?(\?[^#\s]*)?$/.exec(s);
  if (!m) return null;
  var host = m[1].toLowerCase();
  if (DISCORD_HOSTS.indexOf(host) < 0) return null;
  return 'https://' + host + '/api/' + (m[2] || '') + 'webhooks/' + m[3] + '/' + m[4];
}

/** The saved webhook address for a category ('' when none). */
function discordHook_(catId) {
  return String(prop_(DISCORD_HOOK_PREFIX + catId) || '');
}

/** The channel's name as people know it (e.g. #relief-society), '' when none was given. */
function discordChannelName_(catId) {
  return String(prop_(DISCORD_NAME_PREFIX + catId) || '');
}

/** Saves a category's (already checked) webhook and channel name; forgets its last error. */
function setDiscordHook_(catId, url, name) {
  setProp_(DISCORD_HOOK_PREFIX + catId, url);
  var n = clip(String(name == null ? '' : name).trim(), 100);
  if (n) setProp_(DISCORD_NAME_PREFIX + catId, n);
  else if (prop_(DISCORD_NAME_PREFIX + catId) !== null) deleteProp_(DISCORD_NAME_PREFIX + catId);
  if (prop_(DISCORD_ERR_PREFIX + catId) !== null) deleteProp_(DISCORD_ERR_PREFIX + catId);
}

/** Removes a category's webhook, channel name and last error. */
function clearDiscordHook_(catId) {
  [DISCORD_HOOK_PREFIX, DISCORD_NAME_PREFIX, DISCORD_ERR_PREFIX].forEach(function (p) {
    if (prop_(p + catId) !== null) deleteProp_(p + catId);
  });
}

/** Whether any category has a webhook saved (no Sheet read). */
function anyDiscordHook_() {
  var all = propsAll_();
  return Object.keys(all).some(function (k) {
    return k.indexOf(DISCORD_HOOK_PREFIX) === 0 && all[k];
  });
}

/**
 * A category posts new opportunities to Discord only when all three hold: Settings discord on, its
 * Discord box ticked, and a webhook saved for it.
 */
function discordReady_(s, category) {
  return !!(s && s.discord && category && isTicked(category.Discord) && discordHook_(category.Id));
}

/**
 * Removes webhook addresses from a text: any ".../webhooks/<digits>/<token>..." (also URL-encoded)
 * becomes "webhooks/…", and (unless noProps) any saved token found on its own becomes "…".
 * noProps: only the patterns (log_ uses it, so a Log line never reads the Script Properties).
 */
function scrubDiscord_(text, noProps) {
  var out = String(text == null ? '' : text)
    .replace(/\S*webhooks\/\d+\/[A-Za-z0-9_.\-]+\S*/gi, 'webhooks/…')
    .replace(/\S*webhooks%2F\d+%2F[A-Za-z0-9_.\-]+\S*/gi, 'webhooks/…');
  if (noProps) return out;
  var all = {};
  try {
    all = propsAll_();
  } catch (e) {
    all = {};
  }
  Object.keys(all).forEach(function (k) {
    if (k.indexOf(DISCORD_HOOK_PREFIX) !== 0) return;
    var token = String(all[k] || '').split('/').pop();
    if (token && token.length >= 8) out = out.split(token).join('…');
  });
  return out;
}

/** Records a category's last Discord error as "<code> <yyyy-MM-dd HH:mm>" (code and time only). */
function discordErr_(catId, code) {
  setProp_(DISCORD_ERR_PREFIX + catId, Number(code || 0) + ' ' + nowLocal_());
}

/**
 * The one way to call Discord. method 'post' (a new message: <hook>?wait=true, so the message id
 * comes back), 'patch' (edit message messageId: <hook>/messages/<id>) or 'get' (the webhook itself,
 * for Check health). payload: the message (post, patch); allowed_mentions is always {parse: []},
 * so a message never pings anyone. Returns {code, id, retryAfterMs}: only those two fields of
 * Discord's answer are read, never its text. A code of 400 or more is kept in DISCORD_ERR_<cat>; a
 * 2xx clears it. A fetch that throws (no network, no permission, Google's quota) is thrown again
 * as "Discord call failed (category <cat>): <message without the address>" and recorded as 0;
 * err.gpDiscordAuth is set when it is a missing permission.
 */
function discordCall_(catId, method, messageId, payload) {
  var hook = discordHook_(catId);
  if (!hook) throw new Error('Discord call failed (category ' + catId + '): no channel set');
  var url = method === 'post' ? hook + '?wait=true' : method === 'patch' ? hook + '/messages/' + encodeURIComponent(String(messageId)) : hook;
  var opts = { method: method, muteHttpExceptions: true, followRedirects: false };
  if (method === 'post' || method === 'patch') {
    var body = {};
    Object.keys(payload || {}).forEach(function (k) {
      body[k] = payload[k];
    });
    body.allowed_mentions = { parse: [] };
    opts.contentType = 'application/json';
    opts.payload = JSON.stringify(body);
  }
  var res;
  try {
    res = UrlFetchApp.fetch(url, opts);
  } catch (e) {
    var raw = String(e && e.message ? e.message : e);
    try {
      discordErr_(catId, 0);
    } catch (e2) {
      // the error itself matters more
    }
    var err = new Error('Discord call failed (category ' + catId + '): ' + clip(scrubDiscord_(raw), 200));
    err.gpDiscordAuth = /permission|authori[sz]/i.test(raw);
    throw err;
  }
  var code = Number(res.getResponseCode()) || 0;
  var j = null;
  try {
    j = JSON.parse(res.getContentText() || 'null');
  } catch (e3) {
    j = null;
  }
  var id = code >= 200 && code < 300 && j && typeof j === 'object' && j.id != null ? String(j.id) : '';
  var retryAfterMs = 0;
  if (code === 429) {
    var ra = j && typeof j === 'object' ? Number(j.retry_after) : NaN;
    retryAfterMs = isFinite(ra) && ra > 0 ? Math.ceil(ra * 1000) : 0;
  }
  if (code >= 400 || code < 200) discordErr_(catId, code);
  else if (prop_(DISCORD_ERR_PREFIX + catId) !== null) deleteProp_(DISCORD_ERR_PREFIX + catId);
  return { code: code, id: method === 'get' ? '' : id, retryAfterMs: retryAfterMs };
}
