// 2.9.2: a small scanner for the page scripts, used by busy-buttons.test.mjs to check that every
// script call a person starts runs inside GP.busyCall(…).
//
// Limits (a text scan, not a JavaScript parser): it blanks out strings, template text, comments
// and regex literals (a "/" after an operator or "return" starts a regex), then matches brackets.
// A call counts as wrapped only when it sits lexically inside the parentheses of a GP.busyCall(
// … ); a call reached through a helper defined elsewhere is judged where the call is written,
// which is why act() and save() hold their own busyCall. Calls written as call(…) or GP.call(…)
// are found; any other way of reaching the script (google.script.run, fetch) is not, and pages
// use only GP.call.

/** src with the inside of strings, comments and regexes replaced by spaces (same length). */
export function mask(src) {
  const out = src.split('');
  const blank = (a, b) => {
    for (let i = a; i < b; i++) if (out[i] !== '\n') out[i] = ' ';
  };
  let i = 0;
  let lastSig = '';
  let lastWord = '';
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      const e = src.indexOf('\n', i);
      const end = e < 0 ? src.length : e;
      blank(i, end);
      i = end;
      continue;
    }
    if (c === '/' && n === '*') {
      const e = src.indexOf('*/', i + 2);
      const end = e < 0 ? src.length : e + 2;
      blank(i, end);
      i = end;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      blank(i + 1, j);
      i = j + 1;
      lastSig = c;
      continue;
    }
    if (c === '/' && (lastSig === '' || '(,=:[!&|?{};+-*%<>~^'.includes(lastSig) || lastWord === 'return')) {
      let j = i + 1;
      let inClass = false;
      while (j < src.length) {
        if (src[j] === '\\') {
          j += 2;
          continue;
        }
        if (src[j] === '[') inClass = true;
        else if (src[j] === ']') inClass = false;
        else if (src[j] === '/' && !inClass) break;
        else if (src[j] === '\n') break;
        j++;
      }
      blank(i + 1, j);
      i = j + 1;
      while (/[a-z]/.test(src[i] || '')) i++;
      lastSig = '/';
      lastWord = '';
      continue;
    }
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[\w$]/.test(c)) {
      let j = i;
      while (j < src.length && /[\w$]/.test(src[j])) j++;
      lastWord = src.slice(i, j);
      lastSig = 'w';
      i = j;
      continue;
    }
    lastSig = c;
    lastWord = '';
    i++;
  }
  return out.join('');
}

/** Index of the bracket that closes the one at open (in masked code). */
export function closing(code, open) {
  const pairs = { '(': ')', '{': '}', '[': ']' };
  const stack = [];
  for (let i = open; i < code.length; i++) {
    const c = code[i];
    if (pairs[c]) stack.push(pairs[c]);
    else if (c === ')' || c === '}' || c === ']') {
      if (stack.pop() !== c) throw new Error('unbalanced at ' + i);
      if (!stack.length) return i;
    }
  }
  throw new Error('unclosed from ' + open);
}

/** Every script call in src: { at, action, fn, wrapped }. */
export function scriptCalls(src) {
  const code = mask(src);
  const wraps = [];
  for (const m of code.matchAll(/GP\.busyCall\(/g)) {
    const open = m.index + m[0].length - 1;
    wraps.push([open, closing(code, open)]);
  }
  const fns = [];
  for (const m of code.matchAll(/function\s+([\w$]+)\s*\([^)]*\)\s*\{/g)) {
    const open = m.index + m[0].length - 1;
    fns.push({ name: m[1], from: open, to: closing(code, open) });
  }
  const found = [];
  for (const m of code.matchAll(/(^|[^\w$.])((?:GP\.)?call)\(/g)) {
    const at = m.index + m[1].length;
    const before = code.slice(Math.max(0, at - 9), at);
    if (/function\s*$/.test(before)) continue; // the definition of call() itself
    const open = at + m[2].length;
    const close = closing(code, open);
    const args = src.slice(open + 1, close);
    const lit = /^\s*['"]([\w]+)['"]/.exec(args);
    const inner = fns.filter((f) => f.from < at && at < f.to).sort((a, b) => b.from - a.from)[0];
    found.push({
      at,
      line: src.slice(0, at).split('\n').length,
      action: lit ? lit[1] : '<' + args.split(',')[0].trim() + '>',
      fn: inner ? inner.name : '<top>',
      wrapped: wraps.some(([a, b]) => a < at && at < b),
    });
  }
  return found;
}

/** The page's own inline script(s): everything between <script> and </script>. */
export function pageScripts(html) {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
}
