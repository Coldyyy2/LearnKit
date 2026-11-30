/* LearnKit – synthesized sound effects (no audio files) + read-aloud. */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});
  let ctx = null;
  let enabled = true, voiceOn = true;

  function ac() {
    if (!ctx) {
      const C = root.AudioContext || root.webkitAudioContext;
      if (!C) return null;
      try { ctx = new C(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, start, dur, type, vol, slideTo) {
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  const FX = {
    tap: () => tone(660, 0, 0.07, 'triangle', 0.12),
    pop: () => tone(420, 0, 0.12, 'sine', 0.2, 900),
    correct: () => { tone(523, 0, 0.12, 'triangle'); tone(659, 0.09, 0.12, 'triangle'); tone(784, 0.18, 0.22, 'triangle'); },
    wrong: () => { tone(300, 0, 0.18, 'sine', 0.14, 220); },
    coin: () => { tone(988, 0, 0.08, 'square', 0.07); tone(1319, 0.07, 0.18, 'square', 0.07); },
    flip: () => tone(500, 0, 0.06, 'triangle', 0.1, 700),
    match: () => { tone(700, 0, 0.1, 'sine'); tone(1050, 0.08, 0.16, 'sine'); },
    nom: () => { tone(300, 0, 0.08, 'square', 0.06, 200); tone(320, 0.14, 0.08, 'square', 0.06, 210); tone(340, 0.28, 0.08, 'square', 0.06, 220); },
    giggle: () => { [0, 0.08, 0.16, 0.24].forEach((t, i) => tone(800 + i * 90, t, 0.07, 'sine', 0.12, 1000 + i * 90)); },
    boing: () => tone(200, 0, 0.35, 'sine', 0.2, 600),
    levelup: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.25, 'triangle', 0.16)); tone(1319, 0.42, 0.45, 'triangle', 0.14); },
    hatch: () => { tone(400, 0, 0.1, 'square', 0.06); tone(450, 0.25, 0.1, 'square', 0.06); tone(500, 0.5, 0.1, 'square', 0.06); [523, 784, 1047, 1568].forEach((f, i) => tone(f, 0.8 + i * 0.09, 0.3, 'triangle', 0.15)); },
    whoosh: () => tone(900, 0, 0.25, 'sine', 0.08, 200),
    snore: () => tone(140, 0, 0.6, 'sine', 0.08, 110),
  };

  function play(name) { if (!enabled) return; try { FX[name] && FX[name](); } catch (e) { /* audio not available */ } }

  const voices = {};
  function pickVoice(lang) {
    if (!root.speechSynthesis) return null;
    const vs = root.speechSynthesis.getVoices() || [];
    const pre = lang.slice(0, 2).toLowerCase();
    const mine = vs.filter((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(pre));
    const nice = pre === 'pl' ? /zosia|ewa|paulina|maja|google polski|female/i : /samantha|karen|female|zira|aria|jenny|google us english/i;
    // Prefer voices that run on the device itself, so read-aloud also works offline and privately.
    const local = mine.filter((v) => v.localService);
    return local.find((v) => nice.test(v.name)) || local[0] || mine.find((v) => nice.test(v.name)) || mine[0] || null;
  }
  if (root.speechSynthesis) {
    try { root.speechSynthesis.onvoiceschanged = () => { Object.keys(voices).forEach((k) => delete voices[k]); }; } catch (e) { /* ignore */ }
  }
  function speak(text) {
    if (!voiceOn || !text) return;
    const clean = String(text).replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '');
    const lang = (LK.i18n && LK.i18n.speechLang()) || 'en-US';
    // Inside the Android app, Android's own text-to-speech reads aloud (WebView has no speech API).
    if (root.LearnKitAndroid && root.LearnKitAndroid.speak) { try { root.LearnKitAndroid.speak(clean, lang); } catch (e) { /* ignore */ } return; }
    if (!root.speechSynthesis) return;
    try {
      root.speechSynthesis.cancel();
      const u = new root.SpeechSynthesisUtterance(clean);
      if (!(lang in voices)) voices[lang] = pickVoice(lang);
      if (voices[lang]) u.voice = voices[lang];
      u.lang = lang; u.rate = 0.92; u.pitch = 1.15;
      root.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }
  function stopSpeech() {
    try {
      if (root.LearnKitAndroid && root.LearnKitAndroid.stopSpeaking) root.LearnKitAndroid.stopSpeaking();
      else if (root.speechSynthesis) root.speechSynthesis.cancel();
    } catch (e) { /* ignore */ }
  }
  const canSpeak = () => {
    const b = root.LearnKitAndroid;
    if (b && b.canSpeak) { try { return !!b.canSpeak(); } catch (e) { return false; } }
    return !!root.speechSynthesis;
  };

  LK.Sound = {
    play, speak, stopSpeech, canSpeak, unlock: ac,
    configure(s) { enabled = !!s.sound; voiceOn = !!s.voice; if (!voiceOn) stopSpeech(); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
