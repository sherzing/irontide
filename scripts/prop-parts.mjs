// Where a prop's model has matter, and whether its `parts` in PROP_DEFS (shared/props.js) say the same.
//   node scripts/prop-parts.mjs [<prop id> ...] [cell=0.04] [quiet=1]
// Needs the models (`npm run assets`). Without an id it takes every prop that names parts.
// It draws the model seen from the front (along z) and from the side (along x), one mark per cell of `cell` metres:
//   #  matter that a part covers        x  matter no part covers: a bullet goes through what the picture shows
//   o  a part with no matter behind it: a bullet stops in what the picture shows as air        .  air
// and prints the share of the model's surface the parts leave out, and how much of each part is matter from the front
// and from the side. It exits 1 when the parts leave out more than LEFT_OUT of the surface or a part is under FILL
// matter in either view. A prop without parts gets its two pictures only: read the parts off them.
import { readFileSync } from 'node:fs';
import { PROP_DEFS } from '../shared/props.js';

const LEFT_OUT = 0.1, FILL = 0.6, GROW = 0.015;      // GROW: metres a part reaches past its box when surface is counted in
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => a.split('=')));
const cell = +(opt.cell || 0.04), quiet = !!opt.quiet;
let ids = args.filter((a) => !a.includes('='));
if (!ids.length) ids = Object.keys(PROP_DEFS).filter((id) => PROP_DEFS[id].parts);

/** The model's surface as points about half a cell apart, in the prop's metres. */
function surface(id, scale) {
  const dir = new URL(`../public/assets/models/${id}/`, import.meta.url), g = JSON.parse(readFileSync(new URL(`${id}.lod.gltf`, dir)));
  const bin = readFileSync(new URL(g.buffers[0].uri, dir)), pts = [];
  for (const mesh of g.meshes) for (const prim of mesh.primitives) {
    const at = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView]; return { a, off: (v.byteOffset || 0) + (a.byteOffset || 0), stride: v.byteStride }; };
    const p = at(prim.attributes.POSITION), ix = at(prim.indices), wide = ix.a.componentType === 5125;
    if (p.a.componentType !== 5126) throw new Error(`${id}: positions are not floats`);
    const P = (i) => { const o = p.off + i * (p.stride || 12); return [bin.readFloatLE(o) * scale, bin.readFloatLE(o + 4) * scale, bin.readFloatLE(o + 8) * scale]; };
    const I = (i) => (wide ? bin.readUInt32LE(ix.off + i * 4) : bin.readUInt16LE(ix.off + i * 2));
    for (let t = 0; t < ix.a.count; t += 3) {
      const [a, b, c] = [P(I(t)), P(I(t + 1)), P(I(t + 2))];
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(...a.map((v, k) => v - b[k])), Math.hypot(...b.map((v, k) => v - c[k])), Math.hypot(...c.map((v, k) => v - a[k]))) / (cell / 2)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; pts.push([a[0] * u + b[0] * v + c[0] * w, a[1] * u + b[1] * v + c[1] * w, a[2] * u + b[2] * v + c[2] * w]); }
    }
  }
  return pts;
}

const inBox = (q, [mn, mx], g = 0) => q[0] >= mn[0] - g && q[0] <= mx[0] + g && q[1] >= mn[1] - g && q[1] <= mx[1] + g && q[2] >= mn[2] - g && q[2] <= mx[2] + g;
let bad = 0;
for (const id of ids) {
  const d = PROP_DEFS[id];
  if (!d) { console.log(`${id}: no such prop`); bad++; continue; }
  const sc = d.scale || 1, pts = surface(id, sc), parts = (d.parts || []).map(([a, b, hides]) => [a.map((v) => v * sc), b.map((v) => v * sc), hides]), mn = [0, 1, 2].map((k) => pts.reduce((m, q) => Math.min(m, q[k]), Infinity)), mx = [0, 1, 2].map((k) => pts.reduce((m, q) => Math.max(m, q[k]), -Infinity));
  console.log(`\n${id}: the model reaches x ${mn[0].toFixed(2)}..${mx[0].toFixed(2)}, y ${mn[1].toFixed(2)}..${mx[1].toFixed(2)}, z ${mn[2].toFixed(2)}..${mx[2].toFixed(2)} m; ${parts.length ? parts.length + ' parts' : 'no parts: one closed box'}`);
  const views = [['front, x from left to right', 0], ['side, z from left to right', 2]].map(([name, k]) => {
    const w = Math.ceil((mx[k] - mn[k]) / cell), h = Math.ceil((mx[1] - mn[1]) / cell), at = (q) => [Math.min(w - 1, Math.floor((q[k] - mn[k]) / cell)), Math.min(h - 1, Math.floor((q[1] - mn[1]) / cell))];
    const matter = new Set(pts.map((q) => at(q).join())), covered = new Set(pts.filter((q) => parts.some((b) => inBox(q, b, GROW))).map((q) => at(q).join()));
    const claimed = new Set();      // cells that lie wholly inside a part's outline in this view
    for (const [a, b] of parts) for (let i = Math.ceil((a[k] - mn[k]) / cell - 0.25); (i + 0.75) * cell + mn[k] <= b[k]; i++) for (let j = Math.ceil((a[1] - mn[1]) / cell - 0.25); (j + 0.75) * cell + mn[1] <= b[1]; j++) if (i >= 0 && j >= 0 && i < w && j < h) claimed.add([i, j].join());
    const rows = [];
    for (let j = h - 1; j >= 0; j--) {
      let s = '';
      for (let i = 0; i < w; i++) { const c = [i, j].join(); s += matter.has(c) ? (!parts.length || covered.has(c) ? '#' : 'x') : claimed.has(c) ? 'o' : '.'; }
      rows.push(`  ${(mn[1] + j * cell).toFixed(2).padStart(6)}  ${s}`);
    }
    return { name, k, rows, share: matter.size / (w * h) };
  });
  if (!quiet) for (const v of views) console.log(`  ${v.name}; a cell is ${cell} m; ${(v.share * 100).toFixed(0)} % of the outline is matter\n${v.rows.join('\n')}`);
  if (!parts.length) continue;
  const out = pts.filter((q) => !parts.some((b) => inBox(q, b, GROW))).length / pts.length;
  console.log(`  surface no part covers: ${(out * 100).toFixed(1)} % (at most ${LEFT_OUT * 100})${out > LEFT_OUT ? '  FAIL' : ''}`); if (out > LEFT_OUT) bad++;
  parts.forEach((b, n) => {
    const own = pts.filter((q) => inBox(q, b, GROW)), fill = [0, 2].map((k) => {
      const w = Math.max(1, Math.round((b[1][k] - b[0][k]) / (cell / 2))), h = Math.max(1, Math.round((b[1][1] - b[0][1]) / (cell / 2)));
      return new Set(own.map((q) => [Math.min(w - 1, Math.max(0, Math.floor((q[k] - b[0][k]) / (cell / 2)))), Math.min(h - 1, Math.max(0, Math.floor((q[1] - b[0][1]) / (cell / 2))))].join())).size / (w * h);
    });
    const low = Math.min(...fill) < FILL; if (low) bad++;
    console.log(`  part ${n + 1} [${b[0].map((v) => v.toFixed(2))}] to [${b[1].map((v) => v.toFixed(2))}]${b[2] === false ? ', hides nobody' : ''}: matter from the front ${(fill[0] * 100).toFixed(0)} %, from the side ${(fill[1] * 100).toFixed(0)} %${low ? '  FAIL' : ''}`);
  });
}
console.log(bad ? `\n${bad} FAILED` : '\nok');
process.exit(bad ? 1 : 0);
