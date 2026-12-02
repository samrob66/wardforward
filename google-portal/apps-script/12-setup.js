/**
 * The Service Portal menu in the Service Sheet. Run everything signed in as the shared account,
 * which owns every file, form, script and trigger.
 */

var JOB_HANDLERS = ['gpTenMinute', 'gpHourly', 'gpDaily', 'gpOnRequestSubmit', 'gpOnSheetChange', 'gpOnRequestEdit'];
/** Google allows 20 triggers per user per script (Install triggers stays within it). */
var TRIGGER_LIMIT = 20;
var HUB_FOLDER_NAME = 'Hub files (copy to the hub)';
/** Hub files an older version made that Make hub files now moves to the Trash (2.7: help.html). */
var RETIRED_HUB_FILES = ['help.html'];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Service Portal')
    .addItem('Set up', 'gpMenuSetUp')
    .addItem('Sync sharing', 'gpMenuSyncSharing')
    .addItem('Install triggers', 'gpMenuInstallTriggers')
    .addItem('Make hub files', 'gpMenuMakeHubFiles')
    .addItem('Send leader links now', 'gpMenuSendLeaderLinks')
    .addItem('Check health', 'gpMenuCheckHealth')
    .addItem("Discord: set a category's channel…", 'gpMenuDiscordSet')
    .addItem('Discord: list channels', 'gpMenuDiscordList')
    .addItem('Show sign-in secret', 'gpMenuShowSigninSecret')
    .addToUi();
}

function ui_() {
  return SpreadsheetApp.getUi();
}

function tzMismatchLine_(s) {
  var scriptTz = Session.getScriptTimeZone();
  if (!s.time_zone || s.time_zone === scriptTz) return '';
  return (
    'The script time zone is ' + scriptTz + ' but Settings says ' + s.time_zone + '. ' +
    'Fix it: Extensions > Apps Script > Project Settings (gear) > Time zone > ' + s.time_zone + '.'
  );
}

function ensurePortalFolder_(serviceSs) {
  var id = prop_('PORTAL_FOLDER_ID');
  var folder = null;
  if (id) {
    try {
      folder = DriveApp.getFolderById(id);
      if (folder.isTrashed()) folder = null;
    } catch (e) {
      folder = null;
    }
  }
  if (!folder) {
    folder = DriveApp.createFolder('Service Portal');
    setProp_('PORTAL_FOLDER_ID', folder.getId());
    DriveApp.getFileById(serviceSs.getId()).moveTo(folder);
  }
  return folder;
}

function ensureSystemSheet_(s, folder) {
  var id = prop_('SYSTEM_ID');
  var sys = null;
  if (id) {
    try {
      sys = SpreadsheetApp.openById(id);
    } catch (e) {
      sys = null;
    }
  }
  if (!sys) {
    sys = SpreadsheetApp.create(s.ward_name + ' – Service System (private)');
    DriveApp.getFileById(sys.getId()).moveTo(folder);
    setProp_('SYSTEM_ID', sys.getId());
  }
  gpEnsureSystemTabs_(sys);
  GP_MEMO_.systemSs = sys;
  return sys;
}

/** Service Portal > Set up. Re-runnable: never duplicates a folder, form or file. */
function gpMenuSetUp() {
  if (!menuStart_()) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  setProp_('SERVICE_ID', ss.getId());
  gpEnsureTabs_(ss);
  if (!prop_('PHASE2_AT')) setProp_('PHASE2_AT', nowLocal_());
  var migrated = migratePhase1Volunteers_(true);
  var s = settings_();
  if (!s.ward_name || !s.time_zone || !s.contact_email) {
    ui_().alert('Fill in Settings (ward name, time zone, contact email) and the Leaders tab, then run Set up again.');
    return;
  }
  try {
    Utilities.formatDate(new Date(), s.time_zone, 'yyyy');
  } catch (e) {
    ui_().alert('The time_zone in Settings is not a time zone Google knows. Use a name like America/Denver, then run Set up again.');
    return;
  }
  var folder = ensurePortalFolder_(ss);
  ensureSystemSheet_(s, folder);
  setProp_('SCHEMA_VERSION', GP_VERSION);
  ensureSigninSecret_(); // 2.8: once; shown only by Service Portal > Show sign-in secret
  var problems = [];
  var made = buildRequestForms_(s, categories_(), problems);
  var lines = ['Set up is done.'];
  if (migrated) lines.push('Volunteers from before phase 2 marked Approved: ' + migrated + '.');
  // 2.9.1: a form that exists is never changed (its title and description are the ward's).
  lines.push(made.length ? 'New request forms: ' + made.join(', ') + '.' : 'Request forms: already made.');
  var formLines = formLinkLines_();
  if (formLines.length) lines.push(formLines.join('\n'));
  if (problems.length) lines.push('Problems: ' + problems.join(' '));
  var tz = tzMismatchLine_(s);
  if (tz) lines.push('Time zone: ' + tz);
  lines.push('Next: deploy the web app, paste its address into Settings web_app_url, then run Install triggers and Sync sharing.');
  lines.push('Google sign-in (optional): Service Portal > Show sign-in secret gives the secret to paste into the sign-in project (setup section 12).');
  cacheBumpAll_(); // 2.10: nothing cached from before Set up is used again
  ui_().alert(lines.join('\n\n'));
}

// ---------- sharing ----------

function listPermissions_(fileId) {
  var out = [];
  var token = null;
  do {
    var opts = { fields: 'nextPageToken,permissions(id,type,role,emailAddress)', pageSize: 100 };
    if (token) opts.pageToken = token;
    var res = Drive.Permissions.list(fileId, opts);
    (res.permissions || []).forEach(function (p) {
      out.push(p);
    });
    token = res.nextPageToken;
  } while (token);
  return out;
}

function removePermission_(fileId, permId) {
  if (typeof Drive.Permissions.remove === 'function') Drive.Permissions.remove(fileId, permId);
  else Drive.Permissions['delete'](fileId, permId);
}

/**
 * Makes a file's or folder's sharing match desired ({email: role}). Share emails are off. Link
 * sharing ("anyone") and domain sharing are removed. Per-address failures go into problems.
 */
function applySharing_(fileId, desired, owner, label, problems) {
  var perms = listPermissions_(fileId);
  var current = {};
  var ids = {};
  perms.forEach(function (p) {
    if ((p.type === 'user' || p.type === 'group') && p.emailAddress) {
      current[normEmail(p.emailAddress)] = p.role;
      ids[normEmail(p.emailAddress)] = p.id;
    } else if (p.role !== 'owner') {
      try {
        removePermission_(fileId, p.id);
      } catch (e) {
        problems.push(label + ': could not turn off ' + p.type + ' sharing (' + clip(e.message, 120) + ').');
      }
    }
  });
  var diff = sharingDiff(current, desired, owner);
  diff.add.forEach(function (a) {
    try {
      Drive.Permissions.create({ role: a.role, type: 'user', emailAddress: a.email }, fileId, { sendNotificationEmail: false });
    } catch (e) {
      problems.push(label + ': could not share with ' + a.email + ' (' + clip(e.message, 120) + ').');
    }
  });
  diff.change.forEach(function (c) {
    try {
      Drive.Permissions.update({ role: c.role }, fileId, ids[c.email]);
    } catch (e) {
      problems.push(label + ': could not change ' + c.email + ' (' + clip(e.message, 120) + ').');
    }
  });
  diff.remove.forEach(function (email) {
    try {
      removePermission_(fileId, ids[email]);
    } catch (e) {
      problems.push(label + ': could not remove ' + email + ' (' + clip(e.message, 120) + ').');
    }
  });
  return diff;
}

/** Script-written tabs: only the owner may edit (no warning-only). */
function protectScriptTabs_(ss) {
  var me = Session.getEffectiveUser();
  PROTECTED_TABS.forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) return;
    var existing = sh.getProtections(SpreadsheetApp.ProtectionType.SHEET);
    var p = existing.length ? existing[0] : sh.protect();
    p.setDescription('Written by the Service Portal script. Do not type here.');
    p.setWarningOnly(false);
    p.addEditor(me);
    p.removeEditors(p.getEditors());
    if (p.canDomainEdit()) p.setDomainEdit(false);
  });
}

/**
 * Settings sheet_viewers (2.12.1, decision 41): {emails, bad}. emails: the valid addresses,
 * normalized, each once; bad: every other entry, each once, clipped to 80 characters. Read only by
 * Sync sharing and Check health (never by leaders_(): they are not leaders).
 */
function sheetViewers_(s) {
  var emails = [];
  var bad = [];
  splitList(s && s.sheet_viewers).forEach(function (v) {
    if (isEmail(v)) {
      var e = normEmail(v);
      if (emails.indexOf(e) < 0) emails.push(e);
    } else {
      var b = clip(v, 80);
      if (bad.indexOf(b) < 0) bad.push(b);
    }
  });
  return { emails: emails, bad: bad };
}

/** The sheet_viewers problem line, or '' when every entry is an address. */
function sheetViewersProblem_(viewers) {
  return viewers.bad.length ? 'sheet_viewers: skipped, not email addresses: ' + viewers.bad.join(', ') + '.' : '';
}

/** Service Portal > Sync sharing. */
function gpMenuSyncSharing() {
  if (!menuStart_()) return;
  var owner = normEmail(Session.getEffectiveUser().getEmail());
  var leaders = leaders_();
  var problems = [];
  var summary = [];

  // Decision 14: the whole bishopric (Bishopric ticked) edits the Service Sheet. Its editors can
  // also edit the bound script, which can open every request sheet; the bishopric reads the
  // confidential requests anyway. Other ward council members view it.
  var sheetWant = {};
  leaders.forEach(function (l) {
    if (isTicked(l.Bishopric) || isTicked(l['Ward council'])) sheetWant[normEmail(l.Email)] = 'reader';
  });
  bishopricEmails(leaders).forEach(function (e) {
    sheetWant[e] = 'writer';
  });
  var leaderCount = Object.keys(sheetWant).length;
  // 2.12.1 (decision 41): Settings sheet_viewers view the Service Sheet (and nothing else) and are
  // kept by every sync. A leader's own role wins, and the owner is never touched.
  var s = settings_();
  var viewers = sheetViewers_(s);
  var kept = 0;
  viewers.emails.forEach(function (e) {
    if (e === owner || sheetWant.hasOwnProperty(e)) return;
    sheetWant[e] = 'reader';
    kept++;
  });
  var d = applySharing_(serviceSs_().getId(), sheetWant, owner, 'Service Sheet', problems);
  summary.push(
    'Service Sheet: ' + leaderCount + ' people (the bishopric edits; other ward council members view); ' +
      d.add.length + ' added, ' + d.change.length + ' changed, ' + d.remove.length + ' removed.'
  );
  if (String(s.sheet_viewers == null ? '' : s.sheet_viewers).trim()) summary.push('Extra viewers (sheet_viewers): ' + kept + ' kept.');
  var viewersProblem = sheetViewersProblem_(viewers);

  var cats = indexBy_(categories_(), 'Id');
  systemTab_(SYS_TAB.requestFiles)
    .rows()
    .forEach(function (f) {
      var cat = cats[f['Category id']];
      if (!cat || !f['Folder id']) return;
      var want = {};
      requestReaders(cat, leaders).forEach(function (e) {
        want[e] = 'writer';
      });
      applySharing_(f['Folder id'], want, owner, 'Requests – ' + cat.Name, problems);
      summary.push('Requests – ' + cat.Name + ': ' + Object.keys(want).length + ' people.');
      var notify = requestNotifyList(cat, leaders);
      if (notify.dropped.length) {
        problems.push(
          cat.Name + ' Notify: these get no request email, because they cannot open its folder or are not email addresses: ' +
            notify.dropped.join(', ') + '. Fix Notify in Categories (blank = everyone who can open the folder).'
        );
      }
    });

  problems = problems.concat(notifyBishopProblems_(categories_(), leaders));
  if (viewersProblem) problems.push(viewersProblem);
  applySharing_(systemSs_().getId(), {}, owner, 'System Sheet', problems);
  applySharing_(portalFolder_().getId(), {}, owner, 'Service Portal folder', problems);
  summary.push('System Sheet and Service Portal folder: only this account.');
  protectScriptTabs_(serviceSs_());
  summary.push('Protected tabs: ' + PROTECTED_TABS.join(', ') + '.');
  if (problems.length) {
    summary.push('');
    summary.push('Problems (a person without a Google account cannot be given a file; ask them to make a free Google account with that address, or change their email in Leaders):');
    summary = summary.concat(problems);
  }
  cacheBumpAll_(); // 2.10
  ui_().alert(summary.join('\n'));
  return problems;
}

/**
 * One line per request kind (not archived) whose Notify names Bishop while no Leaders row has
 * Calling Bishop (any case): the bishop would get no request email. (An empty Coordinators list
 * behind Notify Coordinators is intended and not reported.)
 */
function notifyBishopProblems_(categories, leaders) {
  var haveBishop = leaders.some(function (l) {
    return String(l.Calling == null ? '' : l.Calling).trim().toLowerCase() === 'bishop';
  });
  if (haveBishop) return [];
  var out = [];
  categories.forEach(function (c) {
    if (c.Kind !== CATEGORY_KIND.request || isTicked(c.Archived)) return;
    var says = splitList(c.Notify).some(function (e) {
      return String(e).trim().toLowerCase() === 'bishop';
    });
    if (says) {
      out.push(
        c.Name + ' Notify says Bishop, but no Leaders row has Calling Bishop, so the bishop gets no request email. ' +
          "Type Bishop in the bishop's Calling in Leaders, or change Notify in Categories."
      );
    }
  });
  return out;
}

// ---------- triggers ----------

/**
 * Service Portal > Install triggers. Replaces this project's portal triggers. 2.10 (review round
 * 1): Google allows TRIGGER_LIMIT triggers per account for a script, so it first counts the room
 * left (other triggers of this project included) and makes them in priority order: the three timed
 * jobs, the two change triggers, the request form triggers (kinds not Archived first), then the
 * Make opportunity triggers. What doesn't fit (or Google refuses) is left out and named.
 */
function gpMenuInstallTriggers() {
  if (!menuStart_()) return;
  var s = settings_();
  var tz = s.time_zone || Session.getScriptTimeZone();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (JOB_HANDLERS.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  var room = Math.max(0, TRIGGER_LIMIT - ScriptApp.getProjectTriggers().length);
  var files = systemTab_(SYS_TAB.requestFiles).rows();
  var formFiles = formFilesInOrder_(files);
  var edits = requestEditFiles_(files);
  var plan = [
    { kind: 'timed', label: 'the 10-minute job', make: function () { ScriptApp.newTrigger('gpTenMinute').timeBased().everyMinutes(10).create(); } },
    { kind: 'timed', label: 'the hourly job', make: function () { ScriptApp.newTrigger('gpHourly').timeBased().everyHours(1).create(); } },
    { kind: 'timed', label: 'the 2 am job', make: function () { ScriptApp.newTrigger('gpDaily').timeBased().everyDays(1).atHour(2).inTimezone(tz).create(); } },
    // 2.10 (decision 34): a hand edit to either spreadsheet forgets the cached Settings, Leaders,
    // Categories and tokens at once (gpOnSheetChange).
    { kind: 'change', label: 'the Service Sheet change trigger', make: function () { ScriptApp.newTrigger('gpOnSheetChange').forSpreadsheet(serviceSs_().getId()).onChange().create(); } },
    { kind: 'change', label: 'the System Sheet change trigger', make: function () { ScriptApp.newTrigger('gpOnSheetChange').forSpreadsheet(systemSs_().getId()).onChange().create(); } },
  ];
  formFiles.forEach(function (f) {
    plan.push({ kind: 'form', label: requestKindName_(f), make: function () { ScriptApp.newTrigger('gpOnRequestSubmit').forForm(f['Form id']).onFormSubmit().create(); } });
  });
  // 2.10 (spec 5.1): Make opportunity makes its draft at once (the hourly job covers the rest).
  edits.forEach(function (f) {
    plan.push({ kind: 'edit', label: requestKindName_(f), make: function () { ScriptApp.newTrigger('gpOnRequestEdit').forSpreadsheet(String(f['Sheet id'])).onEdit().create(); } });
  });
  var made = { timed: 0, change: 0, form: 0, edit: 0 };
  var left = { timed: [], change: [], form: [], edit: [] };
  var refused = '';
  plan.forEach(function (p) {
    if (room <= 0) {
      left[p.kind].push(p.label);
      return;
    }
    try {
      p.make();
      made[p.kind]++;
      room--;
    } catch (e) {
      // Google's own limit (or any refusal): nothing more is tried, and this one is named.
      refused = clip(e && e.message ? e.message : e, 150);
      room = 0;
      left[p.kind].push(p.label);
    }
  });
  setProp_('INSTALLED_AT', nowLocal_());
  var text =
    'Triggers installed: ' +
    (made.timed === 3 ? 'every 10 minutes, hourly, daily at 2 am' : made.timed + ' of the 3 timed jobs') + ', ' +
    made.form + ' request form trigger(s)' + (left.form.length ? ' of ' + formFiles.length : '') + ', ' +
    (made.change === 2 ? '2 change triggers (Service Sheet and System Sheet)' : made.change + ' of the 2 change triggers') +
    ', and ' + made.edit + ' Make opportunity trigger(s).';
  if (left.edit.length) {
    text +=
      ' ' + left.edit.length + ' request sheet(s) got no Make opportunity trigger (Google allows ' + TRIGGER_LIMIT + ' triggers): ' + left.edit.join(', ') +
      '. The hourly job makes their drafts instead.';
  }
  var must = left.timed.concat(left.change);
  if (must.length) text += ' LEFT OUT (Google allows ' + TRIGGER_LIMIT + ' triggers): ' + must.join(', ') + '. The portal does not work properly without them.';
  if (left.form.length) {
    text +=
      ' LEFT OUT (Google allows ' + TRIGGER_LIMIT + ' triggers): the request form trigger(s) for ' + left.form.join(', ') +
      '. Answers to those forms stay in the form, not filed and with no notice, until a trigger files them. Archive the request kinds you no longer use (Categories Archived, and turn off Accepting responses in their form), then run Install triggers again.';
  }
  if (refused) text += ' Google refused a trigger: ' + refused;
  ui_().alert(text);
}

/** The request files with a form, kinds not Archived first (Install triggers' order). */
function formFilesInOrder_(files) {
  var cats = indexBy_(categories_(), 'Id');
  var withForm = (files || []).filter(function (f) {
    return f['Form id'];
  });
  var live = withForm.filter(function (f) {
    return !(cats[f['Category id']] && isTicked(cats[f['Category id']].Archived));
  });
  return live.concat(
    withForm.filter(function (f) {
      return live.indexOf(f) < 0;
    })
  );
}

/** A request file's kind, as leaders know it (its Categories Name, else its Id). */
function requestKindName_(f) {
  var c = categoryById_(f['Category id']);
  return String((c && c.Name) || f['Category id'] || '?');
}

/** Request files whose kind has an Opportunity category (and a sheet): each gets gpOnRequestEdit. */
function requestEditFiles_(files) {
  var cats = indexBy_(categories_(), 'Id');
  return (files || []).filter(function (f) {
    return f['Sheet id'] && hasOpportunityCategory_(cats[f['Category id']]);
  });
}

// ---------- hub files ----------

/** Days in each month (February 29 allowed), for month-day Settings. */
var MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** 'MM-DD' from '11-15', '1-6', '12/25' or a Date cell Sheets made of it; '' when not a month-day. */
function monthDay_(v) {
  if (isDateObj_(v)) return normDate(v).slice(5);
  var m = /^(\d{1,2})[-\/](\d{1,2})$/.exec(String(v == null ? '' : v).trim());
  if (!m) return '';
  var mo = Number(m[1]);
  var d = Number(m[2]);
  if (mo < 1 || mo > 12 || d < 1 || d > MONTH_DAYS[mo - 1]) return '';
  return pad2_(mo) + '-' + pad2_(d);
}

/**
 * When the hub's Christmas card may show (2.9, decision 31): Settings christmas_card_from and
 * christmas_card_to, month-day, inclusive (to before from runs past New Year). Both empty: off.
 * A bad or lone empty value uses that key's default and adds a Check health line.
 * Returns {on, from, to, problems}.
 */
function christmasWindow_(s) {
  var blank = function (v) {
    return v === undefined || v === null || String(v).trim() === '';
  };
  var keys = ['christmas_card_from', 'christmas_card_to'];
  if (blank(s.christmas_card_from) && blank(s.christmas_card_to)) return { on: false, from: '', to: '', problems: [] };
  var problems = [];
  var dates = keys.map(function (key, i) {
    var def = settingDefault_(key);
    if (blank(s[key])) {
      problems.push('Settings ' + key + ' is empty but ' + keys[1 - i] + ' is not, so ' + def + ' is used. Fill in both, or empty both for no Christmas card on the hub.');
      return def;
    }
    var md = monthDay_(s[key]);
    if (md) return md;
    problems.push('Settings ' + key + ': "' + clip(String(s[key]), 40) + '" is not a month-day like 11-15, so ' + def + ' is used. Fix it, or empty both Christmas dates for no card.');
    return def;
  });
  return { on: true, from: dates[0], to: dates[1], problems: problems };
}

/**
 * The hub's Christmas card, without opening the form: the christmas-giving row (a request kind,
 * not Archived; On Serve page plays no part) with a form, and the dates. Returns
 * {source: {formId, from, to} or null, why: '' or the reason there is none}.
 */
function hubGivingSource_(s) {
  var w = christmasWindow_(s);
  if (!w.on) return { source: null, why: 'Settings christmas_card_from and christmas_card_to are empty.' };
  var c = categoryById_(GIVING_ID);
  if (!c || c.Kind !== CATEGORY_KIND.request) return { source: null, why: 'there is no christmas-giving request row in Categories.' };
  if (isTicked(c.Archived)) return { source: null, why: 'the christmas-giving row is Archived.' };
  var f = null;
  try {
    f = systemTab_(SYS_TAB.requestFiles).find('Category id', GIVING_ID);
  } catch (e) {
    f = null;
  }
  if (!f || !f['Form id']) return { source: null, why: 'the christmas-giving form is not made yet (run Set up).' };
  return { source: { formId: String(f['Form id']), from: w.from, to: w.to }, why: '' };
}

/**
 * hubGivingSource_ plus the giving form's link (the short forms.gle link when Google gives one,
 * as on the Forms tab). Returns {card: {link, formId, from, to} or null, source, why}: source
 * without a card means a card was due but its form couldn't be opened or its link used.
 */
function hubGiving_(s) {
  var g = hubGivingSource_(s);
  if (!g.source) return { card: null, source: null, why: g.why };
  var link = '';
  try {
    link = formPublicUrl_(g.source.formId);
  } catch (e) {
    return { card: null, source: g.source, why: 'its form could not be opened (' + clip(e && e.message ? e.message : e, 120) + ').' };
  }
  if (!isSafeHubLink_(link)) return { card: null, source: g.source, why: 'its form link is not a plain https address.' };
  return { card: merge_({ link: link }, g.source), source: g.source, why: '' };
}

/**
 * Script property: what the last Make hub files wrote for the Christmas card. formId|from|to (a
 * card); nocard|formId|from|to (a card was due but couldn't be made); none (no card was due; also
 * what 2.9 before review round 2 wrote for both kinds of no card).
 */
var HUB_XMAS_PROP = 'HUB_XMAS';
var HUB_XMAS_NOCARD = 'nocard|';

function hubXmasStamp_(card) {
  return card ? [card.formId, card.from, card.to].join('|') : 'none';
}

/** The stamp Make hub files keeps for hubGiving_'s answer. */
function hubXmasMadeStamp_(giving) {
  if (giving.card) return hubXmasStamp_(giving.card);
  return giving.source ? HUB_XMAS_NOCARD + hubXmasStamp_(giving.source) : 'none';
}

/**
 * Check health's line on the hub file's Christmas card: null until Make hub files has run (2.9+)
 * or when there is no card made and none expected; else [ok, text]. Compares the form id and the
 * dates (not the link, which Google may shorten differently), so a remade giving form shows.
 */
function hubXmasLine_(s) {
  var made = prop_(HUB_XMAS_PROP);
  if (!made) return null;
  var src = hubGivingSource_(s).source;
  var now = hubXmasStamp_(src);
  if (now === made) return made === 'none' ? null : [true, 'Hub Christmas card: hub-sections.html has the current giving form and dates.'];
  // Made without a card although the same card was due then: the form couldn't be opened, or its
  // link wasn't a plain https address (hubGiving_), not a change since. Any other mismatch
  // (including an older plain 'none') is a change.
  if (src && made === HUB_XMAS_NOCARD + now) {
    return [
      false,
      "Hub Christmas card: hub-sections.html has no Christmas card but one is expected (Make hub files couldn't open the giving form or use its link). Run Service Portal > Make hub files again; if this stays, check the giving form.",
    ];
  }
  return [
    false,
    'Hub Christmas card: the giving form, the Christmas dates or whether the card shows changed after Make hub files made hub-sections.html. Run Service Portal > Make hub files and give the hub owner the new hub-sections.html part.',
  ];
}

/** Service Portal > Make hub files: every page and the sections snippet, ready to copy. */
function gpMenuMakeHubFiles() {
  if (!menuStart_()) return;
  var s = settings_();
  if (!s.web_app_url) {
    ui_().alert('Deploy the web app first and paste its address into Settings web_app_url, then run Make hub files again.');
    return;
  }
  var portal = portalFolder_();
  var found = portal.getFoldersByName(HUB_FOLDER_NAME);
  var folder = found.hasNext() ? found.next() : portal.createFolder(HUB_FOLDER_NAME);
  var files = {};
  Object.keys(PAGE_TITLES).forEach(function (name) {
    files[name + '.html'] = renderPage_(name, s, false);
  });
  // 2.9 (decision 31): the Christmas card's form and dates, remembered so Check health can say
  // when a remade giving form (or new dates) needs Make hub files again.
  var giving = hubGiving_(s);
  files['hub-sections.html'] = renderHubSections_(s, giving.card);
  Object.keys(files).forEach(function (name) {
    var old = folder.getFilesByName(name);
    while (old.hasNext()) old.next().setTrashed(true);
    folder.createFile(name, files[name], MimeType.HTML);
  });
  // 2.7 (decision 29): there is no Request Help page; an older run's help.html goes to the Trash
  // so nobody copies it to the hub again.
  RETIRED_HUB_FILES.forEach(function (name) {
    var stale = folder.getFilesByName(name);
    while (stale.hasNext()) stale.next().setTrashed(true);
  });
  setProp_(HUB_XMAS_PROP, hubXmasMadeStamp_(giving));
  var xmas = giving.card
    ? 'hub-sections.html has the Christmas card (Offer to give at Christmas): it shows from ' + giving.card.from + ' to ' + giving.card.to +
      " (month-day, by each visitor's own date). After the giving form is remade or the dates change, run Make hub files again."
    : 'hub-sections.html has no Christmas card: ' + giving.why;
  ui_().alert(
    'Hub files are ready in the folder "' + HUB_FOLDER_NAME + '": ' + folder.getUrl() + '\n\n' +
    'Download each file and give them to the hub owner to put next to the hub page (index.html). ' +
    'hub-sections.html says where its section goes. There is no help.html any more: if the hub still has one from an older version, delete it there.\n\n' +
    xmas
  );
}

// ---------- leader links ----------

function gpMenuSendLeaderLinks() {
  if (!menuStart_()) return;
  var n = processLeaderLinkTicks_();
  ui_().alert(n ? 'Sent ' + n + ' leader link(s).' : 'No boxes are ticked. Tick "Send leader link" for each leader first.');
  return n;
}

// ---------- health ----------

function fetchOk_(url) {
  try {
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    return { code: res.getResponseCode(), text: res.getContentText() };
  } catch (e) {
    return { code: 0, text: String(e && e.message ? e.message : e) };
  }
}

/** Service Portal > Check health: one OK/PROBLEM line per piece. Returns the lines. */
function gpMenuCheckHealth() {
  if (!menuStart_()) return;
  var lines = healthLines_({ job: false });
  ui_().alert(lines.join('\n'));
  return lines;
}

/**
 * The health checks, one 'OK …' or 'PROBLEM …' line each, with counts only (no volunteer or
 * request data). opts.job: run from the daily job, which also checks the jobs run as the Service
 * Sheet's owner; from the menu (owner only) it names the account the listed triggers belong to.
 */
/** "Approver x is not on the Leaders tab" for each configured approver that isn't (decision 24). */
function approverProblems_(categories, s, leaders) {
  var onTab = {};
  leaders.forEach(function (l) {
    if (isEmail(l.Email)) onTab[normEmail(l.Email)] = true;
  });
  var listed = splitList(s.default_approvers);
  categories.forEach(function (c) {
    if (c.Kind === CATEGORY_KIND.opportunity && !isTicked(c.Archived)) listed = listed.concat(splitList(c.Approvers));
  });
  return uniq_(listed.map(normEmail))
    .filter(function (e) {
      return !onTab[e];
    })
    .map(function (e) {
      return 'Approver ' + clip(e, 80) + ' is not on the Leaders tab, so they get no approval emails. Add a Leaders row for them, or remove them from Approvers / default_approvers.';
    });
}

function healthLines_(opts) {
  opts = opts || {};
  var lines = [];
  var add = function (ok, text) {
    lines.push((ok ? 'OK ' : 'PROBLEM ') + text);
  };
  var s = settings_();
  var missing = ['ward_name', 'time_zone', 'contact_email', 'web_app_url'].filter(function (k) {
    return !s[k];
  });
  add(!missing.length, missing.length ? 'Settings: fill in ' + missing.join(', ') + '.' : 'Settings complete.');

  if (s.web_app_url) {
    var ping = fetchOk_(s.web_app_url + '?api=ping');
    var pingOk = false;
    var pingBuild = '';
    try {
      var pong = JSON.parse(ping.text);
      pingOk = ping.code === 200 && pong.ok === true;
      pingBuild = String(pong.build || '');
    } catch (e) {
      pingOk = false;
    }
    add(pingOk, pingOk ? 'Web app answers.' : 'Web app does not answer (' + ping.code + '). Check the deployment: Execute as Me, Who has access Anyone.');
    // The web app runs its deployed version; this check runs the code last saved. They differ
    // until someone makes a New version of the deployment.
    if (pingOk) {
      var current = pingBuild === GP_BUILD;
      add(current, current ? 'Web app runs the saved script (build ' + GP_BUILD + ').' : 'The web app is an older version: Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy.');
    }
  } else {
    add(false, 'Web app: no web_app_url in Settings.');
  }

  if (s.hub_url) {
    var hubUrl = String(s.hub_url).replace(/\/+$/, '') + '/serve.html';
    var hub = fetchOk_(hubUrl);
    add(hub.code === 200, hub.code === 200 ? 'Hub serve.html reachable.' : 'Hub serve.html not reachable (' + hub.code + '): ' + hubUrl);
    // 2.11.1: the breadcrumb back to the hub is drawn only for a safe address (crumbsOf_).
    if (!crumbsOf_(s)) add(false, 'hub_url must be a full https address (letters, digits, dots, dashes and slashes); the breadcrumb is left out.');
  } else {
    add(true, 'Hub: none set; members use the fallback pages (' + (s.web_app_url || 'web app') + '?page=serve).');
  }
  // The hub's Christmas card (2.9): bad dates, and a hub file made before the giving form or the
  // dates changed.
  christmasWindow_(s).problems.forEach(function (line) {
    add(false, line);
  });
  try {
    var xmasLine = hubXmasLine_(s);
    if (xmasLine) add(xmasLine[0], xmasLine[1]);
  } catch (e) {
    add(false, 'Hub Christmas card: could not check (' + clip(e && e.message ? e.message : e, 120) + ').');
  }

  var have = {};
  ScriptApp.getProjectTriggers().forEach(function (t) {
    have[t.getHandlerFunction()] = (have[t.getHandlerFunction()] || 0) + 1;
  });
  var files = [];
  var systemOk = true;
  try {
    files = systemTab_(SYS_TAB.requestFiles).rows();
  } catch (e) {
    systemOk = false;
  }
  var formCount = files.filter(function (f) {
    return f['Form id'];
  }).length;
  // 2.10: Make opportunity triggers, one per request sheet whose kind has an Opportunity category,
  // as many as the 20-trigger budget leaves room for.
  var total = 0;
  Object.keys(have).forEach(function (h) {
    total += have[h];
  });
  var editWant = systemOk ? requestEditFiles_(files).length : 0;
  var editHave = have.gpOnRequestEdit || 0;
  var editExpected = Math.min(editWant, Math.max(0, TRIGGER_LIMIT - (total - editHave)));
  var trigOk =
    have.gpTenMinute && have.gpHourly && have.gpDaily && (have.gpOnRequestSubmit || 0) >= formCount && (have.gpOnSheetChange || 0) >= 2 && editHave >= editExpected;
  // 2.10 review round 1: which request forms have no trigger, by name.
  var formTriggered = {};
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() !== 'gpOnRequestSubmit') return;
    try {
      formTriggered[String(t.getTriggerSourceId())] = true;
    } catch (e) {
      // a trigger without a source: counted above only
    }
  });
  var noTrigger = files
    .filter(function (f) {
      return f['Form id'] && !formTriggered[String(f['Form id'])];
    })
    .map(requestKindName_);
  var full = total >= TRIGGER_LIMIT;
  add(
    !!trigOk,
    'Triggers: gpTenMinute ' + (have.gpTenMinute || 0) + ', gpHourly ' + (have.gpHourly || 0) + ', gpDaily ' + (have.gpDaily || 0) +
      ', gpOnRequestSubmit ' + (have.gpOnRequestSubmit || 0) + ' of ' + formCount + ', gpOnSheetChange ' + (have.gpOnSheetChange || 0) + ' of 2' +
      ', gpOnRequestEdit ' + editHave + ' of ' + editWant + ' (' + total + ' of ' + TRIGGER_LIMIT + ' triggers in all' +
      (trigOk && editHave < editWant ? '; the other request sheets get their drafts from the hourly job' : '') + ')' +
      (noTrigger.length ? '. No form trigger for: ' + noTrigger.join(', ') + ' (their answers wait in the form, not filed)' : '') +
      (trigOk
        ? '.'
        : full
          ? '. Google allows ' + TRIGGER_LIMIT + ' triggers: archive the request kinds you no longer use, then run Install triggers.'
          : '. Run Install triggers.')
  );
  // getProjectTriggers lists only the running account's triggers: say whose they are.
  var me = normEmail(Session.getEffectiveUser().getEmail());
  if (opts.job) {
    var ownerUser = null;
    try {
      ownerUser = DriveApp.getFileById(serviceSs_().getId()).getOwner();
    } catch (e) {
      ownerUser = null;
    }
    var sheetOwner = ownerUser ? normEmail(ownerUser.getEmail()) : '';
    var sameOwner = !sheetOwner || sheetOwner === me;
    add(
      sameOwner,
      sameOwner
        ? 'Timed jobs run as the Service Sheet owner.'
        : 'Timed jobs run as ' + me + ', not as the Service Sheet owner ' + sheetOwner + '. Sign in as ' + sheetOwner +
            " and run Install triggers, then remove the other account's triggers (Extensions > Apps Script > Triggers, signed in as that account)."
    );
  } else {
    var kinds = ScriptApp.getProjectTriggers().map(function (t) {
      var src = '';
      try {
        src = String(t.getTriggerSource());
      } catch (e) {
        src = '';
      }
      return t.getHandlerFunction() + (src ? ' (' + src + ')' : '');
    });
    add(
      true,
      'Triggers belong to ' + me + ' (this account): ' + (kinds.length ? kinds.join(', ') : 'none') +
        '. Triggers another account made never show here; if one is missing above, run Install triggers signed in as this account.'
    );
  }
  // Each job stamps LAST_RAN_<job> when it finishes; a job that stops (or whose runs are
  // refused) shows up here even though its trigger is still listed.
  var now = nowLocal_();
  var installed = prop_('INSTALLED_AT') || '';
  Object.keys(JOB_MAX_MINUTES).forEach(function (job) {
    var max = JOB_MAX_MINUTES[job];
    var last = prop_('LAST_RAN_' + job) || '';
    if (last) {
      var age = minutesBetween_(last, now);
      add(age <= max, job + ' last ran ' + last + (age <= max ? '.' : ', more than ' + max + ' minutes ago. Open Extensions > Apps Script > Executions to see why.'));
    } else if (installed && minutesBetween_(installed, now) <= max) {
      add(true, job + ' has not run yet (triggers installed ' + installed + ').');
    } else {
      add(false, job + ' has not run' + (installed ? ' since the triggers were installed at ' + installed : '') + '. Run Install triggers signed in as this account, then open Extensions > Apps Script > Executions.');
    }
  });
  add(systemOk, systemOk ? 'System Sheet present.' : 'System Sheet missing. Run Set up.');

  var reqCats = categories_()
    .filter(function (c) {
      return c.Kind === CATEGORY_KIND.request && !isTicked(c.Archived);
    });
  // 2.7: counted per kind, so an archived kind's form (e.g. the old meal-request) never hides a
  // kind still waiting for its form (the Forms tab leaves such a kind out until Set up makes it).
  var formIds = {};
  files.forEach(function (f) {
    if (f['Form id']) formIds[f['Category id']] = true;
  });
  var noForm = reqCats.filter(function (c) {
    return !formIds[c.Id];
  });
  var liveForms = reqCats.length - noForm.length;
  add(!noForm.length, 'Request forms: ' + liveForms + ' of ' + reqCats.length + (noForm.length ? '. Run Set up.' : '.'));
  noForm.forEach(function (c) {
    add(false, 'Request kind ' + clip(c.Name || c.Id, 80) + ' has no form yet, so leaders don\'t see it on the Forms tab. Run Service Portal > Set up.');
  });
  notifyBishopProblems_(reqCats, leaders_()).forEach(function (line) {
    add(false, line);
  });
  // Approvers (2.4): an address that isn't on the Leaders tab gets no approval email.
  approverProblems_(categories_(), s, leaders_()).forEach(function (line) {
    add(false, line);
  });
  // admin_alerts_to (2.5.2): a bad entry sends alerts to the Executive Secretary instead.
  adminAlertsBad_(s.admin_alerts_to).forEach(function (b) {
    add(false, 'Settings admin_alerts_to: "' + clip(b, 60) + '" is not an email address, so "needs attention" emails go to ' + (adminEmails(leaders_(), '').join(', ') || 'nobody') + ' instead. Fix or remove it.');
  });
  // Test mode (2.3.1): always a PROBLEM while on, so it can't be forgotten at go-live.
  var testMail = testMailList_(liveTestMailOnly_());
  if (testMail.on) {
    if (!testMail.catchAll) add(false, 'Test mode: test_mail_only has no valid address, so no email is sent at all. Fix it, or empty it to send email normally.');
    else add(false, 'Test mode: email to anyone not in test_mail_only goes to ' + testMail.catchAll + '.');
    testMail.bad.forEach(function (b) {
      add(false, 'test_mail_only: "' + clip(b, 60) + '" is not an email address, so every email goes to ' + (testMail.catchAll || 'nobody') + '. Fix or remove it.');
    });
  }
  // The ward's look (2.3): a bad value is ignored on the pages; say so here.
  themeOf_(s).problems.forEach(function (line) {
    add(false, line);
  });
  // 2.12.1: Settings sheet_viewers entries Sync sharing skips.
  var viewersLine = sheetViewersProblem_(sheetViewers_(s));
  if (viewersLine) add(false, viewersLine);
  // Category pictures (2.6): the same check; a bad one shows no picture.
  pictureProblems_(categories_()).forEach(function (line) {
    add(false, line);
  });
  // Greeting templates (2.13): only meals categories use one.
  greetingHealthLines_(categories_()).forEach(function (line) {
    add(false, line);
  });
  var tpl = formTemplateId_(s.form_template_url);
  if (tpl && tpl.error) add(false, tpl.error);
  // Google sign-in (2.8): optional; a bad address or a missing secret is a problem.
  signinHealthLines_(s).forEach(function (l) {
    add(l[0], l[1]);
  });
  // Discord (2.11): the switch and each ticked category's channel (never its address).
  discordHealthLines_(s).forEach(function (l) {
    add(l[0], l[1]);
  });

  var quota = mailQuota_();
  add(quota > s.email_reserve, 'Email left today: ' + quota + ' (reserve ' + s.email_reserve + ').');

  var outbox = systemOk ? systemTab_(SYS_TAB.outbox).rows() : [];
  var queued = outbox.filter(function (m) {
    return m.Status === 'Queued';
  }).length;
  var failed = outbox.filter(function (m) {
    return m.Status === 'Failed';
  }).length;
  add(!failed, 'Outbox: ' + queued + ' waiting, ' + failed + ' failed.');

  var tz = tzMismatchLine_(s);
  var sheetTz = serviceSs_().getSpreadsheetTimeZone();
  var sheetTzOk = !s.time_zone || sheetTz === s.time_zone;
  add(
    !tz && sheetTzOk,
    tz || (sheetTzOk ? 'Time zone matches (' + (s.time_zone || Session.getScriptTimeZone()) + ').' : 'The Service Sheet time zone is ' + sheetTz + '; set File > Settings > Time zone to ' + s.time_zone + '.')
  );
  return lines;
}

// ---------- upgrade from phase 1 ----------

/**
 * Phase 1 had no approval step: a leader removed anyone they didn't recognize. Every non-leader
 * address holding a Confirmed sign-up is marked Approved (Decided by "Phase 1 sign-up") when
 *   - it has no Volunteers row and that sign-up was taken by phase 1 code: before the phase 2
 *     web app first answered (PHASE2_WEB_AT, set by dispatch_; unset = the old web app is still
 *     the live one). That covers the old web app serving between pasting the script and making
 *     its new version, and leaves alone a former leader who signed up later (leaders get no row);
 *   - or its only row is Pending with no Decided by, and the Confirmed sign-up was taken by phase
 *     1 code (the same cutoff, PHASE2_WEB_AT): someone phase 1 (or the old web app in the gap)
 *     had accepted who then signed up again through phase 2. A Pending row with a Decided by is a
 *     bishopric undo, never touched.
 * Phase 2 never confirms a Pending address, so nothing else matches. Runs at every Set up
 * (force) and once, lazily, from ensureUpgraded_. Returns how many rows it added or changed.
 */
function migratePhase1Volunteers_(force) {
  if (!force && prop_('VOLUNTEERS_MIGRATED')) return 0;
  var webCut = prop_('PHASE2_WEB_AT') || '';
  // Phase 1 code took every sign-up up to this moment (now, while the old web app is still live).
  var cut = webCut || nowLocal_();
  var n = withLock_(function () {
    var volsT = serviceTab_(TAB.volunteers);
    var have = volunteersByEmail_(volsT.rows());
    var leaders = leaderEmails_();
    var now = nowLocal_();
    var add = [];
    var done = {};
    var changed = 0;
    serviceTab_(TAB.signups)
      .rows()
      .sort(function (a, b) {
        return cmpLocal(a['Signed up at'], b['Signed up at']);
      })
      .forEach(function (su) {
        var e = normEmail(su.Email);
        if (su.Status !== SIGNUP_STATUS.confirmed || !isEmail(e) || done[e] || leaders.indexOf(e) >= 0) return;
        var v = have[e];
        var record = { Status: VOLUNTEER_STATUS.approved, 'Decided by': 'Phase 1 sign-up', 'Decided at': now };
        if (!v) {
          if (cmpLocal(su['Signed up at'], cut) > 0) return;
          done[e] = true;
          add.push(merge_({ Email: e, Name: su.Name, 'First post': su['Post id'] }, record));
        } else if (v.Status === VOLUNTEER_STATUS.pending && !String(v['Decided by'] || '').trim() && cmpLocal(su['Signed up at'], cut) <= 0) {
          done[e] = true;
          volsT.update(v, record);
          changed++;
        }
      });
    volsT.appendMany(add);
    return add.length + changed;
  });
  setProp_('VOLUNTEERS_MIGRATED', nowLocal_());
  return n;
}

/**
 * Brings a sheet set up by an earlier version up to this one before any job or web call uses it:
 * adds missing tabs, columns and Settings rows (gpEnsureTabs_, the System Sheet's tabs), records
 * when phase 2 began, and runs the phase 1 volunteer migration once. Does nothing until Set up has
 * made the portal's tabs (no Posts tab), and nothing more once SCHEMA_VERSION is this version.
 */
function ensureUpgraded_() {
  if (prop_('SCHEMA_VERSION') === GP_VERSION) return;
  var ss = serviceSs_();
  if (!ss.getSheetByName(TAB.posts)) return;
  withLock_(function () {
    if (prop_('SCHEMA_VERSION') === GP_VERSION) return;
    gpEnsureTabs_(ss);
    if (prop_('SYSTEM_ID')) gpEnsureSystemTabs_(systemSs_());
    if (!prop_('PHASE2_AT')) setProp_('PHASE2_AT', nowLocal_());
    migratePhase1Volunteers_(false);
    setProp_('SCHEMA_VERSION', GP_VERSION);
    log_('upgraded', GP_VERSION);
  });
  cacheBumpAll_(); // 2.10: the upgrade may have added Settings rows or Categories
}

// ---------- Discord (2.11, decision 38) ----------

var DISCORD_SET_TITLE = "Discord: set a category's channel";

/** The Categories row whose Id or Name (any case) is what was typed, or null. */
function categoryByIdOrName_(typed) {
  var t = String(typed == null ? '' : typed).trim().toLowerCase();
  if (!t) return null;
  var all = categories_();
  for (var i = 0; i < all.length; i++) if (String(all[i].Id).trim().toLowerCase() === t) return all[i];
  for (var j = 0; j < all.length; j++) if (String(all[j].Name).trim().toLowerCase() === t) return all[j];
  return null;
}

/** One prompt; the typed text, or null when Cancel (or the close box) was pressed. */
function promptText_(ui, text) {
  var r = ui.prompt(DISCORD_SET_TITLE, text, ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return null;
  return String(r.getResponseText() == null ? '' : r.getResponseText());
}

/**
 * Service Portal > Discord: set a category's channel… Asks for the category (Id or Name), the
 * channel's webhook address (empty removes it) and the channel's name as people know it. Saves
 * them in Script Properties only, sends the test message and says whether it worked. The address
 * is never shown, logged or written anywhere else.
 */
function gpMenuDiscordSet() {
  var ui = menuStart_();
  if (!ui) return;
  var typed = promptText_(ui, 'Which category? Type its Id or Name from the Categories tab (e.g. meals).');
  if (typed === null) return;
  var cat = categoryByIdOrName_(typed);
  if (!cat || !String(cat.Id || '').trim()) {
    // Scrubbed: an address pasted into the wrong box is never shown back.
    ui.alert('No category has the Id or Name "' + clip(scrubDiscord_(typed.trim()), 60) + '". Nothing was changed.');
    return;
  }
  var id = String(cat.Id).trim();
  var name = String(cat.Name || id);
  var raw = promptText_(
    ui,
    'Paste the webhook address of the Discord channel for ' + name + ' (in Discord: Edit Channel > Integrations > Webhooks > Copy Webhook URL). ' +
      "It is a password: anyone holding it can post in that channel, so never put it in the sheet or an email. Leave it empty to remove this category's channel."
  );
  if (raw === null) return;
  if (!raw.trim()) {
    var had = !!discordHook_(id);
    clearDiscordHook_(id);
    log_('discord channel removed', 'cat=' + id);
    ui.alert(
      had
        ? 'Removed: ' + name + ' no longer posts to Discord, and its messages already posted are no longer updated.'
        : name + ' had no Discord channel. Nothing to remove.'
    );
    return;
  }
  var hook = normDiscordHook_(raw);
  if (!hook) {
    ui.alert('That is not a Discord webhook address. One starts with https://discord.com/api and comes from Copy Webhook URL in Discord (Edit Channel > Integrations > Webhooks). Nothing was saved.');
    return;
  }
  // The name is shown to every leader: a webhook address pasted here again (an easy double paste)
  // is refused and asked for again, at most three times.
  var ask = 'The channel\'s name as people know it, e.g. #relief-society. Leaders see it beside Show on Serve. It may be blank.';
  var channel = null;
  for (var tries = 0; tries < 3; tries++) {
    channel = promptText_(ui, tries ? 'That looks like the webhook address, not the channel\'s name. ' + ask : ask);
    if (channel === null) return;
    if (discordNameOk_(channel)) break;
    channel = null;
  }
  if (channel === null) {
    ui.alert('That still looks like the webhook address, not the channel\'s name. Nothing was saved. Run Discord: set a category\'s channel… again.');
    return;
  }
  setDiscordHook_(id, hook, channel);
  log_('discord channel set', 'cat=' + id);
  var lines = ['Saved the Discord channel for ' + name + (discordChannelName_(id) ? ' (' + discordChannelName_(id) + ')' : '') + '.'];
  try {
    var r = discordCall_(id, 'post', '', { content: 'WardForward Service Portal is connected to this channel for ' + discordEscape_(name) + '.' });
    lines.push(r.code >= 200 && r.code < 300 ? 'Connected: the test message is in the channel.' : 'Saved, but Discord answered ' + r.code + '. Check the address and try again.');
  } catch (e) {
    lines.push(
      e && e.gpDiscordAuth
        ? 'Saved, but Discord calls are not authorized yet: run Service Portal > Discord: list channels once and accept, then set the channel again.'
        : 'Saved, but Discord could not be reached (' + clip(scrubDiscord_(e && e.message ? e.message : e), 150) + '). Check the address and try again.'
    );
  }
  var s = settings_();
  if (cat.Kind !== CATEGORY_KIND.opportunity) lines.push('Note: ' + name + ' is not an Opportunity row, so nothing is posted from it.');
  if (isTicked(cat.Archived)) lines.push('Note: ' + name + ' is Archived, so nothing new is posted from it.');
  if (!isTicked(cat.Discord)) lines.push("Note: its Discord box is not ticked (Categories tab), so nothing new is posted until you tick it.");
  if (!s.discord) lines.push('Note: Settings discord is off, so nothing new is posted until you set it to on.');
  // Review 1, D1 (Sam): while a channel is saved and the category is not ready, opportunities open
  // to members are marked not posted for good.
  if (!isTicked(cat.Discord) || !s.discord) {
    lines.push(
      'Tick its Discord box and set Settings discord to on right away: while this channel is saved and either is off, every ' + name +
        ' opportunity that is open on the Service Opportunities page is marked not posted within 10 minutes and is never posted, even after you turn them on.'
    );
  }
  ui.alert(lines.join('\n\n'));
}

/** "<Name> (<Id>): channel set (#name) | not set; Discord box ticked | not ticked". Never an address. */
function discordListLine_(c) {
  var id = String(c.Id).trim();
  var set = !!discordHook_(id);
  var ch = discordChannelName_(id);
  return (
    String(c.Name || id) + ' (' + id + '): ' + (set ? 'channel set' + (ch ? ' (' + ch + ')' : '') : 'not set') + '; Discord box ' + (isTicked(c.Discord) ? 'ticked' : 'not ticked') +
    (isTicked(c.Archived) ? '; Archived' : '')
  );
}

/**
 * Service Portal > Discord: list channels. The switch, then one line per opportunity category
 * (and any other row with a channel saved). No address and no Discord call. Running it once after
 * pasting 2.11 lets Google ask for any new permission.
 */
function gpMenuDiscordList() {
  var ui = menuStart_();
  if (!ui) return;
  var lines = ['Settings discord: ' + (settings_().discord ? 'on' : 'off')];
  categories_().forEach(function (c) {
    var id = String(c.Id == null ? '' : c.Id).trim();
    if (!id) return;
    if (c.Kind !== CATEGORY_KIND.opportunity && !discordHook_(id)) return;
    lines.push(discordListLine_(c));
  });
  ui.alert(lines.join('\n'));
  return lines;
}

/**
 * Check health's Discord lines: [ok, text] each. The switch; for every category with the box
 * ticked: its channel (looked at with one GET: a 404 or 401 means Discord no longer knows it), or
 * that none is set, and its last error (code and time). Never an address.
 */
function discordHealthLines_(s) {
  var out = [[true, 'Discord switch: ' + (s.discord ? 'on' : 'off')]];
  var authSaid = false;
  categories_().forEach(function (c) {
    var id = String(c.Id == null ? '' : c.Id).trim();
    if (!id || !isTicked(c.Discord)) return;
    var name = String(c.Name || id);
    if (!discordHook_(id)) {
      out.push([false, name + ": no Discord channel set (Service Portal > Discord: set a category's channel…)"]);
      return;
    }
    var ch = discordChannelName_(id);
    try {
      var r = discordCall_(id, 'get', '', null);
      if (r.code === 404 || r.code === 401) out.push([false, name + ': Discord channel no longer works; set it again']);
      else if (r.code >= 200 && r.code < 300) out.push([true, name + ': Discord channel set' + (ch ? ' (' + ch + ')' : '')]);
      else out.push([false, name + ': Discord answered ' + r.code + ' when checked']);
    } catch (e) {
      if (e && e.gpDiscordAuth) {
        if (!authSaid) out.push([false, 'Discord calls are not authorized yet: run Discord: list channels once and accept']);
        authSaid = true;
      } else {
        out.push([false, name + ': Discord could not be reached (' + clip(scrubDiscord_(e && e.message ? e.message : e), 120) + ')']);
      }
    }
    var err = String(prop_(DISCORD_ERR_PREFIX + id) || '');
    var m = /^(\d+) (.+)$/.exec(err);
    if (m) out.push([false, name + ': last Discord error ' + m[1] + ' at ' + m[2]]);
  });
  return out;
}
