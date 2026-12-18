// Balance simulation: a greedy pilot (skill 0.85) plays full duels against every campaign
// opponent on every difficulty, using the exact rules modules the browser game ships.
// Run: node tools/sim.mjs [gamesPerMatchup]
import { createGame, startRound } from '../game/src/state.js';
import { resolveClash } from '../game/src/combat.js';
import { deployTurn } from '../game/src/ai.js';
import { DIFFICULTIES, OPPONENTS } from '../game/src/campaign.js';

const N = Number(process.argv[2]) || 60;
let failures = 0;

for (const difficulty of Object.keys(DIFFICULTIES)) {
  for (let opponentIndex = 0; opponentIndex < OPPONENTS.length; opponentIndex += 1) {
    let wins = 0;
    let rounds = 0;
    for (let seed = 1; seed <= N; seed += 1) {
      const state = createGame({ opponentIndex, difficulty, seed: seed * 97 + opponentIndex });
      let guard = 0;
      while (!state.winner && guard < 60) {
        guard += 1;
        deployTurn(state, 'player', 0.85);
        if (!state.winner) deployTurn(state, 'opponent', DIFFICULTIES[difficulty].aiSkill);
        if (!state.winner) resolveClash(state);
        if (!state.winner) startRound(state);
      }
      if (!state.winner) failures += 1;
      if (state.winner === 'player') wins += 1;
      rounds += state.round;
    }
    console.log(
      `${difficulty.padEnd(6)} ${OPPONENTS[opponentIndex].name.padEnd(26)} `
      + `greedy-player win ${String(Math.round((wins / N) * 100)).padStart(3)}%  `
      + `avg rounds ${(rounds / N).toFixed(1)}`,
    );
  }
}
console.log(failures === 0 ? `All ${N * 15} simulated duels finished cleanly.` : `${failures} duels failed to finish!`);
process.exitCode = failures === 0 ? 0 : 1;
