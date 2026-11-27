// Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
global.LK = {};
const I = require('../js/i18n.js');
const { en, pl } = I._dicts;

test('every English key has a Polish translation of the same shape', () => {
  for (const [k, v] of Object.entries(en)) {
    assert.ok(k in pl, 'missing Polish key: ' + k);
    assert.equal(typeof pl[k], typeof v, 'type mismatch for ' + k);
    if (Array.isArray(v) && (k.startsWith('lvl.') || k.startsWith('b.') || k.startsWith('s.') || k === 'p.th')) assert.equal(pl[k].length, v.length, 'length mismatch for ' + k);
  }
  for (const k of Object.keys(pl)) assert.ok(k in en, 'extra Polish key not in English: ' + k);
});

test('placeholders match between languages', () => {
  const ph = (s) => (typeof s === 'string' ? [...new Set(s.match(/\{\w+\}/g) || [])].sort().join() : '');
  for (const [k, v] of Object.entries(en)) {
    if (typeof v !== 'string') continue;
    const allowed = ph(v).split(',');
    for (const x of ph(pl[k]).split(',').filter(Boolean)) assert.ok(allowed.includes(x), `Polish ${k} uses unknown placeholder ${x}`);
  }
});

test('t() fills placeholders and plural functions', () => {
  I.set('pl');
  assert.equal(I.t('ob.meet', { name: 'Ola' }), 'Miło cię poznać, Ola!');
  assert.equal(I.t('days', { n: 1 }), '1 dzień z rzędu');
  assert.equal(I.t('days', { n: 3 }), '3 dni z rzędu');
  assert.equal(I.t('home.chestGot', { n: 2 }), '+2 monety!');
  assert.equal(I.t('home.chestGot', { n: 12 }), '+12 monet!');
  assert.equal(I.t('home.chestGot', { n: 22 }), '+22 monety!');
  assert.equal(I.topic('len5'), 'słowa z 5 liter');
  I.set('en');
  assert.equal(I.t('days', { n: 1 }), '1 day in a row');
  assert.equal(I.topic('addition'), 'addition');
  assert.equal(I.t('no.such.key'), 'no.such.key');
});
