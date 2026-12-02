/**
 * Google sign-in (2.8, decision 30). A second, separate Apps Script project (google-portal/
 * signin-script/, "the sign-in project") asks Google which account the visitor is signed in with
 * (scope userinfo.email only) and opens the leader page with a signed pass after #:
 *
 *   pass = b64url("email|exp|nonce") + "." + b64url(HMAC-SHA256(that first part, SIGNIN_SECRET))
 *
 * (web-safe base64 without '=' padding, exp in seconds, a pass lasts SIGNIN_PASS_SECONDS). The
 * leader page removes it from the address bar at once and POSTs it here (action signin). Checks,
 * each failing closed with one plain message: the secret is set here; the signature (compared in
 * constant time); not expired (SIGNIN_SKEW_SECONDS of clock difference allowed; checked again
 * under the lock); the nonce never seen before (its SHA-256 kept in the Tokens tab, Kind signin,
 * until an hour after the pass expired, by the absolute time in Subject, under the lock); then a Leaders-tab address gets an ordinary leader link (issueLeaderToken_, the
 * same as an emailed one). The secret, the pass and the nonce are never logged, cached, counted,
 * emailed or answered.
 *
 * The secret lives only in Script Properties (SIGNIN_SECRET), here and in the sign-in project.
 */

var SIGNIN_CHOOSER = 'https://accounts.google.com/AccountChooser';
var SIGNIN_NONCE_KIND = 'signin';

/** A sign-in project's web app address: https://script.google.com/macros/s/<id>/exec (or /a/macros/<domain>/s/<id>/exec). */
function isSigninUrl_(v) {
  return /^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[A-Za-z0-9.-]+)\/s\/[A-Za-z0-9_-]+\/exec$/.test(String(v == null ? '' : v).trim());
}

/** Google's account chooser, coming back to the sign-in page (plain chooser without a valid address). */
function chooserUrl_(signinUrl) {
  var u = String(signinUrl == null ? '' : signinUrl).trim();
  return isSigninUrl_(u) ? SIGNIN_CHOOSER + '?continue=' + encodeURIComponent(u) : SIGNIN_CHOOSER;
}

/** Settings signin_url when it is a sign-in address, else ''. */
function signinUrlOf_(s) {
  var u = String((s && s.signin_url) == null ? '' : s.signin_url).trim();
  return isSigninUrl_(u) ? u : '';
}

/** {signinUrl, chooserUrl} when signin_url is set and valid, else {} (nothing to add). */
function signinLinks_(s) {
  var u = signinUrlOf_(s);
  return u ? { signinUrl: u, chooserUrl: chooserUrl_(u) } : {};
}

/** The shared secret from Script Properties, or '' when missing or under 32 characters. */
function signinSecret_() {
  var v = prop_('SIGNIN_SECRET');
  v = v == null ? '' : String(v).trim();
  return v.length >= 32 ? v : '';
}

/** Makes the secret once (64 hex characters, 256 bits) and returns it. Script Properties only. */
function ensureSigninSecret_() {
  var have = signinSecret_();
  if (have) return have;
  var secret = newToken_();
  setProp_('SIGNIN_SECRET', secret);
  return secret;
}

/**
 * true when a and b are the same text. Looks at every character of the longer one whatever the
 * first difference, so the time taken says nothing about how much of a signature was right.
 */
function safeEqual_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return a === b && typeof a === 'string';
  var n = Math.max(a.length, b.length);
  var diff = a.length ^ b.length;
  for (var i = 0; i < n; i++) diff |= (a.charCodeAt(i) | 0) ^ (b.charCodeAt(i) | 0);
  return diff === 0;
}

/** Web-safe base64 without '=' padding, of a string (UTF-8) or of bytes. */
function b64url_(data) {
  var out = typeof data === 'string' ? Utilities.base64EncodeWebSafe(data, Utilities.Charset.UTF_8) : Utilities.base64EncodeWebSafe(data);
  return String(out).replace(/=+$/, '');
}

/** The text inside web-safe base64 (padding put back), or null when it doesn't decode. */
function b64urlText_(s) {
  try {
    var padded = s + '===='.slice(0, (4 - (s.length % 4)) % 4);
    return Utilities.newBlob(Utilities.base64DecodeWebSafe(padded, Utilities.Charset.UTF_8)).getDataAsString('UTF-8');
  } catch (e) {
    return null;
  }
}

/**
 * Checks a pass with the secret at nowMs. Touches no data. Returns {ok: true, email, exp, nonce},
 * or {ok: false, why} with why 'notSetUp' (no secret), 'expired' or 'bad' (anything else).
 */
function verifyPass_(pass, secret, nowMs) {
  var bad = { ok: false, why: 'bad' };
  if (typeof secret !== 'string' || secret.trim().length < 32) return { ok: false, why: 'notSetUp' };
  if (typeof pass !== 'string' || pass.length > 1000 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(pass)) return bad;
  var dot = pass.indexOf('.');
  var payload = pass.slice(0, dot);
  var sig = pass.slice(dot + 1);
  var expected = b64url_(Utilities.computeHmacSha256Signature(payload, secret.trim(), Utilities.Charset.UTF_8));
  if (!safeEqual_(sig, expected)) return bad;
  var text = b64urlText_(payload);
  if (text === null) return bad;
  var j = text.lastIndexOf('|');
  var i = j > 0 ? text.lastIndexOf('|', j - 1) : -1;
  if (i <= 0) return bad;
  var email = text.slice(0, i);
  var expText = text.slice(i + 1, j);
  var nonce = text.slice(j + 1);
  if (!isEmail(email) || !/^\d{1,12}$/.test(expText) || !/^[A-Za-z0-9_-]{22,128}$/.test(nonce)) return bad;
  var exp = Number(expText);
  var nowS = Math.floor(Number(nowMs) / 1000);
  if (exp > nowS + SIGNIN_PASS_SECONDS + SIGNIN_SKEW_SECONDS) return bad; // no pass lasts that long
  if (exp < nowS - SIGNIN_SKEW_SECONDS) return { ok: false, why: 'expired' };
  return { ok: true, email: email, exp: exp, nonce: nonce };
}

function signinFail_(s, error) {
  var out = { ok: false, error: error };
  var links = signinLinks_(s);
  Object.keys(links).forEach(function (k) {
    out[k] = links[k];
  });
  return out;
}

/**
 * 'YYYY-MM-DD HH:mm' (ward time) of the first whole minute strictly after a moment in seconds.
 * Shown in a used pass's Expires for people reading the Tokens tab; the purge decides from the
 * absolute time in Subject (signinRowGone_), never from this local text.
 */
function localMinuteAfter_(seconds) {
  return Utilities.formatDate(new Date((Math.floor(seconds / 60) + 1) * 60000), wardTz_(), 'yyyy-MM-dd HH:mm');
}

/**
 * May this used-pass row (Kind signin) go now? Its Subject holds the absolute time it may go, in
 * seconds since 1970 (UTC): exp + skew + SIGNIN_KEEP_SECONDS, so a clock change (daylight saving
 * ending repeats a local hour) can never make it go early. A row without a number there (edited
 * by hand) falls back to its Expires text.
 */
function signinRowGone_(row, nowS, nowLocal) {
  var until = Number(row.Subject);
  if (String(row.Subject).trim() !== '' && isFinite(until) && until > 0) return until <= nowS;
  return !row.Expires || row.Expires <= nowLocal;
}

/** The per-minute counter key for a bucket ('SI_' well-signed passes, 'SIB_' bad ones). */
function signinMinuteKey_(prefix, nowS) {
  return prefix + Math.floor(nowS / 60);
}

/**
 * data: {pass}. {ok: true, k} (a leader link, the same as an emailed one), or {ok: false, error}
 * with signinUrl and chooserUrl when signin_url is set (2.12.1: the leader page no longer shows
 * the chooser, which Google ignores for web apps), and wrongAccount: true when the address is not
 * on the Leaders tab.
 */
function apiSignin_(data) {
  var s = settings_();
  var secret = signinSecret_();
  if (!secret) return signinFail_(s, TEXT.signinNotSetUp);
  // The signature first: it is cheap and touches no data. Only well-signed passes count toward the
  // ward's per-minute limit; bad ones have their own bucket, so junk can never lock leaders out.
  var v = verifyPass_(data && data.pass, secret, new Date().getTime());
  var nowS0 = Math.floor(new Date().getTime() / 1000);
  if (!v.ok && v.why !== 'expired') {
    if (v.why === 'notSetUp') return signinFail_(s, TEXT.signinNotSetUp);
    var badKey = signinMinuteKey_('SIB_', nowS0);
    if (readCount_(badKey) >= LIMITS.signinsPerMinute) return signinFail_(s, TEXT.signinTooMany);
    bumpCount_(badKey);
    return signinFail_(s, TEXT.signinBad);
  }
  var minuteKey = signinMinuteKey_('SI_', nowS0);
  if (readCount_(minuteKey) >= LIMITS.signinsPerMinute) return signinFail_(s, TEXT.signinTooMany);
  bumpCount_(minuteKey);
  if (!v.ok) return signinFail_(s, TEXT.signinExpired);
  var nonceHash = sha256Hex_('signin|' + v.nonce);
  var email = normEmail(v.email);
  var outcome = withLock_(function () {
    // One clock reading, taken under the lock, decides both the expiry and the purge: a pass that
    // waited for the lock past its expiry is refused before any row can go.
    var nowS = Math.floor(new Date().getTime() / 1000);
    if (v.exp < nowS - SIGNIN_SKEW_SECONDS) return 'expired';
    var t = systemTab_(SYS_TAB.tokens);
    var nowLocal = nowLocal_();
    var all = t.rows();
    var stale = all.filter(function (r) {
      return r.Kind === SIGNIN_NONCE_KIND && signinRowGone_(r, nowS, nowLocal);
    });
    if (stale.length) t.removeMany(stale);
    var seen = all.some(function (r) {
      return r.Kind === SIGNIN_NONCE_KIND && String(r.Hash) === nonceHash && stale.indexOf(r) < 0;
    });
    if (seen) return 'used';
    var until = v.exp + SIGNIN_SKEW_SECONDS + SIGNIN_KEEP_SECONDS;
    t.append({ Hash: nonceHash, Kind: SIGNIN_NONCE_KIND, Subject: String(until), Expires: localMinuteAfter_(until), Created: nowLocal });
    var dc = dayCounters_();
    var key = 'SI:' + addrTag_(email);
    if (dc.get(key) >= LIMITS.signinsPerAddressPerDay) return 'limit';
    dc.bump(key);
    return 'fresh';
  });
  if (outcome === 'expired') return signinFail_(s, TEXT.signinExpired);
  if (outcome === 'used') return signinFail_(s, TEXT.signinUsed);
  if (outcome === 'limit') return signinFail_(s, TEXT.signinDailyCap);
  var leader = leaderByEmail_(email);
  if (!leader) {
    log_('google sign-in: not on the leaders list', addrTag_(email));
    // 2.12.1: the leader page shows the "Wrong account?" note with this refusal.
    var refused = signinFail_(s, signinNotLeaderText_(clip(email, 254)));
    refused.wrongAccount = true;
    return refused;
  }
  var k = issueLeaderToken_(leader);
  log_('google sign-in', email);
  return { ok: true, k: k };
}

/** Public: where the leader page's Sign in with Google button goes ('' when not set up). */
function apiSigninInfo_() {
  var u = signinUrlOf_(settings_());
  return { ok: true, signinUrl: u, chooserUrl: u ? chooserUrl_(u) : '' };
}

/** Check health lines for Google sign-in. */
function signinHealthLines_(s) {
  var raw = String(s.signin_url == null ? '' : s.signin_url).trim();
  if (!raw) return [[true, 'Google sign-in not set up (optional).']];
  if (!isSigninUrl_(raw)) {
    return [[false, 'Settings signin_url is not a sign-in project address (https://script.google.com/macros/s/…/exec), so leaders see no Sign in with Google button. Fix it, or empty it.']];
  }
  if (!signinSecret_()) {
    return [[false, 'Google sign-in: signin_url is set but this script has no sign-in secret. Run Service Portal > Show sign-in secret and paste it into the sign-in project (setup section 12).']];
  }
  return [[true, 'Google sign-in set up (' + raw + '). Try it once after any change (setup section 12).']];
}

/** Service Portal > Show sign-in secret: the owner copies it into the sign-in project. */
function gpMenuShowSigninSecret() {
  var ui = menuStart_();
  if (!ui) return;
  var secret = ensureSigninSecret_();
  ui.alert(
    'Sign-in secret (keep it private)',
    'Copy this into the sign-in project: Project Settings (gear) > Script Properties > Add script property, ' +
      'Property SIGNIN_SECRET, Value:\n\n' + secret + '\n\nThen Save script properties. Never put it in a sheet or an email. ' +
      'See SETUP-GUIDE section 12.',
    ui.ButtonSet.OK
  );
}
