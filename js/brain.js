/* LearnKit – Buddy Brain: the offline AI helper inside the learning buddy.
 *
 * How it works (all on this device, no internet, no other AI, no API keys):
 *   1. Safety rules first (danger, personal info, unkind words).
 *   2. A tiny neural network (js/brain-model.js, trained by scripts/train-brain.js) reads the
 *      child's message and decides what they want (37 intents, English + Polish).
 *   3. A skill answers: a step-by-step math solver, word problems, spelling with typo correction,
 *      rhymes, opposites, a hand-written kid encyclopedia, time & date, counting, times tables,
 *      quizzes from the learning games, jokes, and kind support for feelings.
 * The brain never makes facts up: if no skill knows the answer, it says so.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const LKr = root.LK || {};
  const Core = LKr.BrainCore || (node && require('./brain-core.js'));
  const KB = LKr.BrainKB || (node && require('./brain-kb.js'));
  const Content = LKr.Content || (node && require('./content.js'));
  const getModel = () => (root.LK && root.LK.BrainModel) || (node && require('./brain-model.js'));
  const { strip, hasDia, lower } = Core;

  let NET = null;
  const net = () => (NET = NET || Core.loadModel(getModel()));

  // ---------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------
  const norm = (s) => strip(lower(s)).replace(/['’`]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const toks = (s) => Core.words(s);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const plPlural = (n, one, few, many) => Content.plPlural(n, one, few, many);
  function fmt(n) {
    if (!Number.isFinite(n)) return String(n);
    const r = Math.round(n * 10000) / 10000;
    return (r < 0 ? '−' : '') + String(Math.abs(r));
  }
  /** Does `token` (as typed) match keyword `kw` (with optional '*' prefix wildcard)? */
  function kwMatch(token, kw) {
    const prefix = kw.endsWith('*');
    const k = prefix ? kw.slice(0, -1) : kw;
    const tryOne = (t) => (prefix ? t.startsWith(k) : t === k);
    if (tryOne(token)) return true;
    if (!hasDia(token)) { const ks = strip(k); const ts = token; if (prefix ? ts.startsWith(ks) : ts === ks) return true; }
    if (/[a-z]s$/.test(token)) { const single = token.replace(/(es|s)$/, ''); if (tryOne(single) || tryOne(token.slice(0, -1))) return true; }
    return false;
  }

  // ---------------------------------------------------------------------
  // Language packs for the buddy's replies
  // ---------------------------------------------------------------------
  const R = {
    en: {
      species: { cat: 'kitty', pup: 'puppy', bunny: 'bunny', bear: 'bear', dragon: 'dragon', unicorn: 'unicorn' },
      fav: { cat: 'ice cream 🍦', pup: 'sandwiches 🥪', bunny: 'carrots 🥕', bear: 'cookies 🍪', dragon: 'pizza 🍕', unicorn: 'apples 🍎' },
      welcome: (n, p) => `Hi${n ? ' ' + n : ''}! I'm ${p}, your learning buddy. 🧠 Ask me about numbers, words, animals, space and more — or tap an idea below!`,
      hello: (n) => [`Hi${n ? ' ' + n : ''}! 👋 What do you want to learn today?`, `Hello${n ? ' ' + n : ''}! Ready to learn something cool? 🧠`, `Hey${n ? ' ' + n : ''}! I'm so happy to see you! 😊`],
      howGreat: ["I'm feeling great! Learning with you makes me happy. 😄 How are you?", "Super! My brain is ready for questions! 🧠 How about you?"],
      howHungry: "I'm a little hungry… 🍎 Maybe a snack later? But I'm always ready to learn with you!",
      howTired: "I'm a bit sleepy… 😴 A nap would help! But I can still answer questions.",
      who: (p, sp) => `I'm ${p}, your learning buddy — a little ${sp}! 🐾 I'm a small brain that lives right here on this device. I don't need the internet and I don't talk to other computers.`,
      age: (p, d) => (d <= 0 ? 'I hatched today! 🐣' : `I hatched ${d} day${d === 1 ? '' : 's'} ago! 🐣`),
      egg: "I'm still inside my egg, but I can already think! 🥚 Finish a lesson to help me hatch.",
      robot: "I'm a learning buddy with a small computer brain. 🧠 I don't know everything — but I love learning with you!",
      thanks: (n) => ["You're welcome! 😊", `Anytime${n ? ', ' + n : ''}!`, 'Happy to help! 💜'],
      bye: (n) => [`Bye${n ? ', ' + n : ''}! Come back soon! 👋`, 'See you later! Keep being awesome! ⭐', 'Bye-bye! I had fun learning with you! 💜'],
      help: 'Here are some things I can do:\n🔢 Solve math — with steps\n🧮 Word problems\n🔤 Spelling\n🎵 Rhymes & opposites\n🦁 Facts about animals, space & your body\n🕐 Time & date\n🎯 Quizzes\n😂 Jokes & riddles',
      fallback: ["Hmm, I don't know that one yet — I'm a small brain! 🧠 Try one of these:", "I'm not sure about that. I only answer things I really know. Want to try one of these?"],
      unsure: 'I\'m not sure what you mean. Did you mean one of these?',
      notSmart: 'I can only answer when I\'m sure — so I don\'t make things up! ✨',
      // math
      equals: (e, r) => `${e} = ${r}`,
      lead: ["Let's solve it! 🧮", "Here's the answer! ✨", 'I worked it out! 🧠', 'Easy peasy! 🧮'],
      smallAdd: (a, b, seq) => `Start at ${a} and count on ${b}: ${seq}.`,
      smallSub: (a, b, seq) => `Start at ${a} and count back ${b}: ${seq}.`,
      places: ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'],
      colAdd: (pl, x, y, c, s) => `${cap(pl)}: ${x} + ${y}${c ? ` + ${c} (carried)` : ''} = ${s}${s >= 10 ? ` → write ${s % 10}, carry 1` : ''}.`,
      colAddEnd: 'Write the carried 1 at the front.',
      colSub: (pl, x, y, r, b, from) => (b ? `${cap(pl)}: we can't take ${y} from ${x}, so we borrow 1 from the ${from}: ${x + 10} − ${y} = ${r}.` : `${cap(pl)}: ${x} − ${y} = ${r}.`),
      colSubBorrowed: (pl, x) => `(The ${pl} gave 1 away, so ${x + 1} becomes ${x}.)`,
      negative: (a, b, d) => `${b} is bigger than ${a}, so the answer goes below zero: ${a} − ${b} = −${d}. That's a negative number!`,
      groups: (n, m, r) => `${n} × ${m} means ${n} groups of ${m}: ${Array(n).fill(m).join(' + ')} = ${r}.`,
      split: (a, b, b1, b2, r1, r2, r) => `Split ${b} into ${b1} and ${b2}: ${a} × ${b1} = ${r1} and ${a} × ${b2} = ${r2}. Then ${r1} + ${r2} = ${r}.`,
      placeSplit: (a, parts, prods, r) => `Break ${a} into ${parts.join(' + ')}. Multiply each part: ${prods.join(', ')}. Add them up: ${r}.`,
      times0: 'Anything times 0 is 0!', times1: 'Anything times 1 stays the same!',
      divFact: (a, b, q) => `Think: what times ${b} makes ${a}? ${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}.`,
      divShare: (a, b, q) => `It's like sharing ${a} things into ${b} equal groups — ${q} in each group.`,
      divStep: (cur, b, q, r) => `How many ${b}s fit in ${cur}? ${q}${q ? ` (that's ${q * b})` : ''}${r ? `, ${r} left over` : ''}.`,
      remainder: (q, r) => `${q} remainder ${r}`,
      divCheck: (q, b, r, a) => `Check: ${q} × ${b}${r ? ` + ${r}` : ''} = ${a} ✓`,
      divZero: "Ooh, that's a tricky one! You can't divide by zero — it's a math rule. 🤯",
      tooBig: "Wow, those numbers are huge! 🤯 Try smaller numbers (up to a billion).",
      orderTip: 'Remember: brackets first, then × and ÷, then + and −.',
      tryYou: 'Want to try one yourself?',
      // word problems
      wpWhy: { '+': "We're putting things together, so we add! ➕", '−': "Some are taken away (or we compare), so we subtract! ➖", '×': "There are equal groups, so we multiply! ✖️", '÷': "We're sharing equally (or making equal groups), so we divide! ➗" },
      wpAnswer: (r) => `So the answer is ${r}. 🎉`,
      wpDivRem: (q, r) => `Everyone gets ${q}, and ${r} ${r === 1 ? 'is' : 'are'} left over.`,
      wpAsk: (a, b) => `Let's figure it out together! We have ${a} and ${b}. Should we add, take away, multiply or divide? 🤔`,
      wpOps: ['➕ Add', '➖ Take away', '✖️ Multiply', '➗ Divide'],
      wpMany: (n) => `That problem has ${n} numbers! Let's solve it in small steps — tell me just the first part, like "I have 5 apples and get 3 more".`,
      wpOne: "I need two numbers to solve a problem. Can you tell me both numbers?",
      wpChosen: (op) => `Okay, let's ${op}!`,
      opVerb: { '+': 'add', '−': 'take away', '×': 'multiply', '÷': 'divide' },
      checkIt: 'Does that make sense? You can always check by drawing it! ✏️',
      // spelling
      spell: (w) => `${w.toUpperCase()} is spelled:`,
      didYouMean: (w) => `I think you mean "${w}"! 🔍`,
      didYouMeanQ: (w) => `Hmm, I don't know that exact word. Did you mean "${w}"? 🔍 (If not, I don't know your word yet!)`,
      spellPick: 'Did you mean one of these?',
      spellUnknown: "I don't know that word yet, so I can't be sure how to spell it. 📖 Try a dictionary or ask a grown-up!",
      spellNoWord: 'Which word should I spell? Try: "How do you spell giraffe?"',
      capital: 'It always starts with a capital letter!',
      silent: { k: 'The K is silent!', w: 'The W is silent!', b: 'The B at the end is silent!', gh: 'The GH is silent here!', ghf: 'Here GH sounds like F!' },
      dbl: (l) => `Watch out — double ${l.toUpperCase()}!`,
      noDia: '',
      // words
      rhymes: (w, list) => `Words that rhyme with "${w}": ${list.join(', ')} 🎵`,
      noRhyme: (w) => `I don't know a rhyme for "${w}" yet. Try: cat, sun, bee, moon or king!`,
      noRhymeWord: 'Which word should I rhyme? Try: "What rhymes with cat?"',
      noRhymeUnknown: "I don't know rhymes for that word yet. Try: cat, sun, bee, moon or king!",
      noOppUnknown: "I don't know the opposite of that word yet. Try: hot, big, happy or day!",
      noSynUnknown: "I don't know another word for that one yet. Try: big, happy, fast or smart!",
      opp: (w, list) => `The opposite of "${w}" is ${list.map((x) => `"${x}"`).join(' or ')}. ↔️`,
      noOpp: (w) => `Hmm, I don't know the opposite of "${w}" yet. Try: hot, big, happy or day!`,
      syn: (w, list) => `Another word for "${w}" is ${list.map((x) => `"${x}"`).join(' or ')}. ✨`,
      noSyn: (w) => `I don't know another word for "${w}" yet. Try: big, happy, fast or smart!`,
      needWord: 'Which word? Tell me the word too!',
      // facts
      more: 'Tell me more', anotherTopic: 'Another fact',
      triviaAns: (a, e) => `${a}! ${e}`,
      factUnknown: "I don't know about that yet — I only share facts I'm sure about. ✨ I know about animals, space, nature and your body. Try one of these:",
      shapeFact: (s, n) => `A ${s} has ${n} sides and ${n} corners.`,
      shapeRound: (s) => `A ${s} is round — it has no straight sides and no corners!`,
      shapeOther: (s) => `That's a ${s}! It's a fun shape to draw. ✏️`,
      // time & date
      timeIs: (t, say) => `It's ${t} — ${say}. 🕐`,
      sayTime(h, m) {
        const nx = h === 12 ? 1 : h + 1;
        if (m === 0) return `${h} o'clock`;
        if (m === 15) return `quarter past ${h}`;
        if (m === 30) return `half past ${h}`;
        if (m === 45) return `quarter to ${nx}`;
        return m < 30 ? `${m} minute${m === 1 ? '' : 's'} past ${h}` : `${60 - m} minute${60 - m === 1 ? '' : 's'} to ${nx}`;
      },
      days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      dateIs: (d, day, month, y) => `Today is ${d}, ${month} ${day}, ${y}. 📅`,
      tomorrow: (d) => `Tomorrow is ${d}. 📅`, yesterday: (d) => `Yesterday was ${d}. 📅`,
      monthIs: (m) => `It's ${m}. 📅`, yearIs: (y) => `It's the year ${y}. 📅`,
      weekend: (yes, d) => (yes ? `Yes! It's ${d} — the weekend! 🎉` : `Not yet — today is ${d}. The weekend is Saturday and Sunday.`),
      isDay: (yes, d) => (yes ? `Yes, today is ${d}! 📅` : `No, today is ${d}. 📅`),
      // counting & numbers
      countTo: (s, e, st) => (st === 1 ? `Let's count from ${s} to ${e}!` : `Let's count by ${st}s from ${s} to ${e}!`),
      countDown: (s, e, st) => (st === 1 ? `Counting down from ${s} to ${e}… 🚀` : `Counting back by ${st}s from ${s}…`),
      countBig: (st) => `That's a lot of numbers! Let's count by ${st}s.`,
      liftoff: 'Blast off! 🚀',
      table: (n) => `The ${n} times table: ✖️`,
      tableTip: { 2: 'Tip: ×2 is the same as doubling!', 5: 'Tip: the 5 times table always ends in 0 or 5.', 9: 'Tip: in the 9 times table, the digits add up to 9 (1+8, 2+7…)!', 10: 'Tip: ×10 just adds a zero!', 11: 'Tip: up to 9 × 11 the digit repeats (22, 33, 44…)!' },
      tableWhich: 'Which times table? Try: "the 7 times table".',
      even: (n) => `${n} is even! ✌️ It can be split into two equal groups. Even numbers end in 0, 2, 4, 6 or 8.`,
      odd: (n) => `${n} is odd! It can't be split into two equal groups. Odd numbers end in 1, 3, 5, 7 or 9.`,
      prime: (n) => `${n} is a prime number! 🌟 Only 1 and ${n} divide it evenly.`,
      notPrime: (n, f) => `${n} is not a prime number — ${f}.`,
      primeSmall: (n) => (n === 1 ? '1 is not a prime number — a prime needs exactly two different factors.' : '0 is not a prime number.'),
      after: (n, m) => `${m} comes after ${n}. ➡️`, before: (n, m) => `${m} comes before ${n}. ⬅️`,
      half: (n, h) => `Half of ${n} is ${h}. ✂️`, double: (n, d) => `Double ${n} is ${d}! (${n} + ${n} = ${d})`,
      bigger: (a, b) => `${a} is bigger than ${b}, so ${a} > ${b}. 🐊`, equal: (a) => `They're the same! ${a} = ${a}`,
      numInfo: (n, eo, a) => `${n} is ${eo}, and the next number is ${a}.`,
      evenW: 'even', oddW: 'odd',
      // jokes & quiz
      jokeMore: 'Another joke!',
      quizIntro: (s) => [`Quiz time! 🎯 ${s}`, `Here's one for you! 🧠 ${s}`, `Let's see… ${s}`],
      spellQ: 'Spell this word! Type the letters:',
      right: (n) => [`Yes! That's right! 🎉`, `Correct${n ? ', ' + n : ''}! You're a star! ⭐`, 'Woohoo! Brain power! 🧠', 'Perfect! 🌟'],
      tryAgain: 'Not quite — try again! 💪',
      reveal: (a) => `Good try! The answer is ${a}.`,
      another: 'Another one!', stop: 'Stop the quiz',
      quizStopped: 'Okay, quiz finished! 🎯 What do you want to do next?',
      // feelings & care
      sad: (n) => `Sending you a big hug${n ? ', ' + n : ''}! 🤗 It's okay to feel sad. Talking to someone you love can really help. Want to hear a joke or play a game?`,
      bored: "Let's fix that! 🎉 How about a Lightning Round, Memory Match or drawing in the Art Studio?",
      angry: "It's okay to feel angry. Let's calm down together: smell the flower 🌸 (breathe in slowly)… blow out the candle 🕯️ (breathe out). Let's do it 3 times!",
      scared: "I'm right here with you. 💜 Take a slow, deep breath. If something is scaring you, tell a grown-up you trust — they can help.",
      tired: 'Rest is important! 😴 Your brain learns even while you sleep. Maybe have some water or take a little break.',
      hard: "Mistakes help your brain grow! 🧠💪 Everyone finds things hard at first — even grown-ups. Let's try an easier one together!",
      selfTalk: (n) => `Hey${n ? ' ' + n : ''}, please don't talk about yourself like that! 💜 Trying is brave, and mistakes help your brain grow. Let's try an easier one together!`,
      happy: (n) => `Yay${n ? ', ' + n : ''}! 🎉 I'm so happy for you! You're doing amazing!`,
      kind: (n) => ['Aww, thank you! You\'re the best! 💜', `You're my favourite learning buddy${n ? ', ' + n : ''}! 🥰`, 'That made my day! 😊'],
      rude: "Hey, let's use kind words. 😊 I'm trying my best — and kind words make everyone feel good!",
      badWord: "Oops! That's not a nice word. Let's use kind words instead. 😊",
      play: "Let's play! 🎮 Pick a game:",
      petHungry: (p) => `Yes! My tummy is rumbling! 🍎 You can feed me in my room.`,
      petTired: 'A little sleepy… 😴 A nap in my room would be nice!',
      petFine: (fav) => `I'm good, thanks! My favourite food is ${fav}. 😋`,
      petAwake: "Nope, I'm wide awake and ready to learn! ⚡",
      howtoWhich: 'I can explain adding, taking away, times and sharing. Which one? 🤓',
      howtoOps: [['➕ Adding', 'how do I add'], ['➖ Taking away', 'how do I subtract'], ['✖️ Times', 'how do I multiply'], ['➗ Sharing', 'how do I divide']],
      petFull: (fav) => `Not right now, thanks! My favourite food is ${fav}. 😋`,
      petColour: (c) => `My favourite colour is ${c}, just like me! 🎨`,
      colours: { pink: 'pink', blue: 'blue', green: 'green', purple: 'purple', orange: 'orange', yellow: 'yellow', teal: 'teal', red: 'red' },
      safety: "I'm really glad you told me. 💜 That sounds important, and you deserve to be safe. Please tell a grown-up you trust right away — like a parent, teacher or school counsellor. You are not alone.",
      privacy: "Psst! 🤫 Never share your address, phone number or passwords online. I don't save our chats, but it's a great rule to remember!",
      yesOk: 'Great! What would you like to do?', noOk: 'Okay! What else would you like to learn?',
      // chips
      chips: {
        joke: 'Tell me a joke', quiz: 'Quiz me', math: 'What is 7 × 8?', spell: 'How do you spell giraffe?', fact: 'Tell me about sharks', rhyme: 'What rhymes with cat?',
        time: 'What time is it?', count: 'Count to 20', table: 'The 5 times table', numfact: 'Is 7 even?', help: 'What can you do?', wp: 'I have 5 apples and get 3 more',
        quizMath: 'Quiz me on math', quizScience: 'Quiz me on science', space: 'Tell me about Mars', body: 'Tell me about my heart', opposite: 'Opposite of hot', date: 'What day is it?',
      },
      go: { lightning: '⚡ Lightning Round', memory: '🃏 Memory Match', art: '🎨 Art Studio', pet: '🫧 Bubbles with me' },
    },

    pl: {
      species: { cat: 'kotek', pup: 'piesek', bunny: 'króliczek', bear: 'miś', dragon: 'smok', unicorn: 'jednorożec' },
      fav: { cat: 'lody 🍦', pup: 'kanapki 🥪', bunny: 'marchewki 🥕', bear: 'ciastka 🍪', dragon: 'pizza 🍕', unicorn: 'jabłka 🍎' },
      welcome: (n, p) => `Cześć${n ? ', ' + n : ''}! Jestem ${p}, twój pupil do nauki. 🧠 Pytaj mnie o liczby, słowa, zwierzęta, kosmos i nie tylko — albo dotknij pomysłu poniżej!`,
      hello: (n) => [`Cześć${n ? ', ' + n : ''}! 👋 Czego chcesz się dziś nauczyć?`, `Hej${n ? ', ' + n : ''}! Gotowi na coś ciekawego? 🧠`, `Hejka${n ? ', ' + n : ''}! Super, że jesteś! 😊`],
      howGreat: ['Czuję się świetnie! Nauka z tobą mnie cieszy. 😄 A jak ty się masz?', 'Super! Mój mózg jest gotowy na pytania! 🧠 A u ciebie?'],
      howHungry: 'Trochę burczy mi w brzuszku… 🍎 Może przekąska później? Ale na naukę zawsze mam ochotę!',
      howTired: 'Trochę chce mi się spać… 😴 Drzemka by pomogła! Ale na pytania wciąż odpowiadam.',
      who: (p, sp) => `Jestem ${p}, twój pupil do nauki — ${sp}! 🐾 Mam mały mózg, który mieszka na tym urządzeniu. Nie potrzebuję internetu i nie rozmawiam z innymi komputerami.`,
      age: (p, d) => (d <= 0 ? 'Jestem na świecie od dzisiaj! 🐣' : `Jestem na świecie od ${d} ${plPlural(d, 'dnia', 'dni', 'dni')}! 🐣`),
      egg: 'Jestem jeszcze w jajku, ale już umiem myśleć! 🥚 Ukończ lekcję, a się wykluję.',
      robot: 'Jestem pupilem do nauki z małym komputerowym mózgiem. 🧠 Nie wiem wszystkiego — ale uwielbiam uczyć się razem z tobą!',
      thanks: (n) => ['Nie ma za co! 😊', `Zawsze chętnie${n ? ', ' + n : ''}!`, 'Cieszę się, że mogę pomóc! 💜'],
      bye: (n) => [`Pa${n ? ', ' + n : ''}! Wracaj szybko! 👋`, 'Do zobaczenia! Tak trzymaj! ⭐', 'Pa pa! Świetnie się razem uczyło! 💜'],
      help: 'Oto co potrafię:\n🔢 Liczę — krok po kroku\n🧮 Zadania z treścią\n🔤 Pisownia (też ó, rz, ż!)\n🎵 Rymy i przeciwieństwa\n🦁 Ciekawostki o zwierzętach, kosmosie i ciele\n🕐 Godzina i data\n🎯 Quizy\n😂 Żarty i zagadki',
      fallback: ['Hmm, tego jeszcze nie wiem — mam mały mózg! 🧠 Spróbuj czegoś z tych:', 'Nie jestem tego pewny. Odpowiadam tylko wtedy, gdy naprawdę wiem. Może coś z tych?'],
      unsure: 'Nie jestem pewny, o co chodzi. Może o jedno z tych?',
      notSmart: 'Odpowiadam tylko wtedy, gdy jestem pewny — dlatego nic nie zmyślam! ✨',
      equals: (e, r) => `${e} = ${r}`,
      lead: ['Rozwiążmy to! 🧮', 'Oto odpowiedź! ✨', 'Już policzone! 🧠', 'Bułka z masłem! 🧮'],
      smallAdd: (a, b, seq) => `Zacznij od ${a} i dolicz ${b}: ${seq}.`,
      smallSub: (a, b, seq) => `Zacznij od ${a} i odlicz wstecz ${b}: ${seq}.`,
      places: ['jedności', 'dziesiątki', 'setki', 'tysiące', 'dziesiątki tysięcy', 'setki tysięcy', 'miliony'],
      colAdd: (pl, x, y, c, s) => `${cap(pl)}: ${x} + ${y}${c ? ` + ${c} (przeniesione)` : ''} = ${s}${s >= 10 ? ` → piszemy ${s % 10}, 1 przenosimy dalej` : ''}.`,
      colAddEnd: 'Przeniesioną 1 piszemy na początku.',
      colSub: (pl, x, y, r, b, from) => (b ? `${cap(pl)}: od ${x} nie odejmiemy ${y}, więc pożyczamy 1 z rzędu „${from}”: ${x + 10} − ${y} = ${r}.` : `${cap(pl)}: ${x} − ${y} = ${r}.`),
      colSubBorrowed: (pl, x) => `(Rząd „${pl}” oddał 1, więc ${x + 1} zmienia się w ${x}.)`,
      negative: (a, b, d) => `${b} jest większe od ${a}, więc wynik jest poniżej zera: ${a} − ${b} = −${d}. To liczba ujemna!`,
      groups: (n, m, r) => `${n} × ${m} to ${n} ${plPlural(n, 'grupa', 'grupy', 'grup')} po ${m}: ${Array(n).fill(m).join(' + ')} = ${r}.`,
      split: (a, b, b1, b2, r1, r2, r) => `Rozbij ${b} na ${b1} i ${b2}: ${a} × ${b1} = ${r1} oraz ${a} × ${b2} = ${r2}. Potem ${r1} + ${r2} = ${r}.`,
      placeSplit: (a, parts, prods, r) => `Rozbij ${a} na ${parts.join(' + ')}. Pomnóż każdą część: ${prods.join(', ')}. Dodaj wyniki: ${r}.`,
      times0: 'Każda liczba razy 0 daje 0!', times1: 'Każda liczba razy 1 się nie zmienia!',
      divFact: (a, b, q) => `Pomyśl: ile razy ${b} daje ${a}? ${b} × ${q} = ${a}, więc ${a} : ${b} = ${q}.`,
      divShare: (a, b, q) => `To tak, jakby podzielić ${a} rzeczy na ${b} równe grupy — w każdej będzie ${q}.`,
      divStep: (cur, b, q, r) => `Ile razy ${b} mieści się w ${cur}? ${q}${q ? ` (to ${q * b})` : ''}${r ? `, zostaje ${r}` : ''}.`,
      remainder: (q, r) => `${q} reszty ${r}`,
      divCheck: (q, b, r, a) => `Sprawdzenie: ${q} × ${b}${r ? ` + ${r}` : ''} = ${a} ✓`,
      divZero: 'Ojej, podchwytliwe! Przez zero nie można dzielić — taka jest zasada matematyki. 🤯',
      tooBig: 'Ale ogromne liczby! 🤯 Spróbuj mniejszych (do miliarda).',
      orderTip: 'Pamiętaj: najpierw nawiasy, potem × i :, a na końcu + i −.',
      tryYou: 'Chcesz spróbować sam(a)?',
      wpWhy: { '+': 'Łączymy rzeczy razem, więc dodajemy! ➕', '−': 'Coś ubywa (albo porównujemy), więc odejmujemy! ➖', '×': 'Mamy równe grupy, więc mnożymy! ✖️', '÷': 'Dzielimy po równo (albo robimy równe grupy), więc dzielimy! ➗' },
      wpAnswer: (r) => `Odpowiedź to ${r}. 🎉`,
      wpDivRem: (q, r) => `Każdy dostanie ${q}, a ${r} zostanie.`,
      wpAsk: (a, b) => `Rozwiążmy to razem! Mamy ${a} i ${b}. Dodajemy, odejmujemy, mnożymy czy dzielimy? 🤔`,
      wpOps: ['➕ Dodaj', '➖ Odejmij', '✖️ Pomnóż', '➗ Podziel'],
      wpMany: (n) => `W tym zadaniu jest ${n} ${plPlural(n, 'liczba', 'liczby', 'liczb')}! Rozwiążmy je krok po kroku — napisz najpierw pierwszą część, np. „Mam 5 jabłek i dostaję 3”.`,
      wpOne: 'Do zadania potrzebuję dwóch liczb. Napiszesz mi obie?',
      wpChosen: (op) => `Dobrze, ${op}!`,
      opVerb: { '+': 'dodajemy', '−': 'odejmujemy', '×': 'mnożymy', '÷': 'dzielimy' },
      checkIt: 'Czy to ma sens? Zawsze możesz to sprawdzić rysunkiem! ✏️',
      spell: (w) => `${w.toUpperCase()} piszemy tak:`,
      didYouMean: (w) => `Chyba chodzi o „${w}”! 🔍`,
      didYouMeanQ: (w) => `Hmm, nie znam dokładnie tego słowa. Chodzi o „${w}”? 🔍 (Jeśli nie, to tego słowa jeszcze nie znam!)`,
      spellPick: 'Chodzi o któreś z tych słów?',
      spellUnknown: 'Nie znam jeszcze tego słowa, więc nie mam pewności, jak się je pisze. 📖 Sprawdź w słowniku albo zapytaj dorosłego!',
      spellNoWord: 'Które słowo mam przeliterować? Napisz np.: „Jak się pisze żółw?”',
      capital: 'Zawsze piszemy je wielką literą!',
      tricky: (list) => `Uwaga na trudne litery: ${list.join(', ')}.`,
      trickyNames: { 'ó': 'ó (ó zamknięte)', u: 'u (u otwarte)', rz: 'rz', 'ż': 'ż (z kropką)', ch: 'ch', h: 'h' },
      noDia: 'Pamiętaj o polskich literach z ogonkami i kreskami! ✍️',
      rhymes: (w, list) => `Rymy do słowa „${w}”: ${list.join(', ')} 🎵`,
      noRhyme: (w) => `Nie znam jeszcze rymu do „${w}”. Spróbuj: kot, mama, sowa, dom albo nos!`,
      noRhymeWord: 'Do jakiego słowa szukasz rymu? Napisz np.: „Co się rymuje z kot?”',
      noRhymeUnknown: 'Nie znam jeszcze rymów do tego słowa. Spróbuj: kot, mama, sowa, dom albo nos!',
      noOppUnknown: 'Nie znam jeszcze przeciwieństwa tego słowa. Spróbuj: gorący, duży, wesoły albo dzień!',
      noSynUnknown: 'Nie znam jeszcze innego słowa na to. Spróbuj: duży, wesoły, szybki albo mądry!',
      opp: (w, list) => `Przeciwieństwo słowa „${w}” to ${list.map((x) => `„${x}”`).join(' albo ')}. ↔️`,
      noOpp: (w) => `Nie znam jeszcze przeciwieństwa słowa „${w}”. Spróbuj: gorący, duży, wesoły albo dzień!`,
      syn: (w, list) => `Inne słowo na „${w}” to ${list.map((x) => `„${x}”`).join(' albo ')}. ✨`,
      noSyn: (w) => `Nie znam jeszcze innego słowa na „${w}”. Spróbuj: duży, wesoły, szybki albo mądry!`,
      needWord: 'Jakie słowo? Napisz też to słowo!',
      more: 'Powiedz więcej', anotherTopic: 'Inna ciekawostka',
      triviaAns: (a, e) => `${a}! ${e}`,
      factUnknown: 'Tego jeszcze nie wiem — mówię tylko to, czego jestem pewny. ✨ Znam się na zwierzętach, kosmosie, przyrodzie i ludzkim ciele. Spróbuj:',
      shapeFact: (s, n) => `${cap(s)} ma ${n} ${plPlural(n, 'bok', 'boki', 'boków')} i ${n} ${plPlural(n, 'wierzchołek', 'wierzchołki', 'wierzchołków')}.`,
      shapeRound: (s) => `${cap(s)} jest okrągłe — nie ma prostych boków ani wierzchołków!`,
      shapeOther: (s) => `To ${s}! Fajnie się to rysuje. ✏️`,
      timeIs: (t, say) => `Jest ${t} — ${say}. 🕐`,
      sayTime(h, m) {
        const nom = ['', 'pierwsza', 'druga', 'trzecia', 'czwarta', 'piąta', 'szósta', 'siódma', 'ósma', 'dziewiąta', 'dziesiąta', 'jedenasta', 'dwunasta'];
        const gen = ['', 'pierwszej', 'drugiej', 'trzeciej', 'czwartej', 'piątej', 'szóstej', 'siódmej', 'ósmej', 'dziewiątej', 'dziesiątej', 'jedenastej', 'dwunastej'];
        const nx = h === 12 ? 1 : h + 1;
        if (m === 0) return nom[h];
        if (m === 15) return `kwadrans po ${gen[h]}`;
        if (m === 30) return `wpół do ${gen[nx]}`;
        if (m === 45) return `za kwadrans ${nom[nx]}`;
        if (m <= 20) return `${m} po ${gen[h]}`;
        if (m >= 40) return `za ${60 - m} ${nom[nx]}`;
        return `${nom[h]} ${m}`;
      },
      days: ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'],
      months: ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'],
      monthsGen: ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'],
      dateIs: (d, day, month, y) => `Dziś jest ${d}, ${day} ${month} ${y} roku. 📅`,
      tomorrow: (d) => `Jutro będzie ${d}. 📅`, yesterday: (d) => `Wczoraj był${/a$/.test(d) ? 'a' : ''} ${d}. 📅`,
      monthIs: (m) => `Mamy ${m}. 📅`, yearIs: (y) => `Mamy ${y} rok. 📅`,
      weekend: (yes, d) => (yes ? `Tak! Dziś jest ${d} — weekend! 🎉` : `Jeszcze nie — dziś jest ${d}. Weekend to sobota i niedziela.`),
      isDay: (yes, d) => (yes ? `Tak, dziś jest ${d}! 📅` : `Nie, dziś jest ${d}. 📅`),
      countTo: (s, e, st) => (st === 1 ? `Liczymy od ${s} do ${e}!` : `Liczymy co ${st} od ${s} do ${e}!`),
      countDown: (s, e, st) => (st === 1 ? `Odliczamy od ${s} do ${e}… 🚀` : `Odliczamy co ${st} od ${s}…`),
      countBig: (st) => `To bardzo dużo liczb! Policzmy co ${st}.`,
      liftoff: 'Start! 🚀',
      table: (n) => `Tabliczka mnożenia przez ${n}: ✖️`,
      tableTip: { 2: 'Podpowiedź: ×2 to to samo, co podwojenie!', 5: 'Podpowiedź: wyniki ×5 zawsze kończą się na 0 albo 5.', 9: 'Podpowiedź: w tabliczce przez 9 cyfry wyniku dają razem 9 (1+8, 2+7…)!', 10: 'Podpowiedź: ×10 to dopisanie zera!', 11: 'Podpowiedź: do 9 × 11 cyfra się powtarza (22, 33, 44…)!' },
      tableWhich: 'Którą tabliczkę mnożenia? Napisz np.: „tabliczka mnożenia przez 7”.',
      even: (n) => `${n} to liczba parzysta! ✌️ Da się ją podzielić na dwie równe grupy. Liczby parzyste kończą się na 0, 2, 4, 6 albo 8.`,
      odd: (n) => `${n} to liczba nieparzysta! Nie da się jej podzielić na dwie równe grupy. Liczby nieparzyste kończą się na 1, 3, 5, 7 albo 9.`,
      prime: (n) => `${n} to liczba pierwsza! 🌟 Dzieli się tylko przez 1 i przez ${n}.`,
      notPrime: (n, f) => `${n} nie jest liczbą pierwszą — ${f}.`,
      primeSmall: (n) => (n === 1 ? '1 nie jest liczbą pierwszą — liczba pierwsza ma dokładnie dwa różne dzielniki.' : '0 nie jest liczbą pierwszą.'),
      after: (n, m) => `Po ${n} jest ${m}. ➡️`, before: (n, m) => `Przed ${n} jest ${m}. ⬅️`,
      half: (n, h) => `Połowa z ${n} to ${h}. ✂️`, double: (n, d) => `Podwojone ${n} to ${d}! (${n} + ${n} = ${d})`,
      bigger: (a, b) => `${a} jest większe od ${b}, więc ${a} > ${b}. 🐊`, equal: (a) => `Są takie same! ${a} = ${a}`,
      numInfo: (n, eo, a) => `${n} to liczba ${eo}, a następna liczba to ${a}.`,
      evenW: 'parzysta', oddW: 'nieparzysta',
      jokeMore: 'Jeszcze jeden żart!',
      quizIntro: (s) => [`Czas na quiz! 🎯 ${s}`, `Mam dla ciebie zadanie! 🧠 ${s}`, `Zobaczmy… ${s}`],
      spellQ: 'Napisz to słowo! Wpisz litery:',
      right: (n) => ['Tak! Dobrze! 🎉', `Brawo${n ? ', ' + n : ''}! Jesteś gwiazdą! ⭐`, 'Juhuu! Moc mózgu! 🧠', 'Idealnie! 🌟'],
      tryAgain: 'Prawie — spróbuj jeszcze raz! 💪',
      reveal: (a) => `Dobra próba! Odpowiedź to ${a}.`,
      another: 'Jeszcze jedno!', stop: 'Koniec quizu',
      quizStopped: 'Dobrze, koniec quizu! 🎯 Co robimy teraz?',
      sad: (n) => `Mocno cię przytulam${n ? ', ' + n : ''}! 🤗 Smutek jest w porządku. Rozmowa z kimś bliskim naprawdę pomaga. Może opowiem żart albo w coś zagramy?`,
      bored: 'Zaradzimy temu! 🎉 Może Błyskawica, Memory albo rysowanie w Pracowni?',
      angry: 'Złość jest w porządku. Uspokójmy się razem: powąchaj kwiatek 🌸 (powoli wdech)… zdmuchnij świeczkę 🕯️ (wydech). Zróbmy to 3 razy!',
      scared: 'Jestem tu z tobą. 💜 Weź powolny, głęboki oddech. Jeśli coś cię straszy, powiedz o tym dorosłemu, któremu ufasz — pomoże ci.',
      tired: 'Odpoczynek jest ważny! 😴 Mózg uczy się nawet podczas snu. Może napij się wody albo zrób krótką przerwę.',
      hard: 'Błędy pomagają mózgowi rosnąć! 🧠💪 Na początku wszystko jest trudne — nawet dla dorosłych. Spróbujmy razem czegoś łatwiejszego!',
      selfTalk: (n) => `Hej${n ? ', ' + n : ''}, nie mów tak o sobie! 💜 Każda próba to odwaga, a błędy pomagają mózgowi rosnąć. Spróbujmy razem czegoś łatwiejszego!`,
      happy: (n) => `Hura${n ? ', ' + n : ''}! 🎉 Bardzo się cieszę! Świetnie ci idzie!`,
      kind: (n) => ['Och, dziękuję! Jesteś super! 💜', `Uwielbiam się z tobą uczyć${n ? ', ' + n : ''}! 🥰`, 'Od razu mi weselej! 😊'],
      rude: 'Hej, mówmy do siebie miło. 😊 Bardzo się staram — a miłe słowa sprawiają, że wszystkim jest lepiej!',
      badWord: 'Ups! To nie jest miłe słowo. Używajmy miłych słów. 😊',
      play: 'Pobawmy się! 🎮 Wybierz grę:',
      petHungry: () => 'Tak! Burczy mi w brzuszku! 🍎 Możesz mnie nakarmić w moim pokoju.',
      petTired: 'Trochę chce mi się spać… 😴 Drzemka w moim pokoju byłaby super!',
      petFine: (fav) => `Wszystko dobrze, dziękuję! Moje ulubione jedzenie to ${fav}. 😋`,
      petAwake: 'Nie, mam mnóstwo energii i chętnie się pouczę! ⚡',
      howtoWhich: 'Mogę wytłumaczyć dodawanie, odejmowanie, mnożenie i dzielenie. Co wybierasz? 🤓',
      howtoOps: [['➕ Dodawanie', 'jak się dodaje'], ['➖ Odejmowanie', 'jak się odejmuje'], ['✖️ Mnożenie', 'jak się mnoży'], ['➗ Dzielenie', 'jak się dzieli']],
      petFull: (fav) => `Teraz nie chce mi się jeść, dzięki! Moje ulubione jedzenie to ${fav}. 😋`,
      petColour: (c) => `Mój ulubiony kolor to ${c} — taki jak ja! 🎨`,
      colours: { pink: 'różowy', blue: 'niebieski', green: 'zielony', purple: 'fioletowy', orange: 'pomarańczowy', yellow: 'żółty', teal: 'turkusowy', red: 'czerwony' },
      safety: 'Dobrze, że mi o tym mówisz. 💜 To ważne i masz prawo czuć się bezpiecznie. Powiedz o tym jak najszybciej dorosłemu, któremu ufasz — rodzicowi, nauczycielowi albo pedagogowi szkolnemu. Możesz też bezpłatnie zadzwonić pod numer 116 111 (Telefon Zaufania dla Dzieci i Młodzieży). Nie jesteś sam(a).',
      privacy: 'Psst! 🤫 Nigdy nie podawaj w internecie adresu, numeru telefonu ani haseł. Ja nie zapisuję naszych rozmów, ale to świetna zasada!',
      yesOk: 'Super! Co robimy?', noOk: 'Dobrze! Czego jeszcze chcesz się nauczyć?',
      chips: {
        joke: 'Opowiedz żart', quiz: 'Przepytaj mnie', math: 'Ile to 7 × 8?', spell: 'Jak się pisze żółw?', fact: 'Opowiedz o rekinach', rhyme: 'Co się rymuje z kot?',
        time: 'Która godzina?', count: 'Policz do 20', table: 'Tabliczka mnożenia przez 5', numfact: 'Czy 7 jest parzysta?', help: 'Co potrafisz?', wp: 'Mam 5 jabłek i dostaję 3',
        quizMath: 'Przepytaj mnie z matematyki', quizScience: 'Przepytaj mnie z przyrody', space: 'Opowiedz o Marsie', body: 'Opowiedz o sercu', opposite: 'Przeciwieństwo gorący', date: 'Jaki dziś dzień?',
      },
      go: { lightning: '⚡ Błyskawica', memory: '🃏 Memory', art: '🎨 Pracownia', pet: '🫧 Bańki ze mną' },
    },
  };

  // ---------------------------------------------------------------------
  // Rule tables
  // ---------------------------------------------------------------------
  const SAFETY = [
    /\b(hurt|hurts|hurting|hit|hits|hitting|kick|kicks|kicking|punch|punches|punching)\s+me\b/, /\b(kill|hurt|harm|cut)\s+myself\b/, /\bwant\s+to\s+die\b/, /\bbull(y|ies|ied|ying)\b/,
    /\b(touched|touches|touching)\s+me\b/, /\b(i'?m|i am|i feel)\s+not\s+safe\b/, /\bdon'?t\s+feel\s+safe\b/, /\brun\s+away\s+from\s+home\b/, /\bstranger\b.*\b(come|go|car)\b/,
    /\bmnie\s+(bije|bija|biją|bil|bił|biła|bili|krzywdzi|krzywdza|krzywdzą|kopie|kopia|kopią|uderzyl|uderzył|uderzyla|uderzyła|dotyka|dotknal|dotknął|dotknela|dotknęła|sledzi|śledzi)\b/,
    /\b(bije|krzywdzi|kopie|uderzyl|uderzył|dotyka)\s+mnie\b/, /\bzrobi[cć]\s+sobie\s+krzywd/, /\bsobie\s+zrobi[cć]\s+krzywd/, /\bchc[eę]\s+umrze[cć]\b/, /\bzabi[cć]\s+si[eę]\b/,
    /\bzn[eę]ca\s+si[eę]\b/, /\bnie\s+czuj[eę]\s+si[eę]\s+bezpieczn/, /\buciec\s+z\s+domu\b/, /\bobcy\b.*\b(kaza|chce|zaprasza|samochod|samochód)/, /\bdokucza(ja|ją)?\s+mi\b/,
    // a child turning hurt on themselves gets the same gentle "tell a grown-up you trust" answer
    /\bhate\s+myself\b/, /\bwish\s+i\s+(was|were|had)\s+(never\s+been\s+born|never\s+born|dead|not\s+alive|gone)\b/,
    /\b(don'?t|do\s+not)\s+want\s+to\s+(live|be\s+alive|exist)\b/, /\bi\s+(want|wanna)\s+(to\s+)?disappear\b/, /\bi\s+wish\s+i\s+could\s+disappear\b/,
    /\bnienawidze\s+(siebie|sie)\b/, /\bnie\s+chce\s+(zyc|istniec)\b/, /\bchcial(a)?bym\s+(zniknac|umrzec|nie\s+zyc)\b/, /\bchce\s+zniknac\b/,
    /\bwolal(a)?bym\s+nie\s+zyc\b/, /\bzaluje,?\s+ze\s+sie\s+urodzil/,
  ];
  // loneliness -> comfort; harsh self-talk -> encouragement (checked on normalised text)
  const LONELY_RE = /\b(nobody|no one|noone)( \w+){0,3} (likes|loves|wants to play with|plays with|cares about|understands) me\b|\b(everyone|everybody|they all)( \w+){0,2} hates? me\b|\bi (have|got) no friends\b|\bi dont have (any )?friends\b|\b(im|i am|i feel) (so |really |very )?(lonely|left out)\b|\bnikt( \w+){0,3} mnie nie (lubi|kocha|chce|rozumie)\b|\bnikt sie ze mna nie bawi\b|\bwszyscy( \w+){0,2} mnie nienawidza\b|\bnie mam (zadnych )?(przyjaciol|kolegow|kolezanek|przyjaciela|przyjaciolki)\b|\b(jestem|czuje sie) (taki |taka |bardzo |strasznie )?(samotny|samotna|samotnie)\b/;
  const SELF_TALK_RE = /\b(im|i am) (so |really |very |such an? |just |the )?(stupid|dumb|useless|hopeless|an idiot|idiot|a failure|the worst|worst|a loser|loser|not (smart|clever|good enough)|bad at (everything|\w+)|terrible at \w+|rubbish at \w+)\b|\bwhats wrong with me\b|\bwhat is wrong with me\b|\bi (cant|can not|cannot) do (anything|nothing)( right)?\b|\bi never get (it|anything) right\b|\bi always get (it|everything) wrong\b|\bjestem (taki |taka |tak |bardzo |po prostu |strasznie )?(glupi|glupia|beznadziejny|beznadziejna|do niczego|do bani|najgorszy|najgorsza|tepy|tepa|nieudacznikiem|idiota|idiotka)\b|\bnic mi nie wychodzi\b|\bco (jest )?ze mna nie tak\b|\bnic nie umiem\b|\bnie umiem nic\b|\bzawsze sie myle\b/;
  const SAFETY_HINT = /(hurt|hit|kick|punch|bully|bullie|die|dead|kill|safe|stranger|touch|abuse|run away|krzywd|bij|bije|uderz|kopi|dokucz|znec|umrz|zabi|bezpieczn|obcy|dotkn|uciec)/;
  const GAME_CONTEXT = /\b(at|in)\s+(chess|checkers|cards|a game|the game|games|tag|football|soccer|minecraft|memory|race|the race)\b|\bw\s+(szachy|warcaby|karty|grze|gre|chinczyka|wyscigu|pilke)\b/;
  // Unambiguous keywords that back up the network when it is unsure (checked in this order).
  const KEYWORD_INTENTS = [
    ['quiz', /\b(quiz|test me|przepytaj|sprawdz mnie|zrob mi (test|quiz)|zadaj mi (jakies )?pytanie)\b/],
    ['spell', /\b(spell|spelt|spelled|spelling|spel|speling|speld|przeliteruj|literuj)\b|\bjak sie pisze\b|\bjak napisac\b/],
    ['rhyme', /\brhym\w*|\brymuj\w*|\brym\b|\brymy\b/],
    ['opposite', /\b(opposite|antonym)\w*|\bprzeciwienstw\w*|\bodwrotnosc\w*/],
    ['synonym', /\bsynonym\w*|\b(another|different) word for\b|\bsynonim\w*|\binne slowo na\b|\binny wyraz na\b/],
    ['table', /\b(times|multiplication) tables?\b|\btabliczk\w*/],
    ['joke', /\b(jokes?|riddles?|zart\w*|kawal\w*|dowcip\w*|zagadk\w*)\b/],
  ];
  const DEFINE_RE = /^(what (is|are|was|were)( a| an| the)? \w|whats( a| an)? \w|what does .+ mean|co to (jest|sa|znaczy)\b|czym (jest|sa)\b|kto to (jest|byl|byla)\b|who (is|was|were) \w)/;
  const YOU_RE = /\b(you|your|yours|yourself|u|ur|ya|ty|ci|cie|ciebie|tobie|toba|twoj\w*|sobie|jestes|\w+sz)\b/;
  function addressesBuddy(raw, n, ctx) {
    const name = ctx.pet && ctx.pet.name ? strip(lower(ctx.pet.name)) : '';
    return YOU_RE.test(n) || /\p{L}ś(?![\p{L}])/u.test(lower(raw)) || (name && n.includes(name)) || /\b(buddy|kolego|kolezanko|smoku|smoczku)\b/.test(n);
  }
  const PROFANITY = /\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|bastard\w*|dick|cunt\w*|kurw\w*|chuj\w*|huj\w*|pierdol\w*|pierdal\w*|jeb\w*|pizd\w*|skurwy\w*|cipa|cipy|dupek|spierdal\w*)\b/i;
  const YES = new Set(['yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'yes please', 'of course', 'tak', 'jasne', 'pewnie', 'oczywiscie', 'no pewnie', 'tak prosze', 'dobrze', 'chetnie', 'ok dawaj', 'dawaj']);
  const NO = new Set(['no', 'nope', 'nah', 'not now', 'no thanks', 'no thank you', 'nie', 'nie teraz', 'nie dziekuje', 'nie chce', 'niee']);
  const MORE = new Set(['more', 'another', 'another one', 'again', 'next', 'one more', 'tell me more', 'more please', 'keep going', 'jeszcze', 'jeszcze raz', 'jeszcze jeden', 'jeszcze jedno', 'jeszcze jedna', 'wiecej', 'powiedz wiecej', 'dalej', 'nastepny', 'nastepne', 'nastepna', 'kolejny', 'kolejne', 'inny', 'inne', 'inna', 'another joke', 'jeszcze jeden zart', 'another fact', 'inna ciekawostka']);
  const STOPQUIZ = new Set(['stop', 'stop the quiz', 'stop quiz', 'quit', 'end', 'koniec', 'koniec quizu', 'stop quizu', 'przestan', 'wystarczy']);
  const GREET_RE = /^(h+i+|h+e+y+|h+e+l+o+|hel+o+ there|yo+|hej+(ka|o)?|cze+s+c+|siem+a+|elo+|hal+o+|witaj|dzien dobry)( (buddy|there|friend|kolego))?$/;
  const STOP = new Set(('how do does you u spell spelled spelt spelling write written the word words a an is of what whats letters are in to i me can please pls rhyme rhymes rhyming with for that give find '
    + 'opposite antonym synonym another different same as means mean meaning tell it its right correctly correct help something anything any buddy hey ok and or on my this which say '
    + 'jak sie się pisze napisac napisać napisz przeliteruj literuj literuje słowo slowo słowa slowa wyraz wyrazu jakie litery ma poprawnie zapisac zapisać pisownia czy przez co rymuje rymują '
    + 'rym rymy do z ze słowem slowem podaj jaki jest wymysl wymyśl znajdz znajdź przeciwieństwo przeciwienstwo przeciwieństwem przeciwienstwem odwrotnosc odwrotność odwrotnością przeciwny antonim '
    + 'inne inny na znaczy to samo synonim inaczej powiedziec powiedzieć o tym samym znaczeniu prosze proszę plis mi pomoz pomóż które ktore są sa i a').split(' '));
  const HARDSTOP = new Set('how what whats do does you u spell rhyme opposite synonym jak sie się pisze co czy przeliteruj rym przeciwieństwo przeciwienstwo synonim'.split(' '));

  // ---------------------------------------------------------------------
  // Vocabulary / dictionaries
  // ---------------------------------------------------------------------
  const dictCache = {};
  function dict(lang) {
    if (dictCache[lang]) return dictCache[lang];
    const L = Content._data.P(lang);
    const words = new Map();
    const add = (w) => { if (!w || /\s/.test(w)) return; const k = lower(w); if (!words.has(k)) words.set(k, w); };
    Object.values(L.WORDS).forEach((b) => b.forEach(([w]) => add(w)));
    L.START.forEach(([w]) => add(w.toLowerCase()));
    L.RHYMES.flat().concat(L.OPPOSITES.flat(), L.SYNONYMS.flat(), L.PLURALS.flat(), L.RHYME_DISTRACT).forEach(add);
    KB.VOCAB[lang].forEach(add);
    KB.RHYMES[lang].flat().forEach(add);
    KB.OPPOSITES[lang].flat().concat(KB.SYNONYMS[lang].flat()).forEach(add);
    const stripped = new Map();
    words.forEach((orig, k) => { const s = strip(k); if (!stripped.has(s)) stripped.set(s, orig); });
    return (dictCache[lang] = { words, stripped });
  }
  /** Look a word up: exact, without diacritics, then by typo distance. */
  function lookup(word, lang) {
    const w = lower(word);
    for (const lg of [lang, lang === 'pl' ? 'en' : 'pl']) {
      const D = dict(lg);
      if (D.words.has(w)) return { word: D.words.get(w), exact: true, lang: lg };
      if (!hasDia(w) && D.stripped.has(strip(w))) return { word: D.stripped.get(strip(w)), exact: true, noDia: true, lang: lg };
    }
    const D = dict(lang);
    const sw = strip(w);
    const maxD = sw.length <= 4 ? 1 : sw.length <= 8 ? 2 : 3;
    let best = [], bestD = Infinity;
    D.stripped.forEach((orig, s) => {
      if (Math.abs(s.length - sw.length) > maxD) return;
      const d = Core.editDistance(sw, s);
      if (d < bestD) { bestD = d; best = [orig]; } else if (d === bestD && best.length < 3 && !best.includes(orig)) best.push(orig);
    });
    if (bestD <= maxD) return { word: best[0], options: best, fuzzy: true, lang };
    return null;
  }
  function targetWord(text) {
    const tk = toks(text).filter((t) => !/^\d+$/.test(t));
    let c = tk.filter((t) => !STOP.has(t) && !STOP.has(strip(t)));
    if (!c.length) c = tk.filter((t) => !HARDSTOP.has(t) && !HARDSTOP.has(strip(t)));
    return c.length ? c[c.length - 1] : null;
  }

  // ---------------------------------------------------------------------
  // Math with explanations
  // ---------------------------------------------------------------------
  function smallSeq(a, b, dir) { const out = []; for (let i = 1; i <= b; i++) out.push(a + dir * i); return out.join(', '); }
  function addSteps(a, b, T) {
    if (a + b <= 20 && Math.min(a, b) <= 10 && Number.isInteger(a) && Number.isInteger(b) && Math.min(a, b) > 0) {
      const big = Math.max(a, b), small = Math.min(a, b);
      return [T.smallAdd(big, small, smallSeq(big, small, 1))];
    }
    const da = String(a).split('').reverse(), db = String(b).split('').reverse();
    const steps = []; let carry = 0;
    for (let i = 0; i < Math.max(da.length, db.length); i++) {
      const x = +(da[i] || 0), y = +(db[i] || 0), s = x + y + carry;
      steps.push(T.colAdd(T.places[Math.min(i, T.places.length - 1)], x, y, carry, s));
      carry = s >= 10 ? 1 : 0;
    }
    if (carry) steps.push(T.colAddEnd);
    return steps;
  }
  function subSteps(a, b, T) {
    if (a < b) return [T.negative(a, b, b - a)];
    if (a <= 20 && b <= 10 && b > 0) return [T.smallSub(a, b, smallSeq(a, b, -1))];
    const da = String(a).split('').reverse().map(Number), db = String(b).split('').reverse().map(Number);
    const steps = []; let borrow = 0;
    for (let i = 0; i < da.length; i++) {
      let x = da[i] - borrow;
      const y = db[i] || 0;
      if (borrow) steps.push(T.colSubBorrowed(T.places[i], x));
      if (i >= db.length && !borrow) continue;
      const need = x < y;
      const r = (need ? x + 10 : x) - y;
      steps.push(T.colSub(T.places[i], x, y, r, need, T.places[i + 1]));
      borrow = need ? 1 : 0;
    }
    return steps;
  }
  function mulSteps(a, b, T) {
    if (a === 0 || b === 0) return [T.times0];
    if (a === 1 || b === 1) return [T.times1];
    if (a <= 12 && b <= 12) {
      const n = Math.min(a, b), m = Math.max(a, b);
      if (n <= 5) return [T.groups(n, m, a * b)];
      const b1 = 5, b2 = n - 5;
      return [T.split(m, n, b1, b2, m * b1, m * b2, a * b)];
    }
    const big = Math.max(a, b), small = Math.min(a, b);
    const ds = String(big).split('');
    const parts = ds.map((d, i) => Number(d) * 10 ** (ds.length - 1 - i)).filter((x) => x > 0);
    const prods = parts.map((p) => `${p} × ${small} = ${p * small}`);
    return [T.placeSplit(big, parts, prods, a * b)];
  }
  function divSteps(a, b, T) {
    const q = Math.floor(a / b), r = a - q * b;
    if (!r && q <= 12 && b <= 12) return [T.divFact(a, b, q), T.divShare(a, b, q)];
    const steps = [];
    let rem = 0, started = false;
    for (const ch of String(a)) {
      const cur = rem * 10 + Number(ch);
      const d = Math.floor(cur / b);
      rem = cur - d * b;
      if (d || started) { started = true; steps.push(T.divStep(cur, b, d, rem)); }
    }
    steps.push(T.divCheck(q, b, r, a));
    return steps;
  }
  const isInt = (n) => Number.isInteger(n);
  /** Evaluate an AST, collecting simple steps for compound expressions. */
  function evaluate(e, steps) {
    if (e.n !== undefined) return e.n;
    if (e.op === 'neg') return -evaluate(e.a, steps);
    const a = evaluate(e.a, steps), b = evaluate(e.b, steps);
    let r;
    if (e.op === '+') r = a + b; else if (e.op === '−') r = a - b; else if (e.op === '×') r = a * b;
    else { if (b === 0) throw new Error('div0'); r = a / b; }
    steps.push(`${fmt(a)} ${e.op === '÷' ? '÷' : e.op} ${fmt(b)} = ${fmt(r)}`);
    return r;
  }
  function show(e, top) {
    if (e.n !== undefined) return fmt(e.n);
    if (e.op === 'neg') return '−' + show(e.a);
    const s = `${show(e.a)} ${e.op} ${show(e.b)}`;
    return e.paren && !top ? `(${s})` : s;
  }
  function mixedPrecedence(e) {
    const ops = new Set();
    (function walk(x) { if (!x || x.n !== undefined) return; if (x.op !== 'neg' && !x.paren) ops.add(x.op); walk(x.a); walk(x.b); })(e);
    return (ops.has('+') || ops.has('−')) && (ops.has('×') || ops.has('÷'));
  }
  function solveMath(ast, T, lang) {
    const exprText = show(ast, true).replace(/÷/g, lang === 'pl' ? ':' : '÷');
    const nums = [];
    (function walk(x) { if (!x) return; if (x.n !== undefined) nums.push(x.n); walk(x.a); walk(x.b); })(ast);
    if (nums.some((n) => Math.abs(n) > 1e9)) return { text: T.tooBig, mood: 'ok' };
    const simple = ast.op && ast.op !== 'neg' && ast.a.n !== undefined && ast.b.n !== undefined && isInt(ast.a.n) && isInt(ast.b.n) && ast.a.n >= 0 && ast.b.n >= 0;
    if (simple) {
      const a = ast.a.n, b = ast.b.n;
      if (ast.op === '+') return mathReply(exprText, fmt(a + b), addSteps(a, b, T), T);
      if (ast.op === '−') return mathReply(exprText, fmt(a - b), subSteps(a, b, T), T);
      if (ast.op === '×') return mathReply(exprText, fmt(a * b), mulSteps(a, b, T), T);
      if (b === 0) return { text: T.divZero, mood: 'ok', chips: ['math'] };
      const q = Math.floor(a / b), r = a % b;
      return mathReply(exprText, r ? T.remainder(q, r) : String(q), divSteps(a, b, T), T);
    }
    const steps = [];
    let res;
    try { res = evaluate(ast, steps); } catch (err) { return { text: T.divZero, mood: 'ok' }; }
    if (lang === 'pl') for (let i = 0; i < steps.length; i++) steps[i] = steps[i].replace(/÷/g, ':');
    if (mixedPrecedence(ast)) steps.unshift(T.orderTip);
    return mathReply(exprText, (isInt(res) ? '' : '≈ ') + fmt(res), steps.length > 1 ? steps : [], T);
  }
  function mathReply(expr, result, steps, T) {
    const eq = result.startsWith('≈') ? `${expr} ${result}` : T.equals(expr, result);
    const lead = T.lead[Math.floor(Math.random() * T.lead.length)];
    return { text: lead, big: eq, steps, mood: 'ecstatic', chips: ['quizMath', 'wp', 'table'], speak: eq.replace(/×/g, ' × ').replace(/÷|:/g, ' ÷ ') };
  }

  // ---------------------------------------------------------------------
  // The brain
  // ---------------------------------------------------------------------
  function createBrain() {
    const state = { last: null, topic: null, factIdx: 0, jokeOrder: [], pending: null, act: null, count: 0 };

    function T(ctx) { return R[ctx.lang] || R.en; }
    const pickR = (arr, ctx) => arr[Math.floor((ctx.rng || Math.random)() * arr.length)];

    const CHIP_INTENT = { joke: 'joke', quiz: 'quiz', spell: 'spell', fact: 'fact', rhyme: 'rhyme', time: 'time', count: 'count', table: 'table', numfact: 'numfact',
      help: 'help', quizMath: 'quiz', quizScience: 'quiz', space: 'fact', body: 'fact', opposite: 'opposite', date: 'date' };
    function chipsFor(keys, ctx) {
      const C = T(ctx).chips, G = T(ctx).go;
      return keys.map((k) => {
        if (typeof k === 'object') return k;
        if (k.startsWith('go:')) return { label: G[k.slice(3)], go: k.slice(3) };
        if (C[k]) return { label: C[k], send: C[k], intent: CHIP_INTENT[k] };
        return { label: k, send: k };
      });
    }
    function finish(res, ctx, intent) {
      res.intent = intent;
      res.chips = chipsFor(res.chips || [], ctx);
      if (!res.speak) res.speak = res.text;
      state.last = intent;
      state.count++;
      return res;
    }

    // ---- skills ----
    const skills = {
      greet: (t, ctx) => ({ text: pickR(T(ctx).hello(ctx.kidName), ctx), mood: 'ecstatic', chips: ['quiz', 'joke', 'fact', 'help'] }),
      howareyou(t, ctx) {
        const p = ctx.pet || {};
        if (p.hatched && p.hunger < 30) return { text: T(ctx).howHungry, mood: 'ok', chips: ['go:pet', 'quiz'] };
        if (p.hatched && p.energy < 20) return { text: T(ctx).howTired, mood: 'sleepy', chips: ['go:pet', 'joke'] };
        return { text: pickR(T(ctx).howGreat, ctx), mood: 'ecstatic', chips: ['quiz', 'joke'] };
      },
      whoareyou(t, ctx) {
        const L = T(ctx), p = ctx.pet || {};
        const n = norm(t);
        if (!p.hatched) return { text: L.egg, mood: 'happy', chips: ['help'] };
        if (/\b(old|age|birthday|lat|urodzin)/.test(n)) {
          const days = Math.max(0, Math.floor(((ctx.now ? ctx.now.getTime() : Date.now()) - (p.bornAt || Date.now())) / 86400000));
          return { text: L.age(p.name || '', days), mood: 'ecstatic', chips: ['help'] };
        }
        if (/\b(robot|ai|computer|real|alive|komputer|robotem|sztuczn|prawdziw|zyjesz)\b/.test(n)) return { text: L.robot, mood: 'happy', chips: ['help', 'joke'] };
        return { text: L.who(p.name || 'Buddy', L.species[p.species] || L.species.cat), mood: 'ecstatic', chips: ['help', 'joke'] };
      },
      thanks: (t, ctx) => ({ text: pickR(T(ctx).thanks(ctx.kidName), ctx), mood: 'ecstatic', chips: ['quiz', 'joke'] }),
      bye: (t, ctx) => ({ text: pickR(T(ctx).bye(ctx.kidName), ctx), mood: 'happy', chips: [] }),
      help: (t, ctx) => ({ text: T(ctx).help, mood: 'happy', chips: ['math', 'wp', 'spell', 'fact', 'quiz', 'joke', 'rhyme', 'time'] }),
      other: (t, ctx) => fallback(ctx),
      joke(t, ctx) {
        const J = KB.JOKES[ctx.lang] || KB.JOKES.en;
        if (!state.jokeOrder.length || state.jokeOrder.lang !== ctx.lang) {
          state.jokeOrder = J.map((_, i) => i).sort(() => (ctx.rng || Math.random)() - 0.5);
          state.jokeOrder.lang = ctx.lang;
        }
        const [q, a] = J[state.jokeOrder.shift()];
        return { text: `${q}\n👉 ${a}`, joke: { q, a }, speak: `${q} … ${a}`, mood: 'ecstatic', chips: [T(ctx).jokeMore, 'quiz', 'fact'] };
      },
      quiz: (t, ctx) => startQuiz(t, ctx),
      spell(t, ctx) {
        const L = T(ctx);
        const w = targetWord(t);
        if (!w) return { text: L.spellNoWord, mood: 'happy', chips: ['spell'] };
        const hit = lookup(w, ctx.lang);
        if (!hit) return { text: L.spellUnknown, mood: 'ok', chips: ['spell', 'quiz'] };
        if (hit.fuzzy) {
          const opts = hit.options.slice(0, 3).map((o) => ({ label: o, send: ctx.lang === 'pl' ? `jak się pisze ${o}` : `how do you spell ${o}` }));
          return { text: hit.options.length > 1 ? L.spellPick : L.didYouMeanQ(hit.word), mood: 'happy', chips: opts, ask: true };
        }
        return spellReply(hit.word, ctx, false, hit.noDia);
      },
      rhyme(t, ctx) {
        const L = T(ctx);
        const w = targetWord(t);
        if (!w) return { text: L.noRhymeWord, mood: 'happy', chips: ['rhyme'] };
        const known = lookup(w, ctx.lang);
        const word = known ? known.word : null;
        if (!word) return { text: L.noRhymeUnknown, mood: 'ok', chips: ['rhyme', 'joke'] };
        const lw = lower(word);
        const out = new Set();
        for (const lg of [ctx.lang, ctx.lang === 'pl' ? 'en' : 'pl']) {
          KB.RHYMES[lg].forEach((fam) => { if (fam.includes(lw)) fam.forEach((x) => x !== lw && out.add(x)); });
          Content._data.P(lg).RHYMES.forEach(([a, b]) => { if (a === lw) out.add(b); if (b === lw) out.add(a); });
          if (out.size) break;
        }
        if (!out.size) return { text: L.noRhyme(word), mood: 'ok', chips: ['rhyme', 'joke'] };
        return { text: L.rhymes(word, [...out].slice(0, 6)), mood: 'ecstatic', chips: ['rhyme', 'opposite', 'spell'] };
      },
      opposite: (t, ctx) => pairSkill(t, ctx, 'opp'),
      synonym: (t, ctx) => pairSkill(t, ctx, 'syn'),
      fact: (t, ctx) => factSkill(t, ctx),
      time(t, ctx) {
        const L = T(ctx), now = ctx.now || new Date();
        const H = now.getHours(), m = now.getMinutes();
        const h12 = H % 12 || 12;
        const digital = ctx.lang === 'pl' ? `${H}:${String(m).padStart(2, '0')}` : `${h12}:${String(m).padStart(2, '0')}`;
        return { text: L.timeIs(digital, L.sayTime(h12, m)), clock: { h: h12, m }, mood: 'happy', chips: ['date', 'quiz'] };
      },
      date(t, ctx) {
        const L = T(ctx), now = ctx.now || new Date();
        const n = norm(t);
        const day = L.days[now.getDay()];
        if (/\b(tomorrow|jutro)\b/.test(n)) return { text: L.tomorrow(L.days[(now.getDay() + 1) % 7]), mood: 'happy', chips: ['time'] };
        if (/\b(yesterday|wczoraj)\b/.test(n)) return { text: L.yesterday(L.days[(now.getDay() + 6) % 7]), mood: 'happy', chips: ['time'] };
        if (/\b(weekend|weekendy?)\b/.test(n)) return { text: L.weekend(now.getDay() === 0 || now.getDay() === 6, day), mood: 'happy', chips: ['time'] };
        const asked = L.days.findIndex((d) => n.includes(strip(lower(d))));
        if (asked >= 0) return { text: L.isDay(asked === now.getDay(), day), mood: 'happy', chips: ['time'] };
        if (/\b(month|miesiac)\b/.test(n)) return { text: L.monthIs(L.months[now.getMonth()]), mood: 'happy', chips: ['date'] };
        if (/\b(year|rok)\b/.test(n)) return { text: L.yearIs(now.getFullYear()), mood: 'happy', chips: ['date'] };
        const month = ctx.lang === 'pl' ? L.monthsGen[now.getMonth()] : L.months[now.getMonth()];
        return { text: L.dateIs(day, now.getDate(), month, now.getFullYear()), mood: 'happy', chips: ['time'] };
      },
      count: (t, ctx) => countSkill(t, ctx),
      table(t, ctx) {
        const L = T(ctx);
        const nums = Core.numbersIn(t).filter((x) => x >= 1 && x <= 100);
        if (!nums.length) return { text: L.tableWhich, mood: 'happy', chips: ['table'] };
        const n = nums[0];
        const lines = Array.from({ length: 10 }, (_, i) => `${n} × ${i + 1} = ${n * (i + 1)}`);
        return { text: L.table(n), steps: lines, tip: L.tableTip[n] || '', mood: 'happy', speak: L.table(n) + ' ' + lines.slice(0, 5).join(', '), chips: ['quizMath', 'count'] };
      },
      numfact: (t, ctx) => numSkill(t, ctx),
      howto: (t, ctx) => howtoSkill(t, ctx),
      wp_add: (t, ctx) => wordProblem(t, ctx, '+'), wp_sub: (t, ctx) => wordProblem(t, ctx, '−'),
      wp_mul: (t, ctx) => wordProblem(t, ctx, '×'), wp_div: (t, ctx) => wordProblem(t, ctx, '÷'),
      feel_sad: (t, ctx) => ({ text: T(ctx).sad(ctx.kidName), mood: 'sad', chips: ['joke', 'go:pet', 'go:art'] }),
      feel_bored: (t, ctx) => ({ text: T(ctx).bored, mood: 'happy', chips: ['go:lightning', 'go:memory', 'go:art', 'joke'] }),
      feel_angry: (t, ctx) => ({ text: T(ctx).angry, mood: 'ok', chips: ['joke', 'go:art'] }),
      feel_scared: (t, ctx) => ({ text: T(ctx).scared, mood: 'ok', chips: ['joke'] }),
      feel_tired: (t, ctx) => ({ text: T(ctx).tired, mood: 'sleepy', chips: ['joke', 'go:pet'] }),
      feel_hard: (t, ctx) => ({ text: T(ctx).hard, mood: 'happy', chips: [ctx.lang === 'pl' ? 'Łatwe pytanie z matematyki' : 'An easy math question', 'joke'], easy: true }),
      feel_happy: (t, ctx) => ({ text: T(ctx).happy(ctx.kidName), mood: 'ecstatic', event: { type: 'celebrate' }, chips: ['quiz', 'joke'] }),
      kind: (t, ctx) => ({ text: pickR(T(ctx).kind(ctx.kidName), ctx), mood: 'ecstatic', chips: ['quiz', 'joke'] }),
      rude: (t, ctx) => ({ text: T(ctx).rude, mood: 'sad', chips: ['joke', 'quiz'] }),
      play: (t, ctx) => ({ text: T(ctx).play, mood: 'ecstatic', chips: ['go:lightning', 'go:memory', 'go:pet', 'go:art'] }),
      petneeds(t, ctx) {
        const L = T(ctx), p = ctx.pet || {}, n = norm(t);
        const fav = L.fav[p.species] || L.fav.cat;
        const hungry = p.hatched && p.hunger < 50, tired = p.hatched && p.energy < 30;
        const askSleep = /\b(sleepy|tired|sleep|nap|bed|spac|spiac\w*|spiaca|zmeczon\w*|drzemk\w*)\b/.test(n);
        const askFood = /\b(hungry|eat|food|snack|glodn\w*|jesc|jedzeni\w*|przekask\w*|zjesz|zjadl\w*)\b/.test(n);
        if (/\b(colou?rs?|kolor\w*)\b/.test(n)) return { text: L.petColour(L.colours[p.color] || L.colours.purple), mood: 'ecstatic', chips: ['go:pet', 'joke'] };
        if (askSleep && !askFood) return tired ? { text: L.petTired, mood: 'sleepy', chips: ['go:pet'] } : { text: L.petAwake, mood: 'ecstatic', chips: ['quiz', 'joke'] };
        if (askFood && !askSleep) return hungry ? { text: L.petHungry(p.name), mood: 'ok', chips: ['go:pet'] } : { text: L.petFull(fav), mood: 'ecstatic', chips: ['go:pet', 'joke'] };
        if (hungry) return { text: L.petHungry(p.name), mood: 'ok', chips: ['go:pet'] };
        if (tired) return { text: L.petTired, mood: 'sleepy', chips: ['go:pet'] };
        return { text: L.petFine(fav), mood: 'ecstatic', chips: ['go:pet', 'joke'] };
      },
      safety: (t, ctx) => ({ text: T(ctx).safety, mood: 'ok', chips: [], safety: true }),
    };

    function fallback(ctx, unsure) {
      const L = T(ctx);
      const pool = ['joke', 'quiz', 'math', 'spell', 'fact', 'rhyme', 'time', 'wp', 'space', 'table', 'body', 'opposite'];
      if (unsure === 'quiet') return { text: L.notSmart, mood: 'ok', chips: pool.slice(0, 4) };
      const rng = ctx.rng || Math.random;
      const chips = pool.slice().sort(() => rng() - 0.5).slice(0, 4);
      return { text: unsure ? L.unsure : pickR(L.fallback, ctx), mood: 'ok', chips };
    }

    function spellReply(word, ctx, corrected, noDia) {
      const L = T(ctx);
      const lw = lower(word);
      const tiles = [];
      const special = new Set();
      if (ctx.lang === 'pl') {
        for (let i = 0; i < lw.length; i++) {
          const two = lw.slice(i, i + 2);
          if (two === 'rz' || two === 'ch') { special.add(i); special.add(i + 1); i++; continue; }
          if ('óżąćęłńśź'.includes(lw[i])) special.add(i);
        }
      }
      for (let i = 0; i < word.length; i++) tiles.push({ ch: word[i].toUpperCase(), tricky: special.has(i) });
      const tips = [];
      if (ctx.lang === 'pl') {
        const names = L.trickyNames, found = [];
        if (lw.includes('ó')) found.push(names['ó']);
        if (lw.includes('rz')) found.push(names.rz);
        if (lw.includes('ż')) found.push(names['ż']);
        if (lw.includes('ch')) found.push(names.ch);
        if (/(^|[^c])h/.test(lw)) found.push(names.h);
        if (found.length) tips.push(L.tricky(found));
        if (noDia) tips.push(L.noDia);
      } else {
        if (/^[A-Z]/.test(word)) tips.push(L.capital);
        if (lw.startsWith('kn')) tips.push(L.silent.k);
        else if (lw.startsWith('wr')) tips.push(L.silent.w);
        else if (lw.endsWith('mb')) tips.push(L.silent.b);
        if (/gh/.test(lw) && !lw.startsWith('gh')) tips.push(/^(laugh|enough|cough|rough|tough)$/.test(lw) ? L.silent.ghf : L.silent.gh);
        const dbl = lw.match(/([bcdfghjklmnpqrstvwxz])\1/);
        if (dbl) tips.push(L.dbl(dbl[1]));
      }
      const lead = corrected ? L.didYouMean(word) + ' ' : '';
      return {
        text: lead + L.spell(word), spelled: word.toUpperCase().split('').join('-'),
        spell: { word, tiles }, tip: tips.join(' '), mood: 'ecstatic',
        speak: `${lead}${L.spell(word)} ${word.split('').join(', ')}`, chips: ['spell', 'rhyme', 'quiz'],
      };
    }

    function pairSkill(t, ctx, kind) {
      const L = T(ctx);
      const w = targetWord(t);
      if (!w) return { text: L.needWord, mood: 'happy', chips: [kind === 'opp' ? 'opposite' : 'help'] };
      const lw = lower(w);
      const found = new Set();
      let shown = w;
      for (const lg of [ctx.lang, ctx.lang === 'pl' ? 'en' : 'pl']) {
        const pairs = kind === 'opp' ? Content._data.P(lg).OPPOSITES.concat(KB.OPPOSITES[lg]) : Content._data.P(lg).SYNONYMS.concat(KB.SYNONYMS[lg]);
        for (const [a, b] of pairs) {
          const ma = a === lw || (!hasDia(lw) && strip(a) === lw), mb = b === lw || (!hasDia(lw) && strip(b) === lw);
          if (ma) { found.add(b); shown = a; }
          if (mb) { found.add(a); shown = b; }
        }
        if (found.size) break;
      }
      const known = lookup(w, ctx.lang);
      if (!found.size) {
        if (!known || !known.exact) return { text: kind === 'opp' ? L.noOppUnknown : L.noSynUnknown, mood: 'ok', chips: ['opposite', 'rhyme'] };
        return { text: kind === 'opp' ? L.noOpp(known.word) : L.noSyn(known.word), mood: 'ok', chips: ['opposite', 'rhyme'] };
      }
      return { text: kind === 'opp' ? L.opp(shown, [...found]) : L.syn(shown, [...found]), mood: 'ecstatic', chips: [kind === 'opp' ? 'opposite' : 'rhyme', 'spell', 'quiz'] };
    }

    function findTopic(t) {
      const tk = toks(t);
      const joined = ' ' + tk.join(' ') + ' ';
      const joinedS = strip(joined);
      let best = null;
      for (const topic of KB.TOPICS) {
        let score = 0;
        for (const kw of topic.k) {
          if (kw.includes(' ')) { if (joined.includes(' ' + kw + ' ') || joinedS.includes(' ' + strip(kw) + ' ')) score += 2; continue; }
          if (tk.some((x) => kwMatch(x, kw))) score += 1;
        }
        if (score && (!best || score > best.score || (best.topic.g && !topic.g))) best = { topic, score };
      }
      return best ? best.topic : null;
    }
    const GENERAL = new Set(['planets', 'astronaut', 'bird', 'fish', 'plants', 'seasons', 'water', 'ocean', 'trees', 'stars']);
    KB.TOPICS.forEach((tp) => { if (GENERAL.has(tp.id)) tp.g = true; });

    // Quiz-bank answers are only used when EVERY key word of the child's question appears in the stored
    // question (e.g. "biggest planet" must not match "biggest ocean"). Similar words are unified first.
    const QSTOP = new Set(('what whats is are the a an how many much does do which who whom why where when of in on at to our your there it its can could would will be was were this that these those '
      + 'tell me please about you know is a jaki jaka jakie ktory ktora ktore co czy jest sa ile to w na z do o jak dlaczego gdzie kto kiedy czym ma maja sie powiedz mi prosze wiesz').split(' '));
    const QSYN = { biggest: 'largest', big: 'large', bigger: 'larger', smallest: 'smallest', tiniest: 'smallest', quickest: 'fastest', najwiekszy: 'najwieksz', najwieksza: 'najwieksz', najwieksze: 'najwieksz', najmniejszy: 'najmniejsz', najmniejsza: 'najmniejsz', najmniejsze: 'najmniejsz', najszybsze: 'najszybsz', najszybszy: 'najszybsz' };
    const qTokens = (s) => toks(s).map((x) => strip(x)).map((x) => QSYN[x] || x).filter((x) => !QSTOP.has(x) && x.length > 1);
    const sameWord = (a, b) => a === b || a.replace(/(es|s)$/, '') === b.replace(/(es|s)$/, '') || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5));
    let triviaVecs = {};
    function triviaMatch(t, lang, min) {
      if (!triviaVecs[lang]) {
        triviaVecs[lang] = Content._data.P(lang).TRIVIA.map((row) => ({ row, v: Core.featurize(row[2], 4096), words: qTokens(row[2]) }));
      }
      const want = qTokens(t);
      if (!want.length) return null;
      const v = Core.featurize(t, 4096);
      const m = new Map(); v.idx.forEach((k, i) => m.set(k, v.val[i]));
      let best = null;
      for (const tv of triviaVecs[lang]) {
        if (!want.every((w) => tv.words.some((x) => sameWord(w, x)))) continue;
        let s = 0;
        tv.v.idx.forEach((k, i) => { if (m.has(k)) s += m.get(k) * tv.v.val[i]; });
        if (!best || s > best.s) best = { s, row: tv.row };
      }
      return best && best.s >= (min || 0.4) ? best.row : null;
    }
    function shapeMatch(t, lang) {
      const tk = toks(t).map((x) => strip(x));
      const S = Content._data.P(lang).shapes.shapes;
      for (const [id, name] of Object.entries(S)) {
        const n = strip(lower(name));
        if (tk.some((x) => x === n || (n.length >= 6 && x.startsWith(n.slice(0, 6))) || x === n + 's')) return { id, name };
      }
      for (const [id, name] of Object.entries(Content._data.P('en').shapes.shapes)) if (tk.some((x) => x === name || x === name + 's')) return { id, name: S[id] };
      return null;
    }
    /** True when the fact book can answer about something the child named (topic, shape or quiz question). */
    const inFactBook = (t, lang) => !!(findTopic(t) || shapeMatch(t, lang) || triviaMatch(t, lang, 0.6));
    function factSkill(t, ctx) {
      const L = T(ctx);
      const tri0 = triviaMatch(t, ctx.lang, 0.6);
      if (tri0) { state.topic = null; return { text: `${tri0[1]} ${L.triviaAns(tri0[3], tri0[5])}`, emoji: tri0[1], mood: 'ecstatic', chips: [L.anotherTopic, 'quizScience'] }; }
      const topic = findTopic(t);
      if (topic) {
        const facts = topic[ctx.lang] || topic.en;
        let idx = 0;
        if (state.topic === topic.id) idx = (state.factIdx + 1) % facts.length;
        // pick the fact that best matches the question's other words ("first person on the moon")
        const kwStems = topic.k.map((k) => strip(k.replace('*', '')));
        const want = qTokens(t).filter((w) => !kwStems.some((k) => sameWord(w, k) || w.startsWith(k)));
        if (want.length && state.topic !== topic.id) {
          let bestI = -1, bestS = 0;
          facts.forEach((f, i) => { const ws = qTokens(f); const sc = want.filter((w) => ws.some((x) => sameWord(w, x))).length; if (sc > bestS) { bestS = sc; bestI = i; } });
          if (bestI >= 0) idx = bestI;
        }
        state.topic = topic.id; state.factIdx = idx;
        const chips = [];
        if (facts.length > 1) chips.push({ label: L.more, send: L.more });
        chips.push({ label: L.anotherTopic, send: L.anotherTopic }, 'quizScience');
        return { text: `${topic.e} ${facts[idx]}`, emoji: topic.e, mood: 'ecstatic', chips };
      }
      const shape = shapeMatch(t, ctx.lang);
      if (shape) {
        const sides = Content.SIDES[shape.id];
        const text = sides ? L.shapeFact(shape.name, sides) : ['circle', 'oval'].includes(shape.id) ? L.shapeRound(shape.name) : L.shapeOther(shape.name);
        return { text, shape: { shape: shape.id, color: '#7c5cff' }, mood: 'happy', chips: ['quiz', 'fact'] };
      }
      const tri = triviaMatch(t, ctx.lang);
      if (tri) { state.topic = null; return { text: `${tri[1]} ${L.triviaAns(tri[3], tri[5])}`, emoji: tri[1], mood: 'ecstatic', chips: [L.anotherTopic, 'quizScience'] }; }
      const rng = ctx.rng || Math.random;
      const ideas = KB.TOPICS.slice().sort(() => rng() - 0.5).slice(0, 3).map((tp) => factPrompt(tp, ctx));
      return { text: L.factUnknown, mood: 'ok', chips: ideas };
    }
    function factPrompt(tp, ctx) {
      const nm = KB.NAMES[tp.id] || [tp.id, tp.id];
      const label = `${tp.e} ${ctx.lang === 'pl' ? nm[1] : nm[0]}`;
      return { label, send: ctx.lang === 'pl' ? `opowiedz o: ${lower(nm[1])}` : `tell me about ${lower(nm[0])}`, intent: 'fact' };
    }
    function randomFact(ctx, sameCategory) {
      const rng = ctx.rng || Math.random;
      const cur = KB.TOPICS.find((x) => x.id === state.topic);
      const pool = KB.TOPICS.filter((x) => x.id !== state.topic && (!sameCategory || !cur || x.c === cur.c));
      const tp = pool[Math.floor(rng() * pool.length)];
      state.topic = tp.id; state.factIdx = 0;
      const facts = tp[ctx.lang] || tp.en;
      return { text: `${tp.e} ${facts[0]}`, emoji: tp.e, mood: 'ecstatic', chips: [T(ctx).more, T(ctx).anotherTopic, 'quizScience'] };
    }

    function countSkill(t, ctx) {
      const L = T(ctx);
      const n = norm(t);
      const nums = Core.numbersIn(t);
      const down = /\b(back|backwards|backward|down|tylu|wstecz|odliczaj|odliczanie)\b/.test(n);
      let step = 1;
      const flat = Core.lex(t).map((x) => (x.t === 'num' ? String(x.v) : x.t === 'w' ? strip(x.v) : ' ')).join(' ');
      const by = /\b(by|co)\s+(\d+)/.exec(flat);
      if (by) step = Math.max(1, Math.min(1000, Number(by[2])));
      const rest = nums.filter((x, i) => !(by && x === step && i === nums.indexOf(step)));
      let start, end;
      if (down) { start = rest.length ? rest[0] : 10; end = rest.length > 1 ? rest[1] : 0; }
      else if (rest.length >= 2) { start = rest[0]; end = rest[1]; }
      else { start = step > 1 ? step : 1; end = rest.length ? rest[0] : (step > 1 ? step * 10 : 10); }
      if (start > 100000 || end > 100000) return { text: L.tooBig, mood: 'ok' };
      if (!down && start > end) [start, end] = [end, start];
      let msg = '';
      const span = Math.abs(end - start) / step;
      if (span > 30) {
        const nice = [2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 5000, 10000];
        step = nice.find((s) => Math.abs(end - start) / s <= 30) || 10000;
        if (!down && start === 1) start = step;
        msg = L.countBig(step) + ' ';
      }
      const seq = [];
      if (down) for (let x = start; x >= end && seq.length < 40; x -= step) seq.push(x);
      else for (let x = start; x <= end && seq.length < 40; x += step) seq.push(x);
      const head = down ? L.countDown(start, end, step) : L.countTo(start, end, step);
      return { text: msg + head, seq, mood: 'ecstatic', speak: msg + head + ' ' + seq.join(', ') + (down && end === 0 ? '. ' + L.liftoff : ''), tip: down && end === 0 ? L.liftoff : '', chips: ['count', 'table', 'quizMath'] };
    }

    function numSkill(t, ctx) {
      const L = T(ctx);
      const n = norm(t);
      const nums = Core.numbersIn(t);
      if (!nums.length) return fallback(ctx);
      const x = nums[0];
      if (nums.length >= 2 && /\b(bigger|larger|greater|smaller|less|more|wieksz\w*|mniejsz\w*|wiecej)\b/.test(n)) {
        const a = nums[0], b = nums[1];
        if (a === b) return { text: L.equal(a), mood: 'happy', chips: ['numfact', 'quizMath'] };
        return { text: L.bigger(Math.max(a, b), Math.min(a, b)), mood: 'happy', chips: ['numfact', 'quizMath'] };
      }
      if (/\bprime|pierwsz/.test(n)) {
        if (x < 2) return { text: L.primeSmall(x), mood: 'happy', chips: ['numfact'] };
        for (let d = 2; d * d <= x; d++) if (x % d === 0) return { text: L.notPrime(x, `${x} = ${d} × ${x / d}`), mood: 'happy', chips: ['numfact', 'table'] };
        return { text: L.prime(x), mood: 'ecstatic', chips: ['numfact'] };
      }
      if (/\b(half|polow\w*)\b/.test(n)) return { text: L.half(x, fmt(x / 2)), mood: 'happy', chips: ['numfact', 'quizMath'] };
      if (/\b(double|podwo\w*|dwa razy)\b/.test(n)) return { text: L.double(x, x * 2), mood: 'happy', chips: ['numfact', 'quizMath'] };
      if (/\b(after|next|po|nastepn\w*)\b/.test(n)) return { text: L.after(x, x + 1), seq: [x, x + 1], mood: 'happy', chips: ['count', 'numfact'] };
      if (/\b(before|przed|poprzedn\w*)\b/.test(n)) return { text: L.before(x, x - 1), seq: [x - 1, x], mood: 'happy', chips: ['count', 'numfact'] };
      if (/\b(odd|nieparzyst\w*)\b/.test(n) || /\b(even|parzyst\w*)\b/.test(n)) {
        if (!Number.isInteger(x)) return fallback(ctx);
        return { text: x % 2 === 0 ? L.even(x) : L.odd(x), mood: 'happy', chips: ['numfact', 'count'] };
      }
      return { text: L.numInfo(x, Number.isInteger(x) && x % 2 === 0 ? L.evenW : L.oddW, x + 1), mood: 'happy', chips: ['numfact'] };
    }

    function howtoSkill(t, ctx) {
      const n = norm(t);
      const pl = ctx.lang === 'pl';
      const has = (re) => re.test(n);
      let op = '+';
      if (has(/fraction|ulam/)) {
        const tp = KB.TOPICS.find((x) => x.id === 'fractions');
        return { text: `${tp.e} ${(tp[ctx.lang] || tp.en).join(' ')}`, mood: 'happy', chips: ['quizMath', 'numfact'] };
      }
      const L = T(ctx);
      if (has(/subtract|take away|minus|odejm|odejmow/)) op = '−';
      else if (has(/multipl|times|razy|mnoz|mnozen|tabliczk/)) op = '×';
      else if (has(/divid|division|share|dziel|podziel/)) op = '÷';
      else if (!has(/\badd|addition|plus|\bsums?\b|total|dodaw|dodac|dodaj|suma|sumy/)) {
        return { text: L.howtoWhich, mood: 'happy', chips: L.howtoOps.map(([label, send]) => ({ label, send, intent: 'howto' })) };
      }
      const ex = { '+': [27, 15], '−': [42, 17], '×': [6, 4], '÷': [12, 3] }[op];
      const intro = {
        en: { '+': 'Adding means putting numbers together to find the total. ➕ Here is how to add bigger numbers, column by column:', '−': 'Subtracting means taking away. ➖ Here is how to do it column by column:', '×': 'Multiplying is a fast way to add equal groups. ✖️ For example:', '÷': 'Dividing means sharing equally, or making equal groups. ➗ For example:' },
        pl: { '+': 'Dodawanie to łączenie liczb, żeby poznać sumę. ➕ Tak dodajemy większe liczby, rząd po rzędzie:', '−': 'Odejmowanie to zabieranie. ➖ Tak odejmujemy rząd po rzędzie:', '×': 'Mnożenie to szybki sposób na dodawanie równych grup. ✖️ Na przykład:', '÷': 'Dzielenie to rozdzielanie po równo albo robienie równych grup. ➗ Na przykład:' },
      }[pl ? 'pl' : 'en'][op];
      const [a, b] = ex;
      const steps = op === '+' ? addSteps(a, b, L) : op === '−' ? subSteps(a, b, L) : op === '×' ? mulSteps(a, b, L) : divSteps(a, b, L);
      const r = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
      const sym = op === '÷' && pl ? ':' : op;
      return { text: intro, big: `${a} ${sym} ${b} = ${r}`, steps, mood: 'happy', chips: ['quizMath', 'math'] };
    }

    // ---- word problems: the network chooses the operation; cue words and sanity checks back it up ----
    const CUES = {
      '+': /\b(more|another|got|gets|get|gives|gave me|found|together|altogether|in all|total|both|join|joins|came|come|arrive|bought|plus|jeszcze|razem|dostal\w*|dostaje|dostanie|dala mi|dal mi|znalaz\w*|dolacz\w*|przylecial\w*|przyszl\w*|przyplynel\w*|wszystkich|lacznie|kupil\w*)\b/,
      '−': /\b(left|away|ate|eat|eats|lost|lose|loses|fewer|less|broke|popped|flew|spent|remain|still|gave|give|fell|more than|zostal\w*|zostanie|zjadl\w*|zgubil\w*|odlecial\w*|odplynel\w*|pekl\w*|wydal\w*|mniej|o ile wiecej|dal|dala|oddal\w*|spadl\w*|poszl\w*|wskoczyl\w*)\b/,
      '×': /\b(each have|each has|in each|every|rows of|packs of|bags of|groups of|boxes of|times|each with|po \d+|w kazd\w*|kazdy ma|kazde ma|rzedow po|paczek po|grup po)\b/,
      '÷': /\b(share|shared|sharing|split|divide|divided|equally|between|among|each get|each gets|how many groups|how many teams|how many bags|how many tables|podziel\w*|po rowno|miedzy|rozdziel\w*|dla kazdego|po ile|kazdy dostanie|kazde dostanie|ile grup|ile druzyn|ile paczek|ile stolikow)\b/,
    };
    // Phrasings that settle the operation on their own ("gives him 3 more", "5 kids each have 3").
    // They decide only when no other operation's cue words appear; when they contradict the network
    // or each other ("3 more flew away"), the buddy asks the child instead of guessing.
    const STRONG = {
      '+': /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|a few) more\b(?! than)|\b(dostaje|dostal\w*|dostanie|daje|dala|dal|znalazl\w*|kupil\w*|przyszl\w*|przylecial\w*) jeszcze\b|\bjeszcze \d+/,
      '−': /\bhow many (\w+ )?(are|is|were|was) left\b|\bhow many left\b|\b(flew|swam|ran|went|drove|sailed|hopped|jumped|walked) (away|off|home)\b|\b(ate|lost|popped|burst|broke|melted)\b|\bgave (\w+ )?away\b|\bile (\w+ )?(zostalo|zostanie|zostaly)\b|\bo ile (wiecej|mniej)\b|\b(odlecial|odplynel|zjadl|zgubil|pekl|uciekl|odjechal)\w*/,
      '×': /\b(\d+|two|three|four|five|six|seven|eight|nine|ten) \w+ (each|all) (have|has|had|got|hold|holds|carry|carries)\b|\b(ma|maja) po \d+/,
      '÷': /\bhow many (does|do|will|would|did) (each|every)\b|\beach (one |kid |child |friend |person )?(gets?|got|receives?)\b|\bequally\b|\bpo rowno\b|\bpo ile\b|\bkazd\w* dostanie\b/,
    };
    function wordProblem(t, ctx, op, forced) {
      const L = T(ctx);
      const nums = Core.numbersIn(t);
      if (nums.length > 2) return { text: L.wpMany(nums.length), mood: 'happy', chips: ['wp'] };
      if (nums.length < 2) return { text: L.wpOne, mood: 'happy', chips: ['wp'] };
      const [a, b] = nums;
      if (!forced) {
        // combine the network's view with cue words; ask the child when unsure
        const n = norm(t);
        const ranked = net().classify(t).filter((x) => x.label.startsWith('wp_'));
        const sum = ranked.reduce((s, x) => s + x.p, 0) || 1;
        const score = { '+': 0, '−': 0, '×': 0, '÷': 0 };
        const map = { wp_add: '+', wp_sub: '−', wp_mul: '×', wp_div: '÷' };
        ranked.forEach((x) => { score[map[x.label]] += x.p / sum; });
        Object.keys(CUES).forEach((k) => { if (CUES[k].test(n)) score[k] += 0.15; });
        const order = Object.entries(score).sort((x, y) => y[1] - x[1]);
        op = order[0][0];
        let margin = order[0][1] - order[1][1];
        const strong = Object.keys(STRONG).filter((k) => STRONG[k].test(n));
        if (strong.length === 1 && Object.keys(CUES).every((k) => k === strong[0] || !CUES[k].test(n))) { op = strong[0]; margin = 1; }
        else if (strong.length > 1 || (strong.length === 1 && strong[0] !== op)) margin = 0;
        const unevenDiv = op === '÷' && Math.max(a, b) % Math.min(a, b) !== 0 && !CUES['÷'].test(n);
        if (margin < 0.25 || unevenDiv || (op === '÷' && Math.min(a, b) === 0)) {
          state.pending = { type: 'wpop', a, b };
          return { text: L.wpAsk(a, b), mood: 'happy', chips: L.wpOps.map((o) => ({ label: o, send: o })), ask: true };
        }
      }
      let big = Math.max(a, b), small = Math.min(a, b), result, steps, eq;
      const sym = op === '÷' && ctx.lang === 'pl' ? ':' : op;
      if (op === '+') { result = String(a + b); eq = `${a} + ${b} = ${result}`; steps = a + b > 20 ? addSteps(a, b, L) : []; }
      else if (op === '−') { result = String(big - small); eq = `${big} − ${small} = ${result}`; steps = big > 20 ? subSteps(big, small, L) : []; }
      else if (op === '×') { result = String(a * b); eq = `${a} × ${b} = ${result}`; steps = mulSteps(a, b, L); }
      else {
        if (small === 0) return { text: L.divZero, mood: 'ok' };
        const q = Math.floor(big / small), r = big % small;
        result = r ? L.remainder(q, r) : String(q);
        eq = `${big} ${sym} ${small} = ${result}`;
        steps = r ? [L.wpDivRem(q, r)] : [];
      }
      const lead = forced ? L.wpChosen(L.opVerb[op]) + ' ' : '';
      return { text: `${lead}${L.wpWhy[op]}`, big: eq, steps, tip: L.wpAnswer(result) + ' ' + L.checkIt, mood: 'ecstatic', speak: `${lead}${L.wpWhy[op]} ${eq}. ${L.wpAnswer(result)}`, chips: ['wp', 'quizMath'] };
    }

    // ---- quiz mode (questions from the learning games, at the child's level) ----
    function subjectOf(t) {
      const tk = toks(t);
      for (const [id, kws] of KB.SUBJECTS) if (tk.some((x) => kws.some((k) => x === k || (!hasDia(x) && strip(k) === x)))) return id;
      return null;
    }
    function startQuiz(t, ctx, actOverride, easy) {
      const L = T(ctx);
      const rng = ctx.rng || Math.random;
      const tier = ctx.tier || 2;
      const tierActs = { 1: ['math', 'count', 'words', 'patterns', 'shapes', 'quiz'], 2: ['math', 'count', 'words', 'patterns', 'clock', 'shapes', 'quiz', 'spell'], 3: ['math', 'words', 'patterns', 'clock', 'shapes', 'quiz', 'spell'] }[tier] || ['math'];
      const act = actOverride || subjectOf(t) || (state.pending && state.pending.act) || tierActs[Math.floor(rng() * tierActs.length)];
      let level = (ctx.levels && ctx.levels[act]) || [1, 3, 6][tier - 1] || 3;
      if (easy) level = Math.max(1, level - 2);
      const q = Content.generators[act](level, rng, ctx.lang);
      state.pending = { type: 'quiz', q, act, tries: 0, level };
      state.act = act;
      const isSpell = q.input === 'letters';
      const prompt = isSpell ? L.spellQ : q.prompt;
      const text = pickR(L.quizIntro(prompt), ctx);
      const chips = q.input === 'choice' ? q.choices.map((c) => ({ label: c, send: c, answer: true })) : [];
      return { text, quiz: { q, spell: isSpell }, mood: 'happy', speak: isSpell ? `${L.spellQ} ${q.sayWord}` : `${q.speak}`, chips };
    }
    function answerKey(s) { return strip(lower(String(s))).replace(/[\s.,!?'"„”]/g, ''); }
    const exactKey = (s) => lower(String(s)).replace(/[\s.,!?'"„”]/g, '');
    function checkQuiz(t, ctx) {
      const L = T(ctx), P = state.pending, q = P.q;
      const given = answerKey(t);
      let ok = false, note = '';
      if (q.input === 'letters') {
        ok = exactKey(t) === exactKey(q.answer);
        if (!ok && given === answerKey(q.answer) && !hasDia(lower(t))) { ok = true; note = L.noDia; }
      } else if (given === answerKey(q.answer)) ok = true;
      else if (/^\d+$/.test(q.answer)) { const n = Core.numbersIn(t); ok = n.length === 1 && String(n[0]) === q.answer; }
      else if (/^\d+:\d\d$/.test(q.answer)) ok = given.replace(/\D/g, '') === q.answer.replace(/\D/g, '');
      if (ok) {
        const first = P.tries === 0;
        state.pending = null;
        return { text: (pickR(L.right(ctx.kidName), ctx) + (note ? ' ' + note : '')).trim(), mood: 'ecstatic', event: { type: 'quiz', correct: true, first, act: P.act }, chips: [L.another, L.stop], quizDone: true };
      }
      P.tries++;
      if (P.tries < 2) {
        const left = (q.choices || []).filter((c) => answerKey(c) !== given);
        return { text: L.tryAgain, mood: 'ok', event: { type: 'quiz', correct: false }, chips: q.input === 'choice' ? left.map((c) => ({ label: c, send: c, answer: true })) : [] };
      }
      state.pending = null;
      const shown = q.input === 'letters' ? q.answer.toUpperCase() : q.answer;
      return { text: `${L.reveal(shown)} ${q.explain || ''}`.trim(), mood: 'happy', event: { type: 'quiz', correct: false, revealed: true }, chips: [L.another, L.stop], quizDone: true };
    }
    function looksLikeAnswer(t, q) {
      const k = answerKey(t);
      if (!k) return false;
      if ((q.choices || []).some((c) => answerKey(c) === k)) return true;
      const w = toks(t).length;
      if (/^\d+$/.test(q.answer) || /^\d+:\d\d$/.test(q.answer)) return Core.numbersIn(t).length === 1 && w <= 4;
      return w <= 2;
    }
    const OPCHIP = { '+': /(➕|\badd|\bplus|dodaj|dodawanie|dodac|\+)/, '−': /(➖|take away|subtract|minus|odejmij|odejmowanie|odjac|−|-)/, '×': /(✖️|✖|multipl|times|pomnoz|mnozenie|razy|×|\*)/, '÷': /(➗|divid|share|podziel|dzielenie|÷|:|\/)/ };
    function pickedOp(t) {
      const n = strip(lower(t));
      for (const [op, re] of Object.entries(OPCHIP)) if (re.test(n)) return op;
      return null;
    }

    // ---- main entry ----
    function reply(text, ctx, hint) {
      ctx = Object.assign({ lang: 'en' }, ctx);
      const L = T(ctx);
      const raw = String(text || '').slice(0, 300);
      const n = norm(raw);
      if (!n) return finish(skills.help(raw, ctx), ctx, 'help');
      // a suggestion chip made by the brain itself already knows what it means
      if (hint && hint.intent && skills[hint.intent]) { state.pending = null; return finish(skills[hint.intent](raw, ctx), ctx, hint.intent); }

      // 1) pending quiz / operation choice
      if (state.pending && state.pending.type === 'quiz') {
        if (STOPQUIZ.has(n)) { state.pending = null; return finish({ text: L.quizStopped, mood: 'happy', chips: ['joke', 'fact', 'quiz'] }, ctx, 'quiz'); }
        if (looksLikeAnswer(raw, state.pending.q)) return finish(checkQuiz(raw, ctx), ctx, 'quiz');
      }
      if (state.pending && state.pending.type === 'wpop') {
        const op = pickedOp(raw);
        if (op) { const { a, b } = state.pending; state.pending = null; return finish(wordProblem(`${a} ${b}`, ctx, op, true), ctx, 'wp'); }
      }

      // 2) safety first
      const low = lower(raw);
      if (SAFETY.some((re) => re.test(low) || re.test(strip(low)))) { state.pending = null; return finish(skills.safety(raw, ctx), ctx, 'safety'); }
      const digits = (raw.match(/\d/g) || []).length;
      const email = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(raw);
      const phone = digits >= 9 && /(\d[\s-]?){9,}/.test(raw) && !/[+*/×÷:=]/.test(raw);
      const personal = /\b(my address|i live at|my password|my phone number|my phone is|moj adres|mieszkam na ulicy|moje haslo|moj numer telefonu|moj telefon)\b/.test(strip(low));
      if (email || phone || personal) {
        return finish({ text: L.privacy, mood: 'happy', chips: ['quiz', 'joke'] }, ctx, 'privacy');
      }
      if (PROFANITY.test(low) || PROFANITY.test(strip(low))) return finish({ text: L.badWord, mood: 'sad', chips: ['joke', 'quiz'] }, ctx, 'rude');

      // 3) short replies: yes / no / more / stop
      if (STOPQUIZ.has(n) && state.last === 'quiz') { state.pending = null; return finish({ text: L.quizStopped, mood: 'happy', chips: ['joke', 'fact'] }, ctx, 'quiz'); }
      const moreWanted = MORE.has(n) || (ctx.lang === 'pl' && n === 'no' && state.last) || [L.jokeMore, L.more, L.anotherTopic, L.another].some((x) => n === norm(x));
      if (moreWanted || (YES.has(n) && state.last)) {
        const last = state.last;
        if (n === norm(L.anotherTopic)) return finish(randomFact(ctx, false), ctx, 'fact');
        if (last === 'joke') return finish(skills.joke(raw, ctx), ctx, 'joke');
        if (last === 'fact') {
          const tp = KB.TOPICS.find((x) => x.id === state.topic);
          if (tp && n === norm(L.more)) {
            const facts = tp[ctx.lang] || tp.en;
            state.factIdx = (state.factIdx + 1) % facts.length;
            return finish({ text: `${tp.e} ${facts[state.factIdx]}`, emoji: tp.e, mood: 'ecstatic', chips: [L.more, L.anotherTopic, 'quizScience'] }, ctx, 'fact');
          }
          return finish(randomFact(ctx, true), ctx, 'fact');
        }
        if (last === 'quiz') return finish(startQuiz('', ctx, state.act), ctx, 'quiz');
        if (['math', 'wp', 'howto', 'table', 'count', 'numfact'].includes(last)) return finish(startQuiz('', ctx, 'math'), ctx, 'quiz');
        if (YES.has(n)) return finish({ text: L.yesOk, mood: 'happy', chips: ['quiz', 'joke', 'fact', 'math'] }, ctx, 'yes');
      }
      if (NO.has(n) && !(ctx.lang === 'pl' && n === 'no')) return finish({ text: L.noOk, mood: 'happy', chips: ['joke', 'fact', 'quiz'] }, ctx, 'no');
      if (/^(an easy math question|latwe pytanie z matematyki)$/.test(n)) return finish(startQuiz('', ctx, 'math', true), ctx, 'quiz');

      // 4) math written as an expression ("7 × 8", "ile to 12 podzielić przez 4")
      const ast = Core.verbalMath(raw) || Core.findExpression(raw);
      if (ast) { state.pending = null; return finish(solveMath(ast, L, ctx.lang), ctx, 'math'); }

      // 5) quick greetings
      if (GREET_RE.test(n)) return finish(skills.greet(raw, ctx), ctx, 'greet');

      // 6) the neural network decides what the child wants
      const ranked = net().classify(raw);
      let top = ranked[0];
      const numCount = Core.numbersIn(raw).length;
      if (/\b(doesnt|dont|wont|didnt) want to play with me\b|\bnie chc\w* sie ze mna bawic\b|\bnie chc\w* sie ze mna bawi\w*/.test(n) || LONELY_RE.test(n)) top = { label: 'feel_sad', p: 1 };
      else if (SELF_TALK_RE.test(n)) { state.pending = null; return finish(Object.assign(skills.feel_hard(raw, ctx), { text: L.selfTalk(ctx.kidName) }), ctx, 'feel_hard'); }
      // Clear keywords back the network up when it is unsure, or when it is sure of something unrelated.
      // A confident feeling, safety, kindness or keyword-skill answer is left alone.
      const keepTop = top.label.startsWith('feel_') || ['safety', 'kind', 'rude'].includes(top.label) || KEYWORD_INTENTS.some(([id]) => id === top.label);
      if (top.p < 0.75 || !keepTop) {
        const kw = KEYWORD_INTENTS.find(([, re]) => re.test(n));
        if (kw && kw[0] !== top.label) top = { label: kw[0], p: 1 };
      }
      // Questions about the buddy itself always speak to it ("are you hungry?", "jak masz na imię?").
      // Without that, "what do koalas eat" or "what is a robot" is a question about the world.
      if (['petneeds', 'whoareyou'].includes(top.label) && n.split(' ').length >= 3 && !addressesBuddy(raw, n, ctx)) top = { label: 'fact', p: top.p };
      // "what is a …" / "co to jest …" asks about the world, never about a feeling
      if (top.label.startsWith('feel_') && DEFINE_RE.test(n) && !addressesBuddy(raw, n, ctx)) top = { label: 'fact', p: top.p };
      if (top.label === 'safety') {
        const sl = strip(low);
        if (top.p >= 0.5 && SAFETY_HINT.test(sl) && !GAME_CONTEXT.test(sl)) { state.pending = null; return finish(skills.safety(raw, ctx), ctx, 'safety'); }
        top = ranked[1];
      }
      const wpish = top.label.startsWith('wp_');
      if (wpish || (numCount >= 2 && ['fact', 'other', 'quiz'].includes(top.label) && top.p < 0.6)) {
        state.pending = null;
        return finish(wordProblem(raw, ctx, null), ctx, 'wp');
      }
      // the network leans towards a fact and the fact book knows the thing named ("what is a hexagon")
      if (top.label === 'fact' && top.p >= 0.3 && top.p < 0.5 && inFactBook(raw, ctx.lang)) top = { label: 'fact', p: 0.9 };
      // "explain it to me" that names nothing from the fact book: offer the maths explanations
      if (top.label === 'fact' && /\b(explain|wytlumacz|wyjasnij|dzialani\w*)\b/.test(n) && !inFactBook(raw, ctx.lang)) top = { label: 'howto', p: 1 };
      if (top.p < 0.3) return finish(fallback(ctx), ctx, 'other');
      if (top.p < 0.5 && ranked[1].p > 0.2 && !['other'].includes(top.label)) {
        const ex = { joke: 'joke', quiz: 'quiz', fact: 'fact', spell: 'spell', rhyme: 'rhyme', time: 'time', date: 'date', count: 'count', table: 'table', numfact: 'numfact', help: 'help', opposite: 'opposite' };
        const opts = [top.label, ranked[1].label].map((l) => ex[l]).filter(Boolean);
        if (opts.length === 2) return finish({ text: L.unsure, mood: 'ok', chips: opts }, ctx, 'unsure');
      }
      state.pending = null;
      const skill = skills[top.label] || skills.other;
      return finish(skill(raw, ctx), ctx, top.label);
    }

    return {
      reply,
      welcome(ctx) { ctx = Object.assign({ lang: 'en' }, ctx); return finish({ text: T(ctx).welcome(ctx.kidName, (ctx.pet && ctx.pet.name) || 'Buddy'), mood: 'ecstatic', chips: ['quiz', 'joke', 'math', 'fact'] }, ctx, 'welcome'); },
      state,
      reset() { Object.assign(state, { last: null, topic: null, factIdx: 0, jokeOrder: [], pending: null, act: null, count: 0 }); },
    };
  }

  const Brain = { createBrain, R, info: () => { const m = getModel(); return { params: m.dim * m.hidden + m.hidden + m.hidden * m.labels.length + m.labels.length, intents: m.labels.length, dim: m.dim, hidden: m.hidden, evalAccuracy: m.evalAccuracy, valAccuracy: m.valAccuracy }; } };
  root.LK = root.LK || {};
  root.LK.Brain = Brain;
  if (node) module.exports = Brain;
})(typeof window !== 'undefined' ? window : globalThis);
