// Renders a ward theme (src/lib/theme.ts WardTheme) into the two page shells: layout() and the
// public portal. Every value reaching CSS here was parsed by src/lib/theme.ts (colours are
// '#rrggbb', fonts a known pair, pictures our own /theme/... URLs or, in the preview only, a
// base64 data: URL of a checked upload); anything else is dropped, never pasted. A page with no
// theme never calls these, so its HTML stays byte for byte what it was.
import { esc } from '../lib/html';
import { FONT_PAIRS, readableOn, type WardTheme } from '../lib/theme';

const HEX6 = /^#[0-9a-f]{6}$/;
// Our own picture URLs (themeFileUrl), or a checked upload shown by the preview.
const PICTURE_URL =
  /^(\/theme\/[A-Za-z0-9_.~%-]+\/(band|icon)\/[0-9a-f]{16}|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2})$/;

function safeColor(v: string | null): string | null {
  return v && HEX6.test(v) ? v : null;
}

function safePicture(v: string | null | undefined): string | null {
  return v && PICTURE_URL.test(v) ? v : null;
}

function fontFaces(theme: WardTheme): { css: string; heading: string; body: string } | null {
  const pair = theme.fonts ? FONT_PAIRS[theme.fonts] : null;
  if (!pair) return null;
  const faces = new Map<string, { family: string; weight: number }>();
  faces.set(pair.heading.file, { family: pair.heading.family, weight: pair.heading.weight });
  for (const f of pair.body.files) faces.set(f.file, { family: pair.body.family, weight: f.weight });
  const css = [...faces]
    .map(
      ([file, f]) =>
        `@font-face{font-family:'${f.family}';src:url(/assets/fonts/${file}) format('woff2');font-weight:${f.weight};font-style:normal;font-display:swap}`,
    )
    .join('\n  ');
  return { css, heading: `'${pair.heading.family}', ${pair.fallback}`, body: `'${pair.body.family}', ${pair.fallback}` };
}

// The pale veil over the band picture (the page background colour), so the band never fights
// the page; the band itself never holds text.
const VEIL = '238,242,248';

function bandCss(theme: WardTheme, shell: 'layout' | 'portal'): string {
  const b = theme.band;
  const url = safePicture(b?.url);
  if (!b || !url) return '';
  const f = String(Math.min(90, Math.max(0, Math.round(b.fade))) / 100);
  const pos = b.position === 'top' || b.position === 'bottom' ? b.position : 'center';
  const place = shell === 'portal' ? 'align-self:stretch;margin:-2.5rem -1rem 1.6rem;' : '';
  return `.wf-band{${place}height:clamp(120px,26vw,300px);background-image:linear-gradient(rgba(${VEIL},${f}),rgba(${VEIL},${f})),url("${url}");background-size:cover;background-repeat:no-repeat;background-position:center ${pos}}`;
}

// The accent's uses in each shell's own CSS (layout.ts / volCommon.ts / serve.ts / help.ts, or
// portal.ts): links, headings, buttons, the top bar and the dark navy boxes.
function accentCss(a: string, shell: 'layout' | 'portal'): string {
  const t = readableOn(a);
  if (shell === 'portal') {
    return [
      `.ward-name,.section-heading,.main-link,.modal-title{color:${a}}`,
      `.chev,.qr-btn,.qr-btn:hover,.modal-close,.footer a{color:${a}}`,
      `.master{background:${a}}`,
      `.master-label,.master-title,.master-url{color:${t}}`,
    ].join('\n  ');
  }
  return [
    `.nav{background:${a};color:${t}}`,
    `.nav a,.nav .brand,.nav .who{color:${t}}`,
    `.nav .btn.ghost{color:${t} !important;border-color:${t} !important}`,
    `h1,h2,a{color:${a}}`,
    `.btn{background:${a};color:${t}}`,
    `.btn.ghost{background:none;color:${a}}`,
    `.badge,.tag,details summary,.entry .title,.tile{color:${a}}`,
    `.badge.super{background:${a};color:${t}}`,
    `.volbar-fill{background:${a}}`,
    `.serve-h{color:${a}}`,
    `.qrfoot,.bigbtn{background:${a};color:${t}}`,
    `.qrfoot a,.qrfoot .label{color:${t}}`,
  ].join('\n  ');
}

// One <style id="wf-theme"> (fonts, accent, band) plus the icon links. Goes at the END of <head>,
// after the page's own styles, so it wins over them.
export function themeHead(theme: WardTheme, shell: 'layout' | 'portal'): string {
  const parts: string[] = [];
  const fonts = fontFaces(theme);
  if (fonts) {
    parts.push(fonts.css);
    parts.push(`body{font-family:${fonts.body}}`);
    parts.push(
      shell === 'portal'
        ? `h1,h2,h3,.ward-name,.section-heading,.master-title,.modal-title{font-family:${fonts.heading}}`
        : `h1,h2,h3,.nav .brand,.serve-h{font-family:${fonts.heading}}`,
    );
  }
  const accent = safeColor(theme.accent);
  if (accent) parts.push(accentCss(accent, shell));
  const band = bandCss(theme, shell);
  if (band) parts.push(band);
  const style = parts.length ? `<style id="wf-theme">\n  ${parts.join('\n  ')}\n</style>` : '';
  const icon = safePicture(theme.iconUrl);
  const links = icon
    ? `\n<link rel="icon" type="image/png" href="${esc(icon)}">\n<link rel="apple-touch-icon" href="${esc(icon)}">`
    : '';
  return `${style}${links}`;
}

// The decorative band (empty: it never holds text). '' when the theme has no band picture.
export function bandHtml(theme: WardTheme): string {
  return theme.band && safePicture(theme.band.url) ? '<div class="wf-band" aria-hidden="true"></div>' : '';
}

// Leader pages: WardForward's own look with the ward's accent on the top bar only.
export function accentBarCss(accent: string): string {
  const a = safeColor(accent);
  if (!a) return '';
  const t = readableOn(a);
  return `<style id="wf-accent">.nav{background:${a};color:${t}}.nav a,.nav .brand,.nav .who{color:${t}}</style>`;
}
