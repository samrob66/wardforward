// Loads the generated Code.gs (exactly what Sam pastes) into a fresh `vm` context with the
// in-memory Google fakes from fakes.mjs. Every top-level function and var is a property of the
// returned context; `ctx.fakes` holds the fake services and test controls.
import vm from 'node:vm';
import { buildCode, buildSigninCode } from '../build.mjs';
import { createFakes } from './fakes.mjs';

let script = null;
function compiled() {
  if (!script) script = new vm.Script(buildCode(), { filename: 'Code.gs' });
  return script;
}

/** Makes `new Date()` / Date.now() inside a context read __gpNowMs(). */
const FAKE_CLOCK = `(function () {
  var RealDate = Date;
  function GPDate() {
    var a = Array.prototype.slice.call(arguments);
    if (!(this instanceof GPDate)) return new RealDate(__gpNowMs()).toString();
    if (a.length === 0) return new RealDate(__gpNowMs());
    return new (Function.prototype.bind.apply(RealDate, [null].concat(a)))();
  }
  GPDate.prototype = RealDate.prototype;
  GPDate.now = function () { return __gpNowMs(); };
  GPDate.UTC = RealDate.UTC;
  GPDate.parse = RealDate.parse;
  Date = GPDate;
})();`;

/** The 64-hex secret the sign-in tests share between the two projects (invented). */
export const SIGNIN_SECRET = 'a3f1c2d4e5b6978812ab34cd56ef7890a3f1c2d4e5b6978812ab34cd56ef7890';
export const SIGNIN_URL = 'https://script.google.com/macros/s/EXAMPLESIGNIN/exec';

let signinScript = null;
/**
 * Loads the sign-in project's generated Code.gs (dist/signin/Code.gs) in a context that has ONLY
 * what that project may use: Session (the visitor's email), read-only Script Properties, Utilities
 * and HtmlService. Touching any other Google service throws (ReferenceError), and the properties
 * object has no setter. opts: {email, props, nowMs}. Returns the context; ctx.setNow(ms) moves its clock.
 */
export function loadSignin(opts = {}) {
  if (!signinScript) signinScript = new vm.Script(buildSigninCode(), { filename: 'signin/Code.gs' });
  const { globals } = createFakes();
  const props = { ...(opts.props || {}) };
  let nowMs = opts.nowMs || Date.UTC(2026, 11, 1, 17, 0, 0);
  const ctx = vm.createContext({
    Session: { getActiveUser: () => ({ getEmail: () => (opts.email === undefined ? 'bishop.example@example.test' : opts.email) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (Object.prototype.hasOwnProperty.call(props, k) ? props[k] : null) }) },
    Utilities: globals.Utilities,
    HtmlService: globals.HtmlService,
    __gpNowMs: () => nowMs,
  });
  vm.runInContext(FAKE_CLOCK, ctx);
  signinScript.runInContext(ctx);
  ctx.setNow = (ms) => {
    nowMs = ms;
  };
  ctx.props = props;
  return ctx;
}

/** True when GP_VERSION ('phase-2.9', 'phase-2.10', ...) is at least `min`, compared part by part as numbers. */
export function versionAtLeast(version, min) {
  const parts = (v) => String(v).replace(/^phase-/, '').split('.').map(Number);
  const a = parts(version);
  const b = parts(min);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x !== y) return x > y;
  }
  return true;
}

export const WARD = {
  ward_name: 'Riverbend 1st Ward (example)',
  ward_prefix: 'rb1',
  time_zone: 'America/Denver',
  contact_email: 'help@riverbend.example',
  web_app_url: 'https://script.example.test/macros/s/EXAMPLE/exec',
};

/** Invented leaders of the invented Riverbend ward. */
export const LEADERS = [
  { Name: 'Bishop Example', Email: 'bishop.example@example.test', Calling: 'Bishop', Organization: 'Bishopric', Bishopric: true, 'Ward council': true },
  { Name: 'Brother Counselor', Email: 'brother.counselor@example.test', Calling: 'First Counselor', Organization: 'Bishopric', Bishopric: true, 'Ward council': true },
  { Name: 'Brother Clerk', Email: 'brother.clerk@example.test', Calling: 'Executive Secretary', Organization: 'Bishopric', Bishopric: true, 'Ward council': true },
  { Name: 'Sister Example', Email: 'sister.example@example.test', Calling: 'Relief Society President', Organization: 'Relief Society', 'Ward council': true, 'Org editor': true },
  { Name: 'Brother Sample', Email: 'brother.sample@example.test', Calling: 'Elders Quorum President', Organization: 'Elders Quorum', 'Ward council': true, 'Org editor': true },
  { Name: 'Sister Helper', Email: 'sister.helper@example.test', Calling: 'Primary Secretary', Organization: 'Primary', 'Org editor': true },
  { Name: 'Sister Coordinator', Email: 'sister.coordinator@example.test', Calling: 'Service Coordinator', Organization: 'Relief Society', Coordinator: true },
];

/** The rest of a full bishopric (1.1: Bishopric is ticked for all five callings). */
export const MORE_BISHOPRIC = [
  { Name: 'Brother Second', Email: 'Brother.Second@example.test ', Calling: 'Second Counselor', Organization: 'Bishopric', Bishopric: true, 'Ward council': true },
  { Name: 'Brother Recorder', Email: 'brother.recorder@example.test', Calling: 'Ward Clerk', Organization: 'Bishopric', Bishopric: true },
];

export function loadPortal(opts = {}) {
  const { globals, fakes } = createFakes(opts);
  const ctx = vm.createContext({ ...globals, console, __gpNowMs: () => fakes.nowMs() });
  // Make `new Date()` / Date.now() inside the script read the fake clock.
  vm.runInContext(FAKE_CLOCK, ctx);
  compiled().runInContext(ctx);
  ctx.fakes = fakes;
  // 2.10: the script remembers Script Properties and the mail quota for one execution. A test that
  // changes them by hand (as another execution or the editor would) is seen at once.
  const forgetProps = () => {
    if (ctx.GP_MEMO_) ctx.GP_MEMO_.props = null;
  };
  const setProp = fakes.props.set.bind(fakes.props);
  const deleteProp = fakes.props.delete.bind(fakes.props);
  fakes.props.set = (k, v) => {
    const r = setProp(k, v);
    forgetProps();
    return r;
  };
  fakes.props.delete = (k) => {
    const r = deleteProp(k);
    forgetProps();
    return r;
  };
  const setQuota = fakes.setQuota;
  fakes.setQuota = (n) => {
    setQuota(n);
    if (ctx.GP_MEMO_) ctx.GP_MEMO_.quota = null;
  };
  // By default the deployed web app is this very build: its ping answers with GP_BUILD.
  fakes.state.fetch = (url) => ({ code: 200, text: JSON.stringify(String(url).includes('?api=ping') ? { ok: true, build: ctx.GP_BUILD } : { ok: true }) });
  if (opts.seed) seed(ctx, opts.seed === true ? {} : opts.seed);
  return ctx;
}

/**
 * A hand edit to the Service Sheet (or, with system, the System Sheet) as the installed onChange
 * trigger sees it (2.10): the cross-call cache forgets that spreadsheet, and the memo is cleared.
 */
export function handEdited(ctx, system = false) {
  ctx.gpOnSheetChange({ source: system ? ctx.fakes.system : ctx.fakes.spreadsheet });
  ctx.gpBegin_();
}

/** Sets one Settings value (row by Key) by hand and clears the per-execution memo. */
export function setSetting(ctx, key, value) {
  const sh = ctx.fakes.spreadsheet.getSheetByName('Settings');
  const data = sh.getRange(1, 1, sh.getLastRow(), 2).getValues();
  const i = data.findIndex((r) => r[0] === key);
  if (i < 0) throw new Error('no setting ' + key);
  sh.getRange(i + 1, 2).setValue(value);
  handEdited(ctx);
}

export function addLeader(ctx, leader) {
  ctx.serviceTab_('Leaders').append(leader);
  ctx.gpBegin_();
}

/**
 * Writes a post and its slots straight into the tabs. post: Posts columns (defaults filled in);
 * slots: Slots columns. Returns {post, slots}.
 */
export function seedPost(ctx, post = {}, slots = []) {
  const p = {
    'Post id': 'p1',
    'Public id': 'pubmeals01',
    Organization: 'Relief Society',
    Category: 'meals',
    Title: 'Meals for the Sample family',
    Audiences: 'Sisters, Brothers',
    'Public note': 'Dinner drop-off for a family with a new baby.',
    'Private details': '123 Example Lane',
    'Cancel cutoff hours': 24,
    Status: 'Open',
    'Created by': 'sister.example@example.test',
    'Created at': '2026-11-30 09:00',
    'Last changed by': 'Sister Example',
    'Last changed at': '2026-11-30 09:00',
    ...post,
  };
  ctx.serviceTab_('Posts').append(p);
  const ss = slots.map((s, i) => ({
    'Slot id': `${p['Post id']}-s${i + 1}`,
    'Post id': p['Post id'],
    Date: '2026-12-03',
    Start: '17:00',
    End: '18:00',
    Role: 'Bring a meal',
    Needed: 1,
    'Role note': '',
    'Bringing prompt': 'What are you bringing?',
    Filled: 0,
    Waiting: 0,
    ...s,
  }));
  ctx.serviceTab_('Slots').appendMany(ss);
  ctx.gpBegin_();
  return { post: p, slots: ss };
}

/**
 * Volunteers the phase 1 tests sign up with, already approved (phase 2 makes a new address wait
 * for its email click and a leader's approval). Phase 2 tests use other addresses.
 */
export const APPROVED_VOLUNTEERS = [
  'brother.volunteer@example.test',
  'sister.volunteer@example.test',
  'sister.other@example.test',
  'one@example.test',
  'two@example.test',
  'three@example.test',
  'first@example.test',
  'fresh@example.test',
  'a@example.test',
];

/** Adds Approved Volunteers rows (as if a leader had approved them). */
export function approveVolunteers(ctx, emails) {
  ctx.serviceTab_('Volunteers').appendMany(
    emails.map((e) => ({ Email: e, Name: 'Approved Volunteer', Status: 'Approved', 'Decided by': 'Bishop Example', 'Decided at': '2026-11-20 10:00', 'First post': 'p1', 'Email confirmed at': '2026-11-19 10:00' }))
  );
  ctx.gpBegin_();
}

function seed(ctx, { settings = {}, leaders = LEADERS, approved = APPROVED_VOLUNTEERS } = {}) {
  ctx.gpEnsureTabs_(ctx.fakes.spreadsheet);
  ctx.gpEnsureSystemTabs_(ctx.fakes.system);
  ctx.gpBegin_();
  for (const [k, v] of Object.entries({ ...WARD, ...settings })) setSetting(ctx, k, v);
  for (const l of leaders) addLeader(ctx, l);
  if (approved.length) approveVolunteers(ctx, approved);
  ctx.gpBegin_();
}
