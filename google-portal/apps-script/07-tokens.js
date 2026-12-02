/**
 * Tokens and leader links. Random 256-bit values, stored only as SHA-256 hex in the System
 * Sheet's Tokens tab, carried after # in page addresses and sent to the script only in POST
 * bodies. Kinds: cancel, withdraw and confirm (subject = sign-up id), me (subject = normalized
 * email; My sign-ups) and leader (subject = normalized email).
 */

/** Kinds where a new token replaces the subject's older ones (My sign-ups links). */
var SINGLE_TOKEN_KINDS = ['me'];

function isRawToken_(raw) {
  return typeof raw === 'string' && /^[0-9a-f]{64}$/.test(raw);
}

/** Leader tokens belong to a normalized email; other kinds compare their subject as text. */
function sameTokenSubject_(kind, a, b) {
  if (kind === 'leader') return normEmail(a) === normEmail(b);
  return String(a) === String(b);
}

/**
 * The leader's token rows to remove before a new one is added (2.8.1, decision 30): their expired
 * ones, and the least recently used live ones beyond LIMITS.leaderTokensPerLeader - 1, so that
 * with the new one at most LIMITS.leaderTokensPerLeader stay live. 2.12.1 (decision 41): a link's
 * Expires moves with its use (renewLeaderToken_), so least recently used = earliest Expires, then
 * earliest Created, then row order (the order they were made) within the same minute.
 */
function leaderTokensToDrop_(rows, subject, nowLocal) {
  var mine = [];
  rows.forEach(function (r, i) {
    if (r.Kind === 'leader' && sameTokenSubject_('leader', r.Subject, subject)) mine.push({ r: r, i: i });
  });
  var expired = [];
  var live = [];
  mine.forEach(function (x) {
    if (!x.r.Expires || x.r.Expires <= nowLocal) expired.push(x);
    else live.push(x);
  });
  live.sort(function (x, y) {
    var a = String(x.r.Expires || '');
    var b = String(y.r.Expires || '');
    if (a !== b) return a < b ? -1 : 1;
    a = String(x.r.Created || '');
    b = String(y.r.Created || '');
    if (a !== b) return a < b ? -1 : 1;
    return x.i - y.i;
  });
  var over = Math.max(0, live.length - (LIMITS.leaderTokensPerLeader - 1));
  return expired.concat(live.slice(0, over)).map(function (x) {
    return x.r;
  });
}

/**
 * Stores the hash and returns the raw token. A new My sign-ups link deletes that address's older
 * ones. A new leader token keeps the leader's other live ones, up to LIMITS.leaderTokensPerLeader
 * (2.8.1; 2.12.1: signed in on up to 10 devices, an 11th ends the least recently used one), and
 * clears their expired ones.
 */
function issueToken_(kind, subject, expiresLocal) {
  var raw = newToken_();
  withLock_(function () {
    var t = systemTab_(SYS_TAB.tokens);
    var now = nowLocal_();
    var drop = [];
    if (SINGLE_TOKEN_KINDS.indexOf(kind) >= 0) {
      drop = t.rows().filter(function (r) {
        return r.Kind === kind && String(r.Subject) === String(subject);
      });
    } else if (kind === 'leader') {
      drop = leaderTokensToDrop_(t.rows(), subject, now);
    }
    if (drop.length) t.removeMany(drop);
    t.append({ Hash: sha256Hex_(raw), Kind: kind, Subject: subject, Expires: expiresLocal, Created: now });
  });
  return raw;
}

/** {subject, expires}, or null when unknown, of another kind, or expired. */
function readToken_(raw, kind) {
  if (!isRawToken_(raw)) return null;
  // 2.10: looked up by its hash through the cross-call cache (tokenLookup_).
  var row = tokenLookup_(sha256Hex_(raw));
  if (!row || row.kind !== kind) return null;
  if (!row.expires || row.expires <= nowLocal_()) return null;
  return { subject: String(row.subject), expires: row.expires };
}

/** {kind, subject, expires, expired} for a raw token still in the Tokens tab, else null. */
function tokenRow_(raw) {
  if (!isRawToken_(raw)) return null;
  var row = tokenLookup_(sha256Hex_(raw));
  if (!row) return null;
  return { kind: row.kind, subject: row.subject, expires: row.expires, expired: !row.expires || row.expires <= nowLocal_() };
}

/** Removes a sign-up's cancel, withdraw and confirm links. */
function revokeSignupTokens_(signupId) {
  withLock_(function () {
    var t = systemTab_(SYS_TAB.tokens);
    t.removeMany(
      t.rows().filter(function (r) {
        return ['cancel', 'withdraw', 'confirm'].indexOf(r.Kind) >= 0 && String(r.Subject) === String(signupId);
      })
    );
  });
}

/**
 * A My sign-ups link for this address: it lasts until 30 days after the last date the address
 * signed up for (never less than 30 days from today) and replaces the address's older link.
 */
function issueMeToken_(email, signups, slotsById) {
  var e = normEmail(email);
  var last = todayLocal_();
  (signups || []).forEach(function (su) {
    var sl = slotsById[su['Slot id']];
    if (normEmail(su.Email) === e && sl && sl.Date > last) last = sl.Date;
  });
  return issueToken_('me', e, addDays(last, 30) + ' 23:59');
}

/** Removes every token of this kind for this subject (Sign out everywhere: all of a leader's). */
function revokeTokens_(kind, subject) {
  withLock_(function () {
    var t = systemTab_(SYS_TAB.tokens);
    t.removeMany(
      t.rows().filter(function (r) {
        return r.Kind === kind && sameTokenSubject_(kind, r.Subject, subject);
      })
    );
  });
}

/**
 * Removes exactly one leader token, the one this raw value hashes to (2.8.2: Sign out on this
 * device frees that device's slot of LIMITS.leaderTokensPerLeader). Nothing else is touched.
 */
function revokeLeaderToken_(raw) {
  if (!isRawToken_(raw)) return;
  var hash = sha256Hex_(raw);
  withLock_(function () {
    var t = systemTab_(SYS_TAB.tokens);
    t.removeMany(
      t.rows().filter(function (r) {
        return r.Kind === 'leader' && String(r.Hash) === hash;
      })
    );
  });
}

/**
 * The Leaders rows with an address (read-only). 2.10: from the cross-call cache (cachedRows_);
 * a write to the Leaders tab or a hand edit (gpOnSheetChange) forgets it.
 */
function leaders_() {
  return cachedRows_(TAB.leaders).filter(function (l) {
    return isEmail(l.Email);
  });
}

function leaderByEmail_(email) {
  var e = normEmail(email);
  var all = leaders_();
  for (var i = 0; i < all.length; i++) if (normEmail(all[i].Email) === e) return all[i];
  return null;
}

/**
 * The Leaders row for a leader link, only while that email is on the Leaders tab now. 2.12.1
 * (decision 41): every working use slides the link's life to LEADER_LINK_DAYS from now, written
 * at most once a day (renewLeaderToken_), so a saved leader page keeps working while it is used.
 */
function leaderFromLink_(raw) {
  var t = readToken_(raw, 'leader');
  if (!t) return null;
  var leader = leaderByEmail_(t.subject);
  if (!leader) return null;
  if (leaderLinkDue_(t.expires, nowLocal_())) renewLeaderToken_(sha256Hex_(raw));
  return leader;
}

/** now + LEADER_LINK_DAYS, as 'YYYY-MM-DD HH:mm' (a new or renewed leader link's expiry). */
function leaderLinkExpiry_(now) {
  return addDays(now.slice(0, 10), LEADER_LINK_DAYS) + now.slice(10);
}

/**
 * Whether a live leader link is due for renewal (2.12.1): its stored expiry is a real local
 * date-time, still ahead, and less than LEADER_LINK_DAYS - 1 days away (so at most once a day). A
 * blank or hand-typed expiry that is not a date-time never renews (readToken_ already ends it).
 */
function leaderLinkDue_(expires, now) {
  if (!isLocalDTStr_(expires) || expires <= now) return false;
  return expires < addDays(now.slice(0, 10), LEADER_LINK_DAYS - 1) + now.slice(10);
}

/**
 * Renews one leader link (2.12.1, decision 41): under the lock its row is found again by hash,
 * and only while it is still a live leader row that is still due (review 1: another call may have
 * renewed it while this one waited, so at most one write a day) is its Expires set to now +
 * LEADER_LINK_DAYS. A row signed out in the meantime is left gone (never re-created, nothing else
 * written). The new expiry, with the Subject read under the lock, then goes into the cross-call
 * cache under the stamps the lock's own writes left, so the next call needs no Tokens read; any
 * later write to Tokens (a revoke) bumps the stamp past it. The lock is waited for only
 * RENEW_LOCK_WAIT_MS, so a call never stalls behind a job. Never fails the call: an error only
 * skips the renewal, logged without any token material (a busy lock to the execution log only,
 * since a Log line would wait for the lock).
 */
function renewLeaderToken_(hash) {
  try {
    var expires = '';
    var subject = '';
    var renewed = withLock_(function () {
      // Read the stamps now so the lock's bumps of the Tokens stamp land in this run's memo and
      // tokenCachePut_ writes under exactly those (never under a stamp a later revoke made).
      cacheGens_();
      var now = nowLocal_();
      var t = systemTab_(SYS_TAB.tokens);
      var r = t.find('Hash', hash);
      if (!r || r.Kind !== 'leader' || !leaderLinkDue_(r.Expires, now)) return false;
      expires = leaderLinkExpiry_(now);
      subject = String(r.Subject);
      t.update(r, { Expires: expires });
      return true;
    }, RENEW_LOCK_WAIT_MS);
    if (renewed) tokenCachePut_(hash, { kind: 'leader', subject: subject, expires: expires });
  } catch (e) {
    if (e && e.gpBusy) {
      // Review 1: a Log line needs the lock too (its append waits LOCK_WAIT_MS), so a busy lock is
      // noted in the execution log only, and the call answers at once.
      try {
        console.log('leader link renew skipped | busy');
      } catch (e2) {
        // nothing more to do
      }
    } else {
      log_('leader link renew skipped', 'error');
    }
  }
}

/** '<hub_url>/<page>.html#k=…' when the hub is set, else '<web_app_url>?page=<page>#k=…'. */
function pageUrl_(s, page, hash) {
  var h = Object.keys(hash || {})
    .map(function (k) {
      return k + '=' + encodeURIComponent(hash[k]);
    })
    .join('&');
  var base = s.hub_url
    ? String(s.hub_url).replace(/\/+$/, '') + '/' + page + '.html'
    : String(s.web_app_url || '') + '?page=' + page;
  return base + (h ? '#' + h : '');
}

/**
 * A new leader link for this Leaders row (LEADER_LINK_DAYS). The emailed link, Send leader links,
 * Request a leader link and Google sign-in (2.8) all get theirs here and follow one rule (2.8.1):
 * the leader's other live links keep working, up to LIMITS.leaderTokensPerLeader, and a new one
 * beyond that ends the least recently used (2.12.1). Sign out everywhere (revokeTokens_) ends them
 * all.
 */
function issueLeaderToken_(leader) {
  return issueToken_('leader', normEmail(leader.Email), leaderLinkExpiry_(nowLocal_()));
}

function sendLeaderLink_(leader) {
  var raw = issueLeaderToken_(leader);
  var s = settings_();
  var t = tplLeaderLink_(s, leader, pageUrl_(s, 'leader', { k: raw }));
  return sendOrQueue_({ to: leader.Email, subject: t.subject, html: t.html, text: t.text, priority: 'normal' });
}

/** Sends a link for every ticked "Send leader link", unticks it and stamps "Link sent". */
function processLeaderLinkTicks_() {
  var t = serviceTab_(TAB.leaders);
  var n = 0;
  t.rows().forEach(function (l) {
    if (!isTicked(l['Send leader link'])) return;
    if (isEmail(l.Email)) {
      sendLeaderLink_(l);
      n++;
    }
    t.update(l, { 'Send leader link': false, 'Link sent': isEmail(l.Email) ? nowLocal_() : 'Not sent: check the email' });
  });
  return n;
}

/** Always the same answer; sends only to a Leaders-tab address, at most 3 times a day. */
function requestLeaderLink_(email) {
  var answer = { ok: true, message: TEXT.leaderLinkMessage };
  if (!isEmail(email)) return answer;
  var leader = leaderByEmail_(email);
  if (!leader) return answer;
  var e = normEmail(email);
  // 2.10 review: the count and its Log line together under the lock (a line logged under the lock
  // is written before the lock goes), so parallel requests can't get past the daily limit.
  var allowed = withLock_(function () {
    var today = todayLocal_();
    var count = logLines_()
      .filter(function (r) {
        return r.What === 'leader link requested' && String(r.Detail) === e && String(r.At).slice(0, 10) === today;
      }).length;
    if (rateCheck({ leaderLinksToday: count }, { perAddress: Infinity, perDay: Infinity, perPostMinute: Infinity, leaderLinks: LIMITS.leaderLinksPerAddressPerDay })) {
      return false;
    }
    log_('leader link requested', e);
    return true;
  });
  if (allowed) sendLeaderLink_(leader);
  return answer;
}
