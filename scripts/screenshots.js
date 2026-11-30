// Regenerates the README screenshots in docs/screenshots/.
// Usage: start a static server in the repo root (npm start), then: npm run screenshots
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = process.argv[2] || 'http://localhost:8765/';
const OUT = path.join(__dirname, '..', 'docs', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

// A learner with some history, so screens look "lived in".
function seed() {
  const p = LK.Store.newProfile('Maya', 2, '🧑‍🚀', LK.Pet.newPet('dragon', 'purple', 'Sparky'));
  p.pet.hatched = true;
  p.pet.xp = LK.Pet.xpForLevel(6) + 120;
  p.pet.hunger = 78; p.pet.fun = 92; p.pet.energy = 64;
  p.pet.wear = { hat: 'party', glasses: null, neck: 'scarf', back: null, hand: 'balloon', fx: null };
  p.pet.look = { pattern: 'none', patternColor: 'auto', eyes: 'sparkle', eyeColor: 'gold', cheeks: 'blush' };
  p.owned.push('party', 'scarf', 'round', 'balloon', 'fairy', 'wand', 'sparkles', 'beach', 'space');
  p.coins = 186; p.totalStars = 41;
  p.streak = { count: 5, best: 5, last: LK.util.dateStr() };
  p.levels = { math: 4, count: 3, spell: 3, words: 4, patterns: 5, clock: 6, shapes: 5, quiz: 5, memory: 4, art: 3 };
  const st = (r, c, t, s, m) => ({ rounds: r, correct: c, total: t, bestStars: s, ms: m * 60000, last: Date.now() });
  Object.assign(p.stats, {
    math: st(9, 66, 72, 3, 38), count: st(3, 22, 24, 3, 9), spell: st(6, 35, 48, 2, 27), words: st(4, 28, 32, 3, 15),
    patterns: st(5, 37, 40, 3, 18), clock: st(4, 23, 32, 2, 17), shapes: st(3, 22, 24, 3, 10), quiz: st(5, 34, 40, 3, 21), memory: st(4, 24, 24, 3, 12),
  });
  p.topics = { 'math|addition': { c: 30, t: 31 }, 'math|subtraction': { c: 24, t: 27 }, 'spell|5-letter words': { c: 9, t: 16 },
    'clock|telling time': { c: 22, t: 32 }, 'patterns|number patterns': { c: 37, t: 40 }, 'quiz|animals & space': { c: 27, t: 30 } };
  p.counters = { feeds: 12, plays: 14, correct: 291, bestRun: 17, lessons: 43 };
  ['first', 'hatch', 'perfect', 'streak5', 'streak15', 'lessons10', 'explorer', 'days3', 'chef', 'stylist', 'kid', 'level5', 'answers100', 'memory', 'daily']
    .forEach((b) => (p.badges[b] = Date.now()));
  const today = new Date();
  [9, 14, 6, 21, 12, 17, 11].forEach((m, i) => { const d = new Date(today); d.setDate(d.getDate() - (6 - i)); p.usage[LK.util.dateStr(d)] = m * 60; });
  LK.Store.addProfile(p);
}

(async () => {
  const browser = await chromium.launch();
  const quiet = () => { LK.UI.confetti = () => {}; LK.UI.badgePopup = () => {}; };
  const settle = (page, ms = 700) => page.waitForTimeout(ms);

  async function open(ctxOpts, fresh, lang) {
    const ctx = await browser.newContext(ctxOpts);
    const page = await ctx.newPage();
    await page.goto(BASE + '?nosw');
    await page.evaluate((l) => LK.Store.setLang(l), lang || 'en');
    if (!fresh) { await page.evaluate(seed); await page.evaluate(quiet); await page.evaluate(() => LK.UI.go('home')); }
    return { ctx, page };
  }
  const shot = async (page, name, opts) => { await settle(page); await page.screenshot({ path: path.join(OUT, name + '.png'), ...(opts || {}) }); console.log('  ' + name); };

  // ---------- desktop ----------
  const desk = { viewport: { width: 1280, height: 820 } };
  let { ctx, page } = await open(desk, true);
  await page.fill('.text-input', 'Maya');
  await page.click('.onboard-nav .btn-primary');
  await page.click('.age-card:nth-child(2)');
  await page.click('.species-btn:nth-child(6)');
  await page.click('.color-dot:nth-child(1)');
  await shot(page, 'onboarding-buddy');
  await ctx.close();

  ({ ctx, page } = await open(desk));
  await shot(page, 'home');

  await page.evaluate(() => { LK.Store.active().levels.math = 2; LK.games.startQuiz('math'); });
  await shot(page, 'math');
  await page.evaluate(() => { const q = LK.games.currentQuestion; document.querySelector(`.choice[data-value="${q.answer}"]`).click(); });
  await shot(page, 'math-correct', { });

  await page.evaluate(() => { LK.Store.active().levels.clock = 6; LK.games.startQuiz('clock'); });
  await shot(page, 'clock');

  await page.evaluate(() => { LK.Store.active().levels.spell = 5; LK.games.startQuiz('spell'); });
  await page.evaluate(() => { const w = LK.games.currentQuestion.answer; for (const ch of w.slice(0, 2)) document.dispatchEvent(new KeyboardEvent('keydown', { key: ch })); });
  await shot(page, 'spelling');

  await page.evaluate(() => { LK.Content.generators.shapes = ((orig) => (l, r) => { let q; do { q = orig(l, r); } while (q.visual.type !== 'mix'); return q; })(LK.Content.generators.shapes); LK.games.startQuiz('shapes', { level: 5 }); });
  await shot(page, 'shapes');

  await page.evaluate(() => LK.games.startMemory({ level: 5 }));
  await page.evaluate(() => {
    const cards = LK.games.current.deck.cards; const seen = {};
    cards.forEach((c, i) => (seen[c.pair] = (seen[c.pair] || []).concat(i)));
    const pairs = Object.values(seen);
    pairs.slice(0, 2).forEach(([a, b]) => { document.querySelector(`[data-idx="${a}"]`).classList.add('flipped', 'matched'); document.querySelector(`[data-idx="${b}"]`).classList.add('flipped', 'matched'); });
    document.querySelector(`[data-idx="${pairs[3][0]}"]`).classList.add('flipped');
    document.querySelector('.game-head .q-count').textContent = 'Moves: 3';
    document.querySelector('.game-head .run-chip').textContent = `⭐ 2/${pairs.length}`;
  });
  await shot(page, 'memory');

  await page.evaluate(() => LK.UI.go('results', {
    act: LK.Store.activity('patterns'), correct: 8, total: 8, score: 1, level: 5,
    summary: { stars: 3, coins: 28, isDaily: true, levelChange: 1, newLevel: 6, hatchedNow: false, evolved: null, petLevelUp: 7, badges: [] },
  }));
  await shot(page, 'results', {});

  await page.evaluate(() => LK.UI.go('pet'));
  await shot(page, 'buddy-room');
  await page.evaluate(() => { const p = LK.Store.active(); LK.Store.equip(p, 'space', []); Object.assign(p.pet.wear, { hat: null, back: 'fairy', hand: 'wand', fx: 'sparkles' }); LK.UI.go('pet'); });
  await shot(page, 'buddy-space');
  await page.evaluate(() => { const p = LK.Store.active(); LK.Store.equip(p, 'meadow', []); Object.assign(p.pet.wear, { hat: 'party', back: null, hand: 'balloon', fx: null }); });

  // ---------- Style Studio ----------
  await page.evaluate(() => LK.UI.go('shop', { tab: 'color' }));
  await shot(page, 'studio-colors');
  await page.evaluate(() => LK.UI.go('shop', { tab: 'eyes' }));
  await shot(page, 'studio-eyes');
  await page.evaluate(() => LK.UI.go('shop', { tab: 'hat' }));
  await page.click('.opt[data-item="wizard"]');
  await shot(page, 'studio-try');

  await page.evaluate(() => { const p = LK.Store.active(); const Q = LK.Store.quests(p); Q.list[0].progress = 11; Q.list[1].progress = Q.list[1].target; LK.UI.go('home'); });
  await page.evaluate(() => document.querySelector('.quests').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  await page.locator('.quests').screenshot({ path: path.join(OUT, 'quests.png') }); console.log('  quests');

  await page.evaluate(() => { LK.Store.active().lightning.best = 14; LK.games.startLightning(); });
  await page.waitForTimeout(2600);
  await page.evaluate(() => { const st = LK.games.current; st.score = 9; document.querySelector('.light-score b').textContent = '9'; st.t0 -= 23000; });
  await shot(page, 'lightning', {});
  await page.evaluate(() => { LK.games.current.done = true; LK.games.current = null; });

  await page.evaluate(() => LK.UI.go('badges'));
  await shot(page, 'badges');

  await page.evaluate(() => LK.UI.go('parent'));
  await shot(page, 'parent-zone', { fullPage: true });

  // evolution overlay (legendary)
  await page.evaluate(() => {
    const p = LK.Store.active(); p.pet.xp = LK.Pet.xpForLevel(15) + 10; p.pet.wear = { hat: 'crown', glasses: null, neck: null, back: 'cape', hand: 'trophy', fx: null };
    LK.UI.go('home');
  });
  await page.evaluate(() => {
    const p = LK.Store.active();
    const card = LK.util.h('div', { class: 'overlay hatch' }, LK.util.h('div', { class: 'hatch-card' },
      LK.util.h('div', { class: 'hatch-art glow', html: LK.Pet.svg(p.pet, { mood: 'ecstatic' }) }),
      LK.util.h('h2', null, `${p.pet.name} grew up!`), LK.util.h('p', { class: 'lead' }, `${p.pet.name} is now LEGENDARY! 🐉✨`),
      LK.util.h('button', { class: 'btn btn-primary big' }, 'Wow! ✨')));
    document.body.appendChild(card);
  });
  await shot(page, 'evolution');
  await page.evaluate(() => document.querySelector('.overlay').remove());

  // art studio with a drawing
  await page.evaluate(() => LK.UI.go('art'));
  await settle(page, 500);
  const box = await (await page.$('.art-canvas')).boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height * 0.9;
  await page.click('.swatch.rainbow');
  await page.click('.size-btn:nth-child(4)');
  for (const r of [300, 260, 220]) {
    await page.mouse.move(cx - r, cy); await page.mouse.down();
    for (let a = Math.PI; a >= 0; a -= 0.05) await page.mouse.move(cx + Math.cos(a) * r, cy - Math.sin(a) * r);
    await page.mouse.up();
  }
  await page.click('.tool-btn[data-tool="stamp"]');
  await page.click('.size-btn:nth-child(4)');
  for (const [i, x, y] of [[6, 0.12, 0.2], [1, 0.85, 0.25], [4, 0.5, 0.25], [9, 0.3, 0.75], [10, 0.7, 0.78], [3, 0.92, 0.7]]) {
    await page.click(`.stamp-btn:nth-child(${i})`);
    await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
  }
  await page.click('.tool-btn[data-tool="brush"]');
  await shot(page, 'art-studio');

  // ---------- buddy chat (offline AI) ----------
  const say = async (pg, text) => {
    const n = await pg.$$eval('.chat-log .msg.buddy:not(.typing)', (x) => x.length);
    await pg.fill('.chat-text', text); await pg.press('.chat-text', 'Enter');
    await pg.waitForFunction((k) => document.querySelectorAll('.chat-log .msg.buddy:not(.typing)').length > k, n, { timeout: 6000 });
  };
  await page.evaluate(() => LK.UI.go('chat'));
  await page.waitForSelector('.chat-log .msg.buddy');
  for (const q of ['what is 47 + 38', 'how do you spell giraffe', 'Sam has 4 apples and his mom gives him 3 more. How many now?']) await say(page, q);
  await shot(page, 'chat-math');
  for (const q of ['tell me about octopuses', 'what rhymes with cat', 'quiz me on the clock']) await say(page, q);
  await shot(page, 'chat-quiz');
  await page.click('.chat-who');
  await shot(page, 'chat-info');
  await ctx.close();

  // ---------- phone ----------
  const phone = { ...devices['iPhone 13'], deviceScaleFactor: 2 };
  ({ ctx, page } = await open(phone));
  await shot(page, 'phone-home');
  await page.evaluate(() => LK.games.startQuiz('count', { level: 3 }));
  await page.evaluate(() => [...document.querySelectorAll('.count-item')].slice(0, 3).forEach((b) => b.click()));
  await shot(page, 'phone-counting');
  await page.evaluate(() => LK.games.startQuiz('words', { level: 5 }));
  await shot(page, 'phone-words');
  await page.evaluate(() => LK.UI.go('pet'));
  await shot(page, 'phone-buddy');
  await page.evaluate(() => LK.UI.go('shop', { tab: 'back' }));
  await page.click('.opt[data-item="fairy"]');
  await shot(page, 'phone-studio');
  await ctx.close();

  // ---------- a gallery of buddies (README) ----------
  ({ ctx, page } = await open({ viewport: { width: 1200, height: 238 }, deviceScaleFactor: 2 }, true));
  await page.evaluate(() => {
    const L = (o) => Object.assign({ pattern: 'none', patternColor: 'auto', eyes: 'round', eyeColor: 'brown', cheeks: 'blush' }, o);
    const pets = [
      { species: 'cat', color: 'orange', look: L({ pattern: 'stripes', eyes: 'cat', eyeColor: 'green' }), wear: { hat: 'wizard', hand: 'wand' } },
      { species: 'pup', color: 'snow', look: L({ pattern: 'patches', patternColor: 'brown', eyes: 'sparkle', eyeColor: 'blue' }), wear: { neck: 'bandana', hand: 'balloon' } },
      { species: 'bunny', color: 'rainbow', look: L({ eyes: 'lashes', eyeColor: 'purple', cheeks: 'hearts' }), wear: { back: 'fairy', hat: 'flower', fx: 'sparkles' } },
      { species: 'bear', color: 'cocoa', look: L({ eyes: 'button', cheeks: 'freckles' }), wear: { hat: 'chef', hand: 'icecream' } },
      { species: 'dragon', color: 'galaxy', look: L({ pattern: 'stars', patternColor: 'gold', eyes: 'sparkle', eyeColor: 'gold' }), wear: { hat: 'astronaut', back: 'jetpack' } },
      { species: 'unicorn', color: 'mint', look: L({ pattern: 'hearts', patternColor: 'pink', eyes: 'sparkle', eyeColor: 'pink' }), wear: { neck: 'lei', fx: 'lovehearts' } },
    ];
    document.body.innerHTML = '';
    const row = LK.util.h('div', { class: 'gallery-row' }, pets.map((x) => LK.util.h('div', { class: 'gallery-pet', html: LK.Pet.svg(Object.assign({ hatched: true, xp: LK.Pet.xpForLevel(8), name: '' }, x), { mood: 'happy', cls: 'bob' }) })));
    const css = document.createElement('style');
    css.textContent = 'body{margin:0;background:linear-gradient(180deg,#e3f6ff,#fff4e6)} .gallery-row{display:flex;justify-content:center;gap:4px;padding:24px 16px} .gallery-pet{width:190px;height:190px} .pet-svg *{animation:none!important}';
    document.head.appendChild(css);
    document.body.appendChild(row);
  });
  await shot(page, 'buddy-gallery');
  await ctx.close();

  // ---------- Polish ----------
  ({ ctx, page } = await open(desk, false, 'pl'));
  await shot(page, 'pl-home');
  await page.evaluate(() => { LK.Store.active().levels.spell = 6; LK.games.startQuiz('spell'); });
  await page.evaluate(() => { const w = LK.games.currentQuestion.answer; [...document.querySelectorAll('.tile')].find((t) => t.dataset.ch === w[0]).click(); });
  await shot(page, 'pl-spelling');
  await page.evaluate(() => { LK.Store.active().levels.clock = 5; LK.Content.generators.clock = ((o) => (l, r, g) => { let q; do { q = o(l, r, g); } while (q.visual.m !== 30); return q; })(LK.Content.generators.clock); LK.games.startQuiz('clock'); });
  await page.evaluate(() => { const q = LK.games.currentQuestion; [...document.querySelectorAll('.choice')].find((b) => b.dataset.value !== q.answer).click(); });
  await page.waitForTimeout(1100);
  await page.evaluate(() => { const q = LK.games.currentQuestion; [...document.querySelectorAll('.choice:not(:disabled)')].find((b) => b.dataset.value !== q.answer).click(); });
  await shot(page, 'pl-clock-explain');
  await ctx.close();
  ({ ctx, page } = await open(phone, false, 'pl'));
  await shot(page, 'pl-phone-home');
  await page.evaluate(() => LK.games.startQuiz('words', { level: 4 }));
  await shot(page, 'pl-phone-words');
  await page.evaluate(() => LK.UI.go('chat'));
  await page.waitForSelector('.chat-log .msg.buddy');
  for (const q of ['jak sie pisze zolw', 'ile to jest 100 podzielić przez 7']) await say(page, q);
  await shot(page, 'pl-phone-chat');
  await ctx.close();

  await browser.close();
  console.log('Saved to ' + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
