// The ward's Theme page (ward superadmins only; spec 2026-12-01-wardforward-ward-themes-design.md
// §2): band picture, accent colour, font pair, icon, a preview of the public portal with the
// unsaved choices, and Reset to WardForward's look. A leader page: WardForward's look with the
// ward's accent on the top bar.
import type { SessionUser } from '../types';
import type { WardRow } from '../lib/wards';
import { esc } from '../lib/html';
import { BAND_POSITIONS, FADE_MAX, FONT_PAIRS, FONT_PAIR_IDS, clampFade, wardAccent, type WardTheme } from '../lib/theme';
import { layout } from './layout';

const CSS = `<style>
  .theme-form fieldset{border:none;margin:0;padding:0}
  .theme-form legend{font-size:.85rem;color:#516074;margin:.8rem 0 .25rem}
  .choice{display:flex;gap:.45rem;align-items:center;margin:.3rem 0;color:#2c3a4a;font-size:.95rem}
  .choice input{width:auto}
  .swatch{display:inline-block;width:1.4rem;height:1.4rem;border-radius:6px;border:1px solid #c2cfe0;vertical-align:middle}
  .band-thumb{display:block;width:100%;max-width:28rem;aspect-ratio:12/5;object-fit:cover;border-radius:8px;border:1px solid #dde3ed;margin:.4rem 0}
  .icon-thumb{width:64px;height:64px;border-radius:12px;border:1px solid #dde3ed;margin:.4rem 0}
  .row2{display:flex;gap:1rem;flex-wrap:wrap}.row2>div{flex:1;min-width:10rem}
</style>`;

const POSITION_LABEL: Record<string, string> = { top: 'Top', center: 'Center', bottom: 'Bottom' };

export function renderThemeSettings(o: {
  user: SessionUser;
  ward: WardRow;
  theme: WardTheme | null;
  ok?: boolean;
  err?: string;
}): string {
  const { ward, theme } = o;
  const base = `/w/${esc(ward.id)}/theme`;
  const accent = theme?.accent ?? '';
  const fonts = theme?.fonts ?? '';
  const position = theme?.band?.position ?? (ward.theme_band_position as string | null) ?? 'center';
  const fade = clampFade(ward.theme_band_fade ?? 0);
  const fontChoices = [
    `<label class="choice"><input type="radio" name="fonts" value=""${fonts === '' ? ' checked' : ''}> WardForward’s look (Georgia)</label>`,
    ...FONT_PAIR_IDS.map(
      (id) =>
        `<label class="choice"><input type="radio" name="fonts" value="${id}"${fonts === id ? ' checked' : ''}> ${esc(FONT_PAIRS[id].label)}</label>`,
    ),
  ].join('');
  const band = theme?.band
    ? `<img class="band-thumb" src="${esc(theme.band.url)}" alt="The current band picture">
       <label class="choice"><input type="checkbox" name="band_remove" value="1"> Remove the band picture</label>`
    : '<p class="muted" style="margin:.2rem 0">No band picture yet.</p>';
  const icon = theme?.iconUrl
    ? `<img class="icon-thumb" src="${esc(theme.iconUrl)}" alt="The current icon">
       <label class="choice"><input type="checkbox" name="icon_remove" value="1"> Remove the icon</label>`
    : '<p class="muted" style="margin:.2rem 0">No icon yet.</p>';

  return layout({
    title: `${ward.name} — Theme`,
    userEmail: o.user.email,
    accent: theme?.accent ?? null,
    head: CSS,
    body: `<p class="muted" style="margin:0"><a href="/w/${esc(ward.id)}">${esc(ward.name)}</a></p>
      <h1>Theme</h1>
      <p class="muted">How your ward’s public pages look: the portal <code>/p/${esc(ward.prefix)}</code>, Service
        Opportunities, Request Help, the sign-up pages and My sign-ups. Leader pages keep WardForward’s look,
        with your accent colour on the top bar. Leave everything blank for WardForward’s own look.</p>
      ${o.ok ? '<div class="ok">Saved.</div>' : ''}
      ${o.err ? `<div class="err">${esc(o.err)}</div>` : ''}
      <form method="post" action="${base}" enctype="multipart/form-data" class="card theme-form">
        <label for="accent">Accent colour (buttons, links and headings)</label>
        <div class="row2"><div><input id="accent" name="accent" value="${esc(accent)}" placeholder="e.g. #1d5c3a" maxlength="20"
          autocomplete="off" spellcheck="false"></div>
          <div style="flex:0 0 auto;align-self:center">${accent ? `<span class="swatch" style="background:${esc(accent)}"></span>` : ''}</div></div>
        <p class="muted" style="margin:.2rem 0">A hex colour like <code>#1d5c3a</code>. It must be dark enough to read on white
          (4.5:1 contrast); button text is chosen for you.</p>

        <fieldset><legend>Fonts</legend>${fontChoices}</fieldset>
        <p class="muted" style="margin:.2rem 0">Served from WardForward itself: your pages load nothing from other sites.</p>

        <h2>Band picture</h2>
        <p class="muted" style="margin:.2rem 0">Shown as a band across the top of your public pages. JPEG, PNG or WebP,
          2 MB at most; 2400 × 1000 pixels or wider looks best. Never SVG.</p>
        ${band}
        <label for="band">${theme?.band ? 'Replace with' : 'Upload'}</label>
        <input id="band" type="file" name="band" accept="image/jpeg,image/png,image/webp">
        <div class="row2">
          <div><label for="band_position">Show which part of the picture</label>
            <select id="band_position" name="band_position">${BAND_POSITIONS.map(
              (p) => `<option value="${p}"${p === position ? ' selected' : ''}>${POSITION_LABEL[p]}</option>`,
            ).join('')}</select></div>
          <div><label for="band_fade">Fade (0–${FADE_MAX}%, a pale veil so it stays calm)</label>
            <input id="band_fade" type="number" name="band_fade" min="0" max="${FADE_MAX}" step="5" value="${fade}"></div>
        </div>

        <h2>Icon</h2>
        <p class="muted" style="margin:.2rem 0">For the browser tab and phone home screens on your public pages. A square
          PNG, 512 KB at most (512 × 512 pixels is ideal).</p>
        ${icon}
        <label for="icon">${theme?.iconUrl ? 'Replace with' : 'Upload'}</label>
        <input id="icon" type="file" name="icon" accept="image/png">

        <p style="margin-top:1rem">
          <button class="btn" type="submit">Save</button>
          <button class="btn ghost" type="submit" formaction="${base}/preview" formtarget="_blank">Preview the portal</button>
        </p>
        <p class="muted">Preview opens your public portal in a new tab with these choices, without saving them.</p>
      </form>
      <form method="post" action="${base}/reset" class="card">
        <p style="margin-top:0">Go back to WardForward’s own look: clears the colour and fonts and deletes the band picture and icon.</p>
        <button class="btn danger" type="submit">Reset to WardForward’s look</button>
      </form>`,
  });
}

// The preview's answer when a choice is not valid (a page, not a redirect: it opened in a new tab).
export function renderThemePreviewError(o: { user: SessionUser; ward: WardRow; err: string }): string {
  return layout({
    title: 'Theme preview',
    userEmail: o.user.email,
    accent: wardAccent(o.ward),
    body: `<h1>Theme preview</h1><div class="err">${esc(o.err)}</div>
      <p><a href="/w/${esc(o.ward.id)}/theme">Back to Theme</a></p>`,
  });
}

// Pinned to the bottom of the previewed portal (fixed, so it moves nothing on the page).
export const PREVIEW_BANNER =
  '<div role="status" style="position:fixed;left:0;right:0;bottom:0;z-index:60;padding:.6rem 1rem;background:#fff7e6;border-top:1px solid #f0d9a8;color:#5c4400;font:600 .9rem/1.4 system-ui,sans-serif;text-align:center">Preview — not saved. Close this tab and press Save on the Theme page to keep these choices.</div>';
