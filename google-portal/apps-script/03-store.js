/**
 * Tables: header-mapped access to a sheet. Columns are always found by header name, never by
 * position, so a column someone inserts by hand doesn't break anything. Every write goes through
 * here: strings are passed through sanitizeCell (formula injection) and date, time and free-text
 * cells get the plain-text format '@' first so Sheets never turns them into Dates or numbers.
 */

function colType_(header) {
  if (DATE_COLS.indexOf(header) >= 0) return 'date';
  if (TIME_COLS.indexOf(header) >= 0) return 'time';
  if (LOCAL_DT_COLS.indexOf(header) >= 0) return 'localdt';
  if (MONTH_COLS.indexOf(header) >= 0) return 'month';
  if (TEXT_COLS.indexOf(header) >= 0) return 'text';
  return '';
}

function normCell_(type, v) {
  if (type === 'date') return normDate(v);
  if (type === 'time') return normTime(v);
  if (type === 'localdt') return normLocalDT(v);
  if (type === 'month') return normMonth(v);
  if (type === 'text' && isDateObj_(v)) return normLocalDT(v);
  return v;
}

function isBlankCell_(v) {
  return v === '' || v === false || v === null || v === undefined;
}

/**
 * table_(sheet, memoKey) → {headers, rows(), find(col, value), append(obj), appendMany(objs),
 * update(rowObj, changes), remove(rowObj), removeMany(rowObjs)}.
 * Row objects are keyed by header text and carry a hidden (non-enumerable) _row.
 *
 * 2.10 (decision 34): a table tabOf_ remembers for this execution (memoKey) reads its rows once
 * and hands out fresh row objects from that one read until a write through it (or the lock, or a
 * header change) drops it. Any other table reads every time, as before, and a write through it
 * drops every remembered table.
 */
function table_(sheet, memoKey, tabName) {
  var self = {};
  var cached = null;
  var lastCol = sheet.getLastColumn();
  var headers = lastCol
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
        return String(h).trim();
      })
    : [];
  var idx = {};
  headers.forEach(function (h, i) {
    if (h && !(h in idx)) idx[h] = i;
  });
  var hasCheckboxes = headers.some(function (h) {
    return CHECKBOX_COLS.indexOf(h) >= 0;
  });

  function colOf(name) {
    if (!(name in idx)) {
      throw new Error('Missing column "' + name + '" in tab ' + sheet.getName() + '. Run Service Portal > Set up.');
    }
    return idx[name] + 1;
  }

  function readValues() {
    var n = sheet.getLastRow();
    if (n < 2 || !lastCol) return [];
    return sheet.getRange(2, 1, n - 1, lastCol).getValues();
  }

  function toObj(values, rowNum) {
    var o = {};
    headers.forEach(function (h, i) {
      if (h && idx[h] === i) o[h] = normCell_(colType_(h), values[i]);
    });
    Object.defineProperty(o, '_row', { value: rowNum, enumerable: false, writable: true });
    return o;
  }

  /** Whether this is the table this execution remembers for its sheet. */
  function current() {
    return !!memoKey && !!GP_MEMO_.tables && GP_MEMO_.tables[memoKey] === self;
  }

  /** The data rows' values: one read per execution for the remembered table. */
  function values() {
    if (!current()) return readValues();
    if (!cached) cached = readValues();
    return cached;
  }

  /** After a write: drop this table's rows (or, for any other table, every remembered one). */
  function wrote() {
    cached = null;
    if (!current()) gpMemoDrop_();
    // 2.10: the cross-call cache of this tab (03b-cache.js) is forgotten.
    if (!tabName) tabName = sheet.getName();
    cacheWrote_(tabName);
  }

  function rows() {
    var out = [];
    values().forEach(function (values, i) {
      if (values.every(isBlankCell_)) return;
      out.push(toObj(values, i + 2));
    });
    return out;
  }

  function lastDataRow() {
    if (!hasCheckboxes) return Math.max(1, sheet.getLastRow());
    var values = readValues();
    for (var i = values.length - 1; i >= 0; i--) {
      if (!values[i].every(isBlankCell_)) return i + 2;
    }
    return 1;
  }

  function rowValues(obj) {
    Object.keys(obj).forEach(colOf);
    return headers.map(function (h, i) {
      var box = CHECKBOX_COLS.indexOf(h) >= 0;
      if (!h || idx[h] !== i || !(h in obj)) return box ? false : '';
      var v = obj[h];
      if (box) return isTicked(v);
      return sanitizeCell(v === null || v === undefined ? '' : v);
    });
  }

  function textFormat(rowNum, count) {
    headers.forEach(function (h, i) {
      if (h && idx[h] === i && colType_(h)) sheet.getRange(rowNum, i + 1, count, 1).setNumberFormat('@');
    });
  }

  function appendMany(objs) {
    if (!objs.length) return [];
    return withLock_(function () {
      var values = objs.map(rowValues);
      var first = lastDataRow() + 1;
      var needed = first + values.length - 1;
      var max = sheet.getMaxRows();
      if (needed > max) sheet.insertRowsAfter(max, needed - max + 50);
      textFormat(first, values.length);
      sheet.getRange(first, 1, values.length, headers.length).setValues(values);
      wrote();
      return objs.map(function (obj, i) {
        var o = {};
        headers.forEach(function (h, j) {
          if (h && idx[h] === j) o[h] = h in obj ? obj[h] : '';
        });
        Object.defineProperty(o, '_row', { value: first + i, enumerable: false, writable: true });
        return o;
      });
    });
  }

  /**
   * Writes the changed cells of one row. 2.10 (decision 34): one setValues per run of adjacent
   * changed columns (and one plain-text format per run of adjacent date, time or text columns in
   * it), not one call per cell. A cell that is not changed is never written, so a formula, a
   * hand edit or a column someone inserted between two changed ones is left exactly as it is.
   */
  function update(rowObj, changes) {
    var cols = Object.keys(changes)
      .map(function (k) {
        return { k: k, c: colOf(k) };
      })
      .sort(function (a, b) {
        return a.c - b.c;
      });
    var i = 0;
    while (i < cols.length) {
      var j = i;
      while (j + 1 < cols.length && cols[j + 1].c === cols[j].c + 1) j++;
      var run = cols.slice(i, j + 1);
      var f = 0;
      while (f < run.length) {
        if (!colType_(run[f].k)) {
          f++;
          continue;
        }
        var g = f;
        while (g + 1 < run.length && colType_(run[g + 1].k)) g++;
        sheet.getRange(rowObj._row, run[f].c, 1, g - f + 1).setNumberFormat('@');
        f = g + 1;
      }
      sheet.getRange(rowObj._row, run[0].c, 1, run.length).setValues([
        run.map(function (x) {
          var v = changes[x.k];
          return sanitizeCell(v === null || v === undefined ? '' : v);
        }),
      ]);
      i = j + 1;
    }
    Object.keys(changes).forEach(function (k) {
      rowObj[k] = changes[k];
    });
    if (cols.length) wrote();
  }

  /** Deletes rows bottom-up, in contiguous runs. */
  function removeMany(rowObjs) {
    var nums = rowObjs
      .map(function (r) {
        return r._row;
      })
      .sort(function (a, b) {
        return b - a;
      });
    var i = 0;
    while (i < nums.length) {
      var end = nums[i];
      var start = end;
      while (i + 1 < nums.length && nums[i + 1] === start - 1) {
        i++;
        start = nums[i];
      }
      if (start === end) sheet.deleteRow(end);
      else sheet.deleteRows(start, end - start + 1);
      i++;
    }
    if (nums.length) wrote();
  }

  self.sheet = sheet;
  self.headers = headers;
  self.rows = rows;
  self.find = function (col, value) {
    colOf(col);
    var all = rows();
    for (var i = 0; i < all.length; i++) if (String(all[i][col]) === String(value)) return all[i];
    return null;
  };
  self.append = function (obj) {
    return appendMany([obj])[0];
  };
  self.appendMany = appendMany;
  self.update = update;
  self.remove = function (rowObj) {
    removeMany([rowObj]);
  };
  self.removeMany = removeMany;
  return self;
}

// ---------- the two spreadsheets ----------

/**
 * The Service Sheet. The active spreadsheet is taken only when it IS the Service Sheet (its id is
 * SERVICE_ID), or when SERVICE_ID is not set yet (the first Set up, run from the Service Sheet).
 * A trigger bound to another spreadsheet (a request sheet's onEdit, the System Sheet's onChange)
 * has that spreadsheet active, and a timed job has none: both open SERVICE_ID (2.12.2).
 */
function serviceSs_() {
  if (!GP_MEMO_.serviceSs) {
    var id = prop_('SERVICE_ID');
    var ss = null;
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (e) {
      ss = null;
    }
    if (ss && id && String(ss.getId()) !== String(id)) ss = null;
    if (!ss) {
      if (!id) throw new Error('Service Sheet not found. Open the Service Sheet and run Service Portal > Set up.');
      ss = SpreadsheetApp.openById(id);
    }
    GP_MEMO_.serviceSs = ss;
  }
  return GP_MEMO_.serviceSs;
}

function systemSs_() {
  if (!GP_MEMO_.systemSs) {
    var id = prop_('SYSTEM_ID');
    if (!id) throw new Error('System Sheet not found. Run Service Portal > Set up.');
    GP_MEMO_.systemSs = SpreadsheetApp.openById(id);
  }
  return GP_MEMO_.systemSs;
}

/**
 * The table for a tab, remembered for this execution (2.10): the same object, headers and one
 * read of its rows, per spreadsheet id and tab name, until the lock, a header change or a write.
 */
function tabOf_(ss, name) {
  var key = ss.getId() + '|' + name;
  if (!GP_MEMO_.tables) GP_MEMO_.tables = {};
  if (GP_MEMO_.tables[key]) return GP_MEMO_.tables[key];
  var sh = ss.getSheetByName(name);
  if (!sh) throw new Error('Tab "' + name + '" is missing. Run Service Portal > Set up.');
  var t = table_(sh, key, name);
  GP_MEMO_.tables[key] = t;
  return t;
}

function serviceTab_(name) {
  return tabOf_(serviceSs_(), name);
}

function systemTab_(name) {
  return tabOf_(systemSs_(), name);
}

// ---------- layout ----------

/** Widens a sheet to at least n columns (2.9.1); a range past its last column can't be written. */
function ensureColumns_(sh, n) {
  if (typeof sh.getMaxColumns !== 'function' || typeof sh.insertColumnsAfter !== 'function') return;
  var max = sh.getMaxColumns();
  if (n > max) sh.insertColumnsAfter(max, n - max);
}

/** Creates the tab if missing and appends any missing header at the end (never reorders). */
function ensureTab_(ss, name, headers) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (!headers.length) return sh;
  var lastCol = sh.getLastColumn();
  var have = lastCol
    ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
        return String(h).trim();
      })
    : [];
  var missing = headers.filter(function (h) {
    return have.indexOf(h) < 0;
  });
  if (missing.length) {
    // 2.9.1: a header past the sheet's last column (a new sheet has 26) widens it first, and a
    // header is plain text, so one that looks like a date or number (a form question's title)
    // reads back exactly as written.
    ensureColumns_(sh, have.length + missing.length);
    sh.getRange(1, have.length + 1, 1, missing.length).setNumberFormat('@').setValues([missing]);
    sh.getRange(1, 1, 1, have.length + missing.length).setFontWeight('bold');
  }
  if (sh.getFrozenRows() !== 1) sh.setFrozenRows(1);
  var all = have.concat(missing);
  // 2.10: headers may have changed, so every remembered table is read again.
  if (missing.length) gpMemoDrop_();
  writeHeaderNotes_(sh, name, all);
  var rowsBelow = sh.getMaxRows() - 1;
  if (rowsBelow > 0) {
    all.forEach(function (h, i) {
      if (colType_(h)) sh.getRange(2, i + 1, rowsBelow, 1).setNumberFormat('@');
      if (CHECKBOX_COLS.indexOf(h) >= 0 && missing.indexOf(h) >= 0) {
        sh.getRange(2, i + 1, rowsBelow, 1).insertCheckboxes();
      }
    });
  }
  return sh;
}

/** Service Sheet: every tab, headers, formats, checkboxes, dropdowns, Settings rows, Read me. */
function gpEnsureTabs_(ss) {
  Object.keys(SERVICE_HEADERS).forEach(function (name) {
    ensureTab_(ss, name, SERVICE_HEADERS[name]);
  });
  ensureSettingsRows_(ss);
  GP_MEMO_.settings = null;
  seedCategories_(ss);
  seedGiving_(ss);
  seedNotify_(ss);
  seedMovingNotify_(ss);
  seedMovingOpportunity_(ss);
  seedMeals_(ss);
  seedMealForms_(ss);
  addDropdowns_(ss);
  writeReadMe_(ss);
}

/** The FIELD_NOTES entries for a tab's headers (2.5.3); null when it has none. */
function fieldNotesFor_(tabName) {
  if (tabName === REQUEST_TAB) return FIELD_NOTES.requestSheet;
  return FIELD_NOTES.tabs[tabName] || FIELD_NOTES.system[tabName] || null;
}

function noteText_(lines) {
  return lines ? [].concat(lines).join('\n') : '';
}

/**
 * Writes notes (2.5.3) on cells in one row (across) or one column (down), in runs of consecutive
 * cells that have a note: a cell with no note text is never touched, so its own note stays.
 */
function writeNoteRuns_(sh, row, col, texts, down) {
  var i = 0;
  while (i < texts.length) {
    if (!texts[i]) {
      i++;
      continue;
    }
    var j = i;
    while (j < texts.length && texts[j]) j++;
    var run = texts.slice(i, j);
    if (down) sh.getRange(row + i, col, run.length, 1).setNotes(run.map(function (t) { return [t]; }));
    else sh.getRange(row, col + i, 1, run.length).setNotes([run]);
    i = j;
  }
}

/** Row-1 header notes for a tab (headers in their sheet order). */
function writeHeaderNotes_(sh, tabName, headers) {
  var table = fieldNotesFor_(tabName);
  if (!table || !headers.length) return;
  writeNoteRuns_(
    sh,
    1,
    1,
    headers.map(function (h) {
      return noteText_(table[String(h).trim()]);
    }),
    false
  );
}

/** Notes on the Settings keys in column A (2.5.3). */
function writeSettingsNotes_(ss) {
  var sh = ss.getSheetByName(TAB.settings);
  var last = sh ? sh.getLastRow() : 0;
  if (last < 2) return;
  var keys = sh.getRange(2, 1, last - 1, 1).getValues();
  writeNoteRuns_(
    sh,
    2,
    1,
    keys.map(function (r) {
      var k = String(r[0]).trim();
      return FIELD_NOTES.settings.hasOwnProperty(k) ? noteText_(FIELD_NOTES.settings[k]) : '';
    }),
    true
  );
}

function gpEnsureSystemTabs_(ss) {
  Object.keys(SYSTEM_HEADERS).forEach(function (name) {
    ensureTab_(ss, name, SYSTEM_HEADERS[name]);
  });
  ensurePreapproveSalt_(); // 2.4: made once here (Set up, upgrade), never in a race later
}

function ensureSettingsRows_(ss) {
  var t = table_(ss.getSheetByName(TAB.settings));
  var have = {};
  var oldDiscord = null;
  t.rows().forEach(function (r) {
    have[String(r.Key).trim()] = true;
    if (String(r.Key).trim() === 'discord' && String(r.Help).trim() === OLD_DISCORD_HELP) oldDiscord = r;
  });
  // 2.11: the discord row's Help said "Leave off." while Discord did nothing; it says what it does
  // now. A Help someone changed by hand is left alone.
  if (oldDiscord) {
    SETTINGS_ROWS.forEach(function (row) {
      if (row[0] === 'discord') t.update(oldDiscord, { Help: row[2] });
    });
  }
  var add = SETTINGS_ROWS.filter(function (row) {
    return !have[row[0]];
  }).map(function (row) {
    return { Key: row[0], Value: row[1], Help: row[2] };
  });
  var added = t.appendMany(add);
  // Month-day values (2.9) as plain text, so Sheets never turns 12-01 into a date (or, in some
  // locales, 01-06 into 1 June).
  var valueCol = t.headers.indexOf('Value') + 1;
  added.forEach(function (o) {
    if (valueCol && TEXT_SETTINGS.indexOf(o.Key) >= 0) {
      ss.getSheetByName(TAB.settings).getRange(o._row, valueCol).setNumberFormat('@').setValue(String(o.Value));
    }
  });
  writeSettingsNotes_(ss);
}

/**
 * Once per project (2.6, decision 28; since 2.7 the two meals request kinds): the meals request
 * kinds and their two opportunity categories, each added only when no row has its Id. Never
 * re-added after someone deletes it; a row Sam typed is never changed.
 */
function seedMeals_(ss) {
  if (prop_('MEALS_SEEDED')) return;
  var t = table_(ss.getSheetByName(TAB.categories));
  var add = MEAL_CATEGORIES.filter(function (c) {
    return !t.find('Id', c.Id);
  });
  if (add.length) t.appendMany(add);
  setProp_('MEALS_SEEDED', 'yes');
}

/**
 * Once per project (2.7, decision 29), for a sheet seeded by 2.6: the two meals request kinds
 * (meal-baby-request, meal-hardship-request) are added when no row has their Id, and the old
 * one-form meal-request row gets Archived ticked, so its form is no longer offered. Its folder,
 * sheet, rows and 30-day purge stay. A row Sam typed is never changed, a deleted row is never
 * re-added, and an un-ticked Archived is left alone on later runs.
 */
function seedMealForms_(ss) {
  if (prop_('MEAL_FORMS_SEEDED')) return;
  var t = table_(ss.getSheetByName(TAB.categories));
  var add = MEAL_CATEGORIES.filter(function (c) {
    return c.Kind === CATEGORY_KIND.request && !t.find('Id', c.Id);
  });
  if (add.length) t.appendMany(add);
  var old = t.find('Id', MEAL_REQUEST_ID);
  if (old && !isTicked(old.Archived)) t.update(old, { Archived: true });
  setProp_('MEAL_FORMS_SEEDED', 'yes');
}

/** Seeds the default categories once: only while the tab has never been seeded. */
function seedCategories_(ss) {
  if (prop_('CATEGORIES_SEEDED')) return;
  var t = table_(ss.getSheetByName(TAB.categories));
  if (!t.rows().length) t.appendMany(DEFAULT_CATEGORIES);
  setProp_('CATEGORIES_SEEDED', 'yes');
}

/**
 * Once per project (1.1, decision 15): on a sheet seeded before the Notify column existed, the
 * `other` row gets Notify = Bishop when its cell is blank. A value someone typed is kept, and a
 * cell cleared later stays clear.
 */
function seedNotify_(ss) {
  if (prop_('NOTIFY_SEEDED')) return;
  var t = table_(ss.getSheetByName(TAB.categories));
  var other = t.find('Id', 'other');
  if (other && String(other.Notify == null ? '' : other.Notify).trim() === '') t.update(other, { Notify: 'Bishop' });
  setProp_('NOTIFY_SEEDED', 'yes');
}

/**
 * Once per project (decision 16): a Categories tab seeded before the giving form existed gets
 * the christmas-giving row, unless a row with that Id is already there. Never re-added after
 * someone deletes it.
 */
function seedGiving_(ss) {
  if (prop_('GIVING_SEEDED')) return;
  var t = table_(ss.getSheetByName(TAB.categories));
  if (!t.find('Id', GIVING_ID)) t.append(GIVING_CATEGORY);
  setProp_('GIVING_SEEDED', 'yes');
}

/**
 * Once per project (2.1, decision 18): the bishopric now opens every request folder, so a blank
 * Notify would email all of them about every Moving request. The `moving` row gets Notify =
 * "Owners, Coordinators" when its cell is blank. A typed value is kept, and a cell cleared later
 * stays clear.
 */
function seedMovingNotify_(ss) {
  if (prop_('MOVING_NOTIFY_SEEDED')) return;
  var t = table_(ss.getSheetByName(TAB.categories));
  var moving = t.find('Id', 'moving');
  if (moving && String(moving.Notify == null ? '' : moving.Notify).trim() === '') t.update(moving, { Notify: 'Owners, Coordinators' });
  setProp_('MOVING_NOTIFY_SEEDED', 'yes');
}

/**
 * Once per project (2.2, decision 19): the `moving` request row's drafts go into the
 * `moving-help` opportunity category when its Opportunity category cell is blank. A typed value
 * is kept, and a cell cleared later stays clear.
 */
function seedMovingOpportunity_(ss) {
  if (prop_('MOVING_OPPORTUNITY_SEEDED')) return;
  var t = table_(ss.getSheetByName(TAB.categories));
  var moving = t.find('Id', 'moving');
  if (moving && String(moving['Opportunity category'] == null ? '' : moving['Opportunity category']).trim() === '') {
    t.update(moving, { 'Opportunity category': 'moving-help' });
  }
  setProp_('MOVING_OPPORTUNITY_SEEDED', 'yes');
}

function addDropdowns_(ss) {
  var leaders = ss.getSheetByName(TAB.leaders);
  var orgs = settingsFrom_(ss).organizations;
  var lt = table_(leaders);
  var rowsBelow = leaders.getMaxRows() - 1;
  if (orgs.length && rowsBelow > 0) {
    var orgRule = SpreadsheetApp.newDataValidation().requireValueInList(orgs, true).setAllowInvalid(false).build();
    leaders.getRange(2, lt.headers.indexOf('Organization') + 1, rowsBelow, 1).setDataValidation(orgRule);
  }
  var cats = ss.getSheetByName(TAB.categories);
  var ct = table_(cats);
  var catRows = cats.getMaxRows() - 1;
  if (catRows > 0) {
    var kindRule = SpreadsheetApp.newDataValidation()
      .requireValueInList([CATEGORY_KIND.opportunity, CATEGORY_KIND.request], true)
      .setAllowInvalid(false)
      .build();
    cats.getRange(2, ct.headers.indexOf('Kind') + 1, catRows, 1).setDataValidation(kindRule);
  }
}

function readMeLines_(s) {
  return [
    'Service Portal: read me',
    'Ward: ' + (s.ward_name || '(fill in Settings)'),
    '',
    'What each tab is for',
    'Who may edit: the bishopric (every Leaders row with Bishopric ticked) edits this sheet. Other leaders view it and ask the Executive Secretary for changes to Settings, Leaders or Categories. (Editors of this sheet can also change its script, which can open every request sheet, so tick Bishopric only for the bishop, both counselors, the Executive Secretary and the Ward Clerk.)',
    'Settings: ward name, time zone, contact email, web addresses and limits.',
    'Leaders: who gets a leader link and which files. Tick the role boxes (Bishopric: the bishop, both counselors, the Executive Secretary and the Ward Clerk); tick "Send leader link" to email a link. Then run Service Portal > Sync sharing.',
    'Categories: kinds of opportunities and requests, their owners and coordinators. The bishopric can open every request folder. Other request kinds (e.g. Moving) also go to their owning organizations\' leaders and Coordinators. Confidential kinds: Christmas and Other requests go only to the bishopric and that kind\'s Coordinators (people listed there need no Leaders row).',
    'Notify (Categories): who gets the "new request" email. Blank: everyone who can open that kind\'s folder, which includes the whole bishopric. Otherwise names separated by commas: Bishop (the Leaders row whose Calling is Bishop), Owners (the owning organizations\' leaders with Org editor or Ward council ticked), Coordinators (the people in that row\'s Coordinators) or email addresses. Only people who can open the folder are emailed.',
    'Request forms: there is no public Request Help page (since 2.7). Members go to their ministering brothers or sisters or an organization leader; after talking it through, a leader sends the form from the leader page\'s Forms tab (copy the link or show its QR code). On Help page (Categories) is not used; leave it blank.',
    'On Serve page (Categories): only for the christmas-giving row (ignored on every other row). Ticked: the Service Opportunities page shows an "Offer to give at Christmas" card linking to its form. Unticked: leaders share its link from the Forms tab. Either way only the bishopric and its Coordinators see the answers. The hub home page has its own Christmas card (2.9), which this box does not change: it shows from Settings christmas_card_from to christmas_card_to while the row has a form and is not Archived; run Make hub files after remaking the form or changing the dates.',
    'Posts, Slots, Sign-ups: written only by the script from the leader page and the public pages. Do not type in them.',
    'Volunteers: everyone who has signed up, with Pending / Approved / Declined / Revoked, who decided and when. Written only by the script (approve and decline on the leader page).',
    'Needs help soon: open roles still short in the next 14 days, refreshed every 10 minutes.',
    '',
    PAGE_FOOTER,
    '',
    GEMINI_RULE,
    '',
    'Requests are not in this sheet. Each kind of request has its own folder and sheet, shared only with its leaders.',
    'Opportunity category (Categories, request rows): the Id of the opportunity category a request of this kind can be turned into (e.g. moving -> moving-help). Blank: it can\'t be turned. In a request sheet, tick Make opportunity on a row (and Copy contact to private details if the volunteers need the name and phone); within the hour a Draft appears on the leader page and Posted as says so. Nothing from the request goes on a public page.',
    'Contact: ' + (s.contact_email || '(fill in contact_email in Settings)'),
  ];
}

function writeReadMe_(ss) {
  var sh = ss.getSheetByName(TAB.readMe);
  var lines = readMeLines_(settingsFrom_(ss));
  var old = sh.getLastRow();
  if (old > lines.length) sh.getRange(lines.length + 1, 1, old - lines.length, 1).clearContent();
  sh.getRange(1, 1, lines.length, 1).setNumberFormat('@');
  sh.getRange(1, 1, lines.length, 1).setValues(
    lines.map(function (l) {
      return [sanitizeCell(l)];
    })
  );
  sh.getRange(1, 1).setFontWeight('bold');
}

// ---------- Settings ----------

function settingsFrom_(ss) {
  var sh = ss.getSheetByName(TAB.settings);
  return settingsFromRows_(sh ? table_(sh).rows() : []);
}

/** Settings from the Settings tab's rows (Key, Value). */
function settingsFromRows_(rows) {
  var raw = {};
  rows.forEach(function (r) {
    raw[String(r.Key).trim()] = r.Value;
  });
  var s = {};
  SETTINGS_ROWS.forEach(function (row) {
    var key = row[0];
    var v = raw[key];
    var blank = v === undefined || v === null || String(v).trim() === '';
    if (NUMBER_SETTINGS.indexOf(key) >= 0) {
      var n = blank ? NaN : Number(v);
      s[key] = isFinite(n) ? n : Number(row[1]);
    } else if (key === 'organizations') {
      s[key] = splitList(blank ? row[1] : v);
    } else if (key === 'discord') {
      s[key] = blank ? false : isTicked(v);
    } else if (MONTH_DAY_SETTINGS.indexOf(key) >= 0) {
      // 2.9: empty means no Christmas card, so no default here; a date cell reads as month-day.
      s[key] = blank ? '' : isDateObj_(v) ? normDate(v).slice(5) : String(v).trim();
    } else {
      s[key] = blank ? String(row[1]) : String(v).trim();
    }
  });
  return s;
}

/** A Settings key's default (SETTINGS_ROWS), as text. */
function settingDefault_(key) {
  for (var i = 0; i < SETTINGS_ROWS.length; i++) if (SETTINGS_ROWS[i][0] === key) return String(SETTINGS_ROWS[i][1]);
  return '';
}

/**
 * Settings as typed values with defaults. Memoized per execution (gpBegin_ clears it); 2.10: the
 * rows come from the cross-call cache (cachedRows_).
 */
function settings_() {
  if (!GP_MEMO_.settings) GP_MEMO_.settings = settingsFromRows_(cachedRows_(TAB.settings));
  return GP_MEMO_.settings;
}
