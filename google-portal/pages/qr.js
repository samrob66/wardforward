/* QR code encoder for the leader page's Forms tab (2.7, decision 29). Inlined by build.mjs into
   leader.html only, so a form link is drawn in the page and never sent to an outside QR service.

   Vendored: a plain-ES5 port of the encoder in uqr 0.1.3 (https://github.com/unjs/uqr, the copy
   the WardForward Worker already depends on), itself a port of Project Nayuki's QR Code
   generator library. Only encoding is kept (no ANSI, Unicode or SVG renderers).

   MIT License

   Copyright (c) Project Nayuki
   Copyright (c) 2023 Anthony Fu <https://github.com/antfu>

   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE. */
var GPQR = (function () {
  'use strict';

  // [ordinal, format bits] per error correction level.
  var ECC = { L: [0, 1], M: [1, 0], Q: [2, 3], H: [3, 2] };
  var NUMERIC_REGEX = /^\d*$/;
  var ALPHANUMERIC_REGEX = /^[A-Z0-9 $%*+.\/:-]*$/;
  var ALPHANUMERIC_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  var PENALTY_N1 = 3;
  var PENALTY_N2 = 3;
  var PENALTY_N3 = 40;
  var PENALTY_N4 = 10;
  var ECC_CODEWORDS_PER_BLOCK = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  ];
  var NUM_ERROR_CORRECTION_BLOCKS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
  ];
  var MODE_NUMERIC = [1, 10, 12, 14];
  var MODE_ALPHANUMERIC = [2, 9, 11, 13];
  var MODE_BYTE = [4, 8, 16, 16];

  function getBit(x, i) {
    return ((x >>> i) & 1) !== 0;
  }

  function appendBits(val, len, bb) {
    if (len < 0 || len > 31 || val >>> len !== 0) throw new RangeError('Value out of range');
    for (var i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1);
  }

  function numCharCountBits(mode, ver) {
    return mode[Math.floor((ver + 7) / 17) + 1];
  }

  function toUtf8ByteArray(str) {
    str = encodeURI(str);
    var result = [];
    for (var i = 0; i < str.length; i++) {
      if (str.charAt(i) !== '%') {
        result.push(str.charCodeAt(i));
      } else {
        result.push(parseInt(str.substring(i + 1, i + 3), 16));
        i += 2;
      }
    }
    return result;
  }

  function segment(mode, numChars, bits) {
    return { mode: mode, numChars: numChars, bits: bits };
  }

  function makeSegments(text) {
    var bb = [];
    var i;
    if (text === '') return [];
    if (NUMERIC_REGEX.test(text)) {
      for (i = 0; i < text.length; ) {
        var n = Math.min(text.length - i, 3);
        appendBits(parseInt(text.substring(i, i + n), 10), n * 3 + 1, bb);
        i += n;
      }
      return [segment(MODE_NUMERIC, text.length, bb)];
    }
    if (ALPHANUMERIC_REGEX.test(text)) {
      for (i = 0; i + 2 <= text.length; i += 2) {
        appendBits(ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)) * 45 + ALPHANUMERIC_CHARSET.indexOf(text.charAt(i + 1)), 11, bb);
      }
      if (i < text.length) appendBits(ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)), 6, bb);
      return [segment(MODE_ALPHANUMERIC, text.length, bb)];
    }
    var bytes = toUtf8ByteArray(text);
    for (i = 0; i < bytes.length; i++) appendBits(bytes[i], 8, bb);
    return [segment(MODE_BYTE, bytes.length, bb)];
  }

  function getTotalBits(segs, version) {
    var result = 0;
    for (var i = 0; i < segs.length; i++) {
      var ccbits = numCharCountBits(segs[i].mode, version);
      if (segs[i].numChars >= 1 << ccbits) return Infinity;
      result += 4 + ccbits + segs[i].bits.length;
    }
    return result;
  }

  function getNumRawDataModules(ver) {
    var result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }

  function getNumDataCodewords(ver, ecl) {
    return Math.floor(getNumRawDataModules(ver) / 8) - ECC_CODEWORDS_PER_BLOCK[ecl[0]][ver] * NUM_ERROR_CORRECTION_BLOCKS[ecl[0]][ver];
  }

  function rsMultiply(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  function rsDivisor(degree) {
    var result = [];
    var i;
    for (i = 0; i < degree - 1; i++) result.push(0);
    result.push(1);
    var root = 1;
    for (i = 0; i < degree; i++) {
      for (var j = 0; j < result.length; j++) {
        result[j] = rsMultiply(result[j], root);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      root = rsMultiply(root, 0x02);
    }
    return result;
  }

  function rsRemainder(data, divisor) {
    var result = divisor.map(function () {
      return 0;
    });
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ result.shift();
      result.push(0);
      for (var j = 0; j < divisor.length; j++) result[j] ^= rsMultiply(divisor[j], factor);
    }
    return result;
  }

  /** The symbol for (version, ecl, data codewords, mask or -1 for the best). */
  function QrCode(version, ecl, dataCodewords, msk) {
    var self = this;
    var i;
    this.version = version;
    this.ecl = ecl;
    this.size = version * 4 + 17;
    this.modules = [];
    this.isFunction = [];
    for (i = 0; i < this.size; i++) {
      var row = [];
      var fn = [];
      for (var j = 0; j < this.size; j++) {
        row.push(false);
        fn.push(false);
      }
      this.modules.push(row);
      this.isFunction.push(fn);
    }
    this.drawFunctionPatterns();
    this.drawCodewords(this.addEccAndInterleave(dataCodewords));
    if (msk === -1) {
      var minPenalty = 1e9;
      for (i = 0; i < 8; i++) {
        self.applyMask(i);
        self.drawFormatBits(i);
        var penalty = self.getPenaltyScore();
        if (penalty < minPenalty) {
          msk = i;
          minPenalty = penalty;
        }
        self.applyMask(i);
      }
    }
    this.mask = msk;
    this.applyMask(msk);
    this.drawFormatBits(msk);
  }

  QrCode.prototype.setFunctionModule = function (x, y, isDark) {
    this.modules[y][x] = isDark;
    this.isFunction[y][x] = true;
  };

  QrCode.prototype.drawFunctionPatterns = function () {
    var i;
    for (i = 0; i < this.size; i++) {
      this.setFunctionModule(6, i, i % 2 === 0);
      this.setFunctionModule(i, 6, i % 2 === 0);
    }
    this.drawFinderPattern(3, 3);
    this.drawFinderPattern(this.size - 4, 3);
    this.drawFinderPattern(3, this.size - 4);
    var pos = this.getAlignmentPatternPositions();
    var n = pos.length;
    for (i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        if (!((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))) this.drawAlignmentPattern(pos[i], pos[j]);
      }
    }
    this.drawFormatBits(0);
    this.drawVersion();
  };

  QrCode.prototype.drawFormatBits = function (mask) {
    var data = (this.ecl[1] << 3) | mask;
    var rem = data;
    var i;
    for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var bits = ((data << 10) | rem) ^ 0x5412;
    for (i = 0; i <= 5; i++) this.setFunctionModule(8, i, getBit(bits, i));
    this.setFunctionModule(8, 7, getBit(bits, 6));
    this.setFunctionModule(8, 8, getBit(bits, 7));
    this.setFunctionModule(7, 8, getBit(bits, 8));
    for (i = 9; i < 15; i++) this.setFunctionModule(14 - i, 8, getBit(bits, i));
    for (i = 0; i < 8; i++) this.setFunctionModule(this.size - 1 - i, 8, getBit(bits, i));
    for (i = 8; i < 15; i++) this.setFunctionModule(8, this.size - 15 + i, getBit(bits, i));
    this.setFunctionModule(8, this.size - 8, true);
  };

  QrCode.prototype.drawVersion = function () {
    if (this.version < 7) return;
    var rem = this.version;
    var i;
    for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    var bits = (this.version << 12) | rem;
    for (i = 0; i < 18; i++) {
      var color = getBit(bits, i);
      var a = this.size - 11 + (i % 3);
      var b = Math.floor(i / 3);
      this.setFunctionModule(a, b, color);
      this.setFunctionModule(b, a, color);
    }
  };

  QrCode.prototype.drawFinderPattern = function (x, y) {
    for (var dy = -4; dy <= 4; dy++) {
      for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy));
        var xx = x + dx;
        var yy = y + dy;
        if (xx >= 0 && xx < this.size && yy >= 0 && yy < this.size) this.setFunctionModule(xx, yy, dist !== 2 && dist !== 4);
      }
    }
  };

  QrCode.prototype.drawAlignmentPattern = function (x, y) {
    for (var dy = -2; dy <= 2; dy++) {
      for (var dx = -2; dx <= 2; dx++) this.setFunctionModule(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  };

  QrCode.prototype.getAlignmentPatternPositions = function () {
    if (this.version === 1) return [];
    var numAlign = Math.floor(this.version / 7) + 2;
    var step = this.version === 32 ? 26 : Math.ceil((this.version * 4 + 4) / (numAlign * 2 - 2)) * 2;
    var result = [6];
    for (var pos = this.size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
  };

  QrCode.prototype.addEccAndInterleave = function (data) {
    var ver = this.version;
    var ecl = this.ecl;
    var numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ecl[0]][ver];
    var blockEccLen = ECC_CODEWORDS_PER_BLOCK[ecl[0]][ver];
    var rawCodewords = Math.floor(getNumRawDataModules(ver) / 8);
    var numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    var shortBlockLen = Math.floor(rawCodewords / numBlocks);
    var blocks = [];
    var div = rsDivisor(blockEccLen);
    var i;
    var k = 0;
    for (i = 0; i < numBlocks; i++) {
      var dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));
      k += dat.length;
      var ecc = rsRemainder(dat, div);
      if (i < numShortBlocks) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var result = [];
    for (i = 0; i < blocks[0].length; i++) {
      for (var j = 0; j < blocks.length; j++) {
        if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) result.push(blocks[j][i]);
      }
    }
    return result;
  };

  QrCode.prototype.drawCodewords = function (data) {
    var i = 0;
    for (var right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < this.size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? this.size - 1 - vert : vert;
          if (!this.isFunction[y][x] && i < data.length * 8) {
            this.modules[y][x] = getBit(data[i >>> 3], 7 - (i & 7));
            i++;
          }
        }
      }
    }
  };

  QrCode.prototype.applyMask = function (mask) {
    for (var y = 0; y < this.size; y++) {
      for (var x = 0; x < this.size; x++) {
        var invert;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;
          case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          case 7: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          default: throw new RangeError('Mask value out of range');
        }
        if (!this.isFunction[y][x] && invert) this.modules[y][x] = !this.modules[y][x];
      }
    }
  };

  QrCode.prototype.finderPenaltyCountPatterns = function (h) {
    var n = h[1];
    var core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n;
    return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0);
  };

  QrCode.prototype.finderPenaltyTerminateAndCount = function (color, length, h) {
    if (color) {
      this.finderPenaltyAddHistory(length, h);
      length = 0;
    }
    length += this.size;
    this.finderPenaltyAddHistory(length, h);
    return this.finderPenaltyCountPatterns(h);
  };

  QrCode.prototype.finderPenaltyAddHistory = function (length, h) {
    if (h[0] === 0) length += this.size;
    h.pop();
    h.unshift(length);
  };

  QrCode.prototype.getPenaltyScore = function () {
    var result = 0;
    var size = this.size;
    var m = this.modules;
    var x;
    var y;
    var color;
    var run;
    var h;
    for (y = 0; y < size; y++) {
      color = false;
      run = 0;
      h = [0, 0, 0, 0, 0, 0, 0];
      for (x = 0; x < size; x++) {
        if (m[y][x] === color) {
          run++;
          if (run === 5) result += PENALTY_N1;
          else if (run > 5) result++;
        } else {
          this.finderPenaltyAddHistory(run, h);
          if (!color) result += this.finderPenaltyCountPatterns(h) * PENALTY_N3;
          color = m[y][x];
          run = 1;
        }
      }
      result += this.finderPenaltyTerminateAndCount(color, run, h) * PENALTY_N3;
    }
    for (x = 0; x < size; x++) {
      color = false;
      run = 0;
      h = [0, 0, 0, 0, 0, 0, 0];
      for (y = 0; y < size; y++) {
        if (m[y][x] === color) {
          run++;
          if (run === 5) result += PENALTY_N1;
          else if (run > 5) result++;
        } else {
          this.finderPenaltyAddHistory(run, h);
          if (!color) result += this.finderPenaltyCountPatterns(h) * PENALTY_N3;
          color = m[y][x];
          run = 1;
        }
      }
      result += this.finderPenaltyTerminateAndCount(color, run, h) * PENALTY_N3;
    }
    for (y = 0; y < size - 1; y++) {
      for (x = 0; x < size - 1; x++) {
        color = m[y][x];
        if (color === m[y][x + 1] && color === m[y + 1][x] && color === m[y + 1][x + 1]) result += PENALTY_N2;
      }
    }
    var dark = 0;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (m[y][x]) dark++;
    var total = size * size;
    var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    result += k * PENALTY_N4;
    return result;
  };

  function encodeSegments(segs, ecl, boostEcl) {
    var version;
    var used;
    for (version = 1; ; version++) {
      var capacity = getNumDataCodewords(version, ecl) * 8;
      var u = getTotalBits(segs, version);
      if (u <= capacity) {
        used = u;
        break;
      }
      if (version >= 40) throw new RangeError('Data too long');
    }
    var levels = [ECC.M, ECC.Q, ECC.H];
    for (var li = 0; li < levels.length; li++) {
      if (boostEcl && used <= getNumDataCodewords(version, levels[li]) * 8) ecl = levels[li];
    }
    var bb = [];
    for (var si = 0; si < segs.length; si++) {
      appendBits(segs[si].mode[0], 4, bb);
      appendBits(segs[si].numChars, numCharCountBits(segs[si].mode, version), bb);
      for (var bi = 0; bi < segs[si].bits.length; bi++) bb.push(segs[si].bits[bi]);
    }
    var dataCapacityBits = getNumDataCodewords(version, ecl) * 8;
    appendBits(0, Math.min(4, dataCapacityBits - bb.length), bb);
    appendBits(0, (8 - (bb.length % 8)) % 8, bb);
    for (var pad = 0xec; bb.length < dataCapacityBits; pad ^= 0xec ^ 0x11) appendBits(pad, 8, bb);
    var words = [];
    for (var w = 0; w < Math.ceil(bb.length / 8); w++) words.push(0);
    for (var i = 0; i < bb.length; i++) words[i >>> 3] |= bb[i] << (7 - (i & 7));
    return new QrCode(version, ecl, words, -1);
  }

  /**
   * encode(text, {ecc: 'L'|'M'|'Q'|'H' (default M), border: quiet-zone modules (default 4),
   * boost: raise the level when it fits at no extra size (default true)}) →
   * {version, mask, ecc, size, modules: rows of booleans (true = dark), border included}.
   */
  function encode(text, opts) {
    opts = opts || {};
    var level = ECC.hasOwnProperty(opts.ecc) ? opts.ecc : 'M';
    var border = opts.border === undefined ? 4 : Math.max(0, opts.border | 0);
    var qr = encodeSegments(makeSegments(String(text)), ECC[level], opts.boost !== false);
    var size = qr.size + border * 2;
    var modules = [];
    for (var y = 0; y < size; y++) {
      var row = [];
      for (var x = 0; x < size; x++) {
        var qx = x - border;
        var qy = y - border;
        row.push(qx >= 0 && qy >= 0 && qx < qr.size && qy < qr.size ? qr.modules[qy][qx] : false);
      }
      modules.push(row);
    }
    var eccName = ['L', 'M', 'Q', 'H'][qr.ecl[0]];
    return { version: qr.version, mask: qr.mask, ecc: eccName, size: size, modules: modules };
  }

  return { encode: encode };
})();
