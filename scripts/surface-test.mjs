// What lies on a surface, checked in the browser on a level as a player sees it.
//   1. No two faces fight for a pixel. Two faces in one plane, or closer together than the depth buffer tells apart
//      at their distance (0.6 mm at 20 m, 4 mm at 50 m), flicker as the view moves. Every view is drawn twice from
//      the same eye: once as the game draws it, once with every tie in depth decided the other way (nearer-or-equal
//      becomes nearer, and what was drawn first is drawn last). Where the two pictures differ, two faces tie. The
//      views: the level's open floor on a grid, six ways round at each stop, from a standing player's eye.
//   2. A stain ends inside its square: its picture is nothing along the border (levelbuild.js STAIN_EDGE).
// Run it on a machine whose browser draws on a graphics chip: a software renderer keeps depth in more bits and ties less.
//   node scripts/surface-test.mjs <url> [level=ropewalk] [q=sharp] [step=6] [css=1280x720] [out=<folder>] [at=x,z,yaw[,pitch]] [list=1]
//   out: pictures of what it finds, the fighting pixels marked.  at: one view only.  list=1: every view that shows a fight.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './browser.mjs';
import { startMatch } from './places.mjs';
const args = process.argv.slice(2), base = args.find((a) => a.startsWith('http'));
const opt = Object.fromEntries(args.filter((a) => a.includes('=') && !a.startsWith('http')).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]));
if (!base) { console.error('usage: node scripts/surface-test.mjs <url> [level=ropewalk] [q=sharp] [step=6] [css=1280x720] [out=folder] [at=x,z,yaw[,pitch]] [list=1]'); process.exit(2); }
const level = opt.level || 'ropewalk', preset = opt.q || 'sharp', step = +(opt.step || 6), [width, height] = (opt.css || '1280x720').split('x').map(Number);
const MIN = 120;        // fighting pixels in one patch of a view before it counts: fewer is a seam between two faces, a pixel wide

const { browser, page, errors } = await launch({ width, height });
await page.addInitScript(() => { let s = 20261201; Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; });
await startMatch(page, base, { preset, level, bots: 0, query: '&dr=0&full=0&trace=0' });
await page.waitForTimeout(2500);

// ---- in the page: this script draws, the game's loop only moves the player
const size = await page.evaluate(() => {
  const I = window.__irontide, e = I.engine, g = I.game, real = e.render.bind(e);
  e.dynamic = false; e.dyn = 1; e.fit();
  e.render = () => {};
  g.vm.root.visible = false;
  const gl = e.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, dt = 1 / 60;
  const shot = () => { e.time = 60 - dt; real(dt, performance.now()); const px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const order = (a, b) => a.material.id !== b.material.id ? a.material.id - b.material.id : a.z !== b.z ? a.z - b.z : a.id - b.id;
  const sort = (way) => (a, b) => a.groupOrder !== b.groupOrder ? a.groupOrder - b.groupOrder : a.renderOrder !== b.renderOrder ? a.renderOrder - b.renderOrder : way * order(a, b);
  const LESS = 2, LEQUAL = 3;
  const other = (on) => {
    const seen = new Set();
    e.scene.traverse((o) => { for (const m of o.material ? [o.material].flat() : []) if (!seen.has(m) && m.depthTest && m.depthWrite && !m.transparent && m.depthFunc === (on ? LEQUAL : LESS)) { seen.add(m); m.depthFunc = on ? LESS : LEQUAL; } });
    e.renderer.setOpaqueSort(sort(on ? -1 : 1));
  };
  window.__surface = {
    place(v) {
      const me = g.me; me.hp = 1e9; const s = g.net.sim.ents.get(me.id); if (s) s.hp = 1e9;
      me.pos.set(v.x, (g.level.bounds.groundY || 0) + 0.02, v.z); me.vel.set(0, 0, 0); g.debugInput = { yaw: v.yaw * Math.PI / 180, pitch: (v.pitch ?? -6) * Math.PI / 180, keys: [] };
    },
    /** Draws the view both ways and returns the patches where they differ: [{ n, x, y, w, h, at: [x, y, z] | null, far }]. */
    pair(min, picture) {
      shot(); const A = shot(); other(true); shot(); const B = shot(); other(false);
      const C = 16, cw = Math.ceil(W / C), ch = Math.ceil(H / C), cells = new Uint16Array(cw * ch), mark = picture ? new Uint8Array(W * H) : null;
      let all = 0;
      for (let i = 0, p = 0; i < A.length; i += 4, p++) {
        if (Math.abs(A[i] - B[i]) > 24 || Math.abs(A[i + 1] - B[i + 1]) > 24 || Math.abs(A[i + 2] - B[i + 2]) > 24) { all++; cells[(((p / W) | 0) / C | 0) * cw + (((p % W) / C) | 0)]++; if (mark) mark[p] = 1; }
      }
      const out = [], done = new Uint8Array(cw * ch), V3 = e.camera.position.constructor, world = g.net.sim.world;
      for (let c = 0; c < cells.length; c++) {
        if (done[c] || cells[c] < 6) continue;
        let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, top = c; const stack = [c]; done[c] = 1;
        while (stack.length) {
          const k = stack.pop(), cx = k % cw, cy = (k / cw) | 0; n += cells[k]; if (cells[k] > cells[top]) top = k;
          x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = cx + dx, ny = cy + dy, q = ny * cw + nx; if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && !done[q] && cells[q] >= 6) { done[q] = 1; stack.push(q); } }
        }
        if (n < min) continue;
        const tx = ((top % cw) + 0.5) * C, ty = (((top / cw) | 0) + 0.5) * C, o = e.camera.position, d = new V3(tx / W * 2 - 1, ty / H * 2 - 1, 0.5).unproject(e.camera).sub(o).normalize();
        const hit = world.raycast(o.x, o.y, o.z, d.x, d.y, d.z, 400, 'solid');
        out.push({ n, x: x0 * C, y: H - (y1 + 1) * C, w: (x1 - x0 + 1) * C, h: (y1 - y0 + 1) * C, far: hit ? +hit.t.toFixed(1) : null, at: hit ? [o.x + d.x * hit.t, o.y + d.y * hit.t, o.z + d.z * hit.t].map((v) => +v.toFixed(1)) : null });
      }
      let jpg = null;
      if (picture && out.length) {
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c2 = cv.getContext('2d'), im = c2.createImageData(W, H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, t = (y * W + x) * 4, m = mark[(H - 1 - y) * W + x]; im.data[t] = m ? 255 : A[s]; im.data[t + 1] = m ? 0 : A[s + 1]; im.data[t + 2] = m ? 255 : A[s + 2]; im.data[t + 3] = 255; }
        c2.putImageData(im, 0, 0); c2.strokeStyle = '#ff0'; c2.lineWidth = 2; for (const r of out) c2.strokeRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12);
        jpg = cv.toDataURL('image/jpeg', 0.86);
      }
      return { all, out, jpg };
    },
    /** The open floor on a grid. */
    stops(step) {
      const b = g.level.bounds, nav = g.net.sim.nav, out = [];
      for (let x = b.minX + step / 2; x < b.maxX; x += step) for (let z = b.minZ + step / 2; z < b.maxZ; z += step) if (nav.walkable(x, z)) out.push([+x.toFixed(1), +z.toFixed(1)]);
      return out;
    },
    /** A stain's picture: the strongest value along its border, and in its middle. */
    stains() {
      const out = [], seen = new Set();
      e.scene.traverse((o) => {
        const m = o.material; if (!m || m.name !== 'decal:stain' || seen.has(m)) return; seen.add(m);
        const cv = m.map.image, s = cv.width, d = cv.getContext('2d').getImageData(0, 0, s, s).data, rim = Math.round(s / 16); let edge = 0, mid = 0;
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const a = d[(y * s + x) * 4 + 3]; if (x < rim || y < rim || x >= s - rim || y >= s - rim) edge = Math.max(edge, a); else mid = Math.max(mid, a); }
        out.push({ size: s, edge, mid, wrap: m.map.wrapS, rough: m.roughness });
      });
      return out;
    },
  };
  return { W, H };
});

// ---- 2. the stains
let bad = 0;
const stains = await page.evaluate(() => window.__surface.stains());
if (!stains.length) console.log(`${level}: no stain on this level`);
for (const s of stains) {
  const ok = s.edge === 0 && s.mid > 60;
  console.log(`${level}: a stain's picture (${s.size} px) is ${s.edge} of 255 at most along its border and ${s.mid} in the middle, gloss ${(1 - s.rough).toFixed(2)}: ${ok ? 'ok' : 'FAILED - it ends in a straight line'}`);
  if (!ok) bad++;
}

// ---- 1. the views
const stops = opt.at ? [] : await page.evaluate((s) => window.__surface.stops(s), step);
const views = opt.at ? [(([x, z, yaw, pitch]) => ({ x, z, yaw, pitch }))(opt.at.split(',').map(Number))] : stops.flatMap(([x, z]) => [0, 60, 120, 180, 240, 300].map((yaw) => ({ x, z, yaw })));
if (opt.out) mkdirSync(opt.out, { recursive: true });
const found = [];
for (const v of views) {
  await page.evaluate((v) => window.__surface.place(v), v);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const r = await page.evaluate(([min, pic]) => window.__surface.pair(min, pic), [MIN, !!opt.out]);
  for (const p of r.out) found.push({ ...p, v, jpg: r.jpg });
  if (opt.list && r.out.length) console.log(`  from ${v.x},${v.z} looking ${v.yaw}°: ${r.out.map((p) => `${p.n} px${p.at ? ` at ${p.at.join(',')} (${p.far} m)` : ''}`).join('; ')}`);
}
// one place is seen from many stops: keep, for each place, the view that shows most of it
const places = [];
for (const f of found.sort((a, b) => b.n - a.n)) {
  const p = places.find((q) => q.at && f.at && Math.hypot(q.at[0] - f.at[0], q.at[1] - f.at[1], q.at[2] - f.at[2]) < 2.5);
  if (p) p.seen++; else places.push({ ...f, seen: 1 });
}
console.log(`${level} at ${preset}, ${size.W}x${size.H}: ${views.length} views from ${opt.at ? 1 : stops.length} stops, ${places.length} place${places.length === 1 ? '' : 's'} where two faces fight`);
places.forEach((p, i) => {
  console.log(`  ${i + 1}. ${p.at ? `at ${p.at.join(', ')}` : 'at a place the ray finds no wall behind'}: ${p.n} pixels from ${p.v.x},${p.v.z} looking ${p.v.yaw}° (${p.far ?? '?'} m away), seen in ${p.seen} view${p.seen === 1 ? '' : 's'}`);
  if (opt.out && p.jpg && i < 24) writeFileSync(`${opt.out}/${level}-${String(i + 1).padStart(2, '0')}.jpg`, Buffer.from(p.jpg.split(',')[1], 'base64'));
});
if (places.length) bad++;
if (errors.length) { bad++; console.log('errors:', errors.slice(0, 4).join(' | ').slice(0, 500)); }
console.log(bad ? 'surface FAILED' : 'surface ok');
await browser.close();
process.exit(bad ? 1 : 0);
