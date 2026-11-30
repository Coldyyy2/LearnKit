/* LearnKit – Buddy Brain core.
 * Text normalisation, number words (EN + PL), math expression parsing,
 * hashed text features and the runtime for a tiny neural network.
 * 100% local: no network, no external AI, no API keys. Runs in the browser and in Node. */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------
  // Text helpers
  // ---------------------------------------------------------------------
  const DIA = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
  const strip = (s) => String(s).replace(/[ąćęłńóśźż]/g, (c) => DIA[c]);
  const hasDia = (s) => /[ąćęłńóśźż]/.test(s);
  const lower = (s) => String(s || '').normalize('NFKC').toLowerCase();
  /** Letter / digit words, lower-case, apostrophes removed ("what's" -> "whats"). */
  const words = (s) => lower(s).replace(/['’`]/g, '').match(/[\p{L}\p{N}]+/gu) || [];

  // ---------------------------------------------------------------------
  // Number words -> digits (keys are stored without Polish diacritics)
  // ---------------------------------------------------------------------
  const UNIT = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    jeden: 1, jedna: 1, jedno: 1, dwa: 2, dwie: 2, trzy: 3, cztery: 4, piec: 5, szesc: 6, siedem: 7, osiem: 8, dziewiec: 9 };
  const TEEN = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
    dziesiec: 10, jedenascie: 11, dwanascie: 12, trzynascie: 13, czternascie: 14, pietnascie: 15, szesnascie: 16, siedemnascie: 17, osiemnascie: 18, dziewietnascie: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
    dwadziescia: 20, trzydziesci: 30, czterdziesci: 40, piecdziesiat: 50, szescdziesiat: 60, siedemdziesiat: 70, osiemdziesiat: 80, dziewiecdziesiat: 90 };
  const HUNDREDS = { sto: 100, dwiescie: 200, trzysta: 300, czterysta: 400, piecset: 500, szescset: 600, siedemset: 700, osiemset: 800, dziewiecset: 900 };
  const THOUSAND = { thousand: 1, tysiac: 1, tysiace: 1, tysiecy: 1 };
  function numKind(w) {
    const s = strip(w);
    if (s in UNIT) return ['unit', UNIT[s]];
    if (s in TEEN) return ['teen', TEEN[s]];
    if (s in TENS) return ['tens', TENS[s]];
    if (s in HUNDREDS) return ['hund', HUNDREDS[s]];
    if (s === 'hundred') return ['xhund', 100];
    if (s in THOUSAND) return ['thou', 1000];
    return null;
  }
  const ALLOWED = { // which kinds may follow which inside one number
    none: ['unit', 'teen', 'tens', 'hund', 'xhund', 'thou'], unit: ['xhund', 'thou'], teen: ['thou'], tens: ['unit', 'thou'],
    hund: ['unit', 'teen', 'tens', 'thou'], xhund: ['unit', 'teen', 'tens', 'thou'], thou: ['unit', 'teen', 'tens', 'hund'],
  };
  /** Replace runs of number words in a token list with digit strings. */
  function numberWords(tokens) {
    const out = [];
    let i = 0;
    while (i < tokens.length) {
      const k0 = numKind(tokens[i]);
      if (!k0) { out.push(tokens[i]); i++; continue; }
      let total = 0, cur = 0, last = 'none', j = i;
      while (j < tokens.length) {
        let tk = tokens[j];
        if (tk === 'and' && last === 'xhund' && j + 1 < tokens.length && numKind(tokens[j + 1])) { j++; continue; }
        const k = numKind(tk);
        if (!k || !ALLOWED[last].includes(k[0])) break;
        if (k[0] === 'xhund') cur = (cur || 1) * 100;
        else if (k[0] === 'thou') { total += (cur || 1) * 1000; cur = 0; }
        else cur += k[1];
        last = k[0]; j++;
        if (k0[0] === 'unit' && k0[1] === 0) break; // "zero" stands alone
      }
      out.push(String(total + cur));
      i = j;
    }
    return out;
  }

  // ---------------------------------------------------------------------
  // Math expressions: lexer, operator words, parser, evaluator
  // ---------------------------------------------------------------------
  const OP_WORDS = [ // [words..., op] – matched on diacritic-free tokens
    [['multiplied', 'by'], '×'], [['divided', 'by'], '÷'], [['take', 'away'], '−'], [['times'], '×'], [['plus'], '+'], [['minus'], '−'],
    [['podzielic', 'przez'], '÷'], [['podzielone', 'przez'], '÷'], [['dzielone', 'przez'], '÷'], [['pomnozone', 'przez'], '×'], [['pomnozyc', 'przez'], '×'],
    [['razy'], '×'], [['dodac'], '+'], [['odjac'], '−'], [['przez'], '÷'],
  ];
  const SYM = { '+': '+', '-': '−', '−': '−', '*': '×', '×': '×', '/': '÷', '÷': '÷', ':': '÷' };
  function lex(text) {
    let s = lower(text);
    s = s.replace(/(\d)\s*[x×]\s*(?=\d)/g, '$1 × ');
    s = s.replace(/(\p{L})-(\p{L})/gu, '$1 $2');
    s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
    s = s.replace(/(\d),(\d)/g, '$1.$2');
    // a clock time like 5:30 is not a division
    s = s.replace(/\b(\d{1,2}):(\d{2})\b/g, '$1h$2');
    const raw = s.match(/\d+(?:\.\d+)?|\d+h\d+|\p{L}+|[+\-−*/×÷:()=?<>]/gu) || [];
    const toks = numberWords(raw);
    const out = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (/^\d+h\d+$/.test(t)) { out.push({ t: 'w', v: t.replace('h', ':') }); continue; }
      if (/^\d/.test(t)) { out.push({ t: 'num', v: Number(t) }); continue; }
      if (t in SYM) { out.push({ t: 'op', v: SYM[t] }); continue; }
      if (t === '(' || t === ')') { out.push({ t }); continue; }
      if (t === 'x' && out.length && out[out.length - 1].t === 'num' && /^\d/.test(toks[i + 1] || '')) { out.push({ t: 'op', v: '×' }); continue; }
      let matched = false;
      for (const [ws, op] of OP_WORDS) {
        if (ws.every((w, k) => toks[i + k] && strip(toks[i + k]) === w)) {
          out.push({ t: 'op', v: op }); i += ws.length - 1; matched = true; break;
        }
      }
      if (!matched) out.push({ t: 'w', v: t });
    }
    return out;
  }
  const PREC = { '+': 1, '−': 1, '×': 2, '÷': 2 };
  /** Precedence-climbing parser over a token slice. Returns AST or null. */
  function parseExpr(tokens) {
    let i = 0;
    function primary() {
      const tk = tokens[i];
      if (!tk) return null;
      if (tk.t === 'num') { i++; return { n: tk.v }; }
      if (tk.t === 'op' && tk.v === '−') { i++; const p = primary(); return p ? { op: 'neg', a: p } : null; }
      if (tk.t === '(') {
        i++;
        const e = expr(1);
        if (!e || !tokens[i] || tokens[i].t !== ')') return null;
        i++; e.paren = true; return e;
      }
      return null;
    }
    function expr(minP) {
      let left = primary();
      if (!left) return null;
      while (tokens[i] && tokens[i].t === 'op' && PREC[tokens[i].v] >= minP) {
        const op = tokens[i].v; i++;
        const right = expr(PREC[op] + 1);
        if (!right) return null;
        left = { op, a: left, b: right };
      }
      return left;
    }
    const e = expr(1);
    return e && i === tokens.length ? e : null;
  }
  const countOps = (e) => (!e || e.n !== undefined ? 0 : (e.op === 'neg' ? 0 : 1) + countOps(e.a) + countOps(e.b));
  const countNums = (e) => (!e ? 0 : e.n !== undefined ? 1 : countNums(e.a) + countNums(e.b));
  /** Find the longest valid arithmetic expression inside free text. */
  function findExpression(text) {
    const toks = lex(text);
    let best = null;
    for (let s = 0; s < toks.length; s++) {
      if (!['num', 'op', '('].includes(toks[s].t)) continue;
      let e = s;
      while (e < toks.length && ['num', 'op', '(', ')'].includes(toks[e].t)) e++;
      for (let end = e; end > s; end--) {
        const slice = toks.slice(s, end);
        const ast = parseExpr(slice);
        if (ast && countOps(ast) >= 1 && countNums(ast) >= 2) {
          if (!best || slice.length > best.len) best = { ast, len: slice.length };
          break;
        }
      }
    }
    return best ? best.ast : null;
  }
  /** Verbal forms: "subtract 3 from 10", "odejmij 3 od 10", "the sum of 4 and 5"... */
  function verbalMath(text) {
    const t = numberWords(words(text)).map(strip).join(' ');
    const N = '(\\d+)';
    const rules = [
      [`\\badd ${N} (?:and|to|plus) ${N}`, (a, b) => [a, '+', b]],
      [`\\bsubtract ${N} from ${N}`, (a, b) => [b, '−', a]],
      [`\\btake ${N} (?:away )?from ${N}`, (a, b) => [b, '−', a]],
      [`\\bmultiply ${N} (?:by|and|times|with) ${N}`, (a, b) => [a, '×', b]],
      [`\\bdivide ${N} (?:by|into) ${N}`, (a, b) => [a, '÷', b]],
      [`\\bsum of ${N} and ${N}`, (a, b) => [a, '+', b]],
      [`\\bdifference (?:between|of) ${N} and ${N}`, (a, b) => [Math.max(a, b), '−', Math.min(a, b)]],
      [`\\bproduct of ${N} and ${N}`, (a, b) => [a, '×', b]],
      [`\\bdodaj ${N} (?:i|do|plus) ${N}`, (a, b) => [a, '+', b]],
      [`\\bodejmij ${N} od ${N}`, (a, b) => [b, '−', a]],
      [`\\bpomnoz ${N} (?:przez|i|razy) ${N}`, (a, b) => [a, '×', b]],
      [`\\bpodziel ${N} (?:przez|na) ${N}`, (a, b) => [a, '÷', b]],
      [`\\bsuma (?:liczb )?${N} i ${N}`, (a, b) => [a, '+', b]],
      [`\\broznica (?:liczb )?${N} i ${N}`, (a, b) => [Math.max(a, b), '−', Math.min(a, b)]],
      [`\\biloczyn (?:liczb )?${N} i ${N}`, (a, b) => [a, '×', b]],
      [`\\biloraz (?:liczb )?${N} i ${N}`, (a, b) => [a, '÷', b]],
    ];
    for (const [re, f] of rules) {
      const m = new RegExp(re).exec(t);
      if (m) { const [a, op, b] = f(Number(m[1]), Number(m[2])); return { op, a: { n: a }, b: { n: b } }; }
    }
    return null;
  }
  /** Numbers mentioned in a text (digits or number words), in order. */
  function numbersIn(text) {
    return lex(text).filter((t) => t.t === 'num').map((t) => t.v);
  }

  // ---------------------------------------------------------------------
  // Features for the classifier (feature hashing, L2-normalised)
  // ---------------------------------------------------------------------
  function fnv(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /** Tokens used by the model: lower-case, no diacritics, numbers -> '#'. */
  function modelTokens(text) {
    return numberWords(words(text)).map((w) => (/^\d/.test(w) ? '#' : strip(w)));
  }
  function featurize(text, dim) {
    const toks = modelTokens(text);
    const f = new Map();
    const add = (key, w) => { const k = fnv(key) % dim; f.set(k, (f.get(k) || 0) + (w || 1)); };
    toks.forEach((t, i) => {
      add('w:' + t);
      if (i) add('b:' + toks[i - 1] + '_' + t, 0.7);
      if (t !== '#') {
        const s = '^' + t + '$';
        for (let k = 0; k + 3 <= s.length; k++) add('c:' + s.slice(k, k + 3), 0.5);
      }
    });
    const nums = toks.filter((t) => t === '#').length;
    add('n:' + Math.min(nums, 3), 1.5);
    if (/\?\s*$/.test(text)) add('q:?', 0.5);
    if (!toks.length) add('empty');
    let norm = 0;
    f.forEach((v) => { norm += v * v; });
    norm = Math.sqrt(norm) || 1;
    const idx = [], val = [];
    f.forEach((v, k) => { idx.push(k); val.push(v / norm); });
    return { idx, val };
  }

  // ---------------------------------------------------------------------
  // Tiny neural network runtime (one hidden layer, int8 weights)
  // ---------------------------------------------------------------------
  function b64ToInt8(b64) {
    const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Int8Array(u.buffer);
  }
  function loadModel(M) {
    const W1 = b64ToInt8(M.w1), W2 = b64ToInt8(M.w2);
    const D = M.dim, H = M.hidden, C = M.labels.length;
    const w1 = new Float32Array(D * H), w2 = new Float32Array(H * C);
    for (let i = 0; i < w1.length; i++) w1[i] = W1[i] * M.s1;
    for (let i = 0; i < w2.length; i++) w2[i] = W2[i] * M.s2;
    return makeNet(D, H, C, w1, Float32Array.from(M.b1), w2, Float32Array.from(M.b2), M.labels);
  }
  function makeNet(D, H, C, w1, b1, w2, b2, labels) {
    function forward(x) {
      const h = new Float32Array(H);
      for (let j = 0; j < H; j++) h[j] = b1[j];
      for (let k = 0; k < x.idx.length; k++) {
        const row = x.idx[k] * H, v = x.val[k];
        for (let j = 0; j < H; j++) h[j] += w1[row + j] * v;
      }
      for (let j = 0; j < H; j++) if (h[j] < 0) h[j] = 0;
      const z = new Float32Array(C);
      for (let c = 0; c < C; c++) z[c] = b2[c];
      for (let j = 0; j < H; j++) { if (!h[j]) continue; const r = j * C; for (let c = 0; c < C; c++) z[c] += h[j] * w2[r + c]; }
      let mx = -Infinity;
      for (let c = 0; c < C; c++) mx = Math.max(mx, z[c]);
      let sum = 0;
      for (let c = 0; c < C; c++) { z[c] = Math.exp(z[c] - mx); sum += z[c]; }
      for (let c = 0; c < C; c++) z[c] /= sum;
      return { h, p: z };
    }
    return {
      D, H, C, labels, w1, b1, w2, b2, forward,
      params: D * H + H + H * C + C,
      /** Ranked intents for a piece of text. */
      classify(text) {
        const { p } = forward(featurize(text, D));
        return labels.map((label, i) => ({ label, p: p[i] })).sort((a, b) => b.p - a.p);
      },
    };
  }

  // ---------------------------------------------------------------------
  // Fuzzy matching
  // ---------------------------------------------------------------------
  /** Optimal string alignment distance (Damerau-Levenshtein with adjacent swaps). */
  function editDistance(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    const d = Array.from({ length: m + 1 }, (_, i) => { const r = new Array(n + 1).fill(0); r[0] = i; return r; });
    for (let j = 0; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[m][n];
  }

  /** Small deterministic PRNG (for training and tests). */
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const BrainCore = {
    strip, hasDia, lower, words, numberWords, lex, parseExpr, findExpression, verbalMath, numbersIn,
    featurize, modelTokens, fnv, loadModel, makeNet, editDistance, mulberry32, countOps,
  };
  root.LK = root.LK || {};
  root.LK.BrainCore = BrainCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = BrainCore;
})(typeof window !== 'undefined' ? window : globalThis);
