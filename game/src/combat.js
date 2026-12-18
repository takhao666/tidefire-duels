// Tidefire Duels — the Clash: simultaneous lane combat.
//
// After both duelists deploy, every unit strikes at once. A unit hits the front enemy unit in
// its lane, or the enemy hero when the lane is open. Damage is computed from a snapshot, so
// a unit slain this Clash still lands its own blow — trades are honest and planning around
// the face-up hands is the whole game. Shield negates one hit, Venom kills anything it
// wounds, Pierce spills excess damage onto the hero, Drain heals the attacker's hero for
// the damage dealt, and Bramble stings the attacker back for 1.

import { CARD_BY_ID, LANE_ORDER } from './cards.js';
import { OPPONENTS } from './campaign.js';
import { checkWinner, log, sweepDead } from './state.js';

/** Preview the hero damage each side would take if the Clash happened right now. */
export function previewHeroDamage(state) {
  const incoming = { player: 0, opponent: 0 };
  for (const lane of LANE_ORDER) {
    for (const side of ['player', 'opponent']) {
      const foe = side === 'player' ? 'opponent' : 'player';
      const defenders = state.lanes[lane][foe];
      for (const unit of state.lanes[lane][side]) {
        if (defenders.length === 0) incoming[foe] += unit.atk;
        else if (unit.keywords.includes('pierce') && !defenders[0].shield) {
          incoming[foe] += Math.max(0, unit.atk - defenders[0].hp);
        }
      }
    }
  }
  return incoming;
}

/** Resolve one Clash. Returns ordered animation events and updates the state in place. */
export function resolveClash(state) {
  const events = [];
  state.phase = 'clash';
  log(state, '⚔️ The Clash! Every lane strikes at once.');

  // Snapshot every attack before any damage lands: simultaneity is the rule.
  const attacks = [];
  for (const lane of LANE_ORDER) {
    for (const side of ['player', 'opponent']) {
      const foe = side === 'player' ? 'opponent' : 'player';
      const defenders = state.lanes[lane][foe];
      for (const unit of state.lanes[lane][side]) {
        attacks.push({
          lane, side, foe, attacker: unit,
          target: defenders.length ? defenders[0] : null,
          amount: unit.atk,
        });
      }
    }
  }

  const heroDamage = { player: 0, opponent: 0 };
  const drainHeal = { player: 0, opponent: 0 };
  const venomStruck = new Set();
  const thornmailHits = [];
  const brambleHits = [];

  for (const hit of attacks) {
    const attackerName = CARD_BY_ID[hit.attacker.cardId].name;
    if (!hit.target) {
      heroDamage[hit.foe] += hit.amount;
      if (hit.attacker.keywords.includes('drain')) drainHeal[hit.side] += hit.amount;
      events.push({
        type: 'heroHit', lane: hit.lane, side: hit.side, foe: hit.foe,
        uid: hit.attacker.uid, amount: hit.amount,
      });
      log(state, `💥 ${attackerName} strikes the ${hit.foe === 'player' ? 'your' : 'enemy'} hero for ${hit.amount}.`);
      if (hit.foe === 'opponent' && OPPONENTS[state.opponentIndex].passive === 'thornmail') {
        thornmailHits.push(hit.attacker);
      }
      continue;
    }
    const target = hit.target;
    if (target.shield) {
      target.shield = false;
      events.push({
        type: 'shieldPop', lane: hit.lane, side: hit.foe, uid: target.uid,
        attackerUid: hit.attacker.uid,
      });
      log(state, `🛡️ ${CARD_BY_ID[target.cardId].name}'s shield absorbs ${attackerName}.`);
      continue;
    }
    const hpBefore = target.hp;
    target.hp -= hit.amount;
    if (hit.attacker.keywords.includes('drain') && hit.amount > 0) {
      drainHeal[hit.side] += Math.min(hit.amount, Math.max(0, hpBefore));
    }
    if (target.keywords.includes('bramble') && hit.amount > 0) brambleHits.push(hit);
    if (hit.attacker.keywords.includes('venom') && hit.amount > 0) venomStruck.add(target.uid);
    events.push({
      type: 'unitHit', lane: hit.lane, side: hit.side, foe: hit.foe,
      uid: hit.attacker.uid, targetUid: target.uid, amount: hit.amount,
    });
    log(state, `⚔️ ${attackerName} hits ${CARD_BY_ID[target.cardId].name} for ${hit.amount}.`);
    if (hit.attacker.keywords.includes('pierce') && hpBefore > 0 && hit.amount > hpBefore) {
      const excess = hit.amount - hpBefore;
      heroDamage[hit.foe] += excess;
      events.push({
        type: 'pierce', lane: hit.lane, side: hit.side, foe: hit.foe,
        uid: hit.attacker.uid, amount: excess,
      });
      log(state, `🏹 Pierce: ${excess} spills onto the ${hit.foe === 'player' ? 'your' : 'enemy'} hero.`);
    }
  }

  // Venom finishes whatever it wounded, however tough.
  for (const lane of LANE_ORDER) {
    for (const side of ['player', 'opponent']) {
      for (const unit of state.lanes[lane][side]) {
        if (venomStruck.has(unit.uid) && unit.hp > 0) {
          unit.hp = 0;
          events.push({ type: 'venomKill', lane, side, uid: unit.uid });
          log(state, `☠️ Venom claims ${CARD_BY_ID[unit.cardId].name}.`);
        }
      }
    }
  }

  // Bramble stings back: 1 damage to each attacker that wounded a brambled unit.
  for (const hit of brambleHits) {
    const attacker = hit.attacker;
    if (attacker.shield) {
      attacker.shield = false;
      events.push({ type: 'shieldPop', lane: hit.lane, side: hit.side, uid: attacker.uid });
      continue;
    }
    attacker.hp -= 1;
    events.push({ type: 'bramble', lane: hit.lane, side: hit.side, uid: attacker.uid, amount: 1 });
    log(state, `🌵 Bramble stings ${CARD_BY_ID[attacker.cardId].name} for 1.`);
  }

  // Sable's thornmail answers hero strikes.
  for (const unit of thornmailHits) {
    if (unit.shield) { unit.shield = false; continue; }
    unit.hp -= 1;
    events.push({ type: 'thornmail', lane: unit.lane, side: 'player', uid: unit.uid, amount: 1 });
    log(state, `🌵 Thornmail pricks ${CARD_BY_ID[unit.cardId].name} for 1.`);
  }

  for (const side of ['player', 'opponent']) {
    if (heroDamage[side] > 0) {
      state[side].heroHp -= heroDamage[side];
      const dealer = side === 'player' ? 'opponent' : 'player';
      state[dealer].stats.damageDealt += heroDamage[side];
    }
  }

  // Drain returns the stolen health to the attacker's hero (never above maximum).
  for (const side of ['player', 'opponent']) {
    if (drainHeal[side] > 0 && state[side].heroHp > 0) {
      const healed = Math.min(drainHeal[side], state[side].maxHeroHp - state[side].heroHp);
      if (healed > 0) {
        state[side].heroHp += healed;
        events.push({ type: 'heal', side, amount: healed, source: 'drain' });
        log(state, `🩸 Drain: ${side === 'player' ? 'you heal' : 'opponent heals'} ${healed}.`);
      }
    }
  }

  sweepDead(state, events);
  checkWinner(state);
  return events;
}
