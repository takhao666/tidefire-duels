# tidefire-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/takhao666/tidefire-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/takhao666/tidefire-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Tidefire Duels** — a complete, original, open-hand lane card battler that runs offline in desktop Chrome with no build step and no network requests.

Three elemental lanes (🔥 Ember, 🌊 Tide, 🌿 Thorn), both hands face-up, and a simultaneous **Clash** every round: every unit strikes the front enemy in its lane, or the hero when the lane is open. Out-plan the duelist across the table — you can see their whole hand, so every lethal calculation is yours to make. **v2** grows the pool to 48 cards and nine keywords, and adds a full **Draft mode**, an opening **mulligan**, a filterable **card codex**, and a staged Clash moment with lunging units, a banner, screen shake and floating combat numbers.

## What's in the game

- **48 original cards** (36 units, 12 spells) across three elements, with rarity frames, layered procedural SVG art (landmarks, particles, gradient creatures), flavour text, and nine fully implemented keywords: **Shield, Venom, Rally, Draw, Mend, Pierce, Drain, Bramble, Growth**.
- **Draft mode**: 12 picks of 1-from-3 (rarity-weighted, one reroll), each pick adds 2 copies — build a 24-card deck around an element, a keyword package, or a curve, with a live element split, mana curve and keyword tally while you draft.
- **Opening mulligan** (both duelists swap once, hands still face-up) and a **card codex** with all 48 cards filterable by element plus the keyword glossary.
- **Home-lane bonus** (+1⚔ in your element's lane) and **Resonance** combos (your second card of an element each round gains +1).
- **5 campaign duelists** with distinct decks and passives (thornmail, kindling, undertow…), plus **3 difficulties** that tune AI judgement, never hidden information.
- **Face-up opponent hand**, live incoming-damage and lethal badges, battle log, floating combat numbers, lane flashes, synthesised WebAudio SFX with mute.
- **Mouse + keyboard** (1–8 select, Q/W/E lanes, Space to clash, H help), rules/glossary overlay, victory/defeat screens with duel stats, rematch / next duelist / title.
- **Deterministic screenshot scenes** (`?shot=title|draft|battle|clash|mulligan|codex|victory|defeat&seed=7`) staged through the real rules.
- **Balance simulation** (`tools/sim.mjs`): a greedy pilot plays full duels against every opponent on every difficulty using the shipped rules modules (900 duels at 60 per matchup, all finish cleanly).
- **Rule self-tests** (`tools/selftest.mjs`): Drain/Bramble/Growth, mulligan and draft legality asserted against the shipped modules.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Any static file server pointed at `game/` works too. To verify the entry bundle and dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/sim.mjs 60
node tools/selftest.mjs
```

## Layout

- `game/` — the static game (HTML/CSS/ES modules, zero dependencies, zero network refs)
  - `game/src/cards.js` card pool · `state.js` rules + mulligan · `combat.js` the Clash · `ai.js` duelist AI · `draft.js` draft mode
  - `campaign.js` opponents/difficulties · `render.js` screens · `art.js` procedural SVG art
  - `effects.js` floating numbers/embers · `audio.js` WebAudio SFX · `input.js` keyboard · `shots.js` screenshot scenes · `main.js` wiring
- `screenshots/` — 1280×720 renders of the title, draft, Clash and victory screens
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the output dir and writes `dossier.json` via `vendor/makefun-game.ts` (unchanged)
- `tools/sim.mjs` — headless balance simulation · `tools/selftest.mjs` — rule self-tests

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
