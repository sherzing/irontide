// Do bots stay on the floor? Many seeded bot matches on every level, each as long and as full as the one sim-test
// plays, with every bot watched on every tick (scripts/floor.mjs says what counts). Exit code 1 if a match fails.
//   node scripts/floor-test.mjs [seeds=100] [from=1] [level=<id>] [secs=180]
// No browser and no server; 100 seeds on all levels take about three minutes. A failure names its seed:
//   node scripts/floor-test.mjs seeds=1 from=<seed> level=<id>   plays that match again.
import { GameSim, TICK } from '../shared/sim.js';
import { LEVELS, recommendedPlayers } from '../shared/levels/index.js';
import { FLOOR, seeded, watchFloor } from './floor.mjs';

const opt = Object.fromEntries(process.argv.slice(2).map((s) => s.split('=')));
const seeds = +(opt.seeds || 100), from = +(opt.from || 1), secs = +(opt.secs || 180);
let failed = 0;

console.log(`Bots on the floor: ${seeds} seeded matches a level, ${secs} s each. A match fails when a bot stands beside the grid for more than ${FLOOR.stretch} s at a stretch or gets further than ${FLOOR.far} m from it.`);
for (const level of Object.values(LEVELS)) {
  if (opt.level && opt.level !== level.id) continue;
  const rec = recommendedPlayers(level), t0 = performance.now(); let stretch = 0, far = 0, kills = 0; const bad = [];
  for (let s = from; s < from + seeds; s++) {
    const back = seeded(s);
    const sim = new GameSim({ level: level.id, mode: 'dm', fill: rec.max, skill: 'normal', scoreLimit: 1e9 }, { send() {}, broadcast() {} });
    sim.addPlayer(1, 'T');
    const w = watchFloor(sim);
    for (let t = 0; t < 20 * secs && sim.phase === 'play'; t++) { sim.tick(TICK); w.tick(); }
    back();
    stretch = Math.max(stretch, w.stretch); far = Math.max(far, w.far);
    for (const e of sim.ents.values()) kills += e.kills;
    if (!w.ok) { bad.push(s); if (bad.length <= 5) console.log(`  FAIL ${level.id} seed ${s}: ${w.why()}`); }
  }
  failed += bad.length;
  console.log(`  ${bad.length ? 'FAIL' : 'ok  '} ${level.name} with ${rec.max} players: ${bad.length} of ${seeds} matches fail; longest beside the grid ${stretch.toFixed(1)} s, furthest from it ${far.toFixed(2)} m; ${(kills / seeds).toFixed(0)} kills a match (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
}
console.log(failed ? `\n${failed} FAILED` : '\nfloor ok');
process.exit(failed ? 1 : 0);
