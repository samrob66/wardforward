/**
 * Platform: the Google calls the tests replace with fakes (clock, tokens, hashing, lock, cache,
 * properties, mail). The tests fake the Google services themselves, not these functions.
 */

/**
 * Per-execution memo (settings, open spreadsheets, 2.10: tables, Script Properties, the mail
 * quota). Every entry point calls gpBegin_().
 */
var GP_MEMO_ = {};
var GP_LOCK_DEPTH_ = 0;
/**
 * 2.10: this execution's Log lines, written in one go (logBegin_ / logFlush_ in 06-mail.js).
 * null: log_ writes each line at once (menus, tests calling a function directly).
 */
var GP_LOG_ = null;

function gpBegin_() {
  GP_MEMO_ = {};
}

/**
 * Forgets every table this execution has read (2.10, decision 34), so the next tabOf_ reads its
 * headers and rows again. Called when the script lock is taken (withLock_), after headers change
 * (ensureTab_), and after a write through a table that is not the remembered one.
 */
function gpMemoDrop_() {
  GP_MEMO_.tables = {};
}

/** The ward's time zone: Settings time_zone, else the script's own. */
function wardTz_() {
  var tz = '';
  try {
    tz = typeof settings_ === 'function' ? settings_().time_zone : '';
  } catch (e) {
    tz = '';
  }
  return tz || Session.getScriptTimeZone();
}

/** 'YYYY-MM-DD HH:mm' in the ward's time zone. */
function nowLocal_() {
  return Utilities.formatDate(new Date(), wardTz_(), 'yyyy-MM-dd HH:mm');
}

function todayLocal_() {
  return nowLocal_().slice(0, 10);
}

/** 64 hex characters (256 bits) from two random UUIDs, hashed. */
function newToken_() {
  return sha256Hex_(Utilities.getUuid() + ':' + Utilities.getUuid() + ':' + new Date().getTime());
}

function sha256Hex_(s) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(s),
    Utilities.Charset.UTF_8
  );
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = (bytes[i] + 256) % 256;
    out += (b < 16 ? '0' : '') + b.toString(16);
  }
  return out;
}

/**
 * Runs fn under the script lock (waits up to LOCK_WAIT_MS, 10 s; waitMs, when given, instead:
 * 2.12.1's leader-link renewal waits RENEW_LOCK_WAIT_MS). Nested calls in one execution reuse the
 * lock. On timeout throws an error marked gpBusy, which the web entry points answer with
 * "Busy, please try again."
 */
function withLock_(fn, waitMs) {
  if (GP_LOCK_DEPTH_ > 0) {
    GP_LOCK_DEPTH_++;
    try {
      return fn();
    } finally {
      GP_LOCK_DEPTH_--;
    }
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(waitMs > 0 ? waitMs : LOCK_WAIT_MS)) {
    var err = new Error(TEXT.busy);
    err.gpBusy = true;
    throw err;
  }
  GP_LOCK_DEPTH_ = 1;
  // 2.10: rows and Script Properties read before the lock may be stale now; read them again.
  gpMemoDrop_();
  GP_MEMO_.props = null;
  GP_MEMO_.gens = null;
  try {
    return fn();
  } finally {
    // 2.10: Log lines written while the lock was held go out before it is let go, so a check
    // another run makes under the lock (e.g. "filled notice" once per post) always sees them.
    if (GP_LOG_ && GP_LOG_.locked) logWrite_();
    GP_LOCK_DEPTH_ = 0;
    // 2.9.1: write everything out before the next run gets the lock (Google's advice), so e.g. a
    // request column and its note added under the lock are what the next submit reads.
    try {
      SpreadsheetApp.flush();
    } catch (e) {
      // releasing the lock matters more
    }
    // 2.10: the second bump for every cached tab written under the lock (03b-cache.js), after the
    // flush and before the lock goes: the next run to take the lock never sees the old stamp.
    try {
      cacheBumpDirty_();
    } catch (e) {
      // the entries expire on their own
    }
    lock.releaseLock();
  }
}

/**
 * Any top-level function whose name doesn't end in _ can be called by a visitor of a page the
 * web app serves (google.script.run), running as the shared account. Timed jobs therefore run
 * only for one of this project's own triggers (the event's triggerUid, which a visitor can't
 * know) or for the owner running them in the editor.
 */
function calledByOwner_(e) {
  try {
    if (e && e.triggerUid) {
      var uid = String(e.triggerUid);
      var mine = ScriptApp.getProjectTriggers().some(function (t) {
        return String(t.getUniqueId()) === uid;
      });
      if (mine) return true;
    }
    // From the editor: only the Service Sheet's owner (the shared account). An editor of the
    // Sheet can open its script and press Run too, as themselves; that is refused. When Drive
    // reports no owner, the account the run uses must be the one pressing Run (the earlier rule).
    var active = normEmail(Session.getActiveUser().getEmail());
    if (!active || active !== normEmail(Session.getEffectiveUser().getEmail())) return false;
    var ownerUser = DriveApp.getFileById(serviceSs_().getId()).getOwner();
    var owner = ownerUser ? normEmail(ownerUser.getEmail()) : '';
    return !owner || owner === active;
  } catch (err) {
    return false;
  }
}

/**
 * Start of every Service Portal menu item. getUi() throws outside the Sheet (a web visitor),
 * so nothing happens before it. Then only the Service Sheet's owner (the shared account) may go
 * on, so files and triggers never end up owned by a person's own account. Returns the Ui, or
 * null when refused.
 */
function menuStart_() {
  var ui = SpreadsheetApp.getUi();
  gpBegin_();
  // 2.10: the owner may just have changed a tab by hand; every menu item reads it fresh.
  cacheBumpAll_();
  var me = normEmail(Session.getEffectiveUser().getEmail());
  var ownerUser = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId()).getOwner();
  var owner = ownerUser ? normEmail(ownerUser.getEmail()) : '';
  if (owner && owner !== me) {
    ui.alert(
      'The Service Portal menu works only for the account that owns this Service Sheet (' + owner + '). ' +
        'You are using it as ' + me + '. Open the Service Sheet in a browser window signed in only to that ' +
        'account (for example a private window where you sign in to just that account), then try again.'
    );
    return null;
  }
  return ui;
}

function cache_() {
  return CacheService.getScriptCache();
}

function props_() {
  return PropertiesService.getScriptProperties();
}

/**
 * Every Script Property, read once per execution (2.10, decision 34) and again after the lock is
 * taken. prop_ / setProp_ / deleteProp_ read and write through it.
 */
function propsAll_() {
  if (!GP_MEMO_.props) GP_MEMO_.props = props_().getProperties() || {};
  return GP_MEMO_.props;
}

/** One Script Property (null when unset). */
function prop_(key) {
  var all = propsAll_();
  return Object.prototype.hasOwnProperty.call(all, key) ? all[key] : null;
}

function setProp_(key, value) {
  props_().setProperty(key, String(value));
  if (GP_MEMO_.props) GP_MEMO_.props[key] = String(value);
}

function deleteProp_(key) {
  props_().deleteProperty(key);
  if (GP_MEMO_.props) delete GP_MEMO_.props[key];
}

/** Email left today, asked once per execution (2.10) and counted down by sendMailNow_. */
function mailQuota_() {
  if (typeof GP_MEMO_.quota !== 'number') GP_MEMO_.quota = MailApp.getRemainingDailyQuota();
  return GP_MEMO_.quota;
}

/**
 * Settings test_mail_only as the Settings tab holds it now (2.10 review): the test-mode switch is
 * a safety switch, so it is read from the sheet once per execution, never from the cross-call
 * cache, and turning it on by hand counts for the very next email.
 */
function liveTestMailOnly_() {
  if (typeof GP_MEMO_.testMailOnly !== 'string') {
    var v;
    try {
      v = settingsFromRows_(serviceTab_(TAB.settings).rows()).test_mail_only;
    } catch (e) {
      v = settings_().test_mail_only;
    }
    GP_MEMO_.testMailOnly = String(v == null ? '' : v);
  }
  return GP_MEMO_.testMailOnly;
}

/**
 * Settings test_mail_only, read (2.3.1, decision 21): {on, allow, catchAll, bad}. allow holds the
 * valid addresses (normalized), catchAll the first of them, bad the entries that aren't addresses.
 */
function testMailList_(raw) {
  var entries = splitList(raw);
  var allow = [];
  var bad = [];
  entries.forEach(function (e) {
    if (isEmail(e)) allow.push(normEmail(e));
    else bad.push(e);
  });
  return { on: entries.length > 0, allow: uniq_(allow), catchAll: allow.length ? normEmail(allow[0]) : '', bad: bad };
}

/**
 * Where an email goes under the test-mode switch: {to, subject, how}.
 *   - test_mail_only blank: as asked (how 'sent');
 *   - on: a listed address gets it as asked ('sent'); anyone else's goes to the first listed
 *     address with "[TEST for <address>] " in front of the subject ('redirected');
 *   - on with an entry that isn't an address: every email is redirected, listed or not (one
 *     already for the first address goes to it unchanged);
 *   - on with no valid address at all: nowhere ('dropped').
 * Decided both when an email is sent and when it is queued, so a queued email is already
 * addressed to the tester and turning test mode off can't send it to the real person.
 */
function testMailRoute_(to, subject) {
  var test = testMailList_(liveTestMailOnly_());
  if (!test.on) return { to: to, subject: subject, how: 'sent' };
  var original = normEmail(to);
  if (!test.catchAll) return { to: original, subject: subject, how: 'dropped' };
  if (original === test.catchAll || (!test.bad.length && test.allow.indexOf(original) >= 0)) return { to: to, subject: subject, how: 'sent' };
  return { to: test.catchAll, subject: '[TEST for ' + original + '] ' + subject, how: 'redirected' };
}

/**
 * Sends one email now. msg: {to, subject, html, text, name?, replyTo?}. This is the only code
 * that sends mail, so the test-mode switch here (testMailRoute_) covers every email. Returns
 * 'sent', 'redirected', or 'dropped' (test mode with no valid address: logged, nothing sent).
 */
function sendMailNow_(msg) {
  var route = testMailRoute_(msg.to, msg.subject);
  if (route.how === 'dropped') {
    log_('test mode: not sent (test_mail_only has no valid address)', route.to + ' | ' + msg.subject);
    return 'dropped';
  }
  var to = route.to;
  var subject = route.subject;
  var result = route.how;
  var opts = {
    to: to,
    subject: subject,
    htmlBody: msg.html,
    body: msg.text,
  };
  if (msg.name) opts.name = msg.name;
  if (msg.replyTo) opts.replyTo = msg.replyTo;
  MailApp.sendEmail(opts);
  if (typeof GP_MEMO_.quota === 'number') GP_MEMO_.quota--;
  return result;
}
