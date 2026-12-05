// What a level's layout does to a team match, no browser:  node scripts/level-lines.mjs <levelId> ["x,z" ...]
//   - whether one team's spawn points see the other's, and whether anything within 8 m of them does
//   - the longest clear line of sight on the level, and where it runs
//   - metres to walk from each side's nearest spawn point to every pickup, and to any "x,z" given
// A report, not a check: on an open yard the spawn points do see each other.
// On a level of several floors (`floors`) it reports the bases of a mode with bases as well, the longest line on each
// floor and the longest between two floors, and the walks by way of the stairs. A place given as "x,z,y" is on the floor at y.
import { GameSim } from '../shared/sim.js';
import { LEVELS, DEFAULT_LEVEL } from '../shared/levels/index.js';

const [id = DEFAULT_LEVEL, ...extra] = process.argv.slice(2), level = LEVELS[id];
if (!level) { console.error(`no level "${id}": ${Object.keys(LEVELS).join(', ')}`); process.exit(2); }
const sim = new GameSim({ level: id, mode: 'dm', fill: 0 }, { send() {}, broadcast() {} }), nav = sim.nav, EYE = 1.6;
const see = (a, b) => sim.world.los(a.x, (a.y || 0) + EYE, a.z, b.x, (b.y || 0) + EYE, b.z, 'bullet');
const S = level.spawns, T1 = S.team1, T2 = S.team2, F = level.floors, at = (p) => `(${p.x.toFixed(0)}, ${p.z.toFixed(0)}${F ? ' at ' + (p.y || 0).toFixed(0) + ' m' : ''})`;

const floor = []; for (let k = 0; k < nav.open.length; k += 3) floor.push(nav.center(nav.open[k]));      // every third cell: a point each 0.9 m or so
/** What two lists of spawn points of the two sides see of each other, and what the floor within 8 m of them does. */
const sides = (name, A, B, first) => {
  const pairs = A.flatMap((a) => B.filter((b) => see(a, b)).map((b) => [a, b]));
  console.log(`${first ? level.name + ': ' : '  '}${pairs.length} of ${A.length * B.length} pairs of opposing ${name} see each other`, pairs.length ? '- e.g. ' + at(pairs[0][0]) + ' and ' + at(pairs[0][1]) : '');
  const near = (L) => floor.filter((p) => L.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 8 && Math.abs((s.y || 0) - p.y) < 2));      // on the floor the point is on
  const n1 = near(A), n2 = near(B); let base = 0, eg = null;
  for (let i = 0; i < n1.length; i += 2) for (let j = 0; j < n2.length; j += 2) if (see(n1[i], n2[j])) { base++; eg = [n1[i], n2[j]]; }
  console.log(`  the ${F ? 'floor' : 'ground'} within 8 m of the ${name}: ${base} clear lines from one side's to the other's among ${Math.ceil(n1.length / 2) * Math.ceil(n2.length / 2)} tried`, eg ? '- e.g. ' + at(eg[0]) + ' and ' + at(eg[1]) : '');
};
if (S.base1) { sides('places of the two bases', S.base1, S.base2, true); sides('spawn points of team deathmatch', T1, T2, false); } else sides('spawn points', T1, T2, true);

const some = floor.filter((_, i) => i % 4 === 0);
/** The longest clear line among the points for which ok(a, b) holds. */
const longest = (ok) => { let best = 0, line = null; for (let i = 0; i < some.length; i++) for (let j = i + 1; j < some.length; j++) { if (!ok(some[i], some[j])) continue; const d = Math.hypot(some[i].x - some[j].x, some[i].y - some[j].y, some[i].z - some[j].z); if (d > best && see(some[i], some[j])) { best = d; line = [some[i], some[j]]; } } return { best, line }; };
if (!F) { const { best, line } = longest(() => true); console.log(`  longest clear line: ${best.toFixed(0)} m`, line ? `from ${at(line[0])} to ${at(line[1])}` : ''); }
else {
  const on = (p) => F.findIndex((y) => Math.abs(p.y - y) < 0.3);
  for (let f = 0; f < F.length; f++) { const { best, line } = longest((a, b) => on(a) === f && on(b) === f); console.log(`  longest clear line on the floor at ${F[f]} m: ${best.toFixed(0)} m`, line ? `from ${at(line[0])} to ${at(line[1])}` : ''); }
  const { best, line } = longest((a, b) => on(a) >= 0 && on(b) >= 0 && on(a) !== on(b)); console.log(`  longest clear line between two floors: ${best.toFixed(0)} m`, line ? `from ${at(line[0])} to ${at(line[1])}` : '');
}

/** Walking distance to every floor cell from the nearest of the given points (8-connected, no corner cutting). */
function walk(from) {
  const d = new Float32Array(nav.w * nav.h).fill(1e9), N = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  for (const s of from) d[nav.nearest(s.x, s.z)] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) for (let n = 0; n < d.length; n++) {
      const k = pass ? d.length - 1 - n : n; if (!nav.ok[k]) continue;
      const i = k % nav.w, j = (k / nav.w) | 0;
      for (const [di, dj, c] of N) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nav.w || b >= nav.h) continue;
        const m = b * nav.w + a; if (!nav.ok[m] || (di && dj && (!nav.ok[j * nav.w + a] || !nav.ok[b * nav.w + i]))) continue;
        if (d[m] + c * nav.cell < d[k] - 1e-4) { d[k] = d[m] + c * nav.cell; changed = true; }
      }
    }
  }
  return (x, z) => d[nav.nearest(x, z)];
}
const route = (L) => (x, z, y) => { let best = Infinity; for (const s of L) { const p = nav.path(s.x, s.z, x, z, s.y || 0, y || 0); if (!p) continue; let d = 0, c = s; for (const q of p) { d += Math.hypot(q.x - c.x, q.z - c.z); c = q; } best = Math.min(best, d); } return best; };      // by the grid's own routes, stairs and all
const blue = F ? route(S.base1 || T1) : walk(T1), red = F ? route(S.base2 || T2) : walk(T2);
console.log('  metres to walk from the nearest spawn point:      BLUE   RED');
const places = [...level.pickups.filter((p) => F || !p.y).map((p) => [`pickup ${at(p)}`, p.x, p.z, p.y]), ...extra.map((s) => { const [x, z, y = 0] = s.split(',').map(Number); return [`(${x}, ${z})`, x, z, y]; })];
for (const [name, x, z, y] of places) console.log(`    ${name.padEnd(46)} ${blue(x, z, y).toFixed(0).padStart(5)} ${red(x, z, y).toFixed(0).padStart(5)}`);
