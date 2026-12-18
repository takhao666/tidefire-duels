// Tidefire Duels — application wiring: screens, turns, animation sequencing.
//
// Flow of a round: the player deploys (click card, click lane), presses End Turn, the AI
// deploys one card at a time so its plan is readable, then the simultaneous Clash resolves
// with floating damage numbers. Rendering is delegated to render.js; this module owns the
// ui state, the timers, and every data-action / keyboard intent.

import { CARD_BY_ID } from './cards.js';
import { DIFFICULTIES, OPPONENTS } from './campaign.js';
import { confirmMulligan, createGame, playBlocker, playCard, startRound } from './state.js';
import { createDraft, draftPick, draftReroll } from './draft.js';
import { resolveClash } from './combat.js';
import { choosePlay } from './ai.js';
import { renderStage } from './render.js';
import { flashLane, floatText, shake } from './effects.js';
import { isMuted, sfx, toggleMute } from './audio.js';
import { keyIntent } from './input.js';
import { stageShot } from './shots.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const ui = {
  screen: 'title', game: null, opponentIndex: 0, difficulty: 'normal',
  selectedHand: null, busy: false, helpOpen: false, muted: false,
  message: '', campaignProgress: loadProgress(), seed: (Date.now() % 100000) + 1,
  draft: null, draftedDeck: null, codexFilter: 'all', mulliganSel: [],
  clashBanner: false, clashFx: [],
};

function loadProgress() {
  try { return Number(localStorage.getItem('tidefire-progress')) || 0; } catch { return 0; }
}
function saveProgress() {
  try { localStorage.setItem('tidefire-progress', String(ui.campaignProgress)); } catch { /* private mode */ }
}

function render() { renderStage(stage, ui); }
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function startDuel(opponentIndex, playerDeck = null) {
  ui.opponentIndex = opponentIndex;
  ui.seed += 1;
  ui.game = createGame({
    opponentIndex, difficulty: ui.difficulty, seed: ui.seed,
    playerDeck: playerDeck || ui.draftedDeck, mulligan: true,
  });
  ui.screen = 'battle';
  ui.selectedHand = null;
  ui.mulliganSel = [];
  ui.busy = false;
  ui.message = `${OPPONENTS[opponentIndex].name} deploys after you. Their hand is face-up — read it, then commit.`;
  sfx.turn();
  render();
}

function heroEl(side) { return stage.querySelector(`[data-hero="${side}"]`); }
function laneEl(lane) { return stage.querySelector(`[data-lane="${lane}"]`); }
function unitEl(uid) { return stage.querySelector(`[data-uid="${uid}"]`); }

/** Play the floating numbers / shakes / sounds for a batch of rule events. */
function presentEvents(events) {
  for (const event of events) {
    if (event.type === 'unitDamage' || event.type === 'unitHit') {
      floatText(stage, unitEl(event.targetUid ?? event.uid) || laneEl(event.lane), `-${event.amount}`, 'damage');
      shake(unitEl(event.targetUid ?? event.uid));
      sfx.hit();
    } else if (event.type === 'heroHit' || event.type === 'pierce') {
      floatText(stage, heroEl(event.foe), `-${event.amount}`, 'hero-damage');
      shake(heroEl(event.foe));
      sfx.heroHit();
    } else if (event.type === 'shieldPop') {
      floatText(stage, unitEl(event.uid) || laneEl(event.lane), '🛡️ blocked', 'buff');
      sfx.shield();
    } else if (event.type === 'heal') {
      floatText(stage, heroEl(event.side), `+${event.amount} ♥`, 'heal');
      sfx.heal();
    } else if (event.type === 'buff') {
      floatText(stage, unitEl(event.uid), '⬆', 'buff');
    } else if (event.type === 'unitDeath' || event.type === 'venomKill' || event.type === 'destroy') {
      floatText(stage, laneEl(event.lane), '💀', 'damage');
      sfx.death();
    } else if (event.type === 'fatigue') {
      floatText(stage, heroEl(event.side), `-${event.amount} fatigue`, 'hero-damage');
    } else if (event.type === 'bramble') {
      floatText(stage, unitEl(event.uid) || laneEl(event.lane), '-1 🌵', 'damage');
      shake(unitEl(event.uid));
      sfx.hit();
    } else if (event.type === 'thornmail') {
      floatText(stage, unitEl(event.uid) || laneEl(event.lane), '-1 🌵', 'damage');
    }
  }
}

function selectCard(index) {
  if (ui.screen !== 'battle' || ui.busy || !ui.game) return;
  const cardId = ui.game.player.hand[index];
  if (!cardId) return;
  const card = CARD_BY_ID[cardId];
  ui.selectedHand = ui.selectedHand === index ? null : index;
  if (ui.selectedHand !== null) {
    sfx.select();
    ui.message = card.cost > ui.game.player.energy
      ? `${card.name} costs ${card.cost} — you have ${ui.game.player.energy} energy.`
      : `${card.name} selected — click a lane${card.type === 'unit' && card.element ? ` (${card.element} lane = home +1⚔)` : ''}, or press Q/W/E.`;
  }
  render();
}

function playIntoLane(lane) {
  if (ui.screen !== 'battle' || ui.busy || ui.selectedHand === null || ui.game.phase === 'mulligan') return;
  const blocker = playBlocker(ui.game, 'player', ui.selectedHand, lane);
  if (blocker) {
    ui.message = blocker;
    sfx.error();
    render();
    return;
  }
  const card = CARD_BY_ID[ui.game.player.hand[ui.selectedHand]];
  const events = playCard(ui.game, 'player', ui.selectedHand, lane);
  ui.selectedHand = null;
  ui.message = card.type === 'spell' ? `${card.name} resolves in the ${lane} lane.` : `${card.name} takes the ${lane} lane.`;
  render();
  flashLane(laneEl(lane), card.element);
  presentEvents(events.filter((e) => e.type !== 'play'));
  if (card.type === 'spell') sfx.spell(); else sfx.play();
  if (ui.game.winner) finishDuel();
}

async function endTurn() {
  if (ui.screen !== 'battle' || ui.busy || !ui.game || ui.game.winner || ui.game.phase === 'mulligan') return;
  ui.busy = true;
  ui.selectedHand = null;
  const skill = DIFFICULTIES[ui.game.difficulty].aiSkill;
  ui.message = `${OPPONENTS[ui.game.opponentIndex].name} is deploying…`;
  render();
  await sleep(520);

  // The AI deploys one readable card at a time.
  for (let guard = 0; guard < 10 && !ui.game.winner; guard += 1) {
    const play = choosePlay(ui.game, 'opponent', skill);
    if (!play) break;
    const card = CARD_BY_ID[ui.game.opponent.hand[play.handIndex]];
    const events = playCard(ui.game, 'opponent', play.handIndex, play.lane);
    ui.message = `Opponent plays ${card.name} in the ${play.lane} lane.`;
    render();
    flashLane(laneEl(play.lane), card.element);
    presentEvents(events.filter((e) => e.type !== 'play'));
    if (card.type === 'spell') sfx.spell(); else sfx.play();
    await sleep(640);
  }

  if (!ui.game.winner) {
    ui.message = '⚔️ The Clash — every lane strikes at once!';
    ui.clashBanner = true;
    render();
    // Every unit lunges toward the enemy line before damage lands.
    stage.querySelectorAll('.lane-side.foe .unit').forEach((el) => el.classList.add('lunge-down'));
    stage.querySelectorAll('.lane-side.mine .unit').forEach((el) => el.classList.add('lunge-up'));
    stage.querySelector('.battle')?.classList.add('stage-shake');
    sfx.clash();
    await sleep(760);
    ui.clashBanner = false;
    stage.querySelector('.battle')?.classList.remove('stage-shake');
    const events = resolveClash(ui.game);
    render();
    // Stagger the numbers lane by lane so the simultaneity still reads clearly.
    for (const lane of ['ember', 'tide', 'thorn']) {
      const laneEvents = events.filter((e) => e.lane === lane);
      if (laneEvents.length) {
        flashLane(laneEl(lane), lane);
        presentEvents(laneEvents);
        await sleep(560);
      }
    }
    presentEvents(events.filter((e) => !e.lane));
    await sleep(520);
  }

  ui.busy = false;
  if (ui.game.winner) { finishDuel(); return; }
  startRound(ui.game);
  ui.message = `Round ${ui.game.round}: energy ${ui.game.player.maxEnergy}. Read their hand, then deploy.`;
  sfx.turn();
  render();
}

function finishDuel() {
  ui.screen = 'over';
  ui.busy = false;
  if (ui.game.winner === 'player') {
    ui.campaignProgress = Math.max(ui.campaignProgress, ui.game.opponentIndex + 1);
    saveProgress();
    sfx.victory();
  } else {
    sfx.defeat();
  }
  render();
}

const actions = {
  'choose-opponent': (el) => { ui.opponentIndex = Number(el.dataset.index); sfx.select(); render(); },
  'choose-difficulty': (el) => { ui.difficulty = el.dataset.id; sfx.select(); render(); },
  start: () => startDuel(ui.opponentIndex),
  rematch: () => startDuel(ui.game.opponentIndex),
  'next-opponent': () => startDuel(Math.min(OPPONENTS.length - 1, ui.game.opponentIndex + 1)),
  title: () => { ui.screen = 'title'; ui.game = null; ui.selectedHand = null; render(); },
  help: () => { ui.helpOpen = true; render(); },
  'close-help': () => { ui.helpOpen = false; render(); },
  mute: () => { ui.muted = toggleMute(); render(); },
  'select-card': (el) => {
    const cards = [...stage.querySelectorAll('.my-hand .card')];
    const index = cards.indexOf(el);
    if (index >= 0) selectCard(index);
  },
  'play-lane': (el) => playIntoLane(el.dataset.lane),
  'end-turn': () => { endTurn(); },
  noop: () => {},
  'open-draft': () => {
    ui.seed += 1;
    ui.draft = createDraft(ui.seed);
    ui.screen = 'draft';
    sfx.draft();
    render();
  },
  'draft-pick': (el) => {
    const cards = [...stage.querySelectorAll('.draft-offer')];
    const index = cards.indexOf(el);
    if (index < 0 || !ui.draft) return;
    const deck = draftPick(ui.draft, index);
    sfx.draft();
    if (deck) {
      ui.draftedDeck = deck;
      ui.message = 'Draft complete — your 24-card deck is ready.';
      startDuel(ui.opponentIndex, deck);
    } else {
      render();
    }
  },
  'draft-reroll': () => { if (ui.draft && draftReroll(ui.draft)) { sfx.select(); render(); } },
  'open-codex': () => { ui.screen = 'codex'; sfx.select(); render(); },
  'codex-filter': (el) => { ui.codexFilter = el.dataset.id; sfx.select(); render(); },
  'mulligan-toggle': (el) => {
    const cards = [...stage.querySelectorAll('.mulligan-hand .card')];
    const index = cards.indexOf(el);
    if (index < 0) return;
    ui.mulliganSel = ui.mulliganSel.includes(index)
      ? ui.mulliganSel.filter((i) => i !== index)
      : [...ui.mulliganSel, index];
    sfx.select();
    render();
  },
  'mulligan-confirm': () => {
    if (!ui.game || ui.game.phase !== 'mulligan') return;
    confirmMulligan(ui.game, ui.mulliganSel);
    ui.mulliganSel = [];
    ui.message = `Round 1: energy ${ui.game.player.maxEnergy}. Read their hand, then deploy.`;
    sfx.turn();
    render();
  },
};

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = actions[el.dataset.action];
  if (action) action(el, event);
});

addEventListener('keydown', (event) => {
  const intent = keyIntent(event);
  if (!intent) return;
  if (intent.type === 'end-turn') event.preventDefault();
  if (ui.helpOpen) {
    if (intent.type === 'help' || intent.type === 'escape') { ui.helpOpen = false; render(); }
    return;
  }
  if (intent.type === 'help') { ui.helpOpen = true; render(); }
  else if (intent.type === 'mute') { ui.muted = toggleMute(); render(); }
  else if (intent.type === 'escape') { ui.selectedHand = null; render(); }
  else if (intent.type === 'select' && ui.screen === 'draft' && intent.index < 3) {
    const el = stage.querySelectorAll('.draft-offer')[intent.index];
    if (el) actions['draft-pick'](el);
  } else if (intent.type === 'select' && ui.game && ui.game.phase === 'mulligan') {
    const el = stage.querySelectorAll('.mulligan-hand .card')[intent.index];
    if (el) actions['mulligan-toggle'](el);
  } else if (intent.type === 'end-turn' && ui.game && ui.game.phase === 'mulligan') {
    actions['mulligan-confirm']();
  } else if (intent.type === 'select') selectCard(intent.index);
  else if (intent.type === 'lane') playIntoLane(intent.lane);
  else if (intent.type === 'end-turn' && ui.screen === 'battle') endTurn();
});

// Screenshot scenes render one deterministic frame and never start audio or timers.
if (shotName) {
  Object.assign(ui, stageShot(shotName, Number(params.get('seed')) || 7));
  ui.muted = isMuted();
  render();
} else {
  render();
}
