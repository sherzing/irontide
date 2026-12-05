// The perches of a level: places a player can stand on and a bot cannot come to (docs/sdlc/floors/spec.md).
//   node scripts/perch.mjs [level]      prints them, level by level
// A perch is a place of 1 m² or more where a soldier has room to stand, that is no part of the bots' grid
// (shared/nav.js), and that a jump reaches from the grid: straight from a cell of the grid beside it, or over other
// such places, each no more than a jump higher than the one before (a crate, then the roof of a container). The list
// is a guide for whoever closes a perch off or gives it a way up, not a proof: it looks at heights and at what lies
// within a metre, not at whether a wall stands between.
import { World, PLAYER } from '../shared/collision.js';
import { NavGrid } from '../shared/nav.js';
import { levelColliders } from '../shared/props.js';
import { LEVELS } from '../shared/levels/index.js';

export const PERCH = { area: 1, jump: 1.1, reach: 2 };      // m² from which a place is listed; m a jump gains in height; cells a jump or a step carries sideways

/** [{ x, y, z, area, from, up }] for a level: where (the middle of the place), how large in m², and what it is reached from, how many m higher. */
export function perches(level) {
  const world = new World(levelColliders(level), level.killY), nav = new NavGrid(world, level.bounds, level.navCell, { keepOff: true });
  const off = nav.off, n = off.i.length, w = nav.w, key = (i, j) => j * w + i;
  const at = new Map();                                        // column -> the places to stand there that are off the grid
  // The grid keeps a place on a slab also where something up to 1.1 m high stands on it (a stair's lower steps: the
  // grid asks elsewhere whether a soldier gets onto them). Inside such a thing nobody stands: not a place here.
  const stands = (k) => { const x = nav.minX + (off.i[k] + 0.5) * nav.cell, z = nav.minZ + (off.j[k] + 0.5) * nav.cell; return [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].some(([dx, dz]) => !world.blocked(x + dx, off.y[k], z + dz, PLAYER.height, PLAYER.radius)); };
  for (let k = 0; k < n; k++) { if (!stands(k)) continue; const q = key(off.i[k], off.j[k]); if (at.has(q)) at.get(q).push(k); else at.set(q, [k]); }
  // places: such cells side by side, no more than a step apart in height
  const place = new Int32Array(n).fill(-1), places = [];
  for (let s = 0; s < n; s++) {
    if (place[s] >= 0 || !stands(s)) continue;
    const cells = [], stack = [s]; place[s] = places.length;
    while (stack.length) {
      const k = stack.pop(); cells.push(k);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const m of at.get(key(off.i[k] + di, off.j[k] + dj)) || []) if (place[m] < 0 && Math.abs(off.y[m] - off.y[k]) <= PLAYER.step) { place[m] = places.length; stack.push(m); }
    }
    places.push({ cells, from: null, up: 0 });
  }
  // The heights of the grid's cells in a column.
  const gridAt = (i, j) => {
    const out = []; if (i < 0 || j < 0 || i >= w || j >= nav.h) return out;
    const q = key(i, j); if (nav.ok[q]) out.push(nav.fy[q]);
    for (let c = nav.up[q]; c >= 0; c = nav.upNext[c - nav.n0]) out.push(nav.ey[c - nav.n0]);
    return out;
  };
  // A drop from `from` m onto place cell k counts only when nothing lies between: under a floor above it, the first
  // thing a soldier would land on in that column is the slab he stands on, not the crate a storey below.
  const lands = (k, from) => { const f = world.floorAt(nav.minX + (off.i[k] + 0.5) * nav.cell, from + 0.1, nav.minZ + (off.j[k] + 0.5) * nav.cell, from - off.y[k] + 1); return f !== null && Math.abs(f - off.y[k]) < 0.1; };
  // reached: from the grid first, then from places already reached, until nothing more is
  const R = PERCH.reach, todo = [];
  for (let p = 0; p < places.length; p++) {
    let best = null;
    for (const k of places[p].cells) for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) for (const y of gridAt(off.i[k] + di, off.j[k] + dj)) {
      const up = off.y[k] - y;
      if (up <= PERCH.jump && (!best || up > best.up) && (up > -0.3 || lands(k, y))) best = { up, y };      // from above any height will do: a soldier drops onto it
    }
    if (best) { places[p].from = best.y <= nav.groundY + 0.3 && best.y >= nav.groundY - 0.3 ? 'the ground' : `the floor at ${best.y.toFixed(1)} m`; places[p].up = Math.max(0, best.up); todo.push(p); }
  }
  while (todo.length) {
    const p = todo.pop();
    for (const k of places[p].cells) for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) for (const m of at.get(key(off.i[k] + di, off.j[k] + dj)) || []) {
      const q = place[m];
      if (places[q].from !== null || off.y[m] - off.y[k] > PERCH.jump || (off.y[m] - off.y[k] < -0.3 && !lands(m, off.y[k]))) continue;
      places[q].from = `a place at ${off.y[k].toFixed(1)} m`; places[q].up = Math.max(0, off.y[m] - off.y[k]); todo.push(q);
    }
  }
  const out = [], cell2 = nav.cell * nav.cell;
  for (const p of places) {
    const area = p.cells.length * cell2;
    if (p.from === null || area < PERCH.area) continue;
    let x = 0, z = 0, y = -1e9; for (const k of p.cells) { x += off.i[k]; z += off.j[k]; y = Math.max(y, off.y[k]); }
    const mid = nav.center(key(Math.round(x / p.cells.length), Math.round(z / p.cells.length)));
    out.push({ x: +mid.x.toFixed(1), y: +y.toFixed(2), z: +mid.z.toFixed(1), area: +area.toFixed(1), from: p.from, up: +p.up.toFixed(2) });
  }
  return out.sort((a, b) => a.x - b.x || a.z - b.z || a.y - b.y);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const level of Object.values(LEVELS)) {
    if (process.argv[2] && process.argv[2] !== level.id) continue;
    const list = perches(level), sum = list.reduce((a, p) => a + p.area, 0);
    console.log(`\n${level.name}: ${list.length} perches, ${sum.toFixed(0)} m² in all`);
    for (const p of list) console.log(`  (${String(p.x).padStart(6)}, ${String(p.z).padStart(6)}) ${p.y.toFixed(2).padStart(5)} m up, ${String(p.area).padStart(6)} m², from ${p.from}${p.up > PLAYER.step ? `, a jump of ${p.up.toFixed(2)} m` : p.up > 0 ? `, a step of ${p.up.toFixed(2)} m` : ', a drop'}`);
  }
}
