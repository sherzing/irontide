// Pictures of a level from fixed views, to lay the build before beside the new one when its look changes.
// Run from each build's own folder against that build's server. A level gets its views in VIEWS below.
//   node scripts/level-shots.mjs <url> <out folder> <level> [run=sharp] [size=1710x992@2] [views=all]
// No bots, the clock stopped, the dice loaded: two runs give the same picture. A view that stands in a solid is said.
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { startMatch } from './places.mjs';
const [base, out, level, run = 'sharp', size = '1710x992@2', vw = 'all'] = process.argv.slice(2);
const [wh, scale = '1'] = size.split('@'), [width, height] = wh.split('x').map(Number);
// yaw: 0 looks north (-z), PI/2 west, PI south, -PI/2 east.
const to = (dx, dz) => Math.atan2(-dx, -dz);
const VIEWS = {
  drydock: [
    { x: 16, z: 39, yaw: 0, pitch: 0.06 },                 // 1 from the pier: the quay, the crane, the yard
    { x: 5, z: 18, yaw: Math.PI / 2, pitch: 0.1 },         // 2 along the quay to the ship and the big cranes
    { x: -27, z: 6, yaw: 0, pitch: 0.05 },                 // 3 the container lanes, to the north wall
    { x: 6, z: -4, yaw: to(-1, -0.25), pitch: 0.06 },      // 4 inside the warehouse
    { x: 19, z: -21, yaw: to(0.6, 1), pitch: 0.04 },       // 5 the generator yard, to the office
    { x: 30, z: -9, yaw: to(-1, 0.35), pitch: 0.06 },      // 6 from the east side across the yard to the warehouse
    { x: -20, z: 19.5, yaw: -Math.PI / 2, pitch: 0.04 },   // 7 the quay's edge to the east: pier, sea, breakwater
    { x: 24, z: 20, yaw: Math.PI, pitch: 0.03 },           // 8 out to sea, the far shore
    { x: -26.5, z: -1, yaw: Math.PI / 2, pitch: 0.04 },    // 9 a container close by
    { x: -15.5, z: -9, yaw: -Math.PI / 2, pitch: 0.06 },   // 10 the warehouse's wall close by
    { x: 0, z: 5, yaw: Math.PI, pitch: 0.5 },              // 11 up at the crane
    { x: -8, z: -24.5, yaw: -Math.PI / 2, pitch: 0.06 },   // 12 the lane along the north wall
  ],
};
const views = VIEWS[level]; if (!views) { console.error(`no views for ${level}`); process.exit(2); }
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await launch({ width, height, scale: +scale });
await page.addInitScript(() => { let s = 20261201; Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; });
await startMatch(page, base, { preset: run, level, bots: 0, query: '&dr=0&full=0&trace=0' });
await page.waitForTimeout(2500);
console.log(await page.evaluate(() => {
  const e = window.__irontide.engine, render = e.render.bind(e);
  e.dynamic = false; e.dyn = 1; e.fit();
  e.render = (dt, now) => { e.time = 60 - dt; render(dt, now); };      // the clock stands still
  return `${e.qualityName} at ${e.size.W}x${e.size.H}`;
}));
for (const i of vw === 'all' ? views.map((_, k) => k + 1) : vw.split(',').map(Number)) {
  const v = views[i - 1];
  const ok = await page.evaluate((v) => {
    const g = window.__irontide.game, me = g.me, y = (g.level.bounds.groundY || 0) + 0.02; me.hp = 1e9; const e = g.net.sim.ents.get(me.id); if (e) e.hp = 1e9;
    me.pos.set(v.x, y, v.z); me.vel.set(0, 0, 0); g.debugInput = { yaw: v.yaw, pitch: v.pitch, keys: [] };
    return g.world.canStand(v.x, y, v.z);
  }, v);
  await page.waitForTimeout(+scale > 1 ? 1800 : 2600);
  const info = await page.evaluate(() => { const w = window.__irontide, r = w.engine.renderer.info.render, p = w.game.me.pos; return `${r.calls} calls ${r.triangles} triangles, at ${p.x.toFixed(1)},${p.z.toFixed(1)}`; });
  await page.screenshot({ path: `${out}/${level}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 90 });
  console.log(`view ${i}: ${info}${ok ? '' : ' | STANDS IN A SOLID'}`);
}
console.log('errors:', errors.length);
await browser.close();
