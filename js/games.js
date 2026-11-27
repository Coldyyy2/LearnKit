/* LearnKit – game screens: quiz engine, lightning round, memory match, art studio. */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});
  const { h, clamp } = LK.util;
  const C = LK.Content;
  const t = (k, v) => LK.i18n.t(k, v);
  const lang = () => LK.i18n.lang;
  let svgN = 0;

  // ======================================================================
  // VISUALS (3D cartoon: extruded shapes, glossy clock)
  // ======================================================================
  function clockSvg(hh, mm) {
    const n = ++svgN;
    const ha = ((hh % 12) + mm / 60) * 30, ma = mm * 6;
    const nums = Array.from({ length: 12 }, (_, i) => {
      const k = i + 1, a = (k * 30 - 90) * Math.PI / 180;
      return `<text x="${100 + Math.cos(a) * 68}" y="${100 + Math.sin(a) * 68 + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="#3b2a4a">${k}</text>`;
    }).join('');
    const ticks = Array.from({ length: 60 }, (_, i) => {
      const a = (i * 6) * Math.PI / 180, big = i % 5 === 0, r1 = big ? 82 : 85, r2 = 89;
      return `<line x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * r2}" y2="${100 - Math.cos(a) * r2}" stroke="#8a7a9c" stroke-width="${big ? 3 : 1.2}"/>`;
    }).join('');
    const hand = (ang, len, w, col) => {
      const x = 100 + Math.sin(ang * Math.PI / 180) * len, y = 100 - Math.cos(ang * Math.PI / 180) * len;
      return `<line x1="101.5" y1="103" x2="${x + 1.5}" y2="${y + 3}" stroke="#000" stroke-opacity=".18" stroke-width="${w}" stroke-linecap="round"/><line x1="100" y1="100" x2="${x}" y2="${y}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    };
    return `<svg viewBox="0 0 200 210" class="clock-svg" role="img" aria-label="clock">
<defs><linearGradient id="cr${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9cbf"/><stop offset="1" stop-color="#e0447a"/></linearGradient>
<radialGradient id="cf${n}" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f1e9fb"/></radialGradient>
<linearGradient id="cg${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<ellipse cx="100" cy="200" rx="70" ry="8" fill="#2d2240" opacity=".15"/>
<circle cx="100" cy="106" r="97" fill="#b52f62"/><circle cx="100" cy="100" r="97" fill="url(#cr${n})"/><circle cx="100" cy="100" r="88" fill="url(#cf${n})" stroke="#b52f62" stroke-opacity=".3" stroke-width="2"/>
${ticks}${nums}${hand(ha, 44, 8, '#3b2a4a')}${hand(ma, 68, 5, '#4d96ff')}
<circle cx="100" cy="100" r="7.5" fill="#3b2a4a"/><circle cx="98" cy="98" r="2.5" fill="#fff" opacity=".6"/>
<path d="M30 70 A75 75 0 0 1 150 30 A90 90 0 0 0 30 70 Z" fill="url(#cg${n})"/></svg>`;
  }

  function poly(k, r, rot) {
    return Array.from({ length: k }, (_, i) => {
      const a = (i / k) * Math.PI * 2 + (rot === undefined ? -Math.PI / 2 : rot);
      return `${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)}`;
    }).join(' ');
  }
  function shapeSvg(shape, color) {
    const n = ++svgN;
    const geo = {
      circle: (a) => `<circle cx="100" cy="100" r="72" ${a}/>`,
      square: (a) => `<rect x="32" y="32" width="136" height="136" rx="10" ${a}/>`,
      rectangle: (a) => `<rect x="14" y="52" width="172" height="96" rx="10" ${a}/>`,
      triangle: (a) => `<polygon points="100,22 182,166 18,166" ${a}/>`,
      oval: (a) => `<ellipse cx="100" cy="100" rx="86" ry="54" ${a}/>`,
      diamond: (a) => `<polygon points="100,14 168,100 100,186 32,100" ${a}/>`,
      pentagon: (a) => `<polygon points="${poly(5, 82)}" ${a}/>`,
      hexagon: (a) => `<polygon points="${poly(6, 82, 0)}" ${a}/>`,
      octagon: (a) => `<polygon points="${poly(8, 82, Math.PI / 8)}" ${a}/>`,
      star: (a) => `<polygon points="${Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 36 : 84, an = (i / 10) * Math.PI * 2 - Math.PI / 2; return `${(100 + Math.cos(an) * r).toFixed(1)},${(104 + Math.sin(an) * r).toFixed(1)}`; }).join(' ')}" ${a}/>`,
      heart: (a) => `<path d="M100 172 C30 120 18 80 40 54 C62 30 92 40 100 64 C108 40 138 30 160 54 C182 80 170 120 100 172 Z" ${a}/>`,
    }[shape];
    if (!geo) return '';
    const isWhite = color.toLowerCase() === '#ffffff';
    const side = LK.Pet.mix(color, '#2d2240', 0.38);
    const edge = isWhite ? '#9b8aac' : LK.Pet.mix(color, '#2d2240', 0.5);
    const j = 'stroke-linejoin="round"';
    return `<svg viewBox="-6 -6 212 224" class="shape-svg" role="img" aria-label="shape">
<defs><radialGradient id="sg${n}" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="${LK.Pet.mix(color, '#ffffff', 0.45)}"/><stop offset=".6" stop-color="${color}"/><stop offset="1" stop-color="${LK.Pet.mix(color, '#2d2240', 0.15)}"/></radialGradient>
<linearGradient id="sh${n}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<ellipse cx="100" cy="206" rx="70" ry="7" fill="#2d2240" opacity=".14"/>
<g transform="translate(0 9)">${geo(`fill="${side}" stroke="${edge}" stroke-width="4" ${j}`)}</g>
${geo(`fill="url(#sg${n})" stroke="${edge}" stroke-width="4" ${j}`)}
${geo(`fill="url(#sh${n})" stroke="none"`)}</svg>`;
  }

  function renderVisual(v, ctx) {
    if (!v) return null;
    switch (v.type) {
      case 'big': return h('div', { class: 'vis-big' + (v.text.length > 12 ? ' long' : '') }, v.text);
      case 'emoji': return h('div', { class: 'vis-emoji' }, h('div', { class: 'emoji-xl pop-in' }, v.emoji), v.caption ? h('div', { class: 'caption' + (v.big ? ' caption-big' : '') }, v.caption) : null);
      case 'objects': {
        const groups = v.groups.map((g) => h('div', { class: 'obj-group' }, Array.from({ length: g.n }, (_, i) => (g.crossed && i >= g.n - g.crossed
          ? h('span', { class: 'obj crossed' }, h('span', { class: 'obj-e' }, g.emoji), h('span', { class: 'x-mark', 'aria-hidden': 'true' }, '✕'))
          : h('span', { class: 'obj' }, g.emoji)))));
        const parts = [];
        groups.forEach((g, i) => { if (i) parts.push(h('div', { class: 'obj-op' }, v.op === '-' ? '−' : v.op)); parts.push(g); });
        return h('div', { class: 'vis-objects' }, parts);
      }
      case 'count': {
        let counter = 0;
        const wrap = h('div', { class: 'vis-count' + (v.groups.length > 1 ? ' multi' : '') });
        v.groups.forEach((g) => {
          const box = h('div', { class: 'count-group' });
          g.forEach((e) => {
            const it = h('button', { class: 'count-item', type: 'button', 'aria-label': e }, e);
            if (v.tappable) {
              it.addEventListener('click', () => {
                if (it.dataset.n) return;
                counter++; it.dataset.n = counter; it.classList.add('counted');
                it.appendChild(h('span', { class: 'count-badge' }, String(counter)));
                LK.Sound.play('tap');
                if (ctx && ctx.speakCount) LK.Sound.speak(String(counter));
              });
            } else it.tabIndex = -1;
            box.appendChild(it);
          });
          wrap.appendChild(box);
        });
        return wrap;
      }
      case 'clock': return h('div', { class: 'vis-clock', html: clockSvg(v.h, v.m) });
      case 'shape': return h('div', { class: 'vis-shape pop-in', html: shapeSvg(v.shape, v.color) });
      case 'mix': return h('div', { class: 'vis-mix' }, h('span', { class: 'blob', style: { background: v.a } }), h('b', null, '+'), h('span', { class: 'blob', style: { background: v.b } }), h('b', null, '='), h('span', { class: 'blob q' }, '?'));
      case 'sequence': return h('div', { class: 'vis-seq' }, v.items.map((it, i) => h('span', { class: 'seq-item', style: { animationDelay: i * 60 + 'ms' } }, it)), h('span', { class: 'seq-item q' }, '?'));
      default: return null;
    }
  }

  const displayAnswer = (q) => (q.input === 'letters' ? q.answer.toUpperCase() : q.answer);
  function spokenAnswer(q) {
    if (q.visual && q.visual.type === 'clock') { const [hh, mm] = q.answer.split(':').map(Number); return C.sayTime(hh, mm, lang()); }
    if (q.answer === '>') return t('say.gt'); if (q.answer === '<') return t('say.lt'); if (q.answer === '=') return t('say.eq');
    if (q.input === 'letters') return `${q.answer}, ${q.answer.split('').join(', ')}`;
    return q.answer;
  }
  function pickPraise(run) {
    if (run >= 10) return t('praise10');
    if (run >= 5) return t('praise5');
    return LK.i18n.pick('praise');
  }
  const isEmojiOnly = (s) => /^[\p{Extended_Pictographic}‍️\s]+$/u.test(s);

  // ======================================================================
  // QUIZ ENGINE
  // ======================================================================
  function startQuiz(actId, opts) {
    const UI = LK.UI, p = UI.profile();
    const act = LK.Store.activity(actId);
    const level = clamp((opts && opts.level) || p.levels[actId], 1, 10);
    const n = LK.Store.TIERS[p.tier].questions;
    const st = {
      act, level, qs: C.buildRound(C.generators[actId], level, n, undefined, lang()), i: 0,
      points: 0, correctFirst: 0, correctAny: 0, run: 0, bestRun: 0, coins: 0, xp: 0, topics: {}, t0: Date.now(),
    };
    LK.games.current = st;
    showQuestion(st);
  }

  function showQuestion(st) {
    const UI = LK.UI, p = UI.profile();
    const q = st.qs[st.i];
    st.q = q; st.attempts = 0; st.hint = false; st.locked = false;
    LK.games.currentQuestion = q;

    const progress = h('div', { class: 'progress' }, h('div', { class: 'progress-fill', style: { width: (st.i / st.qs.length) * 100 + '%' } }));
    const runEl = h('div', { class: 'run-chip' + (st.run >= 3 ? ' hot' : ''), title: t('game.inRow') }, `🔥 ${st.run}`);
    const header = h('div', { class: 'game-head' },
      h('button', { class: 'icon-btn', 'aria-label': t('game.leave'), onclick: () => confirmLeave() }, '✕'),
      progress, h('div', { class: 'q-count' }, `${st.i + 1}/${st.qs.length}`), runEl);

    const speakBtn = h('button', { class: 'speak-btn', 'aria-label': t('game.readMe'), onclick: () => LK.Sound.speak(q.speak) }, '🔊');
    const prompt = h('div', { class: 'prompt-row' }, h('h2', { class: 'prompt' }, q.prompt), speakBtn);
    const visual = renderVisual(q.visual, { speakCount: p.tier === 1 });
    const answerArea = h('div', { class: 'answer-area' });
    const feedback = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const buddy = UI.petMini(p);
    const hintBtn = h('button', { class: 'hint-btn', onclick: () => useHint() }, t('game.hint'));
    const footer = h('div', { class: 'game-foot' }, buddy.el, hintBtn);
    const card = h('div', { class: 'q-card slide-in' }, prompt, visual ? h('div', { class: 'visual' }, visual) : null, answerArea, feedback);
    UI.show(h('div', { class: 'screen game-screen', style: { '--act': st.act.color } }, header, card, footer), 'game');
    if (p.settings.readAloud) UI.later(() => LK.Sound.speak(q.speak), 250);
    else if (q.input === 'letters' && q.sayWord) UI.later(() => LK.Sound.speak(q.sayWord), 250);

    let widget;
    if (q.input === 'letters') widget = lettersWidget(q, answerArea, submit);
    else if (q.input === 'number') widget = numberWidget(q, answerArea, submit);
    else widget = choiceWidget(q, answerArea, submit);
    UI.setKey((e) => widget.key && widget.key(e));

    function submit(value, el) {
      if (st.locked) return;
      if (String(value) === q.answer) return onCorrect(el);
      st.attempts++;
      LK.Sound.play('wrong');
      if (el) { el.classList.add('wrong', 'shake'); el.disabled = true; }
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      if (st.attempts >= 2) return reveal();
      buddy.say(LK.Pet.say(p.pet, p.name, 'wrong'), 'ok');
      feedback.className = 'feedback try';
      feedback.textContent = t('game.try');
      widget.onWrong && widget.onWrong();
    }
    function onCorrect(el) {
      st.locked = true;
      const first = st.attempts === 0 && !st.hint;
      const tp = (st.topics[q.topic] = st.topics[q.topic] || { c: 0, t: 0 });
      tp.t++;
      let gain;
      if (first) {
        st.points += 1; st.correctFirst++; st.run++; st.bestRun = Math.max(st.bestRun, st.run); tp.c++;
        gain = 2 + (st.run % 3 === 0 ? 1 : 0); st.xp += 6;
      } else { st.points += 0.5; gain = 1; st.xp += 3; st.run = 0; }
      st.correctAny++; st.coins += gain;
      if (el) el.classList.add('right');
      widget.onRight && widget.onRight();
      LK.Sound.play('correct');
      UI.later(() => LK.Sound.play('coin'), 280);
      UI.confetti(first ? 40 : 18, el || card);
      buddy.say(LK.Pet.say(p.pet, p.name, 'correct'), 'ecstatic');
      buddy.cheer();
      runEl.textContent = `🔥 ${st.run}`; runEl.classList.toggle('hot', st.run >= 3);
      feedback.className = 'feedback good';
      feedback.textContent = '';
      feedback.append(h('span', null, pickPraise(st.run) + ' '), h('span', { class: 'coin-gain' }, `+${gain} 🪙`));
      progress.firstChild.style.width = ((st.i + 1) / st.qs.length) * 100 + '%';
      hintBtn.disabled = true;
      UI.later(next, 1300);
    }
    function reveal() {
      st.locked = true; st.run = 0;
      const tp = (st.topics[q.topic] = st.topics[q.topic] || { c: 0, t: 0 }); tp.t++;
      runEl.textContent = '🔥 0'; runEl.classList.remove('hot');
      widget.reveal();
      buddy.say(LK.Pet.say(p.pet, p.name, 'reveal'), 'happy');
      feedback.className = 'feedback reveal';
      feedback.textContent = '';
      const nextBtn = h('button', { class: 'btn btn-primary', onclick: next }, t('game.next'));
      feedback.append(h('div', { class: 'explain' }, h('b', null, t('game.answerIs', { a: displayAnswer(q) })), q.explain || ''),
        h('div', { class: 'row gap' }, h('button', { class: 'btn btn-soft', onclick: () => LK.Sound.speak(t('game.answerIs', { a: spokenAnswer(q) }) + (q.explain || '')) }, t('game.hear')), nextBtn));
      progress.firstChild.style.width = ((st.i + 1) / st.qs.length) * 100 + '%';
      hintBtn.disabled = true;
      UI.setKey((e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
      setTimeout(() => nextBtn.focus({ preventScroll: true }), 50);
    }
    function useHint() {
      if (st.locked || st.hint) return;
      st.hint = true; hintBtn.disabled = true;
      LK.Sound.play('pop');
      if (q.input === 'number') { widget = choiceWidget(q, answerArea, submit); UI.setKey((e) => widget.key && widget.key(e)); }
      widget.hint && widget.hint();
      buddy.say(t('game.hintSay'), 'happy');
    }
    let moved = false;
    function next() {
      if (moved) return; moved = true;
      LK.Sound.stopSpeech();
      st.i++;
      if (st.i >= st.qs.length) finish(st); else showQuestion(st);
    }
    function confirmLeave() {
      UI.modal({ title: t('game.leaveT'), body: t('game.leaveB'),
        buttons: [{ label: t('game.keep'), cls: 'btn-primary' }, { label: t('game.leaveBtn'), cls: 'btn-soft', onClick: () => { LK.Sound.stopSpeech(); LK.games.current = null; UI.go('home'); } }] });
    }
  }

  function choiceWidget(q, area, submit) {
    area.textContent = '';
    const wide = q.choices.some((c) => c.length > 10);
    const grid = h('div', { class: 'choices' + (q.choices.length === 3 ? ' three' : '') + (wide ? ' wide' : '') });
    const btns = q.choices.map((c, i) => {
      const b = h('button', { class: 'choice' + (isEmojiOnly(c) ? ' emoji' : ''), type: 'button', dataset: { value: c } }, h('span', { class: 'key-hint' }, String(i + 1)), h('span', { class: 'choice-text' }, c));
      b.addEventListener('click', () => { LK.Sound.play('tap'); submit(c, b); });
      grid.appendChild(b);
      return b;
    });
    area.appendChild(grid);
    return {
      key(e) { const k = parseInt(e.key, 10); if (k >= 1 && k <= btns.length && !btns[k - 1].disabled) { e.preventDefault(); btns[k - 1].click(); } },
      hint() {
        const wrong = btns.filter((b) => b.dataset.value !== q.answer && !b.disabled);
        LK.Content._util.shuffle(wrong).slice(0, Math.max(1, wrong.length - 1)).forEach((b) => { b.disabled = true; b.classList.add('faded'); });
      },
      reveal() { btns.forEach((b) => { b.disabled = true; if (b.dataset.value === q.answer) b.classList.add('right', 'glow'); }); },
      onRight() { btns.forEach((b) => (b.disabled = true)); },
    };
  }

  function lettersWidget(q, area, submit) {
    area.textContent = '';
    const word = q.answer;
    const slots = word.split('').map((ch, i) => {
      const guide = q.guide === 'all' || (q.guide === 'first' && i === 0) ? ch : '';
      return h('button', { class: 'slot', type: 'button', dataset: { guide: guide.toUpperCase() }, 'aria-label': String(i + 1) });
    });
    const tiles = q.letters.map((ch) => h('button', { class: 'tile', type: 'button', dataset: { ch } }, ch.toUpperCase()));
    const filled = Array(word.length).fill(null);
    const locked = Array(word.length).fill(false);
    const tools = h('div', { class: 'tile-tools' },
      h('button', { class: 'btn btn-soft small', onclick: () => LK.Sound.speak(q.sayWord) }, t('game.hearWord')),
      h('button', { class: 'btn btn-soft small', onclick: () => slots.forEach((_, i) => unplace(i)) }, t('game.clear')));
    area.append(h('div', { class: 'slots' + (word.length > 7 ? ' small' : '') }, slots), h('div', { class: 'tiles' }, tiles), tools);

    function place(ti) {
      const si = filled.findIndex((f, i) => f === null && !locked[i]);
      if (si < 0 || tiles[ti].classList.contains('used')) return;
      filled[si] = ti;
      tiles[ti].classList.add('used'); tiles[ti].disabled = true;
      slots[si].textContent = tiles[ti].dataset.ch.toUpperCase();
      slots[si].classList.add('filled', 'pop-in');
      LK.Sound.play('tap');
      if (filled.every((f) => f !== null)) setTimeout(() => submit(filled.map((x) => tiles[x].dataset.ch).join('')), 180);
    }
    function unplace(si) {
      if (locked[si] || filled[si] === null) return;
      const ti = filled[si]; filled[si] = null;
      tiles[ti].classList.remove('used'); tiles[ti].disabled = false;
      slots[si].textContent = ''; slots[si].classList.remove('filled', 'bad', 'pop-in');
    }
    tiles.forEach((tl, ti) => tl.addEventListener('click', () => place(ti)));
    slots.forEach((s, si) => s.addEventListener('click', () => unplace(si)));
    return {
      key(e) {
        if (e.key === 'Backspace') { e.preventDefault(); for (let i = filled.length - 1; i >= 0; i--) if (filled[i] !== null && !locked[i]) { unplace(i); break; } return; }
        const k = (e.key || '').toLowerCase();
        if (k.length === 1 && /\p{L}/u.test(k)) {
          const ti = tiles.findIndex((tl) => tl.dataset.ch === k && !tl.classList.contains('used'));
          if (ti >= 0) { e.preventDefault(); place(ti); }
        }
      },
      onWrong() {
        filled.forEach((ti, si) => {
          if (ti === null) return;
          if (tiles[ti].dataset.ch === word[si]) { locked[si] = true; slots[si].classList.add('ok'); } else slots[si].classList.add('bad');
        });
        setTimeout(() => filled.forEach((ti, si) => { if (!locked[si]) unplace(si); }), 450);
      },
      hint() {
        const si = word.split('').findIndex((ch, i) => !locked[i]);
        if (si < 0) return;
        unplace(si);
        let ti = tiles.findIndex((tl) => tl.dataset.ch === word[si] && !tl.classList.contains('used'));
        if (ti < 0) {
          const other = filled.findIndex((f, i) => f !== null && !locked[i] && tiles[f].dataset.ch === word[si]);
          if (other >= 0) { unplace(other); ti = tiles.findIndex((tl) => tl.dataset.ch === word[si] && !tl.classList.contains('used')); }
        }
        if (ti < 0) return;
        filled[si] = ti; locked[si] = true;
        tiles[ti].classList.add('used'); tiles[ti].disabled = true;
        slots[si].textContent = word[si].toUpperCase(); slots[si].classList.add('filled', 'ok', 'pop-in');
        if (filled.every((f) => f !== null)) setTimeout(() => submit(filled.map((x) => tiles[x].dataset.ch).join('')), 200);
      },
      reveal() {
        slots.forEach((s, i) => { s.textContent = word[i].toUpperCase(); s.classList.remove('bad'); s.classList.add('filled', 'ok'); s.disabled = true; });
        tiles.forEach((tl) => (tl.disabled = true));
        tools.remove();
      },
      onRight() {
        slots.forEach((s, i) => { s.classList.add('ok', 'bounce'); s.style.animationDelay = i * 60 + 'ms'; s.disabled = true; });
        tiles.forEach((tl) => (tl.disabled = true));
        LK.UI.later(() => LK.Sound.speak(q.sayWord), 350);
      },
    };
  }

  function numberWidget(q, area, submit) {
    area.textContent = '';
    let val = '';
    const disp = h('div', { class: 'num-display', 'aria-live': 'polite' }, '?');
    const pad = h('div', { class: 'keypad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) => h('button', {
      class: 'key' + (k === '✓' ? ' ok' : k === '⌫' ? ' del' : ''), type: 'button', onclick: () => press(k), 'aria-label': k === '⌫' ? 'delete' : k === '✓' ? 'ok' : k,
    }, k)));
    area.append(disp, pad);
    const render = () => { disp.textContent = val || '?'; disp.classList.toggle('empty', !val); };
    function press(k) {
      LK.Sound.play('tap');
      if (k === '⌫') val = val.slice(0, -1);
      else if (k === '✓') { if (val) submit(String(parseInt(val, 10)), disp); return; }
      else if (val.length < 5) val = (val === '0' ? '' : val) + k;
      render();
    }
    render();
    return {
      key(e) {
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
        else if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); }
        else if (e.key === 'Enter') { e.preventDefault(); press('✓'); }
      },
      onWrong() { setTimeout(() => { val = ''; render(); disp.classList.remove('wrong', 'shake'); }, 500); },
      reveal() { val = q.answer; render(); disp.classList.remove('wrong'); disp.classList.add('right'); pad.querySelectorAll('button').forEach((b) => (b.disabled = true)); },
      onRight() { pad.querySelectorAll('button').forEach((b) => (b.disabled = true)); },
    };
  }

  function finish(st) {
    const UI = LK.UI, p = UI.profile();
    LK.games.current = null;
    const total = st.qs.length;
    const score = st.points / total;
    const summary = LK.Store.finishRound(p, {
      activity: st.act.id, level: st.level, score, correct: st.correctAny, correctFirst: st.correctFirst, total,
      coins: st.coins, xp: st.xp, bestRun: st.bestRun, ms: Date.now() - st.t0, topics: st.topics, kind: 'quiz',
    });
    UI.go('results', { act: st.act, summary, correct: st.correctFirst, total, score, level: st.level });
  }

  // ======================================================================
  // LIGHTNING ROUND – 60 seconds of mixed questions at the child's levels
  // ======================================================================
  const LIGHTNING_SECONDS = 60;
  function startLightning() {
    const UI = LK.UI, p = UI.profile();
    const act = LK.Store.activity('lightning');
    const pool = LK.Store.ACTIVITIES.filter((a) => a.kind === 'quiz' && a.id !== 'spell' && a.ages.includes(p.tier));
    const st = { kind: 'lightning', score: 0, answered: 0, left: LIGHTNING_SECONDS, run: 0, bestRun: 0, t0: 0, done: false, keys: new Set() };
    LK.games.current = st;

    const ring = h('div', { class: 'timer-ring', style: { '--p': 1 } }, h('b', null, String(LIGHTNING_SECONDS)));
    const scoreEl = h('div', { class: 'light-score' }, h('small', null, t('light.score')), h('b', null, '0'));
    const best = h('div', { class: 'q-count' }, t('light.best', { n: p.lightning.best }));
    const header = h('div', { class: 'game-head' },
      h('button', { class: 'icon-btn', 'aria-label': t('game.leave'), onclick: () => UI.modal({ title: t('light.leaveT'), body: t('light.leaveB'),
        buttons: [{ label: t('game.keep'), cls: 'btn-primary' }, { label: t('game.leaveBtn'), cls: 'btn-soft', onClick: () => { st.done = true; LK.games.current = null; UI.go('home'); } }] }) }, '✕'),
      h('h2', { class: 'game-title' }, t('light.title')), best, scoreEl, ring);
    const card = h('div', { class: 'q-card light-card' });
    const buddy = UI.petMini(p, { text: t('light.intro') });
    const go = h('div', { class: 'countdown' }, '3');
    UI.show(h('div', { class: 'screen game-screen lightning', style: { '--act': act.color } }, header, card, h('div', { class: 'game-foot' }, buddy.el), go), 'game');
    UI.setKey(null);

    // 3-2-1-GO
    let c = 3;
    LK.Sound.play('tap');
    const cd = setInterval(() => {
      c--;
      if (c > 0) { go.textContent = String(c); go.classList.remove('pop'); void go.offsetWidth; go.classList.add('pop'); LK.Sound.play('tap'); }
      else { clearInterval(cd); go.textContent = t('light.go'); LK.Sound.play('whoosh'); setTimeout(() => go.remove(), 500); begin(); }
    }, 700);
    let timer = null;
    UI.onLeave(() => { clearInterval(cd); clearInterval(timer); st.done = true; });

    function begin() {
      st.t0 = Date.now();
      timer = setInterval(() => {
        st.left = Math.max(0, LIGHTNING_SECONDS - Math.floor((Date.now() - st.t0) / 1000));
        ring.style.setProperty('--p', st.left / LIGHTNING_SECONDS);
        ring.firstChild.textContent = String(st.left);
        ring.classList.toggle('low', st.left <= 10);
        if (st.left <= 0) end();
      }, 200);
      nextQ();
    }
    function makeQ() {
      for (let g = 0; g < 30; g++) {
        const a = pool[Math.floor(Math.random() * pool.length)];
        const q = C.generators[a.id](p.levels[a.id], undefined, lang());
        if (q.input === 'letters' || !q.choices || (st.keys.has(q.key) && g < 25)) continue;
        st.keys.add(q.key);
        q.input = 'choice'; q.act = a;
        return q;
      }
      return C.generators.math(p.levels.math, undefined, lang());
    }
    function nextQ() {
      if (st.done) return;
      const q = makeQ();
      st.q = q; LK.games.currentQuestion = q;
      card.textContent = '';
      card.classList.remove('slide-in'); void card.offsetWidth; card.classList.add('slide-in');
      const area = h('div', { class: 'answer-area' });
      card.append(h('div', { class: 'light-tag', style: { '--act': q.act ? q.act.color : act.color } }, q.act ? `${q.act.icon} ${LK.Store.actName(q.act)}` : ''),
        h('div', { class: 'prompt-row' }, h('h2', { class: 'prompt' }, q.prompt)),
        q.visual ? h('div', { class: 'visual small' }, renderVisual(q.visual, {})) : null, area);
      let locked = false;
      const w = choiceWidget(q, area, (val, el) => {
        if (locked || st.done) return;
        locked = true; st.answered++;
        if (val === q.answer) {
          st.score++; st.run++; st.bestRun = Math.max(st.bestRun, st.run);
          el.classList.add('right'); LK.Sound.play('correct'); UI.confetti(12, el);
          scoreEl.lastChild.textContent = String(st.score);
          scoreEl.classList.remove('bump'); void scoreEl.offsetWidth; scoreEl.classList.add('bump');
          if (st.score % 5 === 0) { buddy.say(LK.Pet.say(p.pet, p.name, 'correct'), 'ecstatic'); buddy.cheer(); }
          UI.later(nextQ, 350);
        } else {
          st.run = 0;
          el.classList.add('wrong'); LK.Sound.play('wrong');
          w.reveal();
          UI.later(nextQ, 900);
        }
      });
      UI.setKey((e) => w.key(e));
    }
    function end() {
      if (st.done) return;
      st.done = true; clearInterval(timer);
      LK.games.current = null;
      LK.Sound.play('levelup');
      const summary = LK.Store.finishLightning(p, { score: st.score, total: st.answered, ms: Date.now() - st.t0 });
      UI.go('results', { act, summary, correct: st.score, total: st.answered, score: 1, lightning: { score: st.score, best: summary.best, isBest: summary.isBest } });
    }
  }

  // ======================================================================
  // MEMORY MATCH
  // ======================================================================
  function startMemory(opts) {
    const UI = LK.UI, p = UI.profile();
    const act = LK.Store.activity('memory');
    const level = clamp((opts && opts.level) || p.levels.memory, 1, 10);
    const deck = C.memoryDeck(level, undefined, lang());
    const t0 = Date.now();
    let first = null, lock = false, moves = 0, found = 0;
    LK.games.current = { kind: 'memory', deck };

    const movesEl = h('div', { class: 'q-count' }, t('mem.moves', { n: 0 }));
    const foundEl = h('div', { class: 'run-chip' }, `⭐ 0/${deck.pairs}`);
    const header = h('div', { class: 'game-head' },
      h('button', { class: 'icon-btn', 'aria-label': t('game.leave'), onclick: () => UI.modal({ title: t('mem.leaveT'), body: t('mem.leaveB'), buttons: [{ label: t('game.keep'), cls: 'btn-primary' }, { label: t('game.leaveBtn'), cls: 'btn-soft', onClick: () => { LK.games.current = null; UI.go('home'); } }] }) }, '✕'),
      h('h2', { class: 'game-title' }, t('mem.title')), movesEl, foundEl);
    const cols = deck.cards.length <= 6 ? 3 : deck.cards.length <= 12 ? 4 : 5;
    const grid = h('div', { class: 'mem-grid', style: { '--cols': cols } });
    const buddy = UI.petMini(p, { text: t('mem.find') });
    deck.cards.forEach((c, idx) => {
      const card = h('button', { class: 'mem-card', type: 'button', 'aria-label': t('mem.hidden'), dataset: { idx } },
        h('div', { class: 'mem-inner' }, h('div', { class: 'mem-back' }, '?'), h('div', { class: 'mem-front mem-' + c.kind }, c.face)));
      card.addEventListener('click', () => flip(card, c));
      grid.appendChild(card);
    });
    const tip = level >= 8 ? t('mem.tipSum') : level === 5 || level === 7 ? t('mem.tipWord') : t('mem.tipSame');
    UI.show(h('div', { class: 'screen game-screen', style: { '--act': act.color } }, header, h('div', { class: 'mem-wrap' }, grid), h('div', { class: 'game-foot' }, buddy.el, h('div', { class: 'mem-tip' }, tip))), 'game');
    UI.setKey(null);

    function flip(card, c) {
      if (lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
      LK.Sound.play('flip');
      card.classList.add('flipped');
      card.setAttribute('aria-label', t('mem.showing', { x: c.face }));
      if (!first) { first = { card, c }; return; }
      moves++; movesEl.textContent = t('mem.moves', { n: moves });
      if (first.c.pair === c.pair) {
        const a = first.card; first = null;
        found++; foundEl.textContent = `⭐ ${found}/${deck.pairs}`;
        setTimeout(() => { a.classList.add('matched'); card.classList.add('matched'); LK.Sound.play('match'); UI.confetti(14, card); }, 250);
        if (found % 2 === 0 && found < deck.pairs) buddy.say(LK.Pet.say(p.pet, p.name, 'correct'), 'ecstatic');
        if (found === deck.pairs) UI.later(done, 900);
      } else {
        lock = true;
        const a = first.card; first = null;
        UI.later(() => {
          a.classList.remove('flipped'); card.classList.remove('flipped');
          a.setAttribute('aria-label', t('mem.hidden')); card.setAttribute('aria-label', t('mem.hidden'));
          lock = false;
        }, 850);
      }
    }
    function done() {
      LK.games.current = null;
      const ratio = moves / deck.pairs;
      const stars = ratio <= 1.6 ? 3 : ratio <= 2.4 ? 2 : 1;
      const score = stars === 3 ? 1 : stars === 2 ? 0.7 : 0.45;
      const summary = LK.Store.finishRound(p, {
        activity: 'memory', level, score, stars, correct: deck.pairs, correctFirst: 0, total: deck.pairs,
        coins: deck.pairs, xp: deck.pairs * 5, bestRun: 0, ms: Date.now() - t0, topics: {}, kind: 'memory',
      });
      UI.go('results', { act, summary, correct: deck.pairs, total: deck.pairs, score, level, memory: { moves } });
    }
  }

  // ======================================================================
  // ART STUDIO
  // ======================================================================
  const PALETTE = ['#2d2240', '#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#f472b6', '#92400e', '#ffffff', 'rainbow'];
  const STAMPS = ['⭐', '❤️', '🌸', '🦋', '🌈', '☀️', '🐱', '🐶', '🚀', '🍭', '🦄', '🌳'];
  function startArt() {
    const UI = LK.UI, p = UI.profile();
    let color = PALETTE[1], size = 12, tool = 'brush', stamp = STAMPS[0], hue = 0, traceIdx = -1;
    const undo = [];
    const canvas = h('canvas', { class: 'art-canvas', 'aria-label': t('art.title') });
    const trace = h('div', { class: 'art-trace', 'aria-hidden': 'true' });
    const stage = h('div', { class: 'art-stage' }, trace, canvas);
    const letters = LK.i18n.lang === 'pl' ? 'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const TRACES = [...letters.split(''), '1', '2', '3', '4', '5', '6', '7', '8', '9', '★', '♥'];

    const sw = PALETTE.map((c) => {
      const b = h('button', { class: 'swatch' + (c === color ? ' on' : '') + (c === 'rainbow' ? ' rainbow' : ''), style: c === 'rainbow' ? {} : { background: c }, 'aria-label': c, type: 'button' });
      b.addEventListener('click', () => { color = c; if (tool !== 'brush') setTool('brush'); sw.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('tap'); });
      return b;
    });
    const sizes = [6, 12, 24, 40].map((s) => {
      const b = h('button', { class: 'size-btn' + (s === size ? ' on' : ''), type: 'button', 'aria-label': 'size ' + s }, h('span', { style: { width: Math.min(s, 30) + 'px', height: Math.min(s, 30) + 'px' } }));
      b.addEventListener('click', () => { size = s; sizes.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('tap'); });
      return b;
    });
    const toolBtns = {};
    const mkTool = (id, label) => (toolBtns[id] = h('button', { class: 'tool-btn' + (tool === id ? ' on' : ''), type: 'button', dataset: { tool: id }, onclick: () => setTool(id) }, label));
    function setTool(x) { tool = x; Object.entries(toolBtns).forEach(([k, b]) => b.classList.toggle('on', k === x)); stampRow.classList.toggle('show', x === 'stamp'); LK.Sound.play('tap'); }
    const stampBtns = STAMPS.map((s) => {
      const b = h('button', { class: 'stamp-btn' + (s === stamp ? ' on' : ''), type: 'button' }, s);
      b.addEventListener('click', () => { stamp = s; stampBtns.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('pop'); });
      return b;
    });
    const stampRow = h('div', { class: 'stamp-row' }, stampBtns);
    const header = h('div', { class: 'game-head' },
      h('button', { class: 'icon-btn', 'aria-label': t('back'), onclick: () => UI.go('home') }, '✕'),
      h('h2', { class: 'game-title' }, t('art.title')),
      h('button', { class: 'btn btn-soft small', onclick: () => doUndo() }, t('art.undo')),
      h('button', { class: 'btn btn-soft small', onclick: () => UI.modal({ title: t('art.newT'), body: t('art.newB'), buttons: [{ label: t('art.keep'), cls: 'btn-soft' }, { label: t('art.clear'), cls: 'btn-primary', onClick: () => { snapshot(); clearCanvas(); } }] }) }, t('art.new')),
      h('button', { class: 'btn btn-primary small', onclick: () => savePic() }, t('art.save')));
    const toolbar = h('div', { class: 'art-tools' },
      h('div', { class: 'tool-group' }, mkTool('brush', t('art.brush')), mkTool('stamp', t('art.stamps')), mkTool('fill', t('art.fill')), mkTool('eraser', t('art.eraser')),
        h('button', { class: 'tool-btn', type: 'button', dataset: { tool: 'trace' }, onclick: () => nextTrace() }, t('art.trace'))),
      h('div', { class: 'tool-group swatches' }, sw), h('div', { class: 'tool-group' }, sizes));
    UI.show(h('div', { class: 'screen art-screen' }, header, stage, stampRow, toolbar), 'art');
    UI.setKey(null);

    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    function resize() {
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const old = W ? canvas.toDataURL() : null;
      dpr = Math.min(2, root.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      clearCanvas();
      if (old) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, W, H); img.src = old; }
    }
    function clearCanvas() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore(); }
    requestAnimationFrame(resize);
    const ro = root.ResizeObserver ? new ResizeObserver(() => { if (Math.abs(stage.getBoundingClientRect().width - W) > 2) resize(); }) : null;
    if (ro) ro.observe(stage);
    UI.onLeave(() => ro && ro.disconnect());

    function snapshot() { try { undo.push(ctx.getImageData(0, 0, canvas.width, canvas.height)); if (undo.length > 15) undo.shift(); } catch (e) { /* ignore */ } }
    function doUndo() { const d = undo.pop(); if (d) { ctx.putImageData(d, 0, 0); LK.Sound.play('whoosh'); } }
    function pos(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    let drawing = false, last = null;
    function strokeColor() {
      if (tool === 'eraser') return '#ffffff';
      if (color === 'rainbow') { hue = (hue + 4) % 360; return `hsl(${hue} 90% 55%)`; }
      return color;
    }
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const pt = pos(e);
      snapshot();
      if (tool === 'stamp') {
        ctx.font = `${Math.max(28, size * 2.4)}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(stamp, pt.x, pt.y); LK.Sound.play('pop'); return;
      }
      if (tool === 'fill') { floodFill(Math.round(pt.x * dpr), Math.round(pt.y * dpr), color === 'rainbow' ? `hsl(${(hue += 40) % 360} 90% 55%)` : color); LK.Sound.play('pop'); return; }
      drawing = true; last = pt;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      ctx.beginPath(); ctx.fillStyle = strokeColor(); ctx.arc(pt.x, pt.y, size / 2, 0, Math.PI * 2); ctx.fill();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const pt = pos(e);
      ctx.strokeStyle = strokeColor(); ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(pt.x, pt.y); ctx.stroke();
      last = pt;
    });
    const end = () => { drawing = false; last = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('pointerleave', end);

    function floodFill(x, y, fillCss) {
      const w = canvas.width, hgt = canvas.height;
      if (x < 0 || y < 0 || x >= w || y >= hgt) return;
      const img = ctx.getImageData(0, 0, w, hgt), d = img.data;
      const tmp = document.createElement('canvas').getContext('2d'); tmp.fillStyle = fillCss; tmp.fillRect(0, 0, 1, 1);
      const [fr, fg, fb] = tmp.getImageData(0, 0, 1, 1).data;
      const i0 = (y * w + x) * 4, tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2];
      if (Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 10) return;
      const match = (i) => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= 60;
      const stack = [[x, y]];
      const seen = new Uint8Array(w * hgt);
      while (stack.length) {
        const [cx, cy] = stack.pop();
        let lx = cx;
        while (lx >= 0 && !seen[cy * w + lx] && match((cy * w + lx) * 4)) lx--;
        lx++;
        let up = false, dn = false;
        for (let xx = lx; xx < w; xx++) {
          const pi = cy * w + xx, i = pi * 4;
          if (seen[pi] || !match(i)) break;
          seen[pi] = 1; d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
          if (cy > 0) { const u = pi - w; if (!seen[u] && match(u * 4)) { if (!up) { stack.push([xx, cy - 1]); up = true; } } else up = false; }
          if (cy < hgt - 1) { const dd = pi + w; if (!seen[dd] && match(dd * 4)) { if (!dn) { stack.push([xx, cy + 1]); dn = true; } } else dn = false; }
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    function nextTrace() {
      traceIdx = (traceIdx + 1) % (TRACES.length + 1);
      const x = traceIdx === TRACES.length ? '' : TRACES[traceIdx];
      trace.textContent = x;
      canvas.classList.toggle('see-through', !!x);
      LK.Sound.play('pop');
      if (x) LK.Sound.speak(x === '★' ? t('art.traceStar') : x === '♥' ? t('art.traceHeart') : t('art.traceSay', { x }));
    }
    function savePic() {
      const out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height;
      const o = out.getContext('2d'); o.drawImage(canvas, 0, 0);
      o.font = `${14 * dpr}px sans-serif`; o.fillStyle = 'rgba(0,0,0,.35)'; o.textAlign = 'right';
      o.fillText(t('art.by', { name: p.name }), out.width - 10 * dpr, out.height - 10 * dpr);
      const a = document.createElement('a');
      a.download = `${p.name.replace(/[^\p{L}\d-]+/gu, '') || 'my'}-${t('art.file')}.png`;
      a.href = out.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
      const got = [];
      LK.Store.award(p, 'artist', got);
      let msg = t('art.saved');
      if (p.daily.art !== LK.util.dateStr()) { p.daily.art = LK.util.dateStr(); p.coins += 5; msg += ' +5 🪙'; }
      LK.Store.save();
      UI.toast(msg); LK.Sound.play('coin'); UI.confetti(30, canvas);
      got.forEach((b) => UI.badgePopup(b));
      UI.refreshCoins();
    }
  }

  LK.games = { startQuiz, startMemory, startArt, startLightning, renderVisual, clockSvg, shapeSvg, current: null, currentQuestion: null };
})(typeof window !== 'undefined' ? window : globalThis);
