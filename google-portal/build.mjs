// Builds the paste-ready Apps Script files for the Google-only portal.
//
//   node google-portal/build.mjs          write dist/Code.gs, dist/appsscript.json and the sign-in
//                                         project's dist/signin/Code.gs + dist/signin/appsscript.json
//   node google-portal/build.mjs --check  exit 1 (naming the stale file) when dist/ is out of date
//
// Code.gs = every apps-script/NN-*.js (or NNx-*.js, e.g. 03b-cache.js) file in numeric order, then each page in pages/ with
// gp.css and gp.js inlined, as `var GP_PAGES = {...}` (JSON strings), then the hub sections
// snippet as `var GP_HUB_SECTIONS = "..."`. Everything is normalized to LF line endings.
// signin/Code.gs (2.8, decision 30) = every signin-script/NN-*.js file in numeric order: the separate
// sign-in project, which only asks Google who the visitor is (userinfo.email).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHelpHtml } from './help-md.mjs';

export const GP_DIR = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = join(GP_DIR, 'apps-script');
const PAGES_DIR = join(GP_DIR, 'pages');
const DIST_DIR = join(GP_DIR, 'dist');
const SIGNIN_SRC_DIR = join(GP_DIR, 'signin-script');

export const SOURCE_ORDER = readdirSync(SRC_DIR)
  .filter((f) => /^\d\d[a-z]?-[a-z0-9-]+\.js$/.test(f))
  .sort();

export const SIGNIN_SOURCE_ORDER = readdirSync(SIGNIN_SRC_DIR)
  .filter((f) => /^\d\d-[a-z0-9-]+\.js$/.test(f))
  .sort();

export const PAGE_NAMES = ['serve', 'post', 'confirm', 'leader', 'me'];

const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const HEADER = `// GENERATED FILE: do not edit. Built by google-portal/build.mjs from google-portal/apps-script/
// and google-portal/pages/ in the WardForward repository.
// To update: change those source files, run \`npm run gp:build\`, then in the Apps Script editor
// select everything in Code.gs, paste this whole file over it, Save, and make a new version of the
// web app deployment (Deploy > Manage deployments > pencil > Version: New version > Deploy).
`;

/**
 * One page with gp.css and gp.js inlined. A page that says <!-- GP:JS+QR --> (the leader page's
 * Forms tab, 2.7) also gets the vendored QR encoder qr.js, in the same script. The leader page's
 * <!-- GP:HELP --> (2.12, decision 40) becomes LEADER-GUIDE.md and SETTINGS-MANUAL.md as Help
 * (help-md.mjs), so a change to a guide makes dist/ stale.
 */
export function buildPage(name) {
  const css = read(join(PAGES_DIR, 'gp.css'));
  const js = read(join(PAGES_DIR, 'gp.js'));
  const qr = read(join(PAGES_DIR, 'qr.js'));
  if (/<\/script/i.test(js)) throw new Error('gp.js must not contain a closing script tag');
  if (/<\/script/i.test(qr)) throw new Error('qr.js must not contain a closing script tag');
  return read(join(PAGES_DIR, `${name}.html`))
    .replace('<!-- GP:CSS -->', () => `<style>\n${css}</style>`)
    .replace('<!-- GP:JS+QR -->', () => `<script>\n${js}${qr}</script>`)
    .replace('<!-- GP:JS -->', () => `<script>\n${js}</script>`)
    .replace('<!-- GP:HELP -->', () => (name === 'leader' ? buildHelpHtml() : ''));
}

export function buildCode() {
  const parts = [HEADER];
  for (const file of SOURCE_ORDER) {
    parts.push(`\n// ===== ${file} =====\n\n${read(join(SRC_DIR, file))}`);
  }
  const pages = {};
  for (const name of PAGE_NAMES) pages[name] = buildPage(name);
  parts.push('\n// ===== pages (generated from google-portal/pages/) =====\n\n');
  parts.push(`var GP_PAGES = ${JSON.stringify(pages, null, 1)};\n`);
  parts.push(`\nvar GP_HUB_SECTIONS = ${JSON.stringify(read(join(PAGES_DIR, 'hub-sections.html')))};\n`);
  // A short fingerprint of everything above: the web app's ping returns it, so Check health can
  // tell when the deployed version is older than the script last saved.
  const build = createHash('sha256').update(parts.join('')).digest('hex').slice(0, 12);
  parts.push(`\n/** Fingerprint of this build (google-portal/build.mjs). */\nvar GP_BUILD = ${JSON.stringify(build)};\n`);
  return parts.join('');
}

export function buildManifest() {
  return read(join(SRC_DIR, 'appsscript.json'));
}

const SIGNIN_HEADER = `// GENERATED FILE: do not edit. Built by google-portal/build.mjs from google-portal/signin-script/
// in the WardForward repository. This is the SIGN-IN project (a second Apps Script project, not the
// Service Sheet's script): it only asks Google which account the visitor is signed in with.
// To update: change those source files, run \`npm run gp:build\`, then in the sign-in project's
// editor select everything in Code.gs, paste this whole file over it, Save, and make a new version
// of its web app deployment (Deploy > Manage deployments > pencil > Version: New version > Deploy).
`;

/** The sign-in project's Code.gs (2.8): its sources in numeric order, nothing else. */
export function buildSigninCode() {
  const parts = [SIGNIN_HEADER];
  for (const file of SIGNIN_SOURCE_ORDER) {
    parts.push(`\n// ===== ${file} =====\n\n${read(join(SIGNIN_SRC_DIR, file))}`);
  }
  return parts.join('');
}

export function buildSigninManifest() {
  return read(join(SIGNIN_SRC_DIR, 'appsscript.json'));
}

function main() {
  const check = process.argv.includes('--check');
  const outputs = {
    'Code.gs': buildCode(),
    'appsscript.json': buildManifest(),
    'signin/Code.gs': buildSigninCode(),
    'signin/appsscript.json': buildSigninManifest(),
  };
  if (check) {
    let stale = false;
    for (const [file, text] of Object.entries(outputs)) {
      let onDisk = null;
      try {
        onDisk = read(join(DIST_DIR, file));
      } catch {
        onDisk = null;
      }
      if (onDisk !== text) {
        console.error(`google-portal/dist/${file} is out of date. Run: npm run gp:build`);
        stale = true;
      }
    }
    if (stale) process.exit(1);
    console.log('google-portal/dist is up to date.');
    return;
  }
  mkdirSync(join(DIST_DIR, 'signin'), { recursive: true });
  for (const [file, text] of Object.entries(outputs)) writeFileSync(join(DIST_DIR, file), text);
  console.log(
    `Wrote google-portal/dist/Code.gs (${outputs['Code.gs'].length} chars), appsscript.json, ` +
      `signin/Code.gs (${outputs['signin/Code.gs'].length} chars) and signin/appsscript.json.`
  );
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) main();
