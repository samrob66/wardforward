/**
 * Requests: one Google Form per request category, a private folder per category shared only
 * with its readers, and a month sheet in that folder. A form-submit trigger copies every answer
 * into the sheet (2.9.1: questions the ward added by hand into columns of their own), only then
 * deletes it from the form, and sends notices that say nothing about the
 * request. The daily job stamps Closed on, removes rows 30 days after closing and, on the 1st,
 * moves to a new month sheet and permanently deletes the old file (version history included).
 */

var REQ_Q = {
  name: 'Name',
  contact: 'Phone or email',
  moving: 'Moving in or out',
  date: 'Date',
  forWhom: 'For',
  offer: 'What would you like to give?',
  note: 'Note',
};

/** Question title → request sheet column, with the longest answer kept. */
var REQ_MAP = [
  ['Name', 'Name', 80],
  ['Phone or email', 'Phone or email', 100],
  ['Moving in or out', 'Moving', 20],
  ['Date', 'Moving date', 10],
  ['For', 'For', 20],
  ['What would you like to give?', 'Offer', 300],
  ['Note', 'Note', 200],
];

/**
 * The meals forms (2.7, decision 29): two plain forms, no branching and no prefilled question.
 * Meals for New Moms & Dads asks about the parents and the baby; Meals for Members in Hardship
 * asks about the person asking and an optional second adult. Both ask "Who should the sisters
 * coordinate with?" (and the Other contact's name and phone) under the same titles, so each
 * answer lands in one sheet column. The 2.6 one-form meals kind (meal-request, branching on
 * "What are the meals for?") is archived; answers already in its sheet keep working through the
 * same question titles (MEAL_MAP), MEAL_FOR and its hardship choices (MEAL_COORD_OLD_HARDSHIP).
 */
var MEAL_FOR = ['A new baby', 'A member in hardship'];
var MEAL_DROPOFF = ['Regular drop-off (knock or doorbell)', 'Quiet drop-off (text on arrival)'];
var MEAL_OFTEN = ['Daily', 'Every other day', 'Specific dates'];
var MEAL_COORD_BABY = ['Mom', 'Dad', 'Other'];
var MEAL_COORD_HARDSHIP = ['You', 'Second adult', 'Other'];
var MEAL_COORD_OLD_HARDSHIP = ['Me', 'The second adult', 'Other'];
var MEAL_Q = {
  forWhat: 'What are the meals for?',
  momName: "Mom's name",
  momPhone: "Mom's phone",
  momEmail: "Mom's email",
  dadName: "Dad's name",
  dadPhone: "Dad's phone",
  dadEmail: "Dad's email",
  due: 'Due date',
  induction: 'Induction date (if planned)',
  gender: 'Boy, girl or surprise?',
  yourName: 'Your name',
  yourPhone: 'Your phone',
  yourEmail: 'Your email',
  secondName: "Second adult's name",
  secondPhone: "Second adult's phone",
  secondEmail: "Second adult's email",
  coordinate: 'Who should the sisters coordinate with?',
  otherName: 'Other contact: name',
  otherPhone: 'Other contact: phone',
  address: 'Address',
  start: 'When should meals start?',
  often: 'How often?',
  dates: 'Which dates? (only for specific dates)',
  window: 'Best drop-off time window',
  dropoff: 'Drop-off',
  adults: 'How many adults should the meals feed?',
  kids: 'How many kids?',
  allergies: 'Allergies, restrictions or dislikes',
  likes: 'Favorite foods or cuisines',
};
var MEAL_TEXT = {
  babyOpening:
    'Congratulations on your new baby! The Relief Society service committee would love to bring your family some meals. Meals for a new baby usually start at least 3 days after baby arrives. Best guesses are fine: we will check in with you before anything is scheduled.',
  hardshipOpening: "We're so sorry you're going through a hard time. Fill this in and the Relief Society will be in touch.",
  // The P.S. (decision 28 §2), on the baby form only.
  babyConfirmation:
    "Thank you. A meal coordinator will contact you soon.\n\nAfter baby comes, we'll check back with you: if you're comfortable, we'd love to share a photo, name, gender and birth date with the Relief Society presidency.",
  hardshipConfirmation: 'Thank you. A meal coordinator will contact you soon.',
};

/** Question title → request sheet column (meals), with the longest answer kept. */
var MEAL_MAP = [
  [MEAL_Q.forWhat, 'Meals for', 40],
  [MEAL_Q.momName, "Mom's name", 80],
  [MEAL_Q.momPhone, "Mom's phone", 40],
  [MEAL_Q.momEmail, "Mom's email", 100],
  [MEAL_Q.dadName, "Dad's name", 80],
  [MEAL_Q.dadPhone, "Dad's phone", 40],
  [MEAL_Q.dadEmail, "Dad's email", 100],
  [MEAL_Q.due, 'Due date', 10],
  [MEAL_Q.induction, 'Induction date', 10],
  [MEAL_Q.gender, 'Boy, girl or surprise', 20],
  [MEAL_Q.yourName, 'Adult name', 80],
  [MEAL_Q.yourPhone, 'Adult phone', 40],
  [MEAL_Q.yourEmail, 'Adult email', 100],
  [MEAL_Q.secondName, 'Second adult name', 80],
  [MEAL_Q.secondPhone, 'Second adult phone', 40],
  [MEAL_Q.secondEmail, 'Second adult email', 100],
  [MEAL_Q.coordinate, 'Coordinate with', 60],
  [MEAL_Q.otherName, 'Other contact name', 80],
  [MEAL_Q.otherPhone, 'Other contact phone', 40],
  [MEAL_Q.address, 'Address', 200],
  [MEAL_Q.start, 'Meals start', 100],
  [MEAL_Q.often, 'How often', 40],
  [MEAL_Q.dates, 'Specific dates', 200],
  [MEAL_Q.window, 'Drop-off window', 60],
  [MEAL_Q.dropoff, 'Drop-off', 60],
  [MEAL_Q.adults, 'Adults', 10],
  [MEAL_Q.kids, 'Kids', 10],
  [MEAL_Q.allergies, 'Allergies', 300],
  [MEAL_Q.likes, 'Favorite foods', 300],
];

/** The giving offer form's own words (decision 16). */
var GIVING_TEXT = {
  intro:
    'Thank you for offering to help with Christmas gifts. Only the bishopric and the Christmas gift coordinators see this. A coordinator will contact you. Nothing is emailed back to you.',
  confirmation: 'Thank you. A coordinator will contact you.',
  offerLabel: 'Offer to give at Christmas',
  offerHelp: 'Up to 300 characters. For example: how many families or children you can help, and the kinds of gifts.',
};

function portalFolder_() {
  var id = prop_('PORTAL_FOLDER_ID');
  if (!id) throw new Error('Service Portal folder not found. Run Service Portal > Set up.');
  return DriveApp.getFolderById(id);
}

function joinNames_(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

function requestFormDescription_(s, c) {
  var opening = c.Id === MEAL_BABY_REQUEST_ID ? [MEAL_TEXT.babyOpening, ''] : c.Id === MEAL_HARDSHIP_REQUEST_ID ? [MEAL_TEXT.hardshipOpening, ''] : [];
  if (c.Id === GIVING_ID) {
    return [GIVING_TEXT.intro, '', FORM_FOOTER + (s.contact_email ? '\nContact: ' + s.contact_email : '')].join('\n');
  }
  var who = isTicked(c.Confidential)
    ? 'Only ' + (CONFIDENTIAL_WHO[c.Id] || CONFIDENTIAL_WHO_DEFAULT) + ' see this request.'
    : splitList(c['Owning organizations']).length
    ? 'Only the bishopric, the ' + joinNames_(splitList(c['Owning organizations'])) + ' leaders and the people they name see this request.'
    : 'Only the bishopric and the people it names see this request.';
  return opening
    .concat([who, 'Nothing is emailed back to you; a leader will contact you.', '', FORM_FOOTER + (s.contact_email ? '\nContact: ' + s.contact_email : '')])
    .join('\n');
}

function shortText_(n) {
  return FormApp.createTextValidation().setHelpText('Up to ' + n + ' characters.').requireTextLengthLessThanOrEqualTo(n).build();
}

/**
 * A meals form's questions (2.7, decision 29): one plain form per kind, in the order of the spec
 * (section 4), with no sections, no branching and no prefilled question. hardship: the Members in
 * Hardship form (you and an optional second adult, nothing about a baby); otherwise the New Moms
 * & Dads form (decision 28's baby questions).
 */
function addMealQuestions_(form, hardship) {
  var text = function (title, n, required, help) {
    var it = form.addTextItem().setTitle(title).setRequired(!!required).setValidation(shortText_(n));
    if (help) it.setHelpText(help);
    return it;
  };
  var email = function (title, required) {
    return form
      .addTextItem()
      .setTitle(title)
      .setRequired(!!required)
      .setValidation(FormApp.createTextValidation().setHelpText('An email address.').requireTextIsEmail().build());
  };
  var paragraph = function (title, n, help) {
    var it = form
      .addParagraphTextItem()
      .setTitle(title)
      .setRequired(false)
      .setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(n).build());
    if (help) it.setHelpText(help);
    return it;
  };
  if (hardship) {
    text(MEAL_Q.yourName, 80, true);
    text(MEAL_Q.yourPhone, 40, true);
    email(MEAL_Q.yourEmail, false);
    text(MEAL_Q.secondName, 80, false, 'Optional: another adult in your home the sisters may contact.');
    text(MEAL_Q.secondPhone, 40, false);
    email(MEAL_Q.secondEmail, false);
  } else {
    text(MEAL_Q.momName, 80, true);
    text(MEAL_Q.momPhone, 40, true);
    email(MEAL_Q.momEmail, false);
    text(MEAL_Q.dadName, 80, false);
    text(MEAL_Q.dadPhone, 40, false);
    email(MEAL_Q.dadEmail, false);
  }
  form
    .addParagraphTextItem()
    .setTitle(MEAL_Q.address)
    .setRequired(true)
    .setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(200).build());
  if (!hardship) {
    form.addDateItem().setTitle(MEAL_Q.due).setRequired(true).setHelpText('Your best guess is fine.');
    form.addDateItem().setTitle(MEAL_Q.induction).setRequired(false);
    form.addMultipleChoiceItem().setTitle(MEAL_Q.gender).setChoiceValues(['Boy', 'Girl', 'Surprise']).setRequired(false);
  }
  text(MEAL_Q.start, 100, false, hardship ? 'For example: next Monday.' : 'For example: 3 days after baby comes.');
  form.addMultipleChoiceItem().setTitle(MEAL_Q.often).setChoiceValues(MEAL_OFTEN).setRequired(true);
  text(MEAL_Q.dates, 200, false);
  text(MEAL_Q.window, 60, false, 'For example: 5:30–6:30 pm.');
  form.addMultipleChoiceItem().setTitle(MEAL_Q.dropoff).setChoiceValues(MEAL_DROPOFF).setRequired(true);
  form
    .addCheckboxItem()
    .setTitle(MEAL_Q.coordinate)
    .setChoiceValues(hardship ? MEAL_COORD_HARDSHIP : MEAL_COORD_BABY)
    .setRequired(false)
    .setHelpText('The sisters bringing meals will reach out to the people you tick.');
  text(MEAL_Q.otherName, 80, false, 'Only if you ticked Other.');
  text(MEAL_Q.otherPhone, 40, false, 'Only if you ticked Other.');
  text(MEAL_Q.adults, 10, false, 'Including any extra help staying with you.');
  text(MEAL_Q.kids, 10, false);
  paragraph(MEAL_Q.allergies, 300);
  paragraph(MEAL_Q.likes, 300);
  paragraph(REQ_Q.note, 200, 'Optional, up to 200 characters.');
}

/**
 * The REQ_Q (REQ_MAP) questions a kind's own form asks (2.9.1 review round 1): the one source of
 * truth for addRequestQuestions_ (which builds them) and knownRequestTitle_ (which files them).
 * Meals forms ask only Note of these (their own questions are MEAL_Q); every other kind asks
 * Name and Phone or email, Moving its two, Christmas help For, the giving form the offer, then Note.
 */
function requestFormTitles_(categoryId) {
  if (isMealRequestKind_(categoryId)) return [REQ_Q.note];
  var out = [REQ_Q.name, REQ_Q.contact];
  if (categoryId === 'moving') out.push(REQ_Q.moving, REQ_Q.date);
  if (categoryId === 'christmas') out.push(REQ_Q.forWhom);
  if (categoryId === GIVING_ID) out.push(REQ_Q.offer);
  out.push(REQ_Q.note);
  return out;
}

function addRequestQuestions_(form, c) {
  if (c.Id === MEAL_BABY_REQUEST_ID) return addMealQuestions_(form, false);
  if (c.Id === MEAL_HARDSHIP_REQUEST_ID) return addMealQuestions_(form, true);
  var asks = requestFormTitles_(c.Id);
  var short = shortText_;
  form.addTextItem().setTitle(REQ_Q.name).setRequired(true).setValidation(short(80));
  form.addTextItem().setTitle(REQ_Q.contact).setRequired(true).setValidation(short(100));
  if (asks.indexOf(REQ_Q.moving) >= 0) {
    form.addMultipleChoiceItem().setTitle(REQ_Q.moving).setChoiceValues(['Moving in', 'Moving out']).setRequired(true);
    form.addDateItem().setTitle(REQ_Q.date).setRequired(false);
  }
  if (asks.indexOf(REQ_Q.forWhom) >= 0) {
    form.addMultipleChoiceItem().setTitle(REQ_Q.forWhom).setChoiceValues(['My family', 'Another family']).setRequired(true);
  }
  if (asks.indexOf(REQ_Q.offer) >= 0) {
    form
      .addParagraphTextItem()
      .setTitle(REQ_Q.offer)
      .setRequired(true)
      .setHelpText(GIVING_TEXT.offerHelp)
      .setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(300).build());
  }
  form
    .addParagraphTextItem()
    .setTitle(REQ_Q.note)
    .setRequired(false)
    .setHelpText(
      c.Id === GIVING_ID
        ? 'Optional, up to 200 characters, e.g. when you can deliver.'
        : 'Optional, up to 200 characters. Please leave out health or money details; a leader will ask what they need.'
    )
    .setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(200).build());
}

function requestFormConfirmation_(c) {
  if (c.Id === MEAL_BABY_REQUEST_ID) return MEAL_TEXT.babyConfirmation;
  if (c.Id === MEAL_HARDSHIP_REQUEST_ID) return MEAL_TEXT.hardshipConfirmation;
  return c.Id === GIVING_ID ? GIVING_TEXT.confirmation : 'Thank you. A leader will contact you.';
}

/**
 * The request tab of a request sheet, with any header this version needs added at the end (a
 * sheet made before a header existed, e.g. Offer, keeps working). extras (2.9.1, decision 32):
 * the answers to questions the portal doesn't know ({title, nth, text}, from extraAnswers_);
 * each is put into row under its own column (extraColumns_), added at the end the first time.
 */
function requestTable_(ss, row, categoryId, extras) {
  var t = tabOf_(ss, REQUEST_TAB);
  var added = extras && extras.length ? extraColumns_(t, row, extras) : [];
  var missing = Object.keys(row || {}).filter(function (k) {
    return t.headers.indexOf(k) < 0;
  });
  if (!missing.length) return t;
  ensureTab_(ss, REQUEST_TAB, uniq_(t.headers.filter(String).concat(requestHeadersFor_(categoryId)).concat(Object.keys(row))));
  if (added.length) markExtraColumns_(ss.getSheetByName(REQUEST_TAB), added);
  return tabOf_(ss, REQUEST_TAB);
}

// ---------- every answer is kept (2.9.1, decision 32) ----------

/** The most kept of an answer the portal doesn't know, and of its column's name. */
var EXTRA_VALUE_MAX = 1000;
var EXTRA_NAME_MAX = 100;
var EXTRA_NAME_PREFIX = 'Form: ';
/**
 * The first line of an added column's header note names its form question: it is how an answer
 * finds its column again (the header may be clipped, numbered or renamed by a leader), and it is
 * carried to the next month's sheet.
 */
var EXTRA_NOTE_KEY = 'Form question: ';
/** Form items that are not questions (FormApp.ItemType names). */
var NON_QUESTION_ITEMS = ['SECTION_HEADER', 'PAGE_BREAK', 'IMAGE', 'VIDEO'];

/** A question title as one line of text ('' for a section header, an image or an untitled question). */
function extraTitle_(title) {
  return String(title == null ? '' : title)
    .replace(/\s+/g, ' ')
    .trim();
}

function extraNoteKey_(title, nth) {
  return EXTRA_NOTE_KEY + title + (nth > 1 ? ' (question ' + nth + ' with this title)' : '');
}

function extraNote_(title, nth) {
  return [
    extraNoteKey_(title, nth),
    'An answer to a question added to this form by hand, kept as text (up to ' + EXTRA_VALUE_MAX + ' characters).',
    'Never shown publicly, never emailed and never copied by Make opportunity; removed with its row 30 days after it closes.',
    'You may rename this column: answers keep coming here while this note stays.',
  ].join('\n');
}

/** Whether a request sheet column name is the portal's (any request or meals column, or one read as a date, time or box). */
function isReservedRequestColumn_(name) {
  var low = String(name).toLowerCase();
  var lists = [REQUEST_HEADERS, MEAL_REQUEST_HEADERS, MEAL_BABY_HEADERS, MEAL_HARDSHIP_HEADERS, CHECKBOX_COLS, DATE_COLS, TIME_COLS, LOCAL_DT_COLS, MONTH_COLS];
  return lists.some(function (list) {
    return list.some(function (h) {
      return h.toLowerCase() === low;
    });
  });
}

/** clip, never cutting a character in two, without spaces at the ends. */
function clipName_(s, n) {
  var out = clip(s, n);
  if (/[\uD800-\uDBFF]$/.test(out)) out = out.slice(0, -1);
  return out.trim();
}

/**
 * A new column's name for a question title: the title (at most 100 characters), or, when that
 * is the portal's own column, already used (any case) or could be read as a formula, "Form:
 * <title>", then "Form: <title> 2", 3… (all at most 100 characters). taken: lower-cased names in use.
 */
function extraColumnName_(title, taken, prefixed) {
  var base = clipName_(title, EXTRA_NAME_MAX);
  if (base && !prefixed && !isReservedRequestColumn_(base) && !/^[=+\-@']/.test(base) && !taken[base.toLowerCase()]) return base;
  for (var n = 1; ; n++) {
    var suffix = n > 1 ? ' ' + n : '';
    var name = EXTRA_NAME_PREFIX + clipName_(title, EXTRA_NAME_MAX - EXTRA_NAME_PREFIX.length - suffix.length) + suffix;
    if (!taken[name.toLowerCase()]) return name;
  }
}

/**
 * An answer as text: lists (checkboxes) joined with ", ", a grid as "<row>: <answers>; …", a file
 * upload as links to its files. Nothing is interpreted. item may lack getType (then by shape).
 */
function answerText_(item, v) {
  var type = '';
  try {
    type = String(item.getType());
  } catch (e) {
    type = '';
  }
  var s = function (x) {
    return String(x == null ? '' : x).trim();
  };
  if (!Array.isArray(v)) return s(v);
  if (type === 'FILE_UPLOAD') {
    return v
      .map(s)
      .filter(String)
      .map(function (id) {
        return 'https://drive.google.com/open?id=' + encodeURIComponent(id);
      })
      .join(', ');
  }
  var grid = type === 'GRID' || type === 'CHECKBOX_GRID' || v.some(Array.isArray);
  if (!grid) return v.map(s).filter(String).join(', ');
  var rows = [];
  try {
    if (type === 'GRID') rows = item.asGridItem().getRows();
    if (type === 'CHECKBOX_GRID') rows = item.asCheckboxGridItem().getRows();
  } catch (e) {
    rows = [];
  }
  return v
    .map(function (cell, i) {
      var text = (Array.isArray(cell) ? cell : [cell]).map(s).filter(String).join(', ');
      return text ? (rows[i] ? s(rows[i]) + ': ' : '') + text : '';
    })
    .filter(String)
    .join('; ');
}

/**
 * For each answer in list ({item, title}), which question with that title it is (1, 2…): its place
 * among the form's questions with the same title, so a second "Comments" keeps its column even
 * when the first is left blank. Without the form's questions, the order answered.
 */
function questionOrdinals_(form, list) {
  try {
    // Section headers, page breaks, images and videos take no answer, so they never count.
    var order = form
      .getItems()
      .filter(function (it) {
        var type = '';
        try {
          type = String(it.getType());
        } catch (e) {
          type = '';
        }
        return NON_QUESTION_ITEMS.indexOf(type) < 0;
      })
      .map(function (it) {
        return { id: String(it.getId()), title: extraTitle_(it.getTitle()) };
      });
    return list.map(function (x) {
      var id = String(x.item.getId());
      var n = 0;
      for (var i = 0; i < order.length; i++) {
        if (order[i].title !== x.title) continue;
        n++;
        if (order[i].id === id) return n;
      }
      throw new Error('question not on the form');
    });
  } catch (e) {
    var seen = {};
    return list.map(function (x) {
      seen[x.title] = (seen[x.title] || 0) + 1;
      return seen[x.title];
    });
  }
}

/**
 * Whether question title (exactly as on the form) is one the portal files into its own column for
 * this kind: only a question that kind's own form asks (2.9.1 review round 1). A "Date" on the
 * giving form, a "For" on Moving or a "Name" on a meals form is an added answer, kept whole.
 */
function knownRequestTitle_(categoryId, title) {
  if (requestFormTitles_(categoryId).indexOf(title) >= 0) return true;
  if (!isMealRequestKind_(categoryId)) return false;
  var cols = requestHeadersFor_(categoryId);
  return MEAL_MAP.some(function (m) {
    return m[0] === title && cols.indexOf(m[1]) >= 0;
  });
}

/** The stand-in title of an answered question with no title (2.9.1 review round 1). */
function untitledQuestion_(nth) {
  return '(untitled question ' + nth + ')';
}

/**
 * Splits a response's answers (list of {raw, title, nth, item, v}) for a kind: known ({title:
 * text}, the portal's own questions, first of each title) and extras ([{title, nth, text,
 * untitled}], every other answer, text clipped at 1,000 characters). A question with no title
 * is kept as "(untitled question N)" (N: its place among the form's untitled questions).
 */
function splitAnswers_(categoryId, list) {
  var known = {};
  var extras = [];
  list.forEach(function (x) {
    if (x.nth === 1 && knownRequestTitle_(categoryId, x.raw) && !(x.raw in known)) {
      known[x.raw] = Array.isArray(x.v) ? x.v.join(', ') : String(x.v == null ? '' : x.v);
      return;
    }
    var text = extraValue_(x.item, x.v);
    if (!text) return;
    if (x.title) extras.push({ title: x.title, nth: x.nth, text: text });
    else extras.push({ title: untitledQuestion_(x.nth), nth: 1, text: text, untitled: true });
  });
  return { known: known, extras: extras };
}

/** An added answer's stored text: answerText_, clipped at 1,000 characters. */
function extraValue_(item, v) {
  return clip(answerText_(item, v), EXTRA_VALUE_MAX).trim();
}

/**
 * Puts each extra answer into row under its column: the column whose header note names that
 * question, else a new name (extraColumnName_). Returns the new columns [{header, note}] for
 * requestTable_ to add. A column a leader added by hand is never written to.
 */
function extraColumns_(t, row, extras) {
  var n = t.headers.length;
  var notes = n ? t.sheet.getRange(1, 1, 1, n).getNotes()[0] : [];
  var byKey = {};
  var taken = {};
  t.headers.forEach(function (h, i) {
    if (!h) return;
    taken[h.toLowerCase()] = true;
    var key = String(notes[i] == null ? '' : notes[i]).split('\n')[0];
    // A noted column a leader renamed to one of the portal's names (e.g. Status) is never written
    // to: the close and purge read that column (review round 1). A new Form: column takes over.
    if (key.indexOf(EXTRA_NOTE_KEY) === 0 && !(key in byKey) && !isReservedRequestColumn_(h)) byKey[key] = h;
  });
  Object.keys(row).forEach(function (k) {
    taken[k.toLowerCase()] = true;
  });
  var added = [];
  extras.forEach(function (x) {
    var key = extraNoteKey_(x.title, x.nth);
    var h = byKey[key];
    if (h && h in row) h = null; // already holding another answer of this response
    if (!h) {
      h = extraColumnName_(x.title, taken, x.untitled);
      taken[h.toLowerCase()] = true;
      byKey[key] = h;
      added.push({ header: h, note: extraNote_(x.title, x.nth) });
    }
    row[h] = x.text;
  });
  return added;
}

/** An added column's header note and its plain-text format (answers stay as typed). */
function markExtraColumns_(sh, added) {
  var headers = table_(sh).headers;
  var below = sh.getMaxRows() - 1;
  added.forEach(function (a) {
    var col = headers.indexOf(a.header) + 1;
    if (!col) return;
    sh.getRange(1, col).setNote(a.note);
    if (below > 0) sh.getRange(2, col, below, 1).setNumberFormat('@');
  });
}

/** The next month's sheet keeps the added columns' notes and text format (rotateRequestFile_). */
function carryExtraColumns_(oldTable, sh) {
  var n = oldTable.headers.length;
  if (!n) return;
  var notes = oldTable.sheet.getRange(1, 1, 1, n).getNotes()[0];
  var added = [];
  oldTable.headers.forEach(function (h, i) {
    var note = String(notes[i] == null ? '' : notes[i]);
    if (h && note.indexOf(EXTRA_NOTE_KEY) === 0) added.push({ header: h, note: note });
  });
  if (added.length) markExtraColumns_(sh, added);
}

/**
 * The request sheet's headers for a kind: the standard ones, then that kind's meals ones (2.7:
 * each meals kind only its own; the old 2.6 meal-request sheet keeps its full list).
 */
function requestHeadersFor_(categoryId) {
  if (categoryId === MEAL_BABY_REQUEST_ID) return REQUEST_HEADERS.concat(MEAL_BABY_HEADERS);
  if (categoryId === MEAL_HARDSHIP_REQUEST_ID) return REQUEST_HEADERS.concat(MEAL_HARDSHIP_HEADERS);
  if (categoryId === MEAL_REQUEST_ID) return REQUEST_HEADERS.concat(MEAL_REQUEST_HEADERS);
  return REQUEST_HEADERS;
}

/** Whether request kind id is a meals kind (its drafts are meal posts; 2.6 or 2.7). */
function isMealRequestKind_(id) {
  return MEAL_REQUEST_IDS.indexOf(String(id == null ? '' : id)) >= 0;
}

/** Whether a meals request row is about a new baby (2.7: by its kind; the old 2.6 kind: by its Meals for answer). */
function isBabyMealRow_(categoryId, r) {
  if (categoryId === MEAL_BABY_REQUEST_ID) return true;
  if (categoryId === MEAL_HARDSHIP_REQUEST_ID) return false;
  return String((r && r['Meals for']) || '').trim() !== MEAL_FOR[1];
}

/** Adds any request-sheet column this version needs (e.g. Make opportunity) to an older sheet. */
function ensureRequestColumns_(ss, categoryId) {
  var t = tabOf_(ss, REQUEST_TAB);
  var want = requestHeadersFor_(categoryId);
  var missing = want.filter(function (h) {
    return t.headers.indexOf(h) < 0;
  });
  if (missing.length) ensureTab_(ss, REQUEST_TAB, uniq_(t.headers.filter(String).concat(want)));
  else writeHeaderNotes_(ss.getSheetByName(REQUEST_TAB), REQUEST_TAB, t.headers); // 2.5.3: Set up refreshes the notes
}

// ---------- turning a request into a draft opportunity (2.2, decision 19) ----------

/**
 * The request kind's Opportunity category row, when it names a live Opportunity category. The old
 * 2.6 meals kind names two, [new baby, hardship], and the row's Meals for answer picks one; the
 * 2.7 meals kinds each name their own.
 */
function draftCategoryFor_(kind, catsById, r) {
  var ids = splitList(kind['Opportunity category']);
  var hardship = kind.Id === MEAL_REQUEST_ID && String((r && r['Meals for']) || '').trim() === MEAL_FOR[1];
  var id = hardship && ids.length > 1 ? ids[1] : ids[0] || '';
  var oc = id ? catsById[id] : null;
  if (!oc || oc.Kind !== CATEGORY_KIND.opportunity || isTicked(oc.Archived)) return null;
  return oc;
}

/**
 * The Posts and Slots rows for a draft made from request row r of request kind `kind` into
 * opportunity category oc. Public fields come only from the category: nothing from the request
 * but (when Copy contact is ticked) its name and contact in Private details, and its Moving date.
 */
function draftFromRequest_(s, kind, oc, r, todayLocal, nowLocal) {
  var org = splitList(oc['Owning organizations'])[0] || splitList(kind['Owning organizations'])[0] || 'Bishopric';
  var audiences = audiencesOf_(oc['Default audiences']);
  if (!audiences.length) audiences = org === 'Relief Society' ? ['Sisters'] : org === 'Elders Quorum' ? ['Brothers'] : AUDIENCES.slice();
  var date = isDateStr(r['Moving date']) && r['Moving date'] >= todayLocal ? r['Moving date'] : addDays(todayLocal, 7);
  var privateDetails = isTicked(r['Copy contact to private details'])
    ? 'Requested by ' + String(r.Name == null ? '' : r.Name).trim() + ', ' + String(r['Phone or email'] == null ? '' : r['Phone or email']).trim()
    : '';
  var postId = newId_('p');
  return {
    post: {
      'Post id': postId,
      'Public id': newId_(''),
      Organization: org,
      Category: String(oc.Id),
      Title: oc.Name,
      Audiences: audiences.join(', '),
      'Public note': '',
      'Private details': privateDetails,
      'Cancel cutoff hours': s.default_cancel_cutoff_hours,
      Status: POST_STATUS.draft,
      'Created by': 'request ' + r['Request id'],
      'Created at': nowLocal,
      'Last changed by': 'From a request',
      'Last changed at': nowLocal,
    },
    slot: { 'Slot id': newId_('t'), 'Post id': postId, Date: date, Start: '', End: '', Role: 'Help', Needed: 1, 'Role note': '', 'Bringing prompt': '', Filled: 0, Waiting: 0 },
  };
}

/** The first word of a name ('' when blank). */
function firstWord_(name) {
  return String(name == null ? '' : name).trim().split(/\s+/)[0] || '';
}

/**
 * The meal post's title from the named parents or adults: "Meals for the Sample family" when every
 * named person shares a last name, else "Meals for Anna and Ben" (their first names; the
 * coordinator's choice, 2.6 review), else "Meals for a family". A one-word name has no last name.
 */
function mealTitle_(names) {
  var f = familyName_(names);
  if (!f.text) return 'Meals for a family';
  return f.same ? 'Meals for the ' + f.text + ' family' : 'Meals for ' + f.text;
}

/** {same, text}: the shared last name (same) or the first names joined with "and"; text '' when nobody is named. */
function familyName_(names) {
  var list = names
    .map(function (n) {
      return String(n == null ? '' : n).trim();
    })
    .filter(String);
  if (!list.length) return { same: false, text: '' };
  var lasts = list.map(function (n) {
    var w = n.split(/\s+/);
    return w.length > 1 ? w[w.length - 1] : '';
  });
  var same = lasts.every(function (l) {
    return l && l.toLowerCase() === lasts[0].toLowerCase();
  });
  return same ? { same: true, text: lasts[0] } : { same: false, text: joinNames_(list.map(firstWord_)) };
}

/**
 * The family's names for a greeting (2.13, decision 42), from the named parents or adults (blank
 * ones skipped, spaces collapsed): one person as typed ("Mary Sample", "Mary"); everyone with the
 * same last name (any case) "Mary and Gary Sample" (the first person's spelling); everyone with a
 * one-word name "Mary and Gary"; else the full names "Mary Sample and Gary Testing". '' for nobody.
 */
function greetingNames_(names) {
  var list = (names || [])
    .map(function (n) {
      return String(n == null ? '' : n)
        .trim()
        .split(/\s+/)
        .join(' ');
    })
    .filter(String);
  if (list.length <= 1) return list.join('');
  var words = list.map(function (n) {
    return n.split(' ');
  });
  var full = words.every(function (w) {
    return w.length > 1;
  });
  if (full) {
    var last = words[0][words[0].length - 1];
    var same = words.every(function (w) {
      return w[w.length - 1].toLowerCase() === last.toLowerCase();
    });
    if (same) {
      return (
        joinNames_(
          words.map(function (w) {
            return w.slice(0, -1).join(' ');
          })
        ) +
        ' ' +
        last
      );
    }
  }
  return joinNames_(list);
}

/**
 * A meals draft's Public note from the category's Greeting template (2.13): every exact {names}
 * becomes greetingNames_(names) (split / join, so nothing in the names is read as a pattern);
 * any other {…} stays as typed. '' when the template is blank or nobody is named. Clipped to the
 * Public note's limit and made safe for a cell.
 */
function fillGreeting_(template, names) {
  var t = String(template == null ? '' : template);
  if (!t.trim()) return '';
  var who = greetingNames_(names);
  if (!who) return '';
  return sanitizeCell(clip(t.split('{names}').join(who).trim(), 2000));
}

/**
 * Check health lines (2.13): a Greeting template on a category that is not a meals one (the two
 * meals ids, or the Opportunity category of any meals request kind) is ignored; say so once each.
 */
function greetingHealthLines_(categories) {
  var cats = categories || [];
  var meals = MEAL_CATEGORY_IDS.slice();
  cats.forEach(function (c) {
    if (isMealRequestKind_(c.Id)) meals = meals.concat(splitList(c['Opportunity category']));
  });
  var out = [];
  cats.forEach(function (c) {
    var id = String(c.Id == null ? '' : c.Id).trim();
    if (!String(c['Greeting template'] == null ? '' : c['Greeting template']).trim()) return;
    if (meals.indexOf(id) >= 0) return;
    out.push((String(c.Name == null ? '' : c.Name).trim() || id) + ' has a Greeting template, but only meals categories use it; it is ignored.');
  });
  return out;
}

/**
 * A meals draft (2.6, decision 28; changes decision 19 for meals only, by Sam's choice: "Go ahead
 * and include their names"). Public: the title (mealTitle_), allergies, food
 * likes, how many it feeds, the drop-off window and kind, and the first names to coordinate
 * with; the Public note is the category's Greeting template with the family's names (2.13,
 * decision 42; blank template: blank, as 2.10 made it; when meals start and how often stay in the
 * request sheet). Private: the address, the
 * phones of the people ticked to coordinate with and the Other contact. Family emails: the addresses of the people ticked (or all
 * given, when nobody is ticked). No dates (the coordinator adds them once baby is here) and
 * Show on Serve = No (ministering sisters first). Never anything about ministering assignments.
 */
function mealDraftFromRequest_(s, kind, oc, r, nowLocal) {
  var v = function (k) {
    return String(r[k] == null ? '' : r[k]).trim();
  };
  var baby = isBabyMealRow_(kind.Id, r);
  // Each person's tick: its choice on the form (hardship 2.7: You / Second adult, which map like
  // Mom / Dad; the old 2.6 form said Me / The second adult).
  var people = baby
    ? [
        { ticks: [MEAL_COORD_BABY[0]], name: v("Mom's name"), phone: v("Mom's phone"), email: v("Mom's email") },
        { ticks: [MEAL_COORD_BABY[1]], name: v("Dad's name"), phone: v("Dad's phone"), email: v("Dad's email") },
      ]
    : [
        { ticks: [MEAL_COORD_HARDSHIP[0], MEAL_COORD_OLD_HARDSHIP[0]], name: v('Adult name'), phone: v('Adult phone'), email: v('Adult email') },
        { ticks: [MEAL_COORD_HARDSHIP[1], MEAL_COORD_OLD_HARDSHIP[1]], name: v('Second adult name'), phone: v('Second adult phone'), email: v('Second adult email') },
      ];
  var ticks = splitList(v('Coordinate with'));
  // 2.13.1 (spec 2026-12-03 both-parents fix): an answer with the whole word "both", any case
  // (a multiple-choice "Both Mom & Dad", "Both of us"), ticks both people; Other stays exact.
  var both = ticks.some(function (t) {
    return /\bboth\b/i.test(t);
  });
  var ticked = both ? people : people.filter(function (p) {
    return p.ticks.some(function (t) {
      return ticks.indexOf(t) >= 0;
    });
  });
  var reach = ticked.length ? ticked : people;
  var title = mealTitle_(
    people.map(function (p) {
      return p.name;
    })
  );
  var serves = [];
  var adults = v('Adults');
  var kids = v('Kids');
  if (adults) serves.push(adults + (adults === '1' ? ' adult' : ' adults'));
  if (kids) serves.push(kids + (kids === '1' ? ' kid' : ' kids'));
  var dropoff = /^quiet/i.test(v('Drop-off')) ? 'Quiet' : /^regular/i.test(v('Drop-off')) ? 'Regular' : '';
  var lines = [];
  if (v('Address')) lines.push('Address: ' + v('Address'));
  reach.forEach(function (p) {
    if (p.phone) lines.push((firstWord_(p.name) || p.ticks[0]) + ': ' + p.phone);
  });
  if (ticks.indexOf('Other') >= 0 && (v('Other contact name') || v('Other contact phone'))) {
    lines.push('Other contact: ' + [v('Other contact name'), v('Other contact phone')].filter(String).join(', '));
  }
  // 2.10 (spec 5.4, Sam): when meals start and how often stay in the request sheet. 2.13
  // (decision 42): the Public note is the category's Greeting template with {names} filled
  // (blank template or nobody named: blank, as in 2.10).
  var greeting = fillGreeting_(
    oc['Greeting template'],
    people.map(function (p) {
      return p.name;
    })
  );
  var postId = newId_('p');
  return {
    post: {
      'Post id': postId,
      'Public id': newId_(''),
      Organization: splitList(oc['Owning organizations'])[0] || splitList(kind['Owning organizations'])[0] || 'Relief Society',
      Category: String(oc.Id),
      Title: clip(title, 100),
      Audiences: (audiencesOf_(oc['Default audiences']).length ? audiencesOf_(oc['Default audiences']) : ['Sisters']).join(', '),
      'Public note': greeting,
      'Private details': clip(lines.join('\n'), 1000),
      'Cancel cutoff hours': s.default_cancel_cutoff_hours,
      Status: POST_STATUS.draft,
      'Created by': 'request ' + r['Request id'],
      'Created at': nowLocal,
      'Last changed by': 'From a request',
      'Last changed at': nowLocal,
      'Show on Serve': 'No',
      Allergies: clip(v('Allergies'), 300),
      'Food likes': clip(v('Favorite foods'), 300),
      Serves: clip(serves.join(', '), 60),
      'Drop-off window': clip(v('Drop-off window'), 60),
      'Drop-off': dropoff,
      'Coordinate with': clip(
        joinNames_(
          ticked
            .map(function (p) {
              return firstWord_(p.name);
            })
            .filter(String)
        ),
        100
      ),
      'Family emails': uniq_(
        reach
          .map(function (p) {
            return p.email;
          })
          .filter(isEmail)
          .map(normEmail)
      ).join(', '),
      Progress: '',
    },
    slot: null,
  };
}

/**
 * Hourly job part: every request row with Make opportunity ticked and Posted as blank (or "Not
 * made: ...") becomes a Draft opportunity (never Open). Each request sheet is read without the
 * lock; only a sheet with a ticked row takes the script lock and is read again before anything is
 * written. Posted as is written and the box unticked, so a row is made once: a draft already made
 * for that request id (this run's included) is found by its Created by instead of made again, and
 * a row typed by hand without a Request id first gets one. A sheet without the 2.2 columns has
 * nothing ticked (Set up adds them). Notices go out after the lock, only to people who can edit
 * the draft, and say nothing about the request. A file that fails is reported at the end; the
 * others still run.
 */
function makeDraftsFromRequests_(only) {
  // 2.10 (decision 34, spec 5.1): only = {sheetId, rows: [row numbers]} from gpOnRequestEdit: just
  // that request sheet and just those ticked rows, at once. Without it: every sheet (hourly).
  var onlyRows = null;
  if (only && only.sheetId) {
    onlyRows = {};
    (only.rows || []).forEach(function (n) {
      onlyRows[Number(n)] = true;
    });
  }
  var s = settings_();
  var today = todayLocal_();
  var categories = categories_();
  var catsById = indexBy_(categories, 'Id');
  var made = [];
  var errors = [];
  var isMarked = function (r) {
    return isTicked(r['Make opportunity']) && (!onlyRows || onlyRows[r._row]);
  };
  systemTab_(SYS_TAB.requestFiles)
    .rows()
    .forEach(function (f) {
      var kind = catsById[f['Category id']];
      if (!f['Sheet id'] || !kind) return;
      if (onlyRows && String(f['Sheet id']) !== String(only.sheetId)) return;
      try {
        var ss = SpreadsheetApp.openById(f['Sheet id']);
        var peek = tabOf_(ss, REQUEST_TAB);
        if (peek.headers.indexOf('Make opportunity') < 0 || !peek.rows().some(isMarked)) return;
        withLock_(function () {
          var t = tabOf_(ss, REQUEST_TAB);
          var ticked = t.rows().filter(isMarked);
          if (!ticked.length) return;
          var now = nowLocal_();
          var postsT = serviceTab_(TAB.posts);
          var byCreator = indexBy_(postsT.rows(), 'Created by');
          ticked.forEach(function (r) {
            // Already made: just untick. A "Not made: ..." row may be ticked again once fixed.
            var postedAs = String(r['Posted as'] == null ? '' : r['Posted as']).trim();
            if (postedAs && postedAs.indexOf('Not made') !== 0) {
              t.update(r, { 'Make opportunity': false });
              return;
            }
            var oc = draftCategoryFor_(kind, catsById, r);
            if (!oc) {
              var set = String(kind['Opportunity category'] == null ? '' : kind['Opportunity category']).trim();
              t.update(r, {
                'Posted as':
                  'Not made: set Opportunity category for ' + kind.Name + ' to the Id of an Opportunity row in Categories (now: ' + (set || 'blank') + ')',
                'Make opportunity': false,
              });
              return;
            }
            // A row typed by hand may have no Request id: give it one, so it never matches another.
            if (!String(r['Request id'] == null ? '' : r['Request id']).trim()) t.update(r, { 'Request id': newId_('r') });
            var key = 'request ' + String(r['Request id']).trim();
            var post = byCreator[key];
            if (!post) {
              var d = isMealRequestKind_(kind.Id) ? mealDraftFromRequest_(s, kind, oc, r, now) : draftFromRequest_(s, kind, oc, r, today, now);
              postsT.append(d.post);
              if (d.slot) serviceTab_(TAB.slots).append(d.slot);
              post = d.post;
              byCreator[key] = post;
              made.push({ kind: kind, post: post });
            }
            t.update(r, {
              'Posted as': 'Draft made ' + today + ' — finish and publish it on the leader page (' + post.Title + ', ' + post['Post id'] + ')',
              'Make opportunity': false,
            });
          });
        });
      } catch (err) {
        var msg = clip(err && err.message ? err.message : err, 200);
        log_('draft from request error', f['Category id'] + ' | ' + msg);
        errors.push(f['Category id'] + ': ' + msg);
      }
    });
  if (made.length) {
    var leaders = leaders_();
    made.forEach(function (m) {
      draftNoticeRecipients_(m.kind, m.post, leaders, s.organizations, categories).forEach(function (to) {
        var t = tplDraftFromRequest_(s, m.kind.Name);
        sendOrQueue_({ to: to, subject: t.subject, html: t.html, text: t.text, priority: 'normal' });
      });
    });
  }
  if (errors.length) throw new Error(errors.join(' ; '));
  return made.length;
}

/**
 * Installable onEdit trigger on each request sheet whose kind has an Opportunity category (2.10,
 * decision 34, spec 5.1; Install triggers makes them): ticking Make opportunity makes the Draft
 * at once, by the same rules, lock and "never twice" as the hourly job, for those rows only. Any
 * other edit returns at once. Runs only for a real edit event (a web visitor can't send a range or
 * a spreadsheet). Never throws; the hourly job stays the backstop.
 */
function gpOnRequestEdit(e) {
  if (!isEditEvent_(e)) return;
  gpBegin_();
  logBegin_();
  try {
    onRequestEdit_(e);
  } catch (err) {
    log_('request edit error', clip(err && err.message ? err.message : err, 200));
  } finally {
    logFlush_();
  }
}

/** A real onEdit event carries functions; JSON from a web visitor can't. */
function isEditEvent_(e) {
  return !!(
    e &&
    e.range &&
    e.source &&
    typeof e.range.getSheet === 'function' &&
    typeof e.range.getRow === 'function' &&
    typeof e.range.getColumn === 'function' &&
    typeof e.source.getId === 'function'
  );
}

function onRequestEdit_(e) {
  var range = e.range;
  var sh = range.getSheet();
  if (sh.getName() !== REQUEST_TAB) return;
  var c0 = range.getColumn();
  var c1 = c0 + range.getNumColumns() - 1;
  var lastCol = sh.getLastColumn();
  if (!lastCol || c0 > lastCol) return;
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h).trim();
  });
  var col = headers.indexOf('Make opportunity') + 1;
  if (!col || col < c0 || col > c1) return;
  var r0 = Math.max(2, range.getRow());
  var r1 = range.getRow() + range.getNumRows() - 1;
  if (r1 < r0) return;
  var rows = [];
  sh.getRange(r0, col, r1 - r0 + 1, 1)
    .getValues()
    .forEach(function (v, i) {
      if (isTicked(v[0])) rows.push(r0 + i);
    });
  if (!rows.length) return;
  makeDraftsFromRequests_({ sheetId: String(e.source.getId()), rows: rows });
}

/** Whether a request kind's rows can be turned into drafts (its Opportunity category is set). */
function hasOpportunityCategory_(kind) {
  return !!kind && kind.Kind === CATEGORY_KIND.request && splitList(kind['Opportunity category']).length > 0;
}

/** The request kind's Notify people who can edit the draft, else the post's notice recipients. */
function draftNoticeRecipients_(kind, post, leaders, organizations, categories) {
  var byEmail = {};
  leaders.forEach(function (l) {
    if (isEmail(l.Email)) byEmail[normEmail(l.Email)] = l;
  });
  var to = requestNotifyList(kind, leaders).to.filter(function (e) {
    var l = byEmail[e];
    return !!l && canEditPost(leaderAccess(l, organizations, categories), e, post);
  });
  return to.length ? to : noticeRecipients(post, leaders);
}

/** Script cache key prefix for a request form's public link (cleared by buildRequestForms_). */
var FORM_URL_CACHE_PREFIX = 'form_url_';

/**
 * A request form's public link (2.7): the short forms.gle link when Google gives one
 * (Form.shortenFormUrl), else its published link. Cached per form for 6 hours, so the Forms tab
 * opens no form on most visits. Throws when the form can't be opened.
 */
function formPublicUrl_(formId) {
  var key = FORM_URL_CACHE_PREFIX + formId;
  var cached = null;
  try {
    cached = cache_().get(key);
  } catch (e) {
    cached = null;
  }
  if (cached) return cached;
  var form = FormApp.openById(formId);
  var published = form.getPublishedUrl();
  var url = published;
  try {
    var short = form.shortenFormUrl(published);
    if (short && /^https:\/\/\S+$/i.test(String(short))) url = String(short);
  } catch (e) {
    // no short link: the published one works the same
  }
  try {
    cache_().put(key, url, FORM_URL_CACHE_SECONDS);
  } catch (e) {
    // answer anyway
  }
  return url;
}

/** Forgets every cached request form link (Set up, which may make new forms). */
function clearFormUrlCache_() {
  try {
    var keys = systemTab_(SYS_TAB.requestFiles)
      .rows()
      .filter(function (f) {
        return f['Form id'];
      })
      .map(function (f) {
        return FORM_URL_CACHE_PREFIX + f['Form id'];
      });
    keys.forEach(function (k) {
      cache_().remove(k);
    });
  } catch (e) {
    // the cache expires on its own
  }
}

/**
 * Set up's lines naming every request form (not archived) with its link (2.7, decision 29: every
 * form is shared only by leaders, from the leader page's Forms tab). The Christmas giving form
 * says when it is also on the Service Opportunities page (decision 17).
 */
function formLinkLines_() {
  var files = indexBy_(systemTab_(SYS_TAB.requestFiles).rows(), 'Category id');
  var out = [];
  categories_()
    .forEach(function (c) {
      if (c.Kind !== CATEGORY_KIND.request || isTicked(c.Archived)) return;
      var f = files[c.Id];
      if (!f || !f['Form id']) return;
      var where = c.Id === GIVING_ID && isTicked(c['On Serve page']) ? ' (also on the Service Opportunities page)' : '';
      try {
        out.push(c.Name + where + ': ' + formPublicUrl_(f['Form id']));
      } catch (e) {
        out.push(c.Name + ': could not open its form (' + clip(e && e.message ? e.message : e, 120) + ').');
      }
    });
  if (out.length) out.unshift('Request form links (leaders share them from the Forms tab on the leader page, only after talking with the member):');
  return out;
}

/** A new month sheet for a category in its folder. Returns the Spreadsheet. */
function newRequestSheet_(folder, categoryName, month, headers) {
  var ss = SpreadsheetApp.create('Requests – ' + categoryName + ' – ' + month);
  var first = ss.getSheets()[0];
  first.setName(REQUEST_TAB);
  var sh = ensureTab_(ss, REQUEST_TAB, headers || REQUEST_HEADERS);
  var t = table_(sh);
  var rowsBelow = sh.getMaxRows() - 1;
  if (rowsBelow > 0) {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(REQUEST_STATUS, true).setAllowInvalid(false).build();
    sh.getRange(2, t.headers.indexOf('Status') + 1, rowsBelow, 1).setDataValidation(rule);
  }
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  return ss;
}

/**
 * The template form's file id from Settings form_template_url: {id}, {error} or null (blank).
 * Takes the editor link (…/forms/d/<id>/edit) or a bare id. A published …/forms/d/e/…/viewform
 * link is not the file id, so it is refused with what to paste instead.
 */
function formTemplateId_(url) {
  var u = String(url == null ? '' : url).trim();
  if (!u) return null;
  if (/\/forms\/d\/e\//.test(u) || /\/viewform\b/.test(u)) {
    return { error: "form_template_url: paste the form's edit link (from the form editor's address bar), not its viewform link." };
  }
  var m = /\/forms\/d\/([A-Za-z0-9_-]+)/.exec(u);
  if (m) return { id: m[1] };
  if (/^[A-Za-z0-9_-]+$/.test(u)) return { id: u };
  return { error: "form_template_url is not a Google Form edit link (it should look like https://docs.google.com/forms/d/…/edit)." };
}

/**
 * A new, empty request form. With form_template_url set it is a Drive copy of that branded form
 * (FormApp can't set a theme, but a copy keeps it) with every item removed; otherwise, or when the
 * template can't be copied, a plain FormApp form. Problems go into problems; Set up never stops.
 */
function newRequestForm_(s, c, portal, problems) {
  var title = requestFormTitle_(s, c);
  var tpl = formTemplateId_(s.form_template_url);
  if (tpl && tpl.error) {
    if (problems && problems.indexOf(tpl.error) < 0) problems.push(tpl.error);
  } else if (tpl) {
    var copy = null;
    try {
      copy = DriveApp.getFileById(tpl.id).makeCopy(title, portal);
      var form = FormApp.openById(copy.getId());
      form.getItems().forEach(function (item) {
        form.deleteItem(item);
      });
      // A template may carry its own response sheet, old answers or quiz mode: none of them.
      try {
        form.removeDestination();
      } catch (e1) {
        // it had no destination
      }
      try {
        form.deleteAllResponses();
      } catch (e2) {
        // it had no responses
      }
      try {
        form.setIsQuiz(false);
      } catch (e3) {
        // not a quiz
      }
      form.setTitle(title);
      return form;
    } catch (e) {
      // A copy that could not be opened or emptied is not left behind.
      if (copy) {
        try {
          copy.setTrashed(true);
        } catch (e4) {
          // nothing more to do
        }
      }
      var line = 'Could not copy the form template (' + clip(e && e.message ? e.message : e, 120) + '); made plain forms instead. Check form_template_url.';
      if (problems && problems.indexOf(line) < 0) problems.push(line);
    }
  }
  return FormApp.create(title);
}

/**
 * A new form's title: the Categories Name only (2.9.1, decision 32; before, " — <ward name>" was
 * added). It is set only when the portal makes the form.
 */
function requestFormTitle_(s, c) {
  return String(c.Name == null ? '' : c.Name).trim();
}

/**
 * One form, folder and month sheet per request category that has no form yet. Re-runnable.
 * Problems go into problems (optional).
 *
 * A form that exists is never changed (2.7, decision 29; 2.9.1, decision 32): not its title or
 * description (the ward edits them in Google Forms, as it adds the header picture), not its
 * questions, theme or settings; it is never copied from the template again, emptied or replaced.
 * Set up only adds the request sheet columns this version needs. A later version that needs a
 * new question must append it to the existing form (test/leader-forms.test.mjs task 5 pins this).
 */
function buildRequestForms_(s, categories, problems) {
  var portal = portalFolder_();
  var filesT = systemTab_(SYS_TAB.requestFiles);
  var have = indexBy_(filesT.rows(), 'Category id');
  var month = todayLocal_().slice(0, 7);
  var made = [];
  categories.forEach(function (c) {
    if (c.Kind !== CATEGORY_KIND.request || isTicked(c.Archived) || !c.Id) return;
    var rec = have[c.Id];
    if (rec && rec['Form id']) {
      try {
        if (rec['Sheet id']) ensureRequestColumns_(SpreadsheetApp.openById(rec['Sheet id']), c.Id);
      } catch (e) {
        if (problems) problems.push('Could not open the ' + c.Name + ' request sheet to add its new columns (' + clip(e && e.message ? e.message : e, 120) + ').');
      }
      return;
    }
    var folderName = 'Requests – ' + c.Name;
    var existing = portal.getFoldersByName(folderName);
    var folder = existing.hasNext() ? existing.next() : portal.createFolder(folderName);
    var ss = newRequestSheet_(folder, c.Name, month, requestHeadersFor_(c.Id));
    var form = newRequestForm_(s, c, portal, problems);
    form
      .setDescription(requestFormDescription_(s, c))
      .setCollectEmail(false)
      .setAllowResponseEdits(false)
      .setShowLinkToRespondAgain(false)
      .setPublishingSummary(false)
      .setConfirmationMessage(requestFormConfirmation_(c));
    addRequestQuestions_(form, c);
    // A copied template may have asked for sign-in or one response each: requests never do.
    try {
      form.setLimitOneResponsePerUser(false);
      form.setRequireLogin(false);
    } catch (e) {
      // setRequireLogin exists only for Workspace accounts
    }
    if (typeof form.setPublished === 'function') form.setPublished(true);
    form.setAcceptingResponses(true);
    DriveApp.getFileById(form.getId()).moveTo(portal);
    var row = { 'Category id': c.Id, 'Folder id': folder.getId(), 'Form id': form.getId(), 'Sheet id': ss.getId(), Month: month };
    if (rec) filesT.update(rec, row);
    else filesT.append(row);
    made.push(c.Name);
  });
  try {
    cache_().remove(GIVING_URL_CACHE_KEY);
  } catch (e) {
    // the cache expires on its own
  }
  clearFormUrlCache_();
  return made;
}

/** Email every administrator once (high priority). */
function alertAdmins_(lines) {
  var s = settings_();
  var t = tplAdminAlert_(s, lines);
  var admins = adminEmails(leaders_(), s.admin_alerts_to);
  if (!admins.length) log_('admin alert with no administrators', lines.join(' / '));
  admins.forEach(function (to) {
    sendOrQueue_({ to: to, subject: t.subject, html: t.html, text: t.text, priority: 'high' });
  });
}

/**
 * Meals: every answer into its own column (MEAL_MAP), only the columns that kind's sheet has (2.7:
 * a baby sheet never gets hardship columns, nor the other way round), plus the standard Name and
 * Phone or email (the mother, or the person asking), so the sheet reads like the other request
 * sheets.
 */
function mealRequestRow_(answers, row, categoryId) {
  var cols = requestHeadersFor_(categoryId);
  MEAL_MAP.forEach(function (m) {
    if (m[0] in answers && cols.indexOf(m[1]) >= 0) row[m[1]] = clip(String(answers[m[0]]).trim(), m[2]);
  });
  var baby = isBabyMealRow_(categoryId, row);
  var name = baby ? row["Mom's name"] || row["Dad's name"] : row['Adult name'];
  var phone = baby ? row["Mom's phone"] || row["Dad's phone"] : row['Adult phone'];
  if (name) row.Name = clip(name, 80);
  if (phone) row['Phone or email'] = clip(phone, 100);
  return row;
}

/** Removes every answer string from a message, so logs never carry request text. */
function scrub_(msg, answers) {
  var out = String(msg == null ? '' : msg);
  Object.keys(answers).forEach(function (k) {
    var v = String(answers[k] == null ? '' : answers[k]);
    if (v.length >= 2) out = out.split(v).join('…');
  });
  return clip(out, 300);
}

/** A real form-submit event carries functions; JSON from a web visitor can't. */
function isFormEvent_(e) {
  return !!(
    e &&
    e.source &&
    e.response &&
    typeof e.source.getId === 'function' &&
    typeof e.source.deleteResponse === 'function' &&
    typeof e.response.getItemResponses === 'function' &&
    typeof e.response.getId === 'function'
  );
}

/** What an administrator must do, by the step that failed. */
var REQ_STEP_HELP = {
  read: 'It is kept in the form’s Responses tab; copy it into the request sheet by hand, then delete it from the form.',
  file: 'It is kept in the form’s Responses tab; copy it into the request sheet by hand, then delete it from the form.',
  unform: 'It was filed in the request sheet but is still in the form’s Responses tab; delete it there.',
  notify: 'It was filed in the request sheet, but not every leader was told. Ask them to check their Requests folder.',
};

/** Form-submit trigger (one per request form). */
function gpOnRequestSubmit(e) {
  if (!isFormEvent_(e)) return;
  gpBegin_();
  logBegin_();
  try {
    onRequestSubmit_(e);
  } finally {
    logFlush_();
  }
}

function onRequestSubmit_(e) {
  var answers = {}; // every answer's text, only to scrub it from error messages
  var catId = '?';
  var catName = 'request';
  var step = 'read';
  try {
    var list = [];
    e.response.getItemResponses().forEach(function (ir, i) {
      var item = ir.getItem();
      var raw = item.getTitle();
      var v = ir.getResponse();
      list.push({ item: item, raw: String(raw == null ? '' : raw), title: extraTitle_(raw), v: v });
      answers[i] = Array.isArray(v) ? v.join(', ') : String(v == null ? '' : v);
      answers['t' + i] = answerText_(item, v);
      answers['c' + i] = extraValue_(item, v); // the clipped text an added column holds (review round 1)
    });
    var nths = questionOrdinals_(e.source, list);
    list.forEach(function (x, i) {
      x.nth = nths[i];
    });
    var formId = e.source.getId();
    step = 'file';
    // Under the lock, so the monthly rotation can't switch sheets between finding and appending.
    var filed = withLock_(function () {
      var file = systemTab_(SYS_TAB.requestFiles).find('Form id', formId);
      if (!file) throw new Error('no Request files row for this form');
      catId = file['Category id'];
      var cat = categoryById_(catId);
      if (!cat) throw new Error('category missing from the Categories tab');
      catName = cat.Name;
      var row = { 'Request id': newId_(cat.Id === GIVING_ID ? 'o' : 'r'), Received: nowLocal_(), Kind: cat.Name, Status: 'New' };
      // 2.9.1 (decision 32): the portal's own questions into their columns, every other answer kept in its own.
      var split = splitAnswers_(cat.Id, list);
      REQ_MAP.forEach(function (m) {
        if (m[0] in split.known) row[m[1]] = clip(split.known[m[0]].trim(), m[2]);
      });
      if (isMealRequestKind_(cat.Id)) mealRequestRow_(split.known, row, cat.Id);
      requestTable_(SpreadsheetApp.openById(file['Sheet id']), row, cat.Id, split.extras).append(row);
      return { file: file, cat: cat };
    });
    step = 'unform';
    e.source.deleteResponse(e.response.getId());
    step = 'notify';
    var s = settings_();
    var t = tplRequestNotice_(s, filed.cat.Name, DriveApp.getFolderById(filed.file['Folder id']).getUrl());
    var notify = requestNotifyList(filed.cat, leaders_());
    if (notify.dropped.length) log_('request notice dropped', catId + ' | not readers of this kind or not addresses: ' + notify.dropped.join(', '));
    notify.to.forEach(function (to) {
      sendOrQueue_({ to: to, subject: t.subject, html: t.html, text: t.text, priority: 'high' });
    });
  } catch (err) {
    var msg = scrub_(err && err.message ? err.message : err, answers);
    log_('request error', catId + ' | ' + step + ' | ' + msg);
    alertCapped_('request-error', ['A ' + catName + ' request ran into a problem. ' + REQ_STEP_HELP[step], 'Problem: ' + msg], 3);
  }
}

/**
 * Daily: stamp Closed on, purge after 30 days, rotate on a new month. Each file is handled under
 * the script lock, so a request can't be filed into a sheet that is being replaced. Old files
 * that could only be trashed are reported in one admin alert. Returns problem lines (the daily
 * job reports them).
 */
function dailyRequests_() {
  var today = todayLocal_();
  var filesT = systemTab_(SYS_TAB.requestFiles);
  var cats = indexBy_(categories_(), 'Id');
  var problems = [];
  var trashed = [];
  filesT.rows().forEach(function (f) {
    if (!f['Sheet id']) return;
    try {
      withLock_(function () {
        var ss = SpreadsheetApp.openById(f['Sheet id']);
        var t = tabOf_(ss, REQUEST_TAB);
        var rows = t.rows();
        stampClosed(rows, today).forEach(function (x) {
          t.update(x.row, { 'Closed on': x.closedOn });
        });
        t.removeMany(rowsToPurge(rows, today));
        if (needsRotation(f.Month, today)) rotateRequestFile_(f, filesT, t, cats[f['Category id']], today, trashed);
      });
    } catch (err) {
      var msg = clip(err && err.message ? err.message : err, 300);
      log_('request daily error', f['Category id'] + ' | ' + msg);
      problems.push('Requests (' + f['Category id'] + '): ' + msg);
    }
  });
  if (trashed.length) alertAdmins_(trashed);
  return problems;
}

/**
 * The new month's sheet takes over the old one's Make opportunity trigger (2.10): the old sheet's
 * gpOnRequestEdit trigger is deleted and one is made for the new sheet (only when the old had one,
 * so the trigger budget Install triggers chose is kept). A failure is logged; the hourly job
 * covers the sheet meanwhile.
 */
function moveRequestEditTrigger_(oldId, newId) {
  try {
    var moved = false;
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() !== 'gpOnRequestEdit') return;
      var src = '';
      try {
        src = String(t.getTriggerSourceId() || '');
      } catch (e) {
        src = '';
      }
      if (src === String(oldId)) {
        ScriptApp.deleteTrigger(t);
        moved = true;
      }
    });
    if (moved) ScriptApp.newTrigger('gpOnRequestEdit').forSpreadsheet(newId).onEdit().create();
  } catch (err) {
    log_('request edit trigger not moved', clip(err && err.message ? err.message : err, 200));
  }
}

function rotateRequestFile_(f, filesT, oldTable, cat, today, trashed) {
  var month = today.slice(0, 7);
  var name = cat ? cat.Name : f['Category id'];
  var headers = uniq_(oldTable.headers.filter(String).concat(requestHeadersFor_(f['Category id'])));
  var folder = DriveApp.getFolderById(f['Folder id']);
  var fresh = newRequestSheet_(folder, name, month, headers);
  carryExtraColumns_(oldTable, fresh.getSheetByName(REQUEST_TAB)); // 2.9.1: added columns keep their question
  var carry = oldTable.rows();
  table_(fresh.getSheetByName(REQUEST_TAB)).appendMany(carry);
  var oldId = f['Sheet id'];
  filesT.update(f, { 'Sheet id': fresh.getId(), Month: month });
  moveRequestEditTrigger_(oldId, fresh.getId());
  try {
    if (typeof Drive.Files.remove === 'function') Drive.Files.remove(oldId);
    else Drive.Files['delete'](oldId);
    log_('request file rotated', f['Category id'] + ' | ' + month + ' | carried ' + carry.length);
  } catch (err) {
    DriveApp.getFileById(oldId).setTrashed(true);
    var line = 'The old ' + name + ' request sheet could not be permanently deleted, so it was moved to the Trash. Empty it from Drive > Trash (it holds closed requests).';
    log_('request file delete failed', f['Category id'] + ' | ' + clip(err && err.message ? err.message : err, 200));
    trashed.push(line);
  }
}
