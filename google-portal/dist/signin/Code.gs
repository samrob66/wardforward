// GENERATED FILE: do not edit. Built by google-portal/build.mjs from google-portal/signin-script/
// in the WardForward repository. This is the SIGN-IN project (a second Apps Script project, not the
// Service Sheet's script): it only asks Google which account the visitor is signed in with.
// To update: change those source files, run `npm run gp:build`, then in the sign-in project's
// editor select everything in Code.gs, paste this whole file over it, Save, and make a new version
// of its web app deployment (Deploy > Manage deployments > pencil > Version: New version > Deploy).

// ===== 00-signin.js =====

/**
 * Service Portal sign-in (2.8, decision 30). A SEPARATE Apps Script project from the Service
 * Sheet's script, deployed as a web app "Execute as: User accessing the web app" and "Who has
 * access: Anyone with Google account". Its only scope is userinfo.email: it asks Google which
 * account the visitor is signed in with, and nothing else. It reads no sheet, Drive, Gmail or
 * Forms, writes nothing and logs nothing.
 *
 * The page shows "Signed in as <email>." and a button that opens the ward's leader page with a
 * signed pass after # (never in a query string). The main script checks the pass (signature,
 * expiry, used once) and, for an address on the Leaders tab, issues an ordinary leader link.
 *
 * Script Properties (Project Settings > Script Properties), pasted by the owner:
 *   SIGNIN_SECRET    the secret from the Service Sheet (Service Portal > Show sign-in secret)
 *   LEADER_PAGE_URL  the leader page: the hub's leader.html, or <web app>/exec?page=leader
 *   SIGNIN_URL       this project's own web app address (ends in /exec), for "Use a different account"
 *
 * Source: google-portal/signin-script/ in the WardForward repository; Code.gs is generated.
 */

/** How long a pass works. The main script allows SIGNIN_SKEW seconds of clock difference. */
var PASS_SECONDS = 300;

/** The same notice as every portal page (General Handbook 38.8.21.2). Verbatim; do not reword. */
var SIGNIN_FOOTER =
  'This page is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.';

var ACCOUNT_CHOOSER = 'https://accounts.google.com/AccountChooser';

function doGet() {
  var email = '';
  try {
    email = String(Session.getActiveUser().getEmail() || '').trim();
  } catch (e) {
    email = '';
  }
  var secret = readSecret_();
  var leaderPage = leaderPageUrl_(readProp_('LEADER_PAGE_URL'));
  var signinUrl = readProp_('SIGNIN_URL');
  var view = { email: email, chooser: chooserUrl_(signinUrl), leaderPage: leaderPage, open: '', state: 'ok' };
  if (!secret || !leaderPage) view.state = 'notSetUp';
  else if (!email) view.state = 'blank';
  else view.open = leaderPage + '#pass=' + makePass_(email, secret, new Date().getTime(), newNonce_());
  return HtmlService.createHtmlOutput(signinPage_(view))
    .setTitle('Leader sign-in · Service Portal')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function readProp_(key) {
  var v = PropertiesService.getScriptProperties().getProperty(key);
  return v == null ? '' : String(v).trim();
}

/** The shared secret, or '' when it is missing or shorter than 32 characters (fails closed). */
function readSecret_() {
  var s = readProp_('SIGNIN_SECRET');
  return s.length >= 32 ? s : '';
}

/** An https leader page address without any # part, or '' when it isn't one. */
function leaderPageUrl_(v) {
  var u = String(v == null ? '' : v).trim().replace(/#.*$/, '');
  return u.length <= 500 && /^https:\/\/[^\s"'<>\\]+$/i.test(u) ? u : '';
}

/** A sign-in script's web app address: https://script.google.com/macros/s/<id>/exec (or /a/macros/<domain>/s/<id>/exec). */
function isSigninUrl_(v) {
  return /^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[A-Za-z0-9.-]+)\/s\/[A-Za-z0-9_-]+\/exec$/.test(String(v == null ? '' : v).trim());
}

/** Google's account chooser, coming back to the sign-in page (plain chooser without a valid address). */
function chooserUrl_(signinUrl) {
  var u = String(signinUrl == null ? '' : signinUrl).trim();
  return isSigninUrl_(u) ? ACCOUNT_CHOOSER + '?continue=' + encodeURIComponent(u) : ACCOUNT_CHOOSER;
}

/** Web-safe base64 without '=' padding, of a string (UTF-8) or of bytes. */
function b64url_(data) {
  var out = typeof data === 'string' ? Utilities.base64EncodeWebSafe(data, Utilities.Charset.UTF_8) : Utilities.base64EncodeWebSafe(data);
  return String(out).replace(/=+$/, '');
}

/** 32 bytes from two random UUIDs and the clock, hashed: web-safe, 43 characters. */
function newNonce_() {
  return b64url_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + ':' + Utilities.getUuid() + ':' + new Date().getTime(), Utilities.Charset.UTF_8));
}

/**
 * The pass: web-safe base64 of "email|exp|nonce" (exp in seconds, PASS_SECONDS from nowMs), then
 * ".", then the web-safe base64 HMAC-SHA256 of that first part with the secret.
 */
function makePass_(email, secret, nowMs, nonce) {
  var exp = Math.floor(nowMs / 1000) + PASS_SECONDS;
  var payload = b64url_(String(email) + '|' + exp + '|' + nonce);
  return payload + '.' + b64url_(Utilities.computeHmacSha256Signature(payload, secret, Utilities.Charset.UTF_8));
}

function escHtml_(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

var SIGNIN_CSS = [
  'body{margin:0;background:#eef0ed;color:#2c3a4a;font-family:Georgia,"Times New Roman",serif;line-height:1.5}',
  'main{max-width:560px;margin:0 auto;padding:24px 16px}',
  '.card{background:#fcfcfa;border:1px solid #d9dde3;border-radius:6px;padding:20px}',
  '.ward{margin:0;color:#8a7637;font-size:0.9rem;letter-spacing:0.04em;text-transform:uppercase}',
  'h1{margin:0 0 16px;padding-bottom:6px;border-bottom:1px solid #1d3557;color:#1d3557;font-weight:normal;font-size:1.5rem}',
  '.btn{display:block;text-align:center;min-height:48px;line-height:48px;padding:0 16px;border-radius:4px;background:#1d3557;color:#ffffff;text-decoration:none;font-size:1.1rem;margin:16px 0}',
  'a{color:#1d3557}',
  '.meta{color:#5b6776;font-size:0.92rem}',
  '.alert{background:#fbeae4;border:1px solid #e7c2b3;color:#a4472b;border-radius:4px;padding:10px 12px}',
  'footer{max-width:560px;margin:0 auto;padding:0 16px 24px;color:#5b6776;font-size:0.8rem}',
].join('\n');

/** The page. view: {state: 'ok' | 'blank' | 'notSetUp', email, open, chooser, leaderPage}. */
function signinPage_(view) {
  var p = [];
  var chooserLink = '<a href="' + escHtml_(view.chooser) + '" target="_top">Use a different account</a>';
  if (view.state === 'notSetUp') {
    if (view.email) p.push('<p>Signed in as <strong>' + escHtml_(view.email) + '</strong>.</p>');
    p.push('<p class="alert">Google sign-in isn\'t set up yet; use your emailed leader link.</p>');
    if (view.leaderPage) p.push('<p><a href="' + escHtml_(view.leaderPage) + '" target="_top">Open the leader page</a> to ask for one.</p>');
  } else if (view.state === 'blank') {
    p.push('<p class="alert">Google didn\'t tell us which account you\'re signed in with.</p>');
    p.push('<p>' + chooserLink + '</p>');
    p.push(
      '<p>Or use your emailed leader link: <a href="' + escHtml_(view.leaderPage) + '" target="_top">Open the leader page</a> and choose Email me a leader link.</p>'
    );
  } else {
    p.push('<p>Signed in as <strong>' + escHtml_(view.email) + '</strong>.</p>');
    p.push('<p><a class="btn" href="' + escHtml_(view.open) + '" target="_top">Open my leader page</a></p>');
    p.push('<p class="meta">The button works for 5 minutes. Not you? ' + chooserLink + '</p>');
  }
  return (
    '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="robots" content="noindex">\n<base target="_top">\n' +
    '<style>\n' + SIGNIN_CSS + '\n</style>\n</head>\n<body>\n<main>\n<div class="card">\n' +
    '<p class="ward">Service Portal</p>\n<h1>Leader sign-in</h1>\n' + p.join('\n') + '\n</div>\n</main>\n' +
    '<footer><p>' + escHtml_(SIGNIN_FOOTER) + '</p></footer>\n</body>\n</html>\n'
  );
}
