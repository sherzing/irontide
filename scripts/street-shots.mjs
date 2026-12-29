// Pictures of Ropewalk from fixed views: six of Market Street (1 to 6) and eight of the rest of the level (7 to 14),
// the same setting with the level's detail hidden ("today") and shown ("new"). Hiding takes the detail's meshes
// away, not the level's fine look (light, walls): for that, run it on the build before and the build after.
// Lies in a build's scripts/ folder when run.
//   node scripts/street-shots.mjs <url> <out folder> [runs=sharp-plain,sharp] [size=1710x992@2] [views=1,2,3,4,5,6]
// No bots, the clock stopped, the dice loaded: two runs give the same picture.
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { startMatch } from './places.mjs';
const [base, out, rn = 'sharp-plain,sharp', size = '1710x992@2', vw = '1,2,3,4,5,6'] = process.argv.slice(2);
const [wh, scale = '1'] = size.split('@'), [width, height] = wh.split('x').map(Number);
const VIEWS = [
  { x: -42.5, z: -1.0, yaw: -Math.PI / 2, pitch: 0.04 },        // 1 from the quay end, down the street
  { x: -18.0, z: -1.0, yaw: Math.PI / 2, pitch: 0.05 },         // 2 from the gate, back to the quay
  { x: -36.0, z: 0.8, yaw: Math.atan2(-6, 4.8), pitch: 0.14 },  // 3 the north fronts, from across
  { x: -28.0, z: -2.8, yaw: Math.atan2(8, -4.8), pitch: 0.14 }, // 4 the south fronts, from across
  { x: -37.5, z: 0.6, yaw: 0, pitch: 0.06 },                    // 5 a front close by
  { x: -39.0, z: -1.0, yaw: -Math.PI / 2, pitch: 0.55 },        // 6 up at the eaves and what hangs across
  ...[[-14, -15, -135, 6],                                      // 7 the square, from its north-west corner
    [8, 12, -7, 18],                                            // 8 from the square north, over the roofs
    [-50, 30, -12, 5],                                          // 9 the quay, looking north
    [-52, -20, 140, 4],                                         // 10 from the quay over the harbour
    [-29, -8, 0, 4],                                            // 11 a lane
    [18, 1, -90, 6],                                            // 12 the street east of the square
    [50, 10, -90, 10],                                          // 13 the goods yard, looking inland
    [-50, -30, 190, 6],                                         // 14 the quay, looking south
  ].map(([x, z, yaw, pitch]) => ({ x, z, yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180 })),
];
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await launch({ width, height, scale: +scale });
await page.addInitScript(() => { let s = 20261201; Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; });
for (const name of rn.split(',')) {
  const [preset, plain] = name.split('-');
  await startMatch(page, base, { preset, level: 'ropewalk', bots: 0, query: '&dr=0&full=0&trace=0' });
  await page.waitForTimeout(2500);
  const said = await page.evaluate((plain) => {
    const e = window.__irontide.engine, render = e.render.bind(e), d = e.scene.getObjectByName('detail');
    e.dynamic = false; e.dyn = 1; e.fit();
    e.render = (dt, now) => { e.time = 60 - dt; render(dt, now); };      // the clock stands still
    if (d && plain) d.visible = false;
    let tris = 0; d?.traverse((m) => { if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    return `${e.size.W}x${e.size.H}, detail: ${d ? `${d.children.length} meshes, ${Math.round(tris)} triangles, ${d.visible ? 'shown' : 'hidden'}` : 'none'}`;
  }, plain === 'plain');
  for (const i of vw.split(',').map(Number)) {
    const v = VIEWS[i - 1];
    await page.evaluate((v) => {
      const g = window.__irontide.game, me = g.me; me.hp = 1e9; const e = g.net.sim.ents.get(me.id); if (e) e.hp = 1e9;
      me.pos.set(v.x, (g.level.bounds.groundY || 0) + 0.02, v.z); me.vel.set(0, 0, 0); g.debugInput = { yaw: v.yaw, pitch: v.pitch, keys: [] };
    }, v);
    await page.waitForTimeout(+scale > 1 ? 1800 : 2600);
    const info = await page.evaluate(() => { const r = window.__irontide.engine.renderer.info.render; return `${r.calls} calls ${r.triangles} triangles`; });
    await page.screenshot({ path: `${out}/street-${i}-${name}.jpg`, type: 'jpeg', quality: 92 });
    console.log(name, 'view', i, info);
  }
  console.log(name, 'drawn', said);
}
console.log('errors:', errors.length, errors.slice(0, 5).join(' | ').slice(0, 600));
await browser.close();
