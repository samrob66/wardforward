// Per-ward themes (spec docs/superpowers/specs/2026-12-01-wardforward-ward-themes-design.md).
// The one module that reads and checks theme values: a ward row's theme columns become a
// WardTheme (or null = WardForward's own look) here, and nothing else turns stored or posted
// values into CSS. src/views/theme.ts renders a WardTheme.

// The theme columns a page reads with its ward row (theme_updated_at/by are audit only).
export type ThemeCols = {
  theme_accent: string | null;
  theme_fonts: string | null;
  theme_band_hash: string | null;
  theme_band_type: string | null;
  theme_band_position: string | null;
  theme_band_fade: number | null;
  theme_icon_hash: string | null;
};

const COL_NAMES = [
  'theme_accent', 'theme_fonts', 'theme_band_hash', 'theme_band_type', 'theme_band_position', 'theme_band_fade', 'theme_icon_hash',
] as const satisfies ReadonlyArray<keyof ThemeCols>;

// Added to a ward select that reads `wards` unaliased ...
export const THEME_COLS: string = COL_NAMES.join(', ');

// ... or through an alias (`JOIN wards w`), keeping the plain column names in the result row.
export function themeColsAs(alias: string): string {
  return COL_NAMES.map((c) => `${alias}.${c} AS ${c}`).join(', ');
}

export type FontPairId = 'classic' | 'elegant' | 'garamond' | 'modern' | 'friendly';
export const FONT_PAIR_IDS: readonly FontPairId[] = ['classic', 'elegant', 'garamond', 'modern', 'friendly'];

export type BandPosition = 'top' | 'center' | 'bottom';
export const BAND_POSITIONS: readonly BandPosition[] = ['top', 'center', 'bottom'];

export const BAND_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type BandType = (typeof BAND_TYPES)[number];

export const FADE_MAX = 90;

export type WardTheme = {
  wardId: string;
  accent: string | null; // '#rrggbb'
  fonts: FontPairId | null;
  band: { url: string; position: BandPosition; fade: number } | null;
  iconUrl: string | null;
};

const HEX6 = /^#[0-9a-f]{6}$/;
const HASH = /^[0-9a-f]{16}$/;

export function isFontPairId(v: unknown): v is FontPairId {
  return typeof v === 'string' && (FONT_PAIR_IDS as readonly string[]).includes(v);
}

export function isBandType(v: unknown): v is BandType {
  return typeof v === 'string' && (BAND_TYPES as readonly string[]).includes(v);
}

export function isThemeHash(v: unknown): v is string {
  return typeof v === 'string' && HASH.test(v);
}

// 0–90, whole numbers; anything else stored reads as the nearest valid value (null/NaN -> 0).
export function clampFade(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(FADE_MAX, Math.max(0, Math.round(n)));
}

export function themeFileUrl(wardId: string, kind: 'band' | 'icon', hash: string): string {
  return `/theme/${encodeURIComponent(wardId)}/${kind}/${hash}`;
}

// A ward row's theme, or null when nothing (valid) is set. A bad stored value is ignored, never
// thrown: the page falls back to WardForward's look for that part.
export function themeFor(w: { id: string } & Partial<ThemeCols>): WardTheme | null {
  const accent = typeof w.theme_accent === 'string' && HEX6.test(w.theme_accent) ? w.theme_accent : null;
  const fonts = isFontPairId(w.theme_fonts) ? w.theme_fonts : null;
  const band =
    isThemeHash(w.theme_band_hash) && isBandType(w.theme_band_type)
      ? {
          url: themeFileUrl(w.id, 'band', w.theme_band_hash),
          position: (BAND_POSITIONS as readonly string[]).includes(w.theme_band_position ?? '')
            ? (w.theme_band_position as BandPosition)
            : 'center',
          fade: clampFade(w.theme_band_fade ?? 0),
        }
      : null;
  const iconUrl = isThemeHash(w.theme_icon_hash) ? themeFileUrl(w.id, 'icon', w.theme_icon_hash) : null;
  if (!accent && !fonts && !band && !iconUrl) return null;
  return { wardId: w.id, accent, fonts, band, iconUrl };
}

// The theme columns of a row that has them (missing ones read as NULL) ...
export function pickTheme(row: Partial<ThemeCols>): ThemeCols {
  return {
    theme_accent: row.theme_accent ?? null,
    theme_fonts: row.theme_fonts ?? null,
    theme_band_hash: row.theme_band_hash ?? null,
    theme_band_type: row.theme_band_type ?? null,
    theme_band_position: row.theme_band_position ?? null,
    theme_band_fade: row.theme_band_fade ?? null,
    theme_icon_hash: row.theme_icon_hash ?? null,
  };
}

// ... and the rest of the row without them (a joined row that is mostly something else).
export function omitTheme<T extends Partial<ThemeCols>>(row: T): Omit<T, keyof ThemeCols> {
  const out: Record<string, unknown> = { ...row };
  for (const c of COL_NAMES) delete out[c];
  return out as Omit<T, keyof ThemeCols>;
}
