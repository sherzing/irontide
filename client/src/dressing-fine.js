// The detail of a house front, a roof and a street (client/src/detail.js says where and on which settings): what
// stands out from a wall, the shade that belongs to it, and small things nobody can touch. Everything here goes
// through k.detail, k.small or k.shade, so a setting without detail builds none of it, and it draws its dice from
// seeds of its own: the plain front is the same with it and without.
// In a front's frame x runs along the wall, y is up and z points out of the wall into the street.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const rad = THREE.MathUtils.degToRad, PI = Math.PI;
const STONE = '#cfc8b8', IRON = '#2c3033', BRASS = '#b8963a', SOIL = '#3a2c20', PIPE = '#4a4d4f';
const LEAF = ['#4f7a3a', '#5d8a44', '#3f6a34', '#6a9450'], BLOOM = [['#c8323a', '#e0565c'], ['#e9e2d2', '#f2c84a'], ['#7a4fa8', '#c9a6e0'], ['#e07a2c', '#f0b040'], ['#d86a8c', '#f0e8ea']];
const CLOTH = ['#e9e6dc', '#dfe6ea', '#b7c8d6', '#c98d7a', '#d8c9a0', '#8fa58c', '#f0ece2'];
/** A colour made darker or lighter by f: what the kit takes instead of a colour's name. */
const tone = (hex, f) => { const c = new THREE.Color(hex); return [c.r * f, c.g * f, c.b * f]; };

/** A block with rounded edges, which catch the light; its texture runs in metres like a kit box's. seg 1: 108 triangles, 2: 300. */
function mould(k, mat, x, y, z, sx, sy, sz, color, r = 0.012, seg = 1, rx = 0, ry = 0, rz = 0) {
  const g = new RoundedBoxGeometry(sx, sy, sz, seg, Math.min(r, sx / 2.05, sy / 2.05, sz / 2.05)), P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv;
  const ox = (x * 0.37 + z * 0.61) % 1, oy = (y * 0.53) % 1;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
    uv.setXY(i, (nx >= ny && nx >= nz ? P.getZ(i) : P.getX(i)) / 2.2 + ox, (ny > nx && ny >= nz ? P.getZ(i) : P.getY(i)) / 2.2 + oy);
  }
  k.put(mat, g, color, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
}

/** Plants in a box, a pot or a basket: clumps of leaves with flowers among them, along x from x0 to x1 at height y. */
function plants(k, R, x0, x1, y, z, o = {}) {
  const { n = Math.max(2, Math.round((x1 - x0) / 0.1)), size = 1, trail = 0.3, bloom = BLOOM[Math.floor(R() * BLOOM.length)] } = o;
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * ((i + 0.5) / n) + (R() - 0.5) * 0.03, r = (0.05 + R() * 0.035) * size;
    for (let j = 0; j < 2; j++) k.sphere('matte', x + (R() - 0.5) * 0.06, y + r * 0.7 + R() * 0.05 * size, z + (R() - 0.5) * 0.08, r, LEAF[Math.floor(R() * LEAF.length)], 1, 0.8 + R() * 0.5, 1, 7);
    for (let j = 0, m = 2 + Math.floor(R() * 3); j < m; j++) k.sphere('matte', x + (R() - 0.5) * 0.1, y + r * 1.5 + R() * 0.06 * size, z + (R() - 0.5) * 0.11, 0.017 + R() * 0.012, bloom[R() < 0.75 ? 0 : 1], 1, 0.8, 1, 5);
    if (R() < trail) for (let j = 0, m = 2 + Math.floor(R() * 3); j < m; j++) k.sphere('matte', x + (R() - 0.5) * 0.03, y - 0.03 - j * 0.055, z + 0.085 + j * 0.008, 0.03 - j * 0.003, LEAF[j % LEAF.length], 1, 1.2, 0.7, 6);
  }
}

/**
 * A window's relief, over the flat window the front draws: a box frame 12 cm deep with two sashes in it, a sill on
 * corbels, a stone head under a cornice, slats, hinges and hooks on the shutters, and now and then a flower box.
 * leaves: what the plain window did with its two shutter leaves, [[side, 'back' | 'shut' | 'ajar'], ...].
 */
export function fineWindow(k, { x, y, w, hh, frame, paint, leaves, R, floor = 0 }) {
  const lw = w / 2, dark = tone(paint, 0.72);
  k.detail(() => {                                                                                    // the surround: deep enough to throw a shadow
    for (const s of [-1, 1]) mould(k, 'matte', x + s * (w / 2 + 0.035), y + hh / 2, 0.06, 0.075, hh + 0.14, 0.12, frame, 0.01);
    mould(k, 'matte', x, y + hh + 0.035, 0.06, w + 0.15, 0.075, 0.12, frame, 0.01); mould(k, 'matte', x, y - 0.03, 0.06, w + 0.15, 0.065, 0.12, frame, 0.01);
    mould(k, 'wall', x, y - 0.1, 0.12, w + 0.38, 0.08, 0.24, STONE, 0.016, 2);
    for (const s of [-1, 1]) mould(k, 'wall', x + s * (w / 2 + 0.02), y - 0.2, 0.08, 0.1, 0.13, 0.16, STONE, 0.02);
    mould(k, 'wall', x, y + hh + 0.16, 0.05, w + 0.3, 0.16, 0.1, STONE, 0.012); mould(k, 'wall', x, y + hh + 0.27, 0.085, w + 0.46, 0.06, 0.17, STONE, 0.016, 2);
  }, true);
  k.detail(() => {
    // two sashes, the lower one in front of the upper
    const mid = y + hh * 0.58;
    for (const s of [-1, 1]) { k.box('matte', x + s * (w / 2 - 0.022), (mid + y + hh) / 2, 0.034, 0.044, y + hh - mid, 0.03, frame); k.box('matte', x + s * (w / 2 - 0.022), (y + mid) / 2, 0.058, 0.044, mid - y, 0.03, frame); }
    k.box('matte', x, y + hh - 0.022, 0.034, w, 0.044, 0.03, frame); k.box('matte', x, mid + 0.02, 0.046, w, 0.05, 0.05, frame); k.box('matte', x, y + 0.03, 0.058, w, 0.06, 0.03, frame);
    k.box('matte', x, y + hh * 0.79, 0.034, w - 0.08, 0.02, 0.022, frame); k.box('matte', x, y + hh * 0.29, 0.058, w - 0.08, 0.02, 0.022, frame); k.box('matte', x, (y + mid) / 2, 0.058, 0.022, mid - y, 0.022, frame);
    // the shutters: stiles, rails and slats on each leaf, and the iron it hangs by
    for (const [s, how] of leaves) {
      const t = how === 'back' ? 0.04 : 0.035, hx = (how === 'shut' ? s : -s) * lw / 2;
      if (how === 'back') k.push(x + s * (w / 2 + 0.08 + lw / 2), y + hh / 2, 0.03, 0);
      else if (how === 'shut') k.push(x + s * lw / 2, y + hh / 2, 0.085, 0);
      else k.push(x + s * (w / 2 + 0.06 + (lw / 2) * 0.64), y + hh / 2, 0.05 + (lw / 2) * 0.77, -s * rad(50));
      const f = t / 2;
      for (const e of [-1, 1]) { k.box('matte', e * (lw / 2 - 0.032), 0, f + 0.007, 0.06, hh, 0.014, paint); k.box('matte', 0, e * (hh / 2 - 0.04), f + 0.007, lw - 0.12, 0.08, 0.014, paint); }
      k.box('matte', 0, 0, f + 0.007, lw - 0.12, 0.06, 0.014, paint);
      for (const [y0, y1] of [[-hh / 2 + 0.08, -0.03], [0.03, hh / 2 - 0.08]]) for (let yy = y0 + 0.02; yy < y1 - 0.01; yy += 0.042) k.box('matte', 0, yy, f + 0.004, lw - 0.125, 0.01, 0.036, dark, rad(-38));
      for (const e of [-1, 1]) k.box('dark', hx - Math.sign(hx) * 0.07, e * hh * 0.36, f + 0.017, 0.15, 0.034, 0.008, IRON);
      k.pop();
    }
  });
  for (const [s, how] of leaves) if (how === 'back') {                                                // the hook that holds a leaf back on the wall
    const hx = x + s * (w / 2 + 0.08 + lw - 0.07);
    k.small('shutter hook', 'wall', { out: 0.09, y0: y - 0.12, y1: y }, () => { k.box('dark', hx, y - 0.07, 0.01, 0.03, 0.07, 0.012, IRON); k.cyl('dark', [hx, y - 0.07, 0.01], [hx, y - 0.05, 0.075], 0.006, 0.006, IRON, 5); k.cyl('dark', [hx, y - 0.05, 0.075], [hx, y - 0.005, 0.068], 0.006, 0.004, IRON, 5); });
  }
  // a head and a sill keep the light off what is under them
  k.shade([x - w / 2, y + hh, 0.026], [x + w / 2, y + hh, 0.026], [x + w / 2, y + hh - 0.26, 0.026], [x - w / 2, y + hh - 0.26, 0.026], 0.55);
  k.shade([x - w / 2 - 0.2, y - 0.14, 0.006], [x + w / 2 + 0.2, y - 0.14, 0.006], [x + w / 2 + 0.2, y - 0.5, 0.006], [x - w / 2 - 0.2, y - 0.5, 0.006], 0.42);
  if (!leaves.some((l) => l[1] === 'shut') && R() < (floor ? 0.45 : 0.3)) {
    const col = R() < 0.5 ? tone(paint, 0.9) : '#6a4a34', top = y + 0.09;
    k.small('flower box', 'sill', { out: 0.3, y0: y - 0.06, y1: top + 0.2, cast: true }, () => {
      mould(k, 'matte', x, y + 0.015, 0.175, w * 0.86, 0.15, 0.19, col, 0.012);
      k.box('matte', x, top - 0.006, 0.175, w * 0.82, 0.02, 0.15, SOIL);
      plants(k, R, x - w * 0.39, x + w * 0.39, top, 0.175, { trail: 0.4 });
    });
  }
}

const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abfgcd'];
/** A number in strokes, on a plate: n at (x, y) on the wall. */
function numerals(k, n, x, y, z, col) {
  const s = String(n), w = 0.04, h = 0.075, t = 0.011, gap = 0.062, x0 = x - ((s.length - 1) * gap) / 2;
  const at = { a: [0, h / 2, 1], g: [0, 0, 1], d: [0, -h / 2, 1], f: [-w / 2, h / 4, 0], b: [w / 2, h / 4, 0], e: [-w / 2, -h / 4, 0], c: [w / 2, -h / 4, 0] };
  [...s].forEach((ch, i) => { for (const q of SEG[+ch]) { const [dx, dy, flat] = at[q]; k.box('matte', x0 + i * gap + dx, y + dy, z, flat ? w + t : t, flat ? t : h / 2 + t, 0.006, col); } });
}

/** A lantern on a bracket: arm, brace, and a glazed cage under a little roof. The wall is at z = 0. */
function lantern(k, x, y) {
  k.box('dark', x, y + 0.24, 0.15, 0.022, 0.022, 0.3, IRON); k.cyl('dark', [x, y + 0.04, 0.012], [x, y + 0.23, 0.2], 0.008, 0.008, IRON, 5); k.box('dark', x, y + 0.14, 0.008, 0.05, 0.3, 0.012, IRON);
  const z = 0.27;
  k.cyl('dark', [x, y + 0.23, z], [x, y + 0.17, z], 0.006, 0.006, IRON, 5); k.cyl('dark', [x, y + 0.1, z], [x, y + 0.18, z], 0.095, 0.012, IRON, 4);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box('dark', x + a * 0.05, y, z + b * 0.05, 0.012, 0.2, 0.012, IRON);
  k.box('glass', x, y, z, 0.092, 0.19, 0.092, '#ffffff'); k.box('dark', x, y - 0.105, z, 0.12, 0.014, 0.12, IRON); k.sphere('dark', x, y - 0.125, z, 0.014, IRON, 1, 1, 1, 6);
}

/**
 * A door's relief, over the flat leaf the front draws: panels, pilasters on plinths under a frieze and a cornice, a
 * step, a letter slot and a knocker; beside it the house's number, a lantern, a boot scraper, pots.
 */
export function fineDoor(k, { x, w, hh, col, y = 0.04, R, number }) {
  const sd = R() < 0.5 ? 1 : -1, px = w / 2 + 0.09, top = y + hh;
  k.detail(() => {
    for (const s of [-1, 1]) {
      mould(k, 'wall', x + s * px, y + (hh + 0.1) / 2, 0.07, 0.2, hh + 0.1, 0.14, STONE, 0.016, 2);
      mould(k, 'wall', x + s * px, 0.17, 0.085, 0.26, 0.34, 0.17, STONE, 0.02); mould(k, 'wall', x + s * px, top + 0.07, 0.085, 0.27, 0.1, 0.18, STONE, 0.02);
    }
    mould(k, 'wall', x, top + 0.24, 0.07, w + 0.52, 0.24, 0.14, STONE, 0.016, 2); mould(k, 'wall', x, top + 0.4, 0.13, w + 0.76, 0.08, 0.26, STONE, 0.02, 2);
    mould(k, 'wall', x, 0.05, 0.16, w + 0.46, 0.1, 0.3, '#b9b4a8', 0.02, 2);
  }, true);
  k.detail(() => {
    k.box('matte', x, y + 0.36, 0.064, w, 0.72, 0.008, col);                                           // the leaf's foot, which the plain front's footing covers
    const dk = tone(col, 0.82), pw = w * 0.36;
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.2, 0.68], [0.78, 1.42], [1.52, 1.86]]) mould(k, 'matte', x + s * w * 0.235, (y0 + y1) / 2, 0.066, pw, y1 - y0, 0.022, dk, 0.012);
    for (const s of [-0.15, 0, 0.15]) k.box('matte', x + s, 2.02, 0.078, 0.012, 0.16, 0.012, STONE);
    mould(k, 'dark', x, 1.02, 0.07, 0.24, 0.05, 0.012, BRASS, 0.005);
  });
  k.small('door knocker', 'wall', { out: 0.11, y0: 1.36, y1: 1.5 }, () => {
    k.put('dark', new THREE.TorusGeometry(0.045, 0.009, 6, 14), BRASS, new THREE.Matrix4().makeRotationX(rad(12)).setPosition(x, 1.42, 0.086)); k.sphere('dark', x, 1.47, 0.078, 0.018, BRASS, 1, 1, 0.6, 7);
  });
  k.small('house number', 'wall', { out: 0.03, y0: 1.62, y1: 1.78 }, () => { mould(k, 'matte', x + sd * (px + 0.3), 1.7, 0.012, 0.22, 0.15, 0.014, '#ece8dc', 0.006); numerals(k, number, x + sd * (px + 0.3), 1.7, 0.022, '#1f3550'); });
  if (R() < 0.7) k.small('lantern', 'wall', { out: 0.34, y0: 2.14, y1: 2.6 }, () => lantern(k, x - sd * (px + 0.26), 2.28));
  k.small('boot scraper', 'low', { out: 0.2, y0: 0, y1: 0.2 }, () => {
    const sx = x + sd * (px + 0.42);
    for (const s of [-1, 1]) k.box('dark', sx + s * 0.11, 0.1, 0.14, 0.016, 0.2, 0.03, IRON); k.box('dark', sx, 0.13, 0.14, 0.22, 0.05, 0.006, IRON);
  });
  for (const s of R() < 0.5 ? [-sd] : R() < 0.6 ? [-sd, -sd * 1.45] : []) {
    const qx = x + s * (px + 0.36), r = 0.1 + R() * 0.03, tall = 0.2 + R() * 0.06, clay = ['#a2583c', '#b06a48', '#8c8478'][Math.floor(R() * 3)];
    k.small('flower pot', 'low', { out: 0.3, y0: 0, y1: tall + 0.2 }, () => {
      k.lathe('matte', [[0, r * 0.7], [0.015, r * 0.75], [tall - 0.035, r], [tall - 0.03, r * 1.1], [tall, r * 1.1], [tall, r * 0.9]], clay, { seg: 14, rot: [0, 0, PI / 2], at: [qx, 0, 0.16] });
      k.cyl('matte', [qx, tall - 0.03, 0.16], [qx, tall - 0.01, 0.16], r * 0.9, r * 0.9, SOIL, 10);
      plants(k, R, qx - r * 0.6, qx + r * 0.6, tall - 0.01, 0.16, { n: 3, trail: 0.15 });
    });
  }
  k.shade([x - w / 2, top, 0.06], [x + w / 2, top, 0.06], [x + w / 2, top - 0.5, 0.06], [x - w / 2, top - 0.5, 0.06], 0.5);
}

/** A sign that hangs out over a door: a board on a bracket with an emblem on both sides. Its lower edge stays 2.7 m up. */
function hangingSign(k, R, x, paint) {
  const y = 3.14, z = 0.46, kind = Math.floor(R() * 3), gold = '#d2b25a';
  k.box('dark', x, y, 0.4, 0.024, 0.024, 0.8, IRON); k.cyl('dark', [x, y - 0.34, 0.012], [x, y - 0.02, 0.36], 0.009, 0.009, IRON, 5); k.box('dark', x, y - 0.17, 0.008, 0.05, 0.42, 0.012, IRON);
  for (const s of [-1, 1]) k.cyl('dark', [x, y, z + s * 0.2], [x, y - 0.06, z + s * 0.2], 0.005, 0.005, IRON, 4);
  const by = y - 0.06 - 0.19;
  mould(k, 'matte', x, by, z, 0.03, 0.38, 0.54, tone(paint, 0.9), 0.008);
  for (const s of [-1, 1]) {
    const ex = x + s * 0.019;
    if (kind === 0) { k.sphere('matte', ex, by, z - 0.03, 0.13, gold, 0.06, 0.42, 1, 10); k.box('matte', ex, by + 0.035, z + 0.14, 0.008, 0.1, 0.03, gold, rad(-35)); k.box('matte', ex, by - 0.035, z + 0.14, 0.008, 0.1, 0.03, gold, rad(35)); }
    else if (kind === 1) { k.box('matte', ex, by, z, 0.008, 0.25, 0.026, gold); k.box('matte', ex, by + 0.085, z, 0.008, 0.024, 0.15, gold); for (const e of [-1, 1]) k.box('matte', ex, by - 0.095, z + e * 0.06, 0.008, 0.024, 0.14, gold, e * rad(32)); k.put('matte', new THREE.TorusGeometry(0.03, 0.008, 5, 12), gold, new THREE.Matrix4().makeRotationY(PI / 2).setPosition(ex, by + 0.15, z)); }
    else { k.put('matte', new THREE.TorusGeometry(0.05, 0.012, 5, 14), gold, new THREE.Matrix4().makeRotationY(PI / 2).setPosition(ex, by + 0.085, z)); k.box('matte', ex, by - 0.04, z, 0.008, 0.2, 0.024, gold); for (const e of [0.03, 0.08]) k.box('matte', ex, by - 0.14 + e, z + 0.03, 0.008, 0.022, 0.05, gold); }
  }
}

/** A basket of flowers on a bracket. Its lowest point stays 2.6 m up. */
function hangingBasket(k, R, x, y) {
  const z = 0.38, by = y - 0.42;
  k.box('dark', x, y, 0.22, 0.02, 0.02, 0.44, IRON); k.cyl('dark', [x, y - 0.26, 0.012], [x, y - 0.02, 0.3], 0.008, 0.008, IRON, 5);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.4; k.cyl('dark', [x, y - 0.01, z], [x + Math.cos(a) * 0.15, by + 0.12, z + Math.sin(a) * 0.15], 0.004, 0.004, IRON, 4); }
  k.lathe('matte', [[0, 0.02], [0.03, 0.1], [0.08, 0.15], [0.12, 0.165]], '#5a4634', { seg: 14, rot: [0, 0, PI / 2], at: [x, by, z] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + R(), d = i < 3 ? 0.05 : 0.13, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    plants(k, R, px - 0.03, px + 0.03, by + 0.11 + (i < 3 ? 0.04 : 0), pz, { n: 1, size: 1.15, trail: i < 3 ? 0 : 0.8 });
  }
}

/**
 * What belongs to a whole house front: stone at its two corners, mouldings on the footing, at the first floor and
 * under the eave, iron anchors, the fittings of its downpipe, a basket and a sign, and the shade under the eave, in
 * the corners and where the wall meets the ground. foot: the footing's stretches, [[centre, width], ...]; pipe: where
 * the plain front put a downpipe, or null; eave: the roof's eave over this front (fineRoof), or null.
 */
export function fineFront(k, { len, h, g, ups, up, pitch, nb, foot, fh, pipe, door, paint, R, eave, named }) {
  const basket = nb > 1 && R() < 0.6 ? 1 + Math.floor(R() * (nb - 1)) : 0;                           // between which windows a basket hangs, or 0
  k.detail(() => {
    for (const e of [0, 1]) for (let y = fh + 0.18, i = 0; y < h - 0.36; y += 0.32, i++) {
      const wq = i % 2 ? 0.24 : 0.36;
      mould(k, 'wall', e ? len - wq / 2 : wq / 2, y, 0.03, wq, 0.29, 0.06, tone(STONE, 0.94 + R() * 0.1), 0.012);
    }
    for (const [c, w] of foot) mould(k, 'wall', c, fh + 0.03, 0.045, w, 0.07, 0.09, STONE, 0.016);
    mould(k, 'wall', len / 2, g + 0.085, 0.05, len, 0.05, 0.1, STONE, 0.018); mould(k, 'wall', len / 2, h - 0.23, 0.06, len + 0.06, 0.06, 0.12, STONE, 0.018);
  }, true);
  const px = pipe ?? (eave ? 0.22 : null);
  k.detail(() => {
    for (let x = 0.2; x < len - 0.15; x += 0.22) k.box('wall', x, h - 0.31, 0.04, 0.09, 0.1, 0.08, STONE);                                   // dentils under the eave
    if (px === null) return;
    const topY = eave ? eave.y - 0.5 : h - 0.3;
    if (pipe === null) k.cyl('dark', [px, 0.1, 0.11], [px, topY, 0.11], 0.05, 0.05, PIPE, 8);
    for (let y = 0.5; y < topY - 0.2; y += 1.3) { k.cyl('dark', [px, y - 0.03, 0.11], [px, y + 0.03, 0.11], 0.066, 0.066, PIPE, 10); k.box('dark', px, y, 0.04, 0.16, 0.03, 0.08, IRON); }
    k.cyl('dark', [px, 0.24, 0.11], [px, 0.07, 0.24], 0.05, 0.055, PIPE, 8);
    if (eave) { mould(k, 'dark', px, topY, 0.12, 0.2, 0.17, 0.16, PIPE, 0.02); k.cyl('dark', [px, topY + 0.06, 0.13], [px, eave.y - 0.08, eave.out], 0.045, 0.045, PIPE, 8); k.cyl('dark', [px, eave.y - 0.09, eave.out], [px, eave.y - 0.01, eave.out], 0.05, 0.05, PIPE, 8); }
  });
  if (px !== null) k.small('drain', 'low', { out: 0.45, y0: 0, y1: 0.03 }, () => { k.box('dark', px, 0.012, 0.31, 0.3, 0.02, 0.26, IRON); for (let i = -2; i <= 2; i++) k.box('dark', px + i * 0.055, 0.024, 0.31, 0.02, 0.008, 0.22, '#5a5d60'); });
  for (let f = 0; f < ups; f++) for (let i = 1; i < nb; i++) if (R() < 0.6 && !(f === 0 && i === basket)) {   // iron anchors at the floors, between the windows
    const ax = 0.3 + pitch * i, ay = g + f * up + 0.34;
    k.small('wall anchor', 'wall', { out: 0.03, y0: ay - 0.12, y1: ay + 0.12 }, () => { for (const s of [-1, 1]) k.box('dark', ax, ay, 0.012, 0.26, 0.034, 0.012, IRON, 0, 0, s * rad(45)); k.sphere('dark', ax, ay, 0.016, 0.022, IRON, 1, 1, 0.6, 6); });
  }
  if (basket) { const bx = 0.3 + pitch * basket, by = g + 0.42; k.small('hanging basket', 'overhead', { out: 0.55, y0: by - 0.46, y1: by }, () => hangingBasket(k, R, bx, by)); }
  if (door !== null && !named && R() < 0.55) k.small('hanging sign', 'overhead', { out: 0.8, y0: 2.7, y1: 3.2 }, () => hangingSign(k, R, door, paint));
  // shade: under the eave, under the first-floor band, in the two corners, at the wall's foot and on the ground before it
  k.shade([0, h - 0.2, 0.006], [len, h - 0.2, 0.006], [len, h - 1.3, 0.006], [0, h - 1.3, 0.006], 0.5);
  k.shade([0, g, 0.006], [len, g, 0.006], [len, g - 0.3, 0.006], [0, g - 0.3, 0.006], 0.3);
  k.shade([0.004, 0, 0.066], [0.004, h, 0.066], [0.6, h, 0.066], [0.6, 0, 0.066], 0.32); k.shade([len - 0.004, h, 0.066], [len - 0.004, 0, 0.066], [len - 0.6, 0, 0.066], [len - 0.6, h, 0.066], 0.32);
  k.shade([0, 0.01, 0.066], [len, 0.01, 0.066], [len, 0.55, 0.066], [0, 0.55, 0.066], 0.4);
  k.shade([len, 0.014, 0.02], [0, 0.014, 0.02], [0, 0.014, 0.85], [len, 0.014, 0.85], 0.42);
}

/** A gull: it stands on a ridge and looks about. */
function gull(k, R, x, y, z, yaw) {
  k.push(x, y, z, yaw);
  k.sphere('matte', 0, 0.13, 0, 0.09, '#eceae4', 1.5, 0.8, 0.85, 8); k.sphere('matte', 0.12, 0.2, 0, 0.045, '#f2f0ea', 1, 1, 1, 7); k.cyl('matte', [0.15, 0.2, 0], [0.22, 0.19, 0], 0.014, 0.003, '#d8a23a', 5);
  for (const s of [-1, 1]) { k.sphere('matte', -0.03, 0.14, s * 0.06, 0.08, '#9aa2a8', 1.5, 0.55, 0.35, 7); k.cyl('matte', [0.01, 0.07, s * 0.025], [0.01, 0, s * 0.025], 0.006, 0.006, '#c9963a', 4); }
  k.sphere('matte', -0.16, 0.12, 0, 0.04, '#3a3d40', 1.6, 0.5, 0.9, 6);
  k.pop();
}

/**
 * A roof's relief: its slates one by one, lapped row over row, ridge tiles, and under each eave that looks on a
 * street with detail a board, a gutter on brackets, and a note for the front below (k.eaves) of where it runs.
 */
export function fineRoof(k, { x0, z0, x1, z1, y, alongX, rise, over, SL, seed, rng }) {
  const R = rng(seed * 7919 + 211), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, half = (alongX ? z1 - z0 : x1 - x0) / 2, len = (alongX ? x1 - x0 : z1 - z0) + over * 2;
  const a = Math.atan2(rise, half), sl = Math.hypot(half, rise) + over / Math.cos(a), gauge = 0.19, wS = 0.27, long = gauge * 1.7, t = 0.012, tilt = Math.atan2(t, gauge);
  k.detail(() => {
    for (const s of [-1, 1]) {
      const n = alongX ? new THREE.Vector3(0, Math.cos(a), s * Math.sin(a)) : new THREE.Vector3(s * Math.sin(a), Math.cos(a), 0);
      const v = alongX ? new THREE.Vector3(0, -Math.sin(a), s * Math.cos(a)) : new THREE.Vector3(s * Math.cos(a), -Math.sin(a), 0), u = alongX ? new THREE.Vector3(s, 0, 0) : new THREE.Vector3(0, 0, -s);
      k.pushM(new THREE.Matrix4().makeBasis(u, n, v).setPosition(new THREE.Vector3(xm, y + rise + 0.07, zm).addScaledVector(n, 0.05)));
      for (let d = sl, row = 0; d > long * 0.6; d -= gauge, row++) {
        const cols = Math.ceil(len / wS) + 1;
        for (let i = 0; i < cols; i++) {
          let ux = -len / 2 + (i + (row % 2 ? 0 : 0.5)) * wS, w = wS - 0.008;
          if (ux - w / 2 < -len / 2) { w = ux + w / 2 + len / 2; ux = -len / 2 + w / 2; } else if (ux + w / 2 > len / 2) { w = len / 2 - (ux - w / 2); ux = len / 2 - w / 2; }
          if (w < 0.04) continue;
          k.box('slate', ux, t / 2 + 0.007 + R() * 0.004, d - long / 2 + (R() < 0.03 ? 0.03 : 0), w, t, long, tone(SL, 0.8 + R() * 0.34), -tilt);
        }
      }
      k.pop();
    }
    // ridge tiles, each lapping the next
    const ry = y + rise + 0.1;
    for (let p = -len / 2; p < len / 2 - 0.05; p += 0.44) {
      const q = Math.min(p + 0.46, len / 2), c = tone('#4a4f54', 0.85 + R() * 0.3);
      if (alongX) k.cyl('slate', [xm + p, ry, zm], [xm + q, ry + 0.012, zm], 0.13, 0.135, c, 8); else k.cyl('slate', [xm, ry, zm + p], [xm, ry + 0.012, zm + q], 0.13, 0.135, c, 8);
    }
  });
  for (const s of [-1, 1]) {                                                                           // the eaves
    const c = alongX ? (s < 0 ? z0 : z1) : (s < 0 ? x0 : x1), mid = alongX ? [xm, c] : [c, zm];
    if (!k.fineAt(mid[0], mid[1])) continue;
    const ey = y + 0.07 - over * Math.tan(a), out = over + 0.06, gy = ey - 0.07, P = (p, yy, o) => (alongX ? [xm + p, yy, c + s * o] : [c + s * o, yy, zm + p]);
    k.detail(() => {
      k.beam('timber', P(-len / 2, ey - 0.09, over - 0.02), P(len / 2, ey - 0.09, over - 0.02), 0.03, 0.17, '#d9cfbd');
      k.lathe('dark', [[-len / 2, 0.07], [len / 2, 0.07]], PIPE, { seg: 12, phi0: 0, phiLen: PI, at: P(0, gy, out), rot: alongX ? null : [0, PI / 2, 0] });
      for (let p = -len / 2 + 0.3; p < len / 2; p += 0.9) k.beam('dark', P(p, gy - 0.075, over - 0.02), P(p, gy - 0.075, out + 0.075), 0.03, 0.012, IRON);
    }, true);
    k.eaves.push({ alongX, c, lo: alongX ? x0 : z0, hi: alongX ? x1 : z1, y: gy, out });
  }
  for (let i = 0, n = R() < 0.5 ? 1 : 2; i < n; i++) {
    const p = (R() - 0.5) * (len - 2), gy = y + rise + 0.23;
    k.small('gull', 'overhead', { out: 0, y0: gy, y1: gy + 0.25 }, () => gull(k, R, alongX ? xm + p : xm, gy, alongX ? zm : zm + p, R() * PI * 2));
  }
}

/** Washing on a line: a few things pegged up between a and b, which hang a little askew. across: 'x' or 'z', the way the line runs. */
function laundry(k, R, a, b, sag, across) {
  k.rope(a, b, sag, 0.006, '#d8d2c2', 10, 'matte');
  const n = 5 + Math.floor(R() * 3), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const piece = (p, dy, w, h, col, tip = 0) => (across === 'z' ? k.box('matte', p[0], p[1] - dy - h / 2, p[2], 0.006, h, w, col, tip, 0, (R() - 0.5) * 0.12) : k.box('matte', p[0], p[1] - dy - h / 2, p[2], w, h, 0.006, col, (R() - 0.5) * 0.12, 0, tip));
  const off = (p, d) => (across === 'z' ? [p[0], p[1], p[2] + d] : [p[0] + d, p[1], p[2]]);
  for (let i = 0; i < n; i++) {
    const p = at(0.14 + (0.72 * (i + 0.5)) / n + (R() - 0.5) * 0.03), col = CLOTH[Math.floor(R() * CLOTH.length)], kind = R();
    if (kind < 0.3) piece(p, 0, 0.62 + R() * 0.2, 0.62 + R() * 0.2, col);                                                    // a sheet
    else if (kind < 0.55) piece(p, 0, 0.3, 0.5 + R() * 0.15, col);                                                         // a towel
    else if (kind < 0.8) { piece(p, 0, 0.36, 0.5, col); for (const s of [-1, 1]) piece(off(p, s * 0.24), 0.02, 0.15, 0.36, col, s * 0.5); }   // a shirt
    else { piece(p, 0, 0.3, 0.16, col); for (const s of [-1, 1]) piece(off(p, s * 0.08), 0.15, 0.13, 0.56, col); }           // trousers
    for (const s of [-1, 1]) { const q = off(p, s * 0.1); k.box('matte', q[0], q[1] + 0.012, q[2], 0.012, 0.05, 0.012, '#c9b48a'); }
  }
}

/** Pennants on a line between a and b. */
function bunting(k, R, a, b, sag, across) {
  k.rope(a, b, sag, 0.005, '#cfc8b4', 12, 'matte');
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(L / 0.3), cols = ['#b8423a', '#e9e2cf', '#2f5d7a', '#d8b23a'], c0 = Math.floor(R() * 4);
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.3) / n), q = at((i + 0.7) / n), tip = [(p[0] + q[0]) / 2 + (across === 'z' ? 0.02 : 0), (p[1] + q[1]) / 2 - 0.24, (p[2] + q[2]) / 2 + (across === 'z' ? 0 : 0.02)], col = cols[(c0 + i) % cols.length];
    k.quad('matte', p, q, tip, tip, col); k.quad('matte', q, p, tip, tip, col);
  }
}

/** A lamp that hangs over the middle of the street on two wires. */
function wireLamp(k, a, b) {
  const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.5, (a[2] + b[2]) / 2];
  k.rope(a, [m[0], m[1] + 0.3, m[2]], 0.04, 0.006, '#22201c', 5); k.rope([m[0], m[1] + 0.3, m[2]], b, 0.04, 0.006, '#22201c', 5);
  k.cyl('dark', [m[0], m[1] + 0.3, m[2]], [m[0], m[1] + 0.12, m[2]], 0.012, 0.012, IRON, 6); k.cyl('dark', [m[0], m[1], m[2]], [m[0], m[1] + 0.13, m[2]], 0.24, 0.05, '#2f4a3c', 14);
  k.cyl('matte', [m[0], m[1] + 0.005, m[2]], [m[0], m[1] + 0.012, m[2]], 0.225, 0.225, '#e6e2d6', 14); k.sphere('glass', m[0], m[1] + 0.01, m[2], 0.05, '#ffffff', 1, 1.2, 1, 8);
}

/**
 * What hangs across a street with detail, from front to front: washing, pennants, a lamp on wires. It is hung only
 * where a front with detail stands on both sides (k.fronts), below the lower of the two eaves and 4.4 m up or more.
 */
export function fineStreet(k, area, rng) {
  const R = rng(area.seed * 7919 + 307), ax = area.axis === 'x', along = (p) => (ax ? p[0] : p[1]), over = (p) => (ax ? p[1] : p[0]);
  const lo = ax ? area.z0 : area.x0, hi = ax ? area.z1 : area.x1, u0 = ax ? area.x0 : area.z0, u1 = ax ? area.x1 : area.z1, W = (u, y, v) => (ax ? [u, y, v] : [v, y, u]);
  const side = (c) => k.fronts.filter((f) => Math.abs(over(f.a) - c) < 0.3 && Math.abs(over(f.b) - c) < 0.3).map((f) => ({ u0: Math.min(along(f.a), along(f.b)), u1: Math.max(along(f.a), along(f.b)), h: f.h }));
  const L = side(lo), H = side(hi), on = (S, u) => S.find((f) => u > f.u0 + 0.9 && u < f.u1 - 0.9), kinds = ['washing line', 'bunting', 'washing line', 'lamp on wires', 'bunting'];
  for (let u = u0 + 1.5 + R(), i = 0; u < u1 - 1.2; u += 2.3 + R() * 0.9) {
    const l = on(L, u), h = on(H, u), skew = (R() - 0.5) * 1.2;
    if (!l || !h || !on(H, u + skew)) continue;
    const top = Math.min(l.h, h.h) - 0.9, y = Math.max(4.4, top - R() * 1.5), kind = kinds[i++ % kinds.length], a = W(u, y, lo + 0.04), b = W(u + skew, Math.max(4.4, y + (R() - 0.5) * 0.5), hi - 0.04);
    if (top < 4.4) continue;
    if (kind === 'washing line') k.small(kind, 'overhead', { out: 0, y0: y - 1.2, y1: y }, () => laundry(k, R, a, b, 0.22, ax ? 'z' : 'x'));
    else if (kind === 'bunting') k.small(kind, 'overhead', { out: 0, y0: y - 0.7, y1: y }, () => bunting(k, R, a, b, 0.35, ax ? 'z' : 'x'));
    else k.small(kind, 'overhead', { out: 0, y0: y - 0.55, y1: y }, () => wireLamp(k, a, b));
  }
}
