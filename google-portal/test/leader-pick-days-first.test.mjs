// 2.12.4 (bug fix to decision 34's Pick days default): an existing post opens its When on Once
// only when it has exactly one date; a post with no dates (e.g. Make opportunity's meals drafts,
// or any draft saved with no dates) or several dates opens on Pick days. The How often control reads Pick days, Once,
// Every week in DOM order. Invented fixtures only (the Example and Sample families).
import { describe, it, expect } from 'vitest';
import { openLeader, storage, OLD, BOOT, postOf } from './leader-dom.mjs';

const checked = (page) => page.all().find((n) => n.attrs.role === 'radio' && n.attrs['aria-checked'] === 'true');
const radios = (page) => page.all().filter((n) => n.attrs.role === 'radio' && /^how-/.test(n.attrs['data-focus'] || ''));
const cal = (page) => page.all().find((n) => n.className === 'gp-cal');
const onceInput = (page) => page.all().find((n) => n.id === 'gp-once');

const SLOT = (slotId, date) => ({ slotId, date, start: '17:00', end: '', role: 'Bring a meal', needed: 1, filled: 0, waiting: 0, roleNote: '', bringingPrompt: '' });

/** A meals draft as Make opportunity leaves it: Draft, hidden from Serve, no dates yet. */
const mealDraft = () =>
  postOf({ postId: 'pm', title: 'Meals for the Example family', category: 'meals-new-moms', status: 'Draft', fromRequest: true, firstDate: '', slots: [], signups: [], isMeal: true, showOnServe: false, progress: [] });
/** A non-meal draft from a request saved with no dates (Make opportunity itself gives one date). */
const plainDraft = () =>
  postOf({ postId: 'pr', title: 'Help the Sample family move', category: 'service-project', status: 'Draft', fromRequest: true, firstDate: '', slots: [], signups: [], meal: undefined, familyEmails: undefined });

async function openEdit(post) {
  const page = await openLeader(
    { boot: BOOT({ posts: [post] }), getPost: { ok: true, post: { ...post, publicNote: '', privateDetails: '', cutoffHours: 24 } } },
    { hash: '#k=' + OLD, store: storage() }
  );
  await page.click(page.all().find((n) => n.className === 'gp-pcard'));
  await page.menu('Edit');
  return page;
}

describe('2.12.4: When opens on Pick days unless the post has exactly one date', () => {
  it('a zero-date meal draft (from Make opportunity) opens on Pick days with the calendar shown', async () => {
    const page = await openEdit(mealDraft());
    expect(checked(page).textContent).toBe('Pick days');
    expect(checked(page).attrs['data-focus']).toBe('how-days');
    expect(cal(page)).toBeTruthy();
    expect(onceInput(page)).toBeUndefined();
  });

  it('any other draft with no dates (a non-meal one saved without its date) opens on Pick days too', async () => {
    const page = await openEdit(plainDraft());
    expect(checked(page).textContent).toBe('Pick days');
    expect(cal(page)).toBeTruthy();
  });

  it('a post with exactly one date opens on Once, with that date', async () => {
    const page = await openEdit(postOf({ slots: [SLOT('s1', '2027-02-10')], signups: [], firstDate: '2027-02-10' }));
    expect(checked(page).textContent).toBe('Once');
    expect(onceInput(page).value).toBe('2027-02-10');
  });

  it('a post with several dates opens on Pick days with all of them', async () => {
    const page = await openEdit(postOf({ slots: [SLOT('s1', '2027-02-10'), SLOT('s2', '2027-02-12'), SLOT('s3', '2027-02-14')], signups: [], firstDate: '2027-02-10' }));
    expect(checked(page).textContent).toBe('Pick days');
    const picked = page.all().filter((n) => n.className && /gp-cal-day/.test(n.className) && n.attrs['aria-pressed'] === 'true').map((n) => n.attrs['data-d']);
    expect(picked).toEqual(['2027-02-10', '2027-02-12', '2027-02-14']);
  });

  it('a new opportunity still starts on Pick days', async () => {
    const page = await openLeader({ boot: BOOT() }, { hash: '#k=' + OLD, store: storage() });
    await page.click(page.all().find((n) => n.tagName === 'nav').children.find((b) => b && /New/.test(b.textContent)));
    expect(checked(page).textContent).toBe('Pick days');
  });

  it('switching a zero-date draft to Once works: Once is checked and its date field is empty', async () => {
    const page = await openEdit(mealDraft());
    await page.click(radios(page).find((n) => n.textContent === 'Once'));
    expect(checked(page).textContent).toBe('Once');
    expect(onceInput(page).value).toBe('');
    expect(cal(page)).toBeUndefined();
  });
});

describe('2.12.4: the How often control reads Pick days, Once, Every week', () => {
  it('its radios are in that DOM order, labels unchanged, inside one radiogroup', async () => {
    const page = await openEdit(mealDraft());
    const group = page.all().find((n) => n.attrs.role === 'radiogroup' && n.attrs['aria-label'] === 'How often');
    expect(group.children.map((b) => [b.attrs['data-focus'], b.textContent])).toEqual([
      ['how-days', 'Pick days'],
      ['how-once', 'Once'],
      ['how-week', 'Every week'],
    ]);
  });

  it('the control has no arrow-key handler of its own, so keyboard order is DOM order', async () => {
    const page = await openEdit(mealDraft());
    const group = page.all().find((n) => n.attrs.role === 'radiogroup' && n.attrs['aria-label'] === 'How often');
    for (const n of [group, ...group.children]) expect(n.listeners.keydown || []).toEqual([]);
  });
});
