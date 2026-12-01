// Theme rendering in the two page shells (plan 2026-12-01-wardforward-ward-themes, Task 5).
import { describe, it, expect } from 'vitest';
import portalPrintGolden from './__golden__/portal-print.html?raw';
import type { PortalData } from '../src/types';
import type { WardTheme } from '../src/lib/theme';
import { layout } from '../src/views/layout';
import { renderPortal } from '../src/views/portal';
import { renderPortalPrint } from '../src/views/portalprint';
import { DISCLAIMER } from '../src/views/footer';
import { VOL_CSS } from '../src/views/volCommon';

const FULL: WardTheme = {
  wardId: 'wrd_t',
  accent: '#1d5c3a',
  fonts: 'classic',
  band: { url: '/theme/wrd_t/band/0123456789abcdef', position: 'bottom', fade: 40 },
  iconUrl: '/theme/wrd_t/icon/fedcba9876543210',
};

const PORTAL: PortalData = {
  wardName: 'Maple Grove Ward',
  prefix: 'mgw',
  portalTitle: 'Maple Grove Ward Links',
  cards: [{ title: 'Bulletin', description: null, type: 'url', destination: 'https://docs.example.com/b', short_url: null }],
  portalUrl: 'http://localhost:8787/p/mgw',
  shareUrl: 'https://zippa.run/mgwLinks',
  sections: [{ id: null, title: 'Links', cards: [{ title: 'Bulletin', description: null, type: 'url', destination: 'https://docs.example.com/b', short_url: null }] }],
  service: {},
};

const urls = (html: string) => (html.match(/https?:\/\//g) ?? []).length;

describe('layout() with a theme', () => {
  const base = { title: 'Service Opportunities', nav: '', body: '<h1>Hi</h1>', head: VOL_CSS };

  it('carries fonts, accent, band, icon, and the footer; adds no outside URL', () => {
    const plain = layout(base);
    const html = layout({ ...base, theme: FULL });
    expect(html).toContain('id="wf-theme"');
    expect(html).toContain('@font-face');
    expect(html).toContain('url(/assets/fonts/gelasio-400.woff2)');
    expect(html).toContain('url(/assets/fonts/gelasio-700.woff2)');
    expect(html).toContain('font-display:swap');
    expect(html).toContain('#1d5c3a');
    expect(html).toContain('background-position:center bottom');
    expect(html).toContain('rgba(238,242,248,0.4)');
    expect(html).toContain('url("/theme/wrd_t/band/0123456789abcdef")');
    expect(html).toContain('<div class="wf-band" aria-hidden="true"></div>');
    expect(html).toContain('<link rel="icon" type="image/png" href="/theme/wrd_t/icon/fedcba9876543210">');
    expect(html).toContain('<link rel="apple-touch-icon" href="/theme/wrd_t/icon/fedcba9876543210">');
    expect(html).toContain(DISCLAIMER);
    expect(urls(html)).toBe(urls(plain));
    // After the page's own styles (VOL_CSS), so the theme wins.
    expect(html.indexOf('id="wf-theme"')).toBeGreaterThan(html.indexOf(VOL_CSS));
    // The band sits right after the top bar, before <main>.
    expect(html.indexOf('class="wf-band"')).toBeGreaterThan(html.indexOf('class="nav"'));
    expect(html.indexOf('class="wf-band"')).toBeLessThan(html.indexOf('<main>'));
  });

  it('button and bar text is chosen for contrast', () => {
    const html = layout({ ...base, theme: FULL });
    expect(html).toContain('.btn{background:#1d5c3a;color:#ffffff}');
    expect(html).toContain('.nav{background:#1d5c3a;color:#ffffff}');
  });

  it('an accent-only theme has no font faces, band or icon', () => {
    const html = layout({ ...base, theme: { wardId: 'w', accent: '#1d5c3a', fonts: null, band: null, iconUrl: null } });
    expect(html).toContain('id="wf-theme"');
    expect(html).not.toContain('@font-face');
    expect(html).not.toContain('wf-band');
    expect(html).not.toContain('rel="icon"');
  });

  it('a fonts-only theme sets the body and heading families with their fallback', () => {
    const html = layout({ ...base, theme: { wardId: 'w', accent: null, fonts: 'modern', band: null, iconUrl: null } });
    expect(html).toContain("body{font-family:'Inter', system-ui, sans-serif}");
    expect(html).toContain("font-family:'Montserrat', system-ui, sans-serif");
    expect(html).not.toContain('#1d5c3a');
  });

  it('never pastes an unparsed value', () => {
    const evil = {
      wardId: 'w',
      accent: 'red;}body{display:none',
      fonts: 'comic' as unknown as WardTheme['fonts'],
      band: { url: 'https://evil.example.com/x.jpg', position: 'top' as const, fade: 10 },
      iconUrl: 'javascript:alert(1)',
    };
    const html = layout({ ...base, theme: evil });
    expect(html).not.toContain('display:none');
    expect(html).not.toContain('evil.example.com');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('wf-theme');
  });

  it('accent bar only (leader pages)', () => {
    const html = layout({ title: 'Ward', userEmail: 'pat@example.com', body: '<h1>Hi</h1>', accent: '#1d5c3a' });
    expect(html).toContain('<style id="wf-accent">.nav{background:#1d5c3a;color:#ffffff}');
    expect(html).not.toContain('@font-face');
    expect(html).not.toContain('wf-theme');
    expect(html).not.toContain('wf-band');
    expect(html).not.toContain('h1,h2,a{color');
  });

  it('nothing set: identical to before', () => {
    const o = { title: 'Ward', userEmail: 'pat@example.com', body: '<h1>Hi</h1>' };
    expect(layout({ ...o, theme: null, accent: null })).toBe(layout(o));
  });
});

describe('renderPortal with a theme', () => {
  it('has the band first in <body>, the font CSS and the accent', () => {
    const html = renderPortal({ ...PORTAL, theme: FULL });
    expect(html).toContain('id="wf-theme"');
    expect(html).toContain('url(/assets/fonts/gelasio-400.woff2)');
    expect(html).toContain('.master{background:#1d5c3a}');
    expect(html).toMatch(/<body>\s*<div class="wf-band" aria-hidden="true"><\/div>/);
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain(DISCLAIMER);
    expect(urls(html)).toBe(urls(renderPortal(PORTAL)));
    expect(html.indexOf('id="wf-theme"')).toBeLessThan(html.indexOf('</head>'));
    expect(html.indexOf('id="wf-theme"')).toBeGreaterThan(html.indexOf('.modal-close:hover'));
  });

  it('no theme: identical to before', () => {
    expect(renderPortal({ ...PORTAL, theme: null })).toBe(renderPortal(PORTAL));
  });
});

// Exactly test/themeGolden.test.ts's PORTAL fixture (the golden file's data).
const GOLDEN_PORTAL: PortalData = {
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

describe('renderPortalPrint ignores the theme', () => {
  it('equals its golden file with a theme in the data', () => {
    expect(renderPortalPrint({ ...GOLDEN_PORTAL, theme: FULL }, 'letter')).toBe(portalPrintGolden);
  });
});
