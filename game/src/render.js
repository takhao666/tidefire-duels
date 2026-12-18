// Tidefire Duels — DOM rendering for every screen.
//
// One render function per screen, composed from small pieces (hand card, mini card, unit
// tile, hero panel, lane column). Rendering is a pure function of (ui, game state): main.js
// owns interaction and re-renders after each change, while effects.js layers transient
// animation on top. Buttons carry data-action attributes; main.js delegates all clicks.

import { CARD_BY_ID, CARDS, ELEMENTS, KEYWORD_INFO, LANE_ORDER } from './cards.js';
import { DIFFICULTIES, OPPONENTS, PLAYER_HERO } from './campaign.js';
import { cardArt, portraitArt } from './art.js';
import { emberField } from './effects.js';
import { previewHeroDamage } from './combat.js';
import { resonanceReady } from './state.js';
import { DRAFT_PICKS, draftSummary } from './draft.js';

let artUid = 0;
const nextUid = () => { artUid += 1; return artUid; };

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const KEYWORD_ICON = {
  shield: '🛡️', venom: '☠️', rally: '📯', draw: '🃏', mend: '💚', pierce: '🏹',
  drain: '🩸', bramble: '🌵', growth: '🌱',
};

/** A full hand card: cost gem, art, rules text, keyword chips, attack/health badges. */
export function cardHTML(card, { selected = false, affordable = true, keyHint = null, resonance = false, action = 'select-card', extraClass = '' } = {}) {
  const el = ELEMENTS[card.element];
  const chips = card.keywords.map((k) => `<span class="kw-chip" title="${esc(KEYWORD_INFO[k].text)}">${KEYWORD_ICON[k]} ${KEYWORD_INFO[k].name}</span>`).join('');
  const stats = card.type === 'unit'
    ? `<span class="stat atk" title="Attack">⚔ ${card.atk}</span><span class="stat hp" title="Health">♥ ${card.hp}</span>`
    : '<span class="stat spell-tag">✦ SPELL</span>';
  return `<button type="button" class="card rarity-${card.rarity} element-${card.element}${extraClass ? ` ${extraClass}` : ''}`
    + `${selected ? ' selected' : ''}${affordable ? '' : ' unaffordable'}" `
    + `data-action="${action}" data-card="${card.id}" aria-label="${esc(card.name)}, cost ${card.cost}">`
    + `<span class="card-head"><span class="cost-gem">${card.cost}</span>`
    + `<span class="card-name">${esc(card.name)}</span>`
    + (keyHint ? `<span class="key-hint">${keyHint}</span>` : '')
    + `</span><span class="card-art">${cardArt(card, nextUid())}</span>`
    + `<span class="card-type">${el.icon} ${el.name} ${card.type === 'unit' ? 'Unit' : 'Spell'} · ${card.rarity}</span>`
    + (chips ? `<span class="kw-row">${chips}</span>` : '')
    + `<span class="card-text">${esc(card.type === 'spell' ? card.text : card.flavor)}</span>`
    + (resonance ? '<span class="resonance-tag">✨ Resonance ready +1</span>' : '')
    + `<span class="card-stats">${stats}</span></button>`;
}

/** The opponent's face-up hand: compact but fully readable — cost, name, attack/health. */
export function miniCardHTML(card) {
  const el = ELEMENTS[card.element];
  const stats = card.type === 'unit' ? `⚔${card.atk} ♥${card.hp}` : '✦ spell';
  const kw = card.keywords.map((k) => KEYWORD_ICON[k]).join('');
  return `<div class="mini-card element-${card.element} rarity-${card.rarity}" title="${esc(card.name)} — ${esc(card.text)}">`
    + `<span class="mini-cost">${card.cost}</span>`
    + `<span class="mini-art">${cardArt(card, nextUid())}</span>`
    + `<span class="mini-name">${el.icon} ${esc(card.name)}</span>`
    + `<span class="mini-stats">${stats} ${kw}</span></div>`;
}

/** A unit on the board: art, name, live attack/health, keyword and shield badges. */
export function unitHTML(unit) {
  const card = CARD_BY_ID[unit.cardId];
  const hurt = unit.hp < unit.maxHp;
  const buffed = unit.atk > card.atk;
  const kw = unit.keywords.map((k) => `<span title="${KEYWORD_INFO[k].name}: ${esc(KEYWORD_INFO[k].text)}">${KEYWORD_ICON[k]}</span>`).join('');
  return `<div class="unit element-${unit.element} rarity-${card.rarity}" data-uid="${unit.uid}" `
    + `title="${esc(card.name)} — ${esc(card.text || card.flavor)}">`
    + `<span class="unit-art">${cardArt(card, nextUid())}</span>`
    + (unit.shield ? '<span class="unit-shield" title="Shield: negates the next hit">🛡️</span>' : '')
    + (unit.homeBonus ? '<span class="unit-home" title="Home lane bonus +1 attack">⌂</span>' : '')
    + `<span class="unit-name">${esc(card.name)}</span>`
    + `<span class="unit-kw">${kw}</span>`
    + `<span class="unit-stats"><span class="stat atk${buffed ? ' buffed' : ''}">⚔ ${unit.atk}</span>`
    + `<span class="stat hp${hurt ? ' hurt' : ''}">♥ ${unit.hp}</span></span></div>`;
}

function energyPips(who) {
  let pips = '';
  for (let i = 0; i < who.maxEnergy; i += 1) {
    pips += `<span class="pip${i < who.energy ? ' full' : ''}"></span>`;
  }
  return `<span class="energy" title="Energy ${who.energy}/${who.maxEnergy}">${pips}<b>${who.energy}/${who.maxEnergy}</b></span>`;
}

function heroPanel({ side, name, title, portrait, who, incoming, passiveText }) {
  const danger = incoming >= who.heroHp && incoming > 0;
  return `<div class="hero-panel ${side}" data-hero="${side}">`
    + `<span class="hero-portrait">${portraitArt(portrait, nextUid())}</span>`
    + `<span class="hero-meta"><span class="hero-name">${esc(name)}</span>`
    + `<span class="hero-title">${esc(title)}</span>`
    + (passiveText ? `<span class="hero-passive" title="${esc(passiveText)}">${esc(passiveText)}</span>` : '')
    + `<span class="hero-row"><span class="hero-hp${who.heroHp <= 8 ? ' low' : ''}">♥ ${who.heroHp}<small>/${who.maxHeroHp}</small></span>`
    + `${energyPips(who)}<span class="deck-count" title="Cards left in deck">🂠 ${who.deck.length}</span></span></span>`
    + (incoming > 0
      ? `<span class="incoming${danger ? ' lethal' : ''}" title="Damage pointed at this hero in the coming Clash">${danger ? '☠️ LETHAL ' : '⚔ incoming '}${incoming}</span>`
      : '')
    + '</div>';
}

function laneHTML(state, lane, ui) {
  const el = ELEMENTS[lane];
  const targeting = ui.selectedHand !== null && !ui.busy;
  const foeUnits = state.lanes[lane].opponent.map(unitHTML).join('')
    || '<span class="lane-empty">open lane — strikes the hero</span>';
  const myUnits = state.lanes[lane].player.map(unitHTML).join('')
    || '<span class="lane-empty">deploy here</span>';
  return `<section class="lane element-${lane}${targeting ? ' targetable' : ''}" data-lane="${lane}" `
    + `data-action="play-lane" role="button" aria-label="${el.name} lane">`
    + `<div class="lane-side foe">${foeUnits}</div>`
    + `<div class="lane-banner"><span>${el.icon} ${el.name.toUpperCase()} LANE</span>`
    + `<small>home units +1⚔ · key ${{ ember: 'Q', tide: 'W', thorn: 'E' }[lane]}</small></div>`
    + `<div class="lane-side mine">${myUnits}</div></section>`;
}

function logHTML(state) {
  const lines = state.log.slice(-14).map((line) => `<p>${esc(line)}</p>`).join('');
  return `<aside class="battle-log"><h3>📜 Battle log</h3><div class="log-lines">${lines}</div></aside>`;
}

export function battleHTML(ui) {
  const state = ui.game;
  const opponent = OPPONENTS[state.opponentIndex];
  const incoming = previewHeroDamage(state);
  const foeHand = state.opponent.hand.map((id) => miniCardHTML(CARD_BY_ID[id])).join('')
    || '<span class="hand-empty">hand empty</span>';
  const myHand = state.player.hand.map((id, i) => {
    const card = CARD_BY_ID[id];
    return cardHTML(card, {
      selected: ui.selectedHand === i,
      affordable: card.cost <= state.player.energy && !ui.busy,
      keyHint: i + 1,
      resonance: resonanceReady(state, 'player', card),
    });
  }).join('') || '<span class="hand-empty">hand empty — end the turn to draw</span>';

  return `<div class="battle">`
    + `<header class="top-bar">`
    + heroPanel({
      side: 'opponent', name: opponent.name, title: opponent.title, portrait: opponent.portrait,
      who: state.opponent, incoming: incoming.opponent, passiveText: opponent.passiveText,
    })
    + `<div class="foe-hand-wrap"><span class="foe-hand-label">👁 Opponent hand — face-up, plan around it</span>`
    + `<div class="foe-hand">${foeHand}</div></div>`
    + `<div class="top-controls">`
    + `<button type="button" data-action="help" title="Rules and glossary (H)">❓ Help</button>`
    + `<button type="button" data-action="mute" title="Toggle sound">${ui.muted ? '🔇' : '🔊'}</button>`
    + `<button type="button" data-action="title" title="Back to title">🏠</button>`
    + `<span class="round-badge">Round ${state.round}<small>${esc(DIFFICULTIES[state.difficulty].name)}</small></span>`
    + `</div></header>`
    + `<main class="table"><div class="lanes">${LANE_ORDER.map((lane) => laneHTML(state, lane, ui)).join('')}</div>`
    + `${logHTML(state)}</main>`
    + `<footer class="bottom-bar">`
    + heroPanel({
      side: 'player', name: PLAYER_HERO.name, title: PLAYER_HERO.title, portrait: PLAYER_HERO.portrait,
      who: state.player, incoming: incoming.player,
    })
    + `<div class="my-hand">${myHand}</div>`
    + `<div class="turn-controls">`
    + (ui.message ? `<p class="ui-message">${esc(ui.message)}</p>` : '<p class="ui-message dim">Pick a card, then a lane. Same-element plays Resonate (+1).</p>')
    + `<button type="button" class="end-turn" data-action="end-turn" ${ui.busy ? 'disabled' : ''}>`
    + `${ui.busy ? '⚔️ Clashing…' : '⚔️ End Turn — Clash!'}<small>Space</small></button>`
    + `</div></footer></div>`;
}

export function titleHTML(ui) {
  const featured = ['ember-dragon', 'tide-sovereign', 'thorn-queen']
    .map((id) => cardHTML(CARD_BY_ID[id], {})).join('');
  const roster = OPPONENTS.map((opp, i) => {
    const beaten = ui.campaignProgress > i;
    return `<button type="button" class="opponent-card${ui.opponentIndex === i ? ' chosen' : ''}" `
      + `data-action="choose-opponent" data-index="${i}">`
      + `<span class="opp-portrait">${portraitArt(opp.portrait, nextUid())}</span>`
      + `<span class="opp-meta"><b>${i + 1}. ${esc(opp.name)} ${beaten ? '✅' : ''}</b>`
      + `<small>${esc(opp.title)} · ♥ ${opp.heroHp} · ${ELEMENTS[opp.bias].icon} ${ELEMENTS[opp.bias].name} deck</small>`
      + `<small class="opp-passive">${esc(opp.passiveText)}</small>`
      + `<em>“${esc(opp.quote)}”</em></span></button>`;
  }).join('');
  const difficulties = Object.values(DIFFICULTIES).map((d) => (
    `<button type="button" class="difficulty${ui.difficulty === d.id ? ' chosen' : ''}" `
    + `data-action="choose-difficulty" data-id="${d.id}" title="${esc(d.blurb)}">${d.name}</button>`
  )).join('');

  return `<div class="title-screen">`
    + `<section class="title-left">`
    + `<p class="title-kicker">An open-hand lane battler · ${CARDS.length} cards · 5 duelists</p>`
    + `<h1 class="game-logo"><span class="logo-tide">TIDE</span><span class="logo-fire">FIRE</span> DUELS</h1>`
    + `<p class="title-tagline">Three elemental lanes. Both hands face-up. Every Clash is simultaneous — `
    + `out-plan, out-deploy, and bring the hero down.</p>`
    + `<ul class="feature-list">`
    + `<li>🔥🌊🌿 <b>Home-lane bonus</b> and same-element <b>Resonance</b> combos</li>`
    + `<li>🛡️☠️🩸 Nine keywords: Shield, Venom, Rally, Draw, Mend, Pierce, Drain, Bramble, Growth</li>`
    + `<li>👁 <b>Face-up hands</b> — lethal math is always on the table</li>`
    + `<li>🎴 <b>Draft mode</b> — 12 picks build your own 24-card deck · 🃏 opening <b>mulligan</b></li>`
    + `<li>⌨️ Mouse or keys 1–8 · Q/W/E lanes · Space to clash · H help</li></ul>`
    + `<div class="featured-cards">${featured}</div>`
    + `</section>`
    + `<section class="title-right"><h2>⚔️ Campaign — choose your duelist</h2>`
    + `<div class="roster">${roster}</div>`
    + `<div class="difficulty-row"><span>Difficulty</span>${difficulties}</div>`
    + `<p class="difficulty-blurb">${esc(DIFFICULTIES[ui.difficulty].blurb)}</p>`
    + `<div class="title-actions">`
    + `<button type="button" class="start-duel" data-action="start">⚔️ Start Duel</button>`
    + `<button type="button" class="draft-btn" data-action="open-draft">🎴 Draft a Deck</button>`
    + `<button type="button" class="ghost-btn" data-action="open-codex">📖 Codex · ${CARDS.length}</button>`
    + `<button type="button" class="ghost-btn" data-action="help">❓ How to play</button>`
    + `<button type="button" class="ghost-btn" data-action="mute">${ui.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>`
    + `</div></section></div>`;
}

export function overHTML(ui) {
  const state = ui.game;
  const won = state.winner === 'player';
  const opponent = OPPONENTS[state.opponentIndex];
  const hasNext = state.opponentIndex < OPPONENTS.length - 1;
  const stats = [
    ['Rounds', state.round],
    ['Cards played', state.player.stats.cardsPlayed],
    ['Hero damage dealt', state.player.stats.damageDealt],
    ['Units lost', state.player.stats.unitsLost],
    ['Your hero', `♥ ${Math.max(0, state.player.heroHp)}`],
    [`${opponent.name.split(' ')[0]} hero`, `♥ ${Math.max(0, state.opponent.heroHp)}`],
  ].map(([k, v]) => `<div class="stat-box"><b>${v}</b><small>${esc(k)}</small></div>`).join('');
  return `<div class="over-overlay">${won ? emberField(42, state.seed + 7) : ''}`
    + `<div class="over-panel ${won ? 'victory' : 'defeat'}">`
    + `<p class="over-kicker">${esc(opponent.name)} · ${esc(DIFFICULTIES[state.difficulty].name)} · Round ${state.round}</p>`
    + `<h2>${won ? '🏆 VICTORY!' : '🌑 DEFEAT'}</h2>`
    + `<p class="over-line">${won
      ? `The ${ELEMENTS[opponent.bias].name} lane bows to you. ${hasNext ? 'The next duelist is already shuffling…' : 'You are the Tidefire champion!'}`
      : `“${esc(opponent.quote)}” Study their face-up hand and strike again.`}</p>`
    + `<div class="over-stats">${stats}</div>`
    + `<div class="over-actions">`
    + (won && hasNext ? '<button type="button" class="start-duel" data-action="next-opponent">➡️ Next Duelist</button>' : '')
    + `<button type="button" class="${won && hasNext ? 'ghost-btn' : 'start-duel'}" data-action="rematch">🔁 Rematch</button>`
    + `<button type="button" class="ghost-btn" data-action="title">🏠 Title</button>`
    + `</div></div></div>`;
}

export function helpHTML() {
  const glossary = Object.entries(KEYWORD_INFO).map(([key, info]) => (
    `<li>${KEYWORD_ICON[key]} <b>${info.name}</b> — ${esc(info.text)}</li>`
  )).join('');
  return `<div class="help-overlay" data-action="close-help"><div class="help-panel">`
    + `<h2>❓ How to play Tidefire Duels</h2>`
    + `<div class="help-cols"><div><h3>The duel</h3><ul>`
    + `<li>Both heroes start near <b>30 ♥</b>. Reduce theirs to 0.</li>`
    + `<li>Each round your <b>energy</b> grows by 1 (max 10) and refills; you draw 1 card.</li>`
    + `<li>Deploy units and cast spells into the <b>🔥 Ember</b>, <b>🌊 Tide</b> and <b>🌿 Thorn</b> lanes (max 3 units per lane).</li>`
    + `<li>Press <b>End Turn</b>: the opponent deploys, then the <b>Clash</b> — every unit strikes the front enemy in its lane, or the hero if the lane is open. All damage is simultaneous.</li>`
    + `<li>Hands are <b>face-up</b>: check the ⚔ incoming badges before you commit.</li></ul>`
    + `<h3>Combos</h3><ul>`
    + `<li><b>Home lane:</b> a unit in its own element's lane gains +1⚔.</li>`
    + `<li><b>Resonance:</b> your second card of an element each round gains +1 (attack or effect).</li>`
    + `<li>Empty deck? Drawing deals escalating <b>fatigue</b> damage.</li>`
    + `<li><b>Mulligan:</b> before round 1, swap any opening cards once — your opponent does the same with its priciest cards.</li>`
    + `<li><b>Draft:</b> 12 picks of 1-from-3, each pick adds 2 copies — a 24-card deck of your own design, one reroll included.</li></ul></div>`
    + `<div><h3>Keyword glossary</h3><ul>${glossary}</ul>`
    + `<h3>Controls</h3><ul>`
    + `<li>🖱️ Click a card, then click a lane.</li>`
    + `<li>⌨️ <b>1–8</b> select card · <b>Q/W/E</b> play into Ember/Tide/Thorn · <b>Space</b> end turn · <b>H</b> help · <b>Esc</b> close.</li>`
    + `</ul></div></div>`
    + `<button type="button" class="start-duel" data-action="close-help">Got it — back to the duel</button>`
    + `</div></div>`;
}

/** Render the whole stage for the current ui state. */
/** Draft screen: three face-up offers, the deck taking shape, curve and element split. */
export function draftHTML(ui) {
  const draft = ui.draft;
  const summary = draftSummary(draft);
  const offer = draft.offer.map((id, i) => cardHTML(CARD_BY_ID[id], {
    action: 'draft-pick', keyHint: i + 1, extraClass: 'draft-offer',
  })).join('');
  const picked = draft.picks.map((id) => miniCardHTML(CARD_BY_ID[id])).join('')
    || '<span class="hand-empty">No picks yet — your deck appears here, two copies per pick.</span>';
  const curve = summary.curve.map((n, cost) => (
    `<div class="curve-col"><div class="curve-bar" style="height:${Math.min(64, n * 9)}px"></div>`
    + `<small>${cost === 8 ? '8+' : cost}</small><b>${n || ''}</b></div>`
  )).join('');
  const kw = Object.entries(summary.keywords)
    .map(([k, n]) => `<span class="kw-chip">${KEYWORD_ICON[k]} ${KEYWORD_INFO[k].name} ×${n}</span>`).join(' ');
  return `<div class="draft-screen">`
    + `<header class="draft-head"><div><p class="title-kicker">🎴 Draft mode · build your own deck</p>`
    + `<h2>Pick ${Math.min(draft.picks.length + 1, DRAFT_PICKS)} of ${DRAFT_PICKS} — choose 1, gain 2 copies</h2>`
    + `<p class="draft-sub">Chase an element for home-lane and Resonance bonuses, or splash all three lanes. `
    + `Deck so far: <b>${summary.cards}/24</b> cards · ${summary.units} units · ${summary.spells} spells</p></div>`
    + `<div class="draft-tools"><button type="button" class="ghost-btn" data-action="draft-reroll" ${draft.rerolls ? '' : 'disabled'}>`
    + `🔀 Reroll offer (${draft.rerolls} left)</button>`
    + `<button type="button" class="ghost-btn" data-action="title">🏠 Title</button></div></header>`
    + `<main class="draft-main"><section class="draft-offers">${offer}</section>`
    + `<aside class="draft-side"><h3>Your deck taking shape</h3>`
    + `<div class="element-split">`
    + LANE_ORDER.map((el) => `<span class="split-chip element-${el}">${ELEMENTS[el].icon} ${ELEMENTS[el].name} <b>${summary.elements[el]}</b></span>`).join('')
    + `</div><div class="curve">${curve}</div><p class="curve-label">Mana curve (cost → cards)</p>`
    + `<div class="draft-kw">${kw || '<span class="dim">Keywords you draft will tally here.</span>'}</div>`
    + `<p class="draft-rarity">Common ${summary.rarities.common} · Rare ${summary.rarities.rare} · `
    + `Epic ${summary.rarities.epic} · Legendary ${summary.rarities.legendary}</p></aside></main>`
    + `<footer class="draft-picked"><span class="foe-hand-label">Drafted picks (×2 copies each)</span>`
    + `<div class="picked-row">${picked}</div></footer></div>`;
}

/** Codex: every card in the pool, filterable by element, with the keyword glossary. */
export function codexHTML(ui) {
  const filter = ui.codexFilter || 'all';
  const shown = CARDS.filter((c) => filter === 'all' || c.element === filter);
  const tabs = ['all', ...LANE_ORDER].map((f) => (
    `<button type="button" class="difficulty${filter === f ? ' chosen' : ''}" data-action="codex-filter" data-id="${f}">`
    + `${f === 'all' ? `All ${CARDS.length}` : `${ELEMENTS[f].icon} ${ELEMENTS[f].name}`}</button>`
  )).join('');
  const grid = shown.map((card) => cardHTML(card, { action: 'noop', extraClass: 'codex-card' })).join('');
  const glossary = Object.entries(KEYWORD_INFO).map(([key, info]) => (
    `<span class="kw-chip" title="${esc(info.text)}">${KEYWORD_ICON[key]} ${info.name}</span>`
  )).join(' ');
  return `<div class="codex-screen"><header class="draft-head"><div>`
    + `<p class="title-kicker">📖 Card codex</p><h2>All ${CARDS.length} cards · 9 keywords</h2>`
    + `<p class="draft-sub">${glossary}</p></div>`
    + `<div class="draft-tools">${tabs}<button type="button" class="ghost-btn" data-action="title">🏠 Title</button></div></header>`
    + `<main class="codex-grid">${grid}</main></div>`;
}

/** Opening mulligan overlay: toggle cards to swap, then confirm into round 1. */
export function mulliganHTML(ui) {
  const state = ui.game;
  const hand = state.player.hand.map((id, i) => cardHTML(CARD_BY_ID[id], {
    action: 'mulligan-toggle', keyHint: i + 1,
    selected: (ui.mulliganSel || []).includes(i),
    extraClass: (ui.mulliganSel || []).includes(i) ? 'mulligan-marked' : '',
  })).join('');
  const foe = state.opponent.hand.map((id) => miniCardHTML(CARD_BY_ID[id])).join('');
  const n = (ui.mulliganSel || []).length;
  return `<div class="mulligan-overlay"><div class="mulligan-panel">`
    + `<p class="over-kicker">${esc(OPPONENTS[state.opponentIndex].name)} · opening hand</p>`
    + `<h2>🃏 Mulligan</h2>`
    + `<p class="over-line">Click any cards to swap them back into your deck for fresh draws — once only. `
    + `Their hand is face-up too: <b>${state.opponent.hand.map((id) => esc(CARD_BY_ID[id].name)).join(', ')}</b>.</p>`
    + `<div class="mulligan-foe">${foe}</div>`
    + `<div class="mulligan-hand">${hand}</div>`
    + `<div class="over-actions"><button type="button" class="start-duel" data-action="mulligan-confirm">`
    + `${n ? `🔀 Swap ${n} card${n === 1 ? '' : 's'} & start` : '⚔️ Keep this hand & start'}</button></div>`
    + `</div></div>`;
}

/** The Clash moment: banner plus staged floating numbers (live play animates via effects). */
export function clashFxHTML(ui) {
  if (!ui.clashBanner && !(ui.clashFx || []).length) return '';
  const floats = (ui.clashFx || []).map((fx) => (
    `<div class="float-text static ${fx.className}" style="left:${fx.x}px;top:${fx.y}px">${esc(fx.text)}</div>`
  )).join('');
  return `${ui.clashBanner ? '<div class="clash-banner">⚔️ THE CLASH ⚔️</div>' : ''}${floats}`;
}

export function renderStage(stage, ui) {
  let html = '';
  if (ui.screen === 'title') html = titleHTML(ui);
  else if (ui.screen === 'draft') html = draftHTML(ui);
  else if (ui.screen === 'codex') html = codexHTML(ui);
  else {
    html = battleHTML(ui);
    if (ui.screen === 'over') html += overHTML(ui);
    if (ui.game && ui.game.phase === 'mulligan') html += mulliganHTML(ui);
  }
  html += clashFxHTML(ui);
  if (ui.helpOpen) html += helpHTML();
  stage.innerHTML = html;
  const logLines = stage.querySelector('.log-lines');
  if (logLines) logLines.scrollTop = logLines.scrollHeight;
}
