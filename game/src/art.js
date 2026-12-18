// Tidefire Duels — procedural card art and portraits.
//
// No image files: every illustration is inline SVG composed at render time from an element
// backdrop (flames, waves or canopy), a creature silhouette assembled from parametric parts
// (wings, horns, tails, weapons), and glowing eyes. Each card's `art` key picks the recipe,
// so the whole 36-card pool plus six hero portraits ships as a few kilobytes of code.

const PALETTES = {
  ember: { sky: ['#3d0f02', '#8a2b06', '#ff8a3c'], glow: '#ffd23c', ink: '#2a0d04', rim: '#ffb347' },
  tide: { sky: ['#02182b', '#075a75', '#39c2d7'], glow: '#b8f4ff', ink: '#041e2e', rim: '#7fe7ff' },
  thorn: { sky: ['#0a2405', '#2c6e1a', '#8fe35a'], glow: '#eaffb0', ink: '#0d2b06', rim: '#c4ff8a' },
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
  sprite: { body: 'human', wings: true, small: true },
  squire: { body: 'human', shield: true },
  oracle: { body: 'human', orb: true, hood: true },
  serpent: { body: 'serpent', crest: true },
  medic: { body: 'human', cross: true },
  guardian: { body: 'brute', shield: true },
  siren: { body: 'human', wings: true, crest: true },
  leviathan: { body: 'serpent', horns: true, big: true },
  sovereign: { body: 'human', crown: true, orb: true },
  sprout: { body: 'blob', leaves: true, small: true },
  fox: { body: 'quad', ears: true, tail: true },
  archer: { body: 'human', bow: true, hood: true },
  druid: { body: 'human', staff: true, hood: true },
  stag: { body: 'quad', antlers: true },
  widow: { body: 'spider' },
  champion: { body: 'human', blade: true, antlers: true },
  treant: { body: 'tree', big: true },
  queen: { body: 'human', crown: true, wings: true },
};

function backdrop(element, id) {
  const p = PALETTES[element];
  const motif = element === 'ember'
    ? '<path d="M8 80 Q14 52 10 34 Q20 52 24 80Z M76 80 Q82 48 90 30 Q94 56 96 80Z" fill="#ff6a1f" opacity=".55"/>'
      + '<circle cx="50" cy="30" r="17" fill="#ffb347" opacity=".8"/>'
    : element === 'tide'
      ? '<path d="M0 62 Q14 52 28 62 T56 62 T84 62 T112 62 V80 H0Z" fill="#0e7ea6" opacity=".75"/>'
        + '<path d="M0 72 Q14 64 28 72 T56 72 T84 72 T112 72 V80 H0Z" fill="#39c2d7" opacity=".6"/>'
        + '<circle cx="76" cy="18" r="9" fill="#dffaff" opacity=".9"/>'
      : '<path d="M6 0 Q18 26 10 46 Q2 26 6 0Z M92 0 Q100 28 92 50 Q84 26 92 0Z" fill="#3f9e2c" opacity=".7"/>'
        + '<circle cx="50" cy="24" r="13" fill="#eaffb0" opacity=".75"/>';
  return `<defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${p.sky[0]}"/><stop offset=".62" stop-color="${p.sky[1]}"/>`
    + `<stop offset="1" stop-color="${p.sky[2]}"/></linearGradient></defs>`
    + `<rect width="100" height="80" fill="url(#sky-${id})"/>${motif}`;
}

function bodyShapes(recipe, p) {
  const ink = p.ink;
  const rim = `stroke="${p.rim}" stroke-width="1.6"`;
  const parts = [];
  if (recipe.body === 'quad') {
    parts.push(`<ellipse cx="50" cy="56" rx="24" ry="12" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M68 52 L84 38 L88 46 L74 58Z" fill="${ink}" ${rim}/>`); // neck+head
    parts.push(`<path d="M34 64 L32 76 M44 66 L43 76 M60 66 L61 76 M70 62 L73 76" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`);
    if (recipe.ears) parts.push(`<path d="M78 40 L76 30 L83 36 M85 42 L88 32 L91 41" fill="${ink}"/>`);
    if (recipe.antlers) parts.push(`<path d="M80 38 Q74 24 64 20 M80 38 Q84 22 94 16 M72 28 L64 28 M88 26 L96 24" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    if (recipe.tail) parts.push(`<path d="M27 52 Q12 44 14 32" stroke="${ink}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    parts.push(`<circle cx="84" cy="43" r="2" fill="${p.glow}"/>`);
  } else if (recipe.body === 'winged') {
    parts.push(`<path d="M50 44 Q22 18 6 22 Q20 40 34 52Z M50 44 Q78 18 94 22 Q80 40 66 52Z" fill="${ink}" ${rim}/>`);
    parts.push(`<ellipse cx="50" cy="56" rx="11" ry="16" fill="${ink}" ${rim}/>`);
    parts.push(`<circle cx="50" cy="36" r="8" fill="${ink}" ${rim}/>`);
    if (recipe.horns) parts.push(`<path d="M44 31 Q38 20 32 18 M56 31 Q62 20 68 18" stroke="${ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
    if (recipe.crest) parts.push(`<path d="M50 28 Q46 16 38 14 M50 28 Q52 15 60 12" stroke="${p.rim}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    if (recipe.tail) parts.push(`<path d="M50 70 Q44 80 34 80 M50 70 Q56 80 66 80" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    parts.push(`<circle cx="47" cy="35" r="1.8" fill="${p.glow}"/><circle cx="53" cy="35" r="1.8" fill="${p.glow}"/>`);
  } else if (recipe.body === 'serpent') {
    parts.push(`<path d="M14 74 Q34 58 30 44 Q27 32 44 30 Q62 28 64 16" stroke="${ink}" stroke-width="13" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="M14 74 Q34 58 30 44 Q27 32 44 30 Q62 28 64 16" stroke="${p.rim}" stroke-width="2" fill="none" opacity=".7"/>`);
    parts.push(`<ellipse cx="68" cy="14" rx="10" ry="7" fill="${ink}" ${rim}/>`);
    if (recipe.horns) parts.push(`<path d="M62 9 Q56 0 50 0 M72 8 Q74 0 80 0" stroke="${ink}" stroke-width="3" fill="none"/>`);
    if (recipe.crest) parts.push(`<path d="M60 10 Q54 2 46 4" stroke="${p.rim}" stroke-width="3" fill="none"/>`);
    parts.push(`<circle cx="71" cy="12" r="2" fill="${p.glow}"/>`);
  } else if (recipe.body === 'brute') {
    parts.push(`<path d="M28 78 L32 44 Q50 34 68 44 L72 78Z" fill="${ink}" ${rim}/>`);
    parts.push(`<circle cx="50" cy="36" r="11" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M30 50 Q14 58 16 74 M70 50 Q86 58 84 74" stroke="${ink}" stroke-width="9" fill="none" stroke-linecap="round"/>`);
    if (recipe.horns) parts.push(`<path d="M41 29 Q34 16 26 14 M59 29 Q66 16 74 14" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    if (recipe.shield) parts.push(`<path d="M66 46 L86 40 L86 64 Q76 76 66 70Z" fill="${ink}" stroke="${p.rim}" stroke-width="2"/>`);
    parts.push(`<circle cx="46" cy="35" r="2" fill="${p.glow}"/><circle cx="54" cy="35" r="2" fill="${p.glow}"/>`);
  } else if (recipe.body === 'tree') {
    parts.push(`<path d="M44 80 L47 46 L53 46 L57 80Z" fill="${ink}" ${rim}/>`);
    parts.push(`<circle cx="50" cy="32" r="20" fill="${ink}" ${rim}/><circle cx="32" cy="42" r="12" fill="${ink}"/><circle cx="68" cy="42" r="12" fill="${ink}"/>`);
    parts.push(`<path d="M46 56 Q28 52 20 40 M54 56 Q72 52 80 40" stroke="${ink}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    parts.push(`<circle cx="45" cy="34" r="2.2" fill="${p.glow}"/><circle cx="55" cy="34" r="2.2" fill="${p.glow}"/>`);
  } else if (recipe.body === 'spider') {
    parts.push(`<ellipse cx="50" cy="52" rx="15" ry="13" fill="${ink}" ${rim}/><circle cx="50" cy="38" r="8" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M38 46 Q18 38 12 24 M37 54 Q16 54 8 44 M38 62 Q20 70 14 80 M62 46 Q82 38 88 24 M63 54 Q84 54 92 44 M62 62 Q80 70 86 80" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    parts.push(`<circle cx="46" cy="37" r="2" fill="${p.glow}"/><circle cx="54" cy="37" r="2" fill="${p.glow}"/>`);
  } else if (recipe.body === 'blob') {
    parts.push(`<path d="M34 78 Q30 50 50 46 Q70 50 66 78Z" fill="${ink}" ${rim}/>`);
    if (recipe.leaves) parts.push(`<path d="M50 46 Q40 30 28 30 Q34 46 50 46 Q52 28 66 24 Q64 42 50 46" fill="${ink}"/>`);
    parts.push(`<circle cx="44" cy="60" r="2.4" fill="${p.glow}"/><circle cx="56" cy="60" r="2.4" fill="${p.glow}"/>`);
  } else { // humanoid
    const s = recipe.small ? 0.78 : 1;
    parts.push(`<g transform="translate(50 80) scale(${s}) translate(-50 -80)">`);
    if (recipe.wings) parts.push(`<path d="M44 46 Q20 30 12 34 Q24 52 40 58Z M56 46 Q80 30 88 34 Q76 52 60 58Z" fill="${ink}" opacity=".9"/>`);
    parts.push(`<path d="M40 80 L43 48 Q50 43 57 48 L60 80Z" fill="${ink}" ${rim}/>`);
    parts.push(`<circle cx="50" cy="36" r="9" fill="${ink}" ${rim}/>`);
    parts.push(`<path d="M43 52 Q32 60 30 70 M57 52 Q68 60 70 70" stroke="${ink}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    if (recipe.horns) parts.push(`<path d="M43 30 Q38 20 32 18 M57 30 Q62 20 68 18" stroke="${ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
    if (recipe.antlers) parts.push(`<path d="M44 29 Q38 16 28 13 M56 29 Q62 16 72 13" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    if (recipe.crown) parts.push(`<path d="M41 30 L43 19 L48 26 L50 17 L53 26 L57 19 L59 30Z" fill="${p.glow}"/>`);
    if (recipe.plume) parts.push(`<path d="M50 27 Q58 14 68 14 Q60 24 52 30Z" fill="${p.rim}"/>`);
    if (recipe.hood) parts.push(`<path d="M39 38 Q40 24 50 23 Q60 24 61 38 L56 34 Q50 30 44 34Z" fill="${ink}"/>`);
    if (recipe.crest) parts.push(`<path d="M50 27 Q44 15 36 14 M50 27 Q54 14 62 13" stroke="${p.rim}" stroke-width="3" fill="none"/>`);
    if (recipe.blade) parts.push(`<path d="M70 70 L86 44" stroke="${p.glow}" stroke-width="3.4" stroke-linecap="round"/><path d="M66 66 L74 74" stroke="${ink}" stroke-width="3"/>`);
    if (recipe.shield) parts.push(`<path d="M20 52 L36 47 L36 68 Q28 77 20 72Z" fill="${ink}" stroke="${p.rim}" stroke-width="2"/>`);
    if (recipe.bow) parts.push(`<path d="M72 34 Q86 52 72 72" stroke="${ink}" stroke-width="3.4" fill="none"/><path d="M72 34 L72 72" stroke="${p.glow}" stroke-width="1.4"/>`);
    if (recipe.staff) parts.push(`<path d="M70 78 L70 34" stroke="${ink}" stroke-width="3.4"/><circle cx="70" cy="30" r="5" fill="${p.glow}"/>`);
    if (recipe.orb) parts.push(`<circle cx="70" cy="62" r="7" fill="${p.glow}" opacity=".9"/>`);
    if (recipe.horn) parts.push(`<path d="M62 40 L82 32 L82 48Z" fill="${p.glow}"/>`);
    if (recipe.cross) parts.push(`<path d="M50 54 v12 M44 60 h12" stroke="${p.glow}" stroke-width="4"/>`);
    if (recipe.tail) parts.push(`<path d="M42 76 Q28 78 26 66" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    parts.push(`<circle cx="47" cy="35" r="1.8" fill="${p.glow}"/><circle cx="53" cy="35" r="1.8" fill="${p.glow}"/>`);
    parts.push('</g>');
  }
  return parts.join('');
}

const SPELL_MOTIFS = {
  bolt: '<path d="M56 6 L30 46 L47 46 L40 74 L72 32 L53 32Z" fill="#ffd23c" stroke="#fff3b0" stroke-width="2"/>',
  rain: '<path d="M26 8 L20 34 M46 4 L40 32 M66 8 L60 34 M84 14 L78 38" stroke="#ffb347" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="42" r="5" fill="#ff8a3c"/><circle cx="40" cy="40" r="5" fill="#ff8a3c"/><circle cx="60" cy="42" r="5" fill="#ff8a3c"/>',
  surge: '<path d="M50 74 Q28 54 36 30 Q40 44 48 40 Q44 20 58 8 Q56 26 64 34 Q76 24 72 44 Q82 62 50 74Z" fill="#ff7a3c" stroke="#ffd23c" stroke-width="2"/>',
  wave: '<path d="M6 58 Q26 20 58 16 Q86 14 88 34 Q76 30 70 42 Q88 44 92 60 Q50 74 6 58Z" fill="#39c2d7" stroke="#b8f4ff" stroke-width="2"/>',
  bounty: '<rect x="26" y="38" width="48" height="30" rx="4" fill="#7a4a12" stroke="#ffd23c" stroke-width="2"/><path d="M26 50 H74 M50 38 V68" stroke="#ffd23c" stroke-width="3"/><circle cx="50" cy="30" r="8" fill="#ffd23c"/>',
  aegis: '<path d="M50 8 L78 18 V42 Q78 64 50 76 Q22 64 22 42 V18Z" fill="#0e7ea6" stroke="#b8f4ff" stroke-width="3"/><path d="M50 20 L66 26 V42 Q66 56 50 64 Q34 56 34 42 V26Z" fill="#39c2d7" opacity=".8"/>',
  volley: '<path d="M18 66 L52 22 M34 72 L66 28 M52 74 L80 34" stroke="#c4ff8a" stroke-width="4" stroke-linecap="round"/><path d="M52 22 l-12 2 8 8Z M66 28 l-12 2 8 8Z M80 34 l-12 2 8 8Z" fill="#eaffb0"/>',
  bloom: '<circle cx="50" cy="42" r="9" fill="#ffd23c"/><path d="M50 14 Q60 28 50 36 Q40 28 50 14 M78 42 Q64 52 56 42 Q64 32 78 42 M50 70 Q40 56 50 48 Q60 56 50 70 M22 42 Q36 32 44 42 Q36 52 22 42" fill="#ff9ecb" opacity=".92"/>',
  snare: '<path d="M14 78 Q30 50 22 30 M86 78 Q70 50 78 30 M50 80 Q48 56 58 40" stroke="#2c6e1a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M22 30 l-8-12 M78 30 l8-12" stroke="#7ed957" stroke-width="5" stroke-linecap="round"/>',
};

/** Full card illustration as an inline SVG string. `uid` keeps gradient ids unique. */
export function cardArt(card, uid) {
  const p = PALETTES[card.element];
  const inner = card.type === 'spell'
    ? (SPELL_MOTIFS[card.art] || SPELL_MOTIFS.bolt)
    : bodyShapes(CREATURES[card.art] || CREATURES.imp, p);
  return `<svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `${backdrop(card.element, uid)}${inner}</svg>`;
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
    + `${backdrop(spec.element, uid)}${bodyShapes(spec.recipe, p)}</svg>`;
}
