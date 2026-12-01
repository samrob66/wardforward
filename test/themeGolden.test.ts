// Golden files for every view a ward theme touches (plan 2026-12-01-wardforward-ward-themes,
// Task 1). Written ONCE from the code before themes existed and never regenerated (no `-u` on
// this file): a ward with no theme (every production ward after the upgrade) must render each of
// these byte for byte as before. Fixed inputs only: invented names, fixed ids, a fixed `now`.
import { describe, it, expect } from 'vitest';
import { SELF } from 'cloudflare:test';
import { env, makeWard } from './helpers';
import type { PortalData, SessionUser } from '../src/types';
import type { WardRow } from '../src/lib/wards';
import type { PostFull, PostSummary } from '../src/lib/volPosts';
import type { CategoryRow } from '../src/lib/serviceCategories';
import type { ServeSection } from '../src/lib/serve';
import type { MySignup } from '../src/lib/volSignup';
import { layout } from '../src/views/layout';
import { renderPortal } from '../src/views/portal';
import { renderPortalPrint } from '../src/views/portalprint';
import { renderServePage } from '../src/views/serve';
import { renderHelpForm, renderHelpNote, renderHelpPage } from '../src/views/help';
import { renderConfirmAction, renderPublicNote, renderPublicPost, renderSignupResult } from '../src/views/volPublic';
import { renderLinkSent, renderMine, renderMineSignedOut } from '../src/views/volMine';
import { renderUnsubConfirm } from '../src/views/invite';
import { renderWardPage } from '../src/views/pages';

const NOW = new Date('2030-03-01T12:00:00Z');
const USER: SessionUser = { id: 'usr_golden', email: 'pat.leader@example.com', name: 'Pat Leader' };

const WARD = {
  id: 'wrd_golden', name: 'Maple Grove Ward', prefix: 'mgw', unit_number: '000000', status: 'active', timezone: 'America/Denver',
} as WardRow;

const PORTAL: PortalData = {
  wardName: 'Maple Grove Ward',
  prefix: 'mgw',
  portalTitle: 'Maple Grove Ward Links',
  cards: [
    { title: 'Ward Calendar', description: null, type: 'url', destination: 'https://calendar.example.com/mgw', short_url: 'https://zippa.run/mgwCal' },
    { title: 'Bulletin', description: null, type: 'url', destination: 'https://docs.example.com/bulletin', short_url: null },
  ],
  portalUrl: 'http://localhost:8787/p/mgw',
  shareUrl: 'https://zippa.run/mgwLinks',
  sections: [
    { id: 'sec_1', title: 'Ward Links', cards: [
      { title: 'Ward Calendar', description: null, type: 'url', destination: 'https://calendar.example.com/mgw', short_url: 'https://zippa.run/mgwCal' },
    ] },
    { id: null, title: 'Links', cards: [
      { title: 'Bulletin', description: null, type: 'url', destination: 'https://docs.example.com/bulletin', short_url: null },
    ] },
  ],
  service: {
    serve: { title: 'Sign up for Service Opportunities', description: null, type: 'url', destination: 'http://localhost:8787/serve/mgw', short_url: null },
    help: { title: 'Request Help or Service', description: null, type: 'url', destination: 'http://localhost:8787/help/mgw', short_url: 'https://zippa.run/mgwHelp' },
  },
};

const CATEGORY: CategoryRow = {
  id: 'scat_golden', ward_id: 'wrd_golden', kind: 'request', slug: 'req-moving', name: 'Moving help', icon: 'truck',
  default_audiences: 'brothers', council_may_create: 0, confidential: 0, opportunity_category_id: null, position: 1,
  archived: 0, created_at: '2030-01-01 00:00:00', has_webhook: 0, webhook_tail: null,
};

const POST: PostFull = {
  id: 'vp_golden', ward_id: 'wrd_golden', space_id: 'spc_eq', public_id: 'pubgolden', category_id: 'scat_hand',
  audiences: 'brothers,sisters', title: 'Help the Example family move', public_note: 'Bring **gloves** if you have them.',
  private_details: '12 Example Lane', cancel_cutoff_hours: 24, full_notified_at: null, created_by_user_id: 'usr_golden',
  created_at: '2030-01-01 00:00:00', updated_at: '2030-01-01 00:00:00',
  org_name: 'Elders Quorum', category_name: 'Helping hand', category_icon: 'hand',
  ward: { id: 'wrd_golden', name: 'Maple Grove Ward', prefix: 'mgw', timezone: 'America/Denver' },
  dates: [
    {
      id: 'vd_1', ward_id: 'wrd_golden', post_id: 'vp_golden', date: '2030-03-10', start_time: '09:00', approval_nudged_at: null, position: 0,
      roles: [
        { id: 'vr_1', ward_id: 'wrd_golden', post_id: 'vp_golden', date_id: 'vd_1', name: 'Movers', needed: 4, start_time: '09:00', end_time: '12:00',
          note: 'Lifting boxes', bring_prompt: 'What are you bringing?', position: 0, confirmed: 2, waiting: 1 },
        { id: 'vr_2', ward_id: 'wrd_golden', post_id: 'vp_golden', date_id: 'vd_1', name: 'Lunch', needed: 1, start_time: null, end_time: null,
          note: null, bring_prompt: null, position: 1, confirmed: 1, waiting: 0 },
      ],
    },
  ],
};

const SERVE: ServeSection[] = [
  { audience: 'brothers', label: 'Brothers', entries: [
    { publicId: 'pubgolden', title: 'Help the Example family move', orgName: 'Elders Quorum', categoryName: 'Helping hand',
      categoryIcon: 'hand', when: 'Sun, Mar 10 · 9:00 AM', nextDate: '2030-03-10', confirmed: 2, needed: 4, filled: false },
  ] },
  { audience: 'youth', label: 'Youth', entries: [
    { publicId: 'pubyouth', title: 'Yard clean-up', orgName: 'Young Women', categoryName: null,
      categoryIcon: null, when: 'Sat, Mar 16', nextDate: '2030-03-16', confirmed: 3, needed: 3, filled: true },
  ] },
];

const MINE: MySignup[] = [
  { id: 'vs_1', status: 'confirmed', overLimit: false, bringing: 'a dolly', title: 'Help the Example family move', orgName: 'Elders Quorum',
    publicId: 'pubgolden', when: 'Sun, Mar 10 · 9:00 AM', date: '2030-03-10', roleName: 'Movers', upcoming: true,
    privateDetails: '12 Example Lane', otherNames: ['Alex Sample'] },
  { id: 'vs_2', status: 'confirmed', overLimit: false, bringing: null, title: 'Old service', orgName: 'Relief Society',
    publicId: 'pubold', when: 'Sat, Jan 5', date: '2030-01-05', roleName: 'Helper', upcoming: false, privateDetails: null, otherNames: [] },
];

const OTHERS: PostSummary[] = [
  { id: 'vp_o', public_id: 'pubother', title: 'Bake for the social', org_name: 'Relief Society', space_id: 'spc_rs', category_id: null,
    audiences: 'sisters', created_by_user_id: null, first_date: '2030-03-20', last_date: '2030-03-20', confirmed: 1, needed: 5, waiting: 0, short_soon: false },
];

const golden = (name: string) => `./__golden__/${name}.html`;

describe('no-theme golden files (never regenerated)', () => {
  it('layout() for a leader page', async () => {
    await expect(layout({ title: 'Ward', userEmail: USER.email, body: '<h1>Hello</h1>' })).toMatchFileSnapshot(golden('layout'));
  });

  it('renderPortal and renderPortalPrint', async () => {
    await expect(renderPortal(PORTAL)).toMatchFileSnapshot(golden('portal'));
    await expect(renderPortalPrint(PORTAL, 'letter')).toMatchFileSnapshot(golden('portal-print'));
  });

  it('renderServePage', async () => {
    await expect(
      renderServePage({ wardName: 'Maple Grove Ward', prefix: 'mgw', sections: SERVE, shareUrl: 'https://zippa.run/mgwServe', createHref: '/w/wrd_golden/vol/new' }),
    ).toMatchFileSnapshot(golden('serve'));
  });

  it('help pages', async () => {
    await expect(
      renderHelpPage({ wardName: 'Maple Grove Ward', prefix: 'mgw', categories: [CATEGORY], shareUrl: 'http://localhost:8787/help/mgw' }),
    ).toMatchFileSnapshot(golden('help-page'));
    await expect(
      renderHelpForm({
        wardName: 'Maple Grove Ward', prefix: 'mgw', category: CATEGORY, whoSees: 'The bishopric and the Elders Quorum presidency see this.',
        siteKey: '1x00000000000000000000AA', values: { name: 'Sam Sample', email: 'sam@example.com', moving_dir: 'in' }, error: 'Please try again.',
      }),
    ).toMatchFileSnapshot(golden('help-form'));
    await expect(
      renderHelpNote({ title: 'Thank you', ok: true, prefix: 'mgw', message: 'We have your request.' }),
    ).toMatchFileSnapshot(golden('help-note'));
  });

  it('public post and its result pages', async () => {
    await expect(
      renderPublicPost({
        post: POST, bringing: [{ role_id: 'vr_1', bringing: 'a dolly' }], now: NOW, siteKey: '1x00000000000000000000AA',
        publicUrl: 'http://localhost:8787/v/pubgolden', error: 'Please try again.', values: { role_id: 'vr_1', name: 'Sam Sample', email: 'sam@example.com' },
      }),
    ).toMatchFileSnapshot(golden('public-post'));
    await expect(
      renderSignupResult({ result: 'ok', postTitle: POST.title, publicId: 'pubgolden', prefix: 'mgw' }),
    ).toMatchFileSnapshot(golden('signup-result'));
    await expect(
      renderConfirmAction({
        title: 'Cancel your sign-up?', prefix: 'mgw', intro: 'Elders Quorum: Help the Example family move.', action: '/vol/cancel/tok',
        button: 'Cancel my sign-up', danger: true,
      }),
    ).toMatchFileSnapshot(golden('confirm-action'));
    await expect(
      renderPublicNote({ title: 'Cancelled', prefix: 'mgw', ok: true, message: 'Your sign-up is cancelled.' }),
    ).toMatchFileSnapshot(golden('public-note'));
  });

  it('My sign-ups pages', async () => {
    await expect(
      renderMineSignedOut({ prefix: 'mgw', wardName: 'Maple Grove Ward', siteKey: '1x00000000000000000000AA', error: 'Please try again.' }),
    ).toMatchFileSnapshot(golden('mine-signed-out'));
    await expect(renderLinkSent({ prefix: 'mgw', wardName: 'Maple Grove Ward' })).toMatchFileSnapshot(golden('link-sent'));
    await expect(
      renderMine({
        prefix: 'mgw', wardName: 'Maple Grove Ward', name: 'Sam Sample', email: 'sam@example.com', approved: true,
        signups: MINE, others: OTHERS, discordHtml: '<h2>Discord</h2>', notice: 'Cancelled.',
      }),
    ).toMatchFileSnapshot(golden('mine'));
  });

  it('unsubscribe confirm', async () => {
    await expect(renderUnsubConfirm({ wardName: 'Maple Grove Ward', action: '/unsub/tok' })).toMatchFileSnapshot(golden('unsub-confirm'));
  });

  it('ward page (superadmin)', async () => {
    await expect(
      renderWardPage({
        user: USER, ward: WARD, role: 'superadmin', joins: [], spaces: [{ id: 'spc_pub', name: 'Public', kind: 'public' }],
        invites: [], members: [{ user_id: 'usr_golden', email: USER.email, name: 'Pat Leader', role: 'superadmin', calling_title: 'Bishop' }],
        portals: [{ id: 'spc_pub', name: 'Public', kind: 'public' }], publicPortal: { id: 'spc_pub', share_url: 'https://zippa.run/mgwLinks' },
        appUrl: 'http://localhost:8787', notice: 'Saved.', showService: true,
        serviceSettings: { serve_short_url: null, help_short_url: 'https://zippa.run/mgwHelp', serve_section_on: 1, help_section_on: 1 },
      }),
    ).toMatchFileSnapshot(golden('ward-page'));
  });

  it('GET /p/<prefix> for a fresh ward', async () => {
    const w = await makeWard(env, { name: 'Golden Route Ward' });
    const res = await SELF.fetch(`http://localhost/p/${w.prefix}`);
    expect(res.status).toBe(200);
    const html = (await res.text())
      .replace(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*?<\/svg>/g, '<svg data-qr/>')
      .split(w.wardId).join('WARD_ID')
      .split(w.prefix).join('PREFIX');
    await expect(html).toMatchFileSnapshot(golden('route-portal'));
  });
});
