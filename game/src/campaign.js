// Tidefire Duels — the five campaign duelists and the three difficulties.
//
// Each duelist leans on one element, carries a passive the player can plan around (hands are
// face-up, so passives are public information), and fields a stronger deck as the ladder climbs.
// Difficulties tune the AI's judgement and starting resources, never hidden information.

export const DIFFICULTIES = {
  easy: {
    id: 'easy', name: 'Driftwood', blurb: 'The AI plays loosely. Learn the lanes.',
    aiSkill: 0.35, heroHpBonus: -4, playerHpBonus: 4,
  },
  normal: {
    id: 'normal', name: 'Crosscurrent', blurb: 'A fair duel. Every card counts.',
    aiSkill: 0.75, heroHpBonus: 0, playerHpBonus: 0,
  },
  hard: {
    id: 'hard', name: 'Maelstrom', blurb: 'The AI counts lethal. So should you.',
    aiSkill: 1, heroHpBonus: 4, playerHpBonus: 0,
  },
};

export const OPPONENTS = [
  {
    id: 'pip', name: 'Pip the Deckhand', title: 'First splash', bias: 'tide', heroHp: 24,
    passive: 'none', passiveText: 'No passive — a friendly first duel.',
    quote: 'I mopped the deck. Now I mop the floor with you!',
    portrait: 'pip',
  },
  {
    id: 'sable', name: 'Sable Thornwick', title: 'Keeper of the grove', bias: 'thorn', heroHp: 28,
    passive: 'thornmail', passiveText: 'Thornmail: her hero deals 1 back to any unit that strikes it.',
    quote: 'The grove remembers every trespasser.',
    portrait: 'sable',
  },
  {
    id: 'kael', name: 'Kael Emberhand', title: 'Forge champion', bias: 'ember', heroHp: 26,
    passive: 'kindling', passiveText: 'Kindling: his first unit each round gains +1 attack.',
    quote: 'Bring water. You will need it.',
    portrait: 'kael',
  },
  {
    id: 'mira', name: 'Admiral Mira Vane', title: 'Voice of the deep', bias: 'tide', heroHp: 27,
    passive: 'undertow', passiveText: 'Undertow: she heals 1 at the start of each round.',
    quote: 'The tide always collects its debts.',
    portrait: 'mira',
  },
  {
    id: 'sovereign', name: 'The Tidefire Sovereign', title: 'Final duel', bias: 'ember', heroHp: 30,
    passive: 'ascendant', passiveText: 'Ascendant: kindling +1 attack, and heals 1 each round.',
    quote: 'Fire and tide bow to one throne. Mine.',
    portrait: 'sovereign',
  },
];

export const PLAYER_HERO = {
  name: 'You', title: 'Challenger of the three lanes', heroHp: 32, portrait: 'hero',
};
