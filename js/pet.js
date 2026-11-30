/* LearnKit – learning buddy: 3D-cartoon SVG drawing + needs/levels logic. */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});

  const SPECIES = { cat: {}, pup: {}, bunny: {}, bear: {}, dragon: {}, unicorn: {} };
  // Body colours. The first eight are offered when a buddy is chosen; the Style Studio offers them all.
  const COLORS = {
    pink: '#ff9ccf', blue: '#7cc2ff', green: '#7ee29a', purple: '#b99bff',
    orange: '#ffb162', yellow: '#ffd95e', teal: '#5fd8cb', red: '#ff7b7b',
    peach: '#ffcfae', lime: '#c6ea6f', mint: '#a6efd6', lilac: '#e2c9ff',
    cocoa: '#b98563', snow: '#f5f2ff', midnight: '#55608f', gold: '#f2c14e',
  };
  const BASIC_COLORS = ['pink', 'blue', 'green', 'purple', 'orange', 'yellow', 'teal', 'red'];
  // Drawn with gradients instead of one colour.
  const SPECIAL = {
    rainbow: { swatch: 'linear-gradient(135deg, #ff9ab8, #ffc46b, #fff27a, #8ef0a6, #8ecbff, #c4a1ff)', base: '#c9a8ff', ink: '#5b3f8f', light: '#fff4fb', dark: '#9b7bd6', face: '#2d2240' },
    galaxy: { swatch: 'radial-gradient(circle at 35% 30%, #7a63e0, #2a1f66)', base: '#4a3aa0', ink: '#1a1240', light: '#b9a8ff', dark: '#2a1f66', face: '#fbf6ff' },
  };
  /** Colours that unlock at a buddy level. */
  const COLOR_LOCK = { gold: 6, rainbow: 10, galaxy: 15 };
  const isColor = (id) => !!(COLORS[id] || SPECIAL[id]);
  const colorSwatch = (id) => (SPECIAL[id] ? SPECIAL[id].swatch : COLORS[id] || COLORS.pink);

  // Looks a child can change for free in the Style Studio.
  const LOOKS = {
    pattern: ['none', 'spots', 'stripes', 'patches', 'hearts', 'stars'],
    patternColor: ['auto', 'white', 'pink', 'gold', 'brown', 'purple'],
    eyes: ['round', 'sparkle', 'lashes', 'button', 'cat'],
    eyeColor: ['brown', 'blue', 'green', 'purple', 'pink', 'gold'],
    cheeks: ['blush', 'hearts', 'freckles', 'none'],
  };
  const DEFAULT_LOOK = { pattern: 'none', patternColor: 'auto', eyes: 'round', eyeColor: 'brown', cheeks: 'blush' };
  const PATTERN_COLORS = { white: '#ffffff', pink: '#ff8fc0', gold: '#ffc93c', brown: '#8a5a3c', purple: '#7b5cd6' };
  const EYE_COLORS = { brown: '#8a5a3c', blue: '#3d8bff', green: '#2fb36b', purple: '#8a5cf0', pink: '#ef5da8', gold: '#e0a210' };
  function lookOf(pet) {
    const l = Object.assign({}, DEFAULT_LOOK, pet.look);
    Object.keys(LOOKS).forEach((k) => { if (!LOOKS[k].includes(l[k])) l[k] = DEFAULT_LOOK[k]; });
    return l;
  }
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
  function lum(hex) {
    const v = parseInt(hex.slice(1), 16);
    return (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
  }
  /** Everything a colour needs: fill, outline, belly, feet and the colour of lines drawn on the face. */
  function palette(color) {
    const sp = SPECIAL[color];
    if (sp) return { id: color, special: true, base: sp.base, ink: sp.ink, light: sp.light, dark: sp.dark, face: sp.face };
    const base = COLORS[color] || COLORS.pink;
    return { id: COLORS[color] ? color : 'pink', base, ink: ink(base), light: light(base), dark: dark(base), face: lum(base) < 0.5 ? '#fbf6ff' : '#2d2240' };
  }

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
      species: SPECIES[species] ? species : 'cat', color: isColor(color) ? color : 'pink', name: name || 'Buddy',
      xp: 0, hatched: false, hatchProgress: 0, hunger: 80, fun: 80, energy: 90, lastTick: Date.now(), sleepingUntil: 0,
      wear: Object.assign({}, EMPTY_WEAR), look: Object.assign({}, DEFAULT_LOOK), room: 'meadow', bornAt: Date.now(),
    };
  }

  // ---------- SVG drawing ----------
  // A chibi "clay toy": big head on a small body, little arms and feet. Each part is filled flat, then a
  // shading layer (light top-left, darker bottom-right) is laid over it, so patterns and special colours
  // get the same 3D look. 200 x 200 picture: head centre (100, 90), eyes (76, 96) and (124, 96).
  const HEAD = 'cx="100" cy="90" rx="58" ry="50"';
  const BODY = 'cx="100" cy="154" rx="40" ry="33"';
  const VIEWS = { full: '0 0 200 200', head: '14 -2 172 172', face: '38 44 124 124' };
  const EMPTY_WEAR = { hat: null, glasses: null, neck: null, back: null, hand: null, fx: null };
  const mirror = (s) => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
  function heartPath(x, y, s, fill, extra) {
    const f = (v) => Math.round(v * 10) / 10;
    return `<path d="M${x} ${f(y + 6 * s)} C${f(x - 12 * s)} ${f(y - 2 * s)} ${f(x - 7 * s)} ${f(y - 11 * s)} ${x} ${f(y - 5 * s)} C${f(x + 7 * s)} ${f(y - 11 * s)} ${f(x + 12 * s)} ${f(y - 2 * s)} ${x} ${f(y + 6 * s)} Z" fill="${fill}" ${extra || ''}/>`;
  }
  function starPath(x, y, r, fill) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      d += (i ? 'L' : 'M') + Math.round((x + rr * Math.cos(a)) * 10) / 10 + ' ' + Math.round((y + rr * Math.sin(a)) * 10) / 10 + ' ';
    }
    return `<path d="${d}Z" fill="${fill}"/>`;
  }

  let uidN = 0;
  function svg(pet, opts) {
    opts = opts || {};
    const species = SPECIES[pet.species] ? pet.species : 'cat';
    const st = stageFor(pet);
    const m = opts.mood || mood(pet);
    const cls = 'pet-svg' + (opts.cls ? ' ' + opts.cls : '');
    const n = ++uidN;
    const pal = palette(pet.color);
    if (st.id === 'egg') return eggSvg(pal.base, pet.hatchProgress || 0, cls, n);

    const look = lookOf(pet);
    const wear = Object.assign({}, EMPTY_WEAR, pet.wear);
    const items = LK.PetItems || {};
    const item = (slot) => {
      const draw = wear[slot] && items[slot] && items[slot][wear[slot]];
      if (!draw) return {};
      const r = draw(n);
      return typeof r === 'string' ? { front: r } : r;
    };
    const hat = item('hat'), glasses = item('glasses'), neck = item('neck'), back = item('back'), hand = item('hand'), fx = item('fx');
    const fill = pal.special ? `url(#bf${n})` : pal.base;
    const shade = `url(#sh${n})`;
    const ol = `stroke="${pal.ink}" stroke-width="3" stroke-linejoin="round"`;
    const sp = speciesParts(species, pal, fill, shade, ol, n);
    const pat = patternParts(look, pal);
    const scale = { baby: 0.8, kid: 0.9, grown: 1, legend: 1 }[st.id];
    const feetFill = pal.special ? fill : pal.dark;
    const arm = (x, a) => `<ellipse cx="${x}" cy="151" rx="9.5" ry="15" transform="rotate(${a} ${x} 151)" fill="${fill}" ${ol}/><ellipse cx="${x}" cy="151" rx="9.5" ry="15" transform="rotate(${a} ${x} 151)" fill="${shade}"/>`;

    const torso = `${back.back || ''}${sp.back}
<g clip-path="url(#cb${n})"><ellipse ${BODY} fill="${fill}"/>${pat.body}${sp.belly}<ellipse ${BODY} fill="${shade}"/></g><ellipse ${BODY} fill="none" ${ol}/>
<ellipse cx="80" cy="184" rx="14" ry="8.5" fill="${feetFill}" ${ol}/><ellipse cx="120" cy="184" rx="14" ry="8.5" fill="${feetFill}" ${ol}/>
<ellipse cx="76" cy="181" rx="5" ry="2.4" fill="#fff" opacity=".35"/><ellipse cx="116" cy="181" rx="5" ry="2.4" fill="#fff" opacity=".35"/>
${arm(63, 28)}${arm(137, -28)}${neck.front || ''}${back.front || ''}`;
    const head = `<g class="pet-head">${sp.headBack}
<g clip-path="url(#ch${n})"><ellipse ${HEAD} fill="${fill}"/>${pat.head}<ellipse ${HEAD} fill="${shade}"/></g><ellipse ${HEAD} fill="none" ${ol}/>
<ellipse cx="74" cy="60" rx="17" ry="9" fill="url(#gl${n})" transform="rotate(-28 74 60)"/><circle cx="93" cy="49" r="3.5" fill="#fff" opacity=".7"/>
${sp.headFront}${faceParts(species, look, pal, m, n)}${glasses.front || ''}${hat.front || ''}</g>`;
    // held things are drawn a little bigger, scaled around the paw that holds them
    const held = hand.front ? `<g transform="translate(144 164) scale(1.15) translate(-144 -164)">${hand.front}</g><circle cx="144" cy="164" r="7.5" fill="${fill}" ${ol}/><circle cx="144" cy="164" r="7.5" fill="${shade}"/>` : '';

    const sleepZ = m === 'sleep' || m === 'sleepy'
      ? `<g class="zzz" fill="#6b5b95" font-family="sans-serif" font-weight="700"><text x="150" y="50" font-size="18">z</text><text x="164" y="34" font-size="14">z</text><text x="174" y="20" font-size="11">z</text></g>` : '';
    const aura = st.id === 'legend'
      ? `<circle cx="100" cy="118" r="94" fill="url(#pa${n})"/><g class="sparkles" fill="#ffd34d"><path d="M22 36 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/><path d="M178 64 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/><path d="M170 178 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z"/></g>` : '';
    const ic = EYE_COLORS[look.eyeColor];

    const defs = `<defs>
<clipPath id="ch${n}"><ellipse ${HEAD}/></clipPath><clipPath id="cb${n}"><ellipse ${BODY}/></clipPath>
<radialGradient id="sh${n}" cx="32%" cy="26%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".68" stop-color="#2d2240" stop-opacity="0"/><stop offset="1" stop-color="#2d2240" stop-opacity=".3"/></radialGradient>
<radialGradient id="gl${n}"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="ck${n}"><stop offset="0" stop-color="#ff6fa8" stop-opacity=".72"/><stop offset="1" stop-color="#ff6fa8" stop-opacity="0"/></radialGradient>
<radialGradient id="ei${n}" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="${mix(ic, '#ffffff', 0.4)}"/><stop offset=".55" stop-color="${ic}"/><stop offset="1" stop-color="${mix(ic, '#1c1430', 0.55)}"/></radialGradient>
<linearGradient id="hn${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset="1" stop-color="#ffc93c"/></linearGradient>
<radialGradient id="ps${n}"><stop offset="0" stop-color="#2d2240" stop-opacity=".32"/><stop offset="1" stop-color="#2d2240" stop-opacity="0"/></radialGradient>
<radialGradient id="pa${n}"><stop offset="55%" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="100%" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>
${pal.id === 'rainbow' ? `<linearGradient id="bf${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ab8"/><stop offset=".2" stop-color="#ffc46b"/><stop offset=".4" stop-color="#fff27a"/><stop offset=".6" stop-color="#8ef0a6"/><stop offset=".8" stop-color="#8ecbff"/><stop offset="1" stop-color="#c4a1ff"/></linearGradient>` : ''}
${pal.id === 'galaxy' ? `<radialGradient id="bf${n}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#7a63e0"/><stop offset=".6" stop-color="#4a3aa0"/><stop offset="1" stop-color="#2a1f66"/></radialGradient>` : ''}
${[hat, glasses, neck, back, hand, fx].map((x) => x.defs || '').join('')}</defs>`;

    // a close-up (face / head) must be cut to its frame; the full picture may spill (wings, effects)
    const crop = opts.view && opts.view !== 'full' ? ' style="overflow:hidden"' : '';
    return `<svg class="${cls}"${crop} viewBox="${VIEWS[opts.view] || VIEWS.full}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(pet.name ? pet.name + ', ' + speciesName(species) : speciesName(species))}">
${defs}${aura}${fx.back || ''}<ellipse cx="100" cy="191" rx="54" ry="7.5" fill="url(#ps${n})"/>
<g transform="translate(100 190) scale(${scale}) translate(-100 -190)"><g class="pet-body">
${torso}${head}${held}
</g></g>${fx.front || ''}${sleepZ}</svg>`;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** Ears, tails, wings, horns, muzzles: what makes each kind of buddy itself. */
  function speciesParts(species, pal, fill, shade, ol, n) {
    const P = { back: '', headBack: '', headFront: '', belly: `<ellipse cx="100" cy="161" rx="22" ry="18.5" fill="${pal.light}"/>` };
    const shaded = (shape) => shape.replace('/>', ` fill="${fill}" ${ol}/>`) + shape.replace('/>', ` fill="${shade}"/>`);
    const tail = (d, w, color, cls) => `<g class="${cls || 'tail'}"><path d="${d}" stroke="${pal.ink}" stroke-width="${w + 6}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${color || fill}" stroke-width="${w}" fill="none" stroke-linecap="round"/></g>`;
    const inner = '#ffb3d1';
    switch (species) {
      case 'cat':
        P.headBack = [`${shaded('<path d="M48 74 Q42 38 52 20 Q72 30 90 48 Z"/>')}<path d="M55 64 Q51 44 57 33 Q70 41 81 51 Z" fill="${inner}"/>`].map((e) => e + mirror(e)).join('');
        P.back = tail('M132 172 Q170 176 174 146 Q176 126 164 120', 11);
        break;
      case 'pup': {
        const ear = `<path d="M57 50 Q30 50 28 90 Q27 118 44 120 Q58 120 60 98 Q63 70 57 50 Z" fill="${pal.dark}" ${ol}/><path d="M50 60 Q36 66 36 92" stroke="#fff" stroke-width="3" opacity=".25" fill="none" stroke-linecap="round"/>`;
        P.headFront = ear + mirror(ear) + `<ellipse cx="100" cy="117" rx="25" ry="17" fill="${pal.light}"/>`;
        P.back = tail('M134 164 Q160 158 160 134', 12, null, 'tail wag');
        break;
      }
      case 'bunny': {
        const ear = `${shaded('<ellipse cx="80" cy="30" rx="13" ry="32" transform="rotate(-10 80 62)"/>')}<ellipse cx="80" cy="33" rx="6.5" ry="23" fill="${inner}" transform="rotate(-10 80 62)"/>`;
        P.headBack = ear + mirror(ear);
        P.back = `<circle cx="138" cy="170" r="12" fill="#fff" ${ol}/><circle cx="135" cy="166" r="4" fill="#fff"/>`;
        break;
      }
      case 'bear': {
        const ear = `${shaded('<circle cx="54" cy="52" r="18"/>')}<circle cx="54" cy="52" r="10" fill="${pal.light}"/>`;
        P.headBack = ear + mirror(ear);
        P.headFront = `<ellipse cx="100" cy="118" rx="23" ry="16" fill="${pal.light}"/>`;
        P.back = `<circle cx="137" cy="175" r="9" fill="${fill}" ${ol}/>`;
        break;
      }
      case 'dragon': {
        const wing = `<path d="M66 134 Q34 122 26 94 Q42 104 50 100 Q50 112 60 114 Q58 124 70 128 Z" fill="${pal.special ? fill : mix(pal.base, '#ffffff', 0.3)}" ${ol}/><path d="M40 106 L60 126 M50 102 L64 122" stroke="${pal.ink}" stroke-width="2" opacity=".45" stroke-linecap="round"/>`;
        P.back = `<g class="wing-l">${wing}</g><g class="wing-r">${mirror(wing)}</g>` + tail('M132 174 Q172 180 178 152', 13)
          + `<path d="M172 156 L190 136 L188 162 Z" fill="${pal.dark}" ${ol}/>`;
        const horn = `<path d="M72 50 Q58 34 58 12 Q72 24 86 44 Z" fill="url(#hn${n})" stroke="#c9922a" stroke-width="2.5" stroke-linejoin="round"/><path d="M63 30 L71 34 M61 22 L67 25" stroke="#c9922a" stroke-width="1.6" stroke-linecap="round"/>`;
        P.headBack = horn + mirror(horn) + `<path d="M89 47 Q100 22 111 47 Z" fill="${pal.dark}" ${ol}/>`;
        P.belly = `<ellipse cx="100" cy="161" rx="22" ry="18.5" fill="#ffe6a8"/><path d="M82 153 Q100 159 118 153 M79 163 Q100 170 121 163 M84 173 Q100 179 116 173" stroke="#e0b04a" stroke-width="2" fill="none"/>`;
        break;
      }
      case 'unicorn': {
        P.headBack = [`${shaded('<path d="M58 64 Q54 44 62 32 Q74 42 82 52 Z"/>')}<path d="M63 58 Q61 46 65 39 Q72 46 77 53 Z" fill="${inner}"/>`].map((e) => e + mirror(e)).join('');
        const mane = [[84, 46, 10, '#ff9ccf'], [68, 52, 11, '#b99bff'], [55, 64, 10.5, '#7cc2ff'], [47, 80, 9.5, '#7ee29a'], [46, 96, 8, '#ffd95e']];
        P.headFront = mane.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${mix(c, '#2d2240', 0.35)}" stroke-width="2"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.3}" fill="#fff" opacity=".45"/>`).join('')
          + `<path d="M100 2 L90 46 Q100 50 110 46 Z" fill="url(#hn${n})" stroke="#c9922a" stroke-width="2.5" stroke-linejoin="round"/><path d="M93 36 L107 31 M95 25 L105 21 M97 14 L103 12" stroke="#c9922a" stroke-width="2" stroke-linecap="round"/>`;
        P.back = tail('M132 168 Q172 168 172 128', 9, '#ff9ccf') + tail('M134 174 Q178 176 182 140', 8, '#b99bff') + tail('M134 178 Q170 188 186 164', 7, '#7cc2ff');
        break;
      }
      default: break;
    }
    return P;
  }

  /** Patterns on the fur (kept inside the head and body outlines). */
  function patternParts(look, pal) {
    let head = '', body = '';
    if (pal.id === 'galaxy') {
      const dot = ([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`;
      head += [[62, 58, 1.6], [80, 46, 1.2], [120, 52, 1.8], [140, 70, 1.3], [52, 96, 1.2], [148, 104, 1.6], [70, 128, 1.1], [132, 126, 1.4], [100, 44, 1.1]].map(dot).join('');
      body += [[70, 170, 1.3], [130, 168, 1.5], [84, 182, 1], [118, 182, 1.2], [64, 150, 1]].map(dot).join('');
    }
    const c = look.patternColor === 'auto'
      ? (lum(pal.base) < 0.5 ? mix(pal.base, '#ffffff', 0.4) : mix(pal.base, '#3a2350', 0.3))
      : PATTERN_COLORS[look.patternColor];
    const headSpots = [[70, 58, 8], [130, 56, 6.5], [102, 47, 4.5], [50, 100, 5], [150, 98, 6]];
    const bodySpots = [[70, 174, 5.5], [130, 172, 6.5], [124, 145, 4], [76, 146, 4]];
    switch (look.pattern) {
      case 'spots':
        head += headSpots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
        body += bodySpots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
        break;
      case 'stripes':
        head += `<g stroke="${c}" stroke-width="5.5" stroke-linecap="round" fill="none"><path d="M100 41 L100 61"/><path d="M87 44 Q87 53 89 61"/><path d="M113 44 Q113 53 111 61"/><path d="M43 90 L57 91"/><path d="M44 102 L58 101"/><path d="M47 114 L59 111"/><path d="M157 90 L143 91"/><path d="M156 102 L142 101"/><path d="M153 114 L141 111"/></g>`;
        body += `<g stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M60 166 L73 165"/><path d="M64 178 L76 175"/><path d="M140 166 L127 165"/><path d="M136 178 L124 175"/></g>`;
        break;
      case 'patches':
        head += `<ellipse cx="74" cy="94" rx="24" ry="21" fill="${c}"/><ellipse cx="134" cy="58" rx="15" ry="11" fill="${c}"/>`;
        body += `<ellipse cx="128" cy="174" rx="13" ry="9" fill="${c}"/>`;
        break;
      case 'hearts':
        head += headSpots.map(([x, y, r]) => heartPath(x, y + 1, r / 9, c)).join('');
        body += bodySpots.map(([x, y, r]) => heartPath(x, y + 1, r / 8, c)).join('');
        break;
      case 'stars':
        head += headSpots.map(([x, y, r]) => starPath(x, y, r * 1.25, c)).join('');
        body += bodySpots.map(([x, y, r]) => starPath(x, y, r * 1.2, c)).join('');
        break;
      default: break;
    }
    return { head, body };
  }

  function faceParts(species, look, pal, m, n) {
    const F = pal.face, O = pal.ink;
    // the muzzles of the pup and the bear are light, so their nose and mouth stay dark
    const dark = species === 'pup' || species === 'bear' ? '#2d2240' : F;
    let out = cheeks(look.cheeks, n);
    if (species === 'cat') {
      out += `<path d="M95.5 108.5 Q100 106.5 104.5 108.5 L100 114 Z" fill="#ff7fb1" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>
<g stroke="${F}" stroke-width="2" stroke-linecap="round" opacity=".75"><path d="M60 110 L34 104"/><path d="M60 116 L33 117"/><path d="M140 110 L166 104"/><path d="M140 116 L167 117"/></g>`;
    } else if (species === 'pup') {
      out += `<ellipse cx="100" cy="108" rx="9" ry="6.5" fill="#2d2240"/><ellipse cx="97" cy="106" rx="3" ry="1.8" fill="#fff" opacity=".8"/><path d="M100 114 L100 119" stroke="#2d2240" stroke-width="2.5" stroke-linecap="round"/>`;
    } else if (species === 'bear') {
      out += `<path d="M93 107 Q100 104 107 107 Q106 114 100 115 Q94 114 93 107 Z" fill="#2d2240"/><ellipse cx="98" cy="107.5" rx="2.5" ry="1.4" fill="#fff" opacity=".8"/><path d="M100 115 L100 119" stroke="#2d2240" stroke-width="2.5" stroke-linecap="round"/>`;
    } else if (species === 'bunny') {
      out += `<ellipse cx="100" cy="110" rx="4.5" ry="3.4" fill="#ff7fb1" stroke="${O}" stroke-width="1.2"/>`;
    } else {
      out += `<ellipse cx="93" cy="111" rx="2" ry="2.6" fill="${F}" opacity=".7"/><ellipse cx="107" cy="111" rx="2" ry="2.6" fill="${F}" opacity=".7"/>`;
    }
    out += mouth(species, m, dark, O);
    out += eyes(look, m, n, pal);
    if (m === 'sad') out += `<path d="M64 81 Q74 75 87 75 M136 81 Q126 75 113 75" stroke="${F}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M134 106 q5 9 0 14 q-5 -5 0 -14z" fill="#7cc2ff" stroke="#4a90d9" stroke-width="1"/>`;
    return out;
  }

  function cheeks(kind, n) {
    if (kind === 'none') return '';
    if (kind === 'hearts') return heartPath(61, 115, 0.62, '#ff7fb1', 'opacity=".9"') + heartPath(139, 115, 0.62, '#ff7fb1', 'opacity=".9"');
    if (kind === 'freckles') return [[55, 112], [61, 117], [66, 111], [134, 111], [139, 117], [145, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="#b26b4a" opacity=".8"/>`).join('');
    return `<ellipse cx="61" cy="114" rx="10" ry="6.5" fill="url(#ck${n})"/><ellipse cx="139" cy="114" rx="10" ry="6.5" fill="url(#ck${n})"/>`;
  }

  function mouth(species, m, ink2, O) {
    const s = `stroke="${ink2}" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
    const catW = `<path d="M89 118 Q94.5 125 100 119 Q105.5 125 111 118" ${s}/>`;
    const teeth = species === 'bunny' ? `<path d="M96 124.5 h8 v5.5 q0 1.5 -1.5 1.5 h-5 q-1.5 0 -1.5 -1.5 Z" fill="#fff" stroke="${O}" stroke-width="1.2"/><path d="M100 124.5 v7" stroke="${O}" stroke-width="1"/>` : '';
    const fang = species === 'dragon' ? `<path d="M105 123.5 L110 122.5 L107.5 128.5 Z" fill="#fff" stroke="${O}" stroke-width="1"/>` : '';
    switch (m) {
      case 'ecstatic': return `<path d="M87 117 Q100 139 113 117 Z" fill="#4a2040" stroke="${ink2}" stroke-width="2.5" stroke-linejoin="round"/><path d="M92.5 128 Q100 134 107.5 128 Q100 124 92.5 128 Z" fill="#ff7fb1"/>`;
      case 'ok': return (species === 'cat' ? catW : `<path d="M92 122 Q100 126 108 122" ${s}/>`) + teeth;
      case 'sad': return `<path d="M90 127 Q100 118 110 127" ${s}/>`;
      case 'sleepy': return `<ellipse cx="100" cy="124" rx="4" ry="5" fill="${ink2}"/>`;
      case 'sleep': return `<path d="M95 123 Q100 126 105 123" ${s}/>`;
      default: return (species === 'cat' ? catW : `<path d="M88 119 Q100 132 112 119" ${s}/>`) + teeth + fang;
    }
  }

  function eyes(look, m, n, pal) {
    const F = pal.face, O = pal.ink;
    if (m === 'sleep') return `<g stroke="${F}" stroke-width="4" fill="none" stroke-linecap="round"><path d="M64 96 Q76 104 88 96"/><path d="M112 96 Q124 104 136 96"/></g>`;
    if (m === 'ecstatic') return `<g stroke="${F}" stroke-width="5" fill="none" stroke-linecap="round"><path d="M64 100 Q76 86 88 100"/><path d="M112 100 Q124 86 136 100"/></g>`;
    const dy = m === 'sad' ? 2 : 0;
    const iris = `url(#ei${n})`;
    const sclera = (x) => `<ellipse cx="${x}" cy="96" rx="14" ry="15.5" fill="#fff" stroke="${O}" stroke-width="2.2"/>`;
    const glint = (x, y, r) => `<path d="M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z" fill="#fff"/>`;
    let one;
    switch (look.eyes) {
      case 'button': one = (x) => `<ellipse cx="${x}" cy="97" rx="8" ry="10" fill="#1c1430"/><circle cx="${x - 3}" cy="93" r="3" fill="#fff"/><circle cx="${x + 3}" cy="102" r="1.3" fill="#fff" opacity=".8"/>`; break;
      case 'sparkle': one = (x) => `${sclera(x)}<circle cx="${x}" cy="${98 + dy}" r="11.5" fill="${iris}"/><circle cx="${x}" cy="${99 + dy}" r="5.5" fill="#1c1430" opacity=".85"/>${glint(x - 4, 93 + dy, 5.5)}<circle cx="${x + 5}" cy="${103 + dy}" r="2.2" fill="#fff"/><circle cx="${x + 6}" cy="${92 + dy}" r="1.2" fill="#fff"/>`; break;
      case 'cat': one = (x) => `${sclera(x)}<circle cx="${x}" cy="${98 + dy}" r="10.5" fill="${iris}"/><ellipse cx="${x}" cy="${98 + dy}" rx="2.6" ry="8" fill="#1c1430"/><circle cx="${x - 4}" cy="${93 + dy}" r="3" fill="#fff"/>`; break;
      default: one = (x) => `${sclera(x)}<circle cx="${x + 1}" cy="${98 + dy}" r="9.5" fill="${iris}"/><circle cx="${x + 1}" cy="${98 + dy}" r="5" fill="#1c1430"/><circle cx="${x - 3}" cy="${93 + dy}" r="3.6" fill="#fff"/><circle cx="${x + 4}" cy="${102 + dy}" r="1.7" fill="#fff" opacity=".9"/>`;
    }
    const lashes = look.eyes === 'lashes'
      ? `<g stroke="${O}" stroke-width="2.6" stroke-linecap="round"><path d="M63 88 L56 83 M65 83 L60 76 M70 80 L67 73"/><path d="M137 88 L144 83 M135 83 L140 76 M130 80 L133 73"/></g>` : '';
    const lids = m === 'sleepy'
      ? `<path d="M62 96 A14 15.5 0 0 1 90 96 Z M110 96 A14 15.5 0 0 1 138 96 Z" fill="${pal.base}" stroke="${O}" stroke-width="2.2"/>` : '';
    return `<g class="eyes">${one(76)}${one(124)}${lashes}${lids}</g>`;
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

  LK.Pet = { SPECIES, COLORS, BASIC_COLORS, SPECIAL, COLOR_LOCK, LOOKS, DEFAULT_LOOK, EYE_COLORS, PATTERN_COLORS, EMPTY_WEAR, STAGES, xpForLevel, levelFromXp, stageFor, nextStage, tick, mood, newPet, svg, say,
    light, dark, mix, lum, isColor, colorSwatch, lookOf, speciesName, stageName,
    nameIdeas: () => LK.i18n.raw('names') };
})(typeof window !== 'undefined' ? window : globalThis);
