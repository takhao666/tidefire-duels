// Tidefire Duels — the duelist AI (and the greedy pilot the balance sim flies).
//
// The AI plans in the open, exactly like the player: it clones the state, tries every legal
// play, scores the resulting board, and takes the best. Scoring weighs hero health, board
// presence, keyword value, open-lane pressure and lethal. Difficulty is judgement, not
// cheating: weaker tiers sometimes pick a merely-decent play instead of the best one.

import { CARD_BY_ID, LANE_ORDER } from './cards.js';
import { cloneState, playBlocker, playCard, rand } from './state.js';
import { previewHeroDamage } from './combat.js';

const KEYWORD_VALUE = { shield: 1.6, venom: 1.8, pierce: 1.2, rally: 0.8, draw: 1.4, mend: 1.2, drain: 1.5, bramble: 1.1, growth: 1.7 };

function unitValue(unit) {
  let value = unit.atk * 1.25 + unit.hp;
  for (const keyword of unit.keywords) value += KEYWORD_VALUE[keyword] || 0;
  if (unit.shield) value += 1.2;
  if (unit.homeBonus) value += 0.4;
  return value;
}

function boardValue(state, side) {
  let total = 0;
  for (const lane of LANE_ORDER) {
    for (const unit of state.lanes[lane][side]) total += unitValue(unit);
  }
  return total;
}

/** Score a position from `side`'s point of view. Higher is better for that side. */
export function evaluate(state, side) {
  const foe = side === 'player' ? 'opponent' : 'player';
  if (state.winner === side) return 10000;
  if (state.winner === foe) return -10000;
  const incoming = previewHeroDamage(state);
  let score = 0;
  score += (state[side].heroHp - state[foe].heroHp) * 2.6;
  score += boardValue(state, side) - boardValue(state, foe);
  // Open-lane pressure: damage already pointed at heroes this Clash.
  score += incoming[foe] * 1.5 - incoming[side] * 1.5;
  if (incoming[foe] >= state[foe].heroHp) score += 400; // lethal on board
  if (incoming[side] >= state[side].heroHp) score -= 400; // must answer or die
  // Cards in hand are future options; unspent energy is a small waste.
  score += state[side].hand.length * 0.7 - state[foe].hand.length * 0.4;
  score -= state[side].energy * 0.25;
  return score;
}

/** Every legal (handIndex, lane) play for a side right now. */
export function legalPlays(state, side) {
  const plays = [];
  state[side].hand.forEach((cardId, handIndex) => {
    const card = CARD_BY_ID[cardId];
    const lanes = card.type === 'spell' && card.effect.kind === 'drawCards' ? ['ember'] : LANE_ORDER;
    for (const lane of lanes) {
      if (!playBlocker(state, side, handIndex, lane)) plays.push({ handIndex, lane, cardId });
    }
  });
  return plays;
}

/**
 * Pick the next single play for `side`, or null to stop deploying.
 * `skill` in [0,1]: 1 always takes the best-scoring play; lower tiers sometimes settle.
 * The caller applies the play with playCard so animation events stay in one place.
 */
export function choosePlay(state, side, skill) {
  const plays = legalPlays(state, side);
  if (!plays.length) return null;
  const baseline = evaluate(state, side);
  const scored = plays.map((play) => {
    const trial = cloneState(state);
    playCard(trial, side, play.handIndex, play.lane);
    return { ...play, score: evaluate(trial, side) };
  }).sort((a, b) => b.score - a.score);

  const best = scored[0];
  // Stop when nothing improves the position (holding a removal spell is a real decision),
  // unless energy would otherwise rot and a cheap body is available.
  const cheapBody = scored.find((p) => CARD_BY_ID[p.cardId].type === 'unit' && CARD_BY_ID[p.cardId].cost <= 2);
  if (best.score <= baseline + 0.05 && !cheapBody) return null;
  if (best.score <= baseline + 0.05 && cheapBody) return cheapBody;

  if (skill < 1 && rand(state) > skill) {
    const decent = scored.slice(0, Math.min(4, scored.length));
    return decent[Math.floor(rand(state) * decent.length)];
  }
  return best;
}

/** Deploy a whole turn at once (simulation / screenshot staging). Returns all events. */
export function deployTurn(state, side, skill) {
  const events = [];
  for (let guard = 0; guard < 12; guard += 1) {
    const play = choosePlay(state, side, skill);
    if (!play) break;
    events.push(...playCard(state, side, play.handIndex, play.lane));
    if (state.winner) break;
  }
  return events;
}
