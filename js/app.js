/* LearnKit – app shell, navigation and screens. */
(function (root) {
  'use strict';
  const LK = root.LK;
  const { h, dateStr, wait, pick, reducedMotion } = LK.util;
  const S = LK.Store, P = LK.Pet, I = LK.i18n;
  const t = (k, v) => I.t(k, v);
  const app = document.getElementById('app');

  // ======================================================================
  // UI CORE
  // ======================================================================
  let token = 0, keyHandler = null, leaveFns = [], currentScreen = null, lastInteract = Date.now(), lastRoute = { name: 'home', params: {} };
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
    later(fn, ms) { const tk = token; return setTimeout(() => { if (tk === token) fn(); }, ms); },
    onLeave(fn) { leaveFns.push(fn); },
    setKey(fn) { keyHandler = fn; },
    go(name, params) {
      LK.Sound.stopSpeech();
      const p = S.active();
      if (p && !['parent', 'gate', 'welcome', 'onboard', 'results'].includes(name) && S.timeLimitReached(p)) name = 'break';
      if (!['results', 'gate'].includes(name)) lastRoute = { name, params: params || {} };
      (SCREENS[name] || SCREENS.home)(params || {});
    },
    rerender() { UI.go(lastRoute.name, lastRoute.params); },
    current: () => currentScreen,
    refreshCoins() { const p = S.active(); document.querySelectorAll('[data-coins]').forEach((el) => (el.textContent = p ? p.coins : 0)); },
    toast(text, ms) {
      const el = h('div', { class: 'toast', role: 'status' }, text);
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, ms || 2200);
    },
    modal(o) {
      const prevKey = keyHandler;
      const close = () => { ov.remove(); keyHandler = prevKey; document.removeEventListener('keydown', esc, true); };
      const esc = (e) => { if (e.key === 'Escape' && o.dismissable !== false) { e.stopPropagation(); close(); } };
      const btns = (o.buttons || [{ label: t('ok'), cls: 'btn-primary' }]).map((b) => h('button', { class: 'btn ' + (b.cls || 'btn-soft'), onclick: () => { close(); b.onClick && b.onClick(); } }, b.label));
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
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (keyHandler) keyHandler(e);
  });
  ['pointerdown', 'touchstart'].forEach((ev) => document.addEventListener(ev, () => { lastInteract = Date.now(); LK.Sound.unlock(); }, { passive: true }));

  // ---------- badge popups ----------
  const badgeQueue = []; let badgeBusy = false;
  async function runBadgeQueue() {
    if (badgeBusy) return; badgeBusy = true;
    while (badgeQueue.length) {
      const b = badgeQueue.shift();
      const el = h('div', { class: 'badge-pop', role: 'status' }, h('div', { class: 'badge-pop-icon' }, b.icon), h('div', null, h('small', null, t('badge.new')), h('b', null, S.badgeText(b).name)));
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
    if (!confCanvas) { confCanvas = h('canvas', { class: 'confetti', 'aria-hidden': 'true' }); document.body.appendChild(confCanvas); }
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
    parts = parts.filter((q) => q.life > 0);
    for (const q of parts) {
      q.vy += 0.25; q.vx *= 0.99; q.x += q.vx; q.y += q.vy; q.rot += q.vr; q.life--;
      c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.globalAlpha = Math.min(1, q.life / 30); c.fillStyle = q.c;
      if (q.sh) c.fillRect(-q.r, -q.r / 2, q.r * 2, q.r); else { c.beginPath(); c.arc(0, 0, q.r / 1.4, 0, Math.PI * 2); c.fill(); }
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
      opts.back ? h('button', { class: 'icon-btn', 'aria-label': t('back'), onclick: () => UI.go(opts.back) }, '←') : null,
      h('button', { class: 'me-chip', 'aria-label': t('top.switch'), onclick: () => UI.go('welcome') }, h('span', { class: 'avatar' }, p.avatar), h('span', { class: 'me-name' }, p.name)),
      h('div', { class: 'spacer' }),
      h('div', { class: 'stat-chip streak', title: t('top.streak') }, '🔥 ', h('b', null, String(p.streak.count))),
      h('div', { class: 'stat-chip stars', title: t('top.stars') }, '⭐ ', h('b', null, String(p.totalStars))),
      h('div', { class: 'stat-chip coins', title: t('top.coins') }, '🪙 ', h('b', { 'data-coins': '' }, String(p.coins))));
  }
  function bottomNav(active) {
    const items = [['home', '🏠', 'nav.home'], ['pet', '🐾', 'nav.pet'], ['shop', '🛍️', 'nav.shop'], ['badges', '🏅', 'nav.badges'], ['gate', '👪', 'nav.grownups']];
    return h('nav', { class: 'bottom-nav', 'aria-label': 'Main' }, items.map(([id, ic, key]) =>
      h('button', { class: 'nav-btn' + (active === id ? ' on' : ''), 'aria-current': active === id ? 'page' : null, dataset: { nav: id },
        onclick: () => { LK.Sound.play('tap'); UI.go(id, id === 'gate' ? { then: 'parent' } : null); } }, h('span', { class: 'nav-ic' }, ic), h('span', null, t(key)))));
  }
  function langPicker(onChange) {
    return h('div', { class: 'lang-picker', role: 'group', 'aria-label': t('lang.label') }, I.langs.map(([id, flag, name]) =>
      h('button', { class: 'lang-btn' + (I.lang === id ? ' on' : ''), lang: id, 'aria-pressed': String(I.lang === id), dataset: { lang: id },
        onclick: () => { if (I.lang === id) return; LK.Sound.play('pop'); S.setLang(id); (onChange || UI.rerender)(); } }, h('span', { class: 'flag' }, flag), name)));
  }
  function bar(label, val, cls) {
    return h('div', { class: 'need ' + cls }, h('span', { class: 'need-label' }, label), h('div', { class: 'need-track' }, h('div', { class: 'need-fill', style: { width: Math.round(val) + '%' } })));
  }
  const starsRow = (n, max) => h('span', { class: 'stars-row', 'aria-label': `${n}/${max || 3} ⭐` }, Array.from({ length: max || 3 }, (_, i) => h('span', { class: i < n ? 'on' : '' }, '★')));
  const statCard = (ic, val, label) => h('div', { class: 'stat-card' }, h('span', null, ic), h('b', null, String(val)), h('small', null, label));
  const locale = () => (I.lang === 'pl' ? 'pl-PL' : 'en-US');

  // ======================================================================
  // SCREENS
  // ======================================================================
  const SCREENS = {};

  SCREENS.welcome = () => {
    const profiles = S.data.profiles;
    if (!profiles.length) return SCREENS.onboard({});
    const cards = profiles.map((p) => {
      P.tick(p.pet);
      return h('button', { class: 'profile-card', onclick: () => { LK.Sound.play('pop'); selectProfile(p.id); } },
        h('div', { class: 'profile-pet', html: P.svg(p.pet) }),
        h('div', { class: 'profile-name' }, h('span', { class: 'avatar' }, p.avatar), ' ', p.name),
        h('div', { class: 'profile-sub' }, `${S.tierName(p.tier)} · ${p.pet.name}`));
    });
    UI.show(h('div', { class: 'screen welcome' }, langPicker(),
      h('div', { class: 'logo-big' }, h('span', null, 'Learn'), h('span', { class: 'logo-kit' }, 'Kit')),
      h('h1', { class: 'center' }, t('welcome.who')),
      h('div', { class: 'profile-grid' }, cards,
        profiles.length < 6 ? h('button', { class: 'profile-card add', onclick: () => UI.go('gate', { then: 'onboard', reason: t('reason.add') }) }, h('div', { class: 'plus' }, '+'), h('div', { class: 'profile-name' }, t('welcome.add'))) : null)), 'welcome');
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
  SCREENS.onboard = () => {
    const st = { step: 0, name: '', avatar: S.AVATARS[0], tier: 0, species: 'cat', color: 'pink', petName: '' };
    const first = !S.data.profiles.length;
    const previewPet = (extra) => Object.assign({ species: st.species, color: st.color, hatched: true, xp: 500, wear: {}, hunger: 90, fun: 90, energy: 90 }, extra);
    render();
    function render() {
      const steps = [stepName, stepAge, stepBuddy, stepPetName];
      const dots = h('div', { class: 'dots' }, steps.map((_, i) => h('span', { class: i === st.step ? 'on' : i < st.step ? 'done' : '' })));
      const body = steps[st.step]();
      const back = st.step > 0 ? h('button', { class: 'btn btn-soft', onclick: () => { st.step--; render(); } }, t('ob.back'))
        : !first ? h('button', { class: 'btn btn-soft', onclick: () => UI.go('welcome') }, t('ob.cancel')) : h('span');
      UI.show(h('div', { class: 'screen onboard' }, langPicker(render),
        first && st.step === 0 ? h('div', { class: 'logo-big' }, h('span', null, 'Learn'), h('span', { class: 'logo-kit' }, 'Kit')) : null,
        dots, h('div', { class: 'onboard-card slide-in' }, body.content), h('div', { class: 'onboard-nav' }, back, body.next)), 'onboard');
    }
    function nextBtn(label, ok, fn) {
      return h('button', { class: 'btn btn-primary big', disabled: !ok, onclick: () => { LK.Sound.play('pop'); fn ? fn() : (st.step++, render()); } }, label);
    }
    function stepName() {
      const input = h('input', { class: 'text-input', type: 'text', maxlength: '16', placeholder: t('ob.namePh'), value: st.name, autofocus: true, 'aria-label': t('ob.name'), autocomplete: 'off', spellcheck: 'false' });
      const nb = nextBtn(t('ob.next'), st.name.trim().length > 0);
      input.addEventListener('input', () => { st.name = input.value; nb.disabled = !st.name.trim(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && st.name.trim()) nb.click(); });
      const avs = S.AVATARS.map((a) => {
        const b = h('button', { class: 'avatar-btn' + (a === st.avatar ? ' on' : ''), 'aria-label': a, onclick: () => { st.avatar = a; avs.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('tap'); } }, a);
        return b;
      });
      return { content: [h('h1', null, t('ob.hi')), h('p', { class: 'lead' }, t('ob.name')), input, h('p', { class: 'lead small' }, t('ob.pic')), h('div', { class: 'avatar-grid' }, avs)], next: nb };
    }
    function stepAge() {
      const opts = [1, 2, 3].map((n) => h('button', { class: 'age-card' + (st.tier === n ? ' on' : ''), onclick: () => { st.tier = n; LK.Sound.play('pop'); st.step++; render(); } },
        h('div', { class: 'age-emoji' }, ['🐣', '🚀', '🏆'][n - 1]), h('b', null, t('ob.ages', { a: S.TIERS[n].ages })), h('span', null, S.tierName(n))));
      return { content: [h('h1', null, t('ob.meet', { name: st.name.trim() })), h('p', { class: 'lead' }, t('ob.age')), h('div', { class: 'age-grid' }, opts), h('p', { class: 'hint-text' }, t('ob.ageHint'))], next: nextBtn(t('ob.next'), !!st.tier) };
    }
    function stepBuddy() {
      const preview = h('div', { class: 'buddy-preview' });
      const draw = () => { preview.innerHTML = P.svg(previewPet(), { mood: 'ecstatic', cls: 'bob' }); };
      const ids = Object.keys(P.SPECIES);
      const sp = ids.map((id) => {
        const b = h('button', { class: 'species-btn' + (st.species === id ? ' on' : ''), onclick: () => { st.species = id; sp.forEach((x) => x.classList.remove('on')); b.classList.add('on'); draw(); LK.Sound.play('boing'); } },
          h('div', { class: 'species-art', html: P.svg(previewPet({ species: id, xp: 0 }), { mood: 'happy' }) }), h('span', null, P.speciesName(id)));
        return b;
      });
      const cols = P.BASIC_COLORS.map((id) => [id, P.COLORS[id]]).map(([id, hex]) => {
        const b = h('button', { class: 'color-dot' + (st.color === id ? ' on' : ''), style: { background: hex }, 'aria-label': id, onclick: () => {
          st.color = id; cols.forEach((x) => x.classList.remove('on')); b.classList.add('on'); draw(); LK.Sound.play('tap');
          sp.forEach((x, i) => { x.firstChild.innerHTML = P.svg(previewPet({ species: ids[i], xp: 0 }), { mood: 'happy' }); });
        } });
        return b;
      });
      draw();
      return { content: [h('h1', null, t('ob.buddy')), h('p', { class: 'lead small' }, t('ob.buddySub')), preview, h('div', { class: 'species-grid' }, sp), h('div', { class: 'color-row' }, cols)], next: nextBtn(t('ob.next'), true) };
    }
    function stepPetName() {
      const ideasAll = P.nameIdeas();
      if (!st.petName) st.petName = pick(ideasAll);
      const input = h('input', { class: 'text-input', type: 'text', maxlength: '14', value: st.petName, autofocus: true, 'aria-label': t('ob.petName'), autocomplete: 'off', spellcheck: 'false' });
      const nb = nextBtn(t('ob.go'), true, create);
      input.addEventListener('input', () => { st.petName = input.value; nb.disabled = !st.petName.trim(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && st.petName.trim()) nb.click(); });
      const ideas = ideasAll.slice().sort(() => Math.random() - 0.5).slice(0, 6).map((n) => h('button', { class: 'chip', onclick: () => { st.petName = n; input.value = n; nb.disabled = false; LK.Sound.play('tap'); } }, n));
      return {
        content: [h('div', { class: 'buddy-preview small', html: P.svg({ species: st.species, color: st.color, hatched: false, hatchProgress: 0 }, { cls: 'wobble' }) }),
          h('h1', null, t('ob.petName')), h('p', { class: 'lead small' }, t('ob.egg')), input, h('div', { class: 'chip-row' }, h('span', { class: 'hint-text' }, t('ob.ideas')), ideas)],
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
      setTimeout(() => UI.modal({ icon: '🥚', title: t('ob.welcomeT', { name: p.name }), body: t('ob.welcomeB', { pet: pet.name }), buttons: [{ label: t('ob.learn'), cls: 'btn-primary' }] }), 400);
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
        h('div', { class: 'pet-card-name' }, p.pet.name, h('small', null, ` · ${P.stageName(P.stageFor(p.pet).id)}${p.pet.hatched ? ' · ' + t('lv', { n: P.levelFromXp(p.pet.xp) }) : ''}`)),
        p.pet.hatched ? h('div', { class: 'needs' }, bar('🍎', p.pet.hunger, 'food'), bar('😊', p.pet.fun, 'fun'), bar('⚡', p.pet.energy, 'energy')) : h('div', { class: 'egg-hint' }, t('home.eggHint')),
        h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn btn-soft small', onclick: () => UI.go('pet') }, p.pet.hatched ? t('home.visit', { name: p.pet.name }) : t('home.seeEgg')),
          p.settings.chat ? h('button', { class: 'btn btn-primary small talk-btn', onclick: () => UI.go('chat') }, t('home.talk')) : null)));

    const extras = [];
    if (S.canClaimDaily(p)) {
      const chest = h('button', { class: 'daily-chest wiggle' }, h('span', { class: 'chest-ic' }, '🎁'), h('div', null, h('b', null, t('home.chest')), h('small', null, t('home.chestSub', { days: t('days', { n: p.streak.count }) }))));
      chest.addEventListener('click', () => {
        const amt = S.claimDaily(p);
        LK.Sound.play('coin'); UI.confetti(50, chest);
        chest.classList.remove('wiggle'); chest.classList.add('opened');
        chest.textContent = ''; chest.append(h('span', { class: 'chest-ic' }, '✨'), h('div', null, h('b', null, t('home.chestGot', { n: amt })), h('small', null, t('home.chestTomorrow'))));
        chest.disabled = true;
        S.checkCoins(p, []); UI.refreshCoins();
      });
      extras.push(chest);
    }
    const dc = S.dailyChallenge(p);
    const dDone = p.daily.done === dateStr();
    extras.push(h('button', { class: 'daily-challenge' + (dDone ? ' done' : ''), style: { '--act': dc.color }, onclick: () => UI.go('intro', { id: dc.id }) },
      h('span', { class: 'dc-ic' }, dc.icon), h('div', null, h('small', null, t('home.challenge')), h('b', null, S.actName(dc)), h('small', null, dDone ? t('home.challengeDone') : t('home.double')))));

    const order = S.ACTIVITIES.filter((a) => a.kind !== 'chat' || p.settings.chat).sort((a, b) => (b.ages.includes(p.tier) ? 1 : 0) - (a.ages.includes(p.tier) ? 1 : 0));
    const grid = h('div', { class: 'act-grid' }, order.map((a, i) => {
      const meta = a.kind === 'art' ? h('div', { class: 'act-meta' }, h('span', { class: 'lvl-chip' }, t('home.free')))
        : a.kind === 'chat' ? h('div', { class: 'act-meta' }, h('span', { class: 'lvl-chip' }, t('chat.chip')))
        : a.kind === 'lightning' ? h('div', { class: 'act-meta' }, h('span', { class: 'lvl-chip' }, t('home.best', { n: p.lightning.best })), starsRow(p.stats.lightning.bestStars))
          : h('div', { class: 'act-meta' }, h('span', { class: 'lvl-chip' }, t('lv', { n: p.levels[a.id] })), starsRow(p.stats[a.id].bestStars));
      return h('button', { class: 'act-card pop-in' + (a.kind === 'lightning' ? ' special' : a.kind === 'chat' ? ' special chat' : ''), dataset: { act: a.id }, style: { '--act': a.color, animationDelay: i * 35 + 'ms' },
        onclick: () => { LK.Sound.play('pop'); UI.go(a.kind === 'art' ? 'art' : a.kind === 'chat' ? 'chat' : 'intro', { id: a.id }); } },
      h('span', { class: 'act-ic' }, a.icon), h('b', null, S.actName(a)), h('small', null, S.actBlurb(a)), meta);
    }));

    UI.show(h('div', { class: 'screen home' }, topBar(p), h('main', { class: 'content' },
      h('h1', { class: 'greet' }, greeting(p)), petCard, h('div', { class: 'extras' }, extras), questsCard(p),
      h('h2', { class: 'section-title' }, t('home.what')), grid), bottomNav('home')), 'home');
    UI.setKey(null);
  };
  function greeting(p) {
    const hr = new Date().getHours();
    return t('home.greet', { part: t(hr < 12 ? 'home.morning' : hr < 18 ? 'home.afternoon' : 'home.evening'), name: p.name, icon: hr < 18 ? '☀️' : '🌙' });
  }
  function questsCard(p) {
    const Q = S.quests(p);
    const wrap = h('section', { class: 'quests' });
    const draw = () => {
      wrap.textContent = '';
      wrap.append(h('h2', { class: 'quests-title' }, t('quest.title')));
      Q.list.forEach((q) => {
        const done = q.progress >= q.target;
        const action = q.claimed ? h('span', { class: 'quest-done' }, t('quest.done'))
          : done ? h('button', { class: 'btn btn-buy small quest-claim', onclick: (e) => {
            const amt = S.claimQuest(p, q.id);
            if (amt) { LK.Sound.play('coin'); UI.confetti(30, e.currentTarget); UI.toast(`+${amt} 🪙`); UI.refreshCoins(); draw(); }
          } }, `${t('quest.claim')} +${q.reward} 🪙`)
            : h('span', { class: 'quest-reward' }, `+${q.reward} 🪙`);
        wrap.append(h('div', { class: 'quest' + (q.claimed ? ' claimed' : done ? ' ready' : '') },
          h('div', { class: 'quest-main' }, h('b', null, S.questText(q)),
            h('div', { class: 'quest-bar' }, h('div', { class: 'quest-fill', style: { width: Math.round((q.progress / q.target) * 100) + '%' } }), h('span', null, `${q.progress}/${q.target}`))),
          action));
      });
      if (Q.list.every((q) => q.claimed) && !Q.bonus) {
        wrap.append(h('div', { class: 'quest bonus ready' }, h('div', { class: 'quest-main' }, h('b', null, t('quest.bonus'))),
          h('button', { class: 'btn btn-buy small', onclick: (e) => {
            const r = S.claimQuestBonus(p);
            if (r) { LK.Sound.play('levelup'); UI.confetti(80, e.currentTarget); UI.toast(t('quest.bonusGot', { n: r.coins })); r.badges.forEach((b) => UI.badgePopup(b)); UI.refreshCoins(); draw(); }
          } }, `${t('quest.bonusClaim')} +${S.QUEST_BONUS} 🪙`)));
      }
    };
    draw();
    return wrap;
  }

  // ---------- activity intro / level picker ----------
  SCREENS.intro = ({ id }) => {
    const p = S.active(); const a = S.activity(id);
    if (!a) return UI.go('home');
    if (a.kind === 'lightning') return lightningIntro(p, a);
    let level = p.levels[id];
    const info = I.raw('lvl.' + id);
    const lvlNum = h('div', { class: 'lvl-num' }, String(level));
    const lvlInfo = h('div', { class: 'lvl-info' }, Array.isArray(info) ? info[level - 1] : '');
    const dots = h('div', { class: 'lvl-dots' }, Array.from({ length: 10 }, (_, i) => h('span', { class: i < level ? 'on' : '' })));
    const setL = (d) => {
      level = Math.max(1, Math.min(10, level + d));
      p.levels[id] = level; S.save();
      lvlNum.textContent = level; lvlInfo.textContent = Array.isArray(info) ? info[level - 1] : '';
      [...dots.children].forEach((s, i) => s.classList.toggle('on', i < level));
      minus.disabled = level <= 1; plus.disabled = level >= 10;
      LK.Sound.play('tap');
    };
    const minus = h('button', { class: 'round-btn', 'aria-label': t('intro.easier'), disabled: level <= 1, onclick: () => setL(-1) }, '−');
    const plus = h('button', { class: 'round-btn', 'aria-label': t('intro.harder'), disabled: level >= 10, onclick: () => setL(1) }, '+');
    const st = p.stats[id];
    const acc = st.total ? Math.round((st.correct / st.total) * 100) : 0;
    const isDaily = S.dailyChallenge(p).id === id && p.daily.done !== dateStr();
    const start = () => { if (S.timeLimitReached(p)) return UI.go('break'); LK.Sound.play('whoosh'); a.kind === 'memory' ? LK.games.startMemory({ level }) : LK.games.startQuiz(id, { level }); };
    const buddy = UI.petMini(p, { text: p.pet.hatched ? t('intro.buddyHi', { act: S.actName(a) }) : t('intro.buddyEgg') });
    UI.show(h('div', { class: 'screen intro', style: { '--act': a.color } }, topBar(p, { back: 'home' }),
      h('main', { class: 'content' },
        h('div', { class: 'intro-card pop-in' },
          h('div', { class: 'intro-ic' }, a.icon), h('h1', null, S.actName(a)), h('p', { class: 'lead' }, S.actBlurb(a)),
          isDaily ? h('div', { class: 'daily-tag' }, t('intro.daily')) : null,
          h('div', { class: 'lvl-picker' }, minus, h('div', { class: 'lvl-center' }, h('small', null, t('intro.level')), lvlNum), plus),
          dots, lvlInfo,
          p.settings.autoLevel ? h('p', { class: 'hint-text' }, t('intro.auto')) : null,
          h('button', { class: 'btn btn-primary huge', autofocus: true, onclick: start }, t('intro.start')),
          st.rounds ? h('p', { class: 'hint-text' }, a.kind === 'memory' ? t('intro.playedMem', { n: st.rounds }) : t('intro.played', { n: st.rounds, a: acc }), starsRow(st.bestStars)) : null),
        buddy.el)), 'intro');
    UI.setKey((e) => { if (e.key === 'Enter') start(); else if (e.key === '+' || e.key === 'ArrowRight') setL(1); else if (e.key === '-' || e.key === 'ArrowLeft') setL(-1); });
  };
  function lightningIntro(p, a) {
    const start = () => { if (S.timeLimitReached(p)) return UI.go('break'); LK.Sound.play('whoosh'); LK.games.startLightning(); };
    UI.show(h('div', { class: 'screen intro', style: { '--act': a.color } }, topBar(p, { back: 'home' }),
      h('main', { class: 'content' },
        h('div', { class: 'intro-card pop-in' },
          h('div', { class: 'intro-ic' }, a.icon), h('h1', null, S.actName(a)), h('p', { class: 'lead' }, t('light.intro')),
          h('div', { class: 'light-best' }, '🏆 ', t('light.best', { n: p.lightning.best })),
          h('button', { class: 'btn btn-primary huge', autofocus: true, onclick: start }, t('intro.start'))),
        UI.petMini(p, { text: t('intro.buddyHi', { act: S.actName(a) }) }).el)), 'intro');
    UI.setKey((e) => { if (e.key === 'Enter') start(); });
  }

  SCREENS.art = () => LK.games.startArt();

  // ---------- chat with the buddy (offline AI) ----------
  // The conversation lives only in memory while the app is open: it is never saved or sent anywhere.
  const chats = new Map();
  function chatFor(p) {
    if (!chats.has(p.id)) chats.set(p.id, { brain: LK.Brain.createBrain(), log: [], chips: null });
    return chats.get(p.id);
  }
  SCREENS.chat = () => {
    const p = S.active();
    if (!p || !p.settings.chat) return UI.go('home');
    const C = chatFor(p);
    const ctx = () => ({ lang: I.lang, kidName: p.name, tier: p.tier, levels: p.levels, pet: p.pet, now: new Date() });
    const head = h('div', { class: 'chat-ava', html: P.svg(p.pet, { mood: 'happy' }) });
    const log = h('main', { class: 'chat-log', 'aria-live': 'polite' });
    const chipRow = h('div', { class: 'chat-chips', role: 'group', 'aria-label': 'Ideas' });
    const input = h('input', { class: 'chat-text', type: 'text', maxlength: '200', placeholder: t('chat.placeholder'), 'aria-label': t('chat.placeholder'), autocomplete: 'off', enterkeyhint: 'send' });
    const sendBtn = h('button', { class: 'chat-send', type: 'submit', 'aria-label': t('chat.send') }, '➤');
    const form = h('form', { class: 'chat-input' }, input, sendBtn);
    const info = () => {
      const n = LK.Brain.info().params.toLocaleString(I.lang === 'pl' ? 'pl-PL' : 'en-US');
      UI.modal({ icon: '🧠', title: t('chat.infoT', { pet: p.pet.name }), body: h('div', { class: 'chat-info' }, I.raw('chat.info').map((x) => h('p', null, x.replace('{n}', n)))) });
    };
    UI.show(h('div', { class: 'screen chat-screen' },
      h('header', { class: 'topbar chat-head' },
        h('button', { class: 'icon-btn', 'aria-label': t('back'), onclick: () => UI.go('home') }, '←'),
        h('button', { class: 'chat-who', onclick: info, 'aria-label': t('chat.infoT', { pet: p.pet.name }) }, head,
          h('div', null, h('b', null, t('act.chat', { pet: p.pet.name })), h('small', { class: 'offline-badge' }, t('chat.offline')))),
        h('div', { class: 'spacer' }),
        h('button', { class: 'icon-btn', 'aria-label': t('chat.infoT', { pet: p.pet.name }), onclick: info }, 'ℹ️')),
      log, chipRow, form), 'chat');
    UI.setKey(null);

    const scroll = () => requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
    const kidMsg = (text) => h('div', { class: 'msg kid' }, h('div', { class: 'msg-bubble' }, text), h('span', { class: 'avatar' }, p.avatar));
    function buddyMsg(r) {
      const parts = [h('div', { class: 'msg-text' }, r.text)];
      if (r.big) parts.push(h('div', { class: 'chat-big' }, r.big));
      const qv = r.quiz && r.quiz.q.visual;
      if (qv && !(qv.type === 'big' && r.text.includes(qv.text))) { const v = LK.games.renderVisual(qv, {}); if (v) parts.push(h('div', { class: 'chat-visual' }, v)); }
      if (r.clock) parts.push(h('div', { class: 'chat-visual small', html: LK.games.clockSvg(r.clock.h, r.clock.m) }));
      if (r.shape) parts.push(h('div', { class: 'chat-visual small', html: LK.games.shapeSvg(r.shape.shape, r.shape.color) }));
      if (r.spell) parts.push(h('div', { class: 'spell-tiles', 'aria-label': r.spelled || r.spell.word }, r.spell.tiles.map((x, i) => h('span', { class: 'spell-tile' + (x.tricky ? ' tricky' : ''), style: { animationDelay: i * 70 + 'ms' } }, x.ch))));
      if (r.seq) parts.push(h('div', { class: 'chat-seq' }, r.seq.map((x, i) => h('span', { style: { animationDelay: Math.min(i, 20) * 40 + 'ms' } }, String(x)))));
      if (r.steps && r.steps.length) parts.push(h('ol', { class: 'chat-steps' }, r.steps.map((x) => h('li', null, x))));
      if (r.tip) parts.push(h('div', { class: 'chat-tip' }, '💡 ' + r.tip));
      const speak = h('button', { class: 'msg-speak', 'aria-label': t('chat.hear'), onclick: () => LK.Sound.speak(r.speak || r.text) }, '🔊');
      return h('div', { class: 'msg buddy' + (r.safety ? ' safety' : '') }, h('div', { class: 'msg-ava', html: P.svg(p.pet, { mood: r.mood === 'sleepy' ? 'sleepy' : r.mood === 'sad' ? 'sad' : r.mood || 'happy' }) }), h('div', { class: 'msg-bubble' }, parts, speak));
    }
    function setChips(chips) {
      C.chips = chips;
      chipRow.textContent = '';
      (chips || []).forEach((c) => {
        const chip = typeof c === 'string' ? { label: c, send: c } : c;
        chipRow.appendChild(h('button', { class: 'chip-btn' + (chip.go ? ' go' : '') + (chip.answer ? ' answer' : ''), type: 'button', onclick: () => {
          LK.Sound.play('tap');
          if (chip.go) return UI.go(chip.go === 'lightning' || chip.go === 'memory' ? 'intro' : chip.go, { id: chip.go });
          send(chip.send || chip.label, chip.intent ? { intent: chip.intent } : null, chip.label);
        } }, chip.label));
      });
    }
    let busy = false;
    function show(r, instant) {
      const el = buddyMsg(r);
      C.log.push(el);
      log.appendChild(el);
      head.innerHTML = P.svg(p.pet, { mood: r.mood === 'sleepy' || r.mood === 'sad' ? r.mood : 'ecstatic' });
      setChips(r.chips);
      scroll();
      if (!instant && (p.settings.readAloud || p.tier === 1)) LK.Sound.speak(r.speak || r.text);
    }
    function send(text, hint, label) {
      text = String(text || '').trim();
      if (!text || busy) return;
      busy = true;
      const km = kidMsg(label || text);
      C.log.push(km); log.appendChild(km);
      input.value = '';
      sendBtn.disabled = true;
      const typing = h('div', { class: 'msg buddy typing' }, h('div', { class: 'msg-ava', html: P.svg(p.pet, { mood: 'happy' }) }), h('div', { class: 'msg-bubble', 'aria-label': t('chat.thinking', { pet: p.pet.name }) }, h('span'), h('span'), h('span')));
      log.appendChild(typing); scroll();
      const r = C.brain.reply(text, ctx(), hint);
      const ev = S.chatEvent(p, r.event);
      UI.later(() => {
        typing.remove();
        busy = false;
        sendBtn.disabled = !input.value.trim();
        show(r);
        if (r.event && r.event.type === 'quiz') {
          if (r.event.correct) { LK.Sound.play('correct'); UI.confetti(40, log.lastChild); UI.later(() => { LK.Sound.play('coin'); UI.toast(`+${ev.coins} 🪙`, 1200); }, 300); }
          else LK.Sound.play('wrong');
        } else if (r.event && r.event.type === 'celebrate') { UI.confetti(60); LK.Sound.play('levelup'); }
        else LK.Sound.play('pop');
        ev.badges.forEach((b) => UI.badgePopup(b));
        if (!('ontouchstart' in root)) input.focus({ preventScroll: true });
      }, 350 + Math.min(500, r.text.length * 6));
    }
    form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
    input.addEventListener('input', () => { sendBtn.disabled = !input.value.trim(); });
    sendBtn.disabled = true;

    if (C.log.length) { C.log.forEach((el) => log.appendChild(el)); setChips(C.chips); scroll(); }
    else show(C.brain.welcome(ctx()), true);
  };

  // ---------- results ----------
  SCREENS.results = ({ act, summary, correct, total, memory, lightning }) => {
    const p = S.active();
    const s = summary;
    const title = s.stars === 3 ? t('res.amazing') : s.stars === 2 ? t('res.great') : s.stars === 1 ? t('res.good') : t('res.keep');
    const starEls = [0, 1, 2].map((i) => h('span', { class: 'big-star' + (i < s.stars ? ' on' : '') }, '★'));
    const line = lightning ? t('light.result', { n: lightning.score }) : memory ? t('res.memLine', { n: total, m: memory.moves }) : t('res.line', { c: correct, t: total });
    const info = [];
    if (lightning) info.push(h('div', { class: 'res-pill ' + (lightning.isBest ? 'up' : 'pet') }, lightning.isBest ? t('light.newBest') : '🏆 ' + t('light.best', { n: lightning.best })));
    if (s.levelChange > 0) info.push(h('div', { class: 'res-pill up' }, t('res.levelUp', { act: S.actName(act), n: s.newLevel })));
    else if (s.levelChange < 0) info.push(h('div', { class: 'res-pill down' }, t('res.levelDown', { n: s.newLevel })));
    if (s.isDaily) info.push(h('div', { class: 'res-pill daily' }, t('res.daily')));
    if (s.petLevelUp) info.push(h('div', { class: 'res-pill pet' }, t('res.petLv', { pet: p.pet.name, n: s.petLevelUp })));

    const coinEl = h('div', { class: 'res-coins' }, '+', h('b', null, '0'), ' 🪙');
    const buddy = UI.petMini(p, { text: s.stars >= 2 ? t('res.cheer', { name: p.name }) : t('res.together') });
    const replay = () => (S.timeLimitReached(p) ? UI.go('break') : act.kind === 'memory' ? LK.games.startMemory() : act.kind === 'lightning' ? LK.games.startLightning() : LK.games.startQuiz(act.id));
    UI.show(h('div', { class: 'screen results', style: { '--act': act.color } },
      h('main', { class: 'content' },
        h('div', { class: 'res-card pop-in' },
          h('div', { class: 'res-ic' }, act.icon),
          h('h1', null, title), h('div', { class: 'big-stars' }, starEls),
          h('p', { class: 'lead' }, line), coinEl, info,
          h('div', { class: 'res-btns' },
            h('button', { class: 'btn btn-primary big', autofocus: true, onclick: replay }, t('res.again')),
            h('button', { class: 'btn btn-soft big', onclick: () => UI.go('home') }, t('res.home')),
            p.pet.hatched ? h('button', { class: 'btn btn-soft big', onclick: () => UI.go('pet') }, `🐾 ${p.pet.name}`) : null)),
        buddy.el)), 'results');
    UI.setKey((e) => { if (e.key === 'Enter') replay(); });

    (async () => {
      const tk = token;
      for (let i = 0; i < s.stars; i++) { await wait(380); if (tk !== token) return; starEls[i].classList.add('pop'); LK.Sound.play('pop'); }
      if (s.stars === 3) UI.confetti(80);
      const steps = 20;
      for (let i = 1; i <= steps; i++) { await wait(30); if (tk !== token) return; coinEl.querySelector('b').textContent = Math.round((s.coins * i) / steps); }
      LK.Sound.play('coin');
      UI.refreshCoins();
      if (s.stars >= 2) buddy.cheer();
      await wait(500); if (tk !== token) return;
      if (s.hatchedNow) await hatchOverlay(p);
      else if (s.evolved) await evolveOverlay(p, s.evolved);
      s.badges.forEach((b) => UI.badgePopup(b));
      if (tk === token) buddy.el.querySelector('.mini-pet').innerHTML = P.svg(p.pet, { mood: 'ecstatic' });
    })();
  };

  function hatchOverlay(p) {
    return new Promise((resolve) => {
      const art = h('div', { class: 'hatch-art', html: P.svg(Object.assign({}, p.pet, { hatched: false, hatchProgress: 0 }), { cls: 'wobble' }) });
      const msg = h('h2', null, t('hatch.happening'));
      const btn = h('button', { class: 'btn btn-primary big hidden' }, t('hatch.hooray'));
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
        msg.textContent = t('hatch.meet', { pet: p.pet.name });
        msg.after(h('p', { class: 'lead' }, t('hatch.text', { pet: p.pet.name })));
        UI.confetti(120);
        btn.classList.remove('hidden'); btn.focus();
      })();
      btn.addEventListener('click', () => { ov.remove(); resolve(); });
    });
  }
  function evolveOverlay(p, stageId) {
    return new Promise((resolve) => {
      const art = h('div', { class: 'hatch-art glow', html: P.svg(p.pet, { mood: 'ecstatic', cls: 'born' }) });
      const btn = h('button', { class: 'btn btn-primary big' }, t('evo.wow'));
      const ov = h('div', { class: 'overlay hatch' }, h('div', { class: 'hatch-card' }, art, h('h2', null, t('evo.title', { pet: p.pet.name })), h('p', { class: 'lead' }, t('evo.' + stageId, { pet: p.pet.name })), btn));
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
    const art = h('button', { class: 'pet-big', 'aria-label': t('pet.petIt'), html: P.svg(pet, { cls: 'bob' }) });
    const bubble = h('div', { class: 'bubble big' }, P.say(pet, p.name));
    const stage = h('div', { class: 'pet-stage room-' + pet.room }, h('div', { class: 'room-deco' }), bubble, art);
    const needs = h('div', { class: 'needs big' });
    const info = h('div', { class: 'pet-info' });
    const say = (x) => { bubble.textContent = x; bubble.classList.remove('pop-in'); void bubble.offsetWidth; bubble.classList.add('pop-in'); };
    const redraw = (mood) => { art.innerHTML = P.svg(pet, { cls: 'bob', mood }); drawNeeds(); };
    function drawNeeds() {
      needs.textContent = '';
      if (pet.hatched) needs.append(bar(t('need.food'), pet.hunger, 'food'), bar(t('need.fun'), pet.fun, 'fun'), bar(t('need.energy'), pet.energy, 'energy'));
      info.textContent = '';
      const lvl = P.levelFromXp(pet.xp), cur = P.xpForLevel(lvl), nxt = P.xpForLevel(lvl + 1);
      const ns = P.nextStage(pet);
      info.append(
        h('div', { class: 'pet-title' }, h('b', null, pet.name), h('button', { class: 'icon-btn small', 'aria-label': t('pet.rename'), onclick: rename }, '✏️')),
        h('div', { class: 'pet-sub' }, `${P.speciesName(pet.species)} · ${P.stageName(P.stageFor(pet).id)}${pet.hatched ? t('pet.level', { n: lvl }) : ''}`),
        pet.hatched ? h('div', { class: 'xp' }, h('div', { class: 'xp-track' }, h('div', { class: 'xp-fill', style: { width: Math.round(((pet.xp - cur) / (nxt - cur)) * 100) + '%' } })), h('small', null, t('pet.xp', { a: pet.xp - cur, b: nxt - cur }))) : h('p', { class: 'hint-text' }, t('pet.hatchHint')),
        ns && pet.hatched ? h('small', { class: 'hint-text' }, t('pet.grows', { stage: P.stageName(ns.id), n: ns.min })) : null);
    }
    drawNeeds();

    let lastPet = 0;
    art.addEventListener('click', (e) => {
      const now = Date.now();
      if (!pet.hatched) { LK.Sound.play('tap'); art.classList.remove('shake'); void art.offsetWidth; art.classList.add('shake'); say(P.say(pet, p.name, 'egg')); return; }
      if (pet.sleepingUntil > now) { say(t('pet.shh')); return; }
      floatAt(stage, e, pick(['💖', '💕', '✨', '💗']));
      if (now - lastPet < 500) return;
      lastPet = now;
      pet.fun = Math.min(100, pet.fun + 1.5); S.save();
      LK.Sound.play('giggle'); say(P.say(pet, p.name, 'pet')); redraw('ecstatic');
      UI.later(() => redraw(), 1500);
    });

    const tray = h('div', { class: 'tray' });
    const showFood = () => {
      tray.textContent = '';
      tray.append(h('div', { class: 'tray-title' }, t('pet.snack')), h('div', { class: 'tray-items' }, S.FOOD.map((f) => {
        const b = h('button', { class: 'food-btn' + (p.coins < f.price ? ' poor' : ''), dataset: { food: f.id } }, h('span', { class: 'food-ic' }, f.icon), h('small', null, S.itemName(f)), h('span', { class: 'price' }, `🪙 ${f.price}`));
        b.addEventListener('click', () => {
          const r = S.feed(p, f.id);
          if (!r.ok) {
            LK.Sound.play('wrong');
            say(r.reason === 'full' ? P.say(pet, p.name, 'full') : r.reason === 'coins' ? t('pet.needCoins') : t('pet.stillEgg'));
            return;
          }
          flyFood(b, art, f.icon);
          UI.later(() => { LK.Sound.play('nom'); say(P.say(pet, p.name, 'fed')); redraw('ecstatic'); UI.refreshCoins(); r.badges.forEach((x) => UI.badgePopup(x)); UI.later(() => redraw(), 1600); }, 600);
        });
        return b;
      })));
    };
    const doNap = () => {
      if (!pet.hatched) return say(P.say(pet, p.name, 'egg'));
      if (pet.energy >= 95) return say(t('pet.notSleepy'));
      S.nap(p, 20); napOverlay(p, () => { redraw(); say(t('pet.greatNow')); });
    };
    const doPlay = () => {
      if (!pet.hatched) return say(P.say(pet, p.name, 'egg'));
      if (pet.energy < 8) return say(t('pet.tooTired'));
      bubbleGame(stage, (popped) => {
        const r = S.play(p, Math.min(25, 5 + popped * 2));
        redraw('ecstatic'); say(popped ? t('pet.popped', { n: popped }) : t('pet.funDone'));
        r.badges && r.badges.forEach((x) => UI.badgePopup(x));
        UI.later(() => redraw(), 1600);
      });
    };
    const actions = h('div', { class: 'pet-actions' },
      h('button', { class: 'act-btn feed', onclick: showFood }, h('span', null, '🍎'), t('pet.feed')),
      h('button', { class: 'act-btn play', onclick: doPlay }, h('span', null, '🫧'), t('pet.play')),
      h('button', { class: 'act-btn nap', onclick: doNap }, h('span', null, '😴'), t('pet.nap')),
      h('button', { class: 'act-btn wear', onclick: () => UI.go('shop', { tab: 'hat' }) }, h('span', null, '👗'), t('pet.dress')),
      p.settings.chat ? h('button', { class: 'act-btn talk', onclick: () => UI.go('chat') }, h('span', null, '💬'), t('pet.talk')) : null);
    function rename() {
      const input = h('input', { class: 'text-input', type: 'text', maxlength: '14', value: pet.name, 'aria-label': t('pet.renameT') });
      UI.modal({ title: t('pet.renameT'), body: input, buttons: [{ label: t('save'), cls: 'btn-primary', onClick: () => { const v = input.value.trim(); if (v) { pet.name = v.slice(0, 14); S.save(); SCREENS.pet(); } } }, { label: t('cancel') }] });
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
    let left = 20;
    const count = h('div', { class: 'nap-count' }, `${left}s`);
    const wakeBtn = h('button', { class: 'btn btn-soft' }, t('pet.wake'));
    const ov = h('div', { class: 'overlay nap' }, h('div', { class: 'nap-stars' }), h('div', { class: 'hatch-card dark' }, h('div', { class: 'hatch-art', html: P.svg(pet, { mood: 'sleep' }) }), h('h2', null, t('pet.napping', { pet: pet.name })), count, wakeBtn));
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
  function bubbleGame(stage, done) {
    const layer = h('div', { class: 'bubble-layer' });
    const timer = h('div', { class: 'bubble-timer' }, '10');
    layer.appendChild(timer);
    stage.appendChild(layer);
    let popped = 0, left = 10, ended = false;
    const spawn = setInterval(() => {
      const b = h('button', { class: 'soap', 'aria-label': 'bubble', style: { left: 8 + Math.random() * 80 + '%', animationDuration: 3 + Math.random() * 2 + 's', width: 44 + Math.random() * 30 + 'px' } });
      b.style.height = b.style.width;
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); popped++; b.classList.add('popped'); LK.Sound.play('pop'); setTimeout(() => b.remove(), 200); });
      b.addEventListener('animationend', () => b.remove());
      layer.appendChild(b);
    }, 420);
    const tk = setInterval(() => { left--; timer.textContent = String(left); if (left <= 0) end(); }, 1000);
    function end() { if (ended) return; ended = true; clearInterval(spawn); clearInterval(tk); layer.remove(); done(popped); }
    UI.onLeave(() => { clearInterval(spawn); clearInterval(tk); ended = true; });
  }

  // ---------- Style Studio (shop + wardrobe + makeover) ----------
  // Backgrounds of the rooms for photos (the same colours as the .room-* CSS backgrounds).
  const ROOM_PAINT = {
    meadow: [['#bfe9ff', 0], ['#e3f6ff', 0.55], ['#9fe08f', 0.55], ['#7dd36e', 1]],
    beach: [['#8fd8ff', 0], ['#c9efff', 0.45], ['#5fc6ff', 0.45], ['#3fb3f0', 0.58], ['#ffe3a3', 0.58], ['#ffd27a', 1]],
    forest: [['#cdeffd', 0], ['#e8f8ef', 0.52], ['#8fd59a', 0.52], ['#6fbf7d', 1]],
    candy: [['#ffd1ec', 0], ['#ffe6f4', 0.55], ['#c9b3ff', 0.55], ['#b89cff', 1]],
    ocean: [['#48c6ef', 0], ['#2a8fd8', 0.7], ['#f6d58e', 0.7], ['#e9c06b', 1]],
    space: [['#1b1446', 0], ['#3b2a8a', 1]],
    winter: [['#a9cdfc', 0], ['#dcebff', 0.55], ['#ffffff', 0.55], ['#e6efff', 1]],
    castle: [['#ffd6a5', 0], ['#fdffb6', 0.5], ['#cdb4db', 0.5], ['#b79ccf', 1]],
  };
  const LOOK_KEY = { pattern: 'pattern', patternColor: 'pcolor', eyes: 'eyes', eyeColor: 'ecolor', cheeks: 'cheeks' };

  SCREENS.shop = (params) => {
    const p = S.active(); const pet = p.pet;
    const TABS = ['color', 'pattern', 'eyes', 'hat', 'glasses', 'neck', 'back', 'hand', 'fx', 'room'];
    let tab = TABS.includes(params && params.tab) ? params.tab : 'color';
    let trying = null; // { slot, id }: something not owned (or a locked colour) shown on the buddy
    let undo = null; // the look before "Surprise me"
    const lvl = P.levelFromXp(pet.xp);
    const allColors = Object.keys(P.COLORS).concat(Object.keys(P.SPECIAL));

    const stage = h('div', { class: 'studio-stage' });
    const bubble = h('div', { class: 'bubble studio-bubble' }, pet.hatched ? I.pick('pet.looksNew') : t('shop.tipEgg'));
    const art = h('div', { class: 'studio-pet' });
    stage.append(bubble, art);
    const tryBar = h('div', { class: 'studio-try', 'aria-live': 'polite' });
    const undoBtn = h('button', { class: 'btn btn-soft small', onclick: doUndo }, t('studio.undo'));
    const actions = h('div', { class: 'studio-actions' },
      h('button', { class: 'btn btn-primary small surprise-btn', onclick: surprise }, t('studio.surprise')), undoBtn,
      h('button', { class: 'btn btn-soft small photo-btn', onclick: photo }, t('studio.photo')));
    const body = h('div', { class: 'studio-body' });
    const tabEls = TABS.map((id) => h('button', { class: 'tab', role: 'tab', dataset: { tab: id }, onclick: () => { tab = id; trying = null; LK.Sound.play('tap'); draw(); } }, t('shop.' + id)));

    const previewPet = () => {
      const wear = Object.assign({}, pet.wear);
      if (trying && S.SLOTS.includes(trying.slot)) wear[trying.slot] = trying.id;
      return Object.assign({}, pet, { hatched: true, wear, color: trying && trying.slot === 'color' ? trying.id : pet.color });
    };
    const say = (x) => { bubble.textContent = x; bubble.classList.remove('pop-in'); void bubble.offsetWidth; bubble.classList.add('pop-in'); };
    const cheer = () => { if (pet.hatched) say(I.pick('pet.looksNew')); };
    const done = (r) => { (r && r.badges || []).forEach((b) => UI.badgePopup(b)); };

    function drawPreview() {
      const room = trying && trying.slot === 'room' ? trying.id : pet.room;
      stage.className = 'studio-stage room-' + room;
      art.innerHTML = P.svg(previewPet(), { mood: 'happy', cls: 'bob' });
      undoBtn.disabled = !undo;
      tryBar.textContent = '';
      if (!trying) { tryBar.append(h('b', null, pet.name), h('span', null, `${P.speciesName(pet.species)}${pet.hatched ? t('pet.level', { n: lvl }) : ''}`)); return; }
      if (trying.slot === 'color') {
        tryBar.append(h('b', null, t('studio.trying', { item: t('color.' + trying.id) })), h('span', { class: 'lock-note' }, t('studio.colorLocked', { n: P.COLOR_LOCK[trying.id] })));
        return;
      }
      const it = S.SHOP.find((x) => x.id === trying.id);
      tryBar.append(h('b', null, t('studio.trying', { item: S.itemName(it) })));
      if (lvl < it.lvl) tryBar.append(h('span', { class: 'lock-note' }, t('studio.needLvl', { pet: pet.name, n: it.lvl })));
      else {
        const poor = p.coins < it.price;
        tryBar.append(h('button', { class: 'btn btn-buy' + (poor ? ' poor' : ''), onclick: () => buy(it) }, t('studio.buy', { p: it.price })));
        if (poor) tryBar.append(h('span', { class: 'lock-note' }, t('studio.poor', { n: it.price - p.coins })));
      }
    }

    function buy(it) {
      if (p.coins < it.price) {
        LK.Sound.play('wrong');
        return UI.modal({ icon: '🪙', title: t('shop.poorT'), body: t('shop.poorB', { n: it.price - p.coins }), buttons: [{ label: t('ob.learn'), cls: 'btn-primary', onClick: () => UI.go('home') }, { label: t('ok') }] });
      }
      const r = S.buy(p, it.id);
      if (!r.ok) return;
      trying = null;
      LK.Sound.play('coin'); UI.confetti(40); UI.refreshCoins();
      UI.toast(t('shop.got', { pet: pet.name, item: S.itemName(it) }));
      done(r); cheer(); draw();
    }

    // one choice tile: a picture, a name and a little note (price, lock, tick)
    function tile(opts) {
      const b = h('button', { class: 'opt' + (opts.on ? ' on' : '') + (opts.locked ? ' locked' : '') + (opts.cls ? ' ' + opts.cls : ''), 'aria-pressed': String(!!opts.on), dataset: opts.data || {}, onclick: opts.onClick },
        opts.pic, h('span', { class: 'opt-name' }, opts.name), opts.note ? h('span', { class: 'opt-note' }, opts.note) : null);
      return b;
    }
    const swatch = (bg, extra) => h('span', { class: 'swatch-dot', style: { background: bg } }, extra || '');
    const thumb = (petObj, view) => h('span', { class: 'opt-pic', html: P.svg(petObj, { mood: 'happy', view }) });
    const section = (title, nodes, cls) => h('div', { class: 'studio-section' }, title ? h('h3', null, title) : null, h('div', { class: 'studio-grid' + (cls ? ' ' + cls : '') }, nodes));

    function setLook(key, value) {
      const r = S.setLook(p, key, value);
      if (!r.ok) return;
      trying = null; LK.Sound.play('pop'); done(r); cheer(); draw();
    }

    function drawColor() {
      return section(null, allColors.map((id) => {
        const need = P.COLOR_LOCK[id] || 1;
        const locked = lvl < need;
        return tile({
          pic: swatch(P.colorSwatch(id), locked ? '🔒' : ''), name: t('color.' + id), on: pet.color === id && !(trying && trying.slot === 'color'), locked, cls: 'color-opt',
          note: locked ? t('shop.locked', { n: need }) : null, data: { color: id },
          onClick: () => { if (locked) { trying = { slot: 'color', id }; LK.Sound.play('tap'); draw(); } else setLook('color', id); },
        });
      }), 'swatches');
    }
    function lookTiles(key, view) {
      return P.LOOKS[key].map((v) => tile({
        pic: thumb(Object.assign({}, pet, { hatched: true, look: Object.assign({}, P.lookOf(pet), { [key]: v }) }), view),
        name: t(LOOK_KEY[key] + '.' + v), on: P.lookOf(pet)[key] === v, data: { [key]: v }, onClick: () => setLook(key, v),
      }));
    }
    function colorTiles(key, colors) {
      return P.LOOKS[key].map((v) => tile({
        pic: swatch(colors[v] || 'conic-gradient(#ff9ccf, #ffd95e, #7ee29a, #7cc2ff, #b99bff, #ff9ccf)'), name: t(LOOK_KEY[key] + '.' + v),
        on: P.lookOf(pet)[key] === v, cls: 'color-opt', data: { [key]: v }, onClick: () => setLook(key, v),
      }));
    }
    function drawItems(slot) {
      const worn = pet.wear[slot];
      const view = slot === 'hat' ? 'head' : slot === 'glasses' ? 'face' : 'full';
      const none = tile({
        pic: thumb(Object.assign({}, pet, { hatched: true, wear: Object.assign({}, pet.wear, { [slot]: null }) }), view), name: t('studio.none'), on: !worn && !trying, data: { item: 'none' },
        onClick: () => { trying = null; S.unequip(p, slot); LK.Sound.play('pop'); draw(); },
      });
      return section(null, [none].concat(S.SHOP.filter((it) => it.slot === slot).map((it) => {
        const owned = p.owned.includes(it.id);
        const locked = !owned && lvl < it.lvl;
        return tile({
          pic: thumb(Object.assign({}, pet, { hatched: true, wear: Object.assign({}, pet.wear, { [slot]: it.id }) }), view),
          name: S.itemName(it), on: worn === it.id || (trying && trying.id === it.id), locked,
          note: owned ? (worn === it.id ? t('shop.wearing') : t('studio.owned')) : locked ? t('shop.locked', { n: it.lvl }) : `🪙 ${it.price}`, data: { item: it.id },
          onClick: () => pickItem(it),
        });
      })));
    }
    function drawRooms() {
      return section(null, S.SHOP.filter((it) => it.slot === 'room').map((it) => {
        const owned = p.owned.includes(it.id);
        const locked = !owned && lvl < it.lvl;
        return tile({
          pic: h('span', { class: 'opt-pic room-swatch room-' + it.id }, h('span', null, it.icon)), name: S.itemName(it),
          on: pet.room === it.id || (trying && trying.id === it.id), locked,
          note: owned ? (pet.room === it.id ? t('shop.using') : t('studio.owned')) : locked ? t('shop.locked', { n: it.lvl }) : it.price ? `🪙 ${it.price}` : t('studio.free'), data: { item: it.id },
          onClick: () => pickItem(it),
        });
      }));
    }
    function pickItem(it) {
      LK.Sound.play('pop');
      if (p.owned.includes(it.id)) {
        trying = null;
        const got = [];
        S.equip(p, it.id, got);
        done({ badges: got }); cheer();
      } else trying = { slot: it.slot, id: it.id };
      draw();
    }

    function draw() {
      tabEls.forEach((el, i) => { el.classList.toggle('on', TABS[i] === tab); el.setAttribute('aria-selected', String(TABS[i] === tab)); });
      body.textContent = '';
      if (tab === 'color') body.append(drawColor());
      else if (tab === 'pattern') body.append(section(null, lookTiles('pattern', 'full')), section(t('studio.patternColor'), colorTiles('patternColor', P.PATTERN_COLORS), 'swatches'));
      else if (tab === 'eyes') body.append(section(t('studio.eyes'), lookTiles('eyes', 'face')), section(t('studio.eyeColor'), colorTiles('eyeColor', P.EYE_COLORS), 'swatches'), section(t('studio.cheeks'), lookTiles('cheeks', 'face')));
      else if (tab === 'room') body.append(drawRooms());
      else body.append(drawItems(tab));
      drawPreview();
    }

    function surprise() {
      undo = { color: pet.color, look: Object.assign({}, P.lookOf(pet)), wear: Object.assign({}, pet.wear) };
      const rnd = (a) => a[Math.floor(Math.random() * a.length)];
      const got = [];
      pet.color = rnd(allColors.filter((id) => lvl >= (P.COLOR_LOCK[id] || 1)));
      pet.look = {};
      Object.keys(P.LOOKS).forEach((k) => { pet.look[k] = rnd(P.LOOKS[k]); });
      S.SLOTS.forEach((slot) => {
        const mine = S.SHOP.filter((x) => x.slot === slot && p.owned.includes(x.id));
        pet.wear[slot] = mine.length && Math.random() < 0.65 ? rnd(mine).id : null;
      });
      S.award(p, 'makeover', got);
      S.save();
      trying = null;
      LK.Sound.play('levelup'); done({ badges: got }); cheer(); draw();
    }
    function doUndo() {
      if (!undo) return;
      Object.assign(pet, { color: undo.color, look: undo.look, wear: undo.wear });
      undo = null; S.save(); LK.Sound.play('whoosh'); draw();
    }

    // a picture of the buddy in its room, saved like a drawing (Android: Pictures/LearnKit)
    async function photo() {
      const W = 800;
      const c = document.createElement('canvas'); c.width = W; c.height = W;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, W);
      (ROOM_PAINT[pet.room] || ROOM_PAINT.meadow).forEach(([col, at]) => grad.addColorStop(at, col));
      g.fillStyle = grad; g.fillRect(0, 0, W, W);
      if (pet.room === 'space') { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 197) % W, (i * 89) % (W * 0.6), 1.5 + (i % 3), 0, 7); g.fill(); } }
      const svgText = P.svg(Object.assign({}, pet, { hatched: true }), { mood: 'happy' }).replace('<svg ', '<svg width="640" height="640" ');
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
      try { await img.decode(); } catch (e) { return; }
      g.drawImage(img, 80, 40, 640, 640);
      g.font = '700 46px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const label = pet.name;
      const w = Math.min(W - 80, g.measureText(label).width + 80);
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath(); if (g.roundRect) g.roundRect((W - w) / 2, W - 112, w, 76, 38); else g.rect((W - w) / 2, W - 112, w, 76); g.fill();
      g.fillStyle = '#5a3bc0'; g.fillText(label, W / 2, W - 72);
      LK.util.saveFile(`${pet.name.replace(/[^\p{L}\d-]+/gu, '') || 'buddy'}-${t('studio.photo').replace(/[^\p{L}]+/gu, '').toLowerCase() || 'photo'}.png`, 'image/png', c.toDataURL('image/png'));
      LK.Sound.play('coin');
      UI.toast(t('studio.photoSaved'));
    }

    draw();
    UI.show(h('div', { class: 'screen shop-screen studio' }, topBar(p), h('main', { class: 'content studio-main' },
      h('section', { class: 'studio-preview' }, stage, tryBar, actions),
      h('section', { class: 'studio-panel' }, h('h1', null, t('shop.title')), h('p', { class: 'hint-text' }, pet.hatched ? t('shop.tip') : t('shop.tipEgg')),
        h('div', { class: 'tabs studio-tabs', role: 'tablist' }, tabEls), body)), bottomNav('shop')), 'shop');
  };

  // ---------- badges ----------
  SCREENS.badges = () => {
    const p = S.active();
    const got = Object.keys(p.badges).filter((k) => S.BADGES.some((b) => b.id === k)).length;
    const totalCorrect = p.counters.correct;
    const grid = h('div', { class: 'badge-grid' }, S.BADGES.map((b) => {
      const when = p.badges[b.id];
      const tx = S.badgeText(b);
      return h('div', { class: 'badge' + (when ? ' got' : '') }, h('div', { class: 'badge-ic' }, when ? b.icon : '🔒'), h('b', null, tx.name), h('small', null, tx.desc));
    }));
    UI.show(h('div', { class: 'screen badges-screen' }, topBar(p), h('main', { class: 'content' },
      h('h1', null, t('badges.title')),
      h('div', { class: 'stat-cards' },
        statCard('🏅', `${got}/${S.BADGES.length}`, t('stat.badges')), statCard('📚', p.counters.lessons, t('stat.lessons')), statCard('✅', totalCorrect, t('stat.right')),
        statCard('⚡', p.counters.bestRun, t('stat.run')), statCard('🔥', p.streak.best, t('stat.dayStreak')), statCard('🏆', p.lightning.best, t('stat.lightning'))),
      grid), bottomNav('badges')), 'badges');
  };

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
        if (Number(val) === a * b) { lastRoute = { name: params.then || 'parent', params }; return (SCREENS[params.then] || SCREENS.parent)(params); }
        tries++; val = ''; msg.textContent = tries >= 3 ? t('gate.help') : t('gate.wrong');
        disp.classList.remove('shake'); void disp.offsetWidth; disp.classList.add('shake');
        if (tries >= 3) UI.later(() => UI.go(backTo), 1200);
      } else if (val.length < 3) val += k;
      disp.textContent = val || '?';
    };
    const pad = h('div', { class: 'keypad small' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) => h('button', { class: 'key' + (k === '✓' ? ' ok' : ''), onclick: () => press(k), 'aria-label': k === '⌫' ? 'delete' : k === '✓' ? 'enter' : k }, k)));
    UI.show(h('div', { class: 'screen gate' }, h('main', { class: 'content narrow' },
      h('div', { class: 'gate-card pop-in' }, h('div', { class: 'intro-ic' }, '👪'), h('h1', null, t('gate.title')),
        h('p', { class: 'lead' }, t('gate.ask', { reason: params.reason || t('reason.default') })),
        h('div', { class: 'vis-big' }, `${a} × ${b} = ?`), disp, pad, msg,
        h('button', { class: 'btn btn-soft', onclick: () => UI.go(backTo) }, '← ' + t('back'))))), 'gate');
    UI.setKey((e) => { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') press('✓'); });
  };

  // ---------- parent zone ----------
  SCREENS.parent = () => {
    const p = S.active();
    if (!p) return UI.go('welcome');
    const today = dateStr();
    const days = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(dateStr(d)); }
    const mins = days.map((d) => Math.round((p.usage[d] || 0) / 60));
    const maxM = Math.max(10, ...mins);
    const chart = h('div', { class: 'chart', role: 'img', 'aria-label': t('p.chartLabel', { list: mins.join(', ') }) },
      days.map((d, i) => h('div', { class: 'chart-col' + (d === today ? ' today' : '') }, h('small', null, String(mins[i])), h('div', { class: 'chart-bar', style: { height: Math.max(3, (mins[i] / maxM) * 100) + '%' } }), h('span', null, new Date(d + 'T12:00').toLocaleDateString(locale(), { weekday: 'short' })))));
    const learnActs = S.ACTIVITIES.filter((a) => a.kind === 'quiz' || a.kind === 'memory');
    const totalQ = learnActs.reduce((s, a) => s + (a.kind === 'quiz' ? p.stats[a.id].total : 0), 0);
    const totalC = learnActs.reduce((s, a) => s + (a.kind === 'quiz' ? p.stats[a.id].correct : 0), 0);
    const rows = learnActs.map((a) => {
      const st = p.stats[a.id];
      const lv = h('b', null, String(p.levels[a.id]));
      const adj = (d) => { p.levels[a.id] = Math.max(1, Math.min(10, p.levels[a.id] + d)); lv.textContent = p.levels[a.id]; S.save(); };
      return h('tr', null, h('td', null, `${a.icon} ${S.actName(a)}`),
        h('td', { class: 'lv-cell' }, h('button', { class: 'mini-btn', 'aria-label': t('p.lower'), onclick: () => adj(-1) }, '−'), lv, h('button', { class: 'mini-btn', 'aria-label': t('p.raise'), onclick: () => adj(1) }, '+')),
        h('td', null, String(st.rounds)), h('td', null, st.total && a.kind !== 'memory' ? Math.round((st.correct / st.total) * 100) + '%' : '—'), h('td', null, fmtMs(st.ms)));
    });
    const ranked = Object.entries(p.topics).filter(([, v]) => v.t >= 4).map(([k, v]) => ({ k, acc: v.c / v.t })).sort((x, y) => x.acc - y.acc);
    const strong = ranked.slice().reverse().filter((x) => x.acc >= 0.85).slice(0, 4);
    const needs = ranked.filter((x) => x.acc < 0.7).slice(0, 4);
    const topicLabel = (k) => { const [aid, tp] = k.split('|'); const a = S.activity(aid); return `${a ? a.icon : ''} ${I.topic(tp)}`; };

    const s = p.settings;
    const toggle = (key, tkey) => {
      const [label, desc] = I.raw(tkey);
      const input = h('input', { type: 'checkbox', checked: s[key] ? true : null, dataset: { setting: key } });
      input.addEventListener('change', () => { s[key] = input.checked; S.save(); LK.Sound.configure(s); });
      return h('label', { class: 'setting' }, h('div', null, h('b', null, label), h('small', null, desc)), h('span', { class: 'switch' }, input, h('span', { class: 'knob' })));
    };
    const limitSel = h('select', { class: 'select', 'aria-label': t('s.limit'), dataset: { setting: 'timeLimit' } }, [0, 10, 15, 20, 30, 45, 60, 90].map((m) => h('option', { value: m, selected: s.timeLimit === m ? true : null }, m ? t('s.minutes', { n: m }) : t('s.noLimit'))));
    limitSel.addEventListener('change', () => { s.timeLimit = Number(limitSel.value); S.save(); UI.toast(t('p.limitSaved')); });
    const tierSel = h('select', { class: 'select', 'aria-label': I.raw('s.age')[0] }, [1, 2, 3].map((n) => h('option', { value: n, selected: p.tier === n ? true : null }, t('s.ageOpt', { tier: S.tierName(n), a: S.TIERS[n].ages }))));
    tierSel.addEventListener('change', () => {
      const n = Number(tierSel.value);
      UI.modal({ title: t('p.ageT'), body: t('p.ageB', { tier: S.tierName(n) }), buttons: [
        { label: t('p.ageReset'), cls: 'btn-primary', onClick: () => { p.tier = n; S.ACTIVITIES.forEach((a) => (p.levels[a.id] = S.TIERS[n].start)); S.save(); SCREENS.parent(); } },
        { label: t('p.ageOnly'), onClick: () => { p.tier = n; S.save(); SCREENS.parent(); } },
        { label: t('cancel'), onClick: () => { tierSel.value = p.tier; } }] });
    });
    const extraToday = (s.extraMinutes || {})[today] || 0;
    const setRow = (tkey, control) => { const [label, desc] = I.raw(tkey); return h('div', { class: 'setting' }, h('div', null, h('b', null, label), h('small', null, desc)), control); };
    const section = (title, ...kids) => h('section', { class: 'p-section' }, h('h2', null, title), ...kids);
    const lvlTxt = p.pet.hatched ? t('parent.lvl', { n: P.levelFromXp(p.pet.xp) }) : '';
    UI.show(h('div', { class: 'screen parent' },
      h('header', { class: 'topbar' }, h('button', { class: 'icon-btn', 'aria-label': t('back'), onclick: () => UI.go('home') }, '←'), h('b', { class: 'p-title' }, t('parent.title')), h('div', { class: 'spacer' }), h('button', { class: 'btn btn-soft small', onclick: () => UI.go('welcome') }, t('top.switch'))),
      h('main', { class: 'content parent-content' },
        h('div', { class: 'p-hero' }, h('span', { class: 'avatar big' }, p.avatar), h('div', null, h('h1', null, p.name), h('small', null, t('parent.sub', { tier: S.tierName(p.tier), pet: p.pet.name, stage: P.stageName(P.stageFor(p.pet).id), lvl: lvlTxt })))),
        h('div', { class: 'stat-cards' },
          statCard('⏱️', t('p.min', { n: S.minutesToday(p) }), t('p.today')), statCard('🔥', p.streak.count, t('p.streak')), statCard('📚', p.counters.lessons, t('stat.lessons')),
          statCard('🎯', totalQ ? Math.round((totalC / totalQ) * 100) + '%' : '—', t('p.accuracy')), statCard('⚡', p.lightning.best, t('stat.lightning')), statCard('🪙', p.coins, t('p.coins'))),
        section(t('p.last7'), chart),
        section(t('p.progress'), h('div', { class: 'table-wrap' }, h('table', { class: 'p-table' }, h('thead', null, h('tr', null, I.raw('p.th').map((x) => h('th', null, x)))), h('tbody', null, rows))),
          h('p', { class: 'hint-text' }, t('p.progNote'))),
        section(t('p.insights'),
          h('div', { class: 'insights' },
            h('div', { class: 'insight good' }, h('b', null, t('p.strengths')), strong.length ? h('ul', null, strong.map((x) => h('li', null, `${topicLabel(x.k)} — ${Math.round(x.acc * 100)}%`))) : h('small', null, t('p.noStrengths'))),
            h('div', { class: 'insight warn' }, h('b', null, t('p.practice')), needs.length ? h('ul', null, needs.map((x) => h('li', null, `${topicLabel(x.k)} — ${Math.round(x.acc * 100)}%`))) : h('small', null, t('p.noPractice'))))),
        section(t('p.settings'),
          setRow('s.lang', langPicker()),
          toggle('sound', 's.sound'), toggle('voice', 's.voice'), toggle('readAloud', 's.read'), toggle('autoLevel', 's.auto'), toggle('chat', 's.chat'),
          h('div', { class: 'setting' }, h('div', null, h('b', null, t('s.limit')), h('small', null, t('s.used', { n: S.minutesToday(p) }) + (extraToday ? t('s.extra', { n: extraToday }) : ''))), limitSel),
          s.timeLimit ? h('button', { class: 'btn btn-soft small', onclick: () => { s.extraMinutes = { [today]: extraToday + 15 }; S.save(); UI.toast(t('p.added15')); SCREENS.parent(); } }, t('s.add15')) : null,
          setRow('s.age', tierSel),
          !LK.Sound.canSpeak() ? h('p', { class: 'hint-text' }, t('s.noTts')) : null),
        section(t('p.learners'),
          h('div', { class: 'row gap wrap' },
            h('button', { class: 'btn btn-soft', onclick: () => SCREENS.onboard({}) }, t('p.addLearner')),
            h('button', { class: 'btn btn-soft', onclick: exportData }, t('p.backup')),
            h('label', { class: 'btn btn-soft file-btn' }, t('p.restore'), h('input', { type: 'file', accept: 'application/json,.json', onchange: importData })),
            h('button', { class: 'btn btn-danger', onclick: () => confirmDelete(p) }, t('p.delete', { name: p.name })))),
        h('p', { class: 'hint-text center' }, t('p.privacy')))), 'parent');
  };
  function fmtMs(ms) { const m = Math.round((ms || 0) / 60000); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; }
  function confirmDelete(p) {
    UI.modal({ icon: '⚠️', title: t('p.deleteT', { name: p.name }), body: t('p.deleteB', { name: p.name, pet: p.pet.name }), buttons: [
      { label: t('p.keep'), cls: 'btn-primary' },
      { label: t('p.deleteForever'), cls: 'btn-danger', onClick: () => { S.deleteProfile(p.id); UI.toast(t('p.removed')); UI.go('welcome'); } }] });
  }
  function exportData() {
    LK.util.saveFile(`learnkit-backup-${dateStr()}.json`, 'application/json', JSON.stringify(S.data, null, 2));
    UI.toast(t('p.backupDone'));
  }
  function importData(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.profiles)) throw new Error('bad');
        UI.modal({ title: t('p.restoreT'), body: t('p.restoreB', { n: d.profiles.length }), buttons: [
          { label: t('p.restoreBtn'), cls: 'btn-primary', onClick: () => {
            S.data = { version: 1, lang: S.data.lang, profiles: d.profiles.filter((x) => x && x.id).map(S.migrateProfile), activeId: null };
            S.save(true); UI.toast(t('p.restored')); UI.go('welcome');
          } }, { label: t('cancel') }] });
      } catch (err) { UI.modal({ title: t('p.badFileT'), body: t('p.badFileB') }); }
    };
    r.readAsText(f);
  }

  // ---------- break (time limit) ----------
  SCREENS.break = () => {
    const p = S.active();
    UI.show(h('div', { class: 'screen break' }, h('main', { class: 'content narrow' },
      h('div', { class: 'gate-card pop-in' },
        h('div', { class: 'hatch-art', html: P.svg(p.pet, { mood: p.pet.hatched ? 'sleep' : undefined }) }),
        h('h1', null, t('break.title')), h('p', { class: 'lead' }, t('break.text', { name: p.name, pet: p.pet.name })), h('p', { class: 'hint-text' }, t('break.ideas')),
        h('div', { class: 'row gap wrap center' },
          h('button', { class: 'btn btn-soft', onclick: () => UI.go('welcome') }, t('top.switch')),
          h('button', { class: 'btn btn-soft', onclick: () => SCREENS.gate({ then: 'parent', reason: t('reason.limit') }) }, '👪 ' + t('nav.grownups')))))), 'break');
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

    setInterval(() => {
      const pr = S.active();
      if (!pr || document.visibilityState !== 'visible') return;
      if (Date.now() - lastInteract > 120000) return;
      if (['welcome', 'onboard', 'gate', 'parent', 'break'].includes(currentScreen)) return;
      S.addUsage(pr, 10);
      S.save();
      if (S.timeLimitReached(pr) && currentScreen !== 'break' && currentScreen !== 'game' && !document.querySelector('.overlay')) UI.go('break');
    }, 10000);
    setInterval(() => { const pr = S.active(); if (pr) { P.tick(pr.pet); S.save(); } }, 60000);
    document.addEventListener('visibilitychange', () => { const pr = S.active(); if (pr && document.visibilityState === 'hidden') { P.tick(pr.pet); S.save(true); } });
    root.addEventListener('pagehide', () => S.save(true));

    try {
      history.replaceState({ lk: 'base' }, '');
      history.pushState({ lk: 'app' }, '');
      root.addEventListener('popstate', () => { history.pushState({ lk: 'app' }, ''); goBack(); });
    } catch (e) { /* ignore */ }

    // The Android app asks before closing: back steps out of games and screens, and only leaves from home.
    root.LKAndroidBack = () => (goBack() ? 'handled' : 'exit');

    // the Android app ships every file inside the app, so it needs no offline cache
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/[?&]nosw/.test(location.search) && !root.LearnKitAndroid) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  /** Back button / gesture. Returns false when there is nothing left to go back to. */
  function goBack() {
    if (document.querySelector('.overlay')) return true; // a dialog is open: it stays until answered
    if (currentScreen === 'game') { const x = document.querySelector('.game-head .icon-btn'); if (x) x.click(); return true; }
    if (currentScreen !== 'home' && S.active()) { UI.go('home'); return true; }
    return false;
  }
  LK.boot = boot;
  boot();
})(window);
