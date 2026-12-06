// What "a bot is off the floor" means, for sim-test and floor-test. Bots walk on the navigation grid (shared/nav.js),
// whose cells keep a margin from every solid. A bot whose route brushes a wall stands beside the grid for a moment,
// and one hung on a corner frees itself within about 3 s: neither is a fault. A fault is a bot that stays beside the
// grid (it stands still there, or cannot get back), or one that is far from it (it walks where no route leads).
// The grid has floors above each other (shared/nav.js): a bot is on it when it is on the cells of the floor it stands on,
// and one in the air is on no floor and is not judged until it lands.
import { TICK } from '../shared/sim.js';

export const FLOOR = { stretch: 5, far: 1.5 };      // s beside the grid at a stretch, m from the grid's edge

/** A seeded Math.random, so that a match repeats. Returns the function that puts the real one back. */
export function seeded(seed) {
  const real = Math.random; let s = seed >>> 0;
  Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return () => { Math.random = real; };
}

/** Watches a match: call tick() after each sim.tick(). stretch: the longest time a bot stood beside the grid, far: the furthest one got from it. */
export function watchFloor(sim) {
  const off = new Map(), w = { stretch: 0, far: 0, at: '', farAt: '', ok: true };
  w.tick = () => {
    for (const e of sim.ents.values()) {
      if (!e.bot || !e.alive || e.ai.mode === 'hold' || e.ai.mode === 'target') { off.delete(e.id); continue; }      // those two stand where the level puts them
      if (!e.grounded) continue;                                 // in the air (a jump, a fall off an edge) it stands on no floor: judged again when it lands
      if (sim.nav.walkable(e.x, e.z, e.y)) { off.delete(e.id); continue; }      // on the grid of the floor it stands on
      const d = (off.get(e.id) || 0) + TICK, here = `bot ${e.id} at ${sim.time.toFixed(0)} s (${e.x.toFixed(1)}, ${e.y.toFixed(1)}, ${e.z.toFixed(1)})`; off.set(e.id, d);
      if (d > w.stretch) { w.stretch = d; w.at = here; }
      const c = sim.nav.center(sim.nav.nearest(e.x, e.z, e.y)), far = Math.max(Math.abs(c.x - e.x), Math.abs(c.z - e.z)) - sim.nav.cell / 2;
      if (far > w.far) { w.far = far; w.farAt = here; }
    }
    w.ok = w.stretch <= FLOOR.stretch && w.far <= FLOOR.far;
  };
  w.say = () => `longest beside the grid ${w.stretch.toFixed(1)} s, furthest from it ${w.far.toFixed(2)} m`;
  w.why = () => [w.stretch > FLOOR.stretch ? `${w.stretch.toFixed(1)} s beside the grid: ${w.at}` : '', w.far > FLOOR.far ? `${w.far.toFixed(2)} m from the grid: ${w.farAt}` : ''].filter(Boolean).join('; ');
  return w;
}
