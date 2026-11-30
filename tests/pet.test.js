// The learning buddy: every look and every item must draw a valid picture, and the Style Studio's rules must hold.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const store = {};
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
global.LK = {};
for (const f of ['util', 'i18n', 'pet-items', 'pet', 'store']) require(`../js/${f}.js`);
const { Pet: P, Store: S, PetItems: ITEMS, i18n: I } = global.LK;
S.init();

/** Well-formed (balanced tags), every url(#…) points at an id in the same picture, no unset values printed. */
function checkSvg(svg, what) {
  assert.ok(svg.startsWith('<svg') && svg.trim().endsWith('</svg>'), `${what}: not an <svg>`);
  assert.ok(!/undefined|NaN|\[object|null"/.test(svg), `${what}: unset value in ${svg.match(/.{40}(undefined|NaN|\[object|null").{20}/) || ''}`);
  const stack = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  let m;
  while ((m = re.exec(svg))) {
    const [, close, name, , self] = m;
    if (self) continue;
    if (close) assert.equal(stack.pop(), name, `${what}: </${name}> closes the wrong tag`);
    else stack.push(name);
  }
  assert.deepEqual(stack, [], `${what}: unclosed tags`);
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
  assert.equal(new Set(ids).size, ids.length, `${what}: an id is used twice`);
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), `${what}: url(#${ref}) is not defined`);
}
const petOf = (o) => Object.assign({ species: 'cat', color: 'pink', name: 'Zośka', hatched: true, xp: P.xpForLevel(6), hunger: 90, fun: 90, energy: 90, wear: {}, look: {} }, o);
const COLORS = Object.keys(P.COLORS).concat(Object.keys(P.SPECIAL));
const STAGE_XP = { baby: 0, kid: P.xpForLevel(5), grown: P.xpForLevel(10), legend: P.xpForLevel(15) };

test('every kind of buddy draws at every age, in every mood and colour', () => {
  let n = 0;
  for (const species of Object.keys(P.SPECIES)) {
    checkSvg(P.svg(petOf({ species, hatched: false, hatchProgress: 2 })), `${species} egg`);
    for (const [stage, xp] of Object.entries(STAGE_XP)) {
      for (const mood of ['happy', 'ecstatic', 'ok', 'sad', 'sleepy', 'sleep']) {
        for (const color of COLORS) { checkSvg(P.svg(petOf({ species, xp, color }), { mood }), `${species} ${stage} ${mood} ${color}`); n++; }
      }
      assert.equal(P.stageFor(petOf({ xp })).id, stage);
    }
  }
  assert.ok(n > 2000, `${n} pictures`);
});

test('every look option draws, alone and in random mixes', () => {
  for (const [key, values] of Object.entries(P.LOOKS)) {
    for (const v of values) for (const species of Object.keys(P.SPECIES)) checkSvg(P.svg(petOf({ species, look: { [key]: v } }), { mood: 'happy' }), `${species} ${key}=${v}`);
  }
  let seed = 7;
  const rnd = (a) => { seed = (seed * 16807) % 2147483647; return a[seed % a.length]; };
  for (let i = 0; i < 300; i++) {
    const look = {};
    Object.keys(P.LOOKS).forEach((k) => { look[k] = rnd(P.LOOKS[k]); });
    const wear = {};
    S.SLOTS.forEach((slot) => { const opts = S.SHOP.filter((x) => x.slot === slot); wear[slot] = rnd([null].concat(opts.map((x) => x.id))); });
    checkSvg(P.svg(petOf({ species: rnd(Object.keys(P.SPECIES)), color: rnd(COLORS), look, wear }), { mood: rnd(['happy', 'sad', 'sleepy', 'ecstatic']), view: rnd(['full', 'head', 'face']) }), `mix ${i}`);
  }
});

test('every item is drawn, sold once, named in both languages, and fits every kind of buddy', () => {
  const ids = S.SHOP.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length, 'item ids are unique (owned items are stored by id)');
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');
  for (const it of S.SHOP) {
    assert.ok(it.price >= 0 && it.lvl >= 1, it.id);
    for (const lang of ['en', 'pl']) { I.set(lang); assert.notEqual(I.t('item.' + it.id), 'item.' + it.id, `${lang} name for ${it.id}`); }
    if (it.slot === 'room') { assert.ok(css.includes(`.room-${it.id}`), `room background for ${it.id}`); continue; }
    assert.ok(S.SLOTS.includes(it.slot), it.slot);
    assert.equal(typeof ITEMS[it.slot][it.id], 'function', `drawing for ${it.slot} ${it.id}`);
    for (const species of Object.keys(P.SPECIES)) {
      const svg = P.svg(petOf({ species, wear: { [it.slot]: it.id } }), { mood: 'happy' });
      checkSvg(svg, `${species} wearing ${it.id}`);
      assert.ok(svg.length > P.svg(petOf({ species }), { mood: 'happy' }).length, `${it.id} adds something to the picture`);
    }
  }
  for (const slot of S.SLOTS) for (const id of Object.keys(ITEMS[slot])) assert.ok(S.SHOP.some((x) => x.slot === slot && x.id === id), `${slot} ${id} is sold`);
  I.set('en');
  for (const lang of ['en', 'pl']) {
    I.set(lang);
    for (const c of COLORS) assert.notEqual(I.t('color.' + c), 'color.' + c, `${lang} color.${c}`);
    const pre = { pattern: 'pattern', patternColor: 'pcolor', eyes: 'eyes', eyeColor: 'ecolor', cheeks: 'cheeks' };
    for (const [k, values] of Object.entries(P.LOOKS)) for (const v of values) assert.notEqual(I.t(`${pre[k]}.${v}`), `${pre[k]}.${v}`, `${lang} ${k} ${v}`);
  }
  I.set('en');
});

test('two buddies on one screen never share gradient or clip ids', () => {
  const a = P.svg(petOf({ color: 'rainbow', wear: { back: 'fairy' } }));
  const b = P.svg(petOf({ color: 'galaxy', wear: { back: 'fairy' } }));
  const idsOf = (s) => new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
  const ia = idsOf(a);
  for (const id of idsOf(b)) assert.ok(!ia.has(id), id);
});

test('old saves are brought up to date', () => {
  const old = S.newProfile('Ola', 2, '🦊', P.newPet('dragon', 'teal', 'Smok'));
  old.pet.wear = { hat: 'party', glasses: 'nope', neck: 'cape' };
  delete old.pet.look;
  old.pet.color = 'plaid';
  old.pet.room = 'moon';
  const p = S.migrateProfile(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(p.pet.wear, { hat: 'party', glasses: null, neck: null, back: 'cape', hand: null, fx: null }, 'the cape moved from the neck to the back');
  assert.deepEqual(p.pet.look, P.DEFAULT_LOOK);
  assert.equal(p.pet.color, 'pink');
  assert.equal(p.pet.room, 'meadow');
  assert.deepEqual(P.lookOf({ look: { eyes: 'laser', cheeks: 'hearts' } }), Object.assign({}, P.DEFAULT_LOOK, { cheeks: 'hearts' }));
});

test('Style Studio rules: free looks, colour locks, levels and coins for items', () => {
  const p = S.newProfile('Kai', 2, '🐼', P.newPet('bear', 'blue', 'Miś'));
  p.pet.hatched = true;
  S.addProfile(p);
  assert.deepEqual(S.setLook(p, 'color', 'rainbow'), { ok: false, reason: 'level', lvl: 10 });
  assert.equal(S.setLook(p, 'color', 'plaid').reason, 'unknown');
  assert.equal(S.setLook(p, 'eyes', 'laser').reason, 'unknown');
  const r = S.setLook(p, 'color', 'mint');
  assert.ok(r.ok && p.pet.color === 'mint' && r.badges.some((b) => b.id === 'makeover'));
  assert.ok(S.setLook(p, 'pattern', 'stars').ok && p.pet.look.pattern === 'stars');
  p.pet.xp = P.xpForLevel(10);
  assert.ok(S.setLook(p, 'color', 'rainbow').ok);

  p.pet.xp = 0; p.coins = 10;
  assert.equal(S.buy(p, 'wand').reason, 'level');
  assert.equal(S.buy(p, 'balloon').reason, 'coins');
  p.coins = 1000;
  assert.ok(S.buy(p, 'balloon').ok && p.pet.wear.hand === 'balloon' && p.coins === 980);
  assert.equal(S.buy(p, 'balloon').reason, 'owned');
  assert.ok(S.unequip(p, 'hand') && p.pet.wear.hand === null);
  assert.equal(S.unequip(p, 'pocket'), false);
  // owning 15 things earns the Collector badge
  p.pet.xp = P.xpForLevel(15);
  let collector = false;
  for (const it of S.SHOP.filter((x) => x.price > 0).slice(0, 16)) { const b = S.buy(p, it.id); if (b.ok && b.badges.some((x) => x.id === 'collector')) collector = true; }
  assert.ok(collector && p.badges.collector);
});
