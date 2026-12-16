// What makes a crew (shared/crews.js) look like itself: the soldier's one texture repainted in the crew's colours, and
// the kit strapped to his bones. Judge a change on the sheet: `node scripts/crew-sheet.mjs out.jpg` (dev server on 5177).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bareHead } from './crewhead.js';

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 1 inside [lo, hi], fading to 0 over `f` on both sides. */
const band = (x, lo, hi, f) => smooth(lo - f, lo + f, x) * (1 - smooth(hi - f, hi + f, x));

/** The parts of the body a crew can paint apart (`parts` in shared/crews.js). Every texel of the texture belongs to one. */
export const PARTS = ['head', 'torso', 'arms', 'hands', 'hips', 'legs', 'feet', 'waist'];      // waist: the belly and the small of the back, under the chest's plates
const PART_OF = [[/Head/, 0], [/Neck|Spine|Shoulder/, 1], [/Hand/, 3], [/Arm/, 2], [/Hips/, 4], [/Foot|Toe/, 6], [/Leg/, 5]];      // the first that fits a bone's name: a finger is a hand's, a forearm an arm's
const BIT = 0.01, WAIST = 7;      // BIT: what the other parts hold of a piece of the texture, as a share of the whole texture, under which the piece is all one part's
/**
 * Which part of the body each triangle of the body's mesh is: PARTS' index. A triangle belongs to the part whose bones
 * move it most. A piece of the texture (triangles that share a corner) that is all one part but for a bit is that part to
 * its edge: a pad is not cut in two where the bones meet. One piece runs from the belly to the ankles: what the torso
 * holds of it is the waist.
 */
function triParts(mesh) {
  const geo = mesh.geometry, uv = geo.attributes.uv, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, idx = geo.index;
  const of = mesh.skeleton.bones.map((b) => (PART_OF.find(([re]) => re.test(b.name)) || [0, 1])[1]);
  const n = idx ? idx.count : uv.count, at = (t) => (idx ? idx.getX(t) : t), tris = n / 3, NP = PARTS.length, wt = new Float32Array(NP);
  // a triangle's part, its size in the texture, and the piece of the texture it lies in
  const piece = Int32Array.from({ length: uv.count }, (_, i) => i), root = (i) => { while (piece[i] !== i) i = piece[i] = piece[piece[i]]; return i; };
  const part = new Uint8Array(tris), size = new Float32Array(tris);
  for (let t = 0; t < tris; t++) {
    const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2); wt.fill(0);
    for (const i of [a, b, c]) for (let j = 0; j < 4; j++) wt[of[si.getComponent(i, j)]] += sw.getComponent(i, j);
    let p = 0; for (let k = 1; k < NP; k++) if (wt[k] > wt[p]) p = k;
    part[t] = p; size[t] = 0.5 * Math.abs((uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getY(b) - uv.getY(a)) * (uv.getX(c) - uv.getX(a)));
    piece[root(a)] = root(b); piece[root(b)] = root(c);
  }
  const share = new Map();
  for (let t = 0; t < tris; t++) { const r = root(at(t * 3)); let v = share.get(r); if (!v) share.set(r, v = new Float32Array(NP)); v[part[t]] += size[t]; }
  for (const v of share.values()) { let p = 0, all = 0; for (let k = 0; k < NP; k++) { all += v[k]; if (v[k] > v[p]) p = k; } v.whole = all - v[p] < BIT ? p : -1; }
  for (let t = 0; t < tris; t++) { const whole = share.get(root(at(t * 3))).whole; part[t] = whole >= 0 ? whole : part[t] === 1 ? WAIST : part[t]; }
  return { part, at, tris };
}
/** The body without its helmet, for a crew that wears a head of its own (crewhead.js): the same corners, fewer triangles. */
export function headless(mesh) {
  const { part, at, tris } = triParts(mesh), keep = [], geo = new THREE.BufferGeometry();
  for (let t = 0; t < tris; t++) if (part[t]) keep.push(at(t * 3), at(t * 3 + 1), at(t * 3 + 2));
  for (const [name, a] of Object.entries(mesh.geometry.attributes)) geo.setAttribute(name, a);
  geo.setIndex(keep);
  return geo;
}
/**
 * Which part of the body each texel of the body's texture clothes: PARTS' index, w * h of them. A triangle is drawn into
 * the texture where its own corners lie. The gutters between the pieces take the part next to them, since a soldier far
 * off is drawn from them too.
 */
export function partMask(mesh, w, h) {
  const uv = mesh.geometry.attributes.uv, { part, at, tris } = triParts(mesh);
  let mask = new Uint8Array(w * h).fill(255);
  for (let t = 0; t < tris; t++) {
    const p = part[t], P = [];
    for (let k = 0; k < 3; k++) { const i = at(t * 3 + k); P.push(uv.getX(i) * w - 0.5, uv.getY(i) * h - 0.5); }
    const [ax, ay, bx, by, cx, cy] = P, turn = Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)); if (!turn) continue;
    const l0 = Math.hypot(bx - ax, by - ay) * 0.5, l1 = Math.hypot(cx - bx, cy - by) * 0.5, l2 = Math.hypot(ax - cx, ay - cy) * 0.5;      // half a texel outside an edge still counts
    const x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= x1; x++) {
      if (((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * turn >= -l0 && ((cx - bx) * (y - by) - (cy - by) * (x - bx)) * turn >= -l1 && ((ax - cx) * (y - cy) - (ay - cy) * (x - cx)) * turn >= -l2) mask[y * w + x] = p;
    }
  }
  for (let pass = 0; pass < 16; pass++) {
    const next = mask.slice();
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      if (mask[i] !== 255) continue;
      const v = x && mask[i - 1] !== 255 ? mask[i - 1] : x < w - 1 && mask[i + 1] !== 255 ? mask[i + 1] : y && mask[i - w] !== 255 ? mask[i - w] : y < h - 1 && mask[i + w] !== 255 ? mask[i + w] : 255;
      next[i] = v;
    }
    mask = next;
  }
  return mask;
}

/**
 * The body texture in a crew's colours. The original paints four things in four colours of its own, which is what this
 * tells apart: peach armour plate, red markings, olive fabric and a near-black under-suit. Each is repainted keeping
 * its own light and shade; buckles, leather and the paint's scratches are left as they are.
 * mask (partMask): with it, a part of the body takes the paints the crew gives that part (crew.parts) in place of its own:
 * that is how a top and a pair of trousers get to differ.
 */
export function repaint(image, crew, mask) {
  const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  const opt = (c) => (c ? hex(c) : null);
  // wear: the rust of the scratches too, for paint they would glow on. trim: the steel (a helmet's frame, a buckle), for a head that is cloth
  const set = (o) => ({ plate: hex(o.plate ?? crew.plate), stripe: hex(o.stripe ?? crew.stripe), cloth: hex(o.cloth ?? crew.cloth), suit: hex(o.suit ?? crew.suit), wear: opt(o.wear ?? crew.wear), trim: opt(o.trim) });
  const base = set({}), sets = mask && crew.parts ? PARTS.map((p) => (crew.parts[p] ? set(crew.parts[p]) : base)) : null;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], max = Math.max(r, gg, b), min = Math.min(r, gg, b), v = max / 255, s = max ? (max - min) / max : 0;
    let h = 0;
    if (max !== min) { h = max === r ? ((gg - b) / (max - min)) % 6 : max === gg ? (b - r) / (max - min) + 2 : (r - gg) / (max - min) + 4; h *= 60; if (h < 0) h += 360; }
    const wPlate = band(h, 14, 46, 5) * smooth(0.14, 0.24, s) * smooth(0.4, 0.52, v);
    const wStripe = (h < 180 ? 1 - smooth(6, 13, h) : smooth(344, 352, h)) * smooth(0.5, 0.68, s) * smooth(0.25, 0.4, v);
    const wCloth = band(h, 52, 150, 10) * smooth(0.06, 0.14, s) * band(v, 0.1, 0.52, 0.05);
    const wSuit = (1 - smooth(0.17, 0.26, v)) * (1 - smooth(0.45, 0.6, s)) * 0.85;
    const paint = (w, col, ref, most) => { if (w <= 0.003) return; const k = Math.min(most, v / ref); d[i] += (col[0] * k - d[i]) * w; d[i + 1] += (col[1] * k - d[i + 1]) * w; d[i + 2] += (col[2] * k - d[i + 2]) * w; };
    const S = sets ? sets[mask[i >> 2]] || base : base;
    paint(wSuit, S.suit, 0.1, 2.4); paint(wCloth, S.cloth, 0.3, 1.7); paint(wPlate, S.plate, 0.9, 1.12); paint(wStripe, S.stripe, 0.72, 1.2);
    if (S.trim) paint(smooth(0.16, 0.26, v) * (1 - wPlate) * (1 - wStripe) * (1 - wCloth) * (1 - wSuit) * Math.max(band(h, 150, 235, 12) * smooth(0.03, 0.08, s) * (1 - smooth(0.36, 0.46, s)), 1 - smooth(0.05, 0.11, s)), S.trim, 0.45, 1.6);      // steel is a dull blue-grey, and white where it shines
    if (S.wear) paint(band(h, 6, 48, 5) * smooth(0.3, 0.45, s) * band(v, 0.14, 0.62, 0.05) * (1 - wPlate), S.wear, 0.4, 1.6);
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---- kit: plain shapes in the bone's own frame, in metres: y along the bone (up), z to the soldier's front, x to his left.
export const KIT_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.08 });      // also what the flags are made of (flags.js): one shader program for all of it
/** A shape placed at (x, y, z), turned by (rx, ry, rz) and given one colour. */
export function part(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const out = geo.index ? geo.toNonIndexed() : geo; out.applyMatrix4(m); out.deleteAttribute('uv');
  const col = new THREE.Color(color), n = out.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  out.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return out;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg), ball = (r) => new THREE.SphereGeometry(r, 10, 8), ring = (R, r) => new THREE.TorusGeometry(R, r, 7, 16);
const FLAT = Math.PI / 2;      // a torus lies in x/y: this turns it level
/** Each kit item: the bone it hangs on and its parts. c: the crew, for items that take its colours. */
const KIT = {
  radio: (c) => ['Spine2', [part(box(0.25, 0.3, 0.1), '#2b323a', 0, 0.0, -0.2), part(box(0.2, 0.05, 0.11), c.stripe, 0, 0.09, -0.2), part(cyl(0.007, 0.56, 6), '#15181b', 0.09, 0.42, -0.22), part(ball(0.014), '#15181b', 0.09, 0.7, -0.22)]],
  tanks: () => ['Spine2', [part(cyl(0.066, 0.4, 12), '#c8cdd1', 0.076, -0.02, -0.21), part(cyl(0.066, 0.4, 12), '#c8cdd1', -0.076, -0.02, -0.21), part(ball(0.066), '#c8cdd1', 0.076, 0.18, -0.21), part(ball(0.066), '#c8cdd1', -0.076, 0.18, -0.21),
    part(box(0.2, 0.035, 0.05), '#23282c', 0, 0.25, -0.2), part(box(0.24, 0.04, 0.03), '#1fd0bd', 0, -0.06, -0.15)]],
  collar: () => ['Neck', [part(ring(0.15, 0.052), '#f0701e', 0, -0.03, 0.015, FLAT), part(box(0.1, 0.16, 0.05), '#f0701e', 0, -0.12, 0.13, 0.25)]],
  mast: (c) => ['Spine2', [part(box(0.16, 0.22, 0.08), '#26405c', 0, 0.02, -0.19), part(cyl(0.008, 0.62, 6), '#d9dee2', -0.06, 0.44, -0.2), part(box(0.035, 0.05, 0.035), '#ffffff', -0.06, 0.77, -0.2), part(box(0.12, 0.07, 0.006), c.plate, -0.125, 0.66, -0.2)]],
  bottle: () => ['Spine2', [part(cyl(0.062, 0.4, 12), '#6f2f23', 0.02, -0.01, -0.21, 0, 0, 0.42), part(ball(0.062), '#6f2f23', -0.062, 0.172, -0.21), part(cyl(0.018, 0.06, 8), '#c9a13a', -0.09, 0.235, -0.21, 0, 0, 0.42)]],
  brow: () => ['Head', [part(box(0.2, 0.12, 0.016), '#1a1b1d', 0, 0.2, 0.105, -0.55), part(box(0.1, 0.045, 0.004), '#3b5a4a', 0, 0.2, 0.116, -0.55)]],
  brim: () => ['Head', [part(ring(0.128, 0.016), '#f2f2ec', 0, 0.118, 0.016, FLAT), part(ball(0.124).scale(1, 0.62, 1.04), '#f2f2ec', 0, 0.128, 0.014), part(box(0.055, 0.04, 0.04), '#2a2c2e', 0, 0.15, 0.13), part(box(0.04, 0.028, 0.012), '#fff0b8', 0, 0.15, 0.153)]],
  scarf: (c) => ['Neck', [part(ring(0.125, 0.056), c.stripe, 0, -0.01, 0.01, FLAT), part(box(0.09, 0.2, 0.03), c.stripe, 0.07, -0.13, 0.125, 0.2)]],
  // The factions slice's drafts. The body's own helmet is the helmet: at its widest it is 0.20 across and reaches from
  // z -0.07 to 0.15, its top at y 0.25. What sits on it is drawn to that size.
  headset: () => ['Head', [...[0.1, -0.1].flatMap((x) => [part(cyl(0.036, 0.028, 12), '#1b1e19', x, 0.105, 0.03, 0, 0, FLAT), part(cyl(0.025, 0.034, 12), '#30352c', x, 0.105, 0.03, 0, 0, FLAT), part(box(0.012, 0.02, 0.085), '#1b1e19', x * 0.98, 0.158, 0.035)]),
    part(box(0.007, 0.007, 0.123), '#1b1e19', 0.075, 0.07, 0.1025, 0.33, -0.444), part(ball(0.011), '#1b1e19', 0.05, 0.05, 0.155)]],
  shemagh: (c) => ['Neck', [part(ring(0.112, 0.036), c.stripe, 0, 0.0, 0.018, FLAT), part(ring(0.122, 0.03), c.stripe, 0, -0.034, 0.026, FLAT + 0.12), part(box(0.075, 0.15, 0.022), c.stripe, 0.062, -0.12, 0.128, 0.22)]],
  bedroll: (c) => ['Spine2', [part(cyl(0.056, 0.36, 16), c.cloth, 0, -0.17, -0.19, 0, 0, FLAT), ...[0.1, -0.1].map((x) => part(cyl(0.059, 0.022, 16), '#2a231b', x, -0.17, -0.19, 0, 0, FLAT))]],
  roll: (c) => ['Spine2', [part(cyl(0.072, 0.4, 12), c.cloth, 0, -0.17, -0.2, 0, 0, FLAT), part(box(0.03, 0.16, 0.16), '#2a231b', 0.11, -0.17, -0.2), part(box(0.03, 0.16, 0.16), '#2a231b', -0.11, -0.17, -0.2)]],
};
/** A crew's kit as [bone name, one geometry] pairs: one draw call per bone that carries something. */
export function kitFor(crew) {
  const byBone = new Map();
  for (const id of crew.kit) { const [bone, parts] = KIT[id](crew); byBone.set(bone, [...(byBone.get(bone) || []), ...parts]); }
  if (crew.head) byBone.set('Head', [...(byBone.get('Head') || []), ...bareHead(crew.head)]);
  return [...byBone].map(([bone, parts]) => [bone, mergeGeometries(parts)]);
}
/** A kit geometry hung on a bone. Bones are in centimetres, so the mount scales metres up to them. */
export function hang(bone, geometry) {
  const mount = new THREE.Group(), mesh = new THREE.Mesh(geometry, KIT_MAT);
  mount.scale.setScalar(100); mesh.castShadow = true; mount.add(mesh); bone.add(mount);
  return mount;
}
