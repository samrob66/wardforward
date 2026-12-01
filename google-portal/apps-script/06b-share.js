/**
 * Copy for Discord / Copy for email (2.11, decision 38): ready-made messages about one
 * opportunity, built here (never in the page) from what the public post page already shows: the
 * title, the Public note (or the category's name), the dates and the public link. Never Private
 * details, Family emails, Coordinate with, meal fields, names or a spots count (a pasted message
 * can't be updated, so the count would go stale).
 */

var SHARE_TEXT = {
  discordCta: 'Tap the link to see open spots.',
  emailCta: 'Open the link to see open spots.',
};

/** 'Dec 9' (no weekday). */
function fmtMonthDay_(dateStr) {
  return GP_MONTHS[+dateStr.slice(5, 7) - 1].slice(0, 3) + ' ' + +dateStr.slice(8, 10);
}

/**
 * The dates of an opportunity in one short line, like the post page: one date 'Tue, Dec 9'; a run
 * of days in a row 'Dec 9–12' (across months 'Dec 30 – Jan 2'); anything else
 * '6 dates, Dec 9 – Jan 3'. dates: 'YYYY-MM-DD' (ward dates), any order, repeats allowed. '' for none.
 */
function datesLine_(dates) {
  var list = uniq_(
    (dates || [])
      .map(function (d) {
        return normDate(d);
      })
      .filter(String)
  ).sort();
  if (!list.length) return '';
  if (list.length === 1) return fmtDateShort_(list[0]);
  var first = list[0];
  var last = list[list.length - 1];
  var run = list.every(function (d, i) {
    return i === 0 || addDays(list[i - 1], 1) === d;
  });
  if (run) {
    if (first.slice(0, 7) === last.slice(0, 7)) return fmtMonthDay_(first) + '–' + +last.slice(8, 10);
    return fmtMonthDay_(first) + ' – ' + fmtMonthDay_(last);
  }
  return list.length + ' dates, ' + fmtMonthDay_(first) + ' – ' + fmtMonthDay_(last);
}

/**
 * Leader text made safe to paste into Discord: markdown characters are escaped with a backslash
 * (Discord shows them as typed) and @everyone / @here get a zero-width space after the @, so a
 * title never turns bold by accident or pings a whole server. http(s) links are left exactly as
 * they are: Discord links them before it reads escapes, so an escaped "_" or "#" would break them
 * (and a link can't ping anyone).
 */
function discordEscape_(text) {
  var s = String(text == null ? '' : text);
  // A link starts at a word boundary ("xhttp://" is text). Inside one, @everyone / @here become
  // %40everyone / %40here (the same address to a browser), so a crafted link can't ping anyone.
  var re = /\bhttps?:\/\/[^\s<>]+/gi;
  var out = '';
  var last = 0;
  var m;
  while ((m = re.exec(s))) {
    out += discordEscapeText_(s.slice(last, m.index)) + m[0].replace(/@(everyone|here)/gi, '%40$1');
    last = m.index + m[0].length;
  }
  return out + discordEscapeText_(s.slice(last));
}

/** discordEscape_ for text with no link in it. */
function discordEscapeText_(text) {
  return String(text)
    .replace(/[\\*_~|>`<\[\]#]/g, '\\$&')
    .replace(/^-/gm, '\\-')
    .replace(/@(everyone|here)/gi, '@\u200b$1');
}

/** The opportunity's public page (the address the Service Opportunities page links to). */
function publicPostUrl_(s, post) {
  return pageUrl_(s, 'post', { p: post['Public id'] });
}

/** The Public note, or (blank) the category's name. */
function shareNote_(post, category) {
  var note = String(post['Public note'] == null ? '' : post['Public note']).trim();
  if (note) return note;
  return String((category && category.Name) == null ? '' : category.Name).trim();
}

/**
 * {discord, email}: the two ready-made messages for a post. slots: the post's own Slots rows; only
 * dates from today on are listed, like the Discord message (none left: no When line).
 */
function shareText_(s, post, slots, category) {
  var title = String(post.Title == null ? '' : post.Title).trim();
  var note = shareNote_(post, category);
  var today = todayLocal_();
  var when = datesLine_(
    (slots || [])
      .map(function (sl) {
        return normDate(sl.Date);
      })
      .filter(function (d) {
        return d && d >= today;
      })
  );
  var url = publicPostUrl_(s, post);
  var d = [];
  if (title) d.push('**' + discordEscape_(title) + '**');
  if (note) d.push(discordEscape_(note));
  if (when) d.push('When: ' + when);
  d.push(SHARE_TEXT.discordCta, url);
  var e = [];
  if (title) e.push(title, '');
  if (note) e.push(note, '');
  if (when) e.push('When: ' + when);
  e.push(SHARE_TEXT.emailCta, url);
  return { discord: d.join('\n'), email: e.join('\n') };
}
