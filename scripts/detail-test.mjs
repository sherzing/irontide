// A level's detail (client/src/detail.js, client/src/dressing-fine.js), checked without a browser: the scenery of
// every level that has an area with detail is run into the kit, and counted.
//   1. A small thing that breaks the rule is not built and says so: a crate 0.8 m tall on the street's floor.
//   2. Each area holds at least 60 small things of at least 8 kinds.
//   3. Twice the same: two runs put the same triangles in the same places.
//   4. The plain scenery is the same with the detail and without it, and a run without detail holds none of it.
//   5. The detail is within its budget: 0.3 to 1.0 million triangles a level, in at most 16 meshes.
//   7. What lies beyond the edge (FAR) is out of reach, 25 m or more outside the level's bounds, and costs at most
//      60,000 triangles. A level may have this and no area: then 3 and 4 hold for it, and it has no relief.
//   8. A level's fine look (LOOK) replaces keys its light has, or is `bounce` or `shade`; a level without one keeps its
//      light as it is.
// With a build's address it goes on in the browser, on every level that has detail:
//   6. A setting without detail builds none; choosing one with it in the match builds and shows it, as many triangles
//      as counted here; back hides it, and on again shows it; no error on the way.
//   node scripts/detail-test.mjs [url] [list=1]      list=1 prints the small things by kind and the triangles by material
import { createHash } from 'node:crypto';
const warn = console.warn; console.warn = () => {};                 // three says what a browser would have; nothing to act on here
const { collectDressing } = await import('../client/src/dressing.js');
const { AREAS, FAR, LOOK, lightOf, refuse } = await import('../client/src/detail.js');
const levels = await import('../shared/levels/index.js');
console.warn = warn;
const list = process.argv.includes('list=1'), url = process.argv.slice(2).find((a) => a.startsWith('http')), LEVELS = levels.LEVELS;
const counted = {};
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const sum = (map) => [...map].map(([key, geos]) => [key, geos.reduce((n, g) => n + tris(g), 0)]);
const hash = (maps) => {
  const h = createHash('sha256');
  for (const map of maps) for (const [key, geos] of [...map].sort((a, b) => (a[0] < b[0] ? -1 : 1))) { h.update(key); for (const g of geos) h.update(new Uint8Array(g.attributes.position.array.buffer)); }
  return h.digest('hex').slice(0, 16);
};

// ---- 1. the rule
for (const [where, d, ok] of [['low', { y1: 0.8 }, false], ['low', { y1: 0.45 }, true], ['wall', { out: 0.6 }, false], ['wall', { out: 0.3 }, true], ['sill', { out: 0.3, y0: 0.9 }, true], ['sill', { out: 0.3, y0: 0.2 }, false],
  ['overhead', { y0: 2.2 }, false], ['overhead', { y0: 3 }, true], ['floor', { y1: 0.1 }, false], ['low', {}, false]]) {
  if ((refuse(where, d) === null) !== ok) fail(`the rule ${ok ? 'refuses' : 'allows'} a thing ${where} ${JSON.stringify(d)}`);
}

for (const [id, areas] of Object.entries(AREAS)) {
  const level = LEVELS[id];
  if (!level) { fail(`${id}: no such level`); continue; }
  // a thing that breaks the rule, asked of the real kit
  {
    const said = [], err = console.error; console.error = (...a) => said.push(a.join(' '));
    const k = collectDressing([], { fine: true, areas });
    const built = k.small('crate', 'low', { out: 1.5, y0: 0, y1: 0.8 }, () => k.box('timber', areas[0].x0 + 3, 0.4, (areas[0].z0 + areas[0].z1) / 2, 0.8, 0.8, 0.8, '#ffffff'));
    console.error = err;
    if (built || k.fineB.size || k.fineCast.size || k.things.size) fail(`${id}: a crate 0.8 m tall on the floor was built`);
    else if (!said.some((s) => s.includes('crate is not built'))) fail(`${id}: the refused crate said nothing`);
    else console.log(`${id}: refused, as it should be: "${said[0]}"`);
  }
  const run = (opt) => collectDressing(level.dressing, opt), far = FAR[id];
  const plain = run({}), a = run({ fine: true, areas, far }), b = run({ fine: true, areas, far }), only = run({ fine: true, areas, far, only: true });
  // 4
  if (plain.fineB.size || plain.fineCast.size || plain.shades.length || plain.things.size) fail(`${id}: a run without detail holds detail`);
  if (hash([plain.plain]) !== hash([a.plain])) fail(`${id}: the plain scenery differs with the detail on`);
  if (only.plain.size) fail(`${id}: a run for the detail alone kept plain scenery`);
  // 3
  const ha = hash([a.fineB, a.fineCast]), hb = hash([b.fineB, b.fineCast]), ho = hash([only.fineB, only.fineCast]);
  if (ha !== hb || ha !== ho || a.shades.length !== b.shades.length) fail(`${id}: two runs differ (${ha} ${hb} ${ho})`);
  // 2
  const things = [...a.things].sort((x, y) => y[1] - x[1]), count = things.reduce((n, t) => n + t[1], 0);
  if (count < 60 * areas.length || things.length < 8) fail(`${id}: ${count} small things of ${things.length} kinds; 60 of 8 kinds are asked for in each area`);
  // 5
  const cast = sum(a.fineCast), fine = sum(a.fineB), total = [...cast, ...fine].reduce((n, t) => n + t[1], 0), meshes = cast.length + fine.length + (a.shades.length ? 1 : 0);
  if (total < 300000 || total > 1000000) fail(`${id}: ${Math.round(total)} triangles of detail; 0.3 to 1.0 million are asked for`);
  if (meshes > 16) fail(`${id}: ${meshes} meshes of detail; 16 at most`);
  // 7
  if (far) {
    const f = collectDressing([], { fine: true, areas, far }), bd = level.bounds, n = [...f.fineB, ...f.fineCast].reduce((t, [, geos]) => t + geos.reduce((m, g) => m + tris(g), 0), 0);
    let near = Infinity;
    for (const [, geos] of [...f.fineB, ...f.fineCast]) for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) near = Math.min(near, Math.max(bd.minX - p.getX(i), p.getX(i) - bd.maxX, bd.minZ - p.getZ(i), p.getZ(i) - bd.maxZ)); }
    if (near < 25) fail(`${id}: scenery beyond the edge comes within ${near.toFixed(1)} m of the level's bounds; 25 m are asked for`);
    if (n > 60000 || n < 1) fail(`${id}: ${Math.round(n)} triangles beyond the edge; 1 to 60,000 are asked for`);
    console.log(`${id}: beyond the edge ${far.length} things, ${Math.round(n).toLocaleString('en')} triangles, the nearest ${near.toFixed(0)} m outside the bounds`);
  }
  counted[id] = { tris: total + a.shades.length * 8, meshes };
  console.log(`${id}: ${Math.round(total).toLocaleString('en')} triangles of detail in ${meshes} meshes, ${a.shades.length} strips of shade, ${count} small things of ${things.length} kinds, ${a.fronts.length} fronts, ${a.eaves.length} gutters; twice the same (${ha})`);
  if (list) {
    console.log('  small things: ' + things.map(([kind, n]) => `${n} ${kind}`).join(', '));
    console.log('  that cast a shadow: ' + cast.map(([key, n]) => `${key} ${Math.round(n)}`).join(', '));
    console.log('  that cast none:     ' + fine.map(([key, n]) => `${key} ${Math.round(n)}`).join(', '));
    console.log('  plain scenery: ' + Math.round(sum(a.plain).reduce((n, t) => n + t[1], 0)).toLocaleString('en') + ' triangles');
  }
}
// ---- 7 again: a level whose detail is only what lies beyond its edge (no area with relief)
for (const [id, far] of Object.entries(FAR)) {
  if (AREAS[id]) continue;
  const level = LEVELS[id];
  if (!level) { fail(`${id}: scenery beyond the edge of no level`); continue; }
  const run = (opt) => collectDressing(level.dressing, opt);
  const plain = run({}), a = run({ fine: true, far }), b = run({ fine: true, far }), only = run({ fine: true, far, only: true }), none = run({ fine: true });
  if (none.fine || none.fineB.size || none.fineCast.size) fail(`${id}: detail without an area or anything beyond the edge`);
  if (hash([plain.plain]) !== hash([a.plain])) fail(`${id}: the plain scenery differs with the detail on`);
  if (only.plain.size) fail(`${id}: a run for the detail alone kept plain scenery`);
  const ha = hash([a.fineB, a.fineCast]);
  if (ha !== hash([b.fineB, b.fineCast]) || ha !== hash([only.fineB, only.fineCast])) fail(`${id}: two runs differ`);
  if (a.things.size || a.shades.length || a.fronts.length) fail(`${id}: relief or small things without an area`);
  const all = [...a.fineB, ...a.fineCast], n = all.reduce((t, [, geos]) => t + geos.reduce((m, g) => m + tris(g), 0), 0), bd = level.bounds;
  let near = Infinity;
  for (const [, geos] of all) for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) near = Math.min(near, Math.max(bd.minX - p.getX(i), p.getX(i) - bd.maxX, bd.minZ - p.getZ(i), p.getZ(i) - bd.maxZ)); }
  if (near < 25) fail(`${id}: scenery beyond the edge comes within ${near.toFixed(1)} m of the level's bounds; 25 m are asked for`);
  if (n > 60000 || n < 1) fail(`${id}: ${Math.round(n)} triangles beyond the edge; 1 to 60,000 are asked for`);
  if (all.length > 16) fail(`${id}: ${all.length} meshes of detail; 16 at most`);
  counted[id] = { tris: n, meshes: all.length };
  console.log(`${id}: no area with relief; beyond the edge ${far.length} things, ${Math.round(n).toLocaleString('en')} triangles in ${all.length} mesh${all.length === 1 ? "" : "es"}, the nearest ${near.toFixed(0)} m outside the bounds; twice the same (${ha})`);
}
// ---- 8. the light
for (const [id, look] of Object.entries(LOOK)) {
  const level = LEVELS[id];
  if (!level) { fail(`${id}: a look for no level`); continue; }
  const odd = Object.keys(look).filter((key) => key !== 'bounce' && key !== 'shade' && !(key in level.env));
  if (odd.length) fail(`${id}: its look sets what its light does not have: ${odd.join(', ')}`);
  if (lightOf(level).fine !== look || lightOf(level).sunAzimuth !== level.env.sunAzimuth) fail(`${id}: the light it is loaded with does not carry its look`);
}
for (const level of Object.values(LEVELS)) if (!LOOK[level.id] && lightOf(level) !== level.env) fail(`${level.id}: no look, and yet another light`);
console.log(`the fine look: ${Object.keys(LOOK).join(', ')}; ${Object.values(LEVELS).filter((l) => !LOOK[l.id]).length} levels keep their light as it is`);

// ---- 6. in the browser
if (url && !bad) {
  const { launch } = await import('./browser.mjs'), { startMatch } = await import('./places.mjs');
  const { browser, page, errors } = await launch({ width: 1280, height: 720 });
  const choose = async (v) => { await page.evaluate((v) => document.querySelector(`.seg[data-opt="quality"] button[data-v="${v}"]`).click(), v); await page.waitForFunction((v) => window.__irontide.engine.qualityName === v, v); };
  const state = () => page.evaluate(() => {
    const d = window.__irontide.engine.scene.getObjectByName('detail'); let tris = 0;
    d?.traverse((m) => { if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    return { there: !!d, shown: !!d?.visible, meshes: d ? d.children.length : 0, tris };
  });
  for (const id of Object.keys(counted)) try {                         // every level with detail: relief, or only what lies beyond its edge
    const want = async (what, test) => { const s = await state(); if (!test(s)) fail(`${id} in the browser, ${what}: ${JSON.stringify(s)}`); else console.log(`${id} in the browser, ${what}: ok`); };
    await startMatch(page, url, { preset: 'uhd770', level: id, bots: 0, query: '&dr=0&trace=0' });
    await want('started on a setting without detail: none is built', (s) => !s.there);
    await choose('sharp'); await page.waitForFunction(() => window.__irontide.engine.scene.getObjectByName('detail'), null, { timeout: 60000 }); await page.waitForTimeout(1500);
    await want(`a setting with detail chosen: built and shown, ${counted[id].tris} triangles in ${counted[id].meshes} meshes`, (s) => s.shown && s.tris === counted[id].tris && s.meshes === counted[id].meshes);
    await choose('uhd770'); await page.waitForTimeout(1500);
    await want('back on a setting without: hidden', (s) => s.there && !s.shown);
    await choose('high'); await page.waitForTimeout(1500);
    await want('on a setting with detail again: shown', (s) => s.shown && s.tris === counted[id].tris);
    await startMatch(page, url, { preset: 'high', level: id, bots: 0, query: '&dr=0&trace=0' });
    await want('started on a setting with detail: built with the level', (s) => s.shown && s.tris === counted[id].tris);
  } catch (e) { fail(`${id} in the browser: ${String(e).slice(0, 300)}`); }
  if (errors.length) fail(`the page said ${errors.length} errors: ${errors.slice(0, 3).join(' | ').slice(0, 400)}`);
  await browser.close();
}
console.log(bad ? `detail: ${bad} failed` : 'detail ok');
process.exit(bad ? 1 : 0);
