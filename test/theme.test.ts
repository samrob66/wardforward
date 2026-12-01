// src/lib/theme.ts: reading a ward row's theme columns (plan 2026-12-01-wardforward-ward-themes).
import { describe, it, expect } from 'vitest';
import { THEME_COLS, themeColsAs, themeFor, type ThemeCols } from '../src/lib/theme';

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
