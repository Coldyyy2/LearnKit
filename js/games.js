/* LearnKit – game screens: quiz engine, memory match, art studio. */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});
  const { h, clamp } = LK.util;
  const C = LK.Content;

  // ======================================================================
  // VISUALS
  // ======================================================================
  function clockSvg(hh, mm) {
    const ha = ((hh % 12) + mm / 60) * 30, ma = mm * 6;
    const nums = Array.from({ length: 12 }, (_, i) => {
      const n = i + 1, a = (n * 30 - 90) * Math.PI / 180;
      return `<text x="${100 + Math.cos(a) * 70}" y="${100 + Math.sin(a) * 70 + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="#3b2a4a">${n}</text>`;
    }).join('');
    const ticks = Array.from({ length: 60 }, (_, i) => {
      const a = (i * 6) * Math.PI / 180, big = i % 5 === 0;
      const r1 = big ? 84 : 87, r2 = 91;
      return `<line x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * r2}" y2="${100 - Math.cos(a) * r2}" stroke="#8a7a9c" stroke-width="${big ? 3 : 1.2}"/>`;
    }).join('');
    return `<svg viewBox="0 0 200 200" class="clock-svg" role="img" aria-label="A clock">
<circle cx="100" cy="100" r="97" fill="#ff6b9a"/><circle cx="100" cy="100" r="92" fill="#fff"/>${ticks}${nums}
<line x1="100" y1="100" x2="${100 + Math.sin(ha * Math.PI / 180) * 44}" y2="${100 - Math.cos(ha * Math.PI / 180) * 44}" stroke="#3b2a4a" stroke-width="8" stroke-linecap="round"/>
<line x1="100" y1="100" x2="${100 + Math.sin(ma * Math.PI / 180) * 70}" y2="${100 - Math.cos(ma * Math.PI / 180) * 70}" stroke="#4d96ff" stroke-width="5" stroke-linecap="round"/>
<circle cx="100" cy="100" r="7" fill="#3b2a4a"/></svg>`;
  }

  function poly(n, r, rot) {
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + (rot || -Math.PI / 2);
      return `${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)}`;
    }).join(' ');
  }
  function shapeSvg(shape, color) {
    const stroke = color.toLowerCase() === '#ffffff' ? '#9b8aac' : 'rgba(0,0,0,.12)';
    const a = `fill="${color}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"`;
    const body = {
      circle: `<circle cx="100" cy="100" r="72" ${a}/>`,
      square: `<rect x="32" y="32" width="136" height="136" rx="6" ${a}/>`,
      rectangle: `<rect x="14" y="52" width="172" height="96" rx="6" ${a}/>`,
      triangle: `<polygon points="100,22 182,166 18,166" ${a}/>`,
      oval: `<ellipse cx="100" cy="100" rx="86" ry="54" ${a}/>`,
      diamond: `<polygon points="100,14 168,100 100,186 32,100" ${a}/>`,
      pentagon: `<polygon points="${poly(5, 82)}" ${a}/>`,
      hexagon: `<polygon points="${poly(6, 82, 0)}" ${a}/>`,
      octagon: `<polygon points="${poly(8, 82, Math.PI / 8)}" ${a}/>`,
      star: `<polygon points="${Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 36 : 84, an = (i / 10) * Math.PI * 2 - Math.PI / 2; return `${(100 + Math.cos(an) * r).toFixed(1)},${(104 + Math.sin(an) * r).toFixed(1)}`; }).join(' ')}" ${a}/>`,
      heart: `<path d="M100 172 C30 120 18 80 40 54 C62 30 92 40 100 64 C108 40 138 30 160 54 C182 80 170 120 100 172 Z" ${a}/>`,
    }[shape] || '';
    return `<svg viewBox="0 0 200 200" class="shape-svg" role="img" aria-label="A shape">${body}</svg>`;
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
            const it = h('button', { class: 'count-item', type: 'button', 'aria-label': 'count me' }, e);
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

  // ======================================================================
  // QUIZ ENGINE
  // ======================================================================
  function startQuiz(actId, opts) {
    const UI = LK.UI, p = UI.profile();
    const act = LK.Store.activity(actId);
    const level = clamp((opts && opts.level) || p.levels[actId], 1, 10);
    const n = LK.Store.TIERS[p.tier].questions;
    const st = {
      act, level, qs: C.buildRound(C.generators[actId], level, n), i: 0,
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
    const runEl = h('div', { class: 'run-chip' + (st.run >= 3 ? ' hot' : ''), title: 'Answers in a row' }, `🔥 ${st.run}`);
    const header = h('div', { class: 'game-head' },
      h('button', { class: 'icon-btn', 'aria-label': 'Leave lesson', onclick: () => confirmLeave() }, '✕'),
      progress,
      h('div', { class: 'q-count' }, `${st.i + 1}/${st.qs.length}`),
      runEl);

    const speakBtn = h('button', { class: 'speak-btn', 'aria-label': 'Read it to me', onclick: () => LK.Sound.speak(q.speak) }, '🔊');
    const prompt = h('div', { class: 'prompt-row' }, h('h2', { class: 'prompt' }, q.prompt), speakBtn);
    const visual = renderVisual(q.visual, { speakCount: p.tier === 1 });
    const answerArea = h('div', { class: 'answer-area' });
    const feedback = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const buddy = UI.petMini(p);
    const hintBtn = h('button', { class: 'hint-btn', onclick: () => useHint() }, '💡 Hint');
    const footer = h('div', { class: 'game-foot' }, buddy.el, hintBtn);

    const card = h('div', { class: 'q-card slide-in' }, prompt, visual ? h('div', { class: 'visual' }, visual) : null, answerArea, feedback);
    const screen = h('div', { class: 'screen game-screen', style: { '--act': st.act.color } }, header, card, footer);
    UI.show(screen, 'game');
    if (p.settings.readAloud) UI.later(() => LK.Sound.speak(q.speak), 250);
    else if (q.input === 'letters' && q.sayWord) UI.later(() => LK.Sound.speak(q.sayWord), 250);

    // ---------- answer widgets ----------
    let widget;
    if (q.input === 'letters') widget = lettersWidget(q, answerArea, submit);
    else if (q.input === 'number') widget = numberWidget(q, answerArea, submit);
    else widget = choiceWidget(q, answerArea, submit);
    UI.setKey((e) => widget.key && widget.key(e));

    function submit(value, el) {
      if (st.locked) return;
      const ok = String(value) === q.answer;
      if (ok) return onCorrect(el);
      st.attempts++;
      LK.Sound.play('wrong');
      if (el) { el.classList.add('wrong', 'shake'); el.disabled = true; }
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      if (st.attempts >= 2) return reveal();
      buddy.say(LK.Pet.say(p.pet, p.name, 'wrong'), 'ok');
      feedback.className = 'feedback try';
      feedback.textContent = 'Not quite — try again! 💪';
      widget.onWrong && widget.onWrong();
    }

    function onCorrect(el) {
      st.locked = true;
      const first = st.attempts === 0 && !st.hint;
      const topic = q.topic || 'general';
      const tp = (st.topics[topic] = st.topics[topic] || { c: 0, t: 0 });
      tp.t++;
      let gain;
      if (first) {
        st.points += 1; st.correctFirst++; st.run++; st.bestRun = Math.max(st.bestRun, st.run); tp.c++;
        gain = 2 + (st.run > 0 && st.run % 3 === 0 ? 1 : 0); st.xp += 6;
      } else { st.points += 0.5; gain = 1; st.xp += 3; st.run = 0; }
      st.correctAny++;
      st.coins += gain;
      if (el) el.classList.add('right');
      widget.onRight && widget.onRight();
      LK.Sound.play('correct');
      LK.UI.later(() => LK.Sound.play('coin'), 280);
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
      const topic = q.topic || 'general';
      const tp = (st.topics[topic] = st.topics[topic] || { c: 0, t: 0 }); tp.t++;
      runEl.textContent = '🔥 0'; runEl.classList.remove('hot');
      widget.reveal();
      buddy.say(LK.Pet.say(p.pet, p.name, 'reveal'), 'happy');
      feedback.className = 'feedback reveal';
      feedback.textContent = '';
      const explain = h('div', { class: 'explain' }, h('b', null, 'The answer is ' + displayAnswer(q) + '. '), q.explain || '');
      const nextBtn = h('button', { class: 'btn btn-primary', onclick: next }, 'Next ▶');
      feedback.append(explain, h('div', { class: 'row gap' }, h('button', { class: 'btn btn-soft', onclick: () => LK.Sound.speak(`The answer is ${spokenAnswer(q)}. ${q.explain || ''}`) }, '🔊 Hear it'), nextBtn));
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
      buddy.say('Here\'s a little help! 💡', 'happy');
    }

    let moved = false;
    function next() {
      if (moved) return; moved = true;
      LK.Sound.stopSpeech();
      st.i++;
      if (st.i >= st.qs.length) finish(st); else showQuestion(st);
    }

    function confirmLeave() {
      UI.modal({
        title: 'Leave this lesson?', body: 'Your buddy will miss you! Progress in this lesson won\'t be saved.',
        buttons: [{ label: 'Keep playing', cls: 'btn-primary' }, { label: 'Leave', cls: 'btn-soft', onClick: () => { LK.Sound.stopSpeech(); UI.go('home'); } }],
      });
    }
  }

  const displayAnswer = (q) => (q.input === 'letters' ? q.answer.toUpperCase() : q.answer);
  function spokenAnswer(q) {
    if (q.visual && q.visual.type === 'clock') { const [hh, mm] = q.answer.split(':').map(Number); return C.sayTime(hh, mm); }
    if (q.answer === '>') return 'greater than'; if (q.answer === '<') return 'less than'; if (q.answer === '=') return 'equal to';
    if (q.input === 'letters') return `${q.answer}, ${q.answer.split('').join(', ')}`;
    return q.answer;
  }
  function pickPraise(run) {
    if (run >= 10) return 'LEGENDARY! 🌟';
    if (run >= 5) return 'You\'re on fire! 🔥';
    return LK.util.pick(['Great job!', 'Correct!', 'Awesome!', 'You got it!', 'Super!', 'Brilliant!', 'Yes!']);
  }

  // ---------- choice buttons ----------
  function choiceWidget(q, area, submit) {
    area.textContent = '';
    const many = q.choices.some((c) => c.length > 10);
    const grid = h('div', { class: 'choices' + (q.choices.length === 3 ? ' three' : '') + (many ? ' wide' : '') });
    const btns = q.choices.map((c, i) => {
      const b = h('button', { class: 'choice' + (isEmojiOnly(c) ? ' emoji' : ''), type: 'button', dataset: { value: c } }, h('span', { class: 'key-hint' }, String(i + 1)), h('span', { class: 'choice-text' }, c));
      b.addEventListener('click', () => { LK.Sound.play('tap'); submit(c, b); });
      grid.appendChild(b);
      return b;
    });
    area.appendChild(grid);
    return {
      key(e) {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= btns.length && !btns[n - 1].disabled) { e.preventDefault(); btns[n - 1].click(); }
      },
      hint() {
        const wrong = btns.filter((b) => b.dataset.value !== q.answer && !b.disabled);
        const remove = LK.Content._util.shuffle(wrong).slice(0, Math.max(1, wrong.length - 1));
        remove.forEach((b) => { b.disabled = true; b.classList.add('faded'); });
      },
      reveal() { btns.forEach((b) => { b.disabled = true; if (b.dataset.value === q.answer) b.classList.add('right', 'glow'); }); },
      onRight() { btns.forEach((b) => (b.disabled = true)); },
    };
  }
  function isEmojiOnly(s) { return /^[\p{Extended_Pictographic}‍️\s]+$/u.test(s); }

  // ---------- letter tiles (spelling) ----------
  function lettersWidget(q, area, submit) {
    area.textContent = '';
    const word = q.answer;
    const slots = word.split('').map((ch, i) => {
      const guide = q.guide === 'all' || (q.guide === 'first' && i === 0) ? ch : '';
      return h('button', { class: 'slot', type: 'button', dataset: { guide: guide.toUpperCase() }, 'aria-label': 'letter ' + (i + 1) });
    });
    const tiles = q.letters.map((ch) => h('button', { class: 'tile', type: 'button', dataset: { ch } }, ch.toUpperCase()));
    const filled = Array(word.length).fill(null); // tile index per slot
    const locked = Array(word.length).fill(false);

    const slotRow = h('div', { class: 'slots' + (word.length > 7 ? ' small' : '') }, slots);
    const tileRow = h('div', { class: 'tiles' }, tiles);
    const tools = h('div', { class: 'tile-tools' },
      h('button', { class: 'btn btn-soft small', onclick: () => LK.Sound.speak(q.sayWord) }, '🔊 Hear word'),
      h('button', { class: 'btn btn-soft small', onclick: () => clearAll() }, '↺ Clear'));
    area.append(slotRow, tileRow, tools);

    function place(ti) {
      const si = filled.findIndex((f, i) => f === null && !locked[i]);
      if (si < 0 || tiles[ti].classList.contains('used')) return;
      filled[si] = ti;
      tiles[ti].classList.add('used'); tiles[ti].disabled = true;
      slots[si].textContent = tiles[ti].dataset.ch.toUpperCase();
      slots[si].classList.add('filled', 'pop-in');
      LK.Sound.play('tap');
      if (filled.every((f) => f !== null)) {
        const guess = filled.map((t) => tiles[t].dataset.ch).join('');
        setTimeout(() => submit(guess), 180);
      }
    }
    function unplace(si) {
      if (locked[si] || filled[si] === null) return;
      const ti = filled[si]; filled[si] = null;
      tiles[ti].classList.remove('used'); tiles[ti].disabled = false;
      slots[si].textContent = ''; slots[si].classList.remove('filled', 'bad', 'pop-in');
    }
    function clearAll() { slots.forEach((_, i) => unplace(i)); }
    tiles.forEach((t, ti) => t.addEventListener('click', () => place(ti)));
    slots.forEach((s, si) => s.addEventListener('click', () => unplace(si)));

    return {
      key(e) {
        if (e.key === 'Backspace') {
          e.preventDefault();
          for (let i = filled.length - 1; i >= 0; i--) if (filled[i] !== null && !locked[i]) { unplace(i); break; }
          return;
        }
        const k = e.key.toLowerCase();
        if (/^[a-z]$/.test(k)) {
          const ti = tiles.findIndex((t) => t.dataset.ch === k && !t.classList.contains('used'));
          if (ti >= 0) { e.preventDefault(); place(ti); }
        }
      },
      onWrong() {
        // keep correct letters (locked, green), send wrong ones back
        filled.forEach((ti, si) => {
          if (ti === null) return;
          if (tiles[ti].dataset.ch === word[si]) { locked[si] = true; slots[si].classList.add('ok'); }
          else { slots[si].classList.add('bad'); }
        });
        setTimeout(() => { filled.forEach((ti, si) => { if (!locked[si]) unplace(si); }); }, 450);
      },
      hint() {
        // lock in the next correct letter
        const si = word.split('').findIndex((ch, i) => !locked[i]);
        if (si < 0) return;
        unplace(si);
        // the correct tile may be sitting in another (unlocked) slot
        let ti = tiles.findIndex((t) => t.dataset.ch === word[si] && !t.classList.contains('used'));
        if (ti < 0) {
          const other = filled.findIndex((f, i) => f !== null && !locked[i] && tiles[f].dataset.ch === word[si]);
          if (other >= 0) { unplace(other); ti = tiles.findIndex((t) => t.dataset.ch === word[si] && !t.classList.contains('used')); }
        }
        if (ti < 0) return;
        filled[si] = ti; locked[si] = true;
        tiles[ti].classList.add('used'); tiles[ti].disabled = true;
        slots[si].textContent = word[si].toUpperCase(); slots[si].classList.add('filled', 'ok', 'pop-in');
        if (filled.every((f) => f !== null)) setTimeout(() => submit(filled.map((t) => tiles[t].dataset.ch).join('')), 200);
      },
      reveal() {
        slots.forEach((s, i) => { s.textContent = word[i].toUpperCase(); s.classList.remove('bad'); s.classList.add('filled', 'ok'); s.disabled = true; });
        tiles.forEach((t) => (t.disabled = true));
        tools.remove();
      },
      onRight() {
        slots.forEach((s, i) => { s.classList.add('ok', 'bounce'); s.style.animationDelay = i * 60 + 'ms'; s.disabled = true; });
        tiles.forEach((t) => (t.disabled = true));
        LK.UI.later(() => LK.Sound.speak(q.sayWord), 350);
      },
    };
  }

  // ---------- number keypad ----------
  function numberWidget(q, area, submit) {
    area.textContent = '';
    let val = '';
    const disp = h('div', { class: 'num-display', 'aria-live': 'polite' }, '?');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'];
    const pad = h('div', { class: 'keypad' }, keys.map((k) => h('button', {
      class: 'key' + (k === '✓' ? ' ok' : k === '⌫' ? ' del' : ''), type: 'button', onclick: () => press(k),
      'aria-label': k === '⌫' ? 'delete' : k === '✓' ? 'check answer' : k,
    }, k)));
    area.append(disp, pad);
    function render() { disp.textContent = val || '?'; disp.classList.toggle('empty', !val); }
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
      onWrong() { setTimeout(() => { val = ''; render(); disp.classList.remove('wrong', 'shake'); disp.disabled = false; }, 500); },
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
  // MEMORY MATCH
  // ======================================================================
  function startMemory(opts) {
    const UI = LK.UI, p = UI.profile();
    const act = LK.Store.activity('memory');
    const level = clamp((opts && opts.level) || p.levels.memory, 1, 10);
    const deck = C.memoryDeck(level);
    const t0 = Date.now();
    let first = null, lock = false, moves = 0, found = 0;
    LK.games.current = { kind: 'memory', deck };

    const movesEl = h('div', { class: 'q-count' }, 'Moves: 0');
    const foundEl = h('div', { class: 'run-chip' }, `⭐ 0/${deck.pairs}`);
    const header = h('div', { class: 'game-head' },
      h('button', { class: 'icon-btn', 'aria-label': 'Leave game', onclick: () => UI.modal({ title: 'Leave Memory Match?', body: 'This game won\'t be saved.', buttons: [{ label: 'Keep playing', cls: 'btn-primary' }, { label: 'Leave', cls: 'btn-soft', onClick: () => UI.go('home') }] }) }, '✕'),
      h('h2', { class: 'game-title' }, '🃏 Memory Match'), movesEl, foundEl);
    const cols = deck.cards.length <= 6 ? 3 : deck.cards.length <= 8 ? 4 : deck.cards.length <= 12 ? 4 : 5;
    const grid = h('div', { class: 'mem-grid', style: { '--cols': cols } });
    const buddy = UI.petMini(p);
    buddy.say('Find the matching pairs!', 'happy');
    deck.cards.forEach((c, idx) => {
      const card = h('button', { class: 'mem-card', type: 'button', 'aria-label': 'Hidden card ' + (idx + 1), dataset: { idx } },
        h('div', { class: 'mem-inner' },
          h('div', { class: 'mem-back' }, '?'),
          h('div', { class: 'mem-front mem-' + c.kind }, c.face)));
      card.addEventListener('click', () => flip(card, c));
      grid.appendChild(card);
    });
    const screen = h('div', { class: 'screen game-screen', style: { '--act': act.color } }, header, h('div', { class: 'mem-wrap' }, grid), h('div', { class: 'game-foot' }, buddy.el, h('div', { class: 'mem-tip' }, level >= 8 ? 'Match each sum to its answer!' : level === 5 || level === 7 ? 'Match each picture to its word!' : 'Match the same pictures!')));
    UI.show(screen, 'game');
    UI.setKey(null);

    function flip(card, c) {
      if (lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
      LK.Sound.play('flip');
      card.classList.add('flipped');
      card.setAttribute('aria-label', 'Card showing ' + c.face);
      if (!first) { first = { card, c }; return; }
      moves++; movesEl.textContent = 'Moves: ' + moves;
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
          a.setAttribute('aria-label', 'Hidden card'); card.setAttribute('aria-label', 'Hidden card');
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
    const canvas = h('canvas', { class: 'art-canvas', 'aria-label': 'Drawing canvas' });
    const trace = h('div', { class: 'art-trace', 'aria-hidden': 'true' });
    const stage = h('div', { class: 'art-stage' }, trace, canvas);
    const TRACES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '1', '2', '3', '4', '5', '6', '7', '8', '9', '★', '♥'];

    const sw = PALETTE.map((c) => {
      const b = h('button', { class: 'swatch' + (c === color ? ' on' : '') + (c === 'rainbow' ? ' rainbow' : ''), style: c === 'rainbow' ? {} : { background: c }, 'aria-label': c === 'rainbow' ? 'rainbow' : 'color', type: 'button' });
      b.addEventListener('click', () => { color = c; if (tool !== 'brush') setTool('brush'); sw.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('tap'); });
      return b;
    });
    const sizes = [6, 12, 24, 40].map((s) => {
      const b = h('button', { class: 'size-btn' + (s === size ? ' on' : ''), type: 'button', 'aria-label': 'brush size ' + s }, h('span', { style: { width: Math.min(s, 30) + 'px', height: Math.min(s, 30) + 'px' } }));
      b.addEventListener('click', () => { size = s; sizes.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('tap'); });
      return b;
    });
    const toolBtns = {};
    const mkTool = (id, label) => (toolBtns[id] = h('button', { class: 'tool-btn' + (tool === id ? ' on' : ''), type: 'button', onclick: () => setTool(id) }, label));
    function setTool(t) { tool = t; Object.entries(toolBtns).forEach(([k, b]) => b.classList.toggle('on', k === t)); stampRow.classList.toggle('show', t === 'stamp'); LK.Sound.play('tap'); }
    const stampBtns = STAMPS.map((s) => {
      const b = h('button', { class: 'stamp-btn' + (s === stamp ? ' on' : ''), type: 'button' }, s);
      b.addEventListener('click', () => { stamp = s; stampBtns.forEach((x) => x.classList.remove('on')); b.classList.add('on'); LK.Sound.play('pop'); });
      return b;
    });
    const stampRow = h('div', { class: 'stamp-row' }, stampBtns);

    const header = h('div', { class: 'game-head' },
      h('button', { class: 'icon-btn', 'aria-label': 'Back home', onclick: () => UI.go('home') }, '✕'),
      h('h2', { class: 'game-title' }, '🎨 Art Studio'),
      h('button', { class: 'btn btn-soft small', onclick: () => doUndo() }, '↶ Undo'),
      h('button', { class: 'btn btn-soft small', onclick: () => UI.modal({ title: 'Start a new picture?', body: 'This will clear your drawing.', buttons: [{ label: 'Keep it', cls: 'btn-soft' }, { label: 'Clear', cls: 'btn-primary', onClick: () => { snapshot(); clearCanvas(); } }] }) }, '🗑️ New'),
      h('button', { class: 'btn btn-primary small', onclick: () => savePic() }, '💾 Save'));
    const toolbar = h('div', { class: 'art-tools' },
      h('div', { class: 'tool-group' }, mkTool('brush', '🖌️ Brush'), mkTool('stamp', '⭐ Stamps'), mkTool('fill', '🪣 Fill'), mkTool('eraser', '🧽 Eraser'),
        h('button', { class: 'tool-btn', type: 'button', onclick: () => nextTrace() }, '✏️ Trace')),
      h('div', { class: 'tool-group swatches' }, sw),
      h('div', { class: 'tool-group' }, sizes));
    const screen = h('div', { class: 'screen art-screen' }, header, stage, stampRow, toolbar);
    UI.show(screen, 'art');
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

    function snapshot() {
      try { undo.push(ctx.getImageData(0, 0, canvas.width, canvas.height)); if (undo.length > 15) undo.shift(); } catch (e) { /* ignore */ }
    }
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
      const tol = 60, match = (i) => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= tol;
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
      const t = traceIdx === TRACES.length ? '' : TRACES[traceIdx];
      trace.textContent = t;
      canvas.classList.toggle('see-through', !!t);
      LK.Sound.play('pop');
      if (t) LK.Sound.speak(t === '★' ? 'Trace the star' : t === '♥' ? 'Trace the heart' : `Trace ${t}`);
    }

    function savePic() {
      // compose trace-free image with a little signature
      const out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height;
      const o = out.getContext('2d'); o.drawImage(canvas, 0, 0);
      o.font = `${14 * dpr}px sans-serif`; o.fillStyle = 'rgba(0,0,0,.35)'; o.textAlign = 'right';
      o.fillText(`by ${p.name} · LearnKit`, out.width - 10 * dpr, out.height - 10 * dpr);
      const a = document.createElement('a');
      a.download = `${p.name.replace(/[^\w-]+/g, '') || 'my'}-drawing.png`;
      a.href = out.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
      const got = [];
      LK.Store.award(p, 'artist', got);
      let msg = 'Saved your masterpiece! 🖼️';
      if (p.daily.art !== LK.util.dateStr()) { p.daily.art = LK.util.dateStr(); p.coins += 5; msg += ' +5 🪙'; }
      LK.Store.save();
      UI.toast(msg); LK.Sound.play('coin'); UI.confetti(30, canvas);
      got.forEach((b) => UI.badgePopup(b));
      UI.refreshCoins();
    }
  }

  LK.games = { startQuiz, startMemory, startArt, renderVisual, clockSvg, shapeSvg, current: null, currentQuestion: null };
})(typeof window !== 'undefined' ? window : globalThis);
