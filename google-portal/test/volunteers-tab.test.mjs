// 2.10.1 (decision 35): listVolunteers carries each volunteer's visible sign-ups (upcoming and
// past) so the Volunteers tab can open a row without another call. Same post rule as listPosts.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, addLeader } from './harness.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));
const linkFor = (gp, email) => gp.issueToken_('leader', email, '2027-01-01 00:00');
const V = 'brother.volunteer@example.test';
const BISHOP = 'bishop.example@example.test';
const PRIMARY_EDITOR = 'sister.helper@example.test'; // Primary Org editor, not ward council
const YW_EDITOR = 'sister.young@example.test'; // Young Women Org editor: sees no post here

/** Today is 2026-12-01 (the fakes' clock). Three posts: RS meals, Primary helpers, a cancelled RS post. */
function ward() {
  const gp = loadPortal({ seed: true });
  addLeader(gp, { Name: 'Sister Young', Email: YW_EDITOR, Calling: 'Young Women Secretary', Organization: 'Young Women', 'Org editor': true });
  seedPost(gp, {}, [
    { 'Slot id': 'sa', Date: '2026-12-05', Start: '17:00', Role: 'Bring a meal', Needed: 5 },
    { 'Slot id': 'sf', Date: '2026-12-05', Start: '09:00', Role: 'Breakfast', Needed: 5 },
    { 'Slot id': 'sb', Date: '2026-12-03', Start: '17:00', Role: 'Bring a meal', Needed: 5 },
    { 'Slot id': 'sc', Date: '2026-11-20', Start: '17:00', Role: 'Bring a meal', Needed: 5 },
    { 'Slot id': 'sd', Date: '2026-11-25', Start: '', Role: 'Bring a meal', Needed: 5 },
    { 'Slot id': 'se', Date: '2026-12-10', Start: '17:00', Role: 'Bring a meal', Needed: 5 },
    { 'Slot id': 'st', Date: '2026-12-01', Start: '12:00', Role: 'Lunch', Needed: 5 },
  ]);
  seedPost(gp, { 'Post id': 'p2', 'Public id': 'pubprimary', Organization: 'Primary', Category: 'children', Title: 'Primary activity helpers', 'Private details': 'Gate code 4321', 'Created by': 'sister.example@example.test' }, [
    { 'Slot id': 'c1', Date: '2026-12-04', Start: '10:00', Role: 'Helper', Needed: 5 },
    { 'Slot id': 'c2', Date: '2026-11-28', Start: '10:00', Role: 'Helper', Needed: 5 },
  ]);
  seedPost(gp, { 'Post id': 'p3', 'Public id': 'pubcancel1', Title: 'Cancelled dinner', Status: 'Cancelled' }, [{ 'Slot id': 'x1', Date: '2026-12-06', Needed: 5 }]);
  let n = 0;
  const su = (post, slot, status, extra = {}) => ({
    'Sign-up id': 'u' + String(++n).padStart(5, '0'),
    'Post id': post,
    'Slot id': slot,
    Email: V,
    Name: 'Brother Volunteer',
    'Child first name': '',
    Bringing: 'Lasagna',
    Status: status,
    'Signed up at': '2026-11-1' + (n % 10) + ' 10:00',
    ...extra,
  });
  gp.serviceTab_('Sign-ups').appendMany([
    su('p1', 'sa', 'Confirmed'),
    su('p1', 'sf', 'Confirmed'),
    su('p2', 'c1', 'Waiting-approval', { 'Child first name': ' Ana ' }),
    su('p1', 'sb', 'Confirmed'),
    su('p1', 'se', 'Waiting-email'),
    su('p1', 'st', 'Confirmed'),
    su('p1', 'sc', 'Confirmed'),
    su('p1', 'sd', 'Confirmed'),
    su('p2', 'c2', 'Confirmed'),
    // Never shown: inactive statuses, a cancelled post, a missing slot or post.
    su('p1', 'se', 'Cancelled'),
    su('p1', 'se', 'Withdrawn'),
    su('p1', 'sa', 'Lapsed'),
    su('p1', 'sb', 'Removed'),
    su('p3', 'x1', 'Confirmed'),
    su('p1', 'gone', 'Confirmed'),
    su('pgone', 'sa', 'Confirmed'),
  ]);
  gp.gpBegin_();
  return gp;
}

const itemFor = (gp, leader) => plain(gp.apiListVolunteers_({ k: linkFor(gp, leader) })).volunteers.find((v) => v.name === 'Brother Volunteer' || v.name === 'Approved Volunteer');

const MEALS = 'Meals for the Sample family';
const PRIMARY = 'Primary activity helpers';

describe('listVolunteers: each volunteer\'s visible sign-ups (2.10.1)', () => {
  it('upcoming and past, in order, active only', () => {
    const gp = ward();
    const item = itemFor(gp, BISHOP);
    expect(item.upcoming).toEqual([
      { title: MEALS, date: '2026-12-01', start: '12:00', role: 'Lunch', status: 'confirmed', child: '' },
      { title: MEALS, date: '2026-12-03', start: '17:00', role: 'Bring a meal', status: 'confirmed', child: '' },
      { title: PRIMARY, date: '2026-12-04', start: '10:00', role: 'Helper', status: 'waiting_approval', child: 'Ana' },
      { title: MEALS, date: '2026-12-05', start: '09:00', role: 'Breakfast', status: 'confirmed', child: '' },
      { title: MEALS, date: '2026-12-05', start: '17:00', role: 'Bring a meal', status: 'confirmed', child: '' },
      { title: MEALS, date: '2026-12-10', start: '17:00', role: 'Bring a meal', status: 'waiting_email', child: '' },
    ]);
    expect(item.past).toEqual([
      { title: PRIMARY, date: '2026-11-28', start: '10:00', role: 'Helper', status: 'confirmed', child: '' },
      { title: MEALS, date: '2026-11-25', start: '', role: 'Bring a meal', status: 'confirmed', child: '' },
      { title: MEALS, date: '2026-11-20', start: '17:00', role: 'Bring a meal', status: 'confirmed', child: '' },
    ]);
  });

  it('bishopric sees every post\'s sign-ups; another organization\'s Org editor sees only its own', () => {
    const gp = ward();
    const helper = itemFor(gp, PRIMARY_EDITOR);
    expect(helper.upcoming.map((s) => [s.title, s.date])).toEqual([[PRIMARY, '2026-12-04']]);
    expect(helper.past.map((s) => [s.title, s.date])).toEqual([[PRIMARY, '2026-11-28']]);
    const yw = itemFor(gp, YW_EDITOR);
    expect(yw.upcoming).toEqual([]);
    expect(yw.past).toEqual([]);
    // Every volunteer in a list that sees nothing has empty lists, never a missing key.
    for (const v of plain(gp.apiListVolunteers_({ k: linkFor(gp, YW_EDITOR) })).volunteers) {
      expect(v.upcoming).toEqual([]);
      expect(v.past).toEqual([]);
    }
  });

  it('a post the leader created is visible even outside their organization (canEditPost)', () => {
    const gp = ward();
    const ps = gp.serviceTab_('Posts');
    ps.update(ps.find('Post id', 'p1'), { 'Created by': YW_EDITOR });
    gp.gpBegin_();
    const yw = itemFor(gp, YW_EDITOR);
    expect(yw.upcoming.every((s) => s.title === MEALS)).toBe(true);
    expect(yw.upcoming.length).toBe(5);
    expect(yw.past.length).toBe(2);
  });

  it('lists carry no addresses or ids', () => {
    const gp = ward();
    for (const leader of [BISHOP, PRIMARY_EDITOR]) {
      const item = itemFor(gp, leader);
      const all = item.upcoming.concat(item.past);
      const text = JSON.stringify(all);
      expect(text).not.toContain('@');
      expect(text).not.toMatch(/u0000\d/);
      expect(text).not.toContain('123 Example Lane');
      expect(text).not.toContain('Gate code');
      expect(text).not.toContain('Lasagna');
      expect(text).not.toContain('Brother Volunteer');
      for (const e of all) expect(Object.keys(e)).toEqual(['title', 'date', 'start', 'role', 'status', 'child']);
    }
  });

  it('emails still only to approvers', () => {
    const gp = ward();
    const r = plain(gp.apiListVolunteers_({ k: linkFor(gp, PRIMARY_EDITOR) }));
    expect(r.canSeeEmails).toBe(false);
    for (const v of r.volunteers) {
      expect(Object.keys(v).sort()).toEqual(['children', 'firstSignup', 'name', 'past', 'status', 'upcoming', 'upcomingCount', 'vid']);
    }
    expect(JSON.stringify(r)).not.toContain('@example.test');
    const b = itemFor(gp, BISHOP);
    expect(b.email).toBe(V);
    expect(Array.isArray(b.actions)).toBe(true);
  });

  it('upcomingCount, firstSignup and children are unchanged', () => {
    const gp = ward();
    const item = itemFor(gp, PRIMARY_EDITOR);
    // Counted over every active upcoming sign-up with a slot, as before (cancelled post included).
    expect(item.upcomingCount).toBe(8);
    expect(item.children).toEqual(['Ana']);
  });
});
