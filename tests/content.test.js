// Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/content.js');

const ITER = 250;
const LANGS = ['en', 'pl'];

for (const lang of LANGS) {
  const L = C._data.P(lang);
  const letterRe = new RegExp(`^[${L.alphabet}]$`);

  for (const [name, gen] of Object.entries(C.generators)) {
    test(`[${lang}] ${name}: every level produces valid questions`, () => {
      for (let level = 1; level <= 10; level++) {
        for (let i = 0; i < ITER; i++) {
          const q = gen(level, undefined, lang);
          const ctx = `${lang} ${name} L${level}: ${JSON.stringify(q)}`;
          assert.ok(q.key && q.prompt && q.speak && q.topic, 'missing text ' + ctx);
          assert.ok(!/undefined|NaN|\[object/.test(q.prompt + q.speak + q.explain), 'broken text ' + ctx);
          assert.equal(typeof q.answer, 'string', ctx);
          assert.ok(q.answer.length > 0, ctx);
          if (q.input === 'letters') {
            const need = {}; for (const c of q.answer) need[c] = (need[c] || 0) + 1;
            const have = {}; for (const c of q.letters) have[c] = (have[c] || 0) + 1;
            for (const c in need) assert.ok(have[c] >= need[c], 'tiles missing letter ' + ctx);
            assert.ok(q.letters.every((c) => letterRe.test(c)), 'tile not in alphabet ' + ctx);
          } else {
            assert.ok(Array.isArray(q.choices) && q.choices.length >= 3 && q.choices.length <= 4, 'choice count ' + ctx);
            assert.equal(new Set(q.choices).size, q.choices.length, 'duplicate choices ' + ctx);
            assert.equal(q.choices.filter((c) => c === q.answer).length, 1, 'answer not in choices ' + ctx);
            if (/^-?\d+$/.test(q.answer)) for (const c of q.choices) if (/^-?\d+$/.test(c)) assert.ok(Number(c) >= 0, 'negative choice ' + ctx);
          }
          if (q.input === 'number') assert.match(q.answer, /^\d+$/, ctx);
        }
      }
    });
  }

  test(`[${lang}] math answers are arithmetically correct`, () => {
    for (let level = 1; level <= 10; level++) for (let i = 0; i < ITER; i++) {
      const q = C.generators.math(level, undefined, lang);
      const m = q.prompt.match(/^(\d+) ([+−×÷]) (\d+) = \?$/);
      if (m) {
        const a = +m[1], b = +m[3];
        const v = { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]];
        assert.ok(Number.isInteger(v) && v >= 0, q.prompt);
        assert.equal(String(v), q.answer, q.prompt);
      }
      const t = q.visual && q.visual.text;
      const mm = t && t.match(/^(\d+) \+ \? = (\d+)$/);
      if (mm) assert.equal(String(+mm[2] - +mm[1]), q.answer);
      const br = q.prompt.match(/^\((\d+) \+ (\d+)\) × (\d+)/);
      if (br) assert.equal(String((+br[1] + +br[2]) * +br[3]), q.answer);
      const cmp = t && t.match(/^(\d+)\s+\?\s+(\d+)$/);
      if (cmp) { const a = +cmp[1], b = +cmp[2]; assert.equal(q.answer, a > b ? '>' : a < b ? '<' : '='); }
      if (q.visual && q.visual.type === 'objects' && q.visual.op === '+') assert.equal(String(q.visual.groups[0].n + q.visual.groups[1].n), q.answer);
      if (q.visual && q.visual.type === 'objects' && q.visual.op === '-') assert.equal(String(q.visual.groups[0].n - q.visual.groups[0].crossed), q.answer);
    }
  });

  test(`[${lang}] counting answers match the picture`, () => {
    for (let level = 1; level <= 10; level++) for (let i = 0; i < ITER; i++) {
      const q = C.generators.count(level, undefined, lang);
      const groups = q.visual.groups;
      if (q.key.startsWith('nn')) assert.equal(String(groups[0].filter((e) => e === q.target).length), q.answer);
      else if (q.key.startsWith('n')) assert.equal(String(groups[0].length), q.answer);
      else if (q.key.startsWith('g')) assert.equal(String(groups.reduce((s, g) => s + g.length, 0)), q.answer);
      else if (q.key.startsWith('hm')) { assert.equal(String(groups[0].length - groups[1].length), q.answer); assert.ok(+q.answer > 0); }
    }
  });

  test(`[${lang}] clock answers are valid times and level-appropriate`, () => {
    for (let level = 1; level <= 10; level++) for (let i = 0; i < ITER; i++) {
      const q = C.generators.clock(level, undefined, lang);
      for (const c of q.choices) { const [h, m] = c.split(':').map(Number); assert.ok(h >= 1 && h <= 12 && m >= 0 && m < 60, c); }
      if (q.prompt === L.clock.prompt) assert.equal(q.answer, C.fmtTime(q.visual.h, q.visual.m));
      if (level <= 3) assert.equal(q.visual.m, 0);
      if (level <= 5) assert.ok([0, 30].includes(q.visual.m));
    }
  });

  test(`[${lang}] spelling words match their length bucket and alphabet`, () => {
    for (const [len, list] of Object.entries(L.WORDS)) {
      assert.ok(list.length >= 5, `bucket ${len} too small`);
      for (const [w, e] of list) {
        if (+len < 10) assert.equal(w.length, +len, w); else assert.ok(w.length >= 10, w);
        for (const ch of w) assert.ok(L.alphabet.includes(ch), `${w} has letter outside alphabet`);
        assert.ok(e);
      }
      assert.equal(new Set(list.map((x) => x[0])).size, list.length, 'duplicate words in bucket ' + len);
    }
  });

  test(`[${lang}] word data is consistent`, () => {
    for (const [a, b] of L.RHYMES) for (const d of L.RHYME_DISTRACT) assert.ok(d !== a && d !== b, `${d} is in a rhyme pair`);
    const opp = L.OPPOSITES.flat(), syn = L.SYNONYMS.flat();
    assert.ok(opp.length && syn.length);
    for (const [s, p] of L.PLURALS) assert.ok(!L.wrongPlurals(s).filter((x) => x !== p && x !== s).includes(p));
    for (const [w] of L.START) assert.ok(L.alphabet.includes(w[0].toLowerCase()), w);
  });

  test(`[${lang}] trivia bank is well formed`, () => {
    for (const t of L.TRIVIA) {
      assert.equal(t.length, 6);
      assert.ok([1, 2, 3].includes(t[0]));
      assert.equal(t[4].length, 3);
      assert.ok(!t[4].includes(t[3]), t[2]);
      assert.equal(new Set(t[4]).size, 3, t[2]);
    }
    assert.equal(new Set(L.TRIVIA.map((t) => t[2])).size, L.TRIVIA.length, 'duplicate trivia prompts');
    for (const band of [1, 2, 3]) assert.ok(L.TRIVIA.filter((t) => t[0] === band).length >= 15, 'band ' + band);
  });

  test(`[${lang}] memory decks are matchable`, () => {
    for (let level = 1; level <= 10; level++) for (let i = 0; i < 60; i++) {
      const d = C.memoryDeck(level, undefined, lang);
      assert.equal(d.cards.length, d.pairs * 2);
      const faceOwner = {};
      d.cards.forEach((c) => { if (faceOwner[c.face] !== undefined) assert.equal(faceOwner[c.face], c.pair, 'ambiguous face ' + c.face); faceOwner[c.face] = c.pair; });
    }
  });

  test(`[${lang}] buildRound avoids duplicates`, () => {
    for (const gen of Object.values(C.generators)) for (let level = 1; level <= 10; level++) assert.equal(C.buildRound(gen, level, 8, undefined, lang).length, 8);
    const r = C.buildRound(C.generators.quiz, 5, 10, undefined, lang);
    assert.equal(new Set(r.map((q) => q.key)).size, 10);
  });
}

test('Polish plurals', () => {
  const f = (n) => C.plPlural(n, 'kot', 'koty', 'kotów');
  assert.deepEqual([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 102].map(f), ['kot', 'koty', 'koty', 'kotów', 'kotów', 'kotów', 'kotów', 'kotów', 'koty', 'kotów', 'koty']);
});

test('Polish clock phrases', () => {
  assert.equal(C.sayTime(3, 0, 'pl'), 'trzecia');
  assert.equal(C.sayTime(3, 30, 'pl'), 'wpół do czwartej');
  assert.equal(C.sayTime(12, 30, 'pl'), 'wpół do pierwszej');
  assert.equal(C.sayTime(7, 15, 'pl'), 'kwadrans po siódmej');
  assert.equal(C.sayTime(7, 45, 'pl'), 'za kwadrans ósma');
  assert.equal(C.sayTime(12, 45, 'pl'), 'za kwadrans pierwsza');
  assert.equal(C.sayTime(9, 45, 'en'), 'quarter to 10');
  assert.deepEqual(C.addMinutes(11, 45, 30), [12, 15]);
  assert.deepEqual(C.addMinutes(1, 0, -90), [11, 30]);
});
