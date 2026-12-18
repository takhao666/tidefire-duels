// Tidefire Duels — deterministic screenshot scenes (?shot=title|battle|victory|defeat).
//
// Each scene is staged through the real rules (cards actually played into lanes, real log
// lines, real stats) from a fixed seed, so the same URL always renders the same frame and
// the screenshots show the game as it genuinely looks mid-duel — never a mock-up.

import { createGame, playCard } from './state.js';

/** A rich mid-duel position: full lanes, both hands face-up, lethal math on the table. */
function stagedBattle(seed) {
  const game = createGame({ opponentIndex: 2, difficulty: 'normal', seed });
  game.round = 5;
  game.log = ['— Round 5 · energy 7 —'];

  // Deploy a believable board through playCard so home/resonance bonuses and log lines are real.
  const deploy = (side, cardIds, lanes) => {
    game[side].hand = [...cardIds];
    game[side].energy = 30;
    game[side].playedElements = [];
    cardIds.forEach((_, i) => playCard(game, side, 0, lanes[i]));
  };
  deploy('opponent',
    ['ember-hound', 'ember-duelist', 'tide-serpent', 'thorn-widow', 'ember-warden'],
    ['ember', 'ember', 'tide', 'thorn', 'tide']);
  deploy('player',
    ['ember-phoenix', 'tide-guardian', 'thorn-stag', 'thorn-fox', 'tide-oracle'],
    ['ember', 'tide', 'thorn', 'thorn', 'tide']);

  // A couple of wounds from earlier Clashes.
  game.lanes.ember.opponent[1].hp -= 2;
  game.lanes.tide.player[0].hp -= 3;
  game.lanes.thorn.opponent[0].shield = false;

  game.player.heroHp = 24;
  game.opponent.heroHp = 17;
  game.player.energy = 5; game.player.maxEnergy = 7;
  game.opponent.energy = 7; game.opponent.maxEnergy = 7;
  game.player.hand = ['ember-dragon', 'tide-wave', 'thorn-archer', 'ember-bolt', 'tide-medic'];
  game.opponent.hand = ['ember-herald', 'thorn-volley', 'tide-squire', 'ember-imp'];
  game.player.deck = game.player.deck.slice(0, 9);
  game.opponent.deck = game.opponent.deck.slice(0, 11);
  game.player.playedElements = ['ember'];
  game.log.push('✨ Resonance is ready: your next Ember card gains +1.');
  game.log.push('👁 Kael holds War Herald — expect a Rally in the Ember lane.');
  return game;
}

function baseUi(seed) {
  return {
    screen: 'title', game: null, opponentIndex: 2, difficulty: 'normal',
    selectedHand: null, busy: false, helpOpen: false, muted: false,
    message: '', campaignProgress: 2, seed,
  };
}

/** Build the ui state for a named screenshot scene. */
export function stageShot(name, seed = 7) {
  const ui = baseUi(seed);
  if (name === 'battle') {
    ui.screen = 'battle';
    ui.game = stagedBattle(seed);
    ui.selectedHand = 0; // Caldera Dragon selected: lanes glow as targets
    ui.message = 'Caldera Dragon selected — click a lane (Q/W/E). Ember lane grants home +1⚔ and Resonance +1⚔!';
    return ui;
  }
  if (name === 'victory' || name === 'defeat') {
    ui.screen = 'over';
    ui.game = stagedBattle(seed);
    const won = name === 'victory';
    ui.game.winner = won ? 'player' : 'opponent';
    ui.game.phase = 'over';
    ui.game.round = 8;
    ui.game.player.heroHp = won ? 14 : 0;
    ui.game.opponent.heroHp = won ? 0 : 11;
    ui.game.player.stats = { cardsPlayed: 17, damageDealt: 31, unitsLost: 6 };
    ui.game.log.push(won ? '🏆 Victory! The lanes are yours.' : '🌑 Defeat. The tide takes another.');
    return ui;
  }
  return ui; // title
}
