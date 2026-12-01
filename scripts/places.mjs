// What the graphics scripts share (cost.mjs, look-test.mjs, rate-test.mjs): starting a match with nobody at the
// controls, the four fixed places of a level, and standing the player at one of them.

import { LEVELS } from '../shared/levels/index.js';

/** Loads the page with a preset and starts a match on `level` with `bots` bots. The training range has no deathmatch: its course is played. */
export async function startMatch(page, base, { preset, level, bots = 9, query = '', loaded = false }) {
  if (!LEVELS[level]) throw new Error(`unknown level ${level} - known: ${Object.keys(LEVELS).join(', ')}`);
  if (!loaded) {                                             // loaded: the caller has opened the page and changed something in it
    await page.goto(`${base}/?q=${preset}${query}`);
    await page.waitForFunction(() => window.__irontide?.engine);
  }
  await page.evaluate((opts) => window.__irontide.playLocal(opts), LEVELS[level].training ? { mode: 'campaign', level } : { mode: 'dm', level, fill: bots + 1, skill: 'normal' });
  await page.waitForFunction(() => window.__irontide.game.me?.alive);
}
export const LEVEL_IDS = Object.keys(LEVELS);

/** Four places: the open floor nearest to each quarter of the level, looking at its middle. */
export const places = (page) => page.evaluate(() => {
  const g = window.__irontide.game, b = g.level.bounds, nav = g.net.sim.nav, out = [];
  const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  for (const [fx, fz] of [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]]) {
    const tx = b.minX + (b.maxX - b.minX) * fx, tz = b.minZ + (b.maxZ - b.minZ) * fz; let best = null, bd = 1e9;
    for (let x = b.minX + 1; x < b.maxX; x += 1) for (let z = b.minZ + 1; z < b.maxZ; z += 1) { const d = (x - tx) ** 2 + (z - tz) ** 2; if (d < bd && nav.walkable(x, z)) { bd = d; best = [x, z]; } }
    if (best) out.push({ x: best[0], z: best[1], yaw: Math.atan2(-(cx - best[0]), -(cz - best[1])) });
  }
  return out;
});

/** Stands the player at a place, unhurt, looking where the place looks. */
export const standAt = (page, v) => page.evaluate((v) => {
  const g = window.__irontide.game, me = g.me; me.hp = 1e9; const e = g.net.sim.ents.get(me.id); if (e) e.hp = 1e9;
  me.pos.set(v.x, (g.level.bounds.groundY || 0) + 0.02, v.z); me.vel.set(0, 0, 0); g.debugInput = { yaw: v.yaw, pitch: -0.03, keys: [] };
}, v);
