// A body of a crew's own (docs/sdlc/bodies/spec.md): clothes modelled in code, piece by piece, and bound to the skeleton
// every soldier has, in place of the armoured body all crews wear repainted (crewkit.js). A piece is a tube drawn ring
// by ring, or a patch, in the body's own frame as it stands at rest, arms out: centimetres, x to his right, y to his
// front, z up from his soles. Pieces overlap as clothes do: a sleeve goes into the jacket, a trouser leg under its hem
// and over the boot. Each corner follows the bones the common body follows there (skin), so a new body bends where the
// old one does. The hands are the common body's, cut from it and painted as skin. One texture of 1024, painted in code.
// Judge a change on the sheet, node scripts/body-sheet.mjs <folder> <crew>, and hold it to its bounds with
// node scripts/body-check.mjs <crew> (both need the dev server on 5177).
import * as THREE from 'three';
import { triParts, PARTS } from './crewkit.js';

const TEX = 1024, TAU = Math.PI * 2, PAD = 4;      // PAD: texels left unused round each piece of the texture, or its neighbour's paint shows on its seam
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sgnpow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** A colour k times as light. */
const tone = (h, k) => '#' + rgb(h).map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
/** A table of rows [at, value, value ...], read anywhere between its first and last row: a smooth line through the rows. */
function curve(rows) {
  const n = rows.length, w = rows[0].length - 1;
  const slope = (k, c) => { const a = rows[Math.max(0, k - 1)], b = rows[Math.min(n - 1, k + 1)]; return (b[c] - a[c]) / (b[0] - a[0]); };
  return (x) => {
    let k = 0; while (k < n - 2 && rows[k + 1][0] < x) k++;
    const a = rows[k], b = rows[k + 1], h = b[0] - a[0], t = Math.max(0, Math.min(1, (x - a[0]) / h)), t2 = t * t, t3 = t2 * t, out = new Array(w);
    for (let c = 1; c <= w; c++) out[c - 1] = (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * slope(k, c) + (-2 * t3 + 3 * t2) * b[c] + (t3 - t2) * h * slope(k + 1, c);
    return out;
  };
}

/** The pieces of one body as they are drawn: corners, their places in the texture, triangles. */
class Cloth {
  constructor() { this.p = []; this.uv = []; this.idx = []; this.tubes = []; this.rides = []; this.rigid = []; this.side = []; this.parts = []; }      // parts: [what, first corner, one past its last], for the checks
  get count() { return this.p.length / 3; }
  /** Triangles for a grid of corners from `start`, n rows of m. mid(i): a place inside the piece at row i, to tell outside from inside. */
  quads(start, n, m, mid) {
    const P = (i, j) => { const k = (start + i * m + j) * 3; return [this.p[k], this.p[k + 1], this.p[k + 2]]; };
    let out = 0;      // which way round its triangles go: so that most of the piece faces away from its inside
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j), o = mid(i), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      out += (uy * wz - uz * wy) * (a[0] - o[0]) + (uz * wx - ux * wz) * (a[1] - o[1]) + (ux * wy - uy * wx) * (a[2] - o[2]);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = start + i * m + j, b = a + 1, c = a + m, d = c + 1;
      if (out >= 0) this.idx.push(a, b, c, b, d, c); else this.idx.push(a, c, b, b, c, d);
    }
  }
  /**
   * A tube of n rings with m corners each. at(i, t): where ring i is at the share t of the way round, [x, y, z].
   * rect: the piece of the texture it is painted in, texels [x, y, w, h]: round the tube is across, along it is down.
   * o.v(i): how far down the rect ring i is, 0 to 1 (without: by the length of the tube). o.side: 1 or -1 for a piece of
   * his right or left, which then takes nothing from the other side's bones. o.soft: how often the bones' shares are
   * evened out along the tube (skin). o.on: a tube it lies on and moves with, as a belt does with the jacket under it.
   * Returns the tube, for what is to lie on it.
   */
  loft(n, m, at, rect, o = {}) {
    const start = this.count, mid = [], len = [0];
    for (let i = 0; i < n; i++) {
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j <= m; j++) { const q = at(i, (j % m) / m); this.p.push(q[0], q[1], q[2]); this.side.push(o.side || 0); if (j < m) { cx += q[0]; cy += q[1]; cz += q[2]; } }
      mid.push([cx / m, cy / m, cz / m]); if (i) len.push(len[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1], mid[i][2] - mid[i - 1][2]));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) this.uv.push((rect[0] + PAD + (rect[2] - 2 * PAD) * j / m) / TEX, (rect[1] + PAD + (rect[3] - 2 * PAD) * (o.v ? o.v(i) : len[i] / len[n - 1])) / TEX);
    this.quads(start, n, m + 1, (i) => mid[i]);
    const tube = { start, n, m: m + 1, soft: o.on ? 0 : o.soft ?? 2 }; this.parts.push([NAME.get(rect), start, this.count]);
    this.tubes.push(tube); if (o.on) this.rides.push([start, this.count, o.on]);
    return tube;
  }
  /** A patch of n by m corners. at(u, v): where it is at the shares u across and v down, [x, y, z]; inside: a place behind it. Painted in the whole of rect. o.at: the shares the rows and the columns are at, when they are not even; o.on: the tube it lies on and moves with. */
  patch(n, m, at, rect, inside, o = {}) {
    const start = this.count;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = o.at ? o.at[j] : j / (m - 1), v = o.at ? o.at[i] : i / (n - 1), q = at(u, v); this.p.push(q[0], q[1], q[2]); this.side.push(o.side || 0); this.uv.push((rect[0] + PAD + (rect[2] - 2 * PAD) * u) / TEX, (rect[1] + PAD + (rect[3] - 2 * PAD) * v) / TEX); }
    this.quads(start, n, m, () => inside); this.parts.push([NAME.get(rect), start, this.count]);
    if (o.on) this.rides.push([start, this.count, o.on]);
    return start;
  }
  /** What was added since `from` moves as one stiff thing, as the tube `on` moves at `anchor`: a pouch does not bend. */
  stiff(from, anchor, on) { this.rigid.push([from, this.count, anchor, on]); }
}

/**
 * Which bones move each corner, and by how much: taken from the common body, whose corners near the place say what
 * moves there (the nearer, the more), and then evened out along each tube, because the common body is plates that do
 * not bend and cloth is not. What lies on a tube takes what the tube does under it, or it would cut into it.
 * Returns the bones' numbers and shares for each corner, four of each as the skeleton takes them.
 */
function skin(cloth, src) {
  const P = src.attributes.position, SI = src.attributes.skinIndex, SW = src.attributes.skinWeight, CELL = 5, SIGMA = 3.2;
  const grid = new Map(), key = (x, y, z) => (Math.floor(x / CELL) + 64) | ((Math.floor(y / CELL) + 64) << 8) | ((Math.floor(z / CELL) + 64) << 16);
  for (let i = 0; i < P.count; i++) { const k = key(P.getX(i), P.getY(i), P.getZ(i)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
  let bones = 0; for (let i = 0; i < SI.count * 4; i++) bones = Math.max(bones, SI.array[i] + 1);
  const n = cloth.count, W = new Float32Array(n * bones), row = new Float32Array(bones), before = new Float32Array(bones);
  const at = (x, y, z, side, out, o) => {
    let sum = 0, best = -1, bd = 1e9;
    for (let reach = 2; reach <= 8 && !sum; reach += 2) {
      for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) for (let dz = -reach; dz <= reach; dz++) {
        const l = grid.get(key(x + dx * CELL, y + dy * CELL, z + dz * CELL)); if (!l) continue;
        for (const i of l) {
          const sx = P.getX(i); if (side && sx * side < -0.5) continue;      // a leg takes nothing from the other leg
          const d2 = (sx - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2, g = Math.exp(-d2 / (2 * SIGMA * SIGMA));
          if (d2 < bd) { bd = d2; best = i; }
          if (g < 1e-5) continue;
          for (let k = 0; k < 4; k++) out[o + SI.getComponent(i, k)] += g * SW.getComponent(i, k);
          sum += g;
        }
      }
      if (!sum && best >= 0) { for (let k = 0; k < 4; k++) out[o + SI.getComponent(best, k)] += SW.getComponent(best, k); sum = 1; }      // far from every corner: what the nearest one does
    }
    if (sum) for (let b = 0; b < bones; b++) out[o + b] /= sum;
  };
  for (let v = 0; v < n; v++) at(cloth.p[v * 3], cloth.p[v * 3 + 1], cloth.p[v * 3 + 2], cloth.side[v], W, v * bones);
  for (const t of cloth.tubes) for (let pass = 0; pass < t.soft; pass++) for (let j = 0; j < t.m; j++) for (let i = 0; i < t.n; i++) {
    const o = (t.start + i * t.m + j) * bones, up = i < t.n - 1 ? o + t.m * bones : o; row.set(W.subarray(o, o + bones));
    for (let b = 0; b < bones; b++) W[o + b] = ((i ? before[b] : row[b]) + 2 * row[b] + W[up + b]) / 4;
    before.set(row);
  }
  const under = (tube, x, y, z) => {      // into `row`: what a tube does at the place on it nearest to this one
    const C = cloth.p; let best = 1e9, ia = 0, ib = 0, ic = 0, wa = 1, wb = 0, wc = 0;
    const tri = (a, b, c) => {      // the nearest place on one of its triangles, as shares of the three corners
      const ax = C[a * 3], ay = C[a * 3 + 1], az = C[a * 3 + 2], ux = C[b * 3] - ax, uy = C[b * 3 + 1] - ay, uz = C[b * 3 + 2] - az, vx = C[c * 3] - ax, vy = C[c * 3 + 1] - ay, vz = C[c * 3 + 2] - az, px = x - ax, py = y - ay, pz = z - az;
      const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, pu = px * ux + py * uy + pz * uz, pv = px * vx + py * vy + pz * vz, det = uu * vv - uv * uv;
      let s = det > 1e-9 ? (pu * vv - pv * uv) / det : 0, t = det > 1e-9 ? (pv * uu - pu * uv) / det : 0;
      if (s < 0 || t < 0 || s + t > 1) {      // beside it: the nearest place on its edges
        let bd = 1e9, bs = 0, bt = 0;
        for (const [s0, t0, s1, t1] of [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 0, 1]]) {
          const ex = (s1 - s0) * ux + (t1 - t0) * vx, ey = (s1 - s0) * uy + (t1 - t0) * vy, ez = (s1 - s0) * uz + (t1 - t0) * vz, ox = px - s0 * ux - t0 * vx, oy = py - s0 * uy - t0 * vy, oz = pz - s0 * uz - t0 * vz;
          const k = Math.max(0, Math.min(1, (ox * ex + oy * ey + oz * ez) / (ex * ex + ey * ey + ez * ez || 1))), d = (ox - k * ex) ** 2 + (oy - k * ey) ** 2 + (oz - k * ez) ** 2;
          if (d < bd) { bd = d; bs = s0 + k * (s1 - s0); bt = t0 + k * (t1 - t0); }
        }
        s = bs; t = bt;
      }
      const d = (px - s * ux - t * vx) ** 2 + (py - s * uy - t * vy) ** 2 + (pz - s * uz - t * vz) ** 2;
      if (d < best) { best = d; ia = a; ib = b; ic = c; wa = 1 - s - t; wb = s; wc = t; }
    };
    for (let i = 0; i < tube.n - 1; i++) for (let j = 0; j < tube.m - 1; j++) { const a = tube.start + i * tube.m + j; tri(a, a + 1, a + tube.m); tri(a + 1, a + tube.m + 1, a + tube.m); }
    for (let b = 0; b < bones; b++) row[b] = wa * W[ia * bones + b] + wb * W[ib * bones + b] + wc * W[ic * bones + b];
  };
  for (const [from, to, tube] of cloth.rides) for (let v = from; v < to; v++) { under(tube, cloth.p[v * 3], cloth.p[v * 3 + 1], cloth.p[v * 3 + 2]); W.set(row, v * bones); }
  for (const [from, to, anchor, tube] of cloth.rigid) { under(tube, anchor[0], anchor[1], anchor[2]); for (let v = from; v < to; v++) W.set(row, v * bones); }
  const index = new Uint16Array(n * 4), share = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const o = v * bones; let sum = 0;
    for (let k = 0; k < 4; k++) { let b = 0; for (let i = 1; i < bones; i++) if (W[o + i] > W[o + b]) b = i; index[v * 4 + k] = b; share[v * 4 + k] = Math.max(0, W[o + b]); sum += share[v * 4 + k]; W[o + b] = -1; }
    for (let k = 0; k < 4; k++) share[v * 4 + k] = sum ? share[v * 4 + k] / sum : k ? 0 : 1;
  }
  return { index, share };
}

/** The common body's hands as they are, from `from` centimetres out along the arm (nearer is the glove's cuff): their corners, where the texture has them, their bones. */
function hands(src, mesh, from) {
  const { part, at, tris } = triParts(mesh), HAND = PARTS.indexOf('hands'), A = src.attributes, seen = new Map(), out = { p: [], uv: [], n: [], index: [], share: [], idx: [] };
  for (let t = 0; t < tris; t++) if (part[t] === HAND && Math.min(Math.abs(A.position.getX(at(t * 3))), Math.abs(A.position.getX(at(t * 3 + 1))), Math.abs(A.position.getX(at(t * 3 + 2)))) > from) for (let k = 0; k < 3; k++) {
    const i = at(t * 3 + k);
    if (!seen.has(i)) {
      seen.set(i, out.p.length / 3);
      out.p.push(A.position.getX(i), A.position.getY(i), A.position.getZ(i)); out.uv.push(A.uv.getX(i), A.uv.getY(i)); out.n.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i));
      for (let c = 0; c < 4; c++) { out.index.push(A.skinIndex.getComponent(i, c)); out.share.push(A.skinWeight.getComponent(i, c)); }
    }
    out.idx.push(seen.get(i));
  }
  return out;
}

// Where each piece is painted in the texture, texels [x, y, w, h]. The hands stay where the common body's texture has them.
const RECT = { jacket: [0, 0, 640, 400], sleeve: [640, 0, 256, 336], leg: [0, 400, 384, 560], dark: [904, 8, 112, 60], skin: [904, 80, 112, 56], shaft: [384, 400, 192, 96], foot: [384, 496, 192, 144], sole: [384, 644, 192, 30],
  belt: [576, 400, 448, 26], strap: [578, 434, 36, 234], panel: [620, 432, 200, 100], pouch: [826, 432, 92, 138], pocket: [622, 538, 92, 118], cargo: [720, 538, 100, 130], hands: [680, 676, 344, 348] };
const NAME = new Map(Object.entries(RECT).map(([k, r]) => [r, k]));

// ---- the Hill Men: a field jacket to the hips, cinched by the belt of a chest rig; loose trousers bloused over boots.
// TORSO: the jacket by height: the middle of the ring (y), half its width, how far it reaches to the front and to the back of that middle, and how square its front and its back are (2: an ellipse).
// The skirt ends above where the legs part: lower, and its cloth hangs further from the legs than a shot's volumes reach (HIT in characters.js). The back is full over the shoulder blades.
const TORSO = curve([[90, 0.1, 21.5, 14.2, 15, 2.6, 2.6], [95, 0.05, 21.2, 14.2, 15, 2.6, 2.6], [101, 0, 20.6, 13.9, 14.9, 2.6, 2.6], [106, -0.2, 20, 13.6, 14.7, 2.5, 2.6], [111, -0.4, 19.5, 13.2, 14.4, 2.5, 2.6], [118, -0.8, 19.8, 13.7, 14.7, 2.5, 2.7],
  [128, -1.5, 20.6, 14.4, 15.4, 2.4, 2.9], [138, -2.4, 21.2, 14.2, 15.8, 2.4, 3.2], [145, -3.1, 21.6, 13, 15.4, 2.3, 3.2], [149.5, -3.7, 20.6, 11.6, 14, 2.2, 3], [152.5, -4.4, 16.5, 9.4, 11.2, 2.1, 2.4], [155, -5.2, 11, 7.9, 8.9, 2, 2], [157.4, -5.6, 8.6, 7.5, 8, 2, 2]]);
const TORSO_Z = [90, 92.5, 96, 100, 104, 107.5, 111, 116, 122, 128, 134, 139, 143.5, 147, 149.8, 152, 153.8, 155.4, 156.5, 157.4], HEM = 90, COLLAR = 157.4;
// LEG: a trouser leg by height: the middle of the ring (x from the body's middle, y), and its two radii. Above the crotch a leg is half the seat.
const LEG = curve([[17, 9.8, -2.7, 7, 7.4], [19.5, 9.8, -2.7, 7.9, 8.3], [23, 9.8, -2.6, 8.2, 8.6], [28, 9.85, -2.4, 7.6, 8.1], [40, 9.9, -1.6, 7.5, 8.1], [51, 9.95, 0.3, 7.8, 8.5], [57.5, 10, 1.2, 8, 8.8], [64, 10.1, 1.2, 8.2, 9.1],
  [72, 10.3, 1, 8.7, 9.7], [80, 10.2, 0.6, 9.4, 10.6], [85, 9.9, 0.3, 9.9, 11.6], [89, 9.3, 0, 10.6, 12.6], [94, 8.8, -0.2, 11, 13.2], [100, 8.6, -0.3, 10.9, 13.2], [106, 8.9, -0.5, 9.6, 12.6]]);
const LEG_Z = [106, 99, 93, 89, 85, 81, 76, 70, 64, 60.5, 57.5, 54.5, 51, 46, 40, 34, 29, 25.5, 22.5, 19.5, 17], WAIST = 106, CUFF = 17;
// ARM: a sleeve by how far out along the arm: its radius. It creases at the elbow and is gathered into the cuff.
const ARM = curve([[13, 8.2], [19.5, 8.1], [22, 7.8], [27.5, 7], [35, 6.6], [38.5, 6.65], [41.5, 6.3], [44, 6.6], [46.5, 6.1], [49.5, 6.15], [53, 5.9], [57, 5.7], [61, 5.6], [63.4, 5.05], [66.4, 5.1]]);
const ARM_X = [13, 16.5, 19.5, 22, 24.5, 27.5, 31, 35, 38.5, 41.5, 44, 46.5, 49.5, 53, 57, 61, 63.4, 66.4];
// FOOT: a boot's foot from heel to toe, by centimetres ahead of the ankle: half its width and its height.
const FOOT = curve([[-9.8, 1.4, 4.2], [-8.4, 3.5, 8], [-5, 4.3, 11.2], [-2, 4.7, 13.4], [1, 4.9, 13.2], [4, 5, 11.4], [8, 5.2, 9.4], [12, 5.4, 8], [16, 5.3, 7.2], [20, 4.8, 6.4], [22.8, 3.5, 5.2], [24, 1.4, 3.2]]);
const FOOT_S = [-9.8, -8.4, -5, -2, 1, 4, 8, 12, 16, 20, 22.8, 24];
const vTorso = (z) => 0.03 + 0.94 * (COLLAR - z) / (COLLAR - HEM), vLeg = (z) => 0.97 * (WAIST - z) / (WAIST - CUFF), vArm = (x) => 0.02 + 0.95 * (x - 13) / (66.4 - 13);

function hillman(c, J, far) {
  const last = (l, i) => l[Math.max(0, Math.min(l.length - 1, i))], AY = J.RightArm[1] - 0.6, AZ = J.RightArm[2] + 0.1;
  const tz = TORSO_Z, lz = LEG_Z, ax = ARM_X, fs = far ? FOOT_S.filter((_, i) => i % 2 === 0 || i === FOOT_S.length - 1) : FOOT_S;
  /** The jacket's cloth at the share t of the way round (0: the middle of his back, 0.5: of his front) and the height z; off: this far out of it; k: drawn in by this. */
  const torso = (t, z, off = 0, k = 1) => {
    const [cy, hw0, fr, bk, sqf, sqb] = TORSO(z), a = TAU * t, co = -Math.cos(a), si = Math.sin(a), sq = co > 0 ? sqf : sqb;
    const wave = (1 + 0.028 * smooth(108, 93, z) * (Math.sin(6 * a + 0.7) + 0.5 * Math.sin(3 * a + 2))) * k;      // below the belt it hangs in folds
    const hw = hw0 * wave, d = (co > 0 ? fr : bk) * wave, x = hw * sgnpow(si, 2 / sq), y = d * sgnpow(co, 2 / sq);
    if (!off) return [x, cy + y, z];
    const nx = Math.sign(si) * Math.abs(x / hw) ** (sq - 1) / hw, ny = Math.sign(co) * Math.abs(y / d) ** (sq - 1) / d, l = Math.hypot(nx, ny) || 1;
    return [x + off * nx / l, cy + y + off * ny / l, z];
  };
  /** A trouser leg's cloth (s: 1 his right, -1 his left) at the share t round it (0: the inner seam, 0.25: the front, 0.5: the outer seam) and the height z. */
  const leg = (s, t, z, off = 0, k = 1) => {
    const [cx, cy, rx, ry] = LEG(z), a = TAU * t, bunch = 1 + 0.04 * smooth(36, 24, z) * smooth(16.8, 19, z) * Math.sin(5 * a + z * 0.8);      // gathered over the boot
    const x = cx - (rx * k * bunch + off) * Math.cos(a);
    return [s * (z > 85.5 ? Math.max(-1.2, x) : x), cy + (ry * k * bunch + off) * Math.sin(a), z];
  };
  /** A sleeve's cloth at the share t round it (0: underneath, 0.25: the front, 0.5: on top) and x centimetres out along the arm. */
  const arm = (s, t, x, off = 0, k = 1) => { const r = ARM(x)[0] * k + off, a = TAU * t; return [s * x, AY + r * 0.98 * Math.sin(a), AZ - r * 1.05 * Math.cos(a)]; };
  /** A patch raised off the cloth like a filled pocket: on(u, v, off) is the cloth there, deep how far it stands off. It moves as one with the tube it is sewn to, at `anchor`. */
  const pillow = (on, deep, rect, inside, anchor, tube, side) => { const from = c.patch(4, 4, (u, v) => on(u, v, deep * (u % 1 && v % 1 ? 1 : -0.3)), rect, inside, { side, at: [0, 0.16, 0.84, 1] }); c.stiff(from, anchor, tube); };

  // the jacket: a rim turned in under its hem, up to the collar, a rim turned in round the neck
  const jacket = c.loft(tz.length + 2, far ? 16 : 24, (i, t) => { const z = last(tz, i - 1); return i === 0 ? torso(t, z + 0.8, 0, 0.76) : i === tz.length + 1 ? torso(t, z - 0.8, 0, 0.8) : torso(t, z); }, RECT.jacket, { v: (i) => (i === 0 ? 1 : i === tz.length + 1 ? 0 : vTorso(tz[i - 1])) });
  for (const s of [1, -1]) {
    // a trouser leg from the waist down, and a rim turned in under its cuff. Above where they part the two legs reach into each other.
    const trouser = c.loft(lz.length + 1, far ? 12 : 18, (i, t) => (i === lz.length ? leg(s, t, CUFF + 0.8, 0, 0.84) : leg(s, t, lz[i])), RECT.leg, { soft: 3, side: s, v: (i) => (i === lz.length ? 1 : vLeg(lz[i])) });
    // a sleeve from inside the jacket out to the cuff, and a rim turned in
    c.loft(ax.length + 1, far ? 10 : 14, (i, t) => (i === ax.length ? arm(s, t, 65.6, 0, 0.62) : arm(s, t, ax[i])), RECT.sleeve, { soft: 3, side: s, v: (i) => (i === ax.length ? 1 : vArm(ax[i])) });
    // a boot: the shaft up into the trouser leg, the foot from heel to toe along the way the foot points, and the sole under it
    const an = J.RightFoot, toe = J.RightToeBase, l = Math.hypot(toe[0] - an[0], toe[1] - an[1]), dx = (toe[0] - an[0]) / l, dy = (toe[1] - an[1]) / l;
    const foot = (d, side, up) => [s * (an[0] + dx * d + dy * side), an[1] + dy * d - dx * side, up], sz = [27, 21, 15.5, 11];
    c.loft(sz.length, far ? 8 : 12, (i, t) => { const a = TAU * t, k = 1 + 0.004 * (sz[i] - 11); return [s * (an[0] + 6.2 * k * Math.cos(a)), an[1] + 0.1 + 6.6 * k * Math.sin(a), sz[i]]; }, RECT.shaft, { soft: 1, side: s });
    const boot = c.loft(fs.length + 2, far ? 8 : 12, (i, t) => {
      const end = i === 0 || i === fs.length + 1, d = last(fs, i - 1), [w, h] = FOOT(d), a = TAU * t, co = Math.cos(a), si = Math.sin(a), k = end ? 0.02 : 1;
      return foot(d, w * k * sgnpow(co, si < 0 ? 0.5 : 0.9), end ? 1.4 + (h - 1.4) * 0.45 : 1.4 + (h - 1.4) * (0.5 + 0.5 * sgnpow(si, si < 0 ? 0.4 : 0.9)));
    }, RECT.foot, { soft: 1, side: s });
    // the rig's strap over this shoulder: up his front, over the top and down his back to the belt
    c.patch(15, 2, (u, v) => {
      const top = 155, f = v < 0.5 ? v / 0.5 : (1 - v) / 0.5, z = v < 0.5 ? 127 + (top - 127) * f : 112 + (top - 112) * f, x = (v < 0.5 ? 9.6 - 1.6 * f : 5.8 + 2.2 * f) + (u - 0.5) * (4.4 - 0.8 * f), [cy, hw, fr, bk, sqf, sqb] = TORSO(z);
      const d = v < 0.5 ? fr : bk, sq = v < 0.5 ? sqf : sqb, q = Math.min(0.999, x / hw), y = (v < 0.5 ? d : -d) * (1 - q ** sq) ** (1 / sq), nx = q ** (sq - 1) / hw, ny = Math.sign(y) * Math.abs(y / d) ** (sq - 1) / d, nl = Math.hypot(nx, ny) || 1;
      return [s * (x + 0.6 * nx / nl), cy + y + 0.6 * ny / nl, z + 0.1];
    }, RECT.strap, [0, -3, 135], { on: jacket });
    if (far) {      // far off a hand is a mitten
      c.loft(4, 6, (i, t) => { const a = TAU * t, k = [0.9, 1.15, 1, 0.3][i]; return [s * [64, 72, 80, 86][i], J.RightHand[1] - 3 + 4.2 * k * Math.sin(a), J.RightHand[2] - 1.9 * k * Math.cos(a)]; }, RECT.skin, { soft: 0, side: s });
      continue;
    }
    // the wrist inside the cuff
    c.loft(4, 10, (i, t) => { const a = TAU * t, k = [1, 1, 1.1, 1.32][i]; return [s * [60, 64.5, 67.4, 69.8][i], J.RightHand[1] - 0.4 + 3.3 * k * Math.sin(a), J.RightHand[2] - 2.8 * k * Math.cos(a)]; }, RECT.skin, { soft: 0, side: s });
    c.loft(4, 16, (i, t) => {      // the sole: its underside, its edge, and a rim turned up into the foot
      const a = TAU * t, si = Math.sin(a), d = 7.1 - 16.9 * Math.cos(a), w = Math.abs(si) < 1e-6 ? 0 : (1.1 * FOOT(d)[0] + 0.25) * Math.sign(si), k = i === 0 ? 0.02 : i === 3 ? 0.72 : 1;
      return foot(7.1 + (d - 7.1) * k, w * k, i < 2 ? 0 : i === 3 ? 3.3 : d < -3 ? 2.3 : 1.8);
    }, RECT.sole, { on: boot });
    // a cargo pocket on the outside of the thigh, and a pocket on the jacket's skirt
    pillow((u, v, off) => leg(s, 0.5 + s * (u - 0.5) * 0.3, 80 - 15 * v, off), 1.7, RECT.cargo, [s * 10, 1, 72], leg(s, 0.5, 72), trouser, s);
    pillow((u, v, off) => torso(0.5 - s * (0.075 + 0.105 * u), 103.5 - 10.5 * v, off), 1.3, RECT.pocket, [0, 0, 98], torso(0.5 - s * 0.127, 98), jacket);
  }
  // the rig: a belt round the waist, a panel on the belly and three pouches on it, one more on his left hip
  const bz = [108.4, 108.9, 113.1, 113.6], bo = [0.05, 0.85, 0.85, 0.05];
  c.loft(4, far ? 16 : 24, (i, t) => torso(t, bz[i], bo[i]), RECT.belt, { v: (i) => i / 3, on: jacket });
  c.patch(4, 9, (u, v) => torso(0.5 + (u - 0.5) * 0.4, 129.5 - 17 * v, 0.2 + Math.min(0.55, 5 * Math.min(u, 1 - u, v + 0.05, 1.05 - v))), RECT.panel, [0, -1, 120], { on: jacket });
  for (const k of [-1, 0, 1]) pillow((u, v, off) => torso(0.5 + k * 0.118 + (u - 0.5) * 0.1, 127 - 13.5 * v, 0.7 + off), 4, RECT.pouch, [0, -1, 120], torso(0.5 + k * 0.118, 120), jacket);
  pillow((u, v, off) => torso(0.75 + (u - 0.5) * 0.085, 110 - 10 * v, 0.6 + off), 3.4, RECT.pouch, [0, 0, 105], torso(0.75, 105), jacket);
}
// What each crew's own body is cut by, and how far forward of the common hold it carries the rifle, m (HOLD in characters.js): a jacket's shoulder
// is slimmer than the armour's, which hid the rifle's butt in its back plate.
const CUTS = { hillmen: { cut: hillman, reach: 0.05 } };
/** Whether a crew has a body of its own to wear. */
export const hasBody = (id) => !!CUTS[id];

const FOLD = 1.08, WEAVE = 0.5;      // how light the back of a fold is painted, of the paint itself; how strongly the weave's specks lie over a piece
export const LIGHTEST = 1.25;        // the lightest a paint is anywhere on cloth: a light speck of the weave (1.13) on the back of a fold
/**
 * The paints of a crew's own body as they are laid on, [what, colour, lightest]: what scripts/crew-check.mjs holds to the
 * rules of dress. Every shade on the body is one of these, darker, or lighter by no more than `lightest` times.
 * Cloth is laid on darker than the crew's paint for a plate: it takes the light less.
 */
export function bodyPaints(crew) {
  const P = crew.parts || {}, stud = '#3a3328';
  return [['jacket', tone(crew.plate, 0.86), LIGHTEST], ['rig', P.torso?.plate || crew.stripe, LIGHTEST], ['trousers', P.legs?.plate || crew.plate, LIGHTEST], ['boots', P.feet?.plate || crew.suit, LIGHTEST],
    ['soles', tone(P.feet?.suit || crew.suit, 0.75), LIGHTEST], ['skin', crew.head?.skin || '#a88468', 1.02], ['buttons', stud, LIGHTEST], ['studs', tone(stud, 1.9), LIGHTEST]];
}

/** The body's texture: each piece's cloth with its seams, pockets, folds and wear. image: the common body's texture, for the hands. */
function paint(crew, image) {
  const c = document.createElement('canvas'); c.width = c.height = TEX;
  const g = c.getContext('2d'), col = Object.fromEntries(bodyPaints(crew).map(([k, v]) => [k, v])), rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; })();
  // cloth is not one flat colour: a tile of light and dark specks, laid over every piece
  const grain = document.createElement('canvas'); grain.width = grain.height = 128;
  { const gg = grain.getContext('2d'), im = gg.createImageData(128, 128), low = Float32Array.from({ length: 17 * 17 }, () => rnd());
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const fx = x / 8, fy = y / 8, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, at = (a, b) => low[(b % 16) * 17 + (a % 16)];
      const soft = (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty, v = 128 + 18 * (soft - 0.5) + 34 * (rnd() - 0.5) + (x % 2 ? 4 : -4) + (y % 2 ? 3 : -3);
      im.data.set([v, v, v, 255], (y * 128 + x) * 4);
    }
    gg.putImageData(im, 0, 0); }
  const weave = g.createPattern(grain, 'repeat');
  const line = (pts, color, w, alpha, soft = 4) => {      // a line through the places given, soft at its edges
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = soft; k >= 1; k--) { g.globalAlpha = alpha / soft; g.lineWidth = w * k / soft; g.stroke(); }
    g.globalAlpha = 1;
  };
  const blob = (x, y, rx, ry, color, alpha) => { g.save(); g.translate(x, y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = alpha; g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); g.globalAlpha = 1; };
  /** A piece of the texture is painted: its paint laid in, then draw(T) with T's brushes, which take shares across and down the piece, then the weave unless it is `bare`. Nothing is painted outside it. */
  const piece = (r, base, draw, bleed = 3, bare = false) => {
    g.save(); g.beginPath(); g.rect(r[0] - bleed, r[1] - bleed, r[2] + 2 * bleed, r[3] + 2 * bleed); g.clip();
    g.fillStyle = base; g.fillRect(r[0] - bleed, r[1] - bleed, r[2] + 2 * bleed, r[3] + 2 * bleed);
    const X = (u) => r[0] + PAD + u * (r[2] - 2 * PAD), Y = (v) => r[1] + PAD + v * (r[3] - 2 * PAD), dark = tone(base, 0.42), light = tone(base, FOLD);
    const T = {
      dark, light,
      fold: (u0, v0, u1, v1, w = 9, a = 0.34, bend = 0) => {      // a fold: its shade, and the light on its back
        const x0 = X(u0), y0 = Y(v0), x1 = X(u1), y1 = Y(v1), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend;
        const run = (color) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, color + '00'); gr.addColorStop(0.28, color); gr.addColorStop(0.72, color); gr.addColorStop(1, color + '00'); return gr; };      // a fold runs out at both ends: one that stops short reads as a drawn stroke
        line([x0, y0, mx, my, x1, y1], run(dark), w, a); line([x0 + nx * w * 0.55, y0 + ny * w * 0.55, mx + nx * w * 0.55, my + ny * w * 0.55, x1 + nx * w * 0.55, y1 + ny * w * 0.55], run(light), w * 0.7, a * 0.8);
      },
      seam: (pts, a = 0.5) => {      // a seam: the line the cloth is joined on, and the thread beside it
        const q = pts.map((v, i) => (i % 2 ? Y(v) : X(v))); line(q, dark, 2.2, a, 2); g.setLineDash([3, 2.5]); line(q.map((v, i) => v + (i % 2 ? 2.2 : 2.2)), light, 1, a * 0.7, 1); g.setLineDash([]);
      },
      shade: (u, v, ru, rv, a = 0.4) => blob(X(u), Y(v), ru * r[2], rv * r[3], dark, a), worn: (u, v, ru, rv, a = 0.3) => blob(X(u), Y(v), ru * r[2], rv * r[3], light, a),
      band: (v0, v1, color, a) => { g.globalAlpha = a; g.fillStyle = color; g.fillRect(r[0] - bleed, Y(v0), r[2] + 2 * bleed, Y(v1) - Y(v0)); g.globalAlpha = 1; },
      fade: (v0, v1, color, a) => { const gr = g.createLinearGradient(0, Y(v0), 0, Y(v1)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, color); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(r[0] - bleed, Math.min(Y(v0), Y(v1)), r[2] + 2 * bleed, Math.abs(Y(v1) - Y(v0))); g.globalAlpha = 1; },
      box: (u0, v0, u1, v1, color, a = 1) => { g.globalAlpha = a; g.fillStyle = color; g.fillRect(X(u0), Y(v0), X(u1) - X(u0), Y(v1) - Y(v0)); g.globalAlpha = 1; },
      dot: (u, v, rad, color) => { g.fillStyle = color; g.beginPath(); g.arc(X(u), Y(v), rad, 0, TAU); g.fill(); },
    };
    draw(T);
    if (!bare) { g.globalCompositeOperation = 'overlay'; g.globalAlpha = WEAVE; g.fillStyle = weave; g.fillRect(r[0] - bleed, r[1] - bleed, r[2] + 2 * bleed, r[3] + 2 * bleed); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    g.restore();
  };
  /** A pocket with its flap and button, filling a piece of its own. */
  const pocket = (r, base, pleat) => piece(r, base, (T) => {
    T.shade(0.5, 1.02, 0.7, 0.12, 0.5); T.seam([0.07, 0.3, 0.07, 0.94, 0.93, 0.94, 0.93, 0.3], 0.55);
    if (pleat) { T.fold(0.5, 0.36, 0.5, 0.93, 7, 0.4); }
    T.box(0.03, 0.04, 0.97, 0.31, tone(base, 0.93)); T.shade(0.5, 0.33, 0.6, 0.05, 0.75); T.seam([0.05, 0.07, 0.05, 0.28, 0.95, 0.28, 0.95, 0.07], 0.5); T.dot(0.5, 0.21, 3.2, col.buttons); T.dot(0.5, 0.21, 1.2, col.studs);
  }, 1);

  g.fillStyle = tone(col.jacket, 0.3); g.fillRect(0, 0, TEX, TEX);
  const zt = vTorso, zl = vLeg, xa = vArm, jk = col.jacket;
  piece(RECT.jacket, jk, (T) => {      // across: 0 the middle of his back, 0.25 his right side, 0.5 the middle of his front
    T.fade(zt(150), zt(159), T.dark, 0.75);                                           // in the scarf's shade
    T.band(zt(113.4), zt(108.2), T.dark, 0.55); T.fade(zt(117), zt(113.4), T.dark, 0.5); T.fade(zt(105), zt(108.2), T.dark, 0.45);      // under the belt, and drawn in by it
    for (let i = 0; i < 9; i++) { const u = (i + 0.2 + 0.6 * rnd()) / 9, top = 101 + 6 * rnd(); T.fold(u, zt(top), u + 0.02 * (rnd() - 0.5), zt(Math.max(HEM + 0.6, top - 5 - 8 * rnd())), 6 + 4 * rnd(), 0.16 + 0.14 * rnd(), 4 * (rnd() - 0.5)); if (i % 2) T.fold(u + 0.02, zt(114), u + 0.03 * (rnd() - 0.5), zt(118 + 5 * rnd()), 5, 0.18); }      // the skirt's folds, and the gathers over the belt
    for (const s of [1, -1]) {
      T.seam([0.5 - s * 0.25, zt(148), 0.5 - s * 0.25, zt(HEM)], 0.4);                // the side seam
      T.shade(0.5 - s * 0.25, zt(141), 0.05, 0.09, 0.55);                             // under the arm
      T.fold(0.5 - s * 0.19, zt(140), 0.5 - s * 0.1, zt(131), 9, 0.3, s * 4); T.fold(0.5 - s * 0.31, zt(139), 0.5 - s * 0.4, zt(128), 9, 0.26, -s * 4);      // pulled from the arm
      T.box(0.5 - s * 0.115 - 0.05, zt(143), 0.5 - s * 0.115 + 0.05, zt(131), tone(jk, 0.94)); T.seam([0.5 - s * 0.115 - 0.05, zt(143), 0.5 - s * 0.115 - 0.05, zt(131), 0.5 - s * 0.115 + 0.05, zt(131), 0.5 - s * 0.115 + 0.05, zt(143)], 0.5);      // a chest pocket
      T.box(0.5 - s * 0.115 - 0.054, zt(144), 0.5 - s * 0.115 + 0.054, zt(140), tone(jk, 0.88)); T.shade(0.5 - s * 0.115, zt(139.6), 0.05, 0.008, 0.7); T.dot(0.5 - s * 0.115, zt(141.6), 3, col.buttons);
      T.seam([0.5 - s * 0.19, zt(152), 0.5 - s * 0.26, zt(149.6)], 0.4);              // the shoulder seam
      T.shade(0.5 - s * 0.127, zt(98), 0.085, 0.12, 0.32);                            // round the skirt pocket
      T.shade(0.5 - s * 0.143, zt(138), 0.03, 0.2, 0.3);                              // under the rig's strap, front and back
      T.shade(0.5 - s * 0.435, zt(132), 0.03, 0.26, 0.3);
    }
    T.shade(0.5, zt(121), 0.24, 0.16, 0.5);                                           // behind the rig
    T.seam([0.02, zt(144), 0.14, zt(146), 0.25, zt(147)], 0.4); T.seam([0.98, zt(144), 0.86, zt(146), 0.75, zt(147)], 0.4);      // the yoke across his back
    T.fold(0.0, zt(143), 0.004, zt(116), 7, 0.22); T.fold(0.996, zt(143), 1, zt(116), 7, 0.22);      // the pleat down the middle of his back
    T.box(0.5 - 0.016, zt(152), 0.5 + 0.016, zt(HEM - 1), tone(jk, 0.92)); T.seam([0.484, zt(152), 0.484, zt(HEM - 1)], 0.5); T.seam([0.516, zt(152), 0.516, zt(HEM - 1)], 0.35);      // the front, buttoned
    for (const z of [147, 138, 104, 98.5, 93]) T.dot(0.5, zt(z), 3, col.buttons);
    T.seam([0, zt(HEM + 1.8), 1, zt(HEM + 1.8)], 0.45); T.worn(0.5, zt(HEM + 0.7), 0.6, 0.016, 0.35);      // the hem, and its edge worn pale
    for (let i = 0; i < 26; i++) T.worn(rnd(), zt(HEM + 2 + 58 * rnd()), 0.012 + 0.02 * rnd(), 0.01 + 0.02 * rnd(), 0.12);      // dust and wear
    for (let i = 0; i < 14; i++) T.shade(rnd(), zt(HEM + 28 * rnd()), 0.02 + 0.03 * rnd(), 0.02 + 0.03 * rnd(), 0.16);
    T.band(0.985, 1.02, tone(col.jacket, 0.25), 1); T.band(-0.02, 0.012, tone(col.jacket, 0.25), 1);      // inside the hem and inside the collar
  });
  piece(RECT.sleeve, jk, (T) => {      // across: 0 underneath, 0.25 the front, 0.5 on top; down: out along the arm
    T.shade(0, xa(24), 0.16, 0.12, 0.5); T.shade(1, xa(24), 0.16, 0.12, 0.5);         // the armpit
    T.seam([0, xa(15), 0, xa(66)], 0.35); T.seam([0.999, xa(15), 0.999, xa(66)], 0.35);
    T.seam([0, xa(21.3), 1, xa(21.3)], 0.5); T.shade(0.5, xa(22.3), 0.6, 0.012, 0.3); // where the sleeve is set in
    for (let i = 0; i < 5; i++) { const v = xa(40.5 + 1.7 * i + rnd()), u = 0.1 + 0.12 * rnd(); T.fold(u, v, u + 0.14 + 0.14 * rnd(), v + 0.03 * (rnd() - 0.5), 5, 0.3, 3 * (rnd() - 0.5)); }      // creased inside the elbow
    for (let i = 0; i < 5; i++) { const u = 0.55 + 0.4 * rnd(); T.fold(u, xa(26 + 4 * rnd()), u + 0.08, xa(37 + 4 * rnd()), 8, 0.22, 4); T.fold(u - 0.5, xa(48 + 3 * rnd()), u - 0.42, xa(60 + 3 * rnd()), 7, 0.24, -3); }      // hanging down the upper arm, wound round the forearm
    T.worn(0.75, xa(44), 0.1, 0.06, 0.4); T.seam([0.66, xa(39.5), 0.66, xa(49), 0.84, xa(49), 0.84, xa(39.5), 0.66, xa(39.5)], 0.4);      // the elbow, patched and worn
    T.box(0, xa(62.6), 1, xa(66.4), tone(jk, 0.9)); T.seam([0, xa(62.6), 1, xa(62.6)], 0.55); T.shade(0.5, xa(62), 0.6, 0.014, 0.5); for (let i = 0; i < 9; i++) T.fold((i + 0.5 * rnd()) / 9, xa(57.5 + 2 * rnd()), (i + 0.5) / 9, xa(62.4), 4, 0.26); T.dot(0.62, xa(64.5), 2.6, col.buttons);      // the cuff
    T.worn(0.5, xa(66.2), 0.6, 0.008, 0.3);
    for (let i = 0; i < 10; i++) T.worn(rnd(), 0.1 + 0.8 * rnd(), 0.03 + 0.04 * rnd(), 0.01 + 0.02 * rnd(), 0.12);
    T.band(0.975, 1.02, tone(col.jacket, 0.25), 1);                                   // inside the cuff
  });
  piece(RECT.leg, col.trousers, (T) => {      // across: 0 the inner seam, 0.25 the front, 0.5 the outer seam, 0.75 the back; down: waist to cuff
    T.fade(zl(84), zl(93), T.dark, 0.6); T.band(zl(106), zl(93), T.dark, 0.6);        // in the jacket's shade
    T.shade(0, zl(80), 0.14, 0.09, 0.5); T.shade(1, zl(80), 0.14, 0.09, 0.5);         // between the legs
    T.seam([0.5, zl(104), 0.5, zl(18)], 0.45); T.seam([0.001, zl(84), 0.001, zl(18)], 0.35); T.seam([0.999, zl(84), 0.999, zl(18)], 0.35);
    T.box(0.14, zl(66), 0.36, zl(49), tone(col.trousers, 0.95)); T.seam([0.14, zl(66), 0.14, zl(49), 0.36, zl(49), 0.36, zl(66), 0.14, zl(66)], 0.5); T.worn(0.25, zl(58), 0.09, 0.05, 0.45);      // the knee, doubled and worn pale
    for (let i = 0; i < 6; i++) { const z = 54 + 1.6 * i + rnd(); T.fold(0.62, zl(z), 0.9, zl(z + 1.5 * (rnd() - 0.5)), 7, 0.36, 3 * (rnd() - 0.5)); }      // creased behind the knee
    for (let i = 0; i < 5; i++) { const u = 0.08 + 0.2 * i + 0.08 * rnd(); T.fold(u, zl(84 - 3 * rnd()), u + 0.07, zl(68 - 4 * rnd()), 10, 0.26, 5); T.fold(u, zl(47 - 3 * rnd()), u - 0.05, zl(31 - 3 * rnd()), 9, 0.24, -4); }      // the cloth's fall down thigh and shin
    for (let i = 0; i < 9; i++) { const u = i / 9 + 0.05 * rnd(), z = 19 + 7 * rnd(); T.fold(u, zl(z), u + 0.1, zl(z + 2 * (rnd() - 0.5)), 6, 0.36, 2); }      // gathered over the boot
    T.shade(0.5, zl(73), 0.1, 0.045, 0.3);                                            // round the cargo pocket
    T.fade(zl(40), zl(16), tone(col.boots, 1.1), 0.5); for (let i = 0; i < 26; i++) T.shade(rnd(), zl(17 + 20 * rnd() * rnd()), 0.02 + 0.04 * rnd(), 0.006 + 0.012 * rnd(), 0.22);      // the dirt of the road
    for (let i = 0; i < 18; i++) T.worn(rnd(), zl(30 + 56 * rnd()), 0.02 + 0.04 * rnd(), 0.008 + 0.014 * rnd(), 0.13);
    T.seam([0, zl(18.6), 1, zl(18.6)], 0.4); T.band(0.972, 1.02, tone(col.trousers, 0.25), 1);
  });
  pocket(RECT.cargo, col.trousers, true); pocket(RECT.pocket, jk, false);
  piece(RECT.shaft, col.boots, (T) => {       // across: 0 the outside of the ankle, 0.25 the front; down: the top of the shaft to the ankle
    T.fade(0.5, -0.05, T.dark, 0.7);                                                  // under the trouser's cuff
    T.box(0.19, 0, 0.31, 1, tone(col.boots, 0.8)); for (let i = 0; i < 6; i++) { const v = 0.12 + i * 0.16; T.fold(0.17, v, 0.33, v + 0.08, 3, 0.5); T.fold(0.33, v, 0.17, v + 0.08, 3, 0.5); T.dot(0.17, v, 1.8, T.dark); T.dot(0.33, v, 1.8, T.dark); }      // the tongue and the laces
    for (let i = 0; i < 4; i++) T.fold(0.4 + 0.5 * rnd(), 0.55 + 0.1 * i, 0.6 + 0.5 * rnd(), 0.57 + 0.1 * i, 5, 0.4);      // creased at the ankle
    T.seam([0.75, 0, 0.75, 1], 0.5); for (let i = 0; i < 8; i++) T.worn(rnd(), rnd(), 0.05, 0.05, 0.16);
  });
  piece(RECT.foot, col.boots, (T) => {        // across: 0 the outer side, 0.25 on top, 0.5 the inner side, 0.75 underneath; down: heel to toe
    T.box(0.2, 0.3, 0.3, 0.62, tone(col.boots, 0.8)); for (let i = 0; i < 4; i++) { const v = 0.36 + i * 0.07; T.fold(0.18, v, 0.32, v + 0.04, 3, 0.5); T.fold(0.32, v, 0.18, v + 0.04, 3, 0.5); }      // laced over the instep
    T.seam([0, 0.72, 0.12, 0.7, 0.25, 0.66, 0.38, 0.7, 0.5, 0.72], 0.6); T.worn(0.25, 0.86, 0.2, 0.1, 0.4); T.shade(0.25, 0.98, 0.3, 0.05, 0.5);      // the toe cap, scuffed
    T.seam([0, 0.2, 0.12, 0.16, 0.25, 0.1], 0.5); T.seam([0.5, 0.2, 0.38, 0.16, 0.25, 0.1], 0.5);      // the heel's counter
    for (let i = 0; i < 4; i++) T.fold(0.05 + 0.4 * rnd(), 0.6 + 0.02 * i, 0.3 + 0.2 * rnd(), 0.62 + 0.02 * i, 4, 0.35);      // creased where the foot bends
    T.box(0, 0, 0.06, 1, T.dark, 0.5); T.box(0.44, 0, 0.56, 1, T.dark, 0.5); T.box(0.58, 0, 0.92, 1, col.soles);      // down to the sole, and under it
    for (let i = 0; i < 10; i++) T.worn(rnd() * 0.5, rnd(), 0.05, 0.04, 0.14); T.fade(0.1, -0.02, T.dark, 0.5);
  });
  piece(RECT.sole, col.soles, (T) => { for (let i = 0; i < 24; i++) T.box(i / 24, 0.55, i / 24 + 0.012, 1, T.dark, 0.5); T.band(0.5, 0.56, T.dark, 0.5); T.band(0, 0.3, T.dark, 0.6); });
  piece(RECT.belt, col.rig, (T) => {          // round the waist: 0.5 is the middle of his front
    T.seam([0, 0.22, 1, 0.22], 0.5); T.seam([0, 0.72, 1, 0.72], 0.5);
    T.box(0.485, 0.08, 0.515, 0.92, col.buttons); T.box(0.491, 0.26, 0.509, 0.74, tone(col.rig, 0.7)); for (const u of [0.2, 0.33, 0.67, 0.8, 0.94, 0.06]) T.box(u - 0.006, 0.05, u + 0.006, 0.95, tone(col.rig, 0.74));      // the buckle, and the loops the rig hangs on
  }, 1);
  piece(RECT.strap, col.rig, (T) => { T.seam([0.18, 0, 0.18, 1], 0.5); T.seam([0.74, 0, 0.74, 1], 0.5); for (let i = 0; i < 6; i++) T.worn(0.5, rnd(), 0.5, 0.03, 0.2); T.box(0, 0.2, 1, 0.215, T.dark, 0.6); T.box(0.1, 0.215, 0.9, 0.24, col.buttons); T.fade(0.4, 0.5, T.dark, 0.6); T.fade(0.6, 0.5, T.dark, 0.6); }, 1);      // dark where the scarf lies on it
  piece(RECT.panel, tone(col.rig, 0.9), (T) => { T.seam([0.03, 0.06, 0.97, 0.06], 0.5); T.seam([0.03, 0.94, 0.97, 0.94], 0.5); for (const u of [0.2, 0.5, 0.8]) T.shade(u, 0.55, 0.16, 0.5, 0.55); T.shade(0.5, 0, 0.6, 0.12, 0.4); }, 1);
  piece(RECT.pouch, col.rig, (T) => {         // a magazine pouch: its lid, the strap that shuts it, the stud
    T.seam([0.1, 0.4, 0.1, 0.93, 0.9, 0.93, 0.9, 0.4], 0.5); T.fold(0.5, 0.46, 0.5, 0.9, 6, 0.3);
    T.box(0.04, 0.03, 0.96, 0.4, tone(col.rig, 0.92)); T.shade(0.5, 0.42, 0.6, 0.045, 0.8); T.seam([0.07, 0.06, 0.07, 0.36, 0.93, 0.36, 0.93, 0.06], 0.5);
    T.box(0.42, 0.03, 0.58, 0.56, tone(col.rig, 0.8)); T.seam([0.42, 0.05, 0.42, 0.56], 0.4); T.seam([0.58, 0.05, 0.58, 0.56], 0.4); T.dot(0.5, 0.49, 3.4, col.buttons); T.dot(0.5, 0.49, 1.3, col.studs);
    T.worn(0.5, 0.05, 0.6, 0.04, 0.35); T.worn(0.2, 0.7, 0.12, 0.2, 0.2);
  }, 1);
  piece(RECT.dark, tone(col.jacket, 0.25), () => {});
  // the hands: the common body's gloves, their plates and their cloth taken for skin, with the gloves' own light and shade but less of it
  const h = RECT.hands, crop = document.createElement('canvas'); crop.width = h[2]; crop.height = h[3];
  const cg = crop.getContext('2d', { willReadFrequently: true }); cg.drawImage(image, h[0], h[1], h[2], h[3], 0, 0, h[2], h[3]);
  const im = cg.getImageData(0, 0, h[2], h[3]), d = im.data, sk = rgb(col.skin);
  for (let i = 0; i < d.length; i += 4) { const v = Math.max(d[i], d[i + 1], d[i + 2]) / 255, k = v > 0.3 ? 0.8 + 0.2 * Math.min(1.1, v / 0.85) : 0.7 + 0.24 * Math.min(1, v / 0.12); d[i] = sk[0] * k; d[i + 1] = sk[1] * k; d[i + 2] = sk[2] * k; }
  cg.putImageData(im, 0, 0); g.drawImage(crop, h[0], h[1]);
  piece(RECT.skin, col.skin, (T) => { T.fade(0.6, -0.1, T.dark, 0.6); }, 3, true);
  return c;
}

/**
 * A crew's own body: { geo, far, map, reach }: what a soldier's mesh is given close by and far off, its texture, and how
 * far forward he holds his rifle (CUTS). mesh: the
 * common body's, for its bones, its hands and what moves where; image: its texture, for the hands. Throws when the crew
 * has none or it cannot be made: the caller then draws the common body.
 */
export function ownBody(id, crew, mesh, image) {
  const cut = CUTS[id]?.cut, src = mesh.geometry, m = new THREE.Matrix4(), J = {};
  if (!cut) throw new Error('no body of its own');
  mesh.skeleton.bones.forEach((b, i) => { m.copy(mesh.skeleton.boneInverses[i]).invert(); J[b.name.replace('mixamorig', '')] = [m.elements[12], m.elements[13], m.elements[14]]; });      // where each joint is at rest, in the body's frame
  const cat = (a, b) => { const r = new a.constructor(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
  const make = (far) => {
    const c = new Cloth(); cut(c, J, far);
    const s = skin(c, src), h = far ? { p: [], uv: [], n: [], index: [], share: [], idx: [] } : hands(src, mesh, 67.2), n = c.count, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); geo.setIndex(c.idx); geo.computeVertexNormals();
    const N = geo.attributes.normal;
    for (const t of c.tubes) for (let i = 0; i < t.n; i++) {      // the seam of a tube is two corners in one place: they face one way
      const a = t.start + i * t.m, b = a + t.m - 1, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1;
      N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(cat(geo.attributes.position.array, Float32Array.from(h.p)), 3));
    out.setAttribute('normal', new THREE.BufferAttribute(cat(N.array, Float32Array.from(h.n)), 3));
    out.setAttribute('uv', new THREE.BufferAttribute(cat(Float32Array.from(c.uv), Float32Array.from(h.uv)), 2));
    out.setAttribute('skinIndex', new THREE.BufferAttribute(cat(s.index, Uint16Array.from(h.index)), 4));
    out.setAttribute('skinWeight', new THREE.BufferAttribute(cat(s.share, Float32Array.from(h.share)), 4));
    out.setIndex([...c.idx, ...h.idx.map((i) => i + n)]);
    out.userData.parts = [...c.parts, ['hands', n, n + h.p.length / 3]];
    return out;
  };
  return { geo: make(false), far: make(true), map: new THREE.CanvasTexture(paint(crew, image)), reach: CUTS[id].reach };
}
