// Tidefire Duels — Draft mode: build your own 24-card deck, one choice at a time.
//
// Twelve picks; each pick offers three cards (rarity-weighted, never a duplicate offer)
// and the chosen card enters the deck as two copies, so a finished draft is a legal
// 24-card deck with real synergies to chase: home-lane elements, Resonance pairs,
// keyword packages. One reroll token per draft. The draft RNG is seeded, so a draft
// is reproducible and the screenshot scene stages a genuine mid-draft position.

import { CARDS, CARD_BY_ID } from './cards.js';

export const DRAFT_PICKS = 12;
export const DRAFT_COPIES = 2;

const RARITY_WEIGHT = { common: 55, rare: 30, epic: 12, legendary: 3 };

function mulberry(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rollCard(rng, exclude) {
  const pool = CARDS.filter((c) => !exclude.includes(c.id));
  const total = pool.reduce((sum, c) => sum + RARITY_WEIGHT[c.rarity], 0);
  let roll = rng() * total;
  for (const card of pool) {
    roll -= RARITY_WEIGHT[card.rarity];
    if (roll <= 0) return card.id;
  }
  return pool[pool.length - 1].id;
}

function rollOffer(draft) {
  const offer = [];
  while (offer.length < 3) offer.push(rollCard(draft.rng, offer));
  return offer;
}

/** A fresh draft: no picks yet, first offer face-up, one reroll in hand. */
export function createDraft(seed = 1) {
  const draft = { seed, rng: mulberry(seed), picks: [], offer: [], rerolls: 1, done: false };
  draft.offer = rollOffer(draft);
  return draft;
}

/** Take offer[index] (two copies). Returns the finished 24-card deck, or null mid-draft. */
export function draftPick(draft, index) {
  if (draft.done || !draft.offer[index]) return null;
  draft.picks.push(draft.offer[index]);
  if (draft.picks.length >= DRAFT_PICKS) {
    draft.done = true;
    draft.offer = [];
    return draftDeck(draft);
  }
  draft.offer = rollOffer(draft);
  return null;
}

/** Spend the reroll token for a fresh offer. False when none is left. */
export function draftReroll(draft) {
  if (draft.done || draft.rerolls <= 0) return false;
  draft.rerolls -= 1;
  draft.offer = rollOffer(draft);
  return true;
}

/** The drafted deck: every pick twice, in pick order. */
export function draftDeck(draft) {
  return draft.picks.flatMap((id) => Array(DRAFT_COPIES).fill(id));
}

/** Live draft read-out: element split, mana curve, rarity and keyword counts. */
export function draftSummary(draft) {
  const deck = draftDeck(draft);
  const summary = {
    cards: deck.length,
    elements: { ember: 0, tide: 0, thorn: 0 },
    curve: [0, 0, 0, 0, 0, 0, 0, 0, 0], // costs 0..7 and 8+
    rarities: { common: 0, rare: 0, epic: 0, legendary: 0 },
    keywords: {},
    units: 0,
    spells: 0,
  };
  for (const id of deck) {
    const card = CARD_BY_ID[id];
    summary.elements[card.element] += 1;
    summary.curve[Math.min(8, card.cost)] += 1;
    summary.rarities[card.rarity] += 1;
    if (card.type === 'unit') summary.units += 1; else summary.spells += 1;
    for (const kw of card.keywords) summary.keywords[kw] = (summary.keywords[kw] || 0) + 1;
  }
  return summary;
}
