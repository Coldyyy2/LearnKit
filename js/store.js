/* LearnKit – profiles, persistence, rewards, badges, shop. */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});
  const { dateStr, daysBetween, uid, hashStr } = LK.util;
  const KEY = 'learnkit.v1';
  const VERSION = 1;

  const ACTIVITIES = [
    { id: 'math', name: 'Math Mania', icon: '🔢', color: '#ff8a5b', blurb: 'Add, take away, times & more', kind: 'quiz', ages: [1, 2, 3] },
    { id: 'count', name: 'Counting Garden', icon: '🌻', color: '#ffc93c', blurb: 'Count, group & compare', kind: 'quiz', ages: [1, 2] },
    { id: 'spell', name: 'Spell It!', icon: '🔤', color: '#6bcb77', blurb: 'Build words letter by letter', kind: 'quiz', ages: [1, 2, 3] },
    { id: 'words', name: 'Word Wizard', icon: '🪄', color: '#b47cff', blurb: 'Letters, rhymes & opposites', kind: 'quiz', ages: [1, 2, 3] },
    { id: 'patterns', name: 'Pattern Party', icon: '🧩', color: '#4d96ff', blurb: 'What comes next?', kind: 'quiz', ages: [1, 2, 3] },
    { id: 'clock', name: 'Clock Quest', icon: '⏰', color: '#ff6b9a', blurb: 'Learn to tell the time', kind: 'quiz', ages: [2, 3] },
    { id: 'shapes', name: 'Shapes & Colors', icon: '🔷', color: '#2ec4b6', blurb: 'Shapes, sides & color mixing', kind: 'quiz', ages: [1, 2, 3] },
    { id: 'quiz', name: 'Brain Quiz', icon: '🧠', color: '#9b5de5', blurb: 'Animals, space & science', kind: 'quiz', ages: [1, 2, 3] },
    { id: 'memory', name: 'Memory Match', icon: '🃏', color: '#f15bb5', blurb: 'Flip cards, find pairs', kind: 'memory', ages: [1, 2, 3] },
    { id: 'chat', name: 'Ask Buddy', icon: '💬', color: '#7c5cff', blurb: 'Offline AI helper', kind: 'chat', ages: [1, 2, 3] },
    { id: 'lightning', name: 'Lightning Round', icon: '⚡', color: '#ff9f1c', blurb: '60 seconds', kind: 'lightning', ages: [1, 2, 3] },
    { id: 'art', name: 'Art Studio', icon: '🎨', color: '#00bbf9', blurb: 'Draw, paint & stamp', kind: 'art', ages: [1, 2, 3] },
  ];
  const TIERS = {
    1: { name: 'Little Learner', ages: '4–5', start: 1, questions: 6 },
    2: { name: 'Explorer', ages: '6–7', start: 3, questions: 8 },
    3: { name: 'Champion', ages: '8–10', start: 6, questions: 10 },
  };
  const AVATARS = ['🦸', '🧚', '🧑‍🚀', '🥷', '🧜', '🦖', '🐯', '🦊', '🐼', '🦄', '🐸', '🐵', '🤖', '👑', '🌟', '⚽'];

  // Everything for the Style Studio. lvl = buddy level needed to buy it. Drawings live in js/pet-items.js.
  const SHOP = [
    // hats
    { id: 'party', slot: 'hat', icon: '🥳', price: 25, lvl: 1 },
    { id: 'bow', slot: 'hat', icon: '🎀', price: 25, lvl: 1 },
    { id: 'flower', slot: 'hat', icon: '🌸', price: 30, lvl: 1 },
    { id: 'cap', slot: 'hat', icon: '🧢', price: 40, lvl: 2 },
    { id: 'chef', slot: 'hat', icon: '👨‍🍳', price: 45, lvl: 2 },
    { id: 'beanie', slot: 'hat', icon: '🧶', price: 45, lvl: 3 },
    { id: 'headphones', slot: 'hat', icon: '🎧', price: 60, lvl: 3 },
    { id: 'pirate', slot: 'hat', icon: '🏴‍☠️', price: 70, lvl: 4 },
    { id: 'tophat', slot: 'hat', icon: '🎩', price: 70, lvl: 4 },
    { id: 'wizard', slot: 'hat', icon: '🧙', price: 90, lvl: 6 },
    { id: 'astronaut', slot: 'hat', icon: '🧑‍🚀', price: 120, lvl: 7 },
    { id: 'crown', slot: 'hat', icon: '👑', price: 150, lvl: 8 },
    // glasses
    { id: 'round', slot: 'glasses', icon: '👓', price: 30, lvl: 1 },
    { id: 'goggles', slot: 'glasses', icon: '🥽', price: 40, lvl: 2 },
    { id: 'hearts', slot: 'glasses', icon: '😍', price: 45, lvl: 2 },
    { id: 'mask', slot: 'glasses', icon: '🦹', price: 55, lvl: 3 },
    { id: 'shades', slot: 'glasses', icon: '🕶️', price: 60, lvl: 3 },
    { id: '3d', slot: 'glasses', icon: '🎬', price: 50, lvl: 4 },
    { id: 'stars', slot: 'glasses', icon: '🤩', price: 80, lvl: 5 },
    { id: 'monocle', slot: 'glasses', icon: '🧐', price: 90, lvl: 6 },
    // neck
    { id: 'bowtie', slot: 'neck', icon: '🎗️', price: 30, lvl: 1 },
    { id: 'bandana', slot: 'neck', icon: '🧡', price: 30, lvl: 1 },
    { id: 'scarf', slot: 'neck', icon: '🧣', price: 40, lvl: 2 },
    { id: 'bell', slot: 'neck', icon: '🔔', price: 40, lvl: 2 },
    { id: 'necklace', slot: 'neck', icon: '📿', price: 55, lvl: 3 },
    { id: 'tie', slot: 'neck', icon: '👔', price: 50, lvl: 3 },
    { id: 'lei', slot: 'neck', icon: '🌺', price: 60, lvl: 4 },
    { id: 'medal', slot: 'neck', icon: '🏅', price: 100, lvl: 6 },
    // on the back
    { id: 'backpack', slot: 'back', icon: '🎒', price: 50, lvl: 2 },
    { id: 'fairy', slot: 'back', icon: '🧚', price: 80, lvl: 4 },
    { id: 'butterfly', slot: 'back', icon: '🦋', price: 90, lvl: 5 },
    { id: 'cape', slot: 'back', icon: '🦸', price: 120, lvl: 7 },
    { id: 'angel', slot: 'back', icon: '😇', price: 130, lvl: 8 },
    { id: 'jetpack', slot: 'back', icon: '🚀', price: 150, lvl: 9 },
    // held in a paw
    { id: 'balloon', slot: 'hand', icon: '🎈', price: 20, lvl: 1 },
    { id: 'lollipop', slot: 'hand', icon: '🍭', price: 25, lvl: 1 },
    { id: 'flowers', slot: 'hand', icon: '💐', price: 30, lvl: 2 },
    { id: 'icecream', slot: 'hand', icon: '🍦', price: 30, lvl: 2 },
    { id: 'book', slot: 'hand', icon: '📘', price: 35, lvl: 3 },
    { id: 'flag', slot: 'hand', icon: '🚩', price: 40, lvl: 3 },
    { id: 'wand', slot: 'hand', icon: '🪄', price: 80, lvl: 5 },
    { id: 'trophy', slot: 'hand', icon: '🏆', price: 120, lvl: 8 },
    // magic around the buddy
    { id: 'bubbles', slot: 'fx', icon: '🫧', price: 40, lvl: 2 },
    { id: 'notes', slot: 'fx', icon: '🎵', price: 50, lvl: 3 },
    { id: 'lovehearts', slot: 'fx', icon: '💕', price: 60, lvl: 4 },
    { id: 'snow', slot: 'fx', icon: '❄️', price: 70, lvl: 5 },
    { id: 'sparkles', slot: 'fx', icon: '✨', price: 90, lvl: 6 },
    { id: 'rainbow', slot: 'fx', icon: '🌈', price: 130, lvl: 9 },
    // rooms
    { id: 'meadow', slot: 'room', icon: '🌼', price: 0, lvl: 1 },
    { id: 'beach', slot: 'room', icon: '🏖️', price: 60, lvl: 2 },
    { id: 'forest', slot: 'room', icon: '🌲', price: 70, lvl: 3 },
    { id: 'candy', slot: 'room', icon: '🍭', price: 80, lvl: 3 },
    { id: 'ocean', slot: 'room', icon: '🐠', price: 100, lvl: 4 },
    { id: 'space', slot: 'room', icon: '🚀', price: 120, lvl: 5 },
    { id: 'winter', slot: 'room', icon: '⛄', price: 140, lvl: 6 },
    { id: 'castle', slot: 'room', icon: '🏰', price: 160, lvl: 7 },
  ];
  const SLOTS = ['hat', 'glasses', 'neck', 'back', 'hand', 'fx'];
  const FOOD = [
    { id: 'apple', name: 'Apple', icon: '🍎', price: 3, hunger: 15, fun: 2 },
    { id: 'carrot', name: 'Carrot', icon: '🥕', price: 3, hunger: 15, fun: 1 },
    { id: 'sandwich', name: 'Sandwich', icon: '🥪', price: 6, hunger: 30, fun: 3 },
    { id: 'pizza', name: 'Pizza', icon: '🍕', price: 10, hunger: 45, fun: 8 },
    { id: 'cookie', name: 'Cookie', icon: '🍪', price: 5, hunger: 10, fun: 12 },
    { id: 'icecream', name: 'Ice Cream', icon: '🍦', price: 8, hunger: 12, fun: 20 },
  ];

  const BADGES = [
    { id: 'first', icon: '🌱', name: 'First Steps', desc: 'Finish your first lesson' },
    { id: 'hatch', icon: '🐣', name: 'Hatched!', desc: 'Hatch your buddy' },
    { id: 'perfect', icon: '💯', name: 'Perfect!', desc: 'Get every answer right in a lesson' },
    { id: 'streak5', icon: '🔥', name: 'On Fire', desc: '5 right answers in a row' },
    { id: 'streak15', icon: '☄️', name: 'Unstoppable', desc: '15 right answers in a row' },
    { id: 'lessons10', icon: '📚', name: 'Bookworm', desc: 'Finish 10 lessons' },
    { id: 'lessons50', icon: '🎓', name: 'Super Scholar', desc: 'Finish 50 lessons' },
    { id: 'explorer', icon: '🧭', name: 'Explorer', desc: 'Try every activity' },
    { id: 'days3', icon: '📅', name: 'Three in a Row', desc: 'Learn 3 days in a row' },
    { id: 'days7', icon: '🏆', name: 'Week Warrior', desc: 'Learn 7 days in a row' },
    { id: 'chef', icon: '👩‍🍳', name: 'Top Chef', desc: 'Feed your buddy 10 times' },
    { id: 'friend', icon: '💖', name: 'Best Friends', desc: 'Play with your buddy 20 times' },
    { id: 'stylist', icon: '👗', name: 'Stylist', desc: 'Dress up your buddy' },
    { id: 'kid', icon: '🌟', name: 'Growing Up', desc: 'Buddy reaches Kid stage' },
    { id: 'grown', icon: '🦋', name: 'All Grown Up', desc: 'Buddy reaches Grown-up stage' },
    { id: 'legend', icon: '🐉', name: 'Legendary', desc: 'Buddy becomes Legendary' },
    { id: 'level5', icon: '🚀', name: 'Level 5', desc: 'Reach level 5 in any activity' },
    { id: 'level10', icon: '🪐', name: 'Max Level', desc: 'Reach level 10 in any activity' },
    { id: 'rich', icon: '💰', name: 'Treasure Chest', desc: 'Have 200 coins at once' },
    { id: 'artist', icon: '🖼️', name: 'Artist', desc: 'Save a drawing in Art Studio' },
    { id: 'memory', icon: '🧠', name: 'Elephant Memory', desc: 'Win Memory Match with 3 stars' },
    { id: 'daily', icon: '🎯', name: 'Challenge Accepted', desc: 'Complete a daily challenge' },
    { id: 'answers100', icon: '✨', name: '100 Right Answers', desc: 'Answer 100 questions correctly' },
    { id: 'answers500', icon: '🌈', name: '500 Right Answers', desc: 'Answer 500 questions correctly' },
    { id: 'quests', icon: '🗺️', name: 'Quest Master', desc: 'Finish all daily quests in one day' },
    { id: 'speedster', icon: '⚡', name: 'Speedster', desc: 'Score 15 in a Lightning Round' },
    { id: 'bilingual', icon: '🌍', name: 'Bilingual', desc: 'Finish lessons in English and Polish' },
    { id: 'curious', icon: '💬', name: 'Curious Mind', desc: 'Ask your buddy 10 questions' },
    { id: 'makeover', icon: '🎨', name: 'Makeover', desc: 'Change how your buddy looks' },
    { id: 'collector', icon: '🧺', name: 'Collector', desc: 'Own 15 things for your buddy' },
  ];

  // ---------- translated names ----------
  const t = (k, v) => LK.i18n.t(k, v);
  const actName = (a) => t('act.' + a.id, { pet: (Store.active() && Store.active().pet.name) || 'Buddy' });
  const actBlurb = (a) => t('act.' + a.id + '.b');
  const itemName = (it) => t((it.slot ? 'item.' : 'food.') + it.id);
  const tierName = (n) => t('tier.' + n);
  const badgeText = (b) => { const v = LK.i18n.raw('b.' + b.id); return Array.isArray(v) ? { name: v[0], desc: v[1] } : { name: b.name, desc: b.desc }; };

  // ---------- daily quests ----------
  const QUESTS = {
    correct: { target: (tier) => [10, 15, 20][tier - 1], reward: 10 },
    activities: { target: () => 2, reward: 10 },
    stars3: { target: () => 1, reward: 10 },
    feed: { target: () => 1, reward: 5 },
    play: { target: () => 1, reward: 5 },
    streak: { target: (tier) => [4, 5, 6][tier - 1], reward: 10 },
    lightning: { target: () => 1, reward: 10 },
    daily: { target: () => 1, reward: 10 },
    chat: { target: () => 3, reward: 5 },
  };
  const QUEST_BONUS = 25;
  function quests(p) {
    const today = dateStr();
    if (!p.quests || p.quests.date !== today) {
      const others = Object.keys(QUESTS).filter((k) => k !== 'correct');
      const h = hashStr(today + p.id);
      const a = others[h % others.length];
      const rest = others.filter((k) => k !== a);
      const b = rest[(h >>> 8) % rest.length];
      p.quests = { date: today, list: ['correct', a, b].map((id) => ({ id, target: QUESTS[id].target(p.tier), reward: QUESTS[id].reward, progress: 0, claimed: false })), acts: [], bonus: false };
    }
    return p.quests;
  }
  function questText(q) { return t('q.' + q.id, { n: q.target }); }
  /** type: correct(n) | lesson({activity, stars, bestRun, isDaily}) | feed | play | lightning */
  function questEvent(p, type, v) {
    const Q = quests(p);
    const bump = (id, val, mode) => {
      Q.list.forEach((q) => {
        if (q.id !== id || q.claimed) return;
        q.progress = Math.min(q.target, mode === 'max' ? Math.max(q.progress, val) : q.progress + val);
      });
    };
    if (type === 'correct') bump('correct', v || 0);
    else if (type === 'feed' || type === 'play' || type === 'lightning' || type === 'chat') bump(type, 1);
    else if (type === 'lesson') {
      if (!Q.acts.includes(v.activity)) { Q.acts.push(v.activity); bump('activities', 1); }
      if (v.stars === 3) bump('stars3', 1);
      if (v.bestRun) bump('streak', v.bestRun, 'max');
      if (v.isDaily) bump('daily', 1);
    }
  }
  function claimQuest(p, id) {
    const q = quests(p).list.find((x) => x.id === id);
    if (!q || q.claimed || q.progress < q.target) return 0;
    q.claimed = true; p.coins += q.reward; save();
    return q.reward;
  }
  function claimQuestBonus(p) {
    const Q = quests(p);
    if (Q.bonus || !Q.list.every((q) => q.claimed)) return null;
    Q.bonus = true; p.coins += QUEST_BONUS;
    const got = [];
    award(p, 'quests', got); checkCoins(p, got); save(true);
    return { coins: QUEST_BONUS, badges: got };
  }

  // ---------- buddy chat ----------
  /** Called for each message the child sends to the buddy (nothing about the message itself is stored). */
  function chatEvent(p, ev) {
    const got = [];
    p.counters.chats++;
    questEvent(p, 'chat');
    let coins = 0;
    if (ev && ev.type === 'quiz' && ev.correct) {
      coins = ev.first ? 2 : 1;
      p.coins += coins;
      p.counters.correct++;
      questEvent(p, 'correct', 1);
      if (p.counters.correct >= 100) award(p, 'answers100', got);
      if (p.counters.correct >= 500) award(p, 'answers500', got);
      if (p.pet.hatched) p.pet.xp += ev.first ? 4 : 2;
    }
    if (p.counters.chats >= 10) award(p, 'curious', got);
    checkCoins(p, got);
    save();
    return { coins, badges: got.filter(Boolean) };
  }

  // ---------- lightning round ----------
  const LIGHTNING_STARS = { 1: [3, 6, 9], 2: [5, 9, 13], 3: [7, 12, 17] };
  function finishLightning(p, r) {
    const got = [];
    const L = p.lightning;
    const isBest = r.score > L.best;
    L.best = Math.max(L.best, r.score); L.plays++;
    const th = LIGHTNING_STARS[p.tier];
    const stars = r.score >= th[2] ? 3 : r.score >= th[1] ? 2 : r.score >= th[0] ? 1 : 0;
    const coins = r.score + stars * 2 + (isBest && L.plays > 1 ? 5 : 0);
    p.coins += coins; p.totalStars += stars;
    const st = p.stats.lightning;
    st.rounds++; st.correct += r.score; st.total += r.total; st.bestStars = Math.max(st.bestStars, stars); st.ms += r.ms || 0; st.last = Date.now();
    p.counters.correct += r.score;
    questEvent(p, 'lightning'); questEvent(p, 'correct', r.score);
    if (r.score >= 15) award(p, 'speedster', got);
    if (p.counters.correct >= 100) award(p, 'answers100', got);
    if (p.counters.correct >= 500) award(p, 'answers500', got);
    // the buddy enjoys it too
    if (p.pet.hatched) { p.pet.xp += r.score * 3; p.pet.fun = Math.min(100, p.pet.fun + 6); }
    checkStageBadges(p, got); checkCoins(p, got);
    save(true);
    return { stars, coins, isBest, best: L.best, badges: got.filter(Boolean), isDaily: false, levelChange: 0, hatchedNow: false, evolved: null, petLevelUp: 0 };
  }

  // ---------- persistence ----------
  let mem = null; // in-memory fallback if localStorage is blocked
  function load() {
    let data = null;
    try { data = JSON.parse(root.localStorage.getItem(KEY) || 'null'); } catch (e) { data = mem; }
    if (!data || typeof data !== 'object' || !Array.isArray(data.profiles)) data = { version: VERSION, profiles: [], activeId: null };
    if (!data.lang) data.lang = LK.i18n.detect();
    data.profiles = data.profiles.filter((p) => p && p.id).map(migrateProfile);
    return data;
  }
  let saveTimer = null;
  function save(now) {
    clearTimeout(saveTimer);
    const write = () => {
      mem = Store.data;
      try { root.localStorage.setItem(KEY, JSON.stringify(Store.data)); } catch (e) { /* storage full or blocked: keep in memory */ }
    };
    if (now) write(); else saveTimer = setTimeout(write, 250);
  }

  function newProfile(name, tier, avatar, pet) {
    tier = TIERS[tier] ? tier : 2;
    const levels = {};
    ACTIVITIES.forEach((a) => (levels[a.id] = TIERS[tier].start));
    return migrateProfile({
      id: uid(), name: (name || 'Kid').slice(0, 16), tier, avatar: avatar || AVATARS[0], createdAt: Date.now(),
      coins: 15, totalStars: 0, levels, pet,
    });
  }

  /** Fill any missing fields (forward-compatible with older saves). */
  function migrateProfile(p) {
    const tier = TIERS[p.tier] ? p.tier : 2;
    p.tier = tier;
    p.coins = Number.isFinite(p.coins) ? Math.max(0, p.coins) : 0;
    p.totalStars = p.totalStars || 0;
    p.levels = p.levels || {};
    ACTIVITIES.forEach((a) => { if (!p.levels[a.id]) p.levels[a.id] = TIERS[tier].start; });
    p.stats = p.stats || {};
    ACTIVITIES.forEach((a) => { p.stats[a.id] = Object.assign({ rounds: 0, correct: 0, total: 0, bestStars: 0, ms: 0, last: 0 }, p.stats[a.id]); });
    p.topics = p.topics || {}; // topic -> {c, t}
    p.badges = p.badges || {};
    p.streak = Object.assign({ count: 0, best: 0, last: '' }, p.streak);
    p.daily = Object.assign({ claimed: '', done: '' }, p.daily);
    p.usage = p.usage || {}; // date -> seconds
    p.history = Array.isArray(p.history) ? p.history.slice(-60) : [];
    p.counters = Object.assign({ feeds: 0, plays: 0, correct: 0, bestRun: 0, lessons: 0, chats: 0 }, p.counters);
    p.owned = Array.isArray(p.owned) ? p.owned : ['meadow'];
    if (!p.owned.includes('meadow')) p.owned.push('meadow');
    p.settings = Object.assign({ sound: true, voice: true, readAloud: tier === 1, autoLevel: true, timeLimit: 0, extraMinutes: {}, music: false, chat: true }, p.settings);
    if (!p.pet) p.pet = LK.Pet.newPet('cat', 'pink', 'Buddy');
    p.pet.wear = Object.assign({}, LK.Pet.EMPTY_WEAR, p.pet.wear);
    // the cape used to be worn on the neck; it now has its own place on the back
    if (p.pet.wear.neck === 'cape') { p.pet.wear.neck = null; if (!p.pet.wear.back) p.pet.wear.back = 'cape'; }
    SLOTS.forEach((slot) => { const id = p.pet.wear[slot]; if (id && !SHOP.some((x) => x.slot === slot && x.id === id)) p.pet.wear[slot] = null; });
    p.pet.look = LK.Pet.lookOf(p.pet);
    if (!LK.Pet.isColor(p.pet.color)) p.pet.color = 'pink';
    p.pet.room = SHOP.some((x) => x.slot === 'room' && x.id === p.pet.room) ? p.pet.room : 'meadow';
    p.lightning = Object.assign({ best: 0, plays: 0 }, p.lightning);
    p.langs = Array.isArray(p.langs) ? p.langs : [];
    return p;
  }

  // ---------- profile helpers ----------
  function active() { return Store.data.profiles.find((p) => p.id === Store.data.activeId) || null; }
  function setActive(id) { Store.data.activeId = id; save(true); }
  function addProfile(p) { Store.data.profiles.push(p); Store.data.activeId = p.id; save(true); }
  function deleteProfile(id) {
    Store.data.profiles = Store.data.profiles.filter((p) => p.id !== id);
    if (Store.data.activeId === id) Store.data.activeId = Store.data.profiles[0] ? Store.data.profiles[0].id : null;
    save(true);
  }

  function award(p, id, list) {
    if (p.badges[id]) return false;
    p.badges[id] = Date.now();
    if (list) list.push(BADGES.find((b) => b.id === id));
    return true;
  }

  /** Called on app open / profile switch. Updates daily streak. */
  function checkIn(p) {
    const today = dateStr();
    const s = p.streak;
    if (s.last !== today) {
      const gap = s.last ? daysBetween(s.last, today) : null;
      s.count = gap === 1 ? s.count + 1 : 1;
      s.best = Math.max(s.best, s.count);
      s.last = today;
    }
    const got = [];
    if (s.count >= 3) award(p, 'days3', got);
    if (s.count >= 7) award(p, 'days7', got);
    LK.Pet.tick(p.pet);
    save();
    return got;
  }

  function dailyReward(p) { return Math.min(10 + p.streak.count * 2, 30); }
  function canClaimDaily(p) { return p.daily.claimed !== dateStr(); }
  function claimDaily(p) {
    if (!canClaimDaily(p)) return 0;
    const amt = dailyReward(p);
    p.daily.claimed = dateStr(); p.coins += amt; save();
    return amt;
  }
  /** Today's challenge activity (deterministic per day & profile). */
  function dailyChallenge(p) {
    const pool = ACTIVITIES.filter((a) => a.kind === 'quiz' && a.ages.includes(p.tier));
    return pool[hashStr(dateStr() + p.id) % pool.length];
  }

  function addUsage(p, seconds) {
    const d = dateStr();
    p.usage[d] = (p.usage[d] || 0) + seconds;
    // keep only last 30 days
    const keys = Object.keys(p.usage).sort();
    while (keys.length > 30) delete p.usage[keys.shift()];
  }
  function minutesToday(p) { return Math.floor((p.usage[dateStr()] || 0) / 60); }
  function timeLimitReached(p) {
    const lim = p.settings.timeLimit;
    if (!lim) return false;
    const extra = (p.settings.extraMinutes || {})[dateStr()] || 0;
    return minutesToday(p) >= lim + extra;
  }

  /**
   * Apply results of a finished round. Returns a summary for the results screen.
   * r = { activity, level, score (0..1), correct, total, coins, xp, bestRun, ms, topics:{topic:{c,t}}, stars? }
   */
  function finishRound(p, r) {
    const got = [];
    const st = p.stats[r.activity];
    const isDaily = dailyChallenge(p).id === r.activity && p.daily.done !== dateStr();
    const stars = r.stars !== undefined ? r.stars : r.score >= 0.9 ? 3 : r.score >= 0.7 ? 2 : r.score >= 0.4 ? 1 : 0;
    let coins = r.coins + stars * 2;
    if (isDaily) { coins *= 2; p.daily.done = dateStr(); award(p, 'daily', got); }
    p.coins += coins;
    p.totalStars += stars;
    st.rounds++; st.correct += r.correct; st.total += r.total; st.bestStars = Math.max(st.bestStars, stars); st.ms += r.ms || 0; st.last = Date.now();
    for (const [t, v] of Object.entries(r.topics || {})) {
      const cur = (p.topics[r.activity + '|' + t] = p.topics[r.activity + '|' + t] || { c: 0, t: 0 });
      cur.c += v.c; cur.t += v.t;
    }
    p.counters.correct += r.correctFirst !== undefined ? r.correctFirst : r.correct;
    p.counters.bestRun = Math.max(p.counters.bestRun, r.bestRun || 0);
    p.counters.lessons++;
    p.history.push({ d: dateStr(), a: r.activity, s: Math.round(r.score * 100), l: r.level, t: Date.now() });
    if (p.history.length > 60) p.history.shift();

    // adaptive difficulty
    let levelChange = 0;
    const oldLevel = p.levels[r.activity];
    if (p.settings.autoLevel && r.adaptive !== false) {
      if (r.score >= 0.9 && oldLevel < 10) levelChange = 1;
      else if (r.score < 0.5 && oldLevel > 1) levelChange = -1;
      p.levels[r.activity] = oldLevel + levelChange;
    }

    // pet
    const pet = p.pet;
    const beforeStage = LK.Pet.stageFor(pet).id;
    const beforeLevel = LK.Pet.levelFromXp(pet.xp);
    let hatchedNow = false;
    if (!pet.hatched) {
      pet.hatchProgress = (pet.hatchProgress || 0) + 3; // hatches after first lesson
      if (pet.hatchProgress >= 3) { pet.hatched = true; hatchedNow = true; pet.hunger = 80; pet.fun = 85; pet.energy = 90; pet.lastTick = Date.now(); award(p, 'hatch', got); }
    } else {
      pet.xp += r.xp;
      pet.fun = Math.min(100, pet.fun + 8);
      pet.energy = Math.max(0, pet.energy - 4);
    }
    const afterStage = LK.Pet.stageFor(pet).id;
    const afterLevel = LK.Pet.levelFromXp(pet.xp);
    const evolved = !hatchedNow && beforeStage !== afterStage ? afterStage : null;

    // badges
    award(p, 'first', got);
    if (r.score === 1 && r.total >= 5 && r.kind !== 'memory') award(p, 'perfect', got);
    if (p.counters.bestRun >= 5) award(p, 'streak5', got);
    if (p.counters.bestRun >= 15) award(p, 'streak15', got);
    if (p.counters.lessons >= 10) award(p, 'lessons10', got);
    if (p.counters.lessons >= 50) award(p, 'lessons50', got);
    if (ACTIVITIES.filter((a) => a.kind === 'quiz' || a.kind === 'memory').every((a) => p.stats[a.id].rounds > 0)) award(p, 'explorer', got);
    if (Object.values(p.levels).some((l) => l >= 5)) award(p, 'level5', got);
    if (Object.values(p.levels).some((l) => l >= 10)) award(p, 'level10', got);
    if (p.counters.correct >= 100) award(p, 'answers100', got);
    if (p.counters.correct >= 500) award(p, 'answers500', got);
    if (r.kind === 'memory' && stars === 3) award(p, 'memory', got);
    const lang = LK.i18n.lang;
    if (!p.langs.includes(lang)) p.langs.push(lang);
    if (p.langs.includes('en') && p.langs.includes('pl')) award(p, 'bilingual', got);
    questEvent(p, 'lesson', { activity: r.activity, stars, bestRun: r.bestRun || 0, isDaily });
    questEvent(p, 'correct', r.correctFirst !== undefined ? r.correctFirst : r.correct);
    checkStageBadges(p, got);
    checkCoins(p, got);
    save(true);
    return { stars, coins, isDaily, levelChange, newLevel: p.levels[r.activity], hatchedNow, evolved, petLevelUp: afterLevel > beforeLevel ? afterLevel : 0, badges: got.filter(Boolean) };
  }
  function checkStageBadges(p, got) {
    const s = LK.Pet.stageFor(p.pet).id;
    const order = ['egg', 'baby', 'kid', 'grown', 'legend'];
    const i = order.indexOf(s);
    if (i >= 2) award(p, 'kid', got);
    if (i >= 3) award(p, 'grown', got);
    if (i >= 4) award(p, 'legend', got);
  }
  function checkCoins(p, got) { if (p.coins >= 200) award(p, 'rich', got); }

  // ---------- pet actions ----------
  function feed(p, foodId) {
    const f = FOOD.find((x) => x.id === foodId);
    if (!f) return { ok: false, reason: 'unknown' };
    if (!p.pet.hatched) return { ok: false, reason: 'egg' };
    if (p.pet.hunger >= 95) return { ok: false, reason: 'full' };
    if (p.coins < f.price) return { ok: false, reason: 'coins' };
    p.coins -= f.price;
    p.pet.hunger = Math.min(100, p.pet.hunger + f.hunger);
    p.pet.fun = Math.min(100, p.pet.fun + f.fun);
    p.counters.feeds++;
    const got = [];
    if (p.counters.feeds >= 10) award(p, 'chef', got);
    questEvent(p, 'feed');
    save();
    return { ok: true, badges: got };
  }
  function play(p, amount) {
    if (!p.pet.hatched) return { ok: false, reason: 'egg' };
    if (p.pet.energy < 8) return { ok: false, reason: 'tired' };
    p.pet.fun = Math.min(100, p.pet.fun + amount);
    p.pet.energy = Math.max(0, p.pet.energy - Math.ceil(amount / 3));
    p.counters.plays++;
    const got = [];
    if (p.counters.plays >= 20) award(p, 'friend', got);
    questEvent(p, 'play');
    save();
    return { ok: true, badges: got };
  }
  function nap(p, seconds) {
    if (!p.pet.hatched) return false;
    p.pet.sleepingUntil = Date.now() + seconds * 1000;
    save();
    return true;
  }
  function wake(p, full) {
    if (full) p.pet.energy = 100;
    p.pet.sleepingUntil = 0;
    save();
  }
  function buy(p, itemId) {
    const it = SHOP.find((x) => x.id === itemId);
    if (!it) return { ok: false, reason: 'unknown' };
    if (p.owned.includes(it.id)) return { ok: false, reason: 'owned' };
    if (LK.Pet.levelFromXp(p.pet.xp) < it.lvl) return { ok: false, reason: 'level' };
    if (p.coins < it.price) return { ok: false, reason: 'coins' };
    p.coins -= it.price;
    p.owned.push(it.id);
    const got = [];
    equip(p, it.id, got);
    if (p.owned.filter((id) => id !== 'meadow').length >= 15) award(p, 'collector', got);
    save();
    return { ok: true, badges: got.filter(Boolean) };
  }
  /** Take something off (hat, glasses, ...). */
  function unequip(p, slot) {
    if (!SLOTS.includes(slot)) return false;
    p.pet.wear[slot] = null;
    save();
    return true;
  }
  /** Change how the buddy looks: free, but some colours need a buddy level. */
  function setLook(p, key, value) {
    const pet = p.pet;
    if (key === 'color') {
      if (!LK.Pet.isColor(value)) return { ok: false, reason: 'unknown' };
      const need = LK.Pet.COLOR_LOCK[value] || 1;
      if (LK.Pet.levelFromXp(pet.xp) < need) return { ok: false, reason: 'level', lvl: need };
      pet.color = value;
    } else {
      if (!LK.Pet.LOOKS[key] || !LK.Pet.LOOKS[key].includes(value)) return { ok: false, reason: 'unknown' };
      pet.look = Object.assign(LK.Pet.lookOf(pet), { [key]: value });
    }
    const got = [];
    award(p, 'makeover', got);
    save();
    return { ok: true, badges: got.filter(Boolean) };
  }
  function equip(p, itemId, got) {
    const it = SHOP.find((x) => x.id === itemId);
    if (!it || !p.owned.includes(it.id)) return false;
    if (it.slot === 'room') p.pet.room = it.id;
    else {
      p.pet.wear[it.slot] = p.pet.wear[it.slot] === it.id ? null : it.id;
      if (p.pet.wear[it.slot]) award(p, 'stylist', got || []);
    }
    save();
    return true;
  }

  const Store = {
    data: null, KEY, ACTIVITIES, TIERS, AVATARS, SHOP, SLOTS, FOOD, BADGES,
    init() { this.data = load(); LK.i18n.set(this.data.lang); return this; },
    save, active, setActive, addProfile, deleteProfile, newProfile, migrateProfile, award, checkIn,
    dailyReward, canClaimDaily, claimDaily, dailyChallenge, addUsage, minutesToday, timeLimitReached,
    finishRound, finishLightning, chatEvent, quests, questEvent, questText, claimQuest, claimQuestBonus, QUEST_BONUS,
    actName, actBlurb, itemName, tierName, badgeText,
    setLang(lang) { LK.i18n.set(lang); this.data.lang = LK.i18n.lang; save(true); },
    feed, play, nap, wake, buy, equip, unequip, setLook, checkCoins, checkStageBadges,
    activity: (id) => ACTIVITIES.find((a) => a.id === id),
  };
  LK.Store = Store;
})(typeof window !== 'undefined' ? window : globalThis);
