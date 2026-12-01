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
  if (n && !discordNameOk_(n)) n = '';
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
 * A category posts new opportunities to Discord only when all of these hold: Settings discord on,
 * its Discord box ticked, the row not Archived, and a webhook saved for it.
 */
function discordReady_(s, category) {
  return !!(s && s.discord && category && isTicked(category.Discord) && !isTicked(category.Archived) && discordHook_(category.Id));
}

/**
 * Whether a channel name as typed is safe to keep and show: never a webhook address (an easy
 * double paste into the name box), nor anything that looks like an address.
 */
function discordNameOk_(name) {
  var n = String(name == null ? '' : name).trim();
  return !(/:\/\//.test(n) || /webhooks\//i.test(n) || /webhooks%2F/i.test(n) || normDiscordHook_(n));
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
 * Discord's answer are read, never its text. For post and patch, a code of 400 or more is kept in
 * DISCORD_ERR_<cat> and a 2xx clears it (get, Check health's look, leaves it as it is; a 404 on a
 * patch is that message gone, not the channel, so it is not kept either). A fetch
 * that throws (no network, no permission, Google's quota) is thrown again as "Discord call failed
 * (category <cat>): <message without the address>" (post and patch record it as 0);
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
      if (method !== 'get') discordErr_(catId, 0);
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
  if (method === 'get') return { code: code, id: '', retryAfterMs: retryAfterMs };
  if (method === 'patch' && code === 404) return { code: code, id: '', retryAfterMs: 0 };
  if (code >= 400 || code < 200) discordErr_(catId, code);
  else if (prop_(DISCORD_ERR_PREFIX + catId) !== null) deleteProp_(DISCORD_ERR_PREFIX + catId);
  return { code: code, id: id, retryAfterMs: retryAfterMs };
}

// ---------- the message and the 10-minute job's discord part ----------

/** A claim (state posting) older than this is taken as a run that stopped before Discord answered. */
var DISCORD_CLAIM_MINUTES = 30;
var DISCORD_AUTO_BY = 'Discord auto-post';

/**
 * The Posts column Discord message, read: {cat, id, fp, state, at}, or null when blank or
 * unreadable. state: live (edited as spots fill); cancelled, ended, withdrawn (hidden or back to
 * Draft) or gone (deleted in Discord, or no message id): never edited again; skipped (open while its
 * category had a channel but was not ready): never posted; posting while a run sends the first
 * message.
 */
function discordState_(post) {
  var raw = String((post && post['Discord message']) == null ? '' : post['Discord message']).trim();
  if (!raw) return null;
  var o = null;
  try {
    o = JSON.parse(raw);
  } catch (e) {
    return null;
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  var str = function (v) {
    return String(v == null ? '' : v);
  };
  return { cat: str(o.cat), id: str(o.id), fp: str(o.fp), state: str(o.state), at: str(o.at) };
}

/** The column's text: {"cat", "id", "fp", "state"} (and "at" for a claim). Never a webhook. */
function discordStateText_(st) {
  var o = { cat: st.cat, id: st.id, fp: st.fp, state: st.state };
  if (st.at) o.at = st.at;
  return JSON.stringify(o);
}

/** A claim another run made more than DISCORD_CLAIM_MINUTES ago (or unreadable): free again. */
function discordStaleClaim_(st) {
  if (!st || st.state !== 'posting') return false;
  return !isLocalDTStr_(st.at) || minutesBetween_(st.at, nowLocal_()) > DISCORD_CLAIM_MINUTES;
}

/**
 * The spots line of a message, from Slots rows (today or later; Filled is what the counts part
 * just wrote). One date: "6 of 10 spots open" (each role open = Needed - Filled, never below 0;
 * a role with blank or 0 Needed is full, as on the post page and at sign-up). Several dates:
 * "Spots open on 4 of 6 dates". Nothing open: "Full, thank you!". No slots: ''.
 */
function spotsLine_(slots) {
  var byDate = {};
  (slots || []).forEach(function (sl) {
    var d = normDate(sl.Date);
    if (!d) return;
    var b = byDate[d] || (byDate[d] = { open: 0, needed: 0 });
    var needed = Math.max(0, Number(sl.Needed) || 0);
    b.needed += needed;
    b.open += Math.max(0, needed - (Number(sl.Filled) || 0));
  });
  var dates = Object.keys(byDate);
  if (!dates.length) return '';
  if (dates.length === 1) {
    var one = byDate[dates[0]];
    if (!one.open) return 'Full, thank you!';
    return one.open + ' of ' + one.needed + (one.needed === 1 ? ' spot open' : ' spots open');
  }
  var open = dates.filter(function (d) {
    return byDate[d].open > 0;
  }).length;
  return open ? 'Spots open on ' + open + ' of ' + dates.length + ' dates' : 'Full, thank you!';
}

/**
 * The message for a post: one embed (title linked to the public page, description, the category
 * Picture when it is a safe https image) and allowed_mentions {parse: []}. mode 'live': the Public
 * note (or the category's name), then "When:" with the dates from today on and the spots line
 * ("Sign-ups are closed." when Closed); 'cancelled' and 'ended' say so; 'withdrawn' (hidden from
 * the Serve page or back to Draft) says it is no longer available, with no link. Only what the
 * public post page shows: never Private details, Family emails, Coordinate with, meal fields or names.
 */
function discordEmbed_(s, post, slots, category, mode) {
  var title = String(post.Title == null ? '' : post.Title).trim();
  var embed = {};
  if (mode === 'cancelled') {
    embed.title = clip('Cancelled: ' + title, DISCORD_LIMITS.titleMax);
  } else if (mode === 'withdrawn') {
    embed.title = clip('No longer available: ' + title, DISCORD_LIMITS.titleMax);
  } else {
    embed.title = clip(title, DISCORD_LIMITS.titleMax);
  }
  var url = publicPostUrl_(s, post);
  // Withdrawn (hidden or back to Draft): no link to sign up.
  if (mode !== 'withdrawn' && /^https:\/\//i.test(url)) embed.url = url;
  if (mode === 'withdrawn') {
    embed.description = 'This opportunity is no longer available.';
  } else if (mode === 'cancelled') {
    embed.description = 'This opportunity was cancelled.';
  } else if (mode === 'ended') {
    embed.description = 'This opportunity has ended. Thank you!';
  } else {
    var today = todayLocal_();
    var ahead = (slots || []).filter(function (sl) {
      return normDate(sl.Date) >= today;
    });
    var parts = [];
    var note = shareNote_(post, category);
    if (note) parts.push(discordEscape_(note));
    var when = datesLine_(
      ahead.map(function (sl) {
        return sl.Date;
      })
    );
    if (when) {
      var spots = post.Status === POST_STATUS.closed ? 'Sign-ups are closed.' : spotsLine_(ahead);
      parts.push('When: ' + when + (spots ? '\n' + spots : ''));
    }
    embed.description = clip(parts.join('\n\n'), DISCORD_LIMITS.descMax);
  }
  var pic = categoryPicture_(category);
  if (pic) embed.image = { url: pic };
  return { embeds: [embed], allowed_mentions: { parse: [] } };
}

/** A short fingerprint of a message, kept so a message is edited only when its text would change. */
function discordFp_(payload) {
  return sha256Hex_(JSON.stringify(payload)).slice(0, 16);
}

/** Over: Status Past, or its last date is before today. */
function discordEnded_(post, slots, today) {
  if (post.Status === POST_STATUS.past) return true;
  var last = '';
  (slots || []).forEach(function (sl) {
    var d = normDate(sl.Date);
    if (d > last) last = d;
  });
  return !!last && last < today;
}

/**
 * What the discord part would do now, from one read of Posts and Slots (Categories cached), in
 * Posts order: [{kind: 'post'|'patch'|'skip', postId, cat, id, payload, fp, state}].
 *   post:  no Discord message yet, the category discordReady_, Status Open, Show on Serve on, a
 *          date today or later and an https public link;
 *   patch: a live message (through the hook of the category that posted it, whatever the switch,
 *          the box or the post's category say now) whose text would change, or that now says
 *          cancelled, ended or no longer available (then no more edits);
 *   skip:  no Discord message yet, open to members, its category has a channel saved but is not
 *          ready (box unticked, switch off or Archived): marked skipped, never posted.
 */
function discordPlan_() {
  var s = settings_();
  var today = todayLocal_();
  var slotsByPost = groupBy_(serviceTab_(TAB.slots).rows(), 'Post id');
  var catsById = indexBy_(categories_(), 'Id');
  var plan = [];
  serviceTab_(TAB.posts)
    .rows()
    .forEach(function (p) {
      var slots = slotsByPost[p['Post id']] || [];
      var cat = catsById[p.Category] || null;
      var st = discordState_(p);
      var raw = String(p['Discord message'] == null ? '' : p['Discord message']).trim();
      if (!raw || discordStaleClaim_(st)) {
        var upcoming = slots.some(function (sl) {
          return normDate(sl.Date) >= today;
        });
        if (p.Status !== POST_STATUS.open || !isShownOnServe_(p) || !upcoming || !cat) return;
        if (!discordReady_(s, cat)) {
          // D1 (Sam): open to members while its category has a channel but is switched off: marked
          // skipped for good, so unticking a box before publishing keeps this one off Discord.
          if (discordHook_(cat.Id)) plan.push({ kind: 'skip', postId: p['Post id'], cat: String(cat.Id) });
          return;
        }
        var payload = discordEmbed_(s, p, slots, cat, 'live');
        if (!payload.embeds[0].url) return;
        plan.push({ kind: 'post', postId: p['Post id'], cat: String(cat.Id), id: '', payload: payload, fp: discordFp_(payload), state: 'live' });
        return;
      }
      if (!st || st.state !== 'live' || !st.id || !st.cat) return;
      // Cancelled first, then ended, then withdrawn (D2, Sam: hidden or back to Draft), then an edit.
      var mode =
        p.Status === POST_STATUS.cancelled
          ? 'cancelled'
          : discordEnded_(p, slots, today)
            ? 'ended'
            : !isShownOnServe_(p) || p.Status === POST_STATUS.draft
              ? 'withdrawn'
              : 'live';
      var next = discordEmbed_(s, p, slots, cat, mode);
      var fp = discordFp_(next);
      if (mode === 'live' && fp === st.fp) return;
      plan.push({ kind: 'patch', postId: p['Post id'], cat: st.cat, id: st.id, payload: next, fp: fp, state: mode });
    });
  return plan;
}

/**
 * Writes a post's Discord message under the lock, from a fresh read of its row. fn(row, state)
 * returns the changes ({} or null: nothing written). Returns what fn returned.
 */
function discordWrite_(postId, fn) {
  return withLock_(function () {
    var t = serviceTab_(TAB.posts);
    var row = t.find('Post id', postId);
    if (!row) return null;
    var changes = fn(row, discordState_(row));
    if (changes && Object.keys(changes).length) t.update(row, changes);
    return changes;
  });
}

/** Takes back this run's claim on a post whose first message was not sent. */
function discordUnclaim_(postId) {
  try {
    discordWrite_(postId, function (row, st) {
      return st && st.state === 'posting' && !st.id ? { 'Discord message': '' } : null;
    });
  } catch (e) {
    // a claim left behind is free again after DISCORD_CLAIM_MINUTES
  }
}

/**
 * Carries out a plan: each call outside the lock, its post's state written under the lock right
 * after. A first message is claimed first (state posting, under the lock, from a fresh read of the
 * row), so a run that overlaps another never posts it twice ("discord duplicate skipped"). At most
 * DISCORD_LIMITS.callsPerRun calls; a 429 waits its retry_after once a run when that is at most
 * maxRetryAfterMs, else Discord work stops until the next run. A 404 on an edit: gone (no more
 * edits). A 401, 403 or 404 on a first message skips that category for the rest of the run. A
 * fetch that throws stops the run and is thrown (already scrubbed) to runParts_. Log lines carry
 * the category id and the HTTP status only. Returns the number of calls made.
 */
function discordRun_(plan) {
  var calls = 0;
  var slept = false;
  var noHookLogged = {};
  var deadCats = {};
  // Skips first: no Discord call, so they never wait behind the call cap.
  plan.forEach(function (x) {
    if (x.kind === 'skip') discordSkip_(x);
  });
  for (var i = 0; i < plan.length && calls < DISCORD_LIMITS.callsPerRun; i++) {
    var x = plan[i];
    if (x.kind === 'skip' || deadCats[x.cat]) continue;
    if (!discordHook_(x.cat)) {
      if (!noHookLogged[x.cat]) {
        noHookLogged[x.cat] = true;
        discordNoChannelLog_(x.cat);
      }
      continue;
    }
    if (x.kind === 'post' && !discordClaim_(x)) continue;
    var r;
    try {
      calls++;
      r = discordCall_(x.cat, x.kind, x.id, x.payload);
      if (r.code === 429 && !slept && r.retryAfterMs > 0 && r.retryAfterMs <= DISCORD_LIMITS.maxRetryAfterMs && calls < DISCORD_LIMITS.callsPerRun) {
        slept = true;
        Utilities.sleep(r.retryAfterMs);
        calls++;
        r = discordCall_(x.cat, x.kind, x.id, x.payload);
      }
    } catch (err) {
      if (x.kind === 'post') discordUnclaim_(x.postId);
      throw err;
    }
    discordAfter_(x, r, deadCats);
    if (r.code === 429) break;
  }
  return calls;
}

/** Marks a post skipped (under the lock, from a fresh read): only while its cell is empty or holds a stale claim. */
function discordSkip_(x) {
  discordWrite_(x.postId, function (row, st) {
    var raw = String(row['Discord message'] == null ? '' : row['Discord message']).trim();
    // A stale claim is replaced too: it may mean the first message went out, so never post it.
    if (raw && !discordStaleClaim_(st)) return null;
    return { 'Discord message': discordStateText_({ cat: x.cat, id: '', fp: '', state: 'skipped' }) };
  });
}

/**
 * "discord no channel" (a live message whose category's channel was removed) at most once a day
 * per category (Script Property DISCORD_NOCH_<cat> = the day it was last logged).
 */
function discordNoChannelLog_(catId) {
  var today = todayLocal_();
  if (prop_('DISCORD_NOCH_' + catId) === today) return;
  setProp_('DISCORD_NOCH_' + catId, today);
  log_('discord no channel', 'cat=' + catId);
}

/** Claims a post for its first message (under the lock); false when another run has it. */
function discordClaim_(x) {
  return !!discordWrite_(x.postId, function (row, st) {
    var raw = String(row['Discord message'] == null ? '' : row['Discord message']).trim();
    if (raw && !discordStaleClaim_(st)) {
      log_('discord duplicate skipped', 'cat=' + x.cat);
      return null;
    }
    return { 'Discord message': discordStateText_({ cat: x.cat, id: '', fp: '', state: 'posting', at: nowLocal_() }) };
  });
}

/** Records what one call did (under the lock) and logs it: category id and HTTP status only. */
function discordAfter_(x, r, deadCats) {
  var ok = r.code >= 200 && r.code < 300;
  var detail = 'cat=' + x.cat + ' status=' + r.code;
  if (x.kind === 'post') {
    if (ok && r.id) {
      discordWrite_(x.postId, function (row) {
        var changes = { 'Discord message': discordStateText_({ cat: x.cat, id: r.id, fp: x.fp, state: 'live' }) };
        // The Progress step is a plain record: ticked once here, a hand untick is left alone.
        var m = progressMap_(row);
        if (!(m.discord && typeof m.discord === 'object')) {
          m.discord = { by: DISCORD_AUTO_BY, at: nowLocal_() };
          changes.Progress = JSON.stringify(m);
        }
        return changes;
      });
      log_('discord posted', detail);
      return;
    }
    if (ok) {
      // Discord took it but gave no message id: it can't be edited, and posting again would make a
      // second message every run. Kept as gone (posted, no more edits).
      discordWrite_(x.postId, function () {
        return { 'Discord message': discordStateText_({ cat: x.cat, id: '', fp: x.fp, state: 'gone' }) };
      });
      log_('discord posted without id', detail);
      return;
    }
    discordUnclaim_(x.postId);
    log_('discord failed', detail);
    if (r.code === 401 || r.code === 403 || r.code === 404) deadCats[x.cat] = true;
    return;
  }
  if (ok) {
    discordWrite_(x.postId, function (row, st) {
      if (!st || st.id !== x.id) return null;
      return { 'Discord message': discordStateText_({ cat: x.cat, id: x.id, fp: x.fp, state: x.state }) };
    });
    log_('discord edited', detail);
  } else if (r.code === 404) {
    discordWrite_(x.postId, function (row, st) {
      if (!st || st.id !== x.id) return null;
      return { 'Discord message': discordStateText_({ cat: x.cat, id: x.id, fp: st.fp, state: 'gone' }) };
    });
    log_('discord gone', detail);
  } else {
    log_('discord failed', detail);
    if (r.code === 401 || r.code === 403) deadCats[x.cat] = true;
  }
}

/**
 * The 10-minute job's discord part (after counts, so Filled is fresh): posts each new opportunity
 * of a ready category once and edits live messages when their text would change. Nothing at all,
 * not even a Sheet read, while no category has a webhook saved. Returns the number of calls.
 */
function discordSync_() {
  if (!anyDiscordHook_()) return 0;
  return discordRun_(discordPlan_());
}
