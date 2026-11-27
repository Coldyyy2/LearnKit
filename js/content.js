/* LearnKit – question generators for every activity, in English and Polish.
 * Pure functions (no DOM) so they run in the browser and in Node tests.
 * Every generator: (level 1..10, rng?, lang = 'en' | 'pl') => Question
 *
 * Question = {
 *   key, prompt, speak, visual?, input: 'choice'|'letters'|'number',
 *   choices[], answer, letters[], guide, explain, topic (language-neutral id)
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
  const sample = (arr, n, rng) => shuffle(arr, rng).slice(0, n);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /** Polish plural: 1 kot, 2-4 koty, 5+ kotów (12-14 use "many"). */
  function plPlural(n, one, few, many) {
    n = Math.abs(n);
    if (n === 1) return one;
    const d = n % 10, t = n % 100;
    return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
  }

  function numChoices(answer, rng, count = 4, spread) {
    const set = new Set([answer]);
    const s = spread || Math.max(3, Math.round(Math.abs(answer) * 0.2));
    for (const o of shuffle([1, -1, 2, -2, 10, -10, 3, -3, 5, -5], rng)) {
      if (set.size >= count) break;
      const v = answer + o;
      if (v >= 0 && (o % 10 !== 0 || answer >= 10)) set.add(v);
    }
    let guard = 0;
    while (set.size < count && guard++ < 200) { const v = answer + randint(-s, s, rng); if (v >= 0) set.add(v); }
    let fill = 0;
    while (set.size < count) set.add(answer + count + fill++);
    return shuffle([...set].map(String), rng);
  }
  function textChoices(answer, pool, rng, count = 4) {
    const others = shuffle([...new Set(pool)].filter((p) => p !== answer), rng).slice(0, count - 1);
    return shuffle([answer, ...others], rng);
  }
  const q = (o) => Object.assign({ input: 'choice', visual: null, explain: '' }, o);
  const clampLevel = (l) => { l = Math.round(Number(l) || 1); return Math.max(1, Math.min(10, l)); };

  // ======================================================================
  // LANGUAGE PACKS (text + word data)
  // ======================================================================
  const EN = {
    alphabet: 'abcdefghijklmnopqrstuvwxyz',
    vowels: ['a', 'e', 'i', 'o', 'u'],
    op: { '+': 'plus', '-': 'minus', '×': 'times', '÷': 'divided by' },
    math: {
      q: (a, op, b) => `What is ${a} ${op} ${b}?`,
      add: (a, b, s) => `${a} + ${b} = ${s}. Count on ${b} from ${a}!`,
      sub: (a, b, s) => `${a} − ${b} = ${s}. Take ${b} away from ${a}.`,
      mul: (a, b, s) => `${a} × ${b} = ${s}. That's ${b} groups of ${a}.`,
      div: (a, b, s) => `${a} ÷ ${b} = ${s}, because ${b} × ${s} = ${a}.`,
      brSpeak: (x, y, z) => `${x} plus ${y}, in brackets, times ${z}`,
      brEx: (x, y, z, s) => `First the brackets: ${x} + ${y} = ${x + y}. Then ${x + y} × ${z} = ${s}.`,
      cmp: 'Which sign goes in the middle?',
      cmpSpeak: (a, b) => `Is ${a} bigger than, smaller than, or equal to ${b}?`,
      cmpEq: (a, b) => `${a} and ${b} are the same!`,
      cmpEx: (a, b, s) => `${Math.max(a, b)} is bigger, so the open mouth faces it: ${a} ${s} ${b}.`,
      miss: 'What number is missing?',
      missSpeak: (x, t) => `${x} plus what makes ${t}?`,
      missEx: (x, y, t) => `${t} − ${x} = ${y}, so ${x} + ${y} = ${t}.`,
    },
    count: {
      how: (e) => `How many ${e} can you count?`, howSpeak: 'How many can you count? Touch each one as you count!',
      howEx: (n) => `There are ${n}. Try touching each one as you count!`,
      kind: (e) => `How many ${e} are there?`, kindSpeak: 'Count only one kind. How many are there?',
      kindEx: (n1, e1, n2, e2) => `There are ${n1} ${e1} (and ${n2} ${e2}).`,
      groups: (g, k, e) => `${g} groups of ${k}. How many ${e} in all?`,
      groupsSpeak: (g, k) => `There are ${g} groups with ${k} in each group. How many altogether?`,
      groupsEx: (g, k) => `${g} groups of ${k} is ${g} × ${k} = ${g * k}.`,
      more: (e1, e2) => `How many more ${e1} than ${e2}?`, moreSpeak: 'How many more of the first kind than the second kind?',
      moreEx: (a, b) => `${a} − ${b} = ${a - b}.`,
    },
    spell: { prompt: 'Spell the word!', speak: (w) => `Spell ${w}. ${w}.`, ex: (w) => `${w.toUpperCase()} is spelled ${w.split('').join(' - ').toUpperCase()}.` },
    words: {
      start: (w) => `${w} starts with which letter?`, startSpeak: (w) => `${w}. What letter does ${w} start with?`, startEx: (w, l) => `${w} starts with ${l}!`,
      case: (L) => `Find the little letter for ${L}`, caseSpeak: (L) => `Which small letter matches big ${L}?`, caseEx: (L, l) => `Big ${L} and little ${l} are the same letter.`,
      miss: 'Fill in the missing letter!', missSpeak: (w) => `Which letter is missing from ${w}?`, missEx: (w) => `The word is ${w.toUpperCase()}.`,
      rhyme: (b) => `Which word rhymes with "${b}"?`, rhymeSpeak: (b) => `Which word rhymes with ${b}?`, rhymeEx: (b, a) => `${cap(b)} and ${a} rhyme — they end with the same sound!`,
      opp: (w) => `What is the opposite of "${w}"?`, oppSpeak: (w) => `What is the opposite of ${w}?`, oppEx: (w, a) => `The opposite of ${w} is ${a}.`,
      syn: (w) => `Which word means the same as "${w}"?`, synSpeak: (w) => `Which word means the same as ${w}?`, synEx: (w, a) => `${cap(w)} and ${a} mean almost the same thing.`,
      vowel: 'Which one is a vowel?', vowelSpeak: 'Which letter is a vowel? The vowels are A, E, I, O and U.', vowelVis: 'A E I O U', vowelEx: (v) => `${v} is a vowel. The vowels are A, E, I, O, U.`,
      plural: (s) => `One ${s}, two ...?`, pluralSpeak: (s) => `One ${s}. Two what?`, pluralVis: (s) => `1 ${s} → 2 ?`, pluralEx: (s, p) => `One ${s}, two ${p}.`,
      abc: 'Which word comes first in ABC order?', abcSpeak: 'Which word comes first in alphabetical order?', abcEx: (a) => `${cap(a)} comes first because "${a[0].toUpperCase()}" is earliest in the alphabet.`,
    },
    pattern: {
      next: 'What comes next?', nextSpeak: 'Look at the pattern. What comes next?', num: 'What number comes next?', numSpeak: (s) => `${s}. What comes next?`,
      repeat: (u) => `The pattern repeats: ${u}`, add: (s) => `Add ${s} each time.`, back: (s) => `Count back ${s} each time.`, double: 'Double it each time.',
      zigzag: (a, b) => `Add ${a}, then take away ${b}, again and again.`, squares: 'Square numbers: 1×1, 2×2, 3×3...', fib: 'Add the two numbers before.',
      mult: (m) => `Multiply by ${m} each time.`, answer: (rule, a) => `${rule} The answer is ${a}.`,
    },
    clock: {
      prompt: 'What time is it?', speak: 'What time does the clock show?', later: (d) => `What time will it be in ${d} minutes?`,
      ex: (say, t) => `The short hand points to the hour and the long hand to the minutes. It's ${say} (${t}).`,
      laterEx: (t, d, t2) => `The clock shows ${t}. ${d} minutes later it will be ${t2}.`,
      say(h, m) {
        if (m === 0) return `${h} o'clock`;
        if (m === 30) return `half past ${h}`;
        if (m === 15) return `quarter past ${h}`;
        if (m === 45) return `quarter to ${h === 12 ? 1 : h + 1}`;
        return `${h} ${String(m).padStart(2, '0')}`;
      },
    },
    shapes: {
      colors: { red: 'red', blue: 'blue', green: 'green', yellow: 'yellow', orange: 'orange', purple: 'purple', pink: 'pink', brown: 'brown', black: 'black', white: 'white', gray: 'gray' },
      shapes: { circle: 'circle', square: 'square', triangle: 'triangle', star: 'star', heart: 'heart', rectangle: 'rectangle', oval: 'oval', diamond: 'diamond', pentagon: 'pentagon', hexagon: 'hexagon', octagon: 'octagon' },
      solids: { sphere: ['sphere', 'a ball'], cube: ['cube', 'a dice'], cone: ['cone', 'an ice cream cone'], cylinder: ['cylinder', 'a can'], pyramid: ['pyramid', 'a pyramid'] },
      color: 'What color is this?', colorEx: (c) => `It's ${c}!`, shape: 'What shape is this?',
      shapeSides: (s, n) => `A ${s} has ${n} sides.`, shapeIs: (s) => `That's a ${s}!`,
      sides: (s) => `How many sides does a ${s} have?`, corners: (s) => `How many corners does a ${s} have?`,
      sidesEx: (s, n) => `A ${s} has ${n} sides and ${n} corners.`,
      mix: (a, b) => `${cap(a)} + ${b} makes...?`, mixSpeak: (a, b) => `If you mix ${a} and ${b}, what color do you get?`, mixEx: (a, b, c) => `${cap(a)} and ${b} mixed together make ${c}!`,
      solid: (t) => `What 3D shape is ${t} like?`, solidEx: (t, n) => `${cap(t)} is shaped like a ${n}.`,
    },
    WORDS: {
      3: [['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['bus', '🚌'], ['pig', '🐷'], ['hat', '🎩'], ['bed', '🛏️'], ['egg', '🥚'], ['fox', '🦊'], ['owl', '🦉'], ['bee', '🐝'], ['ant', '🐜'], ['cow', '🐮'], ['box', '📦'], ['car', '🚗'], ['key', '🔑'], ['bat', '🦇'], ['web', '🕸️']],
      4: [['fish', '🐟'], ['frog', '🐸'], ['duck', '🦆'], ['bear', '🐻'], ['lion', '🦁'], ['cake', '🎂'], ['ball', '⚽'], ['star', '⭐'], ['moon', '🌙'], ['tree', '🌳'], ['boat', '⛵'], ['bird', '🐦'], ['milk', '🥛'], ['kite', '🪁'], ['book', '📖'], ['sock', '🧦'], ['corn', '🌽'], ['door', '🚪'], ['crab', '🦀']],
      5: [['apple', '🍎'], ['tiger', '🐯'], ['horse', '🐴'], ['house', '🏠'], ['train', '🚆'], ['pizza', '🍕'], ['snake', '🐍'], ['cloud', '☁️'], ['robot', '🤖'], ['zebra', '🦓'], ['sheep', '🐑'], ['whale', '🐋'], ['mouse', '🐭'], ['bread', '🍞'], ['grape', '🍇'], ['heart', '❤️'], ['chair', '🪑'], ['truck', '🚚'], ['shark', '🦈'], ['snail', '🐌']],
      6: [['banana', '🍌'], ['rabbit', '🐰'], ['monkey', '🐵'], ['turtle', '🐢'], ['rocket', '🚀'], ['flower', '🌸'], ['pencil', '✏️'], ['carrot', '🥕'], ['cookie', '🍪'], ['spider', '🕷️'], ['dragon', '🐉'], ['guitar', '🎸'], ['planet', '🪐'], ['castle', '🏰'], ['parrot', '🦜'], ['cheese', '🧀'], ['tomato', '🍅']],
      7: [['penguin', '🐧'], ['octopus', '🐙'], ['giraffe', '🦒'], ['dolphin', '🐬'], ['rainbow', '🌈'], ['unicorn', '🦄'], ['chicken', '🐔'], ['pumpkin', '🎃'], ['volcano', '🌋'], ['popcorn', '🍿'], ['bicycle', '🚲'], ['cupcake', '🧁'], ['peacock', '🦚'], ['lobster', '🦞'], ['ladybug', '🐞']],
      8: [['elephant', '🐘'], ['dinosaur', '🦕'], ['umbrella', '☂️'], ['sandwich', '🥪'], ['kangaroo', '🦘'], ['hedgehog', '🦔'], ['broccoli', '🥦'], ['flamingo', '🦩'], ['mushroom', '🍄'], ['airplane', '✈️'], ['scissors', '✂️']],
      9: [['butterfly', '🦋'], ['pineapple', '🍍'], ['crocodile', '🐊'], ['telescope', '🔭'], ['chocolate', '🍫'], ['astronaut', '🧑‍🚀'], ['snowflake', '❄️'], ['blueberry', '🫐']],
      10: [['strawberry', '🍓'], ['watermelon', '🍉'], ['helicopter', '🚁'], ['basketball', '🏀'], ['microscope', '🔬'], ['skateboard', '🛹'], ['caterpillar', '🐛'], ['thermometer', '🌡️']],
    },
    START: [['Apple', '🍎'], ['Ball', '⚽'], ['Cat', '🐱'], ['Dog', '🐶'], ['Egg', '🥚'], ['Fish', '🐟'], ['Goat', '🐐'], ['Hat', '🎩'], ['Igloo', '🛖'], ['Juice', '🧃'], ['Kite', '🪁'], ['Lion', '🦁'], ['Moon', '🌙'], ['Nest', '🪺'], ['Octopus', '🐙'], ['Pig', '🐷'], ['Queen', '👸'], ['Rabbit', '🐰'], ['Sun', '☀️'], ['Tree', '🌳'], ['Umbrella', '☂️'], ['Van', '🚐'], ['Whale', '🐋'], ['Zebra', '🦓']],
    RHYMES: [['cat', 'hat'], ['dog', 'log'], ['sun', 'bun'], ['bee', 'tree'], ['star', 'car'], ['cake', 'lake'], ['mouse', 'house'], ['bear', 'chair'], ['goat', 'boat'], ['snake', 'cake'], ['fox', 'box'], ['moon', 'spoon'], ['frog', 'log'], ['king', 'ring'], ['bug', 'rug'], ['night', 'light'], ['fish', 'dish'], ['bell', 'shell'], ['coat', 'boat'], ['rain', 'train']],
    RHYME_DISTRACT: ['apple', 'tiger', 'pen', 'duck', 'milk', 'sock', 'drum', 'lamp', 'jam', 'zoo', 'egg', 'plum', 'map', 'leaf', 'bird', 'cup'],
    OPPOSITES: [['hot', 'cold'], ['big', 'small'], ['up', 'down'], ['happy', 'sad'], ['fast', 'slow'], ['day', 'night'], ['open', 'closed'], ['wet', 'dry'], ['full', 'empty'], ['loud', 'quiet'], ['tall', 'short'], ['old', 'new'], ['light', 'dark'], ['hard', 'soft'], ['in', 'out'], ['push', 'pull'], ['first', 'last'], ['early', 'late'], ['heavy', 'light'], ['win', 'lose']],
    SYNONYMS: [['happy', 'glad'], ['big', 'large'], ['small', 'tiny'], ['fast', 'quick'], ['smart', 'clever'], ['scared', 'afraid'], ['angry', 'mad'], ['begin', 'start'], ['shout', 'yell'], ['pretty', 'lovely'], ['funny', 'silly'], ['sleepy', 'tired'], ['finish', 'end'], ['gift', 'present']],
    PLURALS: [['baby', 'babies'], ['box', 'boxes'], ['mouse', 'mice'], ['child', 'children'], ['foot', 'feet'], ['leaf', 'leaves'], ['tooth', 'teeth'], ['bus', 'buses'], ['sheep', 'sheep'], ['fox', 'foxes'], ['puppy', 'puppies'], ['knife', 'knives']],
    wrongPlurals: (s) => [s + 's', s + 'es', s.replace(/y$/, 'ys'), s + 'ies', s + 'en'],
    TRIVIA: [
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
    ],
  };

  const PL = {
    alphabet: 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż',
    vowels: ['a', 'ą', 'e', 'ę', 'i', 'o', 'ó', 'u', 'y'],
    op: { '+': 'plus', '-': 'minus', '×': 'razy', '÷': 'podzielić przez' },
    math: {
      q: (a, op, b) => `Ile to jest ${a} ${op} ${b}?`,
      add: (a, b, s) => `${a} + ${b} = ${s}. Odlicz ${b} w przód od ${a}!`,
      sub: (a, b, s) => `${a} − ${b} = ${s}. Zabierz ${b} z ${a}.`,
      mul: (a, b, s) => `${a} × ${b} = ${s}. To ${b} ${plPlural(b, 'grupa', 'grupy', 'grup')} po ${a}.`,
      div: (a, b, s) => `${a} ÷ ${b} = ${s}, bo ${b} × ${s} = ${a}.`,
      brSpeak: (x, y, z) => `w nawiasie ${x} plus ${y}, a potem razy ${z}`,
      brEx: (x, y, z, s) => `Najpierw nawias: ${x} + ${y} = ${x + y}. Potem ${x + y} × ${z} = ${s}.`,
      cmp: 'Jaki znak wstawić w środek?',
      cmpSpeak: (a, b) => `Czy ${a} jest większe, mniejsze, czy równe ${b}?`,
      cmpEq: (a, b) => `${a} i ${b} to takie same liczby!`,
      cmpEx: (a, b, s) => `${Math.max(a, b)} jest większe, więc otwarta strona znaku patrzy na ${Math.max(a, b)}: ${a} ${s} ${b}.`,
      miss: 'Jakiej liczby brakuje?',
      missSpeak: (x, t) => `${x} plus ile daje ${t}?`,
      missEx: (x, y, t) => `${t} − ${x} = ${y}, więc ${x} + ${y} = ${t}.`,
    },
    count: {
      how: (e) => `Ile jest ${e}? Policz!`, howSpeak: 'Ile ich jest? Dotykaj każdego po kolei, gdy liczysz!',
      howEx: (n) => `Jest ich ${n}. Dotykaj każdego po kolei, gdy liczysz!`,
      kind: (e) => `Ile jest ${e}?`, kindSpeak: 'Policz tylko jeden rodzaj. Ile ich jest?',
      kindEx: (n1, e1, n2, e2) => `Jest ${n1} ${e1} (i ${n2} ${e2}).`,
      groups: (g, k, e) => `${g} ${plPlural(g, 'grupa', 'grupy', 'grup')} po ${k}. Ile ${e} razem?`,
      groupsSpeak: (g, k) => `Mamy ${g} ${plPlural(g, 'grupę', 'grupy', 'grup')}, w każdej jest ${k}. Ile jest razem?`,
      groupsEx: (g, k) => `${g} ${plPlural(g, 'grupa', 'grupy', 'grup')} po ${k} to ${g} × ${k} = ${g * k}.`,
      more: (e1, e2) => `O ile więcej jest ${e1} niż ${e2}?`, moreSpeak: 'O ile więcej jest pierwszych niż drugich?',
      moreEx: (a, b) => `${a} − ${b} = ${a - b}.`,
    },
    spell: { prompt: 'Ułóż słowo!', speak: (w) => `Ułóż słowo: ${w}. ${w}.`, ex: (w) => `${w.toUpperCase()} piszemy tak: ${w.split('').join(' - ').toUpperCase()}.` },
    words: {
      start: (w) => `Na jaką literę zaczyna się „${w}”?`, startSpeak: (w) => `${w}. Na jaką literę zaczyna się słowo ${w}?`, startEx: (w, l) => `${w} zaczyna się na literę ${l}!`,
      case: (L) => `Znajdź małą literę ${L}`, caseSpeak: (L) => `Która mała litera pasuje do wielkiej litery ${L}?`, caseEx: (L, l) => `Wielkie ${L} i małe ${l} to ta sama litera.`,
      miss: 'Jakiej litery brakuje?', missSpeak: (w) => `Jakiej litery brakuje w słowie ${w}?`, missEx: (w) => `To słowo to ${w.toUpperCase()}.`,
      rhyme: (b) => `Co rymuje się ze słowem „${b}”?`, rhymeSpeak: (b) => `Które słowo rymuje się ze słowem ${b}?`, rhymeEx: (b, a) => `${cap(b)} i ${a} rymują się — kończą się tak samo!`,
      opp: (w) => `Jakie jest przeciwieństwo słowa „${w}”?`, oppSpeak: (w) => `Jakie jest przeciwieństwo słowa ${w}?`, oppEx: (w, a) => `Przeciwieństwo słowa ${w} to ${a}.`,
      syn: (w) => `Które słowo znaczy to samo co „${w}”?`, synSpeak: (w) => `Które słowo znaczy to samo co ${w}?`, synEx: (w, a) => `${cap(w)} i ${a} znaczą prawie to samo.`,
      vowel: 'Która litera to samogłoska?', vowelSpeak: 'Która litera jest samogłoską? Samogłoski to: A, Ą, E, Ę, I, O, Ó, U, Y.', vowelVis: 'A Ą E Ę I O Ó U Y', vowelEx: (v) => `${v} to samogłoska. Samogłoski to: A, Ą, E, Ę, I, O, Ó, U, Y.`,
      plural: (s) => `Liczba mnoga: „${s}” → ?`, pluralSpeak: (s) => `Jak brzmi liczba mnoga słowa ${s}?`, pluralVis: (s) => `${s} → ?`, pluralEx: (s, p) => `Jeden: ${s}, wiele: ${p}.`,
      abc: 'Które słowo jest pierwsze w alfabecie?', abcSpeak: 'Które słowo jest pierwsze w kolejności alfabetycznej?', abcEx: (a) => `${cap(a)} jest pierwsze, bo litera „${a[0].toUpperCase()}” jest najwcześniej w alfabecie.`,
    },
    pattern: {
      next: 'Co będzie dalej?', nextSpeak: 'Popatrz na wzór. Co będzie dalej?', num: 'Jaka liczba będzie dalej?', numSpeak: (s) => `${s}. Co będzie dalej?`,
      repeat: (u) => `Wzór się powtarza: ${u}`, add: (s) => `Dodawaj ${s} za każdym razem.`, back: (s) => `Odejmuj ${s} za każdym razem.`, double: 'Podwajaj liczbę za każdym razem.',
      zigzag: (a, b) => `Dodaj ${a}, potem odejmij ${b} — i tak w kółko.`, squares: 'Liczby kwadratowe: 1×1, 2×2, 3×3…', fib: 'Dodaj dwie poprzednie liczby.',
      mult: (m) => `Mnóż przez ${m} za każdym razem.`, answer: (rule, a) => `${rule} Odpowiedź to ${a}.`,
    },
    clock: {
      prompt: 'Która godzina?', speak: 'Którą godzinę pokazuje zegar?', later: (d) => `Która będzie godzina za ${d} minut?`,
      ex: (say, t) => `Krótka wskazówka pokazuje godzinę, a długa – minuty. Jest ${say} (${t}).`,
      laterEx: (t, d, t2) => `Zegar pokazuje ${t}. Za ${d} minut będzie ${t2}.`,
      say(h, m) {
        const nom = ['', 'pierwsza', 'druga', 'trzecia', 'czwarta', 'piąta', 'szósta', 'siódma', 'ósma', 'dziewiąta', 'dziesiąta', 'jedenasta', 'dwunasta'];
        const gen = ['', 'pierwszej', 'drugiej', 'trzeciej', 'czwartej', 'piątej', 'szóstej', 'siódmej', 'ósmej', 'dziewiątej', 'dziesiątej', 'jedenastej', 'dwunastej'];
        const next = h === 12 ? 1 : h + 1;
        if (m === 0) return nom[h];
        if (m === 30) return `wpół do ${gen[next]}`;
        if (m === 15) return `kwadrans po ${gen[h]}`;
        if (m === 45) return `za kwadrans ${nom[next]}`;
        return `${nom[h]} ${m < 10 ? 'zero ' + m : m}`;
      },
    },
    shapes: {
      colors: { red: 'czerwony', blue: 'niebieski', green: 'zielony', yellow: 'żółty', orange: 'pomarańczowy', purple: 'fioletowy', pink: 'różowy', brown: 'brązowy', black: 'czarny', white: 'biały', gray: 'szary' },
      shapes: { circle: 'koło', square: 'kwadrat', triangle: 'trójkąt', star: 'gwiazda', heart: 'serce', rectangle: 'prostokąt', oval: 'owal', diamond: 'romb', pentagon: 'pięciokąt', hexagon: 'sześciokąt', octagon: 'ośmiokąt' },
      solids: { sphere: ['kula', 'piłka'], cube: ['sześcian', 'kostka do gry'], cone: ['stożek', 'rożek z lodami'], cylinder: ['walec', 'puszka'], pyramid: ['ostrosłup', 'piramida'] },
      color: 'Jaki to kolor?', colorEx: (c) => `To kolor ${c}!`, shape: 'Jaki to kształt?',
      shapeSides: (s, n) => `${cap(s)} ma ${n} ${plPlural(n, 'bok', 'boki', 'boków')}.`, shapeIs: (s) => `To ${s}!`,
      sides: (s) => `Ile boków ma ${s}?`, corners: (s) => `Ile wierzchołków ma ${s}?`,
      sidesEx: (s, n) => `${cap(s)} ma ${n} ${plPlural(n, 'bok', 'boki', 'boków')} i ${n} ${plPlural(n, 'wierzchołek', 'wierzchołki', 'wierzchołków')}.`,
      mix: (a, b) => `${cap(a)} + ${b} daje…?`, mixSpeak: (a, b) => `Jeśli zmieszasz kolor ${a} i ${b}, jaki kolor powstanie?`, mixEx: (a, b, c) => `${cap(a)} i ${b} razem dają kolor ${c}!`,
      solid: (t) => `Jaką bryłę przypomina ${t}?`, solidEx: (t, n) => `${cap(t)} ma kształt bryły, która nazywa się ${n}.`,
    },
    WORDS: {
      3: [['kot', '🐱'], ['dom', '🏠'], ['sok', '🧃'], ['nos', '👃'], ['lew', '🦁'], ['ser', '🧀'], ['oko', '👁️'], ['lis', '🦊'], ['jeż', '🦔'], ['żuk', '🪲'], ['wąż', '🐍'], ['koń', '🐴'], ['but', '👞'], ['miś', '🧸'], ['łuk', '🏹']],
      4: [['pies', '🐶'], ['ryba', '🐟'], ['żaba', '🐸'], ['sowa', '🦉'], ['koza', '🐐'], ['mysz', '🐭'], ['lody', '🍦'], ['tort', '🎂'], ['jajo', '🥚'], ['auto', '🚗'], ['łódź', '⛵'], ['list', '✉️'], ['ręka', '✋'], ['noga', '🦵'], ['kura', '🐔'], ['góra', '⛰️'], ['foka', '🦭'], ['lama', '🦙'], ['owca', '🐑'], ['smok', '🐉'], ['żółw', '🐢']],
      5: [['krowa', '🐮'], ['małpa', '🐵'], ['zebra', '🦓'], ['piłka', '⚽'], ['rower', '🚲'], ['banan', '🍌'], ['pizza', '🍕'], ['chleb', '🍞'], ['serce', '❤️'], ['kwiat', '🌸'], ['koala', '🐨'], ['zamek', '🏰'], ['pająk', '🕷️'], ['motyl', '🦋'], ['balon', '🎈'], ['dynia', '🎃'], ['robot', '🤖'], ['kogut', '🐓'], ['arbuz', '🍉'], ['lizak', '🍭']],
      6: [['tygrys', '🐯'], ['jabłko', '🍎'], ['słońce', '☀️'], ['ślimak', '🐌'], ['drzewo', '🌳'], ['gitara', '🎸'], ['żyrafa', '🦒'], ['królik', '🐰'], ['kaktus', '🌵'], ['kaczka', '🦆'], ['cebula', '🧅'], ['wulkan', '🌋'], ['delfin', '🐬'], ['papuga', '🦜'], ['kangur', '🦘'], ['ananas', '🍍'], ['bałwan', '⛄'], ['mrówka', '🐜']],
      7: [['pingwin', '🐧'], ['rakieta', '🚀'], ['ciastko', '🍪'], ['parasol', '☂️'], ['księżyc', '🌙'], ['gruszka', '🍐'], ['gwiazda', '⭐'], ['marchew', '🥕'], ['kanapka', '🥪'], ['telefon', '📱'], ['samolot', '✈️'], ['pomidor', '🍅'], ['autobus', '🚌'], ['brokuły', '🥦'], ['cytryna', '🍋']],
      8: [['dinozaur', '🦕'], ['flamingo', '🦩'], ['krokodyl', '🐊'], ['komputer', '💻'], ['motocykl', '🏍️'], ['teleskop', '🔭']],
      9: [['hipopotam', '🦛'], ['nosorożec', '🦏'], ['wiewiórka', '🐿️'], ['czekolada', '🍫'], ['truskawka', '🍓'], ['biedronka', '🐞'], ['winogrona', '🍇']],
      10: [['słonecznik', '🌻'], ['helikopter', '🚁'], ['ośmiornica', '🐙'], ['astronauta', '🧑‍🚀'], ['pomarańcza', '🍊']],
    },
    START: [['Arbuz', '🍉'], ['Balon', '🎈'], ['Cebula', '🧅'], ['Dom', '🏠'], ['Foka', '🦭'], ['Grzyb', '🍄'], ['Igła', '🪡'], ['Jabłko', '🍎'], ['Kot', '🐱'], ['Lew', '🦁'], ['Łódź', '⛵'], ['Miś', '🧸'], ['Nos', '👃'], ['Owca', '🐑'], ['Pies', '🐶'], ['Rower', '🚲'], ['Ser', '🧀'], ['Ślimak', '🐌'], ['Tort', '🎂'], ['Ucho', '👂'], ['Wąż', '🐍'], ['Zebra', '🦓'], ['Żaba', '🐸']],
    RHYMES: [['kot', 'płot'], ['lody', 'schody'], ['kura', 'góra'], ['sowa', 'głowa'], ['miś', 'dziś'], ['kotek', 'młotek'], ['ryba', 'szyba'], ['noga', 'droga'], ['kwiat', 'świat'], ['mama', 'brama'], ['kaczka', 'taczka'], ['dom', 'grom'], ['lato', 'tato'], ['nos', 'głos'], ['but', 'drut'], ['smok', 'skok']],
    RHYME_DISTRACT: ['jabłko', 'tygrys', 'ser', 'pies', 'mleko', 'rower', 'banan', 'lew', 'ucho', 'zebra', 'ptak', 'chleb', 'ul', 'auto'],
    OPPOSITES: [['gorący', 'zimny'], ['duży', 'mały'], ['góra', 'dół'], ['wesoły', 'smutny'], ['szybki', 'wolny'], ['dzień', 'noc'], ['otwarty', 'zamknięty'], ['mokry', 'suchy'], ['pełny', 'pusty'], ['głośny', 'cichy'], ['wysoki', 'niski'], ['stary', 'nowy'], ['jasny', 'ciemny'], ['twardy', 'miękki'], ['ciężki', 'lekki'], ['pierwszy', 'ostatni'], ['wcześnie', 'późno'], ['wygrać', 'przegrać'], ['czysty', 'brudny'], ['długi', 'krótki']],
    SYNONYMS: [['wesoły', 'radosny'], ['duży', 'wielki'], ['szybki', 'prędki'], ['mądry', 'bystry'], ['ładny', 'śliczny'], ['prezent', 'upominek'], ['samochód', 'auto'], ['mówić', 'gadać'], ['krzyczeć', 'wrzeszczeć'], ['zaczynać', 'rozpoczynać'], ['smutny', 'markotny'], ['kończyć', 'zakończyć']],
    PLURALS: [['kot', 'koty'], ['pies', 'psy'], ['ręka', 'ręce'], ['ptak', 'ptaki'], ['dom', 'domy'], ['kwiat', 'kwiaty'], ['but', 'buty'], ['noga', 'nogi'], ['jabłko', 'jabłka'], ['krzesło', 'krzesła'], ['ryba', 'ryby'], ['człowiek', 'ludzie'], ['liść', 'liście'], ['koń', 'konie'], ['dziecko', 'dzieci']],
    wrongPlurals: (s) => { const st = s.replace(/[aeo]$/, ''); return [st + 'y', st + 'i', st + 'e', st + 'a', st + 'owie']; },
    TRIVIA: [
      [1, '🐮', 'Jaki dźwięk wydaje krowa?', 'Muu', ['Hau', 'Miau', 'Kwa'], 'Krowy robią muu!'],
      [1, '🦆', 'Które zwierzę robi „kwa, kwa”?', 'Kaczka', ['Pies', 'Kot', 'Krowa'], 'Kaczki robią kwa, kwa!'],
      [1, '🐶', 'Ile nóg ma pies?', '4', ['2', '6', '8'], 'Psy chodzą na 4 nogach.'],
      [1, '🐝', 'Co robią pszczoły?', 'Miód', ['Mleko', 'Sok', 'Chleb'], 'Pszczoły robią słodki miód.'],
      [1, '🐠', 'Gdzie żyją ryby?', 'W wodzie', ['Na drzewach', 'W niebie', 'W piasku'], 'Ryby żyją i oddychają w wodzie.'],
      [1, '👀', 'Czym widzimy?', 'Oczami', ['Uszami', 'Nosem', 'Stopami'], 'Widzimy oczami.'],
      [1, '👂', 'Czym słyszymy?', 'Uszami', ['Oczami', 'Rękami', 'Kolanami'], 'Słyszymy uszami.'],
      [1, '☀️', 'Co daje nam światło w dzień?', 'Słońce', ['Księżyc', 'Lampka', 'Naklejka z gwiazdką'], 'Słońce oświetla dzień.'],
      [1, '⛄', 'Która pora roku jest najzimniejsza?', 'Zima', ['Lato', 'Wiosna', 'Jesień'], 'Zima to najzimniejsza pora roku.'],
      [1, '🧊', 'Jak nazywa się zamarznięta woda?', 'Lód', ['Piasek', 'Para', 'Sok'], 'Gdy woda bardzo się ochłodzi, zamarza i zmienia się w lód.'],
      [1, '🐶', 'Jak nazywamy małego pieska?', 'Szczeniak', ['Kociak', 'Cielę', 'Kurczątko'], 'Mały piesek to szczeniak.'],
      [1, '🐮', 'Jak nazywamy małą krówkę?', 'Cielę', ['Źrebię', 'Prosię', 'Szczeniak'], 'Małe krowy to cielę.'],
      [1, '🍌', 'Który owoc jest długi i żółty?', 'Banan', ['Jabłko', 'Winogrono', 'Wiśnia'], 'Banany są długie i żółte.'],
      [1, '📅', 'Ile dni ma tydzień?', '7', ['5', '10', '3'], 'Od poniedziałku do niedzieli jest 7 dni.'],
      [1, '🌱', 'Czego potrzebują rośliny, żeby rosnąć?', 'Wody i słońca', ['Cukierków', 'Zabawek', 'Butów'], 'Rośliny potrzebują wody i światła słonecznego.'],
      [1, '🐛', 'W co zmienia się gąsienica?', 'W motyla', ['W rybę', 'W ptaka', 'W żabę'], 'Gąsienice zmieniają się w motyle!'],
      [1, '🐘', 'Które zwierzę ma długą trąbę?', 'Słoń', ['Lew', 'Zebra', 'Małpa'], 'Słonie używają trąby jak ręki.'],
      [1, '🦓', 'Które zwierzę ma czarno-białe paski?', 'Zebra', ['Lew', 'Żaba', 'Świnia'], 'Zebry mają czarno-białe paski.'],
      [1, '🌈', 'Kiedy często widać tęczę?', 'Gdy słońce świeci na deszcz', ['O północy', 'W ciemnej jaskini', 'Nigdy'], 'Światło słońca przechodzi przez krople deszczu i powstaje tęcza.'],
      [1, '🐔', 'Które zwierzę znosi jajka?', 'Kura', ['Krowa', 'Pies', 'Koń'], 'Kury znoszą jajka.'],
      [1, '🦷', 'Co myjemy szczoteczką każdego dnia?', 'Zęby', ['Buty', 'Podłogę', 'Drzewo'], 'Myj zęby dwa razy dziennie!'],
      [1, '🚒', 'Jakiego koloru jest zwykle wóz strażacki?', 'Czerwonego', ['Niebieskiego', 'Zielonego', 'Fioletowego'], 'Większość wozów strażackich jest czerwona.'],
      [2, '🕷️', 'Ile nóg ma pająk?', '8', ['6', '4', '10'], 'Pająki mają 8 nóg.'],
      [2, '🐜', 'Ile nóg ma owad?', '6', ['8', '4', '10'], 'Wszystkie owady mają 6 nóg.'],
      [2, '⭐', 'Która gwiazda jest najbliżej Ziemi?', 'Słońce', ['Księżyc', 'Mars', 'Gwiazda Polarna'], 'Słońce to gwiazda — ta najbliższa nam!'],
      [2, '🌍', 'Na której planecie mieszkamy?', 'Na Ziemi', ['Na Marsie', 'Na Wenus', 'Na Jowiszu'], 'Mieszkamy na planecie Ziemia.'],
      [2, '🔴', 'Która planeta to „Czerwona Planeta”?', 'Mars', ['Wenus', 'Saturn', 'Neptun'], 'Mars wygląda na czerwony przez rdzawy pył.'],
      [2, '🌊', 'Który ocean jest największy?', 'Spokojny', ['Atlantycki', 'Indyjski', 'Arktyczny'], 'Ocean Spokojny (Pacyfik) jest największy.'],
      [2, '🗺️', 'Ile jest kontynentów?', '7', ['5', '9', '12'], 'Na Ziemi jest 7 kontynentów.'],
      [2, '🐋', 'Jakie jest największe zwierzę na świecie?', 'Płetwal błękitny', ['Słoń', 'Żyrafa', 'Tyranozaur'], 'Płetwal błękitny to największe znane zwierzę.'],
      [2, '🐸', 'Jak nazywają się małe żaby?', 'Kijanki', ['Szczeniaki', 'Pisklęta', 'Lwiątka'], 'Żaby zaczynają życie jako kijanki.'],
      [2, '🗓️', 'Ile miesięcy ma rok?', '12', ['10', '7', '24'], 'Od stycznia do grudnia jest 12 miesięcy.'],
      [2, '❤️', 'Który narząd pompuje krew?', 'Serce', ['Płuca', 'Żołądek', 'Mózg'], 'Serce pompuje krew po całym ciele.'],
      [2, '🕐', 'Ile godzin ma doba?', '24', ['12', '60', '7'], 'Cały dzień i noc to 24 godziny.'],
      [2, '🐆', 'Jakie jest najszybsze zwierzę lądowe?', 'Gepard', ['Koń', 'Lew', 'Królik'], 'Gepardy biegają szybciej niż jakiekolwiek inne zwierzę na lądzie.'],
      [2, '🐧', 'Który ptak nie lata, ale świetnie pływa?', 'Pingwin', ['Orzeł', 'Papuga', 'Sowa'], 'Pingwiny używają skrzydeł jak płetw.'],
      [2, '🐻‍❄️', 'Gdzie żyją niedźwiedzie polarne?', 'W Arktyce', ['Na pustyni', 'W dżungli', 'Na Antarktydzie'], 'Niedźwiedzie polarne żyją w Arktyce, blisko bieguna północnego.'],
      [2, '🦒', 'Które zwierzę jest najwyższe?', 'Żyrafa', ['Słoń', 'Koń', 'Niedźwiedź'], 'Żyrafy są najwyższymi zwierzętami.'],
      [2, '🐴', 'Jak nazywamy małego konika?', 'Źrebię', ['Cielę', 'Prosię', 'Kociak'], 'Małe konia to źrebię.'],
      [2, '🌙', 'Wokół czego krąży Księżyc?', 'Wokół Ziemi', ['Tylko wokół Słońca', 'Wokół Marsa', 'Wokół niczego'], 'Księżyc okrąża Ziemię.'],
      [2, '🦇', 'Które zwierzę śpi do góry nogami?', 'Nietoperz', ['Pies', 'Ryba', 'Wąż'], 'Nietoperze śpią, wisząc głową w dół.'],
      [2, '🌵', 'Gdzie rośnie najwięcej kaktusów?', 'Na pustyni', ['W oceanie', 'Na biegunie północnym', 'W jaskini'], 'Kaktusy gromadzą wodę, więc dają radę na suchych pustyniach.'],
      [2, '🐄', 'Od którego zwierzęcia pochodzi większość mleka?', 'Od krowy', ['Od kury', 'Od świni', 'Od ryby'], 'Większość mleka, które pijemy, pochodzi od krów.'],
      [2, '🦴', 'Co trzyma nasze ciało od środka?', 'Kości', ['Włosy', 'Paznokcie', 'Skóra'], 'Szkielet z kości trzyma nas prosto.'],
      [2, '🦅', 'Jaki ptak jest w godle Polski?', 'Orzeł', ['Bocian', 'Wróbel', 'Sowa'], 'W godle Polski jest biały orzeł.'],
      [3, '🪐', 'Która planeta jest największa w Układzie Słonecznym?', 'Jowisz', ['Saturn', 'Ziemia', 'Neptun'], 'Jowisz to największa planeta.'],
      [3, '🌿', 'Jaki gaz rośliny pobierają z powietrza?', 'Dwutlenek węgla', ['Tlen', 'Hel', 'Para wodna'], 'Rośliny pobierają dwutlenek węgla i oddają tlen.'],
      [3, '🫁', 'Jakiego gazu potrzebujemy do oddychania?', 'Tlenu', ['Dwutlenku węgla', 'Helu', 'Dymu'], 'Nasze płuca pobierają tlen z powietrza.'],
      [3, '♨️', 'W jakiej temperaturze wrze woda (nad poziomem morza)?', '100 °C', ['50 °C', '0 °C', '212 °C'], 'Woda wrze w 100 °C.'],
      [3, '❄️', 'W jakiej temperaturze zamarza woda?', '0 °C', ['10 °C', '100 °C', '-50 °C'], 'Woda zamarza w 0 °C.'],
      [3, '☀️', 'Która planeta jest najbliżej Słońca?', 'Merkury', ['Wenus', 'Ziemia', 'Mars'], 'Merkury krąży najbliżej Słońca.'],
      [3, '🐻', 'Zwierzę, które je rośliny i mięso, to…?', 'Wszystkożerca', ['Roślinożerca', 'Mięsożerca', 'Dinozaur'], 'Wszystkożercy jedzą i rośliny, i mięso.'],
      [3, '🐄', 'Zwierzę, które je tylko rośliny, to…?', 'Roślinożerca', ['Mięsożerca', 'Wszystkożerca', 'Drapieżnik'], 'Roślinożercy jedzą rośliny.'],
      [3, '🦴', 'Ile kości ma dorosły człowiek?', '206', ['50', '106', '500'], 'Dorosły człowiek ma 206 kości.'],
      [3, '🧍', 'Jaki jest największy narząd człowieka?', 'Skóra', ['Serce', 'Wątroba', 'Mózg'], 'Skóra to nasz największy narząd!'],
      [3, '🌏', 'Który kontynent jest największy?', 'Azja', ['Afryka', 'Europa', 'Australia'], 'Azja to największy kontynent.'],
      [3, '🏜️', 'Jaka jest największa gorąca pustynia?', 'Sahara', ['Gobi', 'Kalahari', 'Mojave'], 'Sahara w Afryce to największa gorąca pustynia.'],
      [3, '🍎', 'Jaka siła ściąga wszystko w dół, na ziemię?', 'Grawitacja', ['Magnetyzm', 'Wiatr', 'Tarcie'], 'Grawitacja przyciąga wszystko do Ziemi.'],
      [3, '🪐', 'Która planeta słynie z pięknych pierścieni?', 'Saturn', ['Mars', 'Merkury', 'Wenus'], 'Saturn ma ogromne pierścienie z lodu i skał.'],
      [3, '🌌', 'Ile planet jest w Układzie Słonecznym?', '8', ['9', '7', '10'], 'W Układzie Słonecznym jest 8 planet.'],
      [3, '💎', 'Jaki naturalny materiał jest najtwardszy?', 'Diament', ['Złoto', 'Żelazo', 'Szkło'], 'Diament to najtwardszy naturalny materiał.'],
      [3, '🍃', 'Która część rośliny robi pokarm ze światła słonecznego?', 'Liście', ['Korzenie', 'Kwiaty', 'Nasiona'], 'Liście zamieniają światło w pokarm (to fotosynteza).'],
      [3, '💧', 'Czym jest H₂O?', 'Wodą', ['Solą', 'Powietrzem', 'Złotem'], 'H₂O to woda: 2 atomy wodoru i 1 atom tlenu.'],
      [3, '🐬', 'Które z tych zwierząt jest ssakiem?', 'Delfin', ['Rekin', 'Łosoś', 'Ośmiornica'], 'Delfiny to ssaki — oddychają powietrzem i karmią młode mlekiem.'],
      [3, '🦖', 'Naukowiec, który bada skamieniałości, to…?', 'Paleontolog', ['Astronauta', 'Kucharz', 'Pilot'], 'Paleontolodzy badają skamieniałości, np. kości dinozaurów.'],
      [3, '🏰', 'Jaka jest stolica Polski?', 'Warszawa', ['Kraków', 'Gdańsk', 'Poznań'], 'Warszawa jest stolicą Polski.'],
      [3, '🗼', 'Jaka jest stolica Francji?', 'Paryż', ['Londyn', 'Rzym', 'Madryt'], 'Paryż jest stolicą Francji.'],
      [3, '🏞️', 'Która rzeka jest najdłuższa w Polsce?', 'Wisła', ['Odra', 'Warta', 'Bug'], 'Wisła to najdłuższa rzeka w Polsce.'],
      [3, '🌍', 'Ile czasu Ziemia okrąża Słońce?', 'Około 365 dni', ['1 dzień', '1 tydzień', '100 lat'], 'Jedno okrążenie Słońca trwa około 365 dni — to jeden rok.'],
      [3, '🌋', 'Co wypływa z wybuchającego wulkanu?', 'Lawa', ['Czekolada', 'Śnieg', 'Tylko woda'], 'Wypływa roztopiona skała, czyli lawa.'],
      [3, '🧲', 'Co przyciąga magnes?', 'Przedmioty z żelaza', ['Papier', 'Drewno', 'Plastik'], 'Magnesy przyciągają żelazo i stal.'],
      [3, '🌎', 'Na której warstwie Ziemi żyjemy?', 'Na skorupie ziemskiej', ['Na jądrze', 'Na płaszczu', 'Na magmie'], 'Żyjemy na cienkiej skorupie ziemskiej.'],
    ],
  };
  const LANGS = { en: EN, pl: PL };
  const P = (lang) => LANGS[lang] || EN;

  // ======================================================================
  // MATH
  // ======================================================================
  const FRUIT = ['🍎', '🍌', '🍓', '🍊', '🍇', '🍉', '🍒', '🥕', '🧁', '🍪', '⭐', '🎈'];
  const inputFor = (level, rng) => (level >= 7 && R(rng)() < 0.4 ? 'number' : 'choice');

  function math(level, rng, lang) {
    level = clampLevel(level);
    const L = P(lang), T = L.math, r = R(rng);
    let a, b, op, ans, visual = null;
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
      if (level === 3 && b > 0) {
        const e = pick(FRUIT, rng);
        visual = op === '+' ? { type: 'objects', groups: [{ emoji: e, n: a }, { emoji: e, n: b }], op: '+' } : { type: 'objects', groups: [{ emoji: e, n: a, crossed: b }], op: '-' };
      }
    } else if (level === 5) {
      if (r() < 0.25) return compareQ(randint(10, 99, rng), randint(10, 99, rng), rng, L);
      addSub(50, true);
    } else if (level === 6) {
      if (r() < 0.35) { op = '×'; a = pick([2, 5, 10], rng); b = randint(1, 10, rng); ans = a * b; } else addSub(100, true);
    } else if (level === 7) {
      const t = r();
      if (t < 0.45) { op = '×'; a = randint(2, 10, rng); b = randint(2, 10, rng); ans = a * b; }
      else if (t < 0.75) return missingQ(randint(5, 30, rng), randint(2, 30, rng), level, rng, L);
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
      else if (t < 0.8) return missingQ(randint(20, 200, rng), randint(10, 200, rng), level, rng, L);
      else addSub(1000, true);
    } else {
      const t = r();
      if (t < 0.3) { op = '×'; a = randint(11, 49, rng); b = randint(2, 9, rng); ans = a * b; }
      else if (t < 0.55) { op = '÷'; b = randint(3, 12, rng); ans = randint(3, 15, rng); a = b * ans; }
      else if (t < 0.8) {
        const x = randint(2, 9, rng), y = randint(1, 9, rng), z = randint(2, 6, rng);
        ans = (x + y) * z;
        const prompt = `(${x} + ${y}) × ${z} = ?`;
        return q({ key: 'm' + prompt, prompt, speak: T.brSpeak(x, y, z), visual: { type: 'big', text: prompt }, choices: numChoices(ans, rng), answer: String(ans), input: inputFor(level, rng), explain: T.brEx(x, y, z, ans), topic: 'mixed' });
      } else addSub(1000, true);
    }
    const sym = op === '-' ? '−' : op;
    const prompt = `${a} ${sym} ${b} = ?`;
    const explain = op === '+' ? T.add(a, b, ans) : op === '-' ? T.sub(a, b, ans) : op === '×' ? T.mul(a, b, ans) : T.div(a, b, ans);
    return q({
      key: 'm' + prompt, prompt, speak: T.q(a, L.op[op], b), visual: visual || { type: 'big', text: prompt },
      choices: numChoices(ans, rng), answer: String(ans), input: visual ? 'choice' : inputFor(level, rng), explain,
      topic: { '+': 'addition', '-': 'subtraction', '×': 'multiplication', '÷': 'division' }[op],
    });
  }
  function compareQ(a, b, rng, L) {
    if (a === b && R(rng)() < 0.5) b = a + randint(1, 9, rng);
    const ans = a > b ? '>' : a < b ? '<' : '=';
    return q({
      key: 'c' + a + '_' + b, prompt: L.math.cmp, speak: L.math.cmpSpeak(a, b), visual: { type: 'big', text: `${a}  ?  ${b}` },
      choices: ['<', '>', '='], answer: ans, explain: ans === '=' ? L.math.cmpEq(a, b) : L.math.cmpEx(a, b, ans), topic: 'comparing',
    });
  }
  function missingQ(x, y, level, rng, L) {
    const total = x + y;
    return q({
      key: 'mm' + x + '+' + total, prompt: L.math.miss, speak: L.math.missSpeak(x, total), visual: { type: 'big', text: `${x} + ? = ${total}` },
      choices: numChoices(y, rng), answer: String(y), input: inputFor(level, rng), explain: L.math.missEx(x, y, total), topic: 'missing',
    });
  }

  // ======================================================================
  // COUNTING
  // ======================================================================
  const COUNT_EMOJI = ['🐞', '🌻', '🐟', '🦋', '🍄', '🐣', '🍎', '⭐', '🐸', '🌈', '🐝', '🚗', '🎈', '🐢', '🍩', '🐙'];
  function counting(level, rng, lang) {
    level = clampLevel(level);
    const T = P(lang).count, r = R(rng);
    if (level <= 4 || (level <= 6 && r() < 0.4)) {
      const max = [5, 7, 10, 12, 15, 20][Math.min(level, 6) - 1];
      const min = level <= 2 ? 1 : level === 3 ? 3 : 5;
      const n = randint(min, max, rng), e = pick(COUNT_EMOJI, rng);
      return q({ key: 'n' + e + n, prompt: T.how(e), speak: T.howSpeak, visual: { type: 'count', groups: [Array(n).fill(e)], tappable: true },
        choices: numChoices(n, rng, level <= 2 ? 3 : 4, 2), answer: String(n), explain: T.howEx(n), topic: 'counting' });
    }
    if (level <= 6) {
      const [e1, e2] = sample(COUNT_EMOJI, 2, rng);
      const n1 = randint(3, level === 5 ? 10 : 15, rng), n2 = randint(2, 9, rng);
      return q({ key: 'nn' + e1 + n1 + e2 + n2, prompt: T.kind(e1), target: e1, speak: T.kindSpeak,
        visual: { type: 'count', groups: [shuffle([...Array(n1).fill(e1), ...Array(n2).fill(e2)], rng)], tappable: true },
        choices: numChoices(n1, rng, 4, 2), answer: String(n1), explain: T.kindEx(n1, e1, n2, e2), topic: 'counting' });
    }
    if (level <= 8 || r() < 0.5) {
      const g = randint(2, level === 7 ? 4 : 5, rng), k = randint(2, level === 7 ? 5 : 6, rng), e = pick(COUNT_EMOJI, rng);
      return q({ key: 'g' + e + g + 'x' + k, prompt: T.groups(g, k, e), speak: T.groupsSpeak(g, k),
        visual: { type: 'count', groups: Array.from({ length: g }, () => Array(k).fill(e)) },
        choices: numChoices(g * k, rng, 4, 4), answer: String(g * k), explain: T.groupsEx(g, k), topic: 'groups' });
    }
    const [e1, e2] = sample(COUNT_EMOJI, 2, rng);
    const n1 = randint(6, 14, rng), n2 = randint(2, n1 - 1, rng);
    return q({ key: 'hm' + e1 + n1 + e2 + n2, prompt: T.more(e1, e2), speak: T.moreSpeak, visual: { type: 'count', groups: [Array(n1).fill(e1), Array(n2).fill(e2)] },
      choices: numChoices(n1 - n2, rng, 4, 3), answer: String(n1 - n2), explain: T.moreEx(n1, n2), topic: 'compare_count' });
  }

  // ======================================================================
  // SPELLING
  // ======================================================================
  const SPELL_LEN = { 1: [3], 2: [3], 3: [3, 4], 4: [4], 5: [4, 5], 6: [5], 7: [5, 6], 8: [6, 7], 9: [7, 8], 10: [8, 9, 10] };
  function spelling(level, rng, lang) {
    level = clampLevel(level);
    const L = P(lang);
    const pool = [];
    SPELL_LEN[level].forEach((l) => L.WORDS[l].forEach((w) => pool.push(w)));
    const [word, emoji] = pick(pool, rng);
    const extras = level <= 2 ? 0 : level <= 4 ? 1 : level <= 7 ? 2 : 3;
    const alpha = L.alphabet.split('').filter((c) => !word.includes(c));
    const tiles = word.split('').concat(sample(alpha, extras, rng));
    return q({
      key: 's' + word, prompt: L.spell.prompt, speak: L.spell.speak(word), sayWord: word,
      visual: { type: 'emoji', emoji }, input: 'letters', answer: word,
      letters: shuffle(tiles, rng), guide: level <= 2 ? 'all' : level <= 4 ? 'first' : 'none',
      explain: L.spell.ex(word), topic: 'len' + Math.min(word.length, 10),
    });
  }

  // ======================================================================
  // WORD WIZARD
  // ======================================================================
  const isPairOf = (pairs, a, b) => pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  function alphaCompare(L) {
    const order = L.alphabet;
    return (a, b) => {
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const d = order.indexOf(a[i]) - order.indexOf(b[i]);
        if (d) return d;
      }
      return a.length - b.length;
    };
  }
  function words(level, rng, lang) {
    level = clampLevel(level);
    const L = P(lang), T = L.words;
    const types = level <= 2 ? ['start', 'case'] : level <= 4 ? ['start', 'missing', 'rhyme'] : level <= 6 ? ['missing', 'rhyme', 'opposite', 'vowel']
      : level <= 8 ? ['opposite', 'abc', 'rhyme', 'synonym'] : ['abc', 'synonym', 'opposite', 'plural'];
    const t = pick(types, rng);
    const nC = level <= 2 ? 3 : 4;
    const ALPHA = L.alphabet.split('');

    if (t === 'start') {
      const [w, e] = pick(L.START, rng);
      const ans = w[0];
      return q({ key: 'ws' + w, prompt: T.start(w), speak: T.startSpeak(w), visual: { type: 'emoji', emoji: e, caption: w },
        choices: textChoices(ans, ALPHA.map((c) => c.toUpperCase()), rng, nC), answer: ans, explain: T.startEx(w, ans), topic: 'firstletter' });
    }
    if (t === 'case') {
      const l = pick(ALPHA, rng), U = l.toUpperCase();
      return q({ key: 'wc' + l, prompt: T.case(U), speak: T.caseSpeak(U), visual: { type: 'big', text: U },
        choices: textChoices(l, ALPHA, rng, nC), answer: l, explain: T.caseEx(U, l), topic: 'case' });
    }
    if (t === 'missing') {
      const len = level <= 4 ? 3 : pick([4, 5], rng);
      const [w, e] = pick(L.WORDS[len], rng);
      const i = randint(0, w.length - 1, rng);
      const ans = w[i];
      const shown = w.slice(0, i) + '_' + w.slice(i + 1);
      return q({ key: 'wm' + w + i, prompt: T.miss, speak: T.missSpeak(w), visual: { type: 'emoji', emoji: e, caption: shown.toUpperCase(), big: true },
        choices: textChoices(ans, ALPHA, rng, 4).map((c) => c.toUpperCase()), answer: ans.toUpperCase(), explain: T.missEx(w), topic: 'missingletter' });
    }
    if (t === 'rhyme') {
      const [a, b] = pick(L.RHYMES, rng);
      const [base, ans] = R(rng)() < 0.5 ? [a, b] : [b, a];
      const pool = L.RHYME_DISTRACT.filter((d) => d.slice(-2) !== base.slice(-2));
      return q({ key: 'wr' + base, prompt: T.rhyme(base), speak: T.rhymeSpeak(base), visual: { type: 'big', text: base },
        choices: textChoices(ans, pool, rng, 4), answer: ans, explain: T.rhymeEx(base, ans), topic: 'rhyme' });
    }
    if (t === 'opposite' || t === 'synonym') {
      const PAIRS = t === 'opposite' ? L.OPPOSITES : L.SYNONYMS;
      const pair = pick(PAIRS, rng);
      const [w, ans] = R(rng)() < 0.5 ? pair : [pair[1], pair[0]];
      const pool = [...new Set(PAIRS.flat())].filter((x) => x !== w && x !== ans && !isPairOf(PAIRS, w, x) && !isPairOf(PAIRS, ans, x));
      return t === 'opposite'
        ? q({ key: 'wo' + w, prompt: T.opp(w), speak: T.oppSpeak(w), visual: { type: 'big', text: w }, choices: textChoices(ans, pool, rng, 4), answer: ans, explain: T.oppEx(w, ans), topic: 'opposite' })
        : q({ key: 'wy' + w, prompt: T.syn(w), speak: T.synSpeak(w), visual: { type: 'big', text: w }, choices: textChoices(ans, pool, rng, 4), answer: ans, explain: T.synEx(w, ans), topic: 'synonym' });
    }
    if (t === 'vowel') {
      const v = pick(L.vowels, rng);
      const cons = ALPHA.filter((c) => !L.vowels.includes(c) && c !== 'y');
      return q({ key: 'wv' + v, prompt: T.vowel, speak: T.vowelSpeak, visual: { type: 'big', text: T.vowelVis },
        choices: shuffle([v, ...sample(cons, 3, rng)], rng).map((c) => c.toUpperCase()), answer: v.toUpperCase(), explain: T.vowelEx(v.toUpperCase()), topic: 'vowel' });
    }
    if (t === 'plural') {
      const [s, p] = pick(L.PLURALS, rng);
      const wrong = [...new Set(L.wrongPlurals(s))].filter((x) => x !== p && x !== s);
      return q({ key: 'wp' + s, prompt: T.plural(s), speak: T.pluralSpeak(s), visual: { type: 'big', text: T.pluralVis(s) },
        choices: shuffle([p, ...sample(wrong, 3, rng)], rng), answer: p, explain: T.pluralEx(s, p), topic: 'plural' });
    }
    // ABC order
    const pool = [...new Set(L.START.map((x) => x[0].toLowerCase()).concat(L.RHYME_DISTRACT))].filter((w) => !/[^\p{L}]/u.test(w));
    let set; let guard = 0;
    do { set = sample(pool, 4, rng); guard++; } while (new Set(set.map((w) => w[0])).size < 4 && guard < 80);
    const ans = set.slice().sort(alphaCompare(L))[0];
    return q({ key: 'wa' + set.join(), prompt: T.abc, speak: T.abcSpeak, choices: shuffle(set, rng), answer: ans, explain: T.abcEx(ans), topic: 'abc' });
  }

  // ======================================================================
  // PATTERNS
  // ======================================================================
  const PAT_SETS = [['🔴', '🔵', '🟡', '🟢'], ['⭐', '🌙', '☀️', '☁️'], ['🐶', '🐱', '🐰', '🐻'], ['🍎', '🍌', '🍇', '🍊'], ['🟥', '🟦', '🟩', '🟨'], ['❤️', '💙', '💚', '💛']];
  function patterns(level, rng, lang) {
    level = clampLevel(level);
    const T = P(lang).pattern;
    if (level <= 4) {
      const set = pick(PAT_SETS, rng);
      const unit = pick(level <= 2 ? [[0, 1]] : [[0, 1, 2], [0, 0, 1], [0, 1, 1], [0, 1, 0, 2]], rng);
      const used = sample(set, 3, rng);
      const seq = [];
      const length = Math.max(6, unit.length * 2 + 1);
      for (let i = 0; i < length + 1; i++) seq.push(used[unit[i % unit.length]]);
      const ans = seq.pop();
      return q({ key: 'p' + seq.join('') + ans, prompt: T.next, speak: T.nextSpeak, visual: { type: 'sequence', items: seq },
        choices: textChoices(ans, set, rng, level <= 2 ? 3 : 4), answer: ans, explain: T.repeat(unit.map((i) => used[i]).join(' ')), topic: 'shapepattern' });
    }
    let seq, ans, rule;
    const r = R(rng)();
    if (level <= 6) {
      const step = level === 5 ? pick([1, 2, 5, 10], rng) : pick([2, 3, 4, 5, 10], rng);
      const down = level === 6 && r < 0.35;
      const start = down ? randint(step * 6, step * 6 + 20, rng) : randint(0, 20, rng);
      seq = Array.from({ length: 5 }, (_, i) => start + (down ? -1 : 1) * step * i);
      ans = start + (down ? -1 : 1) * step * 5;
      rule = down ? T.back(step) : T.add(step);
    } else if (level <= 8) {
      if (r < 0.4) { const step = pick([3, 4, 6, 7, 8, 9, 11, 25], rng); const start = randint(1, 30, rng); seq = Array.from({ length: 5 }, (_, i) => start + step * i); ans = start + step * 5; rule = T.add(step); }
      else if (r < 0.7) { const start = randint(1, 5, rng); seq = Array.from({ length: 5 }, (_, i) => start * 2 ** i); ans = start * 32; rule = T.double; }
      else { const a = pick([2, 3, 5], rng), b = pick([1, 2], rng); seq = [randint(1, 10, rng)]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + (i % 2 ? a : -b)); ans = seq.pop(); rule = T.zigzag(a, b); }
    } else {
      if (r < 0.35) { const s = randint(1, 4, rng); seq = Array.from({ length: 5 }, (_, i) => (s + i) ** 2); ans = (s + 5) ** 2; rule = T.squares; }
      else if (r < 0.65) { const a = randint(1, 3, rng); seq = [a, a + randint(0, 2, rng)]; while (seq.length < 6) seq.push(seq[seq.length - 1] + seq[seq.length - 2]); ans = seq.pop(); rule = T.fib; }
      else { const m = pick([3, 4], rng), s = randint(1, 3, rng); seq = Array.from({ length: 5 }, (_, i) => s * m ** i); ans = s * m ** 5; rule = T.mult(m); }
    }
    return q({ key: 'pn' + seq.join(','), prompt: T.num, speak: T.numSpeak(seq.join(', ')), visual: { type: 'sequence', items: seq.map(String) },
      choices: numChoices(ans, rng, 4, Math.max(3, Math.round(ans * 0.15))), answer: String(ans), input: level >= 8 ? inputFor(level, rng) : 'choice',
      explain: T.answer(rule, ans), topic: 'numberpattern' });
  }

  // ======================================================================
  // CLOCK
  // ======================================================================
  const fmtTime = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  function addMinutes(h, m, d) {
    let t = (h % 12) * 60 + m + d;
    t = ((t % 720) + 720) % 720;
    let nh = Math.floor(t / 60); if (nh === 0) nh = 12;
    return [nh, t % 60];
  }
  function clock(level, rng, lang) {
    level = clampLevel(level);
    const T = P(lang).clock;
    const h = randint(1, 12, rng);
    const mins = level <= 3 ? [0] : level <= 5 ? [0, 30] : level <= 7 ? [0, 15, 30, 45] : level <= 9 ? [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] : null;
    const m = mins ? pick(mins, rng) : randint(0, 59, rng);
    let ah = h, am = m, prompt = T.prompt, speak = T.speak, explain;
    if (level === 10 && R(rng)() < 0.5) {
      const d = pick([15, 30, 45, 60, 90], rng);
      [ah, am] = addMinutes(h, m, d);
      prompt = T.later(d); speak = prompt;
      explain = T.laterEx(fmtTime(h, m), d, fmtTime(ah, am));
    }
    const ans = fmtTime(ah, am);
    const set = new Set([ans]);
    const cands = [addMinutes(ah, am, 60), addMinutes(ah, am, -60)];
    if (am % 5 === 0 && am > 0) cands.push([am / 5, (ah % 12) * 5]); // swapped hands
    if (level > 3) cands.push(addMinutes(ah, am, 30), addMinutes(ah, am, -30), addMinutes(ah, am, 15));
    else cands.push(addMinutes(ah, am, 120), addMinutes(ah, am, -120), addMinutes(ah, am, 180));
    for (const [ch, cm] of shuffle(cands, rng)) { if (set.size >= 4) break; set.add(fmtTime(ch, cm)); }
    let g = 0; while (set.size < 4 && g++ < 100) { const [ch, cm] = addMinutes(ah, am, randint(1, 11, rng) * 60); set.add(fmtTime(ch, cm)); }
    return q({ key: 't' + h + ':' + m + prompt, prompt, speak, visual: { type: 'clock', h, m }, choices: shuffle([...set], rng), answer: ans,
      explain: explain || T.ex(T.say(ah, am), ans), topic: 'time' });
  }

  // ======================================================================
  // SHAPES & COLORS
  // ======================================================================
  const COLORS = { red: '#ef4444', blue: '#3b82f6', green: '#22c55e', yellow: '#facc15', orange: '#f97316', purple: '#a855f7', pink: '#f472b6', brown: '#92400e', black: '#1f2937', white: '#ffffff', gray: '#9ca3af' };
  const SHAPES_EASY = ['circle', 'square', 'triangle', 'star', 'heart'];
  const SHAPES_MORE = ['rectangle', 'oval', 'diamond', 'pentagon', 'hexagon', 'octagon'];
  const SIDES = { triangle: 3, square: 4, rectangle: 4, diamond: 4, pentagon: 5, hexagon: 6, octagon: 8 };
  const SOLID_EMOJI = { sphere: '⚽', cube: '🎲', cone: '🍦', cylinder: '🥫', pyramid: '🔺' };
  const MIXES = [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple'], ['red', 'white', 'pink'], ['black', 'white', 'gray']];

  function shapes(level, rng, lang) {
    level = clampLevel(level);
    const T = P(lang).shapes, CN = T.colors, SN = T.shapes;
    const types = level <= 2 ? ['color', 'shape'] : level <= 4 ? ['color', 'shape', 'shapeMore'] : level <= 6 ? ['shapeMore', 'sides', 'mix']
      : level <= 8 ? ['sides', 'mix', 'solid', 'shapeMore'] : ['sides', 'solid', 'corners', 'mix'];
    const t = pick(types, rng);
    const colorIds = Object.keys(COLORS);
    const nC = level <= 2 ? 3 : 4;
    if (t === 'color') {
      const c = pick(colorIds, rng);
      return q({ key: 'kc' + c, prompt: T.color, speak: T.color, visual: { type: 'shape', shape: pick(['circle', 'heart', 'star', 'square'], rng), color: COLORS[c] },
        choices: textChoices(CN[c], colorIds.map((x) => CN[x]), rng, nC), answer: CN[c], explain: T.colorEx(CN[c]), topic: 'colors' });
    }
    if (t === 'shape' || t === 'shapeMore') {
      const pool = t === 'shape' ? SHAPES_EASY : SHAPES_EASY.concat(SHAPES_MORE);
      const s = t === 'shape' ? pick(SHAPES_EASY, rng) : pick(SHAPES_MORE, rng);
      const c = pick(colorIds.filter((x) => x !== 'white'), rng);
      return q({ key: 'ks' + s, prompt: T.shape, speak: T.shape, visual: { type: 'shape', shape: s, color: COLORS[c] },
        choices: textChoices(SN[s], pool.map((x) => SN[x]), rng, nC), answer: SN[s], explain: SIDES[s] ? T.shapeSides(SN[s], SIDES[s]) : T.shapeIs(SN[s]), topic: 'shapes' });
    }
    if (t === 'sides' || t === 'corners') {
      const s = pick(Object.keys(SIDES), rng);
      const c = pick(['red', 'blue', 'green', 'purple', 'orange'], rng);
      const prompt = t === 'sides' ? T.sides(SN[s]) : T.corners(SN[s]);
      return q({ key: 'kd' + s + t, prompt, speak: prompt, visual: { type: 'shape', shape: s, color: COLORS[c] },
        choices: numChoices(SIDES[s], rng, 4, 3), answer: String(SIDES[s]), explain: T.sidesEx(SN[s], SIDES[s]), topic: 'sides' });
    }
    if (t === 'mix') {
      const [a, b, ans] = pick(MIXES, rng);
      return q({ key: 'km' + a + b, prompt: T.mix(CN[a], CN[b]), speak: T.mixSpeak(CN[a], CN[b]), visual: { type: 'mix', a: COLORS[a], b: COLORS[b] },
        choices: textChoices(CN[ans], ['orange', 'green', 'purple', 'pink', 'gray', 'brown', 'red', 'blue'].map((x) => CN[x]), rng, 4),
        answer: CN[ans], explain: T.mixEx(CN[a], CN[b], CN[ans]), topic: 'mixing' });
    }
    const id = pick(Object.keys(SOLID_EMOJI), rng);
    const [name, thing] = T.solids[id];
    return q({ key: 'k3' + id, prompt: T.solid(thing), speak: T.solid(thing), visual: { type: 'emoji', emoji: SOLID_EMOJI[id] },
      choices: textChoices(name, Object.values(T.solids).map((s) => s[0]), rng, 4), answer: name, explain: T.solidEx(thing, name), topic: 'solids' });
  }

  // ======================================================================
  // BRAIN QUIZ
  // ======================================================================
  function trivia(level, rng, lang) {
    level = clampLevel(level);
    const r = R(rng)();
    const band = level <= 3 ? 1 : level <= 6 ? (r < 0.65 ? 2 : 1) : (r < 0.7 ? 3 : 2);
    const [, emoji, prompt, ans, wrong, explain] = pick(P(lang).TRIVIA.filter((t) => t[0] === band), rng);
    return q({ key: 'q' + prompt, prompt, speak: prompt, visual: { type: 'emoji', emoji }, choices: shuffle([ans, ...wrong], rng), answer: ans, explain, topic: 'trivia' + band });
  }

  // ======================================================================
  // MEMORY MATCH deck builder
  // ======================================================================
  const MEM_EMOJI = ['🐶', '🐱', '🐸', '🦊', '🐼', '🐵', '🦁', '🐷', '🐙', '🦄', '🐢', '🐝', '🍎', '🍕', '🚀', '⚽', '🌈', '⭐'];
  function memoryDeck(level, rng, lang) {
    level = clampLevel(level);
    const pairs = [3, 3, 4, 4, 6, 6, 6, 8, 8, 10][level - 1];
    let cards;
    if (level <= 4 || level === 6) {
      cards = sample(MEM_EMOJI, pairs, rng).flatMap((e, i) => [{ pair: i, face: e, kind: 'emoji' }, { pair: i, face: e, kind: 'emoji' }]);
    } else if (level === 5 || level === 7) {
      const all = []; [3, 4, 5].forEach((k) => P(lang).WORDS[k].forEach((w) => all.push(w)));
      const uniq = []; const seen = new Set();
      for (const w of shuffle(all, rng)) { if (!seen.has(w[1]) && !seen.has(w[0])) { seen.add(w[1]); seen.add(w[0]); uniq.push(w); } }
      cards = uniq.slice(0, pairs).flatMap(([w, e], i) => [{ pair: i, face: e, kind: 'emoji' }, { pair: i, face: w, kind: 'word' }]);
    } else {
      const used = new Set(); const list = []; let guard = 0;
      while (list.length < pairs && guard++ < 500) {
        const mult = level >= 9 && R(rng)() < 0.5;
        const a = randint(2, mult ? 9 : 12, rng), b = randint(2, 9, rng), ans = mult ? a * b : a + b;
        if (used.has(ans)) continue;
        used.add(ans); list.push([`${a} ${mult ? '×' : '+'} ${b}`, String(ans)]);
      }
      cards = list.flatMap(([ex, an], i) => [{ pair: i, face: ex, kind: 'math' }, { pair: i, face: an, kind: 'num' }]);
    }
    return { pairs, cards: shuffle(cards, rng) };
  }

  function buildRound(gen, level, n, rng, lang) {
    const out = []; const keys = new Set(); let guard = 0;
    while (out.length < n && guard++ < n * 30) {
      const qn = gen(level, rng, lang);
      if (keys.has(qn.key) && guard < n * 25) continue;
      keys.add(qn.key); out.push(qn);
    }
    return out;
  }

  const Content = {
    generators: { math, count: counting, spell: spelling, words, patterns, clock, shapes, quiz: trivia },
    memoryDeck, buildRound, clampLevel, fmtTime, addMinutes, plPlural, COLORS, SIDES, LANGS: Object.keys(LANGS),
    sayTime: (h, m, lang) => P(lang).clock.say(h, m),
    _data: { EN, PL, P },
    _util: { numChoices, textChoices, shuffle, randint },
  };
  root.LK = root.LK || {};
  root.LK.Content = Content;
  if (typeof module !== 'undefined' && module.exports) module.exports = Content;
})(typeof window !== 'undefined' ? window : globalThis);
