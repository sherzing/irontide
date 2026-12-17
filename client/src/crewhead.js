// A head without a helmet, for a crew that wears none (`head` on a crew in shared/crews.js): a skull drawn ring by ring
// from chin to crown, a face pressed into it, ears, a neck, and what he wears on it. In the Head bone's own frame like
// the kit (crewkit.js), in metres: y up along the bone, z to his front, x to his left. The body is built round a helmet
// 0.20 across, 0.23 deep and 0.26 high: a head with what it wears stays inside that, or it reads as a ball on the body.
// Judge a change on the sheet: node scripts/crew-sheet.mjs out.jpg <crew> view=close (and turn=1.5708 for the profile).
import * as THREE from 'three';
import { part } from './crewkit.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (x, s) => Math.exp(-(x * x) / (s * s));
const line = (pts, a) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < a) i++; const p = pts[i - 1], q = pts[i]; return p[1] + (q[1] - p[1]) * Math.max(0, Math.min(1, (a - p[0]) / (q[0] - p[0]))); };
const Y0 = 0.012, H = 0.235, ZC = 0.025;      // the chin's height on the bone, chin to crown, and the upright axis the rings are drawn round
const up = (t) => Y0 + H * t;      // t: 0 at the chin, 1 at the crown. Mouth 0.21, under the nose 0.31, eyes 0.52, brow 0.59, hairline 0.8
// a ring at height t: half its width, how far it reaches in front of the axis, how far behind. Above 0.7 the skull is a dome.
const RINGS = [[-0.03, 0.006, 0.02, 0.006], [0, 0.03, 0.062, 0.03], [0.05, 0.04, 0.082, 0.045], [0.12, 0.052, 0.088, 0.055], [0.22, 0.062, 0.09, 0.064], [0.32, 0.069, 0.09, 0.072],
  [0.42, 0.074, 0.089, 0.082], [0.52, 0.076, 0.088, 0.092], [0.6, 0.078, 0.091, 0.097], [0.7, 0.08, 0.088, 0.099]];
const ringAt = (t) => { if (t >= 0.7) { const k = Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2)); return [0.08 * k, 0.088 * k, 0.099 * k]; } return [1, 2, 3].map((k) => line(RINGS.map((r) => [r[0], r[k]]), t)); };
const ring = (t) => { const a = ringAt(t - 0.025), b = ringAt(t), c = ringAt(t + 0.025); return b.map((v, k) => (a[k] + 2 * v + c[k]) / 4); };      // the corners between the rings rounded off
// by the angle from his front, degrees: above the first line he has hair, below the second a beard
const HAIRLINE = [[0, 0.8], [40, 0.8], [75, 0.62], [92, 0.47], [100, 0.56], [125, 0.4], [180, 0.3]], BEARDLINE = [[0, 0.175], [22, 0.175], [50, 0.33], [92, 0.47], [104, 0]];

/** The skin's surface at height t and angle th round the axis (0: his front), as [x, y, z] from the axis at the chin's height. */
function surface(t, th) {
  const [w, f, k] = ring(t), sx = Math.sin(th), cz = Math.cos(th), e = 2 / 2.3;
  const x = w * Math.sign(sx) * Math.abs(sx) ** e, ax = Math.abs(x);
  let z = (cz > 0 ? f : k) * Math.sign(cz) * Math.abs(cz) ** e;
  const nose = (t < 0.345 ? 0.026 * smooth(0.295, 0.345, t) : Math.max(0, 0.026 - 0.022 * (t - 0.345) / 0.205) * (1 - smooth(0.55, 0.6, t))) * bell(x, 0.0145 - 0.0065 * smooth(0.345, 0.55, t));
  const brow = 0.0055 * bell(t - 0.59, 0.03) * (1 - smooth(0.05, 0.075, ax)), socket = -0.008 * bell(ax - 0.032, 0.015) * bell(t - 0.52, 0.032), cheek = 0.003 * bell(ax - 0.05, 0.02) * bell(t - 0.4, 0.06);
  const lips = 0.0045 * bell(t - 0.225, 0.022) * bell(x, 0.03) - 0.003 * bell(t - 0.213, 0.008) * (1 - smooth(0.02, 0.028, ax)), chin = 0.004 * bell(t - 0.07, 0.05) * bell(x, 0.024);
  z += smooth(0, 0.4, cz) * (nose + brow + socket + cheek + lips + chin);
  return [x, up(t), z];
}
/** How far in front of the axis the face is at height t, x to the side: where to set an eye, a brow, a pair of glasses. */
function faceAt(t, x) {
  let lo = 0, hi = Math.PI / 2;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (surface(t, mid)[0] < Math.abs(x)) lo = mid; else hi = mid; }
  return ZC + surface(t, lo)[2];
}

/**
 * A head as the parts of one kit geometry for the Head bone. head: { skin, hair, beard: 'full' | 'stubble' (with a
 * moustache), cap: the colour of a flat wool cap, glasses: the colour of a pair of dark glasses }.
 */
/** far: the same head in a tenth of the triangles, for a soldier too far off to show the difference (Characters.update). */
export function bareHead(head, far = false) {
  const skin = new THREE.Color(head.skin), hair = new THREE.Color(head.hair), lip = skin.clone().lerp(new THREE.Color('#7a3f3a'), 0.35), dark = new THREE.Color('#2a1d18');
  // rings closer together over the face, corners closer together at the front
  const ts = [];
  if (far) { ts.push(-0.03, 0.035); for (let t = 0.1; t < 0.899; t += 0.04) ts.push(t); ts.push(0.9, 0.95, 1); }
  else { for (let t = -0.03; t < 0.099; t += 0.026) ts.push(t); for (let t = 0.1; t < 0.899; t += 0.0125) ts.push(t); for (let i = 0; i <= 5; i++) ts.push(0.9 + 0.02 * i); }
  const M = far ? 28 : 80, pos = [], col = [], idx = [], c = new THREE.Color(), out = new THREE.Vector3();
  for (const t of ts) for (let j = 0; j < M; j++) {
    const s = -Math.PI + 2 * Math.PI * j / M, [x, y, z] = surface(Math.min(t, 1), s - 0.42 * Math.sin(s)), ax = Math.abs(x), a = Math.abs(Math.atan2(x, z)) * 180 / Math.PI;
    const hl = line(HAIRLINE, a), hw = smooth(hl - 0.07, hl + 0.04, t), bl = line(BEARDLINE, a);
    const tache = smooth(0.238, 0.255, t + 0.0009 * a) * (1 - smooth(0.285, 0.305, t + 0.0009 * a)) * (1 - smooth(19, 27, a)), bw = head.beard ? Math.max((1 - smooth(bl - 0.04, bl + 0.035, t)) * (1 - smooth(100, 110, a)), tache) : 0;      // the moustache droops at its ends
    const full = head.beard === 'full' ? bw : 0, low = full * (1 - smooth(0.05, 0.2, t)) * (1 - smooth(30, 60, a));      // low: the beard under the chin, which hangs
    out.set(x, (y - up(0.55)) * 0.6, z).normalize().multiplyScalar(0.005 * hw + (0.006 + 0.007 * low) * full);
    pos.push(x + out.x, y + out.y - 0.012 * low, ZC + z + out.z);
    const front = smooth(0, 0.4, Math.cos(Math.atan2(x, z))), mouth = 1 - smooth(0.019, 0.027, ax);
    c.copy(skin).multiplyScalar(1 - front * (0.28 * bell(ax - 0.032, 0.014) * bell(t - 0.52, 0.025) + 0.2 * bell(t - 0.3, 0.015) * bell(x, 0.015)));      // shade in the eye sockets and under the nose
    c.lerp(lip, front * bell(t - 0.218, 0.016) * mouth).lerp(dark, 0.7 * front * bell(t - 0.213, 0.006) * mouth);
    c.lerp(hair, Math.max(hw, head.beard === 'full' ? bw : Math.max(0.5 * bw, 0.9 * tache * (head.beard ? 1 : 0))));
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < ts.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, d = a + M, e = b + M; idx.push(a, b, d, b, e, d); }
  let skull = new THREE.BufferGeometry();
  skull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); skull.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); skull.setIndex(idx); skull.computeVertexNormals();
  skull = skull.toNonIndexed();
  const flesh = '#' + skin.clone().multiplyScalar(0.92).getHexString(), w = ring(0.45)[0], eyeY = up(0.517), parts = [skull];
  const blob = (x, y, z) => new THREE.SphereGeometry(1, far ? 6 : 10, far ? 4 : 8).scale(x, y, z), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  parts.push(part(new THREE.CylinderGeometry(0.052, 0.06, 0.2, far ? 8 : 14), flesh, 0, Y0 - 0.05, ZC - 0.024, 0.14));      // the neck, down into the collar
  for (const s of [1, -1]) {
    parts.push(part(blob(0.009, 0.03, 0.017), flesh, s * (w + 0.002), up(0.45), ZC - 0.006, 0, -s * 0.5));      // an ear, standing off at the back
    parts.push(part(box(0.034, 0.005, 0.007), head.hair, s * 0.032, up(0.582), faceAt(0.582, 0.032) + 0.001, 0, s * 0.25, s * 0.07));      // a brow, lower towards the nose
    if (!head.glasses) parts.push(part(blob(0.0125, 0.0045, 0.005), '#15110e', s * 0.032, eyeY, faceAt(0.517, 0.032) + 0.0005, 0, s * 0.22));      // an eye in the socket's shade
    else parts.push(part(box(0.05, 0.035, 0.006), head.glasses, s * 0.034, eyeY - 0.004, faceAt(0.517, 0.034) + 0.013, 0.1, s * 0.18), part(box(0.004, 0.006, 0.092), head.glasses, s * 0.069, eyeY + 0.004, ZC + 0.045, 0, -s * 0.2));      // a lens and its arm to the ear
  }
  if (head.glasses) parts.push(part(box(0.022, 0.006, 0.005), head.glasses, 0, eyeY + 0.006, faceAt(0.52, 0) + 0.008));
  if (head.cap) parts.push(part(new THREE.CylinderGeometry(0.086, 0.09, 0.04, far ? 12 : 20), head.cap, 0, up(0.94), ZC + 0.004, -0.06),      // a flat wool cap: its crown, and the rim it is rolled up into
    part(new THREE.TorusGeometry(0.083, 0.016, far ? 5 : 8, far ? 12 : 20), '#' + new THREE.Color(head.cap).multiplyScalar(0.8).getHexString(), 0, up(0.845), ZC + 0.004, Math.PI / 2 - 0.06));
  return parts;
}
