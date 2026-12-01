// 2.10 (decision 34, spec section 4.1): notices to leaders, approvers, coordinators and the family
// go through the Outbox (the ten-minute job sends them); the email the person at the page is
// waiting for is still sent at once. Test mode applies to queued notices too.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, setSetting } from './harness.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));
const tokenFrom = (text, page = '') => new RegExp(page + '[^\\s"]*#t=([0-9a-f]{64})').exec(text)[1];
const sent = (gp) => gp.fakes.mail.sent;
const outbox = (gp) => gp.fakes.system.rowsOf('Outbox');
const subjects = (list) => list.map((m) => m.subject || m.Subject);
const NEW = 'brother.new@example.test';
// Approvers of a Relief Society post: the bishopric and the Relief Society president.
const RS_APPROVERS = ['bishop.example@example.test', 'brother.clerk@example.test', 'brother.counselor@example.test', 'sister.example@example.test'];

function setup(settings = {}) {
  const gp = loadPortal({ seed: { settings } });
  seedPost(gp, { 'Family emails': 'family.one@example.test' }, [
    { 'Slot id': 'm1', Date: '2026-12-03', Needed: 1 },
    { 'Slot id': 'm2', Date: '2026-12-04', Needed: 3 },
  ]);
  sent(gp).length = 0;
  return gp;
}

const signup = (gp, over = {}) => plain(gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm2', name: 'Brother New', email: NEW, bringing: 'Soup', ...over }));

/** NEW signs up and confirms the address: waiting for approval. */
function waiting(gp, slotId = 'm2') {
  signup(gp, { slotId });
  const t = tokenFrom(sent(gp).filter((m) => m.to === NEW).at(-1).body, 'confirm');
  gp.gpBegin_();
  expect(plain(gp.apiConfirm_({ t })).ok).toBe(true);
  gp.gpBegin_();
}

describe('queued: notices nobody waits for at a page', () => {
  it('"waiting for approval" goes into the Outbox, then the ten-minute job sends it', () => {
    const gp = setup();
    signup(gp);
    // The confirm-your-address email is the volunteer's own: sent at once.
    expect(subjects(sent(gp))).toEqual(['Please confirm your email: Meals for the Sample family']);
    const t = tokenFrom(sent(gp)[0].body, 'confirm');
    sent(gp).length = 0;
    gp.gpBegin_();
    expect(plain(gp.apiConfirm_({ t })).ok).toBe(true);
    expect(sent(gp)).toEqual([]);
    const q = outbox(gp);
    expect(q.map((m) => m.To).sort()).toEqual(RS_APPROVERS);
    expect(q.every((m) => m.Status === 'Queued' && m.Priority === 'normal' && m.Subject === 'Waiting for approval: Brother New')).toBe(true);
    gp.gpTenMinute();
    expect(sent(gp).map((m) => m.to).sort()).toEqual(RS_APPROVERS);
    expect(outbox(gp)).toEqual([]);
  });

  it('"fully filled" after an approve is queued; the approved and confirmation emails go at once', () => {
    const gp = setup();
    waiting(gp, 'm1');
    gp.serviceTab_('Slots').update(gp.serviceTab_('Slots').find('Slot id', 'm2'), { Needed: 0 });
    outbox(gp).length && gp.drainOutbox_();
    sent(gp).length = 0;
    gp.gpBegin_();
    const k = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
    expect(plain(gp.apiDecide_({ k, email: NEW, decision: 'approve' })).ok).toBe(true);
    expect(subjects(sent(gp)).sort()).toEqual(["You're approved to serve: Riverbend 1st Ward (example)", "You're signed up: Meals for the Sample family"].sort());
    const q = outbox(gp);
    expect(q.filter((m) => m.Subject === 'Fully filled: Meals for the Sample family').length).toBeGreaterThan(0);
    expect(q.filter((m) => m.Subject === 'Fully filled: Meals for the Sample family').every((m) => m.Priority === 'normal' && m.Status === 'Queued')).toBe(true);
    // The family hears about the new sign-up through the Outbox too.
    expect(q.filter((m) => m.To === 'family.one@example.test').map((m) => [m.Subject, m.Priority])).toEqual([['New sign-up: Bring a meal, Thu, Dec 3 (Meals for the Sample family)', 'normal']]);
    gp.gpTenMinute();
    expect(sent(gp).filter((m) => /^Fully filled:/.test(m.subject)).length).toBe(q.filter((m) => /^Fully filled:/.test(m.Subject)).length);
  });

  it('a cancellation from My sign-ups: notices to leaders and the family are queued as high', () => {
    const gp = setup();
    signup(gp, { email: 'brother.volunteer@example.test', name: 'Brother Volunteer' });
    const ME = /(?:page=me|me\.html)#t=([0-9a-f]{64})/;
    const me = ME.exec(sent(gp).find((m) => ME.test(m.body)).body)[1];
    gp.drainOutbox_();
    sent(gp).length = 0;
    gp.gpBegin_();
    const id = gp.fakes.spreadsheet.rowsOf('Sign-ups')[0]['Sign-up id'];
    expect(plain(gp.apiCancelMine_({ t: me, signupId: id })).ok).toBe(true);
    expect(sent(gp)).toEqual([]);
    const q = outbox(gp);
    expect(q.length).toBeGreaterThan(1);
    expect(q.every((m) => m.Priority === 'high' && m.Status === 'Queued')).toBe(true);
    expect(q.some((m) => /^Cancellation:/.test(m.Subject))).toBe(true);
    expect(q.some((m) => m.To === 'family.one@example.test' && /^Cancelled:/.test(m.Subject))).toBe(true);
    gp.gpTenMinute();
    expect(sent(gp)).toHaveLength(q.length);
  });

  it('a counted sign-up on a post with Family emails: the volunteer\'s email now, the family notice queued', () => {
    const gp = setup();
    signup(gp, { email: 'brother.volunteer@example.test', name: 'Brother Volunteer' });
    expect(subjects(sent(gp))).toEqual(["You're signed up: Meals for the Sample family"]);
    expect(outbox(gp).map((m) => [m.To, m.Subject, m.Priority])).toEqual([['family.one@example.test', 'New sign-up: Bring a meal, Fri, Dec 4 (Meals for the Sample family)', 'normal']]);
  });
});

describe('immediate: the email the person is waiting for', () => {
  it('My sign-ups link, leader link and removal emails go at once', () => {
    const gp = setup();
    signup(gp, { email: 'brother.volunteer@example.test', name: 'Brother Volunteer' });
    gp.drainOutbox_();
    sent(gp).length = 0;
    gp.gpBegin_();
    gp.apiRequestMeLink_({ email: 'brother.volunteer@example.test' });
    gp.apiRequestLeaderLink_({ email: 'sister.example@example.test' });
    const k = gp.issueToken_('leader', 'sister.example@example.test', '2027-01-01 00:00');
    const id = gp.fakes.spreadsheet.rowsOf('Sign-ups')[0]['Sign-up id'];
    expect(plain(gp.apiRemoveSignup_({ k, signupId: id })).ok).toBe(true);
    expect(subjects(sent(gp))).toEqual([
      'Your sign-ups: Riverbend 1st Ward (example)',
      'Your leader link: Riverbend 1st Ward (example) Service Portal',
      'Your sign-up was removed: Meals for the Sample family',
    ]);
    // The family hears about the removal through the Outbox.
    expect(outbox(gp).map((m) => [m.To, m.Priority])).toEqual([['family.one@example.test', 'high']]);
  });
});

describe('test mode through the Outbox', () => {
  it('a queued notice is stored for the test address with [TEST for …] and drains there', () => {
    const gp = setup({ test_mail_only: 'tester@example.test' });
    signup(gp, { email: 'brother.volunteer@example.test', name: 'Brother Volunteer' });
    const q = outbox(gp);
    expect(q.map((m) => [m.To, m.Subject])).toEqual([['tester@example.test', '[TEST for family.one@example.test] New sign-up: Bring a meal, Fri, Dec 4 (Meals for the Sample family)']]);
    sent(gp).length = 0;
    gp.gpTenMinute();
    expect(sent(gp).map((m) => [m.to, m.subject])).toEqual([['tester@example.test', '[TEST for family.one@example.test] New sign-up: Bring a meal, Fri, Dec 4 (Meals for the Sample family)']]);
  });

  it('with no valid test address nothing is queued (dropped)', () => {
    const gp = setup({ test_mail_only: 'not-an-address' });
    signup(gp, { email: 'brother.volunteer@example.test', name: 'Brother Volunteer' });
    expect(outbox(gp)).toEqual([]);
    expect(sent(gp)).toEqual([]);
    expect(gp.fakes.system.rowsOf('Log').some((l) => /^test mode: not sent/.test(l.What) && String(l.Detail).includes('family.one@example.test'))).toBe(true);
  });
});
