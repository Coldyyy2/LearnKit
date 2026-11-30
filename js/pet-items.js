/* LearnKit – things the learning buddy can wear, hold and show off (SVG, drawn for js/pet.js).
   Coordinates use the buddy's 200 x 200 picture: head centre (100, 90), eyes at (76, 96) and (124, 96),
   neck around y 140, right paw at (144, 164). */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});

  const O = 'stroke="#2d2240" stroke-opacity=".6" stroke-width="2.5" stroke-linejoin="round"';
  const f1 = (v) => Math.round(v * 10) / 10;

  /** 5-point star centred on (x, y). */
  function star(x, y, r, fill, extra) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      d += (i ? 'L' : 'M') + f1(x + rr * Math.cos(a)) + ' ' + f1(y + rr * Math.sin(a)) + ' ';
    }
    return `<path d="${d}Z" fill="${fill}" ${extra || ''}/>`;
  }
  /** 4-point twinkle. */
  function spark(x, y, r, fill, cls, delay) {
    const k = r * 0.2;
    return `<path class="${cls || ''}" style="animation-delay:${delay || 0}s" d="M${x} ${y - r} Q${f1(x + k)} ${f1(y - k)} ${x + r} ${y} Q${f1(x + k)} ${f1(y + k)} ${x} ${y + r} Q${f1(x - k)} ${f1(y + k)} ${x - r} ${y} Q${f1(x - k)} ${f1(y - k)} ${x} ${y - r} Z" fill="${fill}"/>`;
  }
  function heart(x, y, s, fill, extra) {
    return `<path d="M${x} ${f1(y + 6 * s)} C${f1(x - 12 * s)} ${f1(y - 2 * s)} ${f1(x - 7 * s)} ${f1(y - 11 * s)} ${x} ${f1(y - 5 * s)} C${f1(x + 7 * s)} ${f1(y - 11 * s)} ${f1(x + 12 * s)} ${f1(y - 2 * s)} ${x} ${f1(y + 6 * s)} Z" fill="${fill}" ${extra || ''}/>`;
  }
  function flower(x, y, r, petal, centre, extra) {
    return [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${f1(y - r)}" rx="${f1(r * 0.62)}" ry="${r}" fill="${petal}" ${extra || ''} transform="rotate(${a} ${x} ${y})"/>`).join('')
      + `<circle cx="${x}" cy="${y}" r="${f1(r * 0.55)}" fill="${centre}"/>`;
  }
  /** Points along a quadratic curve (for beads and garlands). */
  function along(p0, p1, p2, ts) {
    return ts.map((t) => [f1((1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]), f1((1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])]);
  }
  const mirror = (svg) => `<g transform="translate(200 0) scale(-1 1)">${svg}</g>`;

  // ---------------------------------------------------------------------------------------------
  // Hats (on top of the head)
  // ---------------------------------------------------------------------------------------------
  const hat = {
    party: () => `<g transform="rotate(-12 100 54)"><path d="M100 8 L77 54 Q100 61 123 54 Z" fill="#ff5fa8" ${O}/>
<path d="M90 28 Q100 31 110 28 M84 42 Q100 46 116 42" stroke="#ffe066" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M94 20 L87 48" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>
<circle cx="100" cy="8" r="7.5" fill="#7cc2ff" ${O}/><circle cx="98" cy="6" r="2.5" fill="#fff" opacity=".8"/></g>`,
    bow: () => `<g transform="translate(134 52) rotate(18)"><path d="M-4 4 L-11 23 L-2 19 Z M4 4 L11 23 L2 19 Z" fill="#e0326f" ${O}/>
<path d="M0 0 C-8 -16 -28 -16 -26 0 C-28 16 -8 16 0 0 Z M0 0 C8 -16 28 -16 26 0 C28 16 8 16 0 0 Z" fill="#ff4f8b" ${O}/>
<circle r="6" fill="#e0326f" ${O}/><path d="M-19 -6 Q-15 -10 -9 -8 M9 -8 Q15 -10 19 -6" stroke="#fff" stroke-width="2.5" opacity=".6" fill="none" stroke-linecap="round"/></g>`,
    flower: () => `<g transform="translate(136 54)">${flower(0, 0, 10, '#ff9ccf', '#ffd34d', 'stroke="#d45d97" stroke-width="1.6"')}<circle cx="-2" cy="-2" r="2" fill="#fff" opacity=".7"/>
<path d="M-12 8 Q-22 14 -24 6 Q-18 2 -12 8 Z" fill="#2fbf6b" stroke="#15803d" stroke-width="1.5"/></g>`,
    cap: () => `<path d="M54 64 Q54 22 100 22 Q146 22 146 64 Q100 52 54 64 Z" fill="#3b82f6" ${O}/>
<path d="M100 23 L100 55" stroke="#2563eb" stroke-width="2"/><path d="M76 30 Q62 40 60 54" stroke="#fff" stroke-width="4" opacity=".35" fill="none" stroke-linecap="round"/>
<path d="M128 58 Q166 50 178 64 Q156 74 128 66 Z" fill="#2563eb" ${O}/><circle cx="100" cy="23" r="5" fill="#2563eb" ${O}/>${star(100, 42, 7, '#ffd34d')}`,
    beanie: () => `<path d="M52 66 Q52 16 100 16 Q148 16 148 66 Z" fill="#22c55e" ${O}/>
<path d="M70 27 L70 62 M85 20 L85 62 M100 18 L100 62 M115 20 L115 62 M130 27 L130 62" stroke="#16a34a" stroke-width="3" opacity=".55"/>
<path d="M60 44 Q62 30 72 23" stroke="#fff" stroke-width="4" opacity=".35" fill="none" stroke-linecap="round"/>
<rect x="49" y="56" width="102" height="16" rx="8" fill="#15803d" ${O}/><circle cx="100" cy="14" r="10" fill="#fff" ${O}/><circle cx="97" cy="11" r="3" fill="#fff"/>`,
    tophat: () => `<rect x="74" y="4" width="52" height="48" rx="6" fill="#2d2240"/><rect x="74" y="38" width="52" height="9" fill="#e53e6b"/>
<rect x="58" y="47" width="84" height="11" rx="5.5" fill="#2d2240"/><path d="M82 10 L82 34" stroke="#fff" stroke-width="3" opacity=".25" stroke-linecap="round"/>${star(113, 42.5, 4, '#ffd34d')}`,
    wizard: () => `<path d="M70 56 Q86 30 95 7 Q104 0 113 6 L104 12 Q110 34 130 56 Z" fill="#6d4bd8" ${O}/>
<ellipse cx="100" cy="56" rx="44" ry="9" fill="#5a3bc0" ${O}/>${star(99, 34, 6, '#ffd34d')}${star(113, 47, 4.5, '#ffd34d')}
<path d="M84 46 a7 7 0 1 0 8 -9 a5.5 5.5 0 1 1 -8 9 Z" fill="#fff3b0"/>`,
    crown: () => `<path d="M64 58 L62 22 L81 38 L100 14 L119 38 L138 22 L136 58 Z" fill="#ffd34d" stroke="#c98a12" stroke-width="3" stroke-linejoin="round"/>
<path d="M66 50 L134 50" stroke="#c98a12" stroke-width="2" opacity=".6"/><path d="M70 30 L72 48" stroke="#fff3b0" stroke-width="3" opacity=".7" stroke-linecap="round"/>
<circle cx="100" cy="42" r="5.5" fill="#e53e6b" stroke="#a3173f" stroke-width="1.5"/><circle cx="80" cy="46" r="4" fill="#4c9bff"/><circle cx="120" cy="46" r="4" fill="#22c55e"/>
<circle cx="62" cy="21" r="3.5" fill="#fff3b0"/><circle cx="100" cy="13" r="3.5" fill="#fff3b0"/><circle cx="138" cy="21" r="3.5" fill="#fff3b0"/>`,
    pirate: () => `<path d="M46 62 Q56 26 100 28 Q144 26 154 62 Q128 50 100 56 Q72 50 46 62 Z" fill="#2d2240" stroke="#1a1228" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M51 57 Q72 46 100 52 Q128 46 149 57" stroke="#ffd34d" stroke-width="3" fill="none"/>
<path d="M89 30 L111 47 M111 30 L89 47" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<circle cx="100" cy="37" r="7.5" fill="#fff"/><rect x="96" y="41" width="8" height="5" rx="1.5" fill="#fff"/>
<circle cx="97" cy="36.5" r="1.9" fill="#2d2240"/><circle cx="103" cy="36.5" r="1.9" fill="#2d2240"/>`,
    chef: () => `<path d="M70 44 Q56 22 77 18 Q83 2 100 6 Q117 2 123 18 Q144 22 130 44 Z" fill="#fff" stroke="#b9b3c9" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M86 22 Q88 30 86 40 M114 22 Q112 30 114 40" stroke="#ddd8ea" stroke-width="2" fill="none"/>
<rect x="69" y="40" width="62" height="17" rx="4" fill="#fff" stroke="#b9b3c9" stroke-width="2.5"/>`,
    headphones: () => `<path d="M44 92 Q42 28 100 26 Q158 28 156 92" stroke="#4b4b6b" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M48 80 Q48 34 100 31" stroke="#8b8bb3" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
<rect x="31" y="78" width="21" height="33" rx="9" fill="#ff5fa8" ${O}/><rect x="148" y="78" width="21" height="33" rx="9" fill="#ff5fa8" ${O}/>
<rect x="37" y="84" width="6" height="20" rx="3" fill="#fff" opacity=".45"/>`,
    astronaut: () => `<circle cx="100" cy="88" r="68" fill="#d6efff" fill-opacity=".2" stroke="#eef7ff" stroke-width="5"/>
<circle cx="100" cy="88" r="68" fill="none" stroke="#9fb4d6" stroke-width="1.5"/>
<path d="M54 52 Q70 31 96 25" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".75"/>
<path d="M141 129 Q150 119 154 105" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
<path d="M50 140 Q100 164 150 140" stroke="#c7d2e6" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M50 140 Q100 164 150 140" stroke="#eef2fa" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  };

  // ---------------------------------------------------------------------------------------------
  // Glasses (over the eyes)
  // ---------------------------------------------------------------------------------------------
  const glasses = {
    round: () => `<g fill="#e8f7ff" fill-opacity=".18" stroke="#3b2a4a" stroke-width="4"><circle cx="76" cy="96" r="18"/><circle cx="124" cy="96" r="18"/></g>
<path d="M94 94 Q100 89 106 94 M58 92 L45 87 M142 92 L155 87" stroke="#3b2a4a" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M66 86 L72 82 M114 86 L120 82" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
    hearts: () => `${heart(76, 99, 1.75, '#ff3d7f', 'stroke="#b8174f" stroke-width="2"')}${heart(124, 99, 1.75, '#ff3d7f', 'stroke="#b8174f" stroke-width="2"')}
<path d="M93 94 Q100 90 107 94" stroke="#b8174f" stroke-width="3" fill="none"/><path d="M66 88 Q69 84 73 85 M114 88 Q117 84 121 85" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/>`,
    goggles: () => `<path d="M41 94 L60 94 M140 94 L159 94" stroke="#ff7a59" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="76" cy="96" rx="19" ry="16" fill="#9fe3ff" fill-opacity=".35" stroke="#ff7a59" stroke-width="5"/><ellipse cx="124" cy="96" rx="19" ry="16" fill="#9fe3ff" fill-opacity=".35" stroke="#ff7a59" stroke-width="5"/>
<path d="M95 96 L105 96" stroke="#ff7a59" stroke-width="5"/><path d="M64 88 L70 85 M112 88 L118 85" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>`,
    shades: () => `<path d="M54 85 L96 85 L93 104 Q77 115 61 105 Z M104 85 L146 85 L139 105 Q123 115 107 104 Z" fill="#1f1530" stroke="#1f1530" stroke-width="2" stroke-linejoin="round"/>
<path d="M96 88 L104 88" stroke="#1f1530" stroke-width="4"/><path d="M54 87 L44 84 M146 87 L156 84" stroke="#1f1530" stroke-width="3.5" stroke-linecap="round"/>
<path d="M62 92 L74 89 M112 92 L124 89" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>`,
    mask: () => `<path fill-rule="evenodd" d="M46 94 Q56 76 100 85 Q144 76 154 94 Q150 114 124 114 Q106 113 100 104 Q94 113 76 114 Q50 114 46 94 Z M65 96 a11 10 0 1 0 22 0 a11 10 0 1 0 -22 0 Z M113 96 a11 10 0 1 0 22 0 a11 10 0 1 0 -22 0 Z" fill="#e53e6b" stroke="#a3173f" stroke-width="2" stroke-linejoin="round"/>
<path d="M153 92 L167 86 M153 97 L168 100" stroke="#e53e6b" stroke-width="4" stroke-linecap="round"/>`,
    '3d': () => `<g fill="none" stroke="#2d2240" stroke-width="7" stroke-linejoin="round" opacity=".55"><rect x="58" y="86" width="36" height="22" rx="5"/><rect x="106" y="86" width="36" height="22" rx="5"/></g>
<rect x="58" y="86" width="36" height="22" rx="5" fill="#ff4d6d" fill-opacity=".55" stroke="#fdfbff" stroke-width="4"/><rect x="106" y="86" width="36" height="22" rx="5" fill="#4da3ff" fill-opacity=".55" stroke="#fdfbff" stroke-width="4"/>
<path d="M94 94 L106 94 M58 90 L46 86 M142 90 L154 86" stroke="#fdfbff" stroke-width="4" stroke-linecap="round"/>`,
    stars: () => `${star(76, 97, 21, '#ff5fa8', 'fill-opacity=".92" stroke="#c81e75" stroke-width="2.5" stroke-linejoin="round"')}${star(124, 97, 21, '#ff5fa8', 'fill-opacity=".92" stroke="#c81e75" stroke-width="2.5" stroke-linejoin="round"')}
<circle cx="76" cy="98" r="7" fill="#fff"/><circle cx="77" cy="99" r="4" fill="#1c1430"/><circle cx="124" cy="98" r="7" fill="#fff"/><circle cx="125" cy="99" r="4" fill="#1c1430"/>
<path d="M95 95 Q100 91 105 95" stroke="#c81e75" stroke-width="3" fill="none"/>`,
    monocle: () => `<path d="M141 104 Q154 128 142 152" stroke="#d4a017" stroke-width="2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
<circle cx="124" cy="96" r="18" fill="#e8f7ff" fill-opacity=".25" stroke="#d4a017" stroke-width="4"/><path d="M114 86 L120 82" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
  };

  // ---------------------------------------------------------------------------------------------
  // Neck (below the chin; the head is drawn on top)
  // ---------------------------------------------------------------------------------------------
  const neck = {
    bowtie: () => `<path d="M100 146 L80 135 Q76 146 80 157 Z M100 146 L120 135 Q124 146 120 157 Z" fill="#e53e6b" ${O}/>
<rect x="94" y="140" width="12" height="12" rx="4" fill="#b8234d" ${O}/><path d="M84 141 L90 144" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/>`,
    bandana: () => `<path d="M60 130 Q100 152 140 130 Q132 156 100 172 Q68 156 60 130 Z" fill="#ef4444" ${O}/>
${[[84, 147], [100, 151], [116, 147], [93, 160], [107, 160], [100, 166], [72, 140], [128, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="#fff"/>`).join('')}`,
    scarf: () => `<path d="M60 128 Q100 156 140 128 L142 142 Q100 172 58 142 Z" fill="#4c9bff" ${O}/>
<path d="M116 146 L124 178 L138 172 L130 142 Z" fill="#3b82f6" ${O}/>
<path d="M66 134 L64 146 M80 141 L79 153 M96 145 L96 157 M112 144 L113 156 M128 138 L130 150" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M121 158 L134 154 M123 166 L136 162" stroke="#fff" stroke-width="2.5" opacity=".8"/>`,
    bell: () => `<path d="M60 128 Q100 154 140 128 L140 137 Q100 163 60 137 Z" fill="#e53e6b" ${O}/>
<circle cx="100" cy="158" r="8.5" fill="#ffd34d" stroke="#c98a12" stroke-width="2.5"/><path d="M92 158 L108 158" stroke="#c98a12" stroke-width="2"/>
<circle cx="100" cy="162" r="2" fill="#8a5a00"/><circle cx="97" cy="155" r="2" fill="#fff" opacity=".7"/>`,
    necklace: () => {
      const cols = ['#ff9ccf', '#7cc2ff', '#ffd95e', '#7ee29a', '#b99bff', '#ffb162', '#ff7b7b'];
      return `<path d="M66 132 Q100 162 134 132" stroke="#fff" stroke-width="2" fill="none"/>`
        + along([66, 132], [100, 162], [134, 132], [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86]).map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${cols[i]}" stroke="#2d2240" stroke-opacity=".35" stroke-width="1.2"/><circle cx="${f1(x - 1.6)}" cy="${f1(y - 1.6)}" r="1.4" fill="#fff" opacity=".8"/>`).join('');
    },
    tie: () => `<path d="M96 148 L104 148 L109 174 L100 184 L91 174 Z" fill="#3b82f6" ${O}/>
<path d="M97 156 L103 152 M96 164 L105 159 M95 172 L106 166" stroke="#ffd34d" stroke-width="2.5"/>
<path d="M93 139 L107 139 L104 149 L96 149 Z" fill="#2563eb" ${O}/>`,
    lei: () => {
      const cols = ['#ff6fa8', '#ffd34d', '#ff9a3d', '#b99bff'];
      return along([62, 130], [100, 166], [138, 130], [0.06, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.9])
        .map(([x, y], i) => flower(x, y, 5.5, cols[i % cols.length], '#fff3b0', 'stroke="#2d2240" stroke-opacity=".25" stroke-width="1"')).join('');
    },
    medal: () => `<path d="M84 132 L100 156 L116 132" stroke="#e53e6b" stroke-width="7" fill="none" stroke-linejoin="round"/>
<path d="M89 132 L100 148 L111 132" stroke="#4c9bff" stroke-width="2.5" fill="none"/>
<circle cx="100" cy="162" r="11" fill="#ffd34d" stroke="#c98a12" stroke-width="3"/>${star(100, 162, 6, '#fff3b0')}`,
  };

  // ---------------------------------------------------------------------------------------------
  // Back (behind the buddy; some have a front part such as straps)
  // ---------------------------------------------------------------------------------------------
  const angelWing = `<path d="M66 136 Q34 138 20 110 Q32 114 37 106 Q44 117 50 108 Q55 121 62 115 Q60 127 70 128 Z" fill="#fff" stroke="#8f9bb8" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M34 118 Q44 124 58 124 M40 128 Q52 132 64 131" stroke="#d2d8e6" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const butterflyWing = `<path d="M68 132 Q36 92 22 112 Q14 134 62 146 Z" fill="#ff9f43" stroke="#c2410c" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M66 150 Q38 158 42 178 Q56 186 70 160 Z" fill="#ffd34d" stroke="#c2410c" stroke-width="2.5" stroke-linejoin="round"/>
<circle cx="38" cy="116" r="5" fill="#fff3b0"/><circle cx="50" cy="128" r="3.5" fill="#fff3b0"/><circle cx="50" cy="168" r="3.5" fill="#fff"/>`;
  const back = {
    backpack: () => ({
      back: `<rect x="124" y="128" width="34" height="44" rx="11" fill="#ff9f43" stroke="#c2410c" stroke-width="2.5"/><rect x="130" y="150" width="22" height="14" rx="5" fill="#ffb56b" stroke="#c2410c" stroke-width="2"/>`,
      front: `<path d="M82 138 Q76 156 80 176 M118 138 Q124 156 120 176" stroke="#e07b1f" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    }),
    fairy: (n) => ({
      defs: `<linearGradient id="fw${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb8e2"/><stop offset=".5" stop-color="#b8e6ff"/><stop offset="1" stop-color="#c7adff"/></linearGradient>`,
      back: `<g fill="url(#fw${n})" stroke="#b48cf0" stroke-width="2.2" opacity=".95"><ellipse cx="48" cy="114" rx="25" ry="14" transform="rotate(-32 48 114)"/><ellipse cx="55" cy="144" rx="17" ry="10" transform="rotate(22 55 144)"/>
<ellipse cx="152" cy="114" rx="25" ry="14" transform="rotate(32 152 114)"/><ellipse cx="145" cy="144" rx="17" ry="10" transform="rotate(-22 145 144)"/></g>
${spark(34, 104, 4, '#fff', 'fx-twinkle', 0)}${spark(166, 104, 4, '#fff', 'fx-twinkle', 0.7)}`,
    }),
    butterfly: () => ({ back: butterflyWing + mirror(butterflyWing) }),
    cape: () => ({
      back: `<path d="M62 132 Q42 186 72 192 L128 192 Q158 186 138 132 Z" fill="#e53e6b" stroke="#a3173f" stroke-width="3" stroke-linejoin="round"/>
<path d="M70 150 Q60 178 76 188" stroke="#ff8fb0" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>`,
      front: `<circle cx="77" cy="143" r="5" fill="#ffd34d" stroke="#c98a12" stroke-width="2"/><circle cx="123" cy="143" r="5" fill="#ffd34d" stroke="#c98a12" stroke-width="2"/>`,
    }),
    angel: () => ({ back: angelWing + mirror(angelWing) }),
    jetpack: () => {
      const tank = `<rect x="47" y="124" width="21" height="46" rx="10" fill="#d5dcea" stroke="#7c8aa5" stroke-width="2.5"/><rect x="52" y="128" width="5" height="34" rx="2.5" fill="#fff" opacity=".7"/>
<rect x="51" y="168" width="13" height="6" rx="2" fill="#7c8aa5"/>
<path class="fx-flame" d="M57.5 174 Q50 188 57.5 198 Q65 188 57.5 174 Z" fill="#ffb02e"/><path class="fx-flame" d="M57.5 176 Q54 186 57.5 192 Q61 186 57.5 176 Z" fill="#fff3b0"/>`;
      return { back: tank + mirror(tank), front: `<path d="M82 138 Q78 156 80 174 M118 138 Q122 156 120 174" stroke="#7c8aa5" stroke-width="5" fill="none" stroke-linecap="round"/>` };
    },
  };

  // ---------------------------------------------------------------------------------------------
  // Held in the right paw (the paw is drawn over the handle afterwards)
  // ---------------------------------------------------------------------------------------------
  const hand = {
    balloon: () => `<path d="M144 164 Q156 132 166 96" stroke="#7b6aa6" stroke-width="1.6" fill="none"/>
<ellipse cx="168" cy="72" rx="17" ry="21" fill="#ff5f7e" stroke="#c81e4d" stroke-width="2.5"/><path d="M163 92 L167 98 L171 92 Z" fill="#c81e4d"/>
<ellipse cx="161" cy="64" rx="5" ry="8" fill="#fff" opacity=".55" transform="rotate(20 161 64)"/>`,
    lollipop: () => `<path d="M143 168 L156 134" stroke="#c9c2dc" stroke-width="5.5" stroke-linecap="round"/><path d="M143 168 L156 134" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<circle cx="159" cy="124" r="14" fill="#ff7eb6" stroke="#d94a8c" stroke-width="2.5"/>
<path d="M150 124 A9 9 0 0 1 159 115 A7 7 0 0 1 166 122 A5 5 0 0 1 161 127 A3 3 0 0 1 158 124" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    flowers: () => `<path d="M144 166 L148 132 M144 166 L159 139 M144 166 L135 141" stroke="#22a35a" stroke-width="2.5" stroke-linecap="round"/>
<path d="M149 153 Q160 146 161 157 Q154 160 149 153 Z" fill="#2fbf6b" stroke="#15803d" stroke-width="1.2"/>
${flower(148, 128, 6.5, '#ff6fa8', '#ffd34d', 'stroke="#c81e75" stroke-width="1"')}${flower(160, 136, 5.5, '#b99bff', '#fff3b0', 'stroke="#7c4ddb" stroke-width="1"')}${flower(134, 137, 5.5, '#ffd34d', '#ff9a3d', 'stroke="#c98a12" stroke-width="1"')}`,
    icecream: () => `<path d="M136 150 L154 150 L145 176 Z" fill="#f2b66d" stroke="#b9772c" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M140 156 L150 166 M150 156 L141 168" stroke="#b9772c" stroke-width="1.5"/>
<circle cx="145" cy="143" r="11" fill="#ff9ccf" stroke="#d45d97" stroke-width="2.5"/><circle cx="145" cy="131" r="8.5" fill="#fff3d6" stroke="#d9b98a" stroke-width="2.5"/>
<circle cx="145" cy="121" r="3.6" fill="#ef4444"/><circle cx="141" cy="140" r="2.2" fill="#fff" opacity=".7"/>`,
    book: () => `<g transform="rotate(-14 148 160)"><rect x="132" y="146" width="32" height="26" rx="3" fill="#4c9bff" stroke="#1e5fbf" stroke-width="2.5"/>
<rect x="136" y="149" width="3" height="20" fill="#1e5fbf" opacity=".5"/><path d="M144 154 L158 154 M144 160 L156 160" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>${star(151, 166, 3.5, '#ffd34d')}</g>`,
    flag: () => `<path d="M146 176 L151 92" stroke="#6b4b3a" stroke-width="4" stroke-linecap="round"/>
<path d="M151 94 Q168 88 186 98 Q168 108 150 114 Z" fill="#7c5cff" stroke="#5a3bc0" stroke-width="2.5" stroke-linejoin="round"/>${star(165, 102, 5, '#ffd34d')}<circle cx="151" cy="91" r="3.5" fill="#ffd34d"/>`,
    wand: () => `<path d="M143 168 L164 124" stroke="#5a3b2a" stroke-width="5" stroke-linecap="round"/><path d="M143 168 L164 124" stroke="#9a6a4c" stroke-width="2" stroke-linecap="round"/>
${star(166, 118, 11, '#ffd34d', 'stroke="#c98a12" stroke-width="2" stroke-linejoin="round"')}${spark(183, 103, 4.5, '#ffe9a0', 'fx-twinkle', 0)}${spark(150, 103, 3.5, '#ffe9a0', 'fx-twinkle', 0.6)}`,
    trophy: () => `<path d="M133 134 Q122 134 124 144 Q126 152 136 150 M157 134 Q168 134 166 144 Q164 152 154 150" stroke="#d4a017" stroke-width="3" fill="none"/>
<path d="M132 130 L158 130 Q158 154 145 156 Q132 154 132 130 Z" fill="#ffd34d" stroke="#c98a12" stroke-width="2.5" stroke-linejoin="round"/>
<rect x="142" y="155" width="6" height="8" fill="#d4a017"/><rect x="136" y="162" width="18" height="6" rx="2" fill="#a07010"/>${star(145, 141, 5, '#fff3b0')}`,
  };

  // ---------------------------------------------------------------------------------------------
  // Magic (around the buddy, gently animated by CSS; drawn still in photos)
  // ---------------------------------------------------------------------------------------------
  const note = (x, y, c, d) => `<g class="fx-float" style="animation-delay:${d}s"><ellipse cx="${x}" cy="${y}" rx="5" ry="3.8" transform="rotate(-20 ${x} ${y})" fill="${c}"/><path d="M${x + 4.5} ${y - 1} L${x + 4.5} ${y - 17} Q${x + 12} ${y - 13} ${x + 12} ${y - 7}" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
  const bubble = (x, y, r, d) => `<g class="fx-float" style="animation-delay:${d}s"><circle cx="${x}" cy="${y}" r="${r}" fill="#d9f2ff" fill-opacity=".5" stroke="#9fd2ff" stroke-width="1.5"/><circle cx="${f1(x - r * 0.35)}" cy="${f1(y - r * 0.35)}" r="${f1(r * 0.28)}" fill="#fff"/></g>`;
  const flake = (x, y, d) => `<g class="fx-fall" style="animation-delay:${d}s"><path d="M${x - 5} ${y} L${x + 5} ${y} M${x} ${y - 5} L${x} ${y + 5} M${x - 3.5} ${y - 3.5} L${x + 3.5} ${y + 3.5} M${x - 3.5} ${y + 3.5} L${x + 3.5} ${y - 3.5}" stroke="#8fbfff" stroke-width="3.6" stroke-linecap="round"/><path d="M${x - 5} ${y} L${x + 5} ${y} M${x} ${y - 5} L${x} ${y + 5} M${x - 3.5} ${y - 3.5} L${x + 3.5} ${y + 3.5} M${x - 3.5} ${y + 3.5} L${x + 3.5} ${y - 3.5}" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></g>`;
  const fx = {
    bubbles: () => ({ front: bubble(32, 132, 7, 0) + bubble(170, 112, 9, 1.1) + bubble(158, 40, 5.5, 2) + bubble(40, 62, 4.5, 0.6) }),
    notes: () => ({ front: note(28, 84, '#7c5cff', 0) + note(170, 64, '#ff5fa8', 1.2) + note(176, 142, '#22a35a', 2.2) }),
    lovehearts: () => ({ front: `<g class="fx-float">${heart(34, 120, 0.95, '#ff5f9e')}</g><g class="fx-float" style="animation-delay:1.1s">${heart(168, 94, 0.8, '#ff7eb6')}</g><g class="fx-float" style="animation-delay:2.1s">${heart(150, 34, 0.7, '#ff5f9e')}</g>` }),
    snow: () => ({ front: flake(30, 30, 0) + flake(72, 12, 1.3) + flake(130, 18, 0.6) + flake(176, 44, 2) + flake(18, 100, 2.6) + flake(184, 150, 1) }),
    sparkles: () => ({ front: spark(32, 62, 8, '#ffd34d', 'fx-twinkle', 0) + spark(170, 36, 7, '#ffd34d', 'fx-twinkle', 0.4) + spark(180, 124, 9, '#ffe066', 'fx-twinkle', 0.8) + spark(24, 146, 6, '#ffd34d', 'fx-twinkle', 1.2) + spark(150, 12, 5, '#fff3b0', 'fx-twinkle', 0.2) }),
    rainbow: () => ({
      back: `<g fill="none" stroke-width="7" opacity=".7">${['#ff6b6b', '#ffb347', '#ffe66d', '#7ee29a', '#7cc2ff', '#b99bff'].map((c, i) => `<path d="M${16 + i * 7} 162 A${84 - i * 7} ${84 - i * 7} 0 0 1 ${184 - i * 7} 162" stroke="${c}"/>`).join('')}</g>`,
    }),
  };

  LK.PetItems = { hat, glasses, neck, back, hand, fx, star, heart, spark, flower };
})(typeof window !== 'undefined' ? window : globalThis);
