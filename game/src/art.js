// Tidefire Duels — procedural card art and portraits.
//
// No image files: every illustration is inline SVG composed at render time. Each scene
// layers a graded sky, a distant landmark (caldera, moonlit swell, canopy), drifting
// particles seeded by the render uid, a ground shadow, and a creature assembled from
// parametric parts with a two-tone gradient body, rim light, belly/armour detail and
// glowing eyes. A card's `art` key picks the recipe, so all 48 cards plus six hero
// portraits ship as a few kilobytes of code — and every render is deterministic.

const PALETTES = {
  ember: {
    sky: ['#2a0a02', '#7a2408', '#e85d1a'], far: '#571a05', mid: '#93300a',
    glow: '#ffd23c', ink: '#33100a', body: ['#8a3a14', '#33100a'], rim: '#ffb347', particle: '#ffcf7a',
  },
  tide: {
    sky: ['#01101f', '#06425e', '#1283a8'], far: '#04304a', mid: '#0a5d7d',
    glow: '#b8f4ff', ink: '#06283a', body: ['#14607f', '#06283a'], rim: '#7fe7ff', particle: '#c9f6ff',
  },
  thorn: {
    sky: ['#071a03', '#1f5410', '#4d9428'], far: '#153d0a', mid: '#2c6e1a',
    glow: '#eaffb0', ink: '#12300a', body: ['#3a7526', '#12300a'], rim: '#c4ff8a', particle: '#eaffb0',
  },
};

// Creature recipes: body plan + distinguishing parts.
const CREATURES = {
  imp: { body: 'human', horns: true, tail: true, small: true },
  hound: { body: 'quad', ears: true, tail: true },
  duelist: { body: 'human', blade: true, plume: true },
  golem: { body: 'brute', horns: true },
  phoenix: { body: 'winged', crest: true, tail: true },
  knight: { body: 'human', blade: true, shield: true, plume: true },
  herald: { body: 'human', horn: true, plume: true },
  dragon: { body: 'winged', horns: true, tail: true, big: true },
  titan: { body: 'brute', horns: true, big: true },
  leech: { body: 'blob', wings: true, small: true },
  bulwark: { body: 'brute', shield: true },
  revenant: { body: 'human', hood: true, blade: true },
  sprite: { body: 'human', wings: true, small: true },
  squire: { body: 'human', shield: true },
  oracle: { body: 'human', orb: true, hood: true },
  serpent: { body: 'serpent', crest: true },
  medic: { body: 'human', cross: true },
  guardian: { body: 'brute', shield: true },
  siren: { body: 'human', wings: true, crest: true },
  leviathan: { body: 'serpent', horns: true, big: true },
  sovereign: { body: 'human', crown: true, orb: true },
  kelp: { body: 'tree', small: true },
  jelly: { body: 'jelly' },
  reef: { body: 'brute', horns: true, big: true },
  sprout: { body: 'blob', leaves: true, small: true },
  fox: { body: 'quad', ears: true, tail: true },
  archer: { body: 'human', bow: true, hood: true },
  druid: { body: 'human', staff: true, hood: true },
  stag: { body: 'quad', antlers: true },
  widow: { body: 'spider' },
  champion: { body: 'human', blade: true, antlers: true },
  treant: { body: 'tree', big: true },
  queen: { body: 'human', crown: true, wings: true },
  briar: { body: 'quad', ears: true, tail: true, spikes: true },
  gravewitch: { body: 'human', hood: true, staff: true, orb: true },
  sapling: { body: 'tree' },
};

function seeded(uid) {
  let s = (uid * 2654435761) >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function backdrop(element, id) {
  const p = PALETTES[element];
  const rng = seeded(id + element.length * 131);
  let particles = '';
  for (let i = 0; i < 16; i += 1) {
    const x = (rng() * 100).toFixed(1);
    const y = (rng() * 62).toFixed(1);
    const r = (0.7 + rng() * 1.5).toFixed(1);
    particles += `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.particle}" opacity="${(0.35 + rng() * 0.55).toFixed(2)}"/>`;
  }
  const landmark = element === 'ember'
    ? `<path d="M-6 80 L26 34 L40 46 L58 22 L76 44 L90 32 L108 80Z" fill="${p.far}" opacity=".85"/>`
      + `<path d="M58 22 L64 34 L58 40 L52 32Z" fill="#ffb347" opacity=".9"/>`
      + `<circle cx="50" cy="26" r="16" fill="#ffb347" opacity=".55"/><circle cx="50" cy="26" r="10" fill="#ffd9a8" opacity=".8"/>`
      + `<path d="M4 80 Q10 54 6 38 Q16 54 20 80Z M82 80 Q88 50 96 34 Q100 58 102 80Z" fill="#ff6a1f" opacity=".5"/>`
    : element === 'tide'
      ? `<circle cx="78" cy="16" r="10" fill="#dffaff" opacity=".95"/><circle cx="74" cy="13" r="9" fill="${p.sky[1]}" opacity=".55"/>`
        + `<path d="M-4 56 Q16 44 34 54 T72 54 T108 52 V80 H-4Z" fill="${p.far}" opacity=".8"/>`
        + `<path d="M0 64 Q14 54 28 64 T56 64 T84 64 T112 64 V80 H0Z" fill="#0e7ea6" opacity=".8"/>`
        + `<path d="M0 73 Q14 65 28 73 T56 73 T84 73 T112 73 V80 H0Z" fill="#39c2d7" opacity=".65"/>`
        + `<path d="M6 66 q6-4 12 0 M44 70 q6-4 12 0 M76 67 q6-4 12 0" stroke="#dffaff" stroke-width="1.6" fill="none" opacity=".8"/>`
      : `<circle cx="50" cy="22" r="13" fill="#eaffb0" opacity=".7"/>`
        + `<path d="M-4 80 L14 40 L26 58 L40 30 L54 56 L68 34 L82 58 L94 42 L106 80Z" fill="${p.far}" opacity=".85"/>`
        + `<path d="M4 0 Q16 24 8 44 Q0 24 4 0Z M96 0 Q104 26 96 48 Q88 26 96 0Z M22 0 Q28 16 24 30 Q18 16 22 0Z" fill="#3f9e2c" opacity=".75"/>`
        + `<path d="M0 80 Q30 68 52 76 T104 78 V80Z" fill="${p.mid}" opacity=".8"/>`;
  return `<defs>`
    + `<linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${p.sky[0]}"/><stop offset=".55" stop-color="${p.sky[1]}"/>`
    + `<stop offset="1" stop-color="${p.sky[2]}"/></linearGradient>`
    + `<linearGradient id="body-${id}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${p.body[0]}"/><stop offset="1" stop-color="${p.body[1]}"/></linearGradient>`
    + `<radialGradient id="vig-${id}" cx=".5" cy=".42" r=".85">`
    + `<stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>`
    + `</defs>`
    + `<rect width="100" height="80" fill="url(#sky-${id})"/>${landmark}${particles}`
    + `<ellipse cx="50" cy="77" rx="30" ry="4.5" fill="#000" opacity=".38"/>`;
}

function bodyShapes(recipe, p, id) {
  const ink = `url(#body-${id})`;
  const flat = p.ink;
  const rim = `stroke="${p.rim}" stroke-width="1.5"`;
  const parts = [];
  const eyes = (x1, x2, y, r = 1.9) => `<circle cx="${x1}" cy="${y}" r="${r + 1.6}" fill="${p.glow}" opacity=".28"/>`
    + `<circle cx="${x2}" cy="${y}" r="${r + 1.6}" fill="${p.glow}" opacity=".28"/>`
    + `<circle cx="${x1}" cy="${y}" r="${r}" fill="${p.glow}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${p.glow}"/>`;
  if (recipe.body === 'quad') {
    parts.push(`<path d="M28 54 Q14 46 13 32 Q24 36 30 46Z" fill="${ink}" ${rim}/>`);
    if (recipe.tail) parts.push(`<path d="M28 52 Q12 46 14 30" stroke="${flat}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    parts.push(`<ellipse cx="50" cy="56" rx="25" ry="13" fill="${ink}" ${rim}/>`);
    parts.push(`<ellipse cx="50" cy="60" rx="17" ry="7" fill="${p.rim}" opacity=".16"/>`);
    if (recipe.spikes) parts.push(`<path d="M34 47 l4-9 5 8 5-10 5 9 6-9 4 10" fill="none" stroke="${p.rim}" stroke-width="3" stroke-linejoin="round"/>`);
    parts.push(`<path d="M67 52 L84 37 L89 46 L74 59Z" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M84 37 L93 44 L86 49Z" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M34 64 L32 77 M45 66 L44 77 M60 66 L61 77 M70 62 L74 77" stroke="${flat}" stroke-width="5.5" stroke-linecap="round"/>`);
    if (recipe.ears) parts.push(`<path d="M77 40 L75 29 L83 35 M85 41 L89 30 L92 40" fill="${ink}" ${rim}/>`);
    if (recipe.antlers) parts.push(`<path d="M80 38 Q73 22 62 18 M80 38 Q85 20 96 14 M71 27 L62 27 M89 25 L97 22" stroke="${flat}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`);
    parts.push(`<circle cx="84" cy="43" r="2.1" fill="${p.glow}"/>`);
  } else if (recipe.body === 'winged') {
    const feather = (flip) => {
      const s = flip ? -1 : 1;
      let d = '';
      for (let i = 0; i < 4; i += 1) {
        d += `M${50 + s * 6} ${46 + i * 3} Q${50 + s * (26 + i * 4)} ${26 + i * 7} ${50 + s * (42 - i * 3)} ${24 + i * 9} `;
      }
      return `<path d="${d}" stroke="${p.rim}" stroke-width="1.4" fill="none" opacity=".55"/>`;
    };
    parts.push(`<path d="M50 44 Q20 14 4 20 Q16 40 34 54Z M50 44 Q80 14 96 20 Q84 40 66 54Z" fill="${ink}" ${rim}/>`);
    parts.push(feather(false) + feather(true));
    parts.push(`<ellipse cx="50" cy="57" rx="11.5" ry="16" fill="${ink}" ${rim}/>`);
    parts.push(`<ellipse cx="50" cy="61" rx="6.5" ry="10" fill="${p.rim}" opacity=".18"/>`);
    parts.push(`<circle cx="50" cy="36" r="8.5" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M46 40 L50 46 L54 40Z" fill="${p.glow}"/>`);
    if (recipe.horns) parts.push(`<path d="M44 31 Q37 19 30 17 M56 31 Q63 19 70 17" stroke="${flat}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`);
    if (recipe.crest) parts.push(`<path d="M50 28 Q45 14 36 12 M50 28 Q52 13 61 10 M50 28 Q50 15 50 11" stroke="${p.rim}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    if (recipe.tail) parts.push(`<path d="M50 71 Q42 80 32 80 M50 71 Q50 81 50 80 M50 71 Q58 80 68 80" stroke="${flat}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    parts.push(eyes(46.5, 53.5, 35, 1.7));
  } else if (recipe.body === 'serpent') {
    parts.push(`<path d="M12 75 Q34 60 30 45 Q27 31 45 29 Q63 27 65 15" stroke="${flat}" stroke-width="14" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="M12 75 Q34 60 30 45 Q27 31 45 29 Q63 27 65 15" stroke="${p.rim}" stroke-width="2.2" fill="none" opacity=".75"/>`);
    parts.push(`<path d="M22 66 q5 3 10 0 M30 52 q5 3 10 1 M40 36 q5 3 10 1" stroke="${p.rim}" stroke-width="1.6" fill="none" opacity=".6"/>`);
    parts.push(`<ellipse cx="69" cy="13" rx="11" ry="7.5" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M76 17 q6 2 9-1 M79 20 l3 4" stroke="${p.glow}" stroke-width="1.6" fill="none"/>`);
    if (recipe.horns) parts.push(`<path d="M62 8 Q55 -1 48 0 M73 7 Q76 -1 82 0" stroke="${flat}" stroke-width="3.2" fill="none"/>`);
    if (recipe.crest) parts.push(`<path d="M61 9 Q54 1 45 3 M58 12 Q50 6 43 9" stroke="${p.rim}" stroke-width="3" fill="none"/>`);
    parts.push(`<circle cx="72" cy="11" r="2.1" fill="${p.glow}"/>`);
  } else if (recipe.body === 'brute') {
    parts.push(`<path d="M29 50 Q12 58 15 76 M71 50 Q88 58 85 76" stroke="${flat}" stroke-width="10" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="M27 79 L31 43 Q50 32 69 43 L73 79Z" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M38 52 Q50 46 62 52 M39 63 Q50 57 61 63" stroke="${p.rim}" stroke-width="1.6" fill="none" opacity=".5"/>`);
    parts.push(`<circle cx="50" cy="35" r="11.5" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M41 44 Q50 49 59 44 L57 50 Q50 53 43 50Z" fill="${flat}" opacity=".8"/>`);
    if (recipe.horns) parts.push(`<path d="M41 28 Q33 14 24 12 M59 28 Q67 14 76 12" stroke="${flat}" stroke-width="4.4" fill="none" stroke-linecap="round"/>`);
    if (recipe.shield) parts.push(`<path d="M65 45 L88 38 L88 64 Q77 77 65 71Z" fill="${ink}" stroke="${p.rim}" stroke-width="2.2"/><path d="M76 44 v24 M68 52 h16" stroke="${p.rim}" stroke-width="1.8" opacity=".7"/>`);
    parts.push(eyes(45.5, 54.5, 34, 2));
  } else if (recipe.body === 'tree') {
    const s = recipe.small ? 0.8 : 1;
    parts.push(`<g transform="translate(50 80) scale(${s}) translate(-50 -80)">`);
    parts.push(`<path d="M43 80 L46 45 L54 45 L58 80Z" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M48 78 Q47 62 49 50 M53 78 Q54 64 52 52" stroke="${p.rim}" stroke-width="1.4" fill="none" opacity=".5"/>`);
    parts.push(`<circle cx="50" cy="30" r="21" fill="${ink}" ${rim}/><circle cx="31" cy="41" r="13" fill="${ink}"/><circle cx="69" cy="41" r="13" fill="${ink}"/>`);
    parts.push(`<circle cx="42" cy="24" r="6" fill="${p.rim}" opacity=".22"/><circle cx="60" cy="20" r="4.5" fill="${p.rim}" opacity=".2"/>`);
    parts.push(`<path d="M46 57 Q27 53 18 39 M54 57 Q73 53 82 39" stroke="${flat}" stroke-width="6.5" fill="none" stroke-linecap="round"/>`);
    parts.push(eyes(45, 55, 33, 2.2));
    parts.push('</g>');
  } else if (recipe.body === 'spider') {
    parts.push(`<path d="M38 45 Q17 36 10 20 M36 53 Q14 52 6 41 M37 62 Q18 70 12 80 M62 45 Q83 36 90 20 M64 53 Q86 52 94 41 M63 62 Q82 70 88 80" stroke="${flat}" stroke-width="4.4" fill="none" stroke-linecap="round"/>`);
    parts.push(`<ellipse cx="50" cy="53" rx="16" ry="14" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M50 41 L55 53 L50 66 L45 53Z" fill="${p.glow}" opacity=".75"/>`);
    parts.push(`<circle cx="50" cy="37" r="8.5" fill="${ink}" ${rim}/>`);
    parts.push(eyes(46, 54, 36, 2));
    parts.push(`<circle cx="42" cy="32" r="1.3" fill="${p.glow}"/><circle cx="58" cy="32" r="1.3" fill="${p.glow}"/>`);
  } else if (recipe.body === 'jelly') {
    parts.push(`<path d="M38 52 Q34 68 40 78 M47 55 Q45 70 49 79 M56 55 Q58 70 54 79 M63 52 Q67 66 61 77" stroke="${p.rim}" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".85"/>`);
    parts.push(`<path d="M28 50 Q28 24 50 22 Q72 24 72 50 Q61 43 50 50 Q39 43 28 50Z" fill="${ink}" ${rim}/>`);
    parts.push(`<ellipse cx="50" cy="38" rx="10" ry="8" fill="${p.glow}" opacity=".5"/>`);
    parts.push(`<circle cx="40" cy="33" r="2.4" fill="${p.glow}" opacity=".8"/><circle cx="61" cy="30" r="1.8" fill="${p.glow}" opacity=".8"/>`);
    parts.push(eyes(44, 56, 42, 2));
  } else if (recipe.body === 'blob') {
    const s = recipe.small ? 0.85 : 1;
    parts.push(`<g transform="translate(50 80) scale(${s}) translate(-50 -80)">`);
    if (recipe.wings) parts.push(`<path d="M40 52 Q18 40 12 46 Q22 62 38 62Z M60 52 Q82 40 88 46 Q78 62 62 62Z" fill="${ink}" opacity=".92" ${rim}/>`);
    parts.push(`<path d="M33 79 Q28 48 50 44 Q72 48 67 79Z" fill="${ink}" ${rim}/>`);
    parts.push(`<ellipse cx="50" cy="66" rx="10" ry="8" fill="${p.rim}" opacity=".18"/>`);
    if (recipe.leaves) parts.push(`<path d="M50 45 Q39 27 25 27 Q31 45 50 45 Q51 25 67 20 Q65 41 50 45" fill="${ink}" ${rim}/>`);
    parts.push(eyes(43.5, 56.5, 58, 2.4));
    parts.push(`<path d="M45 68 Q50 71 55 68" stroke="${p.glow}" stroke-width="1.8" fill="none"/>`);
    parts.push('</g>');
  } else { // humanoid
    const s = recipe.small ? 0.78 : 1;
    parts.push(`<g transform="translate(50 80) scale(${s}) translate(-50 -80)">`);
    if (recipe.wings) parts.push(`<path d="M44 46 Q18 28 9 33 Q20 54 40 59Z M56 46 Q82 28 91 33 Q80 54 60 59Z" fill="${ink}" opacity=".94" ${rim}/>`);
    parts.push(`<path d="M39 80 L42 47 Q50 41 58 47 L61 80Z" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M44 56 Q50 52 56 56 M45 66 Q50 62 55 66" stroke="${p.rim}" stroke-width="1.5" fill="none" opacity=".55"/>`);
    parts.push(`<path d="M42 51 Q30 59 28 71 M58 51 Q70 59 72 71" stroke="${flat}" stroke-width="6.5" fill="none" stroke-linecap="round"/>`);
    parts.push(`<circle cx="50" cy="35" r="9.5" fill="${ink}" ${rim}/>`);
    if (recipe.horns) parts.push(`<path d="M42 29 Q36 18 29 16 M58 29 Q64 18 71 16" stroke="${flat}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`);
    if (recipe.antlers) parts.push(`<path d="M43 28 Q36 14 25 11 M57 28 Q64 14 75 11 M35 19 L27 19 M65 19 L73 19" stroke="${flat}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    if (recipe.crown) parts.push(`<path d="M40 29 L42 16 L47 24 L50 14 L53 24 L58 16 L60 29Z" fill="${p.glow}" stroke="#fff3b0" stroke-width="1"/>`);
    if (recipe.plume) parts.push(`<path d="M50 26 Q59 11 71 11 Q62 23 52 29Z" fill="${p.rim}"/>`);
    if (recipe.hood) parts.push(`<path d="M38 38 Q38 21 50 20 Q62 21 62 38 L56 33 Q50 29 44 33Z" fill="${ink}" ${rim}/>`);
    if (recipe.crest) parts.push(`<path d="M50 26 Q43 12 34 11 M50 26 Q54 11 64 10" stroke="${p.rim}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`);
    if (recipe.blade) parts.push(`<path d="M72 72 L89 42" stroke="${p.glow}" stroke-width="3.6" stroke-linecap="round"/><path d="M67 67 L76 76" stroke="${flat}" stroke-width="3.4"/>`);
    if (recipe.shield) parts.push(`<path d="M18 51 L36 45 L36 68 Q27 78 18 73Z" fill="${ink}" stroke="${p.rim}" stroke-width="2.2"/><circle cx="27" cy="60" r="4" fill="${p.rim}" opacity=".7"/>`);
    if (recipe.bow) parts.push(`<path d="M73 32 Q89 52 73 74" stroke="${flat}" stroke-width="3.6" fill="none"/><path d="M73 32 L73 74" stroke="${p.glow}" stroke-width="1.5"/><path d="M58 53 L76 53 M76 53 l-7-4 M76 53 l-7 4" stroke="${p.glow}" stroke-width="2"/>`);
    if (recipe.staff) parts.push(`<path d="M71 79 L71 33" stroke="${flat}" stroke-width="3.6"/><circle cx="71" cy="28" r="6" fill="${p.glow}"/><circle cx="71" cy="28" r="10" fill="${p.glow}" opacity=".25"/>`);
    if (recipe.orb) parts.push(`<circle cx="71" cy="62" r="7.5" fill="${p.glow}"/><circle cx="71" cy="62" r="12" fill="${p.glow}" opacity=".22"/>`);
    if (recipe.horn) parts.push(`<path d="M61 39 L84 30 L84 49Z" fill="${p.glow}"/><path d="M84 30 Q90 39 84 49" stroke="#fff3b0" stroke-width="2" fill="none"/>`);
    if (recipe.cross) parts.push(`<path d="M50 53 v13 M43.5 59.5 h13" stroke="${p.glow}" stroke-width="4.4"/>`);
    if (recipe.tail) parts.push(`<path d="M41 77 Q26 80 24 65" stroke="${flat}" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M24 65 l-4-7 9 2Z" fill="${p.rim}"/>`);
    parts.push(eyes(46.5, 53.5, 34.5, 1.8));
    parts.push('</g>');
  }
  return parts.join('');
}

const SPELL_MOTIFS = {
  bolt: '<path d="M57 4 L28 47 L46 47 L38 76 L74 31 L54 31Z" fill="#ffd23c" stroke="#fff3b0" stroke-width="2"/><circle cx="50" cy="42" r="24" fill="#ffd23c" opacity=".18"/>',
  rain: '<path d="M24 6 L17 34 M44 2 L37 32 M64 6 L57 34 M84 12 L77 38" stroke="#ffb347" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="44" r="6" fill="#ff8a3c"/><circle cx="36" cy="42" r="6" fill="#ff8a3c"/><circle cx="56" cy="44" r="6" fill="#ff8a3c"/><path d="M8 74 Q30 64 50 72 T94 72" stroke="#ff6a1f" stroke-width="5" fill="none"/>',
  surge: '<path d="M50 76 Q26 56 34 30 Q39 45 47 41 Q42 19 58 6 Q56 25 65 34 Q78 23 73 45 Q84 64 50 76Z" fill="#ff7a3c" stroke="#ffd23c" stroke-width="2"/><path d="M50 68 Q38 55 44 40 Q48 50 52 46 Q50 34 58 27 Q57 42 62 48 Q66 60 50 68Z" fill="#ffd23c" opacity=".85"/>',
  meteor: '<circle cx="66" cy="26" r="17" fill="#ff8a3c" stroke="#ffd23c" stroke-width="2.5"/><circle cx="60" cy="20" r="4" fill="#7a2408"/><circle cx="72" cy="31" r="3" fill="#7a2408"/><path d="M54 16 L18 4 M58 34 L14 34 M50 40 L22 58" stroke="#ffb347" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M10 76 Q34 64 52 73 T96 74" stroke="#ff6a1f" stroke-width="6" fill="none"/>',
  wave: '<path d="M4 60 Q24 18 58 14 Q88 12 90 34 Q77 29 70 43 Q89 45 94 62 Q50 76 4 60Z" fill="#39c2d7" stroke="#b8f4ff" stroke-width="2"/><path d="M18 52 Q38 30 62 28" stroke="#dffaff" stroke-width="3" fill="none" opacity=".8"/><circle cx="84" cy="24" r="3.4" fill="#dffaff"/><circle cx="76" cy="16" r="2.4" fill="#dffaff"/>',
  bounty: '<rect x="24" y="38" width="52" height="32" rx="4" fill="#7a4a12" stroke="#ffd23c" stroke-width="2.4"/><path d="M24 51 H76 M50 38 V70" stroke="#ffd23c" stroke-width="3.4"/><circle cx="50" cy="51" r="6" fill="#ffd23c"/><circle cx="36" cy="30" r="8" fill="#ffd23c"/><circle cx="52" cy="25" r="9" fill="#ffe27a"/><circle cx="66" cy="31" r="7" fill="#ffd23c"/>',
  aegis: '<path d="M50 6 L80 17 V42 Q80 65 50 77 Q20 65 20 42 V17Z" fill="#0e7ea6" stroke="#b8f4ff" stroke-width="3"/><path d="M50 19 L67 25 V42 Q67 57 50 65 Q33 57 33 42 V25Z" fill="#39c2d7" opacity=".85"/><path d="M50 28 l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z" fill="#dffaff"/>',
  maelstrom: '<path d="M50 12 a30 24 0 1 1-30 24 a22 17 0 1 0 22-17 a14 11 0 1 1-14 11" fill="none" stroke="#7fe7ff" stroke-width="6" stroke-linecap="round"/><path d="M50 12 a30 24 0 1 1-30 24" fill="none" stroke="#dffaff" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="40" r="6" fill="#06283a"/>',
  volley: '<path d="M14 68 L50 20 M32 74 L66 26 M52 76 L82 32" stroke="#c4ff8a" stroke-width="4.4" stroke-linecap="round"/><path d="M50 20 l-13 1 8 9Z M66 26 l-13 1 8 9Z M82 32 l-13 1 8 9Z" fill="#eaffb0"/><path d="M14 68 l-6 8 M32 74 l-6 6" stroke="#7ed957" stroke-width="3.4"/>',
  bloom: '<circle cx="50" cy="42" r="10" fill="#ffd23c"/><path d="M50 12 Q61 27 50 36 Q39 27 50 12 M80 42 Q65 53 56 42 Q65 31 80 42 M50 72 Q39 57 50 48 Q61 57 50 72 M20 42 Q35 31 44 42 Q35 53 20 42" fill="#ff9ecb" opacity=".94"/><path d="M50 72 Q48 80 44 80 M50 72 Q54 79 58 80" stroke="#3f9e2c" stroke-width="3.4" fill="none"/>',
  snare: '<path d="M12 79 Q30 50 21 28 M88 79 Q70 50 79 28 M50 80 Q47 55 59 38" stroke="#2c6e1a" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M21 28 l-9-13 M79 28 l9-13 M59 38 l12-8" stroke="#7ed957" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="66" r="7" fill="#12300a" opacity=".7"/>',
  overgrowth: '<path d="M16 80 Q20 48 34 34 M50 80 Q50 42 50 24 M84 80 Q80 48 66 34" stroke="#2c6e1a" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M34 34 Q24 18 12 20 Q18 36 34 34 M50 24 Q42 6 28 8 Q34 24 50 24 M66 34 Q76 18 88 20 Q82 36 66 34" fill="#7ed957"/><circle cx="50" cy="52" r="7" fill="#ff9ecb"/>',
};

/** Full card illustration as an inline SVG string. `uid` keeps gradient ids unique. */
export function cardArt(card, uid) {
  const p = PALETTES[card.element];
  const inner = card.type === 'spell'
    ? (SPELL_MOTIFS[card.art] || SPELL_MOTIFS.bolt)
    : bodyShapes(CREATURES[card.art] || CREATURES.imp, p, uid);
  return `<svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `${backdrop(card.element, uid)}${inner}<rect width="100" height="80" fill="url(#vig-${uid})"/></svg>`;
}

const PORTRAITS = {
  hero: { element: 'tide', recipe: { body: 'human', blade: true, plume: true } },
  pip: { element: 'tide', recipe: { body: 'human', small: true, horn: true } },
  sable: { element: 'thorn', recipe: { body: 'human', hood: true, staff: true } },
  kael: { element: 'ember', recipe: { body: 'human', blade: true, horns: true } },
  mira: { element: 'tide', recipe: { body: 'human', crown: true, orb: true } },
  sovereign: { element: 'ember', recipe: { body: 'human', crown: true, wings: true } },
};

/** Hero / duelist portrait bust as an inline SVG string. */
export function portraitArt(key, uid) {
  const spec = PORTRAITS[key] || PORTRAITS.hero;
  const p = PALETTES[spec.element];
  return `<svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `${backdrop(spec.element, uid)}${bodyShapes(spec.recipe, p, uid)}`
    + `<rect width="100" height="80" fill="url(#vig-${uid})"/></svg>`;
}
