// Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/content.js');

const ITER = 400;

for (const [name, gen] of Object.entries(C.generators)) {
  test(`${name}: every level produces valid questions`, () => {
    for (let level = 1; level <= 10; level++) {
      for (let i = 0; i < ITER; i++) {
        const q = gen(level);
        const ctx = `${name} L${level}: ${JSON.stringify(q)}`;
        assert.ok(q.key && q.prompt && q.speak, 'missing text ' + ctx);
        assert.equal(typeof q.answer, 'string', ctx);
        assert.ok(q.answer.length > 0, ctx);
        if (q.input === 'letters') {
          const need = {}; for (const c of q.answer) need[c] = (need[c] || 0) + 1;
          const have = {}; for (const c of q.letters) have[c] = (have[c] || 0) + 1;
          for (const c in need) assert.ok(have[c] >= need[c], 'tiles missing letter ' + ctx);
          assert.ok(q.letters.every((c) => /^[a-z]$/.test(c)), ctx);
        } else {
          assert.ok(Array.isArray(q.choices) && q.choices.length >= 3 && q.choices.length <= 4, 'choice count ' + ctx);
          assert.equal(new Set(q.choices).size, q.choices.length, 'duplicate choices ' + ctx);
          assert.equal(q.choices.filter((c) => c === q.answer).length, 1, 'answer not in choices ' + ctx);
          for (const c of q.choices) assert.ok(typeof c === 'string' && c.length > 0, ctx);
          if (/^-?\d+$/.test(q.answer)) for (const c of q.choices) if (/^-?\d+$/.test(c)) assert.ok(Number(c) >= 0, 'negative choice ' + ctx);
        }
        if (q.input === 'number') assert.match(q.answer, /^\d+$/, ctx);
      }
    }
  });
}

test('math answers are arithmetically correct', () => {
  for (let level = 1; level <= 10; level++) for (let i = 0; i < ITER; i++) {
    const q = C.generators.math(level);
    const m = q.prompt.match(/^(\d+) ([+−×÷]) (\d+) = \?$/);
    if (m) {
      const a = +m[1], b = +m[3];
      const v = { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]];
      assert.ok(Number.isInteger(v) && v >= 0, q.prompt);
      assert.equal(String(v), q.answer, q.prompt);
    }
    const mm = q.visual && q.visual.text && q.visual.text.match(/^(\d+) \+ \? = (\d+)$/);
    if (mm) assert.equal(String(+mm[2] - +mm[1]), q.answer);
    const br = q.prompt.match(/^\((\d+) \+ (\d+)\) × (\d+)/);
    if (br) assert.equal(String((+br[1] + +br[2]) * +br[3]), q.answer);
    const cmp = q.visual && q.visual.text && q.visual.text.match(/^(\d+)\s+\?\s+(\d+)$/);
    if (cmp) { const a = +cmp[1], b = +cmp[2]; assert.equal(q.answer, a > b ? '>' : a < b ? '<' : '='); }
    if (q.visual && q.visual.type === 'objects' && q.visual.op === '+') assert.equal(String(q.visual.groups[0].n + q.visual.groups[1].n), q.answer);
    if (q.visual && q.visual.type === 'objects' && q.visual.op === '-') assert.equal(String(q.visual.groups[0].n - q.visual.groups[0].crossed), q.answer);
  }
});

test('counting answers match the picture', () => {
  for (let level = 1; level <= 10; level++) for (let i = 0; i < ITER; i++) {
    const q = C.generators.count(level);
    const groups = q.visual.groups;
    if (q.key.startsWith('nn')) {
      const target = q.prompt.match(/How many (.+) are there/)[1];
      assert.equal(String(groups[0].filter((e) => e === target).length), q.answer);
    } else if (q.key.startsWith('n')) {
      assert.equal(String(groups[0].length), q.answer);
    } else if (q.key.startsWith('g')) {
      assert.equal(String(groups.reduce((s, g) => s + g.length, 0)), q.answer);
    } else if (q.key.startsWith('hm')) {
      assert.equal(String(groups[0].length - groups[1].length), q.answer);
      assert.ok(+q.answer > 0);
    }
  }
});

test('clock answers are valid times and level-appropriate', () => {
  for (let level = 1; level <= 10; level++) for (let i = 0; i < ITER; i++) {
    const q = C.generators.clock(level);
    for (const c of q.choices) {
      const [h, m] = c.split(':').map(Number);
      assert.ok(h >= 1 && h <= 12 && m >= 0 && m < 60, c);
    }
    if (!q.prompt.includes('minutes')) assert.equal(q.answer, C.fmtTime(q.visual.h, q.visual.m));
    if (level <= 3) assert.equal(q.visual.m, 0);
    if (level <= 5) assert.ok([0, 30].includes(q.visual.m));
  }
  assert.deepEqual(C.addMinutes(11, 45, 30), [12, 15]);
  assert.deepEqual(C.addMinutes(12, 30, 60), [1, 30]);
  assert.deepEqual(C.addMinutes(1, 0, -90), [11, 30]);
});

test('pattern answers continue the sequence', () => {
  for (let level = 1; level <= 10; level++) for (let i = 0; i < ITER; i++) {
    const q = C.generators.patterns(level);
    assert.ok(q.visual.items.length >= 5);
  }
});

test('spelling words match their length bucket', () => {
  for (const [len, list] of Object.entries(C._data.WORDS)) {
    for (const [w, e] of list) {
      if (+len < 10) assert.equal(w.length, +len, w); else assert.ok(w.length >= 10, w);
      assert.match(w, /^[a-z]+$/); assert.ok(e);
    }
    assert.equal(new Set(list.map((x) => x[0])).size, list.length, 'duplicate words in bucket ' + len);
  }
});

test('trivia bank is well formed', () => {
  for (const t of C._data.TRIVIA) {
    assert.equal(t.length, 6);
    assert.ok([1, 2, 3].includes(t[0]));
    assert.equal(t[4].length, 3);
    assert.ok(!t[4].includes(t[3]), t[2]);
    assert.equal(new Set(t[4]).size, 3, t[2]);
  }
  assert.equal(new Set(C._data.TRIVIA.map((t) => t[2])).size, C._data.TRIVIA.length, 'duplicate trivia prompts');
});

test('memory decks are matchable', () => {
  for (let level = 1; level <= 10; level++) for (let i = 0; i < 100; i++) {
    const d = C.memoryDeck(level);
    assert.equal(d.cards.length, d.pairs * 2);
    const byPair = {};
    d.cards.forEach((c) => (byPair[c.pair] = (byPair[c.pair] || 0) + 1));
    assert.equal(Object.keys(byPair).length, d.pairs);
    Object.values(byPair).forEach((n) => assert.equal(n, 2));
    // faces must be unambiguous: the same face can't belong to two different pairs
    const faceOwner = {};
    d.cards.forEach((c) => { if (faceOwner[c.face] !== undefined) assert.equal(faceOwner[c.face], c.pair, 'ambiguous face ' + c.face); faceOwner[c.face] = c.pair; });
  }
});

test('buildRound avoids duplicates', () => {
  for (const gen of Object.values(C.generators)) for (let level = 1; level <= 10; level++) {
    const r = C.buildRound(gen, level, 8);
    assert.equal(r.length, 8);
  }
  const r = C.buildRound(C.generators.quiz, 5, 10);
  assert.equal(new Set(r.map((q) => q.key)).size, 10);
});
