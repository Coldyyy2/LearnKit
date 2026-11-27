/* LearnKit – learning buddy: 3D-cartoon SVG drawing + needs/levels logic. */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});

  const SPECIES = { cat: {}, pup: {}, bunny: {}, bear: {}, dragon: {}, unicorn: {} };
  const COLORS = {
    pink: '#ff9ccf', blue: '#7cc2ff', green: '#7ee29a', purple: '#b99bff',
    orange: '#ffb162', yellow: '#ffd95e', teal: '#5fd8cb', red: '#ff7b7b',
  };
  const STAGES = [
    { id: 'egg', min: 0 }, { id: 'baby', min: 1 }, { id: 'kid', min: 5 }, { id: 'grown', min: 10 }, { id: 'legend', min: 15 },
  ];
  const tr = (k, v) => (LK.i18n ? LK.i18n.t(k, v) : k);
  const speciesName = (id) => tr('sp.' + id);
  const stageName = (id) => tr('stage.' + id);

  // ---------- color helpers ----------
  function mix(hex, other, t) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
    const ch = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
    return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  }
  const light = (c) => mix(c, '#ffffff', 0.55);
  const dark = (c) => mix(c, '#3a2350', 0.35);
  const ink = (c) => mix(c, '#2d2240', 0.6);

  // ---------- levels ----------
  const xpForLevel = (n) => 25 * n * (n - 1);
  function levelFromXp(xp) { let n = 1; while (xpForLevel(n + 1) <= xp) n++; return n; }
  function stageFor(pet) {
    if (!pet.hatched) return STAGES[0];
    const lvl = levelFromXp(pet.xp || 0);
    let s = STAGES[1];
    for (const st of STAGES) if (st.min > 0 && lvl >= st.min) s = st;
    return s;
  }
  function nextStage(pet) { return STAGES[STAGES.indexOf(stageFor(pet)) + 1] || null; }

  // ---------- needs ----------
  const HOUR = 3600000;
  const DECAY = { hunger: 5, fun: 4, energy: 3 };
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v * 10) / 10));
  function tick(pet, now) {
    now = now || Date.now();
    const last = pet.lastTick || now;
    const hrs = Math.max(0, Math.min(72, (now - last) / HOUR));
    if (pet.hatched && hrs > 0) {
      pet.hunger = clamp(pet.hunger - DECAY.hunger * hrs);
      pet.fun = clamp(pet.fun - DECAY.fun * hrs);
      pet.energy = clamp(pet.energy + (pet.sleepingUntil && pet.sleepingUntil > last ? 30 : -DECAY.energy) * hrs);
    }
    if (pet.sleepingUntil && pet.sleepingUntil <= now) pet.sleepingUntil = 0;
    pet.lastTick = now;
    return pet;
  }
  function mood(pet) {
    if (!pet.hatched) return 'egg';
    if (pet.sleepingUntil && pet.sleepingUntil > Date.now()) return 'sleep';
    const { hunger, fun, energy } = pet;
    if (energy < 15) return 'sleepy';
    if (hunger < 20 || fun < 20) return 'sad';
    const avg = (hunger + fun + energy) / 3;
    if (avg >= 80) return 'ecstatic';
    if (avg >= 50) return 'happy';
    return 'ok';
  }
  function newPet(species, color, name) {
    return {
      species: SPECIES[species] ? species : 'cat', color: COLORS[color] ? color : 'pink', name: name || 'Buddy',
      xp: 0, hatched: false, hatchProgress: 0, hunger: 80, fun: 80, energy: 90, lastTick: Date.now(), sleepingUntil: 0,
      wear: { hat: null, glasses: null, neck: null }, room: 'meadow', bornAt: Date.now(),
    };
  }

  // ---------- SVG drawing (3D cartoon: gradient shading, outlines, gloss) ----------
  let uidN = 0;
  function svg(pet, opts) {
    opts = opts || {};
    const species = SPECIES[pet.species] ? pet.species : 'cat';
    const base = COLORS[pet.color] || COLORS.pink;
    const st = stageFor(pet);
    const m = opts.mood || mood(pet);
    const cls = 'pet-svg' + (opts.cls ? ' ' + opts.cls : '');
    const n = ++uidN;
    if (st.id === 'egg') return eggSvg(base, pet.hatchProgress || 0, cls, n);

    const scale = { baby: 0.82, kid: 0.92, grown: 1, legend: 1 }[st.id];
    const L = light(base), D = dark(base), O = ink(base);
    const G = `url(#pb${n})`, GB = `url(#pl${n})`, GF = `url(#pf${n})`, GD = `url(#pd${n})`, GH = `url(#ph${n})`;
    const ol = `stroke="${O}" stroke-width="3" stroke-linejoin="round"`;
    const tail = (d, color, w) => `<g class="tail"><path d="${d}" stroke="${O}" stroke-width="${w + 6}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/></g>`;
    const back = [], front = [];

    if (species === 'cat') {
      back.push(tail('M150 160 Q196 150 184 104', base, 12));
      back.push(`<path d="M50 96 L58 40 L96 70 Z" fill="${G}" ${ol}/><path d="M150 96 L142 40 L104 70 Z" fill="${G}" ${ol}/>`);
      back.push(`<path d="M60 84 L63 56 L83 72 Z" fill="#ffc6de"/><path d="M140 84 L137 56 L117 72 Z" fill="#ffc6de"/>`);
    } else if (species === 'pup') {
      back.push(`<g class="tail wag"><path d="M150 165 Q185 160 182 130" stroke="${O}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M150 165 Q185 160 182 130" stroke="${base}" stroke-width="12" fill="none" stroke-linecap="round"/></g>`);
    } else if (species === 'bunny') {
      back.push(`<ellipse cx="78" cy="46" rx="14" ry="40" fill="${G}" ${ol} transform="rotate(-10 78 46)"/><ellipse cx="122" cy="46" rx="14" ry="40" fill="${G}" ${ol} transform="rotate(10 122 46)"/>`);
      back.push(`<ellipse cx="78" cy="50" rx="7" ry="28" fill="#ffc6de" transform="rotate(-10 78 50)"/><ellipse cx="122" cy="50" rx="7" ry="28" fill="#ffc6de" transform="rotate(10 122 50)"/>`);
      back.push(`<circle cx="158" cy="160" r="14" fill="#fff" ${ol}/>`);
    } else if (species === 'bear') {
      back.push(`<circle cx="56" cy="80" r="21" fill="${G}" ${ol}/><circle cx="144" cy="80" r="21" fill="${G}" ${ol}/>`);
      back.push(`<circle cx="56" cy="80" r="11" fill="${L}"/><circle cx="144" cy="80" r="11" fill="${L}"/>`);
    } else if (species === 'dragon') {
      back.push(`<path d="M46 118 Q8 84 20 60 Q34 84 52 88 Z" fill="${GB}" ${ol} class="wing-l"/>`);
      back.push(`<path d="M154 118 Q192 84 180 60 Q166 84 148 88 Z" fill="${GB}" ${ol} class="wing-r"/>`);
      back.push(tail('M150 165 Q190 168 186 138', base, 12) + `<path d="M178 140 L196 128 L190 148 Z" fill="${D}" ${ol}/>`);
      back.push(`<path d="M74 74 L70 46 L88 68 Z" fill="#ffe08a" stroke="#c98a12" stroke-width="2.5" stroke-linejoin="round"/><path d="M126 74 L130 46 L112 68 Z" fill="#ffe08a" stroke="#c98a12" stroke-width="2.5" stroke-linejoin="round"/>`);
      back.push(`<path d="M92 68 L100 56 L108 68 Z" fill="${D}" ${ol}/>`);
    } else if (species === 'unicorn') {
      back.push(tail('M150 160 Q190 150 178 110', '#ff9ccf', 10) + tail('M152 166 Q196 164 188 124', '#b99bff', 8));
      back.push(`<path d="M62 84 L60 56 L84 72 Z" fill="${G}" ${ol}/><path d="M138 84 L140 56 L116 72 Z" fill="${G}" ${ol}/>`);
    }
    if (pet.wear && pet.wear.neck === 'cape') back.push(`<path d="M58 120 Q40 190 70 192 L130 192 Q160 190 142 120 Z" fill="#e53e6b" stroke="#a3173f" stroke-width="3"/>`);

    const body = species === 'bear' || species === 'pup'
      ? `<ellipse cx="100" cy="126" rx="64" ry="58" fill="${G}" ${ol}/>`
      : `<path d="M100 66 C150 66 166 104 164 136 C162 170 136 184 100 184 C64 184 38 170 36 136 C34 104 50 66 100 66 Z" fill="${G}" ${ol}/>`;
    const feet = `<ellipse cx="74" cy="182" rx="17" ry="9" fill="${GF}" ${ol}/><ellipse cx="126" cy="182" rx="17" ry="9" fill="${GF}" ${ol}/>`;
    const belly = `<ellipse cx="100" cy="152" rx="36" ry="26" fill="${GB}"/>`;
    // soft shading on the lower body + glossy highlight on the head = "clay toy" 3D feel
    const shade = `<ellipse cx="100" cy="168" rx="60" ry="18" fill="${GD}"/>`;
    const gloss = `<ellipse cx="70" cy="88" rx="20" ry="10" fill="${GH}" transform="rotate(-30 70 88)"/><circle cx="96" cy="76" r="4" fill="#fff" opacity=".75"/>`;
    const starBadge = st.id === 'grown' || st.id === 'legend'
      ? `<path d="M100 156 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#ffd34d" stroke="#c98a12" stroke-width="1.5" stroke-linejoin="round"/>` : '';

    if (species === 'pup') {
      front.push(`<ellipse cx="52" cy="104" rx="16" ry="32" fill="${GF}" ${ol} transform="rotate(18 52 104)"/><ellipse cx="148" cy="104" rx="16" ry="32" fill="${GF}" ${ol} transform="rotate(-18 148 104)"/>`);
      front.push(`<ellipse cx="100" cy="130" rx="8" ry="6" fill="#3b2a4a"/><ellipse cx="97" cy="128" rx="2.5" ry="1.6" fill="#fff" opacity=".8"/>`);
    } else if (species === 'cat') {
      front.push(`<path d="M96 127 L104 127 L100 132 Z" fill="#ff7fb1" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`);
      front.push(`<g stroke="${O}" stroke-width="2" stroke-linecap="round"><path d="M46 126 L70 130"/><path d="M46 138 L70 136"/><path d="M154 126 L130 130"/><path d="M154 138 L130 136"/></g>`);
    } else if (species === 'bear') {
      front.push(`<ellipse cx="100" cy="137" rx="22" ry="16" fill="${GB}" stroke="${O}" stroke-width="2"/><ellipse cx="100" cy="129" rx="8" ry="6" fill="#3b2a4a"/><ellipse cx="97" cy="127" rx="2.5" ry="1.6" fill="#fff" opacity=".8"/>`);
    } else if (species === 'bunny') {
      front.push(`<ellipse cx="100" cy="129" rx="5" ry="4" fill="#ff7fb1"/>`);
    } else if (species === 'dragon') {
      front.push(`<circle cx="94" cy="130" r="2.4" fill="${O}"/><circle cx="106" cy="130" r="2.4" fill="${O}"/>`);
    } else if (species === 'unicorn') {
      front.push(`<path d="M100 18 L88 72 L112 72 Z" fill="url(#pg${n})" stroke="#c98a12" stroke-width="2.5" stroke-linejoin="round"/><path d="M91 58 L109 52 M94 44 L106 40 M97 30 L103 28" stroke="#c98a12" stroke-width="2"/>`);
      front.push(`<circle cx="70" cy="76" r="12" fill="#ff9ccf" stroke="#d45d97" stroke-width="2"/><circle cx="58" cy="90" r="11" fill="#b99bff" stroke="#8064d6" stroke-width="2"/><circle cx="52" cy="106" r="10" fill="#7cc2ff" stroke="#4c8fd4" stroke-width="2"/>`);
      front.push(`<ellipse cx="100" cy="130" rx="5" ry="3.5" fill="${O}"/>`);
    }

    const cheeks = `<ellipse cx="62" cy="136" rx="11" ry="7" fill="url(#pc${n})"/><ellipse cx="138" cy="136" rx="11" ry="7" fill="url(#pc${n})"/>`;
    const extras = m === 'sleep' || m === 'sleepy'
      ? `<g class="zzz" fill="#6b5b95" font-family="sans-serif" font-weight="700"><text x="150" y="60" font-size="18">z</text><text x="164" y="44" font-size="14">z</text><text x="174" y="30" font-size="11">z</text></g>` : '';
    const tear = m === 'sad' ? `<path d="M126 122 q4 8 0 12 q-4 -4 0 -12z" fill="#7cc2ff"/>` : '';
    const aura = st.id === 'legend'
      ? `<circle cx="100" cy="120" r="94" fill="url(#pa${n})"/><g class="sparkles" fill="#ffd34d"><path d="M24 40 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/><path d="M176 70 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/><path d="M168 176 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z"/></g>` : '';

    const defs = `<defs>
<radialGradient id="pb${n}" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="${mix(base, '#ffffff', 0.5)}"/><stop offset=".5" stop-color="${base}"/><stop offset="1" stop-color="${mix(base, '#3a2350', 0.32)}"/></radialGradient>
<radialGradient id="pl${n}" cx="45%" cy="25%" r="85%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${L}"/></radialGradient>
<linearGradient id="pf${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(D, '#ffffff', 0.15)}"/><stop offset="1" stop-color="${mix(D, '#2d2240', 0.3)}"/></linearGradient>
<radialGradient id="pd${n}" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#2d2240" stop-opacity=".18"/><stop offset="1" stop-color="#2d2240" stop-opacity="0"/></radialGradient>
<radialGradient id="ph${n}"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="pc${n}"><stop offset="0" stop-color="#ff6fa8" stop-opacity=".7"/><stop offset="1" stop-color="#ff6fa8" stop-opacity="0"/></radialGradient>
<radialGradient id="pe${n}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#5b4a80"/><stop offset="1" stop-color="#140c24"/></radialGradient>
<linearGradient id="pg${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#ffc93c"/></linearGradient>
<radialGradient id="ps${n}"><stop offset="0" stop-color="#2d2240" stop-opacity=".32"/><stop offset="1" stop-color="#2d2240" stop-opacity="0"/></radialGradient>
<radialGradient id="pa${n}"><stop offset="55%" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="100%" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>
</defs>`;

    return `<svg class="${cls}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${speciesName(species)}">
${defs}${aura}<ellipse cx="100" cy="192" rx="64" ry="9" fill="url(#ps${n})"/>
<g transform="translate(100 190) scale(${scale}) translate(-100 -190)"><g class="pet-body">
${back.join('')}${feet}${body}${shade}${belly}${gloss}${starBadge}${front.join('')}${cheeks}${faceEyes(m, n, O)}${tear}${faceMouth(m)}${wearSvg(pet.wear || {})}
</g></g>${extras}</svg>`;
  }

  function faceEyes(m, n, O) {
    if (m === 'sleep') return `<g stroke="#2d2240" stroke-width="4" fill="none" stroke-linecap="round"><path d="M68 116 Q78 124 88 116"/><path d="M112 116 Q122 124 132 116"/></g>`;
    if (m === 'ecstatic') return `<g stroke="#2d2240" stroke-width="5" fill="none" stroke-linecap="round"><path d="M68 118 Q78 104 88 118"/><path d="M112 118 Q122 104 132 118"/></g>`;
    const py = m === 'sad' ? 118 : 116;
    const eye = (x) => `<circle cx="${x}" cy="114" r="13.5" fill="#fff" stroke="${O}" stroke-width="2"/>
<circle cx="${x + 1}" cy="${py}" r="8.5" fill="url(#pe${n})"/>
<circle cx="${x - 3}" cy="${py - 4}" r="3.4" fill="#fff"/><circle cx="${x + 4}" cy="${py + 3}" r="1.6" fill="#fff" opacity=".85"/>`;
    return `<g class="eyes">${eye(78)}${eye(122)}</g>${m === 'sleepy' ? `<path d="M63 108 L93 108 M107 108 L137 108" stroke="#2d2240" stroke-width="5" stroke-linecap="round"/>` : ''}${m === 'sad' ? `<path d="M66 98 L88 104 M134 98 L112 104" stroke="#2d2240" stroke-width="3" stroke-linecap="round"/>` : ''}`;
  }
  function faceMouth(m) {
    const s = 'stroke="#2d2240" stroke-width="4" fill="none" stroke-linecap="round"';
    switch (m) {
      case 'ecstatic': return `<path d="M84 138 Q100 162 116 138 Z" fill="#2d2240" stroke="#2d2240" stroke-width="2" stroke-linejoin="round"/><path d="M92 148 Q100 156 108 148 Q100 144 92 148Z" fill="#ff7fb1"/>`;
      case 'ok': return `<path d="M90 144 Q100 148 110 144" ${s}/>`;
      case 'sad': return `<path d="M88 150 Q100 140 112 150" ${s}/>`;
      case 'sleepy': return `<ellipse cx="100" cy="146" rx="5" ry="6" fill="#2d2240"/>`;
      case 'sleep': return `<path d="M94 146 Q100 150 106 146" ${s}/>`;
      default: return `<path d="M86 140 Q100 154 114 140" ${s}/>`;
    }
  }

  function wearSvg(w) {
    let out = '';
    const o = 'stroke="#2d2240" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"';
    switch (w.neck) {
      case 'bowtie': out += `<path d="M100 170 L80 160 L80 180 Z M100 170 L120 160 L120 180 Z" fill="#e53e6b" ${o}/><circle cx="100" cy="170" r="5" fill="#b8234d"/>`; break;
      case 'scarf': out += `<path d="M54 158 Q100 178 146 158 L146 170 Q100 190 54 170 Z" fill="#4c9bff" ${o}/><path d="M118 170 L124 196 L136 192 L130 168 Z" fill="#3b82f6" ${o}/><path d="M60 162 L60 172 M76 168 L76 178 M92 171 L92 181" stroke="#fff" stroke-width="3"/>`; break;
      case 'medal': out += `<path d="M86 150 L100 172 L114 150" stroke="#e53e6b" stroke-width="6" fill="none"/><circle cx="100" cy="176" r="10" fill="#ffd34d" stroke="#c98a12" stroke-width="3"/><circle cx="97" cy="173" r="3" fill="#fff" opacity=".7"/>`; break;
      case 'necklace': out += `<path d="M66 156 Q100 182 134 156" stroke="#fff" stroke-width="2" fill="none"/>${[70, 82, 94, 106, 118, 130].map((x, i) => `<circle cx="${x}" cy="${160 + Math.sin((i / 5) * Math.PI) * 9}" r="4.5" fill="${['#ff9ccf', '#7cc2ff', '#ffd95e', '#7ee29a', '#b99bff', '#ffb162'][i]}" stroke="#2d2240" stroke-opacity=".35" stroke-width="1.2"/>`).join('')}`; break;
      default: break;
    }
    switch (w.glasses) {
      case 'round': out += `<g fill="none" stroke="#3b2a4a" stroke-width="4"><circle cx="78" cy="114" r="17"/><circle cx="122" cy="114" r="17"/><path d="M95 112 Q100 108 105 112"/></g><path d="M68 104 L74 100 M112 104 L118 100" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`; break;
      case 'shades': out += `<path d="M58 104 L98 104 L94 124 Q78 132 62 122 Z M102 104 L142 104 L138 122 Q122 132 106 124 Z" fill="#1f1530"/><path d="M98 108 L102 108" stroke="#1f1530" stroke-width="4"/><path d="M66 110 L76 108 M110 110 L120 108" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`; break;
      case 'stars': out += `<g fill="#ff5fa8" ${o}><path d="M78 94 l6 13 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2z"/><path d="M122 94 l6 13 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2z"/></g><circle cx="78" cy="114" r="6" fill="#2d2240"/><circle cx="122" cy="114" r="6" fill="#2d2240"/>`; break;
      case 'hearts': out += `<g fill="#ff3d7f" ${o}><path d="M78 128 C58 114 62 96 78 106 C94 96 98 114 78 128Z"/><path d="M122 128 C102 114 106 96 122 106 C138 96 142 114 122 128Z"/></g>`; break;
      default: break;
    }
    switch (w.hat) {
      case 'party': out += `<path d="M100 12 L80 70 L120 70 Z" fill="#ff5fa8" ${o}/><path d="M90 42 L110 42 M86 56 L114 56" stroke="#ffd95e" stroke-width="5"/><circle cx="100" cy="12" r="8" fill="#7cc2ff" ${o}/><path d="M92 30 L88 60" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`; break;
      case 'crown': out += `<path d="M68 72 L66 36 L84 52 L100 28 L116 52 L134 36 L132 72 Z" fill="#ffd34d" stroke="#c98a12" stroke-width="3" stroke-linejoin="round"/><path d="M72 66 L130 66" stroke="#fff3b0" stroke-width="3" opacity=".7"/><circle cx="100" cy="58" r="5" fill="#e53e6b"/><circle cx="82" cy="62" r="4" fill="#4c9bff"/><circle cx="118" cy="62" r="4" fill="#22c55e"/>`; break;
      case 'cap': out += `<path d="M62 76 Q62 38 100 38 Q138 38 138 76 Z" fill="#3b82f6" ${o}/><path d="M118 72 Q160 66 168 80 L120 80 Z" fill="#2563eb" ${o}/><circle cx="100" cy="40" r="5" fill="#fff"/><path d="M76 56 Q82 46 92 44" stroke="#fff" stroke-width="4" opacity=".45" fill="none" stroke-linecap="round"/>`; break;
      case 'wizard': out += `<path d="M100 0 L72 70 L128 70 Z" fill="#6d4bd8" ${o}/><ellipse cx="100" cy="70" rx="44" ry="9" fill="#5a3bc0" ${o}/><path d="M96 30 l2 5 5 1 -4 3 1 5 -4 -3 -4 3 1 -5 -4 -3 5 -1z M110 52 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#ffd34d"/>`; break;
      case 'flower': out += `<g transform="translate(132 72)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-11" rx="7" ry="11" fill="#ff9ccf" ${o} transform="rotate(${a})"/>`).join('')}<circle r="7" fill="#ffd34d" ${o}/></g>`; break;
      case 'bow': out += `<g transform="translate(130 72)"><path d="M0 0 L-20 -12 L-20 12 Z M0 0 L20 -12 L20 12 Z" fill="#ff3d7f" ${o}/><circle r="5" fill="#c81e5b"/></g>`; break;
      case 'beanie': out += `<path d="M60 80 Q60 34 100 34 Q140 34 140 80 Z" fill="#22c55e" ${o}/><rect x="58" y="70" width="84" height="14" rx="7" fill="#16a34a" ${o}/><circle cx="100" cy="30" r="9" fill="#fff" ${o}/>`; break;
      case 'tophat': out += `<rect x="76" y="20" width="48" height="46" rx="4" fill="#2d2240"/><rect x="62" y="62" width="76" height="10" rx="5" fill="#2d2240"/><rect x="76" y="52" width="48" height="8" fill="#e53e6b"/><path d="M84 26 L84 48" stroke="#fff" stroke-width="3" opacity=".3" stroke-linecap="round"/>`; break;
      default: break;
    }
    return out;
  }

  function eggSvg(base, progress, cls, n) {
    const L = light(base), O = ink(base);
    const cracks = [
      '',
      `<path d="M78 92 L88 102 L82 112" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      `<path d="M78 92 L88 102 L82 112 M118 84 L110 98 L122 106" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      `<path d="M66 110 L78 100 L88 112 L100 98 L112 112 L124 100 L136 110" stroke="${O}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    ][Math.max(0, Math.min(3, progress))];
    const spot = (cx, cy, r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="${O}" stroke-opacity=".25" stroke-width="1.5"/>`;
    return `<svg class="${cls} egg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="egg">
<defs><radialGradient id="eg${n}" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fff6e4"/><stop offset="1" stop-color="${mix(base, '#e9dcc4', 0.6)}"/></radialGradient>
<radialGradient id="es${n}"><stop offset="0" stop-color="#2d2240" stop-opacity=".3"/><stop offset="1" stop-color="#2d2240" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="100" cy="190" rx="56" ry="9" fill="url(#es${n})"/>
<g class="egg-body"><path d="M100 26 C140 26 160 96 160 130 C160 168 134 188 100 188 C66 188 40 168 40 130 C40 96 60 26 100 26 Z" fill="url(#eg${n})" stroke="${O}" stroke-width="3.5"/>
${spot(80, 70, 11, L)}${spot(124, 96, 15, base)}${spot(76, 140, 13, base)}${spot(128, 152, 9, L)}${spot(104, 54, 6, base)}
${cracks}<ellipse cx="76" cy="58" rx="9" ry="16" fill="#fff" opacity=".85" transform="rotate(25 76 58)"/></g></svg>`;
  }

  // ---------- chatter (translated) ----------
  function say(pet, kidName, ctx) {
    let key = ctx;
    if (!key) {
      const m = mood(pet);
      if (m === 'egg') key = 'egg';
      else if (m === 'sleep') key = 'sleep';
      else if (m === 'sleepy') key = 'sleepy';
      else if (pet.hunger < 30) key = 'hungry';
      else if (pet.fun < 30) key = 'bored';
      else key = m === 'ok' ? 'ok' : 'happy';
    }
    return LK.i18n.pick('chat.' + key, { n: kidName || '' });
  }

  LK.Pet = { SPECIES, COLORS, STAGES, xpForLevel, levelFromXp, stageFor, nextStage, tick, mood, newPet, svg, say, light, dark, mix, speciesName, stageName,
    nameIdeas: () => LK.i18n.raw('names') };
})(typeof window !== 'undefined' ? window : globalThis);
