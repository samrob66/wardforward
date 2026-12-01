-- One-off (production, December 2026): make the operator a ward administrator of the seeded
-- Mapleton 44th Ward (wrd_m44).
--
-- What it does: the same row that approving a ward request gives the requester (createWard in
-- src/lib/wards.ts): one ward_memberships row with role 'superadmin', which opens every space
-- of the ward. Approval writes no audit rows and no space_memberships, so neither does this.
-- If the operator already has a plain membership of wrd_m44, it becomes 'superadmin'.
--
-- When: AFTER the operator's first Google sign-in on https://app.wardforward.com (users are
-- keyed on the Google account id, so there is no row to point at before that). Before then it
-- changes nothing. Safe to run twice. It never deletes and never touches another user's row.
--
-- Run (docs/deploy-runbook-2026-12.md, step 7), from the repo folder:
--   npx wrangler d1 execute wardforward-db --remote --file=./db/ops/2026-12-m44-owner.sql

INSERT INTO ward_memberships (id, ward_id, user_id, role)
SELECT 'wm_' || lower(hex(randomblob(16))), w.id, u.id, 'superadmin'
FROM users u
JOIN wards w ON w.id = 'wrd_m44'
WHERE u.email = 'sam.roberts@wirebriar.com'
ON CONFLICT (ward_id, user_id) DO UPDATE SET role = 'superadmin';
