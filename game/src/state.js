// Tidefire Duels — pure game state and the play-a-card rules.
//
// Nothing here touches the DOM, so the same code drives the browser game, the deterministic
// screenshot scenes, and the headless balance simulation in tools/sim.mjs. Randomness comes
// from a seeded generator whose state lives inside the game state, which makes every duel
// reproducible from its seed and lets the AI clone-and-look-ahead safely.

import { CARD_BY_ID, LANE_ORDER, PLAYER_DECK, buildOpponentDeck } from './cards.js';
import { DIFFICULTIES, OPPONENTS, PLAYER_HERO } from './campaign.js';

export const HAND_LIMIT = 8;
export const LANE_LIMIT = 3;
export const STARTING_HAND = 5;
export const DECK_SIZE = 24;

/** Advance the seeded generator stored on the state; returns a float in [0, 1). */
export function rand(state) {
  state.rngState = (state.rngState + 0x6d2b79f5) >>> 0;
  let t = state.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function shuffled(state, ids) {
  const deck = [...ids];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand(state) * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeSide(heroHp, deck) {
  return {
    heroHp, maxHeroHp: heroHp, energy: 0, maxEnergy: 0,
    deck, hand: [], fatigue: 0, playedElements: [],
    stats: { cardsPlayed: 0, damageDealt: 0, unitsLost: 0 },
  };
}

/**
 * Create a fresh duel. `opponentIndex` picks the campaign duelist, `difficulty` the AI tier,
 * `seed` makes the shuffle (and therefore the whole duel) reproducible.
 */
export function createGame({ opponentIndex = 0, difficulty = 'normal', seed = 1, playerDeck = null, mulligan = false } = {}) {
  const opponent = OPPONENTS[opponentIndex];
  const tier = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
  const state = {
    opponentIndex, difficulty, seed,
    rngState: (seed * 2654435761) >>> 0 || 1,
    round: 0, phase: 'deploy', winner: null, nextUid: 1,
    lanes: Object.fromEntries(LANE_ORDER.map((lane) => [lane, { player: [], opponent: [] }])),
    log: [],
    player: null, opponent: null,
  };
  const rng = () => rand(state);
  state.player = makeSide(PLAYER_HERO.heroHp + tier.playerHpBonus, shuffled(state, playerDeck && playerDeck.length ? playerDeck : PLAYER_DECK));
  state.opponent = makeSide(opponent.heroHp + tier.heroHpBonus, shuffled(state, buildOpponentDeck(opponent.bias, rng, opponentIndex)));
  drawCards(state, 'player', STARTING_HAND);
  drawCards(state, 'opponent', STARTING_HAND);
  log(state, `⚔️ ${opponent.name} accepts your challenge. Hands are face-up — plan around theirs.`);
  if (mulligan) {
    // The opponent quietly swaps away its most expensive openers; the player chooses in the UI.
    state.phase = 'mulligan';
    const pricey = state.opponent.hand
      .map((id, i) => ({ i, cost: CARD_BY_ID[id].cost }))
      .filter((x) => x.cost >= 6).slice(0, 3).map((x) => x.i);
    if (pricey.length) applyMulligan(state, 'opponent', pricey);
    log(state, '🃏 Mulligan: swap any cards you do not want in your opening hand.');
  } else {
    startRound(state);
  }
  return state;
}

export function log(state, line) {
  state.log.push(line);
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}

/** Draw cards, applying escalating fatigue damage when the deck runs dry. Returns events. */
export function drawCards(state, side, count) {
  const events = [];
  const who = state[side];
  for (let i = 0; i < count; i += 1) {
    if (who.deck.length === 0) {
      who.fatigue += 1;
      who.heroHp -= who.fatigue;
      events.push({ type: 'fatigue', side, amount: who.fatigue });
      log(state, `🌀 ${side === 'player' ? 'You take' : 'Opponent takes'} ${who.fatigue} fatigue damage — deck empty!`);
    } else if (who.hand.length < HAND_LIMIT) {
      who.hand.push(who.deck.pop());
    } else {
      const burned = who.deck.pop();
      log(state, `🔥 Hand full — ${CARD_BY_ID[burned].name} burns away.`);
    }
  }
  return events;
}

/** Begin a round: energy grows by one (cap 10), refills, both sides draw, passives tick. */
/**
 * Swap the chosen opening-hand cards back into the deck and draw replacements.
 * One mulligan per duel: the UI confirms once, then startRound begins round 1.
 */
export function applyMulligan(state, side, indices) {
  const who = state[side];
  const chosen = [...new Set(indices)].filter((i) => i >= 0 && i < who.hand.length)
    .sort((a, b) => b - a);
  const returned = chosen.map((i) => who.hand.splice(i, 1)[0]);
  who.deck.push(...returned);
  who.deck = shuffled(state, who.deck);
  drawCards(state, side, returned.length);
  if (returned.length) {
    log(state, `🔀 ${side === 'player' ? 'You swap' : 'Opponent swaps'} ${returned.length} card${returned.length === 1 ? '' : 's'} in the mulligan.`);
  }
  return returned.length;
}

/** Confirm the player's mulligan and open round 1. */
export function confirmMulligan(state, indices) {
  if (state.phase !== 'mulligan') return 0;
  const swapped = applyMulligan(state, 'player', indices);
  startRound(state);
  return swapped;
}

export function startRound(state) {
  state.round += 1;
  state.phase = 'deploy';
  for (const side of ['player', 'opponent']) {
    const who = state[side];
    who.maxEnergy = Math.min(10, 2 + state.round);
    who.energy = who.maxEnergy;
    who.playedElements = [];
    if (state.round > 1) drawCards(state, side, 1);
  }
  const passive = OPPONENTS[state.opponentIndex].passive;
  if ((passive === 'undertow' || passive === 'ascendant') && state.round > 1) {
    state.opponent.heroHp = Math.min(state.opponent.maxHeroHp, state.opponent.heroHp + 1);
    log(state, '🌊 The deep mends your opponent for 1.');
  }
  if (state.round > 1) {
    for (const lane of LANE_ORDER) {
      for (const side of ['player', 'opponent']) {
        for (const unit of state.lanes[lane][side]) {
          if (unit.keywords.includes('growth')) {
            unit.atk += 1; unit.hp += 1; unit.maxHp += 1;
            log(state, `🌱 Growth: ${CARD_BY_ID[unit.cardId].name} grows to ${unit.atk}/${unit.hp}.`);
          }
        }
      }
    }
  }
  log(state, `— Round ${state.round} · energy ${state.player.maxEnergy} —`);
}

/** Why a card cannot be played right now, or null when it can. */
export function playBlocker(state, side, handIndex, lane) {
  const who = state[side];
  const cardId = who.hand[handIndex];
  if (!cardId) return 'No such card.';
  const card = CARD_BY_ID[cardId];
  if (state.winner) return 'The duel is over.';
  if (card.cost > who.energy) return `Needs ${card.cost} energy — you have ${who.energy}.`;
  if (card.type === 'unit' && state.lanes[lane][side].length >= LANE_LIMIT) {
    return `The ${lane} lane is full (${LANE_LIMIT} units).`;
  }
  return null;
}

/** True when playing this card now triggers Resonance (same element already played this round). */
export function resonanceReady(state, side, card) {
  return state[side].playedElements.includes(card.element);
}

function spawnUnit(state, side, card, lane, resonance) {
  const home = lane === card.element;
  const unit = {
    uid: state.nextUid++, cardId: card.id, side, lane, element: card.element,
    atk: card.atk + (home ? 1 : 0) + (resonance ? 1 : 0),
    hp: card.hp, maxHp: card.hp,
    shield: card.keywords.includes('shield'),
    keywords: [...card.keywords], homeBonus: home, resonanceBonus: resonance,
  };
  state.lanes[lane][side].push(unit);
  return unit;
}

function damageUnit(state, unit, amount, events, source) {
  if (amount <= 0 || unit.hp <= 0) return 0;
  if (unit.shield) {
    unit.shield = false;
    events.push({ type: 'shieldPop', uid: unit.uid, lane: unit.lane, side: unit.side });
    log(state, `🛡️ ${CARD_BY_ID[unit.cardId].name}'s shield absorbs the blow.`);
    return 0;
  }
  unit.hp -= amount;
  events.push({ type: 'unitDamage', uid: unit.uid, lane: unit.lane, side: unit.side, amount, source });
  return amount;
}

export function sweepDead(state, events) {
  for (const lane of LANE_ORDER) {
    for (const side of ['player', 'opponent']) {
      const before = state.lanes[lane][side];
      const dead = before.filter((u) => u.hp <= 0);
      for (const unit of dead) {
        events.push({ type: 'unitDeath', uid: unit.uid, lane, side, cardId: unit.cardId });
        state[side].stats.unitsLost += 1;
        log(state, `💀 ${CARD_BY_ID[unit.cardId].name} falls in the ${lane} lane.`);
      }
      state.lanes[lane][side] = before.filter((u) => u.hp > 0);
    }
  }
}

function resolveSpell(state, side, card, lane, resonance, events) {
  const foe = side === 'player' ? 'opponent' : 'player';
  const boost = resonance ? 1 : 0;
  const fx = card.effect;
  if (fx.kind === 'damageLane' || fx.kind === 'damageAll') {
    const lanes = fx.kind === 'damageAll' ? LANE_ORDER : [lane];
    for (const l of lanes) {
      for (const unit of [...state.lanes[l][foe]]) damageUnit(state, unit, fx.amount + boost, events, 'spell');
    }
    if (fx.healHero) healHero(state, side, fx.healHero + boost, events);
  } else if (fx.kind === 'buffLane') {
    for (const unit of state.lanes[lane][side]) {
      unit.atk += fx.atk + boost;
      unit.hp += fx.hp; unit.maxHp += fx.hp;
      events.push({ type: 'buff', uid: unit.uid, lane, side });
    }
  } else if (fx.kind === 'shieldLane') {
    for (const unit of state.lanes[lane][side]) {
      unit.shield = true;
      unit.hp += fx.hp + boost; unit.maxHp += fx.hp + boost;
      events.push({ type: 'buff', uid: unit.uid, lane, side });
    }
  } else if (fx.kind === 'drawCards') {
    events.push(...drawCards(state, side, fx.amount + boost));
  } else if (fx.kind === 'destroyWeakest') {
    const targets = state.lanes[lane][foe];
    if (targets.length) {
      const weakest = [...targets].sort((a, b) => a.hp - b.hp || a.atk - b.atk)[0];
      weakest.hp = 0;
      events.push({ type: 'destroy', uid: weakest.uid, lane, side: foe });
    }
  }
  sweepDead(state, events);
}

export function healHero(state, side, amount, events) {
  const who = state[side];
  const healed = Math.min(amount, who.maxHeroHp - who.heroHp);
  if (healed > 0) {
    who.heroHp += healed;
    events.push({ type: 'heal', side, amount: healed });
    log(state, `💚 ${side === 'player' ? 'You heal' : 'Opponent heals'} ${healed}.`);
  }
}

/**
 * Play the card at `handIndex` into `lane` (spells use the lane as their target).
 * Returns animation events; throws nothing — check playBlocker first.
 */
export function playCard(state, side, handIndex, lane) {
  const events = [];
  const who = state[side];
  const card = CARD_BY_ID[who.hand[handIndex]];
  const resonance = resonanceReady(state, side, card);
  who.hand.splice(handIndex, 1);
  who.energy -= card.cost;
  who.playedElements.push(card.element);
  who.stats.cardsPlayed += 1;
  const label = side === 'player' ? 'You play' : 'Opponent plays';
  events.push({ type: 'play', side, cardId: card.id, lane, resonance });

  if (card.type === 'unit') {
    const unit = spawnUnit(state, side, card, lane, resonance);
    const notes = [];
    if (unit.homeBonus) notes.push('home lane +1⚔');
    if (resonance) notes.push('Resonance +1⚔');
    log(state, `${label} ${card.name} (${unit.atk}/${unit.hp}) in the ${lane} lane${notes.length ? ` — ${notes.join(', ')}` : ''}.`);
    const passive = OPPONENTS[state.opponentIndex].passive;
    if (side === 'opponent' && (passive === 'kindling' || passive === 'ascendant')
        && who.playedElements.length === 1) {
      unit.atk += 1;
      log(state, `🔥 Kindling: ${card.name} gains +1 attack.`);
    }
    if (card.keywords.includes('rally')) {
      for (const ally of state.lanes[lane][side]) {
        if (ally.uid !== unit.uid) { ally.atk += 1; events.push({ type: 'buff', uid: ally.uid, lane, side }); }
      }
      log(state, `📯 Rally: allies in the ${lane} lane gain +1 attack.`);
    }
    if (card.keywords.includes('draw')) events.push(...drawCards(state, side, 1));
    if (card.keywords.includes('mend')) healHero(state, side, 3, events);
  } else {
    log(state, `${label} ${card.name}${resonance ? ' — Resonance empowers it!' : ''}`);
    resolveSpell(state, side, card, lane, resonance, events);
  }
  checkWinner(state);
  return events;
}

/** Set state.winner when a hero has fallen. Simultaneous falls go to the higher hero total. */
export function checkWinner(state) {
  if (state.winner) return state.winner;
  const p = state.player.heroHp;
  const o = state.opponent.heroHp;
  if (p > 0 && o > 0) return null;
  if (p <= 0 && o <= 0) state.winner = p === o ? 'opponent' : (p > o ? 'player' : 'opponent');
  else state.winner = p <= 0 ? 'opponent' : 'player';
  state.phase = 'over';
  log(state, state.winner === 'player' ? '🏆 Victory! The lanes are yours.' : '🌑 Defeat. The tide takes another.');
  return state.winner;
}

/** Deep clone for AI look-ahead (state holds only plain data by design). */
export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}
