// src/lib/theme.ts: reading a ward row's theme columns (plan 2026-12-01-wardforward-ward-themes).
import { describe, it, expect } from 'vitest';
import {
  BAND_MAX_BYTES, FONT_PAIRS, ICON_MAX_BYTES, THEME_COLS, accentError, checkUpload, contrastRatio, parseHexColor, pngSize, readableOn,
  sniffImage, themeColsAs, themeFor, type ThemeCols,
} from '../src/lib/theme';
import { GIF_BYTES, HTML_BYTES, SVG_BYTES, file, jpegBytes, pngBytes, webpBytes } from './themeFixtures';

const NONE: ThemeCols = {
  theme_accent: null, theme_fonts: null, theme_band_hash: null, theme_band_type: null, theme_band_position: null,
  theme_band_fade: null, theme_icon_hash: null,
};

describe('themeFor', () => {
  it('is null when nothing is set (NULL or empty strings) or the columns are absent', () => {
    expect(themeFor({ id: 'w1', ...NONE })).toBeNull();
    expect(themeFor({ id: 'w1' })).toBeNull();
    expect(
      themeFor({
        id: 'w1', theme_accent: '', theme_fonts: '', theme_band_hash: '', theme_band_type: '', theme_band_position: '',
        theme_band_fade: 0, theme_icon_hash: '',
      }),
    ).toBeNull();
  });

  it('accent only', () => {
    expect(themeFor({ id: 'w1', ...NONE, theme_accent: '#1d5c3a' })).toEqual({
      wardId: 'w1', accent: '#1d5c3a', fonts: null, band: null, iconUrl: null,
    });
  });

  it('ignores stored values that are not valid, never throws', () => {
    expect(themeFor({ id: 'w1', ...NONE, theme_fonts: 'comic' })).toBeNull();
    expect(themeFor({ id: 'w1', ...NONE, theme_accent: 'red' })).toBeNull();
    expect(themeFor({ id: 'w1', ...NONE, theme_accent: '#1D5C3A; color:red' })).toBeNull();
    expect(themeFor({ id: 'w1', ...NONE, theme_icon_hash: '../../etc' })).toBeNull();
    expect(themeFor({ id: 'w1', ...NONE, theme_fonts: 'classic' })!.fonts).toBe('classic');
  });

  it('band: URL from the hash, position defaults to center, fade clamped to 0–90', () => {
    const band = (over: Partial<ThemeCols>) =>
      themeFor({ id: 'w1', ...NONE, theme_band_hash: '0123456789abcdef', theme_band_type: 'image/jpeg', ...over })!.band;
    expect(band({})).toEqual({ url: '/theme/w1/band/0123456789abcdef', position: 'center', fade: 0 });
    expect(band({ theme_band_position: 'left' })!.position).toBe('center');
    expect(band({ theme_band_position: 'bottom' })!.position).toBe('bottom');
    expect(band({ theme_band_fade: 95 })!.fade).toBe(90);
    expect(band({ theme_band_fade: -5 })!.fade).toBe(0);
    expect(band({ theme_band_fade: 40 })!.fade).toBe(40);
  });

  it('band is null unless its type is one of the three image types', () => {
    const t = (type: string | null) =>
      themeFor({ id: 'w1', ...NONE, theme_band_hash: '0123456789abcdef', theme_band_type: type, theme_accent: '#1d5c3a' })!;
    expect(t('image/svg+xml').band).toBeNull();
    expect(t(null).band).toBeNull();
    for (const ok of ['image/png', 'image/jpeg', 'image/webp']) expect(t(ok).band).not.toBeNull();
  });

  it('icon URL from the icon hash', () => {
    expect(themeFor({ id: 'w1', ...NONE, theme_icon_hash: 'fedcba9876543210' })!.iconUrl).toBe('/theme/w1/icon/fedcba9876543210');
  });
});

describe('THEME_COLS', () => {
  it('lists the seven theme columns a page reads, plain and with an alias', () => {
    expect(THEME_COLS).toBe(
      'theme_accent, theme_fonts, theme_band_hash, theme_band_type, theme_band_position, theme_band_fade, theme_icon_hash',
    );
    expect(themeColsAs('w')).toBe(
      'w.theme_accent AS theme_accent, w.theme_fonts AS theme_fonts, w.theme_band_hash AS theme_band_hash, w.theme_band_type AS theme_band_type, w.theme_band_position AS theme_band_position, w.theme_band_fade AS theme_band_fade, w.theme_icon_hash AS theme_icon_hash',
    );
  });
});

// ---------------------------------------------------------------- validation (Task 3)

describe('parseHexColor', () => {
  it('accepts #rgb, rgb, #rrggbb, rrggbb in any case, trimmed; returns #rrggbb lowercase', () => {
    expect(parseHexColor('#ABC')).toBe('#aabbcc');
    expect(parseHexColor('abc')).toBe('#aabbcc');
    expect(parseHexColor(' #A1B2C3 ')).toBe('#a1b2c3');
    expect(parseHexColor('1d5c3a')).toBe('#1d5c3a');
  });
  it('refuses everything else', () => {
    for (const bad of ['#a1b2c3ff', 'red', '', '#ggg000', '"; } body{display:none', '#12', '#1234', 'rgb(0,0,0)', '##abc']) {
      expect(parseHexColor(bad), bad).toBeNull();
    }
  });
});

describe('contrast', () => {
  it('WCAG 2 ratio', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 2);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 2);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
  });
  it('accentError: 4.5:1 against white', () => {
    expect(accentError('#1d3557')).toBeNull();
    expect(accentError('#1d5c3a')).toBeNull();
    expect(accentError('#ffff00')).toBe('That colour is too light to read on white. Pick a darker one (it needs 4.5:1 contrast).');
    // #777777 is 4.48:1 (just under); #767676 is 4.54:1 (just over).
    expect(accentError('#777777')).not.toBeNull();
    expect(accentError('#767676')).toBeNull();
  });
  it('readableOn picks white or near-black, whichever reads better', () => {
    expect(readableOn('#1d3557')).toBe('#ffffff');
    expect(readableOn('#f5f5f5')).toBe('#1a1a1a');
    for (const hex of ['#1d5c3a', '#767676', '#8a3a20', '#00539b']) {
      expect(contrastRatio(readableOn(hex), hex), hex).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('FONT_PAIRS', () => {
  it('has the five pairs, each with a heading file and body files named <family>-<weight>.woff2', () => {
    expect(Object.keys(FONT_PAIRS).sort()).toEqual(['classic', 'elegant', 'friendly', 'garamond', 'modern']);
    for (const [id, p] of Object.entries(FONT_PAIRS)) {
      expect(p.label, id).toBeTruthy();
      for (const f of [p.heading, ...p.body.files]) expect(f.file, id).toMatch(/^[a-z0-9-]+-\d{3}\.woff2$/);
      expect(p.fallback).toMatch(/(Georgia, serif|system-ui, sans-serif)$/);
    }
    expect(FONT_PAIRS.classic.heading.family).toBe('Gelasio');
  });
});

describe('sniffImage / pngSize', () => {
  it('knows PNG, JPEG and WebP by their magic bytes, nothing else', () => {
    expect(sniffImage(pngBytes(1, 1))).toBe('image/png');
    expect(sniffImage(jpegBytes())).toBe('image/jpeg');
    expect(sniffImage(webpBytes())).toBe('image/webp');
    expect(sniffImage(SVG_BYTES)).toBeNull();
    expect(sniffImage(GIF_BYTES)).toBeNull();
    expect(sniffImage(HTML_BYTES)).toBeNull();
    expect(sniffImage(new Uint8Array(0))).toBeNull();
  });
  it('reads a PNG size from IHDR', () => {
    expect(pngSize(pngBytes(300, 200))).toEqual({ width: 300, height: 200 });
    expect(pngSize(jpegBytes())).toBeNull();
  });
});

describe('checkUpload', () => {
  it('band: JPEG, PNG or WebP whose declared type matches, at most 2 MB', async () => {
    const ok = await checkUpload('band', file(jpegBytes(), 'band.jpg', 'image/jpeg'));
    expect(ok.ok && ok.type).toBe('image/jpeg');
    expect(ok.ok && ok.hash).toMatch(/^[0-9a-f]{16}$/);
    expect((await checkUpload('band', file(webpBytes(), 'b.webp', 'image/webp'))).ok).toBe(true);
    expect((await checkUpload('band', file(pngBytes(2400, 1000), 'b.png', 'image/png'))).ok).toBe(true);
    const badType = { ok: false, error: 'The band picture must be a JPEG, PNG or WebP file.' };
    expect(await checkUpload('band', file(SVG_BYTES, 'evil.png', 'image/png'))).toEqual(badType);
    expect(await checkUpload('band', file(SVG_BYTES, 'evil.svg', 'image/svg+xml'))).toEqual(badType);
    expect(await checkUpload('band', file(jpegBytes(), 'band.png', 'image/png'))).toEqual(badType);
    expect(await checkUpload('band', file(HTML_BYTES, 'x.png', 'image/png'))).toEqual(badType);
    expect(await checkUpload('band', file(GIF_BYTES, 'x.gif', 'image/gif'))).toEqual(badType);
    expect(await checkUpload('band', file(jpegBytes(BAND_MAX_BYTES + 1), 'big.jpg', 'image/jpeg'))).toEqual({
      ok: false, error: 'The band picture must be 2 MB or smaller.',
    });
    expect((await checkUpload('band', file(jpegBytes(BAND_MAX_BYTES), 'max.jpg', 'image/jpeg'))).ok).toBe(true);
  });

  it('icon: a square PNG of at most 512 KB', async () => {
    const ok = await checkUpload('icon', file(pngBytes(1, 1), 'i.png', 'image/png'));
    expect(ok).toMatchObject({ ok: true, type: 'image/png' });
    expect(ok.ok && ok.hash).toMatch(/^[0-9a-f]{16}$/);
    const notPng = { ok: false, error: 'The icon must be a PNG file.' };
    expect(await checkUpload('icon', file(pngBytes(2, 1), 'i.png', 'image/png'))).toEqual({ ok: false, error: 'The icon must be square.' });
    expect(await checkUpload('icon', file(jpegBytes(), 'i.jpg', 'image/jpeg'))).toEqual(notPng);
    expect(await checkUpload('icon', file(SVG_BYTES, 'i.png', 'image/png'))).toEqual(notPng);
    expect(await checkUpload('icon', file(pngBytes(512, 512), 'i.png', 'image/jpeg'))).toEqual(notPng);
    expect(await checkUpload('icon', file(pngBytes(512, 512, ICON_MAX_BYTES + 1), 'i.png', 'image/png'))).toEqual({
      ok: false, error: 'The icon must be 512 KB or smaller.',
    });
  });

  it('the same bytes give the same hash; different bytes a different one', async () => {
    const a = await checkUpload('band', file(jpegBytes(100), 'a.jpg', 'image/jpeg'));
    const b = await checkUpload('band', file(jpegBytes(100), 'b.jpg', 'image/jpeg'));
    const c = await checkUpload('band', file(jpegBytes(101), 'c.jpg', 'image/jpeg'));
    expect(a.ok && b.ok && c.ok).toBe(true);
    if (a.ok && b.ok && c.ok) {
      expect(a.hash).toBe(b.hash);
      expect(a.hash).not.toBe(c.hash);
    }
  });
});

describe('themeFor and the contrast rule', () => {
  it('a stored accent too light for white (set by hand) reads as no accent', () => {
    expect(themeFor({ id: 'w1', theme_accent: '#ffff00' })).toBeNull();
  });
});
