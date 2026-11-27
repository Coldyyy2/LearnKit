/* LearnKit – question generators for every activity.
 * Pure functions (no DOM) so they run in the browser and in Node tests.
 * Every generator: (level 1..10, rng?) => Question
 *
 * Question = {
 *   key:     string   unique-ish id used to avoid repeats in a round
 *   prompt:  string   text shown to the child
 *   speak:   string   text read aloud
 *   visual:  object?  { type: 'emoji'|'count'|'clock'|'shape'|'mix'|'sequence'|'big'|'objects', ... }
 *   input:   'choice' | 'letters' | 'number'
 *   choices: string[] (for 'choice'; also used as hint fallback for 'number')
 *   answer:  string
 *   letters: string[] (for 'letters': tiles to pick from)
 *   guide:   'all' | 'first' | 'none' (for 'letters')
 *   explain: string   shown after a miss
 * }
 */
(function (root) {
  'use strict';

  // ---------- randomness helpers ----------
  const R = (rng) => rng || Math.random;
  const randint = (a, b, rng) => a + Math.floor(R(rng)() * (b - a + 1));
  const pick = (arr, rng) => arr[Math.floor(R(rng)() * arr.length)];
  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(R(rng)() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function sample(arr, n, rng) { return shuffle(arr, rng).slice(0, n); }

  /** Numeric choices: answer + plausible, distinct, non-negative distractors. */
  function numChoices(answer, rng, count = 4, spread) {
    const set = new Set([answer]);
    const s = spread || Math.max(3, Math.round(Math.abs(answer) * 0.2));
    const offsets = shuffle([1, -1, 2, -2, 10, -10, 3, -3, 5, -5], rng);
    for (const o of offsets) {
      if (set.size >= count) break;
      const v = answer + o;
      if (v >= 0 && (o % 10 !== 0 || answer >= 10)) set.add(v);
    }
    let guard = 0;
    while (set.size < count && guard++ < 200) {
      const v = answer + randint(-s, s, rng);
      if (v >= 0) set.add(v);
    }
    let fill = 0;
    while (set.size < count) set.add(answer + count + fill++); // ultimate fallback
    return shuffle([...set].map(String), rng);
  }

  /** Text choices from a pool, always containing the answer. */
  function textChoices(answer, pool, rng, count = 4) {
    const others = shuffle(pool.filter((p) => p !== answer), rng).slice(0, count - 1);
    return shuffle([answer, ...others], rng);
  }

  const q = (o) => Object.assign({ input: 'choice', visual: null, explain: '' }, o);

  // ======================================================================
  // MATH
  // ======================================================================
  const FRUIT = ['🍎', '🍌', '🍓', '🍊', '🍇', '🍉', '🍒', '🥕', '🧁', '🍪', '⭐', '🎈'];

  function math(level, rng) {
    level = clampLevel(level);
    const r = R(rng);
    let a, b, op, ans, prompt, speak, visual = null, explain = '';

    const addSub = (max, allowSub) => {
      op = allowSub && r() < 0.5 ? '-' : '+';
      if (op === '+') { a = randint(0, max, rng); b = randint(0, max - a, rng); ans = a + b; }
      else { a = randint(1, max, rng); b = randint(0, a, rng); ans = a - b; }
    };

    if (level <= 2) {
      const max = level === 1 ? 5 : 10;
      op = '+'; a = randint(level === 1 ? 0 : 1, max - 1, rng); b = randint(1, max - a, rng); ans = a + b;
      const e = pick(FRUIT, rng);
      visual = { type: 'objects', groups: [{ emoji: e, n: a }, { emoji: e, n: b }], op: '+' };
    } else if (level <= 4) {
      addSub(level === 3 ? 10 : 20, true);
      if (level === 3 && a <= 10 && b <= 10 && b > 0) {
        const e = pick(FRUIT, rng);
        visual = op === '+'
          ? { type: 'objects', groups: [{ emoji: e, n: a }, { emoji: e, n: b }], op: '+' }
          : { type: 'objects', groups: [{ emoji: e, n: a, crossed: b }], op: '-' };
      }
    } else if (level === 5) {
      if (r() < 0.25) return compareQ(randint(10, 99, rng), randint(10, 99, rng), rng);
      addSub(50, true);
    } else if (level === 6) {
      if (r() < 0.35) { op = '×'; a = pick([2, 5, 10], rng); b = randint(1, 10, rng); ans = a * b; }
      else addSub(100, true);
    } else if (level === 7) {
      const t = r();
      if (t < 0.45) { op = '×'; a = randint(2, 10, rng); b = randint(2, 10, rng); ans = a * b; }
      else if (t < 0.75) return missingQ(randint(5, 30, rng), randint(2, 30, rng), level, rng);
      else addSub(100, true);
    } else if (level === 8) {
      const t = r();
      if (t < 0.35) { op = '×'; a = randint(2, 10, rng); b = randint(2, 10, rng); ans = a * b; }
      else if (t < 0.7) { op = '÷'; b = randint(2, 10, rng); ans = randint(1, 10, rng); a = b * ans; }
      else addSub(500, true);
    } else if (level === 9) {
      const t = r();
      if (t < 0.3) { op = '×'; a = randint(3, 12, rng); b = randint(3, 12, rng); ans = a * b; }
      else if (t < 0.6) { op = '÷'; b = randint(3, 12, rng); ans = randint(2, 12, rng); a = b * ans; }
      else if (t < 0.8) return missingQ(randint(20, 200, rng), randint(10, 200, rng), level, rng);
      else addSub(1000, true);
    } else {
      const t = r();
      if (t < 0.3) { op = '×'; a = randint(11, 49, rng); b = randint(2, 9, rng); ans = a * b; }
      else if (t < 0.55) { op = '÷'; b = randint(3, 12, rng); ans = randint(3, 15, rng); a = b * ans; }
      else if (t < 0.8) {
        const x = randint(2, 9, rng), y = randint(1, 9, rng), z = randint(2, 6, rng);
        ans = (x + y) * z;
        prompt = `(${x} + ${y}) × ${z} = ?`;
        speak = `${x} plus ${y}, in brackets, times ${z}`;
        explain = `First the brackets: ${x} + ${y} = ${x + y}. Then ${x + y} × ${z} = ${ans}.`;
        return q({ key: 'm' + prompt, prompt, speak, visual: { type: 'big', text: prompt }, choices: numChoices(ans, rng), answer: String(ans), input: inputFor(level, rng), explain, topic: 'mixed' });
      } else addSub(1000, true);
    }

    const opWord = { '+': 'plus', '-': 'minus', '×': 'times', '÷': 'divided by' }[op];
    const sym = op === '-' ? '−' : op;
    prompt = `${a} ${sym} ${b} = ?`;
    speak = `What is ${a} ${opWord} ${b}?`;
    if (!explain) {
      if (op === '+') explain = `${a} + ${b} = ${ans}. Count on ${b} from ${a}!`;
      else if (op === '-') explain = `${a} − ${b} = ${ans}. Take ${b} away from ${a}.`;
      else if (op === '×') explain = `${a} × ${b} = ${ans}. That's ${b} groups of ${a}.`;
      else explain = `${a} ÷ ${b} = ${ans}, because ${b} × ${ans} = ${a}.`;
    }
    return q({
      key: 'm' + prompt, prompt, speak,
      visual: visual || { type: 'big', text: prompt },
      choices: numChoices(ans, rng), answer: String(ans),
      input: visual ? 'choice' : inputFor(level, rng), explain,
      topic: { '+': 'addition', '-': 'subtraction', '×': 'multiplication', '÷': 'division' }[op],
    });
  }

  function inputFor(level, rng) { return level >= 7 && R(rng)() < 0.4 ? 'number' : 'choice'; }

  function compareQ(a, b, rng) {
    if (a === b && R(rng)() < 0.5) b = a + randint(1, 9, rng);
    const ans = a > b ? '>' : a < b ? '<' : '=';
    const prompt = `${a}  ?  ${b}`;
    return q({
      key: 'c' + a + '_' + b, prompt: 'Which sign goes in the middle?', speak: `Is ${a} bigger than, smaller than, or equal to ${b}?`,
      visual: { type: 'big', text: prompt }, choices: ['<', '>', '='], answer: ans,
      explain: ans === '=' ? `${a} and ${b} are the same!` : `${Math.max(a, b)} is bigger, so the open mouth faces it: ${a} ${ans} ${b}.`,
      topic: 'comparing',
    });
  }

  function missingQ(x, y, level, rng) {
    // x + ? = x + y
    const total = x + y;
    const prompt = `${x} + ? = ${total}`;
    return q({
      key: 'mm' + prompt, prompt: 'What number is missing?', speak: `${x} plus what makes ${total}?`,
      visual: { type: 'big', text: prompt }, choices: numChoices(y, rng), answer: String(y),
      input: inputFor(level, rng), explain: `${total} − ${x} = ${y}, so ${x} + ${y} = ${total}.`, topic: 'missing number',
    });
  }

  // ======================================================================
  // COUNTING
  // ======================================================================
  const COUNT_EMOJI = ['🐞', '🌻', '🐟', '🦋', '🍄', '🐣', '🍎', '⭐', '🐸', '🌈', '🐝', '🚗', '🎈', '🐢', '🍩', '🐙'];

  function counting(level, rng) {
    level = clampLevel(level);
    const r = R(rng);
    if (level <= 4 || (level <= 6 && r() < 0.4)) {
      const max = [5, 7, 10, 12, 15, 20][Math.min(level, 6) - 1];
      const min = level <= 2 ? 1 : level === 3 ? 3 : 5;
      const n = randint(min, max, rng);
      const e = pick(COUNT_EMOJI, rng);
      return q({
        key: 'n' + e + n, prompt: `How many ${e} can you count?`, speak: 'How many can you count? Touch each one as you count!',
        visual: { type: 'count', groups: [Array(n).fill(e)], tappable: true },
        choices: numChoices(n, rng, level <= 2 ? 3 : 4, 2), answer: String(n),
        explain: `There are ${n}. Try touching each one as you count!`, topic: 'counting',
      });
    }
    if (level <= 6) {
      // count one kind among two kinds
      const [e1, e2] = sample(COUNT_EMOJI, 2, rng);
      const n1 = randint(3, level === 5 ? 10 : 15, rng), n2 = randint(2, 9, rng);
      const items = shuffle([...Array(n1).fill(e1), ...Array(n2).fill(e2)], rng);
      return q({
        key: 'nn' + e1 + n1 + e2 + n2, prompt: `How many ${e1} are there?`, speak: 'Count only one kind. How many are there?',
        visual: { type: 'count', groups: [items], tappable: true },
        choices: numChoices(n1, rng, 4, 2), answer: String(n1),
        explain: `There are ${n1} ${e1} (and ${n2} ${e2}).`, topic: 'counting',
      });
    }
    if (level <= 8 || r() < 0.5) {
      // equal groups -> multiplication intro
      const g = randint(2, level === 7 ? 4 : 5, rng), each = randint(2, level === 7 ? 5 : 6, rng);
      const e = pick(COUNT_EMOJI, rng);
      return q({
        key: 'g' + e + g + 'x' + each, prompt: `${g} groups of ${each}. How many ${e} in all?`,
        speak: `There are ${g} groups with ${each} in each group. How many altogether?`,
        visual: { type: 'count', groups: Array.from({ length: g }, () => Array(each).fill(e)) },
        choices: numChoices(g * each, rng, 4, 4), answer: String(g * each),
        explain: `${g} groups of ${each} is ${g} × ${each} = ${g * each}.`, topic: 'groups',
      });
    }
    // how many more
    const [e1, e2] = sample(COUNT_EMOJI, 2, rng);
    const n1 = randint(6, 14, rng), n2 = randint(2, n1 - 1, rng);
    return q({
      key: 'hm' + e1 + n1 + e2 + n2, prompt: `How many more ${e1} than ${e2}?`, speak: 'How many more of the first kind than the second kind?',
      visual: { type: 'count', groups: [Array(n1).fill(e1), Array(n2).fill(e2)] },
      choices: numChoices(n1 - n2, rng, 4, 3), answer: String(n1 - n2),
      explain: `${n1} − ${n2} = ${n1 - n2}.`, topic: 'comparing',
    });
  }

  // ======================================================================
  // SPELLING
  // ======================================================================
  const WORDS = {
    3: [['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['bus', '🚌'], ['pig', '🐷'], ['hat', '🎩'], ['bed', '🛏️'], ['egg', '🥚'],
      ['fox', '🦊'], ['owl', '🦉'], ['bee', '🐝'], ['ant', '🐜'], ['cow', '🐮'], ['box', '📦'], ['car', '🚗'], ['key', '🔑'], ['bat', '🦇'], ['web', '🕸️']],
    4: [['fish', '🐟'], ['frog', '🐸'], ['duck', '🦆'], ['bear', '🐻'], ['lion', '🦁'], ['cake', '🎂'], ['ball', '⚽'], ['star', '⭐'],
      ['moon', '🌙'], ['tree', '🌳'], ['boat', '⛵'], ['bird', '🐦'], ['milk', '🥛'], ['kite', '🪁'], ['book', '📖'], ['sock', '🧦'], ['corn', '🌽'], ['door', '🚪'], ['crab', '🦀']],
    5: [['apple', '🍎'], ['tiger', '🐯'], ['horse', '🐴'], ['house', '🏠'], ['train', '🚆'], ['pizza', '🍕'], ['snake', '🐍'], ['cloud', '☁️'],
      ['robot', '🤖'], ['zebra', '🦓'], ['sheep', '🐑'], ['whale', '🐋'], ['mouse', '🐭'], ['bread', '🍞'], ['grape', '🍇'], ['heart', '❤️'], ['chair', '🪑'], ['truck', '🚚'], ['shark', '🦈'], ['snail', '🐌']],
    6: [['banana', '🍌'], ['rabbit', '🐰'], ['monkey', '🐵'], ['turtle', '🐢'], ['rocket', '🚀'], ['flower', '🌸'], ['pencil', '✏️'], ['carrot', '🥕'],
      ['cookie', '🍪'], ['spider', '🕷️'], ['dragon', '🐉'], ['guitar', '🎸'], ['planet', '🪐'], ['castle', '🏰'], ['parrot', '🦜'], ['cheese', '🧀'], ['tomato', '🍅']],
    7: [['penguin', '🐧'], ['octopus', '🐙'], ['giraffe', '🦒'], ['dolphin', '🐬'], ['rainbow', '🌈'], ['unicorn', '🦄'], ['chicken', '🐔'], ['pumpkin', '🎃'],
      ['volcano', '🌋'], ['popcorn', '🍿'], ['bicycle', '🚲'], ['cupcake', '🧁'], ['peacock', '🦚'], ['lobster', '🦞'], ['ladybug', '🐞']],
    8: [['elephant', '🐘'], ['dinosaur', '🦕'], ['umbrella', '☂️'], ['sandwich', '🥪'], ['kangaroo', '🦘'], ['hedgehog', '🦔'], ['broccoli', '🥦'],
      ['flamingo', '🦩'], ['mushroom', '🍄'], ['airplane', '✈️'], ['scissors', '✂️']],
    9: [['butterfly', '🦋'], ['pineapple', '🍍'], ['crocodile', '🐊'], ['telescope', '🔭'], ['chocolate', '🍫'], ['astronaut', '🧑‍🚀'], ['snowflake', '❄️'], ['blueberry', '🫐']],
    10: [['strawberry', '🍓'], ['watermelon', '🍉'], ['helicopter', '🚁'], ['basketball', '🏀'], ['microscope', '🔬'], ['skateboard', '🛹'], ['caterpillar', '🐛'], ['thermometer', '🌡️']],
  };
  // level -> word lengths available
  const SPELL_LEN = { 1: [3], 2: [3], 3: [3, 4], 4: [4], 5: [4, 5], 6: [5], 7: [5, 6], 8: [6, 7], 9: [7, 8], 10: [8, 9, 10] };
  const ALPHA = 'abcdefghijklmnopqrstuvwxyz';

  function spelling(level, rng) {
    level = clampLevel(level);
    const lens = SPELL_LEN[level];
    const pool = [];
    lens.forEach((l) => WORDS[l].forEach((w) => pool.push(w)));
    const [word, emoji] = pick(pool, rng);
    const extras = level <= 2 ? 0 : level <= 4 ? 1 : level <= 7 ? 2 : 3;
    const tiles = word.split('');
    for (let i = 0; i < extras; i++) {
      let c; let guard = 0;
      do { c = ALPHA[randint(0, 25, rng)]; } while (word.includes(c) && guard++ < 50);
      tiles.push(c);
    }
    return q({
      key: 's' + word, prompt: 'Spell the word!', speak: `Spell ${word}. ${word}.`, sayWord: word,
      visual: { type: 'emoji', emoji }, input: 'letters', answer: word,
      letters: shuffle(tiles, rng), guide: level <= 2 ? 'all' : level <= 4 ? 'first' : 'none',
      explain: `${word.toUpperCase()} is spelled ${word.split('').join(' - ').toUpperCase()}.`, topic: `${word.length}-letter words`,
    });
  }

  // ======================================================================
  // WORD WIZARD (letters, rhymes, opposites, ABC order, synonyms)
  // ======================================================================
  const START_WORDS = [['Apple', '🍎'], ['Ball', '⚽'], ['Cat', '🐱'], ['Dog', '🐶'], ['Egg', '🥚'], ['Fish', '🐟'], ['Goat', '🐐'], ['Hat', '🎩'],
    ['Igloo', '🛖'], ['Juice', '🧃'], ['Kite', '🪁'], ['Lion', '🦁'], ['Moon', '🌙'], ['Nest', '🪺'], ['Octopus', '🐙'], ['Pig', '🐷'],
    ['Queen', '👸'], ['Rabbit', '🐰'], ['Sun', '☀️'], ['Tree', '🌳'], ['Umbrella', '☂️'], ['Van', '🚐'], ['Whale', '🐋'], ['Yo-yo', '🪀'], ['Zebra', '🦓']];
  const RHYMES = [['cat', 'hat'], ['dog', 'log'], ['sun', 'bun'], ['bee', 'tree'], ['star', 'car'], ['cake', 'lake'], ['mouse', 'house'], ['bear', 'chair'],
    ['goat', 'boat'], ['snake', 'cake'], ['fox', 'box'], ['moon', 'spoon'], ['frog', 'log'], ['king', 'ring'], ['bug', 'rug'], ['night', 'light'],
    ['fish', 'dish'], ['bell', 'shell'], ['coat', 'boat'], ['rain', 'train']];
  const RHYME_DISTRACT = ['apple', 'tiger', 'pen', 'duck', 'milk', 'sock', 'drum', 'lamp', 'jam', 'zoo', 'egg', 'plum', 'map', 'leaf', 'bird', 'cup'];
  const OPPOSITES = [['hot', 'cold'], ['big', 'small'], ['up', 'down'], ['happy', 'sad'], ['fast', 'slow'], ['day', 'night'], ['open', 'closed'],
    ['wet', 'dry'], ['full', 'empty'], ['loud', 'quiet'], ['tall', 'short'], ['old', 'new'], ['light', 'dark'], ['hard', 'soft'], ['in', 'out'],
    ['push', 'pull'], ['first', 'last'], ['early', 'late'], ['heavy', 'light'], ['win', 'lose']];
  const SYNONYMS = [['happy', 'glad'], ['big', 'large'], ['small', 'tiny'], ['fast', 'quick'], ['smart', 'clever'], ['scared', 'afraid'],
    ['angry', 'mad'], ['begin', 'start'], ['shout', 'yell'], ['pretty', 'lovely'], ['funny', 'silly'], ['sleepy', 'tired'], ['finish', 'end'], ['gift', 'present']];
  const VOWELS = ['a', 'e', 'i', 'o', 'u'];

  function words(level, rng) {
    level = clampLevel(level);
    const types = level <= 2 ? ['start', 'case'] : level <= 4 ? ['start', 'missing', 'rhyme'] : level <= 6 ? ['missing', 'rhyme', 'opposite', 'vowel']
      : level <= 8 ? ['opposite', 'abc', 'rhyme', 'synonym'] : ['abc', 'synonym', 'opposite', 'plural'];
    const t = pick(types, rng);
    const nChoices = level <= 2 ? 3 : 4;

    if (t === 'start') {
      const [w, e] = pick(START_WORDS, rng);
      const ans = w[0];
      const pool = ALPHA.toUpperCase().split('');
      return q({
        key: 'ws' + w, prompt: `${w} starts with which letter?`, speak: `${w}. What letter does ${w} start with?`,
        visual: { type: 'emoji', emoji: e, caption: w }, choices: textChoices(ans, pool, rng, nChoices), answer: ans,
        explain: `${w} starts with ${ans}!`, topic: 'first letters',
      });
    }
    if (t === 'case') {
      const L = ALPHA[randint(0, 25, rng)];
      const pool = ALPHA.split('');
      return q({
        key: 'wc' + L, prompt: `Find the little letter for ${L.toUpperCase()}`, speak: `Which small letter matches big ${L.toUpperCase()}?`,
        visual: { type: 'big', text: L.toUpperCase() }, choices: textChoices(L, pool, rng, nChoices), answer: L,
        explain: `Big ${L.toUpperCase()} and little ${L} are the same letter.`, topic: 'upper & lower case',
      });
    }
    if (t === 'missing') {
      const len = level <= 4 ? 3 : pick([4, 5], rng);
      const [w, e] = pick(WORDS[len], rng);
      const i = randint(0, w.length - 1, rng);
      const ans = w[i];
      const shown = w.slice(0, i) + '_' + w.slice(i + 1);
      return q({
        key: 'wm' + w + i, prompt: 'Fill in the missing letter!', speak: `Which letter is missing from ${w}?`,
        visual: { type: 'emoji', emoji: e, caption: shown.toUpperCase(), big: true },
        choices: textChoices(ans, ALPHA.split(''), rng, 4).map((c) => c.toUpperCase()), answer: ans.toUpperCase(),
        explain: `The word is ${w.toUpperCase()}.`, topic: 'missing letters',
      });
    }
    if (t === 'rhyme') {
      const [a, b] = pick(RHYMES, rng);
      const [base, ans] = R(rng)() < 0.5 ? [a, b] : [b, a];
      // distractors must not rhyme with base: use fixed non-rhyming list, excluding ones sharing the last 2 letters
      const pool = RHYME_DISTRACT.filter((d) => d.slice(-2) !== base.slice(-2));
      return q({
        key: 'wr' + base, prompt: `Which word rhymes with "${base}"?`, speak: `Which word rhymes with ${base}?`,
        visual: { type: 'big', text: base }, choices: textChoices(ans, pool, rng, 4), answer: ans,
        explain: `${base} and ${ans} rhyme — they end with the same sound!`, topic: 'rhyming',
      });
    }
    if (t === 'opposite') {
      const pair = pick(OPPOSITES, rng);
      const [w, ans] = R(rng)() < 0.5 ? pair : [pair[1], pair[0]];
      const pool = [...new Set(OPPOSITES.flat())].filter((x) => x !== w && x !== ans && !isPairOf(OPPOSITES, w, x));
      return q({
        key: 'wo' + w, prompt: `What is the opposite of "${w}"?`, speak: `What is the opposite of ${w}?`,
        visual: { type: 'big', text: w }, choices: textChoices(ans, pool, rng, 4), answer: ans,
        explain: `The opposite of ${w} is ${ans}.`, topic: 'opposites',
      });
    }
    if (t === 'synonym') {
      const pair = pick(SYNONYMS, rng);
      const [w, ans] = R(rng)() < 0.5 ? pair : [pair[1], pair[0]];
      const pool = [...new Set(SYNONYMS.flat())].filter((x) => x !== w && x !== ans && !isPairOf(SYNONYMS, w, x));
      return q({
        key: 'wy' + w, prompt: `Which word means the same as "${w}"?`, speak: `Which word means the same as ${w}?`,
        visual: { type: 'big', text: w }, choices: textChoices(ans, pool, rng, 4), answer: ans,
        explain: `${w} and ${ans} mean almost the same thing.`, topic: 'same meaning',
      });
    }
    if (t === 'vowel') {
      const v = pick(VOWELS, rng);
      const cons = ALPHA.split('').filter((c) => !VOWELS.includes(c) && c !== 'y');
      const choices = shuffle([v, ...sample(cons, 3, rng)], rng).map((c) => c.toUpperCase());
      return q({
        key: 'wv' + v, prompt: 'Which one is a vowel?', speak: 'Which letter is a vowel? The vowels are A, E, I, O and U.',
        visual: { type: 'big', text: 'A E I O U' }, choices, answer: v.toUpperCase(),
        explain: `${v.toUpperCase()} is a vowel. The vowels are A, E, I, O, U.`, topic: 'vowels',
      });
    }
    if (t === 'plural') {
      const PL = [['baby', 'babies'], ['box', 'boxes'], ['mouse', 'mice'], ['child', 'children'], ['foot', 'feet'], ['leaf', 'leaves'],
        ['tooth', 'teeth'], ['bus', 'buses'], ['sheep', 'sheep'], ['fox', 'foxes'], ['puppy', 'puppies'], ['knife', 'knives']];
      const [s, p] = pick(PL, rng);
      const wrong = [...new Set([s + 's', s + 'es', s.replace(/y$/, 'ys'), s + 'ies', s + 'en'])].filter((x) => x !== p);
      return q({
        key: 'wp' + s, prompt: `One ${s}, two ...?`, speak: `One ${s}. Two what?`,
        visual: { type: 'big', text: `1 ${s} → 2 ?` }, choices: shuffle([p, ...sample(wrong, 3, rng)], rng), answer: p,
        explain: `One ${s}, two ${p}.`, topic: 'plurals',
      });
    }
    // abc order
    const pool = [...new Set(START_WORDS.map((x) => x[0].toLowerCase()).concat(RHYME_DISTRACT))].filter((w) => /^[a-z]+$/.test(w));
    let set; let guard = 0;
    do { set = sample(pool, 4, rng); guard++; } while (new Set(set.map((w) => w[0])).size < 4 && guard < 50);
    const ans = set.slice().sort()[0];
    return q({
      key: 'wa' + set.join(), prompt: 'Which word comes first in ABC order?', speak: 'Which word comes first in alphabetical order?',
      visual: null, choices: shuffle(set, rng), answer: ans,
      explain: `${ans} comes first because "${ans[0].toUpperCase()}" is earliest in the alphabet.`, topic: 'ABC order',
    });
  }
  function isPairOf(pairs, a, b) { return pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a)); }

  // ======================================================================
  // PATTERNS
  // ======================================================================
  const PAT_SETS = [['🔴', '🔵', '🟡', '🟢'], ['⭐', '🌙', '☀️', '☁️'], ['🐶', '🐱', '🐰', '🐻'], ['🍎', '🍌', '🍇', '🍊'], ['🟥', '🟦', '🟩', '🟨'], ['❤️', '💙', '💚', '💛']];
  function patterns(level, rng) {
    level = clampLevel(level);
    if (level <= 4) {
      const set = pick(PAT_SETS, rng);
      const shapes = level <= 2 ? [[0, 1]] : [[0, 1, 2], [0, 0, 1], [0, 1, 1], [0, 1, 0, 2]];
      const unit = pick(shapes, rng);
      const used = sample(set, 3, rng);
      const seq = [];
      const length = Math.max(6, unit.length * 2 + 1);
      for (let i = 0; i < length + 1; i++) seq.push(used[unit[i % unit.length]]);
      const ans = seq.pop();
      const choices = textChoices(ans, set, rng, level <= 2 ? 3 : 4);
      return q({
        key: 'p' + seq.join('') + ans, prompt: 'What comes next?', speak: 'Look at the pattern. What comes next?',
        visual: { type: 'sequence', items: seq }, choices, answer: ans,
        explain: `The pattern repeats: ${unit.map((i) => used[i]).join(' ')}`, topic: 'shape patterns',
      });
    }
    let seq, ans, rule;
    const r = R(rng)();
    if (level <= 6) {
      const step = level === 5 ? pick([1, 2, 5, 10], rng) : pick([2, 3, 4, 5, 10], rng);
      const down = level === 6 && r < 0.35;
      const start = down ? randint(step * 6, step * 6 + 20, rng) : randint(0, 20, rng);
      seq = Array.from({ length: 5 }, (_, i) => start + (down ? -1 : 1) * step * i);
      ans = start + (down ? -1 : 1) * step * 5;
      rule = `${down ? 'Count back' : 'Add'} ${step} each time.`;
    } else if (level <= 8) {
      if (r < 0.4) {
        const step = pick([3, 4, 6, 7, 8, 9, 11, 25], rng); const start = randint(1, 30, rng);
        seq = Array.from({ length: 5 }, (_, i) => start + step * i); ans = start + step * 5; rule = `Add ${step} each time.`;
      } else if (r < 0.7) {
        const start = randint(1, 5, rng); seq = Array.from({ length: 5 }, (_, i) => start * 2 ** i); ans = start * 32; rule = 'Double it each time.';
      } else {
        const a = pick([2, 3, 5], rng), b = pick([1, 2], rng); const start = randint(1, 10, rng);
        seq = [start]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + (i % 2 ? a : -b));
        ans = seq.pop(); rule = `Add ${a}, then take away ${b}, again and again.`;
      }
    } else {
      if (r < 0.35) { const s = randint(1, 4, rng); seq = Array.from({ length: 5 }, (_, i) => (s + i) ** 2); ans = (s + 5) ** 2; rule = 'Square numbers: 1×1, 2×2, 3×3...'; }
      else if (r < 0.65) { let a = randint(1, 3, rng), b = a + randint(0, 2, rng); seq = [a, b]; while (seq.length < 6) seq.push(seq[seq.length - 1] + seq[seq.length - 2]); ans = seq.pop(); rule = 'Add the two numbers before.'; }
      else { const m = pick([3, 4], rng); const s = randint(1, 3, rng); seq = Array.from({ length: 5 }, (_, i) => s * m ** i); ans = s * m ** 5; rule = `Multiply by ${m} each time.`; }
    }
    return q({
      key: 'pn' + seq.join(','), prompt: 'What number comes next?', speak: `${seq.join(', ')}. What comes next?`,
      visual: { type: 'sequence', items: seq.map(String) }, choices: numChoices(ans, rng, 4, Math.max(3, Math.round(ans * 0.15))),
      answer: String(ans), input: level >= 8 ? inputFor(level, rng) : 'choice', explain: `${rule} The answer is ${ans}.`, topic: 'number patterns',
    });
  }

  // ======================================================================
  // CLOCK
  // ======================================================================
  const fmtTime = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  function sayTime(h, m) {
    if (m === 0) return `${h} o'clock`;
    if (m === 30) return `half past ${h}`;
    if (m === 15) return `quarter past ${h}`;
    if (m === 45) return `quarter to ${h === 12 ? 1 : h + 1}`;
    return `${h} ${String(m).padStart(2, '0')}`;
  }
  function addMinutes(h, m, d) {
    let t = (h % 12) * 60 + m + d;
    t = ((t % 720) + 720) % 720;
    let nh = Math.floor(t / 60); if (nh === 0) nh = 12;
    return [nh, t % 60];
  }
  function clock(level, rng) {
    level = clampLevel(level);
    const h = randint(1, 12, rng);
    const mins = level <= 3 ? [0] : level <= 5 ? [0, 30] : level <= 7 ? [0, 15, 30, 45] : level <= 9 ? [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] : null;
    const m = mins ? pick(mins, rng) : randint(0, 59, rng);
    let ah = h, am = m, prompt = 'What time is it?', speak = 'What time does the clock show?', explain;
    if (level === 10 && R(rng)() < 0.5) {
      const d = pick([15, 30, 45, 60, 90], rng);
      [ah, am] = addMinutes(h, m, d);
      prompt = `What time will it be in ${d} minutes?`; speak = prompt;
      explain = `The clock shows ${fmtTime(h, m)}. ${d} minutes later it will be ${fmtTime(ah, am)}.`;
    }
    const ans = fmtTime(ah, am);
    const set = new Set([ans]);
    const cands = [addMinutes(ah, am, 60), addMinutes(ah, am, -60), [am === 0 ? 12 - (ah % 12) || 12 : ah, am]];
    // classic confusion: swapping hands (hour shows as minutes)
    if (am % 5 === 0 && am > 0) { const swapH = am / 5; if (swapH >= 1 && swapH <= 12) cands.push([swapH, (ah % 12) * 5]); }
    if (level > 3) cands.push(addMinutes(ah, am, 30), addMinutes(ah, am, -30), addMinutes(ah, am, 15));
    else cands.push(addMinutes(ah, am, 120), addMinutes(ah, am, -120), addMinutes(ah, am, 180));
    for (const [ch, cm] of shuffle(cands, rng)) { if (set.size >= 4) break; set.add(fmtTime(ch, cm)); }
    let g = 0; while (set.size < 4 && g++ < 100) { const [ch, cm] = addMinutes(ah, am, randint(1, 11, rng) * 60); set.add(fmtTime(ch, cm)); }
    return q({
      key: 't' + h + ':' + m + prompt, prompt, speak, visual: { type: 'clock', h, m },
      choices: shuffle([...set], rng), answer: ans,
      explain: explain || `The short hand points to the hour and the long hand to the minutes. It's ${sayTime(ah, am)} (${ans}).`, topic: 'telling time',
    });
  }

  // ======================================================================
  // SHAPES & COLORS
  // ======================================================================
  const COLORS = { red: '#ef4444', blue: '#3b82f6', green: '#22c55e', yellow: '#facc15', orange: '#f97316', purple: '#a855f7', pink: '#f472b6', brown: '#92400e', black: '#1f2937', white: '#ffffff', gray: '#9ca3af' };
  const SHAPES_EASY = ['circle', 'square', 'triangle', 'star', 'heart'];
  const SHAPES_MORE = ['rectangle', 'oval', 'diamond', 'pentagon', 'hexagon', 'octagon'];
  const SIDES = { triangle: 3, square: 4, rectangle: 4, diamond: 4, pentagon: 5, hexagon: 6, octagon: 8 };
  const SOLIDS = [['sphere', '⚽', 'a ball'], ['cube', '🎲', 'a dice'], ['cone', '🍦', 'an ice cream cone'], ['cylinder', '🥫', 'a can'], ['pyramid', '🔺', 'a pyramid']];
  const MIXES = [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple'], ['red', 'white', 'pink'], ['black', 'white', 'gray']];

  function shapes(level, rng) {
    level = clampLevel(level);
    const types = level <= 2 ? ['color', 'shape'] : level <= 4 ? ['color', 'shape', 'shapeMore'] : level <= 6 ? ['shapeMore', 'sides', 'mix']
      : level <= 8 ? ['sides', 'mix', 'solid', 'shapeMore'] : ['sides', 'solid', 'corners', 'mix'];
    const t = pick(types, rng);
    const colorNames = Object.keys(COLORS);
    const nC = level <= 2 ? 3 : 4;
    if (t === 'color') {
      const c = pick(colorNames, rng);
      const shape = pick(['circle', 'heart', 'star', 'square'], rng);
      return q({
        key: 'kc' + c, prompt: 'What color is this?', speak: 'What color is this?', visual: { type: 'shape', shape, color: COLORS[c] },
        choices: textChoices(c, colorNames, rng, nC), answer: c, explain: `It's ${c}!`, topic: 'colors',
      });
    }
    if (t === 'shape' || t === 'shapeMore') {
      const pool = t === 'shape' ? SHAPES_EASY : SHAPES_EASY.concat(SHAPES_MORE);
      const s = t === 'shape' ? pick(SHAPES_EASY, rng) : pick(SHAPES_MORE, rng);
      const c = pick(colorNames.filter((x) => x !== 'white'), rng);
      return q({
        key: 'ks' + s, prompt: 'What shape is this?', speak: 'What shape is this?', visual: { type: 'shape', shape: s, color: COLORS[c] },
        choices: textChoices(s, pool, rng, nC), answer: s,
        explain: SIDES[s] ? `A ${s} has ${SIDES[s]} sides.` : `That's a ${s}!`, topic: 'shapes',
      });
    }
    if (t === 'sides' || t === 'corners') {
      const s = pick(Object.keys(SIDES), rng);
      const c = pick(['red', 'blue', 'green', 'purple', 'orange'], rng);
      const word = t === 'sides' ? 'sides' : 'corners';
      return q({
        key: 'kd' + s + word, prompt: `How many ${word} does a ${s} have?`, speak: `How many ${word} does a ${s} have?`,
        visual: { type: 'shape', shape: s, color: COLORS[c], label: s }, choices: numChoices(SIDES[s], rng, 4, 3), answer: String(SIDES[s]),
        explain: `A ${s} has ${SIDES[s]} sides and ${SIDES[s]} corners.`, topic: 'sides & corners',
      });
    }
    if (t === 'mix') {
      const [a, b, ans] = pick(MIXES, rng);
      return q({
        key: 'km' + a + b, prompt: `${cap(a)} + ${b} makes...?`, speak: `If you mix ${a} and ${b}, what color do you get?`,
        visual: { type: 'mix', a: COLORS[a], b: COLORS[b] }, choices: textChoices(ans, ['orange', 'green', 'purple', 'pink', 'gray', 'brown', 'red', 'blue'], rng, 4),
        answer: ans, explain: `${cap(a)} and ${b} mixed together make ${ans}!`, topic: 'color mixing',
      });
    }
    const [name, emoji, thing] = pick(SOLIDS, rng);
    return q({
      key: 'k3' + name, prompt: `What 3D shape is ${thing} like?`, speak: `What 3D shape is ${thing} like?`,
      visual: { type: 'emoji', emoji }, choices: textChoices(name, SOLIDS.map((s) => s[0]), rng, 4), answer: name,
      explain: `${cap(thing)} is shaped like a ${name}.`, topic: '3D shapes',
    });
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ======================================================================
  // BRAIN QUIZ (facts checked for kid-level accuracy)
  // band 1: ages 4-6, band 2: ages 6-8, band 3: ages 8-10
  // ======================================================================
  const TRIVIA = [
    // band 1
    [1, '🐮', 'What sound does a cow make?', 'Moo', ['Woof', 'Meow', 'Quack'], 'Cows say moo!'],
    [1, '🦆', 'Which animal says "quack"?', 'Duck', ['Dog', 'Cat', 'Cow'], 'Ducks say quack!'],
    [1, '🐶', 'How many legs does a dog have?', '4', ['2', '6', '8'], 'Dogs walk on 4 legs.'],
    [1, '🐝', 'What do bees make?', 'Honey', ['Milk', 'Juice', 'Bread'], 'Bees make sweet honey.'],
    [1, '🐠', 'Where do fish live?', 'In water', ['In trees', 'In the sky', 'In the sand'], 'Fish live and breathe in water.'],
    [1, '👀', 'What do we use to see?', 'Eyes', ['Ears', 'Nose', 'Feet'], 'We see with our eyes.'],
    [1, '👂', 'What do we use to hear?', 'Ears', ['Eyes', 'Hands', 'Knees'], 'We hear with our ears.'],
    [1, '☀️', 'What gives us light in the daytime?', 'The Sun', ['The Moon', 'A lamp', 'A star sticker'], 'The Sun lights up the day.'],
    [1, '⛄', 'Which season is the coldest?', 'Winter', ['Summer', 'Spring', 'Autumn'], 'Winter is the coldest season.'],
    [1, '🧊', 'What is frozen water called?', 'Ice', ['Sand', 'Steam', 'Juice'], 'When water gets very cold it freezes into ice.'],
    [1, '🐶', 'What is a baby dog called?', 'Puppy', ['Kitten', 'Calf', 'Chick'], 'A baby dog is a puppy.'],
    [1, '🐱', 'What is a baby cat called?', 'Kitten', ['Puppy', 'Cub', 'Foal'], 'A baby cat is a kitten.'],
    [1, '🍌', 'Which fruit is long and yellow?', 'Banana', ['Apple', 'Grape', 'Cherry'], 'Bananas are long and yellow.'],
    [1, '📅', 'How many days are in a week?', '7', ['5', '10', '3'], 'Monday to Sunday is 7 days.'],
    [1, '🌱', 'What do plants need to grow?', 'Water and sunlight', ['Candy', 'Toys', 'Shoes'], 'Plants need water and sunlight.'],
    [1, '🐛', 'What does a caterpillar turn into?', 'A butterfly', ['A fish', 'A bird', 'A frog'], 'Caterpillars become butterflies!'],
    [1, '🐘', 'Which animal has a long trunk?', 'Elephant', ['Lion', 'Zebra', 'Monkey'], 'Elephants use their trunks like a hand.'],
    [1, '🦓', 'Which animal has black and white stripes?', 'Zebra', ['Lion', 'Frog', 'Pig'], 'Zebras have black and white stripes.'],
    [1, '🌈', 'When can you often see a rainbow?', 'When sun shines on rain', ['At midnight', 'In a dark cave', 'Never'], 'Sunlight shining through raindrops makes rainbows.'],
    [1, '🐔', 'Which animal lays eggs?', 'Chicken', ['Cow', 'Dog', 'Horse'], 'Chickens lay eggs.'],
    [1, '🦷', 'What should you brush every day?', 'Your teeth', ['Your shoes', 'The floor', 'A tree'], 'Brush your teeth twice a day!'],
    [1, '🚒', 'What color is a fire truck usually?', 'Red', ['Blue', 'Green', 'Purple'], 'Most fire trucks are red.'],
    // band 2
    [2, '🕷️', 'How many legs does a spider have?', '8', ['6', '4', '10'], 'Spiders have 8 legs.'],
    [2, '🐜', 'How many legs does an insect have?', '6', ['8', '4', '10'], 'All insects have 6 legs.'],
    [2, '⭐', 'What is the closest star to Earth?', 'The Sun', ['The Moon', 'Mars', 'The North Star'], 'The Sun is a star — the closest one to us!'],
    [2, '🌍', 'Which planet do we live on?', 'Earth', ['Mars', 'Venus', 'Jupiter'], 'We live on planet Earth.'],
    [2, '🔴', 'Which planet is called the Red Planet?', 'Mars', ['Venus', 'Saturn', 'Neptune'], 'Mars looks red because of rusty dust.'],
    [2, '🌊', 'What is the biggest ocean?', 'Pacific Ocean', ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'], 'The Pacific is the largest ocean.'],
    [2, '🗺️', 'How many continents are there?', '7', ['5', '9', '12'], 'There are 7 continents.'],
    [2, '🐋', 'What is the largest animal ever?', 'Blue whale', ['Elephant', 'Giraffe', 'T. rex'], 'Blue whales are the biggest animals ever known.'],
    [2, '🐸', 'Baby frogs are called...?', 'Tadpoles', ['Puppies', 'Chicks', 'Cubs'], 'Frogs start life as tadpoles.'],
    [2, '🗓️', 'How many months are in a year?', '12', ['10', '7', '24'], 'January to December is 12 months.'],
    [2, '❤️', 'Which body part pumps blood?', 'Heart', ['Lungs', 'Stomach', 'Brain'], 'Your heart pumps blood around your body.'],
    [2, '🕐', 'How many hours are in one day?', '24', ['12', '60', '7'], 'A whole day and night is 24 hours.'],
    [2, '🐆', 'What is the fastest land animal?', 'Cheetah', ['Horse', 'Lion', 'Rabbit'], 'Cheetahs can run faster than any other land animal.'],
    [2, '🐧', 'Which bird cannot fly but swims really well?', 'Penguin', ['Eagle', 'Parrot', 'Owl'], 'Penguins use their wings like flippers.'],
    [2, '🐻‍❄️', 'Where do polar bears live?', 'The Arctic', ['The desert', 'The jungle', 'Antarctica'], 'Polar bears live in the Arctic, near the North Pole.'],
    [2, '🦒', 'What is the tallest animal?', 'Giraffe', ['Elephant', 'Horse', 'Bear'], 'Giraffes are the tallest animals.'],
    [2, '🦘', 'What is a baby kangaroo called?', 'Joey', ['Kit', 'Pup', 'Calf'], 'A baby kangaroo is a joey.'],
    [2, '🌙', 'What does the Moon travel around?', 'Earth', ['The Sun only', 'Mars', 'Nothing'], 'The Moon orbits the Earth.'],
    [2, '🦇', 'Which animal sleeps upside down?', 'Bat', ['Dog', 'Fish', 'Snake'], 'Bats hang upside down to sleep.'],
    [2, '🌵', 'Where would you find lots of cactus plants?', 'A desert', ['The ocean', 'The North Pole', 'A cave'], 'Cactuses store water to live in dry deserts.'],
    [2, '🐄', 'Milk comes from which animal?', 'Cow', ['Chicken', 'Pig', 'Fish'], 'Most milk we drink comes from cows.'],
    [2, '🦴', 'What holds your body up inside?', 'Bones', ['Hair', 'Nails', 'Skin'], 'Your skeleton of bones holds you up.'],
    // band 3
    [3, '🪐', 'What is the largest planet in our solar system?', 'Jupiter', ['Saturn', 'Earth', 'Neptune'], 'Jupiter is the biggest planet.'],
    [3, '🌿', 'What gas do plants take in from the air?', 'Carbon dioxide', ['Oxygen', 'Helium', 'Steam'], 'Plants take in carbon dioxide and give out oxygen.'],
    [3, '🫁', 'What gas do we need to breathe?', 'Oxygen', ['Carbon dioxide', 'Helium', 'Smoke'], 'Our lungs take oxygen from the air.'],
    [3, '♨️', 'At what temperature does water boil (at sea level)?', '100 °C', ['50 °C', '0 °C', '212 °C'], 'Water boils at 100 °C (212 °F).'],
    [3, '❄️', 'At what temperature does water freeze?', '0 °C', ['10 °C', '100 °C', '-50 °C'], 'Water freezes at 0 °C (32 °F).'],
    [3, '☀️', 'Which planet is closest to the Sun?', 'Mercury', ['Venus', 'Earth', 'Mars'], 'Mercury is the closest planet to the Sun.'],
    [3, '🐻', 'An animal that eats plants AND meat is a...?', 'Omnivore', ['Herbivore', 'Carnivore', 'Dinosaur'], 'Omnivores eat both plants and meat.'],
    [3, '🐄', 'An animal that eats only plants is a...?', 'Herbivore', ['Carnivore', 'Omnivore', 'Predator'], 'Herbivores eat plants.'],
    [3, '🦴', 'How many bones does an adult human have?', '206', ['50', '106', '500'], 'Adults have 206 bones.'],
    [3, '🧍', 'What is the largest organ of the human body?', 'Skin', ['Heart', 'Liver', 'Brain'], 'Your skin is your biggest organ!'],
    [3, '🌏', 'What is the largest continent?', 'Asia', ['Africa', 'Europe', 'Australia'], 'Asia is the largest continent.'],
    [3, '🏜️', 'What is the largest hot desert?', 'Sahara', ['Gobi', 'Kalahari', 'Mojave'], 'The Sahara in Africa is the largest hot desert.'],
    [3, '🍎', 'What force pulls things down to the ground?', 'Gravity', ['Magnetism', 'Wind', 'Friction'], 'Gravity pulls everything toward Earth.'],
    [3, '🪐', 'Which planet is famous for its bright rings?', 'Saturn', ['Mars', 'Mercury', 'Venus'], 'Saturn has huge rings of ice and rock.'],
    [3, '🌌', 'How many planets are in our solar system?', '8', ['9', '7', '10'], 'There are 8 planets.'],
    [3, '💎', 'What is the hardest natural material?', 'Diamond', ['Gold', 'Iron', 'Glass'], 'Diamond is the hardest natural material.'],
    [3, '🍃', 'Which part of a plant makes food from sunlight?', 'Leaves', ['Roots', 'Flowers', 'Seeds'], 'Leaves use sunlight to make food (photosynthesis).'],
    [3, '💧', 'What is H₂O?', 'Water', ['Salt', 'Air', 'Gold'], 'H₂O is water: 2 hydrogen atoms and 1 oxygen atom.'],
    [3, '🐬', 'Which of these is a mammal?', 'Dolphin', ['Shark', 'Salmon', 'Octopus'], 'Dolphins are mammals — they breathe air and feed milk to babies.'],
    [3, '🦖', 'A scientist who studies fossils is a...?', 'Paleontologist', ['Astronaut', 'Chef', 'Pilot'], 'Paleontologists study fossils like dinosaur bones.'],
    [3, '🗼', 'What is the capital of France?', 'Paris', ['London', 'Rome', 'Madrid'], 'Paris is the capital of France.'],
    [3, '🗾', 'What is the capital of Japan?', 'Tokyo', ['Beijing', 'Seoul', 'Bangkok'], 'Tokyo is the capital of Japan.'],
    [3, '🌍', 'How long does Earth take to go around the Sun?', 'About 365 days', ['1 day', '1 week', '100 years'], 'One trip around the Sun takes about 365 days — one year.'],
    [3, '🌋', 'What comes out of an erupting volcano?', 'Lava', ['Chocolate', 'Snow', 'Water only'], 'Melted rock called lava flows out.'],
    [3, '🧲', 'What does a magnet pick up?', 'Iron things', ['Paper', 'Wood', 'Plastic'], 'Magnets attract iron and steel.'],
    [3, '🌎', 'Which layer of Earth do we live on?', 'The crust', ['The core', 'The mantle', 'The magma'], 'We live on the thin outer crust.'],
  ];

  function trivia(level, rng) {
    level = clampLevel(level);
    const r = R(rng)();
    const band = level <= 3 ? 1 : level <= 6 ? (r < 0.65 ? 2 : 1) : (r < 0.7 ? 3 : 2);
    const pool = TRIVIA.filter((t) => t[0] === band);
    const [, emoji, prompt, ans, wrong, explain] = pick(pool, rng);
    return q({
      key: 'q' + prompt, prompt, speak: prompt, visual: { type: 'emoji', emoji },
      choices: shuffle([ans, ...wrong], rng), answer: ans, explain, topic: ['', 'everyday science', 'animals & space', 'science & world'][band],
    });
  }

  // ======================================================================
  // MEMORY MATCH deck builder
  // ======================================================================
  const MEM_EMOJI = ['🐶', '🐱', '🐸', '🦊', '🐼', '🐵', '🦁', '🐷', '🐙', '🦄', '🐢', '🐝', '🍎', '🍕', '🚀', '⚽', '🌈', '⭐'];
  function memoryDeck(level, rng) {
    level = clampLevel(level);
    const pairs = [3, 3, 4, 4, 6, 6, 6, 8, 8, 10][level - 1];
    let cards = [];
    if (level <= 4 || level === 6) {
      cards = sample(MEM_EMOJI, pairs, rng).flatMap((e, i) => [{ pair: i, face: e, kind: 'emoji' }, { pair: i, face: e, kind: 'emoji' }]);
    } else if (level === 5 || level === 7) {
      const all = []; Object.keys(WORDS).filter((k) => Number(k) <= 5).forEach((k) => WORDS[k].forEach((w) => all.push(w)));
      const uniq = []; const seenE = new Set();
      for (const w of shuffle(all, rng)) { if (!seenE.has(w[1]) && !seenE.has(w[0])) { seenE.add(w[1]); seenE.add(w[0]); uniq.push(w); } }
      cards = uniq.slice(0, pairs).flatMap(([w, e], i) => [{ pair: i, face: e, kind: 'emoji' }, { pair: i, face: w, kind: 'word' }]);
    } else {
      const used = new Set(); const list = [];
      let guard = 0;
      while (list.length < pairs && guard++ < 500) {
        const mult = level >= 9 && R(rng)() < 0.5;
        const a = randint(2, mult ? 9 : 12, rng), b = randint(2, 9, rng);
        const ans = mult ? a * b : a + b;
        if (used.has(ans)) continue;
        used.add(ans); list.push([`${a} ${mult ? '×' : '+'} ${b}`, String(ans)]);
      }
      cards = list.flatMap(([ex, an], i) => [{ pair: i, face: ex, kind: 'math' }, { pair: i, face: an, kind: 'num' }]);
    }
    return { pairs, cards: shuffle(cards, rng) };
  }

  function clampLevel(l) { l = Math.round(Number(l) || 1); return Math.max(1, Math.min(10, l)); }

  /** Build a round of N questions avoiding duplicate keys where possible. */
  function buildRound(gen, level, n, rng) {
    const out = []; const keys = new Set();
    let guard = 0;
    while (out.length < n && guard++ < n * 30) {
      const qn = gen(level, rng);
      if (keys.has(qn.key) && guard < n * 25) continue;
      keys.add(qn.key); out.push(qn);
    }
    return out;
  }

  const Content = {
    generators: { math, count: counting, spell: spelling, words, patterns, clock, shapes, quiz: trivia },
    memoryDeck, buildRound, clampLevel, sayTime, fmtTime, addMinutes, COLORS, SIDES,
    _data: { WORDS, TRIVIA, OPPOSITES, SYNONYMS, RHYMES, START_WORDS },
    _util: { numChoices, textChoices, shuffle, randint },
  };

  root.LK = root.LK || {};
  root.LK.Content = Content;
  if (typeof module !== 'undefined' && module.exports) module.exports = Content;
})(typeof window !== 'undefined' ? window : globalThis);
