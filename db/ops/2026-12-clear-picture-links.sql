-- One-off (production, December 2026): clear every stored Google profile picture link.
--
-- What it does: sets users.avatar_url to NULL wherever it holds a link. Since the privacy
-- follow-ups (2026-12-01) sign-in never keeps the picture link and clears a returning user's
-- old one on their next sign-in; this clears the links of people who have not signed in since.
-- The column stays (always NULL) so no schema change is needed. Nothing else changes.
--
-- When: on production, AFTER deploying the change that stops sign-in keeping the link (run
-- before it, a sign-in in between would store a link again). Safe to run more than once.
--
-- Run, from the repo folder:
--   npx wrangler d1 execute wardforward-db --remote --file=./db/ops/2026-12-clear-picture-links.sql

UPDATE users SET avatar_url = NULL WHERE avatar_url IS NOT NULL;
