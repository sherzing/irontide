// Kills a match of bots, as scripts/sim-test.mjs counts them ("the numbers held"): on each level a deathmatch filled
// to the level's size, regular bots, 180 s, five seeded matches, and their mean.
//   node scripts/bot-kills.mjs <folder with shared/> [easy|real]
// The folder may hold another build's rules: `git archive 60c22a1 shared | tar -x -C <folder>` gives the live game's.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2] || '.'), aim = process.argv[3], at = (f) => pathToFileURL(resolve(dir, f)).href;
const { GameSim, TICK } = await import(at('shared/sim.js')), { LEVELS, recommendedPlayers } = await import(at('shared/levels/index.js'));
const seeded = (seed) => { const real = Math.random; let s = seed >>> 0; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; return () => { Math.random = real; }; };
const out = {}, by = {};
for (const level of Object.values(LEVELS)) {
  const rec = recommendedPlayers(level); let sum = 0; const each = [];
  for (let i = 0; i < 5; i++) {
    const back = seeded(20261202 + i * 7919), m = new GameSim({ level: level.id, mode: 'dm', fill: rec.max, skill: 'normal', scoreLimit: 1e9, ...(aim ? { aim } : {}) }, { send() {}, broadcast() {} }); m.addPlayer(1, 'T');
    for (let t = 0; m.phase === 'play' && t < 20 * 180; t++) m.tick(TICK);
    back();
    const k = [...m.ents.values()].reduce((n, e) => n + e.kills, 0); sum += k; each.push(k);
    for (const e of m.ents.values()) if (e.bot) { const w = (by[e.weapon] ||= { n: 0, k: 0 }); w.n++; w.k += e.kills; }
  }
  out[level.id] = sum / 5; console.log(level.id.padEnd(10), (sum / 5).toFixed(1).padStart(6), ' ', each.join(' '));
}
console.log('kills a bot, by its weapon:', Object.entries(by).map(([k, v]) => `${k} ${(v.k / v.n).toFixed(1)} (${v.n} bots)`).join(', '));
console.log(JSON.stringify(out));
