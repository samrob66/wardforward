/**
 * Web entry points. The web app is deployed "Execute as: Me" (the shared account) and "Who has
 * access: Anyone".
 *   GET  ?api=serve|post|ping   JSON for the hub pages
 *   GET  ?page=serve|post|confirm|leader|me   the same pages served by the script (fallback)
 *   POST (text/plain body holding JSON {action, ...})   every action that changes or reads private data
 *   gpApi(req)   the fallback pages' google.script.run channel
 * There is no Request Help page since 2.7 (decision 29): ?page=help and ?api=help are not found.
 * Google sign-in (2.8, decision 30): signin {pass} and signinInfo are POST actions like the rest,
 * so a pass never travels in a query string.
 */

var PAGE_TITLES = {
  serve: 'Service Opportunities',
  post: 'Service Opportunity',
  confirm: 'Your Sign-up',
  leader: 'Leader Page',
  me: 'My Sign-ups',
};

var POST_ACTIONS = [
  'signup',
  'tokenInfo',
  'cancel',
  'confirm',
  'withdraw',
  'me',
  'requestMeLink',
  'cancelMine',
  'resendConfirm',
  'requestLeaderLink',
  'whoami',
  'boot',
  'listPosts',
  'getPost',
  'savePost',
  'removeSignup',
  'signOutEverywhere',
  'signOutDevice',
  'deviceLink',
  'cancelPost',
  'cancelDate',
  'waiting',
  'decide',
  'bishopric',
  'volunteers',
  'needsHelp',
  'listVolunteers',
  'decideVolunteer',
  'preapproveCount',
  'preapproveAdd',
  'preapproveClear',
  'setProgress',
  'setShowOnServe',
  'listForms',
  'shareText',
  'signin',
  'signinInfo',
];

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  gpBegin_();
  var p = (e && e.parameter) || {};
  if (p.api === 'serve' || p.api === 'post') {
    return jsonOut_(dispatch_(p.api, { p: p.p }));
  }
  if (p.api === 'ping') return jsonOut_({ ok: true, at: nowLocal_(), build: GP_BUILD });
  if (p.page && PAGE_TITLES.hasOwnProperty(p.page) && GP_PAGES.hasOwnProperty(p.page)) {
    var s = settings_();
    var out = HtmlService.createHtmlOutput(renderPage_(p.page, s, true))
      .setTitle(PAGE_TITLES[p.page] + ' · ' + (s.ward_name || 'Ward'))
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
    // 2.10.2: this page runs inside Google's frame, so its own <link> tags never reach the
    // browser tab; setFaviconUrl does. A refusal from Google never stops the page.
    var icon = themeOf_(s).icon;
    if (icon) {
      try {
        out.setFaviconUrl(icon);
      } catch (e) {
        // At most once an hour (the 'job refused' pattern), not one Log append per page view.
        try {
          if (!cache_().get('refused_favicon')) {
            cache_().put('refused_favicon', '1', 3600);
            log_('favicon refused', clip(e && e.message ? e.message : e, 200));
          }
        } catch (e2) {
          // nothing more to do
        }
      }
    }
    return out;
  }
  return jsonOut_({ ok: false, error: TEXT.notFound });
}

function doPost(e) {
  gpBegin_();
  var data = null;
  try {
    data = JSON.parse(e && e.postData && e.postData.contents);
  } catch (err) {
    data = null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return jsonOut_({ ok: false, error: TEXT.badRequest });
  if (POST_ACTIONS.indexOf(data.action) < 0) return jsonOut_({ ok: false, error: TEXT.notFound });
  return jsonOut_(dispatch_(data.action, data));
}

/** The fallback pages call this through google.script.run. */
function gpApi(req) {
  gpBegin_();
  if (!req || typeof req !== 'object') return { ok: false, error: TEXT.badRequest };
  var a = req.action;
  if (a !== 'serve' && a !== 'post' && POST_ACTIONS.indexOf(a) < 0) return { ok: false, error: TEXT.notFound };
  // Round-trip through JSON so the page gets plain data (google.script.run refuses some values).
  return JSON.parse(JSON.stringify(dispatch_(a, req)));
}

/** Runs one action; never throws. Errors are logged and answered without details. */
function dispatch_(action, data) {
  data = data || {};
  var handlers = {
    serve: function () {
      return apiServe_();
    },
    post: function () {
      return apiPost_(data.p);
    },
    signup: function () {
      return apiSignup_(data);
    },
    tokenInfo: function () {
      return apiTokenInfo_(data);
    },
    cancel: function () {
      return apiCancel_(data);
    },
    confirm: function () {
      return apiConfirm_(data);
    },
    withdraw: function () {
      return apiWithdraw_(data);
    },
    me: function () {
      return apiMe_(data);
    },
    requestMeLink: function () {
      return apiRequestMeLink_(data);
    },
    cancelMine: function () {
      return apiCancelMine_(data);
    },
    resendConfirm: function () {
      return apiResendConfirm_(data);
    },
    requestLeaderLink: function () {
      return apiRequestLeaderLink_(data);
    },
    whoami: function () {
      return apiWhoami_(data);
    },
    boot: function () {
      return apiBoot_(data);
    },
    listPosts: function () {
      return apiListPosts_(data);
    },
    getPost: function () {
      return apiGetPost_(data);
    },
    savePost: function () {
      return apiSavePost_(data);
    },
    removeSignup: function () {
      return apiRemoveSignup_(data);
    },
    signOutEverywhere: function () {
      return apiSignOutEverywhere_(data);
    },
    signOutDevice: function () {
      return apiSignOutDevice_(data);
    },
    deviceLink: function () {
      return apiDeviceLink_(data);
    },
    cancelPost: function () {
      return apiCancelPost_(data);
    },
    cancelDate: function () {
      return apiCancelDate_(data);
    },
    waiting: function () {
      return apiWaiting_(data);
    },
    decide: function () {
      return apiDecide_(data);
    },
    bishopric: function () {
      return apiBishopric_(data);
    },
    volunteers: function () {
      return apiVolunteers_(data);
    },
    needsHelp: function () {
      return apiNeedsHelp_(data);
    },
    listVolunteers: function () {
      return apiListVolunteers_(data);
    },
    decideVolunteer: function () {
      return apiDecideVolunteer_(data);
    },
    preapproveCount: function () {
      return apiPreapproveCount_(data);
    },
    preapproveAdd: function () {
      return apiPreapproveAdd_(data);
    },
    preapproveClear: function () {
      return apiPreapproveClear_(data);
    },
    setProgress: function () {
      return apiSetProgress_(data);
    },
    setShowOnServe: function () {
      return apiSetShowOnServe_(data);
    },
    listForms: function () {
      return apiListForms_(data);
    },
    shareText: function () {
      return apiShareText_(data);
    },
    signin: function () {
      return apiSignin_(data);
    },
    signinInfo: function () {
      return apiSigninInfo_();
    },
  };
  if (!handlers.hasOwnProperty(action)) return { ok: false, error: TEXT.notFound };
  // 2.10: the call's Log lines go out in one append at the end (and on the error path).
  logBegin_();
  try {
    return runAction_(action, handlers[action]);
  } finally {
    logFlush_();
  }
}

/** dispatch_'s body: the upgrade check, then the handler; errors logged and answered plainly. */
function runAction_(action, handler) {
  try {
    ensureUpgraded_();
  } catch (e0) {
    log_('upgrade failed', clip(e0 && e0.message ? e0.message : e0, 300));
  }
  try {
    // When the phase 2 web app first answered: the end of the old web app's gap (migration).
    if (!prop_('PHASE2_WEB_AT')) setProp_('PHASE2_WEB_AT', nowLocal_());
  } catch (e1) {
    // not needed to answer
  }
  try {
    return handler();
  } catch (err) {
    if (err && err.gpBusy) return { ok: false, error: TEXT.busy };
    log_('api error', action + ' | ' + clip(err && err.message ? err.message : err, 300));
    var contact = '';
    try {
      contact = settings_().contact_email;
    } catch (e2) {
      contact = '';
    }
    return { ok: false, error: TEXT.genericError + (contact || 'the ward') + '.' };
  }
}

/** JSON for inside a <script>: no '<' so nothing can close the script tag. */
function jsonForScript_(v) {
  return JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}

/** Fills {{NAME}} placeholders: JSON inside <script> blocks, HTML-escaped everywhere else. */
function fillTemplate_(html, values) {
  var parts = html.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/i);
  return parts
    .map(function (part, i) {
      var inScript = i % 2 === 1;
      return part.replace(/\{\{([A-Z_]+)\}\}/g, function (m, name) {
        if (!values.hasOwnProperty(name)) return m;
        return inScript ? jsonForScript_(values[name]) : esc(values[name]);
      });
    })
    .join('');
}

// ---------- the ward's look (2.3, decision 20) ----------

var THEME_SERIF_FALLBACK = "Georgia, 'Times New Roman', serif";

/** An https picture address safe inside CSS url("…"): no quotes, spaces, brackets or backslashes. */
function isThemeImageUrl_(v) {
  var u = String(v == null ? '' : v).trim();
  return u.length <= 500 && /^https:\/\/[^\s"'()<>\\]+$/i.test(u);
}

/** A Help PDF address (2.12, decision 40): the same plain https rule as a theme picture. */
function isHelpPdfUrl_(v) {
  return isThemeImageUrl_(v);
}

function isThemeColour_(v) {
  return /^#[0-9a-fA-F]{6}$/.test(String(v == null ? '' : v).trim());
}

/** A Google Fonts family name: letters, digits and spaces, at most 40. */
function isThemeFont_(v) {
  var f = String(v == null ? '' : v).trim();
  return f.length > 0 && f.length <= 40 && /^[A-Za-z0-9 ]+$/.test(f);
}

/** WCAG contrast ratio of a #rrggbb colour against white. */
function contrastWithWhite_(hex) {
  var h = String(hex).replace('#', '');
  var lin = function (i) {
    var c = parseInt(h.substr(i, 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  var L = 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
  return 1.05 / (L + 0.05);
}

/**
 * The Settings theme, checked: {bg, accent, font, headingFont, problems}. A value that fails its
 * check is left out (today's look for that part) and named in problems (Check health).
 */
/**
 * theme_background_position (2.9.2): top, center or bottom (any case), or a percent from 0% to
 * 100% (whole or decimal); the vertical part of the band's background-position. '' otherwise.
 */
function themeBandPosition_(v) {
  var p = String(v == null ? '' : v).trim().toLowerCase();
  if (p === 'top' || p === 'center' || p === 'bottom') return p;
  var m = /^(\d{1,3}(?:\.\d{1,3})?)%$/.exec(p);
  if (m && Number(m[1]) <= 100) return m[1] + '%';
  return '';
}

/**
 * theme_background_fade (2.10, spec 5.5): a percent from 0 to 90 (whole or decimal, the % sign
 * optional), how strong the veil of the page colour over the band picture is. Blank is 0 (the
 * picture as it is); anything else is null (ignored, named by Check health).
 */
function themeBandFade_(v) {
  var p = String(v == null ? '' : v).trim();
  if (!p) return 0;
  var m = /^(\d{1,2}(?:\.\d{1,3})?)\s*%?$/.exec(p);
  if (!m || Number(m[1]) > 90) return null;
  return Number(m[1]);
}

/** The page colour (gp.css --gp-page, #eef0ed) as r, g, b: the veil over the band picture. */
var THEME_VEIL_RGB = '238, 240, 237';

function themeOf_(s) {
  var t = { bg: '', accent: '', font: '', headingFont: '', backgroundPosition: '', fade: 0, icon: '', leaderBanner: '', helpLeaderPdf: '', helpSettingsPdf: '', problems: [] };
  var val = function (k) {
    return String(s[k] == null ? '' : s[k]).trim();
  };
  var bg = val('theme_background_url');
  if (bg) {
    if (isThemeImageUrl_(bg)) t.bg = bg;
    else t.problems.push('theme_background_url must be a full https address of a picture (no spaces or quotes); it is ignored.');
  }
  // 2.10.2: the page icon, checked exactly like the background picture.
  var icon = val('theme_icon_url');
  if (icon) {
    if (isThemeImageUrl_(icon)) t.icon = icon;
    else t.problems.push('theme_icon_url must be a full https address of a picture (no spaces or quotes); it is ignored.');
  }
  // 2.11.1: the leader page's banner, checked exactly like the icon.
  var banner = val('leader_banner_url');
  if (banner) {
    if (isThemeImageUrl_(banner)) t.leaderBanner = banner;
    else t.problems.push('leader_banner_url must be a full https address of a picture (no spaces or quotes); it is ignored.');
  }
  // 2.12 (decision 40): Help's PDF links, checked like the pictures.
  [['leader_guide_url', 'helpLeaderPdf'], ['settings_manual_url', 'helpSettingsPdf']].forEach(function (p) {
    var u = val(p[0]);
    if (!u) return;
    if (isHelpPdfUrl_(u)) t[p[1]] = u;
    else t.problems.push(p[0] + ' must be a full https address (no spaces or quotes); it is ignored.');
  });
  var pos = val('theme_background_position');
  if (pos) {
    t.backgroundPosition = themeBandPosition_(pos);
    if (!t.backgroundPosition) t.problems.push('theme_background_position must be top, center, bottom or a percent from 0% to 100%; it is ignored.');
  }
  var fade = val('theme_background_fade');
  if (fade) {
    var f = themeBandFade_(fade);
    if (f === null) t.problems.push('theme_background_fade must be a percent from 0% to 90%; it is ignored.');
    else t.fade = f;
  }
  var accent = val('theme_accent');
  if (accent) {
    if (isThemeColour_(accent)) t.accent = accent.toLowerCase();
    else t.problems.push('theme_accent must be a colour like #2f5d50; it is ignored.');
  }
  ['theme_font', 'theme_heading_font'].forEach(function (k) {
    var f = val(k);
    if (!f) return;
    if (isThemeFont_(f)) t[k === 'theme_font' ? 'font' : 'headingFont'] = f;
    else t.problems.push(k + ' must be a Google Fonts family name (letters, digits and spaces, at most 40), e.g. Lora; it is ignored.');
  });
  return t;
}

/** The <link> and <style> that put the theme on a page ('' when nothing is set). */
function themeHead_(t) {
  var vars = [];
  // 2.5 (Hymnal): the picture is the band across the top of every page; text sits on paper below it.
  if (t.bg) vars.push('--gp-band: url("' + t.bg + '")');
  if (t.accent) {
    vars.push('--gp-accent: ' + t.accent);
    vars.push('--gp-bar: ' + t.accent);
    // Text colours only when the accent reads on white: 4.5:1, or 5.3:1 when the ward has a picture
    // (the rule from 2.3, kept as it was); a lighter accent stays decoration.
    if (contrastWithWhite_(t.accent) >= (t.bg ? 5.3 : 4.5)) {
      vars.push('--gp-link: ' + t.accent);
      vars.push('--gp-button: ' + t.accent);
    }
  }
  if (t.font) vars.push("--gp-font: '" + t.font + "', " + THEME_SERIF_FALLBACK);
  if (t.headingFont) vars.push("--gp-heading-font: '" + t.headingFont + "', " + THEME_SERIF_FALLBACK);
  if (!vars.length) return '';
  var families = uniq_([t.font, t.headingFont].filter(String));
  var link = families.length
    ? '<link rel="stylesheet" href="' +
      esc(
        'https://fonts.googleapis.com/css2?' +
          families
            .map(function (f) {
              return 'family=' + f.replace(/ /g, '+');
            })
            .join('&') +
          '&display=swap'
      ) +
      '">\n'
    : '';
  // 2.9.2: which part of the ward's picture the band shows (only with a picture; blank: the middle).
  var band = t.bg && t.backgroundPosition ? 'body::before { background-position: center ' + t.backgroundPosition + '; }\n' : '';
  // 2.10: a pale veil of the page colour over the ward's picture (theme_background_fade).
  if (t.bg && t.fade > 0) {
    var veil = 'rgba(' + THEME_VEIL_RGB + ', ' + Number((t.fade / 100).toFixed(5)) + ')';
    band += 'body::before { background-image: linear-gradient(' + veil + ', ' + veil + '), url("' + t.bg + '"); }\n';
  }
  return link + '<style id="gp-theme">\n:root {\n  ' + vars.join(';\n  ') + ';\n}\n' + band + '</style>\n';
}

/**
 * The page icon's <link> tags (2.10.2: browser tab and Add to Home Screen), or '' when there is
 * no (safe) icon, so a page without one is byte-identical to before.
 */
function iconHead_(t) {
  if (!t.icon) return '';
  var href = esc(t.icon);
  return '<link rel="icon" href="' + href + '">\n<link rel="apple-touch-icon" href="' + href + '">\n';
}

/** The banner across the top of the leader page (2.11.1, decision 39), or '' when none is set. */
function bannerHtml_(t, s) {
  if (!t.leaderBanner) return '';
  return '<img class="gp-leader-banner" src="' + esc(t.leaderBanner) + '" alt="' + esc(s.ward_name ? s.ward_name + ' leaders' : 'Leaders') + '">\n';
}

/** The banner's CSS (2.11.1): 4:1, full width, rounded like the category pictures, not printed. */
var BANNER_CSS =
  '<style id="gp-leader-banner-css">\n' +
  '.gp-leader-banner { display: block; width: 100%; aspect-ratio: 4 / 1; object-fit: cover; border-radius: 4px; margin: 0 0 0.8rem; }\n' +
  '@media print { .gp-leader-banner { display: none; } }\n' +
  '</style>\n';

/**
 * The breadcrumb's addresses (2.11.1): {home: hub_url as written (trimmed), serve: the hub's
 * serve.html}, or null when hub_url is blank or not a safe https address (isSafeHubLink_).
 */
function crumbsOf_(s) {
  var hub = String(s.hub_url == null ? '' : s.hub_url).trim();
  if (!hub || !isSafeHubLink_(hub)) return null;
  return { home: hub, serve: hub.replace(/\/+$/, '') + '/serve.html' };
}

/** The breadcrumb's last part on each hub page; confirm has none (its first part is all). */
var CRUMB_HERE = { serve: 'Service Opportunities', me: 'My sign-ups', leader: 'Leaders' };

/**
 * The breadcrumb back to the hub (2.11.1, decision 39) for a hub page, or '' when there is no
 * safe hub_url. Every value goes through esc. On post, the last part starts as the page's own
 * title and its inline script (CRUMBS_POST_SCRIPT) keeps it equal to #gp-title by textContent.
 */
function crumbsHtml_(name, s) {
  var c = crumbsOf_(s);
  if (!c || !GP_PAGES.hasOwnProperty(name) || !PAGE_TITLES.hasOwnProperty(name)) return '';
  var sep = '<span class="gp-crumb-sep" aria-hidden="true">›</span>';
  var items = ['<li><a href="' + esc(c.home) + '">' + esc(s.ward_name ? s.ward_name + ' links' : 'Home') + '</a></li>'];
  if (name === 'post') {
    items.push('<li>' + sep + '<a href="' + esc(c.serve) + '">Service Opportunities</a></li>');
    items.push('<li>' + sep + '<span id="gp-crumb-here" aria-current="page">' + esc(PAGE_TITLES.post) + '</span></li>');
  } else if (CRUMB_HERE.hasOwnProperty(name)) {
    items.push('<li>' + sep + '<span aria-current="page">' + esc(CRUMB_HERE[name]) + '</span></li>');
  }
  return '<nav class="gp-crumbs" aria-label="Breadcrumb"><ol>\n' + items.join('\n') + '\n</ol></nav>\n';
}

/** post's breadcrumb follows the opportunity's title, by textContent only (the title is a leader's text). */
var CRUMBS_POST_SCRIPT =
  "<script>(function () { var h = document.getElementById('gp-title'), c = document.getElementById('gp-crumb-here'); if (!h || !c || !window.MutationObserver) return; var sync = function () { c.textContent = h.textContent; }; new MutationObserver(sync).observe(h, { childList: true, characterData: true, subtree: true }); sync(); })();</script>";

/** The breadcrumb's CSS (2.11.1): one line, the last part shortens with an ellipsis, not printed. */
var CRUMBS_CSS =
  '<style id="gp-crumbs-css">\n' +
  '.gp-crumbs { margin: 0 0 0.6rem; font-size: 0.9rem; color: var(--gp-muted); }\n' +
  '.gp-crumbs ol { display: flex; list-style: none; margin: 0; padding: 0; white-space: nowrap; overflow: hidden; }\n' +
  '.gp-crumbs li { flex: none; }\n' +
  '.gp-crumbs li:last-child { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n' +
  '.gp-crumbs a { color: var(--gp-link); }\n' +
  '.gp-crumb-sep { margin: 0 0.4em; }\n' +
  // The leader page's column has no padding of its own (gp.css .gp-wrap.gp-app); line up with its header.
  '.gp-app > .gp-crumbs { padding: 0.75rem 1.25rem 0; }\n' +
  '@media print { .gp-crumbs { display: none; } }\n' +
  '</style>\n';

/**
 * html with markup (lines, each ending in a new line) inserted just before the page's first
 * <header class="gp-head, each line indented like the header. markup '' leaves html as it is.
 */
function insertBeforeHeader_(html, markup) {
  if (!markup) return html;
  return html.replace(/([ \t]*)(<header class="gp-head)/, function (m, indent, header) {
    var lines = markup.replace(/\n$/, '').split('\n');
    var out = '';
    for (var i = 0; i < lines.length; i++) out += indent + lines[i] + '\n';
    return out + indent + header;
  });
}

/** A page from GP_PAGES with the ward's values filled in, and the ward's look when set. */
function renderPage_(name, s, fallback) {
  var html = GP_PAGES[name];
  // Anchored at line starts (m): the same lines go, in one pass however long the page's lines (2.12).
  if (!s.preview_image_url) html = html.replace(/^[^\n]*\{\{PREVIEW_IMAGE\}\}[^\n]*\n/gm, '');
  // The theme goes in after the placeholders are filled, so nothing in it is ever read as one.
  var theme = themeOf_(s);
  var head = themeHead_(theme) + iconHead_(theme);
  var filled = fillTemplate_(html, {
    WARD_NAME: s.ward_name || '',
    WEB_APP_URL: s.web_app_url || '',
    CONTACT_EMAIL: s.contact_email || '',
    PREVIEW_IMAGE: s.preview_image_url || '',
    FALLBACK: !!fallback,
    PAGE_TITLE: PAGE_TITLES[name] || '',
    // 2.12: Help's PDF links (only the leader page has the placeholders), checked in themeOf_.
    HELP_LEADER_PDF: name === 'leader' ? theme.helpLeaderPdf : '',
    HELP_SETTINGS_PDF: name === 'leader' ? theme.helpSettingsPdf : '',
  });
  // 2.11.1: the breadcrumb back to the hub, then (leader only) the banner, drawn here like the
  // theme so Make hub files carries them, each with its own <style> only when it is set (blank:
  // the page is byte-identical).
  var top = crumbsHtml_(name, s);
  if (top) {
    head += CRUMBS_CSS;
    // post's crumb follows the title; its script runs once the <h1 id="gp-title"> exists.
    if (name === 'post') {
      filled = filled.replace(/<\/header>/, function (m) {
        return m + '\n  ' + CRUMBS_POST_SCRIPT;
      });
    }
  }
  if (name === 'leader') {
    var banner = bannerHtml_(theme, s);
    if (banner) {
      top += banner;
      head += BANNER_CSS;
    }
  }
  filled = insertBeforeHeader_(filled, top);
  if (!head) return filled;
  return filled.replace('</head>', function () {
    return head + '</head>';
  });
}

/** A short link as host/path only (no scheme), or '' when blank. */
function bareShortLink_(u) {
  return String(u == null ? '' : u)
    .trim()
    .replace(/^https?:\/\//i, '');
}

/** A bare short link safe inside the QR button's onclick: host and path characters only. */
function isQrSafeShortLink_(bare) {
  return /^[A-Za-z0-9.-]+(\/[A-Za-z0-9._~\/-]*)?$/.test(bare);
}

/**
 * An https link safe both as an href and inside the QR button's onclick string: host, path and
 * a plain query only (no quotes, spaces, backslashes or angle brackets).
 */
function isSafeHubLink_(u) {
  return /^https:\/\/[A-Za-z0-9.-]+(\/[A-Za-z0-9._~\/-]*)?(\?[A-Za-z0-9._~=&%-]*)?$/.test(String(u == null ? '' : u));
}

/**
 * The hub section snippet (2.9, decision 31), in the hub page's own card markup. The Ways to
 * serve card: a blank or unsafe short link loses its Show QR Code button and short-link line (the
 * 2.5.1 rule); its link to serve.html stays. The Christmas card (giving: hubGiving_(s).card, or
 * null) is left out entirely when there is none; otherwise it is written hidden, with the giving
 * form's link and the two dates for its inline script to decide by the visitor's own date.
 */
function renderHubSections_(s, giving) {
  if (giving === undefined) giving = hubGiving_(s).card;
  var html = GP_HUB_SECTIONS;
  var serve = bareShortLink_(s.serve_short_link);
  if (!serve || !isQrSafeShortLink_(serve)) {
    serve = '';
    html = html
      .replace(/[ \t]*<button class="qr-btn"[^>]*\{\{SERVE_SHORT_LINK\}\}[\s\S]*?<\/button>\n?/, '')
      .replace(/[ \t]*<div class="tiny-url">\{\{SERVE_SHORT_LINK\}\}<\/div>\n?/, '');
  }
  if (!giving) html = html.replace(/[ \t]*<!-- BEGIN Christmas card[\s\S]*?<!-- END Christmas card -->\n?/, '');
  if (!s.ward_name) html = html.replace('Ways to serve in {{WARD_NAME}}', 'Ways to serve');
  return fillTemplate_(html, {
    WARD_NAME: s.ward_name || '',
    SERVE_SHORT_LINK: serve,
    GIVING_LINK: giving ? giving.link : '',
    GIVING_LINK_BARE: giving ? bareShortLink_(giving.link) : '',
    XMAS_FROM: giving ? giving.from : '',
    XMAS_TO: giving ? giving.to : '',
  });
}
