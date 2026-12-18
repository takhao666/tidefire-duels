// Tidefire Duels — the card pool.
//
// Forty-eight original cards, sixteen per element. Ember hits hard and fast, Tide endures and
// draws, Thorn grows and poisons. Every card is data only: the rules that interpret keywords
// and spell effects live in state.js / combat.js, and the procedural artwork keyed by `art`
// lives in art.js, so balance tweaks never touch rendering code.
//
// Keywords (all implemented, see the in-game glossary):
//   shield — negates the first damage this unit would take
//   venom  — destroys any unit this unit damages in combat
//   rally  — on play, other friendly units in its lane gain +1 attack
//   draw   — on play, draw a card
//   mend   — on play, heal your hero for 3
//   pierce — excess combat damage past a slain defender strikes the enemy hero
//   drain  — combat damage this unit deals heals its hero for that much
//   bramble— when this unit takes combat damage, the attacker takes 1 back
//   growth — at the start of each round, this unit gains +1 attack and +1 health

export const ELEMENTS = {
  ember: { id: 'ember', name: 'Ember', icon: '🔥', hue: '#ff7a3c', deep: '#7a2408' },
  tide: { id: 'tide', name: 'Tide', icon: '🌊', hue: '#39c2d7', deep: '#0a3d52' },
  thorn: { id: 'thorn', name: 'Thorn', icon: '🌿', hue: '#7ed957', deep: '#1d4a12' },
};

export const LANE_ORDER = ['ember', 'tide', 'thorn'];

export const KEYWORD_INFO = {
  shield: { name: 'Shield', text: 'Negates the first damage taken.' },
  venom: { name: 'Venom', text: 'Destroys any unit it damages in combat.' },
  rally: { name: 'Rally', text: 'On play: other allies in its lane gain +1 attack.' },
  draw: { name: 'Draw', text: 'On play: draw a card.' },
  mend: { name: 'Mend', text: 'On play: heal your hero for 3.' },
  pierce: { name: 'Pierce', text: 'Excess damage past a slain defender hits the hero.' },
  drain: { name: 'Drain', text: 'Combat damage it deals heals your hero for that much.' },
  bramble: { name: 'Bramble', text: 'When damaged in combat, the attacker takes 1 back.' },
  growth: { name: 'Growth', text: 'At the start of each round, gains +1 attack and +1 health.' },
};

const U = (id, name, element, cost, atk, hp, rarity, keywords, art, flavor) => ({
  id, name, element, type: 'unit', cost, atk, hp, rarity, keywords, art, flavor,
  text: keywords.map((k) => KEYWORD_INFO[k].name).join(' · '),
});
const S = (id, name, element, cost, rarity, effect, text, art, flavor) => ({
  id, name, element, type: 'spell', cost, atk: null, hp: null, rarity, keywords: [], effect, text, art, flavor,
});

export const CARDS = [
  // ---- Ember: aggression, pierce, burn ----
  U('ember-imp', 'Cinder Imp', 'ember', 1, 2, 1, 'common', [], 'imp', 'It giggles when the tide comes in.'),
  U('ember-hound', 'Ash Hound', 'ember', 2, 3, 2, 'common', ['pierce'], 'hound', 'Bred from campfires and grudges.'),
  U('ember-duelist', 'Flame Duelist', 'ember', 3, 4, 3, 'common', [], 'duelist', 'She fences with a lit fuse.'),
  U('ember-warden', 'Magma Warden', 'ember', 3, 2, 5, 'rare', ['shield'], 'golem', 'The gate is him.'),
  U('ember-phoenix', 'Pyre Phoenix', 'ember', 4, 5, 3, 'rare', ['pierce'], 'phoenix', 'Every ending is a warm-up.'),
  U('ember-knight', 'Ember Knight', 'ember', 4, 4, 5, 'common', [], 'knight', 'His oath is written in soot.'),
  U('ember-herald', 'War Herald', 'ember', 5, 4, 5, 'rare', ['rally'], 'herald', 'The drumbeat arrives before he does.'),
  U('ember-dragon', 'Caldera Dragon', 'ember', 7, 8, 7, 'epic', ['pierce'], 'dragon', 'The mountain learned to fly, briefly.'),
  U('ember-titan', 'Worldfire Titan', 'ember', 8, 9, 9, 'legendary', ['shield', 'pierce'], 'titan', 'When it wakes, maps are redrawn.'),
  S('ember-bolt', 'Searing Bolt', 'ember', 2, 'common', { kind: 'damageLane', amount: 3 }, 'Deal 3 damage to enemy units in a lane.', 'bolt', 'Aim at the lane. The lane knows.'),
  S('ember-rain', 'Cinder Rain', 'ember', 4, 'rare', { kind: 'damageAll', amount: 2 }, 'Deal 2 damage to ALL enemy units.', 'rain', 'Weather, weaponised.'),
  S('ember-surge', 'Kindled Fury', 'ember', 3, 'rare', { kind: 'buffLane', atk: 2, hp: 0 }, 'Friendly units in a lane gain +2 attack.', 'surge', 'Anger, shared evenly.'),
  U('ember-leech', 'Cinder Leech', 'ember', 2, 2, 3, 'rare', ['drain'], 'leech', 'It drinks warmth and returns it, with interest.'),
  U('ember-bulwark', 'Ember Bulwark', 'ember', 3, 1, 6, 'common', ['bramble'], 'bulwark', 'A wall that bites back.'),
  U('ember-revenant', 'Pyre Revenant', 'ember', 4, 3, 4, 'rare', ['growth'], 'revenant', 'Every round it remembers another grudge.'),
  S('ember-meteor', 'Meteor Call', 'ember', 5, 'epic', { kind: 'damageLane', amount: 5 }, 'Deal 5 damage to enemy units in a lane.', 'meteor', 'The sky keeps one in reserve.'),

  // ---- Tide: endurance, draw, mend ----
  U('tide-sprite', 'Mist Sprite', 'tide', 1, 1, 3, 'common', [], 'sprite', 'Mostly weather, partly opinion.'),
  U('tide-squire', 'Reef Squire', 'tide', 2, 2, 4, 'common', ['shield'], 'squire', 'His shield is a borrowed shell.'),
  U('tide-oracle', 'Tide Oracle', 'tide', 3, 2, 4, 'rare', ['draw'], 'oracle', 'She reads tomorrow in the foam.'),
  U('tide-serpent', 'Lagoon Serpent', 'tide', 4, 4, 5, 'common', [], 'serpent', 'The lagoon has a landlord.'),
  U('tide-medic', 'Pearl Medic', 'tide', 3, 3, 4, 'common', ['mend'], 'medic', 'Bandages first, questions never.'),
  U('tide-guardian', 'Breakwater Guardian', 'tide', 5, 3, 8, 'rare', ['shield'], 'guardian', 'Waves break. He does not.'),
  U('tide-siren', 'Siren of the Shallows', 'tide', 5, 5, 5, 'epic', ['draw', 'mend'], 'siren', 'Her song is a lullaby with teeth.'),
  U('tide-leviathan', 'Abyssal Leviathan', 'tide', 7, 7, 9, 'epic', ['shield'], 'leviathan', 'Depth, given a temper.'),
  U('tide-sovereign', 'Tide Sovereign', 'tide', 8, 8, 10, 'legendary', ['draw', 'shield'], 'sovereign', 'The sea kneels first.'),
  S('tide-wave', 'Crushing Wave', 'tide', 3, 'common', { kind: 'damageLane', amount: 2, healHero: 2 }, 'Deal 2 to enemy units in a lane. Heal your hero 2.', 'wave', 'It gives as it takes.'),
  S('tide-bounty', 'Sunken Bounty', 'tide', 2, 'rare', { kind: 'drawCards', amount: 2 }, 'Draw 2 cards.', 'bounty', 'Someone else\'s treasure, now yours.'),
  S('tide-aegis', 'Aegis of Foam', 'tide', 3, 'rare', { kind: 'shieldLane', hp: 2 }, 'Friendly units in a lane gain Shield and +2 health.', 'aegis', 'Foam, hardened by resolve.'),
  U('tide-kelp', 'Kelp Warden', 'tide', 2, 1, 5, 'common', ['bramble'], 'kelp', 'Grab the kelp. The kelp grabs back.'),
  U('tide-jelly', 'Moonjelly', 'tide', 3, 2, 5, 'rare', ['drain'], 'jelly', 'It glows with borrowed moonlight and stolen health.'),
  U('tide-reef', 'Reef Titan', 'tide', 5, 2, 8, 'rare', ['growth'], 'reef', 'A reef that decided to walk. Slowly, then all at once.'),
  S('tide-maelstrom', 'Maelstrom', 'tide', 5, 'epic', { kind: 'damageAll', amount: 3 }, 'Deal 3 damage to ALL enemy units.', 'maelstrom', 'Every lane drains into the same mouth.'),

  // ---- Thorn: venom, growth, rally ----
  U('thorn-sprout', 'Thorn Sprout', 'thorn', 1, 1, 2, 'common', ['venom'], 'sprout', 'Small. Sharp. Patient.'),
  U('thorn-fox', 'Bramble Fox', 'thorn', 2, 3, 2, 'common', [], 'fox', 'It knows every gap in every fence.'),
  U('thorn-archer', 'Canopy Archer', 'thorn', 3, 4, 2, 'common', ['pierce'], 'archer', 'Arrows fall like ripe fruit.'),
  U('thorn-druid', 'Moss Druid', 'thorn', 3, 2, 5, 'rare', ['mend'], 'druid', 'Older than the forest\'s name.'),
  U('thorn-stag', 'Verdant Stag', 'thorn', 4, 4, 6, 'common', [], 'stag', 'Antlers budding with spring.'),
  U('thorn-widow', 'Venom Widow', 'thorn', 4, 3, 4, 'rare', ['venom'], 'widow', 'Her web is a warning label.'),
  U('thorn-champion', 'Grove Champion', 'thorn', 5, 5, 6, 'rare', ['rally'], 'champion', 'The grove fights through him.'),
  U('thorn-ancient', 'Elder Treant', 'thorn', 6, 6, 9, 'epic', ['shield'], 'treant', 'It remembers when tides were young.'),
  U('thorn-queen', 'Thorn Queen', 'thorn', 8, 8, 8, 'legendary', ['venom', 'rally'], 'queen', 'Every rose in the realm reports to her.'),
  S('thorn-volley', 'Thorn Volley', 'thorn', 3, 'common', { kind: 'damageLane', amount: 3 }, 'Deal 3 damage to enemy units in a lane.', 'volley', 'A thousand tiny arguments.'),
  S('thorn-bloom', 'Wild Bloom', 'thorn', 3, 'rare', { kind: 'buffLane', atk: 1, hp: 2 }, 'Friendly units in a lane gain +1 attack and +2 health.', 'bloom', 'Spring, arriving all at once.'),
  S('thorn-snare', 'Root Snare', 'thorn', 4, 'epic', { kind: 'destroyWeakest' }, 'Destroy the weakest enemy unit in a lane.', 'snare', 'The ground itself objects.'),
  U('thorn-briar', 'Briarback Boar', 'thorn', 3, 2, 6, 'common', ['bramble'], 'briar', 'Charging it is a decision you make once.'),
  U('thorn-grave', 'Gravebloom Witch', 'thorn', 4, 3, 5, 'rare', ['drain'], 'gravewitch', 'She tends the graveyard. It tends her back.'),
  U('thorn-sapling', 'Sapling Titan', 'thorn', 5, 3, 7, 'rare', ['growth'], 'sapling', 'Plant it today. Hide behind it tomorrow.'),
  S('thorn-overgrowth', 'Overgrowth', 'thorn', 4, 'rare', { kind: 'buffLane', atk: 2, hp: 2 }, 'Friendly units in a lane gain +2 attack and +2 health.', 'overgrowth', 'The lane becomes a forest with opinions.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The player's curated 24-card deck: a curve across all three elements so every lane matters.
export const PLAYER_DECK = [
  'ember-imp', 'tide-sprite', 'thorn-sprout',
  'ember-hound', 'tide-kelp', 'thorn-fox', 'tide-bounty',
  'ember-leech', 'tide-oracle', 'thorn-briar', 'ember-bolt', 'tide-jelly', 'thorn-druid',
  'ember-phoenix', 'ember-revenant', 'thorn-stag', 'thorn-grave', 'tide-wave', 'thorn-volley',
  'ember-herald', 'tide-guardian', 'thorn-sapling',
  'thorn-ancient', 'ember-dragon',
];

// Opponent decks lean into one element (their home lane) with splashes of the others.
// `bias` is the element whose cards fill most of the deck; campaign.js names the duelists.
export function buildOpponentDeck(bias, rng, power = 2) {
  // Early duelists field humbler decks: no epics and a lower cost ceiling until the ladder climbs.
  const pool = CARDS.filter((c) => c.rarity !== 'legendary'
    && (power >= 2 || c.rarity !== 'epic')
    && c.cost <= 5 + power);
  const weighted = [];
  for (const card of pool) {
    const copies = card.element === bias ? 3 : 1;
    for (let i = 0; i < copies; i += 1) weighted.push(card.id);
  }
  const deck = [];
  const counts = {};
  let guard = 0;
  while (deck.length < 24 && guard < 500) {
    guard += 1;
    const id = weighted[Math.floor(rng() * weighted.length)];
    const card = CARD_BY_ID[id];
    const cap = card.rarity === 'epic' ? 1 : 2;
    if ((counts[id] || 0) >= cap) continue;
    // Keep the curve playable: at most six cards costing 6+.
    if (card.cost >= 6 && deck.filter((d) => CARD_BY_ID[d].cost >= 6).length >= 6) continue;
    counts[id] = (counts[id] || 0) + 1;
    deck.push(id);
  }
  return deck;
}
