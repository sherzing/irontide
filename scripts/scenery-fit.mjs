// Whether a player can walk into scenery that should stop him, no browser:  node scripts/scenery-fit.mjs [levelId ...]
// For every boat standing on land, it builds the hull the way the client draws it (client/src/dressing-town.js),
// walks a player at it from 16 directions against the level's solids, and fails when his eye ends up inside the
// drawn hull. Prints the closest any approach came to the hull.
import { GameSim } from '../shared/sim.js';
import { LEVELS } from '../shared/levels/index.js';

const warn = console.warn; console.warn = () => {};                       // three's ImageBitmapLoader has no createImageBitmap in Node
const { Kit } = await import('../client/src/dressing.js');
const { addTownBuilders } = await import('../client/src/dressing-town.js');
console.warn = warn;
const B = {}; addTownBuilders(B, { rng: () => () => 0.5 });

/** The drawn shape's outline on the ground: the convex hull of its vertices between knee and head height. */
function outline(item) {
  const k = new Kit(); k.sign = () => {};                                  // signs need a canvas
  B[item.type](k, item);
  const pts = [];
  for (const [mat, geos] of k.buckets) {
    if (!['paint', 'matte', 'glass'].includes(mat)) continue;            // the hull and the wheelhouse; timber is chocks, shores and deck
    for (const g of geos) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (a[i + 1] > 0.3 && a[i + 1] < 2) pts.push([a[i], a[i + 2]]); }
  }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));                         // counter-clockwise
}
/** Signed distance from (x, z) to a convex polygon: negative inside. */
function depth(poly, x, z) {
  let inside = true, d = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez;
    if ((ex * (z - az) - ez * (x - ax)) < 0) inside = false;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return inside ? -d : d;
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LEVELS);
let bad = 0;
for (const id of ids) {
  const level = LEVELS[id]; if (!level) { console.error(`no level "${id}": ${Object.keys(LEVELS).join(', ')}`); process.exit(2); }
  const boats = (level.dressing || []).filter((d) => d.type === 'boat' && d.afloat == null);
  if (!boats.length) continue;
  const world = new GameSim({ level: id, mode: 'dm', fill: 0 }, { send() {}, broadcast() {} }).world;
  for (const boat of boats) {
    const poly = outline(boat), reach = (boat.len || 8) / 2 + 1.5;
    let tried = 0, inside = 0, closest = Infinity, worst = null;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a);
      const p = { x: boat.x + ux * reach, y: 0, z: boat.z + uz * reach };
      const v0 = { x: 0, y: 0, z: 0 }; world.moveCharacter(p, v0, 0.05, 1.8, true);
      if (Math.hypot(p.x - boat.x - ux * reach, p.z - boat.z - uz * reach) > 0.01 || depth(poly, p.x, p.z) < 0.5) continue;  // starts in a wall, or too near
      tried++;
      for (let t = 0; t < 40; t++) { const v = { x: -ux * 4.5, y: 0, z: -uz * 4.5 }; p.y = 0; world.moveCharacter(p, v, 0.05, 1.8, true); }
      const d = depth(poly, p.x, p.z);
      if (d < closest) { closest = d; worst = { from: Math.round((a * 180) / Math.PI), x: p.x, z: p.z }; }
      if (d < 0) inside++;
    }
    const name = boat.name || `boat at ${boat.x}, ${boat.z}`, ok = tried > 0 && inside === 0;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} ${name}: ${tried} approaches, ${inside} end with the eye inside the hull;`,
      `closest ${closest.toFixed(2)} m${closest < 0 ? ' inside' : ''} (walking in from ${worst?.from}°, stopped at ${worst?.x.toFixed(1)}, ${worst?.z.toFixed(1)})`);
  }
}
process.exit(bad ? 1 : 0);
