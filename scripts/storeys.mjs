// What a level of several floors is worth, counted from the grid the bots walk on (shared/nav.js): how much floor
// each storey has, the ways and the openings between each two, and whether a spawn point stands where it should not.
//   node scripts/storeys.mjs [level]      the levels that list `floors` (the heights of their storeys), or one of them
// sim-test holds such a level to what its spec asks (docs/sdlc/highrise-level/spec.md).
import { GameSim } from '../shared/sim.js';
import { PLAYER } from '../shared/collision.js';
import { LEVELS } from '../shared/levels/index.js';

/**
 * near: a cell belongs to a floor when it is within this many m of its height; what lies between two floors is a stair.
 * step: two stair cells side by side belong to one stair when they are no further apart in height than this, m.
 * room: m² from which a hole counts as an opening. edge: m within which a spawn point must have no deadly edge.
 * trap: m² from which a place where a soldier fits and the grid has no cell is listed.
 * run: a player's pace without a sprint, m/s. middle: the middle of a floor is every cell within this many m of the plan's.
 * grid: how far apart, m, the places lie from which a floor's openness is looked at; far: no line is counted longer, m.
 */
export const STOREYS = { near: 0.3, step: 0.75, room: 1, edge: 2, run: 4.6, middle: 4, eye: 1.6, chest: 1.2, trap: 0.25, grid: 2, far: 30 };

/**
 * { floors: [{ y, area, share, sees }], between: [{ from, to, ways: [{ foot, head, sees }], openings: [{ x, z, area }] }],
 *   edgy: [spawn points within STOREYS.edge m of a fall that kills], seen: [pairs of spawn points of the two sides that
 *   see each other], walks: [s from each side's flag stand to the middle of the middle floor],
 *   traps: [places where a soldier fits and the grid has no cell, beside the grid] }
 * `sees`, of a floor: how open it is. From places `grid` m apart, eight ways along the floor at chest height, the mean length in m
 * of the line until something stands in the way or the level ends (no line longer than `far`).
 * A way is a stair a soldier walks both up and down; `sees`: from its head its foot is in sight, and from its foot the head;
 * `wide`: how wide it is half way up, m, as bots walk it (half a metre less than it is built on each side); `box`: the ground it covers.
 */
export function storeyFacts(level) {
  const sim = new GameSim({ level: level.id, mode: 'dm', fill: 0 }, { send() {}, broadcast() {} }), nav = sim.nav, world = sim.world, C = STOREYS;
  const F = level.floors, b0 = level.bounds, cell2 = nav.cell * nav.cell, cells = nav.open.map((k) => { const c = nav.center(k); return { k, x: c.x, y: c.y, z: c.z, i: nav.ci(c.x), j: nav.cj(c.z) }; });
  const floorOf = (y) => F.findIndex((f) => Math.abs(y - f) <= C.near);
  const count = F.map(() => 0); for (const c of cells) { const f = floorOf(c.y); if (f >= 0) count[f]++; }
  const total = count.reduce((a, b) => a + b, 0);
  const len = (from, p) => { if (!p) return Infinity; let d = 0, c = from; for (const q of p) { d += Math.hypot(q.x - c.x, q.z - c.z); c = q; } return d; };
  const between = [];
  for (let f = 0; f < F.length - 1; f++) {
    const a = F[f], b = F[f + 1];
    // ---- ways: the stairs between the two floors, each a patch of cells that touch and climb
    const mid = cells.filter((c) => c.y > a + C.near && c.y < b - C.near), at = new Map();
    for (const c of mid) { const q = c.j * nav.w + c.i; if (at.has(q)) at.get(q).push(c); else at.set(q, [c]); }
    const seen = new Set(), ways = [];
    for (const s of mid) {
      if (seen.has(s)) continue;
      const patch = [], stack = [s]; seen.add(s);
      while (stack.length) {
        const c = stack.pop(); patch.push(c);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) for (const m of at.get((c.j + dj) * nav.w + c.i + di) || []) if (!seen.has(m) && Math.abs(m.y - c.y) <= C.step) { seen.add(m); stack.push(m); }
      }
      // its foot and its head: of its lowest cells and of its highest, the one in the middle of its width (a wide ramp has a row of each)
      const lo = Math.min(...patch.map((c) => c.y)), hi = Math.max(...patch.map((c) => c.y)), ext = (k) => Math.max(...patch.map((c) => c[k])) - Math.min(...patch.map((c) => c[k]));
      const ax = ext('x') > ext('z') ? 'z' : 'x', midAx = (Math.max(...patch.map((c) => c[ax])) + Math.min(...patch.map((c) => c[ax]))) / 2;
      const middle = (row) => row.reduce((p, c) => (Math.abs(c[ax] - midAx) < Math.abs(p[ax] - midAx) ? c : p));
      const foot = middle(patch.filter((c) => c.y <= lo + 0.05)), head = middle(patch.filter((c) => c.y >= hi - 0.05));
      if (foot.y - a > C.step || b - head.y > C.step) continue;                    // it does not reach from one floor to the other
      const direct = Math.hypot(head.x - foot.x, head.z - foot.z) * 2.5 + 4;      // a walk up it, or down it, is about as long as it is
      const up = len(foot, nav.path(foot.x, foot.z, head.x, head.z, foot.y, head.y)), down = len(head, nav.path(head.x, head.z, foot.x, foot.z, head.y, foot.y));
      if (up > direct || down > direct) continue;
      const sees = world.los(head.x, head.y + C.eye, head.z, foot.x, foot.y + C.chest, foot.z) && world.los(foot.x, foot.y + C.eye, foot.z, head.x, head.y + C.chest, head.z);
      // how wide it is half way up: its cells' spread across the way it climbs (a flight runs along x or along z), and the ground it covers
      const alongX = Math.abs(head.x - foot.x) > Math.abs(head.z - foot.z), across = patch.filter((c) => c.y > a + 1 && c.y < b - 1).map((c) => (alongX ? c.z : c.x));
      const wide = across.length ? Math.max(...across) - Math.min(...across) + nav.cell : 0, h = nav.cell / 2;
      const box = { x0: Math.min(...patch.map((c) => c.x)) - h, z0: Math.min(...patch.map((c) => c.z)) - h, x1: Math.max(...patch.map((c) => c.x)) + h, z1: Math.max(...patch.map((c) => c.z)) + h };
      ways.push({ foot: { x: foot.x, y: foot.y, z: foot.z }, head: { x: head.x, y: head.y, z: head.z }, sees, wide, box });
    }
    // ---- openings: where a soldier below, on the floor or low on a stair, has nothing between his eyes and the eyes of one who would stand above him
    const open = new Set();
    for (const c of cells) if (c.y >= a - C.near && c.y < b - 1 && nav.cellIn(c.i, c.j, b, C.near) < 0 && world.los(c.x, c.y + C.eye, c.z, c.x, b + C.eye, c.z)) open.add(c.j * nav.w + c.i);
    const openings = [], done = new Set();
    for (const q of open) {
      if (done.has(q)) continue;
      let n = 0, sx = 0, sz = 0; const stack = [q]; done.add(q);
      while (stack.length) {
        const p = stack.pop(), i = p % nav.w, j = (p / nav.w) | 0; n++; sx += nav.minX + (i + 0.5) * nav.cell; sz += nav.minZ + (j + 0.5) * nav.cell;
        for (const m of [p + 1, p - 1, p + nav.w, p - nav.w]) if (open.has(m) && !done.has(m) && Math.abs((m % nav.w) - i) <= 1) { done.add(m); stack.push(m); }
      }
      if (n * cell2 >= C.room) openings.push({ x: sx / n, z: sz / n, area: n * cell2 });
    }
    between.push({ from: a, to: b, ways, openings });
  }
  // ---- traps: places on a floor where a soldier fits and the grid has no cell, beside the grid. A soldier who steps or
  // falls into one (the slot between a stair and a rail) finds no way out by the grid, and a bot stands there for good.
  const traps = [], Q = 0.25;
  for (const fy of F) {
    const nx = Math.ceil((b0.maxX - b0.minX) / Q), nz = Math.ceil((b0.maxZ - b0.minZ) / Q), spot = new Uint8Array(nx * nz);
    const gridNear = (x, z, r) => { for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (nav.cellIn(nav.ci(x) + di, nav.cj(z) + dj, fy, C.near + 0.2) >= 0) return true; return false; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = b0.minX + (i + 0.5) * Q, z = b0.minZ + (j + 0.5) * Q, fl = world.floorAt(x, fy + 0.6, z, 1);
      if (fl === null || Math.abs(fl - fy) > C.near || gridNear(x, z, 1)) continue;
      let fits = false;      // a slot just a soldier wide holds him only along its middle: looked for a hand to each side of the sample
      for (const dx of [0, -0.1, 0.1]) for (const dz of [0, -0.1, 0.1]) fits ||= !world.blocked(x + dx, fl, z + dz, PLAYER.height, PLAYER.radius);
      if (fits) spot[j * nx + i] = 1;
    }
    const seen = new Uint8Array(nx * nz);
    for (let q = 0; q < spot.length; q++) {
      if (!spot[q] || seen[q]) continue;
      let n = 0, sx = 0, sz = 0, beside = false; const stack = [q]; seen[q] = 1;
      while (stack.length) {
        const p = stack.pop(), i = p % nx, j = (p / nx) | 0, x = b0.minX + (i + 0.5) * Q, z = b0.minZ + (j + 0.5) * Q; n++; sx += x; sz += z; if (gridNear(x, z, 3)) beside = true;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = j + dj; if (a >= 0 && c >= 0 && a < nx && c < nz && spot[c * nx + a] && !seen[c * nx + a]) { seen[c * nx + a] = 1; stack.push(c * nx + a); } }
      }
      if (beside && n * Q * Q >= C.trap) traps.push({ x: sx / n, y: fy, z: sz / n, area: n * Q * Q });
    }
  }
  // ---- spawn points: none where a step back is a fall that kills, none in sight of the other side's
  const S = level.spawns, all = Object.entries(S).flatMap(([list, pts]) => pts.map((p) => ({ list, x: p.x, y: p.y || 0, z: p.z })));
  const deadly = (p) => {
    for (const r of [1, C.edge]) for (let k = 0; k < 16; k++) {
      const x = p.x + Math.sin(k / 16 * 6.2832) * r, z = p.z + Math.cos(k / 16 * 6.2832) * r;
      if (world.floorAt(x, p.y + 0.6, z, p.y - world.killY + 1) === null && world.los(p.x, p.y + 0.5, p.z, x, p.y + 0.5, z, 'solid')) return true;      // nothing to land on, and nothing in the way there
    }
    return false;
  };
  const edgy = all.filter(deadly), seen = [];
  for (const [l1, l2] of [['team1', 'team2'], ['base1', 'base2']]) for (const p of S[l1] || []) for (const q of S[l2] || []) {
    if (world.los(p.x, (p.y || 0) + C.eye, p.z, q.x, (q.y || 0) + C.eye, q.z)) seen.push({ a: { list: l1, x: p.x, y: p.y || 0, z: p.z }, b: { list: l2, x: q.x, y: q.y || 0, z: q.z } });
  }
  // ---- walks: from each side's flag stand to the middle of the middle floor, at a run
  const b = level.bounds, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, my = F[Math.floor((F.length - 1) / 2)];
  const target = cells.filter((c) => Math.abs(c.y - my) <= C.near && Math.hypot(c.x - cx, c.z - cz) <= C.middle);
  const walks = level.flags ? [1, 2].map((t) => { const [x, z, y = b.groundY || 0] = level.flags[t]; let best = Infinity; for (const c of target) best = Math.min(best, len({ x, z }, nav.path(x, z, c.x, c.z, y, c.y))); return best / C.run; }) : [];
  // ---- how open each floor is
  const sees = F.map((fy) => {
    let sum = 0, n = 0;
    for (let x = b0.minX + 1; x < b0.maxX; x += C.grid) for (let z = b0.minZ + 1; z < b0.maxZ; z += C.grid) {
      if (nav.cellIn(nav.ci(x), nav.cj(z), fy, C.near) < 0) continue;
      for (let k = 0; k < 8; k++) {
        const dx = Math.sin(k * Math.PI / 4), dz = Math.cos(k * Math.PI / 4); let d = 0;
        while (d < C.far) { const px = x + dx * (d + 1), pz = z + dz * (d + 1); if (px < b0.minX || px > b0.maxX || pz < b0.minZ || pz > b0.maxZ || !world.los(x, fy + C.chest, z, px, fy + C.chest, pz)) break; d++; }
        sum += d; n++;
      }
    }
    return n ? sum / n : 0;
  });
  return { floors: F.map((y, f) => ({ y, area: count[f] * cell2, share: count[f] / total, sees: sees[f] })), between, edgy, seen, walks, traps };
}
/** The same in a few lines, for a person to read. */
export function storeyLines(level, f) {
  const at = (p) => `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
  return [
    `${level.name}: ` + f.floors.map((s) => `the floor at ${s.y} m ${s.area.toFixed(0)} m² (${Math.round(s.share * 100)}%)`).join(', '),
    ...f.between.map((p) => `  ${p.from} m to ${p.to} m: ${p.ways.length} ways, the widest ${Math.max(0, ...p.ways.map((w) => w.wide)).toFixed(1)} m${p.ways.some((w) => !w.sees) ? ` (${p.ways.filter((w) => !w.sees).length} whose head and foot do not see each other: ${p.ways.filter((w) => !w.sees).map((w) => at(w.foot)).join(' ')})` : ''}, feet at ${p.ways.map((w) => at(w.foot)).join(' ')}; ${p.openings.length} openings, ${p.openings.map((o) => `${o.area.toFixed(0)} m² at ${at(o)}`).join(', ')}`),
    `  spawn points beside a fall that kills: ${f.edgy.length ? f.edgy.map((p) => `${p.list} ${at(p)} at ${p.y} m`).join(', ') : 'none'}; in sight of the other side's: ${f.seen.length ? f.seen.slice(0, 6).map((s) => `${s.a.list} ${at(s.a)} at ${s.a.y} m and ${s.b.list} ${at(s.b)} at ${s.b.y} m`).join(', ') + (f.seen.length > 6 ? ` and ${f.seen.length - 6} more` : '') : 'none'}`,
    `  places where a soldier fits and no bot finds a way: ${f.traps.length ? f.traps.map((p) => `${p.area.toFixed(1)} m² at ${at(p)} on the floor at ${p.y} m`).join(', ') : 'none'}`,
    `  free line along the floor at chest height, on average: ` + f.floors.map((s) => `${s.sees.toFixed(1)} m at ${s.y} m`).join(', '),
    f.walks.length ? `  to the middle of the middle floor at a run: BLUE's stand ${f.walks[0].toFixed(1)} s, RED's ${f.walks[1].toFixed(1)} s` : '',
  ].filter(Boolean);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const id = process.argv[2];
  if (id && !LEVELS[id]) { console.error(`no level "${id}"`); process.exit(2); }
  const list = (id ? [LEVELS[id]] : Object.values(LEVELS)).filter((l) => l.floors);
  if (!list.length) console.log(id ? `${LEVELS[id].name} lists no floors` : 'no level lists floors');
  for (const level of list) for (const line of storeyLines(level, storeyFacts(level))) console.log(line);
}
