// Tiny image fixtures for the theme tests: just the headers each check reads (no binary files).

function bytes(...parts: Array<number[] | Uint8Array | string>): Uint8Array {
  const out: number[] = [];
  for (const p of parts) {
    if (typeof p === 'string') for (const ch of p) out.push(ch.charCodeAt(0));
    else out.push(...p);
  }
  return new Uint8Array(out);
}

function u32(n: number): number[] {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}

// PNG signature + an IHDR chunk with the given size (CRC not checked), padded to `size` bytes.
export function pngBytes(width: number, height: number, size = 64): Uint8Array {
  const head = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], u32(13), 'IHDR', u32(width), u32(height), [8, 6, 0, 0, 0], u32(0));
  const out = new Uint8Array(Math.max(size, head.length));
  out.set(head);
  return out;
}

export function jpegBytes(size = 64): Uint8Array {
  const out = new Uint8Array(size);
  out.set([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00]);
  return out;
}

export function webpBytes(size = 64): Uint8Array {
  const out = new Uint8Array(size);
  out.set(bytes('RIFF', u32(size - 8).reverse(), 'WEBPVP8 '));
  return out;
}

export const SVG_BYTES = bytes('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script></svg>');
export const GIF_BYTES = bytes('GIF89a', [1, 0, 1, 0, 0, 0, 0]);
export const HTML_BYTES = bytes('<!doctype html><html><body>hi</body></html>');

export function file(data: Uint8Array, name: string, type: string): File {
  return new File([data], name, { type });
}
