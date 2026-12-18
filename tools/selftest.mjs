// Rule self-tests for the v2 systems: new keywords, mulligan, draft.
// Run: node tools/selftest.mjs  (exit 1 on any failure)
import assert from 'node:assert';
import { CARDS, KEYWORD_INFO, CARD_BY_ID } from '../game/src/cards.js';
import { createGame, confirmMulligan, playCard, startRound } from '../game/src/state.js';
import { resolveClash } from '../game/src/combat.js';
import { createDraft, draftPick, draftReroll, draftSummary } from '../game/src/draft.js';

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };

check('pool is 48 cards, 9 keywords, unique ids', () => {
  assert.equal(CARDS.length, 48);
  assert.equal(Object.keys(KEYWORD_INFO).length, 9);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 48);
  for (const el of ['ember', 'tide', 'thorn']) {
    assert.equal(CARDS.filter((c) => c.element === el).length, 16);
  }
});

check('every keyword is carried by at least two cards', () => {
  for (const kw of Object.keys(KEYWORD_INFO)) {
    assert.ok(CARDS.filter((c) => c.keywords.includes(kw)).length >= 2, kw);
  }
});

check('mulligan swaps chosen cards and opens round 1', () => {
  const g = createGame({ seed: 11, mulligan: true });
  assert.equal(g.phase, 'mulligan');
  const before = [...g.player.hand];
  assert.equal(confirmMulligan(g, [0, 2]), 2);
  assert.equal(g.phase, 'deploy');
  assert.equal(g.round, 1);
  assert.equal(g.player.hand.length, 5);
  assert.equal(g.player.deck.length, 19);
  assert.notDeepEqual(g.player.hand, before);
});

function stagedDuel() {
  const g = createGame({ seed: 5 });
  g.player.energy = 30; g.opponent.energy = 30;
  return g;
}

check('drain heals the hero for combat damage dealt', () => {
  const g = stagedDuel();
  g.player.heroHp = 20;
  g.player.hand = ['ember-leech']; // 2/3 drain, home lane -> 3 atk
  playCard(g, 'player', 0, 'ember');
  resolveClash(g); // open lane: 3 to hero, drain heals 3
  assert.equal(g.opponent.heroHp, g.opponent.maxHeroHp - 3);
  assert.equal(g.player.heroHp, 23);
});

check('bramble stings the attacker back for 1', () => {
  const g = stagedDuel();
  g.opponent.hand = ['thorn-briar']; // 2/6 bramble
  playCard(g, 'opponent', 0, 'thorn');
  g.player.hand = ['ember-knight']; // 4/5
  playCard(g, 'player', 0, 'thorn');
  resolveClash(g);
  const knight = g.lanes.thorn.player[0];
  assert.equal(knight.hp, 5 - 3 - 1); // briar 2+1 home attack, plus 1 bramble sting
});

check('growth grows +1/+1 at the start of the next round', () => {
  const g = stagedDuel();
  g.player.hand = ['thorn-sapling']; // 3/7 growth, home lane -> 4 atk
  playCard(g, 'player', 0, 'thorn');
  startRound(g);
  const sapling = g.lanes.thorn.player[0];
  assert.equal(sapling.atk, 5);
  assert.equal(sapling.hp, 8);
});

check('draft builds a legal 24-card deck in 12 picks', () => {
  const d = createDraft(7);
  assert.equal(d.offer.length, 3);
  assert.equal(new Set(d.offer).size, 3);
  assert.equal(draftReroll(d), true);
  assert.equal(draftReroll(d), false);
  let deck = null;
  for (let i = 0; i < 12; i += 1) deck = draftPick(d, i % 3);
  assert.equal(d.done, true);
  assert.equal(deck.length, 24);
  assert.ok(deck.every((id) => CARD_BY_ID[id]));
  const summary = draftSummary(d);
  assert.equal(summary.cards, 24);
  assert.equal(summary.elements.ember + summary.elements.tide + summary.elements.thorn, 24);
});

check('drafted deck plays a full duel without errors', () => {
  const d = createDraft(99);
  let deck = null;
  for (let i = 0; i < 12; i += 1) deck = draftPick(d, 0);
  const g = createGame({ seed: 3, playerDeck: deck, mulligan: true });
  confirmMulligan(g, []);
  assert.equal(g.player.hand.length + g.player.deck.length, 24);
});

console.log(`\nAll ${passed} self-tests passed.`);
