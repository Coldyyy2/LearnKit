/* LearnKit – small shared helpers (no dependencies). */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});

  /** Create a DOM element. Text is always set with textContent (safe for kid-entered names). */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'html') el.innerHTML = v; // only ever used with trusted, app-generated SVG
        else if (k === 'style' && typeof v === 'object') {
          for (const [sk, sv] of Object.entries(v)) {
            if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv;
          }
        }
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return el;
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function dateStr(d) {
    d = d || new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  /** Whole days between two YYYY-MM-DD strings (b - a). */
  function daysBetween(a, b) {
    const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    const ta = Date.UTC(pa[0], pa[1] - 1, pa[2]);
    const tb = Date.UTC(pb[0], pb[1] - 1, pb[2]);
    return Math.round((tb - ta) / 86400000);
  }

  function hashStr(s) {
    let x = 2166136261;
    for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); }
    return x >>> 0;
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function reducedMotion() {
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  /**
   * Save a file the app made (a drawing, a backup). `data` is a data: URL or plain text.
   * Inside the Android app the native side stores it in Pictures / Download; in a browser it downloads.
   */
  function saveFile(name, mime, data) {
    const isDataUrl = /^data:[^,]*;base64,/.test(data);
    const bridge = root.LearnKitAndroid;
    if (bridge && bridge.saveFile) {
      try { bridge.saveFile(name, mime, isDataUrl ? data.slice(data.indexOf(',') + 1) : utf8ToBase64(data)); } catch (e) { /* ignore */ }
      return;
    }
    const href = isDataUrl ? data : URL.createObjectURL(new Blob([data], { type: mime }));
    const a = document.createElement('a');
    a.href = href; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    if (!isDataUrl) setTimeout(() => URL.revokeObjectURL(href), 2000);
  }

  LK.util = { h, clamp, dateStr, daysBetween, hashStr, uid, wait, pick, reducedMotion, saveFile };
})(typeof window !== 'undefined' ? window : globalThis);
