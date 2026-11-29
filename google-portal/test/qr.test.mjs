// 2.7 (decision 29): the vendored QR encoder (pages/qr.js) the Forms tab draws codes with.
// Checked two ways: its output equals the upstream uqr package's (the copy the Worker uses), and an
// independent decoder in this file reads every code back (format bits, Reed-Solomon check of
// every block, then the text).
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { encode as uqrEncode } from 'uqr';
import { GP_DIR, buildPage, PAGE_NAMES } from '../build.mjs';

function loadQr() {
  const ctx = vm.createContext({});
  vm.runInContext(readFileSync(join(GP_DIR, 'pages', 'qr.js'), 'utf8'), ctx);
  return ctx.GPQR;
}
const GPQR = loadQr();

// ---------- an independent decoder (ISO/IEC 18004, versions 1-10 are enough here) ----------

const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
// Error correction codewords per block and number of blocks, by level then version (1-10).
const EC_PER_BLOCK = {
  L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
  M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
  Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24],
  H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28],
};
const BLOCKS = {
  L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
  M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
  Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8],
  H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8],
};
const FORMAT_LEVEL = { 1: 'L', 0: 'M', 3: 'Q', 2: 'H' };

function gfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function isFunctionModule(size, version, x, y) {
  if (x <= 8 && y <= 8) return true; // top-left finder, separator, format
  if (x >= size - 8 && y <= 8) return true; // top-right
  if (x <= 8 && y >= size - 8) return true; // bottom-left (and the dark module)
  if (x === 6 || y === 6) return true; // timing
  const a = ALIGN[version];
  for (const cx of a) {
    for (const cy of a) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === a[a.length - 1]) || (cx === a[a.length - 1] && cy === 6)) continue;
      if (Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2) return true;
    }
  }
  if (version >= 7) {
    if (x >= size - 11 && x <= size - 9 && y <= 5) return true;
    if (y >= size - 11 && y <= size - 9 && x <= 5) return true;
  }
  return false;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Reads a code (rows of booleans, quiet zone `border` wide) back to {text, level, mask, version}. */
function decode(rows, border) {
  const m = rows.slice(border, rows.length - border).map((r) => r.slice(border, r.length - border));
  const size = m.length;
  const version = (size - 17) / 4;
  if (!Number.isInteger(version) || version < 1 || version > 10) throw new Error('size ' + size);
  // Quiet zone is light.
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows.length; x++) {
    if (x < border || y < border || x >= rows.length - border || y >= rows.length - border) if (rows[y][x]) throw new Error('quiet zone');
  }
  // Finder patterns (7x7 rings) in the three corners.
  for (const [ox, oy] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    for (let dy = 0; dy < 7; dy++) for (let dx = 0; dx < 7; dx++) {
      const d = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      if (m[oy + dy][ox + dx] !== (d !== 2)) throw new Error('finder');
    }
  }
  // Format bits, first copy, and their BCH check.
  let bits = 0;
  const at = (x, y) => (m[y][x] ? 1 : 0);
  for (let i = 0; i <= 5; i++) bits |= at(8, i) << i;
  bits |= at(8, 7) << 6;
  bits |= at(8, 8) << 7;
  bits |= at(7, 8) << 8;
  for (let i = 9; i < 15; i++) bits |= at(14 - i, 8) << i;
  const raw = bits ^ 0x5412;
  const data5 = raw >>> 10;
  let rem = data5;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  if ((((data5 << 10) | rem) ^ 0x5412) !== bits) throw new Error('format BCH');
  // The second copy agrees.
  let bits2 = 0;
  for (let i = 0; i < 8; i++) bits2 |= at(size - 1 - i, 8) << i;
  for (let i = 8; i < 15; i++) bits2 |= at(8, size - 15 + i) << i;
  if (bits2 !== bits) throw new Error('format copies differ');
  const level = FORMAT_LEVEL[data5 >>> 3];
  const mask = data5 & 7;
  // Data modules, unmasked, in the zigzag order.
  const stream = [];
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (isFunctionModule(size, version, x, y)) continue;
        stream.push(m[y][x] !== MASKS[mask](x, y) ? 1 : 0);
      }
    }
  }
  const total = Math.floor(stream.length / 8);
  const words = [];
  for (let i = 0; i < total; i++) {
    let b = 0;
    for (let k = 0; k < 8; k++) b = (b << 1) | stream[i * 8 + k];
    words.push(b);
  }
  // De-interleave into blocks and check each with its Reed-Solomon syndromes.
  const nb = BLOCKS[level][version - 1];
  const ec = EC_PER_BLOCK[level][version - 1];
  const shortLen = Math.floor(total / nb);
  const nShort = nb - (total % nb);
  const dataLen = (j) => shortLen - ec + (j < nShort ? 0 : 1);
  const blocks = Array.from({ length: nb }, () => ({ data: [], ecc: [] }));
  let p = 0;
  for (let i = 0; i < shortLen - ec + 1; i++) for (let j = 0; j < nb; j++) if (i < dataLen(j)) blocks[j].data.push(words[p++]);
  for (let i = 0; i < ec; i++) for (let j = 0; j < nb; j++) blocks[j].ecc.push(words[p++]);
  for (const b of blocks) {
    const poly = b.data.concat(b.ecc);
    let alpha = 1;
    for (let i = 0; i < ec; i++) {
      let s = 0;
      for (const c of poly) s = gfMul(s, alpha) ^ c;
      if (s !== 0) throw new Error('Reed-Solomon');
      alpha = gfMul(alpha, 2);
    }
  }
  const dataBits = [];
  for (const b of blocks) for (const w of b.data) for (let k = 7; k >= 0; k--) dataBits.push((w >>> k) & 1);
  let q = 0;
  const read = (n) => {
    let v = 0;
    for (let i = 0; i < n; i++) v = (v << 1) | dataBits[q++];
    return v;
  };
  const group = version <= 9 ? 0 : 1;
  let text = '';
  for (;;) {
    if (q + 4 > dataBits.length) break;
    const mode = read(4);
    if (mode === 0) break;
    if (mode === 4) {
      const n = read([8, 16][group]);
      const bytes = [];
      for (let i = 0; i < n; i++) bytes.push(read(8));
      text += Buffer.from(bytes).toString('utf8');
    } else if (mode === 1) {
      let n = read([10, 12][group]);
      while (n >= 3) { text += String(read(10)).padStart(3, '0'); n -= 3; }
      if (n === 2) text += String(read(7)).padStart(2, '0');
      if (n === 1) text += String(read(4));
    } else if (mode === 2) {
      const cs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
      let n = read([9, 11][group]);
      while (n >= 2) { const v = read(11); text += cs[Math.floor(v / 45)] + cs[v % 45]; n -= 2; }
      if (n === 1) text += cs[read(6)];
    } else throw new Error('mode ' + mode);
  }
  return { text, level, mask, version };
}

// ---------- the vectors ----------

const VECTORS = [
  'https://forms.gle/AbCdEfGh1234567',
  'https://docs.google.com/forms/d/e/1FAIpQLSdEXAMPLEexampleEXAMPLEexampleEXAMPLEexample0/viewform',
  'https://forms.example.test/short-form-1',
  '01234567',
  'HELLO WORLD',
  'Meals for New Moms & Dads — Riverbend 1st Ward (example) ✓',
  'x',
];

describe('the vendored QR encoder (pages/qr.js)', () => {
  it('matches the upstream uqr encoder module for module (same version, level and mask)', () => {
    for (const text of VECTORS) {
      const ours = GPQR.encode(text, { ecc: 'M', border: 4 });
      const theirs = uqrEncode(text, { ecc: 'M', boostEcc: true, border: 4 });
      expect([text, ours.version, ours.mask, ours.size]).toEqual([text, theirs.version, theirs.maskPattern, theirs.size]);
      expect(JSON.parse(JSON.stringify(ours.modules))).toEqual(theirs.data);
    }
  });

  it('every code decodes back to its text with valid format bits and Reed-Solomon blocks', () => {
    for (const text of VECTORS) {
      const qr = GPQR.encode(text);
      const d = decode(qr.modules, 4);
      expect(d.text).toBe(text);
      expect(d.version).toBe(qr.version);
      expect(d.mask).toBe(qr.mask);
      expect(d.level).toBe(qr.ecc);
      expect(['M', 'Q', 'H']).toContain(d.level); // at least M, boosted when it fits
    }
  });

  it('the decoder is a real check: one flipped data module fails it', () => {
    const qr = GPQR.encode('https://forms.gle/AbCdEfGh1234567');
    const rows = qr.modules.map((r) => r.slice());
    const last = qr.size - 5; // bottom-right corner of the symbol: always data
    rows[last][last] = !rows[last][last];
    expect(() => decode(rows, 4)).toThrow('Reed-Solomon');
  });

  it('a short forms link is a small code with a 4-module quiet zone', () => {
    const qr = GPQR.encode('https://forms.gle/AbCdEfGh1234567');
    expect(qr.version).toBeLessThanOrEqual(3);
    expect(qr.size).toBe(qr.version * 4 + 17 + 8);
    expect(qr.modules.every((r) => r.length === qr.size)).toBe(true);
  });

  it('is inlined into the leader page only, without a closing script tag inside', () => {
    const src = readFileSync(join(GP_DIR, 'pages', 'qr.js'), 'utf8');
    expect(src).not.toMatch(/<\/script/i);
    expect(src).toContain('MIT License');
    expect(src).toContain('Copyright (c) Project Nayuki');
    expect(buildPage('leader')).toContain('var GPQR = (function');
    for (const name of PAGE_NAMES.filter((n) => n !== 'leader')) expect(buildPage(name)).not.toContain('GPQR');
    // No outside QR service anywhere.
    for (const name of PAGE_NAMES) expect(buildPage(name)).not.toMatch(/chart\.googleapis|api\.qrserver|quickchart|goqr/i);
  });
});
