/* LearnKit – app shell, navigation and screens. */
(function (root) {
  'use strict';
  const LK = root.LK;
  const { h, dateStr, wait, pick, reducedMotion } = LK.util;
  const S = LK.Store, P = LK.Pet;
  const app = document.getElementById('app');

  // ======================================================================
  // UI CORE
  // ======================================================================
  let token = 0, keyHandler = null, leaveFns = [], currentScreen = null, lastInteract = Date.now();
  const UI = {
    profile: () => S.active(),
    show(el, name) {
      leaveFns.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
      leaveFns = []; keyHandler = null; token++;
      currentScreen = name || 'screen';
      document.body.dataset.screen = currentScreen;
      app.textContent = '';
      app.appendChild(el);
      root.scrollTo(0, 0);
      const focusEl = el.querySelector('[autofocus]');
      if (focusEl) setTimeout(() => focusEl.focus(), 60);
    },
    later(fn, ms) { const t = token; return setTimeout(() => { if (t === token) fn(); }, ms); },
    onLeave(fn) { leaveFns.push(fn); },
    setKey(fn) { keyHandler = fn; },
    go(name, params) {
      LK.Sound.stopSpeech();
      const p = S.active();
      if (p && name !== 'parent' && name !== 'gate' && name !== 'welcome' && name !== 'onboard' && name !== 'results' && S.timeLimitReached(p)) name = 'break';
      (SCREENS[name] || SCREENS.home)(params || {});
    },
    current: () => currentScreen,
    refreshCoins() { const p = S.active(); document.querySelectorAll('[data-coins]').forEach((el) => (el.textContent = p ? p.coins : 0)); },
    toast(text, ms) {
      const t = h('div', { class: 'toast', role: 'status' }, text);
      document.body.appendChild(t);
      requestAnimationFrame(() => t.classList.add('show'));
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, ms || 2200);
    },
    modal(o) {
      const prevKey = keyHandler;
      const close = () => { ov.remove(); keyHandler = prevKey; document.removeEventListener('keydown', esc, true); };
      const esc = (e) => { if (e.key === 'Escape' && o.dismissable !== false) { e.stopPropagation(); close(); } };
      const btns = (o.buttons || [{ label: 'OK', cls: 'btn-primary' }]).map((b) => h('button', { class: 'btn ' + (b.cls || 'btn-soft'), onclick: () => { close(); b.onClick && b.onClick(); } }, b.label));
      const card = h('div', { class: 'modal pop-in', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Message' },
        o.icon ? h('div', { class: 'modal-icon' }, o.icon) : null,
        o.title ? h('h2', null, o.title) : null,
        typeof o.body === 'string' ? h('p', null, o.body) : o.body || null,
        h('div', { class: 'modal-btns' }, btns));
      const ov = h('div', { class: 'overlay' }, card);
      ov.addEventListener('click', (e) => { if (e.target === ov && o.dismissable !== false) close(); });
      document.body.appendChild(ov);
      keyHandler = null;
      document.addEventListener('keydown', esc, true);
      setTimeout(() => btns[0] && btns[0].focus(), 50);
      return { close, card };
    },
    confetti(n, fromEl) { confetti(n, fromEl); },
    badgePopup(b) { if (b) badgeQueue.push(b); runBadgeQueue(); },
    petMini(p, opts) {
      opts = opts || {};
      const art = h('div', { class: 'mini-pet', html: P.svg(p.pet) });
      const bubble = h('div', { class: 'bubble' }, opts.text || P.say(p.pet, p.name));
      const el = h('div', { class: 'pet-mini-wrap' + (opts.big ? ' big' : '') }, art, bubble);
      let moodTimer = null;
      return {
        el,
        say(text, mood) {
          bubble.textContent = text;
          bubble.classList.remove('pop-in'); void bubble.offsetWidth; bubble.classList.add('pop-in');
          if (mood && p.pet.hatched) {
            art.innerHTML = P.svg(p.pet, { mood });
            clearTimeout(moodTimer);
            moodTimer = setTimeout(() => { art.innerHTML = P.svg(p.pet); }, 2200);
          }
        },
        cheer() { art.classList.remove('cheer'); void art.offsetWidth; art.classList.add('cheer'); },
      };
    },
  };
  LK.UI = UI;

  document.addEventListener('keydown', (e) => {
    lastInteract = Date.now();
    if (document.querySelector('.overlay')) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (keyHandler) keyHandler(e);
  });
  ['pointerdown', 'touchstart'].forEach((ev) => document.addEventListener(ev, () => { lastInteract = Date.now(); LK.Sound.unlock(); }, { passive: true }));

  // ---------- badge popups ----------
  const badgeQueue = []; let badgeBusy = false;
  async function runBadgeQueue() {
    if (badgeBusy) return; badgeBusy = true;
    while (badgeQueue.length) {
      const b = badgeQueue.shift();
      const el = h('div', { class: 'badge-pop', role: 'status' }, h('div', { class: 'badge-pop-icon' }, b.icon), h('div', null, h('small', null, 'New badge!'), h('b', null, b.name)));
      document.body.appendChild(el);
      LK.Sound.play('levelup');
      requestAnimationFrame(() => el.classList.add('show'));
      await wait(2600);
      el.classList.remove('show');
      await wait(400); el.remove();
    }
    badgeBusy = false;
  }

  // ---------- confetti ----------
  let confCanvas = null, parts = [], confRaf = 0;
  function confetti(n, fromEl) {
    if (reducedMotion()) n = Math.min(n, 8);
    if (!confCanvas) {
      confCanvas = h('canvas', { class: 'confetti', 'aria-hidden': 'true' });
      document.body.appendChild(confCanvas);
    }
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    confCanvas.width = root.innerWidth * dpr; confCanvas.height = root.innerHeight * dpr;
    let ox = root.innerWidth / 2, oy = root.innerHeight / 3;
    if (fromEl && fromEl.getBoundingClientRect) { const r = fromEl.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; }
    const cols = ['#ff5fa8', '#ffd34d', '#4d96ff', '#6bcb77', '#b47cff', '#ff8a5b'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 7;
      parts.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, r: 4 + Math.random() * 5, c: pick(cols), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 70 + Math.random() * 40, sh: Math.random() < 0.5 });
    }
    if (!confRaf) confRaf = requestAnimationFrame(stepConf);
  }
  function stepConf() {
    const c = confCanvas.getContext('2d'), dpr = confCanvas.width / root.innerWidth;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, root.innerWidth, root.innerHeight);
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.vy += 0.25; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, p.life / 30); c.fillStyle = p.c;
      if (p.sh) c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { c.beginPath(); c.arc(0, 0, p.r / 1.4, 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
    if (parts.length) confRaf = requestAnimationFrame(stepConf); else { confRaf = 0; c.clearRect(0, 0, root.innerWidth, root.innerHeight); }
  }

  // ======================================================================
  // SHARED PIECES
  // ======================================================================
  function topBar(p, opts) {
    opts = opts || {};
    return h('header', { class: 'topbar' },
      opts.back ? h('button', { class: 'icon-btn', 'aria-label': 'Back', onclick: () => UI.go(opts.back) }, '←') : null,
      h('button', { class: 'me-chip', 'aria-label': 'Switch learner', onclick: () => UI.go('welcome') }, h('span', { class: 'avatar' }, p.avatar), h('span', { class: 'me-name' }, p.name)),
      h('div', { class: 'spacer' }),
      h('div', { class: 'stat-chip streak', title: 'Days in a row' }, '🔥 ', h('b', null, String(p.streak.count))),
      h('div', { class: 'stat-chip stars', title: 'Stars' }, '⭐ ', h('b', null, String(p.totalStars))),
      h('div', { class: 'stat-chip coins', title: 'Coins' }, '🪙 ', h('b', { 'data-coins': '' }, String(p.coins))));
  }
  function bottomNav(active) {
    const items = [['home', '🏠', 'Learn'], ['pet', '🐾', 'Buddy'], ['shop', '🛍️', 'Shop'], ['badges', '🏅', 'Badges'], ['gate', '👪', 'Grown-ups']];
    return h('nav', { class: 'bottom-nav', 'aria-label': 'Main' }, items.map(([id, ic, label]) =>
      h('button', { class: 'nav-btn' + (active === id ? ' on' : ''), 'aria-current': active === id ? 'page' : null, onclick: () => { LK.Sound.play('tap'); UI.go(id, id === 'gate' ? { then: 'parent' } : null); } }, h('span', { class: 'nav-ic' }, ic), h('span', null, label))));
  }
  function bar(label, val, cls) {
    return h('div', { class: 'need ' + cls }, h('span', { class: 'need-label' }, label), h('div', { class: 'need-track' }, h('div', { class: 'need-fill', style: { width: Math.round(val) + '%' } })));
  }
  function starsRow(n, max) { return h('span', { class: 'stars-row', 'aria-label': `${n} of ${max || 3} stars` }, Array.from({ length: max || 3 }, (_, i) => h('span', { class: i < n ? 'on' : '' }, '★'))); }

  const LEVEL_INFO = {
    math: ['Adding to 5', 'Adding to 10', 'Add & take away to 10', 'Add & take away to 20', 'Up to 50 + comparing', 'Up to 100 + ×2 ×5 ×10', 'Times tables + missing numbers', 'Times & dividing', 'Bigger numbers & ÷', 'Brackets & big times'],
    count: ['Count to 5', 'Count to 7', 'Count to 10', 'Count to 12', 'Count one kind', 'Count to 20', 'Equal groups', 'Bigger groups', 'Groups & how many more', 'Counting champion'],
    spell: ['3 letters with helper', '3 letters with helper', '3–4 letters', '4 letters', '4–5 letters', '5 letters', '5–6 letters', '6–7 letters', '7–8 letters', 'Giant words!'],
    words: ['Letters & ABC', 'Letters & ABC', 'First letters & rhymes', 'Missing letters & rhymes', 'Rhymes, opposites & vowels', 'Rhymes, opposites & vowels', 'Opposites & ABC order', 'Same meanings & ABC order', 'Plurals & same meanings', 'Word master'],
    patterns: ['AB patterns', 'AB patterns', 'Tricky shape patterns', 'Tricky shape patterns', 'Count by 1s, 2s, 5s, 10s', 'Count up & back', 'Doubling & zig-zags', 'Doubling & zig-zags', 'Squares & Fibonacci', 'Pattern genius'],
    clock: ["O'clock", "O'clock", "O'clock", 'Half past', 'Half past', 'Quarter past & to', 'Quarter past & to', '5-minute times', '5-minute times', 'Any time + time later'],
    shapes: ['Colors & shapes', 'Colors & shapes', 'More shapes', 'More shapes', 'Sides & color mixing', 'Sides & color mixing', '3D shapes', '3D shapes', 'Sides, corners & 3D', 'Shape master'],
    quiz: ['Everyday science', 'Everyday science', 'Everyday science', 'Animals & space', 'Animals & space', 'Animals & space', 'Science & world', 'Science & world', 'Science & world', 'Science & world'],
    memory: ['3 pairs', '3 pairs', '4 pairs', '4 pairs', '6 pairs: picture ↔ word', '6 pairs', '6 pairs: picture ↔ word', '8 pairs: sums', '8 pairs: sums & times', '10 pairs: sums & times'],
  };

  // ======================================================================
  // SCREENS
  // ======================================================================
  const SCREENS = {};

  // ---------- welcome / profile picker ----------
  SCREENS.welcome = () => {
    const profiles = S.data.profiles;
    if (!profiles.length) return SCREENS.onboard({});
    const cards = profiles.map((p) => {
      P.tick(p.pet);
      return h('button', { class: 'profile-card', onclick: () => { LK.Sound.play('pop'); selectProfile(p.id); } },
        h('div', { class: 'profile-pet', html: P.svg(p.pet) }),
        h('div', { class: 'profile-name' }, h('span', { class: 'avatar' }, p.avatar), ' ', p.name),
        h('div', { class: 'profile-sub' }, `${S.TIERS[p.tier].name} · ${p.pet.name}`));
    });
    UI.show(h('div', { class: 'screen welcome' },
      h('div', { class: 'logo-big' }, h('span', null, 'Learn'), h('span', { class: 'logo-kit' }, 'Kit')),
      h('h1', { class: 'center' }, 'Who\'s learning today?'),
      h('div', { class: 'profile-grid' }, cards,
        profiles.length < 6 ? h('button', { class: 'profile-card add', onclick: () => UI.go('gate', { then: 'onboard', reason: 'add a new learner' }) }, h('div', { class: 'plus' }, '+'), h('div', { class: 'profile-name' }, 'Add learner')) : null)), 'welcome');
  };

  function selectProfile(id) {
    S.setActive(id);
    const p = S.active();
    LK.Sound.configure(p.settings);
    const got = S.checkIn(p);
    UI.go('home');
    got.forEach((b) => UI.badgePopup(b));
  }

  // ---------- onboarding ----------
  SCREENS.onboard = (params) => {
    const st = { step: 0, name: '', avatar: S.AVATARS[0], tier: 0, species: 'cat', color: 'pink', petName: '' };
    const first = !S.data.profiles.length;
    render();
    function render() {
      const steps = [stepName, stepAge, stepBuddy, stepPetName];
      const dots = h('div', { class: 'dots' }, steps.map((_, i) => h('span', { class: i === st.step ? 'on' : i < st.step ? 'done' : '' })));
      const body = steps[st.step]();
      const back = st.step > 0 ? h('button', { class: 'btn btn-soft', onclick: () => { st.step--; render(); } }, '← Back')
        : !first ? h('button', { class: 'btn btn-soft', onclick: () => UI.go('welcome') }, 'Cancel') : h('span');
      UI.show(h('div', { class: 'screen onboard' },
        first && st.step === 0 ? h('div', { class: 'logo-big' }, h('span', null, 'Learn'), h('span', { class: 'logo-kit' }, 'Kit')) : null,
        dots, h('div', { class: 'onboard-card slide-in' }, body.content),
        h('div', { class: 'onboard-nav' }, back, body.next)), 'onboard');
    }
    function nextBtn(label, ok, fn) {
      return h('button', { class: 'btn btn-primary big', disabled: !ok, onclick: () => { LK.Sound.play('pop'); fn ? fn() : (st.step++, render()); } }, label);
    }
    function stepName() {
      const input = h('input', { class: 'text-input', type: 'text', maxlength: '16', placeholder: 'Type your name', value: st.name, autofocus: true, 'aria-label': 'Your name', autocomplete: 'off', spellcheck: 'false' });
      const nb = nextBtn('Next →', st.name.trim().length > 0);
      input.addEventListener('input', () => { st.name = input.value; nb.disabled = !st.name.trim(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && st.name.trim()) nb.click(); });
      const avs = S.AVATARS.map((a) => {
        const b = h('button', { class: 'avatar-btn' + (a === st.avatar ? ' on' : ''), 'aria-label': 'avatar ' + a, onclick: () => { st.avatar = a; avs.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('tap'); } }, a);
        return b;
      });
      return {
        content: [h('h1', null, 'Hi there! 👋'), h('p', { class: 'lead' }, 'What\'s your name?'), input, h('p', { class: 'lead small' }, 'Pick your picture:'), h('div', { class: 'avatar-grid' }, avs)],
        next: nb,
      };
    }
    function stepAge() {
      const opts = [1, 2, 3].map((t) => {
        const T = S.TIERS[t];
        return h('button', { class: 'age-card' + (st.tier === t ? ' on' : ''), onclick: () => { st.tier = t; LK.Sound.play('pop'); st.step++; render(); } },
          h('div', { class: 'age-emoji' }, ['🐣', '🚀', '🏆'][t - 1]), h('b', null, `Ages ${T.ages}`), h('span', null, T.name));
      });
      return { content: [h('h1', null, `Nice to meet you, ${st.name.trim()}!`), h('p', { class: 'lead' }, 'How old are you?'), h('div', { class: 'age-grid' }, opts), h('p', { class: 'hint-text' }, 'Don\'t worry — the games get easier or harder by themselves as you play!')], next: nextBtn('Next →', !!st.tier) };
    }
    function stepBuddy() {
      const preview = h('div', { class: 'buddy-preview' });
      const draw = () => { preview.innerHTML = P.svg({ species: st.species, color: st.color, hatched: true, xp: 500, wear: {}, hunger: 90, fun: 90, energy: 90 }, { mood: 'ecstatic', cls: 'bob' }); };
      const sp = Object.entries(P.SPECIES).map(([id, s]) => {
        const b = h('button', { class: 'species-btn' + (st.species === id ? ' on' : ''), onclick: () => { st.species = id; sp.forEach((x) => x.classList.remove('on')); b.classList.add('on'); draw(); LK.Sound.play('boing'); } },
          h('div', { class: 'species-art', html: P.svg({ species: id, color: st.color, hatched: true, xp: 0, wear: {}, hunger: 90, fun: 90, energy: 90 }, { mood: 'happy' }) }), h('span', null, s.name));
        return b;
      });
      const cols = Object.entries(P.COLORS).map(([id, hex]) => {
        const b = h('button', { class: 'color-dot' + (st.color === id ? ' on' : ''), style: { background: hex }, 'aria-label': id, onclick: () => {
          st.color = id; cols.forEach((x) => x.classList.remove('on')); b.classList.add('on'); draw(); LK.Sound.play('tap');
          sp.forEach((x, i) => { const sid = Object.keys(P.SPECIES)[i]; x.firstChild.innerHTML = P.svg({ species: sid, color: id, hatched: true, xp: 0, wear: {}, hunger: 90, fun: 90, energy: 90 }, { mood: 'happy' }); });
        } });
        return b;
      });
      draw();
      return { content: [h('h1', null, 'Choose your learning buddy!'), h('p', { class: 'lead small' }, 'Your buddy grows up as you learn.'), preview, h('div', { class: 'species-grid' }, sp), h('div', { class: 'color-row' }, cols)], next: nextBtn('Next →', true) };
    }
    function stepPetName() {
      if (!st.petName) st.petName = pick(P.NAME_IDEAS);
      const input = h('input', { class: 'text-input', type: 'text', maxlength: '14', value: st.petName, autofocus: true, 'aria-label': 'Buddy name', autocomplete: 'off', spellcheck: 'false' });
      const nb = nextBtn('Let\'s go! 🎉', true, create);
      input.addEventListener('input', () => { st.petName = input.value; nb.disabled = !st.petName.trim(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && st.petName.trim()) nb.click(); });
      const ideas = P.NAME_IDEAS.slice().sort(() => Math.random() - 0.5).slice(0, 6).map((n) => h('button', { class: 'chip', onclick: () => { st.petName = n; input.value = n; nb.disabled = false; LK.Sound.play('tap'); } }, n));
      return {
        content: [h('div', { class: 'buddy-preview small', html: P.svg({ species: st.species, color: st.color, hatched: false, hatchProgress: 0 }, { cls: 'wobble' }) }),
          h('h1', null, 'Name your buddy'), h('p', { class: 'lead small' }, 'Your buddy is still inside its egg! Finish your first lesson to help it hatch. 🥚'),
          input, h('div', { class: 'chip-row' }, h('span', { class: 'hint-text' }, 'Ideas:'), ideas)],
        next: nb,
      };
    }
    function create() {
      const pet = P.newPet(st.species, st.color, st.petName.trim().slice(0, 14) || 'Buddy');
      const p = S.newProfile(st.name.trim(), st.tier || 2, st.avatar, pet);
      S.addProfile(p);
      LK.Sound.configure(p.settings);
      S.checkIn(p);
      UI.go('home');
      UI.confetti(60);
      LK.Sound.play('levelup');
      setTimeout(() => UI.modal({ icon: '🥚', title: `Welcome, ${p.name}!`, body: `${pet.name} is waiting inside the egg. Pick any game and finish a lesson to hatch your buddy!`, buttons: [{ label: 'Let\'s learn!', cls: 'btn-primary' }] }), 400);
    }
  };

  // ---------- home ----------
  SCREENS.home = () => {
    const p = S.active(); if (!p) return SCREENS.welcome();
    P.tick(p.pet);
    const buddy = UI.petMini(p, { big: true });
    buddy.el.classList.add('home-buddy');
    buddy.el.addEventListener('click', () => UI.go('pet'));
    const petCard = h('section', { class: 'pet-card room-' + p.pet.room },
      buddy.el,
      h('div', { class: 'pet-card-info' },
        h('div', { class: 'pet-card-name' }, p.pet.name, h('small', null, ` · ${P.stageFor(p.pet).name}${p.pet.hatched ? ' · Lv ' + P.levelFromXp(p.pet.xp) : ''}`)),
        p.pet.hatched ? h('div', { class: 'needs' }, bar('🍎', p.pet.hunger, 'food'), bar('😊', p.pet.fun, 'fun'), bar('⚡', p.pet.energy, 'energy')) : h('div', { class: 'egg-hint' }, 'Finish a lesson to hatch me!'),
        h('button', { class: 'btn btn-soft small', onclick: () => UI.go('pet') }, p.pet.hatched ? 'Visit ' + p.pet.name + ' →' : 'See my egg →')));

    const extras = [];
    if (S.canClaimDaily(p)) {
      const chest = h('button', { class: 'daily-chest wiggle' }, h('span', { class: 'chest-ic' }, '🎁'), h('div', null, h('b', null, 'Daily treasure!'), h('small', null, `Tap to open · ${p.streak.count} day${p.streak.count === 1 ? '' : 's'} in a row`)));
      chest.addEventListener('click', () => {
        const amt = S.claimDaily(p);
        LK.Sound.play('coin'); UI.confetti(50, chest);
        chest.classList.remove('wiggle'); chest.classList.add('opened');
        chest.textContent = ''; chest.append(h('span', { class: 'chest-ic' }, '✨'), h('div', null, h('b', null, `+${amt} coins!`), h('small', null, 'Come back tomorrow for more')));
        chest.disabled = true;
        S.checkCoins(p, []); UI.refreshCoins();
      });
      extras.push(chest);
    }
    const dc = S.dailyChallenge(p);
    const dDone = p.daily.done === dateStr();
    extras.push(h('button', { class: 'daily-challenge' + (dDone ? ' done' : ''), style: { '--act': dc.color }, onclick: () => UI.go('intro', { id: dc.id }) },
      h('span', { class: 'dc-ic' }, dc.icon), h('div', null, h('small', null, '🎯 Today\'s challenge'), h('b', null, dc.name), h('small', null, dDone ? 'Completed! ✓' : 'Double coins today!'))));

    const order = S.ACTIVITIES.slice().sort((a, b) => (b.ages.includes(p.tier) ? 1 : 0) - (a.ages.includes(p.tier) ? 1 : 0));
    const grid = h('div', { class: 'act-grid' }, order.map((a, i) => {
      const lvl = p.levels[a.id];
      return h('button', { class: 'act-card pop-in', style: { '--act': a.color, animationDelay: i * 35 + 'ms' }, onclick: () => { LK.Sound.play('pop'); UI.go(a.kind === 'art' ? 'art' : 'intro', { id: a.id }); } },
        h('span', { class: 'act-ic' }, a.icon),
        h('b', null, a.name),
        h('small', null, a.blurb),
        a.kind !== 'art' ? h('div', { class: 'act-meta' }, h('span', { class: 'lvl-chip' }, 'Lv ' + lvl), starsRow(p.stats[a.id].bestStars)) : h('div', { class: 'act-meta' }, h('span', { class: 'lvl-chip' }, 'Free play')));
    }));

    UI.show(h('div', { class: 'screen home' }, topBar(p), h('main', { class: 'content' },
      h('h1', { class: 'greet' }, greeting(p)), petCard, h('div', { class: 'extras' }, extras),
      h('h2', { class: 'section-title' }, 'What do you want to learn?'), grid), bottomNav('home')), 'home');
    UI.setKey(null);
  };
  function greeting(p) {
    const hr = new Date().getHours();
    const part = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    return `${part}, ${p.name}! ${hr < 18 ? '☀️' : '🌙'}`;
  }

  // ---------- activity intro / level picker ----------
  SCREENS.intro = ({ id }) => {
    const p = S.active(); const a = S.activity(id);
    if (!a) return UI.go('home');
    let level = p.levels[id];
    const lvlNum = h('div', { class: 'lvl-num' }, String(level));
    const lvlInfo = h('div', { class: 'lvl-info' }, LEVEL_INFO[id] ? LEVEL_INFO[id][level - 1] : '');
    const dots = h('div', { class: 'lvl-dots' }, Array.from({ length: 10 }, (_, i) => h('span', { class: i < level ? 'on' : '' })));
    const setL = (d) => {
      level = Math.max(1, Math.min(10, level + d));
      p.levels[id] = level; S.save();
      lvlNum.textContent = level; lvlInfo.textContent = LEVEL_INFO[id] ? LEVEL_INFO[id][level - 1] : '';
      [...dots.children].forEach((s, i) => s.classList.toggle('on', i < level));
      minus.disabled = level <= 1; plus.disabled = level >= 10;
      LK.Sound.play('tap');
    };
    const minus = h('button', { class: 'round-btn', 'aria-label': 'Easier', disabled: level <= 1, onclick: () => setL(-1) }, '−');
    const plus = h('button', { class: 'round-btn', 'aria-label': 'Harder', disabled: level >= 10, onclick: () => setL(1) }, '+');
    const st = p.stats[id];
    const acc = st.total ? Math.round((st.correct / st.total) * 100) : null;
    const isDaily = S.dailyChallenge(p).id === id && p.daily.done !== dateStr();
    const start = () => { if (S.timeLimitReached(p)) return UI.go('break'); LK.Sound.play('whoosh'); a.kind === 'memory' ? LK.games.startMemory({ level }) : LK.games.startQuiz(id, { level }); };
    const buddy = UI.petMini(p, { text: p.pet.hatched ? `Let's do ${a.name}! I believe in you!` : `Finish this lesson to hatch me! 🥚` });
    UI.show(h('div', { class: 'screen intro', style: { '--act': a.color } }, topBar(p, { back: 'home' }),
      h('main', { class: 'content' },
        h('div', { class: 'intro-card pop-in' },
          h('div', { class: 'intro-ic' }, a.icon), h('h1', null, a.name), h('p', { class: 'lead' }, a.blurb),
          isDaily ? h('div', { class: 'daily-tag' }, '🎯 Daily challenge — double coins!') : null,
          h('div', { class: 'lvl-picker' }, minus, h('div', { class: 'lvl-center' }, h('small', null, 'LEVEL'), lvlNum), plus),
          dots, lvlInfo,
          p.settings.autoLevel ? h('p', { class: 'hint-text' }, '✨ Levels go up automatically when you do great!') : null,
          h('button', { class: 'btn btn-primary huge', autofocus: true, onclick: start }, '▶ Start!'),
          st.rounds ? h('p', { class: 'hint-text' }, `Played ${st.rounds}× · ${a.kind === 'memory' ? 'best ' : 'accuracy ' + acc + '% · best '}`, starsRow(st.bestStars)) : null),
        buddy.el)), 'intro');
    UI.setKey((e) => { if (e.key === 'Enter') start(); else if (e.key === '+' || e.key === 'ArrowRight') setL(1); else if (e.key === '-' || e.key === 'ArrowLeft') setL(-1); });
  };

  SCREENS.art = () => LK.games.startArt();

  // ---------- results ----------
  SCREENS.results = ({ act, summary, correct, total, level, memory }) => {
    const p = S.active();
    const s = summary;
    const title = s.stars === 3 ? 'Amazing! 🌟' : s.stars === 2 ? 'Great job! 🎉' : s.stars === 1 ? 'Good try! 👍' : 'Keep practicing! 💪';
    const starEls = [0, 1, 2].map((i) => h('span', { class: 'big-star' + (i < s.stars ? ' on' : '') }, '★'));
    const lines = [];
    if (memory) lines.push(`You found all ${total} pairs in ${memory.moves} moves!`);
    else lines.push(`You got ${correct} of ${total} right on the first try!`);
    const info = [];
    if (s.levelChange > 0) info.push(h('div', { class: 'res-pill up' }, `⬆️ Level up! ${act.name} is now level ${s.newLevel}`));
    else if (s.levelChange < 0) info.push(h('div', { class: 'res-pill down' }, `Let's practice a bit more at level ${s.newLevel}`));
    if (s.isDaily) info.push(h('div', { class: 'res-pill daily' }, '🎯 Daily challenge complete — double coins!'));
    if (s.petLevelUp) info.push(h('div', { class: 'res-pill pet' }, `🐾 ${p.pet.name} reached level ${s.petLevelUp}!`));

    const coinEl = h('div', { class: 'res-coins' }, '+', h('b', null, '0'), ' 🪙');
    const buddy = UI.petMini(p, { text: s.stars >= 2 ? `You're amazing, ${p.name}!` : 'We\'ll get better together!' });
    const replay = () => (S.timeLimitReached(p) ? UI.go('break') : act.kind === 'memory' ? LK.games.startMemory() : LK.games.startQuiz(act.id));
    UI.show(h('div', { class: 'screen results', style: { '--act': act.color } },
      h('main', { class: 'content' },
        h('div', { class: 'res-card pop-in' },
          h('div', { class: 'res-ic' }, act.icon),
          h('h1', null, title), h('div', { class: 'big-stars' }, starEls),
          lines.map((l) => h('p', { class: 'lead' }, l)), coinEl, info,
          h('div', { class: 'res-btns' },
            h('button', { class: 'btn btn-primary big', autofocus: true, onclick: replay }, '🔁 Play again'),
            h('button', { class: 'btn btn-soft big', onclick: () => UI.go('home') }, '🏠 Home'),
            p.pet.hatched ? h('button', { class: 'btn btn-soft big', onclick: () => UI.go('pet') }, `🐾 ${p.pet.name}`) : null)),
        buddy.el)), 'results');
    UI.setKey((e) => { if (e.key === 'Enter') replay(); });

    // animate stars, coins, then overlays
    (async () => {
      const t = token;
      for (let i = 0; i < s.stars; i++) { await wait(380); if (t !== token) return; starEls[i].classList.add('pop'); LK.Sound.play('pop'); }
      if (s.stars === 3) UI.confetti(80);
      const steps = 20;
      for (let i = 1; i <= steps; i++) { await wait(30); if (t !== token) return; coinEl.querySelector('b').textContent = Math.round((s.coins * i) / steps); }
      LK.Sound.play('coin');
      if (s.stars >= 2) buddy.cheer();
      await wait(500); if (t !== token) return;
      if (s.hatchedNow) await hatchOverlay(p);
      else if (s.evolved) await evolveOverlay(p, s.evolved);
      s.badges.forEach((b) => UI.badgePopup(b));
      if (t === token) buddy.el.querySelector('.mini-pet').innerHTML = P.svg(p.pet, { mood: 'ecstatic' });
    })();
  };

  function hatchOverlay(p) {
    return new Promise((resolve) => {
      const art = h('div', { class: 'hatch-art', html: P.svg(Object.assign({}, p.pet, { hatched: false, hatchProgress: 0 }), { cls: 'wobble' }) });
      const msg = h('h2', null, 'Something is happening…');
      const btn = h('button', { class: 'btn btn-primary big hidden' }, 'Hooray! 🎉');
      const ov = h('div', { class: 'overlay hatch' }, h('div', { class: 'hatch-card' }, art, msg, btn));
      document.body.appendChild(ov);
      (async () => {
        for (let i = 1; i <= 3; i++) {
          await wait(700);
          art.innerHTML = P.svg(Object.assign({}, p.pet, { hatched: false, hatchProgress: i }), { cls: 'wobble fast' });
          LK.Sound.play('tap');
        }
        await wait(600);
        art.classList.add('flash');
        LK.Sound.play('hatch');
        await wait(300);
        art.innerHTML = P.svg(p.pet, { mood: 'ecstatic', cls: 'born' });
        msg.textContent = `Meet ${p.pet.name}! 🐣`;
        msg.after(h('p', { class: 'lead' }, `${p.pet.name} hatched! Feed, play and learn together to help ${p.pet.name} grow.`));
        UI.confetti(120);
        btn.classList.remove('hidden'); btn.focus();
      })();
      btn.addEventListener('click', () => { ov.remove(); resolve(); });
    });
  }
  function evolveOverlay(p, stageId) {
    return new Promise((resolve) => {
      const st = P.STAGES.find((s) => s.id === stageId);
      const art = h('div', { class: 'hatch-art glow', html: P.svg(p.pet, { mood: 'ecstatic', cls: 'born' }) });
      const btn = h('button', { class: 'btn btn-primary big' }, 'Wow! ✨');
      const ov = h('div', { class: 'overlay hatch' }, h('div', { class: 'hatch-card' }, art, h('h2', null, `${p.pet.name} grew up!`), h('p', { class: 'lead' }, `${p.pet.name} is now ${st.name === 'Kid' ? 'a Kid' : st.name === 'Grown-up' ? 'a Grown-up' : 'LEGENDARY'}! ${stageId === 'legend' ? '🐉✨' : '🌟'}`), btn));
      document.body.appendChild(ov);
      LK.Sound.play('levelup'); UI.confetti(120);
      btn.focus();
      btn.addEventListener('click', () => { ov.remove(); resolve(); });
    });
  }

  // ---------- pet room ----------
  SCREENS.pet = () => {
    const p = S.active(); const pet = p.pet;
    P.tick(pet);
    const art = h('button', { class: 'pet-big', 'aria-label': 'Pet your buddy', html: P.svg(pet, { cls: 'bob' }) });
    const bubble = h('div', { class: 'bubble big' }, P.say(pet, p.name));
    const stage = h('div', { class: 'pet-stage room-' + pet.room }, h('div', { class: 'room-deco' }), bubble, art);
    const needs = h('div', { class: 'needs big' });
    const info = h('div', { class: 'pet-info' });
    const say = (t) => { bubble.textContent = t; bubble.classList.remove('pop-in'); void bubble.offsetWidth; bubble.classList.add('pop-in'); };
    const redraw = (mood) => { art.innerHTML = P.svg(pet, { cls: 'bob', mood }); drawNeeds(); };
    function drawNeeds() {
      needs.textContent = '';
      if (pet.hatched) needs.append(bar('🍎 Food', pet.hunger, 'food'), bar('😊 Fun', pet.fun, 'fun'), bar('⚡ Energy', pet.energy, 'energy'));
      info.textContent = '';
      const lvl = P.levelFromXp(pet.xp), cur = P.xpForLevel(lvl), nxt = P.xpForLevel(lvl + 1);
      const ns = P.nextStage(pet);
      info.append(
        h('div', { class: 'pet-title' }, h('b', null, pet.name), h('button', { class: 'icon-btn small', 'aria-label': 'Rename buddy', onclick: rename }, '✏️')),
        h('div', { class: 'pet-sub' }, `${P.SPECIES[pet.species].name} · ${P.stageFor(pet).name}${pet.hatched ? ' · Level ' + lvl : ''}`),
        pet.hatched ? h('div', { class: 'xp' }, h('div', { class: 'xp-track' }, h('div', { class: 'xp-fill', style: { width: Math.round(((pet.xp - cur) / (nxt - cur)) * 100) + '%' } })), h('small', null, `${pet.xp - cur} / ${nxt - cur} XP · learn to earn XP!`)) : h('p', { class: 'hint-text' }, 'Finish any lesson to hatch your egg! 🥚'),
        ns && pet.hatched ? h('small', { class: 'hint-text' }, `Grows into ${ns.name} at level ${ns.min}`) : null);
    }
    drawNeeds();

    let lastPet = 0;
    art.addEventListener('click', (e) => {
      const now = Date.now();
      if (!pet.hatched) { LK.Sound.play('tap'); art.classList.remove('shake'); void art.offsetWidth; art.classList.add('shake'); say(P.say(pet, p.name, 'egg')); return; }
      if (pet.sleepingUntil > now) { say('Shh… zzz…'); return; }
      floatAt(stage, e, pick(['💖', '💕', '✨', '💗']));
      if (now - lastPet < 500) return;
      lastPet = now;
      pet.fun = Math.min(100, pet.fun + 1.5); S.save();
      LK.Sound.play('giggle'); say(P.say(pet, p.name, 'pet')); redraw('ecstatic');
      UI.later(() => redraw(), 1500);
    });

    // actions
    const tray = h('div', { class: 'tray' });
    const showFood = () => {
      tray.textContent = '';
      tray.append(h('div', { class: 'tray-title' }, '🍽️ Snack time! Pick a food:'), h('div', { class: 'tray-items' }, S.FOOD.map((f) => {
        const b = h('button', { class: 'food-btn' + (p.coins < f.price ? ' poor' : '') }, h('span', { class: 'food-ic' }, f.icon), h('small', null, f.name), h('span', { class: 'price' }, `🪙 ${f.price}`));
        b.addEventListener('click', () => {
          const r = S.feed(p, f.id);
          if (!r.ok) {
            LK.Sound.play('wrong');
            say(r.reason === 'full' ? P.say(pet, p.name, 'full') : r.reason === 'coins' ? 'We need more coins! Let\'s learn to earn some! 🪙' : 'I\'m still in my egg!');
            return;
          }
          flyFood(b, art, f.icon);
          UI.later(() => { LK.Sound.play('nom'); say(P.say(pet, p.name, 'fed')); redraw('ecstatic'); UI.refreshCoins(); r.badges.forEach((x) => UI.badgePopup(x)); UI.later(() => redraw(), 1600); }, 600);
        });
        return b;
      })));
    };
    const showWardrobe = () => {
      tray.textContent = '';
      const owned = S.SHOP.filter((it) => p.owned.includes(it.id));
      const items = owned.map((it) => {
        const on = it.slot === 'room' ? pet.room === it.id : pet.wear[it.slot] === it.id;
        const b = h('button', { class: 'wear-btn' + (on ? ' on' : '') }, h('span', { class: 'food-ic' }, it.icon), h('small', null, it.name));
        b.addEventListener('click', () => {
          const got = [];
          S.equip(p, it.id, got);
          LK.Sound.play('pop');
          stage.className = 'pet-stage room-' + pet.room;
          redraw('ecstatic'); showWardrobe();
          got.forEach((x) => UI.badgePopup(x));
          say(it.slot === 'room' ? 'Ooh, I love it here!' : pick(['How do I look? 😎', 'So stylish!', 'I feel fancy!']));
        });
        return b;
      });
      tray.append(h('div', { class: 'tray-title' }, '👗 Dress-up: tap to wear or take off'), h('div', { class: 'tray-items' }, items, h('button', { class: 'wear-btn shop', onclick: () => UI.go('shop') }, h('span', { class: 'food-ic' }, '🛍️'), h('small', null, 'Get more'))));
    };
    const doNap = () => {
      if (!pet.hatched) return say(P.say(pet, p.name, 'egg'));
      if (pet.energy >= 95) return say('I\'m not sleepy! Let\'s play!');
      S.nap(p, 20); napOverlay(p, () => { redraw(); say('*yawn* I feel great now! ⚡'); });
    };
    const doPlay = () => {
      if (!pet.hatched) return say(P.say(pet, p.name, 'egg'));
      if (pet.energy < 8) return say('I\'m too tired to play… nap time? 😴');
      bubbleGame(stage, p, (popped) => {
        const r = S.play(p, Math.min(25, 5 + popped * 2));
        redraw('ecstatic'); say(popped ? `Wheee! You popped ${popped} bubbles! 🫧` : 'That was fun!');
        r.badges && r.badges.forEach((x) => UI.badgePopup(x));
        UI.later(() => redraw(), 1600);
      });
    };
    const actions = h('div', { class: 'pet-actions' },
      h('button', { class: 'act-btn feed', onclick: showFood }, h('span', null, '🍎'), 'Feed'),
      h('button', { class: 'act-btn play', onclick: doPlay }, h('span', null, '🫧'), 'Play'),
      h('button', { class: 'act-btn nap', onclick: doNap }, h('span', null, '😴'), 'Nap'),
      h('button', { class: 'act-btn wear', onclick: showWardrobe }, h('span', null, '👗'), 'Dress up'));

    function rename() {
      const input = h('input', { class: 'text-input', type: 'text', maxlength: '14', value: pet.name, 'aria-label': 'New name' });
      UI.modal({ title: 'Rename your buddy', body: input, buttons: [{ label: 'Save', cls: 'btn-primary', onClick: () => { const v = input.value.trim(); if (v) { pet.name = v.slice(0, 14); S.save(); SCREENS.pet(); } } }, { label: 'Cancel' }] });
      setTimeout(() => input.focus(), 80);
    }

    UI.show(h('div', { class: 'screen pet-screen' }, topBar(p), h('main', { class: 'content' }, stage, h('div', { class: 'pet-panel' }, info, needs, pet.hatched ? actions : null, tray)), bottomNav('pet')), 'pet');
    if (pet.hatched) showFood();
    const iv = setInterval(() => { P.tick(pet); drawNeeds(); }, 30000);
    UI.onLeave(() => clearInterval(iv));
  };

  function floatAt(container, e, emoji) {
    const r = container.getBoundingClientRect();
    const x = (e.clientX || r.left + r.width / 2) - r.left, y = (e.clientY || r.top + r.height / 2) - r.top;
    const el = h('span', { class: 'float-heart', style: { left: x + 'px', top: y + 'px' } }, emoji);
    container.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
  function flyFood(fromEl, toEl, emoji) {
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const el = h('span', { class: 'fly-food', style: { left: a.left + a.width / 2 + 'px', top: a.top + a.height / 2 + 'px' } }, emoji);
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height * 0.62 - (a.top + a.height / 2)}px) scale(.4)`;
      el.style.opacity = '0.2';
    }));
    setTimeout(() => el.remove(), 700);
  }
  function napOverlay(p, done) {
    const pet = p.pet;
    const total = 20;
    let left = total;
    const count = h('div', { class: 'nap-count' }, `${left}s`);
    const art = h('div', { class: 'hatch-art', html: P.svg(pet, { mood: 'sleep' }) });
    const wakeBtn = h('button', { class: 'btn btn-soft' }, '⏰ Wake up early');
    const ov = h('div', { class: 'overlay nap' }, h('div', { class: 'nap-stars' }), h('div', { class: 'hatch-card dark' }, art, h('h2', null, `${pet.name} is napping…`), count, wakeBtn));
    document.body.appendChild(ov);
    LK.Sound.play('snore');
    const iv = setInterval(() => {
      left--; count.textContent = `${left}s`;
      pet.energy = Math.min(100, pet.energy + 3);
      if (left % 4 === 0) LK.Sound.play('snore');
      if (left <= 0) finish(true);
    }, 1000);
    function finish(full) { clearInterval(iv); S.wake(p, full); ov.remove(); done(); }
    wakeBtn.addEventListener('click', () => finish(false));
  }
  function bubbleGame(stage, p, done) {
    const layer = h('div', { class: 'bubble-layer' });
    const timer = h('div', { class: 'bubble-timer' }, '10');
    layer.appendChild(timer);
    stage.appendChild(layer);
    let popped = 0, left = 10;
    const spawn = setInterval(() => {
      const b = h('button', { class: 'soap', 'aria-label': 'bubble', style: { left: 8 + Math.random() * 80 + '%', animationDuration: 3 + Math.random() * 2 + 's', width: 44 + Math.random() * 30 + 'px' } });
      b.style.height = b.style.width;
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); popped++; b.classList.add('popped'); LK.Sound.play('pop'); setTimeout(() => b.remove(), 200); });
      b.addEventListener('animationend', () => b.remove());
      layer.appendChild(b);
    }, 420);
    const tk = setInterval(() => { left--; timer.textContent = String(left); if (left <= 0) end(); }, 1000);
    let ended = false;
    function end() { if (ended) return; ended = true; clearInterval(spawn); clearInterval(tk); layer.remove(); done(popped); }
    UI.onLeave(() => { clearInterval(spawn); clearInterval(tk); ended = true; });
  }

  // ---------- shop ----------
  SCREENS.shop = (params) => {
    const p = S.active(); const pet = p.pet;
    const tabs = [['hat', '🎩 Hats'], ['glasses', '👓 Glasses'], ['neck', '🎀 Neck'], ['room', '🏠 Rooms']];
    let tab = (params && params.tab) || 'hat';
    const list = h('div', { class: 'shop-grid' });
    const tabEls = tabs.map(([id, label]) => h('button', { class: 'tab' + (id === tab ? ' on' : ''), role: 'tab', 'aria-selected': String(id === tab), onclick: () => { tab = id; LK.Sound.play('tap'); draw(); } }, label));
    const petLvl = P.levelFromXp(pet.xp);
    function draw() {
      tabEls.forEach((t, i) => { t.classList.toggle('on', tabs[i][0] === tab); t.setAttribute('aria-selected', String(tabs[i][0] === tab)); });
      list.textContent = '';
      S.SHOP.filter((it) => it.slot === tab).forEach((it) => {
        const owned = p.owned.includes(it.id);
        const lockedLvl = petLvl < it.lvl;
        const wearing = it.slot === 'room' ? pet.room === it.id : pet.wear[it.slot] === it.id;
        const preview = Object.assign({}, pet, { wear: Object.assign({}, pet.wear, it.slot === 'room' ? {} : { [it.slot]: it.id }), hatched: true, xp: Math.max(pet.xp, 0) });
        const art = it.slot === 'room' ? h('div', { class: 'room-swatch room-' + it.id }, h('span', null, it.icon)) : h('div', { class: 'shop-art', html: P.svg(preview, { mood: 'happy' }) });
        const btn = owned
          ? h('button', { class: 'btn small ' + (wearing ? 'btn-soft' : 'btn-primary'), onclick: () => { S.equip(p, it.id, []); LK.Sound.play('pop'); draw(); } }, wearing ? (it.slot === 'room' ? '✓ Using' : '✓ Wearing') : it.slot === 'room' ? 'Use' : 'Wear')
          : lockedLvl ? h('button', { class: 'btn small btn-soft', disabled: true }, `🔒 Buddy Lv ${it.lvl}`)
            : h('button', { class: 'btn small btn-buy' + (p.coins < it.price ? ' poor' : ''), onclick: () => confirmBuy(it, art) }, `🪙 ${it.price}`);
        list.appendChild(h('div', { class: 'shop-item' + (lockedLvl && !owned ? ' locked' : '') + (wearing ? ' wearing' : '') }, art, h('b', null, it.name), btn));
      });
    }
    function confirmBuy(it) {
      if (p.coins < it.price) {
        LK.Sound.play('wrong');
        return UI.modal({ icon: '🪙', title: 'Not enough coins yet', body: `You need ${it.price - p.coins} more coins. Play a lesson to earn more!`, buttons: [{ label: 'Let\'s learn!', cls: 'btn-primary', onClick: () => UI.go('home') }, { label: 'OK' }] });
      }
      const preview = Object.assign({}, pet, { hatched: true, wear: Object.assign({}, pet.wear, it.slot === 'room' ? {} : { [it.slot]: it.id }) });
      const body = h('div', { class: 'buy-preview' + (it.slot === 'room' ? ' room-' + it.id : '') , html: P.svg(preview, { mood: 'ecstatic' }) });
      UI.modal({
        title: `Buy ${it.name}?`, body: h('div', null, body, h('p', null, `It costs ${it.price} coins. You have ${p.coins}.`)),
        buttons: [{ label: `Buy for 🪙 ${it.price}`, cls: 'btn-primary', onClick: () => {
          const r = S.buy(p, it.id);
          if (r.ok) { LK.Sound.play('coin'); UI.confetti(40); UI.toast(`${pet.name} got the ${it.name}! 🎉`); UI.refreshCoins(); r.badges.forEach((b) => UI.badgePopup(b)); draw(); }
        } }, { label: 'Not now' }],
      });
    }
    draw();
    UI.show(h('div', { class: 'screen shop-screen' }, topBar(p), h('main', { class: 'content' },
      h('h1', null, '🛍️ Buddy Shop'),
      !pet.hatched ? h('p', { class: 'hint-text' }, 'Tip: hatch your egg first so your buddy can try things on!') : h('p', { class: 'hint-text' }, 'Earn coins by learning. Higher buddy levels unlock fancier things!'),
      h('div', { class: 'tabs', role: 'tablist' }, tabEls), list), bottomNav('shop')), 'shop');
  };

  // ---------- badges ----------
  SCREENS.badges = () => {
    const p = S.active();
    const got = Object.keys(p.badges).length;
    const totalCorrect = Object.values(p.stats).reduce((s, x) => s + x.correct, 0);
    const grid = h('div', { class: 'badge-grid' }, S.BADGES.map((b) => {
      const when = p.badges[b.id];
      return h('div', { class: 'badge' + (when ? ' got' : '') }, h('div', { class: 'badge-ic' }, when ? b.icon : '🔒'), h('b', null, b.name), h('small', null, b.desc));
    }));
    UI.show(h('div', { class: 'screen badges-screen' }, topBar(p), h('main', { class: 'content' },
      h('h1', null, '🏅 My Badges'),
      h('div', { class: 'stat-cards' },
        statCard('🏅', `${got}/${S.BADGES.length}`, 'Badges'), statCard('📚', p.counters.lessons, 'Lessons'), statCard('✅', totalCorrect, 'Right answers'),
        statCard('⚡', p.counters.bestRun, 'Best run'), statCard('🔥', p.streak.best, 'Best day streak'), statCard('⭐', p.totalStars, 'Stars')),
      grid), bottomNav('badges')), 'badges');
  };
  const statCard = (ic, val, label) => h('div', { class: 'stat-card' }, h('span', null, ic), h('b', null, String(val)), h('small', null, label));

  // ---------- parent gate ----------
  SCREENS.gate = (params) => {
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    let val = '', tries = 0;
    const disp = h('div', { class: 'num-display' }, '?');
    const msg = h('p', { class: 'hint-text' }, '');
    const backTo = S.active() ? 'home' : 'welcome';
    const press = (k) => {
      if (k === '⌫') val = val.slice(0, -1);
      else if (k === '✓') {
        if (Number(val) === a * b) return (SCREENS[params.then] || SCREENS.parent)(params);
        tries++; val = ''; msg.textContent = tries >= 3 ? 'Ask a grown-up for help!' : 'That\'s not right. Try again.';
        disp.classList.remove('shake'); void disp.offsetWidth; disp.classList.add('shake');
        if (tries >= 3) UI.later(() => UI.go(backTo), 1200);
      } else if (val.length < 3) val += k;
      disp.textContent = val || '?';
    };
    const pad = h('div', { class: 'keypad small' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) => h('button', { class: 'key' + (k === '✓' ? ' ok' : ''), onclick: () => press(k), 'aria-label': k === '⌫' ? 'delete' : k === '✓' ? 'enter' : k }, k)));
    UI.show(h('div', { class: 'screen gate' }, h('main', { class: 'content narrow' },
      h('div', { class: 'gate-card pop-in' }, h('div', { class: 'intro-ic' }, '👪'), h('h1', null, 'Grown-ups only'),
        h('p', { class: 'lead' }, `To ${params.reason || 'open the grown-up area'}, please answer:`),
        h('div', { class: 'vis-big' }, `${a} × ${b} = ?`), disp, pad, msg,
        h('button', { class: 'btn btn-soft', onclick: () => UI.go(backTo) }, '← Back')))), 'gate');
    UI.setKey((e) => { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') press('✓'); });
  };

  // ---------- parent zone ----------
  SCREENS.parent = () => {
    const p = S.active();
    if (!p) return UI.go('welcome');
    const today = dateStr();
    // 7-day usage chart
    const days = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(dateStr(d)); }
    const mins = days.map((d) => Math.round((p.usage[d] || 0) / 60));
    const maxM = Math.max(10, ...mins);
    const chart = h('div', { class: 'chart', role: 'img', 'aria-label': 'Minutes learned in the last 7 days: ' + mins.join(', ') },
      days.map((d, i) => h('div', { class: 'chart-col' + (d === today ? ' today' : '') }, h('small', null, String(mins[i])), h('div', { class: 'chart-bar', style: { height: Math.max(3, (mins[i] / maxM) * 100) + '%' } }), h('span', null, new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })))));

    const totalQ = Object.values(p.stats).reduce((s, x) => s + x.total, 0);
    const totalC = Object.values(p.stats).reduce((s, x) => s + x.correct, 0);
    const rows = S.ACTIVITIES.filter((a) => a.kind !== 'art').map((a) => {
      const st = p.stats[a.id];
      const lv = h('b', null, String(p.levels[a.id]));
      const adj = (d) => { p.levels[a.id] = Math.max(1, Math.min(10, p.levels[a.id] + d)); lv.textContent = p.levels[a.id]; S.save(); };
      return h('tr', null, h('td', null, `${a.icon} ${a.name}`),
        h('td', { class: 'lv-cell' }, h('button', { class: 'mini-btn', 'aria-label': 'lower level', onclick: () => adj(-1) }, '−'), lv, h('button', { class: 'mini-btn', 'aria-label': 'raise level', onclick: () => adj(1) }, '+')),
        h('td', null, String(st.rounds)), h('td', null, st.total && a.kind !== 'memory' ? Math.round((st.correct / st.total) * 100) + '%' : '—'), h('td', null, fmtMs(st.ms)));
    });
    const weak = Object.entries(p.topics).filter(([, v]) => v.t >= 4).map(([k, v]) => ({ k, acc: v.c / v.t, t: v.t })).sort((x, y) => x.acc - y.acc);
    const strong = weak.slice().reverse().filter((x) => x.acc >= 0.85).slice(0, 4);
    const needs = weak.filter((x) => x.acc < 0.7).slice(0, 4);
    const topicLabel = (k) => { const [aid, t] = k.split('|'); const a = S.activity(aid); return `${a ? a.icon : ''} ${t}`; };

    const s = p.settings;
    const toggle = (key, label, desc) => {
      const input = h('input', { type: 'checkbox', checked: s[key] ? true : null });
      input.addEventListener('change', () => { s[key] = input.checked; S.save(); LK.Sound.configure(s); });
      return h('label', { class: 'setting' }, h('div', null, h('b', null, label), h('small', null, desc)), h('span', { class: 'switch' }, input, h('span', { class: 'knob' })));
    };
    const limitSel = h('select', { class: 'select', 'aria-label': 'Daily time limit' }, [0, 10, 15, 20, 30, 45, 60, 90].map((m) => h('option', { value: m, selected: s.timeLimit === m ? true : null }, m ? `${m} minutes` : 'No limit')));
    limitSel.addEventListener('change', () => { s.timeLimit = Number(limitSel.value); S.save(); UI.toast('Time limit saved'); });
    const tierSel = h('select', { class: 'select', 'aria-label': 'Age group' }, [1, 2, 3].map((t) => h('option', { value: t, selected: p.tier === t ? true : null }, `${S.TIERS[t].name} (ages ${S.TIERS[t].ages})`)));
    tierSel.addEventListener('change', () => {
      const t = Number(tierSel.value);
      UI.modal({ title: 'Change age group?', body: `Also reset every activity to the starting level for ${S.TIERS[t].name}?`, buttons: [
        { label: 'Change & reset levels', cls: 'btn-primary', onClick: () => { p.tier = t; S.ACTIVITIES.forEach((a) => (p.levels[a.id] = S.TIERS[t].start)); S.save(); SCREENS.parent(); } },
        { label: 'Change only', onClick: () => { p.tier = t; S.save(); SCREENS.parent(); } },
        { label: 'Cancel', onClick: () => { tierSel.value = p.tier; } }] });
    });
    const extraToday = (s.extraMinutes || {})[today] || 0;

    const section = (title, ...kids) => h('section', { class: 'p-section' }, h('h2', null, title), ...kids);
    UI.show(h('div', { class: 'screen parent' },
      h('header', { class: 'topbar' }, h('button', { class: 'icon-btn', 'aria-label': 'Back', onclick: () => UI.go('home') }, '←'), h('b', { class: 'p-title' }, '👪 Grown-up Zone'), h('div', { class: 'spacer' }), h('button', { class: 'btn btn-soft small', onclick: () => UI.go('welcome') }, 'Switch learner')),
      h('main', { class: 'content parent-content' },
        h('div', { class: 'p-hero' }, h('span', { class: 'avatar big' }, p.avatar), h('div', null, h('h1', null, p.name), h('small', null, `${S.TIERS[p.tier].name} · buddy ${p.pet.name} (${P.stageFor(p.pet).name}${p.pet.hatched ? ', level ' + P.levelFromXp(p.pet.xp) : ''})`))),
        h('div', { class: 'stat-cards' },
          statCard('⏱️', `${S.minutesToday(p)} min`, 'Today'), statCard('🔥', `${p.streak.count}`, 'Day streak'), statCard('📚', p.counters.lessons, 'Lessons'),
          statCard('🎯', totalQ ? Math.round((totalC / totalQ) * 100) + '%' : '—', 'Accuracy'), statCard('🏅', Object.keys(p.badges).length, 'Badges'), statCard('🪙', p.coins, 'Coins')),
        section('Last 7 days (minutes)', chart),
        section('Progress by activity', h('div', { class: 'table-wrap' }, h('table', { class: 'p-table' }, h('thead', null, h('tr', null, ['Activity', 'Level', 'Lessons', 'Accuracy', 'Time'].map((x) => h('th', null, x)))), h('tbody', null, rows))),
          h('p', { class: 'hint-text' }, 'Accuracy counts first-try answers. Use − / + to set the level manually.')),
        section('Insights',
          h('div', { class: 'insights' },
            h('div', { class: 'insight good' }, h('b', null, '💪 Strengths'), strong.length ? h('ul', null, strong.map((x) => h('li', null, `${topicLabel(x.k)} — ${Math.round(x.acc * 100)}%`))) : h('small', null, 'Play a few more lessons to see strengths.')),
            h('div', { class: 'insight warn' }, h('b', null, '🌱 Could use practice'), needs.length ? h('ul', null, needs.map((x) => h('li', null, `${topicLabel(x.k)} — ${Math.round(x.acc * 100)}%`))) : h('small', null, 'Nothing stands out — great work!')))),
        section('Settings',
          toggle('sound', 'Sound effects', 'Cheerful beeps and boops'),
          toggle('voice', 'Voice', 'Allow reading words and questions aloud'),
          toggle('readAloud', 'Read every question aloud', 'Great for early readers'),
          toggle('autoLevel', 'Automatic difficulty', 'Level up after 90%+, step down below 50%'),
          h('label', { class: 'setting' }, h('div', null, h('b', null, 'Daily time limit'), h('small', null, `Used today: ${S.minutesToday(p)} min${extraToday ? ` (+${extraToday} extra granted)` : ''}`)), limitSel),
          s.timeLimit ? h('button', { class: 'btn btn-soft small', onclick: () => { s.extraMinutes = { [today]: extraToday + 15 }; S.save(); UI.toast('Added 15 minutes for today'); SCREENS.parent(); } }, '+15 minutes today') : null,
          h('label', { class: 'setting' }, h('div', null, h('b', null, 'Age group'), h('small', null, 'Sets starting levels & lesson length')), tierSel),
          !LK.Sound.canSpeak() ? h('p', { class: 'hint-text' }, 'Note: this browser does not support read-aloud.') : null),
        section('Learners & data',
          h('div', { class: 'row gap wrap' },
            h('button', { class: 'btn btn-soft', onclick: () => SCREENS.onboard({}) }, '➕ Add learner'),
            h('button', { class: 'btn btn-soft', onclick: exportData }, '⬇️ Back up progress'),
            h('label', { class: 'btn btn-soft file-btn' }, '⬆️ Restore backup', h('input', { type: 'file', accept: 'application/json,.json', onchange: importData })),
            h('button', { class: 'btn btn-danger', onclick: () => confirmDelete(p) }, `🗑️ Delete ${p.name}`))),
        h('p', { class: 'hint-text center' }, 'LearnKit keeps all progress on this device only. No accounts, no ads, no tracking.'))), 'parent');
  };
  function fmtMs(ms) { const m = Math.round((ms || 0) / 60000); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; }
  function confirmDelete(p) {
    UI.modal({ icon: '⚠️', title: `Delete ${p.name}?`, body: `All of ${p.name}'s progress, coins and their buddy ${p.pet.name} will be removed from this device. This can't be undone.`, buttons: [
      { label: 'Keep', cls: 'btn-primary' },
      { label: 'Delete forever', cls: 'btn-danger', onClick: () => { S.deleteProfile(p.id); UI.toast('Learner removed'); UI.go('welcome'); } }] });
  }
  function exportData() {
    const blob = new Blob([JSON.stringify(S.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `learnkit-backup-${dateStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    UI.toast('Backup downloaded');
  }
  function importData(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.profiles)) throw new Error('bad');
        UI.modal({ title: 'Restore this backup?', body: `It has ${d.profiles.length} learner(s). This replaces the progress on this device.`, buttons: [
          { label: 'Restore', cls: 'btn-primary', onClick: () => {
            S.data = { version: 1, profiles: d.profiles.filter((x) => x && x.id).map(S.migrateProfile), activeId: null };
            S.save(true); UI.toast('Backup restored'); UI.go('welcome');
          } }, { label: 'Cancel' }] });
      } catch (err) { UI.modal({ title: 'Hmm, that file didn\'t work', body: 'Please choose a LearnKit backup file (.json).' }); }
    };
    r.readAsText(f);
  }

  // ---------- break (time limit) ----------
  SCREENS.break = () => {
    const p = S.active();
    UI.show(h('div', { class: 'screen break' }, h('main', { class: 'content narrow' },
      h('div', { class: 'gate-card pop-in' },
        h('div', { class: 'hatch-art', html: P.svg(p.pet, { mood: p.pet.hatched ? 'sleep' : undefined }) }),
        h('h1', null, 'Time for a break! 🌙'),
        h('p', { class: 'lead' }, `You learned so much today, ${p.name}! ${p.pet.name} is resting too. Let's play again tomorrow!`),
        h('p', { class: 'hint-text' }, 'Ideas: stretch like a cat 🐱, drink some water 💧, or draw on paper ✏️'),
        h('div', { class: 'row gap wrap center' },
          h('button', { class: 'btn btn-soft', onclick: () => UI.go('welcome') }, 'Switch learner'),
          h('button', { class: 'btn btn-soft', onclick: () => SCREENS.gate({ then: 'parent', reason: 'change the time limit' }) }, '👪 Grown-ups'))))), 'break');
  };

  // ======================================================================
  // BOOT
  // ======================================================================
  function boot() {
    S.init();
    const p = S.active();
    if (p) {
      LK.Sound.configure(p.settings);
      const got = S.checkIn(p);
      UI.go('home');
      got.forEach((b) => UI.badgePopup(b));
    } else UI.go('welcome');

    // usage tracking + pet needs
    setInterval(() => {
      const pr = S.active();
      if (!pr || document.visibilityState !== 'visible') return;
      if (Date.now() - lastInteract > 120000) return; // idle
      if (['welcome', 'onboard', 'gate', 'parent', 'break'].includes(currentScreen)) return;
      S.addUsage(pr, 10);
      S.save();
      if (S.timeLimitReached(pr) && currentScreen !== 'break' && !document.querySelector('.overlay')) {
        if (currentScreen === 'game') return; // let them finish the current lesson
        UI.go('break');
      }
    }, 10000);
    setInterval(() => { const pr = S.active(); if (pr) { P.tick(pr.pet); S.save(); } }, 60000);
    document.addEventListener('visibilitychange', () => { const pr = S.active(); if (pr && document.visibilityState === 'hidden') { P.tick(pr.pet); S.save(true); } });
    root.addEventListener('pagehide', () => S.save(true));

    // keep the browser back button inside the app
    try {
      history.replaceState({ lk: 'base' }, '');
      history.pushState({ lk: 'app' }, '');
      root.addEventListener('popstate', () => {
        history.pushState({ lk: 'app' }, '');
        if (document.querySelector('.overlay')) return;
        if (currentScreen === 'game') { const x = document.querySelector('.game-head .icon-btn'); if (x) x.click(); return; }
        if (currentScreen !== 'home' && S.active()) UI.go('home');
      });
    } catch (e) { /* ignore */ }

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/[?&]nosw/.test(location.search)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  LK.boot = boot;
  boot();
})(window);
