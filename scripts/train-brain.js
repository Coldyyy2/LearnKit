// Trains Buddy Brain's tiny intent classifier and writes js/brain-model.js.
// A one-hidden-layer neural network over hashed word + character features, trained with Adam,
// then quantised to 8-bit weights. Pure JavaScript — no libraries, no network, deterministic.
// Usage: node scripts/train-brain.js
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../js/brain-core.js');
const { generate, INTENTS } = require('./brain-data.js');
const { EVAL } = require('../tests/brain-eval.js');

const DIM = Number(process.env.DIM) || 2048;
const HID = Number(process.env.HID) || 32;
const EPOCHS = Number(process.env.EPOCHS) || 24;
const SEED = 7;
const LR = 0.004, WD = 2e-5, B1 = 0.9, B2 = 0.999, EPS = 1e-8, KEEP = 0.85;

const t0 = Date.now();
const rng = B.mulberry32(SEED);
const labels = INTENTS;
const C = labels.length;
const data = generate({ perIntent: 200, seed: SEED });
const X = data.map((d) => B.featurize(d.text, DIM));
const Y = data.map((d) => labels.indexOf(d.intent));
const order = data.map((_, i) => i);
for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
const nVal = Math.round(order.length * 0.1);
const valIdx = order.slice(0, nVal), trainIdx = order.slice(nVal);

// ---- parameters + Adam state ----
const gauss = () => { let u = 0, v = 0; while (!u) u = rng(); while (!v) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const w1 = new Float32Array(DIM * HID).map(() => gauss() * 0.35);
const b1 = new Float32Array(HID).fill(0.01);
const w2 = new Float32Array(HID * C).map(() => gauss() * Math.sqrt(2 / HID));
const b2 = new Float32Array(C);
const adam = (n) => ({ m: new Float32Array(n), v: new Float32Array(n) });
const A = { w1: adam(w1.length), b1: adam(HID), w2: adam(w2.length), b2: adam(C) };
let step = 0;
function upd(param, st, i, g, lr, decay) {
  g += decay * param[i];
  st.m[i] = B1 * st.m[i] + (1 - B1) * g;
  st.v[i] = B2 * st.v[i] + (1 - B2) * g * g;
  const mh = st.m[i] / (1 - Math.pow(B1, step)), vh = st.v[i] / (1 - Math.pow(B2, step));
  param[i] -= lr * mh / (Math.sqrt(vh) + EPS);
}

const net = B.makeNet(DIM, HID, C, w1, b1, w2, b2, labels);
function accuracy(n, idxs) {
  let ok = 0;
  for (const i of idxs) { const p = n.forward(X[i]).p; let best = 0; for (let c = 1; c < C; c++) if (p[c] > p[best]) best = c; if (best === Y[i]) ok++; }
  return ok / idxs.length;
}

for (let epoch = 1; epoch <= EPOCHS; epoch++) {
  const lr = LR * (epoch > EPOCHS * 0.6 ? 0.3 : 1);
  for (let i = trainIdx.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [trainIdx[i], trainIdx[j]] = [trainIdx[j], trainIdx[i]]; }
  let loss = 0;
  for (const ex of trainIdx) {
    step++;
    const full = X[ex];
    const idx = [], val = [];
    for (let k = 0; k < full.idx.length; k++) if (rng() < KEEP) { idx.push(full.idx[k]); val.push(full.val[k] / KEEP); }
    if (!idx.length) { idx.push(full.idx[0]); val.push(full.val[0]); }
    const x = { idx, val };
    const { h, p } = net.forward(x);
    const y = Y[ex];
    loss -= Math.log(Math.max(p[y], 1e-9));
    const dz = Float32Array.from(p); dz[y] -= 1;
    const dh = new Float32Array(HID);
    for (let j = 0; j < HID; j++) {
      if (h[j] <= 0) continue;
      let s = 0;
      for (let c = 0; c < C; c++) s += w2[j * C + c] * dz[c];
      dh[j] = s;
    }
    for (let j = 0; j < HID; j++) for (let c = 0; c < C; c++) upd(w2, A.w2, j * C + c, h[j] * dz[c], lr, WD);
    for (let c = 0; c < C; c++) upd(b2, A.b2, c, dz[c], lr, 0);
    for (let j = 0; j < HID; j++) upd(b1, A.b1, j, dh[j], lr, 0);
    for (let k = 0; k < x.idx.length; k++) {
      const row = x.idx[k] * HID, v = x.val[k];
      for (let j = 0; j < HID; j++) upd(w1, A.w1, row + j, v * dh[j], lr, WD);
    }
  }
  if (epoch === 1 || epoch % 4 === 0 || epoch === EPOCHS) {
    console.log(`epoch ${String(epoch).padStart(2)}  loss ${(loss / trainIdx.length).toFixed(4)}  train ${(accuracy(net, trainIdx) * 100).toFixed(1)}%  val ${(accuracy(net, valIdx) * 100).toFixed(1)}%`);
  }
}

// ---- quantise to int8 ----
const q8 = (arr) => {
  let mx = 0; for (const v of arr) mx = Math.max(mx, Math.abs(v));
  const s = mx / 127 || 1;
  const q = new Int8Array(arr.length);
  for (let i = 0; i < arr.length; i++) q[i] = Math.max(-127, Math.min(127, Math.round(arr[i] / s)));
  return { s, q };
};
const Q1 = q8(w1), Q2 = q8(w2);
const model = {
  version: 1, dim: DIM, hidden: HID, labels,
  s1: Q1.s, s2: Q2.s,
  b1: Array.from(b1, (v) => Math.round(v * 1e5) / 1e5), b2: Array.from(b2, (v) => Math.round(v * 1e5) / 1e5),
  w1: Buffer.from(Q1.q.buffer).toString('base64'), w2: Buffer.from(Q2.q.buffer).toString('base64'),
  examples: trainIdx.length,
};
const qnet = B.loadModel(model);
const valQ = accuracy(qnet, valIdx);
let evalOk = 0;
const misses = [];
for (const e of EVAL) { const top = qnet.classify(e.text)[0]; if (top.label === e.intent) evalOk++; else misses.push(`${e.lang} "${e.text}" → ${top.label} (${top.p.toFixed(2)}), want ${e.intent}`); }
model.valAccuracy = Math.round(valQ * 1000) / 1000;
model.evalAccuracy = Math.round((evalOk / EVAL.length) * 1000) / 1000;

const out = `/* LearnKit – Buddy Brain model weights. GENERATED by scripts/train-brain.js — do not edit by hand.
 * Tiny neural network: ${DIM} hashed features → ${HID} hidden units → ${C} intents (${model.examples} training sentences, EN + PL).
 * ${(DIM * HID + HID + HID * C + C).toLocaleString('en')} parameters stored as 8-bit integers. Runs fully offline. */
(function (root) {
  'use strict';
  const M = ${JSON.stringify(model)};
  root.LK = root.LK || {};
  root.LK.BrainModel = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'brain-model.js'), out);
console.log(`\nparams ${(DIM * HID + HID + HID * C + C).toLocaleString('en')}  file ${(out.length / 1024).toFixed(0)} KB  int8 val ${(valQ * 100).toFixed(1)}%`);
console.log(`hand-written eval (never trained on): ${evalOk}/${EVAL.length} = ${(model.evalAccuracy * 100).toFixed(1)}%`);
if (misses.length) console.log('misses:\n  ' + misses.join('\n  '));
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
