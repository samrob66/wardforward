// GENERATED FILE: do not edit. Built by google-portal/build.mjs from google-portal/apps-script/
// and google-portal/pages/ in the WardForward repository.
// To update: change those source files, run `npm run gp:build`, then in the Apps Script editor
// select everything in Code.gs, paste this whole file over it, Save, and make a new version of the
// web app deployment (Deploy > Manage deployments > pencil > Version: New version > Deploy).

// ===== 00-config.js =====

/**
 * Service Portal (Google-only volunteer portal), phase 2.
 * Every tab name, header, status, text and default lives in this file.
 *
 * Source: google-portal/apps-script/ in the WardForward repository. Code.gs is generated from
 * these files; change them there, not in the Apps Script editor.
 */

/** Bumped when a sheet needs bringing up to date (ensureUpgraded_ runs gpEnsureTabs_ again). */
var GP_VERSION = 'phase-2.11';

/** Independence notices (General Handbook 38.8.21.2). Verbatim; do not reword. */
var PAGE_FOOTER =
  'This page is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.';
var EMAIL_FOOTER =
  'This email comes from an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.';
var FORM_FOOTER =
  'This form is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.';

/** Handbook 38.8.48.3: verbatim in the Read me tab and the setup guide. */
var GEMINI_RULE =
  'Do not ask Gemini to read, summarize or draft from the Service Sheet, the request sheets or request notices.';

var AUDIENCES = ['Brothers', 'Sisters', 'Youth', 'Children'];

/** Messages people see. */
var TEXT = {
  busy: 'Busy, please try again.',
  notFound: 'Not found.',
  badRequest: 'Bad request.',
  genericError: 'Something went wrong. Please try again later or contact ',
  rateLimited: 'Too many sign-ups right now. Please try again later or contact ',
  postNotFound: 'This opportunity was not found.',
  notOpen: 'This opportunity is not open.',
  roleNotFound: 'That role was not found.',
  datePassed: 'That date has passed.',
  roleFull: 'This role is full.',
  alreadySignedUp: "You're already signed up for this role.",
  signedUp: "You're signed up. We sent a confirmation to your email.",
  // Every public sign-up answer (sign-ups spec 6.3 item 6): never says whether the address was known.
  signupThanks: 'Thanks. Check your email to finish or see your sign-up.',
  // The Service Opportunities section for posts with more than one audience (decision 23).
  everyone: 'Everyone',
  pickCategory: 'Pick a category',
  noChildren: 'Children and youth can be signed up only for opportunities for youth or children.',
  linkExpired: 'This link has expired.',
  alreadyConfirmed: 'Your address is already confirmed.',
  addressConfirmed: 'Thank you. Your address is confirmed. A ward leader will look at your sign-up soon, and we will email you when it counts.',
  confirmedPassed: 'Your address is confirmed. The date you signed up for has passed, so that sign-up has ended.',
  withdrawn: 'Your offer is withdrawn. Thank you for being willing to help.',
  notActive: 'This sign-up is no longer active.',
  categoryNotAllowed: "You can't make opportunities in this category.",
  alreadyHappened: 'This has already happened.',
  notWaitingEmail: 'This sign-up is not waiting for its confirm email.',
  resendLimit: 'Too many confirm emails today. Please try again tomorrow.',
  resent: 'We sent the confirm email again. Please check your inbox (and the spam folder).',
  meLinkMessage: 'If that address has signed up for something, a link to your sign-ups is on its way.',
  alreadyCancelled: 'This sign-up is already cancelled.',
  cancelled: 'Your sign-up is cancelled. Thank you for letting us know.',
  linkInvalid: 'This link has expired or is no longer valid.',
  leaderLinkMessage: "If that address is on the ward's leader list, a link is on its way.",
  leaderRelink: 'This leader link has expired or is no longer valid. Ask for a new one.',
  notAllowed: "You can't change this opportunity.",
  removeSignupsFirst: 'Remove the people signed up for this date first.',
  postCancelled: "This opportunity was cancelled and can't be reopened.",
  onlyDate: 'This is the only date. Cancel the whole opportunity instead.',
  cannotApprove: "You can't approve or decline this person.",
  approversOnly: 'Only the bishopric and approvers can do this.',
  tooManyPasted: 'Paste at most 2,000 addresses at a time.',
  bishopricOnly: 'Only the bishopric can do this.',
  councilOnly: 'Needs help soon is for the ward council and the bishopric.',
  signOutDone: 'You are signed out on every device. We emailed you a new leader link.',
  signOutDeviceDone: 'You are signed out on this device.',
  deviceLinkCap: 'This device keeps your emailed link for today.',
  progressUnknown: 'That checklist step was not found.',
  progressAuto: 'Shown on portal ticks itself when the opportunity is shown on the Service Opportunities page.',
  // Google sign-in (2.8, decision 30): one plain message per way a pass can fail.
  signinNotSetUp: "Google sign-in isn't set up yet; use your emailed leader link.",
  signinBad: "This sign-in didn't work. Please sign in with Google again.",
  signinExpired: 'This sign-in has expired. Please sign in with Google again.',
  signinUsed: 'This sign-in was already used. Please sign in with Google again.',
  signinTooMany: 'Too many sign-ins right now. Please try again in a few minutes.',
  signinDailyCap: "You've signed in many times today. Try again tomorrow, or use your emailed leader link.",
};

/** "This Google account (<email>) isn't on the leaders list. …" (2.8). */
function signinNotLeaderText_(email) {
  return 'This Google account (' + email + ") isn't on the leaders list. Use a different account, or ask the Executive Secretary to add you.";
}

/** Limits (spec section 7.3). The total of confirm emails a day is Settings confirm_limit_per_day. */
var LIMITS = {
  signupEmailsPerAddressPerDay: 3,
  signupsPerPostPerMinute: 10,
  leaderLinksPerAddressPerDay: 3,
  // Live leader links (emailed or Google sign-in) per leader: signed in on up to 5 devices (2.8.1).
  leaderTokensPerLeader: 5,
  confirmEmailsPerAddressPerDay: 3,
  meLinksPerAddressPerDay: 3,
  // Google sign-in (2.8): tries a minute for the whole ward, and sign-ins a day per address.
  signinsPerMinute: 30,
  signinsPerAddressPerDay: 20,
  // A device's own leader link made from an emailed one (2.8.2, deviceLink), per leader per day.
  deviceLinksPerLeaderPerDay: 20,
};

/** Hours before a role starts that a sign-up still waiting for approval nudges the approvers. */
var NUDGE_HOURS = 48;
/** A category's Warn hours when the cell is blank (0 turns its warnings off). */
var DEFAULT_WARN_HOURS = 48;
/** "Needs help soon" looks this many days ahead (today included). */
var NEEDS_HELP_DAYS = 14;

/** Service Sheet tabs (people type only Settings, Leaders and Categories). */
var TAB = {
  readMe: 'Read me',
  settings: 'Settings',
  leaders: 'Leaders',
  categories: 'Categories',
  posts: 'Posts',
  slots: 'Slots',
  signups: 'Sign-ups',
  volunteers: 'Volunteers',
  needsHelp: 'Needs help soon',
};

/** System Sheet tabs (nobody but the shared account). */
var SYS_TAB = {
  tokens: 'Tokens',
  outbox: 'Outbox',
  log: 'Log',
  requestFiles: 'Request files',
  counters: 'Counters',
  preapproved: 'Preapproved',
};

/** Exact headers, in order. A header added later is appended by Set up (gpEnsureTabs_), never reordered. */
var SERVICE_HEADERS = {
  'Read me': [],
  Settings: ['Key', 'Value', 'Help'],
  Leaders: ['Name', 'Email', 'Calling', 'Organization', 'Bishopric', 'Ward council', 'Org editor', 'Coordinator', 'Send leader link', 'Link sent'],
  Categories: ['Id', 'Name', 'Icon', 'Kind', 'Owning organizations', 'Default audiences', 'Coordinators', 'Any ward council may create', 'Confidential', 'Warn hours', 'Also warn', 'Discord', 'Archived', 'Notify', 'On Help page', 'On Serve page', 'Opportunity category', 'Approvers', 'Picture', 'Sign-up notices to'],
  Posts: ['Post id', 'Public id', 'Organization', 'Category', 'Title', 'Audiences', 'Public note', 'Private details', 'Cancel cutoff hours', 'Status', 'Created by', 'Created at', 'Last changed by', 'Last changed at', 'Show on Serve', 'Allergies', 'Food likes', 'Serves', 'Drop-off window', 'Drop-off', 'Coordinate with', 'Family emails', 'Progress', 'Discord message'],
  Slots: ['Slot id', 'Post id', 'Date', 'Start', 'End', 'Role', 'Needed', 'Role note', 'Bringing prompt', 'Filled', 'Waiting'],
  'Sign-ups': ['Sign-up id', 'Post id', 'Slot id', 'Email', 'Name', 'Child first name', 'Bringing', 'Status', 'Signed up at', 'Reminded at', 'Details sent at', 'Over limit', 'Removed by', 'Cancelled at'],
  Volunteers: ['Email', 'Name', 'Status', 'Decided by', 'Decided at', 'First post', 'Email confirmed at'],
  'Needs help soon': ['Date', 'Start', 'Title', 'Organization', 'Role', 'Filled', 'Needed', 'Link'],
};

var SYSTEM_HEADERS = {
  Tokens: ['Hash', 'Kind', 'Subject', 'Expires', 'Created'],
  Outbox: ['Id', 'Queued at', 'To', 'Subject', 'Html', 'Text', 'Priority', 'Status', 'Error'],
  Log: ['At', 'What', 'Detail'],
  'Request files': ['Category id', 'Folder id', 'Form id', 'Sheet id', 'Month'],
  Counters: ['Key', 'Day', 'Count'],
  Preapproved: ['Hash', 'Added at', 'Added by'],
};

/** Each request sheet's one tab. */
var REQUEST_TAB = 'Requests';
var REQUEST_HEADERS = ['Request id', 'Received', 'Kind', 'Name', 'Phone or email', 'Moving', 'Moving date', 'For', 'Note', 'Offer', 'Status', 'Assigned to', 'Leader note', 'Closed on', 'Make opportunity', 'Copy contact to private details', 'Posted as'];
var REQUEST_STATUS = ['New', 'In progress', 'Done', 'Declined'];
/**
 * The old one-form meals request sheet's own columns (2.6, decision 28; the meal-request kind,
 * archived by 2.7 but its sheet keeps working), after the standard ones: one per form answer,
 * then the columns the coordinators fill in by hand after the birth. Every 2.7 meals column is
 * one of these, so this list is also the set of meals columns with a field note.
 */
var MEAL_REQUEST_HEADERS = [
  'Meals for', "Mom's name", "Mom's phone", "Mom's email", "Dad's name", "Dad's phone", "Dad's email", 'Due date', 'Induction date', 'Boy, girl or surprise',
  'Adult name', 'Adult phone', 'Adult email', 'Second adult name', 'Second adult phone', 'Second adult email',
  'Address', 'Meals start', 'How often', 'Specific dates', 'Drop-off window', 'Drop-off', 'Coordinate with', 'Other contact name', 'Other contact phone',
  'Adults', 'Kids', 'Allergies', 'Favorite foods',
  "Baby's name", 'Gender', 'Birth date', 'Photo link', 'Shared with RS',
];
/** 2.7 (decision 29): the Meals for New Moms & Dads request sheet's own columns, then the hand columns. */
var MEAL_BABY_HEADERS = [
  "Mom's name", "Mom's phone", "Mom's email", "Dad's name", "Dad's phone", "Dad's email", 'Address', 'Due date', 'Induction date', 'Boy, girl or surprise',
  'Meals start', 'How often', 'Specific dates', 'Drop-off window', 'Drop-off', 'Coordinate with', 'Other contact name', 'Other contact phone',
  'Adults', 'Kids', 'Allergies', 'Favorite foods',
  "Baby's name", 'Gender', 'Birth date', 'Photo link', 'Shared with RS',
];
/** 2.7 (decision 29): the Meals for Members in Hardship request sheet's own columns (nothing about a baby). */
var MEAL_HARDSHIP_HEADERS = [
  'Adult name', 'Adult phone', 'Adult email', 'Second adult name', 'Second adult phone', 'Second adult email', 'Address',
  'Meals start', 'How often', 'Specific dates', 'Drop-off window', 'Drop-off', 'Coordinate with', 'Other contact name', 'Other contact phone',
  'Adults', 'Kids', 'Allergies', 'Favorite foods',
];

/** Tabs only the script writes; Sync sharing protects them (owner only). */
var PROTECTED_TABS = ['Posts', 'Slots', 'Sign-ups', 'Volunteers', 'Needs help soon'];

var POST_STATUS = { draft: 'Draft', open: 'Open', closed: 'Closed', past: 'Past', cancelled: 'Cancelled' };
var SIGNUP_STATUS = {
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  removed: 'Removed',
  waitingEmail: 'Waiting-email',
  waitingApproval: 'Waiting-approval',
  withdrawn: 'Withdrawn',
  lapsed: 'Lapsed',
};
/** Sign-ups that hold (Confirmed) or wait for (Waiting-*) a place. */
var ACTIVE_SIGNUP_STATUSES = ['Waiting-email', 'Waiting-approval', 'Confirmed'];
var VOLUNTEER_STATUS = { pending: 'Pending', approved: 'Approved', declined: 'Declined', revoked: 'Revoked' };
var CATEGORY_KIND = { opportunity: 'Opportunity', request: 'Request' };

/** Column types, by header name (any tab). Read back as text; written with format '@'. */
var DATE_COLS = ['Date', 'Moving date', 'Closed on', 'Day', 'Due date', 'Induction date', 'Birth date'];
var TIME_COLS = ['Start', 'End'];
var LOCAL_DT_COLS = ['Created at', 'Last changed at', 'Signed up at', 'Reminded at', 'Details sent at', 'Cancelled at', 'Decided at', 'Email confirmed at', 'Link sent', 'Expires', 'Created', 'Queued at', 'At', 'Received', 'Added at'];
var MONTH_COLS = ['Month'];
/** Free text kept as typed (no date or number guessing by Sheets). */
var TEXT_COLS = ['Show on Serve', 'Food likes', 'Serves', 'Family emails', 'Progress', 'Meals for', "Mom's name", "Mom's phone", "Mom's email", "Dad's name", "Dad's phone", "Dad's email", 'Boy, girl or surprise', 'Adult name', 'Adult phone', 'Adult email', 'Second adult name', 'Second adult phone', 'Second adult email', 'Address', 'Meals start', 'How often', 'Specific dates', 'Drop-off window', 'Drop-off', 'Coordinate with', 'Other contact name', 'Other contact phone', 'Adults', 'Kids', 'Allergies', 'Favorite foods', "Baby's name", 'Gender', 'Photo link', 'Picture', 'Sign-up notices to', 'Name', 'Email', 'Title', 'Public note', 'Private details', 'Role', 'Role note', 'Bringing prompt', 'Bringing', 'Child first name', 'Phone or email', 'Note', 'Leader note', 'Assigned to', 'To', 'Subject', 'Html', 'Text', 'Detail', 'Created by', 'Last changed by', 'Removed by', 'Decided by', 'Hash', 'Public id', 'Notify', 'Offer', 'Link', 'First post', 'Key', 'Posted as', 'Opportunity category', 'Approvers', 'Added by', 'Discord message'];
var CHECKBOX_COLS = ['Bishopric', 'Ward council', 'Org editor', 'Coordinator', 'Send leader link', 'Any ward council may create', 'Confidential', 'Discord', 'Archived', 'On Help page', 'On Serve page', 'Make opportunity', 'Copy contact to private details', 'Shared with RS'];

/** Settings rows: [key, default, help]. */
var SETTINGS_ROWS = [
  ['ward_name', '', 'The ward name as members know it, e.g. Riverbend 1st Ward.'],
  ['ward_prefix', '', 'A label for your own reference: the prefix of the ward\'s zippa.run short links, e.g. rb1. Nothing in the portal reads it.'],
  ['time_zone', '', 'The ward time zone, e.g. America/Denver. Must match the script project time zone.'],
  ['contact_email', '', 'The address members may write to. Shown on every page and email.'],
  ['hub_url', '', "The ward hub address (folder holding serve.html), e.g. https://example.github.io/rb1links/. Leave blank if there is no hub."],
  ['web_app_url', '', 'The web app address from Deploy (ends in /exec).'],
  ['signin_url', '', "Optional: the sign-in project's web app address (ends in /exec). Set: leaders can sign in with Google. Blank: leaders use emailed links only."],
  ['preview_image_url', '', 'Optional picture shown when a page link is shared.'],
  ['serve_short_link', '', 'zippa.run short link to the Service Opportunities page.'],
  ['christmas_card_from', '11-15', 'First day (month-day, e.g. 11-15) the hub home page shows the "Offer to give at Christmas" card. Empty both Christmas dates: no card. Run Make hub files after a change.'],
  ['christmas_card_to', '12-25', 'Last day (month-day, e.g. 12-25) the hub shows the card, inclusive. It may be in January (e.g. 01-06). Run Make hub files after a change.'],
  ['reminder_hour', 18, 'Hour of the day (0-23) reminders go out for the next day.'],
  ['default_cancel_cutoff_hours', 24, 'Hours before a role starts after which a cancellation tells leaders they are short.'],
  ['email_reserve', 30, 'Emails kept back each day for reminders and leader notices.'],
  ['signup_limit_per_day', 80, 'Most sign-up attempts accepted in one day, all posts together (refused and repeated ones count too).'],
  ['confirm_limit_per_day', 20, 'Most confirm-your-address emails sent in one day, all addresses together.'],
  ['organizations', 'Bishopric, Elders Quorum, Relief Society, Young Men, Young Women, Primary, Sunday School, Ward Mission, Temple and Family History, Activities', 'Organizations, separated by commas.'],
  ['discord', 'off', "on: categories with the Discord box ticked and a channel set (Service Portal > Discord: set a category's channel…) post each new opportunity there. off: nothing new is posted."],
  ['theme_background_url', '', 'Optional background picture for every portal page: a full https address, e.g. the hub\'s own background image. Blank: plain background.'],
  ['theme_icon_url', '', 'Optional page icon (the browser tab and Add to Home Screen): a full https address of a square PNG, at least 180 x 180, with a solid background. Blank: no icon. Run Make hub files after a change.'],
  ['theme_background_position', '', 'Optional: which part of the background picture shows in the band across the top of every page: top, center, bottom, or a percent from 0% (top) to 100% (bottom), e.g. 85%. Blank: the middle.'],
  ['theme_background_fade', '', 'Optional: how washed out the band picture is, with a veil of the page colour over it: a percent from 0% (as it is) to 90%, e.g. 50%. Blank: as it is.'],
  ['theme_accent', '', 'Optional accent colour as #rrggbb, e.g. #2f5d50. Blank: the standard colours.'],
  ['theme_font', '', 'Optional Google Fonts family name for the pages, e.g. Lora. Blank: the standard font.'],
  ['theme_heading_font', '', 'Optional Google Fonts family name for headings. Blank: the same as theme_font.'],
  ['default_approvers', '', 'Who gets the "waiting for approval" emails, and may approve, for opportunity categories with no Approvers of their own: emails separated by commas, each on the Leaders tab. Blank: the first post\'s organization leaders and the bishopric.'],
  ['admin_alerts_to', '', 'Who gets the "needs attention" emails (the daily health email, job failures, request and form problems): emails separated by commas. Blank, or any entry that is not an email address: the Executive Secretary (Calling Executive Secretary on the Leaders tab), or the bishop if there is none.'],
  ['test_mail_only', '', 'TEST MODE. Blank: email goes to everyone as normal. Addresses here, separated by commas: only they get email, and every other email goes to the first address with [TEST for <address>] in front of its subject. Empty it before going live.'],
  ['form_template_url', '', 'Optional: the edit link of a branded Google Form (from the form editor\'s address bar). New request forms are made as copies of it, so they keep its look.'],
];
/** Month-day Settings (2.9): written as plain text; empty means off, not the default. */
var MONTH_DAY_SETTINGS = ['christmas_card_from', 'christmas_card_to'];
/** Settings rows written as plain text when added (2.9.2), so Sheets never turns 85% into 0.85. */
var TEXT_SETTINGS = MONTH_DAY_SETTINGS.concat(['theme_background_position', 'theme_background_fade', 'theme_icon_url']);
var NUMBER_SETTINGS = ['reminder_hour', 'default_cancel_cutoff_hours', 'email_reserve', 'signup_limit_per_day', 'confirm_limit_per_day'];

/**
 * Cell notes (2.5.3, decision 27; Sam: "Insert Note on every key in column A in the Settings
 * sheet ... a note on every header in row 1"). Set up and the GP_VERSION upgrade rewrite these on
 * the Settings keys (column A) and the row-1 headers of every tab; nothing else is touched. Each
 * note: what it is, the format or allowed values, what blank means, an invented example. Lines
 * are joined with new lines when written. Keep them in step with the SETUP-GUIDE tables.
 */
var FIELD_NOTES = {
  settings: {
    ward_name: ['The ward name as members know it, on every page and email.', 'Required (Check health asks for it).', 'Example: Riverbend 1st Ward (example)'],
    ward_prefix: ['A label for your own reference: the prefix of the ward\'s zippa.run short links. No page, email or job reads it.', 'Blank: fine.', 'Example: rb1'],
    time_zone: ['The ward time zone, as a name. Must match the script project time zone.', 'Required.', 'Example: America/Denver'],
    contact_email: ['The address members may write to. Shown on every page and email.', 'Required. Blank hides the Contact line.', 'Example: help@riverbend.example.test'],
    hub_url: ['The hub folder address (where index.html and serve.html live), https.', 'Blank: no hub; links open the web app pages.', 'Example: https://rb1.example.test/links/'],
    web_app_url: ['The Web app URL from Deploy, ending in /exec (not a form link).', 'Required once deployed (setup section 4).', 'Example: https://script.google.com/macros/s/EXAMPLE/exec'],
    signin_url: ["Optional: the SIGN-IN project's web app address (a second, small project; setup section 12), ending in /exec. Leaders then see Sign in with Google.", 'Blank: no Google sign-in; leaders use emailed links.', 'Example: https://script.google.com/macros/s/EXAMPLESIGNIN/exec'],
    preview_image_url: ['Optional picture shown when a page link is shared (https).', 'Blank: no preview picture.', 'Example: https://rb1.example.test/preview.png'],
    serve_short_link: ['The zippa.run short link to the Service Opportunities page.', 'Blank until you make it (setup section 6).', 'Example: https://zippa.run/rb1Serve'],
    christmas_card_from: ["First day the hub home page shows the \"Offer to give at Christmas\" card beside Ways to serve, as month-day (MM-DD), by each visitor's own date. Run Make hub files after a change.", 'Default 11-15. Empty both Christmas dates: no card on the hub. A bad value: Check health says so and 11-15 is used.', 'Example: 12-01'],
    christmas_card_to: ['Last day the hub shows the card, as month-day (MM-DD), inclusive. Earlier than the first day runs past New Year. Run Make hub files after a change.', 'Default 12-25. Empty both Christmas dates: no card on the hub. A bad value: Check health says so and 12-25 is used.', 'Example: 01-06'],
    reminder_hour: ['Hour of the day (0-23) the reminders for the next day go out.', 'Default 18.', 'Example: 18'],
    default_cancel_cutoff_hours: ['Hours before a role starts after which a cancel tells leaders they are short.', 'Default 24. A post can set its own.', 'Example: 24'],
    email_reserve: ['Emails kept back each day for reminders and leader notices.', 'Default 30.', 'Example: 30'],
    signup_limit_per_day: ['Most sign-up attempts accepted in one day, all posts together (refused and repeated ones count).', 'Default 80.', 'Example: 80'],
    confirm_limit_per_day: ['Most "Please confirm your email" messages in one day (first-timers).', 'Default 20.', 'Example: 20'],
    organizations: ['The ward\'s organizations, separated by commas. Feeds the Leaders and Categories dropdowns.', 'Starts with the usual list.', 'Example: Bishopric, Elders Quorum, Relief Society, Primary'],
    discord: [
      "on: categories with the Discord box ticked and a channel set (Service Portal > Discord: set a category's channel…) post each new opportunity to that channel and update it as spots fill.",
      'off: nothing new is posted; messages already posted keep updating until the opportunity ends.',
      'The channel is set from the Service Portal menu, not in the sheet (its address is a password).',
      'Example: on',
    ],
    theme_background_url: ['Optional picture for the band across the top of every page (https).', 'Blank: plain band.', 'Example: https://rb1.example.test/background.png'],
    theme_icon_url: ['Optional (2.10.2): the page icon, shown as the browser-tab icon and the Add to Home Screen icon. A full https address of a square PNG at least 180 × 180 with a solid (not transparent) background, since iPhones fill transparent corners with black.', 'Blank: no icon. A bad value: Check health says so and no icon is shown. Run Make hub files after a change.', 'Example: https://rb1.example.test/icon-180.png'],
    theme_background_position: ['Optional: which part of the background picture shows in the band across the top of every page: top, center, bottom, or a percent from 0% (top) to 100% (bottom).', 'Blank: the middle (center). A bad value: Check health says so and the middle is used.', 'Example: bottom, or 85%'],
    theme_background_fade: ['Optional (2.10): washes out the band picture with a pale veil of the page colour, so text over it reads easily. A percent from 0% (the picture as it is) to 90% (nearly white); the % is optional.', 'Blank or 0: the picture as it is. A bad value: Check health says so and the picture stays as it is.', 'Example: 50%'],
    theme_accent: ['Optional accent colour, # and six letters or digits.', 'Blank: the standard colours.', 'Example: #2f5d50'],
    theme_font: ['Optional Google Fonts family name for the pages.', 'Blank: the standard font.', 'Example: Lora'],
    theme_heading_font: ['Optional Google Fonts family name for headings.', 'Blank: the same as theme_font.', 'Example: Lora'],
    default_approvers: ['Who gets the "Waiting for approval" emails, and may approve, for opportunity categories with a blank Approvers cell. Emails, commas; each needs a Leaders row.', 'Blank: the organization\'s leaders and the bishopric.', 'Example: brother.counselor@example.test'],
    admin_alerts_to: ['Who gets the "needs attention" emails (daily health email, job failures, request and form problems). Emails, commas.', 'Blank, or any entry that isn\'t an address: the Executive Secretary (the bishop if there is none).', 'Example: exec.home@example.test'],
    test_mail_only: ['TEST MODE. Addresses, commas: only they get email; every other email goes to the first one with [TEST for ...] in its subject.', 'Blank: email goes to everyone as normal. Empty it before going live.', 'Example: exec.home@example.test'],
    form_template_url: ['Optional edit link of the ward\'s branded Google Form; new request forms are copies of it.', 'Blank: plain new forms.', 'Example: https://docs.google.com/forms/d/EXAMPLE/edit'],
  },
  tabs: {
    Settings: {
      Key: ['The setting\'s name. Do not change it.', 'Hover a key to see what it means.', 'Example: ward_name'],
      Value: ['What you type for that setting.', 'Blank: the setting\'s default (see the key\'s note).', 'Example: Riverbend 1st Ward (example)'],
      Help: ['A short reminder of what the setting does. Set up writes it.', 'Leave it alone.', 'Example: The ward name as members know it.'],
    },
    Leaders: {
      Name: ['The leader\'s name, as shown to other leaders and on "Decided by".', 'Required.', 'Example: Sister Example'],
      Email: ['The address their leader link goes to.', 'Required: one address.', 'Example: sister.example@example.test'],
      Calling: ['Their calling. The bishop\'s row must say Bishop and the Executive Secretary\'s Executive Secretary: capitals don\'t matter, but nothing else may be added.', 'Blank: no calling-based emails.', 'Example: Relief Society President'],
      Organization: ['Their organization, from the Settings organizations list.', 'Pick from the dropdown.', 'Example: Relief Society'],
      Bishopric: ['Tick for the bishop, both counselors, the Executive Secretary and the Ward Clerk only.', 'They edit the Service Sheet, read Christmas and Other requests, see and edit every opportunity and approve anyone.', 'Unticked: not bishopric.', 'Example: ticked'],
      'Ward council': ['Tick for ward council members: they see every opportunity and its names, edit their organization\'s, approve its first-timers and see Needs help soon.', 'Unticked: not ward council.', 'Example: ticked'],
      'Org editor': ['Tick for leaders who make opportunities for their organization (they see only its names) and approve its first-timers.', 'Unticked: no organization editing.', 'Example: ticked'],
      Coordinator: ['A reminder only: what a coordinator may do comes from the Categories Coordinators column.', 'Unticked is fine for coordinators too.', 'Example: ticked'],
      'Send leader link': ['Tick, then run Service Portal > Send leader links, to email this leader their link.', 'The script unticks it after sending.', 'Example: ticked'],
      'Link sent': ['When the last leader link was sent. The script fills it.', 'Blank: never sent.', 'Example: 2026-12-01 10:00'],
    },
    Categories: {
      Id: ['The category\'s fixed id. Do not change it once in use.', 'Lower case letters, digits and hyphens.', 'Example: meals'],
      Name: ['The name people see.', 'Required.', 'Example: Meals'],
      Icon: ['An emoji shown with the category on the public pages.', 'Blank: no icon.', 'Example: 🍲'],
      Kind: ['Opportunity (volunteers sign up) or Request (a form for asking help).', 'Pick from the dropdown.', 'Example: Opportunity'],
      'Owning organizations': ['The organizations it belongs to, commas. Their leaders make its opportunities (or read its requests).', 'Blank: any leader who can make opportunities.', 'Example: Relief Society'],
      'Default audiences': ['Audiences ticked for a new opportunity: Brothers, Sisters, Youth, Children (commas).', 'Blank: none ticked.', 'Example: Sisters'],
      Coordinators: ['Emails, commas. Opportunity rows: they own its posts (need a Leaders row). Request rows: they also read that kind\'s requests.', 'Blank: no coordinators.', 'Example: sister.coordinator@example.test'],
      'Any ward council may create': ['Tick to let every ward council member make opportunities in it.', 'Unticked: only its owners, coordinators and the bishopric.', 'Example: ticked'],
      Confidential: ['Request rows: only the bishopric and that kind\'s Coordinators read it (Christmas, Other).', 'Unticked: owning organizations\' leaders read it too.', 'Example: ticked'],
      'Warn hours': ['Hours before a date to warn when a role is still short.', 'Blank: 48. 0 turns warnings off.', 'Example: 72'],
      'Also warn': ['More emails for the "Still short" warning, commas.', 'Blank: only the Coordinators. With Coordinators blank too, nobody is warned.', 'Example: brother.clerk@example.test'],
      Discord: [
        "Opportunity rows: ticked (with Settings discord on and a channel set from Service Portal > Discord: set a category's channel…) posts each new opportunity in this category to its Discord channel and updates it as spots fill.",
        'Unticked: nothing new is posted; messages already posted keep updating until the opportunity ends.',
        'The channel is set from the Service Portal menu, not in the sheet (its address is a password).',
        'Example: ticked',
      ],
      Archived: ['Tick to retire a category: it disappears from pickers, pages and forms; its history stays.', 'Unticked: in use.', 'Example: ticked'],
      Notify: ['Request rows: who gets the short "New ... request" email. Bishop, Owners, Coordinators or emails, commas.', 'Blank: everyone who can open the folder.', 'Example: Bishop, brother.counselor@example.test'],
      'On Help page': ['Not used since 2.7 (there is no public Request Help page; leaders share request forms from the leader page Forms tab).', 'Leave blank.'],
      'On Serve page': ['Christmas giving offers row only: ticked shows the "Offer to give at Christmas" card on Service Opportunities.', 'Unticked: on no public page (leaders share it from the Forms tab).', 'Example: ticked'],
      'Opportunity category': ['Request rows: the Id of the opportunity category a request can be turned into (Make opportunity).', 'Blank: never turned into an opportunity.', 'Example: moving-help'],
      Approvers: ['Opportunity rows: who gets the "Waiting for approval" emails and may approve. Emails, commas; each needs a Leaders row.', 'Blank: Settings default_approvers, else the organization\'s leaders and the bishopric.', 'Example: sister.example@example.test'],
      Picture: ['Opportunity rows: a picture shown at the top of this category\'s posts (post page, Serve card, leader page). A full https address of an image, 1600 × 400 (a Google Forms header\'s size). The wide strip shows the whole picture; the small square on the Serve card is cut from the left part, about a fifth of the way in, so put the drawing on the left and any words on the right.', 'Blank: no picture.', 'Example: https://rb1.example.test/links/meals-baby.jpg'],
      'Sign-up notices to': ['Opportunity rows: who gets an email for every sign-up and every cancellation (first name, date and role only). Emails or a Google Group, commas; no Leaders row needed.', 'Blank: nobody beyond the usual notices.', 'Example: rb1-meals@example.test'],
    },
    Posts: {
      'Post id': ['The opportunity\'s internal id. The script writes this tab: edit opportunities on the leader page.', 'Example: p1a2b3'],
      'Public id': ['The random id in the opportunity\'s public link.', 'Written by the script.', 'Example: pubmeals01'],
      Organization: ['The organization the opportunity belongs to.', 'Example: Relief Society'],
      Category: ['The Id of its Categories row.', 'Example: meals'],
      Title: ['The title people see.', 'Example: Meals for the Sample family'],
      Audiences: ['Who it is for: Brothers, Sisters, Youth, Children (commas).', 'Example: Sisters, Children'],
      'Public note': ['The note anyone can read. Never a family\'s name, address or situation.', 'Blank: no note.', 'Example: Bring a dish by 5 pm.'],
      'Private details': ['Only for approved volunteers signed up and the leaders who can edit it (an address, a gate code).', 'Blank: none.', 'Example: 123 Example Lane, gate 4321'],
      'Cancel cutoff hours': ['Hours before a role after which a cancel tells leaders they are short.', 'Blank: Settings default_cancel_cutoff_hours.', 'Example: 24'],
      Status: ['Draft, Open, Closed, Past or Cancelled.', 'Example: Open'],
      'Created by': ['The address of the leader who made it (or request <id> for a draft made from a request).', 'Example: sister.example@example.test'],
      'Created at': ['When it was made (ward time).', 'Example: 2026-11-30 09:15'],
      'Last changed by': ['The leader who last changed it.', 'Example: Sister Example'],
      'Last changed at': ['When it was last changed (ward time).', 'Example: 2026-12-01 18:40'],
      'Show on Serve': [
        "No (turned OFF): members can't see it yet unless we send them the link directly (this lets us hold off sign-ups until the parents have approved, the baby has arrived, and the ministering circle has had the chance to sign up).",
        'Yes (turned ON): the rest of the members see it in the Service Portal (the Service Opportunities page, Other ways to serve, Needs help soon), but we still send out the link by Discord and email.',
        'Blank: shown. New meal posts start at No.',
        'Example: No',
      ],
      Allergies: ['Meals: allergies, restrictions or dislikes, shown first on the post.', 'Blank: none.', 'Example: No peanuts'],
      'Food likes': ['Meals: favorite foods or cuisines, public.', 'Blank: none.', 'Example: Soups, Mexican'],
      Serves: ['Meals: how many the meals feed, public.', 'Blank: not given.', 'Example: 2 adults, 3 kids'],
      'Drop-off window': ['Meals: the best time to drop meals off, public.', 'Blank: not given.', 'Example: 5:30-6:30 pm'],
      'Drop-off': ['Meals: Regular (knock or doorbell) or Quiet (text on arrival), public.', 'Blank: not given.', 'Example: Quiet'],
      'Coordinate with': ['Meals: first names of the family members to coordinate with, public. Their phones are in Private details.', 'Blank: nobody named.', 'Example: Anna and Ben'],
      'Family emails': ['Meals: the family\'s addresses, commas. Each gets an email for every sign-up and cancellation (first name, date, role).', 'Blank: no family emails.', 'Example: anna.sample@example.test'],
      Progress: ['The post\'s progress checklist (who ticked what, and when), kept by the script. Change it on the leader page.', 'Blank: nothing ticked yet.', 'Example: {"parents_reviewed":{"by":"Sister Example","at":"2026-12-01 10:00"}}'],
      'Discord message': [
        'Script only: which Discord message shows this opportunity (message id and state, never the channel address).',
        'Blank: not posted to Discord.',
        'Example: {"cat":"meals","id":"1234567890","fp":"3f9a0c1d2b4e5f60","state":"live"}',
      ],
    },
    Slots: {
      'Slot id': ['One date and role of an opportunity. The script writes this tab.', 'Example: s1a2b3'],
      'Post id': ['The opportunity it belongs to (Posts tab).', 'Example: p1a2b3'],
      Date: ['The date, YYYY-MM-DD.', 'Example: 2026-12-03'],
      Start: ['Start time, HH:MM (24 hours).', 'Blank: no time.', 'Example: 17:00'],
      End: ['End time, HH:MM (24 hours).', 'Blank: no end time.', 'Example: 18:30'],
      Role: ['What the volunteers do.', 'Example: Bring a meal'],
      Needed: ['How many people the role needs.', 'Example: 2'],
      'Role note': ['A short public note for this role.', 'Blank: none.', 'Example: Enough for 5 people'],
      'Bringing prompt': ['The question asked at sign-up, e.g. what they will bring.', 'Blank: no question.', 'Example: What will you bring?'],
      Filled: ['How many count now (Confirmed). The script keeps it up to date.', 'Example: 1'],
      Waiting: ['How many are still waiting (email click or approval).', 'Example: 1'],
    },
    'Sign-ups': {
      'Sign-up id': ['One person (or child) signed up for one role. The script writes this tab.', 'Example: u1a2b3'],
      'Post id': ['The opportunity (Posts tab).', 'Example: p1a2b3'],
      'Slot id': ['The date and role (Slots tab).', 'Example: s1a2b3'],
      Email: ['The volunteer\'s address (the parent\'s, for a child).', 'Example: brother.volunteer@example.test'],
      Name: ['The volunteer\'s name as typed.', 'Example: Brother Volunteer'],
      'Child first name': ['A child signed up by this parent.', 'Blank: the volunteer themselves.', 'Example: Ana'],
      Bringing: ['Their answer to the role\'s Bringing prompt.', 'Blank: none.', 'Example: Soup'],
      Status: ['Waiting-email, Waiting-approval, Confirmed, Cancelled, Removed, Withdrawn or Lapsed.', 'Example: Confirmed'],
      'Signed up at': ['When they signed up (ward time).', 'Example: 2026-12-01 10:00'],
      'Reminded at': ['When the day-before reminder went.', 'Blank: not yet.', 'Example: 2026-12-02 18:00'],
      'Details sent at': ['When the private details last went to them.', 'Blank: never.', 'Example: 2026-12-02 18:00'],
      'Over limit': ['Yes when they counted after the role already had its number.', 'Blank: within the number.', 'Example: Yes'],
      'Removed by': ['The leader who removed them.', 'Blank: not removed.', 'Example: Sister Example'],
      'Cancelled at': ['When they cancelled.', 'Blank: not cancelled.', 'Example: 2026-12-02 08:30'],
    },
    Volunteers: {
      Email: ['A volunteer\'s address. The script writes this tab: approve on the leader page.', 'Example: brother.volunteer@example.test'],
      Name: ['Their name as last typed.', 'Example: Brother Volunteer'],
      Status: ['Pending, Approved, Declined or Revoked.', 'Example: Approved'],
      'Decided by': ['The leader who approved or declined them, or Pre-approve list.', 'Blank: not decided yet.', 'Example: Sister Example'],
      'Decided at': ['When that was decided (ward time).', 'Example: 2026-12-01 11:00'],
      'First post': ['The opportunity of their first sign-up: its leaders may approve them.', 'Example: p1a2b3'],
      'Email confirmed at': ['When they clicked Confirm my address.', 'Blank: not confirmed yet.', 'Example: 2026-12-01 10:05'],
    },
    'Needs help soon': {
      Date: ['Open roles still short in the next 14 days, soonest first. The script rewrites this tab.', 'Example: 2026-12-03'],
      Start: ['Start time, HH:MM.', 'Example: 17:00'],
      Title: ['The opportunity.', 'Example: Meals for the Sample family'],
      Organization: ['Its organization.', 'Example: Relief Society'],
      Role: ['The role still short.', 'Example: Bring a meal'],
      Filled: ['How many count now.', 'Example: 1'],
      Needed: ['How many it needs.', 'Example: 2'],
      Link: ['The opportunity\'s public link, to share.', 'Example: https://rb1.example.test/links/post.html#p=pubmeals01'],
    },
  },
  system: {
    Tokens: {
      Hash: ['A fingerprint of an emailed link or a used Google sign-in pass (never the link or pass itself). Script only.', 'Example: 3f9a… (64 letters and digits)'],
      Kind: ['What the link does: confirm, cancel, withdraw, me (My sign-ups) or leader. signin: a Google sign-in pass already used, kept about an hour so it works only once.', 'Example: cancel'],
      Subject: ['What it acts on: a sign-up id or an address.', 'signin rows: when the row may go, in seconds since 1970 (UTC).', 'Example: u1a2b3'],
      Expires: ['When the link stops working (ward time).', 'Example: 2026-12-04 23:59'],
      Created: ['When it was made.', 'Example: 2026-12-01 10:00'],
    },
    Outbox: {
      Id: ['An email waiting for quota, or one that failed. Script only.', 'Example: m1a2b3'],
      'Queued at': ['When it was queued.', 'Example: 2026-12-01 10:00'],
      To: ['Its one recipient.', 'Example: brother.volunteer@example.test'],
      Subject: ['Its subject.', 'Example: Reminder: Meals tomorrow'],
      Html: ['Its HTML body.', 'Written by the script.'],
      Text: ['Its plain-text body.', 'Written by the script.'],
      Priority: ['high (reminders, notices, alerts) or normal.', 'Example: high'],
      Status: ['Queued or Failed.', 'Example: Queued'],
      Error: ['Why it failed.', 'Blank: not failed.', 'Example: Service invoked too many times'],
    },
    Log: {
      At: ['When it happened (ward time). Kept 90 days. Script only.', 'Example: 2026-12-01 10:00'],
      What: ['What happened.', 'Example: mail sent'],
      Detail: ['More about it (never request text).', 'Example: brother.volunteer@example.test | Reminder: Meals tomorrow'],
    },
    'Request files': {
      'Category id': ['The request kind (Categories Id). Script only.', 'Example: moving'],
      'Folder id': ['Its private Drive folder.', 'Written by Set up.'],
      'Form id': ['Its Google Form.', 'Written by Set up.'],
      'Sheet id': ['This month\'s request sheet.', 'Written by Set up and the monthly move.'],
      Month: ['The month of that sheet, YYYY-MM.', 'Example: 2026-12'],
    },
    Counters: {
      Key: ['A daily limit being counted (per address or in total). Script only.', 'Example: T (every sign-up attempt today)'],
      Day: ['The day, YYYY-MM-DD.', 'Example: 2026-12-01'],
      Count: ['How many so far that day.', 'Example: 2'],
    },
    Preapproved: {
      Hash: ['A salted fingerprint of a pre-approved address; the address itself is never kept. Script only.', 'Example: 9c1d… (64 letters and digits)'],
      'Added at': ['When it was added.', 'Example: 2026-12-01 10:00'],
      'Added by': ['The leader who pasted it.', 'Example: Bishop Example'],
    },
  },
  requestSheet: {
    'Request id': ['The request\'s id. Written by the script.', 'Example: r1a2b3'],
    Received: ['When it came in (ward time).', 'Example: 2026-12-01 10:00'],
    Kind: ['The kind of request (Categories Name).', 'Example: Moving help'],
    Name: ['The requester\'s name.', 'Example: Sister Sample'],
    'Phone or email': ['How to reach them. Contact them directly; never copy it into an email.', 'Example: sister.sample@example.test'],
    Moving: ['Moving requests: Moving in or Moving out.', 'Blank: other kinds.', 'Example: Moving in'],
    'Moving date': ['Moving requests: the date, YYYY-MM-DD.', 'Blank: not given.', 'Example: 2026-12-12'],
    For: ['Christmas requests: My family or Another family.', 'Blank: other kinds.', 'Example: My family'],
    Note: ['The requester\'s note.', 'Blank: none.', 'Example: Two bedrooms, second floor.'],
    Offer: ['Christmas giving offers: what they would like to give.', 'Blank: other kinds.', 'Example: Gifts for two children'],
    Status: ['New, In progress, Done or Declined. You set it.', 'Rows are removed 30 days after Done or Declined.', 'Example: In progress'],
    'Assigned to': ['Who is handling it. You fill it.', 'Blank: nobody yet.', 'Example: Brother Sample'],
    'Leader note': ['A short note for the other leaders. You fill it.', 'Blank: none.', 'Example: Called Tuesday; truck booked.'],
    'Closed on': ['The day it was set to Done or Declined. The daily job fills it.', 'Example: 2026-12-15'],
    'Make opportunity': ['Tick to make a Draft opportunity from this request within the hour (only for kinds with an Opportunity category).', 'The box unticks itself.', 'Example: ticked'],
    'Copy contact to private details': ['Tick with Make opportunity to put the name and phone or email in the draft\'s private details.', 'Unticked: not copied.', 'Example: ticked'],
    'Posted as': ['What Make opportunity did. Written by the script: Draft made <date> — finish and publish it on the leader page (<title>, <post id>), or Not made: <why>.', 'Example: Draft made 2026-12-01 — finish and publish it on the leader page (Moving help, p1a2b3)'],
    // Meals request sheets (2.6, decision 28; 2.7 two forms): one column per form answer, then the hand columns.
    'Meals for': ['Old Meals form only (before 2.7): its first answer, A new baby or A member in hardship. Make opportunity picks the category from it.', 'The 2.7 meals forms have no such column.', 'Example: A new baby'],
    "Mom's name": ['Meals (new baby): the mother\'s name.', 'Blank: not given.', 'Example: Anna Sample'],
    "Mom's phone": ['Meals (new baby): the mother\'s phone. Private: only in the draft\'s private details, when she is ticked to coordinate, or when nobody is ticked.', 'Example: 555-0100'],
    "Mom's email": ['Meals (new baby): the mother\'s email. Goes to the post\'s Family emails when she is ticked to coordinate, or when nobody is ticked.', 'Blank: not given.', 'Example: anna.sample@example.test'],
    "Dad's name": ['Meals (new baby): the father\'s name.', 'Blank: not given.', 'Example: Ben Sample'],
    "Dad's phone": ['Meals (new baby): the father\'s phone. Private: only in the draft\'s private details, when he is ticked to coordinate, or when nobody is ticked.', 'Blank: not given.', 'Example: 555-0101'],
    "Dad's email": ['Meals (new baby): the father\'s email. Goes to Family emails when he is ticked to coordinate, or when nobody is ticked.', 'Blank: not given.', 'Example: ben.sample@example.test'],
    'Due date': ['Meals (new baby): the due date, YYYY-MM-DD (a best guess is fine).', 'Example: 2027-01-15'],
    'Induction date': ['Meals (new baby): a planned induction date, YYYY-MM-DD.', 'Blank: none planned.', 'Example: 2027-01-10'],
    'Boy, girl or surprise': ['Meals (new baby): Boy, Girl or Surprise.', 'Blank: not answered.', 'Example: Surprise'],
    'Adult name': ['Meals (hardship): the name of the person asking.', 'Required on the form.', 'Example: Sister Sample'],
    'Adult phone': ['Meals (hardship): their phone. Private: only in the draft\'s private details, when they are ticked to coordinate, or when nobody is ticked.', 'Example: 555-0102'],
    'Adult email': ['Meals (hardship): their email. Goes to Family emails when they are ticked to coordinate, or when nobody is ticked.', 'Blank: not given.', 'Example: sister.sample@example.test'],
    'Second adult name': ['Meals (hardship): an optional second adult in the home.', 'Blank: none.', 'Example: Brother Sample'],
    'Second adult phone': ['Meals (hardship): the second adult\'s phone. Private: only in the draft\'s private details, when they are ticked to coordinate, or when nobody is ticked.', 'Blank: none.', 'Example: 555-0103'],
    'Second adult email': ['Meals (hardship): the second adult\'s email. Goes to Family emails when they are ticked to coordinate, or when nobody is ticked.', 'Blank: none.', 'Example: brother.sample@example.test'],
    Address: ['Meals: where meals go. Private: only in the draft\'s private details.', 'Example: 123 Example Lane'],
    'Meals start': ['Meals: when meals should start, as they wrote it.', 'Blank: not answered.', 'Example: 3 days after baby comes'],
    'How often': ['Meals: Daily, Every other day or Specific dates.', 'Example: Every other day'],
    'Specific dates': ['Meals: the dates they asked for, when How often is Specific dates.', 'Blank: not specific dates.', 'Example: Jan 18, 20 and 22'],
    'Drop-off window': ['Meals: the best time to drop meals off. Public on the post.', 'Blank: not answered.', 'Example: 5:30-6:30 pm'],
    'Drop-off': ['Meals: Regular drop-off (knock or doorbell) or Quiet drop-off (text on arrival). Public on the post.', 'Example: Quiet drop-off (text on arrival)'],
    'Coordinate with': ['Meals: who the sisters should coordinate with: Mom, Dad, Other (new baby) or You, Second adult, Other (hardship; Me, The second adult on the old Meals form).', 'Blank: nobody ticked.', 'Example: Mom, Dad'],
    'Other contact name': ['Meals: the Other person to coordinate with. Private.', 'Blank: Other not ticked.', 'Example: Sister Helper'],
    'Other contact phone': ['Meals: the Other person\'s phone. Private.', 'Blank: Other not ticked.', 'Example: 555-0104'],
    Adults: ['Meals: how many adults the meals should feed, including extra help.', 'Blank: not answered.', 'Example: 2'],
    Kids: ['Meals: how many kids the meals should feed.', 'Blank: not answered.', 'Example: 3'],
    Allergies: ['Meals: allergies, restrictions or dislikes. Public on the post, shown first.', 'Blank: none given.', 'Example: No peanuts'],
    'Favorite foods': ['Meals: favorite foods or cuisines. Public on the post.', 'Blank: none given.', 'Example: Mexican, soups'],
    "Baby's name": ['Meals (new baby): filled in by hand after the birth.', 'Blank: not yet.', 'Example: Ella'],
    Gender: ['Meals (new baby): filled in by hand after the birth.', 'Blank: not yet.', 'Example: Girl'],
    'Birth date': ['Meals (new baby): filled in by hand after the birth, YYYY-MM-DD.', 'Blank: not yet.', 'Example: 2027-01-12'],
    'Photo link': ['Meals (new baby): a link to a photo the family shared, filled in by hand.', 'Blank: none.', 'Example: https://photos.example.test/ella'],
    'Shared with RS': ['Tick this when baby is here, this row is complete, and the Relief Society presidency has been told they can open and review it.', 'Unticked: not shared yet.', 'Example: ticked'],
  },
};

/**
 * The Christmas giving offer form (decision 16): a request kind read by the bishopric and its
 * Coordinators (the Christmas gift coordinators), whose notices go to the Coordinators. Added once
 * to sheets seeded before it existed. Since 2.7 (decision 29) every request form is shared only by
 * leaders, from the leader page's Forms tab.
 */
var GIVING_ID = 'christmas-giving';
var GIVING_CATEGORY = {
  Id: GIVING_ID,
  Name: 'Christmas giving offers',
  Icon: '🎁',
  Kind: 'Request',
  'Owning organizations': 'Bishopric',
  Coordinators: '',
  Confidential: true,
  Notify: 'Coordinators',
};

/** Categories seeded once, when the tab is empty. */
var DEFAULT_CATEGORIES = [
  { Id: 'moving', Name: 'Moving help', Icon: '🚚', Kind: 'Request', 'Owning organizations': 'Elders Quorum, Relief Society', Notify: 'Owners, Coordinators', 'Opportunity category': 'moving-help' },
  { Id: 'christmas', Name: 'Christmas help', Icon: '🎄', Kind: 'Request', 'Owning organizations': 'Bishopric', Confidential: true },
  { Id: 'other', Name: 'Other help', Icon: '💬', Kind: 'Request', 'Owning organizations': 'Bishopric', Confidential: true, Notify: 'Bishop' },
  GIVING_CATEGORY,
  { Id: 'meals', Name: 'Meals', Icon: '🍲', Kind: 'Opportunity', 'Owning organizations': 'Relief Society' },
  { Id: 'moving-help', Name: 'Moving', Icon: '📦', Kind: 'Opportunity', 'Owning organizations': 'Elders Quorum' },
  { Id: 'service-project', Name: 'Service project', Icon: '🛠️', Kind: 'Opportunity' },
  { Id: 'activity', Name: 'Activity help', Icon: '🎉', Kind: 'Opportunity' },
  { Id: 'temple', Name: 'Temple and family history', Icon: '🌳', Kind: 'Opportunity' },
  { Id: 'youth', Name: 'Youth activity help', Icon: '🧭', Kind: 'Opportunity' },
  { Id: 'children', Name: 'Primary help', Icon: '🧸', Kind: 'Opportunity' },
  { Id: 'other-service', Name: 'Other service', Icon: '🤝', Kind: 'Opportunity' },
];

/**
 * Meals. 2.6 (decision 28) had one request kind, meal-request, with one branching form. 2.7
 * (decision 29) has two request kinds, each with its own plain form and its own opportunity
 * category: meal-baby-request (Meals for New Moms & Dads → meals-new-moms) and
 * meal-hardship-request (Meals for Members in Hardship → meals-hardship). Seeded once by Id
 * (seedMeals_, seedMealForms_); rows Sam typed are never overwritten. The upgrade ticks Archived
 * on meal-request once; its folder, sheet and rows keep working. The old `meals` row stays.
 */
var MEAL_REQUEST_ID = 'meal-request';
var MEAL_BABY_REQUEST_ID = 'meal-baby-request';
var MEAL_HARDSHIP_REQUEST_ID = 'meal-hardship-request';
var MEAL_REQUEST_IDS = [MEAL_REQUEST_ID, MEAL_BABY_REQUEST_ID, MEAL_HARDSHIP_REQUEST_ID];
var MEAL_BABY_ID = 'meals-new-moms';
var MEAL_HARDSHIP_ID = 'meals-hardship';
var MEAL_CATEGORY_IDS = [MEAL_BABY_ID, MEAL_HARDSHIP_ID];

/**
 * The progress checklist on each post (2.6, spec section 5), in order. shown_on_portal follows
 * the post's Show on Serve switch and can't be ticked by hand.
 */
var PROGRESS_STEPS = [
  { key: 'parents_reviewed', label: 'Parents reviewed' },
  { key: 'sent_ministering', label: 'Sent to ministering sisters' },
  { key: 'shown_on_portal', label: 'Shown on portal' },
  { key: 'ward_email', label: 'Ward email sent' },
  { key: 'discord', label: 'Posted on Discord' },
];
var PROGRESS_AUTO_KEY = 'shown_on_portal';
/** The meal fields on a post: API key → Posts column, longest kept. */
var MEAL_FIELDS = [
  ['allergies', 'Allergies', 300],
  ['likes', 'Food likes', 300],
  ['serves', 'Serves', 60],
  ['dropoffWindow', 'Drop-off window', 60],
  ['dropoff', 'Drop-off', 10],
  ['coordinateWith', 'Coordinate with', 100],
];
var DROPOFF_KINDS = ['Regular', 'Quiet'];
var FAMILY_EMAILS_MAX = 10;
var MEAL_CATEGORIES = [
  { Id: MEAL_BABY_REQUEST_ID, Name: 'Meals for New Moms & Dads', Icon: '🍼', Kind: 'Request', 'Owning organizations': 'Relief Society', Notify: 'Coordinators', 'Opportunity category': MEAL_BABY_ID },
  { Id: MEAL_HARDSHIP_REQUEST_ID, Name: 'Meals for Members in Hardship', Icon: '🍲', Kind: 'Request', 'Owning organizations': 'Relief Society', Notify: 'Coordinators', 'Opportunity category': MEAL_HARDSHIP_ID },
  { Id: MEAL_BABY_ID, Name: 'Meals for New Moms', Icon: '🍼', Kind: 'Opportunity', 'Owning organizations': 'Relief Society', 'Default audiences': 'Sisters' },
  { Id: MEAL_HARDSHIP_ID, Name: 'Meals for Members in Hardship', Icon: '🍲', Kind: 'Opportunity', 'Owning organizations': 'Relief Society', 'Default audiences': 'Sisters' },
];

/**
 * Who sees a confidential request kind, as its form says ("Only <who> see this request.").
 * By category id; any other confidential kind uses the default.
 */
var CONFIDENTIAL_WHO = { christmas: 'the bishopric and the Christmas gift coordinators' };
var CONFIDENTIAL_WHO_DEFAULT = 'the bishopric and the people they name';

/**
 * Discord (2.11, decision 38): at most callsPerRun Discord calls per 10-minute run; a 429 waits
 * its retry_after once only when it is at most maxRetryAfterMs; embed title and description are
 * clipped to Discord's own limits.
 */
var DISCORD_LIMITS = { callsPerRun: 20, maxRetryAfterMs: 2000, titleMax: 256, descMax: 4000 };
/** The Settings discord Help text before 2.11; the upgrade replaces it (only while unchanged). */
var OLD_DISCORD_HELP = 'Discord announcements (phase 2). Leave off.';

var LOCK_WAIT_MS = 10000;
var SERVE_CACHE_SECONDS = 60;
/** How long a request form's public link is cached (Set up clears it). */
var FORM_URL_CACHE_SECONDS = 21600;
var LEADER_LINK_DAYS = 90;
/** Google sign-in (2.8): a pass lasts this long; clocks may differ by SIGNIN_SKEW_SECONDS. */
var SIGNIN_PASS_SECONDS = 300;
var SIGNIN_SKEW_SECONDS = 60;
/** A used pass's row stays this long after exp + skew, by absolute time (no clock change drops it early). */
var SIGNIN_KEEP_SECONDS = 3600;
var CONFIRM_LINK_HOURS = 48;
var LOG_KEEP_DAYS = 90;
var FAILED_MAIL_KEEP_DAYS = 7;
var REQUEST_KEEP_DAYS = 30;

// ===== 01-platform.js =====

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
 * Runs fn under the script lock (waits up to 10 s). Nested calls in one execution reuse the
 * lock. On timeout throws an error marked gpBusy, which the web entry points answer with
 * "Busy, please try again."
 */
function withLock_(fn) {
  if (GP_LOCK_DEPTH_ > 0) {
    GP_LOCK_DEPTH_++;
    try {
      return fn();
    } finally {
      GP_LOCK_DEPTH_--;
    }
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) {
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

// ===== 02-util.js =====

/**
 * Pure helpers: dates and times as text, escaping, cell sanitizing, ids.
 *
 * Dates are text 'YYYY-MM-DD', times 'HH:mm' (24 h), local date-times 'YYYY-MM-DD HH:mm', all in
 * the ward's time zone, so they compare as plain strings. A cell Sheets turned into a Date anyway
 * is read back with the Date's own local fields (Apps Script runs in the script's time zone,
 * which the setup guide sets to the ward's), rounded to the minute: Sheets' time-only cells sit
 * on 1899-12-30, where historical zone offsets can add a few seconds.
 */

function isDateObj_(v) {
  return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime());
}

function pad2_(n) {
  return (n < 10 ? '0' : '') + n;
}

/** {y, mo, d, h, mi} of a Date in the runtime's local time, rounded to the nearest minute. */
function dateParts_(d) {
  var secs = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
  var mins = Math.round(secs / 60);
  var y = d.getFullYear();
  var mo = d.getMonth();
  var day = d.getDate();
  if (mins >= 1440) {
    var next = new Date(y, mo, day + 1);
    y = next.getFullYear();
    mo = next.getMonth();
    day = next.getDate();
    mins -= 1440;
  }
  return { y: y, mo: mo + 1, d: day, h: Math.floor(mins / 60), mi: mins % 60 };
}

function isDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  var y = +s.slice(0, 4);
  var m = +s.slice(5, 7);
  var d = +s.slice(8, 10);
  if (m < 1 || m > 12 || d < 1) return false;
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isTimeStr(s) {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

function isLocalDTStr_(s) {
  return typeof s === 'string' && s.length === 16 && isDateStr(s.slice(0, 10)) && s[10] === ' ' && isTimeStr(s.slice(11));
}

/** Text 'YYYY-MM-DD' from text or a Date cell; '' when not a real date. */
function normDate(v) {
  if (isDateObj_(v)) {
    var p = dateParts_(v);
    return p.y + '-' + pad2_(p.mo) + '-' + pad2_(p.d);
  }
  var s = String(v == null ? '' : v).trim();
  return isDateStr(s) ? s : '';
}

/** Text 'HH:mm' from text ('8:05' too) or a Date cell; '' when not a time. */
function normTime(v) {
  if (isDateObj_(v)) {
    var p = dateParts_(v);
    return pad2_(p.h) + ':' + pad2_(p.mi);
  }
  var s = String(v == null ? '' : v).trim();
  if (/^\d:\d\d$/.test(s)) s = '0' + s;
  return isTimeStr(s) ? s : '';
}

/** Text 'YYYY-MM-DD HH:mm' from text or a Date cell; '' otherwise. */
function normLocalDT(v) {
  if (isDateObj_(v)) {
    var p = dateParts_(v);
    return p.y + '-' + pad2_(p.mo) + '-' + pad2_(p.d) + ' ' + pad2_(p.h) + ':' + pad2_(p.mi);
  }
  var s = String(v == null ? '' : v).trim();
  return isLocalDTStr_(s) ? s : '';
}

/** Text 'YYYY-MM' from text or a Date cell; '' otherwise. */
function normMonth(v) {
  if (isDateObj_(v)) {
    var p = dateParts_(v);
    return p.y + '-' + pad2_(p.mo);
  }
  var s = String(v == null ? '' : v).trim();
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s) ? s : '';
}

function addDays(dateStr, n) {
  var dt = new Date(Date.UTC(+dateStr.slice(0, 4), +dateStr.slice(5, 7) - 1, +dateStr.slice(8, 10) + n));
  return dt.getUTCFullYear() + '-' + pad2_(dt.getUTCMonth() + 1) + '-' + pad2_(dt.getUTCDate());
}

/** 0 = Sunday … 6 = Saturday. */
function weekday(dateStr) {
  return new Date(Date.UTC(+dateStr.slice(0, 4), +dateStr.slice(5, 7) - 1, +dateStr.slice(8, 10))).getUTCDay();
}

/** Wall-clock arithmetic on a local date-time (a DST change shifts the real gap by an hour). */
function localMinusHours(localDT, h) {
  var ms = Date.UTC(
    +localDT.slice(0, 4),
    +localDT.slice(5, 7) - 1,
    +localDT.slice(8, 10),
    +localDT.slice(11, 13),
    +localDT.slice(14, 16)
  );
  var dt = new Date(ms - h * 3600000);
  return (
    dt.getUTCFullYear() + '-' + pad2_(dt.getUTCMonth() + 1) + '-' + pad2_(dt.getUTCDate()) + ' ' +
    pad2_(dt.getUTCHours()) + ':' + pad2_(dt.getUTCMinutes())
  );
}

/** Minutes from local date-time a to b (wall clock). */
function minutesBetween_(a, b) {
  var ms = function (s) {
    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) || 0, +s.slice(14, 16) || 0);
  };
  return Math.round((ms(b) - ms(a)) / 60000);
}

function cmpLocal(a, b) {
  a = String(a);
  b = String(b);
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A string starting with = + - @ is written with a leading ' so Sheets keeps it as text. */
function sanitizeCell(v) {
  if (typeof v === 'string' && /^[=+\-@]/.test(v)) return "'" + v;
  return v;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Exactly one plain address. */
function isEmail(s) {
  s = String(s == null ? '' : s).trim();
  return s.length <= 254 && /^[^\s@,;<>"()\[\]]+@[^\s@,;<>"()\[\]]+\.[^\s@,;<>"()\[\]]+$/.test(s);
}

function normEmail(s) {
  return String(s == null ? '' : s).trim().toLowerCase();
}

function clip(s, n) {
  return String(s == null ? '' : s).slice(0, n);
}

/** prefix + 10 random base32 characters (50 bits). */
function newId_(prefix) {
  var alphabet = 'abcdefghijklmnopqrstuvwxyz234567';
  var hex = newToken_();
  var out = '';
  for (var i = 0; i < 10; i++) out += alphabet[parseInt(hex.substr(i * 2, 2), 16) % 32];
  return String(prefix || '') + out;
}

/** True for a ticked checkbox or a typed yes. */
function isTicked(v) {
  return v === true || /^(true|yes|y|x|1|✓|on)$/i.test(String(v == null ? '' : v).trim());
}

/** Splits 'a, b; c' into trimmed non-empty parts. */
function splitList(s) {
  return String(s == null ? '' : s)
    .split(/[,;\n]/)
    .map(function (x) {
      return x.trim();
    })
    .filter(function (x) {
      return x;
    });
}

function uniq_(arr) {
  var seen = {};
  var out = [];
  arr.forEach(function (x) {
    if (!seen[x]) {
      seen[x] = true;
      out.push(x);
    }
  });
  return out;
}

// ===== 03-store.js =====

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

function serviceSs_() {
  if (!GP_MEMO_.serviceSs) {
    var ss = null;
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (e) {
      ss = null;
    }
    if (!ss) {
      var id = prop_('SERVICE_ID');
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

// ===== 03b-cache.js =====

/**
 * Cross-call cache (2.10, decision 34, spec section 4.2). Settings, Leaders and Categories rows and
 * token look-ups are kept in the script cache (CacheService) for CACHE_DATA_SECONDS, so most calls
 * read none of them from the sheets.
 *
 * Every entry's key holds generation stamps: one per spreadsheet (service, system) and one per tab
 * (Settings, Leaders, Categories, Tokens; posts for the public post answer). A new stamp makes
 * every older entry unreachable at once:
 *   - the script's own writes through a table bump that tab's stamp (table_ in 03-store.js), once
 *     when the write is made and again after the writes are flushed, just before the lock is let
 *     go, so an entry another run filled from the sheet in between can never be read;
 *   - a hand edit bumps its spreadsheet's stamp through the installable onChange trigger
 *     (gpOnSheetChange), and the expiry is the backstop when no trigger runs;
 *   - Set up, Sync sharing, every Service Portal menu item and the upgrade bump both.
 * Never in the cache: a raw token, a pass, a nonce, SIGNIN_SECRET or PREAPPROVE_SALT. A token is
 * looked up only by the SHA-256 hash the Tokens tab already stores.
 */

var CACHE_DATA_SECONDS = 120;
var CACHE_GEN_SECONDS = 21600;
var CACHE_MAX_CHARS = 90000;
/** The public post answer (apiPost_). */
var POST_CACHE_SECONDS = 60;
/** Every stamp, read together with one getAll. */
var CACHE_GROUPS = ['service', 'system', 'Settings', 'Leaders', 'Categories', 'Tokens', 'posts'];
/** The tabs whose rows are cached (read-only callers use cachedRows_). */
var CACHED_TABS = ['Settings', 'Leaders', 'Categories'];
/** Tabs whose writes change the public post answer. */
var POST_TABS = ['Posts', 'Slots', 'Sign-ups'];

function newGen_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

/** Every generation stamp, read once per execution (and again after the lock is taken). */
function cacheGens_() {
  if (GP_MEMO_.gens) return GP_MEMO_.gens;
  var gens = {};
  var keys = CACHE_GROUPS.map(function (g) {
    return 'gp_gen_' + g;
  });
  var got = {};
  try {
    got = cache_().getAll(keys) || {};
  } catch (e) {
    got = {};
  }
  var fresh = {};
  CACHE_GROUPS.forEach(function (g, i) {
    var v = got[keys[i]];
    if (!v) {
      // A missing stamp is made fresh: a miss for every entry under it.
      v = newGen_();
      fresh[keys[i]] = v;
    }
    gens[g] = v;
  });
  if (Object.keys(fresh).length) {
    try {
      cache_().putAll(fresh, CACHE_GEN_SECONDS);
    } catch (e) {
      // the entries just miss
    }
  }
  GP_MEMO_.gens = gens;
  return gens;
}

function cacheGen_(group) {
  return cacheGens_()[group] || '';
}

/** A new stamp for group: every cached entry under the old one is gone for every run. */
function cacheBump_(group) {
  var v = newGen_();
  try {
    cache_().put('gp_gen_' + group, v, CACHE_GEN_SECONDS);
  } catch (e) {
    // the entries expire on their own
  }
  if (GP_MEMO_.gens) GP_MEMO_.gens[group] = v;
}

/** The cache group a tab's writes bump ('' for a tab nothing caches). */
function cacheGroupOf_(tabName) {
  if (CACHED_TABS.indexOf(tabName) >= 0 || tabName === SYS_TAB.tokens) return tabName;
  if (POST_TABS.indexOf(tabName) >= 0) return 'posts';
  return '';
}

/**
 * Called by table_ after a write to tabName. Outside the lock: bump now. Under the lock: bump at
 * the first write and again after the writes are flushed, just before the lock is let go
 * (cacheBumpDirty_). Until then this run reads that tab from the sheet, never from the cache
 * (cacheDirty_), so it always sees its own later writes too.
 */
function cacheWrote_(tabName) {
  var g = cacheGroupOf_(tabName);
  if (!g) return;
  if (tabName === TAB.settings) GP_MEMO_.settings = null;
  if (GP_LOCK_DEPTH_ > 0) {
    if (!GP_MEMO_.dirty) GP_MEMO_.dirty = {};
    if (GP_MEMO_.dirty[g]) return;
    GP_MEMO_.dirty[g] = true;
  }
  cacheBump_(g);
}

/** Whether this run has written the group under a lock not yet let go (read it from the sheet). */
function cacheDirty_(group) {
  return !!(GP_MEMO_.dirty && GP_MEMO_.dirty[group]);
}

/**
 * The second bump for every group written under the lock: withLock_ calls it after the flush and
 * before releaseLock, so the next run to take the lock never sees the old stamp.
 */
function cacheBumpDirty_() {
  var dirty = GP_MEMO_.dirty;
  GP_MEMO_.dirty = null;
  if (!dirty) return;
  Object.keys(dirty).forEach(cacheBump_);
}

/** Dates survive the trip through JSON. */
function rowsJson_(rows) {
  return JSON.stringify(
    rows.map(function (r) {
      var o = {};
      Object.keys(r).forEach(function (k) {
        var v = r[k];
        o[k] = isDateObj_(v) ? { __gpDate: v.getTime() } : v;
      });
      return o;
    })
  );
}

function rowsParse_(json) {
  return JSON.parse(json, function (k, v) {
    if (v && typeof v === 'object' && typeof v.__gpDate === 'number' && Object.keys(v).length === 1) return new Date(v.__gpDate);
    return v;
  });
}

/**
 * The rows of a Service Sheet tab in CACHED_TABS, read-only (no _row: a caller that updates or
 * removes rows uses serviceTab_). Fresh objects on every call. A missing Settings tab is no rows
 * (the defaults); any other missing tab throws as serviceTab_ does. A value whose JSON is over
 * CACHE_MAX_CHARS is never put in the cache (the tab is read on every call instead).
 */
function cachedRows_(tabName) {
  if (cacheDirty_(tabName)) return rowsParse_(rowsJson_(serviceTab_(tabName).rows()));
  var g = cacheGens_();
  var key = 'gp_rows_' + tabName + '_' + g.service + '_' + g[tabName];
  if (!GP_MEMO_.crows) GP_MEMO_.crows = {};
  var json = GP_MEMO_.crows[key];
  if (!json) {
    try {
      json = cache_().get(key);
    } catch (e) {
      json = null;
    }
    if (!json) {
      var rows;
      try {
        rows = serviceTab_(tabName).rows();
      } catch (e) {
        if (tabName !== TAB.settings || !/is missing/.test(String(e && e.message))) throw e;
        rows = [];
      }
      json = rowsJson_(rows);
      if (json.length <= CACHE_MAX_CHARS) {
        try {
          cache_().put(key, json, CACHE_DATA_SECONDS);
        } catch (e) {
          // read the tab next time
        }
      }
    }
    GP_MEMO_.crows[key] = json;
  }
  return rowsParse_(json);
}

/** Categories rows (read-only, cached). */
function categories_() {
  return cachedRows_(TAB.categories);
}

/** One Categories row by Id (read-only, cached), or null. */
function categoryById_(id) {
  var all = categories_();
  for (var i = 0; i < all.length; i++) if (String(all[i].Id) === String(id)) return all[i];
  return null;
}

/**
 * A token row by its hash: {kind, subject, expires} or null, cached under the System Sheet's and
 * the Tokens tab's stamps. Every script write to Tokens bumps the Tokens stamp (table_), so a
 * revoked link fails on the very next call.
 */
function tokenLookup_(hash) {
  if (cacheDirty_(SYS_TAB.tokens)) return tokenRowByHash_(hash);
  var g = cacheGens_();
  var key = 'gp_tok_' + hash + '_' + g.system + '_' + g[SYS_TAB.tokens];
  var hit = null;
  try {
    hit = cache_().get(key);
  } catch (e) {
    hit = null;
  }
  if (hit) {
    var o = JSON.parse(hit);
    return o.none ? null : o;
  }
  var val = tokenRowByHash_(hash);
  try {
    cache_().put(key, JSON.stringify(val || { none: true }), CACHE_DATA_SECONDS);
  } catch (e) {
    // look it up again next time
  }
  return val;
}

function tokenRowByHash_(hash) {
  var row = systemTab_(SYS_TAB.tokens).find('Hash', hash);
  return row ? { kind: String(row.Kind), subject: String(row.Subject), expires: row.Expires } : null;
}

/** Forgets every cached Service Sheet and System Sheet entry (Set up, Sync sharing, menus, upgrade). */
function cacheBumpAll_() {
  cacheBump_('service');
  cacheBump_('system');
  cacheBump_('posts');
}

/**
 * Installable onChange trigger on the Service Sheet and on the System Sheet (Install triggers): a
 * hand edit forgets that spreadsheet's cached entries (and the Service Opportunities and post
 * answers). Runs only for a real change event (a web visitor can't send a spreadsheet object or
 * know a trigger's id). Never throws.
 */
function gpOnSheetChange(e) {
  try {
    if (!e || typeof e !== 'object') return;
    var id = '';
    if (e.source && typeof e.source.getId === 'function') {
      id = String(e.source.getId());
    } else if (e.triggerUid) {
      var uid = String(e.triggerUid);
      var mine = ScriptApp.getProjectTriggers().filter(function (t) {
        return String(t.getUniqueId()) === uid && t.getHandlerFunction() === 'gpOnSheetChange';
      })[0];
      if (!mine) return;
      try {
        id = String(mine.getTriggerSourceId() || '');
      } catch (e2) {
        id = '';
      }
    } else {
      return;
    }
    gpBegin_();
    var serviceId = prop_('SERVICE_ID');
    var systemId = prop_('SYSTEM_ID');
    if (id && id === serviceId) {
      cacheBump_('service');
      cacheBump_('posts');
    } else if (id && id === systemId) {
      cacheBump_('system');
    } else {
      cacheBumpAll_();
    }
    clearServeCache_();
  } catch (err) {
    try {
      console.error('gpOnSheetChange: ' + (err && err.message ? err.message : err));
    } catch (e3) {
      // nothing more to do
    }
  }
}

// ===== 04-rules.js =====

/**
 * Volunteer rules. Pure: plain objects in (keyed as in the tabs), plain objects out.
 */

function str_(v) {
  return String(v == null ? '' : v).trim();
}

function audiencesOf_(v) {
  var list = Array.isArray(v) ? v : splitList(v);
  return AUDIENCES.filter(function (a) {
    return list.indexOf(a) >= 0;
  });
}

function isWholeIn_(v, lo, hi) {
  if (v === '' || v === null || v === undefined || typeof v === 'boolean') return false;
  var n = Number(v);
  return isFinite(n) && Math.floor(n) === n && n >= lo && n <= hi;
}

/**
 * Checks a post typed on the leader page.
 * input: {postId?, organization, category, title, audiences[], publicNote, privateDetails,
 *         cutoffHours, slots: [{slotId?, date, start, end, role, needed, roleNote, bringingPrompt}]}
 * ctx:   {allowedOrgs[], categoryIds[], todayLocal, publish, requireCategory?, keepDates?: {slotId: date}}
 *        requireCategory: a new post must have a category (old posts without one stay editable).
 *        keepDates lists existing slots: one whose date is unchanged may be in the past when a
 *        running post (a meal train under way) is saved again.
 */
function validatePost(input, ctx) {
  input = input || {};
  var errors = {};
  var title = str_(input.title);
  if (!title || title.length > 100) errors.title = 'Type a title (up to 100 characters).';
  var organization = str_(input.organization);
  if ((ctx.allowedOrgs || []).indexOf(organization) < 0) errors.organization = 'Pick an organization you lead.';
  var category = str_(input.category);
  if (!category && ctx.requireCategory) errors.category = TEXT.pickCategory;
  else if (category && (ctx.categoryIds || []).indexOf(category) < 0) errors.category = 'Pick a category from the list.';
  var rawAud = Array.isArray(input.audiences) ? input.audiences.map(str_) : splitList(input.audiences);
  var audiences = audiencesOf_(rawAud);
  if (!rawAud.length) errors.audiences = 'Pick at least one audience';
  else if (audiences.length !== rawAud.length) errors.audiences = 'Pick audiences from the list.';
  var publicNote = String(input.publicNote == null ? '' : input.publicNote).trim();
  if (publicNote.length > 2000) errors.publicNote = 'Keep the public note under 2,000 characters.';
  var privateDetails = String(input.privateDetails == null ? '' : input.privateDetails).trim();
  if (privateDetails.length > 1000) errors.privateDetails = 'Keep the private details under 1,000 characters.';
  var cutoff = input.cutoffHours;
  if (cutoff === null || cutoff === undefined || str_(cutoff) === '') cutoff = '';
  else if (!isWholeIn_(cutoff, 0, 168)) errors.cutoffHours = 'Use a whole number of hours from 0 to 168.';
  else cutoff = Number(cutoff);

  var inSlots = Array.isArray(input.slots) ? input.slots : [];
  // A draft may have no dates yet (2.6: meal drafts start without any); publishing needs one.
  if (!inSlots.length && ctx.publish) errors.slots = 'Add at least one date.';
  if (inSlots.length > 100) errors.slots = 'Use at most 100 dates and roles.';
  var keep = ctx.keepDates || {};
  var slots = inSlots.slice(0, 100).map(function (s, i) {
    s = s || {};
    var k = 'slots[' + i + '].';
    var date = str_(s.date);
    var slotId = str_(s.slotId);
    if (!isDateStr(date)) errors[k + 'date'] = 'Pick a date.';
    else if (ctx.publish && date < ctx.todayLocal && !(slotId && keep[slotId] === date)) {
      errors[k + 'date'] = 'This date has passed.';
    }
    var start = str_(s.start);
    var end = str_(s.end);
    if (start) {
      start = normTime(start);
      if (!start) errors[k + 'start'] = 'Use a time like 18:30.';
    }
    if (end) {
      end = normTime(end);
      if (!end) errors[k + 'end'] = 'Use a time like 18:30.';
    }
    if (start && end && end <= start) errors[k + 'end'] = 'End after the start.';
    var role = str_(s.role);
    if (!role || role.length > 60) errors[k + 'role'] = 'Type the role (up to 60 characters).';
    if (!isWholeIn_(s.needed, 1, 200)) errors[k + 'needed'] = 'Use a whole number from 1 to 200.';
    var roleNote = str_(s.roleNote);
    if (roleNote.length > 300) errors[k + 'roleNote'] = 'Keep the note under 300 characters.';
    var bringingPrompt = str_(s.bringingPrompt);
    if (bringingPrompt.length > 100) errors[k + 'bringingPrompt'] = 'Keep the question under 100 characters.';
    return {
      slotId: slotId,
      date: date,
      start: start,
      end: end,
      role: role,
      needed: Number(s.needed),
      roleNote: roleNote,
      bringingPrompt: bringingPrompt,
    };
  });

  if (Object.keys(errors).length) return { ok: false, errors: errors };
  return {
    ok: true,
    post: {
      postId: str_(input.postId),
      organization: organization,
      category: category,
      title: title,
      audiences: audiences,
      publicNote: publicNote,
      privateDetails: privateDetails,
      cutoffHours: cutoff,
    },
    slots: slots,
  };
}

/** Show on Serve (2.6): blank or Yes is shown; only No hides the post from the lists. */
function isShownOnServe_(post) {
  return str_(post && post['Show on Serve']).toLowerCase() !== 'no';
}

/** A post in one of the two meals opportunity categories (2.6). */
function isMealPost_(post) {
  return MEAL_CATEGORY_IDS.indexOf(str_(post && post.Category)) >= 0;
}

/** The post's meal fields as the API answers them, or null when it has none. */
function mealOf_(post) {
  var out = {};
  var any = false;
  MEAL_FIELDS.forEach(function (f) {
    out[f[0]] = str_(post && post[f[1]]);
    if (out[f[0]]) any = true;
  });
  return any ? out : null;
}

/** The Progress column (JSON) as {key: {by, at}}; anything unreadable counts as nothing ticked. */
function progressMap_(post) {
  var raw = str_(post && post.Progress);
  if (!raw) return {};
  try {
    var m = JSON.parse(raw);
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  } catch (e) {
    return {};
  }
}

/** The checklist as the API answers it: [{key, label, done, by, at}], in PROGRESS_STEPS order. */
function progressOf_(post) {
  var m = progressMap_(post);
  return PROGRESS_STEPS.map(function (st) {
    var e = m[st.key];
    var done = !!(e && typeof e === 'object');
    return { key: st.key, label: st.label, done: done, by: done ? str_(e.by) : '', at: done ? str_(e.at) : '' };
  });
}

/** The family's addresses from the Family emails column. */
function familyEmailsOf_(post) {
  return uniq_(
    splitList(post && post['Family emails'])
      .filter(isEmail)
      .map(normEmail)
  );
}

/** {slotId: {filled, waiting}}: filled = Confirmed; waiting = phase 2 waiting statuses. */
function countsBySlot(signups) {
  var out = {};
  (signups || []).forEach(function (s) {
    var id = s['Slot id'];
    if (!out[id]) out[id] = { filled: 0, waiting: 0 };
    if (s.Status === SIGNUP_STATUS.confirmed) out[id].filled++;
    else if (s.Status === SIGNUP_STATUS.waitingEmail || s.Status === SIGNUP_STATUS.waitingApproval) out[id].waiting++;
  });
  return out;
}

function filledOf_(counts, slotId) {
  return (counts && counts[slotId] && counts[slotId].filled) || 0;
}

/** Local date-time the slot starts ('00:00' when it has no start time). */
function slotStart(slot) {
  return slot.Date + ' ' + (slot.Start || '00:00');
}

function slotOrder_(a, b) {
  return cmpLocal(slotStart(a), slotStart(b));
}

/** Card data for the serve page: counts only for slots today or later. */
function postSummary(post, slots, counts, todayLocal) {
  var upcoming = slots
    .filter(function (s) {
      return s.Date >= todayLocal;
    })
    .sort(slotOrder_);
  var needed = 0;
  var filled = 0;
  var full = upcoming.length > 0;
  upcoming.forEach(function (s) {
    var n = Number(s.Needed) || 0;
    var f = filledOf_(counts, s['Slot id']);
    needed += n;
    filled += Math.min(f, n);
    if (f < n) full = false;
  });
  return {
    publicId: post['Public id'],
    title: post.Title,
    organization: post.Organization,
    category: post.Category,
    audiences: audiencesOf_(post.Audiences),
    publicNote: post['Public note'],
    firstDate: upcoming.length ? upcoming[0].Date : '',
    lastDate: upcoming.length ? upcoming[upcoming.length - 1].Date : '',
    needed: needed,
    filled: filled,
    full: full,
    status: post.Status,
  };
}

/** The public post: titles, notes, dates, roles and counts. Nothing else. */
function publicPost(post, slots, counts, todayLocal) {
  return {
    publicId: post['Public id'],
    title: post.Title,
    organization: post.Organization,
    audiences: audiencesOf_(post.Audiences),
    publicNote: post['Public note'],
    cutoffHours: post['Cancel cutoff hours'] === '' ? '' : Number(post['Cancel cutoff hours']),
    status: post.Status,
    slots: slots
      .slice()
      .sort(slotOrder_)
      .map(function (s) {
        var needed = Number(s.Needed) || 0;
        var filled = filledOf_(counts, s['Slot id']);
        return {
          slotId: s['Slot id'],
          date: s.Date,
          start: s.Start,
          end: s.End,
          role: s.Role,
          needed: needed,
          filled: filled,
          roleNote: s['Role note'] || '',
          bringingPrompt: s['Bringing prompt'] || '',
          full: filled >= needed,
          past: s.Date < todayLocal,
        };
      }),
  };
}

/** A child's first name as compared for duplicates ('' = the parent). */
function childKey_(v) {
  return str_(v).toLowerCase();
}

function isActiveSignup_(status) {
  return ACTIVE_SIGNUP_STATUSES.indexOf(status) >= 0;
}

function isWaitingSignup_(status) {
  return status === SIGNUP_STATUS.waitingEmail || status === SIGNUP_STATUS.waitingApproval;
}

/**
 * Can this person sign up for this slot now?
 * a: {post, slot, counts, existing, email, childName?, state?, todayLocal, nowLocal}.
 * A slot with a start time closes at its start; one without stays open all of its day.
 * Duplicates are per (address, role, child first name) among active sign-ups (Waiting-*,
 * Confirmed). A full role refuses a sign-up that would count at once (state approved or leader;
 * no state = counts at once); one that must wait for an email click or an approval may wait.
 */
function checkSignup(a) {
  var post = a.post;
  var slot = a.slot;
  if (!post || post.Status !== POST_STATUS.open) return { ok: false, error: TEXT.notOpen };
  if (!slot || slot['Post id'] !== post['Post id']) return { ok: false, error: TEXT.roleNotFound };
  var passed = slot.Start ? slotStart(slot) < a.nowLocal : slot.Date < a.nowLocal.slice(0, 10);
  if (passed) return { ok: false, error: TEXT.datePassed };
  var email = normEmail(a.email);
  var child = childKey_(a.childName);
  var dup = (a.existing || []).some(function (s) {
    return (
      s['Slot id'] === slot['Slot id'] &&
      isActiveSignup_(s.Status) &&
      normEmail(s.Email) === email &&
      childKey_(s['Child first name']) === child
    );
  });
  if (dup) return { ok: false, error: TEXT.alreadySignedUp };
  var countsNow = !a.state || a.state === 'approved' || a.state === 'leader';
  if (countsNow && filledOf_(a.counts, slot['Slot id']) >= (Number(slot.Needed) || 0)) return { ok: false, error: TEXT.roleFull };
  return { ok: true };
}

/** True when the role already has its number before this sign-up counts (over-filling). */
function overLimitOnConfirm(slot, counts) {
  return filledOf_(counts, slot['Slot id']) >= (Number(slot.Needed) || 0);
}

// ---------- volunteers: approval states ----------

/** {normalized email: Volunteers row}. */
function volunteersByEmail_(rows) {
  var out = {};
  (rows || []).forEach(function (v) {
    var e = normEmail(v.Email);
    if (e) out[e] = v;
  });
  return out;
}

/**
 * 'leader' (on the Leaders tab: skips approval) | 'approved' | 'pending-confirmed' (clicked the
 * confirm link, waits for a leader) | 'pending-new' (has not clicked it) | 'new' (never seen) |
 * 'blocked' (Declined or Revoked). volunteersByEmail is keyed by normalized email; a status
 * nobody knows counts as Pending.
 */
function volunteerState(email, volunteersByEmail, leaderEmails) {
  var e = normEmail(email);
  var leaders = (leaderEmails || []).map(normEmail);
  if (e && leaders.indexOf(e) >= 0) return 'leader';
  var v = volunteersByEmail ? volunteersByEmail[e] : null;
  if (!v) return 'new';
  var st = str_(v.Status);
  if (st === VOLUNTEER_STATUS.approved) return 'approved';
  if (st === VOLUNTEER_STATUS.declined || st === VOLUNTEER_STATUS.revoked) return 'blocked';
  return str_(v['Email confirmed at']) ? 'pending-confirmed' : 'pending-new';
}

/** The status a new sign-up gets; null = blocked (nothing is stored). */
function signupStatusFor(state) {
  if (state === 'leader' || state === 'approved') return SIGNUP_STATUS.confirmed;
  if (state === 'pending-confirmed') return SIGNUP_STATUS.waitingApproval;
  if (state === 'pending-new' || state === 'new') return SIGNUP_STATUS.waitingEmail;
  return null;
}

/**
 * May this leader approve or decline this volunteer? The bishopric always; otherwise only a
 * leader who edits the organization of the volunteer's first post (coordinators don't approve).
 */
function canApprove(access, leaderEmail, volunteer, firstPost) {
  if (!access || !volunteer) return false;
  if (access.isBishopric) return true;
  if (!firstPost) return false;
  // Decision 24: a configured approver for the first post's category (or default_approvers).
  if (approvesPost_(access, firstPost)) return true;
  return (access.editOrgs || []).indexOf(firstPost.Organization) >= 0;
}

/**
 * The approver list configured for a post's category (decision 24): the category's Approvers,
 * else Settings default_approvers. Valid addresses, normalized, de-duplicated; [] when none.
 */
function configuredApprovers_(post, categoriesById, defaultApprovers) {
  var cat = post ? categoriesById && categoriesById[str_(post.Category)] : null;
  var own = cat ? splitList(cat.Approvers).filter(isEmail).map(normEmail) : [];
  if (own.length) return uniq_(own);
  return uniq_(splitList(defaultApprovers).filter(isEmail).map(normEmail));
}

/**
 * Who gets the "waiting for approval" email and the 48 h nudge for a volunteer whose first post is
 * this one (decision 24): the category's Approvers, else default_approvers, else approversFor
 * (the organization's leaders and the bishopric). Only addresses on the Leaders tab are kept (a
 * leader link needs a Leaders row); if none of a configured list is there, approversFor is used.
 */
function approverEmailsFor(firstPost, categoriesById, settings, leaders) {
  var onTab = {};
  (leaders || []).forEach(function (l) {
    if (isEmail(l.Email)) onTab[normEmail(l.Email)] = true;
  });
  var listed = configuredApprovers_(firstPost, categoriesById, settings ? settings.default_approvers : '').filter(function (e) {
    return onTab[e];
  });
  return listed.length ? listed : approversFor(firstPost, leaders);
}

/**
 * A volunteer's status word (decision 24): 'leader' | 'approved' | 'needs_approval' |
 * 'email_not_confirmed' | 'declined' | 'revoked'. An address with no Volunteers row that isn't a
 * leader is 'approved' (phase 1 sign-ups were approved by the migration).
 */
function volunteerStatusOf(email, volunteerRow, leaderEmails) {
  var e = normEmail(email);
  if (e && (leaderEmails || []).map(normEmail).indexOf(e) >= 0) return 'leader';
  if (!volunteerRow) return 'approved';
  var st = str_(volunteerRow.Status);
  if (st === VOLUNTEER_STATUS.approved) return 'approved';
  if (st === VOLUNTEER_STATUS.declined) return 'declined';
  if (st === VOLUNTEER_STATUS.revoked) return 'revoked';
  return str_(volunteerRow['Email confirmed at']) ? 'needs_approval' : 'email_not_confirmed';
}

/** Is this leader a configured approver for this post (its category's list, or the default)? */
function approvesPost_(access, post) {
  if (!access || !post) return false;
  var cat = str_(post.Category);
  if (cat && access.approverCats && access.approverCats.hasOwnProperty(cat)) return access.approverCats[cat];
  return !!access.inDefaultApprovers;
}

/**
 * Who may approve volunteers whose first post is this one: Leaders with Org editor or Ward
 * council ticked in its organization, plus every Bishopric leader. Normalized, de-duplicated.
 */
function approversFor(post, leaders) {
  var org = post ? str_(post.Organization) : '';
  var out = [];
  (leaders || []).forEach(function (l) {
    if (!isEmail(l.Email)) return;
    var mine = !!org && str_(l.Organization) === org && (isTicked(l['Org editor']) || isTicked(l['Ward council']));
    if (isTicked(l.Bishopric) || mine) out.push(normEmail(l.Email));
  });
  return uniq_(out);
}

/** True once now is at or past (slot start − cutoff hours). */
function cancelIsLate(slot, cutoffHours, nowLocal) {
  var h = Number(cutoffHours) || 0;
  return nowLocal >= localMinusHours(slotStart(slot), h);
}

/**
 * Sign-up ids whose day-before reminder is due now. Every Confirmed sign-up gets one unless its
 * post is Past or Cancelled: Close and Draft only stop new sign-ups.
 */
function remindersDue(signups, slotsById, postsById, nowLocal, reminderHour) {
  var today = nowLocal.slice(0, 10);
  var tomorrow = addDays(today, 1);
  if (Number(nowLocal.slice(11, 13)) < Number(reminderHour)) return [];
  return signups
    .filter(function (s) {
      if (s.Status !== SIGNUP_STATUS.confirmed || s['Reminded at']) return false;
      var slot = slotsById[s['Slot id']];
      var post = postsById[s['Post id']];
      if (!slot || !post) return false;
      if (post.Status === POST_STATUS.past || post.Status === POST_STATUS.cancelled) return false;
      return slot.Date === tomorrow;
    })
    .map(function (s) {
      return s['Sign-up id'];
    });
}

/** Open or Closed posts whose every slot date is before today. */
function postsToMarkPast(posts, slotsByPost, todayLocal) {
  return posts
    .filter(function (p) {
      if (p.Status !== POST_STATUS.open && p.Status !== POST_STATUS.closed) return false;
      var slots = slotsByPost[p['Post id']] || [];
      return (
        slots.length > 0 &&
        slots.every(function (s) {
          return s.Date < todayLocal;
        })
      );
    })
    .map(function (p) {
      return p['Post id'];
    });
}

/**
 * What a leader may do, from the Leaders tab's role boxes and the Categories tab.
 * Base rights (no category): Bishopric: every organization. Ward council: see every post's
 * names; edit and create for their own organization. Org editor: see, edit and create for their
 * own organization only.
 * Creating in an opportunity category (service spec section 3; catOrgs[id] = the organizations a
 * new post in it may belong to):
 *   - the bishopric always (any organization);
 *   - its Coordinators (the category's owning organizations; any organization when it has none);
 *   - a category WITH coordinators: only those, the bishopric, and Ward council leaders when
 *     "Any ward council may create" is ticked;
 *   - a category WITHOUT coordinators: leaders (Org editor / Ward council) of its owning
 *     organizations, anyone with base rights when it has no owning organization, and Ward
 *     council leaders when "Any ward council may create" is ticked.
 * Coordinators also see and edit every post of their categories, of any organization. The
 * Coordinator box alone gives nothing: a category must list them.
 * categories: Categories rows (optional; without them only the base rights apply).
 */
function leaderAccess(leader, organizations, categories, defaultApprovers) {
  var orgs = (organizations || []).slice();
  var bishopric = isTicked(leader.Bishopric);
  var wardCouncil = isTicked(leader['Ward council']);
  var orgEditor = isTicked(leader['Org editor']);
  var own = str_(leader.Organization);
  var ownList = orgs.indexOf(own) >= 0 ? [own] : [];
  var edit = bishopric ? orgs : wardCouncil || orgEditor ? ownList : [];
  var me = normEmail(leader.Email);
  var coordinated = [];
  var catOrgs = {};
  var catIds = [];
  // Decision 24: where this leader is a configured approver (a category's Approvers, or
  // default_approvers for categories without their own).
  var defaults = uniq_(splitList(defaultApprovers).filter(isEmail).map(normEmail));
  var inDefault = !!me && defaults.indexOf(me) >= 0;
  var approverCats = {};
  var listedAnywhere = inDefault;
  (categories || []).forEach(function (c) {
    var id = str_(c.Id);
    if (!id || c.Kind !== CATEGORY_KIND.opportunity || isTicked(c.Archived)) return;
    catIds.push(id);
    var ownApprovers = splitList(c.Approvers).filter(isEmail).map(normEmail);
    var listed = ownApprovers.length ? !!me && ownApprovers.indexOf(me) >= 0 : inDefault;
    approverCats[id] = listed;
    if (!!me && ownApprovers.indexOf(me) >= 0) listedAnywhere = true;
    var coords = splitList(c.Coordinators).filter(isEmail).map(normEmail);
    var owners = splitList(c['Owning organizations']).filter(function (o) {
      return orgs.indexOf(o) >= 0;
    });
    var isCoord = !!me && coords.indexOf(me) >= 0;
    var wcFlag = wardCouncil && isTicked(c['Any ward council may create']);
    if (isCoord) coordinated.push(id);
    var allowed;
    if (bishopric) allowed = orgs.slice();
    else if (isCoord) allowed = owners.length ? owners : orgs.slice();
    else if (coords.length) allowed = wcFlag ? (owners.length ? owners : ownList.slice()) : [];
    else if (owners.length) {
      allowed = owners.filter(function (o) {
        return edit.indexOf(o) >= 0 || wcFlag;
      });
    } else allowed = uniq_(edit.concat(wcFlag ? ownList : []));
    if (allowed.length) catOrgs[id] = allowed;
  });
  var create = edit.slice();
  Object.keys(catOrgs).forEach(function (id) {
    create = create.concat(catOrgs[id]);
  });
  return {
    isBishopric: bishopric,
    seeAllNames: bishopric || wardCouncil,
    editOrgs: edit.slice(),
    createOrgs: uniq_(create),
    baseCreateOrgs: edit.slice(),
    categories: coordinated,
    catOrgs: catOrgs,
    catIds: catIds,
    approverCats: approverCats,
    inDefaultApprovers: inDefault,
    isApprover: bishopric || listedAnywhere,
  };
}

/** Organizations a new post may belong to: the base ones without a category, else the category's rule. */
function allowedOrgsFor_(access, category) {
  var cat = str_(category);
  if (!cat) return (access.baseCreateOrgs || access.createOrgs || []).slice();
  return ((access.catOrgs && access.catOrgs[cat]) || []).slice();
}

function coordinates_(access, post) {
  return !!post.Category && (access.categories || []).indexOf(String(post.Category)) >= 0;
}

function canSeePost(access, post) {
  // A configured approver also sees the posts they approve for (decision 24), without editing.
  return !!(access.seeAllNames || access.editOrgs.indexOf(post.Organization) >= 0 || coordinates_(access, post) || approvesPost_(access, post));
}

/**
 * Who may edit a post: its creator; the bishopric; its category's coordinators (any
 * organization); otherwise whoever may create a post in its category for its organization (the
 * base organization rights when it has no category, or a category the Categories tab no longer
 * lists).
 */
function canEditPost(access, leaderEmail, post) {
  var me = normEmail(leaderEmail);
  if (me && normEmail(post['Created by']) === me) return true;
  if (access.isBishopric || coordinates_(access, post)) return true;
  var cat = str_(post.Category);
  if (cat && (access.catIds || []).indexOf(cat) >= 0) return allowedOrgsFor_(access, cat).indexOf(post.Organization) >= 0;
  return access.editOrgs.indexOf(post.Organization) >= 0;
}

/**
 * Who hears about a cancellation: the post's creator (while still on the Leaders tab) and the
 * Leaders with Org editor ticked in the post's organization. Normalized and de-duplicated.
 */
function noticeRecipients(post, leaders) {
  var onTab = {};
  leaders.forEach(function (l) {
    onTab[normEmail(l.Email)] = true;
  });
  var out = [];
  var creator = normEmail(post['Created by']);
  if (creator && onTab[creator]) out.push(creator);
  leaders.forEach(function (l) {
    if (isTicked(l['Org editor']) && str_(l.Organization) === post.Organization && isEmail(l.Email)) {
      out.push(normEmail(l.Email));
    }
  });
  return uniq_(out);
}

/**
 * The spec section 7.3 limits. counts: {addressToday, totalToday, postMinute, leaderLinksToday}
 * (counts before this attempt); limits: {perAddress, perDay, perPostMinute, leaderLinks}.
 * Returns null, or the name of the first limit reached.
 */
function rateCheck(counts, limits) {
  var c = counts || {};
  if ((c.addressToday || 0) >= limits.perAddress) return 'perAddress';
  if ((c.totalToday || 0) >= limits.perDay) return 'perDay';
  if ((c.postMinute || 0) >= limits.perPostMinute) return 'perPostMinute';
  if ((c.leaderLinksToday || 0) >= limits.leaderLinks) return 'leaderLinks';
  return null;
}

// ---------- timed rules: nudges, lapses, warnings, Needs help soon ----------

function keySent_(sentKeys, key) {
  if (!sentKeys) return false;
  if (Array.isArray(sentKeys)) return sentKeys.indexOf(key) >= 0;
  return !!sentKeys[key];
}

/**
 * [{postId, date, key}]: a post date with a Waiting-approval sign-up whose role starts within the
 * next 48 hours (and hasn't started). One per post and date; key 'postId|date' is skipped once it
 * is in sentKeys.
 */
function nudgesDue(signups, slotsById, postsById, nowLocal, sentKeys) {
  var limit = localMinusHours(nowLocal, -NUDGE_HOURS);
  var seen = {};
  var out = [];
  (signups || []).forEach(function (s) {
    if (s.Status !== SIGNUP_STATUS.waitingApproval) return;
    var slot = slotsById[s['Slot id']];
    var post = postsById[s['Post id']];
    if (!slot || !post) return;
    if (post.Status === POST_STATUS.past || post.Status === POST_STATUS.cancelled) return;
    var start = slotStart(slot);
    if (start < nowLocal || start > limit) return;
    var key = post['Post id'] + '|' + slot.Date;
    if (seen[key] || keySent_(sentKeys, key)) return;
    seen[key] = true;
    out.push({ postId: post['Post id'], date: slot.Date, key: key });
  });
  return out;
}

/** Sign-up ids still waiting (email or approval) whose date has passed, or whose role is gone. */
function lapsesDue(signups, slotsById, todayLocal) {
  return (signups || [])
    .filter(function (s) {
      if (!isWaitingSignup_(s.Status)) return false;
      var slot = slotsById[s['Slot id']];
      return !slot || slot.Date < todayLocal;
    })
    .map(function (s) {
      return s['Sign-up id'];
    });
}

/** A category's warning lead time in hours: blank → 48; 0 or not a number → off (0); at most 336. */
function warnHours_(category) {
  var v = category ? category['Warn hours'] : '';
  if (v === '' || v === null || v === undefined) return DEFAULT_WARN_HOURS;
  var n = Number(v);
  if (!isFinite(n) || n <= 0) return 0;
  return Math.min(336, Math.floor(n));
}

/**
 * [{postId, date, key, short: [{slotId, role, start, filled, needed}]}]: for each Open post date
 * (its earliest start) within its category's Warn hours and not yet started, when any role on it
 * is short. Once per post and date (key 'postId|date' in sentKeys).
 */
function warningsDue(posts, slotsByPost, counts, categoriesById, nowLocal, sentKeys) {
  var out = [];
  (posts || []).forEach(function (p) {
    if (p.Status !== POST_STATUS.open) return;
    var cat = categoriesById[p.Category];
    var hours = warnHours_(cat);
    if (!cat || !hours) return;
    var limit = localMinusHours(nowLocal, -hours);
    var byDate = {};
    (slotsByPost[p['Post id']] || []).forEach(function (sl) {
      (byDate[sl.Date] = byDate[sl.Date] || []).push(sl);
    });
    Object.keys(byDate)
      .sort()
      .forEach(function (date) {
        var slots = byDate[date].slice().sort(slotOrder_);
        var start = slotStart(slots[0]);
        if (start < nowLocal || start > limit) return;
        var key = p['Post id'] + '|' + date;
        if (keySent_(sentKeys, key)) return;
        var short = [];
        slots.forEach(function (sl) {
          var needed = Number(sl.Needed) || 0;
          var filled = filledOf_(counts, sl['Slot id']);
          if (filled < needed) short.push({ slotId: sl['Slot id'], role: sl.Role, start: sl.Start || '', filled: filled, needed: needed });
        });
        if (short.length) out.push({ postId: p['Post id'], date: date, key: key, short: short });
      });
  });
  return out;
}

/**
 * Short roles of Open posts dated today through the next 14 days, by date and time:
 * [{postId, publicId, title, organization, category, date, start, end, role, filled, needed}].
 */
function needsHelpSoon(posts, slotsByPost, counts, todayLocal) {
  var last = addDays(todayLocal, NEEDS_HELP_DAYS);
  var rows = [];
  (posts || []).forEach(function (p) {
    if (p.Status !== POST_STATUS.open || !isShownOnServe_(p)) return;
    (slotsByPost[p['Post id']] || []).forEach(function (sl) {
      if (sl.Date < todayLocal || sl.Date > last) return;
      var needed = Number(sl.Needed) || 0;
      var filled = filledOf_(counts, sl['Slot id']);
      if (filled >= needed) return;
      rows.push({
        postId: p['Post id'],
        publicId: p['Public id'],
        title: p.Title,
        organization: p.Organization,
        category: p.Category,
        date: sl.Date,
        start: sl.Start || '',
        end: sl.End || '',
        role: sl.Role,
        filled: filled,
        needed: needed,
      });
    });
  });
  return rows.sort(function (a, b) {
    return cmpLocal(a.date + ' ' + (a.start || '00:00'), b.date + ' ' + (b.start || '00:00')) || cmpLocal(a.title, b.title);
  });
}

// ===== 05-requests-rules.js =====

/**
 * Request and sharing rules. Pure: plain objects in, plain objects out.
 * (REQUEST_HEADERS and REQUEST_STATUS live in 00-config.js with the other headers.)
 */

/**
 * The bishopric: every Leaders row with Bishopric ticked (the bishop, both counselors, the
 * Executive Secretary and the Ward Clerk). The Calling text decides nothing. Normalized and
 * de-duplicated. (Decision 14: they edit the Service Sheet and read the confidential requests.)
 */
function bishopricEmails(leaders) {
  return uniq_(
    leaders
      .filter(function (l) {
        return isTicked(l.Bishopric) && isEmail(l.Email);
      })
      .map(function (l) {
        return normEmail(l.Email);
      })
  );
}

/**
 * Who reads a request category's folder: the whole bishopric and its Coordinators, plus (unless
 * confidential) the Leaders whose Organization owns the category. Decision 18: the bishopric
 * opens every request folder. Normalized and de-duplicated.
 */
function requestReaders(category, leaders) {
  var out = bishopricEmails(leaders).concat(
    splitList(category.Coordinators)
      .filter(isEmail)
      .map(normEmail)
  );
  if (isTicked(category.Confidential)) return uniq_(out);
  var owners = splitList(category['Owning organizations']);
  leaders.forEach(function (l) {
    if (!isEmail(l.Email)) return;
    if (owners.indexOf(String(l.Organization == null ? '' : l.Organization).trim()) >= 0) out.push(normEmail(l.Email));
  });
  return uniq_(out);
}

/** The owning organizations' leaders: Org editor or Ward council ticked, Organization listed. */
function ownerLeaderEmails_(category, leaders) {
  var owners = splitList(category['Owning organizations']);
  return leaders
    .filter(function (l) {
      return (
        isEmail(l.Email) &&
        (isTicked(l['Org editor']) || isTicked(l['Ward council'])) &&
        owners.indexOf(String(l.Organization == null ? '' : l.Organization).trim()) >= 0
      );
    })
    .map(function (l) {
      return normEmail(l.Email);
    });
}

/**
 * Who gets a request kind's "new request" notice: {to, dropped}. Blank Notify: every reader.
 * Otherwise Notify is a comma list where `Bishop` means the Leaders whose Calling is Bishop,
 * `Coordinators` means the category's Coordinators, `Owners` means the owning organizations'
 * leaders (Org editor or Ward council ticked), and anything else must be an email address. Only readers of the category's folder can get the
 * notice; everyone else, and anything that isn't an address, goes into dropped. If nobody is
 * left, every reader gets it (a notice holds no request details, and silence would lose it).
 */
function requestNotifyList(category, leaders) {
  var readers = requestReaders(category, leaders);
  var entries = splitList(category.Notify);
  if (!entries.length) return { to: readers, dropped: [] };
  var wanted = [];
  var junk = [];
  entries.forEach(function (entry) {
    if (String(entry).trim().toLowerCase() === 'bishop') {
      leaders.forEach(function (l) {
        var c = String(l.Calling == null ? '' : l.Calling).trim().toLowerCase();
        if (c === 'bishop' && isEmail(l.Email)) wanted.push(normEmail(l.Email));
      });
    } else if (String(entry).trim().toLowerCase() === 'owners') {
      wanted = wanted.concat(ownerLeaderEmails_(category, leaders));
    } else if (String(entry).trim().toLowerCase() === 'coordinators') {
      splitList(category.Coordinators).forEach(function (e) {
        if (isEmail(e)) wanted.push(normEmail(e));
      });
    } else if (isEmail(entry)) {
      wanted.push(normEmail(entry));
    } else {
      junk.push(String(entry).trim());
    }
  });
  var to = [];
  var notReaders = [];
  uniq_(wanted).forEach(function (e) {
    if (readers.indexOf(e) >= 0) to.push(e);
    else notReaders.push(e);
  });
  return { to: to.length ? to : readers, dropped: uniq_(notReaders.concat(junk)) };
}

/** The entries of Settings admin_alerts_to that are not email addresses (2.5.2, decision 26). */
function adminAlertsBad_(adminAlertsTo) {
  return splitList(adminAlertsTo).filter(function (e) {
    return !isEmail(e);
  });
}

/**
 * Administrators for alert emails (2.5.2, decision 26; Sam: "these kinds of emails should go to me
 * (the Exec Sec) and not to the Bishop"). Settings admin_alerts_to when it holds only valid
 * addresses; otherwise (blank, or any bad entry) the Leaders rows with Calling Executive
 * Secretary, or, when there are none, Calling Bishop, so alerts never go nowhere.
 */
function adminEmails(leaders, adminAlertsTo) {
  var listed = splitList(adminAlertsTo);
  if (listed.length && !adminAlertsBad_(adminAlertsTo).length) return uniq_(listed.map(normEmail));
  var byCalling = function (calling) {
    return uniq_(
      (leaders || [])
        .filter(function (l) {
          return isEmail(l.Email) && String(l.Calling == null ? '' : l.Calling).trim().toLowerCase() === calling;
        })
        .map(function (l) {
          return normEmail(l.Email);
        })
    );
  };
  var execSec = byCalling('executive secretary');
  return execSec.length ? execSec : byCalling('bishop');
}

function isClosedStatus_(status) {
  return status === 'Done' || status === 'Declined';
}

/** [{row, closedOn}]: Done/Declined rows without a Closed on get today; reopened rows lose it. */
function stampClosed(rows, todayLocal) {
  var out = [];
  rows.forEach(function (r) {
    var closed = isClosedStatus_(r.Status);
    if (closed && !r['Closed on']) out.push({ row: r, closedOn: todayLocal.slice(0, 10) });
    else if (!closed && r['Closed on']) out.push({ row: r, closedOn: '' });
  });
  return out;
}

/** Closed rows whose Closed on is 30 or more days ago. */
function rowsToPurge(rows, todayLocal) {
  var cutoff = addDays(todayLocal.slice(0, 10), -REQUEST_KEEP_DAYS);
  return rows.filter(function (r) {
    return isClosedStatus_(r.Status) && isDateStr(r['Closed on']) && r['Closed on'] <= cutoff;
  });
}

/** Everything the purge keeps. */
function rowsToCarry(rows, todayLocal) {
  var purge = rowsToPurge(rows, todayLocal);
  return rows.filter(function (r) {
    return purge.indexOf(r) < 0;
  });
}

/** True when the request sheet's month is not this month. */
function needsRotation(lastMonth, todayLocal) {
  return !!lastMonth && String(lastMonth) !== String(todayLocal).slice(0, 7);
}

/**
 * What to change so file access matches. current/desired: {email: role}. Never removes or
 * changes the owner.
 */
function sharingDiff(current, desired, ownerEmail) {
  var owner = normEmail(ownerEmail);
  var cur = {};
  Object.keys(current || {}).forEach(function (e) {
    cur[normEmail(e)] = current[e];
  });
  var want = {};
  Object.keys(desired || {}).forEach(function (e) {
    want[normEmail(e)] = desired[e];
  });
  var out = { add: [], change: [], remove: [] };
  Object.keys(want).forEach(function (e) {
    if (e === owner || cur[e] === 'owner') return;
    if (!(e in cur)) out.add.push({ email: e, role: want[e] });
    else if (cur[e] !== want[e]) out.change.push({ email: e, role: want[e] });
  });
  Object.keys(cur).forEach(function (e) {
    if (e === owner || cur[e] === 'owner') return;
    if (!(e in want)) out.remove.push(e);
  });
  return out;
}

// ===== 06-mail.js =====

/**
 * Mail: one recipient per message, the independence footer on every email, an Outbox in the
 * System Sheet and a daily reserve (spec section 7.2). A normal message that would take the
 * remaining quota to the reserve or below waits in the Outbox; high-priority messages
 * (reminders, cancel notices, request notices, admin alerts) may use the reserve.
 */

/**
 * One Log line in the System Sheet. Never throws. 2.10 (decision 34): while an entry point's
 * buffer is open (logBegin_), the line waits and the whole call's lines are written with one
 * append at its end (logFlush_); lines written while the script lock is held go out before the
 * lock is let go (withLock_). Without a buffer the line is written at once, as before.
 */
function log_(what, detail) {
  var line = null;
  try {
    // 2.11: no Discord webhook address in any Log line (the patterns only: no Script Property read).
    line = { At: nowLocal_(), What: String(what), Detail: clip(scrubDiscord_(detail, true), 500) };
    if (GP_LOG_) {
      GP_LOG_.lines.push(line);
      if (GP_LOCK_DEPTH_ > 0) GP_LOG_.locked = true;
      // A long run (a job) never holds more than LOG_BATCH_MAX lines unwritten.
      if (GP_LOG_.lines.length >= LOG_BATCH_MAX) logWrite_();
      return;
    }
    systemTab_(SYS_TAB.log).append(line);
  } catch (e) {
    logLost_(line || { What: what, Detail: detail }, e);
  }
}

function logLost_(line, e) {
  try {
    console.error('log failed: ' + line.What + ' | ' + line.Detail + ' | ' + e);
  } catch (e2) {
    // nothing more to do
  }
}

/** The most Log lines a run keeps unwritten (2.10 review: a job stopped by Google loses few). */
var LOG_BATCH_MAX = 20;

/** Opens this execution's Log buffer (nested calls share it). */
function logBegin_() {
  if (GP_LOG_) GP_LOG_.depth++;
  else GP_LOG_ = { lines: [], depth: 1, locked: false };
}

/** Writes the buffered lines with one append (under the lock). Never throws. */
function logWrite_() {
  if (!GP_LOG_ || !GP_LOG_.lines.length) return;
  var lines = GP_LOG_.lines;
  GP_LOG_.lines = [];
  GP_LOG_.locked = false;
  try {
    systemTab_(SYS_TAB.log).appendMany(lines);
  } catch (e) {
    lines.forEach(function (l) {
      logLost_(l, e);
    });
  }
}

/** Closes the buffer logBegin_ opened: the outermost one writes what is left. Never throws. */
function logFlush_() {
  if (!GP_LOG_) return;
  if (--GP_LOG_.depth > 0) return;
  try {
    logWrite_();
  } finally {
    GP_LOG_ = null;
  }
}

/** The Log tab's rows and this execution's lines not written yet (2.10). */
function logLines_() {
  var rows = systemTab_(SYS_TAB.log).rows();
  return GP_LOG_ ? rows.concat(GP_LOG_.lines) : rows;
}

function emailFooterHtml_(s) {
  var html =
    '<hr style="border:none;border-top:1px solid #dde3ed;margin:24px 0 12px">' +
    '<p style="font-size:12px;color:#6b7a8d;margin:0 0 6px">' + esc(EMAIL_FOOTER) + '</p>';
  if (s.contact_email) {
    html +=
      '<p style="font-size:12px;color:#6b7a8d;margin:0">Contact: <a href="mailto:' + esc(s.contact_email) + '">' +
      esc(s.contact_email) + '</a></p>';
  }
  return html;
}

function emailFooterText_(s) {
  return '\n\n--\n' + EMAIL_FOOTER + (s.contact_email ? '\nContact: ' + s.contact_email : '');
}

function mailFrom_(s) {
  return { name: (s.ward_name || 'Ward') + ' Service', replyTo: s.contact_email || '' };
}

function budgetAllows_(priority, reserve) {
  var q = mailQuota_();
  return priority === 'high' ? q > 0 : q - 1 > reserve;
}

/**
 * msg: {to, subject, html, text, priority: 'high'|'normal', queue?} → 'sent' | 'queued' | 'refused'
 * | 'dropped' ('dropped': test mode with no valid test address; see sendMailNow_). queue (2.10): a
 * notice nobody waits for at a page goes straight into the Outbox, as an email over the budget
 * does, and the ten-minute job sends it (up to 10 minutes later).
 */
function sendOrQueue_(msg, outboxRows) {
  var s = settings_();
  var to = String(msg.to == null ? '' : msg.to).trim();
  if (!isEmail(to)) {
    log_('bad recipient', clip(to, 100) + ' | ' + msg.subject);
    return 'refused';
  }
  to = normEmail(to);
  var priority = msg.priority === 'high' ? 'high' : 'normal';
  var html = '<div style="font-family:Georgia,serif;color:#2c3a4a;line-height:1.5">' + msg.html + emailFooterHtml_(s) + '</div>';
  var text = msg.text + emailFooterText_(s);
  var from = mailFrom_(s);
  var error = '';
  if (!msg.queue && budgetAllows_(priority, s.email_reserve)) {
    try {
      var how = sendMailNow_({ to: to, subject: msg.subject, html: html, text: text, name: from.name, replyTo: from.replyTo });
      // Test mode may have dropped it (logged there) or sent it to the test address instead.
      if (how === 'dropped') return 'dropped';
      log_('mail sent', to + ' | ' + msg.subject + (how === 'redirected' ? ' | redirected to test address' : ''));
      return 'sent';
    } catch (e) {
      error = clip(e && e.message ? e.message : e, 300);
      log_('mail error', to + ' | ' + msg.subject + ' | ' + error);
    }
  }
  // Test mode decides here too: a queued email is stored already addressed to the tester (or not
  // queued at all with no valid test address), so it can't reach the real person later.
  var route = testMailRoute_(to, msg.subject);
  if (route.how === 'dropped') {
    log_('test mode: not sent (test_mail_only has no valid address)', to + ' | ' + msg.subject);
    return 'dropped';
  }
  if (route.how === 'redirected') log_('mail queued', to + ' | ' + msg.subject + ' | redirected to test address');
  var row = {
    Id: newId_('m'),
    'Queued at': nowLocal_(),
    To: route.to,
    Subject: route.subject,
    Html: html,
    Text: text,
    Priority: priority,
    Status: 'Queued',
    Error: error,
  };
  // 2.10: sendAll_ collects a call's queued emails and adds them to the Outbox in one go.
  if (outboxRows) outboxRows.push(row);
  else systemTab_(SYS_TAB.outbox).append(row);
  return 'queued';
}

/**
 * Sends queued mail: high before normal, oldest first, same budget rule. Sent rows are deleted;
 * a send error marks the row Failed. Only the 10-minute trigger drains, so runs never overlap;
 * the lock is held only to read and to write back, not while sending.
 */
function drainOutbox_() {
  var s = settings_();
  var from = mailFrom_(s);
  // Test mode with no valid address: send nothing and keep every row (some may be real mail
  // queued before test mode was turned on). One Log line per run.
  var test = testMailList_(liveTestMailOnly_());
  if (test.on && !test.catchAll) {
    var waiting = systemTab_(SYS_TAB.outbox)
      .rows()
      .filter(function (r) {
        return r.Status === 'Queued';
      }).length;
    if (waiting) log_('test mode: Outbox kept (test_mail_only has no valid address)', waiting + ' waiting');
    return { sent: 0, left: waiting };
  }
  var queued = withLock_(function () {
    return systemTab_(SYS_TAB.outbox)
      .rows()
      .filter(function (r) {
        return r.Status === 'Queued';
      });
  });
  queued.sort(function (a, b) {
    var pa = a.Priority === 'high' ? 0 : 1;
    var pb = b.Priority === 'high' ? 0 : 1;
    if (pa !== pb) return pa - pb;
    var t = cmpLocal(a['Queued at'], b['Queued at']);
    return t || a._row - b._row;
  });
  var sentIds = {};
  var redirected = {};
  var dropped = {};
  var failed = {};
  var sent = 0;
  var left = 0;
  queued.forEach(function (m) {
    var priority = m.Priority === 'high' ? 'high' : 'normal';
    if (!budgetAllows_(priority, s.email_reserve)) {
      left++;
      return;
    }
    try {
      var how = sendMailNow_({ to: m.To, subject: m.Subject, html: m.Html, text: m.Text, name: from.name, replyTo: from.replyTo });
      // Dropped (test mode lost its valid address mid-run): the row stays queued.
      if (how === 'dropped') {
        dropped[m.Id] = true;
        left++;
        return;
      }
      sentIds[m.Id] = true;
      if (how === 'redirected') redirected[m.Id] = true;
      sent++;
    } catch (e) {
      failed[m.Id] = clip(e && e.message ? e.message : e, 300);
    }
  });
  withLock_(function () {
    var t = systemTab_(SYS_TAB.outbox);
    var rows = t.rows();
    rows.forEach(function (r) {
      if (failed[r.Id]) t.update(r, { Status: 'Failed', Error: failed[r.Id] });
    });
    t.removeMany(
      rows.filter(function (r) {
        return sentIds[r.Id];
      })
    );
  });
  queued.forEach(function (m) {
    if (sentIds[m.Id]) log_('mail sent', m.To + ' | ' + m.Subject + (redirected[m.Id] ? ' | redirected to test address' : ''));
    if (failed[m.Id]) log_('mail error', m.To + ' | ' + m.Subject + ' | ' + failed[m.Id]);
  });
  return { sent: sent, left: left };
}

// ---------- formatting ----------

var GP_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var GP_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 'Thu, Dec 3' */
function fmtDateShort_(dateStr) {
  if (!isDateStr(dateStr)) return String(dateStr || '');
  return GP_DAYS[weekday(dateStr)].slice(0, 3) + ', ' + GP_MONTHS[+dateStr.slice(5, 7) - 1].slice(0, 3) + ' ' + +dateStr.slice(8, 10);
}

/** 'Thursday, December 3' */
function fmtDateLong_(dateStr) {
  if (!isDateStr(dateStr)) return String(dateStr || '');
  return GP_DAYS[weekday(dateStr)] + ', ' + GP_MONTHS[+dateStr.slice(5, 7) - 1] + ' ' + +dateStr.slice(8, 10);
}

/** '6:30 PM' */
function fmtTime_(t) {
  if (!isTimeStr(t)) return '';
  var h = +t.slice(0, 2);
  return (h % 12 === 0 ? 12 : h % 12) + ':' + t.slice(3) + (h < 12 ? ' AM' : ' PM');
}

/** 'Thursday, December 3, 6:30 PM–7:30 PM' */
function fmtWhen_(slot) {
  var w = fmtDateLong_(slot.Date);
  if (slot.Start) w += ', ' + fmtTime_(slot.Start) + (slot.End ? '–' + fmtTime_(slot.End) : '');
  return w;
}

function paras_(lines) {
  return lines
    .map(function (l) {
      return '<p style="margin:0 0 12px">' + l + '</p>';
    })
    .join('');
}

function button_(url, label) {
  return (
    '<p style="margin:16px 0"><a href="' + esc(url) + '" style="display:inline-block;background:#1d3557;color:#ffffff;' +
    'text-decoration:none;padding:10px 18px;border-radius:8px">' + esc(label) + '</a></p>'
  );
}

/**
 * A quiet text link on its own short line (2.4.1): a lead-in and an underlined link, no
 * background or padding, so cancel and withdraw never look like the main button.
 */
function textLink_(lead, url, label) {
  return (
    '<p style="margin:0 0 12px;font-size:14px;color:#4a5568">' + esc(lead) + ' <a href="' + esc(url) +
    '" style="color:#1d3557;text-decoration:underline">' + esc(label) + '</a></p>'
  );
}

/**
 * The end of a volunteer email (2.4.1, Sam: "See all your sign-ups" is the main button): the My
 * sign-ups button when there is a link, then the cancel or withdraw text link. Text: the same
 * order. undo: {lead, label, url}.
 */
function signupLinks_(meUrl, undo) {
  var html = (meUrl ? button_(meUrl, 'See all your sign-ups') : '') + textLink_(undo.lead, undo.url, undo.label);
  var text = [meUrl ? 'See all your sign-ups: ' + meUrl : '', undo.lead + ' ' + undo.label + ': ' + undo.url].filter(String).join('\n\n');
  return { html: html, text: text };
}

var CANCEL_LINK = { lead: "Can't make it?", label: 'Cancel my sign-up' };
var WITHDRAW_LINK = { lead: 'Rather step back?', label: 'Withdraw my offer' };

function contactLine_(s) {
  return s.contact_email ? ' or write to ' + s.contact_email : '';
}

// ---------- templates (each returns {subject, html, text}) ----------

/** "You're signed up" or "Ana is signed up" (a parent signing up a child). */
function whoServes_(signup) {
  var child = String(signup['Child first name'] || '').trim();
  return child ? { text: child + ' is', html: esc(child) + ' is' } : { text: "You're", html: "You're" };
}

function detailsBlock_(post) {
  var d = post['Private details'];
  if (!d) return { text: '', html: '' };
  return {
    text: 'Details (please keep them private):\n' + d,
    html: paras_(['<strong>Details</strong> (please keep them private):<br>' + esc(d).replace(/\n/g, '<br>')]),
  };
}

/** otherWays: [{title, filled, needed, url}] — other open posts, fill levels only. */
function otherWaysBlock_(otherWays) {
  var list = (otherWays || []).slice(0, 10);
  if (!list.length) return { text: '', html: '' };
  var line = function (o) {
    return o.title + ': ' + o.filled + ' of ' + o.needed + ' filled';
  };
  return {
    text: 'Other ways to serve:\n' + list.map(function (o) {
      return line(o) + ' ' + o.url;
    }).join('\n'),
    html: paras_([
      '<strong>Other ways to serve</strong><br>' + list.map(function (o) {
        return '<a href="' + esc(o.url) + '">' + esc(o.title) + '</a>: ' + esc(o.filled + ' of ' + o.needed + ' filled');
      }).join('<br>'),
    ]),
  };
}

/**
 * The sign-up counts. opts: {cancelUrl, meUrl, details (true only for a confirmed and approved
 * volunteer or a leader), otherWays}.
 */
function tplSignupConfirmed_(s, post, slot, signup, opts) {
  opts = opts || {};
  var when = fmtWhen_(slot);
  var who = whoServes_(signup);
  var details = opts.details ? detailsBlock_(post) : { text: '', html: '' };
  var other = otherWaysBlock_(opts.otherWays);
  var links = signupLinks_(opts.meUrl, { lead: CANCEL_LINK.lead, label: CANCEL_LINK.label, url: opts.cancelUrl });
  var text = [
    'Hi ' + signup.Name + ',',
    who.text + ' signed up for ' + slot.Role + ' on ' + when + ' (' + post.Title + ').',
    signup.Bringing ? 'Bringing: ' + signup.Bringing : '',
    details.text,
    links.text,
    other.text,
    'Thank you for serving.',
  ].filter(String);
  var html =
    paras_([
      'Hi ' + esc(signup.Name) + ',',
      who.html + ' signed up for <strong>' + esc(slot.Role) + '</strong> on ' + esc(when) + ' (' + esc(post.Title) + ').',
    ]) +
    (signup.Bringing ? paras_(['Bringing: ' + esc(signup.Bringing)]) : '') +
    details.html +
    links.html +
    other.html +
    paras_(['Thank you for serving.']);
  return { subject: "You're signed up: " + post.Title, html: html, text: text.join('\n\n') };
}

/** The sign-up counted after the role already had its number: stay, or withdraw. */
function tplOverLimit_(s, post, slot, signup, opts) {
  opts = opts || {};
  var when = fmtWhen_(slot);
  var details = opts.details ? detailsBlock_(post) : { text: '', html: '' };
  var line = 'Thank you! ' + slot.Role + ' on ' + when + ' (' + post.Title + ') already has the people it needs: others signed up while yours was waiting.';
  var more = 'You are still signed up and welcome to come. If you would rather step back, withdraw your offer with the link below. Nobody is told; the role stays full.';
  var links = signupLinks_(opts.meUrl, { lead: WITHDRAW_LINK.lead, label: WITHDRAW_LINK.label, url: opts.withdrawUrl });
  var text = ['Hi ' + signup.Name + ',', line, more, details.text, links.text].filter(String);
  var html = paras_(['Hi ' + esc(signup.Name) + ',', esc(line), esc(more)]) + details.html + links.html;
  return { subject: 'Thank you: ' + post.Title + ' already has the people it needs', html: html, text: text.join('\n\n') };
}

/** First time: confirm this address. Nothing private. */
function tplConfirmAddress_(s, post, slot, signup, confirmUrl) {
  var when = fmtWhen_(slot);
  var lines = [
    'Hi ' + signup.Name + ',',
    'Please confirm this is your email address so your sign-up for ' + slot.Role + ' on ' + when + ' (' + post.Title + ') can go ahead. The link works for 48 hours.',
    'After you confirm, one of the ward leaders looks at your sign-up, and we email you when it counts.',
    "If you didn't sign up, ignore this email.",
  ];
  return {
    subject: 'Please confirm your email: ' + post.Title,
    html: paras_(lines.slice(0, 2).map(esc)) + button_(confirmUrl, 'Confirm my address') + paras_(lines.slice(2).map(esc)),
    text: lines.slice(0, 2).join('\n\n') + '\n\nConfirm my address: ' + confirmUrl + '\n\n' + lines.slice(2).join('\n\n'),
  };
}

/** A declined or revoked address tried to sign up. Says nothing else. */
function tplContactToSignUp_(s) {
  var line = 'Thank you for offering to help. Please contact ' + (s.contact_email || "the ward's leaders") + ' to sign up.';
  return { subject: 'About your sign-up', html: paras_([esc(line)]), text: line };
}

/** An approved address asked for a role that was already full. */
function tplRoleFull_(s, post, slot) {
  var line = slot.Role + ' on ' + fmtWhen_(slot) + ' (' + post.Title + ') filled up before your sign-up arrived, so you are not signed up for it.';
  var more = 'Thank you for offering. Other dates and roles may still need help on the same page.';
  return { subject: 'This role is already filled: ' + post.Title, html: paras_([esc(line), esc(more)]), text: [line, more].join('\n\n') };
}

/** To approvers: someone new is waiting. Name only (they see the email on the leader page). */
function tplWaitingNotice_(s, name, items) {
  var list = items.map(function (it) {
    return it.slot.Role + ', ' + fmtWhen_(it.slot) + ' (' + it.post.Title + ')';
  });
  var line = name + ' is waiting for your approval to serve. They signed up for:';
  var more = 'Open your leader page and choose Waiting for approval to approve or decline.';
  return {
    subject: 'Waiting for approval: ' + name,
    html: paras_([esc(line), list.map(esc).join('<br>'), esc(more)]),
    text: [line, list.join('\n'), more].join('\n\n'),
  };
}

/** To approvers, 48 hours ahead: sign-ups on this date still wait for approval. No names. */
function tplNudge_(s, post, date, count) {
  var line =
    count + (count === 1 ? ' sign-up' : ' sign-ups') + ' for ' + post.Title + ' on ' + fmtDateLong_(date) +
    (count === 1 ? ' is' : ' are') + ' still waiting for approval, and the date is less than 48 hours away.';
  var more = 'Open your leader page and choose Waiting for approval to approve or decline.';
  return { subject: 'Urgent: waiting for approval: ' + post.Title, html: paras_([esc(line), esc(more)]), text: [line, more].join('\n\n') };
}

/** To a category's coordinators and Also warn: a post date is still short. short: [{role, start, filled, needed}]. */
function tplWarning_(s, post, date, short, url) {
  var line = post.Title + ' on ' + fmtDateLong_(date) + ' is still short:';
  var list = short.map(function (r) {
    return (r.start ? fmtTime_(r.start) + ' ' : '') + r.role + ': ' + r.filled + ' of ' + r.needed + ' filled';
  });
  var more = 'The public page, to share: ' + url;
  return {
    subject: 'Still short: ' + post.Title + ', ' + fmtDateShort_(date),
    html: paras_([esc(line), list.map(esc).join('<br>'), 'The public page, to share: <a href="' + esc(url) + '">' + esc(url) + '</a>']),
    text: [line, list.join('\n'), more].join('\n\n'),
  };
}

/** "Email me my link" from the My sign-ups page. */
function tplMeLink_(s, url) {
  var lines = [
    'Here is the link to your sign-ups with ' + (s.ward_name || 'the ward') + '. It shows what you signed up for, lets you cancel, and lists other ways to serve.',
    'Keep it to yourself: anyone with this link can see and cancel your sign-ups. A newer link replaces this one.',
  ];
  return { subject: 'Your sign-ups: ' + (s.ward_name || 'ward'), html: paras_(lines.map(esc)) + button_(url, 'See my sign-ups'), text: lines.join('\n\n') + '\n\n' + url };
}

/** A leader approved this address. Each sign-up that now counts gets its own email. */
function tplApproved_(s, volunteer) {
  var ward = s.ward_name || 'the ward';
  var lines = [
    'Hi ' + volunteer.Name + ',',
    'Thank you for offering to serve. A leader has approved your address, so your sign-ups in ' + ward + ' now count and new ones count at once.',
    'Each sign-up gets its own email with the details you need and a link to cancel.',
  ];
  return { subject: "You're approved to serve: " + ward, html: paras_(lines.map(esc)), text: lines.join('\n\n') };
}

/** To the post's leaders and coordinators: every role has its number. */
function tplFullyFilled_(s, post) {
  var line = post.Title + ' is fully filled: every role has the people it needs.';
  return { subject: 'Fully filled: ' + post.Title, html: paras_([esc(line), 'See who is signed up on your leader page.']), text: line + '\n\nSee who is signed up on your leader page.' };
}

/**
 * details: true only for a confirmed sign-up of an approved volunteer or a leader. meUrl
 * (optional): the My sign-ups link, shown as the main button when given.
 */
function tplReminder_(s, post, slot, signup, cancelUrl, details, meUrl) {
  var when = fmtWhen_(slot);
  var who = whoServes_(signup);
  var d = details ? detailsBlock_(post) : { text: '', html: '' };
  var links = signupLinks_(meUrl, { lead: "Can't make it after all?", label: CANCEL_LINK.label, url: cancelUrl });
  var text = [
    'Hi ' + signup.Name + ',',
    'A reminder: ' + who.text.replace("You're", 'you are') + ' signed up for ' + slot.Role + ' tomorrow, ' + when + ' (' + post.Title + ').',
    signup.Bringing ? 'Bringing: ' + signup.Bringing : '',
    d.text,
    links.text,
  ].filter(String);
  var html =
    paras_([
      'Hi ' + esc(signup.Name) + ',',
      'A reminder: ' + who.html.replace("You're", 'you are') + ' signed up for <strong>' + esc(slot.Role) + '</strong> tomorrow, ' + esc(when) + ' (' + esc(post.Title) + ').',
    ]) +
    (signup.Bringing ? paras_(['Bringing: ' + esc(signup.Bringing)]) : '') +
    d.html +
    links.html;
  return { subject: 'Reminder: ' + post.Title + ' tomorrow', html: html, text: text.join('\n\n') };
}

function tplCancelNotice_(s, post, slot, signup, late, stillFull) {
  var short = late && !stillFull;
  var when = fmtWhen_(slot);
  var child = String(signup['Child first name'] || '').trim();
  var line = signup.Name + (child ? ' (for ' + child + ')' : '') + ' cancelled ' + slot.Role + ' on ' + when + ' (' + post.Title + ').';
  var more = stillFull
    ? 'The role still has the people it needs (it was over-filled), so nothing else is needed.'
    : short
      ? 'This came in after the cancel cutoff, so the role is now short. You may want to find someone.'
      : 'The role is open again on the public page.';
  return {
    subject: (short ? "You're now short: " : 'Cancellation: ') + post.Title,
    html: paras_([esc(line), esc(more), 'See who is signed up on your leader page.']),
    text: [line, more, 'See who is signed up on your leader page.'].join('\n\n'),
  };
}

/**
 * To the family and the category's Sign-up notices to addresses (2.6, decision 28, like Mail
 * Train): one sign-up or one cancellation, with the date, the role and the volunteer's first name
 * only (never their email).
 */
function tplFamilyNotice_(s, post, slot, firstName, cancelled) {
  var when = fmtWhen_(slot);
  var who = firstName || 'A volunteer';
  var line = cancelled
    ? who + ' is no longer signed up for ' + slot.Role + ' on ' + when + ' (' + post.Title + ').'
    : who + ' signed up for ' + slot.Role + ' on ' + when + ' (' + post.Title + ').';
  var more = 'An automatic notice from ' + (s.ward_name || 'the ward') + "'s Service Portal" + (cancelled ? '. The coordinators have been told too.' : '. Thank you!');
  return {
    subject: (cancelled ? 'Cancelled: ' : 'New sign-up: ') + slot.Role + ', ' + fmtDateShort_(slot.Date) + ' (' + post.Title + ')',
    html: paras_([esc(line), esc(more)]),
    text: [line, more].join('\n\n'),
  };
}

function tplRemoved_(s, post, slot) {
  var when = fmtWhen_(slot);
  var line = 'A leader removed your sign-up for ' + slot.Role + ' on ' + when + ' (' + post.Title + ').';
  var more = 'If you think this is a mistake, reply to this email' + contactLine_(s) + '.';
  return { subject: 'Your sign-up was removed: ' + post.Title, html: paras_([esc(line), esc(more)]), text: [line, more].join('\n\n') };
}

function tplLeaderLink_(s, leader, url) {
  var lines = [
    'Hi ' + leader.Name + ',',
    'Here is your leader link for the ' + (s.ward_name || 'ward') + ' Service Portal. It works for ' + LEADER_LINK_DAYS + ' days.',
    'Keep it to yourself: anyone who has this link can act as you on the leader page.',
  ];
  // 2.8: with Google sign-in set up, one more line (the emailed link stays the backup).
  var signin = signinUrlOf_(s);
  return {
    subject: 'Your leader link: ' + (s.ward_name || 'ward') + ' Service Portal',
    html: paras_(lines.map(esc)) + button_(url, 'Open my leader page') + (signin ? textLink_('Or sign in with Google any time:', signin, signin) : ''),
    text: lines.join('\n\n') + '\n\n' + url + (signin ? '\n\nOr sign in with Google any time: ' + signin : ''),
  };
}

/**
 * A post (whole = true) or some of its dates were called off. slots: the volunteer's own slots.
 * note: the leader's optional note (escaped like every value).
 */
function tplPostCancelled_(s, post, slots, note, whole) {
  var when = slots
    .filter(function (sl) {
      return sl;
    })
    .map(function (sl) {
      return sl.Role + ', ' + fmtWhen_(sl);
    });
  var line = whole
    ? post.Title + ' has been cancelled, so you no longer need to come.'
    : 'A date of ' + post.Title + ' has been cancelled, so you no longer need to come then.';
  var text = [
    line,
    'You had signed up for:\n' + when.join('\n'),
    note ? 'Note from the leader: ' + note : '',
    'Thank you for being willing to serve.',
  ].filter(String);
  var html =
    paras_([esc(line), 'You had signed up for:<br>' + when.map(esc).join('<br>')]) +
    (note ? paras_(['Note from the leader: ' + esc(note).replace(/\n/g, '<br>')]) : '') +
    paras_(['Thank you for being willing to serve.']);
  return { subject: 'Cancelled: ' + post.Title, html: html, text: text.join('\n\n') };
}

/** Exactly the category and the folder link. Nothing about the request itself. */
function tplRequestNotice_(s, categoryName, folderUrl) {
  var text = 'A new ' + categoryName + ' request came in. Open your Requests folder: ' + folderUrl;
  return {
    subject: 'New ' + categoryName + ' request',
    html: paras_(['A new ' + esc(categoryName) + ' request came in. Open your Requests folder: <a href="' + esc(folderUrl) + '">' + esc(folderUrl) + '</a>']),
    text: text,
  };
}

/** A draft was made from a request (decision 19). The kind only; nothing from the request. */
function tplDraftFromRequest_(s, kindName) {
  var text = 'A draft opportunity was made from a ' + kindName + ' request. Open your leader page to check the date, write the public note and publish it.';
  return {
    subject: 'Draft opportunity from a ' + kindName + ' request',
    html: paras_([esc(text)]),
    text: text,
  };
}

function tplAdminAlert_(s, lines) {
  var intro = 'The ' + (s.ward_name || 'ward') + ' Service Portal needs attention:';
  return {
    subject: (s.ward_name || 'Ward') + ' Service Portal: needs attention',
    html: paras_([esc(intro), lines.map(esc).join('<br>'), 'Open the Service Sheet and run Service Portal > Check health.']),
    text: [intro, lines.join('\n'), 'Open the Service Sheet and run Service Portal > Check health.'].join('\n\n'),
  };
}

// ===== 06b-share.js =====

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
 * title never turns bold by accident or pings a whole server.
 */
function discordEscape_(text) {
  return String(text == null ? '' : text)
    .replace(/[\\*_~|>`<\[\]#]/g, '\\$&')
    .replace(/^-/gm, '\\-')
    .replace(/@(everyone|here)/gi, '@​$1');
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
 * {discord, email}: the two ready-made messages for a post. slots: the post's own Slots rows (every
 * date it still has: a cancelled date's slots are deleted).
 */
function shareText_(s, post, slots, category) {
  var title = String(post.Title == null ? '' : post.Title).trim();
  var note = shareNote_(post, category);
  var when = datesLine_(
    (slots || []).map(function (sl) {
      return sl.Date;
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

// ===== 07-tokens.js =====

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
 * ones, and the oldest live ones beyond LIMITS.leaderTokensPerLeader - 1, so that with the new one
 * at most LIMITS.leaderTokensPerLeader stay live. Oldest = earliest Created, then row order (the
 * order they were made) within the same minute.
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
    var a = String(x.r.Created || '');
    var b = String(y.r.Created || '');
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
 * (2.8.1: signed in on up to 5 devices; the 6th ends the oldest), and clears their expired ones.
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

/** The Leaders row for a leader link, only while that email is on the Leaders tab now. */
function leaderFromLink_(raw) {
  var t = readToken_(raw, 'leader');
  if (!t) return null;
  return leaderByEmail_(t.subject);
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
 * beyond that ends the oldest. Sign out everywhere (revokeTokens_) ends them all.
 */
function issueLeaderToken_(leader) {
  var now = nowLocal_();
  var expires = addDays(now.slice(0, 10), LEADER_LINK_DAYS) + now.slice(10);
  return issueToken_('leader', normEmail(leader.Email), expires);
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

// ===== 08-api-public.js =====

/**
 * Public API: what the serve, post and confirm pages call. Each handler returns a plain
 * object {ok: true, ...} or {ok: false, error, fields?}. Public answers never contain a
 * volunteer's name or email, private details, or anything from a request. There is no public
 * Request Help page (2.7, decision 29): leaders share request forms from the leader page.
 */

function wardInfo_(s) {
  return { name: s.ward_name, contact: s.contact_email, serveLink: s.serve_short_link };
}

/**
 * A category's Picture for its posts (2.6 §7): a full https image address, checked like
 * theme_background_url; anything else (or blank) is '' (no picture; Check health names it).
 */
function categoryPicture_(category) {
  var u = String((category && category.Picture) == null ? '' : category.Picture).trim();
  return u && isThemeImageUrl_(u) ? u : '';
}

/** Check health lines for Categories rows whose Picture is not a usable https image address. */
function pictureProblems_(categories) {
  var out = [];
  (categories || []).forEach(function (c) {
    var u = String(c.Picture == null ? '' : c.Picture).trim();
    if (u && !isThemeImageUrl_(u)) out.push((c.Name || c.Id) + ' Picture must be a full https address of a picture (no spaces or quotes); it is ignored.');
  });
  return out;
}

/**
 * Forgets the cached Service Opportunities answer and (2.10) every cached public post answer (a
 * new posts stamp, 03b-cache.js).
 */
function clearServeCache_() {
  try {
    cache_().remove('serve');
  } catch (e) {
    // a cache miss only costs a sheet read
  }
  cacheBump_('posts');
}

function volunteerData_() {
  return {
    posts: serviceTab_(TAB.posts).rows(),
    slots: serviceTab_(TAB.slots).rows(),
    signups: serviceTab_(TAB.signups).rows(),
  };
}

function groupBy_(rows, key) {
  var out = {};
  rows.forEach(function (r) {
    (out[r[key]] = out[r[key]] || []).push(r);
  });
  return out;
}

function indexBy_(rows, key) {
  var out = {};
  rows.forEach(function (r) {
    out[r[key]] = r;
  });
  return out;
}

function contactSuffix_(s) {
  return (s.contact_email || 'the ward') + '.';
}

/** Writes the slot's Filled and Waiting counts from the sign-ups (call inside the lock). Returns Filled. */
function refreshFilled_(slotsTable, slotRow, signups) {
  var c = countsBySlot(signups)[slotRow['Slot id']] || { filled: 0, waiting: 0 };
  var changes = {};
  if (Number(slotRow.Filled) !== c.filled) changes.Filled = c.filled;
  if (Number(slotRow.Waiting) !== c.waiting) changes.Waiting = c.waiting;
  if (Object.keys(changes).length) slotsTable.update(slotRow, changes);
  return c.filled;
}

/** Open posts with a date today or later, by Brothers/Sisters/Youth/Children on the page. */
function apiServe_() {
  var cached = cache_().get('serve');
  if (cached) return JSON.parse(cached);
  var s = settings_();
  var d = volunteerData_();
  var today = todayLocal_();
  var counts = countsBySlot(d.signups);
  var slotsByPost = groupBy_(d.slots, 'Post id');
  var cats = indexBy_(categories_(), 'Id');
  var posts = d.posts
    .filter(function (p) {
      // Show on Serve = No (2.6): left off the page; the post's own link still works.
      return p.Status === POST_STATUS.open && isShownOnServe_(p);
    })
    .map(function (p) {
      var sum = postSummary(p, slotsByPost[p['Post id']] || [], counts, today);
      // The category label and icon on each card (public: categories are not private).
      var c = cats[p.Category];
      sum.categoryName = c ? String(c.Name || '') : '';
      sum.categoryIcon = c ? String(c.Icon || '') : '';
      sum.picture = categoryPicture_(c);
      return sum;
    })
    .filter(function (sum) {
      return sum.firstDate;
    })
    .sort(function (a, b) {
      return cmpLocal(a.firstDate, b.firstDate) || cmpLocal(a.title, b.title);
    });
  var answer = { ok: true, ward: wardInfo_(s), posts: posts, offers: serveOffers_(), labels: { everyone: TEXT.everyone } };
  var json = JSON.stringify(answer);
  if (json.length < 90000) {
    try {
      cache_().put('serve', json, SERVE_CACHE_SECONDS);
    } catch (e) {
      // too big or cache unavailable: answer anyway
    }
  }
  return answer;
}

/** Script cache key for the giving form's published link (cleared by buildRequestForms_). */
var GIVING_URL_CACHE_KEY = 'giving_url';

/**
 * The Christmas giving card for the Service Opportunities page (decision 17): the
 * christmas-giving row, not archived, with On Serve page ticked and a form. On Serve page means
 * nothing on any other row. A problem here never breaks the page; it just shows no card.
 */
function serveOffers_() {
  try {
    var c = categoryById_(GIVING_ID);
    if (!c || c.Kind !== CATEGORY_KIND.request || isTicked(c.Archived) || !isTicked(c['On Serve page'])) return [];
    var f = systemTab_(SYS_TAB.requestFiles).find('Category id', GIVING_ID);
    if (!f || !f['Form id']) return [];
    // The form's published link, cached for hours (Set up clears it), so a Serve rebuild every
    // minute doesn't open the form each time.
    var url = cache_().get(GIVING_URL_CACHE_KEY);
    if (!url) {
      url = FormApp.openById(f['Form id']).getPublishedUrl();
      try {
        cache_().put(GIVING_URL_CACHE_KEY, url, FORM_URL_CACHE_SECONDS);
      } catch (e2) {
        // answer anyway
      }
    }
    return [{ id: GIVING_ID, label: GIVING_TEXT.offerLabel, icon: c.Icon, url: url }];
  } catch (e) {
    try {
      // At most one Log line an hour (Serve is rebuilt every minute).
      if (!cache_().get('serve_offer_logged')) {
        cache_().put('serve_offer_logged', '1', 3600);
        log_('serve offer missing', clip(e && e.message ? e.message : e, 200));
      }
    } catch (e2) {
      // nothing more to do
    }
    return [];
  }
}

function findPublicPost_(posts, publicId) {
  var id = String(publicId == null ? '' : publicId).trim();
  if (!id || id.length > 40) return null;
  for (var i = 0; i < posts.length; i++) {
    if (String(posts[i]['Public id']) === id && posts[i].Status !== POST_STATUS.draft) return posts[i];
  }
  return null;
}

/**
 * The public post page's answer, cached for POST_CACHE_SECONDS (2.10, decision 34) per public id
 * under the posts, Settings, Categories and Service Sheet stamps: any script write to Posts, Slots
 * or Sign-ups (a sign-up, a publish) and clearServeCache_ make a new posts stamp, so a viewer
 * never sees their own sign-up missing. Only a found post is cached.
 */
function apiPost_(publicId) {
  var id = String(publicId == null ? '' : publicId).trim();
  var key = '';
  if (id && id.length <= 40 && /^[A-Za-z0-9_-]+$/.test(id) && !cacheDirty_('posts')) {
    var g = cacheGens_();
    key = 'gp_post_' + id + '_' + g.service + '_' + g.posts + '_' + g.Settings + '_' + g.Categories;
    var hit = null;
    try {
      hit = cache_().get(key);
    } catch (e) {
      hit = null;
    }
    if (hit) return JSON.parse(hit);
  }
  var answer = postAnswer_(publicId);
  if (key && answer.ok) {
    var json = JSON.stringify(answer);
    if (json.length <= CACHE_MAX_CHARS) {
      try {
        cache_().put(key, json, POST_CACHE_SECONDS);
      } catch (e) {
        // answer anyway
      }
    }
  }
  return answer;
}

function postAnswer_(publicId) {
  var s = settings_();
  var d = volunteerData_();
  var post = findPublicPost_(d.posts, publicId);
  if (!post) return { ok: false, error: TEXT.postNotFound };
  var slots = d.slots.filter(function (sl) {
    return sl['Post id'] === post['Post id'];
  });
  var out = publicPost(post, slots, countsBySlot(d.signups), todayLocal_());
  // 2.6: the category's picture, and the meal fields (allergies first on the page) when it has any.
  out.picture = categoryPicture_(categoryById_(post.Category));
  var meal = mealOf_(post);
  if (meal) out.meal = meal;
  return { ok: true, ward: wardInfo_(s), post: out };
}

// ---------- abuse counters ----------
//
// Per post per minute: the script cache (lives 2 minutes), bumped by every attempt alike.
// Per address and per day: the System Sheet's Counters tab, one row per (key, day), so a count
// really lasts the whole day. Every attempt bumps them the same way, whatever the address turns
// out to be, so the answers never depend on who an address belongs to. Addresses are stored only
// as a salted hash.

function postMinuteKey_(postId, nowLocal) {
  return postId ? 'RP_' + nowLocal.slice(0, 10).replace(/-/g, '') + '_' + postId + '_' + nowLocal.slice(11).replace(':', '') : '';
}

function readCount_(key) {
  return key ? Number(cache_().get(key)) || 0 : 0;
}

function bumpCount_(key) {
  if (key) cache_().put(key, String(readCount_(key) + 1), 120);
}

/** An address as the counters and the Log keep it: a salted hash (salt: the System Sheet id). */
function addrTag_(email) {
  return sha256Hex_(String(prop_('SYSTEM_ID') || '') + '|' + normEmail(email)).slice(0, 32);
}

/** Today's day-long counters. Call inside the lock. */
function dayCounters_() {
  var t = systemTab_(SYS_TAB.counters);
  var today = todayLocal_();
  var map = {};
  t.rows().forEach(function (r) {
    if (r.Day === today) map[String(r.Key)] = r;
  });
  return {
    get: function (k) {
      return map[k] ? Number(map[k].Count) || 0 : 0;
    },
    bump: function (k) {
      if (map[k]) t.update(map[k], { Count: (Number(map[k].Count) || 0) + 1 });
      else map[k] = t.append({ Key: k, Day: today, Count: 1 });
    },
    countPrefix: function (prefix) {
      return Object.keys(map).filter(function (k) {
        return k.indexOf(prefix) === 0;
      }).length;
    },
  };
}

/** Removes counter rows from before today (gpDaily). */
function pruneCounters_() {
  withLock_(function () {
    var t = systemTab_(SYS_TAB.counters);
    var today = todayLocal_();
    t.removeMany(
      t.rows().filter(function (r) {
        return r.Day !== today;
      })
    );
  });
}

/** C0 and C1 control characters (CR and LF among them) and the Unicode line and paragraph separators. */
var CONTROL_CHARS_ = new RegExp(
  '[' + String.fromCharCode(0) + '-' + String.fromCharCode(0x1f) + String.fromCharCode(0x7f) + '-' + String.fromCharCode(0x9f) +
    String.fromCharCode(0x2028) + String.fromCharCode(0x2029) + ']',
  'g'
);

/** Control characters (CR, LF and the rest of C0/C1) become spaces; runs of space collapse. */
function cleanText_(v) {
  return String(v == null ? '' : v)
    .replace(CONTROL_CHARS_, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * One email to send. queue (2.10, decision 34): a notice to leaders, approvers, coordinators or
 * the family, which nobody waits for at a page, goes into the Outbox and the ten-minute job sends
 * it (sendOrQueue_); everything else is sent at once.
 */
function mailMsg_(to, t, priority, queue) {
  var m = { to: to, subject: t.subject, html: t.html, text: t.text, priority: priority || 'normal' };
  if (queue) m.queue = true;
  return m;
}

/**
 * Sends prepared emails after the sheet changes are committed. A failure is logged and never
 * changes the answer (the change itself already happened).
 */
function sendAll_(what, msgs) {
  var queued = [];
  var failed = function (e) {
    try {
      log_('email not sent', what + ' | ' + clip(e && e.message ? e.message : e, 200));
    } catch (e2) {
      // nothing more to do
    }
  };
  (msgs || []).forEach(function (m) {
    try {
      sendOrQueue_(m, queued);
    } catch (e) {
      failed(e);
    }
  });
  // 2.10: every email this call queues (notices to leaders, over-budget mail) goes into the
  // Outbox with one append, under one lock. If that append fails (the lock busy, the sheet
  // unreachable), the emails are sent now instead, so none is lost (review round 1).
  if (queued.length) {
    try {
      systemTab_(SYS_TAB.outbox).appendMany(queued);
    } catch (e) {
      try {
        log_('outbox unavailable', what + ' | ' + clip(e && e.message ? e.message : e, 200) + ' | sending ' + queued.length + ' at once');
      } catch (e2) {
        // nothing more to do
      }
      sendQueuedNow_(what, queued);
    }
  }
}

/** Sends emails that could not be put in the Outbox at once (already routed for test mode). */
function sendQueuedNow_(what, rows) {
  var from = mailFrom_(settings_());
  rows.forEach(function (m) {
    try {
      var how = sendMailNow_({ to: m.To, subject: m.Subject, html: m.Html, text: m.Text, name: from.name, replyTo: from.replyTo });
      if (how !== 'dropped') log_('mail sent', m.To + ' | ' + m.Subject + ' | Outbox unavailable, sent at once');
    } catch (e2) {
      try {
        log_('mail error', m.To + ' | ' + m.Subject + ' | ' + what + ' | Outbox unavailable and sending failed: ' + clip(e2 && e2.message ? e2.message : e2, 200));
      } catch (e3) {
        // nothing more to do
      }
    }
  });
}

/**
 * data: {publicId, slotId, name, email, bringing, childName}. Every accepted, duplicate, full or
 * blocked sign-up answers the same sentence; only the email differs. Limits: per address, the
 * number of different roles tried today (a parent's own and children's sign-ups for one role are
 * one); per post, attempts this minute; for the ward, sign-ups today.
 */
function apiSignup_(data) {
  data = data || {};
  var s = settings_();
  var name = cleanText_(data.name);
  var email = String(data.email == null ? '' : data.email).trim();
  var bringing = cleanText_(data.bringing);
  var childName = cleanText_(data.childName);
  var fields = {};
  if (!name || name.length > 80) fields.name = 'Type your name (up to 80 characters).';
  if (!isEmail(email)) fields.email = 'Type one email address, like name@example.com.';
  if (bringing.length > 200) fields.bringing = 'Keep this under 200 characters.';
  if (childName.length > 40) fields.childName = "Type the child's first name (up to 40 characters).";
  if (Object.keys(fields).length) return { ok: false, error: 'Please check the form.', fields: fields };
  email = normEmail(email);

  var done = withLock_(function () {
    var d = volunteerData_();
    var now = nowLocal_();
    var today = now.slice(0, 10);
    var post = findPublicPost_(d.posts, data.publicId);
    // A made-up post answers at once, the same for every address, and writes no counter.
    if (!post) return { error: TEXT.postNotFound };
    var slot = null;
    d.slots.forEach(function (sl) {
      if (sl['Slot id'] === String(data.slotId) && sl['Post id'] === post['Post id']) slot = sl;
    });
    // The limits come next and count every attempt on a real post alike, before anything about
    // the address: per address the different roles tried today, per post this minute, and the
    // ward's attempts today (key T).
    var dc = dayCounters_();
    var tag = addrTag_(email);
    var roleKey = 'R:' + tag + ':' + (slot ? slot['Slot id'] : '?');
    var minuteKey = postMinuteKey_(post['Post id'], now);
    var newRole = !dc.get(roleKey);
    var limit = rateCheck(
      { addressToday: newRole ? dc.countPrefix('R:' + tag + ':') : 0, totalToday: dc.get('T'), postMinute: readCount_(minuteKey) },
      { perAddress: LIMITS.signupEmailsPerAddressPerDay, perDay: s.signup_limit_per_day, perPostMinute: LIMITS.signupsPerPostPerMinute, leaderLinks: Infinity }
    );
    if (limit) {
      log_('sign-up limit', limit + ' | ' + post['Post id']);
      return { error: TEXT.rateLimited + contactSuffix_(s) };
    }
    dc.bump(roleKey);
    dc.bump('T');
    bumpCount_(minuteKey);
    if (childName && !allowsChildren_(post)) return { error: 'Please check the form.', fields: { childName: TEXT.noChildren } };
    var volsT = serviceTab_(TAB.volunteers);
    var byEmail = volunteersByEmail_(volsT.rows());
    var leaderList = leaders_();
    var state = volunteerState(email, byEmail, leaderEmails_(leaderList));
    var check = checkSignup({
      post: post,
      slot: slot,
      counts: countsBySlot(d.signups),
      existing: d.signups,
      email: email,
      childName: childName,
      state: state === 'blocked' ? 'new' : state,
      todayLocal: today,
      nowLocal: now,
    });
    // These answers don't depend on who the address belongs to.
    if (!check.ok && [TEXT.notOpen, TEXT.roleNotFound, TEXT.datePassed].indexOf(check.error) >= 0) return { error: check.error };
    // The Pre-approve list (decision 24): a waiting or new address on it is approved now, as if
    // a leader had approved it, and its earlier waiting sign-ups count. Declined, Revoked and
    // leaders are never changed by it. The public answer stays the same.
    var preMsgs = [];
    if ((state === 'new' || state === 'pending-new' || state === 'pending-confirmed') && isPreapproved_(email)) {
      var pre = { 'Decided by': 'Pre-approve list', 'Decided at': now };
      var prow = byEmail[email];
      if (!prow) {
        prow = volsT.append({ Email: email, Name: name, Status: VOLUNTEER_STATUS.pending, 'First post': post['Post id'], 'Email confirmed at': now });
        byEmail[email] = prow;
      } else if (!prow['Email confirmed at']) {
        pre['Email confirmed at'] = now;
      }
      var earlier = approveWaitingLocked_(email, prow, volsT, d, pre, today);
      preMsgs = confirmationMsgs_(earlier, d).concat(
        filledMsgsLocked_(
          earlier.map(function (c) {
            return c.post['Post id'];
          }),
          d
        )
      );
      state = 'approved';
      check = checkSignup({
        post: post,
        slot: slot,
        counts: countsBySlot(d.signups),
        existing: d.signups,
        email: email,
        childName: childName,
        state: state,
        todayLocal: today,
        nowLocal: now,
      });
    }
    // From here every outcome answers the same sentence; only the email differs.
    if (state === 'blocked') {
      // One "please contact" email a day per address, however often it tries.
      if (loggedToday_('blocked sign-up', tag)) return { msgs: [] };
      log_('blocked sign-up', tag);
      return { msgs: [mailMsg_(email, tplContactToSignUp_(s))] };
    }
    if (!check.ok && check.error === TEXT.roleFull) {
      var fullKey = 'F:' + tag + ':' + slot['Slot id'];
      if (dc.get(fullKey)) return { msgs: preMsgs };
      dc.bump(fullKey);
      return { msgs: preMsgs.concat([mailMsg_(email, tplRoleFull_(s, post, slot))]) };
    }
    if (!check.ok) {
      // A duplicate. When it is the address's own sign-up still waiting for its email click
      // (say the link expired), send a fresh confirm email within the limits.
      var own = d.signups.filter(function (su) {
        return (
          su['Slot id'] === slot['Slot id'] &&
          su.Status === SIGNUP_STATUS.waitingEmail &&
          normEmail(su.Email) === email &&
          childKey_(su['Child first name']) === childKey_(childName)
        );
      })[0];
      return { msgs: preMsgs.concat(own ? confirmEmailLocked_(own, post, slot, dc, s, now) : []) };
    }
    var status = signupStatusFor(state);
    var signup = {
      'Sign-up id': newId_('s'),
      'Post id': post['Post id'],
      'Slot id': slot['Slot id'],
      Email: email,
      Name: name,
      'Child first name': childName,
      Bringing: slot['Bringing prompt'] ? bringing : '',
      Status: status,
      'Signed up at': now,
    };
    signup = serviceTab_(TAB.signups).append(signup);
    d.signups.push(signup);
    refreshFilled_(serviceTab_(TAB.slots), slot, d.signups);
    var vrow = byEmail[email] || null;
    if (state === 'leader') {
      // Leaders skip approval; a Volunteers row they already have is marked Approved.
      if (vrow && vrow.Status !== VOLUNTEER_STATUS.approved) {
        volsT.update(vrow, { Status: VOLUNTEER_STATUS.approved, 'Decided by': 'Leader list', 'Decided at': now });
      }
    } else if (!vrow) {
      vrow = volsT.append({ Email: email, Name: name, Status: VOLUNTEER_STATUS.pending, 'First post': post['Post id'] });
    }
    if (status === SIGNUP_STATUS.confirmed) {
      return { msgs: preMsgs.concat(confirmationMsgs_([{ signup: signup, post: post, slot: slot, over: false }], d)).concat(filledMsgsLocked_([post['Post id']], d)) };
    }
    if (status === SIGNUP_STATUS.waitingEmail) return { msgs: confirmEmailLocked_(signup, post, slot, dc, s, now) };
    var firstPost = indexBy_(d.posts, 'Post id')[vrow['First post']] || post;
    return { msgs: approverMsgs_(firstPost, vrow.Name || name, [{ post: post, slot: slot }]) };
  });
  if (done.error) {
    var refused = { ok: false, error: done.error };
    if (done.fields) refused.fields = done.fields;
    return refused;
  }
  clearServeCache_();
  sendAll_('sign-up', done.msgs);
  return { ok: true, message: TEXT.signupThanks };
}

function allowsChildren_(post) {
  var a = audiencesOf_(post.Audiences);
  return a.indexOf('Youth') >= 0 || a.indexOf('Children') >= 0;
}

function leaderEmails_(leaders) {
  return (leaders || leaders_()).map(function (l) {
    return normEmail(l.Email);
  });
}

/**
 * A confirm-your-address email for a Waiting-email sign-up, within the day's limits (3 per
 * address, Settings confirm_limit_per_day in all). A new link replaces the sign-up's older ones.
 * Call inside the lock. Returns the messages to send ([] past a limit).
 */
function confirmEmailLocked_(signup, post, slot, dc, s, now) {
  var ca = 'CA:' + addrTag_(signup.Email);
  if (dc.get(ca) >= LIMITS.confirmEmailsPerAddressPerDay || dc.get('CT') >= s.confirm_limit_per_day) {
    log_('confirm email limit', post['Post id']);
    return [];
  }
  dc.bump(ca);
  dc.bump('CT');
  revokeTokens_('confirm', signup['Sign-up id']);
  var ct = issueToken_('confirm', signup['Sign-up id'], localMinusHours(now, -CONFIRM_LINK_HOURS));
  return [mailMsg_(normEmail(signup.Email), tplConfirmAddress_(s, post, slot, signup, pageUrl_(s, 'confirm', { t: ct })))];
}

/** True when the Log already has a line (what, detail) today. */
function loggedToday_(what, detail) {
  var today = todayLocal_();
  return logLines_().some(function (r) {
      return r.What === what && String(r.Detail) === String(detail) && String(r.At).slice(0, 10) === today;
    });
}

/** True when the Log has ever had this line (kept 90 days). */
function loggedEver_(what, detail) {
  return logLines_().some(function (r) {
      return r.What === what && String(r.Detail) === String(detail);
    });
}

/** Opportunity categories' coordinators (valid addresses, normalized). */
function categoryCoordinators_(categoryId) {
  if (!categoryId) return [];
  var c = indexBy_(categories_(), 'Id')[categoryId];
  if (!c) return [];
  return uniq_(splitList(c.Coordinators).filter(isEmail).map(normEmail));
}

/** "Someone new is waiting": messages to the approvers of the volunteer's first post (decision 24). */
function approverMsgs_(firstPost, name, items) {
  if (!items.length) return [];
  var s = settings_();
  var t = tplWaitingNotice_(s, name, items);
  return approverEmailsFor(firstPost, indexBy_(categories_(), 'Id'), s, leaders_()).map(function (to) {
    return mailMsg_(to, t, 'normal', true);
  });
}

// ---------- the Pre-approve list (decision 24): salted hashes only ----------

/**
 * The salt for pre-approve hashes and volunteer ids (64 hex). Set up and the GP_VERSION upgrade
 * make it (gpEnsureSystemTabs_ → ensurePreapproveSalt_); if it is still missing, it is made only
 * under the script lock, re-read after taking it, so two requests can never write two salts.
 */
function preapproveSalt_() {
  return prop_('PREAPPROVE_SALT') || ensurePreapproveSalt_();
}

function ensurePreapproveSalt_() {
  return withLock_(function () {
    var salt = prop_('PREAPPROVE_SALT');
    if (!salt) {
      salt = newToken_();
      setProp_('PREAPPROVE_SALT', salt);
    }
    return salt;
  });
}

function preapproveHash_(email) {
  return sha256Hex_(preapproveSalt_() + ':' + normEmail(email));
}

/** Opaque, stable volunteer id: not reversible by leaders; the server resolves it by scanning. */
function volunteerId_(email) {
  return sha256Hex_(preapproveSalt_() + ':v:' + normEmail(email)).slice(0, 16);
}

function isPreapproved_(email) {
  var h = preapproveHash_(email);
  return systemTab_(SYS_TAB.preapproved)
    .rows()
    .some(function (r) {
      return String(r.Hash) === h;
    });
}

/**
 * Approves a volunteer (call inside the lock): the Volunteers row Approved with Decided by/at;
 * their waiting sign-ups whose date is over lapse, the rest count. Returns the counted items.
 */
function approveWaitingLocked_(email, vrow, volsT, d, record, today) {
  volsT.update(vrow, merge_({ Status: VOLUNTEER_STATUS.approved }, record));
  var signupsT = serviceTab_(TAB.signups);
  var slotsT = serviceTab_(TAB.slots);
  var slotsById = indexBy_(d.slots, 'Slot id');
  var postsById = indexBy_(d.posts, 'Post id');
  var live = [];
  d.signups
    .filter(function (su) {
      return normEmail(su.Email) === email && isWaitingSignup_(su.Status);
    })
    .forEach(function (su) {
      var sl = slotsById[su['Slot id']];
      var p = postsById[su['Post id']];
      if (!sl || !p || sl.Date < today || p.Status === POST_STATUS.cancelled || p.Status === POST_STATUS.past) {
        signupsT.update(su, { Status: SIGNUP_STATUS.lapsed });
        if (sl) refreshFilled_(slotsT, sl, d.signups);
      } else {
        live.push(su);
      }
    });
  return confirmSignupsLocked_(live, d);
}

/**
 * Other Open posts still needing people, fill levels only: [{title, filled, needed, url}].
 * except: a post id or a list of them to leave out.
 */
function otherWays_(s, d, except) {
  var today = todayLocal_();
  var counts = countsBySlot(d.signups);
  var slotsByPost = groupBy_(d.slots, 'Post id');
  var skip = {};
  [].concat(except || []).forEach(function (id) {
    skip[id] = true;
  });
  return d.posts
    .filter(function (p) {
      return p.Status === POST_STATUS.open && !skip[p['Post id']] && isShownOnServe_(p);
    })
    .map(function (p) {
      return postSummary(p, slotsByPost[p['Post id']] || [], counts, today);
    })
    .filter(function (sum) {
      return sum.firstDate && !sum.full;
    })
    .sort(function (a, b) {
      return cmpLocal(a.firstDate, b.firstDate) || cmpLocal(a.title, b.title);
    })
    .slice(0, 10)
    .map(function (sum) {
      return { title: sum.title, filled: sum.filled, needed: sum.needed, url: pageUrl_(s, 'post', { p: sum.publicId }) };
    });
}

/**
 * Turns waiting sign-ups into Confirmed ones, oldest first, marking each that counts after its
 * role already had its number ("Over limit"). Call inside the lock; d.signups holds the same row
 * objects, so the counts follow. Returns [{signup, post, slot, over}].
 */
function confirmSignupsLocked_(list, d) {
  var signupsT = serviceTab_(TAB.signups);
  var slotsT = serviceTab_(TAB.slots);
  var slotsById = indexBy_(d.slots, 'Slot id');
  var postsById = indexBy_(d.posts, 'Post id');
  var out = [];
  list
    .slice()
    .sort(function (a, b) {
      return cmpLocal(a['Signed up at'], b['Signed up at']);
    })
    .forEach(function (su) {
      var slot = slotsById[su['Slot id']];
      var over = overLimitOnConfirm(slot, countsBySlot(d.signups));
      signupsT.update(su, { Status: SIGNUP_STATUS.confirmed, 'Over limit': over ? 'Yes' : '' });
      refreshFilled_(slotsT, slot, d.signups);
      out.push({ signup: su, post: postsById[su['Post id']], slot: slot, over: over });
    });
  return out;
}

/**
 * Who hears about every sign-up and cancellation on a post (2.6): its Family emails and its
 * category's Sign-up notices to (valid addresses, once each).
 */
function familyNoticeTo_(post) {
  var cat = categoryById_(post.Category);
  var notices = cat
    ? splitList(cat['Sign-up notices to'])
        .filter(isEmail)
        .map(normEmail)
    : [];
  return uniq_(familyEmailsOf_(post).concat(notices));
}

/**
 * The family / Sign-up notices to emails for sign-ups that just counted or were just called off:
 * items [{signup, post, slot}]. Volunteers' first names only; cancellations are high priority.
 */
function familyNoticeMsgs_(items, cancelled) {
  var s = settings_();
  var toByPost = {};
  var msgs = [];
  (items || []).forEach(function (it) {
    if (!it || !it.post || !it.slot) return;
    var id = it.post['Post id'];
    if (!toByPost[id]) toByPost[id] = familyNoticeTo_(it.post);
    if (!toByPost[id].length) return;
    var t = tplFamilyNotice_(s, it.post, it.slot, firstName_(it.signup), cancelled);
    toByPost[id].forEach(function (to) {
      msgs.push(mailMsg_(to, t, cancelled ? 'high' : 'normal', true));
    });
  });
  return msgs;
}

/**
 * Call inside the lock: issues the links and builds the email for each newly counted sign-up:
 * the confirmation (private details, cancel link, My sign-ups link, other ways to serve) or, when
 * it is over the number, the withdraw email (its link ends when the role starts). One My sign-ups
 * link per address per batch (a new one replaces the old).
 */
function confirmationMsgs_(items, d) {
  var s = settings_();
  var slotsById = indexBy_(d.slots, 'Slot id');
  var meByEmail = {};
  return items.map(function (it) {
    var e = normEmail(it.signup.Email);
    if (!meByEmail[e]) meByEmail[e] = issueMeToken_(e, d.signups, slotsById);
    var meUrl = pageUrl_(s, 'me', { t: meByEmail[e] });
    var id = it.signup['Sign-up id'];
    var t;
    if (it.over) {
      var wt = issueToken_('withdraw', id, slotStart(it.slot));
      t = tplOverLimit_(s, it.post, it.slot, it.signup, { withdrawUrl: pageUrl_(s, 'confirm', { t: wt }), meUrl: meUrl, details: true });
    } else {
      var ct = issueToken_('cancel', id, addDays(it.slot.Date, 1) + ' 23:59');
      t = tplSignupConfirmed_(s, it.post, it.slot, it.signup, {
        cancelUrl: pageUrl_(s, 'confirm', { t: ct }),
        meUrl: meUrl,
        details: true,
        otherWays: otherWays_(s, d, it.post['Post id']),
      });
    }
    return mailMsg_(e, t);
  }).concat(familyNoticeMsgs_(items, false));
}

/**
 * Call inside the lock. "Fully filled": once per post (checked and logged here), when every role
 * dated today or later has its number. To the post's notice recipients and its category's
 * coordinators. Returns the messages.
 */
function filledMsgsLocked_(postIds, d) {
  var s = settings_();
  var today = todayLocal_();
  var counts = countsBySlot(d.signups);
  var postsById = indexBy_(d.posts, 'Post id');
  var slotsByPost = groupBy_(d.slots, 'Post id');
  var msgs = [];
  uniq_(postIds || []).forEach(function (id) {
    var post = postsById[id];
    if (!post || post.Status !== POST_STATUS.open) return;
    if (!postSummary(post, slotsByPost[id] || [], counts, today).full) return;
    if (loggedEver_('filled notice', id)) return;
    log_('filled notice', id);
    var t = tplFullyFilled_(s, post);
    uniq_(noticeRecipients(post, leaders_()).concat(categoryCoordinators_(post.Category))).forEach(function (to) {
      msgs.push(mailMsg_(to, t, 'normal', true));
    });
  });
  return msgs;
}

/** {signup, post, slot, signups, d} for a sign-up id, or null. */
function signupById_(id) {
  var d = volunteerData_();
  var signup = indexBy_(d.signups, 'Sign-up id')[String(id)];
  if (!signup) return null;
  var post = indexBy_(d.posts, 'Post id')[signup['Post id']];
  var slot = indexBy_(d.slots, 'Slot id')[signup['Slot id']];
  if (!post || !slot) return null;
  return { signup: signup, post: post, slot: slot, signups: d.signups, d: d };
}

var LINK_KINDS = ['cancel', 'withdraw', 'confirm'];

/** What a cancel, withdraw or confirm link is for: title, date, time, role, status. No names or emails. */
function apiTokenInfo_(data) {
  var row = tokenRow_(data && data.t);
  if (!row || LINK_KINDS.indexOf(row.kind) < 0) return { ok: false, error: TEXT.linkInvalid };
  if (row.expired) return { ok: false, error: TEXT.linkExpired };
  var f = signupById_(row.subject);
  if (!f) return { ok: false, error: TEXT.linkInvalid };
  var out = { ok: true, kind: row.kind, title: f.post.Title, date: f.slot.Date, start: f.slot.Start, role: f.slot.Role, status: f.signup.Status };
  if (row.kind === 'confirm') {
    var v = volunteersByEmail_(serviceTab_(TAB.volunteers).rows())[normEmail(f.signup.Email)];
    out.confirmed = !!(v && v['Email confirmed at']);
  }
  return out;
}

/**
 * The confirm-your-address button. Stamps Email confirmed at; the address's Waiting-email
 * sign-ups then wait for approval (one notice to the approvers of the first post), count at
 * once if the address was approved meanwhile, or lapse when their date has passed.
 */
function apiConfirm_(data) {
  var raw = data && data.t;
  var row = tokenRow_(raw);
  if (!row || row.kind !== 'confirm') return { ok: false, error: TEXT.linkInvalid };
  if (row.expired) return { ok: false, error: TEXT.linkExpired };
  var done = withLock_(function () {
    var f = signupById_(row.subject);
    if (!f) return { error: TEXT.linkInvalid };
    var d = f.d;
    var email = normEmail(f.signup.Email);
    var volsT = serviceTab_(TAB.volunteers);
    var vrow = volunteersByEmail_(volsT.rows())[email];
    if (vrow && vrow['Email confirmed at']) return { already: true };
    var now = nowLocal_();
    var today = now.slice(0, 10);
    if (vrow) volsT.update(vrow, { 'Email confirmed at': now });
    else vrow = volsT.append({ Email: email, Name: f.signup.Name, Status: VOLUNTEER_STATUS.pending, 'First post': f.signup['Post id'], 'Email confirmed at': now });
    var state = volunteerState(email, volunteersByEmail_([vrow]), leaderEmails_());
    var slotsById = indexBy_(d.slots, 'Slot id');
    var postsById = indexBy_(d.posts, 'Post id');
    var signupsT = serviceTab_(TAB.signups);
    var slotsT = serviceTab_(TAB.slots);
    var moved = [];
    var toConfirm = [];
    var lapsedOwn = false;
    d.signups.forEach(function (su) {
      if (normEmail(su.Email) !== email || su.Status !== SIGNUP_STATUS.waitingEmail) return;
      var sl = slotsById[su['Slot id']];
      var p = postsById[su['Post id']];
      var over = !sl || !p || sl.Date < today || p.Status === POST_STATUS.cancelled || p.Status === POST_STATUS.past;
      if (over || state === 'blocked') {
        signupsT.update(su, { Status: SIGNUP_STATUS.lapsed });
        if (sl) refreshFilled_(slotsT, sl, d.signups);
        if (su['Sign-up id'] === f.signup['Sign-up id']) lapsedOwn = true;
      } else if (state === 'approved' || state === 'leader') {
        toConfirm.push(su);
      } else {
        signupsT.update(su, { Status: SIGNUP_STATUS.waitingApproval });
        refreshFilled_(slotsT, sl, d.signups);
        moved.push({ post: p, slot: sl });
      }
    });
    var confirmed = confirmSignupsLocked_(toConfirm, d);
    var firstPost = postsById[vrow['First post']] || f.post;
    var msgs = approverMsgs_(firstPost, vrow.Name || f.signup.Name, moved)
      .concat(confirmationMsgs_(confirmed, d))
      .concat(
        filledMsgsLocked_(
          confirmed.map(function (c) {
            return c.post['Post id'];
          }),
          d
        )
      );
    return { msgs: msgs, lapsedOwn: lapsedOwn };
  });
  if (done.error) return { ok: false, error: done.error };
  if (done.already) return { ok: true, message: TEXT.alreadyConfirmed };
  clearServeCache_();
  sendAll_('confirm', done.msgs);
  return { ok: true, message: done.lapsedOwn ? TEXT.confirmedPassed : TEXT.addressConfirmed };
}

/** The cancel notice to the post's leaders and its category's coordinators (urgent wording after the cutoff, unless still full). */
function cancelNoticeMsgs_(f, late, stillFull) {
  var t = tplCancelNotice_(settings_(), f.post, f.slot, f.signup, late, stillFull);
  return uniq_(noticeRecipients(f.post, leaders_()).concat(categoryCoordinators_(f.post.Category))).map(function (to) {
    return mailMsg_(to, t, 'high', true);
  });
}

function cutoffOf_(post) {
  return post['Cancel cutoff hours'] === '' ? settings_().default_cancel_cutoff_hours : post['Cancel cutoff hours'];
}

/**
 * Call inside the lock: cancels an active sign-up and its links. A waiting sign-up never counted,
 * so leaders hear nothing; a Confirmed one gives the cancel notice. {error} | {already} | {msgs}.
 */
function cancelSignupLocked_(f) {
  var waiting = isWaitingSignup_(f.signup.Status);
  if (f.signup.Status !== SIGNUP_STATUS.confirmed && !waiting) return { already: true };
  var now = nowLocal_();
  serviceTab_(TAB.signups).update(f.signup, { Status: SIGNUP_STATUS.cancelled, 'Cancelled at': now });
  var filled = refreshFilled_(serviceTab_(TAB.slots), f.slot, f.signups);
  revokeSignupTokens_(f.signup['Sign-up id']);
  if (waiting) return { msgs: [] };
  return {
    msgs: cancelNoticeMsgs_(f, cancelIsLate(f.slot, cutoffOf_(f.post), now), filled >= (Number(f.slot.Needed) || 0)).concat(familyNoticeMsgs_([f], true)),
  };
}

function cancelAnswer_(done) {
  if (done.error) return { ok: false, error: done.error };
  if (done.already) return { ok: true, message: TEXT.alreadyCancelled };
  clearServeCache_();
  sendAll_('cancel', done.msgs);
  return { ok: true, message: TEXT.cancelled };
}

/** Cancel link (confirmation email, reminder). */
function apiCancel_(data) {
  var row = tokenRow_(data && data.t);
  if (!row || row.kind !== 'cancel') return { ok: false, error: TEXT.linkInvalid };
  if (row.expired) return { ok: false, error: TEXT.linkExpired };
  return cancelAnswer_(
    withLock_(function () {
      var f = signupById_(row.subject);
      return f ? cancelSignupLocked_(f) : { error: TEXT.linkInvalid };
    })
  );
}

/** The My sign-ups link (t) and one of its own sign-ups (signupId), or an error answer. */
function mySignupLocked_(data) {
  var row = tokenRow_(data && data.t);
  if (!row || row.kind !== 'me') return { error: TEXT.linkInvalid };
  if (row.expired) return { error: TEXT.linkExpired };
  var f = signupById_(data.signupId);
  if (!f || normEmail(f.signup.Email) !== normEmail(row.subject)) return { error: TEXT.notFound };
  return { f: f };
}

/** Cancel from My sign-ups: the "me" link plus the sign-up id, which must be that address's. */
function apiCancelMine_(data) {
  return cancelAnswer_(
    withLock_(function () {
      var x = mySignupLocked_(data);
      return x.error ? x : cancelSignupLocked_(x.f);
    })
  );
}

/** My sign-ups: "Send the confirm email again" for a sign-up still waiting for its email click. */
function apiResendConfirm_(data) {
  var done = withLock_(function () {
    var x = mySignupLocked_(data);
    if (x.error) return x;
    var f = x.f;
    var now = nowLocal_();
    var passed = f.slot.Start ? slotStart(f.slot) < now : f.slot.Date < now.slice(0, 10);
    if (f.signup.Status !== SIGNUP_STATUS.waitingEmail || passed) return { error: TEXT.notWaitingEmail };
    var msgs = confirmEmailLocked_(f.signup, f.post, f.slot, dayCounters_(), settings_(), now);
    return msgs.length ? { msgs: msgs } : { error: TEXT.resendLimit };
  });
  if (done.error) return { ok: false, error: done.error };
  sendAll_('resend confirm', done.msgs);
  return { ok: true, message: TEXT.resent };
}

/**
 * Withdraw link (over-limit email): the offer is withdrawn and, since the role still has its
 * number, nobody is told. If cancellations since then left it short, the leaders are told as
 * for a cancellation. Refused once the role has started.
 */
function apiWithdraw_(data) {
  var row = tokenRow_(data && data.t);
  if (!row || row.kind !== 'withdraw') return { ok: false, error: TEXT.linkInvalid };
  if (row.expired) return { ok: false, error: TEXT.linkExpired };
  var done = withLock_(function () {
    var f = signupById_(row.subject);
    if (!f) return { error: TEXT.linkInvalid };
    if (f.signup.Status !== SIGNUP_STATUS.confirmed) return { error: TEXT.notActive };
    var now = nowLocal_();
    if (now >= slotStart(f.slot)) return { error: TEXT.alreadyHappened };
    serviceTab_(TAB.signups).update(f.signup, { Status: SIGNUP_STATUS.withdrawn, 'Cancelled at': now });
    var filled = refreshFilled_(serviceTab_(TAB.slots), f.slot, f.signups);
    revokeSignupTokens_(f.signup['Sign-up id']);
    var stillFull = filled >= (Number(f.slot.Needed) || 0);
    // The family still hears that this person isn't coming (2.6), even when the role stays full.
    var family = familyNoticeMsgs_([f], true);
    return { msgs: (stillFull ? [] : cancelNoticeMsgs_(f, cancelIsLate(f.slot, cutoffOf_(f.post), now), false)).concat(family) };
  });
  if (done.error) return { ok: false, error: done.error };
  clearServeCache_();
  sendAll_('withdraw', done.msgs);
  return { ok: true, message: TEXT.withdrawn };
}

function apiRequestLeaderLink_(data) {
  return requestLeaderLink_(data && data.email);
}

// ---------- My sign-ups ----------

var NAME_TITLES = ['brother', 'sister', 'elder', 'bishop', 'president'];

/**
 * A first name to show other volunteers: a child's first name, else the first word of Name that
 * isn't a title (Brother, Sister, Elder, Bishop, President); "Sister Jones" → "Jones".
 */
function firstName_(su) {
  var child = String(su['Child first name'] || '').trim();
  if (child) return child;
  var words = String(su.Name || '').trim().split(/\s+/).filter(String);
  for (var i = 0; i < words.length; i++) {
    if (NAME_TITLES.indexOf(words[i].toLowerCase()) < 0) return words[i];
  }
  return words[0] || '';
}

/**
 * My sign-ups (a "me" link). Read-only. Only this address's sign-ups: upcoming (waiting or
 * confirmed, today or later; each cancelled with the me link and its id) and past (confirmed, date
 * gone). For an approved volunteer or a leader: the other volunteers' first names on the same post
 * (confirmed only, no emails), the private details while the post is on, and other ways to serve
 * (fill levels only).
 */
function apiMe_(data) {
  var row = tokenRow_(data && data.t);
  if (!row || row.kind !== 'me') return { ok: false, error: TEXT.linkInvalid };
  if (row.expired) return { ok: false, error: TEXT.linkExpired };
  var s = settings_();
  var email = normEmail(row.subject);
  var d = volunteerData_();
  var today = todayLocal_();
  var vols = volunteersByEmail_(serviceTab_(TAB.volunteers).rows());
  var state = volunteerState(email, vols, leaderEmails_());
  var trusted = state === 'approved' || state === 'leader';
  var postsById = indexBy_(d.posts, 'Post id');
  var slotsById = indexBy_(d.slots, 'Slot id');
  var byPost = groupBy_(d.signups, 'Post id');
  var mine = d.signups.filter(function (su) {
    return normEmail(su.Email) === email && slotsById[su['Slot id']] && postsById[su['Post id']];
  });
  var upcoming = [];
  var past = [];
  mine.forEach(function (su) {
    var sl = slotsById[su['Slot id']];
    var p = postsById[su['Post id']];
    var over = sl.Date < today || p.Status === POST_STATUS.past || p.Status === POST_STATUS.cancelled;
    var active = isActiveSignup_(su.Status);
    if (!over && !active) return;
    if (over && su.Status !== SIGNUP_STATUS.confirmed) return;
    var item = {
      title: p.Title,
      publicUrl: pageUrl_(s, 'post', { p: p['Public id'] }),
      date: sl.Date,
      start: sl.Start || '',
      end: sl.End || '',
      role: sl.Role,
      childName: su['Child first name'] || '',
      bringing: su.Bringing || '',
      status: su.Status,
      others: [],
    };
    if (trusted) {
      item.others = uniq_(
        (byPost[p['Post id']] || [])
          .filter(function (o) {
            return o.Status === SIGNUP_STATUS.confirmed && normEmail(o.Email) !== email;
          })
          .map(firstName_)
          .filter(String)
      );
      if (!over && su.Status === SIGNUP_STATUS.confirmed && p['Private details']) item.privateDetails = p['Private details'];
    }
    if (over) {
      past.push(item);
    } else {
      item.signupId = su['Sign-up id'];
      item.canResend = su.Status === SIGNUP_STATUS.waitingEmail;
      upcoming.push(item);
    }
  });
  var order = function (a, b) {
    return cmpLocal(a.date + ' ' + (a.start || '00:00'), b.date + ' ' + (b.start || '00:00')) || cmpLocal(a.title, b.title);
  };
  var minePosts = {};
  mine.forEach(function (su) {
    minePosts[su['Post id']] = true;
  });
  var otherWays = trusted ? otherWays_(s, d, Object.keys(minePosts)) : [];
  var vrow = vols[email];
  return { ok: true, name: vrow ? vrow.Name : '', upcoming: upcoming.sort(order), past: past.sort(order), otherWays: otherWays };
}

/** "Email me my link": the same answer always; sends only to an address with a sign-up, 3 a day. */
function apiRequestMeLink_(data) {
  var answer = { ok: true, message: TEXT.meLinkMessage };
  var raw = String((data && data.email) == null ? '' : data.email).trim();
  if (!isEmail(raw)) return answer;
  var email = normEmail(raw);
  var msgs = withLock_(function () {
    var d = volunteerData_();
    var has = d.signups.some(function (su) {
      return normEmail(su.Email) === email;
    });
    if (!has) return [];
    var tag = addrTag_('me:' + email);
    var today = todayLocal_();
    var count = logLines_()
      .filter(function (r) {
        return r.What === 'me link requested' && String(r.Detail) === tag && String(r.At).slice(0, 10) === today;
      }).length;
    if (count >= LIMITS.meLinksPerAddressPerDay) return [];
    log_('me link requested', tag);
    var s = settings_();
    var t = issueMeToken_(email, d.signups, indexBy_(d.slots, 'Slot id'));
    return [mailMsg_(email, tplMeLink_(s, pageUrl_(s, 'me', { t: t })))];
  });
  sendAll_('me link', msgs);
  return answer;
}

// ===== 09-api-leader.js =====

/**
 * Leader API: what leader.html calls with a leader link (k). Every handler starts by checking
 * the link against the Leaders tab; what the leader may see and change comes from
 * leaderAccess() (role boxes plus the categories they coordinate). Emails of volunteers go only
 * to leaders who may edit the post, and to approvers on Waiting for approval.
 */

/** A dead leader link. With Google sign-in set up (2.8) it also carries signinUrl and chooserUrl. */
function relink_() {
  var out = { ok: false, error: TEXT.leaderRelink, relink: true };
  var links = {};
  try {
    links = signinLinks_(settings_());
  } catch (e) {
    links = {};
  }
  Object.keys(links).forEach(function (k) {
    out[k] = links[k];
  });
  return out;
}

/** {leader, email, access, s, categories} or null when the link is not valid now. */
function leaderCtx_(data) {
  var leader = leaderFromLink_(data && data.k);
  if (!leader) return null;
  var s = settings_();
  var categories = categories_();
  return { leader: leader, email: normEmail(leader.Email), access: leaderAccess(leader, s.organizations, categories, s.default_approvers), s: s, categories: categories };
}

function opportunityCategories_() {
  return categories_()
    .filter(function (c) {
      return c.Kind === CATEGORY_KIND.opportunity && !isTicked(c.Archived) && c.Id;
    })
    .map(function (c) {
      return { id: String(c.Id), name: c.Name, icon: c.Icon, audiences: audiencesOf_(c['Default audiences']) };
    });
}

/** Categories this leader may create in (leaderAccess catOrgs). */
function creatableCategories_(access) {
  return opportunityCategories_().filter(function (c) {
    return access.catOrgs && access.catOrgs[c.id];
  });
}

function apiWhoami_(data, readyLc) {
  var lc = readyLc || leaderCtx_(data);
  if (!lc) return relink_();
  var a = lc.access;
  return {
    ok: true,
    leader: { name: lc.leader.Name, calling: lc.leader.Calling, organization: lc.leader.Organization },
    access: {
      isBishopric: a.isBishopric,
      isCouncil: a.seeAllNames,
      canApprove: a.isBishopric || a.editOrgs.length > 0 || a.isApprover,
      createOrgs: a.createOrgs,
      baseCreateOrgs: a.baseCreateOrgs,
      editOrgs: a.editOrgs,
      catOrgs: a.catOrgs,
      coordinates: a.categories,
      isApprover: !!a.isApprover,
      canManagePreapprove: !!a.isApprover,
    },
    organizations: lc.s.organizations,
    categories: creatableCategories_(a),
    defaults: { cutoffHours: lc.s.default_cancel_cutoff_hours },
  };
}

/**
 * The leader page's first call (2.10, decision 34): whoami's answer, listPosts' posts and how many
 * wait for this leader's approval (the waiting answer's count), from one leader check. who: a
 * fingerprint of the leader (leaderWho_: a salted hash of the email) the page keeps beside
 * its device list, so another leader on the same device never sees it. data: {k, past?}.
 */
function apiBoot_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var out = apiWhoami_(data, lc);
  out.posts = apiListPosts_(data, lc).posts;
  out.waiting = apiWaiting_(data, lc).volunteers.length;
  out.who = leaderWho_(lc.email);
  return out;
}

/**
 * Salted with the System Sheet id (as addrTag_ is: a server-side value the page never gets), so
 * nobody holding the device can check a guessed address against it (review round 1).
 */
function leaderWho_(email) {
  return sha256Hex_(String(prop_('SYSTEM_ID') || '') + '|gp-who|' + normEmail(email)).slice(0, 16);
}

function slotOut_(sl, counts) {
  var c = (counts && counts[sl['Slot id']]) || { filled: 0, waiting: 0 };
  return {
    slotId: sl['Slot id'],
    date: sl.Date,
    start: sl.Start,
    end: sl.End,
    role: sl.Role,
    needed: Number(sl.Needed) || 0,
    filled: c.filled || 0,
    waiting: c.waiting || 0,
    roleNote: sl['Role note'] || '',
    bringingPrompt: sl['Bringing prompt'] || '',
  };
}

/** 'Ana (signed up by Sister Example)' for a child, else the name. */
function signupLabel_(su) {
  var child = String(su['Child first name'] || '').trim();
  return child ? child + ' (signed up by ' + su.Name + ')' : String(su.Name);
}

/** Posts the leader may see: current ones, or with {past: true} the Past and Cancelled ones. */
function apiListPosts_(data, readyLc) {
  var lc = readyLc || leaderCtx_(data);
  if (!lc) return relink_();
  var d = volunteerData_();
  var counts = countsBySlot(d.signups);
  var slotsByPost = groupBy_(d.slots, 'Post id');
  var signupsByPost = groupBy_(d.signups, 'Post id');
  var postsById = indexBy_(d.posts, 'Post id');
  var volunteers = volunteersByEmail_(serviceTab_(TAB.volunteers).rows());
  var leaderList = leaderEmails_();
  // May this leader approve or decline the person behind a waiting sign-up (decision 22)? The
  // same rule as the Waiting for approval tab: canApprove, on the volunteer's first post.
  var canDecide = function (su) {
    if (su.Status !== SIGNUP_STATUS.waitingApproval) return false;
    var v = volunteers[normEmail(su.Email)];
    if (!v || v.Status !== VOLUNTEER_STATUS.pending || !v['Email confirmed at']) return false;
    return canApprove(lc.access, lc.email, v, postsById[v['First post']] || null);
  };
  var wantPast = !!(data && data.past);
  var catsById = indexBy_(lc.categories, 'Id');
  var posts = d.posts
    .filter(function (p) {
      var over = p.Status === POST_STATUS.past || p.Status === POST_STATUS.cancelled;
      if (over !== wantPast) return false;
      return canSeePost(lc.access, p) || canEditPost(lc.access, lc.email, p);
    })
    .map(function (p) {
      var canEdit = canEditPost(lc.access, lc.email, p);
      var slots = (slotsByPost[p['Post id']] || []).slice().sort(slotOrder_);
      return withPostExtras_({
        postId: p['Post id'],
        publicId: p['Public id'],
        publicUrl: pageUrl_(lc.s, 'post', { p: p['Public id'] }),
        title: p.Title,
        organization: p.Organization,
        category: p.Category,
        audiences: audiencesOf_(p.Audiences),
        status: p.Status,
        hasPrivateDetails: !!p['Private details'],
        fromRequest: isFromRequest_(p),
        canEdit: canEdit,
        firstDate: slots.length ? slots[0].Date : '',
        slots: slots.map(function (sl) {
          return slotOut_(sl, counts);
        }),
        signups: (signupsByPost[p['Post id']] || [])
          .filter(function (su) {
            return isActiveSignup_(su.Status);
          })
          .map(function (su) {
            var o = {
              signupId: su['Sign-up id'],
              slotId: su['Slot id'],
              name: su.Name,
              childName: su['Child first name'] || '',
              label: signupLabel_(su),
              bringing: su.Bringing || '',
              status: su.Status,
              // The volunteer's status word (decision 24), beside the sign-up's own status.
              volunteerStatus: volunteerStatusOf(su.Email, volunteers[normEmail(su.Email)] || null, leaderList),
              overLimit: isTicked(su['Over limit']),
              canDecide: canDecide(su),
            };
            // Addresses only to leaders who may edit the post (as before); deciding from the post
            // names the sign-up id instead.
            if (canEdit) o.email = su.Email;
            return o;
          }),
      }, p, canEdit, catsById);
    })
    .sort(function (a, b) {
      return cmpLocal(a.firstDate, b.firstDate) || cmpLocal(a.title, b.title);
    });
  return { ok: true, posts: posts };
}

/** A draft the script made from a request (decision 19): Created by "request <id>". */
function isFromRequest_(p) {
  return /^request /.test(String(p['Created by'] == null ? '' : p['Created by']));
}

/**
 * 2.6 (decision 28; contract 2-6): showOnServe, picture, meal (absent when the post has none),
 * isMeal and progress on every post a leader sees; familyEmails only for those who may edit it.
 */
function withPostExtras_(o, p, canEdit, catsById) {
  o.showOnServe = isShownOnServe_(p);
  o.picture = categoryPicture_(catsById[p.Category]);
  var meal = mealOf_(p);
  if (meal) o.meal = meal;
  o.isMeal = isMealPost_(p);
  o.progress = progressOf_(p);
  if (canEdit) o.familyEmails = familyEmailsOf_(p);
  return o;
}

function postForEdit_(p, slots, counts, catsById) {
  return withPostExtras_({
    postId: p['Post id'],
    publicId: p['Public id'],
    organization: p.Organization,
    category: p.Category,
    title: p.Title,
    audiences: audiencesOf_(p.Audiences),
    publicNote: p['Public note'],
    privateDetails: p['Private details'],
    cutoffHours: p['Cancel cutoff hours'],
    status: p.Status,
    fromRequest: isFromRequest_(p),
    slots: slots
      .slice()
      .sort(slotOrder_)
      .map(function (sl) {
        return slotOut_(sl, counts);
      }),
  }, p, true, catsById || {});
}

function apiGetPost_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var d = volunteerData_();
  var p = indexBy_(d.posts, 'Post id')[String(data.postId)];
  if (!p || !canEditPost(lc.access, lc.email, p)) return { ok: false, error: TEXT.notAllowed };
  var slots = d.slots.filter(function (sl) {
    return sl['Post id'] === p['Post id'];
  });
  return { ok: true, post: postForEdit_(p, slots, countsBySlot(d.signups), indexBy_(lc.categories, 'Id')) };
}

/**
 * data: {k, mode: 'draft'|'publish'|'close', post}. Writes Posts and Slots. (Through doPost the
 * envelope's own 'action' is 'savePost', so the choice travels as 'mode'; a direct call may pass
 * it as 'action'.) Slots are matched
 * by slotId; a removed slot with people signed up is refused, as is "needed" below the number
 * already signed up.
 */
function apiSavePost_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var action = data.mode || data.action;
  if (action !== 'draft' && action !== 'publish' && action !== 'close') return { ok: false, error: TEXT.badRequest };
  var input = data.post || {};
  var result = withLock_(function () {
    var d = volunteerData_();
    var postsT = serviceTab_(TAB.posts);
    var slotsT = serviceTab_(TAB.slots);
    var existing = input.postId ? indexBy_(d.posts, 'Post id')[String(input.postId)] : null;
    if (input.postId && !existing) return { ok: false, error: TEXT.postNotFound };
    if (existing && !canEditPost(lc.access, lc.email, existing)) return { ok: false, error: TEXT.notAllowed };
    if (existing && existing.Status === POST_STATUS.cancelled) return { ok: false, error: TEXT.postCancelled };
    var now = nowLocal_();
    var who = { 'Last changed by': lc.leader.Name, 'Last changed at': now };

    if (action === 'close') {
      if (!existing) return { ok: false, error: TEXT.postNotFound };
      postsT.update(existing, merge_({ Status: POST_STATUS.closed }, who));
      return { ok: true, postId: existing['Post id'], publicId: existing['Public id'] };
    }

    var oldSlots = existing
      ? d.slots.filter(function (sl) {
          return sl['Post id'] === existing['Post id'];
        })
      : [];
    var oldById = indexBy_(oldSlots, 'Slot id');
    var keepDates = {};
    oldSlots.forEach(function (sl) {
      keepDates[sl['Slot id']] = sl.Date;
    });
    // Organizations follow the category's rule (leaderAccess); an edit that keeps the category
    // may keep the post's organization.
    var cat = String(input.category == null ? '' : input.category).trim();
    var sameCat = !!existing && cat === String(existing.Category || '');
    var allowed = allowedOrgsFor_(lc.access, cat);
    if (sameCat) allowed = uniq_(allowed.concat([existing.Organization]));
    var catIds = opportunityCategories_().map(function (c) {
      return c.id;
    });
    if (existing && existing.Category && catIds.indexOf(existing.Category) < 0) catIds.push(existing.Category);
    var v = validatePost(input, {
      allowedOrgs: allowed,
      categoryIds: catIds,
      todayLocal: now.slice(0, 10),
      publish: action === 'publish',
      // A new post needs a category, and so does a post that has one (it can't be blanked);
      // only an old post saved without one may stay that way.
      requireCategory: !existing || !!String(existing.Category || '').trim(),
      keepDates: keepDates,
    });
    var errors = v.ok ? {} : v.errors;
    if (cat && !sameCat && !allowedOrgsFor_(lc.access, cat).length) errors.category = TEXT.categoryNotAllowed;
    // 2.6: meal fields, family emails and Show on Serve (only what the call sends; an edit that
    // leaves them out keeps them).
    var extra = postExtrasFrom_(input, data, !existing);
    Object.keys(extra.errors).forEach(function (k) {
      errors[k] = extra.errors[k];
    });
    if (Object.keys(errors).length) return { ok: false, error: 'Please fix the marked fields.', fields: errors };

    var counts = countsBySlot(d.signups);
    var fields = {};
    var kept = {};
    var moved = false;
    v.slots.forEach(function (sl, i) {
      if (!sl.slotId) return;
      if (!oldById[sl.slotId]) {
        fields['slots[' + i + '].date'] = 'This date was removed by someone else. Reload the page.';
        return;
      }
      kept[sl.slotId] = true;
      var f = filledOf_(counts, sl.slotId);
      if (sl.needed < f) fields['slots[' + i + '].needed'] = f + ' people are signed up; needed cannot be less.';
      // Moving a booked date or start time (confirmed or waiting) would leave people at the old time.
      var old = oldById[sl.slotId];
      if (bookedOf_(counts, sl.slotId) > 0 && (sl.date !== old.Date || sl.start !== String(old.Start || ''))) {
        fields['slots[' + i + '].date'] = TEXT.removeSignupsFirst;
        moved = true;
      }
    });
    if (Object.keys(fields).length) {
      return { ok: false, error: moved ? TEXT.removeSignupsFirst : 'Please fix the marked fields.', fields: fields };
    }
    var removed = oldSlots.filter(function (sl) {
      return !kept[sl['Slot id']];
    });
    var blocked = removed.some(function (sl) {
      return bookedOf_(counts, sl['Slot id']) > 0;
    });
    if (blocked) return { ok: false, error: TEXT.removeSignupsFirst, fields: { slots: TEXT.removeSignupsFirst } };

    var p = v.post;
    var row = {
      Organization: p.organization,
      Category: p.category,
      Title: p.title,
      Audiences: p.audiences.join(', '),
      'Public note': p.publicNote,
      'Private details': p.privateDetails,
      'Cancel cutoff hours': p.cutoffHours === '' ? lc.s.default_cancel_cutoff_hours : p.cutoffHours,
      Status: action === 'publish' ? POST_STATUS.open : POST_STATUS.draft,
    };
    Object.keys(extra.cols).forEach(function (k) {
      row[k] = extra.cols[k];
    });
    if ('Show on Serve' in extra.cols) {
      var prog = withShownProgress_(existing || {}, extra.cols['Show on Serve'] === 'Yes', lc.leader.Name, now);
      if (prog !== null) row.Progress = prog;
    }
    var postId;
    var publicId;
    if (existing) {
      postId = existing['Post id'];
      publicId = existing['Public id'];
      postsT.update(existing, merge_(row, who));
    } else {
      postId = newId_('p');
      publicId = newId_('');
      postsT.append(merge_(merge_(row, who), { 'Post id': postId, 'Public id': publicId, 'Created by': lc.email, 'Created at': now }));
    }
    var adds = [];
    v.slots.forEach(function (sl) {
      var cols = {
        Date: sl.date,
        Start: sl.start,
        End: sl.end,
        Role: sl.role,
        Needed: sl.needed,
        'Role note': sl.roleNote,
        'Bringing prompt': sl.bringingPrompt,
      };
      if (sl.slotId) {
        var old = oldById[sl.slotId];
        var changes = {};
        Object.keys(cols).forEach(function (c) {
          if (String(old[c]) !== String(cols[c])) changes[c] = cols[c];
        });
        if (Object.keys(changes).length) slotsT.update(old, changes);
      } else {
        adds.push(merge_(cols, { 'Slot id': newId_('t'), 'Post id': postId, Filled: 0, Waiting: 0 }));
      }
    });
    slotsT.removeMany(removed);
    slotsT.appendMany(adds);
    return { ok: true, postId: postId, publicId: publicId };
  });
  if (!result.ok) return result;
  clearServeCache_();
  result.publicUrl = pageUrl_(lc.s, 'post', { p: result.publicId });
  return result;
}

/**
 * The 2.6 fields a savePost call sends, checked: {cols: {Posts column: value}, errors}. Read from
 * the post object, or from the call itself (either works). A new post with no showOnServe is
 * shown; an edit without a field keeps the stored value.
 */
function postExtrasFrom_(input, data, isNew) {
  var cols = {};
  var errors = {};
  var pick = function (k) {
    if (input && Object.prototype.hasOwnProperty.call(input, k)) return { has: true, v: input[k] };
    if (data && Object.prototype.hasOwnProperty.call(data, k)) return { has: true, v: data[k] };
    return { has: false };
  };
  var show = pick('showOnServe');
  if (show.has) cols['Show on Serve'] = show.v === false || String(show.v).toLowerCase() === 'false' || String(show.v).toLowerCase() === 'no' ? 'No' : 'Yes';
  else if (isNew) cols['Show on Serve'] = 'Yes';
  var fam = pick('familyEmails');
  if (fam.has) {
    var list = (Array.isArray(fam.v) ? fam.v : splitList(fam.v)).map(function (e) {
      return String(e == null ? '' : e).trim();
    }).filter(String);
    var bad = list.filter(function (e) {
      return !isEmail(e);
    });
    if (bad.length) errors.familyEmails = 'Use email addresses, separated by commas.';
    else if (uniq_(list.map(normEmail)).length > FAMILY_EMAILS_MAX) errors.familyEmails = 'Use at most ' + FAMILY_EMAILS_MAX + ' addresses.';
    else cols['Family emails'] = uniq_(list.map(normEmail)).join(', ');
  }
  var meal = pick('meal');
  if (meal.has && meal.v && typeof meal.v === 'object') {
    MEAL_FIELDS.forEach(function (f) {
      if (!Object.prototype.hasOwnProperty.call(meal.v, f[0])) return;
      var val = String(meal.v[f[0]] == null ? '' : meal.v[f[0]]).trim();
      if (f[0] === 'dropoff') {
        if (val && DROPOFF_KINDS.indexOf(val) < 0) {
          errors['meal.dropoff'] = 'Pick Regular or Quiet.';
          return;
        }
      } else if (val.length > f[2]) {
        errors['meal.' + f[0]] = 'Keep it under ' + f[2] + ' characters.';
        return;
      }
      cols[f[1]] = val;
    });
  } else if (meal.has && meal.v !== null && meal.v !== undefined && meal.v !== '') {
    errors.meal = TEXT.badRequest;
  }
  return { cols: cols, errors: errors };
}

/**
 * The Progress JSON after Show on Serve is set to `shown` (spec 5: Shown on portal ticks itself
 * when the switch is turned on, and unticks when it is turned off). null when nothing changes.
 */
function withShownProgress_(post, shown, who, now) {
  var m = progressMap_(post);
  var has = !!(m[PROGRESS_AUTO_KEY] && typeof m[PROGRESS_AUTO_KEY] === 'object');
  if (shown === has) return null;
  if (shown) m[PROGRESS_AUTO_KEY] = { by: who, at: now };
  else delete m[PROGRESS_AUTO_KEY];
  return Object.keys(m).length ? JSON.stringify(m) : '';
}

/** data: {k, postId, key, done}. Ticks or unticks a checklist step (editors), recording who and when. */
function apiSetProgress_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var key = String((data && data.key) == null ? '' : data.key);
  var known = PROGRESS_STEPS.some(function (st) {
    return st.key === key;
  });
  if (!known) return { ok: false, error: TEXT.progressUnknown };
  if (key === PROGRESS_AUTO_KEY) return { ok: false, error: TEXT.progressAuto };
  return withLock_(function () {
    var postsT = serviceTab_(TAB.posts);
    var p = postsT.find('Post id', String(data.postId));
    if (!p) return { ok: false, error: TEXT.postNotFound };
    if (!canEditPost(lc.access, lc.email, p)) return { ok: false, error: TEXT.notAllowed };
    var m = progressMap_(p);
    var done = data.done === true || String(data.done).toLowerCase() === 'true';
    if (done) m[key] = { by: lc.leader.Name, at: nowLocal_() };
    else delete m[key];
    postsT.update(p, { Progress: Object.keys(m).length ? JSON.stringify(m) : '' });
    return { ok: true, progress: progressOf_(p) };
  });
}

/**
 * Leader action shareText {k, postId}: {ok, discord, email} for a leader who may edit the post
 * (canEditPost), Draft and hidden posts included. Read-only.
 */
function apiShareText_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var post = serviceTab_(TAB.posts).find('Post id', String(data && data.postId));
  if (!post || !canEditPost(lc.access, lc.email, post)) return { ok: false, error: TEXT.notAllowed };
  var slots = serviceTab_(TAB.slots)
    .rows()
    .filter(function (sl) {
      return sl['Post id'] === post['Post id'];
    });
  var t = shareText_(lc.s, post, slots, indexBy_(lc.categories, 'Id')[post.Category] || null);
  return { ok: true, discord: t.discord, email: t.email };
}

/** data: {k, postId, show}. Shows or hides the post on the Service Opportunities page (editors). */
function apiSetShowOnServe_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var show = !(data && (data.show === false || String(data.show).toLowerCase() === 'false'));
  var res = withLock_(function () {
    var postsT = serviceTab_(TAB.posts);
    var p = postsT.find('Post id', String(data && data.postId));
    if (!p) return { ok: false, error: TEXT.postNotFound };
    if (!canEditPost(lc.access, lc.email, p)) return { ok: false, error: TEXT.notAllowed };
    var now = nowLocal_();
    var changes = { 'Show on Serve': show ? 'Yes' : 'No' };
    var prog = withShownProgress_(p, show, lc.leader.Name, now);
    if (prog !== null) changes.Progress = prog;
    if (String(p['Show on Serve']) !== changes['Show on Serve'] || prog !== null) {
      changes['Last changed by'] = lc.leader.Name;
      changes['Last changed at'] = now;
      postsT.update(p, changes);
    }
    return { ok: true, showOnServe: isShownOnServe_(p), progress: progressOf_(p) };
  });
  if (res.ok) clearServeCache_();
  return res;
}

/** Sign-ups holding (Confirmed) or waiting for (Waiting-*) a place in the slot. */
function bookedOf_(counts, slotId) {
  var c = (counts && counts[slotId]) || {};
  return (c.filled || 0) + (c.waiting || 0);
}

function merge_(a, b) {
  var o = {};
  Object.keys(a).forEach(function (k) {
    o[k] = a[k];
  });
  Object.keys(b).forEach(function (k) {
    o[k] = b[k];
  });
  return o;
}

/** {signup, post, slot, signups} for a sign-up the leader may edit, or an error answer. */
function editableSignup_(lc, signupId) {
  var d = volunteerData_();
  var su = indexBy_(d.signups, 'Sign-up id')[String(signupId)];
  if (!su) return { error: 'That sign-up was not found.' };
  var post = indexBy_(d.posts, 'Post id')[su['Post id']];
  var slot = indexBy_(d.slots, 'Slot id')[su['Slot id']];
  if (!post || !slot || !canEditPost(lc.access, lc.email, post)) return { error: TEXT.notAllowed };
  return { signup: su, post: post, slot: slot, signups: d.signups };
}

function apiRemoveSignup_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var done = withLock_(function () {
    var f = editableSignup_(lc, data.signupId);
    if (f.error) return f;
    if (!isActiveSignup_(f.signup.Status)) return { already: true };
    var wasConfirmed = f.signup.Status === SIGNUP_STATUS.confirmed;
    serviceTab_(TAB.signups).update(f.signup, { Status: SIGNUP_STATUS.removed, 'Removed by': lc.leader.Name });
    refreshFilled_(serviceTab_(TAB.slots), f.slot, f.signups);
    revokeSignupTokens_(f.signup['Sign-up id']);
    f.msgs = [mailMsg_(normEmail(f.signup.Email), tplRemoved_(lc.s, f.post, f.slot))];
    // A sign-up that counted: the family hears it was called off (2.6).
    if (wasConfirmed) f.msgs = f.msgs.concat(familyNoticeMsgs_([f], true));
    return f;
  });
  if (done.error) return { ok: false, error: done.error };
  if (done.already) return { ok: true, message: 'Already removed.' };
  clearServeCache_();
  sendAll_('remove', done.msgs);
  return { ok: true, message: 'Removed. We emailed ' + done.signup.Name + '.' };
}

/**
 * Calls off a whole post (data.date blank) or one of its dates (data.date set). Every Confirmed
 * sign-up on it becomes Removed by the leader, loses its cancel link and gets one email per
 * address. A cancelled post gets status Cancelled (off serve, no reminders, can't be reopened);
 * a cancelled date's slots are deleted and the post stays as it was.
 */
function cancelPostOrDate_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var note = String(data.note == null ? '' : data.note).trim();
  if (note.length > 300) return { ok: false, error: 'Keep the note under 300 characters.', fields: { note: 'Keep the note under 300 characters.' } };
  var date = String(data.date == null ? '' : data.date).trim();
  if (date && !isDateStr(date)) return { ok: false, error: 'Pick a date.' };
  var done = withLock_(function () {
    var d = volunteerData_();
    var post = indexBy_(d.posts, 'Post id')[String(data.postId)];
    if (!post) return { error: TEXT.postNotFound };
    if (!canEditPost(lc.access, lc.email, post)) return { error: TEXT.notAllowed };
    if (post.Status === POST_STATUS.cancelled) return { error: TEXT.postCancelled };
    if (post.Status === POST_STATUS.past) return { error: 'This opportunity is already over.' };
    var postSlots = d.slots.filter(function (sl) {
      return sl['Post id'] === post['Post id'];
    });
    var slots = date
      ? postSlots.filter(function (sl) {
          return sl.Date === date;
        })
      : postSlots;
    if (date && !slots.length) return { error: 'That date is not on this opportunity.' };
    if (date && slots.length === postSlots.length) return { error: TEXT.onlyDate };
    var slotIds = slots.map(function (sl) {
      return sl['Slot id'];
    });
    var signupsT = serviceTab_(TAB.signups);
    var hit = d.signups.filter(function (su) {
      return su['Post id'] === post['Post id'] && su.Status === SIGNUP_STATUS.confirmed && slotIds.indexOf(su['Slot id']) >= 0;
    });
    // The slot rows may be deleted, so Removed by keeps who, and which date and role was called off.
    var allSlots = indexBy_(postSlots, 'Slot id');
    hit.forEach(function (su) {
      var sl = allSlots[su['Slot id']];
      var what = (date ? 'date' : 'opportunity') + ' cancelled: ' + (sl ? fmtDateShort_(sl.Date) + ', ' + sl.Role : 'unknown date');
      signupsT.update(su, { Status: SIGNUP_STATUS.removed, 'Removed by': lc.leader.Name + ' (' + what + ')' });
    });
    // Sign-ups still waiting (email or approval) on what is called off simply lapse; no email.
    d.signups.forEach(function (su) {
      if (su['Post id'] === post['Post id'] && isWaitingSignup_(su.Status) && slotIds.indexOf(su['Slot id']) >= 0) {
        signupsT.update(su, { Status: SIGNUP_STATUS.lapsed });
      }
    });
    var stamp = { 'Last changed by': lc.leader.Name, 'Last changed at': nowLocal_() };
    if (date) {
      serviceTab_(TAB.slots).removeMany(slots);
      serviceTab_(TAB.posts).update(post, stamp);
    } else {
      stamp.Status = POST_STATUS.cancelled;
      serviceTab_(TAB.posts).update(post, stamp);
    }
    hit.forEach(function (su) {
      revokeSignupTokens_(su['Sign-up id']);
    });
    return { post: post, slots: slots, hit: hit };
  });
  if (done.error) return { ok: false, error: done.error };
  clearServeCache_();
  var slotById = indexBy_(done.slots, 'Slot id');
  var byEmail = {};
  done.hit.forEach(function (su) {
    var e = normEmail(su.Email);
    (byEmail[e] = byEmail[e] || []).push(slotById[su['Slot id']]);
  });
  // High: it must not wait behind the reserve and arrive after the event.
  sendAll_(
    'cancel post',
    Object.keys(byEmail)
      .map(function (to) {
        return mailMsg_(to, tplPostCancelled_(lc.s, done.post, byEmail[to], note, !date), 'high');
      })
      // The family hears about each sign-up called off (2.6).
      .concat(
        familyNoticeMsgs_(
          done.hit.map(function (su) {
            return { signup: su, post: done.post, slot: slotById[su['Slot id']] };
          }),
          true
        )
      )
  );
  var n = Object.keys(byEmail).length;
  return { ok: true, message: (date ? 'Date cancelled.' : 'Opportunity cancelled.') + (n ? ' We emailed ' + n + ' ' + (n === 1 ? 'person' : 'people') + '.' : '') };
}

/** data: {k, postId, note?}. */
function apiCancelPost_(data) {
  var d = {};
  Object.keys(data || {}).forEach(function (k) {
    d[k] = data[k];
  });
  d.date = '';
  return cancelPostOrDate_(d);
}

/** data: {k, postId, date, note?}. */
function apiCancelDate_(data) {
  if (!data || !data.date) return { ok: false, error: 'Pick a date.' };
  return cancelPostOrDate_(data);
}

function apiSignOutEverywhere_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  revokeTokens_('leader', lc.email);
  sendLeaderLink_(lc.leader);
  return { ok: true, message: TEXT.signOutDone };
}

/**
 * A device's own leader link (2.8.2, option b1): the leader page calls this with a working emailed
 * link before it remembers it, so each device keeps a token of its own and Sign out on this device
 * (or a new sign-in) on one never signs out another. The emailed link stays live, so another
 * device can open the same email, until its 90 days pass or it is the oldest when a 6th comes (the
 * 5-cap). The new token inherits the presented one's expiry, so a device link lasts no longer than
 * its email and chained calls never extend access. Under the lock, at most
 * LIMITS.deviceLinksPerLeaderPerDay a day per leader (counted by a salted tag, never the email or
 * a token); over that the page keeps the emailed link.
 */
function apiDeviceLink_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var out = withLock_(function () {
    // Read again under the lock: the link may have ended since leaderCtx_.
    var t = readToken_(data.k, 'leader');
    if (!t) return { relink: true };
    var dc = dayCounters_();
    var key = 'DL:' + addrTag_(lc.email);
    if (dc.get(key) >= LIMITS.deviceLinksPerLeaderPerDay) return { cap: true };
    dc.bump(key);
    return { k: issueToken_('leader', lc.email, t.expires) };
  });
  if (out.relink) return relink_();
  if (out.cap) return { ok: false, error: TEXT.deviceLinkCap };
  return { ok: true, k: out.k };
}

/**
 * Sign out on this device (2.8.2): the leader page forgets its remembered link and this ends that
 * one link, so the device's slot is free. The leader's other devices stay signed in.
 */
function apiSignOutDevice_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  revokeLeaderToken_(data.k);
  return { ok: true, message: TEXT.signOutDeviceDone };
}

// ---------- approvals ----------

/** The Volunteers row and first post for an address, with the data read once. */
function volunteerCtx_(email) {
  var d = volunteerData_();
  var volsT = serviceTab_(TAB.volunteers);
  var v = volunteersByEmail_(volsT.rows())[normEmail(email)] || null;
  var postsById = indexBy_(d.posts, 'Post id');
  return { d: d, volsT: volsT, v: v, firstPost: v ? postsById[v['First post']] || null : null, postsById: postsById };
}

/**
 * Volunteers this leader may approve: Pending, address confirmed, first post in an organization
 * the leader edits (or any, for the bishopric). Name, email, first post and waiting sign-ups.
 */
function apiWaiting_(data, readyLc) {
  var lc = readyLc || leaderCtx_(data);
  if (!lc) return relink_();
  var d = volunteerData_();
  var postsById = indexBy_(d.posts, 'Post id');
  var slotsById = indexBy_(d.slots, 'Slot id');
  var byEmail = groupBy_(
    d.signups.map(function (su) {
      return { e: normEmail(su.Email), su: su };
    }),
    'e'
  );
  var out = serviceTab_(TAB.volunteers)
    .rows()
    .filter(function (v) {
      return v.Status === VOLUNTEER_STATUS.pending && !!v['Email confirmed at'] && isEmail(v.Email);
    })
    .filter(function (v) {
      return canApprove(lc.access, lc.email, v, postsById[v['First post']] || null);
    })
    .map(function (v) {
      var first = postsById[v['First post']];
      return {
        email: normEmail(v.Email),
        name: v.Name,
        confirmedAt: v['Email confirmed at'],
        firstPost: first ? first.Title : '',
        firstPostOrganization: first ? first.Organization : '',
        signups: (byEmail[normEmail(v.Email)] || [])
          .map(function (x) {
            return x.su;
          })
          .filter(function (su) {
            return su.Status === SIGNUP_STATUS.waitingApproval;
          })
          .map(function (su) {
            var p = postsById[su['Post id']] || {};
            var sl = slotsById[su['Slot id']] || {};
            return { title: p.Title || '', organization: p.Organization || '', date: sl.Date || '', start: sl.Start || '', role: sl.Role || '', childName: su['Child first name'] || '' };
          }),
      };
    })
    .sort(function (a, b) {
      return cmpLocal(a.confirmedAt, b.confirmedAt);
    });
  return { ok: true, volunteers: out };
}

/**
 * data: {k, email | signupId, decision: 'approve'|'decline'}. From the Waiting for approval tab
 * the volunteer is named by email; from a post (decision 22) by one of their sign-up ids, so a
 * leader who may approve but not edit the post never needs the address. Approve: the address is approved ward-wide and
 * each sign-up waiting for approval counts (confirmation, or the withdraw email when it is over
 * the number); one approved email. Decline: its waiting sign-ups lapse; one polite email. Both
 * record Decided by (the leader's name) and Decided at.
 */
function apiDecide_(data, readyLc) {
  // 2.10: decideVolunteer passes the leader check it already made (one check per call).
  var lc = readyLc || leaderCtx_(data);
  if (!lc) return relink_();
  var decision = data && data.decision;
  if (decision !== 'approve' && decision !== 'decline') return { ok: false, error: TEXT.badRequest };
  var done = withLock_(function () {
    var who = data.email;
    if (!who && data.signupId) {
      var su = indexBy_(serviceTab_(TAB.signups).rows(), 'Sign-up id')[String(data.signupId)];
      who = su ? su.Email : '';
    }
    var x = volunteerCtx_(who);
    if (!x.v) return { error: 'That volunteer was not found.' };
    if (!canApprove(lc.access, lc.email, x.v, x.firstPost)) return { error: TEXT.cannotApprove };
    if (x.v.Status !== VOLUNTEER_STATUS.pending || !x.v['Email confirmed at']) return { error: 'This person is not waiting for approval.' };
    var now = nowLocal_();
    var today = now.slice(0, 10);
    var email = normEmail(x.v.Email);
    var record = { 'Decided by': lc.leader.Name, 'Decided at': now };
    var signupsT = serviceTab_(TAB.signups);
    var slotsT = serviceTab_(TAB.slots);
    var slotsById = indexBy_(x.d.slots, 'Slot id');
    var mine = x.d.signups.filter(function (su) {
      return normEmail(su.Email) === email && isWaitingSignup_(su.Status);
    });
    var lapse = function (su) {
      signupsT.update(su, { Status: SIGNUP_STATUS.lapsed });
      if (slotsById[su['Slot id']]) refreshFilled_(slotsT, slotsById[su['Slot id']], x.d.signups);
    };
    if (decision === 'decline') {
      x.volsT.update(x.v, merge_({ Status: VOLUNTEER_STATUS.declined }, record));
      mine.forEach(lapse);
      return { v: x.v, decision: decision, msgs: [mailMsg_(email, tplContactToSignUp_(lc.s))] };
    }
    x.volsT.update(x.v, merge_({ Status: VOLUNTEER_STATUS.approved }, record));
    var live = [];
    mine.forEach(function (su) {
      var sl = slotsById[su['Slot id']];
      var p = x.postsById[su['Post id']];
      var over = !sl || !p || sl.Date < today || p.Status === POST_STATUS.cancelled || p.Status === POST_STATUS.past;
      if (over) lapse(su);
      else live.push(su);
    });
    var confirmed = confirmSignupsLocked_(live, x.d);
    var msgs = [mailMsg_(email, tplApproved_(lc.s, x.v))]
      .concat(confirmationMsgs_(confirmed, x.d))
      .concat(
        filledMsgsLocked_(
          confirmed.map(function (c) {
            return c.post['Post id'];
          }),
          x.d
        )
      );
    return { v: x.v, decision: decision, n: confirmed.length, msgs: msgs };
  });
  if (done.error) return { ok: false, error: done.error };
  clearServeCache_();
  sendAll_('decide', done.msgs);
  if (done.decision === 'decline') return { ok: true, message: 'Declined. We emailed ' + done.v.Name + '.' };
  var n = done.n;
  return { ok: true, message: 'Approved. ' + n + ' sign-up' + (n === 1 ? '' : 's') + ' now count' + (n === 1 ? 's' : '') + '. We emailed ' + done.v.Name + '.' };
}

/**
 * Bishopric only. data: {k, email, decision: 'undo'|'revoke'}. Undo a decline (or a revoke):
 * Pending again. Revoke an approval: Revoked, so new sign-ups are blocked; Confirmed sign-ups
 * stay and the answer says how many are still to come. Recorded like approvals.
 */
function apiBishopric_(data, readyLc) {
  var lc = readyLc || leaderCtx_(data);
  if (!lc) return relink_();
  if (!lc.access.isBishopric) return { ok: false, error: TEXT.bishopricOnly };
  var decision = data && data.decision;
  if (decision !== 'undo' && decision !== 'revoke') return { ok: false, error: TEXT.badRequest };
  var done = withLock_(function () {
    var x = volunteerCtx_(data.email);
    if (!x.v) return { error: 'That volunteer was not found.' };
    var now = nowLocal_();
    var record = { 'Decided by': lc.leader.Name, 'Decided at': now };
    if (decision === 'undo') {
      if (x.v.Status !== VOLUNTEER_STATUS.declined && x.v.Status !== VOLUNTEER_STATUS.revoked) return { error: 'Only a decline or a revoke can be undone.' };
      x.volsT.update(x.v, merge_({ Status: VOLUNTEER_STATUS.pending }, record));
      return { message: 'Undone. ' + x.v.Name + ' is waiting again; their next sign-up comes to Waiting for approval.' };
    }
    if (x.v.Status !== VOLUNTEER_STATUS.approved) return { error: 'Only an approved volunteer can be revoked.' };
    x.volsT.update(x.v, merge_({ Status: VOLUNTEER_STATUS.revoked }, record));
    var today = now.slice(0, 10);
    var slotsById = indexBy_(x.d.slots, 'Slot id');
    var email = normEmail(x.v.Email);
    var n = x.d.signups.filter(function (su) {
      var sl = slotsById[su['Slot id']];
      return normEmail(su.Email) === email && su.Status === SIGNUP_STATUS.confirmed && sl && sl.Date >= today;
    }).length;
    return {
      message:
        "Revoked. They can't sign up again. " +
        (n ? n + ' upcoming sign-up' + (n === 1 ? ' stays' : 's stay') + '; remove ' + (n === 1 ? 'it' : 'them') + ' on My opportunities if needed.' : 'They have no upcoming sign-ups.'),
    };
  });
  if (done.error) return { ok: false, error: done.error };
  return { ok: true, message: done.message };
}

// ---------- 2.4 (decision 24): the volunteer list, decisions by id, the Pre-approve list ----------

/** Order of the volunteer list: needs_approval, email_not_confirmed, then the rest. */
var VOLUNTEER_LIST_ORDER = { needs_approval: 0, email_not_confirmed: 1 };

/**
 * Every address the portal knows: each Volunteers row, plus any leader or older (phase 1)
 * address that has sign-ups. {email: {row, signups: []}}.
 */
function knownVolunteers_(d, volRows) {
  var out = {};
  volRows.forEach(function (v) {
    if (!isEmail(v.Email)) return;
    out[normEmail(v.Email)] = { row: v, signups: [] };
  });
  d.signups.forEach(function (su) {
    if (!isEmail(su.Email)) return;
    var e = normEmail(su.Email);
    if (!out[e]) out[e] = { row: null, signups: [] };
    out[e].signups.push(su);
  });
  return out;
}

/** vid → email, by scanning the known addresses; '' when unknown. */
function emailForVid_(vid) {
  var want = String(vid == null ? '' : vid);
  if (!/^[0-9a-f]{16}$/.test(want)) return '';
  var known = knownVolunteers_(volunteerData_(), serviceTab_(TAB.volunteers).rows());
  var found = '';
  Object.keys(known).forEach(function (e) {
    if (!found && volunteerId_(e) === want) found = e;
  });
  return found;
}

/** A sign-up's status as the Volunteers tab names it (2.10.1); '' for an inactive one. */
var VOLUNTEER_SIGNUP_WORD = { 'Confirmed': 'confirmed', 'Waiting-approval': 'waiting_approval', 'Waiting-email': 'waiting_email' };

/**
 * 2.10.1 (decision 35): one volunteer's sign-ups as the opened row shows them. Only active
 * sign-ups whose post and slot exist, whose post is not Cancelled, and that canSee(postId) allows
 * (fail closed). upcoming: from today, soonest first; past: earlier, most recent first, all of them
 * (the page shows 10). Each entry is {title, date, start, role, status, child}: no address, name,
 * id, Bringing or private details.
 */
function volunteerSignupLists_(signups, postsById, slotsById, canSee, today) {
  var upcoming = [];
  var past = [];
  signups.forEach(function (su) {
    var word = VOLUNTEER_SIGNUP_WORD.hasOwnProperty(su.Status) ? VOLUNTEER_SIGNUP_WORD[su.Status] : '';
    if (!word || !isActiveSignup_(su.Status)) return;
    var p = postsById[su['Post id']];
    var sl = slotsById[su['Slot id']];
    if (!p || !sl || sl['Post id'] !== p['Post id'] || p.Status === POST_STATUS.cancelled) return;
    if (!canSee(p)) return;
    var date = String(sl.Date == null ? '' : sl.Date);
    var e = {
      title: String(p.Title == null ? '' : p.Title),
      date: date,
      start: String(sl.Start == null ? '' : sl.Start),
      role: String(sl.Role == null ? '' : sl.Role),
      status: word,
      child: String(su['Child first name'] || '').trim(),
    };
    (date >= today ? upcoming : past).push(e);
  });
  var asc = function (a, b) {
    return cmpLocal(a.date, b.date) || cmpLocal(a.start, b.start) || cmpLocal(a.title, b.title);
  };
  upcoming.sort(asc);
  past.sort(function (a, b) {
    return asc(b, a);
  });
  return { upcoming: upcoming, past: past };
}

/**
 * Any leader: everyone who has signed up or is on the Volunteers tab, with a status word, how
 * many upcoming sign-ups, their first sign-up and the children they signed up, and (2.10.1) their
 * upcoming and past sign-ups on posts this leader can see (listPosts' rule). Addresses, who
 * decided, and the allowed actions only for the bishopric and approvers.
 */
function apiListVolunteers_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var manager = !!lc.access.isApprover;
  var d = volunteerData_();
  var today = todayLocal_();
  var postsById = indexBy_(d.posts, 'Post id');
  var slotsById = indexBy_(d.slots, 'Slot id');
  var leaders = leaders_();
  var leaderList = leaderEmails_(leaders);
  var leaderNames = {};
  leaders.forEach(function (l) {
    if (isEmail(l.Email)) leaderNames[normEmail(l.Email)] = l.Name;
  });
  var known = knownVolunteers_(d, serviceTab_(TAB.volunteers).rows());
  // The same post rule as apiListPosts_, decided once per post.
  var seen = {};
  var canSee = function (p) {
    var id = p['Post id'];
    if (!seen.hasOwnProperty(id)) seen[id] = !!(canSeePost(lc.access, p) || canEditPost(lc.access, lc.email, p));
    return seen[id];
  };
  var list = Object.keys(known).map(function (e) {
    var k = known[e];
    var v = k.row;
    var status = volunteerStatusOf(e, v, leaderList);
    var sorted = k.signups.slice().sort(function (a, b) {
      return cmpLocal(a['Signed up at'], b['Signed up at']);
    });
    var latest = sorted.length ? sorted[sorted.length - 1] : null;
    var firstPost = v && v['First post'] ? postsById[v['First post']] : sorted.length ? postsById[sorted[0]['Post id']] : null;
    var firstSignup = null;
    if (firstPost) {
      var dates = sorted
        .filter(function (su) {
          return su['Post id'] === firstPost['Post id'];
        })
        .map(function (su) {
          return slotsById[su['Slot id']] ? slotsById[su['Slot id']].Date : '';
        })
        .filter(String)
        .sort();
      firstSignup = { title: firstPost.Title, date: dates[0] || '' };
    }
    var children = uniq_(
      k.signups
        .map(function (su) {
          return String(su['Child first name'] || '').trim();
        })
        .filter(String)
    );
    var upcoming = k.signups.filter(function (su) {
      var sl = slotsById[su['Slot id']];
      return isActiveSignup_(su.Status) && sl && sl.Date >= today;
    }).length;
    var item = {
      vid: volunteerId_(e),
      name: (v && v.Name) || (latest && latest.Name) || leaderNames[e] || '',
      status: status,
      upcomingCount: upcoming,
      firstSignup: firstSignup,
      children: children,
    };
    var lists = volunteerSignupLists_(k.signups, postsById, slotsById, canSee, today);
    item.upcoming = lists.upcoming;
    item.past = lists.past;
    if (manager) {
      item.email = e;
      item.decidedBy = v ? String(v['Decided by'] || '') : '';
      item.decidedAt = v ? String(v['Decided at'] || '') : '';
      var actions = [];
      if (status === 'needs_approval' && canApprove(lc.access, lc.email, v, v ? postsById[v['First post']] || null : null)) actions.push('approve', 'decline');
      if (status === 'approved' && v && lc.access.isBishopric) actions.push('revoke');
      if ((status === 'declined' || status === 'revoked') && lc.access.isBishopric) actions.push('undo');
      item.actions = actions;
    }
    return item;
  });
  list.sort(function (a, b) {
    var oa = VOLUNTEER_LIST_ORDER.hasOwnProperty(a.status) ? VOLUNTEER_LIST_ORDER[a.status] : 2;
    var ob = VOLUNTEER_LIST_ORDER.hasOwnProperty(b.status) ? VOLUNTEER_LIST_ORDER[b.status] : 2;
    return oa - ob || cmpLocal(String(a.name).toLowerCase(), String(b.name).toLowerCase());
  });
  return { ok: true, canSeeEmails: manager, canAct: manager, volunteers: list };
}

/** data: {k, vid, decision}. The same checks and effects as decide / bishopric. */
function apiDecideVolunteer_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var decision = data && data.decision;
  if (['approve', 'decline', 'revoke', 'undo'].indexOf(decision) < 0) return { ok: false, error: TEXT.badRequest };
  var email = emailForVid_(data.vid);
  if (!email) return { ok: false, error: TEXT.notFound };
  var pass = { k: data.k, email: email, decision: decision };
  return decision === 'approve' || decision === 'decline' ? apiDecide_(pass, lc) : apiBishopric_(pass, lc);
}

/** Any leader: how many addresses are on the Pre-approve list (0 unless they may manage it). */
function apiPreapproveCount_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var manager = !!lc.access.isApprover;
  return { ok: true, total: manager ? systemTab_(SYS_TAB.preapproved).rows().length : 0, canManage: manager };
}

/**
 * The address-like pieces of pasted text: every run around an @ between separators (spaces, new
 * lines, commas, semicolons, colons, quotes, brackets, < >), so "Name <a@b.c>", "\"Name\" <a@b.c>"
 * and plain lists all work and names are skipped. {valid: [normalized], invalid: count}.
 */
function preapproveAddresses_(text) {
  var pieces = String(text == null ? '' : text).match(/[^\s<>"'(),;:\[\]]*@[^\s<>"'(),;:\[\]]*/g) || [];
  var valid = [];
  var invalid = 0;
  pieces.forEach(function (piece) {
    var e = normEmail(piece.replace(/\.+$/, ''));
    if (isEmail(e)) valid.push(e);
    else invalid++;
  });
  return { valid: valid, invalid: invalid, count: pieces.length };
}

/**
 * Bishopric and approvers: adds pasted addresses to the Pre-approve list as salted hashes. Any
 * paste works (plain lists, "Name <address>" from Gmail or a contacts export); names are skipped,
 * and only @-pieces that aren't addresses count as invalid. At most 2,000 addresses per call.
 * Nothing pasted is echoed, logged or stored as text.
 */
function apiPreapproveAdd_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  if (!lc.access.isApprover) return { ok: false, error: TEXT.approversOnly };
  var pasted = preapproveAddresses_(data && data.emails);
  if (pasted.count > 2000) return { ok: false, error: TEXT.tooManyPasted };
  return withLock_(function () {
    var t = systemTab_(SYS_TAB.preapproved);
    var have = {};
    t.rows().forEach(function (r) {
      have[String(r.Hash)] = true;
    });
    var now = nowLocal_();
    var add = [];
    var already = 0;
    var invalid = pasted.invalid;
    pasted.valid.forEach(function (e) {
      var h = preapproveHash_(e);
      if (have[h]) {
        already++;
        return;
      }
      have[h] = true;
      add.push({ Hash: h, 'Added at': now, 'Added by': lc.leader.Name });
    });
    t.appendMany(add);
    return { ok: true, added: add.length, already: already, invalid: invalid, total: Object.keys(have).length };
  });
}

/** Bishopric and approvers: empties the Pre-approve list. */
function apiPreapproveClear_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  if (!lc.access.isApprover) return { ok: false, error: TEXT.approversOnly };
  return withLock_(function () {
    var t = systemTab_(SYS_TAB.preapproved);
    var rows = t.rows();
    t.removeMany(rows);
    return { ok: true, removed: rows.length };
  });
}

/** Bishopric only: every volunteer with status and who decided. */
function apiVolunteers_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  if (!lc.access.isBishopric) return { ok: false, error: TEXT.bishopricOnly };
  var postsById = indexBy_(serviceTab_(TAB.posts).rows(), 'Post id');
  var list = serviceTab_(TAB.volunteers)
    .rows()
    .filter(function (v) {
      return isEmail(v.Email);
    })
    .map(function (v) {
      var first = postsById[v['First post']];
      return {
        email: normEmail(v.Email),
        name: v.Name,
        status: v.Status || VOLUNTEER_STATUS.pending,
        decidedBy: v['Decided by'] || '',
        decidedAt: v['Decided at'] || '',
        emailConfirmed: !!v['Email confirmed at'],
        firstPost: first ? first.Title : '',
      };
    })
    .sort(function (a, b) {
      return cmpLocal(String(a.name).toLowerCase(), String(b.name).toLowerCase());
    });
  return { ok: true, volunteers: list };
}

/**
 * Any leader (2.7, decision 29): every request form a leader may send after talking with a member,
 * {id, name, icon, url, ready}, for each Request row that is not archived and has a form, in
 * Categories row order (the Christmas giving form included). A form that can't be opened is
 * {ready: false, url: ''}, so one broken form never breaks the list. Read-only.
 */
function apiListForms_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  var files = indexBy_(systemTab_(SYS_TAB.requestFiles).rows(), 'Category id');
  var forms = [];
  lc.categories.forEach(function (c) {
    if (c.Kind !== CATEGORY_KIND.request || isTicked(c.Archived) || !c.Id) return;
    var f = files[c.Id];
    if (!f || !f['Form id']) return;
    var item = { id: String(c.Id), name: String(c.Name == null ? '' : c.Name), icon: String(c.Icon == null ? '' : c.Icon), url: '', ready: false };
    try {
      item.url = formPublicUrl_(f['Form id']);
      item.ready = !!item.url;
    } catch (e) {
      log_('form not ready', c.Id + ' | ' + clip(e && e.message ? e.message : e, 200));
    }
    forms.push(item);
  });
  return { ok: true, forms: forms };
}

/** Ward council and bishopric: short roles of open posts in the next 14 days. */
function apiNeedsHelp_(data) {
  var lc = leaderCtx_(data);
  if (!lc) return relink_();
  if (!lc.access.seeAllNames) return { ok: false, error: TEXT.councilOnly };
  return { ok: true, rows: needsHelpRows_(lc.s) };
}

/** needsHelpSoon over the current tabs, each with its public link. */
function needsHelpRows_(s) {
  var d = volunteerData_();
  return needsHelpSoon(d.posts, groupBy_(d.slots, 'Post id'), countsBySlot(d.signups), todayLocal_()).map(function (r) {
    r.publicUrl = pageUrl_(s, 'post', { p: r.publicId });
    return r;
  });
}

// ===== 10-web.js =====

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
  var t = { bg: '', accent: '', font: '', headingFont: '', backgroundPosition: '', fade: 0, icon: '', problems: [] };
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

/** A page from GP_PAGES with the ward's values filled in, and the ward's look when set. */
function renderPage_(name, s, fallback) {
  var html = GP_PAGES[name];
  if (!s.preview_image_url) html = html.replace(/[^\n]*\{\{PREVIEW_IMAGE\}\}[^\n]*\n/g, '');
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
  });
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

// ===== 11-requests.js =====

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
 * A meals draft (2.6, decision 28; changes decision 19 for meals only, by Sam's choice: "Go ahead
 * and include their names"). Public: the title (mealTitle_), allergies, food
 * likes, how many it feeds, the drop-off window and kind, and the first names to coordinate
 * with; the Public note stays blank (2.10, spec 5.4: when meals start and how often stay in the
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
  var ticked = people.filter(function (p) {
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
  // 2.10 (spec 5.4, Sam): the Public note stays blank; when meals start and how often stay in
  // the request sheet.
  var postId = newId_('p');
  return {
    post: {
      'Post id': postId,
      'Public id': newId_(''),
      Organization: splitList(oc['Owning organizations'])[0] || splitList(kind['Owning organizations'])[0] || 'Relief Society',
      Category: String(oc.Id),
      Title: clip(title, 100),
      Audiences: (audiencesOf_(oc['Default audiences']).length ? audiencesOf_(oc['Default audiences']) : ['Sisters']).join(', '),
      'Public note': '',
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

// ===== 12-setup.js =====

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
  var d = applySharing_(serviceSs_().getId(), sheetWant, owner, 'Service Sheet', problems);
  summary.push(
    'Service Sheet: ' + Object.keys(sheetWant).length + ' people (the bishopric edits; other ward council members view); ' +
      d.add.length + ' added, ' + d.change.length + ' changed, ' + d.remove.length + ' removed.'
  );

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
  // Category pictures (2.6): the same check; a bad one shows no picture.
  pictureProblems_(categories_()).forEach(function (line) {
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
var DISCORD_HOOK_FORM = 'https://discord.com/api/webhooks/<numbers>/<letters and numbers>';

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
    ui.alert('That is not a Discord webhook address. It looks like ' + DISCORD_HOOK_FORM + ' (Copy Webhook URL in Discord). Nothing was saved.');
    return;
  }
  var channel = promptText_(ui, 'The channel\'s name as people know it, e.g. #relief-society. Leaders see it beside Show on Serve. It may be blank.');
  if (channel === null) return;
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

// ===== 13-jobs.js =====

/**
 * Timed jobs (installed by Install triggers). Each logs its own errors and emails the
 * administrators at most once a day per job.
 */

/** Emails the administrators at most maxPerDay times a day for one key. */
function alertCapped_(key, lines, maxPerDay) {
  var today = todayLocal_();
  var parts = String(prop_('ALERTS_' + key) || '').split('|');
  var n = parts[0] === today ? Number(parts[1]) || 0 : 0;
  if (n >= maxPerDay) return;
  setProp_('ALERTS_' + key, today + '|' + (n + 1));
  alertAdmins_(lines);
}

/** Emails the administrators once per key per day. */
function alertOncePerDay_(key, lines) {
  alertCapped_(key, lines, 1);
}

/** How long each job may go without a successful run before Check health says PROBLEM. */
var JOB_MAX_MINUTES = { gpTenMinute: 30, gpHourly: 120, gpDaily: 26 * 60 };

/**
 * Runs a timed job. Only this project's own triggers or the owner in the editor may run it
 * (calledByOwner_); a web visitor gets nothing done and nothing back. A refused run leaves one
 * Log line per job per hour (so a flood can't fill the Log). A successful run stamps the Script
 * Property LAST_RAN_<job>, which Check health reads. Returns nothing.
 */
function runJob_(name, e, fn) {
  gpBegin_();
  logBegin_();
  try {
    runJobBody_(name, e, fn);
  } finally {
    logFlush_();
  }
}

function runJobBody_(name, e, fn) {
  if (!calledByOwner_(e)) {
    try {
      var key = 'refused_' + name;
      if (!cache_().get(key)) {
        cache_().put(key, '1', 3600);
        log_('job refused', name + ' | not from its trigger or the owner');
      }
    } catch (e3) {
      // nothing more to do
    }
    return;
  }
  try {
    // A sheet not yet set up for this version (the script pasted, Set up not run) is upgraded
    // first, so no job works on missing columns.
    ensureUpgraded_();
    fn();
    setProp_('LAST_RAN_' + name, nowLocal_());
  } catch (err) {
    // 2.11: a Discord webhook address never reaches the Log or the alert (scrubDiscord_).
    var msg = clip(scrubDiscord_(err && err.message ? err.message : err), 300);
    log_('job error', name + ' | ' + msg);
    try {
      alertOncePerDay_(name, ['The ' + name + ' job failed: ' + msg]);
    } catch (e2) {
      log_('alert failed', name + ' | ' + e2);
    }
  }
}

/**
 * Runs a job's parts one after another, each on its own: one failing doesn't stop the rest. While
 * the sheet is not yet upgraded to this version (ensureUpgraded_ could not run), a part that meets
 * a missing tab or column is skipped and logged; any other failure is thrown at the end, so
 * runJob_ logs it and alerts once a day.
 */
function runParts_(job, parts) {
  var errors = [];
  var upgraded = prop_('SCHEMA_VERSION') === GP_VERSION;
  parts.forEach(function (p) {
    try {
      p[1]();
    } catch (err) {
      if (err && err.gpBusy) {
        errors.push(p[0] + ': ' + TEXT.busy);
        return;
      }
      var msg = clip(scrubDiscord_(err && err.message ? err.message : err), 300);
      // Before the sheet could be upgraded, a missing column is expected: skip. After, it is a real problem.
      if (!upgraded && /Missing column|is missing\. Run/.test(msg)) log_('job part skipped', job + ' / ' + p[0] + ' | ' + msg);
      else errors.push(p[0] + ': ' + msg);
    }
    // 2.10 review: each part's Log lines are written when it is done, so a run Google stops at its
    // time limit loses at most the part it was in.
    logWrite_();
  });
  if (errors.length) throw new Error(errors.join(' ; '));
}

/** Writes every slot's Filled and Waiting from the Sign-ups tab (only cells that changed). */
function refreshAllFilled_() {
  withLock_(function () {
    var slotsT = serviceTab_(TAB.slots);
    var counts = countsBySlot(serviceTab_(TAB.signups).rows());
    slotsT.rows().forEach(function (sl) {
      var c = counts[sl['Slot id']] || { filled: 0, waiting: 0 };
      var changes = {};
      if (Number(sl.Filled) !== c.filled || sl.Filled === '') changes.Filled = c.filled;
      if (Number(sl.Waiting) !== c.waiting || sl.Waiting === '') changes.Waiting = c.waiting;
      if (Object.keys(changes).length) slotsT.update(sl, changes);
    });
  });
}

// ---------- sent keys (nudges, warnings): Script Properties SENT_<KIND>_<postId|date> = day sent ----------

var SENT_NUDGE = 'SENT_NUDGE_';
var SENT_WARN = 'SENT_WARN_';
var SENT_KEEP_DAYS = 30;

function sentKeys_(prefix) {
  var all = propsAll_();
  var out = {};
  Object.keys(all).forEach(function (k) {
    if (k.indexOf(prefix) === 0) out[k.slice(prefix.length)] = all[k];
  });
  return out;
}

function markSent_(prefix, key) {
  setProp_(prefix + key, todayLocal_());
}

/** Forgets sent keys older than 30 days (their dates are long past). */
function pruneSentKeys_(today) {
  var cutoff = addDays(today, -SENT_KEEP_DAYS);
  var all = propsAll_();
  Object.keys(all).forEach(function (k) {
    if ((k.indexOf(SENT_NUDGE) === 0 || k.indexOf(SENT_WARN) === 0) && String(all[k]) < cutoff) deleteProp_(k);
  });
}

/** Waiting sign-ups whose date has passed (or whose role is gone) lapse. No email. */
function lapseWaiting_() {
  return withLock_(function () {
    var d = volunteerData_();
    var slotsById = indexBy_(d.slots, 'Slot id');
    var ids = lapsesDue(d.signups, slotsById, todayLocal_());
    if (!ids.length) return 0;
    var signupsT = serviceTab_(TAB.signups);
    var slotsT = serviceTab_(TAB.slots);
    var byId = indexBy_(d.signups, 'Sign-up id');
    var touched = {};
    ids.forEach(function (id) {
      signupsT.update(byId[id], { Status: SIGNUP_STATUS.lapsed });
      touched[byId[id]['Slot id']] = true;
    });
    Object.keys(touched).forEach(function (slotId) {
      if (slotsById[slotId]) refreshFilled_(slotsT, slotsById[slotId], d.signups);
    });
    return ids.length;
  });
}

/**
 * 48 hours ahead, sign-ups still waiting for approval: one urgent email per post and date to the
 * approvers of each waiting volunteer's first post (the post's own approvers when that is gone).
 */
function sendNudges_() {
  var s = settings_();
  var d = volunteerData_();
  var slotsById = indexBy_(d.slots, 'Slot id');
  var postsById = indexBy_(d.posts, 'Post id');
  var due = nudgesDue(d.signups, slotsById, postsById, nowLocal_(), sentKeys_(SENT_NUDGE));
  if (!due.length) return 0;
  var vols = volunteersByEmail_(serviceTab_(TAB.volunteers).rows());
  var leaders = leaders_();
  var categoriesById = indexBy_(categories_(), 'Id');
  due.forEach(function (n) {
    var post = postsById[n.postId];
    var here = d.signups.filter(function (su) {
      var sl = slotsById[su['Slot id']];
      return su.Status === SIGNUP_STATUS.waitingApproval && su['Post id'] === n.postId && sl && sl.Date === n.date;
    });
    var to = [];
    here.forEach(function (su) {
      var v = vols[normEmail(su.Email)];
      var first = v ? postsById[v['First post']] : null;
      to = to.concat(approverEmailsFor(first || post, categoriesById, s, leaders));
    });
    var t = tplNudge_(s, post, n.date, here.length);
    uniq_(to).forEach(function (e) {
      sendAll_('job notice', [mailMsg_(e, t, 'high')]);
    });
    markSent_(SENT_NUDGE, n.key);
  });
  return due.length;
}

/** Fill warnings (service spec section 4): to the category's coordinators and Also warn, once per post date. */
function sendWarnings_() {
  var s = settings_();
  var d = volunteerData_();
  var categoriesById = indexBy_(categories_(), 'Id');
  var postsById = indexBy_(d.posts, 'Post id');
  var due = warningsDue(d.posts, groupBy_(d.slots, 'Post id'), countsBySlot(d.signups), categoriesById, nowLocal_(), sentKeys_(SENT_WARN));
  due.forEach(function (w) {
    var post = postsById[w.postId];
    var cat = categoriesById[post.Category];
    var to = uniq_(
      splitList(cat.Coordinators)
        .concat(splitList(cat['Also warn']))
        .filter(isEmail)
        .map(normEmail)
    );
    // Nobody to warn yet: leave the key unmarked, so coordinators added later still hear.
    if (!to.length) return;
    var t = tplWarning_(s, post, w.date, w.short, pageUrl_(s, 'post', { p: post['Public id'] }));
    to.forEach(function (e) {
      sendAll_('job notice', [mailMsg_(e, t, 'high')]);
    });
    markSent_(SENT_WARN, w.key);
  });
  return due.length;
}

/** The Needs help soon tab, rewritten from the rule only when it changed. */
function writeNeedsHelpTab_() {
  var want = needsHelpRows_(settings_()).map(function (r) {
    return { Date: r.date, Start: r.start, Title: r.title, Organization: r.organization, Role: r.role, Filled: r.filled, Needed: r.needed, Link: r.publicUrl };
  });
  var key = function (list) {
    return JSON.stringify(
      list.map(function (r) {
        return [r.Date, r.Start, String(r.Title), String(r.Organization), String(r.Role), Number(r.Filled), Number(r.Needed), String(r.Link)];
      })
    );
  };
  withLock_(function () {
    var t = serviceTab_(TAB.needsHelp);
    var have = t.rows();
    if (key(have) === key(want)) return;
    // Clear (not delete) the old rows: Sheets refuses to delete every row below a frozen header.
    var last = t.sheet.getLastRow();
    if (last > 1) t.sheet.getRange(2, 1, last - 1, t.headers.length).clearContent();
    t.appendMany(want);
  });
}

/**
 * Day-before reminders, with a fresh cancel link, and the private details only when the
 * volunteer is approved (or on the Leaders tab) now: a revoked volunteer's sign-up stays but gets
 * no details. Due sign-ups are claimed (Reminded at stamped) under the lock from a fresh read, so
 * someone who cancels or is removed before the claim gets nothing; the emails go out after the
 * lock is released. Details sent at records when details went out. 2.4.1: each reminded address
 * gets ONE new My sign-ups link per run (made with the claim; it replaces the older link, since the
 * reminder is the newest email), shared by all its reminders in that run.
 */
function sendReminders_() {
  var s = settings_();
  var now = nowLocal_();
  var claimed = withLock_(function () {
    var d = volunteerData_();
    var slotsById = indexBy_(d.slots, 'Slot id');
    var postsById = indexBy_(d.posts, 'Post id');
    var byId = indexBy_(d.signups, 'Sign-up id');
    var signupsT = serviceTab_(TAB.signups);
    var vols = volunteersByEmail_(serviceTab_(TAB.volunteers).rows());
    var leaderList = leaderEmails_();
    var meByEmail = {};
    return remindersDue(d.signups, slotsById, postsById, now, s.reminder_hour).map(function (id) {
      var su = byId[id];
      var post = postsById[su['Post id']];
      var state = volunteerState(su.Email, vols, leaderList);
      var details = (state === 'approved' || state === 'leader') && !!post['Private details'];
      var stamp = { 'Reminded at': now };
      if (details) stamp['Details sent at'] = now;
      signupsT.update(su, stamp);
      var slot = slotsById[su['Slot id']];
      // The cancel link is made with the claim, so a stamped reminder always has its email.
      var token = issueToken_('cancel', su['Sign-up id'], addDays(slot.Date, 1) + ' 23:59');
      var e = normEmail(su.Email);
      if (!meByEmail[e]) meByEmail[e] = issueMeToken_(e, d.signups, slotsById);
      var meUrl = pageUrl_(s, 'me', { t: meByEmail[e] });
      return mailMsg_(e, tplReminder_(s, post, slot, su, pageUrl_(s, 'confirm', { t: token }), details, meUrl), 'high');
    });
  });
  sendAll_('reminder', claimed);
  return claimed.length;
}

function markPastPosts_() {
  return withLock_(function () {
    var postsT = serviceTab_(TAB.posts);
    var posts = postsT.rows();
    var ids = postsToMarkPast(posts, groupBy_(serviceTab_(TAB.slots).rows(), 'Post id'), todayLocal_());
    posts.forEach(function (p) {
      if (ids.indexOf(p['Post id']) >= 0) postsT.update(p, { Status: POST_STATUS.past });
    });
    return ids.length;
  });
}

function gpTenMinute(e) {
  runJob_('gpTenMinute', e, function () {
    runParts_('gpTenMinute', [
      ['outbox', drainOutbox_],
      ['leader links', processLeaderLinkTicks_],
      ['counts', refreshAllFilled_],
      // 2.11 (decision 38): after counts, so Discord shows the fresh Filled.
      ['discord', discordSync_],
      ['needs help soon', writeNeedsHelpTab_],
    ]);
  });
}

function gpHourly(e) {
  runJob_('gpHourly', e, function () {
    runParts_('gpHourly', [
      ['lapses', lapseWaiting_],
      ['reminders', sendReminders_],
      ['nudges', sendNudges_],
      ['warnings', sendWarnings_],
      ['past posts', markPastPosts_],
      ['drafts from requests', makeDraftsFromRequests_],
      ['serve cache', clearServeCache_],
    ]);
  });
}

function gpDaily(e) {
  runJob_('gpDaily', e, function () {
    var problems = dailyRequests_();
    logWrite_(); // 2.10 review: each step's Log lines as it ends
    var now = nowLocal_();
    var today = now.slice(0, 10);
    withLock_(function () {
      var tokensT = systemTab_(SYS_TAB.tokens);
      var nowS = Math.floor(new Date().getTime() / 1000);
      tokensT.removeMany(
        tokensT.rows().filter(function (t) {
          // A used Google sign-in pass (2.8) goes by its absolute time, never by local text.
          if (t.Kind === SIGNIN_NONCE_KIND) return signinRowGone_(t, nowS, now);
          return !t.Expires || t.Expires <= now;
        })
      );
    });
    var logT = systemTab_(SYS_TAB.log);
    var logCutoff = addDays(today, -LOG_KEEP_DAYS);
    logT.removeMany(
      logT.rows().filter(function (l) {
        return String(l.At).slice(0, 10) < logCutoff;
      })
    );
    var mailCutoff = addDays(today, -FAILED_MAIL_KEEP_DAYS);
    var oldFailed = [];
    withLock_(function () {
      var outT = systemTab_(SYS_TAB.outbox);
      oldFailed = outT.rows().filter(function (m) {
        return m.Status === 'Failed' && String(m['Queued at']).slice(0, 10) < mailCutoff;
      });
      if (oldFailed.length) {
        problems.push('These emails could not be sent and have been removed from the Outbox:');
        oldFailed.forEach(function (m) {
          problems.push('  ' + m.To + ' | ' + m.Subject + ' | ' + m.Error);
        });
        outT.removeMany(oldFailed);
      }
    });
    if (problems.length) alertOncePerDay_('gpDaily-report', problems);
    logWrite_();
    pruneSentKeys_(today);
    pruneCounters_();
    // The health email: only the PROBLEM lines of Check health, and only when there is one.
    var bad = healthLines_({ job: true }).filter(function (l) {
      return l.indexOf('PROBLEM') === 0;
    });
    if (bad.length) alertOncePerDay_('health', bad);
  });
}

// ===== 13b-discord.js =====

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
 * A category posts new opportunities to Discord only when all three hold: Settings discord on, its
 * Discord box ticked, and a webhook saved for it.
 */
function discordReady_(s, category) {
  return !!(s && s.discord && category && isTicked(category.Discord) && discordHook_(category.Id));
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
 * DISCORD_ERR_<cat> and a 2xx clears it (get, Check health's look, leaves it as it is). A fetch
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
  if (code >= 400 || code < 200) discordErr_(catId, code);
  else if (prop_(DISCORD_ERR_PREFIX + catId) !== null) deleteProp_(DISCORD_ERR_PREFIX + catId);
  return { code: code, id: id, retryAfterMs: retryAfterMs };
}

// ---------- the message and the 10-minute job's discord part ----------

/** A claim (state posting) older than this is taken as a run that stopped before Discord answered. */
var DISCORD_CLAIM_MINUTES = 30;
var DISCORD_AUTO_BY = 'Discord auto-post';

/**
 * The Posts column Discord message, read: {cat, id, fp, state, at} (state live, cancelled, ended or
 * gone; posting while a run sends the first message), or null when blank or unreadable.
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
 * just wrote). One date: "6 of 10 spots open" (each role open = Needed - Filled, never below 0);
 * a role with blank or 0 Needed has no limit, so its date says "Spots open". Several dates:
 * "Spots open on 4 of 6 dates". Nothing open: "Full, thank you!". No slots: ''.
 */
function spotsLine_(slots) {
  var byDate = {};
  (slots || []).forEach(function (sl) {
    var d = normDate(sl.Date);
    if (!d) return;
    var b = byDate[d] || (byDate[d] = { open: 0, needed: 0, unlimited: false });
    var needed = Number(sl.Needed) || 0;
    if (needed <= 0) {
      b.unlimited = true;
      return;
    }
    b.needed += needed;
    b.open += Math.max(0, needed - (Number(sl.Filled) || 0));
  });
  var dates = Object.keys(byDate);
  if (!dates.length) return '';
  if (dates.length === 1) {
    var one = byDate[dates[0]];
    if (one.unlimited) return 'Spots open';
    if (!one.open) return 'Full, thank you!';
    return one.open + ' of ' + one.needed + (one.needed === 1 ? ' spot open' : ' spots open');
  }
  var open = dates.filter(function (d) {
    return byDate[d].unlimited || byDate[d].open > 0;
  }).length;
  return open ? 'Spots open on ' + open + ' of ' + dates.length + ' dates' : 'Full, thank you!';
}

/**
 * The message for a post: one embed (title linked to the public page, description, the category
 * Picture when it is a safe https image) and allowed_mentions {parse: []}. mode 'live': the Public
 * note (or the category's name), then "When:" with the dates from today on and the spots line
 * ("Sign-ups are closed." when Closed); 'cancelled' and 'ended' say so. Only what the public post
 * page shows: never Private details, Family emails, Coordinate with, meal fields or names.
 */
function discordEmbed_(s, post, slots, category, mode) {
  var title = String(post.Title == null ? '' : post.Title).trim();
  var embed = {};
  if (mode === 'cancelled') {
    embed.title = clip('Cancelled: ' + title, DISCORD_LIMITS.titleMax);
  } else {
    embed.title = clip(title, DISCORD_LIMITS.titleMax);
  }
  var url = publicPostUrl_(s, post);
  if (/^https:\/\//i.test(url)) embed.url = url;
  if (mode === 'cancelled') {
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
 * Posts order: [{kind: 'post'|'patch', postId, cat, id, payload, fp, state}].
 *   post:  no Discord message yet, the category discordReady_, Status Open, Show on Serve on, a
 *          date today or later and an https public link;
 *   patch: a live message (through the hook of the category that posted it, whatever the switch,
 *          the box or the post's category say now) whose text would change, or that now says
 *          cancelled or ended (then no more edits).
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
        if (p.Status !== POST_STATUS.open || !isShownOnServe_(p) || !upcoming || !discordReady_(s, cat)) return;
        var payload = discordEmbed_(s, p, slots, cat, 'live');
        if (!payload.embeds[0].url) return;
        plan.push({ kind: 'post', postId: p['Post id'], cat: String(cat.Id), id: '', payload: payload, fp: discordFp_(payload), state: 'live' });
        return;
      }
      if (!st || st.state !== 'live' || !st.id || !st.cat) return;
      var mode = p.Status === POST_STATUS.cancelled ? 'cancelled' : discordEnded_(p, slots, today) ? 'ended' : 'live';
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
  for (var i = 0; i < plan.length && calls < DISCORD_LIMITS.callsPerRun; i++) {
    var x = plan[i];
    if (deadCats[x.cat]) continue;
    if (!discordHook_(x.cat)) {
      if (!noHookLogged[x.cat]) {
        noHookLogged[x.cat] = true;
        log_('discord no channel', 'cat=' + x.cat);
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

// ===== 14-signin.js =====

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
 * with signinUrl and chooserUrl when signin_url is set.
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
    return signinFail_(s, signinNotLeaderText_(clip(email, 254)));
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

// ===== pages (generated from google-portal/pages/) =====

var GP_PAGES = {
 "serve": "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<base target=\"_top\">\n<title>{{PAGE_TITLE}} · {{WARD_NAME}}</title>\n<meta property=\"og:title\" content=\"{{WARD_NAME}} · {{PAGE_TITLE}}\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:image\" content=\"{{PREVIEW_IMAGE}}\">\n<style>\n:root {\n  /* Hymnal (2.5, decision 24). Recolour here: every colour on the pages comes from these. */\n  --gp-ink: #2c3a4a;\n  --gp-heading: #1d3557;\n  --gp-accent: #c9b882;\n  --gp-gold-deep: #8a7637;\n  --gp-gold-wash: #f6f1e2;\n  --gp-muted: #5b6776;\n  --gp-link: #4a6fa5;\n  --gp-page: #eef0ed;\n  --gp-paper: #fcfcfa;\n  --gp-card: #ffffff;\n  --gp-line: #d9dde3;\n  --gp-line-strong: #b9c1cc;\n  --gp-soft: #f4f7fc;\n  --gp-good: #2f7d4f;\n  --gp-good-bg: #e7f3ec;\n  --gp-good-line: #b9dcc6;\n  --gp-wait: #8a5a00;\n  --gp-wait-bg: #fdf1d8;\n  --gp-wait-line: #ecd29a;\n  --gp-mail: #4f5d6e;\n  --gp-warn: #a4472b;\n  --gp-warn-bg: #fbeae4;\n  --gp-warn-line: #e7c2b3;\n  --gp-bar: #1d3557;\n  --gp-font: Georgia, 'Times New Roman', serif;\n  /* The top band. The ward's picture (Settings theme_background_url) replaces this drawn stand-in. */\n  --gp-band: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000' preserveAspectRatio='xMidYMid slice'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23c9dcec'/%3E%3Cstop offset='0.55' stop-color='%23e9eef0'/%3E%3Cstop offset='1' stop-color='%23f3eedc'/%3E%3C/linearGradient%3E%3ClinearGradient id='far' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%239fb6b4'/%3E%3Cstop offset='1' stop-color='%23b9c9b8'/%3E%3C/linearGradient%3E%3ClinearGradient id='mid' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2393b37a'/%3E%3Cstop offset='1' stop-color='%237fa266'/%3E%3C/linearGradient%3E%3ClinearGradient id='near' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%238fae63'/%3E%3Cstop offset='1' stop-color='%236d8e4c'/%3E%3C/linearGradient%3E%3ClinearGradient id='gold' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23d6c48e'/%3E%3Cstop offset='1' stop-color='%23b8a46a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='1000' fill='url(%23sky)'/%3E%3Cpath d='M0 470 C 180 400 340 430 520 395 S 860 340 1040 380 S 1380 350 1600 400 L1600 1000 L0 1000Z' fill='url(%23far)' opacity='0.85'/%3E%3Cpath d='M0 560 C 220 500 420 540 640 505 S 1010 470 1220 520 S 1480 500 1600 520 L1600 1000 L0 1000Z' fill='url(%23mid)'/%3E%3Cpath d='M0 640 C 260 600 480 650 760 615 S 1220 590 1600 650 L1600 1000 L0 1000Z' fill='url(%23gold)' opacity='0.9'/%3E%3Cpath d='M0 735 C 300 690 620 760 920 720 S 1380 700 1600 745 L1600 1000 L0 1000Z' fill='url(%23near)'/%3E%3Cg stroke='%235f6f4a' stroke-width='3' opacity='0.55'%3E%3Cline x1='0' y1='708' x2='1600' y2='676'/%3E%3Cline x1='0' y1='728' x2='1600' y2='696'/%3E%3Cg stroke-width='4'%3E%3Cline x1='80' y1='690' x2='80' y2='740'/%3E%3Cline x1='260' y1='686' x2='260' y2='736'/%3E%3Cline x1='440' y1='683' x2='440' y2='733'/%3E%3Cline x1='620' y1='679' x2='620' y2='729'/%3E%3Cline x1='800' y1='676' x2='800' y2='726'/%3E%3Cline x1='980' y1='672' x2='980' y2='722'/%3E%3Cline x1='1160' y1='669' x2='1160' y2='719'/%3E%3Cline x1='1340' y1='665' x2='1340' y2='715'/%3E%3Cline x1='1520' y1='662' x2='1520' y2='712'/%3E%3C/g%3E%3C/g%3E%3Cg fill='%235d7a4a' opacity='0.8'%3E%3Cellipse cx='1290' cy='505' rx='38' ry='44'/%3E%3Crect x='1286' y='530' width='7' height='30' fill='%235a4a36'/%3E%3Cellipse cx='1340' cy='512' rx='26' ry='31'/%3E%3Crect x='1337' y='530' width='6' height='24' fill='%235a4a36'/%3E%3Cellipse cx='300' cy='530' rx='30' ry='36'/%3E%3Crect x='297' y='552' width='6' height='24' fill='%235a4a36'/%3E%3C/g%3E%3C/svg%3E\");\n  /* Set only by a theme (Settings theme_*): --gp-button and --gp-heading-font; their fallbacks are the standard look. */\n}\n\n* { box-sizing: border-box; }\n\nhtml { -webkit-text-size-adjust: 100%; }\n\nbody {\n  position: relative;\n  display: flow-root; /* the page's top margin stays inside body, so the band starts at the very top */\n  margin: 0;\n  font-family: var(--gp-font);\n  color: var(--gp-ink);\n  background-color: var(--gp-page);\n  line-height: 1.5;\n  min-height: 100vh;\n}\n/* The picture as a band across the top (taller on a computer); plain paper below it. */\nbody::before {\n  content: '';\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 300px;\n  background-image: var(--gp-band);\n  background-position: center;\n  background-size: cover;\n  background-repeat: no-repeat;\n  z-index: 0;\n}\n@media (min-width: 900px) {\n  body::before { height: 380px; }\n}\n\n::selection { background: rgba(201, 184, 130, 0.45); color: var(--gp-heading); }\n:focus-visible { outline: 3px solid var(--gp-link); outline-offset: 2px; border-radius: 4px; }\n\n.gp-wrap {\n  position: relative;\n  z-index: 1;\n  max-width: 760px;\n  margin: 110px auto 0;\n  padding: 1.5rem 1.25rem 2rem;\n  background: var(--gp-paper);\n  box-shadow: 0 1px 0 var(--gp-line), 0 18px 40px rgba(29, 53, 87, 0.08);\n}\n.gp-wrap.gp-wide { max-width: 760px; }\n\n.gp-head { text-align: center; margin-bottom: 1.25rem; }\n.gp-ward { font-size: 0.9rem; color: var(--gp-muted); letter-spacing: 0.02em; margin: 0 0 0.15rem; }\nh1, h2, h3 { font-family: var(--gp-heading-font, var(--gp-font)); color: var(--gp-heading); line-height: 1.25; text-wrap: balance; }\nh1 { font-size: 1.6rem; margin: 0.2rem 0 0; letter-spacing: -0.005em; }\nh2 {\n  font-size: 1.25rem;\n  font-weight: normal;\n  margin: 1.5rem 0 0.7rem;\n  padding-bottom: 0.3rem;\n  border-bottom: 1px solid var(--gp-heading);\n}\nh3 { font-size: 1.04rem; margin: 0.1rem 0 0.2rem; }\np { margin: 0.4rem 0; }\n\na { color: var(--gp-link); overflow-wrap: anywhere; text-underline-offset: 0.18em; }\n\n/* Items sit between thin rules, not in boxes. */\n.gp-card {\n  display: block;\n  border-top: 1px solid var(--gp-line);\n  padding: 0.85rem 0;\n  margin: 0;\n}\na.gp-card { text-decoration: none; color: inherit; }\na.gp-card:hover, a.gp-card:focus { background: rgba(29, 53, 87, 0.03); }\na.gp-card h3 { color: var(--gp-heading); }\n\n.gp-meta { font-size: 0.88rem; color: var(--gp-muted); margin: 0.15rem 0; }\n.gp-note { white-space: pre-wrap; margin: 0.4rem 0; }\n.gp-aud { font-size: 0.88rem; color: var(--gp-heading); margin: 0.1rem 0; }\n.gp-cat { display: flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gp-gold-deep); margin: 0; }\n.gp-cat-icon { text-transform: none; }\n.gp-w { color: var(--gp-gold-deep); }\n.gp-num { font-variant-numeric: tabular-nums; }\n\n/* How full: a hairline bar and the count. */\n.gp-fill { display: flex; align-items: center; gap: 0.6rem; margin-top: 0.45rem; font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-bar { flex: 1; height: 3px; background: var(--gp-line); overflow: hidden; margin: 0.45rem 0 0.2rem; }\n.gp-fill .gp-bar { margin: 0; }\n.gp-bar > span { display: block; height: 100%; background: var(--gp-bar); }\n.gp-count { font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-filled { color: var(--gp-good); display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.9rem; margin: 0.35rem 0 0; }\n.gp-full { opacity: 0.75; }\n\n/* Icons: one stroke family, drawn by GP.icon. */\n.gp-ic { width: 1.1em; height: 1.1em; flex: none; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vertical-align: -0.18em; }\n\n/* Buttons: navy filled for the main action, white with a navy outline for the rest, red outline for\n   Remove, Decline and Cancel. Never under 44px. */\n.gp-btn, button {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.4rem;\n  min-height: 44px;\n  padding: 0.5rem 1rem;\n  border-radius: 4px;\n  border: 1px solid var(--gp-button, var(--gp-heading));\n  background: var(--gp-button, var(--gp-heading));\n  color: #ffffff;\n  font: inherit;\n  font-size: 0.95rem;\n  cursor: pointer;\n  text-decoration: none;\n  margin: 0.2rem 0.3rem 0.2rem 0;\n}\n.gp-btn.gp-light, button.gp-light { background: var(--gp-card); color: var(--gp-button, var(--gp-heading)); }\n.gp-btn.gp-danger, button.gp-danger { background: var(--gp-card); color: var(--gp-warn); border-color: var(--gp-warn); }\n.gp-btn.gp-sm, button.gp-sm { padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-btn[aria-pressed='true'], button[aria-pressed='true'] { background: var(--gp-button, var(--gp-heading)); color: #ffffff; }\nbutton:disabled { opacity: 0.5; cursor: default; }\n/* 2.9.2: a control waiting on the portal (GP.busy): greyed but readable, a turning ring, a working label. */\n.gp-busy, button.gp-busy:disabled { cursor: progress; }\nbutton.gp-busy:disabled { opacity: 0.75; }\n.gp-spin { display: inline-block; width: 0.9em; height: 0.9em; margin: 0 0.45em -0.1em 0; border: 2px solid currentColor; border-right-color: transparent; border-radius: 999px; vertical-align: baseline; box-sizing: border-box; animation: gp-spin 0.8s linear infinite; }\n.gp-sw + .gp-spin, input + .gp-spin, select + .gp-spin { margin: 0 0 -0.1em 0.45em; color: var(--gp-muted); }\n@keyframes gp-spin { to { transform: rotate(360deg); } }\n.gp-icbtn .gp-spin { margin: 0; width: 1.1em; height: 1.1em; }\n.gp-block { display: flex; width: 100%; margin-right: 0; }\n\n/* Fields */\nlabel { display: block; font-size: 0.9rem; margin: 0.7rem 0 0.25rem; color: var(--gp-heading); }\ninput[type='text'], input[type='email'], input[type='number'], input[type='date'], input[type='time'], input[type='search'], select, textarea {\n  width: 100%;\n  min-height: 44px;\n  padding: 0.5rem 0.65rem;\n  border: 1px solid var(--gp-line-strong);\n  border-radius: 4px;\n  font: inherit;\n  background: #ffffff;\n  color: var(--gp-ink);\n  caret-color: var(--gp-heading);\n}\ninput:focus, select:focus, textarea:focus { outline: none; border-color: var(--gp-link); box-shadow: 0 0 0 3px rgba(74, 111, 165, 0.22); }\ntextarea { min-height: 88px; resize: vertical; }\n.gp-check { display: flex; align-items: center; gap: 0.5rem; margin: 0.35rem 0; font-size: 0.95rem; min-height: 44px; }\n.gp-check input { width: 22px; height: 22px; accent-color: var(--gp-heading); }\n.gp-row { display: flex; flex-wrap: wrap; gap: 0.6rem; }\n.gp-row > * { flex: 1 1 140px; }\nfieldset { border: 0; padding: 0; margin: 0 0 1rem; min-width: 0; }\nlegend { font-size: 0.9rem; color: var(--gp-heading); margin-bottom: 0.4rem; padding: 0; }\n.gp-hint { font-size: 0.84rem; color: var(--gp-muted); margin: 0.2rem 0 0; }\n\n.gp-error { color: var(--gp-warn); font-size: 0.88rem; margin: 0.25rem 0; }\n.gp-ok { display: flex; gap: 0.6rem; align-items: flex-start; background: var(--gp-good-bg); border: 1px solid var(--gp-good-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-ok > .gp-ic { color: var(--gp-good); width: 1.4em; height: 1.4em; }\n.gp-alert { background: var(--gp-warn-bg); border: 1px solid var(--gp-warn-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-muted { color: var(--gp-muted); }\n.gp-loading { color: var(--gp-muted); text-align: center; padding: 1.5rem 0; }\n.gp-hidden { display: none !important; }\n.gp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.gp-center { text-align: center; }\n.gp-tag { font-size: 0.78rem; padding: 0.1rem 0.5rem; border-radius: 4px; background: var(--gp-soft); border: 1px solid var(--gp-line); color: var(--gp-muted); white-space: nowrap; }\n\n/* Status: a ringed icon and a coloured word, never colour alone. */\n.gp-chip { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.84rem; line-height: 1; white-space: nowrap; }\n.gp-chip .gp-ic { width: 1.25em; height: 1.25em; padding: 2px; border: 1.5px solid currentColor; border-radius: 999px; stroke-width: 3; }\n.gp-chip-ok { color: var(--gp-good); }\n.gp-chip-leader { color: var(--gp-heading); }\n.gp-chip-wait { color: var(--gp-wait); }\n.gp-chip-email { color: var(--gp-mail); }\n.gp-chip-bad { color: var(--gp-warn); }\n.gp-chip-neutral { color: var(--gp-muted); }\n\n/* ---------- Service Opportunities ---------- */\n.gp-filters { display: flex; gap: 0.4rem; overflow-x: auto; margin: 0 0 1rem; padding-bottom: 2px; scrollbar-width: none; }\n.gp-filters button { flex: none; margin: 0; }\n.gp-pair { display: grid; grid-template-columns: 1fr; gap: 0 1.25rem; }\n.gp-pair > .gp-section { min-width: 0; }\n@media (min-width: 720px) {\n  .gp-pair { grid-template-columns: 1fr 1fr; }\n}\n.gp-section { margin: 0 0 1.5rem; }\n.gp-section > h2 { margin-top: 0.5rem; }\n.gp-section > .gp-sub { margin: -0.4rem 0 0.6rem; font-size: 0.86rem; color: var(--gp-muted); }\na.gp-opp { display: grid; grid-template-columns: 3.6rem 1fr; gap: 0.9rem; align-items: start; }\n.gp-opp-body { min-width: 0; }\n/* Date tile: WED / 2 / Dec */\n.gp-tile { display: block; text-align: center; border-right: 1px solid var(--gp-line); padding-right: 0.6rem; line-height: 1.1; }\n.gp-tile-dow { display: block; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gp-gold-deep); }\n.gp-tile-day { display: block; font-size: 1.5rem; color: var(--gp-heading); }\n.gp-tile-mon { display: block; font-size: 0.72rem; color: var(--gp-muted); }\na.gp-offer { display: flex; align-items: center; justify-content: center; gap: 0.4rem; text-align: center; color: var(--gp-heading); padding: 0.75rem 1rem; margin: 0 0 1rem; }\n.gp-offer strong { font-weight: normal; }\n.gp-more { text-align: center; margin-top: 1.5rem; }\n\n/* ---------- Service Requests ---------- */\n.gp-lede { text-align: center; max-width: 46ch; margin: -0.5rem auto 1rem; }\n.gp-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.7rem; }\na.gp-htile { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; text-align: center; min-height: 130px; padding: 1rem 0.6rem; border: 1px solid var(--gp-line); color: var(--gp-heading); text-decoration: none; background: transparent; }\na.gp-htile:hover, a.gp-htile:focus { background: rgba(29, 53, 87, 0.03); }\n.gp-htile .gp-icon { font-size: 2.2rem; line-height: 1; color: var(--gp-gold-deep); }\n.gp-htile strong { font-weight: normal; }\n\n/* ---------- Sign up ---------- */\n.gp-signup > h2 { font-size: 1.02rem; font-weight: bold; margin: 1.25rem 0 0.4rem; padding: 0; border: 0; }\n.gp-choice { display: flex; align-items: center; gap: 0.7rem; min-height: 52px; padding: 0.5rem 0.75rem; margin: 0 0 0.4rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; background: var(--gp-card); color: var(--gp-ink); cursor: pointer; font-size: 1rem; }\n.gp-choice input { width: 22px; height: 22px; accent-color: var(--gp-heading); flex: none; margin: 0; }\n.gp-choice-t { flex: 1; min-width: 0; }\n.gp-choice-open { margin-left: auto; font-size: 0.82rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-choice-on, .gp-choice:has(input:checked) { border-color: var(--gp-heading); box-shadow: 0 0 0 1px var(--gp-heading) inset; }\n.gp-choice-off { opacity: 0.55; cursor: default; background: var(--gp-soft); }\n.gp-seg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; }\n.gp-seg2 .gp-choice { margin: 0; }\n.gp-rolenote { font-size: 0.84rem; color: var(--gp-muted); margin: -0.2rem 0 0.5rem 2.6rem; }\n\n/* ---------- Confirm and My sign-ups ---------- */\n.gp-what h3 { margin: 0; }\n.gp-result h3 { margin: 0; color: var(--gp-heading); }\n.gp-private { margin-top: 0.5rem; padding: 0.6rem 0.75rem; border-radius: 4px; background: var(--gp-gold-wash); border: 1px solid #e8dcb6; font-size: 0.92rem; }\n.gp-private .gp-ic { color: var(--gp-gold-deep); }\n\n/* ---------- Leader page (Meadow layout, Hymnal look) ---------- */\n.gp-wrap.gp-app { max-width: 560px; padding: 0 0 96px; min-height: calc(100vh - 110px); }\n.gp-signin { padding: 1.5rem 1.25rem 0; }\n.gp-appbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 0.5rem; min-height: 60px; padding: 0.5rem 0.5rem 0.5rem 1rem; background: rgba(252, 252, 250, 0.97); border-bottom: 1px solid var(--gp-heading); }\n.gp-appbar-t { flex: 1; min-width: 0; }\n.gp-appbar-t .gp-ward { margin: 0; font-size: 0.78rem; }\n.gp-appbar-t .gp-who { margin: 0; font-size: 0.75rem; color: var(--gp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-appbar h1 { font-size: 1.25rem; font-weight: normal; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-icbtn { width: 44px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 4px; border: 0; background: transparent; color: var(--gp-heading); display: inline-grid; place-items: center; flex: none; }\n.gp-icbtn:hover { background: var(--gp-soft); }\n.gp-icbtn .gp-ic { width: 1.35em; height: 1.35em; }\n.gp-pad { padding: 1rem; }\n.gp-seclabel { font-size: 1.2rem; margin: 0.4rem 0 0.6rem; padding: 0; border: 0; }\n\n/* Tabs along the bottom */\n.gp-tabs { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 15; display: flex; align-items: flex-end; background: var(--gp-paper); border-top: 1px solid var(--gp-heading); padding: 0.3rem 0.25rem calc(0.4rem + env(safe-area-inset-bottom)); }\n.gp-tabs button { position: relative; flex: 1 1 0; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; min-height: 54px; justify-content: center; border: 0; background: none; font-size: 0.72rem; color: var(--gp-muted); padding: 0.2rem 0; margin: 0; border-radius: 0; }\n.gp-tabs button .gp-ic { width: 1.45em; height: 1.45em; }\n.gp-tabs button[aria-current='page'] { color: var(--gp-heading); background: none; }\n.gp-tabs button[aria-current='page']::before { content: ''; position: absolute; top: -5px; left: 25%; right: 25%; height: 2px; background: var(--gp-heading); }\n.gp-tabs .gp-tab-new { color: var(--gp-heading); }\n.gp-plus { width: 52px; height: 52px; border-radius: 8px; background: var(--gp-button, var(--gp-heading)); color: #ffffff; display: grid; place-items: center; margin-top: -24px; border: 3px solid var(--gp-paper); }\n.gp-pip { position: absolute; top: 2px; left: calc(50% + 6px); min-width: 19px; height: 19px; border-radius: 999px; background: var(--gp-wait-bg); color: var(--gp-wait); border: 1px solid var(--gp-wait-line); font-size: 0.7rem; display: grid; place-items: center; padding: 0 4px; }\n\n/* Opportunity list */\nbutton.gp-pcard { display: block; width: 100%; text-align: left; font-size: 1rem; color: var(--gp-ink); background: transparent; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; padding: 0.85rem 0; margin: 0; }\n/* 2.10: the list this device kept, shown while the page updates (nothing on it can be pressed). */\ndiv.gp-pcard.gp-stale { display: block; color: var(--gp-ink); border-top: 1px solid var(--gp-line); padding: 0.85rem 0; opacity: 0.7; }\n.gp-updating { color: var(--gp-muted); font-size: 0.9rem; margin: 0 0 0.4rem; }\n/* 2.10: the quiet Leader sign-in link at the foot of the Service Opportunities page. */\n.gp-leader-in-wrap { text-align: center; font-size: 0.85rem; margin: 1.6rem 0 0; }\n.gp-leader-in { color: var(--gp-muted); }\nbutton.gp-pcard:hover { background: rgba(29, 53, 87, 0.03); }\n.gp-pcard-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-pcard-h strong { font-weight: normal; color: var(--gp-heading); font-size: 1.03rem; }\n.gp-st { font-size: 0.78rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-st-open { color: var(--gp-good); }\n.gp-next { display: flex; align-items: center; gap: 0.4rem; margin-top: 0.35rem; font-size: 0.9rem; }\n.gp-next .gp-ic { color: var(--gp-gold-deep); }\n.gp-banner { position: relative; display: block; width: 100%; text-align: left; background: var(--gp-wait-bg); border: 1px solid var(--gp-wait-line); color: var(--gp-wait); border-radius: 4px; padding: 0.75rem 0.9rem; margin: 0 0 1rem; font-size: 1rem; }\n.gp-banner strong { font-weight: normal; }\n.gp-banner span { display: block; font-size: 0.86rem; margin-top: 0.2rem; padding-right: 1.5rem; }\n.gp-banner > .gp-ic { position: absolute; right: 0.75rem; top: 0.9rem; }\n\n/* Post screen */\n.gp-sum { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0 0 0.7rem; }\n.gp-linkrow { display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0.3rem 0.3rem 0.75rem; border: 1px solid var(--gp-line); border-radius: 4px; margin-bottom: 1rem; font-size: 0.88rem; }\n.gp-linkrow a { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-linkrow button { margin: 0; }\n.gp-strip { display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.15rem 0 0.6rem; margin: 0 0 0.6rem; scrollbar-width: none; }\n.gp-strip button { flex: none; width: 62px; min-height: 64px; padding: 0.35rem 0; margin: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: var(--gp-card); color: var(--gp-heading); display: flex; flex-direction: column; align-items: center; gap: 0.05rem; line-height: 1.15; }\n.gp-strip button.gp-all { width: auto; padding: 0 0.9rem; font-size: 0.86rem; }\n.gp-strip .gp-sw-w { font-size: 0.72rem; color: var(--gp-gold-deep); text-transform: uppercase; letter-spacing: 0.05em; }\n.gp-strip .gp-sw-d { font-size: 1.2rem; }\n.gp-strip .gp-sw-m { font-size: 0.7rem; color: var(--gp-muted); }\n.gp-strip .gp-sw-f { width: 8px; height: 8px; border-radius: 999px; margin-top: 0.1rem; background: #d9a43a; }\n.gp-strip .gp-sw-f.gp-sw-ok { background: var(--gp-good); }\n.gp-strip button[aria-pressed='true'] { background: var(--gp-heading); border-color: var(--gp-heading); color: #ffffff; }\n.gp-strip button[aria-pressed='true'] .gp-sw-w, .gp-strip button[aria-pressed='true'] .gp-sw-m { color: #e8dcb6; }\n.gp-dayhead { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; border-bottom: 1px solid var(--gp-heading); padding-bottom: 0.3rem; margin: 0.8rem 0 0.4rem; }\n.gp-dayhead h2 { font-size: 1.2rem; margin: 0; padding: 0; border: 0; }\n.gp-role { margin: 0.5rem 0 0.9rem; }\n.gp-role-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-role-h strong { font-weight: normal; color: var(--gp-heading); }\n.gp-role-c { font-size: 0.84rem; color: var(--gp-wait); white-space: nowrap; font-variant-numeric: tabular-nums; }\n.gp-role-c.gp-role-ok { color: var(--gp-good); }\n/* One line per person: name, status, then the buttons (Approve, Decline, Remove, Cancel this date).\n   On a phone the buttons wrap under the name. */\n.gp-person { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.6rem; padding: 0.55rem 0; border-top: 1px solid var(--gp-line); }\n.gp-person > :first-child { flex: 0 1 auto; min-width: 0; }\n.gp-bring { flex-basis: 100%; font-size: 0.84rem; color: var(--gp-muted); margin-top: -0.2rem; }\n.gp-actions { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-left: auto; max-width: 100%; }\n.gp-actions button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; white-space: nowrap; }\n@media (max-width: 559px) {\n  .gp-actions { flex-basis: 100%; margin-left: 0; }\n}\n\n/* Bottom sheet (•••) */\n.gp-scrim { position: fixed; inset: 0; background: rgba(29, 53, 87, 0.35); z-index: 30; }\n.gp-sheet { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 31; background: #ffffff; border-radius: 6px 6px 0 0; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.16); padding: 0.5rem 1rem calc(1rem + env(safe-area-inset-bottom)); max-height: 92vh; overflow: auto; animation: gp-up 0.3s cubic-bezier(0.16, 1, 0.3, 1); }\n@keyframes gp-up { from { transform: translate(-50%, 100%); } to { transform: translate(-50%, 0); } }\n.gp-grab { width: 40px; height: 5px; border-radius: 5px; background: var(--gp-line-strong); margin: 0.2rem auto 0.7rem; }\n.gp-sheet h2 { font-size: 1rem; margin: 0 0 0.3rem; padding: 0; border: 0; }\n.gp-opt { display: flex; align-items: center; justify-content: flex-start; gap: 0.75rem; width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; background: none; color: var(--gp-heading); text-align: left; padding: 0 0.25rem; margin: 0; }\n.gp-opt.gp-red { color: var(--gp-warn); }\n\n/* Six tabs (2.7 Forms): smaller labels that may wrap, so they fit a phone. */\n.gp-tabs.gp-tabs-6 button { font-size: 0.62rem; letter-spacing: -0.01em; min-width: 0; line-height: 1.15; text-align: center; hyphens: auto; }\n.gp-tabs.gp-tabs-6 .gp-plus { width: 46px; height: 46px; }\n\n/* Forms tab (2.7, decision 29): each request form with Copy link and QR code; the large code. */\n.gp-form-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem; }\n.gp-form-name { display: flex; align-items: center; gap: 0.6rem; min-width: 0; flex: 1 1 14rem; color: var(--gp-heading); }\n.gp-form-name strong { font-weight: normal; font-size: 1.02rem; overflow-wrap: anywhere; }\n.gp-form-icon { flex: none; font-size: 1.5rem; line-height: 1; }\n.gp-form-name .gp-ic { flex: none; width: 1.5rem; height: 1.5rem; color: var(--gp-gold-deep); }\n.gp-form-acts { display: flex; gap: 0.5rem; flex: none; }\n.gp-form-acts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-form-off { margin: 0; flex: 1 1 100%; font-size: 0.9rem; }\n.gp-forms-hint { border-top: 1px solid var(--gp-line); padding-top: 0.85rem; margin-top: 0; }\n.gp-qrview { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(420px, calc(100% - 2rem)); max-height: calc(100vh - 2rem); overflow: auto; z-index: 31; background: #ffffff; border-radius: 6px; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.2); padding: 1rem; text-align: center; }\n.gp-qrview h2 { font-size: 1.1rem; margin: 0 0 0.6rem; padding: 0; border: 0; }\n.gp-qrbox { margin: 0 auto; width: min(300px, 100%); }\n.gp-qr { display: block; width: 100%; height: auto; image-rendering: pixelated; }\n.gp-qrlink { font-size: 0.85rem; color: var(--gp-muted); overflow-wrap: anywhere; margin: 0.5rem 0 0.8rem; }\n.gp-qracts { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }\n.gp-qracts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-qrnote { margin-top: 0.7rem; }\n\n/* Full-screen form (New and Edit) */\n.gp-form-screen { background: var(--gp-paper); }\n.gp-blk { margin: 0 1rem 1rem; padding-top: 1rem; border-top: 1px solid var(--gp-line); }\n.gp-blk:first-of-type { border-top: 0; }\n.gp-blk > h2 { margin: 0 0 0.75rem; border: 0; padding: 0; font-size: 1.2rem; }\n.gp-segc { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--gp-soft); border: 1px solid var(--gp-line); border-radius: 4px; padding: 3px; gap: 3px; margin-bottom: 1rem; }\n.gp-segc button { min-height: 44px; margin: 0; border: 0; border-radius: 2px; background: none; font-size: 0.9rem; color: var(--gp-heading); padding: 0 0.3rem; }\n.gp-segc button[aria-checked='true'] { background: #ffffff; outline: 1px solid var(--gp-heading); color: var(--gp-heading); }\n.gp-sentence { font-size: 1.05rem; color: var(--gp-ink); margin: 0.4rem 0; }\n.gp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.3rem; margin: 0.3rem 0 0.6rem; }\n.gp-days button { min-height: 44px; margin: 0; padding: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: #ffffff; font-size: 0.86rem; color: var(--gp-heading); }\n.gp-days button[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-range { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }\n.gp-range label { margin-top: 0.2rem; }\n.gp-range > *, .gp-range input { min-width: 0; }\n.gp-weeks { margin-top: 0.75rem; }\n.gp-wk { margin-bottom: 0.6rem; }\n.gp-wk h3 { font-size: 0.82rem; color: var(--gp-muted); margin: 0 0 0.25rem; }\n.gp-drow { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; min-height: 48px; border-top: 1px solid var(--gp-line); gap: 0 0.5rem; }\n.gp-drow-t b { font-weight: normal; color: var(--gp-gold-deep); display: inline-block; width: 2.6rem; }\n.gp-drow.gp-off .gp-drow-t { color: #9aa3ae; text-decoration: line-through; }\n.gp-drow-r { display: inline-flex; align-items: center; gap: 0.5rem; }\n.gp-drow-own { flex-basis: 100%; margin: 0 0 0.6rem; padding: 0.4rem 0 0 0.75rem; border-left: 2px solid var(--gp-accent); }\n.gp-linkish { background: none; border: 0; padding: 0 0.25rem; margin: 0; min-height: 44px; font-size: 0.88rem; color: var(--gp-link); text-decoration: underline; text-underline-offset: 0.18em; }\n.gp-sw { position: relative; width: 50px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 0; background: transparent; border: 0; flex: none; }\n.gp-sw::before { content: ''; position: absolute; top: 7px; left: 0; width: 50px; height: 30px; border-radius: 999px; background: var(--gp-line-strong); transition: background 0.2s; }\n.gp-sw::after { content: ''; position: absolute; top: 10px; left: 3px; width: 24px; height: 24px; border-radius: 999px; background: #ffffff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); transition: transform 0.2s; }\n.gp-sw[aria-checked='true']::before { background: var(--gp-good); }\n.gp-sw[aria-checked='true']::after { transform: translateX(20px); }\n.gp-cal { max-width: 360px; user-select: none; }\n.gp-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; }\n.gp-cal-head strong { color: var(--gp-heading); font-weight: normal; }\n.gp-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }\n.gp-cal-dow { font-size: 0.74rem; text-align: center; color: var(--gp-muted); padding: 0.2rem 0; }\n.gp-cal-day { position: relative; aspect-ratio: 1 / 1; min-height: 44px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; font-size: 0.92rem; color: var(--gp-ink); font-variant-numeric: tabular-nums; }\n.gp-cal-day:hover { background: var(--gp-soft); border-color: var(--gp-line); }\n.gp-cal-day.gp-past { color: #a3acb8; text-decoration: line-through; }\n.gp-cal-day.gp-today { border-color: var(--gp-accent); }\n.gp-cal-day[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-dots { position: absolute; left: 50%; bottom: 4px; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 999px; background: var(--gp-gold-deep); }\n.gp-cal-day[aria-pressed='true'] .gp-dots { background: #ffffff; }\n.gp-kdot { display: inline-block; width: 7px; height: 7px; border-radius: 999px; background: var(--gp-gold-deep); vertical-align: 0.1em; margin-right: 0.2rem; }\n.gp-rrow { padding: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-rrow:first-child { border-top: 0; padding-top: 0; }\n.gp-stepper { display: inline-flex; align-items: center; border: 1px solid var(--gp-line-strong); border-radius: 4px; overflow: hidden; }\n.gp-stepper button { width: 44px; height: 44px; margin: 0; padding: 0; border: 0; border-radius: 0; background: #ffffff; color: var(--gp-heading); font-size: 1.2rem; }\n.gp-stepper input[type='number'] { width: 3.4rem; border: 0; border-radius: 0; text-align: center; padding: 0.3rem; }\n.gp-aud-pick { display: flex; flex-wrap: wrap; gap: 0.4rem; }\n.gp-aud-pick label { display: inline-flex; align-items: center; gap: 0.45rem; margin: 0; padding: 0.35rem 0.75rem 0.35rem 0.5rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; min-height: 44px; cursor: pointer; background: #ffffff; }\n.gp-aud-pick input { width: 20px; height: 20px; accent-color: var(--gp-heading); }\n.gp-savebar { position: sticky; bottom: 0; z-index: 12; display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.7rem 1rem calc(0.7rem + env(safe-area-inset-bottom)); background: rgba(252, 252, 250, 0.98); border-top: 1px solid var(--gp-heading); }\n.gp-savebar button { flex: 1 1 8rem; margin: 0; }\n.gp-errlist { margin: 0.4rem 0 0; padding-left: 1.1rem; color: var(--gp-warn); font-size: 0.88rem; }\n\n/* Waiting for approval */\n.gp-wcard { padding: 0.9rem 0; border-top: 1px solid var(--gp-line); }\n.gp-wcard ul { list-style: none; margin: 0.45rem 0 0.75rem; padding: 0; }\n.gp-wcard li { font-size: 0.9rem; padding: 0.2rem 0; }\n.gp-split { display: grid; grid-template-columns: 1.3fr 1fr; gap: 0.5rem; }\n.gp-split button { margin: 0; }\n\n/* Volunteers */\n.gp-vrow2 { display: flex; align-items: center; gap: 0.6rem; margin: 0.6rem 0 0.2rem; }\n.gp-vfilters { display: flex; gap: 0.3rem; overflow-x: auto; flex: 1; min-width: 0; scrollbar-width: none; padding-bottom: 2px; }\n.gp-vfilters button { flex: none; margin: 0; font-size: 0.84rem; padding: 0 0.75rem; }\n.gp-vsort { display: flex; align-items: center; gap: 0.35rem; color: var(--gp-muted); white-space: nowrap; flex: none; margin: 0; font-size: 0.86rem; }\n.gp-vsort select { width: auto; }\n.gp-vrow { padding: 0.65rem 0; border-top: 1px solid var(--gp-line); }\n.gp-vtop { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.55rem; }\n.gp-vname { color: var(--gp-heading); font-size: 1rem; }\n.gp-vacts { margin-left: auto; display: inline-flex; gap: 0.3rem; flex-wrap: wrap; }\n.gp-vacts button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-vmeta { font-size: 0.84rem; color: var(--gp-muted); margin-top: 0.2rem; }\n.gp-vmail { color: var(--gp-ink); }\n.gp-vkids { list-style: none; margin: 0.35rem 0 0 0.9rem; padding: 0; }\n.gp-vkids li { display: flex; align-items: center; gap: 0.35rem; font-size: 0.92rem; padding: 0.15rem 0; }\n.gp-vkids .gp-ic { color: var(--gp-gold-deep); }\n@media (max-width: 559px) {\n  .gp-vrow2 { flex-direction: column; align-items: stretch; }\n  .gp-vsort { justify-content: flex-end; }\n}\n.gp-preapprove { margin-top: 1.25rem; padding-top: 0.75rem; border-top: 1px solid var(--gp-heading); }\n\n/* ---------- 2.6 meals (decision 28): category picture, meal block, progress ---------- */\n/* A fixed box, so the page doesn't jump while the picture loads. */\n.gp-pic { overflow: hidden; background: var(--gp-soft); border-radius: 4px; }\n.gp-pic img { display: block; width: 100%; height: 100%; object-fit: cover; }\n.gp-pic-top { aspect-ratio: 4 / 1; margin: 0 0 0.9rem; }\n.gp-pic-thumb { width: 72px; height: 72px; flex: none; }\n/* 2.10.2 (decision 36): the square comes from the drawing, about a fifth of the way in. */\n.gp-pic-thumb img { object-position: 20% center; }\na.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 72px; }\n@media (max-width: 400px) {\n  a.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 56px; }\n  .gp-pic-thumb { width: 56px; height: 56px; }\n}\n.gp-meal { margin: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-meal-row { display: grid; grid-template-columns: minmax(7.5rem, auto) 1fr; gap: 0.2rem 0.8rem; padding: 0.45rem 0; border-bottom: 1px solid var(--gp-line); font-size: 0.95rem; }\n.gp-meal-k { color: var(--gp-muted); font-size: 0.86rem; }\n.gp-meal-v { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }\n/* 2.10.2 (Sam): the Allergies row is gold, with a darker label (5.52:1) and a gold border, this block only. */\n.gp-meal-row.gp-allergy { background: #f2d884; border: 1px solid #c9a74a; border-radius: 4px; padding: 0.55rem 0.7rem; margin: 0.4rem 0; }\n.gp-allergy .gp-meal-k { display: inline-flex; align-items: center; gap: 0.35rem; color: #8a3a20; font-weight: bold; font-size: 0.92rem; }\n.gp-allergy .gp-meal-v { color: var(--gp-ink); font-weight: bold; }\n@media (max-width: 400px) {\n  .gp-meal-row { grid-template-columns: 1fr; }\n}\n.gp-progress { margin: 0.8rem 0; }\n.gp-progress > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; color: var(--gp-heading); }\n.gp-prow { display: flex; align-items: flex-start; gap: 0.6rem; min-height: 44px; padding: 0.45rem 0; border-top: 1px solid var(--gp-line); margin: 0; }\n.gp-prow input { width: 22px; height: 22px; accent-color: var(--gp-good); flex: none; margin: 0.1rem 0 0; }\n.gp-prow .gp-ic { color: var(--gp-good); flex: none; }\n.gp-prow-by { display: block; font-size: 0.82rem; color: var(--gp-muted); }\n.gp-prow-box { display: inline-block; width: 1em; height: 1em; margin: 0.25rem 0.2rem 0; border: 1.5px solid var(--gp-line-strong); border-radius: 3px; flex: none; }\n.gp-reqnote { margin: 0 1rem 0.5rem; padding: 0.7rem 0.9rem; background: var(--gp-gold-wash); border-left: 3px solid var(--gp-accent); border-radius: 4px; font-size: 0.92rem; }\n.gp-reqnote .gp-note { margin: 0; }\n.gp-showrow { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; min-height: 48px; border-top: 1px solid var(--gp-line); border-bottom: 1px solid var(--gp-line); margin: 0.6rem 0; }\n.gp-nodates { margin: 0.8rem 0; padding: 0.8rem 1rem; border: 1px dashed var(--gp-line-strong); border-radius: 4px; }\n.gp-nodates button { margin: 0.5rem 0 0; }\n\n.gp-footer {\n  position: relative;\n  z-index: 1;\n  max-width: 560px;\n  margin: 1rem auto 1.25rem;\n  padding: 0.35rem 1rem;\n  font-size: 0.78rem;\n  color: var(--gp-muted);\n  text-align: center;\n}\n.gp-footer p { margin: 0.3rem 0; }\n.gp-app ~ .gp-footer { margin-bottom: 96px; }\n\n@media (max-width: 559px) {\n  /* Phones: a shorter band, so the part above the page shows the whole picture, not just sky. */\n  body::before { height: 180px; }\n  .gp-wrap { margin-top: 140px; padding: 1.25rem 1rem 1.5rem; }\n  .gp-wrap.gp-app { margin-top: 72px; }\n  h1 { font-size: 1.4rem; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * { transition: none !important; animation: none !important; }\n}\n@media (prefers-reduced-motion: reduce) {\n  /* No turning: a still, dotted ring says the same thing. */\n  .gp-spin { animation: none; border-style: dotted; border-right-color: currentColor; }\n}\n\n/* Print: no band, no tabs or buttons, black ink. */\n@media print {\n  body { background: #ffffff; color: #000000; }\n  body::before, .gp-tabs, .gp-filters, .gp-savebar, .gp-sheet, .gp-scrim, .gp-icbtn, .gp-actions, .gp-more, button { display: none !important; }\n  .gp-wrap { margin: 0; max-width: none; box-shadow: none; background: #ffffff; padding: 0; }\n  h1, h2, h3, a, .gp-meta, .gp-muted, .gp-ward, .gp-chip, .gp-w, .gp-tile-dow, .gp-tile-day { color: #000000 !important; }\n  h2, .gp-appbar, .gp-dayhead { border-color: #000000; }\n  .gp-appbar { position: static; }\n  /* The leader page's large QR code (2.7): only the form's name, the code and its link. */\n  .gp-print-qr > * { display: none !important; }\n  .gp-print-qr > .gp-sheethost { display: block !important; }\n  .gp-print-qr .gp-qrview { position: static; transform: none; width: auto; max-height: none; box-shadow: none; padding: 2rem 0 0; }\n  .gp-print-qr .gp-qrbox { width: 9cm; }\n  .gp-print-qr .gp-qrnote { display: none !important; }\n}\n</style>\n</head>\n<body>\n<main class=\"gp-wrap gp-wide\">\n  <header class=\"gp-head\">\n    <p class=\"gp-ward\">{{WARD_NAME}}</p>\n    <h1>{{PAGE_TITLE}}</h1>\n  </header>\n  <div id=\"gp-main\"><p class=\"gp-loading\">Loading…</p></div>\n  <p class=\"gp-leader-in-wrap\"><a class=\"gp-leader-in\" id=\"gp-leader-in\" href=\"leader.html\">Leader sign-in</a></p>\n</main>\n<footer class=\"gp-footer\" id=\"gp-footer\">\n  <p>This page is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.</p>\n  <p class=\"gp-contact\">Contact: <a href=\"mailto:{{CONTACT_EMAIL}}\">{{CONTACT_EMAIL}}</a></p>\n</footer>\n<script>\n/* Service Portal page code, shared by every page (inlined by build.mjs).\n   Hub pages talk to the web app with fetch; the fallback pages served by the script itself use\n   google.script.run. Data only ever reaches the page through textContent, never as HTML. */\nvar GP = (function () {\n  'use strict';\n  var cfg = { page: '', wardName: '', webAppUrl: '', contact: '', fallback: false };\n  var GET_ACTIONS = { serve: true, post: true };\n  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];\n  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];\n  var AUDIENCES = ['Brothers', 'Sisters', 'Youth', 'Children'];\n\n  function init(c) {\n    cfg = {\n      page: c.page || '',\n      wardName: c.wardName || '',\n      webAppUrl: c.webAppUrl || '',\n      contact: c.contact || '',\n      fallback: !!c.fallback,\n    };\n    return cfg;\n  }\n\n  function config() {\n    return cfg;\n  }\n\n  // ---------- talking to the script ----------\n\n  function call(action, data) {\n    data = data || {};\n    var req = { action: action };\n    Object.keys(data).forEach(function (k) {\n      req[k] = data[k];\n    });\n    if (cfg.fallback) {\n      return new Promise(function (resolve, reject) {\n        google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).gpApi(req);\n      });\n    }\n    var opts;\n    var url = cfg.webAppUrl;\n    if (GET_ACTIONS[action]) {\n      url += '?api=' + encodeURIComponent(action) + (data.p ? '&p=' + encodeURIComponent(data.p) : '');\n      opts = { method: 'GET', redirect: 'follow' };\n    } else {\n      // A text/plain body keeps this a \"simple\" request: no preflight.\n      opts = { method: 'POST', body: JSON.stringify(req), redirect: 'follow' };\n    }\n    return fetch(url, opts).then(function (res) {\n      if (!res.ok) throw new Error('HTTP ' + res.status);\n      return res.json();\n    });\n  }\n\n  function parseHash(h) {\n    var out = {};\n    String(h || '')\n      .replace(/^#/, '')\n      .split('&')\n      .forEach(function (part) {\n        if (!part) return;\n        var i = part.indexOf('=');\n        var k = i < 0 ? part : part.slice(0, i);\n        var v = i < 0 ? '' : part.slice(i + 1);\n        try {\n          out[decodeURIComponent(k)] = decodeURIComponent(v);\n        } catch (e) {\n          out[k] = v;\n        }\n      });\n    return out;\n  }\n\n  function hash() {\n    if (cfg.fallback) {\n      return new Promise(function (resolve) {\n        google.script.url.getLocation(function (loc) {\n          resolve(parseHash(loc.hash));\n        });\n      });\n    }\n    return Promise.resolve(parseHash(window.location.hash));\n  }\n\n  /**\n   * Replaces the part of the address after # without a new history entry (2.8: the sign-in pass\n   * leaves the address bar at once). h: an object ({k: …}) or '' to remove it. The fallback page\n   * lives in Google's frame, so it asks google.script.history, keeping ?page=<this page>.\n   */\n  function setHash(h) {\n    var tail = typeof h === 'string' ? h : hashString(h);\n    try {\n      if (cfg.fallback) {\n        if (typeof google !== 'undefined' && google.script && google.script.history) google.script.history.replace(null, { page: cfg.page }, tail);\n        return;\n      }\n      var loc = window.location;\n      if (window.history && window.history.replaceState) {\n        window.history.replaceState(null, '', tail ? '#' + tail : (loc.pathname || '') + (loc.search || ''));\n      } else {\n        loc.hash = tail;\n      }\n    } catch (e) {\n      // the page still works; only the address bar keeps the old part\n    }\n  }\n\n  function hashString(h) {\n    return Object.keys(h || {})\n      .map(function (k) {\n        return k + '=' + encodeURIComponent(h[k]);\n      })\n      .join('&');\n  }\n\n  // ---------- showing a wait (2.9.2) ----------\n\n  // Every button or control that waits on the script says so (decision 33): disabled, a spinner,\n  // a working label, aria-busy and one polite live region; after 8 seconds \"still working…\". No\n  // timer ever touches the request itself.\n  var BUSY_SLOW_MS = 8000;\n  var BUSY_SLOW = ' still working…';\n  var LABELS = {\n    publish: 'Publishing…',\n    save: 'Saving…',\n    approve: 'Approving…',\n    confirm: 'Confirming…',\n    signup: 'Signing up…',\n    send: 'Sending…',\n    work: 'Working…',\n  };\n  var liveRegion = null;\n\n  /** Says text in the page's one polite live region (made on first use); '' empties it. */\n  function liveSay(text) {\n    try {\n      if (typeof document === 'undefined' || !document || !document.body || typeof document.createElement !== 'function') return;\n      if (!liveRegion || liveRegion.parentNode === null) {\n        liveRegion = document.createElement('div');\n        liveRegion.className = 'gp-sr';\n        liveRegion.setAttribute('role', 'status');\n        liveRegion.setAttribute('aria-live', 'polite');\n        document.body.appendChild(liveRegion);\n      }\n      liveRegion.textContent = text;\n    } catch (e) {\n      // the button still shows the wait; only the screen-reader line is missing\n    }\n  }\n\n  function spinner() {\n    var s = document.createElement('span');\n    s.className = 'gp-spin';\n    s.setAttribute('aria-hidden', 'true');\n    return s;\n  }\n\n  function hasTimers() {\n    return typeof setTimeout === 'function' && typeof clearTimeout === 'function';\n  }\n\n  /** True while a busy() on this control is not yet done. */\n  function isBusy(control) {\n    return !!(control && control._gpBusy);\n  }\n\n  /**\n   * Shows that control is waiting on the script; returns done(), which puts it back exactly as it\n   * was (its own label, disabled and aria-busy). done() may be called twice, or after the page\n   * replaced the control; a busy() on a control that is already busy gives a harmless done().\n   * Buttons show a spinner and the label (an icon-only button, with no text of its own, the spinner\n   * alone; the live region still says the label); a checkbox, select or switch keeps its look,\n   * with a spinner beside it.\n   */\n  function busy(control, label) {\n    var noop = function () {};\n    if (!control || control._gpBusy) return noop;\n    label = label ? String(label) : LABELS.work;\n    var tag = String(control.tagName || '').toUpperCase();\n    var type = String(control.type || (typeof control.getAttribute === 'function' ? control.getAttribute('type') : '') || '').toLowerCase();\n    var role = typeof control.getAttribute === 'function' ? control.getAttribute('role') : null;\n    var inputButton = tag === 'INPUT' && (type === 'submit' || type === 'button');\n    var relabel = (tag === 'BUTTON' && role !== 'switch') || inputButton;\n    var st = {\n      disabled: !!control.disabled,\n      aria: typeof control.getAttribute === 'function' ? control.getAttribute('aria-busy') : null,\n      nodes: null,\n      text: '',\n      value: control.value,\n      labelNode: null,\n      swapped: false,\n      side: null,\n      timer: null,\n      over: false,\n    };\n    control._gpBusy = st;\n\n    function show(text) {\n      if (inputButton) control.value = text;\n      else if (st.labelNode) st.labelNode.textContent = text;\n      liveSay(text);\n    }\n\n    try {\n      control.disabled = true;\n      control.setAttribute('aria-busy', 'true');\n      control.className = (control.className ? control.className + ' ' : '') + 'gp-busy';\n      if (relabel && !inputButton) {\n        var kids = control.childNodes || control.children || [];\n        st.nodes = Array.prototype.slice.call(kids);\n        st.text = control.textContent;\n        st.swapped = true;\n        control.textContent = '';\n        control.appendChild(spinner());\n        // An icon-only button (the ••• menu) is too small for words: the spinner alone.\n        if (String(st.text || '').trim()) {\n          st.labelNode = document.createElement('span');\n          control.appendChild(st.labelNode);\n        }\n      } else if (!relabel && control.parentNode && typeof control.parentNode.insertBefore === 'function') {\n        st.side = spinner();\n        control.parentNode.insertBefore(st.side, control.nextSibling || null);\n      }\n      show(label);\n      if (hasTimers()) {\n        st.timer = setTimeout(function () {\n          st.timer = null;\n          if (!st.over) show(label + BUSY_SLOW);\n        }, BUSY_SLOW_MS);\n      }\n    } catch (e) {\n      // a control the page can't relabel still counts as busy until done()\n    }\n\n    return function done() {\n      if (st.over) return;\n      st.over = true;\n      if (st.timer !== null && hasTimers()) clearTimeout(st.timer);\n      st.timer = null;\n      if (control._gpBusy === st) control._gpBusy = null;\n      try {\n        if (st.swapped) {\n          control.textContent = '';\n          if (st.nodes && st.nodes.length) {\n            st.nodes.forEach(function (n) {\n              control.appendChild(n);\n            });\n          } else {\n            control.textContent = st.text;\n          }\n        }\n        if (inputButton) control.value = st.value;\n        if (st.side && st.side.parentNode && typeof st.side.parentNode.removeChild === 'function') st.side.parentNode.removeChild(st.side);\n        control.disabled = st.disabled;\n        if (st.aria !== null && st.aria !== undefined) control.setAttribute('aria-busy', st.aria);\n        else if (typeof control.removeAttribute === 'function') control.removeAttribute('aria-busy');\n        else control.setAttribute('aria-busy', 'false');\n        control.className = String(control.className || '')\n          .split(' ')\n          .filter(function (c) {\n            return c && c !== 'gp-busy';\n          })\n          .join(' ');\n        if (liveRegion && (liveRegion.textContent === label || liveRegion.textContent === label + BUSY_SLOW)) liveRegion.textContent = '';\n      } catch (e) {\n        // the control left the page; nothing to put back\n      }\n    };\n  }\n\n  /**\n   * busy(control, label) around promiseFn(): done() when it settles either way, passing its answer\n   * or error through. While control is busy, a second call returns at once (undefined) without\n   * calling promiseFn, so a second click or Enter sends nothing.\n   */\n  function busyCall(control, label, promiseFn) {\n    if (isBusy(control)) return Promise.resolve(undefined);\n    var done = busy(control, label);\n    var p;\n    try {\n      p = Promise.resolve(promiseFn());\n    } catch (e) {\n      done();\n      return Promise.reject(e);\n    }\n    return p.then(\n      function (v) {\n        done();\n        return v;\n      },\n      function (e) {\n        done();\n        throw e;\n      }\n    );\n  }\n\n  // ---------- remembered on this device (2.8.2) ----------\n\n  /**\n   * A storage key of its own for this portal: prefix + a short hash (FNV-1a, base 36) of the web\n   * app address, so two portals on one hub origin never share a key.\n   */\n  function portalKey(prefix) {\n    return prefix + fingerprint(cfg.webAppUrl);\n  }\n\n  /** A short one-way fingerprint of a text (FNV-1a, 32 bits, base 36): tells texts apart, keeps none. */\n  function fingerprint(text) {\n    var s = String(text || '');\n    var h = 0x811c9dc5;\n    for (var i = 0; i < s.length; i++) {\n      h ^= s.charCodeAt(i);\n      h = Math.imul(h, 0x01000193) >>> 0;\n    }\n    return h.toString(36);\n  }\n\n  /** window.localStorage, or null when the browser blocks it (reading it can throw). */\n  function localStore() {\n    try {\n      var ls = window.localStorage;\n      return ls && typeof ls.getItem === 'function' ? ls : null;\n    } catch (e) {\n      return null;\n    }\n  }\n\n  /** The stored text, or '' when there is none or storage is blocked. Never throws. */\n  function storeGet(key) {\n    try {\n      var ls = localStore();\n      var v = ls ? ls.getItem(key) : null;\n      return typeof v === 'string' ? v : '';\n    } catch (e) {\n      return '';\n    }\n  }\n\n  /** Stores the text; true only when it reads back as written (some frames keep nothing). */\n  function storeSet(key, value) {\n    try {\n      var ls = localStore();\n      if (!ls) return false;\n      ls.setItem(key, value);\n      return ls.getItem(key) === value;\n    } catch (e) {\n      return false;\n    }\n  }\n\n  /** Removes the key; never throws. */\n  function storeRemove(key) {\n    try {\n      var ls = localStore();\n      if (ls) ls.removeItem(key);\n    } catch (e) {\n      // nothing was stored, or it can't be reached\n    }\n  }\n\n  /** Address of another portal page: hub file, or the web app's ?page= in the fallback. */\n  function pageUrl(page, h) {\n    var tail = hashString(h);\n    var base = cfg.fallback ? cfg.webAppUrl + '?page=' + page : page + '.html';\n    return base + (tail ? '#' + tail : '');\n  }\n\n  // ---------- DOM ----------\n\n  /** el('a', {href: x, class: 'y', onclick: fn}, ['text', node]) — text only via textContent. */\n  function el(tag, attrs, children) {\n    var node = document.createElement(tag);\n    Object.keys(attrs || {}).forEach(function (k) {\n      var v = attrs[k];\n      if (v === null || v === undefined || v === false) return;\n      if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);\n      else if (k === 'class') node.className = v;\n      else if (k === 'text') node.textContent = v;\n      else if (k === 'value') node.value = v;\n      else if (k === 'checked') node.checked = !!v;\n      else if (k === 'href') node.setAttribute('href', safeHref(v));\n      else node.setAttribute(k, v === true ? '' : String(v));\n    });\n    (Array.isArray(children) ? children : children === undefined ? [] : [children]).forEach(function (c) {\n      if (c === null || c === undefined || c === false) return;\n      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);\n    });\n    return node;\n  }\n\n  function safeHref(v) {\n    var s = String(v);\n    return /^(https?:|mailto:|[a-z0-9-]+\\.html|#|\\?)/i.test(s) ? s : '#';\n  }\n\n  function $(id) {\n    return document.getElementById(id);\n  }\n\n  function clear(node) {\n    node.innerHTML = '';\n    return node;\n  }\n\n  function show(node, children) {\n    clear(node);\n    (Array.isArray(children) ? children : [children]).forEach(function (c) {\n      if (c) node.appendChild(c);\n    });\n  }\n\n  function message(kind, text) {\n    return el('div', { class: kind === 'ok' ? 'gp-ok' : 'gp-alert', role: kind === 'ok' ? 'status' : 'alert' }, text);\n  }\n\n  /** Turns the footer's contact into a mail link, or hides it when there is no contact. */\n  function footer() {\n    var f = $('gp-footer');\n    if (!f) return;\n    var c = f.querySelector('.gp-contact');\n    if (c && !cfg.contact) c.className += ' gp-hidden';\n  }\n\n  /**\n   * \"Try this link instead\": the script's own page. h ({k: …}) is what goes after # (2.8.2: the\n   * leader page passes its remembered link, which is no longer in the address bar); without it,\n   * whatever is after # now. Never in the query string.\n   */\n  function unreachable(page, h) {\n    var tail = h ? hashString(h) : '';\n    var url = cfg.webAppUrl + '?page=' + page + (tail ? '#' + tail : window.location && window.location.hash ? window.location.hash : '');\n    // The address can hold a link after # (2.8.2), so the text is a label, never the address.\n    return el('div', { class: 'gp-alert', role: 'alert' }, [\n      \"Can't load right now. Try this link instead: \",\n      el('a', { href: url }, page === 'leader' ? \"Open the portal's own leader page\" : \"Open the portal's own page\"),\n    ]);\n  }\n\n  function errorText(res) {\n    return (res && res.error) || 'Something went wrong. Please try again.';\n  }\n\n  function copyText(text, button) {\n    function done() {\n      if (button) {\n        var old = button.textContent;\n        button.textContent = 'Copied';\n        setTimeout(function () {\n          button.textContent = old;\n        }, 1500);\n      }\n    }\n    if (navigator.clipboard && navigator.clipboard.writeText) {\n      navigator.clipboard.writeText(text).then(done, function () {\n        window.prompt('Copy this link:', text);\n      });\n    } else {\n      window.prompt('Copy this link:', text);\n    }\n  }\n\n  // ---------- pure helpers ----------\n\n  function isDate(s) {\n    if (typeof s !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return false;\n    var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));\n    return d.getUTCMonth() === +s.slice(5, 7) - 1 && d.getUTCDate() === +s.slice(8, 10);\n  }\n\n  function utc(s) {\n    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));\n  }\n\n  function iso(ms) {\n    var d = new Date(ms);\n    var m = d.getUTCMonth() + 1;\n    var day = d.getUTCDate();\n    return d.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** Every date from start to end (inclusive) on the given weekdays (0 = Sunday; none = all). At most 100. */\n  function expandDates(start, end, weekdays) {\n    if (!isDate(start) || !isDate(end)) return [];\n    var days = weekdays && weekdays.length ? weekdays.map(Number) : [0, 1, 2, 3, 4, 5, 6];\n    var out = [];\n    for (var t = utc(start); t <= utc(end) && out.length < 100; t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) out.push(iso(t));\n    }\n    return out;\n  }\n\n  /** A post's audiences in the fixed order (Brothers, Sisters, Youth, Children). */\n  function audiencesOf(p) {\n    var have = p.audiences || [];\n    return AUDIENCES.filter(function (a) {\n      return have.indexOf(a) >= 0;\n    });\n  }\n\n  /** 'Brothers · Sisters' (the fixed order). */\n  function audienceLine(p) {\n    return audiencesOf(p).join(' · ');\n  }\n\n  /**\n   * {Everyone: [], Brothers: [], Sisters: [], Youth: [], Children: []}, each post in exactly one\n   * group: Everyone when it has more than one audience, else its one audience (decision 23).\n   * Full posts last in each group.\n   */\n  function groupByAudience(posts) {\n    var out = { Everyone: [] };\n    AUDIENCES.forEach(function (a) {\n      out[a] = [];\n    });\n    (posts || []).forEach(function (p) {\n      var aud = audiencesOf(p);\n      if (aud.length > 1) out.Everyone.push(p);\n      else if (aud.length === 1) out[aud[0]].push(p);\n    });\n    ['Everyone'].concat(AUDIENCES).forEach(function (a) {\n      out[a] = out[a]\n        .filter(function (p) {\n          return !p.full;\n        })\n        .concat(\n          out[a].filter(function (p) {\n            return p.full;\n          })\n        );\n    });\n    return out;\n  }\n\n  /** 'Thu, Dec 3' */\n  function fmtDate(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return DAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** '6:30 PM' */\n  function fmtTime(t) {\n    if (!/^\\d{2}:\\d{2}$/.test(String(t || ''))) return '';\n    var h = +t.slice(0, 2);\n    return (h % 12 === 0 ? 12 : h % 12) + ':' + t.slice(3) + (h < 12 ? ' AM' : ' PM');\n  }\n\n  function fmtTimes(start, end) {\n    if (!start) return '';\n    return fmtTime(start) + (end ? '–' + fmtTime(end) : '');\n  }\n\n  function fillBar(filled, needed) {\n    var pct = needed ? Math.min(100, Math.round((filled / needed) * 100)) : 0;\n    return el('div', { class: 'gp-bar', role: 'img', 'aria-label': filled + ' of ' + needed + ' filled' }, [\n      el('span', { style: 'width:' + pct + '%' }),\n    ]);\n  }\n\n  // ---------- 2.5: icons, status chips, dates, the scheduler ----------\n\n  var LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];\n  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];\n  var SVG_NS = 'http://www.w3.org/2000/svg';\n\n  /** One stroke family (24 x 24): each icon is a list of [shape, attributes]. */\n  var ICONS = {\n    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],\n    clock: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 7.5V12l3 2' }]],\n    mail: [['rect', { x: 3.5, y: 5.5, width: 17, height: 13, rx: 2 }], ['path', { d: 'M4 7l8 6 8-6' }]],\n    x: [['path', { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }]],\n    shield: [['path', { d: 'M12 3.5l7 3v5.2c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.5z' }]],\n    dot: [['circle', { cx: 12, cy: 12, r: 2.5 }]],\n    plus: [['path', { d: 'M12 5v14M5 12h14' }]],\n    cal: [['rect', { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2 }], ['path', { d: 'M3.5 9.5h17M8 3v4M16 3v4' }]],\n    repeat: [['path', { d: 'M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5A3.5 3.5 0 0 1 16.5 18H5l3 3' }]],\n    users: [['circle', { cx: 9, cy: 8.5, r: 3.2 }], ['path', { d: 'M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5' }], ['circle', { cx: 17, cy: 9.5, r: 2.5 }], ['path', { d: 'M16 14.2c2.4.1 4 1.7 4.5 4.3' }]],\n    user: [['circle', { cx: 12, cy: 8.5, r: 3.5 }], ['path', { d: 'M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6' }]],\n    alert: [['path', { d: 'M12 4l9 15.5H3z' }], ['path', { d: 'M12 10v4M12 16.8v.2' }]],\n    chevR: [['path', { d: 'M9.5 6l6 6-6 6' }]],\n    chevL: [['path', { d: 'M14.5 6l-6 6 6 6' }]],\n    copy: [['rect', { x: 8.5, y: 8.5, width: 11, height: 11, rx: 2 }], ['path', { d: 'M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5' }]],\n    link: [['path', { d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1' }], ['path', { d: 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' }]],\n    edit: [['path', { d: 'M4.5 19.5l1-4 10-10a2.1 2.1 0 0 1 3 3l-10 10z' }], ['path', { d: 'M14 7l3 3' }]],\n    list: [['path', { d: 'M9 6.5h11M9 12h11M9 17.5h11' }], ['circle', { cx: 4.8, cy: 6.5, r: 0.6 }], ['circle', { cx: 4.8, cy: 12, r: 0.6 }], ['circle', { cx: 4.8, cy: 17.5, r: 0.6 }]],\n    more: [['circle', { cx: 5.5, cy: 12, r: 1 }], ['circle', { cx: 12, cy: 12, r: 1 }], ['circle', { cx: 18.5, cy: 12, r: 1 }]],\n    lock: [['rect', { x: 5, y: 10.5, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5' }]],\n    qr: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7 }], ['path', { d: 'M13.5 13.5h3v3h-3zM18 18h2.5v2.5H18z' }]],\n    print: [['path', { d: 'M7 9V3.5h10V9' }], ['rect', { x: 3.5, y: 9, width: 17, height: 8, rx: 1.5 }], ['path', { d: 'M7 14.5h10v6H7z' }]],\n    send: [['path', { d: 'M4 12l16-7.5-5.5 16-3-6.5z' }], ['path', { d: 'M11.5 14L20 4.5' }]],\n    flag: [['path', { d: 'M5.5 21V4.5' }], ['path', { d: 'M5.5 5h11l-2 4 2 4h-11' }]],\n    doc: [['path', { d: 'M6.5 3.5h7.5l4 4v13h-11.5z' }], ['path', { d: 'M14 3.5v4h4M9.5 12h5.5M9.5 15.5h5.5' }]],\n    download: [['path', { d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5' }], ['path', { d: 'M5 19.5h14' }]],\n  };\n\n  function svgNode(tag) {\n    return document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);\n  }\n\n  /** An icon as an SVG element (built node by node: nothing is parsed as HTML). */\n  function icon(name) {\n    var svg = svgNode('svg');\n    svg.setAttribute('class', 'gp-ic');\n    svg.setAttribute('viewBox', '0 0 24 24');\n    svg.setAttribute('aria-hidden', 'true');\n    svg.setAttribute('focusable', 'false');\n    (ICONS.hasOwnProperty(name) ? ICONS[name] : []).forEach(function (shape) {\n      var n = svgNode(shape[0]);\n      Object.keys(shape[1]).forEach(function (k) {\n        n.setAttribute(k, String(shape[1][k]));\n      });\n      svg.appendChild(n);\n    });\n    return svg;\n  }\n\n  /** Status: a ringed icon and a coloured word, never colour alone. */\n  var CHIPS = {\n    approved: ['ok', 'check', 'Approved'],\n    leader: ['leader', 'shield', 'Leader'],\n    needs: ['wait', 'clock', 'Needs approval'],\n    email: ['email', 'mail', 'Email not confirmed'],\n    declined: ['bad', 'x', 'Declined'],\n    revoked: ['bad', 'x', 'Revoked'],\n    confirmed: ['ok', 'check', 'Confirmed'],\n  };\n\n  /** kind: approved|leader|needs|email|declined|revoked|confirmed; anything else is a neutral chip showing word. */\n  function chip(kind, word) {\n    var c = CHIPS.hasOwnProperty(kind) ? CHIPS[kind] : ['neutral', 'dot', String(word || kind || 'Unknown')];\n    return el('span', { class: 'gp-chip gp-chip-' + c[0] }, [icon(c[1]), el('span', {}, c[2])]);\n  }\n\n  // The 2.4 volunteer enum (listVolunteers status, listPosts volunteerStatus) and today's words.\n  var ENUM_KIND = { leader: 'leader', approved: 'approved', needs_approval: 'needs', email_not_confirmed: 'email', declined: 'declined', revoked: 'revoked' };\n  var WORD_KIND = { 'Waiting-email': 'email', 'Waiting-approval': 'needs', Confirmed: 'confirmed', Approved: 'approved', Declined: 'declined', Revoked: 'revoked' };\n\n  /** The chip kind for a sign-up or a volunteer, from whatever the answer carries; '' when unknown. */\n  function signupKind(o) {\n    if (!o || typeof o !== 'object') return '';\n    if (ENUM_KIND.hasOwnProperty(o.volunteerStatus)) return ENUM_KIND[o.volunteerStatus];\n    if (o.leader === true || o.isLeader === true) return 'leader';\n    var st = o.status;\n    if (ENUM_KIND.hasOwnProperty(st)) return ENUM_KIND[st];\n    if (WORD_KIND.hasOwnProperty(st)) return WORD_KIND[st];\n    if (st === 'Pending') return o.emailConfirmed ? 'needs' : 'email';\n    return '';\n  }\n\n  /** The chip for a sign-up or volunteer; an unknown status shows its raw word. */\n  function statusChip(o) {\n    return chip(signupKind(o), o && o.status ? o.status : '');\n  }\n\n  function weekday(s) {\n    return isDate(s) ? DAYS[new Date(utc(s)).getUTCDay()] : '';\n  }\n\n  /** {dow: 'WED', day: '2', mon: 'Dec'} for the date tiles, or null. */\n  function tile(s) {\n    if (!isDate(s)) return null;\n    var d = new Date(utc(s));\n    return { dow: DAYS[d.getUTCDay()].toUpperCase(), day: String(d.getUTCDate()), mon: MONTHS[d.getUTCMonth()] };\n  }\n\n  /** 'Wednesday, December 2' */\n  function fmtLong(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return LONG_DAYS[d.getUTCDay()] + ', ' + LONG_MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** Today on this device's calendar, 'YYYY-MM-DD'. */\n  function today() {\n    var d = new Date();\n    var m = d.getMonth() + 1;\n    var day = d.getDate();\n    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** 'YYYY-MM' plus n months. */\n  function addMonths(ym, n) {\n    var total = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + n;\n    var y = Math.floor(total / 12);\n    var m = (total - y * 12) + 1;\n    return y + '-' + (m < 10 ? '0' : '') + m;\n  }\n\n  /** A month for the calendar: {title: 'December 2026', lead: blanks before the 1st, days: [iso…]}. */\n  function monthDays(ym) {\n    var first = utc(ym + '-01');\n    var next = utc(addMonths(ym, 1) + '-01');\n    var days = [];\n    for (var t = first; t < next; t += 86400000) days.push(iso(t));\n    return { title: LONG_MONTHS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4), lead: new Date(first).getUTCDay(), days: days };\n  }\n\n  var MAX_DATES = 60;\n\n  /**\n   * Every week: the dates on the given weekdays (0 = Sunday) from..until. {dates, all, error?}:\n   * all = every date in the range (each shown with its skip switch), dates = all minus skip.\n   */\n  function weekly(weekdays, from, until, skip) {\n    if (!isDate(from) || !isDate(until)) return { dates: [], all: [], error: 'Pick a From and an Until date.' };\n    if (utc(until) < utc(from)) return { dates: [], all: [], error: 'Until is before From.' };\n    var days = (weekdays || []).map(Number);\n    if (!days.length) return { dates: [], all: [], error: 'Pick at least one day of the week.' };\n    var all = [];\n    for (var t = utc(from); t <= utc(until); t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) {\n        all.push(iso(t));\n        if (all.length > MAX_DATES) return { dates: [], all: [], error: 'That is more than 60 dates; pick a shorter range.' };\n      }\n    }\n    var dates = all.filter(function (d) {\n      return (skip || []).indexOf(d) < 0;\n    });\n    return { dates: dates, all: all };\n  }\n\n  /** Dates grouped by week, Sunday to Saturday, in order. */\n  function byWeek(dates) {\n    var out = [];\n    var key = null;\n    (dates || []).slice().sort().forEach(function (d) {\n      var t = utc(d);\n      var k = t - new Date(t).getUTCDay() * 86400000;\n      if (k !== key) {\n        out.push([]);\n        key = k;\n      }\n      out[out.length - 1].push(d);\n    });\n    return out;\n  }\n\n  // ---------- 2.6: the category picture and the meal block (decision 28) ----------\n\n  /** A category picture in a fixed box: https only (anything else, none), decorative, lazy; a failed load hides the box. */\n  function picture(url, extra) {\n    if (typeof url !== 'string' || !/^https:\\/\\/[^\\s]/i.test(url.trim())) return null;\n    var box = el('div', { class: 'gp-pic' + (extra ? ' ' + extra : '') });\n    box.appendChild(\n      el('img', {\n        src: url.trim(),\n        alt: '',\n        loading: 'lazy',\n        onerror: function () {\n          box.className += ' gp-hidden';\n        },\n      })\n    );\n    return box;\n  }\n\n  var DROPOFF = { Regular: 'Regular drop-off — knock or ring', Quiet: 'Quiet drop-off — text on arrival' };\n\n  function mealText(v) {\n    return typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim();\n  }\n\n  /** The public meal details: Allergies first (highlighted: colour, icon and the word), blanks left out; null when empty. */\n  function mealBlock(meal) {\n    if (!meal || typeof meal !== 'object') return null;\n    var drop = mealText(meal.dropoff);\n    var fields = [\n      ['Allergies', mealText(meal.allergies), true],\n      ['Favorite foods', mealText(meal.likes)],\n      ['Serves', mealText(meal.serves)],\n      ['Drop-off window', mealText(meal.dropoffWindow)],\n      ['Drop-off', DROPOFF.hasOwnProperty(drop) ? DROPOFF[drop] : drop],\n      ['Coordinate with', mealText(meal.coordinateWith)],\n    ].filter(function (f) {\n      return f[1];\n    });\n    if (!fields.length) return null;\n    return el(\n      'div',\n      { class: 'gp-meal' },\n      fields.map(function (f) {\n        return el('div', { class: 'gp-meal-row' + (f[2] ? ' gp-allergy' : '') }, [\n          el('span', { class: 'gp-meal-k' }, f[2] ? [icon('alert'), el('span', {}, f[0])] : f[0]),\n          el('span', { class: 'gp-meal-v' }, f[1]),\n        ]);\n      })\n    );\n  }\n\n  return {\n    init: init,\n    config: config,\n    call: call,\n    busy: busy,\n    busyCall: busyCall,\n    isBusy: isBusy,\n    BUSY_SLOW_MS: BUSY_SLOW_MS,\n    LABELS: LABELS,\n    hash: hash,\n    setHash: setHash,\n    parseHash: parseHash,\n    pageUrl: pageUrl,\n    portalKey: portalKey,\n    fingerprint: fingerprint,\n    storeGet: storeGet,\n    storeSet: storeSet,\n    storeRemove: storeRemove,\n    el: el,\n    $: $,\n    clear: clear,\n    show: show,\n    message: message,\n    footer: footer,\n    unreachable: unreachable,\n    errorText: errorText,\n    copyText: copyText,\n    expandDates: expandDates,\n    groupByAudience: groupByAudience,\n    audienceLine: audienceLine,\n    fmtDate: fmtDate,\n    fmtTime: fmtTime,\n    fmtTimes: fmtTimes,\n    fillBar: fillBar,\n    isDate: isDate,\n    AUDIENCES: AUDIENCES,\n    utc: utc,\n    iso: iso,\n    icon: icon,\n    chip: chip,\n    signupKind: signupKind,\n    statusChip: statusChip,\n    weekday: weekday,\n    tile: tile,\n    fmtLong: fmtLong,\n    today: today,\n    addMonths: addMonths,\n    monthDays: monthDays,\n    sched: { weekly: weekly, byWeek: byWeek, MAX: MAX_DATES },\n    picture: picture,\n    mealBlock: mealBlock,\n  };\n})();\n</script>\n<script>\nGP.init({ page: 'serve', wardName: {{WARD_NAME}}, webAppUrl: {{WEB_APP_URL}}, contact: {{CONTACT_EMAIL}}, fallback: {{FALLBACK}} });\nGP.footer();\n(function () {\n  var el = GP.el;\n  var main = GP.$('gp-main');\n  // 2.10: the small Leader sign-in link goes where the other links go (the hub, or the web app).\n  var leaderIn = GP.$('gp-leader-in');\n  if (leaderIn) leaderIn.setAttribute('href', GP.pageUrl('leader'));\n  var FILTERS = ['All', 'Everyone'].concat(GP.AUDIENCES);\n  var res = null;\n  var filter = 'All';\n\n  /** WED / 2 / Dec */\n  function dateTile(iso) {\n    var t = GP.tile(iso);\n    return el('span', { class: 'gp-tile', 'aria-hidden': 'true' }, t ? [\n      el('span', { class: 'gp-tile-dow' }, t.dow),\n      el('span', { class: 'gp-tile-day' }, t.day),\n      el('span', { class: 'gp-tile-mon' }, t.mon),\n    ] : []);\n  }\n\n  function card(p) {\n    var dates = p.firstDate === p.lastDate ? GP.fmtDate(p.firstDate) : GP.fmtDate(p.firstDate) + ' – ' + GP.fmtDate(p.lastDate);\n    var aud = p.audiences || [];\n    // 2.6: the category's picture as a thumbnail at the card's end (https only; none, layout unchanged).\n    var thumb = GP.picture(p.picture, 'gp-pic-thumb');\n    return el('a', { class: 'gp-card gp-opp' + (thumb ? ' gp-has-pic' : '') + (p.full ? ' gp-full' : ''), href: GP.pageUrl('post', { p: p.publicId }) }, [\n      dateTile(p.firstDate),\n      el('span', { class: 'gp-opp-body' }, [\n        p.categoryName ? el('p', { class: 'gp-cat' }, [p.categoryIcon ? el('span', { class: 'gp-cat-icon', 'aria-hidden': 'true' }, p.categoryIcon) : null, p.categoryName]) : null,\n        el('h3', {}, p.title),\n        // For a post shown under Everyone: whom it is for, in the fixed order.\n        aud.length > 1 ? el('p', { class: 'gp-aud' }, GP.audienceLine(p)) : null,\n        // ...and, when it is for Youth or Children, the parent line its own section would show.\n        aud.length > 1 && (aud.indexOf('Youth') >= 0 || aud.indexOf('Children') >= 0)\n          ? el('p', { class: 'gp-meta gp-parent' }, 'A parent signs up for their child')\n          : null,\n        el('p', { class: 'gp-meta' }, (p.organization ? p.organization + ' · ' : '') + dates),\n        p.full\n          ? el('p', { class: 'gp-filled' }, [GP.icon('check'), 'Filled'])\n          : el('div', { class: 'gp-fill' }, [GP.fillBar(p.filled, p.needed), el('span', { class: 'gp-count' }, p.filled + ' of ' + p.needed + ' filled')]),\n      ]),\n      thumb,\n    ]);\n  }\n\n  /** One group's heading and cards, or null when it has none. */\n  function section(posts, a, title) {\n    if (!posts.length) return null;\n    var young = a === 'Youth' || a === 'Children';\n    return el('section', { class: 'gp-section' }, [\n      el('h2', {}, title || a),\n      young ? el('p', { class: 'gp-sub' }, 'A parent signs up for their child') : null,\n    ].concat(posts.map(card)));\n  }\n\n  function filterBar() {\n    var label = function (f) {\n      return f === 'Everyone' ? (res.labels && res.labels.everyone) || 'Everyone' : f;\n    };\n    return el('div', { class: 'gp-filters', role: 'group', 'aria-label': 'Show opportunities for' }, FILTERS.map(function (f) {\n      return el('button', {\n        type: 'button',\n        class: 'gp-light gp-sm',\n        'aria-pressed': String(filter === f),\n        'data-focus': 'f-' + f.toLowerCase(),\n        onclick: function () {\n          filter = f;\n          render();\n          // Re-drawing replaces the buttons: give focus back to the one just pressed.\n          var again = typeof main.querySelector === 'function' ? main.querySelector('[data-focus=\"f-' + f.toLowerCase() + '\"]') : null;\n          if (again && typeof again.focus === 'function') again.focus();\n        },\n      }, label(f));\n    }));\n  }\n\n  function render() {\n    var groups = GP.groupByAudience(res.posts);\n    var everyoneTitle = (res.labels && res.labels.everyone) || 'Everyone';\n    var parts = [filterBar()];\n    // The Christmas giving card (only when the ward ticked On Serve page for it).\n    (res.offers || []).forEach(function (o) {\n      parts.push(\n        el('a', { class: 'gp-card gp-offer', href: o.url, target: '_blank', rel: 'noopener' }, [\n          el('strong', {}, (o.icon ? o.icon + ' ' : '') + o.label),\n        ])\n      );\n    });\n    // The filter only narrows what this answer already holds. Under one audience, the Everyone\n    // posts that include it stay listed once, under Everyone (decision 23).\n    var show = function (a) {\n      return filter === 'All' || filter === a;\n    };\n    var everyonePosts = groups.Everyone.filter(function (p) {\n      return filter === 'All' || filter === 'Everyone' || (p.audiences || []).indexOf(filter) >= 0;\n    });\n    var listed = 0;\n    var everyone = section(everyonePosts, 'Everyone', everyoneTitle);\n    if (everyone) {\n      listed++;\n      parts.push(everyone);\n    }\n    // Brothers and Sisters side by side on wide screens (stacked on phones), then Youth and Children.\n    var pair = [show('Brothers') ? section(groups.Brothers, 'Brothers') : null, show('Sisters') ? section(groups.Sisters, 'Sisters') : null].filter(Boolean);\n    listed += pair.length;\n    if (pair.length) parts.push(el('div', { class: pair.length === 2 ? 'gp-pair' : '' }, pair));\n    ['Youth', 'Children'].forEach(function (a) {\n      var sec = show(a) ? section(groups[a], a) : null;\n      if (sec) {\n        listed++;\n        parts.push(sec);\n      }\n    });\n    if (!listed) {\n      parts.push(el('p', { class: 'gp-muted' }, filter === 'All' ? 'Nothing to sign up for right now. Please check back soon.' : 'Nothing open for ' + (filter === 'Everyone' ? everyoneTitle : filter) + ' right now.'));\n    }\n    GP.show(main, parts);\n  }\n\n  GP.call('serve').then(\n    function (answer) {\n      if (!answer || !answer.ok) return GP.show(main, GP.message('alert', GP.errorText(answer)));\n      res = answer;\n      res.posts = res.posts || [];\n      render();\n    },\n    function () {\n      GP.show(main, GP.unreachable('serve'));\n    }\n  );\n})();\n</script>\n</body>\n</html>\n",
 "post": "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<base target=\"_top\">\n<title>{{PAGE_TITLE}} · {{WARD_NAME}}</title>\n<meta property=\"og:title\" content=\"{{WARD_NAME}} · {{PAGE_TITLE}}\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:image\" content=\"{{PREVIEW_IMAGE}}\">\n<style>\n:root {\n  /* Hymnal (2.5, decision 24). Recolour here: every colour on the pages comes from these. */\n  --gp-ink: #2c3a4a;\n  --gp-heading: #1d3557;\n  --gp-accent: #c9b882;\n  --gp-gold-deep: #8a7637;\n  --gp-gold-wash: #f6f1e2;\n  --gp-muted: #5b6776;\n  --gp-link: #4a6fa5;\n  --gp-page: #eef0ed;\n  --gp-paper: #fcfcfa;\n  --gp-card: #ffffff;\n  --gp-line: #d9dde3;\n  --gp-line-strong: #b9c1cc;\n  --gp-soft: #f4f7fc;\n  --gp-good: #2f7d4f;\n  --gp-good-bg: #e7f3ec;\n  --gp-good-line: #b9dcc6;\n  --gp-wait: #8a5a00;\n  --gp-wait-bg: #fdf1d8;\n  --gp-wait-line: #ecd29a;\n  --gp-mail: #4f5d6e;\n  --gp-warn: #a4472b;\n  --gp-warn-bg: #fbeae4;\n  --gp-warn-line: #e7c2b3;\n  --gp-bar: #1d3557;\n  --gp-font: Georgia, 'Times New Roman', serif;\n  /* The top band. The ward's picture (Settings theme_background_url) replaces this drawn stand-in. */\n  --gp-band: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000' preserveAspectRatio='xMidYMid slice'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23c9dcec'/%3E%3Cstop offset='0.55' stop-color='%23e9eef0'/%3E%3Cstop offset='1' stop-color='%23f3eedc'/%3E%3C/linearGradient%3E%3ClinearGradient id='far' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%239fb6b4'/%3E%3Cstop offset='1' stop-color='%23b9c9b8'/%3E%3C/linearGradient%3E%3ClinearGradient id='mid' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2393b37a'/%3E%3Cstop offset='1' stop-color='%237fa266'/%3E%3C/linearGradient%3E%3ClinearGradient id='near' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%238fae63'/%3E%3Cstop offset='1' stop-color='%236d8e4c'/%3E%3C/linearGradient%3E%3ClinearGradient id='gold' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23d6c48e'/%3E%3Cstop offset='1' stop-color='%23b8a46a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='1000' fill='url(%23sky)'/%3E%3Cpath d='M0 470 C 180 400 340 430 520 395 S 860 340 1040 380 S 1380 350 1600 400 L1600 1000 L0 1000Z' fill='url(%23far)' opacity='0.85'/%3E%3Cpath d='M0 560 C 220 500 420 540 640 505 S 1010 470 1220 520 S 1480 500 1600 520 L1600 1000 L0 1000Z' fill='url(%23mid)'/%3E%3Cpath d='M0 640 C 260 600 480 650 760 615 S 1220 590 1600 650 L1600 1000 L0 1000Z' fill='url(%23gold)' opacity='0.9'/%3E%3Cpath d='M0 735 C 300 690 620 760 920 720 S 1380 700 1600 745 L1600 1000 L0 1000Z' fill='url(%23near)'/%3E%3Cg stroke='%235f6f4a' stroke-width='3' opacity='0.55'%3E%3Cline x1='0' y1='708' x2='1600' y2='676'/%3E%3Cline x1='0' y1='728' x2='1600' y2='696'/%3E%3Cg stroke-width='4'%3E%3Cline x1='80' y1='690' x2='80' y2='740'/%3E%3Cline x1='260' y1='686' x2='260' y2='736'/%3E%3Cline x1='440' y1='683' x2='440' y2='733'/%3E%3Cline x1='620' y1='679' x2='620' y2='729'/%3E%3Cline x1='800' y1='676' x2='800' y2='726'/%3E%3Cline x1='980' y1='672' x2='980' y2='722'/%3E%3Cline x1='1160' y1='669' x2='1160' y2='719'/%3E%3Cline x1='1340' y1='665' x2='1340' y2='715'/%3E%3Cline x1='1520' y1='662' x2='1520' y2='712'/%3E%3C/g%3E%3C/g%3E%3Cg fill='%235d7a4a' opacity='0.8'%3E%3Cellipse cx='1290' cy='505' rx='38' ry='44'/%3E%3Crect x='1286' y='530' width='7' height='30' fill='%235a4a36'/%3E%3Cellipse cx='1340' cy='512' rx='26' ry='31'/%3E%3Crect x='1337' y='530' width='6' height='24' fill='%235a4a36'/%3E%3Cellipse cx='300' cy='530' rx='30' ry='36'/%3E%3Crect x='297' y='552' width='6' height='24' fill='%235a4a36'/%3E%3C/g%3E%3C/svg%3E\");\n  /* Set only by a theme (Settings theme_*): --gp-button and --gp-heading-font; their fallbacks are the standard look. */\n}\n\n* { box-sizing: border-box; }\n\nhtml { -webkit-text-size-adjust: 100%; }\n\nbody {\n  position: relative;\n  display: flow-root; /* the page's top margin stays inside body, so the band starts at the very top */\n  margin: 0;\n  font-family: var(--gp-font);\n  color: var(--gp-ink);\n  background-color: var(--gp-page);\n  line-height: 1.5;\n  min-height: 100vh;\n}\n/* The picture as a band across the top (taller on a computer); plain paper below it. */\nbody::before {\n  content: '';\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 300px;\n  background-image: var(--gp-band);\n  background-position: center;\n  background-size: cover;\n  background-repeat: no-repeat;\n  z-index: 0;\n}\n@media (min-width: 900px) {\n  body::before { height: 380px; }\n}\n\n::selection { background: rgba(201, 184, 130, 0.45); color: var(--gp-heading); }\n:focus-visible { outline: 3px solid var(--gp-link); outline-offset: 2px; border-radius: 4px; }\n\n.gp-wrap {\n  position: relative;\n  z-index: 1;\n  max-width: 760px;\n  margin: 110px auto 0;\n  padding: 1.5rem 1.25rem 2rem;\n  background: var(--gp-paper);\n  box-shadow: 0 1px 0 var(--gp-line), 0 18px 40px rgba(29, 53, 87, 0.08);\n}\n.gp-wrap.gp-wide { max-width: 760px; }\n\n.gp-head { text-align: center; margin-bottom: 1.25rem; }\n.gp-ward { font-size: 0.9rem; color: var(--gp-muted); letter-spacing: 0.02em; margin: 0 0 0.15rem; }\nh1, h2, h3 { font-family: var(--gp-heading-font, var(--gp-font)); color: var(--gp-heading); line-height: 1.25; text-wrap: balance; }\nh1 { font-size: 1.6rem; margin: 0.2rem 0 0; letter-spacing: -0.005em; }\nh2 {\n  font-size: 1.25rem;\n  font-weight: normal;\n  margin: 1.5rem 0 0.7rem;\n  padding-bottom: 0.3rem;\n  border-bottom: 1px solid var(--gp-heading);\n}\nh3 { font-size: 1.04rem; margin: 0.1rem 0 0.2rem; }\np { margin: 0.4rem 0; }\n\na { color: var(--gp-link); overflow-wrap: anywhere; text-underline-offset: 0.18em; }\n\n/* Items sit between thin rules, not in boxes. */\n.gp-card {\n  display: block;\n  border-top: 1px solid var(--gp-line);\n  padding: 0.85rem 0;\n  margin: 0;\n}\na.gp-card { text-decoration: none; color: inherit; }\na.gp-card:hover, a.gp-card:focus { background: rgba(29, 53, 87, 0.03); }\na.gp-card h3 { color: var(--gp-heading); }\n\n.gp-meta { font-size: 0.88rem; color: var(--gp-muted); margin: 0.15rem 0; }\n.gp-note { white-space: pre-wrap; margin: 0.4rem 0; }\n.gp-aud { font-size: 0.88rem; color: var(--gp-heading); margin: 0.1rem 0; }\n.gp-cat { display: flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gp-gold-deep); margin: 0; }\n.gp-cat-icon { text-transform: none; }\n.gp-w { color: var(--gp-gold-deep); }\n.gp-num { font-variant-numeric: tabular-nums; }\n\n/* How full: a hairline bar and the count. */\n.gp-fill { display: flex; align-items: center; gap: 0.6rem; margin-top: 0.45rem; font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-bar { flex: 1; height: 3px; background: var(--gp-line); overflow: hidden; margin: 0.45rem 0 0.2rem; }\n.gp-fill .gp-bar { margin: 0; }\n.gp-bar > span { display: block; height: 100%; background: var(--gp-bar); }\n.gp-count { font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-filled { color: var(--gp-good); display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.9rem; margin: 0.35rem 0 0; }\n.gp-full { opacity: 0.75; }\n\n/* Icons: one stroke family, drawn by GP.icon. */\n.gp-ic { width: 1.1em; height: 1.1em; flex: none; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vertical-align: -0.18em; }\n\n/* Buttons: navy filled for the main action, white with a navy outline for the rest, red outline for\n   Remove, Decline and Cancel. Never under 44px. */\n.gp-btn, button {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.4rem;\n  min-height: 44px;\n  padding: 0.5rem 1rem;\n  border-radius: 4px;\n  border: 1px solid var(--gp-button, var(--gp-heading));\n  background: var(--gp-button, var(--gp-heading));\n  color: #ffffff;\n  font: inherit;\n  font-size: 0.95rem;\n  cursor: pointer;\n  text-decoration: none;\n  margin: 0.2rem 0.3rem 0.2rem 0;\n}\n.gp-btn.gp-light, button.gp-light { background: var(--gp-card); color: var(--gp-button, var(--gp-heading)); }\n.gp-btn.gp-danger, button.gp-danger { background: var(--gp-card); color: var(--gp-warn); border-color: var(--gp-warn); }\n.gp-btn.gp-sm, button.gp-sm { padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-btn[aria-pressed='true'], button[aria-pressed='true'] { background: var(--gp-button, var(--gp-heading)); color: #ffffff; }\nbutton:disabled { opacity: 0.5; cursor: default; }\n/* 2.9.2: a control waiting on the portal (GP.busy): greyed but readable, a turning ring, a working label. */\n.gp-busy, button.gp-busy:disabled { cursor: progress; }\nbutton.gp-busy:disabled { opacity: 0.75; }\n.gp-spin { display: inline-block; width: 0.9em; height: 0.9em; margin: 0 0.45em -0.1em 0; border: 2px solid currentColor; border-right-color: transparent; border-radius: 999px; vertical-align: baseline; box-sizing: border-box; animation: gp-spin 0.8s linear infinite; }\n.gp-sw + .gp-spin, input + .gp-spin, select + .gp-spin { margin: 0 0 -0.1em 0.45em; color: var(--gp-muted); }\n@keyframes gp-spin { to { transform: rotate(360deg); } }\n.gp-icbtn .gp-spin { margin: 0; width: 1.1em; height: 1.1em; }\n.gp-block { display: flex; width: 100%; margin-right: 0; }\n\n/* Fields */\nlabel { display: block; font-size: 0.9rem; margin: 0.7rem 0 0.25rem; color: var(--gp-heading); }\ninput[type='text'], input[type='email'], input[type='number'], input[type='date'], input[type='time'], input[type='search'], select, textarea {\n  width: 100%;\n  min-height: 44px;\n  padding: 0.5rem 0.65rem;\n  border: 1px solid var(--gp-line-strong);\n  border-radius: 4px;\n  font: inherit;\n  background: #ffffff;\n  color: var(--gp-ink);\n  caret-color: var(--gp-heading);\n}\ninput:focus, select:focus, textarea:focus { outline: none; border-color: var(--gp-link); box-shadow: 0 0 0 3px rgba(74, 111, 165, 0.22); }\ntextarea { min-height: 88px; resize: vertical; }\n.gp-check { display: flex; align-items: center; gap: 0.5rem; margin: 0.35rem 0; font-size: 0.95rem; min-height: 44px; }\n.gp-check input { width: 22px; height: 22px; accent-color: var(--gp-heading); }\n.gp-row { display: flex; flex-wrap: wrap; gap: 0.6rem; }\n.gp-row > * { flex: 1 1 140px; }\nfieldset { border: 0; padding: 0; margin: 0 0 1rem; min-width: 0; }\nlegend { font-size: 0.9rem; color: var(--gp-heading); margin-bottom: 0.4rem; padding: 0; }\n.gp-hint { font-size: 0.84rem; color: var(--gp-muted); margin: 0.2rem 0 0; }\n\n.gp-error { color: var(--gp-warn); font-size: 0.88rem; margin: 0.25rem 0; }\n.gp-ok { display: flex; gap: 0.6rem; align-items: flex-start; background: var(--gp-good-bg); border: 1px solid var(--gp-good-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-ok > .gp-ic { color: var(--gp-good); width: 1.4em; height: 1.4em; }\n.gp-alert { background: var(--gp-warn-bg); border: 1px solid var(--gp-warn-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-muted { color: var(--gp-muted); }\n.gp-loading { color: var(--gp-muted); text-align: center; padding: 1.5rem 0; }\n.gp-hidden { display: none !important; }\n.gp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.gp-center { text-align: center; }\n.gp-tag { font-size: 0.78rem; padding: 0.1rem 0.5rem; border-radius: 4px; background: var(--gp-soft); border: 1px solid var(--gp-line); color: var(--gp-muted); white-space: nowrap; }\n\n/* Status: a ringed icon and a coloured word, never colour alone. */\n.gp-chip { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.84rem; line-height: 1; white-space: nowrap; }\n.gp-chip .gp-ic { width: 1.25em; height: 1.25em; padding: 2px; border: 1.5px solid currentColor; border-radius: 999px; stroke-width: 3; }\n.gp-chip-ok { color: var(--gp-good); }\n.gp-chip-leader { color: var(--gp-heading); }\n.gp-chip-wait { color: var(--gp-wait); }\n.gp-chip-email { color: var(--gp-mail); }\n.gp-chip-bad { color: var(--gp-warn); }\n.gp-chip-neutral { color: var(--gp-muted); }\n\n/* ---------- Service Opportunities ---------- */\n.gp-filters { display: flex; gap: 0.4rem; overflow-x: auto; margin: 0 0 1rem; padding-bottom: 2px; scrollbar-width: none; }\n.gp-filters button { flex: none; margin: 0; }\n.gp-pair { display: grid; grid-template-columns: 1fr; gap: 0 1.25rem; }\n.gp-pair > .gp-section { min-width: 0; }\n@media (min-width: 720px) {\n  .gp-pair { grid-template-columns: 1fr 1fr; }\n}\n.gp-section { margin: 0 0 1.5rem; }\n.gp-section > h2 { margin-top: 0.5rem; }\n.gp-section > .gp-sub { margin: -0.4rem 0 0.6rem; font-size: 0.86rem; color: var(--gp-muted); }\na.gp-opp { display: grid; grid-template-columns: 3.6rem 1fr; gap: 0.9rem; align-items: start; }\n.gp-opp-body { min-width: 0; }\n/* Date tile: WED / 2 / Dec */\n.gp-tile { display: block; text-align: center; border-right: 1px solid var(--gp-line); padding-right: 0.6rem; line-height: 1.1; }\n.gp-tile-dow { display: block; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gp-gold-deep); }\n.gp-tile-day { display: block; font-size: 1.5rem; color: var(--gp-heading); }\n.gp-tile-mon { display: block; font-size: 0.72rem; color: var(--gp-muted); }\na.gp-offer { display: flex; align-items: center; justify-content: center; gap: 0.4rem; text-align: center; color: var(--gp-heading); padding: 0.75rem 1rem; margin: 0 0 1rem; }\n.gp-offer strong { font-weight: normal; }\n.gp-more { text-align: center; margin-top: 1.5rem; }\n\n/* ---------- Service Requests ---------- */\n.gp-lede { text-align: center; max-width: 46ch; margin: -0.5rem auto 1rem; }\n.gp-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.7rem; }\na.gp-htile { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; text-align: center; min-height: 130px; padding: 1rem 0.6rem; border: 1px solid var(--gp-line); color: var(--gp-heading); text-decoration: none; background: transparent; }\na.gp-htile:hover, a.gp-htile:focus { background: rgba(29, 53, 87, 0.03); }\n.gp-htile .gp-icon { font-size: 2.2rem; line-height: 1; color: var(--gp-gold-deep); }\n.gp-htile strong { font-weight: normal; }\n\n/* ---------- Sign up ---------- */\n.gp-signup > h2 { font-size: 1.02rem; font-weight: bold; margin: 1.25rem 0 0.4rem; padding: 0; border: 0; }\n.gp-choice { display: flex; align-items: center; gap: 0.7rem; min-height: 52px; padding: 0.5rem 0.75rem; margin: 0 0 0.4rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; background: var(--gp-card); color: var(--gp-ink); cursor: pointer; font-size: 1rem; }\n.gp-choice input { width: 22px; height: 22px; accent-color: var(--gp-heading); flex: none; margin: 0; }\n.gp-choice-t { flex: 1; min-width: 0; }\n.gp-choice-open { margin-left: auto; font-size: 0.82rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-choice-on, .gp-choice:has(input:checked) { border-color: var(--gp-heading); box-shadow: 0 0 0 1px var(--gp-heading) inset; }\n.gp-choice-off { opacity: 0.55; cursor: default; background: var(--gp-soft); }\n.gp-seg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; }\n.gp-seg2 .gp-choice { margin: 0; }\n.gp-rolenote { font-size: 0.84rem; color: var(--gp-muted); margin: -0.2rem 0 0.5rem 2.6rem; }\n\n/* ---------- Confirm and My sign-ups ---------- */\n.gp-what h3 { margin: 0; }\n.gp-result h3 { margin: 0; color: var(--gp-heading); }\n.gp-private { margin-top: 0.5rem; padding: 0.6rem 0.75rem; border-radius: 4px; background: var(--gp-gold-wash); border: 1px solid #e8dcb6; font-size: 0.92rem; }\n.gp-private .gp-ic { color: var(--gp-gold-deep); }\n\n/* ---------- Leader page (Meadow layout, Hymnal look) ---------- */\n.gp-wrap.gp-app { max-width: 560px; padding: 0 0 96px; min-height: calc(100vh - 110px); }\n.gp-signin { padding: 1.5rem 1.25rem 0; }\n.gp-appbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 0.5rem; min-height: 60px; padding: 0.5rem 0.5rem 0.5rem 1rem; background: rgba(252, 252, 250, 0.97); border-bottom: 1px solid var(--gp-heading); }\n.gp-appbar-t { flex: 1; min-width: 0; }\n.gp-appbar-t .gp-ward { margin: 0; font-size: 0.78rem; }\n.gp-appbar-t .gp-who { margin: 0; font-size: 0.75rem; color: var(--gp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-appbar h1 { font-size: 1.25rem; font-weight: normal; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-icbtn { width: 44px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 4px; border: 0; background: transparent; color: var(--gp-heading); display: inline-grid; place-items: center; flex: none; }\n.gp-icbtn:hover { background: var(--gp-soft); }\n.gp-icbtn .gp-ic { width: 1.35em; height: 1.35em; }\n.gp-pad { padding: 1rem; }\n.gp-seclabel { font-size: 1.2rem; margin: 0.4rem 0 0.6rem; padding: 0; border: 0; }\n\n/* Tabs along the bottom */\n.gp-tabs { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 15; display: flex; align-items: flex-end; background: var(--gp-paper); border-top: 1px solid var(--gp-heading); padding: 0.3rem 0.25rem calc(0.4rem + env(safe-area-inset-bottom)); }\n.gp-tabs button { position: relative; flex: 1 1 0; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; min-height: 54px; justify-content: center; border: 0; background: none; font-size: 0.72rem; color: var(--gp-muted); padding: 0.2rem 0; margin: 0; border-radius: 0; }\n.gp-tabs button .gp-ic { width: 1.45em; height: 1.45em; }\n.gp-tabs button[aria-current='page'] { color: var(--gp-heading); background: none; }\n.gp-tabs button[aria-current='page']::before { content: ''; position: absolute; top: -5px; left: 25%; right: 25%; height: 2px; background: var(--gp-heading); }\n.gp-tabs .gp-tab-new { color: var(--gp-heading); }\n.gp-plus { width: 52px; height: 52px; border-radius: 8px; background: var(--gp-button, var(--gp-heading)); color: #ffffff; display: grid; place-items: center; margin-top: -24px; border: 3px solid var(--gp-paper); }\n.gp-pip { position: absolute; top: 2px; left: calc(50% + 6px); min-width: 19px; height: 19px; border-radius: 999px; background: var(--gp-wait-bg); color: var(--gp-wait); border: 1px solid var(--gp-wait-line); font-size: 0.7rem; display: grid; place-items: center; padding: 0 4px; }\n\n/* Opportunity list */\nbutton.gp-pcard { display: block; width: 100%; text-align: left; font-size: 1rem; color: var(--gp-ink); background: transparent; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; padding: 0.85rem 0; margin: 0; }\n/* 2.10: the list this device kept, shown while the page updates (nothing on it can be pressed). */\ndiv.gp-pcard.gp-stale { display: block; color: var(--gp-ink); border-top: 1px solid var(--gp-line); padding: 0.85rem 0; opacity: 0.7; }\n.gp-updating { color: var(--gp-muted); font-size: 0.9rem; margin: 0 0 0.4rem; }\n/* 2.10: the quiet Leader sign-in link at the foot of the Service Opportunities page. */\n.gp-leader-in-wrap { text-align: center; font-size: 0.85rem; margin: 1.6rem 0 0; }\n.gp-leader-in { color: var(--gp-muted); }\nbutton.gp-pcard:hover { background: rgba(29, 53, 87, 0.03); }\n.gp-pcard-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-pcard-h strong { font-weight: normal; color: var(--gp-heading); font-size: 1.03rem; }\n.gp-st { font-size: 0.78rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-st-open { color: var(--gp-good); }\n.gp-next { display: flex; align-items: center; gap: 0.4rem; margin-top: 0.35rem; font-size: 0.9rem; }\n.gp-next .gp-ic { color: var(--gp-gold-deep); }\n.gp-banner { position: relative; display: block; width: 100%; text-align: left; background: var(--gp-wait-bg); border: 1px solid var(--gp-wait-line); color: var(--gp-wait); border-radius: 4px; padding: 0.75rem 0.9rem; margin: 0 0 1rem; font-size: 1rem; }\n.gp-banner strong { font-weight: normal; }\n.gp-banner span { display: block; font-size: 0.86rem; margin-top: 0.2rem; padding-right: 1.5rem; }\n.gp-banner > .gp-ic { position: absolute; right: 0.75rem; top: 0.9rem; }\n\n/* Post screen */\n.gp-sum { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0 0 0.7rem; }\n.gp-linkrow { display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0.3rem 0.3rem 0.75rem; border: 1px solid var(--gp-line); border-radius: 4px; margin-bottom: 1rem; font-size: 0.88rem; }\n.gp-linkrow a { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-linkrow button { margin: 0; }\n.gp-strip { display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.15rem 0 0.6rem; margin: 0 0 0.6rem; scrollbar-width: none; }\n.gp-strip button { flex: none; width: 62px; min-height: 64px; padding: 0.35rem 0; margin: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: var(--gp-card); color: var(--gp-heading); display: flex; flex-direction: column; align-items: center; gap: 0.05rem; line-height: 1.15; }\n.gp-strip button.gp-all { width: auto; padding: 0 0.9rem; font-size: 0.86rem; }\n.gp-strip .gp-sw-w { font-size: 0.72rem; color: var(--gp-gold-deep); text-transform: uppercase; letter-spacing: 0.05em; }\n.gp-strip .gp-sw-d { font-size: 1.2rem; }\n.gp-strip .gp-sw-m { font-size: 0.7rem; color: var(--gp-muted); }\n.gp-strip .gp-sw-f { width: 8px; height: 8px; border-radius: 999px; margin-top: 0.1rem; background: #d9a43a; }\n.gp-strip .gp-sw-f.gp-sw-ok { background: var(--gp-good); }\n.gp-strip button[aria-pressed='true'] { background: var(--gp-heading); border-color: var(--gp-heading); color: #ffffff; }\n.gp-strip button[aria-pressed='true'] .gp-sw-w, .gp-strip button[aria-pressed='true'] .gp-sw-m { color: #e8dcb6; }\n.gp-dayhead { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; border-bottom: 1px solid var(--gp-heading); padding-bottom: 0.3rem; margin: 0.8rem 0 0.4rem; }\n.gp-dayhead h2 { font-size: 1.2rem; margin: 0; padding: 0; border: 0; }\n.gp-role { margin: 0.5rem 0 0.9rem; }\n.gp-role-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-role-h strong { font-weight: normal; color: var(--gp-heading); }\n.gp-role-c { font-size: 0.84rem; color: var(--gp-wait); white-space: nowrap; font-variant-numeric: tabular-nums; }\n.gp-role-c.gp-role-ok { color: var(--gp-good); }\n/* One line per person: name, status, then the buttons (Approve, Decline, Remove, Cancel this date).\n   On a phone the buttons wrap under the name. */\n.gp-person { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.6rem; padding: 0.55rem 0; border-top: 1px solid var(--gp-line); }\n.gp-person > :first-child { flex: 0 1 auto; min-width: 0; }\n.gp-bring { flex-basis: 100%; font-size: 0.84rem; color: var(--gp-muted); margin-top: -0.2rem; }\n.gp-actions { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-left: auto; max-width: 100%; }\n.gp-actions button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; white-space: nowrap; }\n@media (max-width: 559px) {\n  .gp-actions { flex-basis: 100%; margin-left: 0; }\n}\n\n/* Bottom sheet (•••) */\n.gp-scrim { position: fixed; inset: 0; background: rgba(29, 53, 87, 0.35); z-index: 30; }\n.gp-sheet { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 31; background: #ffffff; border-radius: 6px 6px 0 0; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.16); padding: 0.5rem 1rem calc(1rem + env(safe-area-inset-bottom)); max-height: 92vh; overflow: auto; animation: gp-up 0.3s cubic-bezier(0.16, 1, 0.3, 1); }\n@keyframes gp-up { from { transform: translate(-50%, 100%); } to { transform: translate(-50%, 0); } }\n.gp-grab { width: 40px; height: 5px; border-radius: 5px; background: var(--gp-line-strong); margin: 0.2rem auto 0.7rem; }\n.gp-sheet h2 { font-size: 1rem; margin: 0 0 0.3rem; padding: 0; border: 0; }\n.gp-opt { display: flex; align-items: center; justify-content: flex-start; gap: 0.75rem; width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; background: none; color: var(--gp-heading); text-align: left; padding: 0 0.25rem; margin: 0; }\n.gp-opt.gp-red { color: var(--gp-warn); }\n\n/* Six tabs (2.7 Forms): smaller labels that may wrap, so they fit a phone. */\n.gp-tabs.gp-tabs-6 button { font-size: 0.62rem; letter-spacing: -0.01em; min-width: 0; line-height: 1.15; text-align: center; hyphens: auto; }\n.gp-tabs.gp-tabs-6 .gp-plus { width: 46px; height: 46px; }\n\n/* Forms tab (2.7, decision 29): each request form with Copy link and QR code; the large code. */\n.gp-form-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem; }\n.gp-form-name { display: flex; align-items: center; gap: 0.6rem; min-width: 0; flex: 1 1 14rem; color: var(--gp-heading); }\n.gp-form-name strong { font-weight: normal; font-size: 1.02rem; overflow-wrap: anywhere; }\n.gp-form-icon { flex: none; font-size: 1.5rem; line-height: 1; }\n.gp-form-name .gp-ic { flex: none; width: 1.5rem; height: 1.5rem; color: var(--gp-gold-deep); }\n.gp-form-acts { display: flex; gap: 0.5rem; flex: none; }\n.gp-form-acts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-form-off { margin: 0; flex: 1 1 100%; font-size: 0.9rem; }\n.gp-forms-hint { border-top: 1px solid var(--gp-line); padding-top: 0.85rem; margin-top: 0; }\n.gp-qrview { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(420px, calc(100% - 2rem)); max-height: calc(100vh - 2rem); overflow: auto; z-index: 31; background: #ffffff; border-radius: 6px; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.2); padding: 1rem; text-align: center; }\n.gp-qrview h2 { font-size: 1.1rem; margin: 0 0 0.6rem; padding: 0; border: 0; }\n.gp-qrbox { margin: 0 auto; width: min(300px, 100%); }\n.gp-qr { display: block; width: 100%; height: auto; image-rendering: pixelated; }\n.gp-qrlink { font-size: 0.85rem; color: var(--gp-muted); overflow-wrap: anywhere; margin: 0.5rem 0 0.8rem; }\n.gp-qracts { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }\n.gp-qracts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-qrnote { margin-top: 0.7rem; }\n\n/* Full-screen form (New and Edit) */\n.gp-form-screen { background: var(--gp-paper); }\n.gp-blk { margin: 0 1rem 1rem; padding-top: 1rem; border-top: 1px solid var(--gp-line); }\n.gp-blk:first-of-type { border-top: 0; }\n.gp-blk > h2 { margin: 0 0 0.75rem; border: 0; padding: 0; font-size: 1.2rem; }\n.gp-segc { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--gp-soft); border: 1px solid var(--gp-line); border-radius: 4px; padding: 3px; gap: 3px; margin-bottom: 1rem; }\n.gp-segc button { min-height: 44px; margin: 0; border: 0; border-radius: 2px; background: none; font-size: 0.9rem; color: var(--gp-heading); padding: 0 0.3rem; }\n.gp-segc button[aria-checked='true'] { background: #ffffff; outline: 1px solid var(--gp-heading); color: var(--gp-heading); }\n.gp-sentence { font-size: 1.05rem; color: var(--gp-ink); margin: 0.4rem 0; }\n.gp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.3rem; margin: 0.3rem 0 0.6rem; }\n.gp-days button { min-height: 44px; margin: 0; padding: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: #ffffff; font-size: 0.86rem; color: var(--gp-heading); }\n.gp-days button[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-range { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }\n.gp-range label { margin-top: 0.2rem; }\n.gp-range > *, .gp-range input { min-width: 0; }\n.gp-weeks { margin-top: 0.75rem; }\n.gp-wk { margin-bottom: 0.6rem; }\n.gp-wk h3 { font-size: 0.82rem; color: var(--gp-muted); margin: 0 0 0.25rem; }\n.gp-drow { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; min-height: 48px; border-top: 1px solid var(--gp-line); gap: 0 0.5rem; }\n.gp-drow-t b { font-weight: normal; color: var(--gp-gold-deep); display: inline-block; width: 2.6rem; }\n.gp-drow.gp-off .gp-drow-t { color: #9aa3ae; text-decoration: line-through; }\n.gp-drow-r { display: inline-flex; align-items: center; gap: 0.5rem; }\n.gp-drow-own { flex-basis: 100%; margin: 0 0 0.6rem; padding: 0.4rem 0 0 0.75rem; border-left: 2px solid var(--gp-accent); }\n.gp-linkish { background: none; border: 0; padding: 0 0.25rem; margin: 0; min-height: 44px; font-size: 0.88rem; color: var(--gp-link); text-decoration: underline; text-underline-offset: 0.18em; }\n.gp-sw { position: relative; width: 50px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 0; background: transparent; border: 0; flex: none; }\n.gp-sw::before { content: ''; position: absolute; top: 7px; left: 0; width: 50px; height: 30px; border-radius: 999px; background: var(--gp-line-strong); transition: background 0.2s; }\n.gp-sw::after { content: ''; position: absolute; top: 10px; left: 3px; width: 24px; height: 24px; border-radius: 999px; background: #ffffff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); transition: transform 0.2s; }\n.gp-sw[aria-checked='true']::before { background: var(--gp-good); }\n.gp-sw[aria-checked='true']::after { transform: translateX(20px); }\n.gp-cal { max-width: 360px; user-select: none; }\n.gp-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; }\n.gp-cal-head strong { color: var(--gp-heading); font-weight: normal; }\n.gp-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }\n.gp-cal-dow { font-size: 0.74rem; text-align: center; color: var(--gp-muted); padding: 0.2rem 0; }\n.gp-cal-day { position: relative; aspect-ratio: 1 / 1; min-height: 44px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; font-size: 0.92rem; color: var(--gp-ink); font-variant-numeric: tabular-nums; }\n.gp-cal-day:hover { background: var(--gp-soft); border-color: var(--gp-line); }\n.gp-cal-day.gp-past { color: #a3acb8; text-decoration: line-through; }\n.gp-cal-day.gp-today { border-color: var(--gp-accent); }\n.gp-cal-day[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-dots { position: absolute; left: 50%; bottom: 4px; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 999px; background: var(--gp-gold-deep); }\n.gp-cal-day[aria-pressed='true'] .gp-dots { background: #ffffff; }\n.gp-kdot { display: inline-block; width: 7px; height: 7px; border-radius: 999px; background: var(--gp-gold-deep); vertical-align: 0.1em; margin-right: 0.2rem; }\n.gp-rrow { padding: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-rrow:first-child { border-top: 0; padding-top: 0; }\n.gp-stepper { display: inline-flex; align-items: center; border: 1px solid var(--gp-line-strong); border-radius: 4px; overflow: hidden; }\n.gp-stepper button { width: 44px; height: 44px; margin: 0; padding: 0; border: 0; border-radius: 0; background: #ffffff; color: var(--gp-heading); font-size: 1.2rem; }\n.gp-stepper input[type='number'] { width: 3.4rem; border: 0; border-radius: 0; text-align: center; padding: 0.3rem; }\n.gp-aud-pick { display: flex; flex-wrap: wrap; gap: 0.4rem; }\n.gp-aud-pick label { display: inline-flex; align-items: center; gap: 0.45rem; margin: 0; padding: 0.35rem 0.75rem 0.35rem 0.5rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; min-height: 44px; cursor: pointer; background: #ffffff; }\n.gp-aud-pick input { width: 20px; height: 20px; accent-color: var(--gp-heading); }\n.gp-savebar { position: sticky; bottom: 0; z-index: 12; display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.7rem 1rem calc(0.7rem + env(safe-area-inset-bottom)); background: rgba(252, 252, 250, 0.98); border-top: 1px solid var(--gp-heading); }\n.gp-savebar button { flex: 1 1 8rem; margin: 0; }\n.gp-errlist { margin: 0.4rem 0 0; padding-left: 1.1rem; color: var(--gp-warn); font-size: 0.88rem; }\n\n/* Waiting for approval */\n.gp-wcard { padding: 0.9rem 0; border-top: 1px solid var(--gp-line); }\n.gp-wcard ul { list-style: none; margin: 0.45rem 0 0.75rem; padding: 0; }\n.gp-wcard li { font-size: 0.9rem; padding: 0.2rem 0; }\n.gp-split { display: grid; grid-template-columns: 1.3fr 1fr; gap: 0.5rem; }\n.gp-split button { margin: 0; }\n\n/* Volunteers */\n.gp-vrow2 { display: flex; align-items: center; gap: 0.6rem; margin: 0.6rem 0 0.2rem; }\n.gp-vfilters { display: flex; gap: 0.3rem; overflow-x: auto; flex: 1; min-width: 0; scrollbar-width: none; padding-bottom: 2px; }\n.gp-vfilters button { flex: none; margin: 0; font-size: 0.84rem; padding: 0 0.75rem; }\n.gp-vsort { display: flex; align-items: center; gap: 0.35rem; color: var(--gp-muted); white-space: nowrap; flex: none; margin: 0; font-size: 0.86rem; }\n.gp-vsort select { width: auto; }\n.gp-vrow { padding: 0.65rem 0; border-top: 1px solid var(--gp-line); }\n.gp-vtop { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.55rem; }\n.gp-vname { color: var(--gp-heading); font-size: 1rem; }\n.gp-vacts { margin-left: auto; display: inline-flex; gap: 0.3rem; flex-wrap: wrap; }\n.gp-vacts button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-vmeta { font-size: 0.84rem; color: var(--gp-muted); margin-top: 0.2rem; }\n.gp-vmail { color: var(--gp-ink); }\n.gp-vkids { list-style: none; margin: 0.35rem 0 0 0.9rem; padding: 0; }\n.gp-vkids li { display: flex; align-items: center; gap: 0.35rem; font-size: 0.92rem; padding: 0.15rem 0; }\n.gp-vkids .gp-ic { color: var(--gp-gold-deep); }\n@media (max-width: 559px) {\n  .gp-vrow2 { flex-direction: column; align-items: stretch; }\n  .gp-vsort { justify-content: flex-end; }\n}\n.gp-preapprove { margin-top: 1.25rem; padding-top: 0.75rem; border-top: 1px solid var(--gp-heading); }\n\n/* ---------- 2.6 meals (decision 28): category picture, meal block, progress ---------- */\n/* A fixed box, so the page doesn't jump while the picture loads. */\n.gp-pic { overflow: hidden; background: var(--gp-soft); border-radius: 4px; }\n.gp-pic img { display: block; width: 100%; height: 100%; object-fit: cover; }\n.gp-pic-top { aspect-ratio: 4 / 1; margin: 0 0 0.9rem; }\n.gp-pic-thumb { width: 72px; height: 72px; flex: none; }\n/* 2.10.2 (decision 36): the square comes from the drawing, about a fifth of the way in. */\n.gp-pic-thumb img { object-position: 20% center; }\na.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 72px; }\n@media (max-width: 400px) {\n  a.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 56px; }\n  .gp-pic-thumb { width: 56px; height: 56px; }\n}\n.gp-meal { margin: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-meal-row { display: grid; grid-template-columns: minmax(7.5rem, auto) 1fr; gap: 0.2rem 0.8rem; padding: 0.45rem 0; border-bottom: 1px solid var(--gp-line); font-size: 0.95rem; }\n.gp-meal-k { color: var(--gp-muted); font-size: 0.86rem; }\n.gp-meal-v { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }\n/* 2.10.2 (Sam): the Allergies row is gold, with a darker label (5.52:1) and a gold border, this block only. */\n.gp-meal-row.gp-allergy { background: #f2d884; border: 1px solid #c9a74a; border-radius: 4px; padding: 0.55rem 0.7rem; margin: 0.4rem 0; }\n.gp-allergy .gp-meal-k { display: inline-flex; align-items: center; gap: 0.35rem; color: #8a3a20; font-weight: bold; font-size: 0.92rem; }\n.gp-allergy .gp-meal-v { color: var(--gp-ink); font-weight: bold; }\n@media (max-width: 400px) {\n  .gp-meal-row { grid-template-columns: 1fr; }\n}\n.gp-progress { margin: 0.8rem 0; }\n.gp-progress > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; color: var(--gp-heading); }\n.gp-prow { display: flex; align-items: flex-start; gap: 0.6rem; min-height: 44px; padding: 0.45rem 0; border-top: 1px solid var(--gp-line); margin: 0; }\n.gp-prow input { width: 22px; height: 22px; accent-color: var(--gp-good); flex: none; margin: 0.1rem 0 0; }\n.gp-prow .gp-ic { color: var(--gp-good); flex: none; }\n.gp-prow-by { display: block; font-size: 0.82rem; color: var(--gp-muted); }\n.gp-prow-box { display: inline-block; width: 1em; height: 1em; margin: 0.25rem 0.2rem 0; border: 1.5px solid var(--gp-line-strong); border-radius: 3px; flex: none; }\n.gp-reqnote { margin: 0 1rem 0.5rem; padding: 0.7rem 0.9rem; background: var(--gp-gold-wash); border-left: 3px solid var(--gp-accent); border-radius: 4px; font-size: 0.92rem; }\n.gp-reqnote .gp-note { margin: 0; }\n.gp-showrow { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; min-height: 48px; border-top: 1px solid var(--gp-line); border-bottom: 1px solid var(--gp-line); margin: 0.6rem 0; }\n.gp-nodates { margin: 0.8rem 0; padding: 0.8rem 1rem; border: 1px dashed var(--gp-line-strong); border-radius: 4px; }\n.gp-nodates button { margin: 0.5rem 0 0; }\n\n.gp-footer {\n  position: relative;\n  z-index: 1;\n  max-width: 560px;\n  margin: 1rem auto 1.25rem;\n  padding: 0.35rem 1rem;\n  font-size: 0.78rem;\n  color: var(--gp-muted);\n  text-align: center;\n}\n.gp-footer p { margin: 0.3rem 0; }\n.gp-app ~ .gp-footer { margin-bottom: 96px; }\n\n@media (max-width: 559px) {\n  /* Phones: a shorter band, so the part above the page shows the whole picture, not just sky. */\n  body::before { height: 180px; }\n  .gp-wrap { margin-top: 140px; padding: 1.25rem 1rem 1.5rem; }\n  .gp-wrap.gp-app { margin-top: 72px; }\n  h1 { font-size: 1.4rem; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * { transition: none !important; animation: none !important; }\n}\n@media (prefers-reduced-motion: reduce) {\n  /* No turning: a still, dotted ring says the same thing. */\n  .gp-spin { animation: none; border-style: dotted; border-right-color: currentColor; }\n}\n\n/* Print: no band, no tabs or buttons, black ink. */\n@media print {\n  body { background: #ffffff; color: #000000; }\n  body::before, .gp-tabs, .gp-filters, .gp-savebar, .gp-sheet, .gp-scrim, .gp-icbtn, .gp-actions, .gp-more, button { display: none !important; }\n  .gp-wrap { margin: 0; max-width: none; box-shadow: none; background: #ffffff; padding: 0; }\n  h1, h2, h3, a, .gp-meta, .gp-muted, .gp-ward, .gp-chip, .gp-w, .gp-tile-dow, .gp-tile-day { color: #000000 !important; }\n  h2, .gp-appbar, .gp-dayhead { border-color: #000000; }\n  .gp-appbar { position: static; }\n  /* The leader page's large QR code (2.7): only the form's name, the code and its link. */\n  .gp-print-qr > * { display: none !important; }\n  .gp-print-qr > .gp-sheethost { display: block !important; }\n  .gp-print-qr .gp-qrview { position: static; transform: none; width: auto; max-height: none; box-shadow: none; padding: 2rem 0 0; }\n  .gp-print-qr .gp-qrbox { width: 9cm; }\n  .gp-print-qr .gp-qrnote { display: none !important; }\n}\n</style>\n</head>\n<body>\n<main class=\"gp-wrap\">\n  <header class=\"gp-head\">\n    <div id=\"gp-pic\" class=\"gp-hidden\"></div>\n    <p class=\"gp-ward\">{{WARD_NAME}}</p>\n    <h1 id=\"gp-title\">{{PAGE_TITLE}}</h1>\n  </header>\n  <div id=\"gp-main\"><p class=\"gp-loading\">Loading…</p></div>\n  <p class=\"gp-more\"><a id=\"gp-back\" class=\"gp-btn gp-light\" href=\"serve.html\">All service opportunities</a></p>\n</main>\n<footer class=\"gp-footer\" id=\"gp-footer\">\n  <p>This page is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.</p>\n  <p class=\"gp-contact\">Contact: <a href=\"mailto:{{CONTACT_EMAIL}}\">{{CONTACT_EMAIL}}</a></p>\n</footer>\n<script>\n/* Service Portal page code, shared by every page (inlined by build.mjs).\n   Hub pages talk to the web app with fetch; the fallback pages served by the script itself use\n   google.script.run. Data only ever reaches the page through textContent, never as HTML. */\nvar GP = (function () {\n  'use strict';\n  var cfg = { page: '', wardName: '', webAppUrl: '', contact: '', fallback: false };\n  var GET_ACTIONS = { serve: true, post: true };\n  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];\n  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];\n  var AUDIENCES = ['Brothers', 'Sisters', 'Youth', 'Children'];\n\n  function init(c) {\n    cfg = {\n      page: c.page || '',\n      wardName: c.wardName || '',\n      webAppUrl: c.webAppUrl || '',\n      contact: c.contact || '',\n      fallback: !!c.fallback,\n    };\n    return cfg;\n  }\n\n  function config() {\n    return cfg;\n  }\n\n  // ---------- talking to the script ----------\n\n  function call(action, data) {\n    data = data || {};\n    var req = { action: action };\n    Object.keys(data).forEach(function (k) {\n      req[k] = data[k];\n    });\n    if (cfg.fallback) {\n      return new Promise(function (resolve, reject) {\n        google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).gpApi(req);\n      });\n    }\n    var opts;\n    var url = cfg.webAppUrl;\n    if (GET_ACTIONS[action]) {\n      url += '?api=' + encodeURIComponent(action) + (data.p ? '&p=' + encodeURIComponent(data.p) : '');\n      opts = { method: 'GET', redirect: 'follow' };\n    } else {\n      // A text/plain body keeps this a \"simple\" request: no preflight.\n      opts = { method: 'POST', body: JSON.stringify(req), redirect: 'follow' };\n    }\n    return fetch(url, opts).then(function (res) {\n      if (!res.ok) throw new Error('HTTP ' + res.status);\n      return res.json();\n    });\n  }\n\n  function parseHash(h) {\n    var out = {};\n    String(h || '')\n      .replace(/^#/, '')\n      .split('&')\n      .forEach(function (part) {\n        if (!part) return;\n        var i = part.indexOf('=');\n        var k = i < 0 ? part : part.slice(0, i);\n        var v = i < 0 ? '' : part.slice(i + 1);\n        try {\n          out[decodeURIComponent(k)] = decodeURIComponent(v);\n        } catch (e) {\n          out[k] = v;\n        }\n      });\n    return out;\n  }\n\n  function hash() {\n    if (cfg.fallback) {\n      return new Promise(function (resolve) {\n        google.script.url.getLocation(function (loc) {\n          resolve(parseHash(loc.hash));\n        });\n      });\n    }\n    return Promise.resolve(parseHash(window.location.hash));\n  }\n\n  /**\n   * Replaces the part of the address after # without a new history entry (2.8: the sign-in pass\n   * leaves the address bar at once). h: an object ({k: …}) or '' to remove it. The fallback page\n   * lives in Google's frame, so it asks google.script.history, keeping ?page=<this page>.\n   */\n  function setHash(h) {\n    var tail = typeof h === 'string' ? h : hashString(h);\n    try {\n      if (cfg.fallback) {\n        if (typeof google !== 'undefined' && google.script && google.script.history) google.script.history.replace(null, { page: cfg.page }, tail);\n        return;\n      }\n      var loc = window.location;\n      if (window.history && window.history.replaceState) {\n        window.history.replaceState(null, '', tail ? '#' + tail : (loc.pathname || '') + (loc.search || ''));\n      } else {\n        loc.hash = tail;\n      }\n    } catch (e) {\n      // the page still works; only the address bar keeps the old part\n    }\n  }\n\n  function hashString(h) {\n    return Object.keys(h || {})\n      .map(function (k) {\n        return k + '=' + encodeURIComponent(h[k]);\n      })\n      .join('&');\n  }\n\n  // ---------- showing a wait (2.9.2) ----------\n\n  // Every button or control that waits on the script says so (decision 33): disabled, a spinner,\n  // a working label, aria-busy and one polite live region; after 8 seconds \"still working…\". No\n  // timer ever touches the request itself.\n  var BUSY_SLOW_MS = 8000;\n  var BUSY_SLOW = ' still working…';\n  var LABELS = {\n    publish: 'Publishing…',\n    save: 'Saving…',\n    approve: 'Approving…',\n    confirm: 'Confirming…',\n    signup: 'Signing up…',\n    send: 'Sending…',\n    work: 'Working…',\n  };\n  var liveRegion = null;\n\n  /** Says text in the page's one polite live region (made on first use); '' empties it. */\n  function liveSay(text) {\n    try {\n      if (typeof document === 'undefined' || !document || !document.body || typeof document.createElement !== 'function') return;\n      if (!liveRegion || liveRegion.parentNode === null) {\n        liveRegion = document.createElement('div');\n        liveRegion.className = 'gp-sr';\n        liveRegion.setAttribute('role', 'status');\n        liveRegion.setAttribute('aria-live', 'polite');\n        document.body.appendChild(liveRegion);\n      }\n      liveRegion.textContent = text;\n    } catch (e) {\n      // the button still shows the wait; only the screen-reader line is missing\n    }\n  }\n\n  function spinner() {\n    var s = document.createElement('span');\n    s.className = 'gp-spin';\n    s.setAttribute('aria-hidden', 'true');\n    return s;\n  }\n\n  function hasTimers() {\n    return typeof setTimeout === 'function' && typeof clearTimeout === 'function';\n  }\n\n  /** True while a busy() on this control is not yet done. */\n  function isBusy(control) {\n    return !!(control && control._gpBusy);\n  }\n\n  /**\n   * Shows that control is waiting on the script; returns done(), which puts it back exactly as it\n   * was (its own label, disabled and aria-busy). done() may be called twice, or after the page\n   * replaced the control; a busy() on a control that is already busy gives a harmless done().\n   * Buttons show a spinner and the label (an icon-only button, with no text of its own, the spinner\n   * alone; the live region still says the label); a checkbox, select or switch keeps its look,\n   * with a spinner beside it.\n   */\n  function busy(control, label) {\n    var noop = function () {};\n    if (!control || control._gpBusy) return noop;\n    label = label ? String(label) : LABELS.work;\n    var tag = String(control.tagName || '').toUpperCase();\n    var type = String(control.type || (typeof control.getAttribute === 'function' ? control.getAttribute('type') : '') || '').toLowerCase();\n    var role = typeof control.getAttribute === 'function' ? control.getAttribute('role') : null;\n    var inputButton = tag === 'INPUT' && (type === 'submit' || type === 'button');\n    var relabel = (tag === 'BUTTON' && role !== 'switch') || inputButton;\n    var st = {\n      disabled: !!control.disabled,\n      aria: typeof control.getAttribute === 'function' ? control.getAttribute('aria-busy') : null,\n      nodes: null,\n      text: '',\n      value: control.value,\n      labelNode: null,\n      swapped: false,\n      side: null,\n      timer: null,\n      over: false,\n    };\n    control._gpBusy = st;\n\n    function show(text) {\n      if (inputButton) control.value = text;\n      else if (st.labelNode) st.labelNode.textContent = text;\n      liveSay(text);\n    }\n\n    try {\n      control.disabled = true;\n      control.setAttribute('aria-busy', 'true');\n      control.className = (control.className ? control.className + ' ' : '') + 'gp-busy';\n      if (relabel && !inputButton) {\n        var kids = control.childNodes || control.children || [];\n        st.nodes = Array.prototype.slice.call(kids);\n        st.text = control.textContent;\n        st.swapped = true;\n        control.textContent = '';\n        control.appendChild(spinner());\n        // An icon-only button (the ••• menu) is too small for words: the spinner alone.\n        if (String(st.text || '').trim()) {\n          st.labelNode = document.createElement('span');\n          control.appendChild(st.labelNode);\n        }\n      } else if (!relabel && control.parentNode && typeof control.parentNode.insertBefore === 'function') {\n        st.side = spinner();\n        control.parentNode.insertBefore(st.side, control.nextSibling || null);\n      }\n      show(label);\n      if (hasTimers()) {\n        st.timer = setTimeout(function () {\n          st.timer = null;\n          if (!st.over) show(label + BUSY_SLOW);\n        }, BUSY_SLOW_MS);\n      }\n    } catch (e) {\n      // a control the page can't relabel still counts as busy until done()\n    }\n\n    return function done() {\n      if (st.over) return;\n      st.over = true;\n      if (st.timer !== null && hasTimers()) clearTimeout(st.timer);\n      st.timer = null;\n      if (control._gpBusy === st) control._gpBusy = null;\n      try {\n        if (st.swapped) {\n          control.textContent = '';\n          if (st.nodes && st.nodes.length) {\n            st.nodes.forEach(function (n) {\n              control.appendChild(n);\n            });\n          } else {\n            control.textContent = st.text;\n          }\n        }\n        if (inputButton) control.value = st.value;\n        if (st.side && st.side.parentNode && typeof st.side.parentNode.removeChild === 'function') st.side.parentNode.removeChild(st.side);\n        control.disabled = st.disabled;\n        if (st.aria !== null && st.aria !== undefined) control.setAttribute('aria-busy', st.aria);\n        else if (typeof control.removeAttribute === 'function') control.removeAttribute('aria-busy');\n        else control.setAttribute('aria-busy', 'false');\n        control.className = String(control.className || '')\n          .split(' ')\n          .filter(function (c) {\n            return c && c !== 'gp-busy';\n          })\n          .join(' ');\n        if (liveRegion && (liveRegion.textContent === label || liveRegion.textContent === label + BUSY_SLOW)) liveRegion.textContent = '';\n      } catch (e) {\n        // the control left the page; nothing to put back\n      }\n    };\n  }\n\n  /**\n   * busy(control, label) around promiseFn(): done() when it settles either way, passing its answer\n   * or error through. While control is busy, a second call returns at once (undefined) without\n   * calling promiseFn, so a second click or Enter sends nothing.\n   */\n  function busyCall(control, label, promiseFn) {\n    if (isBusy(control)) return Promise.resolve(undefined);\n    var done = busy(control, label);\n    var p;\n    try {\n      p = Promise.resolve(promiseFn());\n    } catch (e) {\n      done();\n      return Promise.reject(e);\n    }\n    return p.then(\n      function (v) {\n        done();\n        return v;\n      },\n      function (e) {\n        done();\n        throw e;\n      }\n    );\n  }\n\n  // ---------- remembered on this device (2.8.2) ----------\n\n  /**\n   * A storage key of its own for this portal: prefix + a short hash (FNV-1a, base 36) of the web\n   * app address, so two portals on one hub origin never share a key.\n   */\n  function portalKey(prefix) {\n    return prefix + fingerprint(cfg.webAppUrl);\n  }\n\n  /** A short one-way fingerprint of a text (FNV-1a, 32 bits, base 36): tells texts apart, keeps none. */\n  function fingerprint(text) {\n    var s = String(text || '');\n    var h = 0x811c9dc5;\n    for (var i = 0; i < s.length; i++) {\n      h ^= s.charCodeAt(i);\n      h = Math.imul(h, 0x01000193) >>> 0;\n    }\n    return h.toString(36);\n  }\n\n  /** window.localStorage, or null when the browser blocks it (reading it can throw). */\n  function localStore() {\n    try {\n      var ls = window.localStorage;\n      return ls && typeof ls.getItem === 'function' ? ls : null;\n    } catch (e) {\n      return null;\n    }\n  }\n\n  /** The stored text, or '' when there is none or storage is blocked. Never throws. */\n  function storeGet(key) {\n    try {\n      var ls = localStore();\n      var v = ls ? ls.getItem(key) : null;\n      return typeof v === 'string' ? v : '';\n    } catch (e) {\n      return '';\n    }\n  }\n\n  /** Stores the text; true only when it reads back as written (some frames keep nothing). */\n  function storeSet(key, value) {\n    try {\n      var ls = localStore();\n      if (!ls) return false;\n      ls.setItem(key, value);\n      return ls.getItem(key) === value;\n    } catch (e) {\n      return false;\n    }\n  }\n\n  /** Removes the key; never throws. */\n  function storeRemove(key) {\n    try {\n      var ls = localStore();\n      if (ls) ls.removeItem(key);\n    } catch (e) {\n      // nothing was stored, or it can't be reached\n    }\n  }\n\n  /** Address of another portal page: hub file, or the web app's ?page= in the fallback. */\n  function pageUrl(page, h) {\n    var tail = hashString(h);\n    var base = cfg.fallback ? cfg.webAppUrl + '?page=' + page : page + '.html';\n    return base + (tail ? '#' + tail : '');\n  }\n\n  // ---------- DOM ----------\n\n  /** el('a', {href: x, class: 'y', onclick: fn}, ['text', node]) — text only via textContent. */\n  function el(tag, attrs, children) {\n    var node = document.createElement(tag);\n    Object.keys(attrs || {}).forEach(function (k) {\n      var v = attrs[k];\n      if (v === null || v === undefined || v === false) return;\n      if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);\n      else if (k === 'class') node.className = v;\n      else if (k === 'text') node.textContent = v;\n      else if (k === 'value') node.value = v;\n      else if (k === 'checked') node.checked = !!v;\n      else if (k === 'href') node.setAttribute('href', safeHref(v));\n      else node.setAttribute(k, v === true ? '' : String(v));\n    });\n    (Array.isArray(children) ? children : children === undefined ? [] : [children]).forEach(function (c) {\n      if (c === null || c === undefined || c === false) return;\n      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);\n    });\n    return node;\n  }\n\n  function safeHref(v) {\n    var s = String(v);\n    return /^(https?:|mailto:|[a-z0-9-]+\\.html|#|\\?)/i.test(s) ? s : '#';\n  }\n\n  function $(id) {\n    return document.getElementById(id);\n  }\n\n  function clear(node) {\n    node.innerHTML = '';\n    return node;\n  }\n\n  function show(node, children) {\n    clear(node);\n    (Array.isArray(children) ? children : [children]).forEach(function (c) {\n      if (c) node.appendChild(c);\n    });\n  }\n\n  function message(kind, text) {\n    return el('div', { class: kind === 'ok' ? 'gp-ok' : 'gp-alert', role: kind === 'ok' ? 'status' : 'alert' }, text);\n  }\n\n  /** Turns the footer's contact into a mail link, or hides it when there is no contact. */\n  function footer() {\n    var f = $('gp-footer');\n    if (!f) return;\n    var c = f.querySelector('.gp-contact');\n    if (c && !cfg.contact) c.className += ' gp-hidden';\n  }\n\n  /**\n   * \"Try this link instead\": the script's own page. h ({k: …}) is what goes after # (2.8.2: the\n   * leader page passes its remembered link, which is no longer in the address bar); without it,\n   * whatever is after # now. Never in the query string.\n   */\n  function unreachable(page, h) {\n    var tail = h ? hashString(h) : '';\n    var url = cfg.webAppUrl + '?page=' + page + (tail ? '#' + tail : window.location && window.location.hash ? window.location.hash : '');\n    // The address can hold a link after # (2.8.2), so the text is a label, never the address.\n    return el('div', { class: 'gp-alert', role: 'alert' }, [\n      \"Can't load right now. Try this link instead: \",\n      el('a', { href: url }, page === 'leader' ? \"Open the portal's own leader page\" : \"Open the portal's own page\"),\n    ]);\n  }\n\n  function errorText(res) {\n    return (res && res.error) || 'Something went wrong. Please try again.';\n  }\n\n  function copyText(text, button) {\n    function done() {\n      if (button) {\n        var old = button.textContent;\n        button.textContent = 'Copied';\n        setTimeout(function () {\n          button.textContent = old;\n        }, 1500);\n      }\n    }\n    if (navigator.clipboard && navigator.clipboard.writeText) {\n      navigator.clipboard.writeText(text).then(done, function () {\n        window.prompt('Copy this link:', text);\n      });\n    } else {\n      window.prompt('Copy this link:', text);\n    }\n  }\n\n  // ---------- pure helpers ----------\n\n  function isDate(s) {\n    if (typeof s !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return false;\n    var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));\n    return d.getUTCMonth() === +s.slice(5, 7) - 1 && d.getUTCDate() === +s.slice(8, 10);\n  }\n\n  function utc(s) {\n    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));\n  }\n\n  function iso(ms) {\n    var d = new Date(ms);\n    var m = d.getUTCMonth() + 1;\n    var day = d.getUTCDate();\n    return d.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** Every date from start to end (inclusive) on the given weekdays (0 = Sunday; none = all). At most 100. */\n  function expandDates(start, end, weekdays) {\n    if (!isDate(start) || !isDate(end)) return [];\n    var days = weekdays && weekdays.length ? weekdays.map(Number) : [0, 1, 2, 3, 4, 5, 6];\n    var out = [];\n    for (var t = utc(start); t <= utc(end) && out.length < 100; t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) out.push(iso(t));\n    }\n    return out;\n  }\n\n  /** A post's audiences in the fixed order (Brothers, Sisters, Youth, Children). */\n  function audiencesOf(p) {\n    var have = p.audiences || [];\n    return AUDIENCES.filter(function (a) {\n      return have.indexOf(a) >= 0;\n    });\n  }\n\n  /** 'Brothers · Sisters' (the fixed order). */\n  function audienceLine(p) {\n    return audiencesOf(p).join(' · ');\n  }\n\n  /**\n   * {Everyone: [], Brothers: [], Sisters: [], Youth: [], Children: []}, each post in exactly one\n   * group: Everyone when it has more than one audience, else its one audience (decision 23).\n   * Full posts last in each group.\n   */\n  function groupByAudience(posts) {\n    var out = { Everyone: [] };\n    AUDIENCES.forEach(function (a) {\n      out[a] = [];\n    });\n    (posts || []).forEach(function (p) {\n      var aud = audiencesOf(p);\n      if (aud.length > 1) out.Everyone.push(p);\n      else if (aud.length === 1) out[aud[0]].push(p);\n    });\n    ['Everyone'].concat(AUDIENCES).forEach(function (a) {\n      out[a] = out[a]\n        .filter(function (p) {\n          return !p.full;\n        })\n        .concat(\n          out[a].filter(function (p) {\n            return p.full;\n          })\n        );\n    });\n    return out;\n  }\n\n  /** 'Thu, Dec 3' */\n  function fmtDate(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return DAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** '6:30 PM' */\n  function fmtTime(t) {\n    if (!/^\\d{2}:\\d{2}$/.test(String(t || ''))) return '';\n    var h = +t.slice(0, 2);\n    return (h % 12 === 0 ? 12 : h % 12) + ':' + t.slice(3) + (h < 12 ? ' AM' : ' PM');\n  }\n\n  function fmtTimes(start, end) {\n    if (!start) return '';\n    return fmtTime(start) + (end ? '–' + fmtTime(end) : '');\n  }\n\n  function fillBar(filled, needed) {\n    var pct = needed ? Math.min(100, Math.round((filled / needed) * 100)) : 0;\n    return el('div', { class: 'gp-bar', role: 'img', 'aria-label': filled + ' of ' + needed + ' filled' }, [\n      el('span', { style: 'width:' + pct + '%' }),\n    ]);\n  }\n\n  // ---------- 2.5: icons, status chips, dates, the scheduler ----------\n\n  var LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];\n  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];\n  var SVG_NS = 'http://www.w3.org/2000/svg';\n\n  /** One stroke family (24 x 24): each icon is a list of [shape, attributes]. */\n  var ICONS = {\n    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],\n    clock: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 7.5V12l3 2' }]],\n    mail: [['rect', { x: 3.5, y: 5.5, width: 17, height: 13, rx: 2 }], ['path', { d: 'M4 7l8 6 8-6' }]],\n    x: [['path', { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }]],\n    shield: [['path', { d: 'M12 3.5l7 3v5.2c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.5z' }]],\n    dot: [['circle', { cx: 12, cy: 12, r: 2.5 }]],\n    plus: [['path', { d: 'M12 5v14M5 12h14' }]],\n    cal: [['rect', { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2 }], ['path', { d: 'M3.5 9.5h17M8 3v4M16 3v4' }]],\n    repeat: [['path', { d: 'M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5A3.5 3.5 0 0 1 16.5 18H5l3 3' }]],\n    users: [['circle', { cx: 9, cy: 8.5, r: 3.2 }], ['path', { d: 'M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5' }], ['circle', { cx: 17, cy: 9.5, r: 2.5 }], ['path', { d: 'M16 14.2c2.4.1 4 1.7 4.5 4.3' }]],\n    user: [['circle', { cx: 12, cy: 8.5, r: 3.5 }], ['path', { d: 'M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6' }]],\n    alert: [['path', { d: 'M12 4l9 15.5H3z' }], ['path', { d: 'M12 10v4M12 16.8v.2' }]],\n    chevR: [['path', { d: 'M9.5 6l6 6-6 6' }]],\n    chevL: [['path', { d: 'M14.5 6l-6 6 6 6' }]],\n    copy: [['rect', { x: 8.5, y: 8.5, width: 11, height: 11, rx: 2 }], ['path', { d: 'M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5' }]],\n    link: [['path', { d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1' }], ['path', { d: 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' }]],\n    edit: [['path', { d: 'M4.5 19.5l1-4 10-10a2.1 2.1 0 0 1 3 3l-10 10z' }], ['path', { d: 'M14 7l3 3' }]],\n    list: [['path', { d: 'M9 6.5h11M9 12h11M9 17.5h11' }], ['circle', { cx: 4.8, cy: 6.5, r: 0.6 }], ['circle', { cx: 4.8, cy: 12, r: 0.6 }], ['circle', { cx: 4.8, cy: 17.5, r: 0.6 }]],\n    more: [['circle', { cx: 5.5, cy: 12, r: 1 }], ['circle', { cx: 12, cy: 12, r: 1 }], ['circle', { cx: 18.5, cy: 12, r: 1 }]],\n    lock: [['rect', { x: 5, y: 10.5, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5' }]],\n    qr: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7 }], ['path', { d: 'M13.5 13.5h3v3h-3zM18 18h2.5v2.5H18z' }]],\n    print: [['path', { d: 'M7 9V3.5h10V9' }], ['rect', { x: 3.5, y: 9, width: 17, height: 8, rx: 1.5 }], ['path', { d: 'M7 14.5h10v6H7z' }]],\n    send: [['path', { d: 'M4 12l16-7.5-5.5 16-3-6.5z' }], ['path', { d: 'M11.5 14L20 4.5' }]],\n    flag: [['path', { d: 'M5.5 21V4.5' }], ['path', { d: 'M5.5 5h11l-2 4 2 4h-11' }]],\n    doc: [['path', { d: 'M6.5 3.5h7.5l4 4v13h-11.5z' }], ['path', { d: 'M14 3.5v4h4M9.5 12h5.5M9.5 15.5h5.5' }]],\n    download: [['path', { d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5' }], ['path', { d: 'M5 19.5h14' }]],\n  };\n\n  function svgNode(tag) {\n    return document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);\n  }\n\n  /** An icon as an SVG element (built node by node: nothing is parsed as HTML). */\n  function icon(name) {\n    var svg = svgNode('svg');\n    svg.setAttribute('class', 'gp-ic');\n    svg.setAttribute('viewBox', '0 0 24 24');\n    svg.setAttribute('aria-hidden', 'true');\n    svg.setAttribute('focusable', 'false');\n    (ICONS.hasOwnProperty(name) ? ICONS[name] : []).forEach(function (shape) {\n      var n = svgNode(shape[0]);\n      Object.keys(shape[1]).forEach(function (k) {\n        n.setAttribute(k, String(shape[1][k]));\n      });\n      svg.appendChild(n);\n    });\n    return svg;\n  }\n\n  /** Status: a ringed icon and a coloured word, never colour alone. */\n  var CHIPS = {\n    approved: ['ok', 'check', 'Approved'],\n    leader: ['leader', 'shield', 'Leader'],\n    needs: ['wait', 'clock', 'Needs approval'],\n    email: ['email', 'mail', 'Email not confirmed'],\n    declined: ['bad', 'x', 'Declined'],\n    revoked: ['bad', 'x', 'Revoked'],\n    confirmed: ['ok', 'check', 'Confirmed'],\n  };\n\n  /** kind: approved|leader|needs|email|declined|revoked|confirmed; anything else is a neutral chip showing word. */\n  function chip(kind, word) {\n    var c = CHIPS.hasOwnProperty(kind) ? CHIPS[kind] : ['neutral', 'dot', String(word || kind || 'Unknown')];\n    return el('span', { class: 'gp-chip gp-chip-' + c[0] }, [icon(c[1]), el('span', {}, c[2])]);\n  }\n\n  // The 2.4 volunteer enum (listVolunteers status, listPosts volunteerStatus) and today's words.\n  var ENUM_KIND = { leader: 'leader', approved: 'approved', needs_approval: 'needs', email_not_confirmed: 'email', declined: 'declined', revoked: 'revoked' };\n  var WORD_KIND = { 'Waiting-email': 'email', 'Waiting-approval': 'needs', Confirmed: 'confirmed', Approved: 'approved', Declined: 'declined', Revoked: 'revoked' };\n\n  /** The chip kind for a sign-up or a volunteer, from whatever the answer carries; '' when unknown. */\n  function signupKind(o) {\n    if (!o || typeof o !== 'object') return '';\n    if (ENUM_KIND.hasOwnProperty(o.volunteerStatus)) return ENUM_KIND[o.volunteerStatus];\n    if (o.leader === true || o.isLeader === true) return 'leader';\n    var st = o.status;\n    if (ENUM_KIND.hasOwnProperty(st)) return ENUM_KIND[st];\n    if (WORD_KIND.hasOwnProperty(st)) return WORD_KIND[st];\n    if (st === 'Pending') return o.emailConfirmed ? 'needs' : 'email';\n    return '';\n  }\n\n  /** The chip for a sign-up or volunteer; an unknown status shows its raw word. */\n  function statusChip(o) {\n    return chip(signupKind(o), o && o.status ? o.status : '');\n  }\n\n  function weekday(s) {\n    return isDate(s) ? DAYS[new Date(utc(s)).getUTCDay()] : '';\n  }\n\n  /** {dow: 'WED', day: '2', mon: 'Dec'} for the date tiles, or null. */\n  function tile(s) {\n    if (!isDate(s)) return null;\n    var d = new Date(utc(s));\n    return { dow: DAYS[d.getUTCDay()].toUpperCase(), day: String(d.getUTCDate()), mon: MONTHS[d.getUTCMonth()] };\n  }\n\n  /** 'Wednesday, December 2' */\n  function fmtLong(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return LONG_DAYS[d.getUTCDay()] + ', ' + LONG_MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** Today on this device's calendar, 'YYYY-MM-DD'. */\n  function today() {\n    var d = new Date();\n    var m = d.getMonth() + 1;\n    var day = d.getDate();\n    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** 'YYYY-MM' plus n months. */\n  function addMonths(ym, n) {\n    var total = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + n;\n    var y = Math.floor(total / 12);\n    var m = (total - y * 12) + 1;\n    return y + '-' + (m < 10 ? '0' : '') + m;\n  }\n\n  /** A month for the calendar: {title: 'December 2026', lead: blanks before the 1st, days: [iso…]}. */\n  function monthDays(ym) {\n    var first = utc(ym + '-01');\n    var next = utc(addMonths(ym, 1) + '-01');\n    var days = [];\n    for (var t = first; t < next; t += 86400000) days.push(iso(t));\n    return { title: LONG_MONTHS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4), lead: new Date(first).getUTCDay(), days: days };\n  }\n\n  var MAX_DATES = 60;\n\n  /**\n   * Every week: the dates on the given weekdays (0 = Sunday) from..until. {dates, all, error?}:\n   * all = every date in the range (each shown with its skip switch), dates = all minus skip.\n   */\n  function weekly(weekdays, from, until, skip) {\n    if (!isDate(from) || !isDate(until)) return { dates: [], all: [], error: 'Pick a From and an Until date.' };\n    if (utc(until) < utc(from)) return { dates: [], all: [], error: 'Until is before From.' };\n    var days = (weekdays || []).map(Number);\n    if (!days.length) return { dates: [], all: [], error: 'Pick at least one day of the week.' };\n    var all = [];\n    for (var t = utc(from); t <= utc(until); t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) {\n        all.push(iso(t));\n        if (all.length > MAX_DATES) return { dates: [], all: [], error: 'That is more than 60 dates; pick a shorter range.' };\n      }\n    }\n    var dates = all.filter(function (d) {\n      return (skip || []).indexOf(d) < 0;\n    });\n    return { dates: dates, all: all };\n  }\n\n  /** Dates grouped by week, Sunday to Saturday, in order. */\n  function byWeek(dates) {\n    var out = [];\n    var key = null;\n    (dates || []).slice().sort().forEach(function (d) {\n      var t = utc(d);\n      var k = t - new Date(t).getUTCDay() * 86400000;\n      if (k !== key) {\n        out.push([]);\n        key = k;\n      }\n      out[out.length - 1].push(d);\n    });\n    return out;\n  }\n\n  // ---------- 2.6: the category picture and the meal block (decision 28) ----------\n\n  /** A category picture in a fixed box: https only (anything else, none), decorative, lazy; a failed load hides the box. */\n  function picture(url, extra) {\n    if (typeof url !== 'string' || !/^https:\\/\\/[^\\s]/i.test(url.trim())) return null;\n    var box = el('div', { class: 'gp-pic' + (extra ? ' ' + extra : '') });\n    box.appendChild(\n      el('img', {\n        src: url.trim(),\n        alt: '',\n        loading: 'lazy',\n        onerror: function () {\n          box.className += ' gp-hidden';\n        },\n      })\n    );\n    return box;\n  }\n\n  var DROPOFF = { Regular: 'Regular drop-off — knock or ring', Quiet: 'Quiet drop-off — text on arrival' };\n\n  function mealText(v) {\n    return typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim();\n  }\n\n  /** The public meal details: Allergies first (highlighted: colour, icon and the word), blanks left out; null when empty. */\n  function mealBlock(meal) {\n    if (!meal || typeof meal !== 'object') return null;\n    var drop = mealText(meal.dropoff);\n    var fields = [\n      ['Allergies', mealText(meal.allergies), true],\n      ['Favorite foods', mealText(meal.likes)],\n      ['Serves', mealText(meal.serves)],\n      ['Drop-off window', mealText(meal.dropoffWindow)],\n      ['Drop-off', DROPOFF.hasOwnProperty(drop) ? DROPOFF[drop] : drop],\n      ['Coordinate with', mealText(meal.coordinateWith)],\n    ].filter(function (f) {\n      return f[1];\n    });\n    if (!fields.length) return null;\n    return el(\n      'div',\n      { class: 'gp-meal' },\n      fields.map(function (f) {\n        return el('div', { class: 'gp-meal-row' + (f[2] ? ' gp-allergy' : '') }, [\n          el('span', { class: 'gp-meal-k' }, f[2] ? [icon('alert'), el('span', {}, f[0])] : f[0]),\n          el('span', { class: 'gp-meal-v' }, f[1]),\n        ]);\n      })\n    );\n  }\n\n  return {\n    init: init,\n    config: config,\n    call: call,\n    busy: busy,\n    busyCall: busyCall,\n    isBusy: isBusy,\n    BUSY_SLOW_MS: BUSY_SLOW_MS,\n    LABELS: LABELS,\n    hash: hash,\n    setHash: setHash,\n    parseHash: parseHash,\n    pageUrl: pageUrl,\n    portalKey: portalKey,\n    fingerprint: fingerprint,\n    storeGet: storeGet,\n    storeSet: storeSet,\n    storeRemove: storeRemove,\n    el: el,\n    $: $,\n    clear: clear,\n    show: show,\n    message: message,\n    footer: footer,\n    unreachable: unreachable,\n    errorText: errorText,\n    copyText: copyText,\n    expandDates: expandDates,\n    groupByAudience: groupByAudience,\n    audienceLine: audienceLine,\n    fmtDate: fmtDate,\n    fmtTime: fmtTime,\n    fmtTimes: fmtTimes,\n    fillBar: fillBar,\n    isDate: isDate,\n    AUDIENCES: AUDIENCES,\n    utc: utc,\n    iso: iso,\n    icon: icon,\n    chip: chip,\n    signupKind: signupKind,\n    statusChip: statusChip,\n    weekday: weekday,\n    tile: tile,\n    fmtLong: fmtLong,\n    today: today,\n    addMonths: addMonths,\n    monthDays: monthDays,\n    sched: { weekly: weekly, byWeek: byWeek, MAX: MAX_DATES },\n    picture: picture,\n    mealBlock: mealBlock,\n  };\n})();\n</script>\n<script>\nGP.init({ page: 'post', wardName: {{WARD_NAME}}, webAppUrl: {{WEB_APP_URL}}, contact: {{CONTACT_EMAIL}}, fallback: {{FALLBACK}} });\nGP.footer();\n(function () {\n  var el = GP.el;\n  var main = GP.$('gp-main');\n  GP.$('gp-back').setAttribute('href', GP.pageUrl('serve'));\n\n  function isOpen(s) {\n    return !s.full && !s.past;\n  }\n\n  /**\n   * One full-width row per date and role: radio, weekday in gold, \"Dec 2, 5:30 PM · Bring dinner\",\n   * then \"N open\" or \"Filled\". A filled (or past) row is greyed out and its radio disabled.\n   */\n  function slotRow(s, live, onPick) {\n    var open = live && isOpen(s);\n    var input = el('input', { type: 'radio', name: 'gp-slot', value: s.slotId, disabled: open ? null : 'disabled' });\n    input.disabled = !open;\n    var label = el('label', { class: 'gp-choice' + (open ? '' : ' gp-choice-off') }, []);\n    // A tap (mouse, finger, pen) on the row also takes them to the name field; choosing with the\n    // arrow keys only selects, so the keyboard can still move through the rows.\n    var tapped = false;\n    label.addEventListener('pointerdown', function () {\n      tapped = true;\n    });\n    label.addEventListener('keydown', function () {\n      tapped = false;\n    });\n    input.addEventListener('change', function () {\n      if (open) onPick(s, label, !tapped);\n      tapped = false;\n    });\n    var when = GP.fmtTimes(s.start, s.end);\n    var wd = GP.weekday(s.date);\n    var left = s.needed - s.filled;\n    // Over the number is fine (a waiting sign-up approved later): say so plainly, \"12 of 10\".\n    var right = s.full || left <= 0 ? 'Filled' + (s.filled > s.needed ? ' · ' + s.filled + ' of ' + s.needed : '') : s.past ? 'Over' : left + ' open';\n    [\n      input,\n      el('span', { class: 'gp-choice-t' }, [\n        wd ? el('span', { class: 'gp-w' }, wd) : null,\n        (wd ? ', ' + GP.fmtDate(s.date).slice(5) : GP.fmtDate(s.date)) + (when ? ', ' + when : '') + ' · ' + s.role,\n      ]),\n      el('span', { class: 'gp-choice-open' }, right),\n    ].forEach(function (c) {\n      if (c) label.appendChild(c);\n    });\n    return [label, s.roleNote ? el('p', { class: 'gp-rolenote' }, s.roleNote) : null];\n  }\n\n  function rowsList(post, live, onPick, labels) {\n    var rows = [];\n    post.slots.forEach(function (s) {\n      var made = slotRow(s, live, onPick);\n      if (labels) labels[s.slotId] = made[0];\n      made.forEach(function (n) {\n        if (n) rows.push(n);\n      });\n    });\n    return el('fieldset', { class: 'gp-rows' }, [el('legend', {}, 'Pick a date and role')].concat(rows));\n  }\n\n  /** Brings a field into view (centred, so a phone keyboard doesn't hide it) and focuses it. */\n  function bringIntoView(field) {\n    if (!field) return;\n    var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);\n    if (typeof field.scrollIntoView === 'function') field.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });\n    if (typeof field.focus === 'function') field.focus({ preventScroll: true });\n  }\n\n  function signupForm(post, want) {\n    var chosen = null;\n    var name = null;\n    var chosenLabel = null;\n    var out = el('div', { id: 'gp-out' });\n    var bringWrap = el('div', { class: 'gp-hidden' });\n    var bringLabel = el('label', { for: 'gp-bring' }, 'What are you bringing?');\n    var bring = el('input', { type: 'text', id: 'gp-bring', maxlength: '200' });\n    bringWrap.appendChild(bringLabel);\n    bringWrap.appendChild(bring);\n    var errs = {};\n    function errBox(key) {\n      errs[key] = el('p', { class: 'gp-error', role: 'alert' });\n      return errs[key];\n    }\n    var labels = {};\n    function pick(s, label, quiet) {\n      chosen = s;\n      if (chosenLabel) chosenLabel.className = 'gp-choice';\n      chosenLabel = label;\n      label.className = 'gp-choice gp-choice-on';\n      label.children[0].checked = true;\n      bringLabel.textContent = s.bringingPrompt || 'What are you bringing?';\n      bringWrap.className = s.bringingPrompt ? '' : 'gp-hidden';\n      // Tapping a row is the natural thing to do: take them straight to the name field below.\n      if (!quiet) bringIntoView(name);\n    }\n    var list = rowsList(post, true, pick, labels);\n    if (!post.slots.filter(isOpen).length) {\n      return el('div', { class: 'gp-signup' }, [el('h2', {}, 'Sign up'), list, el('p', { class: 'gp-filled' }, [GP.icon('check'), 'All filled. Thank you!'])]);\n    }\n    name = el('input', { type: 'text', id: 'gp-name', autocomplete: 'name', maxlength: '80' });\n    var email = el('input', { type: 'email', id: 'gp-email', autocomplete: 'email', maxlength: '254' });\n    var button = el('button', { type: 'submit', class: 'gp-block' }, 'Sign up');\n    // Youth and Children posts: a parent signs up themselves or a child (first name only).\n    var young = post.audiences.indexOf('Youth') >= 0 || post.audiences.indexOf('Children') >= 0;\n    var who = 'me';\n    var nameLabel = el('label', { for: 'gp-name' }, 'Your name');\n    var childWrap = young ? el('div', { class: 'gp-hidden' }) : null;\n    var child = young ? el('input', { type: 'text', id: 'gp-child', maxlength: '40', autocomplete: 'off' }) : null;\n    if (young) {\n      childWrap.appendChild(el('label', { for: 'gp-child' }, \"Your child's first name\"));\n      childWrap.appendChild(child);\n    }\n    function whoChoice(value, label) {\n      var input = el('input', {\n        type: 'radio',\n        name: 'gp-who',\n        value: value,\n        checked: value === 'me',\n        onchange: function () {\n          who = value;\n          childWrap.className = value === 'child' ? '' : 'gp-hidden';\n          nameLabel.textContent = value === 'child' ? 'Your name (the parent)' : 'Your name';\n        },\n      });\n      return el('label', { class: 'gp-choice' }, [input, label]);\n    }\n    var whoBox = young\n      ? el('fieldset', {}, [\n          el('legend', {}, 'Who is serving?'),\n          el('div', { class: 'gp-seg2' }, [whoChoice('me', 'Me'), whoChoice('child', 'My child')]),\n          el('p', { class: 'gp-meta' }, 'A parent signs up for their child. Use your own name and email; we never ask for a child\\'s email. Sign up each child (and yourself) separately.'),\n        ])\n      : null;\n    var form = el(\n      'form',\n      {\n        class: 'gp-signup',\n        onsubmit: function (e) {\n          e.preventDefault();\n          // A second press or Enter while the first is still on its way sends nothing (2.9.2).\n          if (GP.isBusy(button)) return;\n          Object.keys(errs).forEach(function (k) {\n            errs[k].textContent = '';\n          });\n          if (!chosen) {\n            errs.slot.textContent = 'Pick a date and role.';\n            return;\n          }\n          var childName = young && who === 'child' ? String(child.value || '').trim() : '';\n          if (young && who === 'child' && !childName) {\n            errs.childName.textContent = \"Type your child's first name.\";\n            return;\n          }\n          GP.busyCall(button, GP.LABELS.signup, function () {\n            return GP.call('signup', { publicId: post.publicId, slotId: chosen.slotId, name: name.value, email: email.value, bringing: chosen.bringingPrompt ? bring.value : '', childName: childName }).then(\n              function (res) {\n                if (res && res.ok) {\n                  // 2.10: the thanks shows at once (the message replaces the form); the counts\n                  // are fetched again behind it.\n                  render(post, res.message);\n                  refreshPost(post.publicId, res.message);\n                  return;\n                }\n                Object.keys((res && res.fields) || {}).forEach(function (k) {\n                  if (errs[k]) errs[k].textContent = res.fields[k];\n                });\n                GP.show(out, GP.message('alert', GP.errorText(res)));\n              },\n              function () {\n                GP.show(out, GP.unreachable('post'));\n              }\n            );\n          });\n        },\n      },\n      [\n        el('h2', {}, 'Sign up'),\n        list,\n        errBox('slot'),\n        whoBox,\n        childWrap,\n        errBox('childName'),\n        nameLabel,\n        name,\n        errBox('name'),\n        el('label', { for: 'gp-email' }, ['Your email ', el('span', { class: 'gp-meta' }, '(for your confirmation and reminder)')]),\n        email,\n        errBox('email'),\n        bringWrap,\n        errBox('bringing'),\n        el('p', { style: 'margin-top:1rem' }, [button]),\n        out,\n      ]\n    );\n    var formWrap = el('div', {}, [form]);\n    // A link to one slot (#s=) or one date (#d=) arrives with that row chosen: the slot, or the\n    // first open row on that date.\n    var pre = null;\n    post.slots.forEach(function (s) {\n      if (pre || !isOpen(s)) return;\n      if ((want.s && s.slotId === want.s) || (!want.s && want.d && s.date === want.d)) pre = s;\n    });\n    if (pre && labels[pre.slotId]) pick(pre, labels[pre.slotId], true);\n    return formWrap;\n  }\n\n  var want = {};\n\n  /** In the background after a sign-up (2.10): the post again, so its counts include the sign-up. */\n  function refreshPost(publicId, doneMessage) {\n    GP.call('post', { p: publicId }).then(\n      function (again) {\n        if (again && again.ok) render(again.post, doneMessage);\n      },\n      function () {}\n    );\n  }\n\n  function render(post, doneMessage) {\n    GP.$('gp-title').textContent = post.title;\n    document.title = post.title + ' · ' + GP.config().wardName;\n    // 2.6: the category's picture above the title (https only), and the meal details (allergies first).\n    // 2.10.3: the greeting (Public note) comes right after the organization line, before the meal details.\n    var picBox = GP.$('gp-pic');\n    if (picBox) {\n      var pic = GP.picture(post.picture, 'gp-pic-top');\n      GP.show(picBox, pic ? [pic] : []);\n      picBox.className = pic ? '' : 'gp-hidden';\n    }\n    var parts = [\n      el('div', { class: 'gp-card gp-intro' }, [\n        el('p', { class: 'gp-meta' }, [post.organization, post.audiences.length ? ' · For ' + post.audiences.join(', ') : ''].join('')),\n        post.publicNote ? el('p', { class: 'gp-note' }, post.publicNote) : null,\n        GP.mealBlock(post.meal),\n      ]),\n    ];\n    if (doneMessage) {\n      parts.push(el('div', { class: 'gp-ok', role: 'status' }, [GP.icon('check'), el('div', {}, doneMessage)]));\n    } else if (post.status === 'Open') {\n      parts.push(signupForm(post, want));\n    } else {\n      parts.push(el('div', { class: 'gp-signup' }, [rowsList(post, false, function () {})]));\n      if (post.status === 'Past') parts.push(el('p', { class: 'gp-muted' }, 'This opportunity is over. Thank you to everyone who served.'));\n      else if (post.status === 'Cancelled') parts.push(el('p', { class: 'gp-muted' }, 'This opportunity was cancelled.'));\n      else parts.push(el('p', { class: 'gp-muted' }, 'This opportunity is closed to new sign-ups.'));\n    }\n    GP.show(main, parts);\n  }\n\n  GP.hash().then(function (h) {\n    want = { d: h.d || '', s: h.s || '' };\n    if (!h.p) return GP.show(main, GP.message('alert', 'This link is missing part of its address. Open it again from the list.'));\n    GP.call('post', { p: h.p }).then(\n      function (res) {\n        if (!res || !res.ok) return GP.show(main, GP.message('alert', GP.errorText(res)));\n        render(res.post);\n      },\n      function () {\n        GP.show(main, GP.unreachable('post'));\n      }\n    );\n  });\n})();\n</script>\n</body>\n</html>\n",
 "confirm": "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<base target=\"_top\">\n<title>{{PAGE_TITLE}} · {{WARD_NAME}}</title>\n<meta property=\"og:title\" content=\"{{WARD_NAME}} · {{PAGE_TITLE}}\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:image\" content=\"{{PREVIEW_IMAGE}}\">\n<style>\n:root {\n  /* Hymnal (2.5, decision 24). Recolour here: every colour on the pages comes from these. */\n  --gp-ink: #2c3a4a;\n  --gp-heading: #1d3557;\n  --gp-accent: #c9b882;\n  --gp-gold-deep: #8a7637;\n  --gp-gold-wash: #f6f1e2;\n  --gp-muted: #5b6776;\n  --gp-link: #4a6fa5;\n  --gp-page: #eef0ed;\n  --gp-paper: #fcfcfa;\n  --gp-card: #ffffff;\n  --gp-line: #d9dde3;\n  --gp-line-strong: #b9c1cc;\n  --gp-soft: #f4f7fc;\n  --gp-good: #2f7d4f;\n  --gp-good-bg: #e7f3ec;\n  --gp-good-line: #b9dcc6;\n  --gp-wait: #8a5a00;\n  --gp-wait-bg: #fdf1d8;\n  --gp-wait-line: #ecd29a;\n  --gp-mail: #4f5d6e;\n  --gp-warn: #a4472b;\n  --gp-warn-bg: #fbeae4;\n  --gp-warn-line: #e7c2b3;\n  --gp-bar: #1d3557;\n  --gp-font: Georgia, 'Times New Roman', serif;\n  /* The top band. The ward's picture (Settings theme_background_url) replaces this drawn stand-in. */\n  --gp-band: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000' preserveAspectRatio='xMidYMid slice'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23c9dcec'/%3E%3Cstop offset='0.55' stop-color='%23e9eef0'/%3E%3Cstop offset='1' stop-color='%23f3eedc'/%3E%3C/linearGradient%3E%3ClinearGradient id='far' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%239fb6b4'/%3E%3Cstop offset='1' stop-color='%23b9c9b8'/%3E%3C/linearGradient%3E%3ClinearGradient id='mid' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2393b37a'/%3E%3Cstop offset='1' stop-color='%237fa266'/%3E%3C/linearGradient%3E%3ClinearGradient id='near' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%238fae63'/%3E%3Cstop offset='1' stop-color='%236d8e4c'/%3E%3C/linearGradient%3E%3ClinearGradient id='gold' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23d6c48e'/%3E%3Cstop offset='1' stop-color='%23b8a46a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='1000' fill='url(%23sky)'/%3E%3Cpath d='M0 470 C 180 400 340 430 520 395 S 860 340 1040 380 S 1380 350 1600 400 L1600 1000 L0 1000Z' fill='url(%23far)' opacity='0.85'/%3E%3Cpath d='M0 560 C 220 500 420 540 640 505 S 1010 470 1220 520 S 1480 500 1600 520 L1600 1000 L0 1000Z' fill='url(%23mid)'/%3E%3Cpath d='M0 640 C 260 600 480 650 760 615 S 1220 590 1600 650 L1600 1000 L0 1000Z' fill='url(%23gold)' opacity='0.9'/%3E%3Cpath d='M0 735 C 300 690 620 760 920 720 S 1380 700 1600 745 L1600 1000 L0 1000Z' fill='url(%23near)'/%3E%3Cg stroke='%235f6f4a' stroke-width='3' opacity='0.55'%3E%3Cline x1='0' y1='708' x2='1600' y2='676'/%3E%3Cline x1='0' y1='728' x2='1600' y2='696'/%3E%3Cg stroke-width='4'%3E%3Cline x1='80' y1='690' x2='80' y2='740'/%3E%3Cline x1='260' y1='686' x2='260' y2='736'/%3E%3Cline x1='440' y1='683' x2='440' y2='733'/%3E%3Cline x1='620' y1='679' x2='620' y2='729'/%3E%3Cline x1='800' y1='676' x2='800' y2='726'/%3E%3Cline x1='980' y1='672' x2='980' y2='722'/%3E%3Cline x1='1160' y1='669' x2='1160' y2='719'/%3E%3Cline x1='1340' y1='665' x2='1340' y2='715'/%3E%3Cline x1='1520' y1='662' x2='1520' y2='712'/%3E%3C/g%3E%3C/g%3E%3Cg fill='%235d7a4a' opacity='0.8'%3E%3Cellipse cx='1290' cy='505' rx='38' ry='44'/%3E%3Crect x='1286' y='530' width='7' height='30' fill='%235a4a36'/%3E%3Cellipse cx='1340' cy='512' rx='26' ry='31'/%3E%3Crect x='1337' y='530' width='6' height='24' fill='%235a4a36'/%3E%3Cellipse cx='300' cy='530' rx='30' ry='36'/%3E%3Crect x='297' y='552' width='6' height='24' fill='%235a4a36'/%3E%3C/g%3E%3C/svg%3E\");\n  /* Set only by a theme (Settings theme_*): --gp-button and --gp-heading-font; their fallbacks are the standard look. */\n}\n\n* { box-sizing: border-box; }\n\nhtml { -webkit-text-size-adjust: 100%; }\n\nbody {\n  position: relative;\n  display: flow-root; /* the page's top margin stays inside body, so the band starts at the very top */\n  margin: 0;\n  font-family: var(--gp-font);\n  color: var(--gp-ink);\n  background-color: var(--gp-page);\n  line-height: 1.5;\n  min-height: 100vh;\n}\n/* The picture as a band across the top (taller on a computer); plain paper below it. */\nbody::before {\n  content: '';\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 300px;\n  background-image: var(--gp-band);\n  background-position: center;\n  background-size: cover;\n  background-repeat: no-repeat;\n  z-index: 0;\n}\n@media (min-width: 900px) {\n  body::before { height: 380px; }\n}\n\n::selection { background: rgba(201, 184, 130, 0.45); color: var(--gp-heading); }\n:focus-visible { outline: 3px solid var(--gp-link); outline-offset: 2px; border-radius: 4px; }\n\n.gp-wrap {\n  position: relative;\n  z-index: 1;\n  max-width: 760px;\n  margin: 110px auto 0;\n  padding: 1.5rem 1.25rem 2rem;\n  background: var(--gp-paper);\n  box-shadow: 0 1px 0 var(--gp-line), 0 18px 40px rgba(29, 53, 87, 0.08);\n}\n.gp-wrap.gp-wide { max-width: 760px; }\n\n.gp-head { text-align: center; margin-bottom: 1.25rem; }\n.gp-ward { font-size: 0.9rem; color: var(--gp-muted); letter-spacing: 0.02em; margin: 0 0 0.15rem; }\nh1, h2, h3 { font-family: var(--gp-heading-font, var(--gp-font)); color: var(--gp-heading); line-height: 1.25; text-wrap: balance; }\nh1 { font-size: 1.6rem; margin: 0.2rem 0 0; letter-spacing: -0.005em; }\nh2 {\n  font-size: 1.25rem;\n  font-weight: normal;\n  margin: 1.5rem 0 0.7rem;\n  padding-bottom: 0.3rem;\n  border-bottom: 1px solid var(--gp-heading);\n}\nh3 { font-size: 1.04rem; margin: 0.1rem 0 0.2rem; }\np { margin: 0.4rem 0; }\n\na { color: var(--gp-link); overflow-wrap: anywhere; text-underline-offset: 0.18em; }\n\n/* Items sit between thin rules, not in boxes. */\n.gp-card {\n  display: block;\n  border-top: 1px solid var(--gp-line);\n  padding: 0.85rem 0;\n  margin: 0;\n}\na.gp-card { text-decoration: none; color: inherit; }\na.gp-card:hover, a.gp-card:focus { background: rgba(29, 53, 87, 0.03); }\na.gp-card h3 { color: var(--gp-heading); }\n\n.gp-meta { font-size: 0.88rem; color: var(--gp-muted); margin: 0.15rem 0; }\n.gp-note { white-space: pre-wrap; margin: 0.4rem 0; }\n.gp-aud { font-size: 0.88rem; color: var(--gp-heading); margin: 0.1rem 0; }\n.gp-cat { display: flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gp-gold-deep); margin: 0; }\n.gp-cat-icon { text-transform: none; }\n.gp-w { color: var(--gp-gold-deep); }\n.gp-num { font-variant-numeric: tabular-nums; }\n\n/* How full: a hairline bar and the count. */\n.gp-fill { display: flex; align-items: center; gap: 0.6rem; margin-top: 0.45rem; font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-bar { flex: 1; height: 3px; background: var(--gp-line); overflow: hidden; margin: 0.45rem 0 0.2rem; }\n.gp-fill .gp-bar { margin: 0; }\n.gp-bar > span { display: block; height: 100%; background: var(--gp-bar); }\n.gp-count { font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-filled { color: var(--gp-good); display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.9rem; margin: 0.35rem 0 0; }\n.gp-full { opacity: 0.75; }\n\n/* Icons: one stroke family, drawn by GP.icon. */\n.gp-ic { width: 1.1em; height: 1.1em; flex: none; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vertical-align: -0.18em; }\n\n/* Buttons: navy filled for the main action, white with a navy outline for the rest, red outline for\n   Remove, Decline and Cancel. Never under 44px. */\n.gp-btn, button {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.4rem;\n  min-height: 44px;\n  padding: 0.5rem 1rem;\n  border-radius: 4px;\n  border: 1px solid var(--gp-button, var(--gp-heading));\n  background: var(--gp-button, var(--gp-heading));\n  color: #ffffff;\n  font: inherit;\n  font-size: 0.95rem;\n  cursor: pointer;\n  text-decoration: none;\n  margin: 0.2rem 0.3rem 0.2rem 0;\n}\n.gp-btn.gp-light, button.gp-light { background: var(--gp-card); color: var(--gp-button, var(--gp-heading)); }\n.gp-btn.gp-danger, button.gp-danger { background: var(--gp-card); color: var(--gp-warn); border-color: var(--gp-warn); }\n.gp-btn.gp-sm, button.gp-sm { padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-btn[aria-pressed='true'], button[aria-pressed='true'] { background: var(--gp-button, var(--gp-heading)); color: #ffffff; }\nbutton:disabled { opacity: 0.5; cursor: default; }\n/* 2.9.2: a control waiting on the portal (GP.busy): greyed but readable, a turning ring, a working label. */\n.gp-busy, button.gp-busy:disabled { cursor: progress; }\nbutton.gp-busy:disabled { opacity: 0.75; }\n.gp-spin { display: inline-block; width: 0.9em; height: 0.9em; margin: 0 0.45em -0.1em 0; border: 2px solid currentColor; border-right-color: transparent; border-radius: 999px; vertical-align: baseline; box-sizing: border-box; animation: gp-spin 0.8s linear infinite; }\n.gp-sw + .gp-spin, input + .gp-spin, select + .gp-spin { margin: 0 0 -0.1em 0.45em; color: var(--gp-muted); }\n@keyframes gp-spin { to { transform: rotate(360deg); } }\n.gp-icbtn .gp-spin { margin: 0; width: 1.1em; height: 1.1em; }\n.gp-block { display: flex; width: 100%; margin-right: 0; }\n\n/* Fields */\nlabel { display: block; font-size: 0.9rem; margin: 0.7rem 0 0.25rem; color: var(--gp-heading); }\ninput[type='text'], input[type='email'], input[type='number'], input[type='date'], input[type='time'], input[type='search'], select, textarea {\n  width: 100%;\n  min-height: 44px;\n  padding: 0.5rem 0.65rem;\n  border: 1px solid var(--gp-line-strong);\n  border-radius: 4px;\n  font: inherit;\n  background: #ffffff;\n  color: var(--gp-ink);\n  caret-color: var(--gp-heading);\n}\ninput:focus, select:focus, textarea:focus { outline: none; border-color: var(--gp-link); box-shadow: 0 0 0 3px rgba(74, 111, 165, 0.22); }\ntextarea { min-height: 88px; resize: vertical; }\n.gp-check { display: flex; align-items: center; gap: 0.5rem; margin: 0.35rem 0; font-size: 0.95rem; min-height: 44px; }\n.gp-check input { width: 22px; height: 22px; accent-color: var(--gp-heading); }\n.gp-row { display: flex; flex-wrap: wrap; gap: 0.6rem; }\n.gp-row > * { flex: 1 1 140px; }\nfieldset { border: 0; padding: 0; margin: 0 0 1rem; min-width: 0; }\nlegend { font-size: 0.9rem; color: var(--gp-heading); margin-bottom: 0.4rem; padding: 0; }\n.gp-hint { font-size: 0.84rem; color: var(--gp-muted); margin: 0.2rem 0 0; }\n\n.gp-error { color: var(--gp-warn); font-size: 0.88rem; margin: 0.25rem 0; }\n.gp-ok { display: flex; gap: 0.6rem; align-items: flex-start; background: var(--gp-good-bg); border: 1px solid var(--gp-good-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-ok > .gp-ic { color: var(--gp-good); width: 1.4em; height: 1.4em; }\n.gp-alert { background: var(--gp-warn-bg); border: 1px solid var(--gp-warn-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-muted { color: var(--gp-muted); }\n.gp-loading { color: var(--gp-muted); text-align: center; padding: 1.5rem 0; }\n.gp-hidden { display: none !important; }\n.gp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.gp-center { text-align: center; }\n.gp-tag { font-size: 0.78rem; padding: 0.1rem 0.5rem; border-radius: 4px; background: var(--gp-soft); border: 1px solid var(--gp-line); color: var(--gp-muted); white-space: nowrap; }\n\n/* Status: a ringed icon and a coloured word, never colour alone. */\n.gp-chip { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.84rem; line-height: 1; white-space: nowrap; }\n.gp-chip .gp-ic { width: 1.25em; height: 1.25em; padding: 2px; border: 1.5px solid currentColor; border-radius: 999px; stroke-width: 3; }\n.gp-chip-ok { color: var(--gp-good); }\n.gp-chip-leader { color: var(--gp-heading); }\n.gp-chip-wait { color: var(--gp-wait); }\n.gp-chip-email { color: var(--gp-mail); }\n.gp-chip-bad { color: var(--gp-warn); }\n.gp-chip-neutral { color: var(--gp-muted); }\n\n/* ---------- Service Opportunities ---------- */\n.gp-filters { display: flex; gap: 0.4rem; overflow-x: auto; margin: 0 0 1rem; padding-bottom: 2px; scrollbar-width: none; }\n.gp-filters button { flex: none; margin: 0; }\n.gp-pair { display: grid; grid-template-columns: 1fr; gap: 0 1.25rem; }\n.gp-pair > .gp-section { min-width: 0; }\n@media (min-width: 720px) {\n  .gp-pair { grid-template-columns: 1fr 1fr; }\n}\n.gp-section { margin: 0 0 1.5rem; }\n.gp-section > h2 { margin-top: 0.5rem; }\n.gp-section > .gp-sub { margin: -0.4rem 0 0.6rem; font-size: 0.86rem; color: var(--gp-muted); }\na.gp-opp { display: grid; grid-template-columns: 3.6rem 1fr; gap: 0.9rem; align-items: start; }\n.gp-opp-body { min-width: 0; }\n/* Date tile: WED / 2 / Dec */\n.gp-tile { display: block; text-align: center; border-right: 1px solid var(--gp-line); padding-right: 0.6rem; line-height: 1.1; }\n.gp-tile-dow { display: block; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gp-gold-deep); }\n.gp-tile-day { display: block; font-size: 1.5rem; color: var(--gp-heading); }\n.gp-tile-mon { display: block; font-size: 0.72rem; color: var(--gp-muted); }\na.gp-offer { display: flex; align-items: center; justify-content: center; gap: 0.4rem; text-align: center; color: var(--gp-heading); padding: 0.75rem 1rem; margin: 0 0 1rem; }\n.gp-offer strong { font-weight: normal; }\n.gp-more { text-align: center; margin-top: 1.5rem; }\n\n/* ---------- Service Requests ---------- */\n.gp-lede { text-align: center; max-width: 46ch; margin: -0.5rem auto 1rem; }\n.gp-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.7rem; }\na.gp-htile { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; text-align: center; min-height: 130px; padding: 1rem 0.6rem; border: 1px solid var(--gp-line); color: var(--gp-heading); text-decoration: none; background: transparent; }\na.gp-htile:hover, a.gp-htile:focus { background: rgba(29, 53, 87, 0.03); }\n.gp-htile .gp-icon { font-size: 2.2rem; line-height: 1; color: var(--gp-gold-deep); }\n.gp-htile strong { font-weight: normal; }\n\n/* ---------- Sign up ---------- */\n.gp-signup > h2 { font-size: 1.02rem; font-weight: bold; margin: 1.25rem 0 0.4rem; padding: 0; border: 0; }\n.gp-choice { display: flex; align-items: center; gap: 0.7rem; min-height: 52px; padding: 0.5rem 0.75rem; margin: 0 0 0.4rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; background: var(--gp-card); color: var(--gp-ink); cursor: pointer; font-size: 1rem; }\n.gp-choice input { width: 22px; height: 22px; accent-color: var(--gp-heading); flex: none; margin: 0; }\n.gp-choice-t { flex: 1; min-width: 0; }\n.gp-choice-open { margin-left: auto; font-size: 0.82rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-choice-on, .gp-choice:has(input:checked) { border-color: var(--gp-heading); box-shadow: 0 0 0 1px var(--gp-heading) inset; }\n.gp-choice-off { opacity: 0.55; cursor: default; background: var(--gp-soft); }\n.gp-seg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; }\n.gp-seg2 .gp-choice { margin: 0; }\n.gp-rolenote { font-size: 0.84rem; color: var(--gp-muted); margin: -0.2rem 0 0.5rem 2.6rem; }\n\n/* ---------- Confirm and My sign-ups ---------- */\n.gp-what h3 { margin: 0; }\n.gp-result h3 { margin: 0; color: var(--gp-heading); }\n.gp-private { margin-top: 0.5rem; padding: 0.6rem 0.75rem; border-radius: 4px; background: var(--gp-gold-wash); border: 1px solid #e8dcb6; font-size: 0.92rem; }\n.gp-private .gp-ic { color: var(--gp-gold-deep); }\n\n/* ---------- Leader page (Meadow layout, Hymnal look) ---------- */\n.gp-wrap.gp-app { max-width: 560px; padding: 0 0 96px; min-height: calc(100vh - 110px); }\n.gp-signin { padding: 1.5rem 1.25rem 0; }\n.gp-appbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 0.5rem; min-height: 60px; padding: 0.5rem 0.5rem 0.5rem 1rem; background: rgba(252, 252, 250, 0.97); border-bottom: 1px solid var(--gp-heading); }\n.gp-appbar-t { flex: 1; min-width: 0; }\n.gp-appbar-t .gp-ward { margin: 0; font-size: 0.78rem; }\n.gp-appbar-t .gp-who { margin: 0; font-size: 0.75rem; color: var(--gp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-appbar h1 { font-size: 1.25rem; font-weight: normal; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-icbtn { width: 44px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 4px; border: 0; background: transparent; color: var(--gp-heading); display: inline-grid; place-items: center; flex: none; }\n.gp-icbtn:hover { background: var(--gp-soft); }\n.gp-icbtn .gp-ic { width: 1.35em; height: 1.35em; }\n.gp-pad { padding: 1rem; }\n.gp-seclabel { font-size: 1.2rem; margin: 0.4rem 0 0.6rem; padding: 0; border: 0; }\n\n/* Tabs along the bottom */\n.gp-tabs { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 15; display: flex; align-items: flex-end; background: var(--gp-paper); border-top: 1px solid var(--gp-heading); padding: 0.3rem 0.25rem calc(0.4rem + env(safe-area-inset-bottom)); }\n.gp-tabs button { position: relative; flex: 1 1 0; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; min-height: 54px; justify-content: center; border: 0; background: none; font-size: 0.72rem; color: var(--gp-muted); padding: 0.2rem 0; margin: 0; border-radius: 0; }\n.gp-tabs button .gp-ic { width: 1.45em; height: 1.45em; }\n.gp-tabs button[aria-current='page'] { color: var(--gp-heading); background: none; }\n.gp-tabs button[aria-current='page']::before { content: ''; position: absolute; top: -5px; left: 25%; right: 25%; height: 2px; background: var(--gp-heading); }\n.gp-tabs .gp-tab-new { color: var(--gp-heading); }\n.gp-plus { width: 52px; height: 52px; border-radius: 8px; background: var(--gp-button, var(--gp-heading)); color: #ffffff; display: grid; place-items: center; margin-top: -24px; border: 3px solid var(--gp-paper); }\n.gp-pip { position: absolute; top: 2px; left: calc(50% + 6px); min-width: 19px; height: 19px; border-radius: 999px; background: var(--gp-wait-bg); color: var(--gp-wait); border: 1px solid var(--gp-wait-line); font-size: 0.7rem; display: grid; place-items: center; padding: 0 4px; }\n\n/* Opportunity list */\nbutton.gp-pcard { display: block; width: 100%; text-align: left; font-size: 1rem; color: var(--gp-ink); background: transparent; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; padding: 0.85rem 0; margin: 0; }\n/* 2.10: the list this device kept, shown while the page updates (nothing on it can be pressed). */\ndiv.gp-pcard.gp-stale { display: block; color: var(--gp-ink); border-top: 1px solid var(--gp-line); padding: 0.85rem 0; opacity: 0.7; }\n.gp-updating { color: var(--gp-muted); font-size: 0.9rem; margin: 0 0 0.4rem; }\n/* 2.10: the quiet Leader sign-in link at the foot of the Service Opportunities page. */\n.gp-leader-in-wrap { text-align: center; font-size: 0.85rem; margin: 1.6rem 0 0; }\n.gp-leader-in { color: var(--gp-muted); }\nbutton.gp-pcard:hover { background: rgba(29, 53, 87, 0.03); }\n.gp-pcard-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-pcard-h strong { font-weight: normal; color: var(--gp-heading); font-size: 1.03rem; }\n.gp-st { font-size: 0.78rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-st-open { color: var(--gp-good); }\n.gp-next { display: flex; align-items: center; gap: 0.4rem; margin-top: 0.35rem; font-size: 0.9rem; }\n.gp-next .gp-ic { color: var(--gp-gold-deep); }\n.gp-banner { position: relative; display: block; width: 100%; text-align: left; background: var(--gp-wait-bg); border: 1px solid var(--gp-wait-line); color: var(--gp-wait); border-radius: 4px; padding: 0.75rem 0.9rem; margin: 0 0 1rem; font-size: 1rem; }\n.gp-banner strong { font-weight: normal; }\n.gp-banner span { display: block; font-size: 0.86rem; margin-top: 0.2rem; padding-right: 1.5rem; }\n.gp-banner > .gp-ic { position: absolute; right: 0.75rem; top: 0.9rem; }\n\n/* Post screen */\n.gp-sum { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0 0 0.7rem; }\n.gp-linkrow { display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0.3rem 0.3rem 0.75rem; border: 1px solid var(--gp-line); border-radius: 4px; margin-bottom: 1rem; font-size: 0.88rem; }\n.gp-linkrow a { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-linkrow button { margin: 0; }\n.gp-strip { display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.15rem 0 0.6rem; margin: 0 0 0.6rem; scrollbar-width: none; }\n.gp-strip button { flex: none; width: 62px; min-height: 64px; padding: 0.35rem 0; margin: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: var(--gp-card); color: var(--gp-heading); display: flex; flex-direction: column; align-items: center; gap: 0.05rem; line-height: 1.15; }\n.gp-strip button.gp-all { width: auto; padding: 0 0.9rem; font-size: 0.86rem; }\n.gp-strip .gp-sw-w { font-size: 0.72rem; color: var(--gp-gold-deep); text-transform: uppercase; letter-spacing: 0.05em; }\n.gp-strip .gp-sw-d { font-size: 1.2rem; }\n.gp-strip .gp-sw-m { font-size: 0.7rem; color: var(--gp-muted); }\n.gp-strip .gp-sw-f { width: 8px; height: 8px; border-radius: 999px; margin-top: 0.1rem; background: #d9a43a; }\n.gp-strip .gp-sw-f.gp-sw-ok { background: var(--gp-good); }\n.gp-strip button[aria-pressed='true'] { background: var(--gp-heading); border-color: var(--gp-heading); color: #ffffff; }\n.gp-strip button[aria-pressed='true'] .gp-sw-w, .gp-strip button[aria-pressed='true'] .gp-sw-m { color: #e8dcb6; }\n.gp-dayhead { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; border-bottom: 1px solid var(--gp-heading); padding-bottom: 0.3rem; margin: 0.8rem 0 0.4rem; }\n.gp-dayhead h2 { font-size: 1.2rem; margin: 0; padding: 0; border: 0; }\n.gp-role { margin: 0.5rem 0 0.9rem; }\n.gp-role-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-role-h strong { font-weight: normal; color: var(--gp-heading); }\n.gp-role-c { font-size: 0.84rem; color: var(--gp-wait); white-space: nowrap; font-variant-numeric: tabular-nums; }\n.gp-role-c.gp-role-ok { color: var(--gp-good); }\n/* One line per person: name, status, then the buttons (Approve, Decline, Remove, Cancel this date).\n   On a phone the buttons wrap under the name. */\n.gp-person { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.6rem; padding: 0.55rem 0; border-top: 1px solid var(--gp-line); }\n.gp-person > :first-child { flex: 0 1 auto; min-width: 0; }\n.gp-bring { flex-basis: 100%; font-size: 0.84rem; color: var(--gp-muted); margin-top: -0.2rem; }\n.gp-actions { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-left: auto; max-width: 100%; }\n.gp-actions button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; white-space: nowrap; }\n@media (max-width: 559px) {\n  .gp-actions { flex-basis: 100%; margin-left: 0; }\n}\n\n/* Bottom sheet (•••) */\n.gp-scrim { position: fixed; inset: 0; background: rgba(29, 53, 87, 0.35); z-index: 30; }\n.gp-sheet { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 31; background: #ffffff; border-radius: 6px 6px 0 0; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.16); padding: 0.5rem 1rem calc(1rem + env(safe-area-inset-bottom)); max-height: 92vh; overflow: auto; animation: gp-up 0.3s cubic-bezier(0.16, 1, 0.3, 1); }\n@keyframes gp-up { from { transform: translate(-50%, 100%); } to { transform: translate(-50%, 0); } }\n.gp-grab { width: 40px; height: 5px; border-radius: 5px; background: var(--gp-line-strong); margin: 0.2rem auto 0.7rem; }\n.gp-sheet h2 { font-size: 1rem; margin: 0 0 0.3rem; padding: 0; border: 0; }\n.gp-opt { display: flex; align-items: center; justify-content: flex-start; gap: 0.75rem; width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; background: none; color: var(--gp-heading); text-align: left; padding: 0 0.25rem; margin: 0; }\n.gp-opt.gp-red { color: var(--gp-warn); }\n\n/* Six tabs (2.7 Forms): smaller labels that may wrap, so they fit a phone. */\n.gp-tabs.gp-tabs-6 button { font-size: 0.62rem; letter-spacing: -0.01em; min-width: 0; line-height: 1.15; text-align: center; hyphens: auto; }\n.gp-tabs.gp-tabs-6 .gp-plus { width: 46px; height: 46px; }\n\n/* Forms tab (2.7, decision 29): each request form with Copy link and QR code; the large code. */\n.gp-form-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem; }\n.gp-form-name { display: flex; align-items: center; gap: 0.6rem; min-width: 0; flex: 1 1 14rem; color: var(--gp-heading); }\n.gp-form-name strong { font-weight: normal; font-size: 1.02rem; overflow-wrap: anywhere; }\n.gp-form-icon { flex: none; font-size: 1.5rem; line-height: 1; }\n.gp-form-name .gp-ic { flex: none; width: 1.5rem; height: 1.5rem; color: var(--gp-gold-deep); }\n.gp-form-acts { display: flex; gap: 0.5rem; flex: none; }\n.gp-form-acts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-form-off { margin: 0; flex: 1 1 100%; font-size: 0.9rem; }\n.gp-forms-hint { border-top: 1px solid var(--gp-line); padding-top: 0.85rem; margin-top: 0; }\n.gp-qrview { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(420px, calc(100% - 2rem)); max-height: calc(100vh - 2rem); overflow: auto; z-index: 31; background: #ffffff; border-radius: 6px; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.2); padding: 1rem; text-align: center; }\n.gp-qrview h2 { font-size: 1.1rem; margin: 0 0 0.6rem; padding: 0; border: 0; }\n.gp-qrbox { margin: 0 auto; width: min(300px, 100%); }\n.gp-qr { display: block; width: 100%; height: auto; image-rendering: pixelated; }\n.gp-qrlink { font-size: 0.85rem; color: var(--gp-muted); overflow-wrap: anywhere; margin: 0.5rem 0 0.8rem; }\n.gp-qracts { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }\n.gp-qracts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-qrnote { margin-top: 0.7rem; }\n\n/* Full-screen form (New and Edit) */\n.gp-form-screen { background: var(--gp-paper); }\n.gp-blk { margin: 0 1rem 1rem; padding-top: 1rem; border-top: 1px solid var(--gp-line); }\n.gp-blk:first-of-type { border-top: 0; }\n.gp-blk > h2 { margin: 0 0 0.75rem; border: 0; padding: 0; font-size: 1.2rem; }\n.gp-segc { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--gp-soft); border: 1px solid var(--gp-line); border-radius: 4px; padding: 3px; gap: 3px; margin-bottom: 1rem; }\n.gp-segc button { min-height: 44px; margin: 0; border: 0; border-radius: 2px; background: none; font-size: 0.9rem; color: var(--gp-heading); padding: 0 0.3rem; }\n.gp-segc button[aria-checked='true'] { background: #ffffff; outline: 1px solid var(--gp-heading); color: var(--gp-heading); }\n.gp-sentence { font-size: 1.05rem; color: var(--gp-ink); margin: 0.4rem 0; }\n.gp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.3rem; margin: 0.3rem 0 0.6rem; }\n.gp-days button { min-height: 44px; margin: 0; padding: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: #ffffff; font-size: 0.86rem; color: var(--gp-heading); }\n.gp-days button[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-range { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }\n.gp-range label { margin-top: 0.2rem; }\n.gp-range > *, .gp-range input { min-width: 0; }\n.gp-weeks { margin-top: 0.75rem; }\n.gp-wk { margin-bottom: 0.6rem; }\n.gp-wk h3 { font-size: 0.82rem; color: var(--gp-muted); margin: 0 0 0.25rem; }\n.gp-drow { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; min-height: 48px; border-top: 1px solid var(--gp-line); gap: 0 0.5rem; }\n.gp-drow-t b { font-weight: normal; color: var(--gp-gold-deep); display: inline-block; width: 2.6rem; }\n.gp-drow.gp-off .gp-drow-t { color: #9aa3ae; text-decoration: line-through; }\n.gp-drow-r { display: inline-flex; align-items: center; gap: 0.5rem; }\n.gp-drow-own { flex-basis: 100%; margin: 0 0 0.6rem; padding: 0.4rem 0 0 0.75rem; border-left: 2px solid var(--gp-accent); }\n.gp-linkish { background: none; border: 0; padding: 0 0.25rem; margin: 0; min-height: 44px; font-size: 0.88rem; color: var(--gp-link); text-decoration: underline; text-underline-offset: 0.18em; }\n.gp-sw { position: relative; width: 50px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 0; background: transparent; border: 0; flex: none; }\n.gp-sw::before { content: ''; position: absolute; top: 7px; left: 0; width: 50px; height: 30px; border-radius: 999px; background: var(--gp-line-strong); transition: background 0.2s; }\n.gp-sw::after { content: ''; position: absolute; top: 10px; left: 3px; width: 24px; height: 24px; border-radius: 999px; background: #ffffff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); transition: transform 0.2s; }\n.gp-sw[aria-checked='true']::before { background: var(--gp-good); }\n.gp-sw[aria-checked='true']::after { transform: translateX(20px); }\n.gp-cal { max-width: 360px; user-select: none; }\n.gp-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; }\n.gp-cal-head strong { color: var(--gp-heading); font-weight: normal; }\n.gp-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }\n.gp-cal-dow { font-size: 0.74rem; text-align: center; color: var(--gp-muted); padding: 0.2rem 0; }\n.gp-cal-day { position: relative; aspect-ratio: 1 / 1; min-height: 44px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; font-size: 0.92rem; color: var(--gp-ink); font-variant-numeric: tabular-nums; }\n.gp-cal-day:hover { background: var(--gp-soft); border-color: var(--gp-line); }\n.gp-cal-day.gp-past { color: #a3acb8; text-decoration: line-through; }\n.gp-cal-day.gp-today { border-color: var(--gp-accent); }\n.gp-cal-day[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-dots { position: absolute; left: 50%; bottom: 4px; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 999px; background: var(--gp-gold-deep); }\n.gp-cal-day[aria-pressed='true'] .gp-dots { background: #ffffff; }\n.gp-kdot { display: inline-block; width: 7px; height: 7px; border-radius: 999px; background: var(--gp-gold-deep); vertical-align: 0.1em; margin-right: 0.2rem; }\n.gp-rrow { padding: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-rrow:first-child { border-top: 0; padding-top: 0; }\n.gp-stepper { display: inline-flex; align-items: center; border: 1px solid var(--gp-line-strong); border-radius: 4px; overflow: hidden; }\n.gp-stepper button { width: 44px; height: 44px; margin: 0; padding: 0; border: 0; border-radius: 0; background: #ffffff; color: var(--gp-heading); font-size: 1.2rem; }\n.gp-stepper input[type='number'] { width: 3.4rem; border: 0; border-radius: 0; text-align: center; padding: 0.3rem; }\n.gp-aud-pick { display: flex; flex-wrap: wrap; gap: 0.4rem; }\n.gp-aud-pick label { display: inline-flex; align-items: center; gap: 0.45rem; margin: 0; padding: 0.35rem 0.75rem 0.35rem 0.5rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; min-height: 44px; cursor: pointer; background: #ffffff; }\n.gp-aud-pick input { width: 20px; height: 20px; accent-color: var(--gp-heading); }\n.gp-savebar { position: sticky; bottom: 0; z-index: 12; display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.7rem 1rem calc(0.7rem + env(safe-area-inset-bottom)); background: rgba(252, 252, 250, 0.98); border-top: 1px solid var(--gp-heading); }\n.gp-savebar button { flex: 1 1 8rem; margin: 0; }\n.gp-errlist { margin: 0.4rem 0 0; padding-left: 1.1rem; color: var(--gp-warn); font-size: 0.88rem; }\n\n/* Waiting for approval */\n.gp-wcard { padding: 0.9rem 0; border-top: 1px solid var(--gp-line); }\n.gp-wcard ul { list-style: none; margin: 0.45rem 0 0.75rem; padding: 0; }\n.gp-wcard li { font-size: 0.9rem; padding: 0.2rem 0; }\n.gp-split { display: grid; grid-template-columns: 1.3fr 1fr; gap: 0.5rem; }\n.gp-split button { margin: 0; }\n\n/* Volunteers */\n.gp-vrow2 { display: flex; align-items: center; gap: 0.6rem; margin: 0.6rem 0 0.2rem; }\n.gp-vfilters { display: flex; gap: 0.3rem; overflow-x: auto; flex: 1; min-width: 0; scrollbar-width: none; padding-bottom: 2px; }\n.gp-vfilters button { flex: none; margin: 0; font-size: 0.84rem; padding: 0 0.75rem; }\n.gp-vsort { display: flex; align-items: center; gap: 0.35rem; color: var(--gp-muted); white-space: nowrap; flex: none; margin: 0; font-size: 0.86rem; }\n.gp-vsort select { width: auto; }\n.gp-vrow { padding: 0.65rem 0; border-top: 1px solid var(--gp-line); }\n.gp-vtop { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.55rem; }\n.gp-vname { color: var(--gp-heading); font-size: 1rem; }\n.gp-vacts { margin-left: auto; display: inline-flex; gap: 0.3rem; flex-wrap: wrap; }\n.gp-vacts button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-vmeta { font-size: 0.84rem; color: var(--gp-muted); margin-top: 0.2rem; }\n.gp-vmail { color: var(--gp-ink); }\n.gp-vkids { list-style: none; margin: 0.35rem 0 0 0.9rem; padding: 0; }\n.gp-vkids li { display: flex; align-items: center; gap: 0.35rem; font-size: 0.92rem; padding: 0.15rem 0; }\n.gp-vkids .gp-ic { color: var(--gp-gold-deep); }\n@media (max-width: 559px) {\n  .gp-vrow2 { flex-direction: column; align-items: stretch; }\n  .gp-vsort { justify-content: flex-end; }\n}\n.gp-preapprove { margin-top: 1.25rem; padding-top: 0.75rem; border-top: 1px solid var(--gp-heading); }\n\n/* ---------- 2.6 meals (decision 28): category picture, meal block, progress ---------- */\n/* A fixed box, so the page doesn't jump while the picture loads. */\n.gp-pic { overflow: hidden; background: var(--gp-soft); border-radius: 4px; }\n.gp-pic img { display: block; width: 100%; height: 100%; object-fit: cover; }\n.gp-pic-top { aspect-ratio: 4 / 1; margin: 0 0 0.9rem; }\n.gp-pic-thumb { width: 72px; height: 72px; flex: none; }\n/* 2.10.2 (decision 36): the square comes from the drawing, about a fifth of the way in. */\n.gp-pic-thumb img { object-position: 20% center; }\na.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 72px; }\n@media (max-width: 400px) {\n  a.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 56px; }\n  .gp-pic-thumb { width: 56px; height: 56px; }\n}\n.gp-meal { margin: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-meal-row { display: grid; grid-template-columns: minmax(7.5rem, auto) 1fr; gap: 0.2rem 0.8rem; padding: 0.45rem 0; border-bottom: 1px solid var(--gp-line); font-size: 0.95rem; }\n.gp-meal-k { color: var(--gp-muted); font-size: 0.86rem; }\n.gp-meal-v { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }\n/* 2.10.2 (Sam): the Allergies row is gold, with a darker label (5.52:1) and a gold border, this block only. */\n.gp-meal-row.gp-allergy { background: #f2d884; border: 1px solid #c9a74a; border-radius: 4px; padding: 0.55rem 0.7rem; margin: 0.4rem 0; }\n.gp-allergy .gp-meal-k { display: inline-flex; align-items: center; gap: 0.35rem; color: #8a3a20; font-weight: bold; font-size: 0.92rem; }\n.gp-allergy .gp-meal-v { color: var(--gp-ink); font-weight: bold; }\n@media (max-width: 400px) {\n  .gp-meal-row { grid-template-columns: 1fr; }\n}\n.gp-progress { margin: 0.8rem 0; }\n.gp-progress > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; color: var(--gp-heading); }\n.gp-prow { display: flex; align-items: flex-start; gap: 0.6rem; min-height: 44px; padding: 0.45rem 0; border-top: 1px solid var(--gp-line); margin: 0; }\n.gp-prow input { width: 22px; height: 22px; accent-color: var(--gp-good); flex: none; margin: 0.1rem 0 0; }\n.gp-prow .gp-ic { color: var(--gp-good); flex: none; }\n.gp-prow-by { display: block; font-size: 0.82rem; color: var(--gp-muted); }\n.gp-prow-box { display: inline-block; width: 1em; height: 1em; margin: 0.25rem 0.2rem 0; border: 1.5px solid var(--gp-line-strong); border-radius: 3px; flex: none; }\n.gp-reqnote { margin: 0 1rem 0.5rem; padding: 0.7rem 0.9rem; background: var(--gp-gold-wash); border-left: 3px solid var(--gp-accent); border-radius: 4px; font-size: 0.92rem; }\n.gp-reqnote .gp-note { margin: 0; }\n.gp-showrow { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; min-height: 48px; border-top: 1px solid var(--gp-line); border-bottom: 1px solid var(--gp-line); margin: 0.6rem 0; }\n.gp-nodates { margin: 0.8rem 0; padding: 0.8rem 1rem; border: 1px dashed var(--gp-line-strong); border-radius: 4px; }\n.gp-nodates button { margin: 0.5rem 0 0; }\n\n.gp-footer {\n  position: relative;\n  z-index: 1;\n  max-width: 560px;\n  margin: 1rem auto 1.25rem;\n  padding: 0.35rem 1rem;\n  font-size: 0.78rem;\n  color: var(--gp-muted);\n  text-align: center;\n}\n.gp-footer p { margin: 0.3rem 0; }\n.gp-app ~ .gp-footer { margin-bottom: 96px; }\n\n@media (max-width: 559px) {\n  /* Phones: a shorter band, so the part above the page shows the whole picture, not just sky. */\n  body::before { height: 180px; }\n  .gp-wrap { margin-top: 140px; padding: 1.25rem 1rem 1.5rem; }\n  .gp-wrap.gp-app { margin-top: 72px; }\n  h1 { font-size: 1.4rem; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * { transition: none !important; animation: none !important; }\n}\n@media (prefers-reduced-motion: reduce) {\n  /* No turning: a still, dotted ring says the same thing. */\n  .gp-spin { animation: none; border-style: dotted; border-right-color: currentColor; }\n}\n\n/* Print: no band, no tabs or buttons, black ink. */\n@media print {\n  body { background: #ffffff; color: #000000; }\n  body::before, .gp-tabs, .gp-filters, .gp-savebar, .gp-sheet, .gp-scrim, .gp-icbtn, .gp-actions, .gp-more, button { display: none !important; }\n  .gp-wrap { margin: 0; max-width: none; box-shadow: none; background: #ffffff; padding: 0; }\n  h1, h2, h3, a, .gp-meta, .gp-muted, .gp-ward, .gp-chip, .gp-w, .gp-tile-dow, .gp-tile-day { color: #000000 !important; }\n  h2, .gp-appbar, .gp-dayhead { border-color: #000000; }\n  .gp-appbar { position: static; }\n  /* The leader page's large QR code (2.7): only the form's name, the code and its link. */\n  .gp-print-qr > * { display: none !important; }\n  .gp-print-qr > .gp-sheethost { display: block !important; }\n  .gp-print-qr .gp-qrview { position: static; transform: none; width: auto; max-height: none; box-shadow: none; padding: 2rem 0 0; }\n  .gp-print-qr .gp-qrbox { width: 9cm; }\n  .gp-print-qr .gp-qrnote { display: none !important; }\n}\n</style>\n</head>\n<body>\n<main class=\"gp-wrap\">\n  <header class=\"gp-head\">\n    <p class=\"gp-ward\">{{WARD_NAME}}</p>\n    <h1 id=\"gp-title\">{{PAGE_TITLE}}</h1>\n  </header>\n  <div id=\"gp-main\"><p class=\"gp-loading\">Loading…</p></div>\n</main>\n<footer class=\"gp-footer\" id=\"gp-footer\">\n  <p>This page is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.</p>\n  <p class=\"gp-contact\">Contact: <a href=\"mailto:{{CONTACT_EMAIL}}\">{{CONTACT_EMAIL}}</a></p>\n</footer>\n<script>\n/* Service Portal page code, shared by every page (inlined by build.mjs).\n   Hub pages talk to the web app with fetch; the fallback pages served by the script itself use\n   google.script.run. Data only ever reaches the page through textContent, never as HTML. */\nvar GP = (function () {\n  'use strict';\n  var cfg = { page: '', wardName: '', webAppUrl: '', contact: '', fallback: false };\n  var GET_ACTIONS = { serve: true, post: true };\n  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];\n  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];\n  var AUDIENCES = ['Brothers', 'Sisters', 'Youth', 'Children'];\n\n  function init(c) {\n    cfg = {\n      page: c.page || '',\n      wardName: c.wardName || '',\n      webAppUrl: c.webAppUrl || '',\n      contact: c.contact || '',\n      fallback: !!c.fallback,\n    };\n    return cfg;\n  }\n\n  function config() {\n    return cfg;\n  }\n\n  // ---------- talking to the script ----------\n\n  function call(action, data) {\n    data = data || {};\n    var req = { action: action };\n    Object.keys(data).forEach(function (k) {\n      req[k] = data[k];\n    });\n    if (cfg.fallback) {\n      return new Promise(function (resolve, reject) {\n        google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).gpApi(req);\n      });\n    }\n    var opts;\n    var url = cfg.webAppUrl;\n    if (GET_ACTIONS[action]) {\n      url += '?api=' + encodeURIComponent(action) + (data.p ? '&p=' + encodeURIComponent(data.p) : '');\n      opts = { method: 'GET', redirect: 'follow' };\n    } else {\n      // A text/plain body keeps this a \"simple\" request: no preflight.\n      opts = { method: 'POST', body: JSON.stringify(req), redirect: 'follow' };\n    }\n    return fetch(url, opts).then(function (res) {\n      if (!res.ok) throw new Error('HTTP ' + res.status);\n      return res.json();\n    });\n  }\n\n  function parseHash(h) {\n    var out = {};\n    String(h || '')\n      .replace(/^#/, '')\n      .split('&')\n      .forEach(function (part) {\n        if (!part) return;\n        var i = part.indexOf('=');\n        var k = i < 0 ? part : part.slice(0, i);\n        var v = i < 0 ? '' : part.slice(i + 1);\n        try {\n          out[decodeURIComponent(k)] = decodeURIComponent(v);\n        } catch (e) {\n          out[k] = v;\n        }\n      });\n    return out;\n  }\n\n  function hash() {\n    if (cfg.fallback) {\n      return new Promise(function (resolve) {\n        google.script.url.getLocation(function (loc) {\n          resolve(parseHash(loc.hash));\n        });\n      });\n    }\n    return Promise.resolve(parseHash(window.location.hash));\n  }\n\n  /**\n   * Replaces the part of the address after # without a new history entry (2.8: the sign-in pass\n   * leaves the address bar at once). h: an object ({k: …}) or '' to remove it. The fallback page\n   * lives in Google's frame, so it asks google.script.history, keeping ?page=<this page>.\n   */\n  function setHash(h) {\n    var tail = typeof h === 'string' ? h : hashString(h);\n    try {\n      if (cfg.fallback) {\n        if (typeof google !== 'undefined' && google.script && google.script.history) google.script.history.replace(null, { page: cfg.page }, tail);\n        return;\n      }\n      var loc = window.location;\n      if (window.history && window.history.replaceState) {\n        window.history.replaceState(null, '', tail ? '#' + tail : (loc.pathname || '') + (loc.search || ''));\n      } else {\n        loc.hash = tail;\n      }\n    } catch (e) {\n      // the page still works; only the address bar keeps the old part\n    }\n  }\n\n  function hashString(h) {\n    return Object.keys(h || {})\n      .map(function (k) {\n        return k + '=' + encodeURIComponent(h[k]);\n      })\n      .join('&');\n  }\n\n  // ---------- showing a wait (2.9.2) ----------\n\n  // Every button or control that waits on the script says so (decision 33): disabled, a spinner,\n  // a working label, aria-busy and one polite live region; after 8 seconds \"still working…\". No\n  // timer ever touches the request itself.\n  var BUSY_SLOW_MS = 8000;\n  var BUSY_SLOW = ' still working…';\n  var LABELS = {\n    publish: 'Publishing…',\n    save: 'Saving…',\n    approve: 'Approving…',\n    confirm: 'Confirming…',\n    signup: 'Signing up…',\n    send: 'Sending…',\n    work: 'Working…',\n  };\n  var liveRegion = null;\n\n  /** Says text in the page's one polite live region (made on first use); '' empties it. */\n  function liveSay(text) {\n    try {\n      if (typeof document === 'undefined' || !document || !document.body || typeof document.createElement !== 'function') return;\n      if (!liveRegion || liveRegion.parentNode === null) {\n        liveRegion = document.createElement('div');\n        liveRegion.className = 'gp-sr';\n        liveRegion.setAttribute('role', 'status');\n        liveRegion.setAttribute('aria-live', 'polite');\n        document.body.appendChild(liveRegion);\n      }\n      liveRegion.textContent = text;\n    } catch (e) {\n      // the button still shows the wait; only the screen-reader line is missing\n    }\n  }\n\n  function spinner() {\n    var s = document.createElement('span');\n    s.className = 'gp-spin';\n    s.setAttribute('aria-hidden', 'true');\n    return s;\n  }\n\n  function hasTimers() {\n    return typeof setTimeout === 'function' && typeof clearTimeout === 'function';\n  }\n\n  /** True while a busy() on this control is not yet done. */\n  function isBusy(control) {\n    return !!(control && control._gpBusy);\n  }\n\n  /**\n   * Shows that control is waiting on the script; returns done(), which puts it back exactly as it\n   * was (its own label, disabled and aria-busy). done() may be called twice, or after the page\n   * replaced the control; a busy() on a control that is already busy gives a harmless done().\n   * Buttons show a spinner and the label (an icon-only button, with no text of its own, the spinner\n   * alone; the live region still says the label); a checkbox, select or switch keeps its look,\n   * with a spinner beside it.\n   */\n  function busy(control, label) {\n    var noop = function () {};\n    if (!control || control._gpBusy) return noop;\n    label = label ? String(label) : LABELS.work;\n    var tag = String(control.tagName || '').toUpperCase();\n    var type = String(control.type || (typeof control.getAttribute === 'function' ? control.getAttribute('type') : '') || '').toLowerCase();\n    var role = typeof control.getAttribute === 'function' ? control.getAttribute('role') : null;\n    var inputButton = tag === 'INPUT' && (type === 'submit' || type === 'button');\n    var relabel = (tag === 'BUTTON' && role !== 'switch') || inputButton;\n    var st = {\n      disabled: !!control.disabled,\n      aria: typeof control.getAttribute === 'function' ? control.getAttribute('aria-busy') : null,\n      nodes: null,\n      text: '',\n      value: control.value,\n      labelNode: null,\n      swapped: false,\n      side: null,\n      timer: null,\n      over: false,\n    };\n    control._gpBusy = st;\n\n    function show(text) {\n      if (inputButton) control.value = text;\n      else if (st.labelNode) st.labelNode.textContent = text;\n      liveSay(text);\n    }\n\n    try {\n      control.disabled = true;\n      control.setAttribute('aria-busy', 'true');\n      control.className = (control.className ? control.className + ' ' : '') + 'gp-busy';\n      if (relabel && !inputButton) {\n        var kids = control.childNodes || control.children || [];\n        st.nodes = Array.prototype.slice.call(kids);\n        st.text = control.textContent;\n        st.swapped = true;\n        control.textContent = '';\n        control.appendChild(spinner());\n        // An icon-only button (the ••• menu) is too small for words: the spinner alone.\n        if (String(st.text || '').trim()) {\n          st.labelNode = document.createElement('span');\n          control.appendChild(st.labelNode);\n        }\n      } else if (!relabel && control.parentNode && typeof control.parentNode.insertBefore === 'function') {\n        st.side = spinner();\n        control.parentNode.insertBefore(st.side, control.nextSibling || null);\n      }\n      show(label);\n      if (hasTimers()) {\n        st.timer = setTimeout(function () {\n          st.timer = null;\n          if (!st.over) show(label + BUSY_SLOW);\n        }, BUSY_SLOW_MS);\n      }\n    } catch (e) {\n      // a control the page can't relabel still counts as busy until done()\n    }\n\n    return function done() {\n      if (st.over) return;\n      st.over = true;\n      if (st.timer !== null && hasTimers()) clearTimeout(st.timer);\n      st.timer = null;\n      if (control._gpBusy === st) control._gpBusy = null;\n      try {\n        if (st.swapped) {\n          control.textContent = '';\n          if (st.nodes && st.nodes.length) {\n            st.nodes.forEach(function (n) {\n              control.appendChild(n);\n            });\n          } else {\n            control.textContent = st.text;\n          }\n        }\n        if (inputButton) control.value = st.value;\n        if (st.side && st.side.parentNode && typeof st.side.parentNode.removeChild === 'function') st.side.parentNode.removeChild(st.side);\n        control.disabled = st.disabled;\n        if (st.aria !== null && st.aria !== undefined) control.setAttribute('aria-busy', st.aria);\n        else if (typeof control.removeAttribute === 'function') control.removeAttribute('aria-busy');\n        else control.setAttribute('aria-busy', 'false');\n        control.className = String(control.className || '')\n          .split(' ')\n          .filter(function (c) {\n            return c && c !== 'gp-busy';\n          })\n          .join(' ');\n        if (liveRegion && (liveRegion.textContent === label || liveRegion.textContent === label + BUSY_SLOW)) liveRegion.textContent = '';\n      } catch (e) {\n        // the control left the page; nothing to put back\n      }\n    };\n  }\n\n  /**\n   * busy(control, label) around promiseFn(): done() when it settles either way, passing its answer\n   * or error through. While control is busy, a second call returns at once (undefined) without\n   * calling promiseFn, so a second click or Enter sends nothing.\n   */\n  function busyCall(control, label, promiseFn) {\n    if (isBusy(control)) return Promise.resolve(undefined);\n    var done = busy(control, label);\n    var p;\n    try {\n      p = Promise.resolve(promiseFn());\n    } catch (e) {\n      done();\n      return Promise.reject(e);\n    }\n    return p.then(\n      function (v) {\n        done();\n        return v;\n      },\n      function (e) {\n        done();\n        throw e;\n      }\n    );\n  }\n\n  // ---------- remembered on this device (2.8.2) ----------\n\n  /**\n   * A storage key of its own for this portal: prefix + a short hash (FNV-1a, base 36) of the web\n   * app address, so two portals on one hub origin never share a key.\n   */\n  function portalKey(prefix) {\n    return prefix + fingerprint(cfg.webAppUrl);\n  }\n\n  /** A short one-way fingerprint of a text (FNV-1a, 32 bits, base 36): tells texts apart, keeps none. */\n  function fingerprint(text) {\n    var s = String(text || '');\n    var h = 0x811c9dc5;\n    for (var i = 0; i < s.length; i++) {\n      h ^= s.charCodeAt(i);\n      h = Math.imul(h, 0x01000193) >>> 0;\n    }\n    return h.toString(36);\n  }\n\n  /** window.localStorage, or null when the browser blocks it (reading it can throw). */\n  function localStore() {\n    try {\n      var ls = window.localStorage;\n      return ls && typeof ls.getItem === 'function' ? ls : null;\n    } catch (e) {\n      return null;\n    }\n  }\n\n  /** The stored text, or '' when there is none or storage is blocked. Never throws. */\n  function storeGet(key) {\n    try {\n      var ls = localStore();\n      var v = ls ? ls.getItem(key) : null;\n      return typeof v === 'string' ? v : '';\n    } catch (e) {\n      return '';\n    }\n  }\n\n  /** Stores the text; true only when it reads back as written (some frames keep nothing). */\n  function storeSet(key, value) {\n    try {\n      var ls = localStore();\n      if (!ls) return false;\n      ls.setItem(key, value);\n      return ls.getItem(key) === value;\n    } catch (e) {\n      return false;\n    }\n  }\n\n  /** Removes the key; never throws. */\n  function storeRemove(key) {\n    try {\n      var ls = localStore();\n      if (ls) ls.removeItem(key);\n    } catch (e) {\n      // nothing was stored, or it can't be reached\n    }\n  }\n\n  /** Address of another portal page: hub file, or the web app's ?page= in the fallback. */\n  function pageUrl(page, h) {\n    var tail = hashString(h);\n    var base = cfg.fallback ? cfg.webAppUrl + '?page=' + page : page + '.html';\n    return base + (tail ? '#' + tail : '');\n  }\n\n  // ---------- DOM ----------\n\n  /** el('a', {href: x, class: 'y', onclick: fn}, ['text', node]) — text only via textContent. */\n  function el(tag, attrs, children) {\n    var node = document.createElement(tag);\n    Object.keys(attrs || {}).forEach(function (k) {\n      var v = attrs[k];\n      if (v === null || v === undefined || v === false) return;\n      if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);\n      else if (k === 'class') node.className = v;\n      else if (k === 'text') node.textContent = v;\n      else if (k === 'value') node.value = v;\n      else if (k === 'checked') node.checked = !!v;\n      else if (k === 'href') node.setAttribute('href', safeHref(v));\n      else node.setAttribute(k, v === true ? '' : String(v));\n    });\n    (Array.isArray(children) ? children : children === undefined ? [] : [children]).forEach(function (c) {\n      if (c === null || c === undefined || c === false) return;\n      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);\n    });\n    return node;\n  }\n\n  function safeHref(v) {\n    var s = String(v);\n    return /^(https?:|mailto:|[a-z0-9-]+\\.html|#|\\?)/i.test(s) ? s : '#';\n  }\n\n  function $(id) {\n    return document.getElementById(id);\n  }\n\n  function clear(node) {\n    node.innerHTML = '';\n    return node;\n  }\n\n  function show(node, children) {\n    clear(node);\n    (Array.isArray(children) ? children : [children]).forEach(function (c) {\n      if (c) node.appendChild(c);\n    });\n  }\n\n  function message(kind, text) {\n    return el('div', { class: kind === 'ok' ? 'gp-ok' : 'gp-alert', role: kind === 'ok' ? 'status' : 'alert' }, text);\n  }\n\n  /** Turns the footer's contact into a mail link, or hides it when there is no contact. */\n  function footer() {\n    var f = $('gp-footer');\n    if (!f) return;\n    var c = f.querySelector('.gp-contact');\n    if (c && !cfg.contact) c.className += ' gp-hidden';\n  }\n\n  /**\n   * \"Try this link instead\": the script's own page. h ({k: …}) is what goes after # (2.8.2: the\n   * leader page passes its remembered link, which is no longer in the address bar); without it,\n   * whatever is after # now. Never in the query string.\n   */\n  function unreachable(page, h) {\n    var tail = h ? hashString(h) : '';\n    var url = cfg.webAppUrl + '?page=' + page + (tail ? '#' + tail : window.location && window.location.hash ? window.location.hash : '');\n    // The address can hold a link after # (2.8.2), so the text is a label, never the address.\n    return el('div', { class: 'gp-alert', role: 'alert' }, [\n      \"Can't load right now. Try this link instead: \",\n      el('a', { href: url }, page === 'leader' ? \"Open the portal's own leader page\" : \"Open the portal's own page\"),\n    ]);\n  }\n\n  function errorText(res) {\n    return (res && res.error) || 'Something went wrong. Please try again.';\n  }\n\n  function copyText(text, button) {\n    function done() {\n      if (button) {\n        var old = button.textContent;\n        button.textContent = 'Copied';\n        setTimeout(function () {\n          button.textContent = old;\n        }, 1500);\n      }\n    }\n    if (navigator.clipboard && navigator.clipboard.writeText) {\n      navigator.clipboard.writeText(text).then(done, function () {\n        window.prompt('Copy this link:', text);\n      });\n    } else {\n      window.prompt('Copy this link:', text);\n    }\n  }\n\n  // ---------- pure helpers ----------\n\n  function isDate(s) {\n    if (typeof s !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return false;\n    var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));\n    return d.getUTCMonth() === +s.slice(5, 7) - 1 && d.getUTCDate() === +s.slice(8, 10);\n  }\n\n  function utc(s) {\n    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));\n  }\n\n  function iso(ms) {\n    var d = new Date(ms);\n    var m = d.getUTCMonth() + 1;\n    var day = d.getUTCDate();\n    return d.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** Every date from start to end (inclusive) on the given weekdays (0 = Sunday; none = all). At most 100. */\n  function expandDates(start, end, weekdays) {\n    if (!isDate(start) || !isDate(end)) return [];\n    var days = weekdays && weekdays.length ? weekdays.map(Number) : [0, 1, 2, 3, 4, 5, 6];\n    var out = [];\n    for (var t = utc(start); t <= utc(end) && out.length < 100; t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) out.push(iso(t));\n    }\n    return out;\n  }\n\n  /** A post's audiences in the fixed order (Brothers, Sisters, Youth, Children). */\n  function audiencesOf(p) {\n    var have = p.audiences || [];\n    return AUDIENCES.filter(function (a) {\n      return have.indexOf(a) >= 0;\n    });\n  }\n\n  /** 'Brothers · Sisters' (the fixed order). */\n  function audienceLine(p) {\n    return audiencesOf(p).join(' · ');\n  }\n\n  /**\n   * {Everyone: [], Brothers: [], Sisters: [], Youth: [], Children: []}, each post in exactly one\n   * group: Everyone when it has more than one audience, else its one audience (decision 23).\n   * Full posts last in each group.\n   */\n  function groupByAudience(posts) {\n    var out = { Everyone: [] };\n    AUDIENCES.forEach(function (a) {\n      out[a] = [];\n    });\n    (posts || []).forEach(function (p) {\n      var aud = audiencesOf(p);\n      if (aud.length > 1) out.Everyone.push(p);\n      else if (aud.length === 1) out[aud[0]].push(p);\n    });\n    ['Everyone'].concat(AUDIENCES).forEach(function (a) {\n      out[a] = out[a]\n        .filter(function (p) {\n          return !p.full;\n        })\n        .concat(\n          out[a].filter(function (p) {\n            return p.full;\n          })\n        );\n    });\n    return out;\n  }\n\n  /** 'Thu, Dec 3' */\n  function fmtDate(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return DAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** '6:30 PM' */\n  function fmtTime(t) {\n    if (!/^\\d{2}:\\d{2}$/.test(String(t || ''))) return '';\n    var h = +t.slice(0, 2);\n    return (h % 12 === 0 ? 12 : h % 12) + ':' + t.slice(3) + (h < 12 ? ' AM' : ' PM');\n  }\n\n  function fmtTimes(start, end) {\n    if (!start) return '';\n    return fmtTime(start) + (end ? '–' + fmtTime(end) : '');\n  }\n\n  function fillBar(filled, needed) {\n    var pct = needed ? Math.min(100, Math.round((filled / needed) * 100)) : 0;\n    return el('div', { class: 'gp-bar', role: 'img', 'aria-label': filled + ' of ' + needed + ' filled' }, [\n      el('span', { style: 'width:' + pct + '%' }),\n    ]);\n  }\n\n  // ---------- 2.5: icons, status chips, dates, the scheduler ----------\n\n  var LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];\n  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];\n  var SVG_NS = 'http://www.w3.org/2000/svg';\n\n  /** One stroke family (24 x 24): each icon is a list of [shape, attributes]. */\n  var ICONS = {\n    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],\n    clock: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 7.5V12l3 2' }]],\n    mail: [['rect', { x: 3.5, y: 5.5, width: 17, height: 13, rx: 2 }], ['path', { d: 'M4 7l8 6 8-6' }]],\n    x: [['path', { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }]],\n    shield: [['path', { d: 'M12 3.5l7 3v5.2c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.5z' }]],\n    dot: [['circle', { cx: 12, cy: 12, r: 2.5 }]],\n    plus: [['path', { d: 'M12 5v14M5 12h14' }]],\n    cal: [['rect', { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2 }], ['path', { d: 'M3.5 9.5h17M8 3v4M16 3v4' }]],\n    repeat: [['path', { d: 'M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5A3.5 3.5 0 0 1 16.5 18H5l3 3' }]],\n    users: [['circle', { cx: 9, cy: 8.5, r: 3.2 }], ['path', { d: 'M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5' }], ['circle', { cx: 17, cy: 9.5, r: 2.5 }], ['path', { d: 'M16 14.2c2.4.1 4 1.7 4.5 4.3' }]],\n    user: [['circle', { cx: 12, cy: 8.5, r: 3.5 }], ['path', { d: 'M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6' }]],\n    alert: [['path', { d: 'M12 4l9 15.5H3z' }], ['path', { d: 'M12 10v4M12 16.8v.2' }]],\n    chevR: [['path', { d: 'M9.5 6l6 6-6 6' }]],\n    chevL: [['path', { d: 'M14.5 6l-6 6 6 6' }]],\n    copy: [['rect', { x: 8.5, y: 8.5, width: 11, height: 11, rx: 2 }], ['path', { d: 'M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5' }]],\n    link: [['path', { d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1' }], ['path', { d: 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' }]],\n    edit: [['path', { d: 'M4.5 19.5l1-4 10-10a2.1 2.1 0 0 1 3 3l-10 10z' }], ['path', { d: 'M14 7l3 3' }]],\n    list: [['path', { d: 'M9 6.5h11M9 12h11M9 17.5h11' }], ['circle', { cx: 4.8, cy: 6.5, r: 0.6 }], ['circle', { cx: 4.8, cy: 12, r: 0.6 }], ['circle', { cx: 4.8, cy: 17.5, r: 0.6 }]],\n    more: [['circle', { cx: 5.5, cy: 12, r: 1 }], ['circle', { cx: 12, cy: 12, r: 1 }], ['circle', { cx: 18.5, cy: 12, r: 1 }]],\n    lock: [['rect', { x: 5, y: 10.5, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5' }]],\n    qr: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7 }], ['path', { d: 'M13.5 13.5h3v3h-3zM18 18h2.5v2.5H18z' }]],\n    print: [['path', { d: 'M7 9V3.5h10V9' }], ['rect', { x: 3.5, y: 9, width: 17, height: 8, rx: 1.5 }], ['path', { d: 'M7 14.5h10v6H7z' }]],\n    send: [['path', { d: 'M4 12l16-7.5-5.5 16-3-6.5z' }], ['path', { d: 'M11.5 14L20 4.5' }]],\n    flag: [['path', { d: 'M5.5 21V4.5' }], ['path', { d: 'M5.5 5h11l-2 4 2 4h-11' }]],\n    doc: [['path', { d: 'M6.5 3.5h7.5l4 4v13h-11.5z' }], ['path', { d: 'M14 3.5v4h4M9.5 12h5.5M9.5 15.5h5.5' }]],\n    download: [['path', { d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5' }], ['path', { d: 'M5 19.5h14' }]],\n  };\n\n  function svgNode(tag) {\n    return document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);\n  }\n\n  /** An icon as an SVG element (built node by node: nothing is parsed as HTML). */\n  function icon(name) {\n    var svg = svgNode('svg');\n    svg.setAttribute('class', 'gp-ic');\n    svg.setAttribute('viewBox', '0 0 24 24');\n    svg.setAttribute('aria-hidden', 'true');\n    svg.setAttribute('focusable', 'false');\n    (ICONS.hasOwnProperty(name) ? ICONS[name] : []).forEach(function (shape) {\n      var n = svgNode(shape[0]);\n      Object.keys(shape[1]).forEach(function (k) {\n        n.setAttribute(k, String(shape[1][k]));\n      });\n      svg.appendChild(n);\n    });\n    return svg;\n  }\n\n  /** Status: a ringed icon and a coloured word, never colour alone. */\n  var CHIPS = {\n    approved: ['ok', 'check', 'Approved'],\n    leader: ['leader', 'shield', 'Leader'],\n    needs: ['wait', 'clock', 'Needs approval'],\n    email: ['email', 'mail', 'Email not confirmed'],\n    declined: ['bad', 'x', 'Declined'],\n    revoked: ['bad', 'x', 'Revoked'],\n    confirmed: ['ok', 'check', 'Confirmed'],\n  };\n\n  /** kind: approved|leader|needs|email|declined|revoked|confirmed; anything else is a neutral chip showing word. */\n  function chip(kind, word) {\n    var c = CHIPS.hasOwnProperty(kind) ? CHIPS[kind] : ['neutral', 'dot', String(word || kind || 'Unknown')];\n    return el('span', { class: 'gp-chip gp-chip-' + c[0] }, [icon(c[1]), el('span', {}, c[2])]);\n  }\n\n  // The 2.4 volunteer enum (listVolunteers status, listPosts volunteerStatus) and today's words.\n  var ENUM_KIND = { leader: 'leader', approved: 'approved', needs_approval: 'needs', email_not_confirmed: 'email', declined: 'declined', revoked: 'revoked' };\n  var WORD_KIND = { 'Waiting-email': 'email', 'Waiting-approval': 'needs', Confirmed: 'confirmed', Approved: 'approved', Declined: 'declined', Revoked: 'revoked' };\n\n  /** The chip kind for a sign-up or a volunteer, from whatever the answer carries; '' when unknown. */\n  function signupKind(o) {\n    if (!o || typeof o !== 'object') return '';\n    if (ENUM_KIND.hasOwnProperty(o.volunteerStatus)) return ENUM_KIND[o.volunteerStatus];\n    if (o.leader === true || o.isLeader === true) return 'leader';\n    var st = o.status;\n    if (ENUM_KIND.hasOwnProperty(st)) return ENUM_KIND[st];\n    if (WORD_KIND.hasOwnProperty(st)) return WORD_KIND[st];\n    if (st === 'Pending') return o.emailConfirmed ? 'needs' : 'email';\n    return '';\n  }\n\n  /** The chip for a sign-up or volunteer; an unknown status shows its raw word. */\n  function statusChip(o) {\n    return chip(signupKind(o), o && o.status ? o.status : '');\n  }\n\n  function weekday(s) {\n    return isDate(s) ? DAYS[new Date(utc(s)).getUTCDay()] : '';\n  }\n\n  /** {dow: 'WED', day: '2', mon: 'Dec'} for the date tiles, or null. */\n  function tile(s) {\n    if (!isDate(s)) return null;\n    var d = new Date(utc(s));\n    return { dow: DAYS[d.getUTCDay()].toUpperCase(), day: String(d.getUTCDate()), mon: MONTHS[d.getUTCMonth()] };\n  }\n\n  /** 'Wednesday, December 2' */\n  function fmtLong(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return LONG_DAYS[d.getUTCDay()] + ', ' + LONG_MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** Today on this device's calendar, 'YYYY-MM-DD'. */\n  function today() {\n    var d = new Date();\n    var m = d.getMonth() + 1;\n    var day = d.getDate();\n    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** 'YYYY-MM' plus n months. */\n  function addMonths(ym, n) {\n    var total = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + n;\n    var y = Math.floor(total / 12);\n    var m = (total - y * 12) + 1;\n    return y + '-' + (m < 10 ? '0' : '') + m;\n  }\n\n  /** A month for the calendar: {title: 'December 2026', lead: blanks before the 1st, days: [iso…]}. */\n  function monthDays(ym) {\n    var first = utc(ym + '-01');\n    var next = utc(addMonths(ym, 1) + '-01');\n    var days = [];\n    for (var t = first; t < next; t += 86400000) days.push(iso(t));\n    return { title: LONG_MONTHS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4), lead: new Date(first).getUTCDay(), days: days };\n  }\n\n  var MAX_DATES = 60;\n\n  /**\n   * Every week: the dates on the given weekdays (0 = Sunday) from..until. {dates, all, error?}:\n   * all = every date in the range (each shown with its skip switch), dates = all minus skip.\n   */\n  function weekly(weekdays, from, until, skip) {\n    if (!isDate(from) || !isDate(until)) return { dates: [], all: [], error: 'Pick a From and an Until date.' };\n    if (utc(until) < utc(from)) return { dates: [], all: [], error: 'Until is before From.' };\n    var days = (weekdays || []).map(Number);\n    if (!days.length) return { dates: [], all: [], error: 'Pick at least one day of the week.' };\n    var all = [];\n    for (var t = utc(from); t <= utc(until); t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) {\n        all.push(iso(t));\n        if (all.length > MAX_DATES) return { dates: [], all: [], error: 'That is more than 60 dates; pick a shorter range.' };\n      }\n    }\n    var dates = all.filter(function (d) {\n      return (skip || []).indexOf(d) < 0;\n    });\n    return { dates: dates, all: all };\n  }\n\n  /** Dates grouped by week, Sunday to Saturday, in order. */\n  function byWeek(dates) {\n    var out = [];\n    var key = null;\n    (dates || []).slice().sort().forEach(function (d) {\n      var t = utc(d);\n      var k = t - new Date(t).getUTCDay() * 86400000;\n      if (k !== key) {\n        out.push([]);\n        key = k;\n      }\n      out[out.length - 1].push(d);\n    });\n    return out;\n  }\n\n  // ---------- 2.6: the category picture and the meal block (decision 28) ----------\n\n  /** A category picture in a fixed box: https only (anything else, none), decorative, lazy; a failed load hides the box. */\n  function picture(url, extra) {\n    if (typeof url !== 'string' || !/^https:\\/\\/[^\\s]/i.test(url.trim())) return null;\n    var box = el('div', { class: 'gp-pic' + (extra ? ' ' + extra : '') });\n    box.appendChild(\n      el('img', {\n        src: url.trim(),\n        alt: '',\n        loading: 'lazy',\n        onerror: function () {\n          box.className += ' gp-hidden';\n        },\n      })\n    );\n    return box;\n  }\n\n  var DROPOFF = { Regular: 'Regular drop-off — knock or ring', Quiet: 'Quiet drop-off — text on arrival' };\n\n  function mealText(v) {\n    return typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim();\n  }\n\n  /** The public meal details: Allergies first (highlighted: colour, icon and the word), blanks left out; null when empty. */\n  function mealBlock(meal) {\n    if (!meal || typeof meal !== 'object') return null;\n    var drop = mealText(meal.dropoff);\n    var fields = [\n      ['Allergies', mealText(meal.allergies), true],\n      ['Favorite foods', mealText(meal.likes)],\n      ['Serves', mealText(meal.serves)],\n      ['Drop-off window', mealText(meal.dropoffWindow)],\n      ['Drop-off', DROPOFF.hasOwnProperty(drop) ? DROPOFF[drop] : drop],\n      ['Coordinate with', mealText(meal.coordinateWith)],\n    ].filter(function (f) {\n      return f[1];\n    });\n    if (!fields.length) return null;\n    return el(\n      'div',\n      { class: 'gp-meal' },\n      fields.map(function (f) {\n        return el('div', { class: 'gp-meal-row' + (f[2] ? ' gp-allergy' : '') }, [\n          el('span', { class: 'gp-meal-k' }, f[2] ? [icon('alert'), el('span', {}, f[0])] : f[0]),\n          el('span', { class: 'gp-meal-v' }, f[1]),\n        ]);\n      })\n    );\n  }\n\n  return {\n    init: init,\n    config: config,\n    call: call,\n    busy: busy,\n    busyCall: busyCall,\n    isBusy: isBusy,\n    BUSY_SLOW_MS: BUSY_SLOW_MS,\n    LABELS: LABELS,\n    hash: hash,\n    setHash: setHash,\n    parseHash: parseHash,\n    pageUrl: pageUrl,\n    portalKey: portalKey,\n    fingerprint: fingerprint,\n    storeGet: storeGet,\n    storeSet: storeSet,\n    storeRemove: storeRemove,\n    el: el,\n    $: $,\n    clear: clear,\n    show: show,\n    message: message,\n    footer: footer,\n    unreachable: unreachable,\n    errorText: errorText,\n    copyText: copyText,\n    expandDates: expandDates,\n    groupByAudience: groupByAudience,\n    audienceLine: audienceLine,\n    fmtDate: fmtDate,\n    fmtTime: fmtTime,\n    fmtTimes: fmtTimes,\n    fillBar: fillBar,\n    isDate: isDate,\n    AUDIENCES: AUDIENCES,\n    utc: utc,\n    iso: iso,\n    icon: icon,\n    chip: chip,\n    signupKind: signupKind,\n    statusChip: statusChip,\n    weekday: weekday,\n    tile: tile,\n    fmtLong: fmtLong,\n    today: today,\n    addMonths: addMonths,\n    monthDays: monthDays,\n    sched: { weekly: weekly, byWeek: byWeek, MAX: MAX_DATES },\n    picture: picture,\n    mealBlock: mealBlock,\n  };\n})();\n</script>\n<script>\nGP.init({ page: 'confirm', wardName: {{WARD_NAME}}, webAppUrl: {{WEB_APP_URL}}, contact: {{CONTACT_EMAIL}}, fallback: {{FALLBACK}} });\nGP.footer();\n(function () {\n  var el = GP.el;\n  var main = GP.$('gp-main');\n  // One page for three kinds of emailed link. Each says what it is and where things stand before\n  // its one button, then the result replaces the button.\n  var KINDS = {\n    confirm: {\n      action: 'confirm',\n      busy: 'Confirming…',\n      heading: 'Confirm your email',\n      label: 'Confirm my email',\n      cls: '',\n      intro: ['You signed up for this. One more step: confirm this is your email address so your sign-up counts.'],\n      done: 'Confirmed.',\n    },\n    withdraw: {\n      action: 'withdraw',\n      busy: 'Withdrawing…',\n      heading: 'Withdraw your offer',\n      label: 'Withdraw my offer',\n      cls: 'gp-danger',\n      intro: [\"Thank you for offering. This role already has the people it needs, so you're signed up as an extra. You can stay signed up, or withdraw your offer.\", 'Nothing changes unless you press the button.'],\n      done: 'Withdrawn.',\n    },\n    cancel: {\n      action: 'cancel',\n      busy: 'Cancelling…',\n      heading: 'Cancel your sign-up',\n      label: 'Cancel my sign-up',\n      cls: 'gp-danger',\n      intro: [\"You're signed up for this. Can't make it? Cancelling frees your place for someone else and tells the leader.\", 'Nothing changes unless you press the button.'],\n      done: 'Cancelled.',\n    },\n  };\n  var ACTIVE = { Confirmed: true, 'Waiting-email': true, 'Waiting-approval': true };\n\n  function heading(text) {\n    var h = GP.$('gp-title');\n    if (h) h.textContent = text;\n  }\n\n  /** Where they stand: the post, the role and the date (weekday in gold). */\n  function what(res) {\n    var time = res.start ? ', ' + GP.fmtTime(res.start) : '';\n    return el('div', { class: 'gp-card gp-what' }, [\n      el('h3', {}, res.title),\n      el('p', { style: 'margin:0.2rem 0 0' }, [\n        res.role ? res.role + ' · ' : '',\n        el('span', { class: 'gp-w' }, GP.weekday(res.date)),\n        GP.weekday(res.date) ? ', ' + GP.fmtDate(res.date).slice(5) + time : time,\n      ]),\n    ]);\n  }\n\n  function result(title, text) {\n    return el('div', { class: 'gp-ok gp-result', role: 'status' }, [GP.icon('check'), el('div', {}, [el('h3', {}, title), text ? el('p', { class: 'gp-meta' }, text) : null])]);\n  }\n\n  GP.hash().then(function (h) {\n    if (!h.t) return GP.show(main, GP.message('alert', 'This link is missing part of its address. Open it again from your email.'));\n    GP.call('tokenInfo', { t: h.t }).then(\n      function (res) {\n        if (!res || !res.ok) return GP.show(main, GP.message('alert', GP.errorText(res)));\n        var kind = KINDS[res.kind] || KINDS.cancel;\n        heading(kind.heading);\n        var info = what(res);\n        if (res.kind === 'confirm' && res.confirmed) return GP.show(main, [info, GP.message('ok', 'Your address is already confirmed.')]);\n        if (res.kind === 'withdraw' && res.status !== 'Confirmed') return GP.show(main, [info, GP.message('ok', 'This sign-up is no longer active.')]);\n        if (res.kind === 'cancel' && !ACTIVE[res.status]) return GP.show(main, [info, GP.message('ok', 'This sign-up is already cancelled.')]);\n        var out = el('div');\n        var box = el('p');\n        // The change happens only on this click (email scanners open links but never press buttons).\n        var button = el(\n          'button',\n          {\n            type: 'button',\n            class: kind.cls,\n            onclick: function () {\n              GP.busyCall(button, kind.busy, function () {\n                return GP.call(kind.action, { t: h.t }).then(\n                  function (r) {\n                    if (r && r.ok) return GP.show(main, [info, result(kind.done, r.message)]);\n                    GP.show(out, GP.message('alert', GP.errorText(r)));\n                  },\n                  function () {\n                    GP.show(out, GP.unreachable('confirm'));\n                  }\n                );\n              });\n            },\n          },\n          kind.label\n        );\n        box.appendChild(button);\n        GP.show(main, [info].concat(kind.intro.map(function (t, i) {\n          return el('p', { class: i ? 'gp-meta' : '' }, t);\n        })).concat([box, out]));\n      },\n      function () {\n        GP.show(main, GP.unreachable('confirm'));\n      }\n    );\n  });\n})();\n</script>\n</body>\n</html>\n",
 "leader": "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<base target=\"_top\">\n<title>{{PAGE_TITLE}} · {{WARD_NAME}}</title>\n<meta property=\"og:title\" content=\"{{WARD_NAME}} · {{PAGE_TITLE}}\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:image\" content=\"{{PREVIEW_IMAGE}}\">\n<style>\n:root {\n  /* Hymnal (2.5, decision 24). Recolour here: every colour on the pages comes from these. */\n  --gp-ink: #2c3a4a;\n  --gp-heading: #1d3557;\n  --gp-accent: #c9b882;\n  --gp-gold-deep: #8a7637;\n  --gp-gold-wash: #f6f1e2;\n  --gp-muted: #5b6776;\n  --gp-link: #4a6fa5;\n  --gp-page: #eef0ed;\n  --gp-paper: #fcfcfa;\n  --gp-card: #ffffff;\n  --gp-line: #d9dde3;\n  --gp-line-strong: #b9c1cc;\n  --gp-soft: #f4f7fc;\n  --gp-good: #2f7d4f;\n  --gp-good-bg: #e7f3ec;\n  --gp-good-line: #b9dcc6;\n  --gp-wait: #8a5a00;\n  --gp-wait-bg: #fdf1d8;\n  --gp-wait-line: #ecd29a;\n  --gp-mail: #4f5d6e;\n  --gp-warn: #a4472b;\n  --gp-warn-bg: #fbeae4;\n  --gp-warn-line: #e7c2b3;\n  --gp-bar: #1d3557;\n  --gp-font: Georgia, 'Times New Roman', serif;\n  /* The top band. The ward's picture (Settings theme_background_url) replaces this drawn stand-in. */\n  --gp-band: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000' preserveAspectRatio='xMidYMid slice'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23c9dcec'/%3E%3Cstop offset='0.55' stop-color='%23e9eef0'/%3E%3Cstop offset='1' stop-color='%23f3eedc'/%3E%3C/linearGradient%3E%3ClinearGradient id='far' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%239fb6b4'/%3E%3Cstop offset='1' stop-color='%23b9c9b8'/%3E%3C/linearGradient%3E%3ClinearGradient id='mid' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2393b37a'/%3E%3Cstop offset='1' stop-color='%237fa266'/%3E%3C/linearGradient%3E%3ClinearGradient id='near' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%238fae63'/%3E%3Cstop offset='1' stop-color='%236d8e4c'/%3E%3C/linearGradient%3E%3ClinearGradient id='gold' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23d6c48e'/%3E%3Cstop offset='1' stop-color='%23b8a46a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='1000' fill='url(%23sky)'/%3E%3Cpath d='M0 470 C 180 400 340 430 520 395 S 860 340 1040 380 S 1380 350 1600 400 L1600 1000 L0 1000Z' fill='url(%23far)' opacity='0.85'/%3E%3Cpath d='M0 560 C 220 500 420 540 640 505 S 1010 470 1220 520 S 1480 500 1600 520 L1600 1000 L0 1000Z' fill='url(%23mid)'/%3E%3Cpath d='M0 640 C 260 600 480 650 760 615 S 1220 590 1600 650 L1600 1000 L0 1000Z' fill='url(%23gold)' opacity='0.9'/%3E%3Cpath d='M0 735 C 300 690 620 760 920 720 S 1380 700 1600 745 L1600 1000 L0 1000Z' fill='url(%23near)'/%3E%3Cg stroke='%235f6f4a' stroke-width='3' opacity='0.55'%3E%3Cline x1='0' y1='708' x2='1600' y2='676'/%3E%3Cline x1='0' y1='728' x2='1600' y2='696'/%3E%3Cg stroke-width='4'%3E%3Cline x1='80' y1='690' x2='80' y2='740'/%3E%3Cline x1='260' y1='686' x2='260' y2='736'/%3E%3Cline x1='440' y1='683' x2='440' y2='733'/%3E%3Cline x1='620' y1='679' x2='620' y2='729'/%3E%3Cline x1='800' y1='676' x2='800' y2='726'/%3E%3Cline x1='980' y1='672' x2='980' y2='722'/%3E%3Cline x1='1160' y1='669' x2='1160' y2='719'/%3E%3Cline x1='1340' y1='665' x2='1340' y2='715'/%3E%3Cline x1='1520' y1='662' x2='1520' y2='712'/%3E%3C/g%3E%3C/g%3E%3Cg fill='%235d7a4a' opacity='0.8'%3E%3Cellipse cx='1290' cy='505' rx='38' ry='44'/%3E%3Crect x='1286' y='530' width='7' height='30' fill='%235a4a36'/%3E%3Cellipse cx='1340' cy='512' rx='26' ry='31'/%3E%3Crect x='1337' y='530' width='6' height='24' fill='%235a4a36'/%3E%3Cellipse cx='300' cy='530' rx='30' ry='36'/%3E%3Crect x='297' y='552' width='6' height='24' fill='%235a4a36'/%3E%3C/g%3E%3C/svg%3E\");\n  /* Set only by a theme (Settings theme_*): --gp-button and --gp-heading-font; their fallbacks are the standard look. */\n}\n\n* { box-sizing: border-box; }\n\nhtml { -webkit-text-size-adjust: 100%; }\n\nbody {\n  position: relative;\n  display: flow-root; /* the page's top margin stays inside body, so the band starts at the very top */\n  margin: 0;\n  font-family: var(--gp-font);\n  color: var(--gp-ink);\n  background-color: var(--gp-page);\n  line-height: 1.5;\n  min-height: 100vh;\n}\n/* The picture as a band across the top (taller on a computer); plain paper below it. */\nbody::before {\n  content: '';\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 300px;\n  background-image: var(--gp-band);\n  background-position: center;\n  background-size: cover;\n  background-repeat: no-repeat;\n  z-index: 0;\n}\n@media (min-width: 900px) {\n  body::before { height: 380px; }\n}\n\n::selection { background: rgba(201, 184, 130, 0.45); color: var(--gp-heading); }\n:focus-visible { outline: 3px solid var(--gp-link); outline-offset: 2px; border-radius: 4px; }\n\n.gp-wrap {\n  position: relative;\n  z-index: 1;\n  max-width: 760px;\n  margin: 110px auto 0;\n  padding: 1.5rem 1.25rem 2rem;\n  background: var(--gp-paper);\n  box-shadow: 0 1px 0 var(--gp-line), 0 18px 40px rgba(29, 53, 87, 0.08);\n}\n.gp-wrap.gp-wide { max-width: 760px; }\n\n.gp-head { text-align: center; margin-bottom: 1.25rem; }\n.gp-ward { font-size: 0.9rem; color: var(--gp-muted); letter-spacing: 0.02em; margin: 0 0 0.15rem; }\nh1, h2, h3 { font-family: var(--gp-heading-font, var(--gp-font)); color: var(--gp-heading); line-height: 1.25; text-wrap: balance; }\nh1 { font-size: 1.6rem; margin: 0.2rem 0 0; letter-spacing: -0.005em; }\nh2 {\n  font-size: 1.25rem;\n  font-weight: normal;\n  margin: 1.5rem 0 0.7rem;\n  padding-bottom: 0.3rem;\n  border-bottom: 1px solid var(--gp-heading);\n}\nh3 { font-size: 1.04rem; margin: 0.1rem 0 0.2rem; }\np { margin: 0.4rem 0; }\n\na { color: var(--gp-link); overflow-wrap: anywhere; text-underline-offset: 0.18em; }\n\n/* Items sit between thin rules, not in boxes. */\n.gp-card {\n  display: block;\n  border-top: 1px solid var(--gp-line);\n  padding: 0.85rem 0;\n  margin: 0;\n}\na.gp-card { text-decoration: none; color: inherit; }\na.gp-card:hover, a.gp-card:focus { background: rgba(29, 53, 87, 0.03); }\na.gp-card h3 { color: var(--gp-heading); }\n\n.gp-meta { font-size: 0.88rem; color: var(--gp-muted); margin: 0.15rem 0; }\n.gp-note { white-space: pre-wrap; margin: 0.4rem 0; }\n.gp-aud { font-size: 0.88rem; color: var(--gp-heading); margin: 0.1rem 0; }\n.gp-cat { display: flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gp-gold-deep); margin: 0; }\n.gp-cat-icon { text-transform: none; }\n.gp-w { color: var(--gp-gold-deep); }\n.gp-num { font-variant-numeric: tabular-nums; }\n\n/* How full: a hairline bar and the count. */\n.gp-fill { display: flex; align-items: center; gap: 0.6rem; margin-top: 0.45rem; font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-bar { flex: 1; height: 3px; background: var(--gp-line); overflow: hidden; margin: 0.45rem 0 0.2rem; }\n.gp-fill .gp-bar { margin: 0; }\n.gp-bar > span { display: block; height: 100%; background: var(--gp-bar); }\n.gp-count { font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-filled { color: var(--gp-good); display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.9rem; margin: 0.35rem 0 0; }\n.gp-full { opacity: 0.75; }\n\n/* Icons: one stroke family, drawn by GP.icon. */\n.gp-ic { width: 1.1em; height: 1.1em; flex: none; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vertical-align: -0.18em; }\n\n/* Buttons: navy filled for the main action, white with a navy outline for the rest, red outline for\n   Remove, Decline and Cancel. Never under 44px. */\n.gp-btn, button {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.4rem;\n  min-height: 44px;\n  padding: 0.5rem 1rem;\n  border-radius: 4px;\n  border: 1px solid var(--gp-button, var(--gp-heading));\n  background: var(--gp-button, var(--gp-heading));\n  color: #ffffff;\n  font: inherit;\n  font-size: 0.95rem;\n  cursor: pointer;\n  text-decoration: none;\n  margin: 0.2rem 0.3rem 0.2rem 0;\n}\n.gp-btn.gp-light, button.gp-light { background: var(--gp-card); color: var(--gp-button, var(--gp-heading)); }\n.gp-btn.gp-danger, button.gp-danger { background: var(--gp-card); color: var(--gp-warn); border-color: var(--gp-warn); }\n.gp-btn.gp-sm, button.gp-sm { padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-btn[aria-pressed='true'], button[aria-pressed='true'] { background: var(--gp-button, var(--gp-heading)); color: #ffffff; }\nbutton:disabled { opacity: 0.5; cursor: default; }\n/* 2.9.2: a control waiting on the portal (GP.busy): greyed but readable, a turning ring, a working label. */\n.gp-busy, button.gp-busy:disabled { cursor: progress; }\nbutton.gp-busy:disabled { opacity: 0.75; }\n.gp-spin { display: inline-block; width: 0.9em; height: 0.9em; margin: 0 0.45em -0.1em 0; border: 2px solid currentColor; border-right-color: transparent; border-radius: 999px; vertical-align: baseline; box-sizing: border-box; animation: gp-spin 0.8s linear infinite; }\n.gp-sw + .gp-spin, input + .gp-spin, select + .gp-spin { margin: 0 0 -0.1em 0.45em; color: var(--gp-muted); }\n@keyframes gp-spin { to { transform: rotate(360deg); } }\n.gp-icbtn .gp-spin { margin: 0; width: 1.1em; height: 1.1em; }\n.gp-block { display: flex; width: 100%; margin-right: 0; }\n\n/* Fields */\nlabel { display: block; font-size: 0.9rem; margin: 0.7rem 0 0.25rem; color: var(--gp-heading); }\ninput[type='text'], input[type='email'], input[type='number'], input[type='date'], input[type='time'], input[type='search'], select, textarea {\n  width: 100%;\n  min-height: 44px;\n  padding: 0.5rem 0.65rem;\n  border: 1px solid var(--gp-line-strong);\n  border-radius: 4px;\n  font: inherit;\n  background: #ffffff;\n  color: var(--gp-ink);\n  caret-color: var(--gp-heading);\n}\ninput:focus, select:focus, textarea:focus { outline: none; border-color: var(--gp-link); box-shadow: 0 0 0 3px rgba(74, 111, 165, 0.22); }\ntextarea { min-height: 88px; resize: vertical; }\n.gp-check { display: flex; align-items: center; gap: 0.5rem; margin: 0.35rem 0; font-size: 0.95rem; min-height: 44px; }\n.gp-check input { width: 22px; height: 22px; accent-color: var(--gp-heading); }\n.gp-row { display: flex; flex-wrap: wrap; gap: 0.6rem; }\n.gp-row > * { flex: 1 1 140px; }\nfieldset { border: 0; padding: 0; margin: 0 0 1rem; min-width: 0; }\nlegend { font-size: 0.9rem; color: var(--gp-heading); margin-bottom: 0.4rem; padding: 0; }\n.gp-hint { font-size: 0.84rem; color: var(--gp-muted); margin: 0.2rem 0 0; }\n\n.gp-error { color: var(--gp-warn); font-size: 0.88rem; margin: 0.25rem 0; }\n.gp-ok { display: flex; gap: 0.6rem; align-items: flex-start; background: var(--gp-good-bg); border: 1px solid var(--gp-good-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-ok > .gp-ic { color: var(--gp-good); width: 1.4em; height: 1.4em; }\n.gp-alert { background: var(--gp-warn-bg); border: 1px solid var(--gp-warn-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-muted { color: var(--gp-muted); }\n.gp-loading { color: var(--gp-muted); text-align: center; padding: 1.5rem 0; }\n.gp-hidden { display: none !important; }\n.gp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.gp-center { text-align: center; }\n.gp-tag { font-size: 0.78rem; padding: 0.1rem 0.5rem; border-radius: 4px; background: var(--gp-soft); border: 1px solid var(--gp-line); color: var(--gp-muted); white-space: nowrap; }\n\n/* Status: a ringed icon and a coloured word, never colour alone. */\n.gp-chip { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.84rem; line-height: 1; white-space: nowrap; }\n.gp-chip .gp-ic { width: 1.25em; height: 1.25em; padding: 2px; border: 1.5px solid currentColor; border-radius: 999px; stroke-width: 3; }\n.gp-chip-ok { color: var(--gp-good); }\n.gp-chip-leader { color: var(--gp-heading); }\n.gp-chip-wait { color: var(--gp-wait); }\n.gp-chip-email { color: var(--gp-mail); }\n.gp-chip-bad { color: var(--gp-warn); }\n.gp-chip-neutral { color: var(--gp-muted); }\n\n/* ---------- Service Opportunities ---------- */\n.gp-filters { display: flex; gap: 0.4rem; overflow-x: auto; margin: 0 0 1rem; padding-bottom: 2px; scrollbar-width: none; }\n.gp-filters button { flex: none; margin: 0; }\n.gp-pair { display: grid; grid-template-columns: 1fr; gap: 0 1.25rem; }\n.gp-pair > .gp-section { min-width: 0; }\n@media (min-width: 720px) {\n  .gp-pair { grid-template-columns: 1fr 1fr; }\n}\n.gp-section { margin: 0 0 1.5rem; }\n.gp-section > h2 { margin-top: 0.5rem; }\n.gp-section > .gp-sub { margin: -0.4rem 0 0.6rem; font-size: 0.86rem; color: var(--gp-muted); }\na.gp-opp { display: grid; grid-template-columns: 3.6rem 1fr; gap: 0.9rem; align-items: start; }\n.gp-opp-body { min-width: 0; }\n/* Date tile: WED / 2 / Dec */\n.gp-tile { display: block; text-align: center; border-right: 1px solid var(--gp-line); padding-right: 0.6rem; line-height: 1.1; }\n.gp-tile-dow { display: block; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gp-gold-deep); }\n.gp-tile-day { display: block; font-size: 1.5rem; color: var(--gp-heading); }\n.gp-tile-mon { display: block; font-size: 0.72rem; color: var(--gp-muted); }\na.gp-offer { display: flex; align-items: center; justify-content: center; gap: 0.4rem; text-align: center; color: var(--gp-heading); padding: 0.75rem 1rem; margin: 0 0 1rem; }\n.gp-offer strong { font-weight: normal; }\n.gp-more { text-align: center; margin-top: 1.5rem; }\n\n/* ---------- Service Requests ---------- */\n.gp-lede { text-align: center; max-width: 46ch; margin: -0.5rem auto 1rem; }\n.gp-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.7rem; }\na.gp-htile { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; text-align: center; min-height: 130px; padding: 1rem 0.6rem; border: 1px solid var(--gp-line); color: var(--gp-heading); text-decoration: none; background: transparent; }\na.gp-htile:hover, a.gp-htile:focus { background: rgba(29, 53, 87, 0.03); }\n.gp-htile .gp-icon { font-size: 2.2rem; line-height: 1; color: var(--gp-gold-deep); }\n.gp-htile strong { font-weight: normal; }\n\n/* ---------- Sign up ---------- */\n.gp-signup > h2 { font-size: 1.02rem; font-weight: bold; margin: 1.25rem 0 0.4rem; padding: 0; border: 0; }\n.gp-choice { display: flex; align-items: center; gap: 0.7rem; min-height: 52px; padding: 0.5rem 0.75rem; margin: 0 0 0.4rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; background: var(--gp-card); color: var(--gp-ink); cursor: pointer; font-size: 1rem; }\n.gp-choice input { width: 22px; height: 22px; accent-color: var(--gp-heading); flex: none; margin: 0; }\n.gp-choice-t { flex: 1; min-width: 0; }\n.gp-choice-open { margin-left: auto; font-size: 0.82rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-choice-on, .gp-choice:has(input:checked) { border-color: var(--gp-heading); box-shadow: 0 0 0 1px var(--gp-heading) inset; }\n.gp-choice-off { opacity: 0.55; cursor: default; background: var(--gp-soft); }\n.gp-seg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; }\n.gp-seg2 .gp-choice { margin: 0; }\n.gp-rolenote { font-size: 0.84rem; color: var(--gp-muted); margin: -0.2rem 0 0.5rem 2.6rem; }\n\n/* ---------- Confirm and My sign-ups ---------- */\n.gp-what h3 { margin: 0; }\n.gp-result h3 { margin: 0; color: var(--gp-heading); }\n.gp-private { margin-top: 0.5rem; padding: 0.6rem 0.75rem; border-radius: 4px; background: var(--gp-gold-wash); border: 1px solid #e8dcb6; font-size: 0.92rem; }\n.gp-private .gp-ic { color: var(--gp-gold-deep); }\n\n/* ---------- Leader page (Meadow layout, Hymnal look) ---------- */\n.gp-wrap.gp-app { max-width: 560px; padding: 0 0 96px; min-height: calc(100vh - 110px); }\n.gp-signin { padding: 1.5rem 1.25rem 0; }\n.gp-appbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 0.5rem; min-height: 60px; padding: 0.5rem 0.5rem 0.5rem 1rem; background: rgba(252, 252, 250, 0.97); border-bottom: 1px solid var(--gp-heading); }\n.gp-appbar-t { flex: 1; min-width: 0; }\n.gp-appbar-t .gp-ward { margin: 0; font-size: 0.78rem; }\n.gp-appbar-t .gp-who { margin: 0; font-size: 0.75rem; color: var(--gp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-appbar h1 { font-size: 1.25rem; font-weight: normal; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-icbtn { width: 44px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 4px; border: 0; background: transparent; color: var(--gp-heading); display: inline-grid; place-items: center; flex: none; }\n.gp-icbtn:hover { background: var(--gp-soft); }\n.gp-icbtn .gp-ic { width: 1.35em; height: 1.35em; }\n.gp-pad { padding: 1rem; }\n.gp-seclabel { font-size: 1.2rem; margin: 0.4rem 0 0.6rem; padding: 0; border: 0; }\n\n/* Tabs along the bottom */\n.gp-tabs { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 15; display: flex; align-items: flex-end; background: var(--gp-paper); border-top: 1px solid var(--gp-heading); padding: 0.3rem 0.25rem calc(0.4rem + env(safe-area-inset-bottom)); }\n.gp-tabs button { position: relative; flex: 1 1 0; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; min-height: 54px; justify-content: center; border: 0; background: none; font-size: 0.72rem; color: var(--gp-muted); padding: 0.2rem 0; margin: 0; border-radius: 0; }\n.gp-tabs button .gp-ic { width: 1.45em; height: 1.45em; }\n.gp-tabs button[aria-current='page'] { color: var(--gp-heading); background: none; }\n.gp-tabs button[aria-current='page']::before { content: ''; position: absolute; top: -5px; left: 25%; right: 25%; height: 2px; background: var(--gp-heading); }\n.gp-tabs .gp-tab-new { color: var(--gp-heading); }\n.gp-plus { width: 52px; height: 52px; border-radius: 8px; background: var(--gp-button, var(--gp-heading)); color: #ffffff; display: grid; place-items: center; margin-top: -24px; border: 3px solid var(--gp-paper); }\n.gp-pip { position: absolute; top: 2px; left: calc(50% + 6px); min-width: 19px; height: 19px; border-radius: 999px; background: var(--gp-wait-bg); color: var(--gp-wait); border: 1px solid var(--gp-wait-line); font-size: 0.7rem; display: grid; place-items: center; padding: 0 4px; }\n\n/* Opportunity list */\nbutton.gp-pcard { display: block; width: 100%; text-align: left; font-size: 1rem; color: var(--gp-ink); background: transparent; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; padding: 0.85rem 0; margin: 0; }\n/* 2.10: the list this device kept, shown while the page updates (nothing on it can be pressed). */\ndiv.gp-pcard.gp-stale { display: block; color: var(--gp-ink); border-top: 1px solid var(--gp-line); padding: 0.85rem 0; opacity: 0.7; }\n.gp-updating { color: var(--gp-muted); font-size: 0.9rem; margin: 0 0 0.4rem; }\n/* 2.10: the quiet Leader sign-in link at the foot of the Service Opportunities page. */\n.gp-leader-in-wrap { text-align: center; font-size: 0.85rem; margin: 1.6rem 0 0; }\n.gp-leader-in { color: var(--gp-muted); }\nbutton.gp-pcard:hover { background: rgba(29, 53, 87, 0.03); }\n.gp-pcard-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-pcard-h strong { font-weight: normal; color: var(--gp-heading); font-size: 1.03rem; }\n.gp-st { font-size: 0.78rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-st-open { color: var(--gp-good); }\n.gp-next { display: flex; align-items: center; gap: 0.4rem; margin-top: 0.35rem; font-size: 0.9rem; }\n.gp-next .gp-ic { color: var(--gp-gold-deep); }\n.gp-banner { position: relative; display: block; width: 100%; text-align: left; background: var(--gp-wait-bg); border: 1px solid var(--gp-wait-line); color: var(--gp-wait); border-radius: 4px; padding: 0.75rem 0.9rem; margin: 0 0 1rem; font-size: 1rem; }\n.gp-banner strong { font-weight: normal; }\n.gp-banner span { display: block; font-size: 0.86rem; margin-top: 0.2rem; padding-right: 1.5rem; }\n.gp-banner > .gp-ic { position: absolute; right: 0.75rem; top: 0.9rem; }\n\n/* Post screen */\n.gp-sum { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0 0 0.7rem; }\n.gp-linkrow { display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0.3rem 0.3rem 0.75rem; border: 1px solid var(--gp-line); border-radius: 4px; margin-bottom: 1rem; font-size: 0.88rem; }\n.gp-linkrow a { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-linkrow button { margin: 0; }\n.gp-strip { display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.15rem 0 0.6rem; margin: 0 0 0.6rem; scrollbar-width: none; }\n.gp-strip button { flex: none; width: 62px; min-height: 64px; padding: 0.35rem 0; margin: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: var(--gp-card); color: var(--gp-heading); display: flex; flex-direction: column; align-items: center; gap: 0.05rem; line-height: 1.15; }\n.gp-strip button.gp-all { width: auto; padding: 0 0.9rem; font-size: 0.86rem; }\n.gp-strip .gp-sw-w { font-size: 0.72rem; color: var(--gp-gold-deep); text-transform: uppercase; letter-spacing: 0.05em; }\n.gp-strip .gp-sw-d { font-size: 1.2rem; }\n.gp-strip .gp-sw-m { font-size: 0.7rem; color: var(--gp-muted); }\n.gp-strip .gp-sw-f { width: 8px; height: 8px; border-radius: 999px; margin-top: 0.1rem; background: #d9a43a; }\n.gp-strip .gp-sw-f.gp-sw-ok { background: var(--gp-good); }\n.gp-strip button[aria-pressed='true'] { background: var(--gp-heading); border-color: var(--gp-heading); color: #ffffff; }\n.gp-strip button[aria-pressed='true'] .gp-sw-w, .gp-strip button[aria-pressed='true'] .gp-sw-m { color: #e8dcb6; }\n.gp-dayhead { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; border-bottom: 1px solid var(--gp-heading); padding-bottom: 0.3rem; margin: 0.8rem 0 0.4rem; }\n.gp-dayhead h2 { font-size: 1.2rem; margin: 0; padding: 0; border: 0; }\n.gp-role { margin: 0.5rem 0 0.9rem; }\n.gp-role-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-role-h strong { font-weight: normal; color: var(--gp-heading); }\n.gp-role-c { font-size: 0.84rem; color: var(--gp-wait); white-space: nowrap; font-variant-numeric: tabular-nums; }\n.gp-role-c.gp-role-ok { color: var(--gp-good); }\n/* One line per person: name, status, then the buttons (Approve, Decline, Remove, Cancel this date).\n   On a phone the buttons wrap under the name. */\n.gp-person { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.6rem; padding: 0.55rem 0; border-top: 1px solid var(--gp-line); }\n.gp-person > :first-child { flex: 0 1 auto; min-width: 0; }\n.gp-bring { flex-basis: 100%; font-size: 0.84rem; color: var(--gp-muted); margin-top: -0.2rem; }\n.gp-actions { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-left: auto; max-width: 100%; }\n.gp-actions button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; white-space: nowrap; }\n@media (max-width: 559px) {\n  .gp-actions { flex-basis: 100%; margin-left: 0; }\n}\n\n/* Bottom sheet (•••) */\n.gp-scrim { position: fixed; inset: 0; background: rgba(29, 53, 87, 0.35); z-index: 30; }\n.gp-sheet { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 31; background: #ffffff; border-radius: 6px 6px 0 0; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.16); padding: 0.5rem 1rem calc(1rem + env(safe-area-inset-bottom)); max-height: 92vh; overflow: auto; animation: gp-up 0.3s cubic-bezier(0.16, 1, 0.3, 1); }\n@keyframes gp-up { from { transform: translate(-50%, 100%); } to { transform: translate(-50%, 0); } }\n.gp-grab { width: 40px; height: 5px; border-radius: 5px; background: var(--gp-line-strong); margin: 0.2rem auto 0.7rem; }\n.gp-sheet h2 { font-size: 1rem; margin: 0 0 0.3rem; padding: 0; border: 0; }\n.gp-opt { display: flex; align-items: center; justify-content: flex-start; gap: 0.75rem; width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; background: none; color: var(--gp-heading); text-align: left; padding: 0 0.25rem; margin: 0; }\n.gp-opt.gp-red { color: var(--gp-warn); }\n\n/* Six tabs (2.7 Forms): smaller labels that may wrap, so they fit a phone. */\n.gp-tabs.gp-tabs-6 button { font-size: 0.62rem; letter-spacing: -0.01em; min-width: 0; line-height: 1.15; text-align: center; hyphens: auto; }\n.gp-tabs.gp-tabs-6 .gp-plus { width: 46px; height: 46px; }\n\n/* Forms tab (2.7, decision 29): each request form with Copy link and QR code; the large code. */\n.gp-form-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem; }\n.gp-form-name { display: flex; align-items: center; gap: 0.6rem; min-width: 0; flex: 1 1 14rem; color: var(--gp-heading); }\n.gp-form-name strong { font-weight: normal; font-size: 1.02rem; overflow-wrap: anywhere; }\n.gp-form-icon { flex: none; font-size: 1.5rem; line-height: 1; }\n.gp-form-name .gp-ic { flex: none; width: 1.5rem; height: 1.5rem; color: var(--gp-gold-deep); }\n.gp-form-acts { display: flex; gap: 0.5rem; flex: none; }\n.gp-form-acts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-form-off { margin: 0; flex: 1 1 100%; font-size: 0.9rem; }\n.gp-forms-hint { border-top: 1px solid var(--gp-line); padding-top: 0.85rem; margin-top: 0; }\n.gp-qrview { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(420px, calc(100% - 2rem)); max-height: calc(100vh - 2rem); overflow: auto; z-index: 31; background: #ffffff; border-radius: 6px; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.2); padding: 1rem; text-align: center; }\n.gp-qrview h2 { font-size: 1.1rem; margin: 0 0 0.6rem; padding: 0; border: 0; }\n.gp-qrbox { margin: 0 auto; width: min(300px, 100%); }\n.gp-qr { display: block; width: 100%; height: auto; image-rendering: pixelated; }\n.gp-qrlink { font-size: 0.85rem; color: var(--gp-muted); overflow-wrap: anywhere; margin: 0.5rem 0 0.8rem; }\n.gp-qracts { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }\n.gp-qracts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-qrnote { margin-top: 0.7rem; }\n\n/* Full-screen form (New and Edit) */\n.gp-form-screen { background: var(--gp-paper); }\n.gp-blk { margin: 0 1rem 1rem; padding-top: 1rem; border-top: 1px solid var(--gp-line); }\n.gp-blk:first-of-type { border-top: 0; }\n.gp-blk > h2 { margin: 0 0 0.75rem; border: 0; padding: 0; font-size: 1.2rem; }\n.gp-segc { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--gp-soft); border: 1px solid var(--gp-line); border-radius: 4px; padding: 3px; gap: 3px; margin-bottom: 1rem; }\n.gp-segc button { min-height: 44px; margin: 0; border: 0; border-radius: 2px; background: none; font-size: 0.9rem; color: var(--gp-heading); padding: 0 0.3rem; }\n.gp-segc button[aria-checked='true'] { background: #ffffff; outline: 1px solid var(--gp-heading); color: var(--gp-heading); }\n.gp-sentence { font-size: 1.05rem; color: var(--gp-ink); margin: 0.4rem 0; }\n.gp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.3rem; margin: 0.3rem 0 0.6rem; }\n.gp-days button { min-height: 44px; margin: 0; padding: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: #ffffff; font-size: 0.86rem; color: var(--gp-heading); }\n.gp-days button[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-range { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }\n.gp-range label { margin-top: 0.2rem; }\n.gp-range > *, .gp-range input { min-width: 0; }\n.gp-weeks { margin-top: 0.75rem; }\n.gp-wk { margin-bottom: 0.6rem; }\n.gp-wk h3 { font-size: 0.82rem; color: var(--gp-muted); margin: 0 0 0.25rem; }\n.gp-drow { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; min-height: 48px; border-top: 1px solid var(--gp-line); gap: 0 0.5rem; }\n.gp-drow-t b { font-weight: normal; color: var(--gp-gold-deep); display: inline-block; width: 2.6rem; }\n.gp-drow.gp-off .gp-drow-t { color: #9aa3ae; text-decoration: line-through; }\n.gp-drow-r { display: inline-flex; align-items: center; gap: 0.5rem; }\n.gp-drow-own { flex-basis: 100%; margin: 0 0 0.6rem; padding: 0.4rem 0 0 0.75rem; border-left: 2px solid var(--gp-accent); }\n.gp-linkish { background: none; border: 0; padding: 0 0.25rem; margin: 0; min-height: 44px; font-size: 0.88rem; color: var(--gp-link); text-decoration: underline; text-underline-offset: 0.18em; }\n.gp-sw { position: relative; width: 50px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 0; background: transparent; border: 0; flex: none; }\n.gp-sw::before { content: ''; position: absolute; top: 7px; left: 0; width: 50px; height: 30px; border-radius: 999px; background: var(--gp-line-strong); transition: background 0.2s; }\n.gp-sw::after { content: ''; position: absolute; top: 10px; left: 3px; width: 24px; height: 24px; border-radius: 999px; background: #ffffff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); transition: transform 0.2s; }\n.gp-sw[aria-checked='true']::before { background: var(--gp-good); }\n.gp-sw[aria-checked='true']::after { transform: translateX(20px); }\n.gp-cal { max-width: 360px; user-select: none; }\n.gp-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; }\n.gp-cal-head strong { color: var(--gp-heading); font-weight: normal; }\n.gp-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }\n.gp-cal-dow { font-size: 0.74rem; text-align: center; color: var(--gp-muted); padding: 0.2rem 0; }\n.gp-cal-day { position: relative; aspect-ratio: 1 / 1; min-height: 44px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; font-size: 0.92rem; color: var(--gp-ink); font-variant-numeric: tabular-nums; }\n.gp-cal-day:hover { background: var(--gp-soft); border-color: var(--gp-line); }\n.gp-cal-day.gp-past { color: #a3acb8; text-decoration: line-through; }\n.gp-cal-day.gp-today { border-color: var(--gp-accent); }\n.gp-cal-day[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-dots { position: absolute; left: 50%; bottom: 4px; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 999px; background: var(--gp-gold-deep); }\n.gp-cal-day[aria-pressed='true'] .gp-dots { background: #ffffff; }\n.gp-kdot { display: inline-block; width: 7px; height: 7px; border-radius: 999px; background: var(--gp-gold-deep); vertical-align: 0.1em; margin-right: 0.2rem; }\n.gp-rrow { padding: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-rrow:first-child { border-top: 0; padding-top: 0; }\n.gp-stepper { display: inline-flex; align-items: center; border: 1px solid var(--gp-line-strong); border-radius: 4px; overflow: hidden; }\n.gp-stepper button { width: 44px; height: 44px; margin: 0; padding: 0; border: 0; border-radius: 0; background: #ffffff; color: var(--gp-heading); font-size: 1.2rem; }\n.gp-stepper input[type='number'] { width: 3.4rem; border: 0; border-radius: 0; text-align: center; padding: 0.3rem; }\n.gp-aud-pick { display: flex; flex-wrap: wrap; gap: 0.4rem; }\n.gp-aud-pick label { display: inline-flex; align-items: center; gap: 0.45rem; margin: 0; padding: 0.35rem 0.75rem 0.35rem 0.5rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; min-height: 44px; cursor: pointer; background: #ffffff; }\n.gp-aud-pick input { width: 20px; height: 20px; accent-color: var(--gp-heading); }\n.gp-savebar { position: sticky; bottom: 0; z-index: 12; display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.7rem 1rem calc(0.7rem + env(safe-area-inset-bottom)); background: rgba(252, 252, 250, 0.98); border-top: 1px solid var(--gp-heading); }\n.gp-savebar button { flex: 1 1 8rem; margin: 0; }\n.gp-errlist { margin: 0.4rem 0 0; padding-left: 1.1rem; color: var(--gp-warn); font-size: 0.88rem; }\n\n/* Waiting for approval */\n.gp-wcard { padding: 0.9rem 0; border-top: 1px solid var(--gp-line); }\n.gp-wcard ul { list-style: none; margin: 0.45rem 0 0.75rem; padding: 0; }\n.gp-wcard li { font-size: 0.9rem; padding: 0.2rem 0; }\n.gp-split { display: grid; grid-template-columns: 1.3fr 1fr; gap: 0.5rem; }\n.gp-split button { margin: 0; }\n\n/* Volunteers */\n.gp-vrow2 { display: flex; align-items: center; gap: 0.6rem; margin: 0.6rem 0 0.2rem; }\n.gp-vfilters { display: flex; gap: 0.3rem; overflow-x: auto; flex: 1; min-width: 0; scrollbar-width: none; padding-bottom: 2px; }\n.gp-vfilters button { flex: none; margin: 0; font-size: 0.84rem; padding: 0 0.75rem; }\n.gp-vsort { display: flex; align-items: center; gap: 0.35rem; color: var(--gp-muted); white-space: nowrap; flex: none; margin: 0; font-size: 0.86rem; }\n.gp-vsort select { width: auto; }\n.gp-vrow { padding: 0.65rem 0; border-top: 1px solid var(--gp-line); }\n.gp-vtop { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.55rem; }\n.gp-vname { color: var(--gp-heading); font-size: 1rem; }\n.gp-vacts { margin-left: auto; display: inline-flex; gap: 0.3rem; flex-wrap: wrap; }\n.gp-vacts button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-vmeta { font-size: 0.84rem; color: var(--gp-muted); margin-top: 0.2rem; }\n.gp-vmail { color: var(--gp-ink); }\n.gp-vkids { list-style: none; margin: 0.35rem 0 0 0.9rem; padding: 0; }\n.gp-vkids li { display: flex; align-items: center; gap: 0.35rem; font-size: 0.92rem; padding: 0.15rem 0; }\n.gp-vkids .gp-ic { color: var(--gp-gold-deep); }\n@media (max-width: 559px) {\n  .gp-vrow2 { flex-direction: column; align-items: stretch; }\n  .gp-vsort { justify-content: flex-end; }\n}\n.gp-preapprove { margin-top: 1.25rem; padding-top: 0.75rem; border-top: 1px solid var(--gp-heading); }\n\n/* ---------- 2.6 meals (decision 28): category picture, meal block, progress ---------- */\n/* A fixed box, so the page doesn't jump while the picture loads. */\n.gp-pic { overflow: hidden; background: var(--gp-soft); border-radius: 4px; }\n.gp-pic img { display: block; width: 100%; height: 100%; object-fit: cover; }\n.gp-pic-top { aspect-ratio: 4 / 1; margin: 0 0 0.9rem; }\n.gp-pic-thumb { width: 72px; height: 72px; flex: none; }\n/* 2.10.2 (decision 36): the square comes from the drawing, about a fifth of the way in. */\n.gp-pic-thumb img { object-position: 20% center; }\na.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 72px; }\n@media (max-width: 400px) {\n  a.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 56px; }\n  .gp-pic-thumb { width: 56px; height: 56px; }\n}\n.gp-meal { margin: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-meal-row { display: grid; grid-template-columns: minmax(7.5rem, auto) 1fr; gap: 0.2rem 0.8rem; padding: 0.45rem 0; border-bottom: 1px solid var(--gp-line); font-size: 0.95rem; }\n.gp-meal-k { color: var(--gp-muted); font-size: 0.86rem; }\n.gp-meal-v { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }\n/* 2.10.2 (Sam): the Allergies row is gold, with a darker label (5.52:1) and a gold border, this block only. */\n.gp-meal-row.gp-allergy { background: #f2d884; border: 1px solid #c9a74a; border-radius: 4px; padding: 0.55rem 0.7rem; margin: 0.4rem 0; }\n.gp-allergy .gp-meal-k { display: inline-flex; align-items: center; gap: 0.35rem; color: #8a3a20; font-weight: bold; font-size: 0.92rem; }\n.gp-allergy .gp-meal-v { color: var(--gp-ink); font-weight: bold; }\n@media (max-width: 400px) {\n  .gp-meal-row { grid-template-columns: 1fr; }\n}\n.gp-progress { margin: 0.8rem 0; }\n.gp-progress > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; color: var(--gp-heading); }\n.gp-prow { display: flex; align-items: flex-start; gap: 0.6rem; min-height: 44px; padding: 0.45rem 0; border-top: 1px solid var(--gp-line); margin: 0; }\n.gp-prow input { width: 22px; height: 22px; accent-color: var(--gp-good); flex: none; margin: 0.1rem 0 0; }\n.gp-prow .gp-ic { color: var(--gp-good); flex: none; }\n.gp-prow-by { display: block; font-size: 0.82rem; color: var(--gp-muted); }\n.gp-prow-box { display: inline-block; width: 1em; height: 1em; margin: 0.25rem 0.2rem 0; border: 1.5px solid var(--gp-line-strong); border-radius: 3px; flex: none; }\n.gp-reqnote { margin: 0 1rem 0.5rem; padding: 0.7rem 0.9rem; background: var(--gp-gold-wash); border-left: 3px solid var(--gp-accent); border-radius: 4px; font-size: 0.92rem; }\n.gp-reqnote .gp-note { margin: 0; }\n.gp-showrow { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; min-height: 48px; border-top: 1px solid var(--gp-line); border-bottom: 1px solid var(--gp-line); margin: 0.6rem 0; }\n.gp-nodates { margin: 0.8rem 0; padding: 0.8rem 1rem; border: 1px dashed var(--gp-line-strong); border-radius: 4px; }\n.gp-nodates button { margin: 0.5rem 0 0; }\n\n.gp-footer {\n  position: relative;\n  z-index: 1;\n  max-width: 560px;\n  margin: 1rem auto 1.25rem;\n  padding: 0.35rem 1rem;\n  font-size: 0.78rem;\n  color: var(--gp-muted);\n  text-align: center;\n}\n.gp-footer p { margin: 0.3rem 0; }\n.gp-app ~ .gp-footer { margin-bottom: 96px; }\n\n@media (max-width: 559px) {\n  /* Phones: a shorter band, so the part above the page shows the whole picture, not just sky. */\n  body::before { height: 180px; }\n  .gp-wrap { margin-top: 140px; padding: 1.25rem 1rem 1.5rem; }\n  .gp-wrap.gp-app { margin-top: 72px; }\n  h1 { font-size: 1.4rem; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * { transition: none !important; animation: none !important; }\n}\n@media (prefers-reduced-motion: reduce) {\n  /* No turning: a still, dotted ring says the same thing. */\n  .gp-spin { animation: none; border-style: dotted; border-right-color: currentColor; }\n}\n\n/* Print: no band, no tabs or buttons, black ink. */\n@media print {\n  body { background: #ffffff; color: #000000; }\n  body::before, .gp-tabs, .gp-filters, .gp-savebar, .gp-sheet, .gp-scrim, .gp-icbtn, .gp-actions, .gp-more, button { display: none !important; }\n  .gp-wrap { margin: 0; max-width: none; box-shadow: none; background: #ffffff; padding: 0; }\n  h1, h2, h3, a, .gp-meta, .gp-muted, .gp-ward, .gp-chip, .gp-w, .gp-tile-dow, .gp-tile-day { color: #000000 !important; }\n  h2, .gp-appbar, .gp-dayhead { border-color: #000000; }\n  .gp-appbar { position: static; }\n  /* The leader page's large QR code (2.7): only the form's name, the code and its link. */\n  .gp-print-qr > * { display: none !important; }\n  .gp-print-qr > .gp-sheethost { display: block !important; }\n  .gp-print-qr .gp-qrview { position: static; transform: none; width: auto; max-height: none; box-shadow: none; padding: 2rem 0 0; }\n  .gp-print-qr .gp-qrbox { width: 9cm; }\n  .gp-print-qr .gp-qrnote { display: none !important; }\n}\n</style>\n<style id=\"gp-leader-css\">\n/* 2.10.1 (decision 35): the Volunteers tab. Here, not in gp.css, so only leader.html changes on the hub. */\n.gp-vrow2 { display: block; }\n.gp-vfilters { flex-wrap: wrap; overflow-x: visible; row-gap: 0.35rem; }\n#gp-vlist .gp-vrow { padding: 0; }\n#gp-vlist .gp-vhead { display: flex; flex-wrap: nowrap; align-items: center; justify-content: flex-start; gap: 0.55rem; width: 100%; min-height: 44px; margin: 0; padding: 0.6rem 0.15rem; background: transparent; border: 0; border-radius: 0; color: var(--gp-ink); font: inherit; text-align: left; cursor: pointer; }\n#gp-vlist .gp-vhead:hover { background: rgba(29, 53, 87, 0.03); }\n#gp-vlist .gp-vname { flex: 0 1 auto; min-width: 0; overflow-wrap: anywhere; }\n#gp-vlist .gp-vhead .gp-chip { flex: none; }\n#gp-vlist .gp-vmail { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.86rem; color: var(--gp-muted); }\n#gp-vlist .gp-vchev { flex: none; margin-left: auto; display: inline-flex; color: var(--gp-muted); transition: transform 0.15s ease; }\n#gp-vlist .gp-vhead[aria-expanded=\"true\"] .gp-vchev { transform: rotate(90deg); }\n#gp-vlist .gp-vpanel { padding: 0 0.15rem 0.8rem; }\n#gp-vlist .gp-vh { margin: 0.35rem 0 0.15rem; font-size: 0.8rem; letter-spacing: 0.04em; text-transform: uppercase; color: var(--gp-muted); }\n#gp-vlist .gp-vsus { list-style: none; margin: 0 0 0.35rem; padding: 0; }\n#gp-vlist .gp-vsus li { font-size: 0.92rem; padding: 0.15rem 0; }\n#gp-vlist .gp-vpanel .gp-vmeta { margin-top: 0.4rem; }\n#gp-vlist .gp-vaddr { overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }\n#gp-vlist .gp-vacts { margin: 0.5rem 0 0; }\n@media (prefers-reduced-motion: reduce) { #gp-vlist .gp-vchev { transition: none; } }\n</style>\n</head>\n<body>\n<main class=\"gp-wrap gp-app\">\n  <header class=\"gp-head gp-signin\" id=\"gp-head\">\n    <p class=\"gp-ward\">{{WARD_NAME}}</p>\n    <h1>{{PAGE_TITLE}}</h1>\n  </header>\n  <div id=\"gp-main\"><p class=\"gp-loading\">Loading…</p></div>\n</main>\n<footer class=\"gp-footer\" id=\"gp-footer\">\n  <p>This page is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.</p>\n  <p class=\"gp-contact\">Contact: <a href=\"mailto:{{CONTACT_EMAIL}}\">{{CONTACT_EMAIL}}</a></p>\n</footer>\n<script>\n/* Service Portal page code, shared by every page (inlined by build.mjs).\n   Hub pages talk to the web app with fetch; the fallback pages served by the script itself use\n   google.script.run. Data only ever reaches the page through textContent, never as HTML. */\nvar GP = (function () {\n  'use strict';\n  var cfg = { page: '', wardName: '', webAppUrl: '', contact: '', fallback: false };\n  var GET_ACTIONS = { serve: true, post: true };\n  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];\n  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];\n  var AUDIENCES = ['Brothers', 'Sisters', 'Youth', 'Children'];\n\n  function init(c) {\n    cfg = {\n      page: c.page || '',\n      wardName: c.wardName || '',\n      webAppUrl: c.webAppUrl || '',\n      contact: c.contact || '',\n      fallback: !!c.fallback,\n    };\n    return cfg;\n  }\n\n  function config() {\n    return cfg;\n  }\n\n  // ---------- talking to the script ----------\n\n  function call(action, data) {\n    data = data || {};\n    var req = { action: action };\n    Object.keys(data).forEach(function (k) {\n      req[k] = data[k];\n    });\n    if (cfg.fallback) {\n      return new Promise(function (resolve, reject) {\n        google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).gpApi(req);\n      });\n    }\n    var opts;\n    var url = cfg.webAppUrl;\n    if (GET_ACTIONS[action]) {\n      url += '?api=' + encodeURIComponent(action) + (data.p ? '&p=' + encodeURIComponent(data.p) : '');\n      opts = { method: 'GET', redirect: 'follow' };\n    } else {\n      // A text/plain body keeps this a \"simple\" request: no preflight.\n      opts = { method: 'POST', body: JSON.stringify(req), redirect: 'follow' };\n    }\n    return fetch(url, opts).then(function (res) {\n      if (!res.ok) throw new Error('HTTP ' + res.status);\n      return res.json();\n    });\n  }\n\n  function parseHash(h) {\n    var out = {};\n    String(h || '')\n      .replace(/^#/, '')\n      .split('&')\n      .forEach(function (part) {\n        if (!part) return;\n        var i = part.indexOf('=');\n        var k = i < 0 ? part : part.slice(0, i);\n        var v = i < 0 ? '' : part.slice(i + 1);\n        try {\n          out[decodeURIComponent(k)] = decodeURIComponent(v);\n        } catch (e) {\n          out[k] = v;\n        }\n      });\n    return out;\n  }\n\n  function hash() {\n    if (cfg.fallback) {\n      return new Promise(function (resolve) {\n        google.script.url.getLocation(function (loc) {\n          resolve(parseHash(loc.hash));\n        });\n      });\n    }\n    return Promise.resolve(parseHash(window.location.hash));\n  }\n\n  /**\n   * Replaces the part of the address after # without a new history entry (2.8: the sign-in pass\n   * leaves the address bar at once). h: an object ({k: …}) or '' to remove it. The fallback page\n   * lives in Google's frame, so it asks google.script.history, keeping ?page=<this page>.\n   */\n  function setHash(h) {\n    var tail = typeof h === 'string' ? h : hashString(h);\n    try {\n      if (cfg.fallback) {\n        if (typeof google !== 'undefined' && google.script && google.script.history) google.script.history.replace(null, { page: cfg.page }, tail);\n        return;\n      }\n      var loc = window.location;\n      if (window.history && window.history.replaceState) {\n        window.history.replaceState(null, '', tail ? '#' + tail : (loc.pathname || '') + (loc.search || ''));\n      } else {\n        loc.hash = tail;\n      }\n    } catch (e) {\n      // the page still works; only the address bar keeps the old part\n    }\n  }\n\n  function hashString(h) {\n    return Object.keys(h || {})\n      .map(function (k) {\n        return k + '=' + encodeURIComponent(h[k]);\n      })\n      .join('&');\n  }\n\n  // ---------- showing a wait (2.9.2) ----------\n\n  // Every button or control that waits on the script says so (decision 33): disabled, a spinner,\n  // a working label, aria-busy and one polite live region; after 8 seconds \"still working…\". No\n  // timer ever touches the request itself.\n  var BUSY_SLOW_MS = 8000;\n  var BUSY_SLOW = ' still working…';\n  var LABELS = {\n    publish: 'Publishing…',\n    save: 'Saving…',\n    approve: 'Approving…',\n    confirm: 'Confirming…',\n    signup: 'Signing up…',\n    send: 'Sending…',\n    work: 'Working…',\n  };\n  var liveRegion = null;\n\n  /** Says text in the page's one polite live region (made on first use); '' empties it. */\n  function liveSay(text) {\n    try {\n      if (typeof document === 'undefined' || !document || !document.body || typeof document.createElement !== 'function') return;\n      if (!liveRegion || liveRegion.parentNode === null) {\n        liveRegion = document.createElement('div');\n        liveRegion.className = 'gp-sr';\n        liveRegion.setAttribute('role', 'status');\n        liveRegion.setAttribute('aria-live', 'polite');\n        document.body.appendChild(liveRegion);\n      }\n      liveRegion.textContent = text;\n    } catch (e) {\n      // the button still shows the wait; only the screen-reader line is missing\n    }\n  }\n\n  function spinner() {\n    var s = document.createElement('span');\n    s.className = 'gp-spin';\n    s.setAttribute('aria-hidden', 'true');\n    return s;\n  }\n\n  function hasTimers() {\n    return typeof setTimeout === 'function' && typeof clearTimeout === 'function';\n  }\n\n  /** True while a busy() on this control is not yet done. */\n  function isBusy(control) {\n    return !!(control && control._gpBusy);\n  }\n\n  /**\n   * Shows that control is waiting on the script; returns done(), which puts it back exactly as it\n   * was (its own label, disabled and aria-busy). done() may be called twice, or after the page\n   * replaced the control; a busy() on a control that is already busy gives a harmless done().\n   * Buttons show a spinner and the label (an icon-only button, with no text of its own, the spinner\n   * alone; the live region still says the label); a checkbox, select or switch keeps its look,\n   * with a spinner beside it.\n   */\n  function busy(control, label) {\n    var noop = function () {};\n    if (!control || control._gpBusy) return noop;\n    label = label ? String(label) : LABELS.work;\n    var tag = String(control.tagName || '').toUpperCase();\n    var type = String(control.type || (typeof control.getAttribute === 'function' ? control.getAttribute('type') : '') || '').toLowerCase();\n    var role = typeof control.getAttribute === 'function' ? control.getAttribute('role') : null;\n    var inputButton = tag === 'INPUT' && (type === 'submit' || type === 'button');\n    var relabel = (tag === 'BUTTON' && role !== 'switch') || inputButton;\n    var st = {\n      disabled: !!control.disabled,\n      aria: typeof control.getAttribute === 'function' ? control.getAttribute('aria-busy') : null,\n      nodes: null,\n      text: '',\n      value: control.value,\n      labelNode: null,\n      swapped: false,\n      side: null,\n      timer: null,\n      over: false,\n    };\n    control._gpBusy = st;\n\n    function show(text) {\n      if (inputButton) control.value = text;\n      else if (st.labelNode) st.labelNode.textContent = text;\n      liveSay(text);\n    }\n\n    try {\n      control.disabled = true;\n      control.setAttribute('aria-busy', 'true');\n      control.className = (control.className ? control.className + ' ' : '') + 'gp-busy';\n      if (relabel && !inputButton) {\n        var kids = control.childNodes || control.children || [];\n        st.nodes = Array.prototype.slice.call(kids);\n        st.text = control.textContent;\n        st.swapped = true;\n        control.textContent = '';\n        control.appendChild(spinner());\n        // An icon-only button (the ••• menu) is too small for words: the spinner alone.\n        if (String(st.text || '').trim()) {\n          st.labelNode = document.createElement('span');\n          control.appendChild(st.labelNode);\n        }\n      } else if (!relabel && control.parentNode && typeof control.parentNode.insertBefore === 'function') {\n        st.side = spinner();\n        control.parentNode.insertBefore(st.side, control.nextSibling || null);\n      }\n      show(label);\n      if (hasTimers()) {\n        st.timer = setTimeout(function () {\n          st.timer = null;\n          if (!st.over) show(label + BUSY_SLOW);\n        }, BUSY_SLOW_MS);\n      }\n    } catch (e) {\n      // a control the page can't relabel still counts as busy until done()\n    }\n\n    return function done() {\n      if (st.over) return;\n      st.over = true;\n      if (st.timer !== null && hasTimers()) clearTimeout(st.timer);\n      st.timer = null;\n      if (control._gpBusy === st) control._gpBusy = null;\n      try {\n        if (st.swapped) {\n          control.textContent = '';\n          if (st.nodes && st.nodes.length) {\n            st.nodes.forEach(function (n) {\n              control.appendChild(n);\n            });\n          } else {\n            control.textContent = st.text;\n          }\n        }\n        if (inputButton) control.value = st.value;\n        if (st.side && st.side.parentNode && typeof st.side.parentNode.removeChild === 'function') st.side.parentNode.removeChild(st.side);\n        control.disabled = st.disabled;\n        if (st.aria !== null && st.aria !== undefined) control.setAttribute('aria-busy', st.aria);\n        else if (typeof control.removeAttribute === 'function') control.removeAttribute('aria-busy');\n        else control.setAttribute('aria-busy', 'false');\n        control.className = String(control.className || '')\n          .split(' ')\n          .filter(function (c) {\n            return c && c !== 'gp-busy';\n          })\n          .join(' ');\n        if (liveRegion && (liveRegion.textContent === label || liveRegion.textContent === label + BUSY_SLOW)) liveRegion.textContent = '';\n      } catch (e) {\n        // the control left the page; nothing to put back\n      }\n    };\n  }\n\n  /**\n   * busy(control, label) around promiseFn(): done() when it settles either way, passing its answer\n   * or error through. While control is busy, a second call returns at once (undefined) without\n   * calling promiseFn, so a second click or Enter sends nothing.\n   */\n  function busyCall(control, label, promiseFn) {\n    if (isBusy(control)) return Promise.resolve(undefined);\n    var done = busy(control, label);\n    var p;\n    try {\n      p = Promise.resolve(promiseFn());\n    } catch (e) {\n      done();\n      return Promise.reject(e);\n    }\n    return p.then(\n      function (v) {\n        done();\n        return v;\n      },\n      function (e) {\n        done();\n        throw e;\n      }\n    );\n  }\n\n  // ---------- remembered on this device (2.8.2) ----------\n\n  /**\n   * A storage key of its own for this portal: prefix + a short hash (FNV-1a, base 36) of the web\n   * app address, so two portals on one hub origin never share a key.\n   */\n  function portalKey(prefix) {\n    return prefix + fingerprint(cfg.webAppUrl);\n  }\n\n  /** A short one-way fingerprint of a text (FNV-1a, 32 bits, base 36): tells texts apart, keeps none. */\n  function fingerprint(text) {\n    var s = String(text || '');\n    var h = 0x811c9dc5;\n    for (var i = 0; i < s.length; i++) {\n      h ^= s.charCodeAt(i);\n      h = Math.imul(h, 0x01000193) >>> 0;\n    }\n    return h.toString(36);\n  }\n\n  /** window.localStorage, or null when the browser blocks it (reading it can throw). */\n  function localStore() {\n    try {\n      var ls = window.localStorage;\n      return ls && typeof ls.getItem === 'function' ? ls : null;\n    } catch (e) {\n      return null;\n    }\n  }\n\n  /** The stored text, or '' when there is none or storage is blocked. Never throws. */\n  function storeGet(key) {\n    try {\n      var ls = localStore();\n      var v = ls ? ls.getItem(key) : null;\n      return typeof v === 'string' ? v : '';\n    } catch (e) {\n      return '';\n    }\n  }\n\n  /** Stores the text; true only when it reads back as written (some frames keep nothing). */\n  function storeSet(key, value) {\n    try {\n      var ls = localStore();\n      if (!ls) return false;\n      ls.setItem(key, value);\n      return ls.getItem(key) === value;\n    } catch (e) {\n      return false;\n    }\n  }\n\n  /** Removes the key; never throws. */\n  function storeRemove(key) {\n    try {\n      var ls = localStore();\n      if (ls) ls.removeItem(key);\n    } catch (e) {\n      // nothing was stored, or it can't be reached\n    }\n  }\n\n  /** Address of another portal page: hub file, or the web app's ?page= in the fallback. */\n  function pageUrl(page, h) {\n    var tail = hashString(h);\n    var base = cfg.fallback ? cfg.webAppUrl + '?page=' + page : page + '.html';\n    return base + (tail ? '#' + tail : '');\n  }\n\n  // ---------- DOM ----------\n\n  /** el('a', {href: x, class: 'y', onclick: fn}, ['text', node]) — text only via textContent. */\n  function el(tag, attrs, children) {\n    var node = document.createElement(tag);\n    Object.keys(attrs || {}).forEach(function (k) {\n      var v = attrs[k];\n      if (v === null || v === undefined || v === false) return;\n      if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);\n      else if (k === 'class') node.className = v;\n      else if (k === 'text') node.textContent = v;\n      else if (k === 'value') node.value = v;\n      else if (k === 'checked') node.checked = !!v;\n      else if (k === 'href') node.setAttribute('href', safeHref(v));\n      else node.setAttribute(k, v === true ? '' : String(v));\n    });\n    (Array.isArray(children) ? children : children === undefined ? [] : [children]).forEach(function (c) {\n      if (c === null || c === undefined || c === false) return;\n      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);\n    });\n    return node;\n  }\n\n  function safeHref(v) {\n    var s = String(v);\n    return /^(https?:|mailto:|[a-z0-9-]+\\.html|#|\\?)/i.test(s) ? s : '#';\n  }\n\n  function $(id) {\n    return document.getElementById(id);\n  }\n\n  function clear(node) {\n    node.innerHTML = '';\n    return node;\n  }\n\n  function show(node, children) {\n    clear(node);\n    (Array.isArray(children) ? children : [children]).forEach(function (c) {\n      if (c) node.appendChild(c);\n    });\n  }\n\n  function message(kind, text) {\n    return el('div', { class: kind === 'ok' ? 'gp-ok' : 'gp-alert', role: kind === 'ok' ? 'status' : 'alert' }, text);\n  }\n\n  /** Turns the footer's contact into a mail link, or hides it when there is no contact. */\n  function footer() {\n    var f = $('gp-footer');\n    if (!f) return;\n    var c = f.querySelector('.gp-contact');\n    if (c && !cfg.contact) c.className += ' gp-hidden';\n  }\n\n  /**\n   * \"Try this link instead\": the script's own page. h ({k: …}) is what goes after # (2.8.2: the\n   * leader page passes its remembered link, which is no longer in the address bar); without it,\n   * whatever is after # now. Never in the query string.\n   */\n  function unreachable(page, h) {\n    var tail = h ? hashString(h) : '';\n    var url = cfg.webAppUrl + '?page=' + page + (tail ? '#' + tail : window.location && window.location.hash ? window.location.hash : '');\n    // The address can hold a link after # (2.8.2), so the text is a label, never the address.\n    return el('div', { class: 'gp-alert', role: 'alert' }, [\n      \"Can't load right now. Try this link instead: \",\n      el('a', { href: url }, page === 'leader' ? \"Open the portal's own leader page\" : \"Open the portal's own page\"),\n    ]);\n  }\n\n  function errorText(res) {\n    return (res && res.error) || 'Something went wrong. Please try again.';\n  }\n\n  function copyText(text, button) {\n    function done() {\n      if (button) {\n        var old = button.textContent;\n        button.textContent = 'Copied';\n        setTimeout(function () {\n          button.textContent = old;\n        }, 1500);\n      }\n    }\n    if (navigator.clipboard && navigator.clipboard.writeText) {\n      navigator.clipboard.writeText(text).then(done, function () {\n        window.prompt('Copy this link:', text);\n      });\n    } else {\n      window.prompt('Copy this link:', text);\n    }\n  }\n\n  // ---------- pure helpers ----------\n\n  function isDate(s) {\n    if (typeof s !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return false;\n    var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));\n    return d.getUTCMonth() === +s.slice(5, 7) - 1 && d.getUTCDate() === +s.slice(8, 10);\n  }\n\n  function utc(s) {\n    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));\n  }\n\n  function iso(ms) {\n    var d = new Date(ms);\n    var m = d.getUTCMonth() + 1;\n    var day = d.getUTCDate();\n    return d.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** Every date from start to end (inclusive) on the given weekdays (0 = Sunday; none = all). At most 100. */\n  function expandDates(start, end, weekdays) {\n    if (!isDate(start) || !isDate(end)) return [];\n    var days = weekdays && weekdays.length ? weekdays.map(Number) : [0, 1, 2, 3, 4, 5, 6];\n    var out = [];\n    for (var t = utc(start); t <= utc(end) && out.length < 100; t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) out.push(iso(t));\n    }\n    return out;\n  }\n\n  /** A post's audiences in the fixed order (Brothers, Sisters, Youth, Children). */\n  function audiencesOf(p) {\n    var have = p.audiences || [];\n    return AUDIENCES.filter(function (a) {\n      return have.indexOf(a) >= 0;\n    });\n  }\n\n  /** 'Brothers · Sisters' (the fixed order). */\n  function audienceLine(p) {\n    return audiencesOf(p).join(' · ');\n  }\n\n  /**\n   * {Everyone: [], Brothers: [], Sisters: [], Youth: [], Children: []}, each post in exactly one\n   * group: Everyone when it has more than one audience, else its one audience (decision 23).\n   * Full posts last in each group.\n   */\n  function groupByAudience(posts) {\n    var out = { Everyone: [] };\n    AUDIENCES.forEach(function (a) {\n      out[a] = [];\n    });\n    (posts || []).forEach(function (p) {\n      var aud = audiencesOf(p);\n      if (aud.length > 1) out.Everyone.push(p);\n      else if (aud.length === 1) out[aud[0]].push(p);\n    });\n    ['Everyone'].concat(AUDIENCES).forEach(function (a) {\n      out[a] = out[a]\n        .filter(function (p) {\n          return !p.full;\n        })\n        .concat(\n          out[a].filter(function (p) {\n            return p.full;\n          })\n        );\n    });\n    return out;\n  }\n\n  /** 'Thu, Dec 3' */\n  function fmtDate(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return DAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** '6:30 PM' */\n  function fmtTime(t) {\n    if (!/^\\d{2}:\\d{2}$/.test(String(t || ''))) return '';\n    var h = +t.slice(0, 2);\n    return (h % 12 === 0 ? 12 : h % 12) + ':' + t.slice(3) + (h < 12 ? ' AM' : ' PM');\n  }\n\n  function fmtTimes(start, end) {\n    if (!start) return '';\n    return fmtTime(start) + (end ? '–' + fmtTime(end) : '');\n  }\n\n  function fillBar(filled, needed) {\n    var pct = needed ? Math.min(100, Math.round((filled / needed) * 100)) : 0;\n    return el('div', { class: 'gp-bar', role: 'img', 'aria-label': filled + ' of ' + needed + ' filled' }, [\n      el('span', { style: 'width:' + pct + '%' }),\n    ]);\n  }\n\n  // ---------- 2.5: icons, status chips, dates, the scheduler ----------\n\n  var LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];\n  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];\n  var SVG_NS = 'http://www.w3.org/2000/svg';\n\n  /** One stroke family (24 x 24): each icon is a list of [shape, attributes]. */\n  var ICONS = {\n    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],\n    clock: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 7.5V12l3 2' }]],\n    mail: [['rect', { x: 3.5, y: 5.5, width: 17, height: 13, rx: 2 }], ['path', { d: 'M4 7l8 6 8-6' }]],\n    x: [['path', { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }]],\n    shield: [['path', { d: 'M12 3.5l7 3v5.2c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.5z' }]],\n    dot: [['circle', { cx: 12, cy: 12, r: 2.5 }]],\n    plus: [['path', { d: 'M12 5v14M5 12h14' }]],\n    cal: [['rect', { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2 }], ['path', { d: 'M3.5 9.5h17M8 3v4M16 3v4' }]],\n    repeat: [['path', { d: 'M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5A3.5 3.5 0 0 1 16.5 18H5l3 3' }]],\n    users: [['circle', { cx: 9, cy: 8.5, r: 3.2 }], ['path', { d: 'M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5' }], ['circle', { cx: 17, cy: 9.5, r: 2.5 }], ['path', { d: 'M16 14.2c2.4.1 4 1.7 4.5 4.3' }]],\n    user: [['circle', { cx: 12, cy: 8.5, r: 3.5 }], ['path', { d: 'M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6' }]],\n    alert: [['path', { d: 'M12 4l9 15.5H3z' }], ['path', { d: 'M12 10v4M12 16.8v.2' }]],\n    chevR: [['path', { d: 'M9.5 6l6 6-6 6' }]],\n    chevL: [['path', { d: 'M14.5 6l-6 6 6 6' }]],\n    copy: [['rect', { x: 8.5, y: 8.5, width: 11, height: 11, rx: 2 }], ['path', { d: 'M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5' }]],\n    link: [['path', { d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1' }], ['path', { d: 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' }]],\n    edit: [['path', { d: 'M4.5 19.5l1-4 10-10a2.1 2.1 0 0 1 3 3l-10 10z' }], ['path', { d: 'M14 7l3 3' }]],\n    list: [['path', { d: 'M9 6.5h11M9 12h11M9 17.5h11' }], ['circle', { cx: 4.8, cy: 6.5, r: 0.6 }], ['circle', { cx: 4.8, cy: 12, r: 0.6 }], ['circle', { cx: 4.8, cy: 17.5, r: 0.6 }]],\n    more: [['circle', { cx: 5.5, cy: 12, r: 1 }], ['circle', { cx: 12, cy: 12, r: 1 }], ['circle', { cx: 18.5, cy: 12, r: 1 }]],\n    lock: [['rect', { x: 5, y: 10.5, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5' }]],\n    qr: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7 }], ['path', { d: 'M13.5 13.5h3v3h-3zM18 18h2.5v2.5H18z' }]],\n    print: [['path', { d: 'M7 9V3.5h10V9' }], ['rect', { x: 3.5, y: 9, width: 17, height: 8, rx: 1.5 }], ['path', { d: 'M7 14.5h10v6H7z' }]],\n    send: [['path', { d: 'M4 12l16-7.5-5.5 16-3-6.5z' }], ['path', { d: 'M11.5 14L20 4.5' }]],\n    flag: [['path', { d: 'M5.5 21V4.5' }], ['path', { d: 'M5.5 5h11l-2 4 2 4h-11' }]],\n    doc: [['path', { d: 'M6.5 3.5h7.5l4 4v13h-11.5z' }], ['path', { d: 'M14 3.5v4h4M9.5 12h5.5M9.5 15.5h5.5' }]],\n    download: [['path', { d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5' }], ['path', { d: 'M5 19.5h14' }]],\n  };\n\n  function svgNode(tag) {\n    return document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);\n  }\n\n  /** An icon as an SVG element (built node by node: nothing is parsed as HTML). */\n  function icon(name) {\n    var svg = svgNode('svg');\n    svg.setAttribute('class', 'gp-ic');\n    svg.setAttribute('viewBox', '0 0 24 24');\n    svg.setAttribute('aria-hidden', 'true');\n    svg.setAttribute('focusable', 'false');\n    (ICONS.hasOwnProperty(name) ? ICONS[name] : []).forEach(function (shape) {\n      var n = svgNode(shape[0]);\n      Object.keys(shape[1]).forEach(function (k) {\n        n.setAttribute(k, String(shape[1][k]));\n      });\n      svg.appendChild(n);\n    });\n    return svg;\n  }\n\n  /** Status: a ringed icon and a coloured word, never colour alone. */\n  var CHIPS = {\n    approved: ['ok', 'check', 'Approved'],\n    leader: ['leader', 'shield', 'Leader'],\n    needs: ['wait', 'clock', 'Needs approval'],\n    email: ['email', 'mail', 'Email not confirmed'],\n    declined: ['bad', 'x', 'Declined'],\n    revoked: ['bad', 'x', 'Revoked'],\n    confirmed: ['ok', 'check', 'Confirmed'],\n  };\n\n  /** kind: approved|leader|needs|email|declined|revoked|confirmed; anything else is a neutral chip showing word. */\n  function chip(kind, word) {\n    var c = CHIPS.hasOwnProperty(kind) ? CHIPS[kind] : ['neutral', 'dot', String(word || kind || 'Unknown')];\n    return el('span', { class: 'gp-chip gp-chip-' + c[0] }, [icon(c[1]), el('span', {}, c[2])]);\n  }\n\n  // The 2.4 volunteer enum (listVolunteers status, listPosts volunteerStatus) and today's words.\n  var ENUM_KIND = { leader: 'leader', approved: 'approved', needs_approval: 'needs', email_not_confirmed: 'email', declined: 'declined', revoked: 'revoked' };\n  var WORD_KIND = { 'Waiting-email': 'email', 'Waiting-approval': 'needs', Confirmed: 'confirmed', Approved: 'approved', Declined: 'declined', Revoked: 'revoked' };\n\n  /** The chip kind for a sign-up or a volunteer, from whatever the answer carries; '' when unknown. */\n  function signupKind(o) {\n    if (!o || typeof o !== 'object') return '';\n    if (ENUM_KIND.hasOwnProperty(o.volunteerStatus)) return ENUM_KIND[o.volunteerStatus];\n    if (o.leader === true || o.isLeader === true) return 'leader';\n    var st = o.status;\n    if (ENUM_KIND.hasOwnProperty(st)) return ENUM_KIND[st];\n    if (WORD_KIND.hasOwnProperty(st)) return WORD_KIND[st];\n    if (st === 'Pending') return o.emailConfirmed ? 'needs' : 'email';\n    return '';\n  }\n\n  /** The chip for a sign-up or volunteer; an unknown status shows its raw word. */\n  function statusChip(o) {\n    return chip(signupKind(o), o && o.status ? o.status : '');\n  }\n\n  function weekday(s) {\n    return isDate(s) ? DAYS[new Date(utc(s)).getUTCDay()] : '';\n  }\n\n  /** {dow: 'WED', day: '2', mon: 'Dec'} for the date tiles, or null. */\n  function tile(s) {\n    if (!isDate(s)) return null;\n    var d = new Date(utc(s));\n    return { dow: DAYS[d.getUTCDay()].toUpperCase(), day: String(d.getUTCDate()), mon: MONTHS[d.getUTCMonth()] };\n  }\n\n  /** 'Wednesday, December 2' */\n  function fmtLong(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return LONG_DAYS[d.getUTCDay()] + ', ' + LONG_MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** Today on this device's calendar, 'YYYY-MM-DD'. */\n  function today() {\n    var d = new Date();\n    var m = d.getMonth() + 1;\n    var day = d.getDate();\n    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** 'YYYY-MM' plus n months. */\n  function addMonths(ym, n) {\n    var total = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + n;\n    var y = Math.floor(total / 12);\n    var m = (total - y * 12) + 1;\n    return y + '-' + (m < 10 ? '0' : '') + m;\n  }\n\n  /** A month for the calendar: {title: 'December 2026', lead: blanks before the 1st, days: [iso…]}. */\n  function monthDays(ym) {\n    var first = utc(ym + '-01');\n    var next = utc(addMonths(ym, 1) + '-01');\n    var days = [];\n    for (var t = first; t < next; t += 86400000) days.push(iso(t));\n    return { title: LONG_MONTHS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4), lead: new Date(first).getUTCDay(), days: days };\n  }\n\n  var MAX_DATES = 60;\n\n  /**\n   * Every week: the dates on the given weekdays (0 = Sunday) from..until. {dates, all, error?}:\n   * all = every date in the range (each shown with its skip switch), dates = all minus skip.\n   */\n  function weekly(weekdays, from, until, skip) {\n    if (!isDate(from) || !isDate(until)) return { dates: [], all: [], error: 'Pick a From and an Until date.' };\n    if (utc(until) < utc(from)) return { dates: [], all: [], error: 'Until is before From.' };\n    var days = (weekdays || []).map(Number);\n    if (!days.length) return { dates: [], all: [], error: 'Pick at least one day of the week.' };\n    var all = [];\n    for (var t = utc(from); t <= utc(until); t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) {\n        all.push(iso(t));\n        if (all.length > MAX_DATES) return { dates: [], all: [], error: 'That is more than 60 dates; pick a shorter range.' };\n      }\n    }\n    var dates = all.filter(function (d) {\n      return (skip || []).indexOf(d) < 0;\n    });\n    return { dates: dates, all: all };\n  }\n\n  /** Dates grouped by week, Sunday to Saturday, in order. */\n  function byWeek(dates) {\n    var out = [];\n    var key = null;\n    (dates || []).slice().sort().forEach(function (d) {\n      var t = utc(d);\n      var k = t - new Date(t).getUTCDay() * 86400000;\n      if (k !== key) {\n        out.push([]);\n        key = k;\n      }\n      out[out.length - 1].push(d);\n    });\n    return out;\n  }\n\n  // ---------- 2.6: the category picture and the meal block (decision 28) ----------\n\n  /** A category picture in a fixed box: https only (anything else, none), decorative, lazy; a failed load hides the box. */\n  function picture(url, extra) {\n    if (typeof url !== 'string' || !/^https:\\/\\/[^\\s]/i.test(url.trim())) return null;\n    var box = el('div', { class: 'gp-pic' + (extra ? ' ' + extra : '') });\n    box.appendChild(\n      el('img', {\n        src: url.trim(),\n        alt: '',\n        loading: 'lazy',\n        onerror: function () {\n          box.className += ' gp-hidden';\n        },\n      })\n    );\n    return box;\n  }\n\n  var DROPOFF = { Regular: 'Regular drop-off — knock or ring', Quiet: 'Quiet drop-off — text on arrival' };\n\n  function mealText(v) {\n    return typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim();\n  }\n\n  /** The public meal details: Allergies first (highlighted: colour, icon and the word), blanks left out; null when empty. */\n  function mealBlock(meal) {\n    if (!meal || typeof meal !== 'object') return null;\n    var drop = mealText(meal.dropoff);\n    var fields = [\n      ['Allergies', mealText(meal.allergies), true],\n      ['Favorite foods', mealText(meal.likes)],\n      ['Serves', mealText(meal.serves)],\n      ['Drop-off window', mealText(meal.dropoffWindow)],\n      ['Drop-off', DROPOFF.hasOwnProperty(drop) ? DROPOFF[drop] : drop],\n      ['Coordinate with', mealText(meal.coordinateWith)],\n    ].filter(function (f) {\n      return f[1];\n    });\n    if (!fields.length) return null;\n    return el(\n      'div',\n      { class: 'gp-meal' },\n      fields.map(function (f) {\n        return el('div', { class: 'gp-meal-row' + (f[2] ? ' gp-allergy' : '') }, [\n          el('span', { class: 'gp-meal-k' }, f[2] ? [icon('alert'), el('span', {}, f[0])] : f[0]),\n          el('span', { class: 'gp-meal-v' }, f[1]),\n        ]);\n      })\n    );\n  }\n\n  return {\n    init: init,\n    config: config,\n    call: call,\n    busy: busy,\n    busyCall: busyCall,\n    isBusy: isBusy,\n    BUSY_SLOW_MS: BUSY_SLOW_MS,\n    LABELS: LABELS,\n    hash: hash,\n    setHash: setHash,\n    parseHash: parseHash,\n    pageUrl: pageUrl,\n    portalKey: portalKey,\n    fingerprint: fingerprint,\n    storeGet: storeGet,\n    storeSet: storeSet,\n    storeRemove: storeRemove,\n    el: el,\n    $: $,\n    clear: clear,\n    show: show,\n    message: message,\n    footer: footer,\n    unreachable: unreachable,\n    errorText: errorText,\n    copyText: copyText,\n    expandDates: expandDates,\n    groupByAudience: groupByAudience,\n    audienceLine: audienceLine,\n    fmtDate: fmtDate,\n    fmtTime: fmtTime,\n    fmtTimes: fmtTimes,\n    fillBar: fillBar,\n    isDate: isDate,\n    AUDIENCES: AUDIENCES,\n    utc: utc,\n    iso: iso,\n    icon: icon,\n    chip: chip,\n    signupKind: signupKind,\n    statusChip: statusChip,\n    weekday: weekday,\n    tile: tile,\n    fmtLong: fmtLong,\n    today: today,\n    addMonths: addMonths,\n    monthDays: monthDays,\n    sched: { weekly: weekly, byWeek: byWeek, MAX: MAX_DATES },\n    picture: picture,\n    mealBlock: mealBlock,\n  };\n})();\n/* QR code encoder for the leader page's Forms tab (2.7, decision 29). Inlined by build.mjs into\n   leader.html only, so a form link is drawn in the page and never sent to an outside QR service.\n\n   Vendored: a plain-ES5 port of the encoder in uqr 0.1.3 (https://github.com/unjs/uqr, the copy\n   the WardForward Worker already depends on), itself a port of Project Nayuki's QR Code\n   generator library. Only encoding is kept (no ANSI, Unicode or SVG renderers).\n\n   MIT License\n\n   Copyright (c) Project Nayuki\n   Copyright (c) 2023 Anthony Fu <https://github.com/antfu>\n\n   Permission is hereby granted, free of charge, to any person obtaining a copy\n   of this software and associated documentation files (the \"Software\"), to deal\n   in the Software without restriction, including without limitation the rights\n   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell\n   copies of the Software, and to permit persons to whom the Software is\n   furnished to do so, subject to the following conditions:\n\n   The above copyright notice and this permission notice shall be included in all\n   copies or substantial portions of the Software.\n\n   THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\n   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\n   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\n   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\n   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\n   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\n   SOFTWARE. */\nvar GPQR = (function () {\n  'use strict';\n\n  // [ordinal, format bits] per error correction level.\n  var ECC = { L: [0, 1], M: [1, 0], Q: [2, 3], H: [3, 2] };\n  var NUMERIC_REGEX = /^\\d*$/;\n  var ALPHANUMERIC_REGEX = /^[A-Z0-9 $%*+.\\/:-]*$/;\n  var ALPHANUMERIC_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';\n  var PENALTY_N1 = 3;\n  var PENALTY_N2 = 3;\n  var PENALTY_N3 = 40;\n  var PENALTY_N4 = 10;\n  var ECC_CODEWORDS_PER_BLOCK = [\n    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],\n    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],\n    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],\n    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],\n  ];\n  var NUM_ERROR_CORRECTION_BLOCKS = [\n    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],\n    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],\n    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],\n    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],\n  ];\n  var MODE_NUMERIC = [1, 10, 12, 14];\n  var MODE_ALPHANUMERIC = [2, 9, 11, 13];\n  var MODE_BYTE = [4, 8, 16, 16];\n\n  function getBit(x, i) {\n    return ((x >>> i) & 1) !== 0;\n  }\n\n  function appendBits(val, len, bb) {\n    if (len < 0 || len > 31 || val >>> len !== 0) throw new RangeError('Value out of range');\n    for (var i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1);\n  }\n\n  function numCharCountBits(mode, ver) {\n    return mode[Math.floor((ver + 7) / 17) + 1];\n  }\n\n  function toUtf8ByteArray(str) {\n    str = encodeURI(str);\n    var result = [];\n    for (var i = 0; i < str.length; i++) {\n      if (str.charAt(i) !== '%') {\n        result.push(str.charCodeAt(i));\n      } else {\n        result.push(parseInt(str.substring(i + 1, i + 3), 16));\n        i += 2;\n      }\n    }\n    return result;\n  }\n\n  function segment(mode, numChars, bits) {\n    return { mode: mode, numChars: numChars, bits: bits };\n  }\n\n  function makeSegments(text) {\n    var bb = [];\n    var i;\n    if (text === '') return [];\n    if (NUMERIC_REGEX.test(text)) {\n      for (i = 0; i < text.length; ) {\n        var n = Math.min(text.length - i, 3);\n        appendBits(parseInt(text.substring(i, i + n), 10), n * 3 + 1, bb);\n        i += n;\n      }\n      return [segment(MODE_NUMERIC, text.length, bb)];\n    }\n    if (ALPHANUMERIC_REGEX.test(text)) {\n      for (i = 0; i + 2 <= text.length; i += 2) {\n        appendBits(ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)) * 45 + ALPHANUMERIC_CHARSET.indexOf(text.charAt(i + 1)), 11, bb);\n      }\n      if (i < text.length) appendBits(ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)), 6, bb);\n      return [segment(MODE_ALPHANUMERIC, text.length, bb)];\n    }\n    var bytes = toUtf8ByteArray(text);\n    for (i = 0; i < bytes.length; i++) appendBits(bytes[i], 8, bb);\n    return [segment(MODE_BYTE, bytes.length, bb)];\n  }\n\n  function getTotalBits(segs, version) {\n    var result = 0;\n    for (var i = 0; i < segs.length; i++) {\n      var ccbits = numCharCountBits(segs[i].mode, version);\n      if (segs[i].numChars >= 1 << ccbits) return Infinity;\n      result += 4 + ccbits + segs[i].bits.length;\n    }\n    return result;\n  }\n\n  function getNumRawDataModules(ver) {\n    var result = (16 * ver + 128) * ver + 64;\n    if (ver >= 2) {\n      var numAlign = Math.floor(ver / 7) + 2;\n      result -= (25 * numAlign - 10) * numAlign - 55;\n      if (ver >= 7) result -= 36;\n    }\n    return result;\n  }\n\n  function getNumDataCodewords(ver, ecl) {\n    return Math.floor(getNumRawDataModules(ver) / 8) - ECC_CODEWORDS_PER_BLOCK[ecl[0]][ver] * NUM_ERROR_CORRECTION_BLOCKS[ecl[0]][ver];\n  }\n\n  function rsMultiply(x, y) {\n    var z = 0;\n    for (var i = 7; i >= 0; i--) {\n      z = (z << 1) ^ ((z >>> 7) * 0x11d);\n      z ^= ((y >>> i) & 1) * x;\n    }\n    return z;\n  }\n\n  function rsDivisor(degree) {\n    var result = [];\n    var i;\n    for (i = 0; i < degree - 1; i++) result.push(0);\n    result.push(1);\n    var root = 1;\n    for (i = 0; i < degree; i++) {\n      for (var j = 0; j < result.length; j++) {\n        result[j] = rsMultiply(result[j], root);\n        if (j + 1 < result.length) result[j] ^= result[j + 1];\n      }\n      root = rsMultiply(root, 0x02);\n    }\n    return result;\n  }\n\n  function rsRemainder(data, divisor) {\n    var result = divisor.map(function () {\n      return 0;\n    });\n    for (var i = 0; i < data.length; i++) {\n      var factor = data[i] ^ result.shift();\n      result.push(0);\n      for (var j = 0; j < divisor.length; j++) result[j] ^= rsMultiply(divisor[j], factor);\n    }\n    return result;\n  }\n\n  /** The symbol for (version, ecl, data codewords, mask or -1 for the best). */\n  function QrCode(version, ecl, dataCodewords, msk) {\n    var self = this;\n    var i;\n    this.version = version;\n    this.ecl = ecl;\n    this.size = version * 4 + 17;\n    this.modules = [];\n    this.isFunction = [];\n    for (i = 0; i < this.size; i++) {\n      var row = [];\n      var fn = [];\n      for (var j = 0; j < this.size; j++) {\n        row.push(false);\n        fn.push(false);\n      }\n      this.modules.push(row);\n      this.isFunction.push(fn);\n    }\n    this.drawFunctionPatterns();\n    this.drawCodewords(this.addEccAndInterleave(dataCodewords));\n    if (msk === -1) {\n      var minPenalty = 1e9;\n      for (i = 0; i < 8; i++) {\n        self.applyMask(i);\n        self.drawFormatBits(i);\n        var penalty = self.getPenaltyScore();\n        if (penalty < minPenalty) {\n          msk = i;\n          minPenalty = penalty;\n        }\n        self.applyMask(i);\n      }\n    }\n    this.mask = msk;\n    this.applyMask(msk);\n    this.drawFormatBits(msk);\n  }\n\n  QrCode.prototype.setFunctionModule = function (x, y, isDark) {\n    this.modules[y][x] = isDark;\n    this.isFunction[y][x] = true;\n  };\n\n  QrCode.prototype.drawFunctionPatterns = function () {\n    var i;\n    for (i = 0; i < this.size; i++) {\n      this.setFunctionModule(6, i, i % 2 === 0);\n      this.setFunctionModule(i, 6, i % 2 === 0);\n    }\n    this.drawFinderPattern(3, 3);\n    this.drawFinderPattern(this.size - 4, 3);\n    this.drawFinderPattern(3, this.size - 4);\n    var pos = this.getAlignmentPatternPositions();\n    var n = pos.length;\n    for (i = 0; i < n; i++) {\n      for (var j = 0; j < n; j++) {\n        if (!((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))) this.drawAlignmentPattern(pos[i], pos[j]);\n      }\n    }\n    this.drawFormatBits(0);\n    this.drawVersion();\n  };\n\n  QrCode.prototype.drawFormatBits = function (mask) {\n    var data = (this.ecl[1] << 3) | mask;\n    var rem = data;\n    var i;\n    for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);\n    var bits = ((data << 10) | rem) ^ 0x5412;\n    for (i = 0; i <= 5; i++) this.setFunctionModule(8, i, getBit(bits, i));\n    this.setFunctionModule(8, 7, getBit(bits, 6));\n    this.setFunctionModule(8, 8, getBit(bits, 7));\n    this.setFunctionModule(7, 8, getBit(bits, 8));\n    for (i = 9; i < 15; i++) this.setFunctionModule(14 - i, 8, getBit(bits, i));\n    for (i = 0; i < 8; i++) this.setFunctionModule(this.size - 1 - i, 8, getBit(bits, i));\n    for (i = 8; i < 15; i++) this.setFunctionModule(8, this.size - 15 + i, getBit(bits, i));\n    this.setFunctionModule(8, this.size - 8, true);\n  };\n\n  QrCode.prototype.drawVersion = function () {\n    if (this.version < 7) return;\n    var rem = this.version;\n    var i;\n    for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);\n    var bits = (this.version << 12) | rem;\n    for (i = 0; i < 18; i++) {\n      var color = getBit(bits, i);\n      var a = this.size - 11 + (i % 3);\n      var b = Math.floor(i / 3);\n      this.setFunctionModule(a, b, color);\n      this.setFunctionModule(b, a, color);\n    }\n  };\n\n  QrCode.prototype.drawFinderPattern = function (x, y) {\n    for (var dy = -4; dy <= 4; dy++) {\n      for (var dx = -4; dx <= 4; dx++) {\n        var dist = Math.max(Math.abs(dx), Math.abs(dy));\n        var xx = x + dx;\n        var yy = y + dy;\n        if (xx >= 0 && xx < this.size && yy >= 0 && yy < this.size) this.setFunctionModule(xx, yy, dist !== 2 && dist !== 4);\n      }\n    }\n  };\n\n  QrCode.prototype.drawAlignmentPattern = function (x, y) {\n    for (var dy = -2; dy <= 2; dy++) {\n      for (var dx = -2; dx <= 2; dx++) this.setFunctionModule(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);\n    }\n  };\n\n  QrCode.prototype.getAlignmentPatternPositions = function () {\n    if (this.version === 1) return [];\n    var numAlign = Math.floor(this.version / 7) + 2;\n    var step = this.version === 32 ? 26 : Math.ceil((this.version * 4 + 4) / (numAlign * 2 - 2)) * 2;\n    var result = [6];\n    for (var pos = this.size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);\n    return result;\n  };\n\n  QrCode.prototype.addEccAndInterleave = function (data) {\n    var ver = this.version;\n    var ecl = this.ecl;\n    var numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ecl[0]][ver];\n    var blockEccLen = ECC_CODEWORDS_PER_BLOCK[ecl[0]][ver];\n    var rawCodewords = Math.floor(getNumRawDataModules(ver) / 8);\n    var numShortBlocks = numBlocks - (rawCodewords % numBlocks);\n    var shortBlockLen = Math.floor(rawCodewords / numBlocks);\n    var blocks = [];\n    var div = rsDivisor(blockEccLen);\n    var i;\n    var k = 0;\n    for (i = 0; i < numBlocks; i++) {\n      var dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));\n      k += dat.length;\n      var ecc = rsRemainder(dat, div);\n      if (i < numShortBlocks) dat.push(0);\n      blocks.push(dat.concat(ecc));\n    }\n    var result = [];\n    for (i = 0; i < blocks[0].length; i++) {\n      for (var j = 0; j < blocks.length; j++) {\n        if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) result.push(blocks[j][i]);\n      }\n    }\n    return result;\n  };\n\n  QrCode.prototype.drawCodewords = function (data) {\n    var i = 0;\n    for (var right = this.size - 1; right >= 1; right -= 2) {\n      if (right === 6) right = 5;\n      for (var vert = 0; vert < this.size; vert++) {\n        for (var j = 0; j < 2; j++) {\n          var x = right - j;\n          var upward = ((right + 1) & 2) === 0;\n          var y = upward ? this.size - 1 - vert : vert;\n          if (!this.isFunction[y][x] && i < data.length * 8) {\n            this.modules[y][x] = getBit(data[i >>> 3], 7 - (i & 7));\n            i++;\n          }\n        }\n      }\n    }\n  };\n\n  QrCode.prototype.applyMask = function (mask) {\n    for (var y = 0; y < this.size; y++) {\n      for (var x = 0; x < this.size; x++) {\n        var invert;\n        switch (mask) {\n          case 0: invert = (x + y) % 2 === 0; break;\n          case 1: invert = y % 2 === 0; break;\n          case 2: invert = x % 3 === 0; break;\n          case 3: invert = (x + y) % 3 === 0; break;\n          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;\n          case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;\n          case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;\n          case 7: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break;\n          default: throw new RangeError('Mask value out of range');\n        }\n        if (!this.isFunction[y][x] && invert) this.modules[y][x] = !this.modules[y][x];\n      }\n    }\n  };\n\n  QrCode.prototype.finderPenaltyCountPatterns = function (h) {\n    var n = h[1];\n    var core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n;\n    return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0);\n  };\n\n  QrCode.prototype.finderPenaltyTerminateAndCount = function (color, length, h) {\n    if (color) {\n      this.finderPenaltyAddHistory(length, h);\n      length = 0;\n    }\n    length += this.size;\n    this.finderPenaltyAddHistory(length, h);\n    return this.finderPenaltyCountPatterns(h);\n  };\n\n  QrCode.prototype.finderPenaltyAddHistory = function (length, h) {\n    if (h[0] === 0) length += this.size;\n    h.pop();\n    h.unshift(length);\n  };\n\n  QrCode.prototype.getPenaltyScore = function () {\n    var result = 0;\n    var size = this.size;\n    var m = this.modules;\n    var x;\n    var y;\n    var color;\n    var run;\n    var h;\n    for (y = 0; y < size; y++) {\n      color = false;\n      run = 0;\n      h = [0, 0, 0, 0, 0, 0, 0];\n      for (x = 0; x < size; x++) {\n        if (m[y][x] === color) {\n          run++;\n          if (run === 5) result += PENALTY_N1;\n          else if (run > 5) result++;\n        } else {\n          this.finderPenaltyAddHistory(run, h);\n          if (!color) result += this.finderPenaltyCountPatterns(h) * PENALTY_N3;\n          color = m[y][x];\n          run = 1;\n        }\n      }\n      result += this.finderPenaltyTerminateAndCount(color, run, h) * PENALTY_N3;\n    }\n    for (x = 0; x < size; x++) {\n      color = false;\n      run = 0;\n      h = [0, 0, 0, 0, 0, 0, 0];\n      for (y = 0; y < size; y++) {\n        if (m[y][x] === color) {\n          run++;\n          if (run === 5) result += PENALTY_N1;\n          else if (run > 5) result++;\n        } else {\n          this.finderPenaltyAddHistory(run, h);\n          if (!color) result += this.finderPenaltyCountPatterns(h) * PENALTY_N3;\n          color = m[y][x];\n          run = 1;\n        }\n      }\n      result += this.finderPenaltyTerminateAndCount(color, run, h) * PENALTY_N3;\n    }\n    for (y = 0; y < size - 1; y++) {\n      for (x = 0; x < size - 1; x++) {\n        color = m[y][x];\n        if (color === m[y][x + 1] && color === m[y + 1][x] && color === m[y + 1][x + 1]) result += PENALTY_N2;\n      }\n    }\n    var dark = 0;\n    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (m[y][x]) dark++;\n    var total = size * size;\n    var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;\n    result += k * PENALTY_N4;\n    return result;\n  };\n\n  function encodeSegments(segs, ecl, boostEcl) {\n    var version;\n    var used;\n    for (version = 1; ; version++) {\n      var capacity = getNumDataCodewords(version, ecl) * 8;\n      var u = getTotalBits(segs, version);\n      if (u <= capacity) {\n        used = u;\n        break;\n      }\n      if (version >= 40) throw new RangeError('Data too long');\n    }\n    var levels = [ECC.M, ECC.Q, ECC.H];\n    for (var li = 0; li < levels.length; li++) {\n      if (boostEcl && used <= getNumDataCodewords(version, levels[li]) * 8) ecl = levels[li];\n    }\n    var bb = [];\n    for (var si = 0; si < segs.length; si++) {\n      appendBits(segs[si].mode[0], 4, bb);\n      appendBits(segs[si].numChars, numCharCountBits(segs[si].mode, version), bb);\n      for (var bi = 0; bi < segs[si].bits.length; bi++) bb.push(segs[si].bits[bi]);\n    }\n    var dataCapacityBits = getNumDataCodewords(version, ecl) * 8;\n    appendBits(0, Math.min(4, dataCapacityBits - bb.length), bb);\n    appendBits(0, (8 - (bb.length % 8)) % 8, bb);\n    for (var pad = 0xec; bb.length < dataCapacityBits; pad ^= 0xec ^ 0x11) appendBits(pad, 8, bb);\n    var words = [];\n    for (var w = 0; w < Math.ceil(bb.length / 8); w++) words.push(0);\n    for (var i = 0; i < bb.length; i++) words[i >>> 3] |= bb[i] << (7 - (i & 7));\n    return new QrCode(version, ecl, words, -1);\n  }\n\n  /**\n   * encode(text, {ecc: 'L'|'M'|'Q'|'H' (default M), border: quiet-zone modules (default 4),\n   * boost: raise the level when it fits at no extra size (default true)}) →\n   * {version, mask, ecc, size, modules: rows of booleans (true = dark), border included}.\n   */\n  function encode(text, opts) {\n    opts = opts || {};\n    var level = ECC.hasOwnProperty(opts.ecc) ? opts.ecc : 'M';\n    var border = opts.border === undefined ? 4 : Math.max(0, opts.border | 0);\n    var qr = encodeSegments(makeSegments(String(text)), ECC[level], opts.boost !== false);\n    var size = qr.size + border * 2;\n    var modules = [];\n    for (var y = 0; y < size; y++) {\n      var row = [];\n      for (var x = 0; x < size; x++) {\n        var qx = x - border;\n        var qy = y - border;\n        row.push(qx >= 0 && qy >= 0 && qx < qr.size && qy < qr.size ? qr.modules[qy][qx] : false);\n      }\n      modules.push(row);\n    }\n    var eccName = ['L', 'M', 'Q', 'H'][qr.ecl[0]];\n    return { version: qr.version, mask: qr.mask, ecc: eccName, size: size, modules: modules };\n  }\n\n  return { encode: encode };\n})();\n</script>\n<script>\nGP.init({ page: 'leader', wardName: {{WARD_NAME}}, webAppUrl: {{WEB_APP_URL}}, contact: {{CONTACT_EMAIL}}, fallback: {{FALLBACK}} });\nGP.footer();\n(function () {\n  var el = GP.el;\n  var main = GP.$('gp-main');\n  var WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];\n  var K = '';\n  var me = null;\n  // 2.8.2: this device remembers its leader link under a key of this portal's own.\n  var KEY = GP.portalKey('gp_leader_k_');\n  // Which emailed link this device's own link was made from, as fingerprints (never a link) of\n  // both: '<email link>.<own link>'. A second tab opening the same email then uses the device's\n  // link instead of ending it, and a stale note left beside another link is never trusted.\n  var SRC = KEY + '_from';\n  var triedStored = false;\n  var state = {\n    tab: 'opps',\n    past: false,\n    postId: '',\n    day: '',\n    form: null,\n    errors: {},\n    formError: '',\n    flash: null,\n    relink: '',\n    posts: null,\n    // 2.10: when state.posts came from the portal, and whether an action since may have changed it.\n    postsAt: 0,\n    postsStale: false,\n    waitingCount: null,\n    vol: { q: '', f: 'all', open: null },\n  };\n  var lastLinkCheck = 0;\n  // 2.10 (decision 34): when a call with this link last worked (a link check is then not needed).\n  var lastOk = 0;\n  // The last list this device saw, shown at once on the next visit while the page updates: titles,\n  // dates and counts only, under a key of this portal's own (beside the device's link).\n  var LIST_KEY = GP.portalKey('gp_leader_list_');\n  // A list shown longer than this is fetched again behind the screen.\n  var POSTS_FRESH_MS = 30000;\n  var screenSeq = 0;\n  var refreshing = null;\n  // Google sign-in (2.8): where Sign in with Google and Use a different account go ('' = not set up).\n  var signin = { url: '', chooser: '' };\n  var sheetHost = el('div', { class: 'gp-sheethost' });\n  var pipHost = null;\n  var bannerHost = null;\n\n  // ---------- helpers ----------\n\n  /**\n   * Calls the script with this leader link. An answer saying the link no longer works (relink)\n   * keeps the page as it is, form and all, and shows the \"Email me a leader link\" box above it.\n   */\n  function call(action, data) {\n    data = data || {};\n    data.k = K;\n    return GP.call(action, data).then(function (res) {\n      if (res && res.relink) {\n        learnSignin(res);\n        forget(K);\n        dropDeviceList();\n        if (!me) {\n          showRequest(res.error);\n        } else if (!state.relink) {\n          state.relink = res.error || 'This leader link no longer works.';\n          render();\n          window.scrollTo(0, 0);\n        }\n        throw { handled: true };\n      }\n      if (res && res.ok) lastOk = new Date().getTime();\n      return res;\n    });\n  }\n\n  /**\n   * Is the link still good? Asked when a form opens and when the page comes back into view (at\n   * most once a minute), so a stale link shows up before anyone types (decision 22). 2.10: not\n   * asked when a call with the link worked in the last minute.\n   */\n  function checkLink(force) {\n    if (!me || state.relink) return;\n    var now = new Date().getTime();\n    if (now - lastOk < 60000) return;\n    if (!force && now - lastLinkCheck < 60000) return;\n    lastLinkCheck = now;\n    call('whoami').then(function () {}, function () {});\n  }\n\n  function failed(err, box) {\n    if (err && err.handled) return;\n    GP.show(box || main, GP.unreachable('leader', K ? { k: K } : null));\n  }\n\n  // ---------- this device remembers the link (2.8.2) ----------\n\n  /** The link this device remembers, or ''. Anything that isn't a link is dropped. */\n  function storedToken() {\n    var v = GP.storeGet(KEY);\n    if (v && !/^[0-9a-f]{64}$/.test(v)) {\n      GP.storeRemove(KEY);\n      GP.storeRemove(SRC);\n      return '';\n    }\n    return v;\n  }\n\n  /**\n   * Keeps a link that works on this device. Once it is kept, #k leaves the address bar (when it\n   * came from there) and a different link this device kept before is ended, so one device holds\n   * one of the leader's 5 slots. When it can't be kept, #k stays so a reload still works (2.8.1).\n   */\n  function remember(k, fromAddress) {\n    var old = storedToken();\n    if (!GP.storeSet(KEY, k)) return false;\n    GP.storeRemove(SRC);\n    if (fromAddress) GP.setHash('');\n    var revoked = old && old !== k ? GP.call('signOutDevice', { k: old }).then(noop, noop) : Promise.resolve();\n    // An emailed link may be opened on other devices too: swap it for this device's own (b1).\n    if (fromAddress) revoked.then(function () { return ownDeviceLink(k); }).then(noop, noop);\n    return true;\n  }\n\n  function noop() {}\n\n  /**\n   * One emailed link can be opened on several devices, so this device swaps it for a leader link\n   * of its own (deviceLink, 2.8.2 option b1) and keeps that: Sign out on this device, or a new\n   * sign-in, on one device then never signs out another. The emailed link stays live for the\n   * others. If the swap fails, this device keeps the emailed link. A new link that arrives after\n   * this page was signed out, or after another tab kept a different link, is ended at once.\n   */\n  function ownDeviceLink(emailed) {\n    return GP.call('deviceLink', { k: emailed }).then(function (res) {\n      var mine = res && res.ok && typeof res.k === 'string' && /^[0-9a-f]{64}$/.test(res.k) ? res.k : '';\n      if (!mine) return;\n      if (me && K === emailed && storedToken() === emailed && GP.storeSet(KEY, mine)) {\n        K = mine;\n        GP.storeSet(SRC, GP.fingerprint(emailed) + '.' + GP.fingerprint(mine));\n        return;\n      }\n      GP.call('signOutDevice', { k: mine }).then(noop, noop);\n    });\n  }\n\n  /** Forgets a dead link, unless this device already keeps a different (newer) one. */\n  function forget(k) {\n    var v = storedToken();\n    if (v && v === k) {\n      GP.storeRemove(KEY);\n      GP.storeRemove(SRC);\n    }\n  }\n\n  // ---------- the last list on this device (2.10, decision 34) ----------\n\n  /**\n   * What the device keeps of a list: per post its id, title, status, category, dates and counts.\n   * Never a name, an email, a phone, an address, a note or private details.\n   */\n  function deviceListOf(posts) {\n    return (posts || []).map(function (p) {\n      var t = sums(p);\n      return { id: String(p.postId), title: String(p.title), status: String(p.status), category: String(p.category || ''), dates: t.dates.slice().sort(), filled: t.have, needed: t.need, waiting: t.waiting };\n    });\n  }\n\n  /** Keeps the current list for the next visit, for this leader (who); a different leader's is replaced. */\n  function saveDeviceList(posts) {\n    // Never for a link that stopped working meanwhile (a background answer arriving after a relink).\n    if (!me || !K || state.relink || typeof me.who !== 'string' || !me.who) return;\n    GP.storeSet(LIST_KEY, JSON.stringify({ who: me.who, at: new Date().getTime(), posts: deviceListOf(posts) }));\n  }\n\n  /** The kept list, or null (none, unreadable or not a list). */\n  function readDeviceList() {\n    var raw = GP.storeGet(LIST_KEY);\n    if (!raw) return null;\n    try {\n      var v = JSON.parse(raw);\n      if (v && typeof v.who === 'string' && Array.isArray(v.posts)) return v;\n    } catch (e) {\n      // not a list: dropped below\n    }\n    GP.storeRemove(LIST_KEY);\n    return null;\n  }\n\n  function dropDeviceList() {\n    GP.storeRemove(LIST_KEY);\n  }\n\n  /** The kept list, drawn at once while the first call is on its way; nothing on it can be pressed. */\n  function drawDeviceList(list) {\n    var today = GP.today();\n    var cards = list.posts.map(function (p) {\n      var dates = Array.isArray(p.dates) ? p.dates : [];\n      var next = dates.filter(function (d) {\n        return d >= today;\n      })[0] || dates[0] || '';\n      var pct = p.needed ? Math.round((Math.min(p.filled, p.needed) / p.needed) * 100) : 0;\n      return el('div', { class: 'gp-pcard gp-stale' }, [\n        el('div', { class: 'gp-pcard-h' }, [el('strong', {}, String(p.title)), el('span', { class: 'gp-st' + (p.status === 'Open' ? ' gp-st-open' : '') }, String(p.status))]),\n        next ? el('div', { class: 'gp-next' }, [GP.icon('cal'), el('span', {}, [dates.length > 1 ? 'Next ' : ''].concat(wdDate(next)))]) : null,\n        dates.length\n          ? el('div', { class: 'gp-fill' }, [\n              el('span', { class: 'gp-bar' }, [el('span', { style: 'width:' + pct + '%' })]),\n              el('span', { class: 'gp-count' }, p.filled + ' of ' + p.needed + (p.waiting ? ' · ' + p.waiting + ' waiting' : '')),\n            ])\n          : null,\n      ]);\n    });\n    GP.show(main, [\n      el('div', { class: 'gp-pad' }, [\n        el('p', { class: 'gp-loading', role: 'status' }, 'Updating…'),\n        el('h2', { class: 'gp-seclabel' }, 'Coming up'),\n      ].concat(cards.length ? cards : [el('p', { class: 'gp-muted' }, 'No opportunities yet.')])),\n    ]);\n  }\n\n  // ---------- the list, without waiting when the page already has it (2.10) ----------\n\n  /** The posts just came from the portal: keep them (and on this device). */\n  function gotPosts(posts) {\n    state.posts = posts;\n    state.postsAt = new Date().getTime();\n    state.postsStale = false;\n    saveDeviceList(posts);\n  }\n\n  /** An action may have changed the list: the next screen shows it and fetches it again behind. */\n  function markStale() {\n    state.postsStale = true;\n  }\n\n  function postsOld() {\n    return state.postsStale || new Date().getTime() - state.postsAt > POSTS_FRESH_MS;\n  }\n\n  /** Fetches the current list again in the background (one call at a time); resolves when done. */\n  function refreshPosts() {\n    if (refreshing) return refreshing;\n    refreshing = call('listPosts', { past: false }).then(\n      function (res) {\n        refreshing = null;\n        if (res && res.ok && Array.isArray(res.posts)) gotPosts(res.posts);\n        return !!(res && res.ok);\n      },\n      function () {\n        refreshing = null;\n        return false;\n      }\n    );\n    return refreshing;\n  }\n\n  function flash(kind, text) {\n    state.flash = { kind: kind, text: text };\n  }\n\n  function uniq(list) {\n    var out = [];\n    list.forEach(function (x) {\n      if (out.indexOf(x) < 0) out.push(x);\n    });\n    return out;\n  }\n\n  var uid = 0;\n  function nextId(prefix) {\n    uid += 1;\n    return prefix + uid;\n  }\n\n  function canApproveAny() {\n    return !!(me.access.canApprove || me.access.isApprover);\n  }\n\n  /** 'Dec 2' */\n  function monthDay(d) {\n    return GP.fmtDate(d).slice(5);\n  }\n\n  /** [gold weekday, ', Dec 2'] */\n  function wdDate(d) {\n    var w = GP.weekday(d);\n    return w ? [el('span', { class: 'gp-w' }, w), ', ' + monthDay(d)] : [GP.fmtDate(d)];\n  }\n\n  /** The status mark on a person's line: the 2.4 volunteerStatus, else today's sign-up word. */\n  function personChip(su) {\n    var kind = GP.signupKind(su);\n    // A Confirmed sign-up (2.3.3 answer) belongs to someone approved.\n    return GP.chip(kind === 'confirmed' ? 'approved' : kind, su.status);\n  }\n\n  // ---------- request a link, or sign in with Google ----------\n\n  /** Remembers signinUrl / chooserUrl from an answer that carries them (signinInfo, relink, signin). */\n  function learnSignin(res) {\n    if (res && typeof res.signinUrl === 'string') {\n      signin.url = res.signinUrl;\n      signin.chooser = typeof res.chooserUrl === 'string' ? res.chooserUrl : '';\n    }\n  }\n\n  function showRequest(error) {\n    GP.show(main, el('div', { class: 'gp-signin' }, requestParts(error)));\n  }\n\n  /**\n   * The no-link screen: asks whether Google sign-in is set up, then shows the button and the form.\n   * note: a message above them (Sign out on this device), or nothing.\n   */\n  function askForLink(note) {\n    var draw = function () {\n      var head = GP.$('gp-head');\n      if (head) head.className = 'gp-head gp-signin';\n      GP.show(main, el('div', { class: 'gp-signin' }, [note || null].concat(requestParts(''))));\n    };\n    GP.call('signinInfo', {}).then(\n      function (res) {\n        learnSignin(res);\n        draw();\n      },\n      draw\n    );\n  }\n\n  /** A refused sign-in: its message, Use a different account (when given), then the no-link screen. */\n  function showSigninRefused(res) {\n    learnSignin(res);\n    var parts = requestParts(GP.errorText(res));\n    if (signin.chooser) parts.splice(1, 0, el('p', {}, [el('a', { href: signin.chooser, target: '_top' }, 'Use a different account')]));\n    GP.show(main, el('div', { class: 'gp-signin' }, parts));\n  }\n\n  /**\n   * A Google sign-in pass (#pass=…, 2.8): out of the address bar first, then to the script. A good\n   * one comes back as a leader link. The signin answer shows it works, so this device keeps it\n   * at once (2.8.2) and never puts it in the address bar; when it can't be kept, it is kept like\n   * an emailed one (#k=…), as in 2.8.1.\n   */\n  function signIn(pass) {\n    GP.setHash('');\n    GP.call('signin', { pass: pass }).then(function (res) {\n      if (res && res.ok && res.k) {\n        if (!remember(res.k, false)) GP.setHash({ k: res.k });\n        return start(res.k, {});\n      }\n      showSigninRefused(res);\n    }, failed);\n  }\n\n  /** The \"Email me a leader link\" box. */\n  function requestParts(error) {\n    var email = el('input', { type: 'email', id: 'gp-req-email', autocomplete: 'email', maxlength: '254' });\n    var out = el('div');\n    var button = el('button', { type: 'submit' }, 'Email me a leader link');\n    var form = el(\n      'form',\n      {\n        onsubmit: function (e) {\n          e.preventDefault();\n          GP.busyCall(button, GP.LABELS.send, function () {\n            return GP.call('requestLeaderLink', { email: email.value }).then(\n              function (res) {\n                GP.show(out, GP.message(res && res.ok ? 'ok' : 'alert', res && res.ok ? res.message : GP.errorText(res)));\n              },\n              function () {\n                GP.show(out, GP.unreachable('leader'));\n              }\n            );\n          });\n        },\n      },\n      [el('label', { for: 'gp-req-email' }, 'Your email, as it is on the ward leader list'), email, el('p', {}, [button])]\n    );\n    return [\n      error ? GP.message('alert', error) : null,\n      signin.url ? el('p', {}, [el('a', { class: 'gp-btn gp-block', href: signin.url, target: '_top' }, 'Sign in with Google')]) : null,\n      el(\n        'p',\n        {},\n        signin.url\n          ? 'Or type your email and we will send you a personal leader link.'\n          : 'Leaders open this page with a personal link sent by email. Type your email and we will send you one.'\n      ),\n      form,\n      out,\n    ];\n  }\n\n  /** Shown above the page when the link stopped working while it was open. */\n  function relinkBox(error) {\n    return el('div', { class: 'gp-card gp-pad', id: 'gp-relink' }, requestParts(error).concat([\n      el('p', { class: 'gp-meta' }, 'Nothing below was saved. Copy anything you typed before you open the new link (it opens a fresh page).'),\n    ]));\n  }\n\n  // ---------- the frame: app bar, tabs, bottom sheet ----------\n\n  /** The ••• button; it hands itself to the menu, which shows a wait on it (2.9.2). */\n  function moreButton(more) {\n    var b = el('button', { type: 'button', class: 'gp-icbtn', 'aria-label': 'More actions', 'aria-haspopup': 'dialog', onclick: function () { more(b); } }, [GP.icon('more')]);\n    return b;\n  }\n\n  function appbar(title, back, more, who) {\n    return el('header', { class: 'gp-appbar' }, [\n      back ? el('button', { type: 'button', class: 'gp-icbtn', 'aria-label': 'Back', onclick: back }, [GP.icon('chevL')]) : null,\n      el('div', { class: 'gp-appbar-t' }, [\n        el('p', { class: 'gp-ward' }, GP.config().wardName),\n        el('h1', {}, title),\n        who ? el('p', { class: 'gp-who', id: 'gp-who' }, who) : null,\n      ]),\n      more ? moreButton(more) : null,\n    ]);\n  }\n\n  function go(tab) {\n    state.tab = tab;\n    state.postId = '';\n    state.day = '';\n    render();\n    window.scrollTo(0, 0);\n  }\n\n  /** Tabs along the bottom: Opportunities, Waiting, New, Short soon, Volunteers, Forms (each as access allows). */\n  function tabsBar() {\n    var a = me.access;\n    function tab(name, iconName, label, extra) {\n      return el('button', {\n        type: 'button',\n        'aria-current': state.tab === name || (name === 'opps' && state.tab === 'post') ? 'page' : null,\n        onclick: function () {\n          go(name);\n        },\n      }, [GP.icon(iconName), label, extra || null]);\n    }\n    pipHost = el('span', { class: 'gp-hidden' });\n    fillPip();\n    var tabs = [\n      tab('opps', 'list', 'Opportunities'),\n      canApproveAny() ? tab('waiting', 'clock', 'Waiting', pipHost) : null,\n      el('button', {\n        type: 'button',\n        class: 'gp-tab-new',\n        'aria-current': state.tab === 'form' ? 'page' : null,\n        onclick: function () {\n          openNew();\n        },\n      }, [el('span', { class: 'gp-plus' }, [GP.icon('plus')]), 'New']),\n      a.isCouncil ? tab('needs', 'alert', 'Short soon') : null,\n      tab('volunteers', 'users', 'Volunteers'),\n      // 2.7 (decision 29): every leader sends request forms from here, after talking with the member.\n      tab('forms', 'doc', 'Forms'),\n    ];\n    var shown = tabs.filter(Boolean).length;\n    return el('nav', { class: 'gp-tabs' + (shown > 5 ? ' gp-tabs-6' : ''), 'aria-label': 'Leader page' }, tabs);\n  }\n\n  function fillPip() {\n    if (!pipHost) return;\n    var n = state.waitingCount;\n    if (n) {\n      pipHost.className = 'gp-pip';\n      pipHost.setAttribute('aria-label', n + ' waiting');\n      pipHost.textContent = String(n);\n    } else {\n      pipHost.className = 'gp-hidden';\n      pipHost.textContent = '';\n    }\n  }\n\n  /** The banner on Opportunities when people need approval; it opens Waiting. */\n  function fillBanner() {\n    if (!bannerHost) return;\n    var n = state.waitingCount;\n    if (!n) return GP.clear(bannerHost);\n    GP.show(bannerHost, el('button', { type: 'button', class: 'gp-banner', onclick: function () { go('waiting'); } }, [\n      el('strong', {}, [GP.icon('clock'), ' ' + n + (n === 1 ? ' person needs approval' : ' people need approval')]),\n      el('span', {}, 'Their sign-ups don’t count until a leader approves them.'),\n      GP.icon('chevR'),\n    ]));\n  }\n\n  /** How many wait for this leader's approval (the waiting action), for the badge and banner. */\n  function loadWaitingCount() {\n    if (!canApproveAny()) return;\n    call('waiting').then(function (res) {\n      if (!res || !res.ok || !res.volunteers) return;\n      state.waitingCount = res.volunteers.length;\n      fillPip();\n      fillBanner();\n    }, function () {});\n  }\n\n  /**\n   * The bottom sheet: focus moves into it, Escape closes it, and closing it without choosing gives\n   * focus back to the button that opened it.\n   */\n  function openSheet(title, options, from) {\n    var opener = from || document.activeElement || null;\n    // Only a button shows the wait of an option that calls the portal (never the page itself).\n    var waitOn = opener && String(opener.tagName || '').toUpperCase() === 'BUTTON' ? opener : null;\n    var close = function (back) {\n      GP.clear(sheetHost);\n      if (back && opener && typeof opener.focus === 'function') opener.focus();\n    };\n    var buttons = options.map(function (o) {\n      return el('button', {\n        type: 'button',\n        class: 'gp-opt' + (o.red ? ' gp-red' : ''),\n        onclick: function () {\n          close(false);\n          // The sheet closes at once; the button that opened it shows the wait (2.9.2).\n          o.run(waitOn);\n        },\n      }, [GP.icon(o.icon), o.label]);\n    }).concat([el('button', { type: 'button', class: 'gp-opt', onclick: function () { close(true); } }, [GP.icon('x'), 'Close this menu'])]);\n    GP.show(sheetHost, [\n      el('div', { class: 'gp-scrim', onclick: function () { close(true); } }),\n      el('div', {\n        class: 'gp-sheet',\n        role: 'dialog',\n        'aria-modal': 'true',\n        'aria-label': title,\n        onkeydown: function (e) {\n          if (e.key === 'Escape') close(true);\n        },\n      }, [el('div', { class: 'gp-grab' }), el('h2', {}, title)].concat(buttons)),\n    ]);\n    if (typeof buttons[0].focus === 'function') buttons[0].focus();\n  }\n\n  /** The data-focus key of the control that has focus, so a re-render can give it focus back. */\n  function focusKey() {\n    var a = document.activeElement;\n    return a && typeof a.getAttribute === 'function' ? a.getAttribute('data-focus') : null;\n  }\n\n  function refocus(key) {\n    if (!key || typeof main.querySelector !== 'function') return;\n    var n = main.querySelector('[data-focus=\"' + key + '\"]');\n    if (n && typeof n.focus === 'function') n.focus();\n  }\n\n  /** Leaves the signed-in page: no link in memory, in the address bar or (with clear) on this device. */\n  function leavePage(clear) {\n    if (clear) {\n      GP.storeRemove(KEY);\n      GP.storeRemove(SRC);\n      dropDeviceList();\n    }\n    state.posts = null;\n    K = '';\n    me = null;\n    GP.setHash('');\n  }\n\n  /**\n   * Sign out on this device (2.8.2): ends this device's link (signOutDevice), forgets it, and shows\n   * the no-link screen. The device forgets it even when the portal can't be reached.\n   */\n  function signOutDevice(opener) {\n    if (GP.isBusy(opener)) return;\n    var k = K;\n    var other = storedToken();\n    // This device's link was made from an emailed one (b1): that emailed link still works, and this\n    // browser's history may hold it.\n    var fromEmail = !!GP.storeGet(SRC);\n    leavePage(true);\n    // Another tab may have kept a newer link here; it is forgotten too, so end it as well.\n    GP.busyCall(opener, GP.LABELS.work, function () {\n      if (other && other !== k) GP.call('signOutDevice', { k: other }).then(function () {}, function () {});\n      return GP.call('signOutDevice', { k: k }).then(\n        function (res) {\n          return !!(res && (res.ok || res.relink));\n        },\n        function () {\n          return false;\n        }\n      );\n    }).then(function (ok) {\n      askForLink(\n        ok\n          ? GP.message(\n              'ok',\n              'You are signed out on this device.' +\n                (fromEmail\n                  ? \" Your emailed link still works and this browser's history may hold it: if others use this device, use Sign out everywhere when you can, or clear this browser's history.\"\n                  : '')\n            )\n          : GP.message('alert', \"This device has forgotten your sign-in, but we couldn't reach the portal to end the link. If others use this device, use Sign out everywhere when you can.\")\n      );\n    });\n  }\n\n  /** The page-level ••• (who is signed in, Sign out on this device, Sign out everywhere). */\n  function accountMenu(from) {\n    // Signed out (or signing out) on this device: there is no menu to show.\n    if (!me) return;\n    openSheet('Signed in as ' + me.leader.name + (me.leader.organization ? ', ' + me.leader.organization : ''), [\n      {\n        icon: 'user',\n        label: 'Sign out on this device',\n        run: signOutDevice,\n      },\n      {\n        icon: 'lock',\n        label: 'Sign out everywhere',\n        run: function (opener) {\n          if (GP.isBusy(opener)) return;\n          if (!window.confirm('Sign out everywhere? You will be signed out on every device, and we will email you a new leader link.')) return;\n          GP.busyCall(opener, GP.LABELS.work, function () {\n            return call('signOutEverywhere').then(function (res) {\n              // Every link of this leader has ended, this device's too: forget it here as well. A\n              // different link another tab kept here is forgotten too, so end it as well.\n              if (res.ok) {\n                var other = storedToken();\n                var k = K;\n                leavePage(true);\n                if (other && other !== k) GP.call('signOutDevice', { k: other }).then(noop, noop);\n              }\n              GP.show(main, el('div', { class: 'gp-signin' }, [GP.message(res.ok ? 'ok' : 'alert', res.ok ? res.message : GP.errorText(res))]));\n            }, failed);\n          });\n        },\n      },\n    ], from);\n  }\n\n  var TITLES = { opps: 'Opportunities', waiting: 'Waiting for approval', needs: 'Needs help soon', volunteers: 'Volunteers', forms: 'Request forms' };\n\n  function render() {\n    screenSeq++;\n    var key = focusKey();\n    var head = GP.$('gp-head');\n    if (head) head.className = 'gp-head gp-signin gp-hidden';\n    GP.clear(sheetHost);\n    main.className = '';\n    var note = state.flash ? GP.message(state.flash.kind, state.flash.text) : null;\n    state.flash = null;\n    var parts = [state.relink ? relinkBox(state.relink) : null];\n    if (state.tab === 'form') {\n      // The full-screen form: no tabs; Save draft and Publish stay at the bottom.\n      parts.push(formScreen(note));\n      parts.push(sheetHost);\n      GP.show(main, parts);\n      refocus(key);\n      return;\n    }\n    var body = el('div', { class: 'gp-pad' });\n    // Who is signed in shows on the main tabs, so a shared, remembered device says whose page it is.\n    var bar = state.tab === 'post' ? null : appbar(TITLES[state.tab] || TITLES.opps, null, accountMenu, 'Signed in as ' + me.leader.name);\n    var postBar = el('div');\n    parts.push(bar || postBar, note ? el('div', { class: 'gp-pad', style: 'padding-bottom:0' }, [note]) : null, body, tabsBar(), sheetHost);\n    GP.show(main, parts);\n    // With a dead link only the form (already on the page) is shown; the other tabs need the link.\n    if (state.relink) return;\n    if (state.tab === 'waiting') renderWaiting(body);\n    else if (state.tab === 'needs') renderNeeds(body);\n    else if (state.tab === 'volunteers') renderVolunteers(body);\n    else if (state.tab === 'forms') renderForms(body);\n    else if (state.tab === 'post') renderPost(body, postBar);\n    else renderList(body);\n  }\n\n  /** Runs a leader action, then shows its answer above the current screen. */\n  /**\n   * Holds the other buttons of a group (the form's two save buttons, a person's Approve / Decline)\n   * while one of them waits; returns the function that gives each its own disabled state back.\n   */\n  function holdOthers(group, btn) {\n    var others = (group || []).filter(function (b) {\n      return b && b !== btn;\n    });\n    var was = others.map(function (b) {\n      return !!b.disabled;\n    });\n    others.forEach(function (b) {\n      b.disabled = true;\n    });\n    return function () {\n      others.forEach(function (b, i) {\n        b.disabled = was[i];\n      });\n    };\n  }\n\n  /** True while any button of the group waits (so a second, opposite decision is never sent). */\n  function groupBusy(group) {\n    return (group || []).some(function (b) {\n      return GP.isBusy(b);\n    });\n  }\n\n  function act(action, data, box, btn, group) {\n    if (GP.isBusy(btn) || groupBusy(group)) return;\n    var giveBack = holdOthers(group, btn);\n    GP.busyCall(btn, data && data.decision === 'approve' ? GP.LABELS.approve : GP.LABELS.work, function () {\n      return call(action, data).then(function (res) {\n        if (res.ok) {\n          // 2.10: the screen shows at once; the list is fetched again behind it.\n          markStale();\n          decidedHere(data);\n        }\n        flash(res.ok ? 'ok' : 'alert', res.ok ? res.message : GP.errorText(res));\n        render();\n        if (res.ok) loadWaitingCount();\n      }, function (e) {\n        failed(e, box);\n      });\n    }).then(giveBack, giveBack);\n  }\n\n  /**\n   * After Approve or Decline from a post (2.10): that person's waiting sign-ups lose their buttons at\n   * once, until the list fetched behind the screen shows what changed.\n   */\n  function decidedHere(data) {\n    if (!data || !data.signupId || !state.posts) return;\n    var email = '';\n    state.posts.forEach(function (p) {\n      p.signups.forEach(function (su) {\n        if (su.signupId === data.signupId) email = su.email || '';\n      });\n    });\n    state.posts.forEach(function (p) {\n      p.signups.forEach(function (su) {\n        if (su.signupId === data.signupId || (email && su.email === email)) su.canDecide = false;\n      });\n    });\n  }\n\n  /** Approve / Decline for one person: data names the sign-up (on a post) or the address (Waiting). */\n  function decideButtons(name, data, out) {\n    var send = function (decision) {\n      var d = { decision: decision };\n      if (data.signupId) d.signupId = data.signupId;\n      else d.email = data.email;\n      return d;\n    };\n    var pair = [];\n    var approve = el('button', { type: 'button', onclick: function () { act('decide', send('approve'), out, approve, pair); } }, 'Approve');\n    var decline = el('button', {\n      type: 'button',\n      class: 'gp-danger',\n      onclick: function () {\n        if (groupBusy(pair)) return;\n        if (!window.confirm('Decline ' + name + '? Their waiting sign-ups end, and they are asked to contact the ward. The bishopric can undo this.')) return;\n        act('decide', send('decline'), out, decline, pair);\n      },\n    }, 'Decline');\n    pair.push(approve, decline);\n    return pair;\n  }\n\n  // ---------- Waiting for approval ----------\n\n  function renderWaiting(body) {\n    GP.show(body, el('p', { class: 'gp-loading' }, 'Loading…'));\n    call('waiting').then(function (res) {\n      if (!res.ok) return GP.show(body, GP.message('alert', GP.errorText(res)));\n      state.waitingCount = res.volunteers.length;\n      fillPip();\n      var parts = [\n        el('p', { class: 'gp-meta' }, 'People who confirmed their email and wait for a leader. Check the ward directory, then approve or decline. Approval counts for the whole ward; you and the time are recorded.'),\n      ];\n      if (!res.volunteers.length) parts.push(el('p', { class: 'gp-muted' }, 'Nobody is waiting for you.'));\n      res.volunteers.forEach(function (v) {\n        var out = el('div');\n        var buttons = decideButtons(v.name, { email: v.email }, out);\n        parts.push(el('div', { class: 'gp-wcard' }, [\n          el('div', { class: 'gp-pcard-h' }, [el('h3', { style: 'margin:0' }, v.name), GP.chip('needs')]),\n          el('p', { class: 'gp-meta' }, (v.email ? v.email + ' · ' : '') + 'first signed up for ' + (v.firstPost || 'an opportunity') + (v.firstPostOrganization ? ' (' + v.firstPostOrganization + ')' : '')),\n          v.signups.length\n            ? el('ul', {}, v.signups.map(function (s) {\n                return el('li', {}, wdDate(s.date).concat([(s.start ? ', ' + GP.fmtTime(s.start) : '') + ' · ' + (s.childName ? s.childName + ': ' : '') + s.title + ' · ' + s.role]));\n              }))\n            : el('p', { class: 'gp-muted' }, 'No sign-ups waiting right now.'),\n          el('div', { class: 'gp-split' }, buttons),\n          out,\n        ]));\n      });\n      GP.show(body, parts);\n    }, function (e) { failed(e, body); });\n  }\n\n  // ---------- Needs help soon ----------\n\n  function renderNeeds(body) {\n    GP.show(body, el('p', { class: 'gp-loading' }, 'Loading…'));\n    call('needsHelp').then(function (res) {\n      if (!res.ok) return GP.show(body, GP.message('alert', GP.errorText(res)));\n      var parts = [el('p', { class: 'gp-meta' }, 'Open roles still short in the next 14 days, soonest first.')];\n      if (!res.rows.length) parts.push(el('p', { class: 'gp-muted' }, 'Nothing is short in the next 14 days.'));\n      var mine = {};\n      (state.posts || []).forEach(function (p) {\n        mine[p.postId] = true;\n      });\n      res.rows.forEach(function (r) {\n        var inner = [\n          el('div', { class: 'gp-pcard-h' }, [el('strong', {}, r.role), el('span', { class: 'gp-role-c' }, r.filled + ' of ' + r.needed + ' filled')]),\n          el('div', { class: 'gp-next' }, [GP.icon('cal'), el('span', {}, wdDate(r.date).concat([r.start ? ', ' + GP.fmtTimes(r.start, r.end) : '']))]),\n          el('div', { class: 'gp-meta' }, r.organization + ' · ' + r.title),\n        ];\n        // A post this leader can open goes to its day; any other to its public page.\n        parts.push(mine[r.postId]\n          ? el('button', { type: 'button', class: 'gp-pcard', onclick: function () { openPost(r.postId, r.date); } }, inner)\n          : el('a', { class: 'gp-card', href: r.publicUrl, target: '_blank', rel: 'noopener' }, inner));\n      });\n      GP.show(body, parts);\n    }, function (e) { failed(e, body); });\n  }\n\n  // ---------- Forms (2.7, decision 29) ----------\n\n  var FORMS_HINT = \"Send a form only after you've talked with the member. Their answers come to you and the people this kind notifies.\";\n  var SVG_NS = 'http://www.w3.org/2000/svg';\n\n  /** Every request form, each with Copy link and QR code; a form Set up hasn't made right says so. */\n  function renderForms(body) {\n    GP.show(body, el('p', { class: 'gp-loading' }, 'Loading…'));\n    call('listForms').then(function (res) {\n      if (!res || !res.ok) return GP.show(body, GP.message('alert', GP.errorText(res)));\n      var forms = res.forms || [];\n      var parts = [];\n      if (!forms.length) parts.push(el('p', { class: 'gp-muted' }, 'No request forms yet. The Executive Secretary makes them with Service Portal > Set up in the Service Sheet.'));\n      forms.forEach(function (f) {\n        parts.push(formRow(f));\n      });\n      parts.push(el('p', { class: 'gp-meta gp-forms-hint' }, FORMS_HINT));\n      GP.show(body, parts);\n    }, function (e) { failed(e, body); });\n  }\n\n  function formRow(f) {\n    var head = el('div', { class: 'gp-form-name' }, [\n      f.icon ? el('span', { class: 'gp-form-icon', 'aria-hidden': 'true' }, String(f.icon)) : GP.icon('doc'),\n      el('strong', {}, String(f.name || '')),\n    ]);\n    if (!f.ready || !f.url) {\n      return el('div', { class: 'gp-card gp-form-row' }, [head, el('p', { class: 'gp-muted gp-form-off' }, 'Form not ready: run Set up')]);\n    }\n    var copyLabel = el('span', {}, 'Copy link');\n    return el('div', { class: 'gp-card gp-form-row' }, [\n      head,\n      el('div', { class: 'gp-form-acts' }, [\n        el('button', { type: 'button', class: 'gp-light gp-sm', onclick: function () { GP.copyText(f.url, copyLabel); } }, [GP.icon('copy'), copyLabel]),\n        el('button', { type: 'button', class: 'gp-light gp-sm', onclick: function () { openQr(f); } }, [GP.icon('qr'), 'QR code']),\n      ]),\n    ]);\n  }\n\n  function svgEl(tag, attrs) {\n    var n = document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);\n    Object.keys(attrs).forEach(function (k) {\n      n.setAttribute(k, String(attrs[k]));\n    });\n    return n;\n  }\n\n  /** The code as one SVG (a white square and one path of dark modules), built node by node. */\n  function qrSvg(qr, label) {\n    var d = [];\n    for (var y = 0; y < qr.size; y++) {\n      for (var x = 0; x < qr.size; x++) if (qr.modules[y][x]) d.push('M' + x + ' ' + y + 'h1v1h-1z');\n    }\n    var svg = svgEl('svg', { class: 'gp-qr', viewBox: '0 0 ' + qr.size + ' ' + qr.size, role: 'img', 'aria-label': label, 'shape-rendering': 'crispEdges' });\n    svg.appendChild(svgEl('rect', { width: qr.size, height: qr.size, fill: '#ffffff' }));\n    svg.appendChild(svgEl('path', { d: d.join(''), fill: '#000000' }));\n    return svg;\n  }\n\n  /** 'Meals for New Moms & Dads' → 'meals-for-new-moms-dads-qr.png' */\n  function qrFileName(name) {\n    var slug = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);\n    return (slug || 'form') + '-qr.png';\n  }\n\n  /** A PNG of the code (about 1200 px, black on white) saved under the form's name. */\n  function downloadQr(f, qr, view, msg) {\n    var canvas = document.createElement('canvas');\n    var ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;\n    var url = '';\n    if (ctx && typeof canvas.toDataURL === 'function') {\n      var scale = Math.max(4, Math.floor(1200 / qr.size));\n      canvas.width = qr.size * scale;\n      canvas.height = qr.size * scale;\n      ctx.fillStyle = '#ffffff';\n      ctx.fillRect(0, 0, canvas.width, canvas.height);\n      ctx.fillStyle = '#000000';\n      for (var y = 0; y < qr.size; y++) {\n        for (var x = 0; x < qr.size; x++) if (qr.modules[y][x]) ctx.fillRect(x * scale, y * scale, scale, scale);\n      }\n      try {\n        url = canvas.toDataURL('image/png');\n      } catch (e) {\n        url = '';\n      }\n    }\n    if (!/^data:image\\/png/.test(url)) {\n      GP.show(msg, GP.message('alert', \"This browser can't make the picture. Take a screenshot of the code instead.\"));\n      return;\n    }\n    // The link is our own picture (a data: address), so it is set directly, not through GP.el.\n    var a = document.createElement('a');\n    a.setAttribute('href', url);\n    a.setAttribute('download', qrFileName(f.name));\n    a.className = 'gp-hidden';\n    view.appendChild(a);\n    a.click();\n    GP.show(msg, el('p', { class: 'gp-meta' }, 'Saved as ' + qrFileName(f.name) + '. If nothing was saved, take a screenshot of the code.'));\n  }\n\n  /** The large code: the form's name, the code, its link, then Download, Print and Close. */\n  function openQr(f) {\n    var opener = document.activeElement || null;\n    var qr = GPQR.encode(f.url, { ecc: 'M', border: 4 });\n    var msg = el('div');\n    var view = null;\n    var close = function () {\n      GP.clear(sheetHost);\n      main.className = '';\n      if (opener && typeof opener.focus === 'function') opener.focus();\n    };\n    var download = el('button', { type: 'button', onclick: function () { downloadQr(f, qr, view, msg); } }, [GP.icon('download'), 'Download']);\n    view = el('div', {\n      class: 'gp-qrview',\n      role: 'dialog',\n      'aria-modal': 'true',\n      'aria-label': 'QR code: ' + f.name,\n      onkeydown: function (e) {\n        if (e.key === 'Escape') close();\n      },\n    }, [\n      el('h2', {}, String(f.name || '')),\n      el('div', { class: 'gp-qrbox' }, [qrSvg(qr, 'QR code for ' + f.name)]),\n      el('p', { class: 'gp-qrlink' }, f.url),\n      el('div', { class: 'gp-qracts' }, [\n        download,\n        el('button', { type: 'button', class: 'gp-light', onclick: function () { window.print(); } }, [GP.icon('print'), 'Print']),\n        el('button', { type: 'button', class: 'gp-light', onclick: close }, [GP.icon('x'), 'Close']),\n      ]),\n      msg,\n      el('p', { class: 'gp-meta gp-qrnote' }, 'Download saves a picture (PNG) for the bulletin or a slide. Print prints just this code with its link.'),\n    ]);\n    // Print shows only the code while it is open (gp.css: .gp-print-qr).\n    main.className = 'gp-print-qr';\n    GP.show(sheetHost, [el('div', { class: 'gp-scrim', onclick: close }), view]);\n    if (typeof download.focus === 'function') download.focus();\n  }\n\n  // ---------- Volunteers ----------\n\n  var VFILTERS = [['all', 'All'], ['approved', 'Approved'], ['needs', 'Needs approval'], ['email', 'Email not confirmed'], ['no', 'Declined or revoked'], ['leader', 'Leaders']];\n\n  /** The 2.3.3 bishopric-only answer in the listVolunteers shape (until 2.4 is deployed). */\n  function fromOldVolunteers(res) {\n    return {\n      ok: true,\n      legacy: true,\n      canSeeEmails: true,\n      canAct: true,\n      volunteers: (res.volunteers || []).map(function (v) {\n        var kind = GP.signupKind(v);\n        return {\n          vid: v.email,\n          name: v.name,\n          status: v.status,\n          emailConfirmed: v.emailConfirmed,\n          firstSignup: v.firstPost ? { title: v.firstPost, date: '' } : null,\n          children: [],\n          email: v.email,\n          decidedBy: v.decidedBy,\n          decidedAt: v.decidedAt,\n          actions: kind === 'approved' ? ['revoke'] : kind === 'declined' || kind === 'revoked' ? ['undo'] : [],\n        };\n      }),\n    };\n  }\n\n  function renderVolunteers(body) {\n    GP.show(body, el('p', { class: 'gp-loading' }, 'Loading…'));\n    call('listVolunteers').then(function (res) {\n      // Sam's live script before 2.4 doesn't know listVolunteers: use the old bishopric list.\n      if (res && !res.ok && res.error === 'Not found.') {\n        return call('volunteers').then(function (old) {\n          if (!old.ok) return GP.show(body, GP.message('alert', GP.errorText(old)));\n          drawVolunteers(body, fromOldVolunteers(old));\n        }, function (e) { failed(e, body); });\n      }\n      if (!res.ok) return GP.show(body, GP.message('alert', GP.errorText(res)));\n      drawVolunteers(body, res);\n    }, function (e) { failed(e, body); });\n  }\n\n  function drawVolunteers(body, res) {\n    var vs = state.vol;\n    var list = el('div', { id: 'gp-vlist' });\n    var search = el('input', { type: 'search', id: 'gp-vq', placeholder: 'Search by name', autocomplete: 'off', value: vs.q });\n    search.addEventListener('input', function () {\n      vs.q = search.value;\n      drawRows();\n    });\n    var filterButtons = VFILTERS.map(function (f) {\n      return el('button', {\n        type: 'button',\n        class: 'gp-light gp-sm',\n        'aria-pressed': String(vs.f === f[0]),\n        onclick: function () {\n          vs.f = f[0];\n          filterButtons.forEach(function (b, i) {\n            b.setAttribute('aria-pressed', String(VFILTERS[i][0] === vs.f));\n          });\n          drawRows();\n        },\n      }, f[1]);\n    });\n    // 2.10.1: the rows on screen by vid ({head, panel, v, filled}), and whose past list is shown whole.\n    var rowRefs = {};\n    var allPast = {};\n\n    function matches(v) {\n      var q = vs.q.trim().toLowerCase();\n      var okQ = !q || String(v.name || '').toLowerCase().indexOf(q) >= 0 || (v.children || []).some(function (c) {\n        return String(c).toLowerCase().indexOf(q) >= 0;\n      });\n      var kind = GP.signupKind(v);\n      var okF = vs.f === 'all' || kind === vs.f || (vs.f === 'no' && (kind === 'declined' || kind === 'revoked'));\n      return okQ && okF;\n    }\n\n    function actionButtons(v, out) {\n      if (!res.canAct || !v.actions || !v.actions.length) return null;\n      var buttons = [];\n      var send = function (decision, btn) {\n        if (res.legacy) {\n          if (decision === 'approve' || decision === 'decline') act('decide', { email: v.email, decision: decision }, out, btn, buttons);\n          else act('bishopric', { email: v.email, decision: decision }, out, btn, buttons);\n        } else {\n          act('decideVolunteer', { vid: v.vid, decision: decision }, out, btn, buttons);\n        }\n      };\n      var kind = GP.signupKind(v);\n      v.actions.forEach(function (a) {\n        var b = null;\n        if (a === 'approve') b = el('button', { type: 'button', onclick: function () { send('approve', b); } }, 'Approve');\n        if (a === 'decline') {\n          b = el('button', { type: 'button', class: 'gp-danger', onclick: function () {\n            if (groupBusy(buttons)) return;\n            if (!window.confirm('Decline ' + v.name + '? Their waiting sign-ups end, and they are asked to contact the ward. The bishopric can undo this.')) return;\n            send('decline', b);\n          } }, 'Decline');\n        }\n        if (a === 'revoke') {\n          b = el('button', { type: 'button', class: 'gp-danger', onclick: function () {\n            if (groupBusy(buttons)) return;\n            if (!window.confirm('Revoke ' + v.name + '? They can no longer sign up. Their current sign-ups stay until you remove them.')) return;\n            send('revoke', b);\n          } }, 'Revoke');\n        }\n        if (a === 'undo') b = el('button', { type: 'button', class: 'gp-light', onclick: function () { send('undo', b); } }, 'Undo ' + (kind === 'revoked' ? 'revoke' : 'decline'));\n        if (b) buttons.push(b);\n      });\n      return buttons.length ? el('span', { class: 'gp-vacts' }, buttons) : null;\n    }\n\n    /** 'Primary activity — Sun, Dec 13, 10:00 AM · Helper · for Ana · waiting for approval' */\n    function signupLine(s) {\n      var time = s.start ? GP.fmtTime(s.start) : '';\n      var bits = [String(s.title || '') + ' — ' + GP.fmtDate(s.date) + (time ? ', ' + time : '')];\n      if (s.role) bits.push(String(s.role));\n      if (s.child) bits.push('for ' + s.child);\n      if (s.status === 'waiting_approval') bits.push('waiting for approval');\n      if (s.status === 'waiting_email') bits.push('email not confirmed');\n      return el('li', {}, bits.join(' · '));\n    }\n\n    /** The Past list: the 10 most recent, and Show all (no call) when there are more. */\n    function pastPart(v, box) {\n      var past = v.past;\n      var whole = !!allPast[v.vid];\n      var ul = el('ul', { class: 'gp-vsus', 'aria-label': 'Past sign-ups', tabindex: '-1' }, (whole ? past : past.slice(0, 10)).map(signupLine));\n      var parts = [el('p', { class: 'gp-vh' }, 'Past'), ul];\n      if (!whole && past.length > 10) {\n        parts.push(el('button', {\n          type: 'button',\n          class: 'gp-light gp-sm',\n          onclick: function () {\n            allPast[v.vid] = true;\n            var again = pastPart(v, box);\n            GP.show(box, again.parts);\n            if (typeof again.ul.focus === 'function') again.ul.focus();\n          },\n        }, 'Show all (' + past.length + ')'));\n      }\n      return { parts: parts, ul: ul };\n    }\n\n    /** What an opened row shows: upcoming, past, the details, then the actions. */\n    function panelParts(v) {\n      var out = el('div');\n      var kind = GP.signupKind(v);\n      var parts = [];\n      var hasLists = Array.isArray(v.upcoming) || Array.isArray(v.past);\n      var upcoming = Array.isArray(v.upcoming) ? v.upcoming : [];\n      var past = Array.isArray(v.past) ? v.past : [];\n      if (upcoming.length) {\n        parts.push(el('p', { class: 'gp-vh' }, 'Upcoming'), el('ul', { class: 'gp-vsus', 'aria-label': 'Upcoming sign-ups' }, upcoming.map(signupLine)));\n      }\n      if (past.length) {\n        var box = el('div');\n        GP.show(box, pastPart({ vid: v.vid, past: past }, box).parts);\n        parts.push(box);\n      }\n      if (hasLists && !upcoming.length && !past.length) parts.push(el('p', { class: 'gp-muted' }, 'No sign-ups you can see.'));\n      var details = [];\n      // An answer without the lists (a script before 2.10.1) still says how many are coming up.\n      if (!hasLists && typeof v.upcomingCount === 'number') details.push(v.upcomingCount ? v.upcomingCount + ' coming up' : 'Nothing coming up');\n      if (v.firstSignup && v.firstSignup.title) details.push('First sign-up: ' + v.firstSignup.title + (v.firstSignup.date ? ', ' + GP.fmtDate(v.firstSignup.date) : ''));\n      // Who decided only when the answer carries it (bishopric and approvers).\n      if (res.canSeeEmails && v.decidedBy) details.push((kind === 'approved' ? 'approved by ' : 'decided by ') + v.decidedBy + (v.decidedAt ? ', ' + v.decidedAt : ''));\n      if (v.children && v.children.length) details.push('Children: ' + v.children.join(', '));\n      if (details.length) parts.push(el('p', { class: 'gp-vmeta' }, details.join(' · ')));\n      // The whole address for those who see emails: on a phone the line shortens it to \"…\".\n      if (res.canSeeEmails && v.email) parts.push(el('p', { class: 'gp-vmeta gp-vaddr' }, 'Email: ' + v.email));\n      parts.push(actionButtons(v, out), out);\n      return parts;\n    }\n\n    /** Opens or closes a row in place. Its panel is built once, so a waiting action keeps its busy button. */\n    function setOpen(ref, open) {\n      ref.head.setAttribute('aria-expanded', String(open));\n      if (open && !ref.filled) {\n        GP.show(ref.panel, panelParts(ref.v));\n        ref.filled = true;\n      }\n      ref.panel.hidden = !open;\n    }\n\n    /** One row open at a time: opening another closes the first; tapping the open one closes it. */\n    function toggle(vid) {\n      var was = vs.open;\n      if (was && rowRefs[was]) setOpen(rowRefs[was], false);\n      vs.open = was === vid ? null : vid;\n      if (vs.open && rowRefs[vs.open]) setOpen(rowRefs[vs.open], true);\n    }\n\n    /** One line (name, mark, and the email for those who see emails) that opens. */\n    function row(v, i) {\n      var pid = 'gp-vp-' + i;\n      var head = el('button', {\n        type: 'button',\n        class: 'gp-vhead',\n        'aria-expanded': 'false',\n        'aria-controls': pid,\n        onclick: function () {\n          toggle(v.vid);\n        },\n      }, [\n        el('span', { class: 'gp-vname' }, v.name || '(no name)'),\n        GP.statusChip(v),\n        res.canSeeEmails && v.email ? el('span', { class: 'gp-vmail' }, String(v.email)) : null,\n        el('span', { class: 'gp-vchev', 'aria-hidden': 'true' }, [GP.icon('chevR')]),\n      ]);\n      var panel = el('div', { class: 'gp-vpanel', id: pid });\n      var ref = { head: head, panel: panel, v: v, filled: false };\n      rowRefs[v.vid] = ref;\n      setOpen(ref, vs.open === v.vid);\n      return el('div', { class: 'gp-vrow' }, [head, panel]);\n    }\n\n    function drawRows() {\n      var all = res.volunteers || [];\n      // In the answer's order (needing a decision first, then by name): filtered, never re-sorted.\n      var shown = all.filter(matches);\n      rowRefs = {};\n      // The open row is remembered only while it is shown.\n      if (vs.open && !shown.some(function (v) { return v.vid === vs.open; })) vs.open = null;\n      if (!all.length) return GP.show(list, el('p', { class: 'gp-muted' }, 'No volunteers yet.'));\n      if (!shown.length) return GP.show(list, el('p', { class: 'gp-muted' }, 'No one matches. Clear the search or pick All.'));\n      GP.show(list, [el('p', { class: 'gp-meta gp-vcount' }, shown.length + ' of ' + all.length + ' people')].concat(shown.map(row)));\n    }\n\n    var parts = [\n      el('p', { class: 'gp-meta' }, res.canSeeEmails\n        ? 'Everyone who has signed up. Tap a name to see their sign-ups, who decided, and the actions.'\n        : 'Everyone who has signed up, with their status. Tap a name to see their sign-ups. Emails and actions are for the bishopric and the leaders who approve.'),\n      el('label', { for: 'gp-vq', class: 'gp-sr' }, 'Search by name'),\n      search,\n      el('div', { class: 'gp-vrow2' }, [\n        el('div', { class: 'gp-vfilters', role: 'group', 'aria-label': 'Filter by status' }, filterButtons),\n      ]),\n      list,\n    ];\n    if (me.access.canManagePreapprove) parts.push(preapproveBox());\n    GP.show(body, parts);\n    drawRows();\n  }\n\n  /** The pre-approve list (2.4): paste addresses, Add, the total, Clear. Addresses are never shown. */\n  function preapproveBox() {\n    var box = el('section', { class: 'gp-preapprove', 'aria-labelledby': 'gp-pre-h' });\n    var total = el('p', { class: 'gp-meta' }, 'Loading…');\n    var out = el('div');\n    var paste = el('textarea', { id: 'gp-pre-paste', rows: '4', placeholder: 'Paste addresses (commas, spaces or new lines between them)', autocomplete: 'off' });\n    function showTotal(n) {\n      total.textContent = n + (n === 1 ? ' address is' : ' addresses are') + ' on the list.';\n    }\n    var add = el('button', {\n      type: 'button',\n      onclick: function () {\n        GP.busyCall(add, GP.LABELS.save, function () {\n          return call('preapproveAdd', { emails: paste.value }).then(function (res) {\n            if (!res.ok) return GP.show(out, GP.message('alert', GP.errorText(res)));\n            paste.value = '';\n            showTotal(res.total);\n            GP.show(out, GP.message('ok', 'Added ' + res.added + '. Already on the list: ' + res.already + '. Not an email address: ' + res.invalid + '.'));\n          }, function (e) {\n            failed(e, out);\n          });\n        });\n      },\n    }, 'Add');\n    var clearBtn = el('button', {\n      type: 'button',\n      class: 'gp-danger',\n      onclick: function () {\n        if (GP.isBusy(clearBtn)) return;\n        if (!window.confirm('Clear the whole pre-approve list? People already approved stay approved. To change the list, clear it and paste it again.')) return;\n        GP.busyCall(clearBtn, GP.LABELS.work, function () {\n          return call('preapproveClear').then(function (res) {\n            if (!res.ok) return GP.show(out, GP.message('alert', GP.errorText(res)));\n            showTotal(0);\n            GP.show(out, GP.message('ok', 'Cleared. ' + res.removed + (res.removed === 1 ? ' address' : ' addresses') + ' removed.'));\n          }, function (e) {\n            failed(e, out);\n          });\n        });\n      },\n    }, 'Clear the list');\n    GP.show(box, [\n      el('h2', { id: 'gp-pre-h' }, 'Pre-approve list'),\n      el('p', { class: 'gp-meta' }, 'Addresses on this list are approved the moment they sign up (they still confirm their email). Declined or revoked people are never approved this way. The list is kept as fingerprints, so addresses can’t be shown again.'),\n      total,\n      el('label', { for: 'gp-pre-paste' }, 'Add addresses'),\n      paste,\n      el('p', {}, [add, clearBtn]),\n      out,\n    ]);\n    call('preapproveCount').then(function (res) {\n      if (!res.ok) return GP.show(out, GP.message('alert', GP.errorText(res)));\n      if (!res.canManage) return GP.clear(box);\n      showTotal(res.total);\n    }, function (e) { failed(e, out); });\n    return box;\n  }\n\n  // ---------- Opportunities ----------\n\n  /** {have, need, waiting, dates[], next} for a post from its slots. */\n  function sums(p) {\n    var have = 0;\n    var need = 0;\n    var waiting = 0;\n    var dates = [];\n    p.slots.forEach(function (s) {\n      need += s.needed;\n      have += Math.min(s.filled, s.needed);\n      waiting += s.waiting || 0;\n      if (dates.indexOf(s.date) < 0) dates.push(s.date);\n    });\n    var today = GP.today();\n    var next = dates.filter(function (d) {\n      return d >= today;\n    })[0] || dates[0] || '';\n    return { have: have, need: need, waiting: waiting, dates: dates, next: next };\n  }\n\n  /**\n   * Opportunities. 2.10: the current list the page already has shows at once; when it may be old\n   * (an action since, or over 30 seconds) it is fetched again behind the screen, which changes\n   * only if the list did.\n   */\n  function renderList(body) {\n    if (!state.past && state.posts) {\n      var shown = state.posts;\n      var updating = postsOld();\n      drawList(body, shown, updating);\n      if (updating) {\n        var seq = screenSeq;\n        refreshPosts().then(function () {\n          if (seq === screenSeq) drawList(body, state.posts || shown, false);\n        });\n      }\n      return;\n    }\n    GP.show(body, el('p', { class: 'gp-loading' }, 'Loading…'));\n    call('listPosts', { past: state.past }).then(function (res) {\n      if (!res.ok) return GP.show(body, GP.message('alert', GP.errorText(res)));\n      if (!state.past) gotPosts(res.posts);\n      drawList(body, res.posts, false);\n    }, function (e) { failed(e, body); });\n  }\n\n  function drawList(body, posts, updating) {\n    bannerHost = el('div');\n    fillBanner();\n    var parts = [bannerHost, updating ? el('p', { class: 'gp-updating', role: 'status' }, 'Updating…') : null, el('h2', { class: 'gp-seclabel' }, state.past ? 'Past' : 'Coming up')];\n    if (!posts.length) {\n      parts.push(el('p', { class: 'gp-muted' }, state.past ? 'No past opportunities.' : 'No opportunities yet. Use New to make one.'));\n    }\n    posts.forEach(function (p) {\n      parts.push(postCard(p));\n    });\n    parts.push(\n      el('p', {}, [\n        el('button', { type: 'button', class: 'gp-light', onclick: function () { state.past = !state.past; render(); } }, state.past ? 'Show current opportunities' : 'Show past opportunities'),\n      ])\n    );\n    GP.show(body, parts);\n  }\n\n  function postCard(p) {\n    var t = sums(p);\n    var first = p.slots.filter(function (s) {\n      return s.date === t.next;\n    })[0];\n    var pct = t.need ? Math.round((t.have / t.need) * 100) : 0;\n    return el('button', { type: 'button', class: 'gp-pcard', onclick: function () { openPost(p.postId, ''); } }, [\n      el('div', { class: 'gp-pcard-h' }, [el('strong', {}, p.title), el('span', { class: 'gp-st' + (p.status === 'Open' ? ' gp-st-open' : '') }, p.status)]),\n      t.next\n        ? el('div', { class: 'gp-next' }, [GP.icon('cal'), el('span', {}, [t.dates.length > 1 ? 'Next ' : ''].concat(wdDate(t.next)).concat([\n            first && first.start ? ', ' + GP.fmtTime(first.start) : '',\n            t.dates.length > 1 ? el('span', { class: 'gp-muted' }, ' · ' + t.dates.length + ' dates') : null,\n          ]))])\n        : null,\n      // 2.6: a draft may have no dates yet (a meal post waits for the baby).\n      !p.slots.length\n        ? el('div', { class: 'gp-next' }, [GP.icon('cal'), el('span', { class: 'gp-muted' }, 'No dates yet')])\n        : el('div', { class: 'gp-fill' }, [\n            el('span', { class: 'gp-bar' }, [el('span', { style: 'width:' + pct + '%' })]),\n            el('span', { class: 'gp-count' }, t.have + ' of ' + t.need + (t.waiting ? ' · ' + t.waiting + ' waiting' : '')),\n          ]),\n      p.fromRequest ? el('p', { style: 'margin:0.45rem 0 0' }, [el('span', { class: 'gp-tag' }, 'From a request')]) : null,\n    ]);\n  }\n\n  function openPost(postId, day) {\n    state.tab = 'post';\n    state.postId = postId;\n    state.day = day || '';\n    render();\n    window.scrollTo(0, 0);\n  }\n\n  // ---------- one post ----------\n\n  function findPost(posts, postId) {\n    return (posts || []).filter(function (x) {\n      return x.postId === postId;\n    })[0];\n  }\n\n  /**\n   * One post. 2.10: a post already in the current list shows at once (no call first); when the list\n   * may be old it is fetched again behind the screen, and the post is drawn again only if it changed.\n   */\n  function renderPost(body, barHost) {\n    var have = !state.past ? findPost(state.posts, state.postId) : null;\n    if (have) {\n      showPost(body, barHost, have);\n      if (postsOld()) {\n        var seq = screenSeq;\n        var postId = state.postId;\n        refreshPosts().then(function (ok) {\n          if (!ok || seq !== screenSeq) return;\n          var now = findPost(state.posts, postId);\n          if (!now) {\n            state.tab = 'opps';\n            flash('alert', 'That opportunity is no longer on your list.');\n            return render();\n          }\n          if (JSON.stringify(now) !== JSON.stringify(have)) showPost(body, barHost, now);\n        });\n      }\n      return;\n    }\n    GP.show(body, el('p', { class: 'gp-loading' }, 'Loading…'));\n    call('listPosts', { past: state.past }).then(function (res) {\n      if (!res.ok) return GP.show(body, GP.message('alert', GP.errorText(res)));\n      if (!state.past) gotPosts(res.posts);\n      var p = findPost(res.posts, state.postId);\n      if (!p && state.past) {\n        // Short soon may open a current post while Past is showing.\n        state.past = false;\n        return renderPost(body, barHost);\n      }\n      if (!p) {\n        state.tab = 'opps';\n        flash('alert', 'That opportunity is no longer on your list.');\n        return render();\n      }\n      showPost(body, barHost, p);\n    }, function (e) { failed(e, body); });\n  }\n\n  function showPost(body, barHost, p) {\n    var live = p.status !== 'Past' && p.status !== 'Cancelled';\n    GP.show(barHost, appbar(p.title, function () { go('opps'); }, p.canEdit ? function (from) { postMenu(p, live, from); } : null));\n    drawPost(body, p);\n  }\n\n  /** The ••• on a post: Edit, Copy the link, Copy this post, Close, Cancel this opportunity. */\n  function postMenu(p, live, from) {\n    var opts = [];\n    if (live) opts.push({ icon: 'edit', label: 'Edit', run: function (opener) { openForEdit(p.postId, false, false, opener); } });\n    if (p.status === 'Open' && p.publicUrl) opts.push({ icon: 'copy', label: 'Copy the link', run: function () { GP.copyText(p.publicUrl, null); flash('ok', 'Link copied. Paste it into a ward email (addresses in Bcc).'); renderFlashOnly(); } });\n    opts.push({ icon: 'repeat', label: 'Copy this post', run: function (opener) { openForEdit(p.postId, true, false, opener); } });\n    if (live && (p.status === 'Open' || p.status === 'Draft')) {\n      opts.push({\n        icon: 'lock',\n        label: 'Close (still happening, no new sign-ups)',\n        run: function (opener) {\n          if (GP.isBusy(opener)) return;\n          var q = 'Close \"' + p.title + '\"? No one new can sign up. People already signed up keep their place and still get their reminder. (If it is not happening at all, use Cancel this opportunity.)';\n          if (!window.confirm(q)) return;\n          GP.busyCall(opener, GP.LABELS.work, function () {\n            return call('savePost', { mode: 'close', post: { postId: p.postId } }).then(function (res) {\n              if (res.ok) {\n                markStale();\n                p.status = 'Closed';\n              }\n              flash(res.ok ? 'ok' : 'alert', res.ok ? 'Closed.' : GP.errorText(res));\n              render();\n            }, function (e) { failed(e); });\n          });\n        },\n      });\n    }\n    if (live) opts.push({ icon: 'x', label: 'Cancel this opportunity', red: true, run: function () { cancelPanel(p, '', state.cancelBox); } });\n    openSheet(p.title, opts, from);\n  }\n\n  function renderFlashOnly() {\n    if (state.flashBox && state.flash) {\n      GP.show(state.flashBox, GP.message(state.flash.kind, state.flash.text));\n      state.flash = null;\n    }\n  }\n\n  /** The inline \"are you sure\" panel for cancelling a post (date blank) or one date. */\n  function cancelPanel(p, date, box) {\n    if (!box) return;\n    var note = el('textarea', { id: nextId('gp-cancel-note-'), maxlength: '300', placeholder: 'Optional note for the email (up to 300 characters)' });\n    var msg = el('div');\n    var question = date\n      ? 'Cancel ' + GP.fmtDate(date) + '? Everyone signed up for that date gets an email, and no reminders go out for it.'\n      : 'Cancel this opportunity? Everyone signed up gets an email, and no reminders go out.';\n    var yes = el('button', {\n      type: 'button',\n      class: 'gp-danger',\n      onclick: function () {\n        GP.busyCall(yes, 'Cancelling…', function () {\n          return call(date ? 'cancelDate' : 'cancelPost', { postId: p.postId, date: date || '', note: note.value }).then(function (res) {\n            if (!res.ok) return GP.show(msg, GP.message('alert', GP.errorText(res)));\n            markStale();\n            if (!date && state.posts) {\n              // 2.10: a cancelled post leaves the current list at once.\n              state.posts = state.posts.filter(function (x) {\n                return x.postId !== p.postId;\n              });\n            }\n            flash('ok', res.message);\n            if (!date) state.tab = 'opps';\n            render();\n          }, function (e) {\n            failed(e, msg);\n          });\n        });\n      },\n    }, date ? 'Yes, cancel this date' : 'Yes, cancel it');\n    var no = el('button', { type: 'button', class: 'gp-light', onclick: function () { GP.clear(box); } }, 'Keep it');\n    GP.show(box, el('div', { class: 'gp-alert' }, [\n      el('p', { style: 'margin-top:0' }, question),\n      el('label', { for: note.id }, 'Note (optional)'),\n      note,\n      el('p', {}, [yes, no]),\n      msg,\n    ]));\n  }\n\n  function drawPost(body, p) {\n    var live = p.status !== 'Past' && p.status !== 'Cancelled';\n    var bySlot = {};\n    p.signups.forEach(function (s) {\n      (bySlot[s.slotId] = bySlot[s.slotId] || []).push(s);\n    });\n    var dates = [];\n    p.slots.forEach(function (s) {\n      if (dates.indexOf(s.date) < 0) dates.push(s.date);\n    });\n    var multiDate = dates.length > 1;\n    if (state.day && dates.indexOf(state.day) < 0) state.day = '';\n    var bookedDates = {};\n    p.signups.forEach(function (su) {\n      p.slots.forEach(function (x) {\n        if (x.slotId === su.slotId) bookedDates[x.date] = true;\n      });\n    });\n    // The last role of each date: its last line carries that date's \"Cancel this date\".\n    var lastSlotOfDate = {};\n    p.slots.forEach(function (s) {\n      lastSlotOfDate[s.date] = s.slotId;\n    });\n    var out = el('div');\n    state.cancelBox = el('div');\n    state.flashBox = el('div');\n    var items = [\n      state.flashBox,\n      // 2.6: the category picture and the meal details (allergies first) under the title.\n      GP.picture(p.picture, 'gp-pic-top'),\n      el('div', { class: 'gp-sum' }, [\n        el('span', { class: 'gp-tag' }, p.status),\n        p.organization ? el('span', { class: 'gp-tag' }, p.organization) : null,\n        p.audiences.length ? el('span', { class: 'gp-tag' }, GP.audienceLine(p)) : null,\n        p.fromRequest ? el('span', { class: 'gp-tag' }, 'From a request') : null,\n      ]),\n      GP.mealBlock(p.meal),\n    ];\n    if (p.status === 'Open' && p.publicUrl) {\n      var copyBtn = el('button', { type: 'button', class: 'gp-sm', onclick: function () { GP.copyText(p.publicUrl, copyBtn); } }, 'Copy');\n      items.push(el('div', { class: 'gp-linkrow' }, [GP.icon('link'), el('a', { href: p.publicUrl, target: '_blank', rel: 'noopener' }, p.publicUrl), copyBtn]));\n    }\n    // 2.6: Show on Service Opportunities page (editors) and the progress checklist.\n    var progress = Array.isArray(p.progress) && p.progress.length ? progressBlock(p) : null;\n    if (p.canEdit && typeof p.showOnServe === 'boolean') items.push(showSwitch(p, progress));\n    if (progress) items.push(progress.node);\n    if (p.status === 'Closed' || p.status === 'Draft') {\n      items.push(el('p', { class: 'gp-meta' }, 'No one new can sign up. People already signed up keep their place and still get their reminder.'));\n    }\n    items.push(state.cancelBox);\n    if (!p.slots.length) {\n      items.push(el('div', { class: 'gp-nodates' }, [\n        el('p', { style: 'margin:0' }, 'No dates yet. Add dates before publishing.'),\n        p.canEdit && live ? addDatesButton(p) : null,\n      ]));\n    }\n    if (multiDate) {\n      // The day strip: one date at a time (or all of them).\n      var strip = [el('button', { type: 'button', class: 'gp-all', 'data-focus': 'strip-all', 'aria-pressed': String(!state.day), onclick: function () { state.day = ''; drawPost(body, p); refocus('strip-all'); } }, 'All ' + dates.length)];\n      dates.forEach(function (d) {\n        var full = p.slots.filter(function (s) {\n          return s.date === d;\n        }).every(function (s) {\n          return s.filled >= s.needed;\n        });\n        var t = GP.tile(d) || { dow: '', day: d, mon: '' };\n        strip.push(el('button', {\n          type: 'button',\n          'aria-pressed': String(state.day === d),\n          'aria-label': GP.fmtLong(d) + (full ? ', filled' : ', still short'),\n          'data-focus': 'strip-' + d,\n          onclick: function () {\n            state.day = d;\n            drawPost(body, p);\n            refocus('strip-' + d);\n          },\n        }, [\n          el('span', { class: 'gp-sw-w' }, t.dow),\n          el('span', { class: 'gp-sw-d' }, t.day),\n          el('span', { class: 'gp-sw-m' }, t.mon),\n          el('span', { class: 'gp-sw-f' + (full ? ' gp-sw-ok' : '') }),\n        ]));\n      });\n      items.push(el('div', { class: 'gp-strip', role: 'group', 'aria-label': 'Show one date' }, strip));\n    }\n    dates.filter(function (d) {\n      return !state.day || d === state.day;\n    }).forEach(function (d) {\n      items.push(el('div', { class: 'gp-dayhead' }, [el('h2', {}, GP.fmtLong(d))]));\n      var dateBox = null;\n      p.slots.filter(function (s) {\n        return s.date === d;\n      }).forEach(function (s) {\n        // One \"Cancel this date\" per date with people signed up, when the post has other dates;\n        // it goes at the end of the date's last line, after that line's own buttons.\n        var cancelDate = null;\n        if (p.canEdit && live && multiDate && bookedDates[s.date] && lastSlotOfDate[s.date] === s.slotId) {\n          dateBox = el('div');\n          var box = dateBox;\n          cancelDate = el('button', { type: 'button', class: 'gp-danger', onclick: function () { cancelPanel(p, s.date, box); } }, 'Cancel this date');\n        }\n        var list = bySlot[s.slotId] || [];\n        var people = list.map(function (su, i) {\n          return personRow(p, s, su, out, i === list.length - 1 ? cancelDate : null);\n        });\n        if (!people.length) {\n          people = [el('div', { class: 'gp-person' }, [el('span', { class: 'gp-muted' }, 'No one yet.'), cancelDate ? el('span', { class: 'gp-actions' }, [cancelDate]) : null])];\n        }\n        var full = s.filled >= s.needed;\n        items.push(el('div', { class: 'gp-role' }, [\n          el('div', { class: 'gp-role-h' }, [\n            el('strong', {}, [s.role, s.start ? el('span', { class: 'gp-meta' }, ' ' + GP.fmtTimes(s.start, s.end)) : null]),\n            el('span', { class: 'gp-role-c' + (full ? ' gp-role-ok' : '') }, [full ? GP.icon('check') : null, ' ' + s.filled + ' of ' + s.needed + (s.waiting ? ' · ' + s.waiting + ' waiting' : '')]),\n          ]),\n        ].concat(people)));\n      });\n      if (dateBox) items.push(dateBox);\n    });\n    items.push(out);\n    GP.show(body, items);\n  }\n\n  // ---------- 2.6: Show on Service Opportunities and the progress checklist ----------\n\n  /** '2026-11-27 14:05' → 'Fri, Nov 27, 2:05 PM' (always with the weekday); anything else as given. */\n  function whenAt(at) {\n    var m = /^(\\d{4}-\\d{2}-\\d{2})(?:[ T](\\d{2}:\\d{2}))?/.exec(String(at || ''));\n    if (!m || !GP.isDate(m[1])) return String(at || '');\n    return GP.fmtDate(m[1]) + (m[2] ? ', ' + GP.fmtTime(m[2]) : '');\n  }\n\n  function doneBy(it) {\n    if (!it.done) return '';\n    var when = whenAt(it.at);\n    if (it.by) return 'by ' + it.by + (when ? ', ' + when : '');\n    return when;\n  }\n\n  /** What Show on Serve means, in Sam's words (2.10, spec 5.2): two short lines, Off then On. */\n  var SHOW_OFF = \"Turned OFF: Members can't see it yet unless we send them the link directly (this lets us hold off sign-ups until the parents have approved, the baby has arrived, and the ministering circle has had the chance to sign up).\";\n  var SHOW_ON = 'Turned ON: The rest of the members see it in the Service Portal (but we still want to send out the link via Discord and email).';\n\n  function showMeaning(style) {\n    return el('div', { class: 'gp-hint gp-showmean', style: style }, [el('p', { style: 'margin:0' }, SHOW_OFF), el('p', { style: 'margin:0.2rem 0 0' }, SHOW_ON)]);\n  }\n\n  /**\n   * The switch: off keeps the post off the Service Opportunities page, Other ways to serve and\n   * Needs help soon (its own link still works). A refused or failed answer puts it back.\n   */\n  function showSwitch(p, progress) {\n    var msg = el('div');\n    var labId = nextId('gp-showlab-');\n    var sw = el('button', {\n      type: 'button',\n      class: 'gp-sw',\n      role: 'switch',\n      'aria-checked': String(!!p.showOnServe),\n      'aria-labelledby': labId,\n      'data-focus': 'show-sw',\n      onclick: function () {\n        if (sw.disabled || GP.isBusy(sw)) return;\n        var was = !!p.showOnServe;\n        var want = !was;\n        sw.setAttribute('aria-checked', String(want));\n        GP.clear(msg);\n        var back = function () {\n          sw.setAttribute('aria-checked', String(was));\n        };\n        GP.busyCall(sw, GP.LABELS.save, function () {\n          return call('setShowOnServe', { postId: p.postId, show: want }).then(function (res) {\n            if (!res || !res.ok) {\n              back();\n              return GP.show(msg, GP.message('alert', GP.errorText(res)));\n            }\n            p.showOnServe = typeof res.showOnServe === 'boolean' ? res.showOnServe : want;\n            sw.setAttribute('aria-checked', String(p.showOnServe));\n            if (Array.isArray(res.progress)) {\n              p.progress = res.progress;\n              if (progress) progress.redraw();\n            }\n          }, function (e) {\n            back();\n            failed(e, msg);\n          });\n        });\n      },\n    });\n    return el('div', {}, [\n      el('div', { class: 'gp-showrow' }, [el('span', { id: labId }, 'Show on Service Opportunities page'), sw]),\n      showMeaning('margin:-0.4rem 0 0.6rem'),\n      msg,\n    ]);\n  }\n\n  /**\n   * The checklist, in the server's order. Editors tick items (each records who and when); Shown on\n   * portal follows the switch. Others see it read-only. Open on meal posts, behind Progress otherwise.\n   */\n  function progressBlock(p) {\n    var rowsHost = el('div');\n    var msg = el('div');\n    function tickItem(it, box) {\n      if (GP.isBusy(box)) return;\n      var want = !!box.checked;\n      GP.clear(msg);\n      var back = function () {\n        box.checked = !want;\n      };\n      GP.busyCall(box, GP.LABELS.save, function () {\n        return call('setProgress', { postId: p.postId, key: it.key, done: want }).then(function (res) {\n          if (!res || !res.ok) {\n            back();\n            return GP.show(msg, GP.message('alert', GP.errorText(res)));\n          }\n          if (Array.isArray(res.progress)) p.progress = res.progress;\n          draw();\n          refocus('prog-' + it.key);\n        }, function (e) {\n          back();\n          failed(e, msg);\n        });\n      });\n    }\n    function row(it) {\n      var by = doneBy(it);\n      var auto = it.key === 'shown_on_portal';\n      var text = el('span', {}, [\n        el('span', {}, String(it.label || it.key)),\n        auto && p.canEdit ? el('span', { class: 'gp-prow-by' }, 'Ticks itself when Show on Service Opportunities page is on') : null,\n        by ? el('span', { class: 'gp-prow-by' }, by) : null,\n      ]);\n      if (!p.canEdit) {\n        return el('div', { class: 'gp-prow' }, [\n          it.done ? GP.icon('check') : el('span', { class: 'gp-prow-box', 'aria-hidden': 'true' }),\n          text,\n          el('span', { class: 'gp-sr' }, it.done ? ' (done)' : ' (not done)'),\n        ]);\n      }\n      var box = el('input', { type: 'checkbox', checked: !!it.done, disabled: auto ? 'disabled' : null, 'data-focus': 'prog-' + it.key });\n      box.disabled = auto;\n      if (!auto) {\n        box.addEventListener('change', function () {\n          tickItem(it, box);\n        });\n      }\n      return el('label', { class: 'gp-prow' }, [box, text]);\n    }\n    function draw() {\n      GP.show(rowsHost, p.progress.map(row));\n    }\n    draw();\n    var node = el('details', { class: 'gp-progress', open: p.isMeal ? true : null }, [el('summary', {}, 'Progress'), rowsHost, msg]);\n    return { node: node, redraw: draw };\n  }\n\n  /**\n   * One line per person: name, status mark, what they bring, email (to editors only), then the\n   * buttons together in this order: Approve, Decline, Remove, and on the date's last line Cancel\n   * this date. Below 560px the buttons wrap under the name.\n   */\n  function personRow(p, s, su, out, cancelDate) {\n    var bits = [el('span', {}, su.label || su.name), personChip(su)];\n    var buttons = [];\n    if (su.overLimit) bits.push(el('span', { class: 'gp-tag' }, 'Over the number'));\n    if (su.bringing) bits.push(el('span', { class: 'gp-bring' }, 'Bringing: ' + su.bringing));\n    if (su.email) bits.push(el('span', { class: 'gp-bring' }, su.email));\n    // Approve / Decline right here when this leader may decide for this person (decision 22); the\n    // Waiting for approval tab does the same.\n    if (su.canDecide) buttons = buttons.concat(decideButtons(su.name, { signupId: su.signupId }, out));\n    if (p.canEdit && p.status !== 'Past' && p.status !== 'Cancelled') {\n      var remove = el('button', {\n        type: 'button',\n        class: 'gp-danger',\n        onclick: function () {\n          if (GP.isBusy(remove)) return;\n          if (!window.confirm('Remove ' + su.name + ' from ' + s.role + ' on ' + GP.fmtDate(s.date) + '? We will email them.')) return;\n          GP.busyCall(remove, GP.LABELS.work, function () {\n            return call('removeSignup', { signupId: su.signupId }).then(function (res) {\n              if (res.ok) {\n                // 2.10: off the screen at once; the list is fetched again behind it.\n                markStale();\n                p.signups = p.signups.filter(function (x) {\n                  return x.signupId !== su.signupId;\n                });\n              }\n              flash(res.ok ? 'ok' : 'alert', res.ok ? res.message : GP.errorText(res));\n              render();\n            }, function (e) { failed(e, out); });\n          });\n        },\n      }, 'Remove');\n      buttons.push(remove);\n    }\n    if (cancelDate) buttons.push(cancelDate);\n    if (buttons.length) bits.push(el('span', { class: 'gp-actions' }, buttons));\n    return el('div', { class: 'gp-person' }, bits);\n  }\n\n  // ---------- the form model ----------\n\n  var rkNext = 0;\n  function rk() {\n    rkNext += 1;\n    return 'r' + rkNext;\n  }\n\n  function blankRole() {\n    return { rk: rk(), slotId: '', start: '', end: '', role: '', needed: 1, roleNote: '', bringingPrompt: '', filled: 0 };\n  }\n\n  function copyRole(r, keepId) {\n    return { rk: r.rk || rk(), slotId: keepId ? r.slotId || '' : '', start: r.start || '', end: r.end || '', role: r.role || '', needed: r.needed, roleNote: r.roleNote || '', bringingPrompt: r.bringingPrompt || '', filled: keepId ? r.filled || 0 : 0 };\n  }\n\n  function sameRoles(a, b) {\n    if (a.length !== b.length) return false;\n    for (var i = 0; i < a.length; i++) {\n      var x = a[i];\n      var y = b[i];\n      if (x.role !== y.role || String(x.needed) !== String(y.needed) || x.start !== y.start || x.end !== y.end || x.roleNote !== y.roleNote || x.bringingPrompt !== y.bringingPrompt) return false;\n    }\n    return true;\n  }\n\n  /**\n   * Organizations this form may use: with no category the leader's own; in a category, the ones\n   * its rule gives this leader (whoami catOrgs). An edit that keeps the category keeps the post's\n   * organization too.\n   */\n  function orgsFor(f) {\n    var list = f.category ? (me.access.catOrgs && me.access.catOrgs[f.category]) || [] : me.access.baseCreateOrgs;\n    if (f.postId && f.category === f.origCategory && f.origOrganization) list = list.concat([f.origOrganization]);\n    return uniq(list);\n  }\n\n  function categoryById(id) {\n    for (var i = 0; i < me.categories.length; i++) if (me.categories[i].id === id) return me.categories[i];\n    return null;\n  }\n\n  function newForm() {\n    // A coordinator with no organization of their own starts in their first category.\n    var cat = me.access.baseCreateOrgs.length ? '' : me.categories[0] ? me.categories[0].id : '';\n    var f = {\n      postId: '',\n      status: '',\n      organization: '',\n      category: cat,\n      title: '',\n      audiences: [],\n      publicNote: '',\n      privateDetails: '',\n      cutoffHours: '',\n      // 2.10 (spec 5.3): a new opportunity's When starts on Pick days.\n      how: 'days',\n      one: '',\n      picked: [],\n      days: [],\n      from: '',\n      until: '',\n      off: [],\n      roles: [blankRole()],\n      ids: {},\n      own: {},\n      month: GP.today().slice(0, 7),\n      // 2.6: meal details, family emails, Show on Service Opportunities page.\n      meal: mealOf(null),\n      isMeal: false,\n      mealLoaded: false,\n      familyEmails: '',\n      hasFamily: true,\n      showOnServe: !MEAL_CATS[cat],\n      hasShow: true,\n      showTouched: false,\n    };\n    f.organization = orgsFor(f)[0] || '';\n    var c = categoryById(cat);\n    if (c && c.audiences) f.audiences = c.audiences.slice();\n    return f;\n  }\n\n  /**\n   * Server post → form model. Roles shared by every date go in roles (each date's slot ids kept\n   * in ids[date][rk]); a date whose roles differ keeps its own copy (own[date], with its slot ids).\n   * An existing post opens in Once (one date) or Pick days, never guessed back into Every week.\n   */\n  function toForm(post) {\n    var dates = [];\n    var byDate = {};\n    post.slots.forEach(function (s) {\n      if (!byDate[s.date]) {\n        byDate[s.date] = [];\n        dates.push(s.date);\n      }\n      byDate[s.date].push({ slotId: s.slotId, start: s.start || '', end: s.end || '', role: s.role, needed: s.needed, roleNote: s.roleNote || '', bringingPrompt: s.bringingPrompt || '', filled: s.filled || 0 });\n    });\n    var shared = dates.length ? byDate[dates[0]].map(function (r) { return copyRole(r, false); }) : [blankRole()];\n    shared.forEach(function (r) {\n      r.rk = rk();\n    });\n    var ids = {};\n    var own = {};\n    dates.forEach(function (d) {\n      if (sameRoles(byDate[d], shared)) {\n        ids[d] = {};\n        byDate[d].forEach(function (r, i) {\n          ids[d][shared[i].rk] = r.slotId;\n        });\n      } else {\n        own[d] = byDate[d].map(function (r) { return copyRole(r, true); });\n      }\n    });\n    return {\n      postId: post.postId,\n      status: post.status,\n      fromRequest: !!post.fromRequest,\n      origCategory: post.category || '',\n      origOrganization: post.organization,\n      organization: post.organization,\n      category: post.category || '',\n      title: post.title,\n      audiences: post.audiences.slice(),\n      publicNote: post.publicNote || '',\n      privateDetails: post.privateDetails || '',\n      cutoffHours: post.cutoffHours === '' || post.cutoffHours === null || post.cutoffHours === undefined ? '' : String(post.cutoffHours),\n      how: dates.length > 1 ? 'days' : 'once',\n      one: dates[0] || '',\n      picked: dates.slice(),\n      days: [],\n      from: '',\n      until: '',\n      off: [],\n      roles: shared,\n      ids: ids,\n      own: own,\n      month: (dates[0] || GP.today()).slice(0, 7),\n      // 2.6: only what the answer carries is shown and sent back (an older script sends none of it).\n      meal: mealOf(post.meal),\n      isMeal: !!post.isMeal,\n      mealLoaded: mealHas(post.meal),\n      familyEmails: Array.isArray(post.familyEmails) ? post.familyEmails.join(', ') : typeof post.familyEmails === 'string' ? post.familyEmails : '',\n      hasFamily: post.familyEmails !== undefined && post.familyEmails !== null,\n      showOnServe: post.showOnServe !== false,\n      hasShow: typeof post.showOnServe === 'boolean',\n      showTouched: true,\n    };\n  }\n\n  // ---------- 2.6: meals ----------\n\n  var MEAL_CATS = { 'meals-new-moms': true, 'meals-hardship': true };\n  var MEAL_KEYS = ['allergies', 'likes', 'serves', 'dropoffWindow', 'dropoff', 'coordinateWith'];\n\n  function mealOf(m) {\n    var out = {};\n    MEAL_KEYS.forEach(function (k) {\n      out[k] = m && m[k] !== undefined && m[k] !== null ? String(m[k]) : '';\n    });\n    return out;\n  }\n\n  function mealHas(m) {\n    return MEAL_KEYS.some(function (k) {\n      return !!(m && String(m[k] || '').trim());\n    });\n  }\n\n  /** Meal details show for the meals categories, a post the script calls a meal, or one with meal details. */\n  function mealShown(f) {\n    return !!(MEAL_CATS[f.category] || f.isMeal || f.mealLoaded);\n  }\n\n  /** The dates the form stands for now (Every week: without the skipped ones). */\n  function formDates(f) {\n    if (f.how === 'once') return f.one ? [f.one] : [];\n    if (f.how === 'days') return f.picked.slice().sort();\n    return GP.sched.weekly(f.days, f.from, f.until, f.off).dates;\n  }\n\n  /** Form model → [slots], plus where each slot index sits ({date, role}). */\n  function flatten(f) {\n    var slots = [];\n    var where = [];\n    formDates(f).forEach(function (d) {\n      var mine = f.own[d];\n      (mine || f.roles).forEach(function (r) {\n        slots.push({\n          slotId: mine ? r.slotId || '' : (f.ids[d] && f.ids[d][r.rk]) || '',\n          date: d,\n          start: r.start,\n          end: r.end,\n          role: r.role,\n          needed: r.needed,\n          roleNote: r.roleNote,\n          bringingPrompt: r.bringingPrompt,\n        });\n        where.push({ date: d, role: r.role });\n      });\n    });\n    return { slots: slots, where: where };\n  }\n\n  function err(key) {\n    var msg = state.errors[key];\n    return msg ? el('p', { class: 'gp-error', role: 'alert' }, msg) : null;\n  }\n\n  function field(label, input, key) {\n    return el('div', {}, [el('label', { for: input.id }, label), input, err(key)]);\n  }\n\n  function bindText(input, obj, key) {\n    input.addEventListener('input', function () {\n      obj[key] = input.value;\n    });\n    return input;\n  }\n\n  function openNew() {\n    if (!state.form || state.form.postId) state.form = newForm();\n    state.errors = {};\n    state.formError = '';\n    state.tab = 'form';\n    render();\n    window.scrollTo(0, 0);\n    checkLink(true);\n  }\n\n  /** Add dates on a post: opens the form at When; the button shows the wait while the post loads. */\n  function addDatesButton(p) {\n    var b = el('button', { type: 'button', onclick: function () { openForEdit(p.postId, false, true, b); } }, [GP.icon('cal'), 'Add dates']);\n    return b;\n  }\n\n  /**\n   * Opens the full-screen form for a post (Edit), a copy of it (Copy this post) or at When (Add\n   * dates). waitOn: the button that shows the wait while the post loads (2.9.2).\n   */\n  function openForEdit(postId, asCopy, atWhen, waitOn) {\n    if (GP.isBusy(waitOn)) return;\n    GP.busyCall(waitOn, 'Opening…', function () {\n      return call('getPost', { postId: postId }).then(function (res) {\n        if (!res.ok) {\n          flash('alert', GP.errorText(res));\n          return render();\n        }\n        var f = toForm(res.post);\n        if (asCopy) {\n          f.postId = '';\n          f.status = '';\n          f.title = ('Copy of ' + f.title).slice(0, 100);\n          f.ids = {};\n          Object.keys(f.own).forEach(function (d) {\n            f.own[d] = f.own[d].map(function (r) { return copyRole(r, false); });\n          });\n          // A copy keeps its category when this leader may create in it; otherwise one must be picked.\n          if (!categoryById(f.category)) f.category = '';\n          if (orgsFor(f).indexOf(f.organization) < 0) f.organization = orgsFor(f)[0] || '';\n          // 2.6: a copy is a new post: no family emails (they would hear about every sign-up), and\n          // the switch box starts as for a new post.\n          f.familyEmails = '';\n          f.hasFamily = true;\n          f.hasShow = true;\n          f.showTouched = false;\n          f.showOnServe = !MEAL_CATS[f.category];\n        }\n        state.form = f;\n        state.errors = {};\n        state.formError = '';\n        state.tab = 'form';\n        render();\n        window.scrollTo(0, 0);\n        // Add dates: straight to When.\n        if (atWhen) {\n          var how = typeof main.querySelector === 'function' ? main.querySelector('[data-focus=\"how-' + f.how + '\"]') : null;\n          if (how && typeof how.scrollIntoView === 'function') how.scrollIntoView({ block: 'center' });\n          if (how && typeof how.focus === 'function') how.focus();\n        }\n        checkLink(true);\n      }, function (e) { failed(e); });\n    });\n  }\n\n  // ---------- the full-screen form (New and Edit) ----------\n\n  function leaveForm() {\n    if (!window.confirm('Leave this form? Changes you have not saved are lost.')) return;\n    state.form = null;\n    state.errors = {};\n    state.formError = '';\n    // Back where the form was opened from: the post (Edit, Copy this post) or Opportunities.\n    if (state.postId) openPost(state.postId, state.day);\n    else go('opps');\n  }\n\n  function formScreen(note) {\n    var f = state.form || (state.form = newForm());\n    var bar = el('header', { class: 'gp-appbar' }, [\n      el('button', { type: 'button', class: 'gp-icbtn', 'aria-label': 'Close the form', onclick: leaveForm }, [GP.icon('x')]),\n      el('div', { class: 'gp-appbar-t' }, [el('p', { class: 'gp-ward' }, GP.config().wardName), el('h1', {}, f.postId ? 'Edit opportunity' : 'New opportunity')]),\n    ]);\n    var orgs = orgsFor(f);\n    if (!orgs.length) {\n      return el('div', { class: 'gp-form-screen' }, [bar, el('div', { class: 'gp-pad' }, [GP.message('alert', \"Your leader role can't create opportunities yet. Ask the bishopric to tick Org editor for you on the Leaders tab, or to add your email to a category's Coordinators.\")])]);\n    }\n    if (orgs.indexOf(f.organization) < 0) f.organization = orgs[0];\n    var top = [note, state.formError ? GP.message('alert', state.formError) : null];\n    if (f.fromRequest) {\n      top.push(el('p', { class: 'gp-alert', role: 'note' }, [\n        el('span', { class: 'gp-tag' }, 'From a request'),\n        \" Check the date and write the public note. Never put the family's name, address or situation in the public note.\",\n      ]));\n    }\n    return el('div', { class: 'gp-form-screen' }, [\n      bar,\n      el('div', { class: 'gp-pad', style: 'padding-bottom:0' }, top),\n      whatBlock(f, orgs),\n      mealShown(f) ? mealForm(f) : null,\n      requestNote(f),\n      whenBlock(f),\n      rolesBlock(f),\n      notesBlock(f),\n      shareBlock(f),\n      saveBar(f),\n    ]);\n  }\n\n  function whatBlock(f, orgs) {\n    var org = el('select', { id: 'gp-org', onchange: function () { f.organization = org.value; } }, orgs.map(function (o) {\n      return el('option', { value: o, selected: o === f.organization ? 'selected' : null }, o);\n    }));\n    org.value = f.organization;\n    // A new post (and a copy) needs a category; an old post saved without one may stay that way.\n    var blankLabel = f.postId ? '(none)' : 'Pick a category';\n    var catChoices = (f.category ? [] : [el('option', { value: '' }, blankLabel)]).concat(\n      me.categories.map(function (c) {\n        return el('option', { value: c.id }, (c.icon ? c.icon + ' ' : '') + c.name);\n      })\n    );\n    if (f.category && !categoryById(f.category)) catChoices.push(el('option', { value: f.category }, f.category));\n    var cat = el('select', {\n      id: 'gp-cat',\n      onchange: function () {\n        f.category = cat.value;\n        var c = categoryById(f.category);\n        if (c && c.audiences && c.audiences.length && !f.audiences.length) f.audiences = c.audiences.slice();\n        // 2.6: a new meal post starts hidden (ministering sisters first) unless the box was set by hand.\n        if (!f.postId && !f.showTouched) f.showOnServe = !MEAL_CATS[f.category];\n        render();\n      },\n    }, catChoices);\n    cat.value = f.category;\n    var childNote = el('p', { class: 'gp-meta' + (f.audiences.indexOf('Youth') >= 0 || f.audiences.indexOf('Children') >= 0 ? '' : ' gp-hidden') },\n      'Who is serving: the sign-up form asks \"Me / My child\" and takes a child\\'s first name. Every email goes to the parent; you see \"Ana (signed up by …)\".');\n    var title = bindText(el('input', { type: 'text', id: 'gp-title-in', maxlength: '100', value: f.title, placeholder: 'e.g. Meals for a family with a new baby' }), f, 'title');\n    var audiences = el('div', { class: 'gp-aud-pick', role: 'group', 'aria-label': 'Who is it for' }, GP.AUDIENCES.map(function (a) {\n      var box = el('input', {\n        type: 'checkbox',\n        checked: f.audiences.indexOf(a) >= 0,\n        onchange: function () {\n          f.audiences = GP.AUDIENCES.filter(function (x) {\n            return x === a ? box.checked : f.audiences.indexOf(x) >= 0;\n          });\n          var young = f.audiences.indexOf('Youth') >= 0 || f.audiences.indexOf('Children') >= 0;\n          childNote.className = 'gp-meta' + (young ? '' : ' gp-hidden');\n        },\n      });\n      return el('label', {}, [box, a]);\n    }));\n    return el('section', { class: 'gp-blk' }, [\n      el('h2', {}, 'What'),\n      field('Category', cat, 'category'),\n      field('Organization', org, 'organization'),\n      field('Title (everyone sees this)', title, 'title'),\n      el('div', {}, [el('label', {}, 'Who is it for?'), audiences, err('audiences'), childNote]),\n    ]);\n  }\n\n  /** The longest each meal field may be: the script's MEAL_FIELDS (00-config.js). */\n  var MEAL_MAX = { allergies: 300, likes: 300, serves: 60, dropoffWindow: 60, coordinateWith: 100 };\n\n  /** 2.6: Meal details (public, allergies first). */\n  function mealForm(f) {\n    var m = f.meal;\n    function text(id, key, label, attrs) {\n      var a = { type: 'text', id: id, maxlength: String(MEAL_MAX[key]), value: m[key] };\n      Object.keys(attrs || {}).forEach(function (k) {\n        a[k] = attrs[k];\n      });\n      return field(label, bindText(el('input', a), m, key), 'meal.' + key);\n    }\n    var allergies = bindText(el('textarea', { id: 'gp-m-allergies', maxlength: String(MEAL_MAX.allergies), placeholder: 'Allergies, restrictions or dislikes' }), m, 'allergies');\n    allergies.value = m.allergies;\n    var radios = [['Regular', 'Regular drop-off (knock or ring)'], ['Quiet', 'Quiet drop-off (text on arrival)']].map(function (x) {\n      var input = el('input', {\n        type: 'radio',\n        name: 'gp-m-dropoff',\n        value: x[0],\n        checked: m.dropoff === x[0],\n        onchange: function () {\n          if (input.checked) m.dropoff = x[0];\n        },\n      });\n      return el('label', { class: 'gp-choice' }, [input, x[1]]);\n    });\n    return el('section', { class: 'gp-blk' }, [\n      el('h2', {}, 'Meal details'),\n      el('p', { class: 'gp-hint', style: 'margin:-0.4rem 0 0.6rem' }, 'Everyone with the link sees these. Never the address or phone numbers: those go in Private details.'),\n      field('Allergies (shown first)', allergies, 'meal.allergies'),\n      text('gp-m-likes', 'likes', 'Favorite foods'),\n      text('gp-m-serves', 'serves', 'Serves', { placeholder: 'e.g. Feeds 2 adults, 3 kids' }),\n      text('gp-m-window', 'dropoffWindow', 'Drop-off window', { placeholder: 'e.g. 5:30–6:30 pm' }),\n      el('fieldset', {}, [el('legend', {}, 'Drop-off')].concat(radios, [err('meal.dropoff')])),\n      text('gp-m-coord', 'coordinateWith', 'Coordinate with (first names)', { placeholder: 'e.g. Anna and Ben' }),\n    ]);\n  }\n\n  /** 2.6: a meal post's note (the request's scheduling hint) above When. */\n  function requestNote(f) {\n    if (!f.postId || !mealShown(f) || !String(f.publicNote || '').trim()) return null;\n    return el('div', { class: 'gp-reqnote' }, [el('strong', {}, 'Note on this post: '), el('span', { class: 'gp-note' }, f.publicNote)]);\n  }\n\n  /** 2.6: Family emails and Show on Service Opportunities page (only what the answer carries). */\n  function shareBlock(f) {\n    if (!f.hasFamily && !f.hasShow) return null;\n    var parts = [el('h2', {}, 'Sharing')];\n    if (f.hasShow) {\n      var show = el('input', {\n        type: 'checkbox',\n        id: 'gp-show',\n        checked: !!f.showOnServe,\n        onchange: function () {\n          f.showOnServe = !!show.checked;\n          f.showTouched = true;\n        },\n      });\n      parts.push(el('label', { class: 'gp-choice', for: 'gp-show' }, [show, 'Show on Service Opportunities page']));\n      parts.push(showMeaning('margin:-0.2rem 0 0.8rem'));\n    }\n    if (f.hasFamily) {\n      var fam = bindText(el('input', { type: 'text', id: 'gp-family', maxlength: '500', value: f.familyEmails, placeholder: 'e.g. name@example.com, other@example.com', autocomplete: 'off' }), f, 'familyEmails');\n      parts.push(field('Family emails (comma-separated)', fam, 'familyEmails'));\n      parts.push(el('p', { class: 'gp-hint' }, \"Up to 10 addresses. Each gets an email for every sign-up and cancellation (date, role, volunteer's first name).\"));\n    }\n    return el('section', { class: 'gp-blk' }, parts);\n  }\n\n  /** Days that already have an opportunity (from the list already loaded), other than this post. */\n  function busyDays(f) {\n    var busy = {};\n    (state.posts || []).forEach(function (p) {\n      if (p.postId === f.postId) return;\n      var seen = {};\n      p.slots.forEach(function (s) {\n        if (seen[s.date]) return;\n        seen[s.date] = true;\n        busy[s.date] = (busy[s.date] || 0) + 1;\n      });\n    });\n    return busy;\n  }\n\n  function whenBlock(f) {\n    var seg = el('div', { class: 'gp-segc', role: 'radiogroup', 'aria-label': 'How often' }, [['once', 'Once'], ['days', 'Pick days'], ['week', 'Every week']].map(function (x) {\n      return el('button', {\n        type: 'button',\n        role: 'radio',\n        'aria-checked': String(f.how === x[0]),\n        'data-focus': 'how-' + x[0],\n        onclick: function () {\n          if (f.how === x[0]) return;\n          // Carry the dates across where it makes sense.\n          if (x[0] === 'days' && !f.picked.length) f.picked = formDates(f).filter(GP.isDate);\n          if (x[0] === 'once' && !f.one) f.one = formDates(f).filter(GP.isDate)[0] || '';\n          if (x[0] === 'week' && !f.from) {\n            var ds = formDates(f).filter(GP.isDate).sort();\n            f.from = ds[0] || '';\n            f.until = ds[ds.length - 1] || '';\n            if (!f.days.length) f.days = uniq(ds.map(function (d) { return new Date(GP.utc(d)).getUTCDay(); }));\n          }\n          f.how = x[0];\n          render();\n        },\n      }, x[1]);\n    }));\n    var parts = [el('h2', {}, 'When'), seg];\n    if (f.how === 'once') parts = parts.concat(onceParts(f));\n    else if (f.how === 'days') parts = parts.concat(daysParts(f));\n    else parts = parts.concat(weekParts(f));\n    parts.push(err('slots'));\n    parts.push(slotErrors(f));\n    return el('section', { class: 'gp-blk' }, parts);\n  }\n\n  function dateInput(id, value, onChange) {\n    var input = el('input', { type: 'date', id: id, value: value });\n    input.addEventListener('change', function () {\n      onChange(input.value);\n    });\n    return input;\n  }\n\n  function onceParts(f) {\n    var input = dateInput('gp-once', f.one, function (v) {\n      // Moving the only date keeps its slots (and the sign-ups on them).\n      if (f.one && v && f.one !== v) {\n        if (f.ids[f.one] && !f.ids[v]) {\n          f.ids[v] = f.ids[f.one];\n          delete f.ids[f.one];\n        }\n        if (f.own[f.one] && !f.own[v]) {\n          f.own[v] = f.own[f.one];\n          delete f.own[f.one];\n        }\n      }\n      f.one = v;\n      render();\n    });\n    return [field('Date', input, ''), GP.isDate(f.one) ? el('p', { class: 'gp-hint' }, GP.fmtLong(f.one)) : null];\n  }\n\n  function daysParts(f) {\n    var month = GP.monthDays(f.month);\n    var busy = busyDays(f);\n    var today = GP.today();\n    var grid = WEEKDAYS.map(function (w) {\n      return el('div', { class: 'gp-cal-dow' }, w);\n    });\n    for (var i = 0; i < month.lead; i++) grid.push(el('span'));\n    month.days.forEach(function (d) {\n      var on = f.picked.indexOf(d) >= 0;\n      var past = d < today;\n      var n = busy[d] || 0;\n      grid.push(el('button', {\n        type: 'button',\n        class: 'gp-cal-day' + (past ? ' gp-past' : '') + (d === today ? ' gp-today' : '') + (n ? ' gp-busy' : ''),\n        'aria-pressed': String(on),\n        'aria-label': GP.fmtLong(d) + (n ? ', ' + n + (n === 1 ? ' other opportunity' : ' other opportunities') : ''),\n        disabled: past && !on ? 'disabled' : null,\n        'data-d': d,\n        'data-focus': 'day-' + d,\n        onclick: function () {\n          var k = f.picked.indexOf(d);\n          if (k >= 0) f.picked.splice(k, 1);\n          else f.picked.push(d);\n          render();\n        },\n      }, [String(+d.slice(8)), n ? el('span', { class: 'gp-dots', 'aria-hidden': 'true' }) : null]));\n    });\n    var cal = el('div', { class: 'gp-cal' }, [\n      el('div', { class: 'gp-cal-head' }, [\n        el('button', { type: 'button', class: 'gp-icbtn', 'aria-label': 'Previous month', 'data-focus': 'cal-prev', onclick: function () { f.month = GP.addMonths(f.month, -1); render(); } }, [GP.icon('chevL')]),\n        el('strong', {}, month.title),\n        el('button', { type: 'button', class: 'gp-icbtn', 'aria-label': 'Next month', 'data-focus': 'cal-next', onclick: function () { f.month = GP.addMonths(f.month, 1); render(); } }, [GP.icon('chevR')]),\n      ]),\n      el('div', { class: 'gp-cal-grid' }, grid),\n    ]);\n    return [\n      cal,\n      el('p', { class: 'gp-hint' }, [el('span', { class: 'gp-kdot', 'aria-hidden': 'true' }), 'a day that already has an opportunity']),\n      dateRows(f, f.picked.slice().sort(), 'days'),\n    ];\n  }\n\n  function weekParts(f) {\n    var days = el('div', { class: 'gp-days', role: 'group', 'aria-label': 'Days of the week' }, WEEKDAYS.map(function (w, i) {\n      return el('button', {\n        type: 'button',\n        'aria-pressed': String(f.days.indexOf(i) >= 0),\n        'data-focus': 'wd-' + i,\n        onclick: function () {\n          var k = f.days.indexOf(i);\n          if (k >= 0) f.days.splice(k, 1);\n          else f.days.push(i);\n          f.days.sort();\n          render();\n        },\n      }, w);\n    }));\n    var from = dateInput('gp-from', f.from, function (v) {\n      f.from = v;\n      render();\n    });\n    var until = dateInput('gp-until', f.until, function (v) {\n      f.until = v;\n      render();\n    });\n    var r = GP.sched.weekly(f.days, f.from, f.until, f.off);\n    var parts = [\n      el('p', { class: 'gp-sentence' }, 'Every'),\n      days,\n      el('div', { class: 'gp-range' }, [field('from', from, ''), field('until', until, '')]),\n    ];\n    // Say nothing until both dates and a day are picked; then the dates appear at once.\n    if (r.error && (f.from || f.until) && f.days.length) parts.push(el('p', { class: 'gp-error', role: 'alert' }, r.error));\n    else if (r.error === 'Until is before From.' || /60 dates/.test(r.error || '')) parts.push(el('p', { class: 'gp-error', role: 'alert' }, r.error));\n    if (!r.error) parts.push(dateRows(f, r.all, 'week'));\n    return parts;\n  }\n\n  /** The chosen dates, grouped by week, each with Change (its own roles) and × or a skip switch. */\n  function dateRows(f, all, mode) {\n    if (!all.length) return el('p', { class: 'gp-hint' }, mode === 'days' ? 'Tap the days it happens.' : '');\n    var on = all.filter(function (d) {\n      return mode !== 'week' || f.off.indexOf(d) < 0;\n    });\n    var parts = [el('p', { style: 'color:var(--gp-heading);margin:0.8rem 0 0.5rem' }, [\n      on.length + (on.length === 1 ? ' date' : ' dates'),\n      all.length !== on.length ? el('span', { class: 'gp-meta' }, ' (' + (all.length - on.length) + ' skipped)') : null,\n    ])];\n    GP.sched.byWeek(all).forEach(function (week) {\n      var sunday = GP.iso(GP.utc(week[0]) - new Date(GP.utc(week[0])).getUTCDay() * 86400000);\n      var rows = [el('h3', {}, 'Week of ' + monthDay(sunday))];\n      week.forEach(function (d) {\n        var off = mode === 'week' && f.off.indexOf(d) >= 0;\n        var roles = f.own[d] || f.roles;\n        var time = roles[0] && roles[0].start ? GP.fmtTime(roles[0].start) : '';\n        var right = [\n          el('button', {\n            type: 'button',\n            class: 'gp-linkish',\n            'aria-expanded': String(!!f.own[d]),\n            'data-focus': 'chg-' + d,\n            onclick: function () {\n              if (f.own[d]) {\n                if (!window.confirm('Use the same roles as the other dates for ' + GP.fmtDate(d) + '?')) return;\n                backToShared(f, d);\n              } else {\n                // This date gets its own copy of the roles, keeping the slots it already has.\n                f.own[d] = f.roles.map(function (r) {\n                  var c = copyRole(r, false);\n                  c.slotId = (f.ids[d] && f.ids[d][r.rk]) || '';\n                  return c;\n                });\n              }\n              render();\n            },\n          }, f.own[d] ? 'Same as the others' : 'Change'),\n        ];\n        if (mode === 'week') {\n          right.push(el('button', {\n            type: 'button',\n            class: 'gp-sw',\n            role: 'switch',\n            'data-focus': 'sw-' + d,\n            'aria-checked': String(!off),\n            'aria-label': GP.fmtLong(d),\n            onclick: function () {\n              var k = f.off.indexOf(d);\n              if (k >= 0) f.off.splice(k, 1);\n              else f.off.push(d);\n              render();\n            },\n          }));\n        } else {\n          right.push(el('button', {\n            type: 'button',\n            class: 'gp-icbtn',\n            'aria-label': 'Remove ' + GP.fmtLong(d),\n            onclick: function () {\n              f.picked.splice(f.picked.indexOf(d), 1);\n              render();\n            },\n          }, [GP.icon('x')]));\n        }\n        rows.push(el('div', { class: 'gp-drow' + (off ? ' gp-off' : '') }, [\n          el('span', { class: 'gp-drow-t' }, [el('b', {}, GP.weekday(d)), monthDay(d), time ? el('span', { class: 'gp-meta' }, ' · ' + time) : null, f.own[d] ? el('span', { class: 'gp-meta' }, ' · own roles') : null]),\n          el('span', { class: 'gp-drow-r' }, right),\n          f.own[d] && !off ? el('div', { class: 'gp-drow-own' }, roleRows(f.own[d], 'Roles on ' + GP.fmtDate(d))) : null,\n        ]));\n      });\n      parts.push(el('div', { class: 'gp-wk' }, rows));\n    });\n    return el('div', { class: 'gp-weeks' }, parts);\n  }\n\n  /**\n   * \"Same as the others\": the date goes back to the shared roles. Its slots keep their ids (and\n   * their sign-ups): each shared role takes the id of the date's own role with the same name, else\n   * the one in the same place.\n   */\n  function backToShared(f, d) {\n    var own = f.own[d] || [];\n    var used = {};\n    var ids = {};\n    f.roles.forEach(function (r, i) {\n      var hit = -1;\n      own.forEach(function (o, j) {\n        if (hit < 0 && !used[j] && o.slotId && o.role === r.role) hit = j;\n      });\n      if (hit < 0 && own[i] && !used[i] && own[i].slotId) hit = i;\n      if (hit >= 0) {\n        used[hit] = true;\n        ids[r.rk] = own[hit].slotId;\n      }\n    });\n    f.ids[d] = ids;\n    delete f.own[d];\n  }\n\n  /** Server errors on slots ('slots[3].role'), named by date and role. */\n  function slotErrors(f) {\n    var where = flatten(f).where;\n    var items = [];\n    Object.keys(state.errors).forEach(function (k) {\n      var m = /^slots\\[(\\d+)\\]\\.(\\w+)$/.exec(k);\n      if (!m) return;\n      var w = where[+m[1]];\n      items.push(el('li', {}, (w ? (GP.isDate(w.date) ? GP.fmtDate(w.date) : 'No date') + ' · ' + (w.role || 'a role') + ': ' : '') + state.errors[k]));\n    });\n    return items.length ? el('ul', { class: 'gp-errlist', role: 'alert' }, items) : null;\n  }\n\n  /** Role editors for one list (the shared roles, or one date's own). */\n  function roleRows(list, label) {\n    function input(r, type, key, attrs) {\n      var a = { type: type, id: nextId('gp-r-'), value: r[key] === undefined ? '' : String(r[key]) };\n      Object.keys(attrs || {}).forEach(function (k) {\n        a[k] = attrs[k];\n      });\n      return bindText(el('input', a), r, key);\n    }\n    var rows = list.map(function (r, i) {\n      var needed = input(r, 'number', 'needed', { min: '1', max: '200', step: '1', 'aria-label': 'How many people' });\n      var step = function (n) {\n        var v = Math.max(1, Math.min(200, (parseInt(needed.value, 10) || 0) + n));\n        needed.value = String(v);\n        r.needed = String(v);\n      };\n      return el('div', { class: 'gp-rrow' }, [\n        field('Role', input(r, 'text', 'role', { maxlength: '60', placeholder: 'e.g. Bring dinner' }), ''),\n        el('label', {}, 'How many people'),\n        el('span', { class: 'gp-stepper' }, [\n          el('button', { type: 'button', 'aria-label': 'Fewer', onclick: function () { step(-1); } }, '−'),\n          needed,\n          el('button', { type: 'button', 'aria-label': 'More', onclick: function () { step(1); } }, '+'),\n        ]),\n        el('div', { class: 'gp-range' }, [field('Start (optional)', input(r, 'time', 'start'), ''), field('End (optional)', input(r, 'time', 'end'), '')]),\n        field('Note for this role (optional)', input(r, 'text', 'roleNote', { maxlength: '300' }), ''),\n        field('Ask volunteers (optional)', input(r, 'text', 'bringingPrompt', { maxlength: '100', placeholder: 'e.g. What are you bringing?' }), ''),\n        r.filled ? el('p', { class: 'gp-meta' }, r.filled + ' signed up') : null,\n        list.length > 1 ? el('button', { type: 'button', class: 'gp-danger gp-sm', onclick: function () { list.splice(i, 1); render(); } }, 'Remove role') : null,\n      ]);\n    });\n    return [el('div', { role: 'group', 'aria-label': label }, rows), el('button', { type: 'button', class: 'gp-light gp-sm', onclick: function () { list.push(blankRole()); render(); } }, [GP.icon('plus'), 'Add role'])];\n  }\n\n  function rolesBlock(f) {\n    return el('section', { class: 'gp-blk' }, [\n      el('h2', {}, ['Roles ', el('span', { class: 'gp-meta' }, 'on every date')]),\n      el('p', { class: 'gp-hint', style: 'margin:-0.4rem 0 0.6rem' }, 'A date that needs something different: tap Change next to it under When.'),\n    ].concat(roleRows(f.roles, 'Roles on every date')));\n  }\n\n  function notesBlock(f) {\n    var note = bindText(el('textarea', { id: 'gp-note', maxlength: '2000', placeholder: 'Never a family’s name, address or situation' }), f, 'publicNote');\n    note.value = f.publicNote;\n    var priv = bindText(el('textarea', { id: 'gp-priv', maxlength: '1000', placeholder: 'An address, a gate code' }), f, 'privateDetails');\n    priv.value = f.privateDetails;\n    var cutoff = bindText(el('input', { type: 'number', id: 'gp-cutoff', min: '0', max: '168', step: '1', value: f.cutoffHours, placeholder: String(me.defaults.cutoffHours) }), f, 'cutoffHours');\n    return el('section', { class: 'gp-blk' }, [\n      el('h2', {}, 'Notes'),\n      field('Public note (everyone sees this)', note, 'publicNote'),\n      field('Private details: an address, a gate code (sent only to approved volunteers who are signed up: in their confirmation email, their reminder and My sign-ups, until the date is over)', priv, 'privateDetails'),\n      field('Cancel cutoff in hours (after this, a cancellation tells you that you are short)', cutoff, 'cutoffHours'),\n    ]);\n  }\n\n  function saveBar(f) {\n    var actions = [];\n    // Each button shows its own wait (Publishing… only on Publish); while one waits, the other\n    // does nothing too (2.9.2).\n    function saveButton(action, cls, label, working) {\n      var b = el('button', { type: 'button', class: cls || null, onclick: function () { save(action, b, actions, working); } }, label);\n      return b;\n    }\n    if (f.status === 'Open') {\n      actions.push(saveButton('draft', 'gp-light', 'Save as draft (hide it)', GP.LABELS.save));\n      actions.push(saveButton('publish', '', 'Save changes', GP.LABELS.save));\n    } else if (f.status === 'Closed') {\n      actions.push(saveButton('draft', 'gp-light', 'Save draft', GP.LABELS.save));\n      actions.push(saveButton('publish', '', 'Reopen and save', GP.LABELS.save));\n    } else {\n      actions.push(saveButton('draft', 'gp-light', 'Save draft', GP.LABELS.save));\n      actions.push(saveButton('publish', '', [GP.icon('send'), 'Publish'], GP.LABELS.publish));\n    }\n    return el('div', { class: 'gp-savebar' }, actions.concat([\n      f.status === 'Open' ? el('p', { class: 'gp-hint', style: 'flex-basis:100%;margin:0' }, 'Save as draft hides it from the public page. People already signed up keep their place and still get their reminder.') : null,\n    ]));\n  }\n\n  function save(action, btn, group, working) {\n    if (GP.isBusy(btn) || groupBusy(group)) return;\n    var f = state.form;\n    var post = {\n      postId: f.postId,\n      organization: f.organization,\n      category: f.category,\n      title: f.title,\n      audiences: f.audiences,\n      publicNote: f.publicNote,\n      privateDetails: f.privateDetails,\n      cutoffHours: f.cutoffHours,\n      slots: flatten(f).slots,\n    };\n    // 2.6: sent only when the form has them, so an older script's posts save exactly as before.\n    if (mealShown(f)) post.meal = mealOf(f.meal);\n    if (f.hasFamily) post.familyEmails = f.familyEmails;\n    if (f.hasShow) post.showOnServe = !!f.showOnServe;\n    if (action === 'publish' && !post.slots.length) {\n      state.errors = {};\n      state.formError = 'Add at least one date before publishing.';\n      render();\n      window.scrollTo(0, 0);\n      return;\n    }\n    // The other save button waits too (no second save); it gets its own state back after.\n    var giveBack = holdOthers(group, btn);\n    GP.busyCall(btn, working || GP.LABELS.save, function () {\n      return call('savePost', { mode: action, post: post }).then(function (res) {\n        if (!res.ok) {\n          state.errors = res.fields || {};\n          state.formError = GP.errorText(res);\n          render();\n          window.scrollTo(0, 0);\n          return;\n        }\n        var wasEdit = !!f.postId;\n        // 2.10: the next screen shows at once; the list is fetched again behind it. An edited post\n        // is not shown as it was: its own screen loads it fresh.\n        markStale();\n        if (wasEdit && state.posts) {\n          state.posts = state.posts.filter(function (x) {\n            return x.postId !== f.postId;\n          });\n        }\n        state.form = null;\n        state.errors = {};\n        state.formError = '';\n        state.tab = wasEdit && state.postId ? 'post' : 'opps';\n        flash('ok', action === 'publish' ? 'Published. Share this link: ' + res.publicUrl : 'Saved as a draft. Nobody else sees it until you publish it.');\n        render();\n        window.scrollTo(0, 0);\n      }, function (e) {\n        if (e && e.handled) return;\n        state.formError = \"Can't reach the portal right now. What you typed is still here; try Save again in a minute.\";\n        render();\n        window.scrollTo(0, 0);\n      });\n    }).then(giveBack, giveBack);\n  }\n\n  // ---------- start ----------\n\n  /**\n   * Opens the page with link k. opts.fresh: it came from #k (kept on this device once whoami says\n   * it works); opts.stored: this device's remembered link; opts.fallbackK: the remembered link to\n   * try once when a fresh one is dead; opts.error: why that fresh one failed; opts.deadLink: this\n   * is that fallback (the page then says the link didn't work and whose page it opened);\n   * opts.sameEmail: the emailed link this device's own link was made from (another tab opened the\n   * same email), tried with its own email link if the device's link has ended.\n   */\n  function start(k, opts) {\n    opts = opts || {};\n    K = k;\n    if (opts.stored) triedStored = true;\n    // 2.10 (decision 34): this device's own link opens on the last list it saw, marked Updating…,\n    // while one boot call brings who is signed in, the list and the waiting count together.\n    if (opts.stored && !me) {\n      var kept = readDeviceList();\n      if (kept) drawDeviceList(kept);\n    }\n    GP.call('boot', { k: K }).then(function (res) {\n      if (res && res.relink) return deadStart(res, opts);\n      // An older script (Not found) or any answer that isn't a boot answer: the calls before 2.10.\n      if (!res || !res.ok || !res.leader || !Array.isArray(res.posts)) return startOld(opts);\n      opened(res, opts);\n      gotPosts(res.posts);\n      if (typeof res.waiting === 'number') state.waitingCount = res.waiting;\n      render();\n    }, failed);\n  }\n\n  /** The page before 2.10: whoami, then the list and the waiting count as their own calls. */\n  function startOld(opts) {\n    GP.call('whoami', { k: K }).then(function (res) {\n      if (res && res.relink) return deadStart(res, opts);\n      if (!res.ok) return GP.show(main, GP.message('alert', GP.errorText(res)));\n      opened(res, opts);\n      render();\n      loadWaitingCount();\n    }, failed);\n  }\n\n  /** The link works: keep it, say whose page a remembered link opened, and who is signed in. */\n  function opened(res, opts) {\n    if (opts.fresh) remember(K, true);\n    if (opts.sameEmail) GP.setHash('');\n    // The remembered link may be someone else's (a shared device): say whose page this is.\n    if (opts.deadLink) flash('alert', 'That link no longer works. You are signed in on this device as ' + res.leader.name + '.');\n    me = res;\n    lastLinkCheck = new Date().getTime();\n    lastOk = lastLinkCheck;\n  }\n\n  /** The link at start no longer works. */\n  function deadStart(res, opts) {\n    learnSignin(res);\n    forget(K);\n    dropDeviceList();\n    K = '';\n    // This device's own link from that email is gone: carry on with the email's link itself.\n    if (opts.sameEmail) return start(opts.sameEmail, { fresh: true });\n    // A dead new link never strands this device: its remembered link is tried, once.\n    if (opts.fallbackK && !triedStored) {\n      if (opts.fresh) GP.setHash('');\n      return start(opts.fallbackK, { stored: true, error: res.error, deadLink: true });\n    }\n    // A dead remembered link: the normal no-link screen, never an error page and never again.\n    if (opts.stored) return showRequest(opts.error || '');\n    return showRequest(res.error);\n  }\n\n  GP.hash().then(function (h) {\n    if (h.pass) return signIn(h.pass);\n    var stored = storedToken();\n    // The same email opened again on this device (another tab): use the device's own link.\n    if (h.k && stored && stored !== h.k && GP.storeGet(SRC) === GP.fingerprint(h.k) + '.' + GP.fingerprint(stored)) return start(stored, { stored: true, sameEmail: h.k });\n    if (h.k) return start(h.k, { fresh: true, fallbackK: stored && stored !== h.k ? stored : '' });\n    if (stored) return start(stored, { stored: true });\n    askForLink();\n  });\n\n  // Coming back to the page (another tab, another app): check the link again, at most once a minute.\n  if (typeof document.addEventListener === 'function') {\n    document.addEventListener('visibilitychange', function () {\n      if (document.visibilityState === 'visible') checkLink(false);\n    });\n  }\n  if (typeof window.addEventListener === 'function') {\n    window.addEventListener('focus', function () {\n      checkLink(false);\n    });\n  }\n})();\n</script>\n</body>\n</html>\n",
 "me": "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<base target=\"_top\">\n<title>{{PAGE_TITLE}} · {{WARD_NAME}}</title>\n<meta property=\"og:title\" content=\"{{WARD_NAME}} · {{PAGE_TITLE}}\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:image\" content=\"{{PREVIEW_IMAGE}}\">\n<style>\n:root {\n  /* Hymnal (2.5, decision 24). Recolour here: every colour on the pages comes from these. */\n  --gp-ink: #2c3a4a;\n  --gp-heading: #1d3557;\n  --gp-accent: #c9b882;\n  --gp-gold-deep: #8a7637;\n  --gp-gold-wash: #f6f1e2;\n  --gp-muted: #5b6776;\n  --gp-link: #4a6fa5;\n  --gp-page: #eef0ed;\n  --gp-paper: #fcfcfa;\n  --gp-card: #ffffff;\n  --gp-line: #d9dde3;\n  --gp-line-strong: #b9c1cc;\n  --gp-soft: #f4f7fc;\n  --gp-good: #2f7d4f;\n  --gp-good-bg: #e7f3ec;\n  --gp-good-line: #b9dcc6;\n  --gp-wait: #8a5a00;\n  --gp-wait-bg: #fdf1d8;\n  --gp-wait-line: #ecd29a;\n  --gp-mail: #4f5d6e;\n  --gp-warn: #a4472b;\n  --gp-warn-bg: #fbeae4;\n  --gp-warn-line: #e7c2b3;\n  --gp-bar: #1d3557;\n  --gp-font: Georgia, 'Times New Roman', serif;\n  /* The top band. The ward's picture (Settings theme_background_url) replaces this drawn stand-in. */\n  --gp-band: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000' preserveAspectRatio='xMidYMid slice'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23c9dcec'/%3E%3Cstop offset='0.55' stop-color='%23e9eef0'/%3E%3Cstop offset='1' stop-color='%23f3eedc'/%3E%3C/linearGradient%3E%3ClinearGradient id='far' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%239fb6b4'/%3E%3Cstop offset='1' stop-color='%23b9c9b8'/%3E%3C/linearGradient%3E%3ClinearGradient id='mid' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2393b37a'/%3E%3Cstop offset='1' stop-color='%237fa266'/%3E%3C/linearGradient%3E%3ClinearGradient id='near' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%238fae63'/%3E%3Cstop offset='1' stop-color='%236d8e4c'/%3E%3C/linearGradient%3E%3ClinearGradient id='gold' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23d6c48e'/%3E%3Cstop offset='1' stop-color='%23b8a46a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='1000' fill='url(%23sky)'/%3E%3Cpath d='M0 470 C 180 400 340 430 520 395 S 860 340 1040 380 S 1380 350 1600 400 L1600 1000 L0 1000Z' fill='url(%23far)' opacity='0.85'/%3E%3Cpath d='M0 560 C 220 500 420 540 640 505 S 1010 470 1220 520 S 1480 500 1600 520 L1600 1000 L0 1000Z' fill='url(%23mid)'/%3E%3Cpath d='M0 640 C 260 600 480 650 760 615 S 1220 590 1600 650 L1600 1000 L0 1000Z' fill='url(%23gold)' opacity='0.9'/%3E%3Cpath d='M0 735 C 300 690 620 760 920 720 S 1380 700 1600 745 L1600 1000 L0 1000Z' fill='url(%23near)'/%3E%3Cg stroke='%235f6f4a' stroke-width='3' opacity='0.55'%3E%3Cline x1='0' y1='708' x2='1600' y2='676'/%3E%3Cline x1='0' y1='728' x2='1600' y2='696'/%3E%3Cg stroke-width='4'%3E%3Cline x1='80' y1='690' x2='80' y2='740'/%3E%3Cline x1='260' y1='686' x2='260' y2='736'/%3E%3Cline x1='440' y1='683' x2='440' y2='733'/%3E%3Cline x1='620' y1='679' x2='620' y2='729'/%3E%3Cline x1='800' y1='676' x2='800' y2='726'/%3E%3Cline x1='980' y1='672' x2='980' y2='722'/%3E%3Cline x1='1160' y1='669' x2='1160' y2='719'/%3E%3Cline x1='1340' y1='665' x2='1340' y2='715'/%3E%3Cline x1='1520' y1='662' x2='1520' y2='712'/%3E%3C/g%3E%3C/g%3E%3Cg fill='%235d7a4a' opacity='0.8'%3E%3Cellipse cx='1290' cy='505' rx='38' ry='44'/%3E%3Crect x='1286' y='530' width='7' height='30' fill='%235a4a36'/%3E%3Cellipse cx='1340' cy='512' rx='26' ry='31'/%3E%3Crect x='1337' y='530' width='6' height='24' fill='%235a4a36'/%3E%3Cellipse cx='300' cy='530' rx='30' ry='36'/%3E%3Crect x='297' y='552' width='6' height='24' fill='%235a4a36'/%3E%3C/g%3E%3C/svg%3E\");\n  /* Set only by a theme (Settings theme_*): --gp-button and --gp-heading-font; their fallbacks are the standard look. */\n}\n\n* { box-sizing: border-box; }\n\nhtml { -webkit-text-size-adjust: 100%; }\n\nbody {\n  position: relative;\n  display: flow-root; /* the page's top margin stays inside body, so the band starts at the very top */\n  margin: 0;\n  font-family: var(--gp-font);\n  color: var(--gp-ink);\n  background-color: var(--gp-page);\n  line-height: 1.5;\n  min-height: 100vh;\n}\n/* The picture as a band across the top (taller on a computer); plain paper below it. */\nbody::before {\n  content: '';\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 300px;\n  background-image: var(--gp-band);\n  background-position: center;\n  background-size: cover;\n  background-repeat: no-repeat;\n  z-index: 0;\n}\n@media (min-width: 900px) {\n  body::before { height: 380px; }\n}\n\n::selection { background: rgba(201, 184, 130, 0.45); color: var(--gp-heading); }\n:focus-visible { outline: 3px solid var(--gp-link); outline-offset: 2px; border-radius: 4px; }\n\n.gp-wrap {\n  position: relative;\n  z-index: 1;\n  max-width: 760px;\n  margin: 110px auto 0;\n  padding: 1.5rem 1.25rem 2rem;\n  background: var(--gp-paper);\n  box-shadow: 0 1px 0 var(--gp-line), 0 18px 40px rgba(29, 53, 87, 0.08);\n}\n.gp-wrap.gp-wide { max-width: 760px; }\n\n.gp-head { text-align: center; margin-bottom: 1.25rem; }\n.gp-ward { font-size: 0.9rem; color: var(--gp-muted); letter-spacing: 0.02em; margin: 0 0 0.15rem; }\nh1, h2, h3 { font-family: var(--gp-heading-font, var(--gp-font)); color: var(--gp-heading); line-height: 1.25; text-wrap: balance; }\nh1 { font-size: 1.6rem; margin: 0.2rem 0 0; letter-spacing: -0.005em; }\nh2 {\n  font-size: 1.25rem;\n  font-weight: normal;\n  margin: 1.5rem 0 0.7rem;\n  padding-bottom: 0.3rem;\n  border-bottom: 1px solid var(--gp-heading);\n}\nh3 { font-size: 1.04rem; margin: 0.1rem 0 0.2rem; }\np { margin: 0.4rem 0; }\n\na { color: var(--gp-link); overflow-wrap: anywhere; text-underline-offset: 0.18em; }\n\n/* Items sit between thin rules, not in boxes. */\n.gp-card {\n  display: block;\n  border-top: 1px solid var(--gp-line);\n  padding: 0.85rem 0;\n  margin: 0;\n}\na.gp-card { text-decoration: none; color: inherit; }\na.gp-card:hover, a.gp-card:focus { background: rgba(29, 53, 87, 0.03); }\na.gp-card h3 { color: var(--gp-heading); }\n\n.gp-meta { font-size: 0.88rem; color: var(--gp-muted); margin: 0.15rem 0; }\n.gp-note { white-space: pre-wrap; margin: 0.4rem 0; }\n.gp-aud { font-size: 0.88rem; color: var(--gp-heading); margin: 0.1rem 0; }\n.gp-cat { display: flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gp-gold-deep); margin: 0; }\n.gp-cat-icon { text-transform: none; }\n.gp-w { color: var(--gp-gold-deep); }\n.gp-num { font-variant-numeric: tabular-nums; }\n\n/* How full: a hairline bar and the count. */\n.gp-fill { display: flex; align-items: center; gap: 0.6rem; margin-top: 0.45rem; font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-bar { flex: 1; height: 3px; background: var(--gp-line); overflow: hidden; margin: 0.45rem 0 0.2rem; }\n.gp-fill .gp-bar { margin: 0; }\n.gp-bar > span { display: block; height: 100%; background: var(--gp-bar); }\n.gp-count { font-size: 0.85rem; color: var(--gp-muted); font-variant-numeric: tabular-nums; }\n.gp-filled { color: var(--gp-good); display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.9rem; margin: 0.35rem 0 0; }\n.gp-full { opacity: 0.75; }\n\n/* Icons: one stroke family, drawn by GP.icon. */\n.gp-ic { width: 1.1em; height: 1.1em; flex: none; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vertical-align: -0.18em; }\n\n/* Buttons: navy filled for the main action, white with a navy outline for the rest, red outline for\n   Remove, Decline and Cancel. Never under 44px. */\n.gp-btn, button {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.4rem;\n  min-height: 44px;\n  padding: 0.5rem 1rem;\n  border-radius: 4px;\n  border: 1px solid var(--gp-button, var(--gp-heading));\n  background: var(--gp-button, var(--gp-heading));\n  color: #ffffff;\n  font: inherit;\n  font-size: 0.95rem;\n  cursor: pointer;\n  text-decoration: none;\n  margin: 0.2rem 0.3rem 0.2rem 0;\n}\n.gp-btn.gp-light, button.gp-light { background: var(--gp-card); color: var(--gp-button, var(--gp-heading)); }\n.gp-btn.gp-danger, button.gp-danger { background: var(--gp-card); color: var(--gp-warn); border-color: var(--gp-warn); }\n.gp-btn.gp-sm, button.gp-sm { padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-btn[aria-pressed='true'], button[aria-pressed='true'] { background: var(--gp-button, var(--gp-heading)); color: #ffffff; }\nbutton:disabled { opacity: 0.5; cursor: default; }\n/* 2.9.2: a control waiting on the portal (GP.busy): greyed but readable, a turning ring, a working label. */\n.gp-busy, button.gp-busy:disabled { cursor: progress; }\nbutton.gp-busy:disabled { opacity: 0.75; }\n.gp-spin { display: inline-block; width: 0.9em; height: 0.9em; margin: 0 0.45em -0.1em 0; border: 2px solid currentColor; border-right-color: transparent; border-radius: 999px; vertical-align: baseline; box-sizing: border-box; animation: gp-spin 0.8s linear infinite; }\n.gp-sw + .gp-spin, input + .gp-spin, select + .gp-spin { margin: 0 0 -0.1em 0.45em; color: var(--gp-muted); }\n@keyframes gp-spin { to { transform: rotate(360deg); } }\n.gp-icbtn .gp-spin { margin: 0; width: 1.1em; height: 1.1em; }\n.gp-block { display: flex; width: 100%; margin-right: 0; }\n\n/* Fields */\nlabel { display: block; font-size: 0.9rem; margin: 0.7rem 0 0.25rem; color: var(--gp-heading); }\ninput[type='text'], input[type='email'], input[type='number'], input[type='date'], input[type='time'], input[type='search'], select, textarea {\n  width: 100%;\n  min-height: 44px;\n  padding: 0.5rem 0.65rem;\n  border: 1px solid var(--gp-line-strong);\n  border-radius: 4px;\n  font: inherit;\n  background: #ffffff;\n  color: var(--gp-ink);\n  caret-color: var(--gp-heading);\n}\ninput:focus, select:focus, textarea:focus { outline: none; border-color: var(--gp-link); box-shadow: 0 0 0 3px rgba(74, 111, 165, 0.22); }\ntextarea { min-height: 88px; resize: vertical; }\n.gp-check { display: flex; align-items: center; gap: 0.5rem; margin: 0.35rem 0; font-size: 0.95rem; min-height: 44px; }\n.gp-check input { width: 22px; height: 22px; accent-color: var(--gp-heading); }\n.gp-row { display: flex; flex-wrap: wrap; gap: 0.6rem; }\n.gp-row > * { flex: 1 1 140px; }\nfieldset { border: 0; padding: 0; margin: 0 0 1rem; min-width: 0; }\nlegend { font-size: 0.9rem; color: var(--gp-heading); margin-bottom: 0.4rem; padding: 0; }\n.gp-hint { font-size: 0.84rem; color: var(--gp-muted); margin: 0.2rem 0 0; }\n\n.gp-error { color: var(--gp-warn); font-size: 0.88rem; margin: 0.25rem 0; }\n.gp-ok { display: flex; gap: 0.6rem; align-items: flex-start; background: var(--gp-good-bg); border: 1px solid var(--gp-good-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-ok > .gp-ic { color: var(--gp-good); width: 1.4em; height: 1.4em; }\n.gp-alert { background: var(--gp-warn-bg); border: 1px solid var(--gp-warn-line); border-radius: 4px; padding: 0.8rem 1rem; margin: 0.6rem 0; }\n.gp-muted { color: var(--gp-muted); }\n.gp-loading { color: var(--gp-muted); text-align: center; padding: 1.5rem 0; }\n.gp-hidden { display: none !important; }\n.gp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.gp-center { text-align: center; }\n.gp-tag { font-size: 0.78rem; padding: 0.1rem 0.5rem; border-radius: 4px; background: var(--gp-soft); border: 1px solid var(--gp-line); color: var(--gp-muted); white-space: nowrap; }\n\n/* Status: a ringed icon and a coloured word, never colour alone. */\n.gp-chip { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.84rem; line-height: 1; white-space: nowrap; }\n.gp-chip .gp-ic { width: 1.25em; height: 1.25em; padding: 2px; border: 1.5px solid currentColor; border-radius: 999px; stroke-width: 3; }\n.gp-chip-ok { color: var(--gp-good); }\n.gp-chip-leader { color: var(--gp-heading); }\n.gp-chip-wait { color: var(--gp-wait); }\n.gp-chip-email { color: var(--gp-mail); }\n.gp-chip-bad { color: var(--gp-warn); }\n.gp-chip-neutral { color: var(--gp-muted); }\n\n/* ---------- Service Opportunities ---------- */\n.gp-filters { display: flex; gap: 0.4rem; overflow-x: auto; margin: 0 0 1rem; padding-bottom: 2px; scrollbar-width: none; }\n.gp-filters button { flex: none; margin: 0; }\n.gp-pair { display: grid; grid-template-columns: 1fr; gap: 0 1.25rem; }\n.gp-pair > .gp-section { min-width: 0; }\n@media (min-width: 720px) {\n  .gp-pair { grid-template-columns: 1fr 1fr; }\n}\n.gp-section { margin: 0 0 1.5rem; }\n.gp-section > h2 { margin-top: 0.5rem; }\n.gp-section > .gp-sub { margin: -0.4rem 0 0.6rem; font-size: 0.86rem; color: var(--gp-muted); }\na.gp-opp { display: grid; grid-template-columns: 3.6rem 1fr; gap: 0.9rem; align-items: start; }\n.gp-opp-body { min-width: 0; }\n/* Date tile: WED / 2 / Dec */\n.gp-tile { display: block; text-align: center; border-right: 1px solid var(--gp-line); padding-right: 0.6rem; line-height: 1.1; }\n.gp-tile-dow { display: block; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gp-gold-deep); }\n.gp-tile-day { display: block; font-size: 1.5rem; color: var(--gp-heading); }\n.gp-tile-mon { display: block; font-size: 0.72rem; color: var(--gp-muted); }\na.gp-offer { display: flex; align-items: center; justify-content: center; gap: 0.4rem; text-align: center; color: var(--gp-heading); padding: 0.75rem 1rem; margin: 0 0 1rem; }\n.gp-offer strong { font-weight: normal; }\n.gp-more { text-align: center; margin-top: 1.5rem; }\n\n/* ---------- Service Requests ---------- */\n.gp-lede { text-align: center; max-width: 46ch; margin: -0.5rem auto 1rem; }\n.gp-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.7rem; }\na.gp-htile { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; text-align: center; min-height: 130px; padding: 1rem 0.6rem; border: 1px solid var(--gp-line); color: var(--gp-heading); text-decoration: none; background: transparent; }\na.gp-htile:hover, a.gp-htile:focus { background: rgba(29, 53, 87, 0.03); }\n.gp-htile .gp-icon { font-size: 2.2rem; line-height: 1; color: var(--gp-gold-deep); }\n.gp-htile strong { font-weight: normal; }\n\n/* ---------- Sign up ---------- */\n.gp-signup > h2 { font-size: 1.02rem; font-weight: bold; margin: 1.25rem 0 0.4rem; padding: 0; border: 0; }\n.gp-choice { display: flex; align-items: center; gap: 0.7rem; min-height: 52px; padding: 0.5rem 0.75rem; margin: 0 0 0.4rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; background: var(--gp-card); color: var(--gp-ink); cursor: pointer; font-size: 1rem; }\n.gp-choice input { width: 22px; height: 22px; accent-color: var(--gp-heading); flex: none; margin: 0; }\n.gp-choice-t { flex: 1; min-width: 0; }\n.gp-choice-open { margin-left: auto; font-size: 0.82rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-choice-on, .gp-choice:has(input:checked) { border-color: var(--gp-heading); box-shadow: 0 0 0 1px var(--gp-heading) inset; }\n.gp-choice-off { opacity: 0.55; cursor: default; background: var(--gp-soft); }\n.gp-seg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; }\n.gp-seg2 .gp-choice { margin: 0; }\n.gp-rolenote { font-size: 0.84rem; color: var(--gp-muted); margin: -0.2rem 0 0.5rem 2.6rem; }\n\n/* ---------- Confirm and My sign-ups ---------- */\n.gp-what h3 { margin: 0; }\n.gp-result h3 { margin: 0; color: var(--gp-heading); }\n.gp-private { margin-top: 0.5rem; padding: 0.6rem 0.75rem; border-radius: 4px; background: var(--gp-gold-wash); border: 1px solid #e8dcb6; font-size: 0.92rem; }\n.gp-private .gp-ic { color: var(--gp-gold-deep); }\n\n/* ---------- Leader page (Meadow layout, Hymnal look) ---------- */\n.gp-wrap.gp-app { max-width: 560px; padding: 0 0 96px; min-height: calc(100vh - 110px); }\n.gp-signin { padding: 1.5rem 1.25rem 0; }\n.gp-appbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 0.5rem; min-height: 60px; padding: 0.5rem 0.5rem 0.5rem 1rem; background: rgba(252, 252, 250, 0.97); border-bottom: 1px solid var(--gp-heading); }\n.gp-appbar-t { flex: 1; min-width: 0; }\n.gp-appbar-t .gp-ward { margin: 0; font-size: 0.78rem; }\n.gp-appbar-t .gp-who { margin: 0; font-size: 0.75rem; color: var(--gp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-appbar h1 { font-size: 1.25rem; font-weight: normal; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-icbtn { width: 44px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 4px; border: 0; background: transparent; color: var(--gp-heading); display: inline-grid; place-items: center; flex: none; }\n.gp-icbtn:hover { background: var(--gp-soft); }\n.gp-icbtn .gp-ic { width: 1.35em; height: 1.35em; }\n.gp-pad { padding: 1rem; }\n.gp-seclabel { font-size: 1.2rem; margin: 0.4rem 0 0.6rem; padding: 0; border: 0; }\n\n/* Tabs along the bottom */\n.gp-tabs { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 15; display: flex; align-items: flex-end; background: var(--gp-paper); border-top: 1px solid var(--gp-heading); padding: 0.3rem 0.25rem calc(0.4rem + env(safe-area-inset-bottom)); }\n.gp-tabs button { position: relative; flex: 1 1 0; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; min-height: 54px; justify-content: center; border: 0; background: none; font-size: 0.72rem; color: var(--gp-muted); padding: 0.2rem 0; margin: 0; border-radius: 0; }\n.gp-tabs button .gp-ic { width: 1.45em; height: 1.45em; }\n.gp-tabs button[aria-current='page'] { color: var(--gp-heading); background: none; }\n.gp-tabs button[aria-current='page']::before { content: ''; position: absolute; top: -5px; left: 25%; right: 25%; height: 2px; background: var(--gp-heading); }\n.gp-tabs .gp-tab-new { color: var(--gp-heading); }\n.gp-plus { width: 52px; height: 52px; border-radius: 8px; background: var(--gp-button, var(--gp-heading)); color: #ffffff; display: grid; place-items: center; margin-top: -24px; border: 3px solid var(--gp-paper); }\n.gp-pip { position: absolute; top: 2px; left: calc(50% + 6px); min-width: 19px; height: 19px; border-radius: 999px; background: var(--gp-wait-bg); color: var(--gp-wait); border: 1px solid var(--gp-wait-line); font-size: 0.7rem; display: grid; place-items: center; padding: 0 4px; }\n\n/* Opportunity list */\nbutton.gp-pcard { display: block; width: 100%; text-align: left; font-size: 1rem; color: var(--gp-ink); background: transparent; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; padding: 0.85rem 0; margin: 0; }\n/* 2.10: the list this device kept, shown while the page updates (nothing on it can be pressed). */\ndiv.gp-pcard.gp-stale { display: block; color: var(--gp-ink); border-top: 1px solid var(--gp-line); padding: 0.85rem 0; opacity: 0.7; }\n.gp-updating { color: var(--gp-muted); font-size: 0.9rem; margin: 0 0 0.4rem; }\n/* 2.10: the quiet Leader sign-in link at the foot of the Service Opportunities page. */\n.gp-leader-in-wrap { text-align: center; font-size: 0.85rem; margin: 1.6rem 0 0; }\n.gp-leader-in { color: var(--gp-muted); }\nbutton.gp-pcard:hover { background: rgba(29, 53, 87, 0.03); }\n.gp-pcard-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-pcard-h strong { font-weight: normal; color: var(--gp-heading); font-size: 1.03rem; }\n.gp-st { font-size: 0.78rem; color: var(--gp-muted); white-space: nowrap; }\n.gp-st-open { color: var(--gp-good); }\n.gp-next { display: flex; align-items: center; gap: 0.4rem; margin-top: 0.35rem; font-size: 0.9rem; }\n.gp-next .gp-ic { color: var(--gp-gold-deep); }\n.gp-banner { position: relative; display: block; width: 100%; text-align: left; background: var(--gp-wait-bg); border: 1px solid var(--gp-wait-line); color: var(--gp-wait); border-radius: 4px; padding: 0.75rem 0.9rem; margin: 0 0 1rem; font-size: 1rem; }\n.gp-banner strong { font-weight: normal; }\n.gp-banner span { display: block; font-size: 0.86rem; margin-top: 0.2rem; padding-right: 1.5rem; }\n.gp-banner > .gp-ic { position: absolute; right: 0.75rem; top: 0.9rem; }\n\n/* Post screen */\n.gp-sum { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0 0 0.7rem; }\n.gp-linkrow { display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0.3rem 0.3rem 0.75rem; border: 1px solid var(--gp-line); border-radius: 4px; margin-bottom: 1rem; font-size: 0.88rem; }\n.gp-linkrow a { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.gp-linkrow button { margin: 0; }\n.gp-strip { display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.15rem 0 0.6rem; margin: 0 0 0.6rem; scrollbar-width: none; }\n.gp-strip button { flex: none; width: 62px; min-height: 64px; padding: 0.35rem 0; margin: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: var(--gp-card); color: var(--gp-heading); display: flex; flex-direction: column; align-items: center; gap: 0.05rem; line-height: 1.15; }\n.gp-strip button.gp-all { width: auto; padding: 0 0.9rem; font-size: 0.86rem; }\n.gp-strip .gp-sw-w { font-size: 0.72rem; color: var(--gp-gold-deep); text-transform: uppercase; letter-spacing: 0.05em; }\n.gp-strip .gp-sw-d { font-size: 1.2rem; }\n.gp-strip .gp-sw-m { font-size: 0.7rem; color: var(--gp-muted); }\n.gp-strip .gp-sw-f { width: 8px; height: 8px; border-radius: 999px; margin-top: 0.1rem; background: #d9a43a; }\n.gp-strip .gp-sw-f.gp-sw-ok { background: var(--gp-good); }\n.gp-strip button[aria-pressed='true'] { background: var(--gp-heading); border-color: var(--gp-heading); color: #ffffff; }\n.gp-strip button[aria-pressed='true'] .gp-sw-w, .gp-strip button[aria-pressed='true'] .gp-sw-m { color: #e8dcb6; }\n.gp-dayhead { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; border-bottom: 1px solid var(--gp-heading); padding-bottom: 0.3rem; margin: 0.8rem 0 0.4rem; }\n.gp-dayhead h2 { font-size: 1.2rem; margin: 0; padding: 0; border: 0; }\n.gp-role { margin: 0.5rem 0 0.9rem; }\n.gp-role-h { display: flex; justify-content: space-between; gap: 0.5rem; align-items: baseline; }\n.gp-role-h strong { font-weight: normal; color: var(--gp-heading); }\n.gp-role-c { font-size: 0.84rem; color: var(--gp-wait); white-space: nowrap; font-variant-numeric: tabular-nums; }\n.gp-role-c.gp-role-ok { color: var(--gp-good); }\n/* One line per person: name, status, then the buttons (Approve, Decline, Remove, Cancel this date).\n   On a phone the buttons wrap under the name. */\n.gp-person { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.6rem; padding: 0.55rem 0; border-top: 1px solid var(--gp-line); }\n.gp-person > :first-child { flex: 0 1 auto; min-width: 0; }\n.gp-bring { flex-basis: 100%; font-size: 0.84rem; color: var(--gp-muted); margin-top: -0.2rem; }\n.gp-actions { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-left: auto; max-width: 100%; }\n.gp-actions button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; white-space: nowrap; }\n@media (max-width: 559px) {\n  .gp-actions { flex-basis: 100%; margin-left: 0; }\n}\n\n/* Bottom sheet (•••) */\n.gp-scrim { position: fixed; inset: 0; background: rgba(29, 53, 87, 0.35); z-index: 30; }\n.gp-sheet { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100%); z-index: 31; background: #ffffff; border-radius: 6px 6px 0 0; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.16); padding: 0.5rem 1rem calc(1rem + env(safe-area-inset-bottom)); max-height: 92vh; overflow: auto; animation: gp-up 0.3s cubic-bezier(0.16, 1, 0.3, 1); }\n@keyframes gp-up { from { transform: translate(-50%, 100%); } to { transform: translate(-50%, 0); } }\n.gp-grab { width: 40px; height: 5px; border-radius: 5px; background: var(--gp-line-strong); margin: 0.2rem auto 0.7rem; }\n.gp-sheet h2 { font-size: 1rem; margin: 0 0 0.3rem; padding: 0; border: 0; }\n.gp-opt { display: flex; align-items: center; justify-content: flex-start; gap: 0.75rem; width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--gp-line); border-radius: 0; background: none; color: var(--gp-heading); text-align: left; padding: 0 0.25rem; margin: 0; }\n.gp-opt.gp-red { color: var(--gp-warn); }\n\n/* Six tabs (2.7 Forms): smaller labels that may wrap, so they fit a phone. */\n.gp-tabs.gp-tabs-6 button { font-size: 0.62rem; letter-spacing: -0.01em; min-width: 0; line-height: 1.15; text-align: center; hyphens: auto; }\n.gp-tabs.gp-tabs-6 .gp-plus { width: 46px; height: 46px; }\n\n/* Forms tab (2.7, decision 29): each request form with Copy link and QR code; the large code. */\n.gp-form-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem; }\n.gp-form-name { display: flex; align-items: center; gap: 0.6rem; min-width: 0; flex: 1 1 14rem; color: var(--gp-heading); }\n.gp-form-name strong { font-weight: normal; font-size: 1.02rem; overflow-wrap: anywhere; }\n.gp-form-icon { flex: none; font-size: 1.5rem; line-height: 1; }\n.gp-form-name .gp-ic { flex: none; width: 1.5rem; height: 1.5rem; color: var(--gp-gold-deep); }\n.gp-form-acts { display: flex; gap: 0.5rem; flex: none; }\n.gp-form-acts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-form-off { margin: 0; flex: 1 1 100%; font-size: 0.9rem; }\n.gp-forms-hint { border-top: 1px solid var(--gp-line); padding-top: 0.85rem; margin-top: 0; }\n.gp-qrview { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(420px, calc(100% - 2rem)); max-height: calc(100vh - 2rem); overflow: auto; z-index: 31; background: #ffffff; border-radius: 6px; box-shadow: 0 10px 30px rgba(29, 53, 87, 0.2); padding: 1rem; text-align: center; }\n.gp-qrview h2 { font-size: 1.1rem; margin: 0 0 0.6rem; padding: 0; border: 0; }\n.gp-qrbox { margin: 0 auto; width: min(300px, 100%); }\n.gp-qr { display: block; width: 100%; height: auto; image-rendering: pixelated; }\n.gp-qrlink { font-size: 0.85rem; color: var(--gp-muted); overflow-wrap: anywhere; margin: 0.5rem 0 0.8rem; }\n.gp-qracts { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }\n.gp-qracts button { margin: 0; display: inline-flex; align-items: center; gap: 0.35rem; }\n.gp-qrnote { margin-top: 0.7rem; }\n\n/* Full-screen form (New and Edit) */\n.gp-form-screen { background: var(--gp-paper); }\n.gp-blk { margin: 0 1rem 1rem; padding-top: 1rem; border-top: 1px solid var(--gp-line); }\n.gp-blk:first-of-type { border-top: 0; }\n.gp-blk > h2 { margin: 0 0 0.75rem; border: 0; padding: 0; font-size: 1.2rem; }\n.gp-segc { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--gp-soft); border: 1px solid var(--gp-line); border-radius: 4px; padding: 3px; gap: 3px; margin-bottom: 1rem; }\n.gp-segc button { min-height: 44px; margin: 0; border: 0; border-radius: 2px; background: none; font-size: 0.9rem; color: var(--gp-heading); padding: 0 0.3rem; }\n.gp-segc button[aria-checked='true'] { background: #ffffff; outline: 1px solid var(--gp-heading); color: var(--gp-heading); }\n.gp-sentence { font-size: 1.05rem; color: var(--gp-ink); margin: 0.4rem 0; }\n.gp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.3rem; margin: 0.3rem 0 0.6rem; }\n.gp-days button { min-height: 44px; margin: 0; padding: 0; border-radius: 4px; border: 1px solid var(--gp-line-strong); background: #ffffff; font-size: 0.86rem; color: var(--gp-heading); }\n.gp-days button[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-range { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }\n.gp-range label { margin-top: 0.2rem; }\n.gp-range > *, .gp-range input { min-width: 0; }\n.gp-weeks { margin-top: 0.75rem; }\n.gp-wk { margin-bottom: 0.6rem; }\n.gp-wk h3 { font-size: 0.82rem; color: var(--gp-muted); margin: 0 0 0.25rem; }\n.gp-drow { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; min-height: 48px; border-top: 1px solid var(--gp-line); gap: 0 0.5rem; }\n.gp-drow-t b { font-weight: normal; color: var(--gp-gold-deep); display: inline-block; width: 2.6rem; }\n.gp-drow.gp-off .gp-drow-t { color: #9aa3ae; text-decoration: line-through; }\n.gp-drow-r { display: inline-flex; align-items: center; gap: 0.5rem; }\n.gp-drow-own { flex-basis: 100%; margin: 0 0 0.6rem; padding: 0.4rem 0 0 0.75rem; border-left: 2px solid var(--gp-accent); }\n.gp-linkish { background: none; border: 0; padding: 0 0.25rem; margin: 0; min-height: 44px; font-size: 0.88rem; color: var(--gp-link); text-decoration: underline; text-underline-offset: 0.18em; }\n.gp-sw { position: relative; width: 50px; height: 44px; min-height: 44px; padding: 0; margin: 0; border-radius: 0; background: transparent; border: 0; flex: none; }\n.gp-sw::before { content: ''; position: absolute; top: 7px; left: 0; width: 50px; height: 30px; border-radius: 999px; background: var(--gp-line-strong); transition: background 0.2s; }\n.gp-sw::after { content: ''; position: absolute; top: 10px; left: 3px; width: 24px; height: 24px; border-radius: 999px; background: #ffffff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); transition: transform 0.2s; }\n.gp-sw[aria-checked='true']::before { background: var(--gp-good); }\n.gp-sw[aria-checked='true']::after { transform: translateX(20px); }\n.gp-cal { max-width: 360px; user-select: none; }\n.gp-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; }\n.gp-cal-head strong { color: var(--gp-heading); font-weight: normal; }\n.gp-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }\n.gp-cal-dow { font-size: 0.74rem; text-align: center; color: var(--gp-muted); padding: 0.2rem 0; }\n.gp-cal-day { position: relative; aspect-ratio: 1 / 1; min-height: 44px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; font-size: 0.92rem; color: var(--gp-ink); font-variant-numeric: tabular-nums; }\n.gp-cal-day:hover { background: var(--gp-soft); border-color: var(--gp-line); }\n.gp-cal-day.gp-past { color: #a3acb8; text-decoration: line-through; }\n.gp-cal-day.gp-today { border-color: var(--gp-accent); }\n.gp-cal-day[aria-pressed='true'] { background: var(--gp-heading); color: #ffffff; border-color: var(--gp-heading); }\n.gp-dots { position: absolute; left: 50%; bottom: 4px; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 999px; background: var(--gp-gold-deep); }\n.gp-cal-day[aria-pressed='true'] .gp-dots { background: #ffffff; }\n.gp-kdot { display: inline-block; width: 7px; height: 7px; border-radius: 999px; background: var(--gp-gold-deep); vertical-align: 0.1em; margin-right: 0.2rem; }\n.gp-rrow { padding: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-rrow:first-child { border-top: 0; padding-top: 0; }\n.gp-stepper { display: inline-flex; align-items: center; border: 1px solid var(--gp-line-strong); border-radius: 4px; overflow: hidden; }\n.gp-stepper button { width: 44px; height: 44px; margin: 0; padding: 0; border: 0; border-radius: 0; background: #ffffff; color: var(--gp-heading); font-size: 1.2rem; }\n.gp-stepper input[type='number'] { width: 3.4rem; border: 0; border-radius: 0; text-align: center; padding: 0.3rem; }\n.gp-aud-pick { display: flex; flex-wrap: wrap; gap: 0.4rem; }\n.gp-aud-pick label { display: inline-flex; align-items: center; gap: 0.45rem; margin: 0; padding: 0.35rem 0.75rem 0.35rem 0.5rem; border: 1px solid var(--gp-line-strong); border-radius: 4px; min-height: 44px; cursor: pointer; background: #ffffff; }\n.gp-aud-pick input { width: 20px; height: 20px; accent-color: var(--gp-heading); }\n.gp-savebar { position: sticky; bottom: 0; z-index: 12; display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.7rem 1rem calc(0.7rem + env(safe-area-inset-bottom)); background: rgba(252, 252, 250, 0.98); border-top: 1px solid var(--gp-heading); }\n.gp-savebar button { flex: 1 1 8rem; margin: 0; }\n.gp-errlist { margin: 0.4rem 0 0; padding-left: 1.1rem; color: var(--gp-warn); font-size: 0.88rem; }\n\n/* Waiting for approval */\n.gp-wcard { padding: 0.9rem 0; border-top: 1px solid var(--gp-line); }\n.gp-wcard ul { list-style: none; margin: 0.45rem 0 0.75rem; padding: 0; }\n.gp-wcard li { font-size: 0.9rem; padding: 0.2rem 0; }\n.gp-split { display: grid; grid-template-columns: 1.3fr 1fr; gap: 0.5rem; }\n.gp-split button { margin: 0; }\n\n/* Volunteers */\n.gp-vrow2 { display: flex; align-items: center; gap: 0.6rem; margin: 0.6rem 0 0.2rem; }\n.gp-vfilters { display: flex; gap: 0.3rem; overflow-x: auto; flex: 1; min-width: 0; scrollbar-width: none; padding-bottom: 2px; }\n.gp-vfilters button { flex: none; margin: 0; font-size: 0.84rem; padding: 0 0.75rem; }\n.gp-vsort { display: flex; align-items: center; gap: 0.35rem; color: var(--gp-muted); white-space: nowrap; flex: none; margin: 0; font-size: 0.86rem; }\n.gp-vsort select { width: auto; }\n.gp-vrow { padding: 0.65rem 0; border-top: 1px solid var(--gp-line); }\n.gp-vtop { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.55rem; }\n.gp-vname { color: var(--gp-heading); font-size: 1rem; }\n.gp-vacts { margin-left: auto; display: inline-flex; gap: 0.3rem; flex-wrap: wrap; }\n.gp-vacts button { margin: 0; padding: 0.35rem 0.8rem; font-size: 0.88rem; }\n.gp-vmeta { font-size: 0.84rem; color: var(--gp-muted); margin-top: 0.2rem; }\n.gp-vmail { color: var(--gp-ink); }\n.gp-vkids { list-style: none; margin: 0.35rem 0 0 0.9rem; padding: 0; }\n.gp-vkids li { display: flex; align-items: center; gap: 0.35rem; font-size: 0.92rem; padding: 0.15rem 0; }\n.gp-vkids .gp-ic { color: var(--gp-gold-deep); }\n@media (max-width: 559px) {\n  .gp-vrow2 { flex-direction: column; align-items: stretch; }\n  .gp-vsort { justify-content: flex-end; }\n}\n.gp-preapprove { margin-top: 1.25rem; padding-top: 0.75rem; border-top: 1px solid var(--gp-heading); }\n\n/* ---------- 2.6 meals (decision 28): category picture, meal block, progress ---------- */\n/* A fixed box, so the page doesn't jump while the picture loads. */\n.gp-pic { overflow: hidden; background: var(--gp-soft); border-radius: 4px; }\n.gp-pic img { display: block; width: 100%; height: 100%; object-fit: cover; }\n.gp-pic-top { aspect-ratio: 4 / 1; margin: 0 0 0.9rem; }\n.gp-pic-thumb { width: 72px; height: 72px; flex: none; }\n/* 2.10.2 (decision 36): the square comes from the drawing, about a fifth of the way in. */\n.gp-pic-thumb img { object-position: 20% center; }\na.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 72px; }\n@media (max-width: 400px) {\n  a.gp-opp.gp-has-pic { grid-template-columns: 3.6rem 1fr 56px; }\n  .gp-pic-thumb { width: 56px; height: 56px; }\n}\n.gp-meal { margin: 0.7rem 0; border-top: 1px solid var(--gp-line); }\n.gp-meal-row { display: grid; grid-template-columns: minmax(7.5rem, auto) 1fr; gap: 0.2rem 0.8rem; padding: 0.45rem 0; border-bottom: 1px solid var(--gp-line); font-size: 0.95rem; }\n.gp-meal-k { color: var(--gp-muted); font-size: 0.86rem; }\n.gp-meal-v { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }\n/* 2.10.2 (Sam): the Allergies row is gold, with a darker label (5.52:1) and a gold border, this block only. */\n.gp-meal-row.gp-allergy { background: #f2d884; border: 1px solid #c9a74a; border-radius: 4px; padding: 0.55rem 0.7rem; margin: 0.4rem 0; }\n.gp-allergy .gp-meal-k { display: inline-flex; align-items: center; gap: 0.35rem; color: #8a3a20; font-weight: bold; font-size: 0.92rem; }\n.gp-allergy .gp-meal-v { color: var(--gp-ink); font-weight: bold; }\n@media (max-width: 400px) {\n  .gp-meal-row { grid-template-columns: 1fr; }\n}\n.gp-progress { margin: 0.8rem 0; }\n.gp-progress > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; color: var(--gp-heading); }\n.gp-prow { display: flex; align-items: flex-start; gap: 0.6rem; min-height: 44px; padding: 0.45rem 0; border-top: 1px solid var(--gp-line); margin: 0; }\n.gp-prow input { width: 22px; height: 22px; accent-color: var(--gp-good); flex: none; margin: 0.1rem 0 0; }\n.gp-prow .gp-ic { color: var(--gp-good); flex: none; }\n.gp-prow-by { display: block; font-size: 0.82rem; color: var(--gp-muted); }\n.gp-prow-box { display: inline-block; width: 1em; height: 1em; margin: 0.25rem 0.2rem 0; border: 1.5px solid var(--gp-line-strong); border-radius: 3px; flex: none; }\n.gp-reqnote { margin: 0 1rem 0.5rem; padding: 0.7rem 0.9rem; background: var(--gp-gold-wash); border-left: 3px solid var(--gp-accent); border-radius: 4px; font-size: 0.92rem; }\n.gp-reqnote .gp-note { margin: 0; }\n.gp-showrow { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; min-height: 48px; border-top: 1px solid var(--gp-line); border-bottom: 1px solid var(--gp-line); margin: 0.6rem 0; }\n.gp-nodates { margin: 0.8rem 0; padding: 0.8rem 1rem; border: 1px dashed var(--gp-line-strong); border-radius: 4px; }\n.gp-nodates button { margin: 0.5rem 0 0; }\n\n.gp-footer {\n  position: relative;\n  z-index: 1;\n  max-width: 560px;\n  margin: 1rem auto 1.25rem;\n  padding: 0.35rem 1rem;\n  font-size: 0.78rem;\n  color: var(--gp-muted);\n  text-align: center;\n}\n.gp-footer p { margin: 0.3rem 0; }\n.gp-app ~ .gp-footer { margin-bottom: 96px; }\n\n@media (max-width: 559px) {\n  /* Phones: a shorter band, so the part above the page shows the whole picture, not just sky. */\n  body::before { height: 180px; }\n  .gp-wrap { margin-top: 140px; padding: 1.25rem 1rem 1.5rem; }\n  .gp-wrap.gp-app { margin-top: 72px; }\n  h1 { font-size: 1.4rem; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * { transition: none !important; animation: none !important; }\n}\n@media (prefers-reduced-motion: reduce) {\n  /* No turning: a still, dotted ring says the same thing. */\n  .gp-spin { animation: none; border-style: dotted; border-right-color: currentColor; }\n}\n\n/* Print: no band, no tabs or buttons, black ink. */\n@media print {\n  body { background: #ffffff; color: #000000; }\n  body::before, .gp-tabs, .gp-filters, .gp-savebar, .gp-sheet, .gp-scrim, .gp-icbtn, .gp-actions, .gp-more, button { display: none !important; }\n  .gp-wrap { margin: 0; max-width: none; box-shadow: none; background: #ffffff; padding: 0; }\n  h1, h2, h3, a, .gp-meta, .gp-muted, .gp-ward, .gp-chip, .gp-w, .gp-tile-dow, .gp-tile-day { color: #000000 !important; }\n  h2, .gp-appbar, .gp-dayhead { border-color: #000000; }\n  .gp-appbar { position: static; }\n  /* The leader page's large QR code (2.7): only the form's name, the code and its link. */\n  .gp-print-qr > * { display: none !important; }\n  .gp-print-qr > .gp-sheethost { display: block !important; }\n  .gp-print-qr .gp-qrview { position: static; transform: none; width: auto; max-height: none; box-shadow: none; padding: 2rem 0 0; }\n  .gp-print-qr .gp-qrbox { width: 9cm; }\n  .gp-print-qr .gp-qrnote { display: none !important; }\n}\n</style>\n</head>\n<body>\n<main class=\"gp-wrap\">\n  <header class=\"gp-head\">\n    <p class=\"gp-ward\">{{WARD_NAME}}</p>\n    <h1>{{PAGE_TITLE}}</h1>\n  </header>\n  <div id=\"gp-main\"><p class=\"gp-loading\">Loading…</p></div>\n</main>\n<footer class=\"gp-footer\" id=\"gp-footer\">\n  <p>This page is an independent tool made by Church members. It is not an official product of, or sponsored by, The Church of Jesus Christ of Latter-day Saints.</p>\n  <p class=\"gp-contact\">Contact: <a href=\"mailto:{{CONTACT_EMAIL}}\">{{CONTACT_EMAIL}}</a></p>\n</footer>\n<script>\n/* Service Portal page code, shared by every page (inlined by build.mjs).\n   Hub pages talk to the web app with fetch; the fallback pages served by the script itself use\n   google.script.run. Data only ever reaches the page through textContent, never as HTML. */\nvar GP = (function () {\n  'use strict';\n  var cfg = { page: '', wardName: '', webAppUrl: '', contact: '', fallback: false };\n  var GET_ACTIONS = { serve: true, post: true };\n  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];\n  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];\n  var AUDIENCES = ['Brothers', 'Sisters', 'Youth', 'Children'];\n\n  function init(c) {\n    cfg = {\n      page: c.page || '',\n      wardName: c.wardName || '',\n      webAppUrl: c.webAppUrl || '',\n      contact: c.contact || '',\n      fallback: !!c.fallback,\n    };\n    return cfg;\n  }\n\n  function config() {\n    return cfg;\n  }\n\n  // ---------- talking to the script ----------\n\n  function call(action, data) {\n    data = data || {};\n    var req = { action: action };\n    Object.keys(data).forEach(function (k) {\n      req[k] = data[k];\n    });\n    if (cfg.fallback) {\n      return new Promise(function (resolve, reject) {\n        google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).gpApi(req);\n      });\n    }\n    var opts;\n    var url = cfg.webAppUrl;\n    if (GET_ACTIONS[action]) {\n      url += '?api=' + encodeURIComponent(action) + (data.p ? '&p=' + encodeURIComponent(data.p) : '');\n      opts = { method: 'GET', redirect: 'follow' };\n    } else {\n      // A text/plain body keeps this a \"simple\" request: no preflight.\n      opts = { method: 'POST', body: JSON.stringify(req), redirect: 'follow' };\n    }\n    return fetch(url, opts).then(function (res) {\n      if (!res.ok) throw new Error('HTTP ' + res.status);\n      return res.json();\n    });\n  }\n\n  function parseHash(h) {\n    var out = {};\n    String(h || '')\n      .replace(/^#/, '')\n      .split('&')\n      .forEach(function (part) {\n        if (!part) return;\n        var i = part.indexOf('=');\n        var k = i < 0 ? part : part.slice(0, i);\n        var v = i < 0 ? '' : part.slice(i + 1);\n        try {\n          out[decodeURIComponent(k)] = decodeURIComponent(v);\n        } catch (e) {\n          out[k] = v;\n        }\n      });\n    return out;\n  }\n\n  function hash() {\n    if (cfg.fallback) {\n      return new Promise(function (resolve) {\n        google.script.url.getLocation(function (loc) {\n          resolve(parseHash(loc.hash));\n        });\n      });\n    }\n    return Promise.resolve(parseHash(window.location.hash));\n  }\n\n  /**\n   * Replaces the part of the address after # without a new history entry (2.8: the sign-in pass\n   * leaves the address bar at once). h: an object ({k: …}) or '' to remove it. The fallback page\n   * lives in Google's frame, so it asks google.script.history, keeping ?page=<this page>.\n   */\n  function setHash(h) {\n    var tail = typeof h === 'string' ? h : hashString(h);\n    try {\n      if (cfg.fallback) {\n        if (typeof google !== 'undefined' && google.script && google.script.history) google.script.history.replace(null, { page: cfg.page }, tail);\n        return;\n      }\n      var loc = window.location;\n      if (window.history && window.history.replaceState) {\n        window.history.replaceState(null, '', tail ? '#' + tail : (loc.pathname || '') + (loc.search || ''));\n      } else {\n        loc.hash = tail;\n      }\n    } catch (e) {\n      // the page still works; only the address bar keeps the old part\n    }\n  }\n\n  function hashString(h) {\n    return Object.keys(h || {})\n      .map(function (k) {\n        return k + '=' + encodeURIComponent(h[k]);\n      })\n      .join('&');\n  }\n\n  // ---------- showing a wait (2.9.2) ----------\n\n  // Every button or control that waits on the script says so (decision 33): disabled, a spinner,\n  // a working label, aria-busy and one polite live region; after 8 seconds \"still working…\". No\n  // timer ever touches the request itself.\n  var BUSY_SLOW_MS = 8000;\n  var BUSY_SLOW = ' still working…';\n  var LABELS = {\n    publish: 'Publishing…',\n    save: 'Saving…',\n    approve: 'Approving…',\n    confirm: 'Confirming…',\n    signup: 'Signing up…',\n    send: 'Sending…',\n    work: 'Working…',\n  };\n  var liveRegion = null;\n\n  /** Says text in the page's one polite live region (made on first use); '' empties it. */\n  function liveSay(text) {\n    try {\n      if (typeof document === 'undefined' || !document || !document.body || typeof document.createElement !== 'function') return;\n      if (!liveRegion || liveRegion.parentNode === null) {\n        liveRegion = document.createElement('div');\n        liveRegion.className = 'gp-sr';\n        liveRegion.setAttribute('role', 'status');\n        liveRegion.setAttribute('aria-live', 'polite');\n        document.body.appendChild(liveRegion);\n      }\n      liveRegion.textContent = text;\n    } catch (e) {\n      // the button still shows the wait; only the screen-reader line is missing\n    }\n  }\n\n  function spinner() {\n    var s = document.createElement('span');\n    s.className = 'gp-spin';\n    s.setAttribute('aria-hidden', 'true');\n    return s;\n  }\n\n  function hasTimers() {\n    return typeof setTimeout === 'function' && typeof clearTimeout === 'function';\n  }\n\n  /** True while a busy() on this control is not yet done. */\n  function isBusy(control) {\n    return !!(control && control._gpBusy);\n  }\n\n  /**\n   * Shows that control is waiting on the script; returns done(), which puts it back exactly as it\n   * was (its own label, disabled and aria-busy). done() may be called twice, or after the page\n   * replaced the control; a busy() on a control that is already busy gives a harmless done().\n   * Buttons show a spinner and the label (an icon-only button, with no text of its own, the spinner\n   * alone; the live region still says the label); a checkbox, select or switch keeps its look,\n   * with a spinner beside it.\n   */\n  function busy(control, label) {\n    var noop = function () {};\n    if (!control || control._gpBusy) return noop;\n    label = label ? String(label) : LABELS.work;\n    var tag = String(control.tagName || '').toUpperCase();\n    var type = String(control.type || (typeof control.getAttribute === 'function' ? control.getAttribute('type') : '') || '').toLowerCase();\n    var role = typeof control.getAttribute === 'function' ? control.getAttribute('role') : null;\n    var inputButton = tag === 'INPUT' && (type === 'submit' || type === 'button');\n    var relabel = (tag === 'BUTTON' && role !== 'switch') || inputButton;\n    var st = {\n      disabled: !!control.disabled,\n      aria: typeof control.getAttribute === 'function' ? control.getAttribute('aria-busy') : null,\n      nodes: null,\n      text: '',\n      value: control.value,\n      labelNode: null,\n      swapped: false,\n      side: null,\n      timer: null,\n      over: false,\n    };\n    control._gpBusy = st;\n\n    function show(text) {\n      if (inputButton) control.value = text;\n      else if (st.labelNode) st.labelNode.textContent = text;\n      liveSay(text);\n    }\n\n    try {\n      control.disabled = true;\n      control.setAttribute('aria-busy', 'true');\n      control.className = (control.className ? control.className + ' ' : '') + 'gp-busy';\n      if (relabel && !inputButton) {\n        var kids = control.childNodes || control.children || [];\n        st.nodes = Array.prototype.slice.call(kids);\n        st.text = control.textContent;\n        st.swapped = true;\n        control.textContent = '';\n        control.appendChild(spinner());\n        // An icon-only button (the ••• menu) is too small for words: the spinner alone.\n        if (String(st.text || '').trim()) {\n          st.labelNode = document.createElement('span');\n          control.appendChild(st.labelNode);\n        }\n      } else if (!relabel && control.parentNode && typeof control.parentNode.insertBefore === 'function') {\n        st.side = spinner();\n        control.parentNode.insertBefore(st.side, control.nextSibling || null);\n      }\n      show(label);\n      if (hasTimers()) {\n        st.timer = setTimeout(function () {\n          st.timer = null;\n          if (!st.over) show(label + BUSY_SLOW);\n        }, BUSY_SLOW_MS);\n      }\n    } catch (e) {\n      // a control the page can't relabel still counts as busy until done()\n    }\n\n    return function done() {\n      if (st.over) return;\n      st.over = true;\n      if (st.timer !== null && hasTimers()) clearTimeout(st.timer);\n      st.timer = null;\n      if (control._gpBusy === st) control._gpBusy = null;\n      try {\n        if (st.swapped) {\n          control.textContent = '';\n          if (st.nodes && st.nodes.length) {\n            st.nodes.forEach(function (n) {\n              control.appendChild(n);\n            });\n          } else {\n            control.textContent = st.text;\n          }\n        }\n        if (inputButton) control.value = st.value;\n        if (st.side && st.side.parentNode && typeof st.side.parentNode.removeChild === 'function') st.side.parentNode.removeChild(st.side);\n        control.disabled = st.disabled;\n        if (st.aria !== null && st.aria !== undefined) control.setAttribute('aria-busy', st.aria);\n        else if (typeof control.removeAttribute === 'function') control.removeAttribute('aria-busy');\n        else control.setAttribute('aria-busy', 'false');\n        control.className = String(control.className || '')\n          .split(' ')\n          .filter(function (c) {\n            return c && c !== 'gp-busy';\n          })\n          .join(' ');\n        if (liveRegion && (liveRegion.textContent === label || liveRegion.textContent === label + BUSY_SLOW)) liveRegion.textContent = '';\n      } catch (e) {\n        // the control left the page; nothing to put back\n      }\n    };\n  }\n\n  /**\n   * busy(control, label) around promiseFn(): done() when it settles either way, passing its answer\n   * or error through. While control is busy, a second call returns at once (undefined) without\n   * calling promiseFn, so a second click or Enter sends nothing.\n   */\n  function busyCall(control, label, promiseFn) {\n    if (isBusy(control)) return Promise.resolve(undefined);\n    var done = busy(control, label);\n    var p;\n    try {\n      p = Promise.resolve(promiseFn());\n    } catch (e) {\n      done();\n      return Promise.reject(e);\n    }\n    return p.then(\n      function (v) {\n        done();\n        return v;\n      },\n      function (e) {\n        done();\n        throw e;\n      }\n    );\n  }\n\n  // ---------- remembered on this device (2.8.2) ----------\n\n  /**\n   * A storage key of its own for this portal: prefix + a short hash (FNV-1a, base 36) of the web\n   * app address, so two portals on one hub origin never share a key.\n   */\n  function portalKey(prefix) {\n    return prefix + fingerprint(cfg.webAppUrl);\n  }\n\n  /** A short one-way fingerprint of a text (FNV-1a, 32 bits, base 36): tells texts apart, keeps none. */\n  function fingerprint(text) {\n    var s = String(text || '');\n    var h = 0x811c9dc5;\n    for (var i = 0; i < s.length; i++) {\n      h ^= s.charCodeAt(i);\n      h = Math.imul(h, 0x01000193) >>> 0;\n    }\n    return h.toString(36);\n  }\n\n  /** window.localStorage, or null when the browser blocks it (reading it can throw). */\n  function localStore() {\n    try {\n      var ls = window.localStorage;\n      return ls && typeof ls.getItem === 'function' ? ls : null;\n    } catch (e) {\n      return null;\n    }\n  }\n\n  /** The stored text, or '' when there is none or storage is blocked. Never throws. */\n  function storeGet(key) {\n    try {\n      var ls = localStore();\n      var v = ls ? ls.getItem(key) : null;\n      return typeof v === 'string' ? v : '';\n    } catch (e) {\n      return '';\n    }\n  }\n\n  /** Stores the text; true only when it reads back as written (some frames keep nothing). */\n  function storeSet(key, value) {\n    try {\n      var ls = localStore();\n      if (!ls) return false;\n      ls.setItem(key, value);\n      return ls.getItem(key) === value;\n    } catch (e) {\n      return false;\n    }\n  }\n\n  /** Removes the key; never throws. */\n  function storeRemove(key) {\n    try {\n      var ls = localStore();\n      if (ls) ls.removeItem(key);\n    } catch (e) {\n      // nothing was stored, or it can't be reached\n    }\n  }\n\n  /** Address of another portal page: hub file, or the web app's ?page= in the fallback. */\n  function pageUrl(page, h) {\n    var tail = hashString(h);\n    var base = cfg.fallback ? cfg.webAppUrl + '?page=' + page : page + '.html';\n    return base + (tail ? '#' + tail : '');\n  }\n\n  // ---------- DOM ----------\n\n  /** el('a', {href: x, class: 'y', onclick: fn}, ['text', node]) — text only via textContent. */\n  function el(tag, attrs, children) {\n    var node = document.createElement(tag);\n    Object.keys(attrs || {}).forEach(function (k) {\n      var v = attrs[k];\n      if (v === null || v === undefined || v === false) return;\n      if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);\n      else if (k === 'class') node.className = v;\n      else if (k === 'text') node.textContent = v;\n      else if (k === 'value') node.value = v;\n      else if (k === 'checked') node.checked = !!v;\n      else if (k === 'href') node.setAttribute('href', safeHref(v));\n      else node.setAttribute(k, v === true ? '' : String(v));\n    });\n    (Array.isArray(children) ? children : children === undefined ? [] : [children]).forEach(function (c) {\n      if (c === null || c === undefined || c === false) return;\n      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);\n    });\n    return node;\n  }\n\n  function safeHref(v) {\n    var s = String(v);\n    return /^(https?:|mailto:|[a-z0-9-]+\\.html|#|\\?)/i.test(s) ? s : '#';\n  }\n\n  function $(id) {\n    return document.getElementById(id);\n  }\n\n  function clear(node) {\n    node.innerHTML = '';\n    return node;\n  }\n\n  function show(node, children) {\n    clear(node);\n    (Array.isArray(children) ? children : [children]).forEach(function (c) {\n      if (c) node.appendChild(c);\n    });\n  }\n\n  function message(kind, text) {\n    return el('div', { class: kind === 'ok' ? 'gp-ok' : 'gp-alert', role: kind === 'ok' ? 'status' : 'alert' }, text);\n  }\n\n  /** Turns the footer's contact into a mail link, or hides it when there is no contact. */\n  function footer() {\n    var f = $('gp-footer');\n    if (!f) return;\n    var c = f.querySelector('.gp-contact');\n    if (c && !cfg.contact) c.className += ' gp-hidden';\n  }\n\n  /**\n   * \"Try this link instead\": the script's own page. h ({k: …}) is what goes after # (2.8.2: the\n   * leader page passes its remembered link, which is no longer in the address bar); without it,\n   * whatever is after # now. Never in the query string.\n   */\n  function unreachable(page, h) {\n    var tail = h ? hashString(h) : '';\n    var url = cfg.webAppUrl + '?page=' + page + (tail ? '#' + tail : window.location && window.location.hash ? window.location.hash : '');\n    // The address can hold a link after # (2.8.2), so the text is a label, never the address.\n    return el('div', { class: 'gp-alert', role: 'alert' }, [\n      \"Can't load right now. Try this link instead: \",\n      el('a', { href: url }, page === 'leader' ? \"Open the portal's own leader page\" : \"Open the portal's own page\"),\n    ]);\n  }\n\n  function errorText(res) {\n    return (res && res.error) || 'Something went wrong. Please try again.';\n  }\n\n  function copyText(text, button) {\n    function done() {\n      if (button) {\n        var old = button.textContent;\n        button.textContent = 'Copied';\n        setTimeout(function () {\n          button.textContent = old;\n        }, 1500);\n      }\n    }\n    if (navigator.clipboard && navigator.clipboard.writeText) {\n      navigator.clipboard.writeText(text).then(done, function () {\n        window.prompt('Copy this link:', text);\n      });\n    } else {\n      window.prompt('Copy this link:', text);\n    }\n  }\n\n  // ---------- pure helpers ----------\n\n  function isDate(s) {\n    if (typeof s !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return false;\n    var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));\n    return d.getUTCMonth() === +s.slice(5, 7) - 1 && d.getUTCDate() === +s.slice(8, 10);\n  }\n\n  function utc(s) {\n    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));\n  }\n\n  function iso(ms) {\n    var d = new Date(ms);\n    var m = d.getUTCMonth() + 1;\n    var day = d.getUTCDate();\n    return d.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** Every date from start to end (inclusive) on the given weekdays (0 = Sunday; none = all). At most 100. */\n  function expandDates(start, end, weekdays) {\n    if (!isDate(start) || !isDate(end)) return [];\n    var days = weekdays && weekdays.length ? weekdays.map(Number) : [0, 1, 2, 3, 4, 5, 6];\n    var out = [];\n    for (var t = utc(start); t <= utc(end) && out.length < 100; t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) out.push(iso(t));\n    }\n    return out;\n  }\n\n  /** A post's audiences in the fixed order (Brothers, Sisters, Youth, Children). */\n  function audiencesOf(p) {\n    var have = p.audiences || [];\n    return AUDIENCES.filter(function (a) {\n      return have.indexOf(a) >= 0;\n    });\n  }\n\n  /** 'Brothers · Sisters' (the fixed order). */\n  function audienceLine(p) {\n    return audiencesOf(p).join(' · ');\n  }\n\n  /**\n   * {Everyone: [], Brothers: [], Sisters: [], Youth: [], Children: []}, each post in exactly one\n   * group: Everyone when it has more than one audience, else its one audience (decision 23).\n   * Full posts last in each group.\n   */\n  function groupByAudience(posts) {\n    var out = { Everyone: [] };\n    AUDIENCES.forEach(function (a) {\n      out[a] = [];\n    });\n    (posts || []).forEach(function (p) {\n      var aud = audiencesOf(p);\n      if (aud.length > 1) out.Everyone.push(p);\n      else if (aud.length === 1) out[aud[0]].push(p);\n    });\n    ['Everyone'].concat(AUDIENCES).forEach(function (a) {\n      out[a] = out[a]\n        .filter(function (p) {\n          return !p.full;\n        })\n        .concat(\n          out[a].filter(function (p) {\n            return p.full;\n          })\n        );\n    });\n    return out;\n  }\n\n  /** 'Thu, Dec 3' */\n  function fmtDate(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return DAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** '6:30 PM' */\n  function fmtTime(t) {\n    if (!/^\\d{2}:\\d{2}$/.test(String(t || ''))) return '';\n    var h = +t.slice(0, 2);\n    return (h % 12 === 0 ? 12 : h % 12) + ':' + t.slice(3) + (h < 12 ? ' AM' : ' PM');\n  }\n\n  function fmtTimes(start, end) {\n    if (!start) return '';\n    return fmtTime(start) + (end ? '–' + fmtTime(end) : '');\n  }\n\n  function fillBar(filled, needed) {\n    var pct = needed ? Math.min(100, Math.round((filled / needed) * 100)) : 0;\n    return el('div', { class: 'gp-bar', role: 'img', 'aria-label': filled + ' of ' + needed + ' filled' }, [\n      el('span', { style: 'width:' + pct + '%' }),\n    ]);\n  }\n\n  // ---------- 2.5: icons, status chips, dates, the scheduler ----------\n\n  var LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];\n  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];\n  var SVG_NS = 'http://www.w3.org/2000/svg';\n\n  /** One stroke family (24 x 24): each icon is a list of [shape, attributes]. */\n  var ICONS = {\n    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],\n    clock: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 7.5V12l3 2' }]],\n    mail: [['rect', { x: 3.5, y: 5.5, width: 17, height: 13, rx: 2 }], ['path', { d: 'M4 7l8 6 8-6' }]],\n    x: [['path', { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }]],\n    shield: [['path', { d: 'M12 3.5l7 3v5.2c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.5z' }]],\n    dot: [['circle', { cx: 12, cy: 12, r: 2.5 }]],\n    plus: [['path', { d: 'M12 5v14M5 12h14' }]],\n    cal: [['rect', { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2 }], ['path', { d: 'M3.5 9.5h17M8 3v4M16 3v4' }]],\n    repeat: [['path', { d: 'M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5A3.5 3.5 0 0 1 16.5 18H5l3 3' }]],\n    users: [['circle', { cx: 9, cy: 8.5, r: 3.2 }], ['path', { d: 'M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5' }], ['circle', { cx: 17, cy: 9.5, r: 2.5 }], ['path', { d: 'M16 14.2c2.4.1 4 1.7 4.5 4.3' }]],\n    user: [['circle', { cx: 12, cy: 8.5, r: 3.5 }], ['path', { d: 'M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6' }]],\n    alert: [['path', { d: 'M12 4l9 15.5H3z' }], ['path', { d: 'M12 10v4M12 16.8v.2' }]],\n    chevR: [['path', { d: 'M9.5 6l6 6-6 6' }]],\n    chevL: [['path', { d: 'M14.5 6l-6 6 6 6' }]],\n    copy: [['rect', { x: 8.5, y: 8.5, width: 11, height: 11, rx: 2 }], ['path', { d: 'M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5' }]],\n    link: [['path', { d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1' }], ['path', { d: 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' }]],\n    edit: [['path', { d: 'M4.5 19.5l1-4 10-10a2.1 2.1 0 0 1 3 3l-10 10z' }], ['path', { d: 'M14 7l3 3' }]],\n    list: [['path', { d: 'M9 6.5h11M9 12h11M9 17.5h11' }], ['circle', { cx: 4.8, cy: 6.5, r: 0.6 }], ['circle', { cx: 4.8, cy: 12, r: 0.6 }], ['circle', { cx: 4.8, cy: 17.5, r: 0.6 }]],\n    more: [['circle', { cx: 5.5, cy: 12, r: 1 }], ['circle', { cx: 12, cy: 12, r: 1 }], ['circle', { cx: 18.5, cy: 12, r: 1 }]],\n    lock: [['rect', { x: 5, y: 10.5, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5' }]],\n    qr: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7 }], ['path', { d: 'M13.5 13.5h3v3h-3zM18 18h2.5v2.5H18z' }]],\n    print: [['path', { d: 'M7 9V3.5h10V9' }], ['rect', { x: 3.5, y: 9, width: 17, height: 8, rx: 1.5 }], ['path', { d: 'M7 14.5h10v6H7z' }]],\n    send: [['path', { d: 'M4 12l16-7.5-5.5 16-3-6.5z' }], ['path', { d: 'M11.5 14L20 4.5' }]],\n    flag: [['path', { d: 'M5.5 21V4.5' }], ['path', { d: 'M5.5 5h11l-2 4 2 4h-11' }]],\n    doc: [['path', { d: 'M6.5 3.5h7.5l4 4v13h-11.5z' }], ['path', { d: 'M14 3.5v4h4M9.5 12h5.5M9.5 15.5h5.5' }]],\n    download: [['path', { d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5' }], ['path', { d: 'M5 19.5h14' }]],\n  };\n\n  function svgNode(tag) {\n    return document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);\n  }\n\n  /** An icon as an SVG element (built node by node: nothing is parsed as HTML). */\n  function icon(name) {\n    var svg = svgNode('svg');\n    svg.setAttribute('class', 'gp-ic');\n    svg.setAttribute('viewBox', '0 0 24 24');\n    svg.setAttribute('aria-hidden', 'true');\n    svg.setAttribute('focusable', 'false');\n    (ICONS.hasOwnProperty(name) ? ICONS[name] : []).forEach(function (shape) {\n      var n = svgNode(shape[0]);\n      Object.keys(shape[1]).forEach(function (k) {\n        n.setAttribute(k, String(shape[1][k]));\n      });\n      svg.appendChild(n);\n    });\n    return svg;\n  }\n\n  /** Status: a ringed icon and a coloured word, never colour alone. */\n  var CHIPS = {\n    approved: ['ok', 'check', 'Approved'],\n    leader: ['leader', 'shield', 'Leader'],\n    needs: ['wait', 'clock', 'Needs approval'],\n    email: ['email', 'mail', 'Email not confirmed'],\n    declined: ['bad', 'x', 'Declined'],\n    revoked: ['bad', 'x', 'Revoked'],\n    confirmed: ['ok', 'check', 'Confirmed'],\n  };\n\n  /** kind: approved|leader|needs|email|declined|revoked|confirmed; anything else is a neutral chip showing word. */\n  function chip(kind, word) {\n    var c = CHIPS.hasOwnProperty(kind) ? CHIPS[kind] : ['neutral', 'dot', String(word || kind || 'Unknown')];\n    return el('span', { class: 'gp-chip gp-chip-' + c[0] }, [icon(c[1]), el('span', {}, c[2])]);\n  }\n\n  // The 2.4 volunteer enum (listVolunteers status, listPosts volunteerStatus) and today's words.\n  var ENUM_KIND = { leader: 'leader', approved: 'approved', needs_approval: 'needs', email_not_confirmed: 'email', declined: 'declined', revoked: 'revoked' };\n  var WORD_KIND = { 'Waiting-email': 'email', 'Waiting-approval': 'needs', Confirmed: 'confirmed', Approved: 'approved', Declined: 'declined', Revoked: 'revoked' };\n\n  /** The chip kind for a sign-up or a volunteer, from whatever the answer carries; '' when unknown. */\n  function signupKind(o) {\n    if (!o || typeof o !== 'object') return '';\n    if (ENUM_KIND.hasOwnProperty(o.volunteerStatus)) return ENUM_KIND[o.volunteerStatus];\n    if (o.leader === true || o.isLeader === true) return 'leader';\n    var st = o.status;\n    if (ENUM_KIND.hasOwnProperty(st)) return ENUM_KIND[st];\n    if (WORD_KIND.hasOwnProperty(st)) return WORD_KIND[st];\n    if (st === 'Pending') return o.emailConfirmed ? 'needs' : 'email';\n    return '';\n  }\n\n  /** The chip for a sign-up or volunteer; an unknown status shows its raw word. */\n  function statusChip(o) {\n    return chip(signupKind(o), o && o.status ? o.status : '');\n  }\n\n  function weekday(s) {\n    return isDate(s) ? DAYS[new Date(utc(s)).getUTCDay()] : '';\n  }\n\n  /** {dow: 'WED', day: '2', mon: 'Dec'} for the date tiles, or null. */\n  function tile(s) {\n    if (!isDate(s)) return null;\n    var d = new Date(utc(s));\n    return { dow: DAYS[d.getUTCDay()].toUpperCase(), day: String(d.getUTCDate()), mon: MONTHS[d.getUTCMonth()] };\n  }\n\n  /** 'Wednesday, December 2' */\n  function fmtLong(s) {\n    if (!isDate(s)) return String(s || '');\n    var d = new Date(utc(s));\n    return LONG_DAYS[d.getUTCDay()] + ', ' + LONG_MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();\n  }\n\n  /** Today on this device's calendar, 'YYYY-MM-DD'. */\n  function today() {\n    var d = new Date();\n    var m = d.getMonth() + 1;\n    var day = d.getDate();\n    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;\n  }\n\n  /** 'YYYY-MM' plus n months. */\n  function addMonths(ym, n) {\n    var total = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + n;\n    var y = Math.floor(total / 12);\n    var m = (total - y * 12) + 1;\n    return y + '-' + (m < 10 ? '0' : '') + m;\n  }\n\n  /** A month for the calendar: {title: 'December 2026', lead: blanks before the 1st, days: [iso…]}. */\n  function monthDays(ym) {\n    var first = utc(ym + '-01');\n    var next = utc(addMonths(ym, 1) + '-01');\n    var days = [];\n    for (var t = first; t < next; t += 86400000) days.push(iso(t));\n    return { title: LONG_MONTHS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4), lead: new Date(first).getUTCDay(), days: days };\n  }\n\n  var MAX_DATES = 60;\n\n  /**\n   * Every week: the dates on the given weekdays (0 = Sunday) from..until. {dates, all, error?}:\n   * all = every date in the range (each shown with its skip switch), dates = all minus skip.\n   */\n  function weekly(weekdays, from, until, skip) {\n    if (!isDate(from) || !isDate(until)) return { dates: [], all: [], error: 'Pick a From and an Until date.' };\n    if (utc(until) < utc(from)) return { dates: [], all: [], error: 'Until is before From.' };\n    var days = (weekdays || []).map(Number);\n    if (!days.length) return { dates: [], all: [], error: 'Pick at least one day of the week.' };\n    var all = [];\n    for (var t = utc(from); t <= utc(until); t += 86400000) {\n      if (days.indexOf(new Date(t).getUTCDay()) >= 0) {\n        all.push(iso(t));\n        if (all.length > MAX_DATES) return { dates: [], all: [], error: 'That is more than 60 dates; pick a shorter range.' };\n      }\n    }\n    var dates = all.filter(function (d) {\n      return (skip || []).indexOf(d) < 0;\n    });\n    return { dates: dates, all: all };\n  }\n\n  /** Dates grouped by week, Sunday to Saturday, in order. */\n  function byWeek(dates) {\n    var out = [];\n    var key = null;\n    (dates || []).slice().sort().forEach(function (d) {\n      var t = utc(d);\n      var k = t - new Date(t).getUTCDay() * 86400000;\n      if (k !== key) {\n        out.push([]);\n        key = k;\n      }\n      out[out.length - 1].push(d);\n    });\n    return out;\n  }\n\n  // ---------- 2.6: the category picture and the meal block (decision 28) ----------\n\n  /** A category picture in a fixed box: https only (anything else, none), decorative, lazy; a failed load hides the box. */\n  function picture(url, extra) {\n    if (typeof url !== 'string' || !/^https:\\/\\/[^\\s]/i.test(url.trim())) return null;\n    var box = el('div', { class: 'gp-pic' + (extra ? ' ' + extra : '') });\n    box.appendChild(\n      el('img', {\n        src: url.trim(),\n        alt: '',\n        loading: 'lazy',\n        onerror: function () {\n          box.className += ' gp-hidden';\n        },\n      })\n    );\n    return box;\n  }\n\n  var DROPOFF = { Regular: 'Regular drop-off — knock or ring', Quiet: 'Quiet drop-off — text on arrival' };\n\n  function mealText(v) {\n    return typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim();\n  }\n\n  /** The public meal details: Allergies first (highlighted: colour, icon and the word), blanks left out; null when empty. */\n  function mealBlock(meal) {\n    if (!meal || typeof meal !== 'object') return null;\n    var drop = mealText(meal.dropoff);\n    var fields = [\n      ['Allergies', mealText(meal.allergies), true],\n      ['Favorite foods', mealText(meal.likes)],\n      ['Serves', mealText(meal.serves)],\n      ['Drop-off window', mealText(meal.dropoffWindow)],\n      ['Drop-off', DROPOFF.hasOwnProperty(drop) ? DROPOFF[drop] : drop],\n      ['Coordinate with', mealText(meal.coordinateWith)],\n    ].filter(function (f) {\n      return f[1];\n    });\n    if (!fields.length) return null;\n    return el(\n      'div',\n      { class: 'gp-meal' },\n      fields.map(function (f) {\n        return el('div', { class: 'gp-meal-row' + (f[2] ? ' gp-allergy' : '') }, [\n          el('span', { class: 'gp-meal-k' }, f[2] ? [icon('alert'), el('span', {}, f[0])] : f[0]),\n          el('span', { class: 'gp-meal-v' }, f[1]),\n        ]);\n      })\n    );\n  }\n\n  return {\n    init: init,\n    config: config,\n    call: call,\n    busy: busy,\n    busyCall: busyCall,\n    isBusy: isBusy,\n    BUSY_SLOW_MS: BUSY_SLOW_MS,\n    LABELS: LABELS,\n    hash: hash,\n    setHash: setHash,\n    parseHash: parseHash,\n    pageUrl: pageUrl,\n    portalKey: portalKey,\n    fingerprint: fingerprint,\n    storeGet: storeGet,\n    storeSet: storeSet,\n    storeRemove: storeRemove,\n    el: el,\n    $: $,\n    clear: clear,\n    show: show,\n    message: message,\n    footer: footer,\n    unreachable: unreachable,\n    errorText: errorText,\n    copyText: copyText,\n    expandDates: expandDates,\n    groupByAudience: groupByAudience,\n    audienceLine: audienceLine,\n    fmtDate: fmtDate,\n    fmtTime: fmtTime,\n    fmtTimes: fmtTimes,\n    fillBar: fillBar,\n    isDate: isDate,\n    AUDIENCES: AUDIENCES,\n    utc: utc,\n    iso: iso,\n    icon: icon,\n    chip: chip,\n    signupKind: signupKind,\n    statusChip: statusChip,\n    weekday: weekday,\n    tile: tile,\n    fmtLong: fmtLong,\n    today: today,\n    addMonths: addMonths,\n    monthDays: monthDays,\n    sched: { weekly: weekly, byWeek: byWeek, MAX: MAX_DATES },\n    picture: picture,\n    mealBlock: mealBlock,\n  };\n})();\n</script>\n<script>\nGP.init({ page: 'me', wardName: {{WARD_NAME}}, webAppUrl: {{WEB_APP_URL}}, contact: {{CONTACT_EMAIL}}, fallback: {{FALLBACK}} });\nGP.footer();\n(function () {\n  var el = GP.el;\n  var main = GP.$('gp-main');\n  var T = '';\n\n  /** No link (or an old one): ask for a new one by email. */\n  function showRequest(error) {\n    var email = el('input', { type: 'email', id: 'gp-me-email', autocomplete: 'email', maxlength: '254' });\n    var out = el('div');\n    var button = el('button', { type: 'submit' }, 'Email me my link');\n    var form = el(\n      'form',\n      {\n        onsubmit: function (e) {\n          e.preventDefault();\n          GP.busyCall(button, GP.LABELS.send, function () {\n            return GP.call('requestMeLink', { email: email.value }).then(\n              function (res) {\n                GP.show(out, GP.message(res && res.ok ? 'ok' : 'alert', res && res.ok ? res.message : GP.errorText(res)));\n              },\n              function () {\n                GP.show(out, GP.unreachable('me'));\n              }\n            );\n          });\n        },\n      },\n      [el('label', { for: 'gp-me-email' }, 'The email you signed up with'), email, el('p', {}, [button])]\n    );\n    GP.show(main, [\n      error ? GP.message('alert', error) : null,\n      el('p', {}, 'Your sign-ups open from a personal link in your confirmation email. Type your email and we will send you a new one.'),\n      form,\n      out,\n    ]);\n  }\n\n  /** \"Wed, Dec 9, 5:30 PM–6:30 PM\" with the weekday in gold. */\n  function when(s) {\n    var wd = GP.weekday(s.date);\n    var times = s.start ? ', ' + GP.fmtTimes(s.start, s.end) : '';\n    return wd ? [el('span', { class: 'gp-w' }, wd), ', ' + GP.fmtDate(s.date).slice(5) + times] : [GP.fmtDate(s.date) + times];\n  }\n\n  function card(s, upcoming) {\n    var out = el('div');\n    var bits = [\n      el('h3', {}, [el('a', { href: s.publicUrl }, s.title)]),\n      el('p', { class: 'gp-meta' }, when(s).concat([' · ' + s.role + (s.childName ? ' · for ' + s.childName : '')])),\n    ];\n    // Coming up: Confirmed, Needs approval or Email not confirmed (an unknown word shows as it is).\n    if (upcoming) bits.push(el('p', {}, [GP.statusChip(s)]));\n    if (upcoming && GP.signupKind(s) === 'needs') bits.push(el('p', { class: 'gp-meta' }, 'A leader approves first-time volunteers. You get an email when it is done.'));\n    if (s.bringing) bits.push(el('p', { class: 'gp-meta' }, 'Bringing: ' + s.bringing));\n    if (s.privateDetails) bits.push(el('div', { class: 'gp-private gp-note' }, [GP.icon('lock'), ' ', el('strong', { style: 'font-weight:normal' }, 'Details (please keep them private): '), s.privateDetails]));\n    if (s.others && s.others.length) bits.push(el('p', { class: 'gp-meta' }, 'Also serving: ' + s.others.join(', ')));\n    if (upcoming && s.canResend) {\n      var resend = el('button', {\n        type: 'button',\n        class: 'gp-light',\n        onclick: function () {\n          GP.busyCall(resend, GP.LABELS.send, function () {\n            return GP.call('resendConfirm', { t: T, signupId: s.signupId }).then(\n              function (r) {\n                GP.show(out, GP.message(r && r.ok ? 'ok' : 'alert', r && r.ok ? r.message : GP.errorText(r)));\n              },\n              function () {\n                GP.show(out, GP.unreachable('me'));\n              }\n            );\n          });\n        },\n      }, 'Send the confirm email again');\n      bits.push(el('p', {}, [resend]));\n    }\n    if (upcoming && s.signupId) {\n      var button = el('button', {\n        type: 'button',\n        class: 'gp-danger',\n        onclick: function () {\n          if (GP.isBusy(button)) return;\n          if (!window.confirm('Cancel ' + s.role + ' on ' + GP.fmtDate(s.date) + '?')) return;\n          // The reload after cancelling is part of the same wait.\n          GP.busyCall(button, 'Cancelling…', function () {\n            return GP.call('cancelMine', { t: T, signupId: s.signupId }).then(\n              function (r) {\n                if (r && r.ok) return load(r.message);\n                GP.show(out, GP.message('alert', GP.errorText(r)));\n              },\n              function () {\n                GP.show(out, GP.unreachable('me'));\n              }\n            );\n          });\n        },\n      }, 'Cancel this sign-up');\n      bits.push(el('p', {}, [button]));\n    }\n    bits.push(out);\n    return el('div', { class: 'gp-card' }, bits);\n  }\n\n  function render(res, note) {\n    var parts = [];\n    if (note) parts.push(GP.message('ok', note));\n    parts.push(el('h2', {}, 'Coming up'));\n    if (!res.upcoming.length) parts.push(el('p', { class: 'gp-muted' }, 'Nothing coming up.'));\n    res.upcoming.forEach(function (s) {\n      parts.push(card(s, true));\n    });\n    if (res.otherWays.length) {\n      parts.push(el('h2', {}, 'Other ways to serve'));\n      res.otherWays.forEach(function (o) {\n        parts.push(el('a', { class: 'gp-card', href: o.url }, [\n          el('h3', {}, o.title),\n          el('div', { class: 'gp-fill' }, [GP.fillBar(o.filled, o.needed), el('span', { class: 'gp-count' }, o.filled + ' of ' + o.needed + ' filled')]),\n        ]));\n      });\n    }\n    if (res.past.length) {\n      parts.push(el('h2', {}, 'Past'));\n      res.past.forEach(function (s) {\n        parts.push(card(s, false));\n      });\n    }\n    GP.show(main, parts);\n  }\n\n  function load(note) {\n    return GP.call('me', { t: T }).then(\n      function (res) {\n        if (!res || !res.ok) return showRequest(GP.errorText(res));\n        render(res, note);\n      },\n      function () {\n        GP.show(main, GP.unreachable('me'));\n      }\n    );\n  }\n\n  GP.hash().then(function (h) {\n    T = h.t || '';\n    if (!T) return showRequest('');\n    load('');\n  });\n})();\n</script>\n</body>\n</html>\n"
};

var GP_HUB_SECTIONS = "<!--\n  Service Portal: the hub section (2.9: in the hub's own card style).\n  Where to paste: open the hub's index.html and paste everything from \"BEGIN\" to \"END\" near the\n  top of the page's links, before the ward's own sections (for example before \"Ward Links\"),\n  in place of any older Service Portal part.\n  The pages it links (serve.html, and leader.html from the small Leader sign-in link at its foot,\n  2.10) sit next to index.html in the hub. There is no help.html any more (2.7): request forms are\n  shared by leaders from the leader page, so delete an old help.html.\n  Look: it uses the hub page's own classes (columns, column, column-heading, card, card-top,\n  main-link, link-icon, link-label, qr-btn, tiny-url). Its few rules of its own all start with\n  .gp-svc, so nothing else on the hub page changes.\n  Christmas card: when the ward has a Christmas giving form, the part between \"BEGIN Christmas\n  card\" and \"END Christmas card\" is an \"Offer to give at Christmas\" card. It is hidden; its small\n  script shows it beside the first card only between Settings christmas_card_from and\n  christmas_card_to, by each visitor's own date. Without script it stays hidden. After the\n  giving form is remade or the dates change, make the hub files again and paste the new part.\n  QR code: each card's \"Show QR Code\" button opens the hub's existing QR pop-up, the same\n  function the hub's other cards call (openQR(title, link) here; if the hub's function has\n  another name, use that name in the button). No QR image files are needed. A hub without a\n  QR pop-up can leave each button out (from <button to </button>). While the short link is\n  not set yet there is no button; add the short link in Settings and make the hub files again.\n-->\n<!-- BEGIN Service Portal sections -->\n<style>\n  /* Service Portal hub section (2.9). Every rule starts with .gp-svc; the cards wear the hub's own styles. */\n  .gp-svc { margin-bottom: 1.6rem; }\n  .gp-svc .gp-svc-col { max-width: 460px; }\n  .gp-svc .gp-svc-cards { display: grid; grid-template-columns: 1fr; gap: 0.9rem; }\n  .gp-svc.gp-svc-two .gp-svc-col { max-width: calc(920px + 1.25rem); }\n  .gp-svc.gp-svc-two .gp-svc-cards { grid-template-columns: 1fr 1fr; gap: 1.25rem; }\n  .gp-svc [hidden] { display: none !important; }\n  .gp-svc .link-icon svg { width: 22px; height: 22px; }\n  .gp-svc .gp-leader-in-wrap { margin: 0.6rem 0 0; font-size: 0.8rem; }\n  .gp-svc .gp-leader-in { color: inherit; opacity: 0.65; text-decoration: underline; }\n  .gp-svc .card.gp-festive { background: linear-gradient(135deg, #fffaf3 0%, #fdf1ee 100%); border: 1.5px solid #e2b9b1; box-shadow: 0 2px 12px rgba(139, 30, 30, 0.12); position: relative; overflow: visible; }\n  .gp-svc .gp-festive .card-top { border-radius: 14px 14px 0 0; overflow: hidden; }\n  .gp-svc .gp-festive .main-link { color: #8b1e1e; }\n  .gp-svc .gp-festive .main-link:hover { background: rgba(255, 255, 255, 0.55); }\n  .gp-svc .gp-festive .link-icon { color: #8b1e1e; opacity: 1; }\n  .gp-svc .gp-festive .link-icon svg { stroke-width: 1.8; }\n  .gp-svc .gp-festive .gp-ribbon { stroke: #2f5d3a; }\n  .gp-svc .gp-festive .gp-season { display: block; font-size: 0.72rem; font-weight: normal; letter-spacing: 0.06em; text-transform: uppercase; color: #2f5d3a; margin-top: 0.1rem; }\n  .gp-svc .gp-festive .qr-btn { background: rgba(255, 255, 255, 0.6); color: #8b1e1e; border-left-color: #ecd0ca; }\n  .gp-svc .gp-festive .qr-btn:hover { background: #fff; color: #6d1414; }\n  .gp-svc .gp-festive .tiny-url { color: #a5706a; border-top-color: #f3dcd6; overflow-wrap: anywhere; }\n  .gp-svc .gp-festive .gp-sprig { position: absolute; top: -12px; right: 84px; z-index: 2; width: 46px; height: 22px; pointer-events: none; }\n  @media (max-width: 760px) {\n    .gp-svc .gp-svc-col, .gp-svc.gp-svc-two .gp-svc-col { max-width: 480px; }\n    .gp-svc.gp-svc-two .gp-svc-cards { grid-template-columns: 1fr; gap: 0.9rem; }\n  }\n</style>\n<div class=\"columns gp-svc\" id=\"gp-svc\">\n  <div class=\"column gp-svc-col\">\n    <div class=\"column-heading\">Service Opportunities</div>\n    <div class=\"gp-svc-cards\">\n      <div class=\"card\">\n        <div class=\"card-top\">\n          <a class=\"main-link\" href=\"serve.html\">\n            <span class=\"link-icon\" aria-hidden=\"true\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16\"/><path d=\"m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\"/><path d=\"m2 15 6 6\"/><path d=\"M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z\"/></svg></span>\n            <span class=\"link-label\">Ways to serve in {{WARD_NAME}}</span>\n          </a>\n          <button class=\"qr-btn\" type=\"button\" onclick=\"openQR('Service Opportunities','https://{{SERVE_SHORT_LINK}}')\">\n            <svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"14\" width=\"3\" height=\"3\"/><rect x=\"18\" y=\"18\" width=\"3\" height=\"3\"/></svg>\n            Show<br/>QR Code\n          </button>\n        </div>\n        <div class=\"tiny-url\">{{SERVE_SHORT_LINK}}</div>\n      </div>\n      <!-- BEGIN Christmas card (hidden; the script below shows it in season) -->\n      <div class=\"card gp-festive\" id=\"gp-svc-xmas\" hidden>\n        <svg class=\"gp-sprig\" viewBox=\"0 0 46 22\" aria-hidden=\"true\"><path d=\"M23 12 C15 4 7 4 2 9 C8 9 13 12 15 16 C17 12 20 12 23 12 Z\" fill=\"#2f5d3a\"/><path d=\"M23 12 C31 4 39 4 44 9 C38 9 33 12 31 16 C29 12 26 12 23 12 Z\" fill=\"#3d7049\"/><circle cx=\"20\" cy=\"13\" r=\"3.2\" fill=\"#b32424\"/><circle cx=\"26\" cy=\"13\" r=\"3.2\" fill=\"#c0392b\"/><circle cx=\"23\" cy=\"9\" r=\"3.2\" fill=\"#a11d1d\"/></svg>\n        <div class=\"card-top\">\n          <a class=\"main-link\" href=\"{{GIVING_LINK}}\" target=\"_blank\" rel=\"noopener\">\n            <span class=\"link-icon\" aria-hidden=\"true\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"8\" width=\"18\" height=\"4\" rx=\"1\"/><path d=\"M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7\"/><g class=\"gp-ribbon\"><path d=\"M12 8v13\"/><path d=\"M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5\"/></g></svg></span>\n            <span class=\"link-label\">Offer to give at Christmas <span class=\"gp-season\">Christmas season</span></span>\n          </a>\n          <button class=\"qr-btn\" type=\"button\" onclick=\"openQR('Offer to give at Christmas','{{GIVING_LINK}}')\">\n            <svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"14\" width=\"3\" height=\"3\"/><rect x=\"18\" y=\"18\" width=\"3\" height=\"3\"/></svg>\n            Show<br/>QR Code\n          </button>\n        </div>\n        <div class=\"tiny-url\">{{GIVING_LINK_BARE}}</div>\n      </div>\n      <script>\n        (function () {\n          // Month-day, inclusive, by the visitor's own date; the window may run past New Year.\n          var from = {{XMAS_FROM}}, to = {{XMAS_TO}};\n          var card = document.getElementById('gp-svc-xmas');\n          var wrap = document.getElementById('gp-svc');\n          if (!card || !wrap) return;\n          var d = new Date();\n          var today = (d.getMonth() + 1) * 100 + d.getDate();\n          var f = parseInt(from.replace('-', ''), 10);\n          var t = parseInt(to.replace('-', ''), 10);\n          if (f <= t ? today >= f && today <= t : today >= f || today <= t) {\n            card.hidden = false;\n            wrap.className += ' gp-svc-two';\n          }\n        })();\n      </script>\n      <!-- END Christmas card -->\n    </div>\n    <p class=\"gp-leader-in-wrap\"><a class=\"gp-leader-in\" href=\"leader.html\">Leader sign-in</a></p>\n  </div>\n</div>\n<!-- END Service Portal sections -->\n";

/** Fingerprint of this build (google-portal/build.mjs). */
var GP_BUILD = "2fd8d80c618a";
