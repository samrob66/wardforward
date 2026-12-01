-- Upgrade an EXISTING database (made from db/schema.sql before 2026-12-01's ward themes) with
-- the ward theme columns (spec docs/superpowers/specs/2026-12-01-wardforward-ward-themes-design.md).
-- New databases just use db/schema.sql. Additive only: nine nullable columns, no DEFAULT, no
-- CHECK, so every existing ward reads all-NULL = WardForward's own look, unchanged.
--
-- Production (Sam / the coordinator, after merge; docs/deploy-runbook-2026-12.md "Later deploys"):
-- take a backup FIRST, then run it once:
--   npx wrangler d1 export wardforward-db --remote --output "S:\Data\Backups\WardForward\wardforward-db-<YYYY-MM-DD>.sql"
--   npx wrangler d1 execute wardforward-db --remote --file=./db/upgrade-2026-12-ward-themes.sql
-- Local:
--   npx wrangler d1 execute wardforward-db --local --file=./db/upgrade-2026-12-ward-themes.sql
--
-- NOT re-runnable: SQLite has no "ADD COLUMN IF NOT EXISTS", so a second run fails ("duplicate
-- column name") and changes nothing more. Run it once.
ALTER TABLE wards ADD COLUMN theme_accent TEXT;
ALTER TABLE wards ADD COLUMN theme_fonts TEXT;
ALTER TABLE wards ADD COLUMN theme_band_hash TEXT;
ALTER TABLE wards ADD COLUMN theme_band_type TEXT;
ALTER TABLE wards ADD COLUMN theme_band_position TEXT;
ALTER TABLE wards ADD COLUMN theme_band_fade INTEGER;
ALTER TABLE wards ADD COLUMN theme_icon_hash TEXT;
ALTER TABLE wards ADD COLUMN theme_updated_at TEXT;
ALTER TABLE wards ADD COLUMN theme_updated_by_user_id TEXT;
