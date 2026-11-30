// End-to-end smoke test: plays through the whole app in a real browser.
// Usage: start a static server in the repo root (e.g. `python3 -m http.server 8765`), then
//        node tests/e2e.js [baseUrl] [screenshotDir]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8765/';
const OUT = process.argv[3] || null;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  let shotN = 0;
  const shot = async (page, name, full) => { if (OUT) await page.waitForTimeout(450); if (OUT) await page.screenshot({ path: `${OUT}/${String(++shotN).padStart(2, '0')}-${name}.png`, fullPage: !!full }); };
  const check = (cond, msg) => { if (!cond) { errors.push('ASSERT: ' + msg); console.log('  ✗', msg); } else console.log('  ✓', msg); };

  async function newPage(viewport) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
    return page;
  }

  /** Answer the current quiz question. right=true picks the answer, false picks a wrong one. */
  async function answer(page, right) {
    const q = await page.evaluate(() => LK.games.currentQuestion);
    if (q.input === 'letters' || (await page.$('.tiles'))) {
      if (right) {
        // type only the letters still missing (some may be locked in after a mistake)
        const missing = await page.evaluate(() => [...document.querySelectorAll('.slot')].map((s) => (s.classList.contains('ok') ? '.' : '?')).join(''));
        for (let i = 0; i < q.answer.length; i++) if (missing[i] === '?') await page.click(`.tile[data-ch="${q.answer[i]}"]:not(.used)`);
        return q;
      }
      // put a wrong letter in the first open slot, then fill the rest with anything
      const pickIdx = await page.evaluate((ans) => {
        const slots = [...document.querySelectorAll('.slot')];
        const i = slots.findIndex((s) => !s.classList.contains('ok'));
        const tiles = [...document.querySelectorAll('.tile')];
        return tiles.findIndex((t) => !t.classList.contains('used') && t.dataset.ch !== ans[i]);
      }, q.answer);
      if (pickIdx < 0) return answer(page, true);
      await (await page.$$('.tile'))[pickIdx].click();
      for (let guard = 0; guard < 20; guard++) {
        const open = await page.evaluate(() => [...document.querySelectorAll('.slot')].some((s) => !s.classList.contains('filled')));
        if (!open) break;
        const t = await page.$('.tile:not(.used)');
        if (!t) break;
        await t.click();
      }
      return q;
    }
    if (await page.$('.keypad')) {
      const v = right ? q.answer : String(Number(q.answer) + 1);
      for (const ch of v) await page.keyboard.press(ch);
      await page.keyboard.press('Enter');
      return q;
    }
    const btns = await page.$$('.choice:not(:disabled)');
    for (const b of btns) {
      const v = await b.getAttribute('data-value');
      if ((v === q.answer) === right) { await b.click(); return q; }
    }
    throw new Error('no clickable choice');
  }

  async function playQuiz(page, pattern) {
    // pattern(i) -> 'right' | 'wrong-right' | 'wrong-wrong'
    for (let i = 0; ; i++) {
      await page.waitForSelector('.q-card', { timeout: 5000 });
      const total = await page.evaluate(() => LK.games.current && LK.games.current.qs.length);
      if (!total) break;
      const mode = pattern(i);
      const idx = await page.evaluate(() => LK.games.current.i);
      if (mode === 'right') { await answer(page, true); }
      else if (mode === 'wrong-right') { await answer(page, false); await page.waitForTimeout(1000); await answer(page, true); }
      else { await answer(page, false); await page.waitForTimeout(1000); await answer(page, false); await page.waitForSelector('.feedback.reveal .btn-primary'); await page.click('.feedback.reveal .btn-primary'); }
      try {
        await page.waitForFunction((n) => !LK.games.current || LK.games.current.i > n, idx, { timeout: 8000 });
      } catch (e) {
        console.log('STUCK', mode, JSON.stringify(await page.evaluate(() => ({ q: LK.games.currentQuestion, att: LK.games.current.attempts, locked: LK.games.current.locked,
          slots: [...document.querySelectorAll('.slot')].map((s) => s.textContent + '|' + s.className), tiles: [...document.querySelectorAll('.tile')].map((t) => t.dataset.ch + (t.disabled ? 'D' : '') + (t.className.includes('used') ? 'U' : '')),
          fb: document.querySelector('.feedback') && document.querySelector('.feedback').textContent }))));
        throw e;
      }
      if (!(await page.evaluate(() => LK.games.current))) { await page.waitForSelector('.results'); break; }
    }
  }

  // ---------------- desktop run ----------------
  console.log('Desktop flow');
  const page = await newPage({ width: 1180, height: 900 });
  await page.goto(BASE + '?nosw');
  await page.waitForSelector('.onboard');
  await shot(page, 'onboard-name');
  check(await page.isDisabled('.onboard-nav .btn-primary'), 'Next is disabled until a name is typed');
  await page.fill('.text-input', 'Maya');
  await page.click('.avatar-btn:nth-child(3)');
  await page.click('.onboard-nav .btn-primary');
  await shot(page, 'onboard-age');
  await page.click('.age-card:nth-child(2)');
  await page.click('.species-btn:nth-child(5)');
  await page.click('.color-dot:nth-child(4)');
  await shot(page, 'onboard-buddy');
  await page.click('.onboard-nav .btn-primary');
  await page.fill('.text-input', 'Sparky');
  await shot(page, 'onboard-petname');
  await page.click('.onboard-nav .btn-primary');
  await page.waitForSelector('.modal');
  await shot(page, 'welcome-modal');
  await page.click('.modal .btn-primary');
  await page.waitForSelector('.home');
  await shot(page, 'home', true);
  check((await page.textContent('.me-chip')).includes('Maya'), 'home shows kid name');

  // daily treasure
  const coinsBefore = Number(await page.textContent('[data-coins]'));
  await page.click('.daily-chest');
  await page.waitForTimeout(300);
  const coinsAfter = Number(await page.textContent('[data-coins]'));
  check(coinsAfter > coinsBefore, `daily treasure gives coins (${coinsBefore} → ${coinsAfter})`);

  // math lesson: perfect → hatch
  await page.click('.act-card:has-text("Math Mania")');
  await page.waitForSelector('.intro');
  await shot(page, 'intro-math');
  await page.click('.btn.huge');
  await page.waitForSelector('.q-card');
  await shot(page, 'math-question');
  await playQuiz(page, () => 'right');
  await page.waitForSelector('.results');
  await page.waitForSelector('.overlay.hatch', { timeout: 8000 });
  await page.waitForSelector('.overlay.hatch .btn-primary:not(.hidden)', { timeout: 8000 });
  await shot(page, 'hatched');
  await page.click('.overlay.hatch .btn-primary');
  await page.waitForTimeout(400);
  await shot(page, 'results-perfect');
  let prof = await page.evaluate(() => LK.Store.active());
  check(prof.pet.hatched, 'pet hatched after first lesson');
  check(prof.levels.math === 4, `perfect round raised math level 3 → ${prof.levels.math}`);
  check(prof.badges.perfect && prof.badges.first && prof.badges.hatch, 'first / perfect / hatch badges awarded');

  // spelling with mixed mistakes
  await page.click('text=🏠 Home');
  await page.click('.act-card:has-text("Spell It!")');
  await page.click('.btn.huge');
  await page.waitForSelector('.tiles');
  await shot(page, 'spelling');
  await playQuiz(page, (i) => (i % 3 === 0 ? 'wrong-wrong' : i % 3 === 1 ? 'wrong-right' : 'right'));
  await page.waitForSelector('.results');
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.stats.spell.rounds === 1, 'spelling round recorded');
  check(prof.levels.spell === 2, `low score lowered spelling level 3 → ${prof.levels.spell}`);
  await page.waitForTimeout(1500);
  await shot(page, 'results-spell');

  // every other quiz activity once, mostly right
  for (const name of ['Counting Garden', 'Word Wizard', 'Pattern Party', 'Clock Quest', 'Shapes & Colors', 'Brain Quiz']) {
    await page.evaluate(() => LK.UI.go('home'));
    await page.click(`.act-card:has-text("${name}")`);
    await page.click('.btn.huge');
    await page.waitForSelector('.q-card');
    await shot(page, 'q-' + name.replace(/\W+/g, ''));
    // use a hint on the first question
    await page.click('.hint-btn');
    await page.waitForTimeout(200);
    await playQuiz(page, (i) => (i === 2 ? 'wrong-right' : 'right'));
    await page.waitForSelector('.results');
  }
  prof = await page.evaluate(() => LK.Store.active());
  check(Object.values(prof.stats).filter((s) => s.rounds > 0).length === 8, 'all 8 quiz activities recorded');

  // number keypad at a high math level
  // each question at level 10 has a 40% chance of the keypad, so play up to three lessons until one shows up
  let sawPad = false;
  for (let lesson = 0; lesson < 3 && !sawPad; lesson++) {
    await page.evaluate(() => { const p = LK.Store.active(); p.levels.math = 10; LK.games.startQuiz('math'); });
    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('.q-card');
      if (await page.$('.keypad')) { if (!sawPad) await shot(page, 'keypad'); sawPad = true; }
      const idx = await page.evaluate(() => LK.games.current.i);
      await answer(page, true);
      await page.waitForFunction((n) => !LK.games.current || LK.games.current.i > n, idx, { timeout: 8000 });
      if (!(await page.evaluate(() => LK.games.current))) break;
    }
  }
  check(sawPad, 'number keypad appears at high levels');

  // memory match: solve using the deck
  await page.evaluate(() => LK.UI.go('home'));
  await page.click('.act-card:has-text("Memory Match")');
  await page.click('.btn.huge');
  await page.waitForSelector('.mem-grid');
  await shot(page, 'memory');
  const deck = await page.evaluate(() => LK.games.current.deck.cards.map((c) => c.pair));
  const byPair = {};
  deck.forEach((p, i) => (byPair[p] = (byPair[p] || []).concat(i)));
  for (const [a, b2] of Object.values(byPair)) {
    await page.click(`.mem-card[data-idx="${a}"]`); await page.click(`.mem-card[data-idx="${b2}"]`); await page.waitForTimeout(320);
  }
  await page.waitForSelector('.results', { timeout: 5000 });
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.badges.memory, 'perfect memory game gives Elephant Memory badge');

  // daily quests: progress is tracked and claimable
  await page.evaluate(() => LK.UI.go('home'));
  await page.waitForSelector('.quests');
  const qs = await page.evaluate(() => LK.Store.quests(LK.Store.active()).list.map((q) => ({ id: q.id, p: q.progress, t: q.target })));
  check(qs.length === 3 && qs[0].id === 'correct' && qs[0].p > 0, `daily quests track progress (${JSON.stringify(qs)})`);
  const coinsQ = await page.evaluate(() => LK.Store.active().coins);
  const claimBtn = await page.$('.quest-claim');
  if (claimBtn) { await claimBtn.click(); await page.waitForTimeout(200); check((await page.evaluate(() => LK.Store.active().coins)) > coinsQ, 'claiming a quest pays coins'); }
  await shot(page, 'quests');

  // lightning round: 60s timer (fast-forwarded), score + best saved
  await page.click('.act-card[data-act="lightning"]');
  await page.click('.btn.huge');
  await page.waitForSelector('.light-card .choice', { timeout: 6000 });
  for (let i = 0; i < 6; i++) {
    const k = await page.evaluate(() => LK.games.currentQuestion.key);
    await answer(page, true);
    await page.waitForFunction((x) => !LK.games.currentQuestion || LK.games.currentQuestion.key !== x, k, { timeout: 4000 });
  }
  await shot(page, 'lightning');
  await page.evaluate(() => { LK.games.current.t0 -= 61000; });
  await page.waitForSelector('.results', { timeout: 5000 });
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.lightning.best >= 6 && prof.stats.lightning.rounds === 1, `lightning round scored ${prof.lightning.best}`);
  await page.waitForTimeout(1200);
  await shot(page, 'lightning-results');

  // pet room: feed, dress up, play, nap
  await page.evaluate(() => { LK.Store.active().coins = 500; LK.Store.active().pet.hunger = 40; LK.UI.go('pet'); });
  await page.waitForSelector('.pet-stage');
  await page.click('.food-btn:nth-child(4)');
  await page.waitForTimeout(800);
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.pet.hunger > 40 && prof.coins === 490, `feeding works (hunger ${prof.pet.hunger}, coins ${prof.coins})`);
  await page.click('.pet-big'); await page.waitForTimeout(200);
  await shot(page, 'pet-room');
  await page.click('.act-btn.play');
  await page.waitForTimeout(1500);
  const soaps = await page.$$('.soap');
  for (const s of soaps.slice(0, 3)) { try { await s.dispatchEvent('pointerdown'); } catch (e) { /* moved */ } }
  await shot(page, 'bubble-game');
  await page.waitForTimeout(9500);
  check((await page.$('.bubble-layer')) === null, 'bubble game ends');
  await page.click('.act-btn.nap');
  await page.waitForSelector('.overlay.nap');
  await shot(page, 'nap');
  await page.click('.overlay.nap .btn');

  // Style Studio: try on, buy, restyle, surprise + undo, photo
  await page.evaluate(() => LK.UI.go('pet'));
  await page.click('.act-btn.wear');
  await page.waitForSelector('.studio-stage');
  check(await page.$eval('.studio-tabs .tab.on', (e) => e.dataset.tab) === 'hat', 'Dress up opens the Style Studio on hats');
  const coinsStudio = await page.evaluate(() => LK.Store.active().coins);
  await page.click('.opt[data-item="party"]');
  check(/Party Hat/.test(await page.textContent('.studio-try')) && (await page.evaluate(() => LK.Store.active().coins)) === coinsStudio
    && !(await page.evaluate(() => LK.Store.active().owned.includes('party'))) && (await page.$('.studio-pet svg')) !== null, 'trying a hat on costs nothing');
  await shot(page, 'studio-try');
  await page.click('.studio-try .btn-buy');
  await page.waitForTimeout(300);
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.owned.includes('party') && prof.pet.wear.hat === 'party' && prof.coins === coinsStudio - 25, 'bought and wearing party hat');
  await page.click('.opt[data-item="crown"]');
  check(/level 8/.test(await page.textContent('.studio-try')) && !(await page.$('.studio-try .btn-buy')), 'a locked item can be tried on but not bought');
  await page.click('.studio-tabs .tab[data-tab="color"]');
  await page.click('.opt[data-color="mint"]');
  await page.click('.opt[data-color="rainbow"]');
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.pet.color === 'mint' && /level 10/.test(await page.textContent('.studio-try')), 'colors change for free; rainbow waits for level 10');
  await page.click('.studio-tabs .tab[data-tab="pattern"]');
  await page.click('.opt[data-pattern="spots"]');
  await page.click('.opt[data-pattern-color="white"]');
  await page.click('.studio-tabs .tab[data-tab="eyes"]');
  await page.click('.opt[data-eyes="sparkle"]');
  await page.click('.opt[data-eye-color="blue"]');
  await page.click('.opt[data-cheeks="hearts"]');
  prof = await page.evaluate(() => LK.Store.active());
  check(JSON.stringify(prof.pet.look) === JSON.stringify({ pattern: 'spots', patternColor: 'white', eyes: 'sparkle', eyeColor: 'blue', cheeks: 'hearts' }), 'pattern, eyes and cheeks are saved');
  check(!!prof.badges.makeover, 'Makeover badge for restyling the buddy');
  const lookBefore = JSON.stringify(await page.evaluate(() => { const pt = LK.Store.active().pet; return [pt.color, pt.look, pt.wear]; }));
  let changed = false;
  for (let i = 0; i < 4 && !changed; i++) {
    await page.click('.surprise-btn');
    changed = JSON.stringify(await page.evaluate(() => { const pt = LK.Store.active().pet; return [pt.color, pt.look, pt.wear]; })) !== lookBefore;
    if (!changed) await page.click('.studio-actions .btn-soft:not(.photo-btn)');
  }
  await page.click('.studio-actions .btn-soft:not(.photo-btn)');
  check(changed && JSON.stringify(await page.evaluate(() => { const pt = LK.Store.active().pet; return [pt.color, pt.look, pt.wear]; })) === lookBefore, 'Surprise me restyles the buddy and Undo puts it back');
  const [photoDl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('.photo-btn')]);
  check(/\.png$/.test(photoDl.suggestedFilename()), `a photo of the buddy is saved (${photoDl.suggestedFilename()})`);
  await page.click('.studio-tabs .tab[data-tab="hat"]');
  await page.click('.opt[data-item="none"]');
  check(await page.evaluate(() => LK.Store.active().pet.wear.hat) === null, '"None" takes the hat off');
  await page.click('.opt[data-item="party"]');
  await page.click('.studio-tabs .tab[data-tab="room"]');
  await shot(page, 'studio-rooms');
  await page.reload();
  await page.waitForFunction(() => window.LK && LK.Store && LK.Store.active());
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.pet.color === 'mint' && prof.pet.look.eyes === 'sparkle' && prof.pet.wear.hat === 'party', 'the new look is still there after a reload');
  await page.evaluate(() => LK.UI.go('home'));

  // badges
  await page.evaluate(() => LK.UI.go('badges'));
  await shot(page, 'badges', true);

  // evolution overlay: push XP over the Kid threshold and finish a lesson
  await page.evaluate(() => { const p = LK.Store.active(); p.pet.xp = LK.Pet.xpForLevel(5) - 2; LK.games.startQuiz('quiz'); });
  await playQuiz(page, () => 'right');
  await page.waitForSelector('.overlay.hatch', { timeout: 8000 });
  await shot(page, 'evolved');
  await page.click('.overlay.hatch .btn-primary');
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.badges.kid, 'Growing Up badge after evolving');

  // parent gate (wrong then right), parent zone
  await page.evaluate(() => LK.UI.go('home'));
  await page.click('.nav-btn:has-text("Grown-ups")');
  await page.waitForSelector('.gate');
  const exp = await page.textContent('.gate .vis-big');
  const [ga, gb] = exp.match(/(\d+) × (\d+)/).slice(1).map(Number);
  await page.keyboard.press('1'); await page.keyboard.press('Enter');
  check(!(await page.$('.parent')), 'wrong gate answer is rejected');
  for (const ch of String(ga * gb)) await page.keyboard.press(ch);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.parent');
  await shot(page, 'parent', true);
  // set time limit, verify break screen
  await page.selectOption('select[aria-label="Daily time limit"]', '10');
  await page.evaluate(() => { const p = LK.Store.active(); p.usage[LK.util.dateStr()] = 11 * 60; LK.UI.go('home'); });
  await page.waitForSelector('.break');
  await shot(page, 'break');
  check(true, 'time limit shows break screen');
  await page.evaluate(() => { const p = LK.Store.active(); p.settings.timeLimit = 0; LK.Store.save(true); });

  // persistence: reload keeps everything
  const before = await page.evaluate(() => JSON.stringify(LK.Store.active().coins));
  await page.reload();
  await page.waitForSelector('.home');
  const after = await page.evaluate(() => JSON.stringify(LK.Store.active().coins));
  check(before === after, 'progress persists after reload');

  // switch language to Polish from the grown-up zone, finish a lesson -> bilingual badge
  await page.evaluate(() => LK.UI.go('gate', { then: 'parent' }));
  const exp2 = await page.textContent('.gate .vis-big');
  const [g1, g2] = exp2.match(/(\d+) × (\d+)/).slice(1).map(Number);
  for (const ch of String(g1 * g2)) await page.keyboard.press(ch);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.parent');
  await page.click('.parent .lang-btn[data-lang="pl"]');
  await page.waitForTimeout(200);
  check((await page.textContent('.p-title')).includes('Strefa rodzica'), 'grown-up zone re-renders in Polish');
  await page.evaluate(() => LK.games.startQuiz('words'));
  await playQuiz(page, () => 'right');
  prof = await page.evaluate(() => LK.Store.active());
  check(prof.badges.bilingual, 'Bilingual badge after lessons in both languages');
  await page.evaluate(() => LK.UI.go('home'));
  check((await page.textContent('.section-title')).includes('Czego chcesz'), 'home is in Polish');
  await page.evaluate(() => LK.Store.setLang('en'));
  await page.evaluate(() => LK.UI.go('home'));

  // buddy chat (offline AI): answers correctly and makes zero network requests
  const chatReqs = [];
  const onReq = (r) => chatReqs.push(r.url());
  page.on('request', onReq);
  await page.click('.talk-btn');
  await page.waitForSelector('.chat-log .msg.buddy');
  const say = async (pg, text, chip) => {
    const n = await pg.$$eval('.chat-log .msg.buddy:not(.typing)', (x) => x.length);
    if (chip) await pg.click(chip); else { await pg.fill('.chat-text', text); await pg.press('.chat-text', 'Enter'); }
    await pg.waitForFunction((k) => document.querySelectorAll('.chat-log .msg.buddy:not(.typing)').length > k, n, { timeout: 6000 });
    return pg.$eval('.chat-log .msg.buddy:not(.typing):last-child .msg-bubble', (e) => e.innerText);
  };
  check((await say(page, 'what is 6 x 7')).includes('42'), 'buddy solves math');
  check((await say(page, 'how do you spell giraffe')) && (await page.$$('.chat-log .msg:last-child .spell-tile')).length === 7, 'buddy spells with letter tiles');
  check(/hat/.test(await say(page, 'what rhymes with cat')), 'buddy finds rhymes');
  check(/legs|8/.test(await say(page, 'how many legs does a spider have')), 'buddy answers from its fact book');
  check(/kind words/.test(await say(page, 'you are stupid')), 'buddy asks for kind words');
  await page.evaluate(() => { LK.Store.active().levels.math = 3; });
  // the right answer is worked out by a fresh offline brain from the question text ("6 + 2 = ?")
  const solve = (txt) => page.evaluate((t) => {
    const r = LK.Brain.createBrain().reply(t, { lang: 'en', kidName: 'A', tier: 2, levels: {}, pet: { name: 'B' } });
    return r.big ? r.big.split('= ').pop() : null;
  }, txt);
  const answerChips = () => page.$$eval('.chip-btn.answer', (els) => els.map((e) => e.textContent));
  // a wrong answer is not accepted and pays nothing
  const right1 = await solve(await say(page, 'quiz me on math'));
  const coinsQuiz0 = await page.evaluate(() => LK.Store.active().coins);
  const wrong = (await answerChips()).find((x) => x !== right1);
  const wrongTxt = wrong ? await say(page, null, `.chip-btn.answer:text-is("${wrong}")`) : '';
  check(!!right1 && /again/i.test(wrongTxt) && (await page.evaluate(() => LK.Store.active().coins)) === coinsQuiz0, 'chat quiz rejects a wrong answer');
  // a right answer on the first try pays coins
  const right2 = await solve(await say(page, 'quiz me on math'));
  const coinsChat = await page.evaluate(() => LK.Store.active().coins);
  const rightTxt = right2 && (await answerChips()).includes(right2) ? await say(page, null, `.chip-btn.answer:text-is("${right2}")`) : '';
  const coinsChatAfter = await page.evaluate(() => LK.Store.active().coins);
  check(!!rightTxt && !/again/i.test(rightTxt) && coinsChatAfter > coinsChat, `chat quiz pays coins for a right answer (coins ${coinsChat} → ${coinsChatAfter})`);
  await shot(page, 'chat');
  page.off('request', onReq);
  check(chatReqs.length === 0, `the chat made zero network requests (${chatReqs.length})`);
  check(await page.evaluate(() => !!document.querySelector('meta[http-equiv="Content-Security-Policy"][content*="connect-src \'none\'"]')), 'page forbids network connections (CSP)');
  await page.evaluate(() => LK.UI.go('home'));

  // art studio
  await page.click('.act-card:has-text("Art Studio")');
  await page.waitForSelector('.art-canvas');
  await page.waitForTimeout(300);
  const box = await (await page.$('.art-canvas')).boundingBox();
  await page.mouse.move(box.x + 50, box.y + 50); await page.mouse.down();
  for (let i = 0; i < 20; i++) await page.mouse.move(box.x + 50 + i * 15, box.y + 50 + Math.sin(i / 3) * 40);
  await page.mouse.up();
  await page.click('.tool-btn:has-text("Stamps")');
  await page.mouse.click(box.x + 300, box.y + 200);
  await page.click('.tool-btn:has-text("Fill")');
  await page.click('.swatch:nth-child(4)');
  await page.click('.tool-btn:has-text("Fill")');
  await page.mouse.click(box.x + 10, box.y + box.height - 10);
  await page.click('.tool-btn:has-text("Trace")');
  await shot(page, 'art');

  // second profile & switching
  await page.evaluate(() => LK.UI.go('welcome'));
  await page.waitForSelector('.profile-grid');
  await shot(page, 'profiles');
  await page.close();

  // ---------------- phone run (young learner) ----------------
  console.log('Phone flow');
  const ctx = await browser.newContext({ ...require('playwright').devices['iPhone 13'] });
  const ph = await ctx.newPage();
  ph.on('pageerror', (e) => errors.push('pageerror(phone): ' + e.message));
  await ph.goto(BASE + '?nosw');
  await ph.waitForSelector('.onboard');
  await ph.click('.lang-btn[data-lang="pl"]');
  check((await ph.textContent('.onboard-card h1')).includes('Cześć'), 'onboarding switches to Polish');
  await ph.fill('.text-input', 'Leo');
  await ph.click('.onboard-nav .btn-primary');
  await ph.click('.age-card:nth-child(1)');
  await ph.click('.onboard-nav .btn-primary');
  await ph.click('.onboard-nav .btn-primary');
  await ph.click('.modal .btn-primary');
  await ph.waitForSelector('.home');
  await shot(ph, 'phone-home', true);
  const sw = await ph.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!sw, 'no horizontal scroll on phone');
  await ph.click('.act-card[data-act="count"]');
  await ph.click('.btn.huge');
  await ph.waitForSelector('.q-card');
  // the youngest level can ask to count a single thing, so tap a second one only if it is there
  await ph.click('.count-item'); if (await ph.$('.count-item:nth-child(2)')) await ph.click('.count-item:nth-child(2)');
  await shot(ph, 'phone-counting');
  await playQuiz(ph, () => 'right');
  await ph.waitForSelector('.overlay.hatch .btn-primary:not(.hidden)', { timeout: 8000 });
  await ph.click('.overlay.hatch .btn-primary');
  await ph.click('.res-btns .btn-soft');
  await ph.click('.act-card[data-act="spell"]');
  await ph.click('.btn.huge');
  await ph.waitForSelector('.tiles');
  await shot(ph, 'phone-spelling');
  await playQuiz(ph, (i) => (i === 1 ? 'wrong-right' : 'right'));
  const phProf = await ph.evaluate(() => LK.Store.active());
  check(phProf.stats.spell.rounds === 1 && phProf.langs.includes('pl'), 'Polish spelling round completed');
  await ph.evaluate(() => LK.UI.go('chat'));
  await ph.waitForSelector('.chat-log .msg.buddy');
  check((await say(ph, 'ile to jest dwanaście podzielić przez cztery')).includes('3'), 'buddy solves math in Polish');
  check(/ŻÓŁW/.test(await say(ph, 'jak sie pisze zolw')), 'buddy restores Polish letters when spelling');
  await shot(ph, 'phone-chat');
  const sw3 = await ph.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!sw3, 'no horizontal scroll in chat on phone');
  await ph.evaluate(() => LK.UI.go('pet'));
  await shot(ph, 'phone-pet', true);
  await ph.evaluate(() => LK.games.startMemory({ level: 10 }));
  await ph.waitForSelector('.mem-grid');
  await shot(ph, 'phone-memory');
  const sw2 = await ph.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!sw2, 'no horizontal scroll in memory (10 pairs) on phone');
  await ctx.close();

  // ---------------- Android app: the page and the native side meet at window.LearnKitAndroid ----------------
  // The real bridge is Java (android/app/src/main/java/.../MainActivity.java); here a stand-in records each call.
  console.log('Android app (simulated native bridge)');
  const actx = await browser.newContext({ ...require('playwright').devices['Pixel 7'] });
  await actx.addInitScript(() => {
    const calls = (window.__bridge = []);
    window.LearnKitAndroid = {
      canSpeak: () => true,
      speak: (text, lang) => { calls.push(['speak', text, lang]); },
      stopSpeaking: () => { calls.push(['stop']); },
      saveFile: (name, mime, b64) => { calls.push(['save', name, mime, b64]); },
    };
  });
  const an = await actx.newPage();
  const outside = [];
  an.on('request', (r) => { if (!r.url().startsWith(BASE)) outside.push(r.url()); });
  an.on('pageerror', (e) => errors.push('pageerror(android): ' + e.message));
  await an.goto(BASE); // no ?nosw: the app itself must skip the offline cache
  await an.waitForFunction(() => window.LK && LK.Store);
  await an.evaluate(() => {
    const p = LK.Store.newProfile('Zośka', 2, '🧑‍🚀', LK.Pet.newPet('cat', 'pink', 'Mruczek'));
    p.pet.hatched = true; LK.Store.addProfile(p); LK.UI.go('home');
  });
  await an.waitForSelector('.home');
  await an.waitForTimeout(600);
  check(await an.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length === 0), 'Android: no offline cache is registered (the files are inside the app)');
  check(await an.evaluate(() => document.fonts.check('600 20px Fredoka')), 'Android: the bundled Fredoka font is used');
  const spoken = await an.evaluate(() => {
    LK.Sound.configure({ sound: true, voice: true });
    window.__bridge.length = 0;
    LK.Sound.speak('Hello Zośka 🐱'); LK.Sound.stopSpeech();
    return { calls: window.__bridge.slice(), can: LK.Sound.canSpeak() };
  });
  const [say1, stop1] = spoken.calls;
  check(spoken.can && say1 && say1[0] === 'speak' && say1[1].trim() === 'Hello Zośka' && /^en/.test(say1[2]) && stop1 && stop1[0] === 'stop', 'Android: read-aloud goes to Android text-to-speech, without emoji');
  // backup: handed over as a file, Polish letters intact
  await an.evaluate(() => { window.__bridge.length = 0; LK.UI.go('parent'); });
  await an.waitForSelector('.screen.parent');
  await an.click('button:has-text("Back up progress")');
  const bk = await an.evaluate(() => window.__bridge.find((c) => c[0] === 'save'));
  const bkData = bk ? JSON.parse(Buffer.from(bk[3], 'base64').toString('utf8')) : null;
  check(bk && /^learnkit-backup-[\d-]+\.json$/.test(bk[1]) && bk[2] === 'application/json' && bkData.profiles.some((x) => x.name === 'Zośka'), 'Android: the backup is saved through the app, Polish letters intact');
  // a drawing: handed over as a PNG
  await an.evaluate(() => { window.__bridge.length = 0; LK.UI.go('home'); });
  await an.click('.act-card[data-act="art"]');
  await an.waitForSelector('.art-canvas');
  await an.click('button:has-text("Save")');
  const pic = await an.evaluate(() => window.__bridge.find((c) => c[0] === 'save'));
  check(pic && /\.png$/.test(pic[1]) && pic[2] === 'image/png' && pic[3].startsWith('iVBORw0KGgo'), 'Android: a drawing is saved through the app as a PNG');
  // the back button: steps out of games and screens, and only leaves the app from home
  await an.evaluate(() => LK.UI.go('home'));
  await an.waitForSelector('.home');
  check((await an.evaluate(() => LKAndroidBack())) === 'exit', 'Android back: on the home screen the app may close');
  await an.evaluate(() => LK.UI.go('pet'));
  check((await an.evaluate(() => LKAndroidBack())) === 'handled' && (await an.evaluate(() => LK.UI.current())) === 'home', 'Android back: another screen goes back home');
  await an.evaluate(() => LK.games.startQuiz('math', { level: 1 }));
  await an.waitForSelector('.q-card');
  check((await an.evaluate(() => LKAndroidBack())) === 'handled' && !!(await an.$('.overlay')), 'Android back: in a lesson it asks before leaving');
  check(outside.length === 0, `Android: nothing was loaded from other servers (${outside.length})`);
  await actx.close();

  await browser.close();
  console.log(errors.length ? '\nFAILURES:\n' + errors.join('\n') : '\nALL E2E CHECKS PASSED');
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
