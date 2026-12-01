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

// The R2 key of a ward's theme picture: always under the ward's own prefix.
export function themeObjectKey(wardId: string, kind: 'band' | 'icon', hash: string): string {
  return `themes/${wardId}/${kind}-${hash}`;
}

export function themeFileUrl(wardId: string, kind: 'band' | 'icon', hash: string): string {
  return `/theme/${encodeURIComponent(wardId)}/${kind}/${hash}`;
}

// A ward row's theme, or null when nothing (valid) is set. A bad stored value is ignored, never
// thrown: the page falls back to WardForward's look for that part.
export function themeFor(w: { id: string } & Partial<ThemeCols>): WardTheme | null {
  const accent =
    typeof w.theme_accent === 'string' && HEX6.test(w.theme_accent) && accentError(w.theme_accent) === null ? w.theme_accent : null;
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

// A leader page's top-bar accent: the ward's checked accent, or null (WardForward's navy).
export function wardAccent(w: { id: string } & Partial<ThemeCols>): string | null {
  return themeFor(w)?.accent ?? null;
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

// ---------------------------------------------------------------- colour

// '#rgb', 'rgb', '#rrggbb' or 'rrggbb' (any case, trimmed) -> '#rrggbb' lowercase; else null.
// The only way a typed colour reaches the database (and so CSS).
export function parseHexColor(input: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(input ?? '').trim());
  if (!m) return null;
  const h = m[1]!.toLowerCase();
  return '#' + (h.length === 3 ? h.split('').map((c) => c + c).join('') : h);
}

function luminance(hex: string): number {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = ch.map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

// WCAG 2.x contrast ratio of two '#rrggbb' colours (1 to 21).
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export const ACCENT_MIN_CONTRAST = 4.5;
export const ACCENT_TOO_LIGHT = 'That colour is too light to read on white. Pick a darker one (it needs 4.5:1 contrast).';

// The accent is used for links and headings on white cards, so it must read on white.
export function accentError(hex: string): string | null {
  return contrastRatio(hex, '#ffffff') >= ACCENT_MIN_CONTRAST ? null : ACCENT_TOO_LIGHT;
}

// Text on an accent background (buttons, the top bar): white or near-black, whichever reads better.
export function readableOn(hex: string): '#ffffff' | '#1a1a1a' {
  return contrastRatio('#ffffff', hex) >= contrastRatio('#1a1a1a', hex) ? '#ffffff' : '#1a1a1a';
}

// ---------------------------------------------------------------- fonts

// Self-hosted woff2 files in public/assets/fonts/ (all SIL OFL 1.1, latin subset, from the
// @fontsource packages; public/assets/fonts/LICENSES.md). No page loads a font from any other site.
export interface FontPair {
  label: string;
  heading: { family: string; file: string; weight: number };
  body: { family: string; files: { file: string; weight: number }[] };
  fallback: string;
}

const SERIF = 'Georgia, serif';
const SANS = 'system-ui, sans-serif';

export const FONT_PAIRS: Record<FontPairId, FontPair> = {
  classic: {
    label: 'Classic (Gelasio, close to Georgia)',
    heading: { family: 'Gelasio', file: 'gelasio-700.woff2', weight: 700 },
    body: { family: 'Gelasio', files: [{ file: 'gelasio-400.woff2', weight: 400 }, { file: 'gelasio-700.woff2', weight: 700 }] },
    fallback: SERIF,
  },
  elegant: {
    label: 'Elegant (Playfair Display headings, Source Serif text)',
    heading: { family: 'Playfair Display', file: 'playfair-display-700.woff2', weight: 700 },
    body: {
      family: 'Source Serif 4',
      files: [{ file: 'source-serif-4-400.woff2', weight: 400 }, { file: 'source-serif-4-700.woff2', weight: 700 }],
    },
    fallback: SERIF,
  },
  garamond: {
    label: 'Garamond (Cormorant Garamond headings, EB Garamond text)',
    heading: { family: 'Cormorant Garamond', file: 'cormorant-garamond-700.woff2', weight: 700 },
    body: {
      family: 'EB Garamond',
      files: [{ file: 'eb-garamond-400.woff2', weight: 400 }, { file: 'eb-garamond-700.woff2', weight: 700 }],
    },
    fallback: SERIF,
  },
  modern: {
    label: 'Modern (Montserrat headings, Inter text)',
    heading: { family: 'Montserrat', file: 'montserrat-700.woff2', weight: 700 },
    body: { family: 'Inter', files: [{ file: 'inter-400.woff2', weight: 400 }, { file: 'inter-700.woff2', weight: 700 }] },
    fallback: SANS,
  },
  friendly: {
    label: 'Friendly (Nunito headings, Nunito Sans text)',
    heading: { family: 'Nunito', file: 'nunito-800.woff2', weight: 800 },
    body: {
      family: 'Nunito Sans',
      files: [{ file: 'nunito-sans-400.woff2', weight: 400 }, { file: 'nunito-sans-700.woff2', weight: 700 }],
    },
    fallback: SANS,
  },
};

// Every font file name the pairs use (each must exist in public/assets/fonts/).
export function fontFiles(): string[] {
  const out = new Set<string>();
  for (const p of Object.values(FONT_PAIRS)) {
    out.add(p.heading.file);
    for (const f of p.body.files) out.add(f.file);
  }
  return [...out].sort();
}

// ---------------------------------------------------------------- the Theme form

export type PictureChoice =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'new'; type: string; bytes: Uint8Array; hash: string };

export interface ThemeChoice {
  accent: string | null;
  fonts: FontPairId | null;
  position: BandPosition;
  fade: number;
  band: PictureChoice;
  icon: PictureChoice;
}

export const MSG_NOT_HEX = 'That colour isn’t a hex colour like #1d5c3a.';
export const MSG_FONTS = 'Pick one of the font choices.';
export const MSG_POSITION = 'Pick top, center or bottom for the band picture.';
export const MSG_FADE = 'The fade must be a whole number from 0 to 90.';

function field(b: Record<string, unknown>, name: string): string {
  const v = b[name];
  return typeof v === 'string' ? v : '';
}

async function pictureChoice(b: Record<string, unknown>, kind: 'band' | 'icon'): Promise<PictureChoice | { error: string }> {
  const f = b[kind];
  // An empty file input (nothing chosen) arrives as a 0-byte File, or not at all.
  if (f instanceof File && f.size > 0) {
    const c = await checkUpload(kind, f);
    return c.ok ? { kind: 'new', type: c.type, bytes: c.bytes, hash: c.hash } : { error: c.error };
  }
  return field(b, `${kind}_remove`) === '1' ? { kind: 'remove' } : { kind: 'keep' };
}

// Every field of the Theme form (save and preview), checked before anything is written. Blank
// accent / WardForward's fonts = NULL; blank position = center; blank fade = 0.
export async function parseThemeForm(b: Record<string, unknown>): Promise<{ ok: true; choice: ThemeChoice } | { ok: false; error: string }> {
  const rawAccent = field(b, 'accent').trim();
  let accent: string | null = null;
  if (rawAccent) {
    accent = parseHexColor(rawAccent);
    if (!accent) return { ok: false, error: MSG_NOT_HEX };
    const e = accentError(accent);
    if (e) return { ok: false, error: e };
  }
  const rawFonts = field(b, 'fonts').trim();
  if (rawFonts && !isFontPairId(rawFonts)) return { ok: false, error: MSG_FONTS };
  const fonts = rawFonts ? (rawFonts as FontPairId) : null;
  const rawPos = field(b, 'band_position').trim() || 'center';
  if (!(BAND_POSITIONS as readonly string[]).includes(rawPos)) return { ok: false, error: MSG_POSITION };
  const rawFade = field(b, 'band_fade').trim() || '0';
  if (!/^\d{1,2}$/.test(rawFade) || Number(rawFade) > FADE_MAX) return { ok: false, error: MSG_FADE };
  const band = await pictureChoice(b, 'band');
  if ('error' in band) return { ok: false, error: band.error };
  const icon = await pictureChoice(b, 'icon');
  if ('error' in icon) return { ok: false, error: icon.error };
  return { ok: true, choice: { accent, fonts, position: rawPos as BandPosition, fade: Number(rawFade), band, icon } };
}

// A checked upload as a data: URL (the preview shows an unsaved picture without storing it).
export function dataUrl(type: string, bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(bin)}`;
}

// ---------------------------------------------------------------- uploads

export const BAND_MAX_BYTES = 2 * 1024 * 1024;
export const ICON_MAX_BYTES = 512 * 1024;

// The type, decided by the file's own first bytes (never its name or declared type). SVG, GIF,
// HTML and everything else: null.
export function sniffImage(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  const at = (i: number, sig: number[]) => sig.every((b, k) => bytes[i + k] === b);
  if (bytes.length >= 8 && at(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (bytes.length >= 3 && at(0, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  // RIFF <size> WEBP
  if (bytes.length >= 12 && at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50])) return 'image/webp';
  return null;
}

// A PNG's size from its IHDR chunk (always the first chunk); null when it isn't one.
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (sniffImage(bytes) !== 'image/png' || bytes.length < 24) return null;
  if (!(bytes[12] === 0x49 && bytes[13] === 0x48 && bytes[14] === 0x44 && bytes[15] === 0x52)) return null;
  const u32 = (i: number) => ((bytes[i]! << 24) | (bytes[i + 1]! << 16) | (bytes[i + 2]! << 8) | bytes[i + 3]!) >>> 0;
  return { width: u32(16), height: u32(20) };
}

export type UploadCheck = { ok: true; type: string; bytes: Uint8Array; hash: string } | { ok: false; error: string };

async function shortHash(bytes: Uint8Array): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...d.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// A band picture (JPEG/PNG/WebP, 2 MB) or an icon (square PNG, 512 KB). The type comes from the
// magic bytes and must agree with the declared one; `hash` (16 hex of SHA-256) is the R2 key
// part and the URL version.
export async function checkUpload(kind: 'band' | 'icon', file: File): Promise<UploadCheck> {
  if (kind === 'band') {
    if (file.size > BAND_MAX_BYTES) return { ok: false, error: 'The band picture must be 2 MB or smaller.' };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniffImage(bytes);
    if (!type || file.type !== type) return { ok: false, error: 'The band picture must be a JPEG, PNG or WebP file.' };
    return { ok: true, type, bytes, hash: await shortHash(bytes) };
  }
  if (file.size > ICON_MAX_BYTES) return { ok: false, error: 'The icon must be 512 KB or smaller.' };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (sniffImage(bytes) !== 'image/png' || file.type !== 'image/png') return { ok: false, error: 'The icon must be a PNG file.' };
  const size = pngSize(bytes);
  if (!size || size.width !== size.height || size.width === 0) return { ok: false, error: 'The icon must be square.' };
  return { ok: true, type: 'image/png', bytes, hash: await shortHash(bytes) };
}
