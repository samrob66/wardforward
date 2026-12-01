// 2.10 (decision 34): counts the fake Sheets calls of the main actions, each run as its own
// execution through dispatch_ (as a page call is). Used by sheets-call-counts.test.mjs (the guard)
// and, run against the code before 2.10, for the before numbers. It uses only what both versions
// have: loadPortal, seedPost, dispatch_, issueToken_, volunteerId_ and the fakes.
//
// Counted per action, summed over every spreadsheet (Service Sheet, System Sheet, request sheets):
//   reads (getValues), writes (setValues / appendRow), deletes (deleteRow(s)), meta (getLastRow,
//   getLastColumn, getMaxRows, getSheetByName), formats (setNumberFormat), and locks (script lock
//   takes). total = reads + writes + deletes + meta + formats.

export const ACTIONS = ['leader load', 'listPosts', 'savePost publish', 'signup', 'confirm', 'decideVolunteer approve', 'post', 'post again', 'me', 'listVolunteers'];

function snapshot(gp) {
  const s = { reads: 0, writes: 0, deletes: 0, meta: 0, formats: 0 };
  for (const ss of gp.fakes.spreadsheets.values()) {
    for (const k of Object.keys(s)) s[k] += ss.counters[k] || 0;
  }
  s.locks = gp.fakes.state.lockTakes || 0;
  s.mails = gp.fakes.mail.sent.length;
  return s;
}

function diff(a, b) {
  const out = {};
  for (const k of Object.keys(a)) out[k] = b[k] - a[k];
  out.total = out.reads + out.writes + out.deletes + out.meta + out.formats;
  return out;
}

function add(a, b) {
  const out = {};
  for (const k of Object.keys(a)) out[k] = a[k] + b[k];
  return out;
}

const plain = (x) => JSON.parse(JSON.stringify(x));

/** {action: {reads, writes, deletes, meta, formats, locks, mails, total}} for the current code. */
export function measureAll(loadPortal, seedPost) {
  const gp = loadPortal({ seed: true });
  seedPost(gp, {}, [
    { 'Slot id': 'm1', Date: '2026-12-03', Needed: 3 },
    { 'Slot id': 'm2', Date: '2026-12-04', Needed: 2 },
  ]);
  seedPost(gp, { 'Post id': 'p2', 'Public id': 'pubprimary', Organization: 'Primary', Category: 'children', Title: 'Primary activity helpers', 'Created by': 'sister.helper@example.test' }, [
    { 'Slot id': 'c1', Date: '2026-12-05', Needed: 4 },
  ]);
  // Some sign-ups already there, so every read has rows.
  for (const [p, slot, email] of [
    ['pubmeals01', 'm1', 'brother.volunteer@example.test'],
    ['pubmeals01', 'm2', 'sister.volunteer@example.test'],
    ['pubprimary', 'c1', 'one@example.test'],
    ['pubprimary', 'c1', 'two@example.test'],
  ]) {
    gp.apiSignup_({ publicId: p, slotId: slot, name: 'Approved Volunteer', email, bringing: '' });
  }
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
  gp.fakes.props.set('PHASE2_WEB_AT', '2026-11-01 00:00');
  const k = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
  gp.gpBegin_();
  // One call first, as a page would have made: the cross-call cache (2.10) is warm from here on.
  gp.dispatch_('whoami', { k });
  const out = {};
  const run = (name, fn) => {
    gp.gpBegin_();
    const a = snapshot(gp);
    const res = fn();
    out[name] = out[name] ? add(out[name], diff(a, snapshot(gp))) : diff(a, snapshot(gp));
    return res;
  };
  const call = (action, data) => plain(gp.dispatch_(action, data));
  const ok = (r, what) => {
    if (!r || !r.ok) throw new Error(what + ' failed: ' + JSON.stringify(r));
    return r;
  };

  // The leader page's first screen: boot (2.10), or whoami then listPosts and waiting (before).
  if (typeof gp.apiBoot_ === 'function') {
    ok(run('leader load', () => call('boot', { k })), 'boot');
  } else {
    ok(run('leader load', () => call('whoami', { k })), 'whoami');
    ok(run('leader load', () => call('listPosts', { k })), 'listPosts');
    ok(run('leader load', () => call('waiting', { k })), 'waiting');
  }
  ok(run('listPosts', () => call('listPosts', { k })), 'listPosts');
  // 2.10.1 (decision 35): the Volunteers tab, as the bishopric (every post's sign-ups in hand).
  ok(run('listVolunteers', () => call('listVolunteers', { k })), 'listVolunteers');
  ok(
    run('savePost publish', () =>
      call('savePost', {
        k,
        mode: 'publish',
        post: {
          organization: 'Relief Society',
          category: 'meals',
          title: 'Meals for the Example family',
          audiences: ['Sisters'],
          publicNote: 'Dinners for a week.',
          privateDetails: '9 Sample Road',
          cutoffHours: '',
          slots: [
            { date: '2026-12-08', start: '17:00', end: '18:00', role: 'Bring a meal', needed: 1, roleNote: '', bringingPrompt: 'What are you bringing?' },
            { date: '2026-12-09', start: '17:00', end: '18:00', role: 'Bring a meal', needed: 1, roleNote: '', bringingPrompt: 'What are you bringing?' },
          ],
        },
      })
    ),
    'savePost'
  );
  const NEW = 'new.person@example.test';
  ok(run('signup', () => call('signup', { publicId: 'pubmeals01', slotId: 'm2', name: 'New Person', email: NEW, bringing: '' })), 'signup');
  const confirmMail = gp.fakes.mail.sent.filter((m) => m.to === NEW).pop();
  const t = /#t=([0-9a-f]{64})/.exec(confirmMail.body)[1];
  ok(run('confirm', () => call('confirm', { t })), 'confirm');
  const vid = gp.volunteerId_(NEW);
  ok(run('decideVolunteer approve', () => call('decideVolunteer', { k, vid, decision: 'approve' })), 'decideVolunteer');
  ok(run('post', () => call('post', { p: 'pubmeals01' })), 'post');
  ok(run('post again', () => call('post', { p: 'pubmeals01' })), 'post again');
  const ME = /(?:page=me|me\.html)#t=([0-9a-f]{64})/;
  const meMail = gp.fakes.mail.sent.filter((m) => m.to === NEW && ME.test(m.body)).pop();
  ok(run('me', () => call('me', { t: ME.exec(meMail.body)[1] })), 'me');
  return out;
}
