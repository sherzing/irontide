// What lies beyond a level's edge on the settings that draw detail (detail.js FAR): hills behind a town, a church
// over its roofs. Nobody gets there and no bullet does: looks only, no shadow, a few thousand triangles.
import * as THREE from 'three';

export function addFarBuilders(B, { rng }) {
  /**
   * Hills on an arc of bearings round a point (0 is north, 90 east): ridges one behind the other, each further,
   * higher and paler than the one before. r: how far the first is, h: how high, rows: how many ridges. An end runs
   * down to the ground as a spur, the further ridges reaching further out: `ends` is how many degrees a spur takes.
   */
  B.hills = (k, o) => {
    const { cx = 0, cz = 0, from = 0, to = 180, r = 420, h = 60, rows = 3, seed = 7, y = -2, ends = 34, wood = '#2c3d27', top = '#6d6a4e', far = '#7f93a0' } = o, R = rng(seed);
    const cWood = new THREE.Color(wood), cTop = new THREE.Color(top), cFar = new THREE.Color(far), rad = THREE.MathUtils.degToRad, BANDS = [0, 0.3, 0.62, 1];
    for (let row = 0; row < rows; row++) {
      const t = rows > 1 ? row / (rows - 1) : 0, rr = r * (1 + row * 0.55), hh = h * (1 + row * 0.7), a0 = from - row * 7, a1 = to + row * 7, span = a1 - a0;
      const n = Math.max(12, Math.round(span)), ph = [R() * 9, R() * 9, R() * 9, R() * 9, R() * 9, R() * 9];
      // a ridge's crest along its arc (u from 0 to 1): slow swells with knolls and notches on them. At an end it runs
      // down as a spur: steep from the top, long and low at the foot, and never a straight line
      const spur = (d) => { const e = Math.min(1, Math.max(0, d * span / ends)); return e * e * (3 - 2 * e) * (0.55 + 0.45 * e); };
      const crest = (u) => hh * (0.42 + 0.3 * Math.sin(u * 7.1 + ph[0]) * Math.sin(u * 2.3 + ph[1]) + 0.2 * Math.sin(u * 13.7 + ph[2]) ** 2 + 0.28 * Math.sin(u * 3.9 + ph[3]) ** 2
        + 0.05 * Math.sin(u * span * 0.9 + ph[4]) + 0.03 * Math.sin(u * span * 1.7 + ph[5])) * spur(Math.min(u, 1 - u));
      const at = (u, up, out) => { const a = rad(a0 + span * u); return [cx + Math.sin(a) * (rr + out), y + up, cz - Math.cos(a) * (rr + out)]; };
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n, c0 = crest(u0), c1 = crest(u1);
        for (let b = 0; b < 3; b++) {      // woods below, heath and rock above; the slope leans away from whoever looks, and a far ridge is paler
          const f0 = BANDS[b], f1 = BANDS[b + 1], col = '#' + cWood.clone().lerp(cTop, b / 2 * (0.75 + 0.25 * Math.sin(i * 1.7 + row))).lerp(cFar, 0.06 + t * 0.34).getHexString();
          k.quad('matte', at(u0, c0 * f0, c0 * f0 * 1.3), at(u1, c1 * f0, c1 * f0 * 1.3), at(u1, c1 * f1, c1 * f1 * 1.3), at(u0, c0 * f1, c0 * f1 * 1.3), col, 40);
        }
      }
    }
  };

  /** A church seen over the roofs: a nave, a square tower with louvres and a clock on every side, a spire. yaw in degrees. */
  B.church = (k, o) => {
    const { x, z, yaw = 0, tower = 30, spire = 22, w = 8, stone = '#b9ad98', nave = 26 } = o, s = w / 2;
    k.push(x, 0, z, THREE.MathUtils.degToRad(yaw));
    k.box('wall', 0, tower / 2, 0, w, tower, w, stone);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box('wall', dx * (s - 0.15), (tower + 1.4) / 2, dz * (s - 0.15), 1.3, tower + 1.4, 1.3, stone);      // the corners stand proud, and a little higher
    k.box('wall', 0, tower + 0.35, 0, w + 0.9, 0.7, w + 0.9, stone);
    for (let i = 0; i < 4; i++) {
      k.push(0, 0, 0, i * Math.PI / 2);
      k.box('dark', 0, tower - 5.2, s + 0.03, w * 0.34, 4.4, 0.12, '#17181a');                                         // the louvres of the bell chamber
      k.cyl('matte', [0, tower - 10.6, s + 0.02], [0, tower - 10.6, s + 0.16], 1.45, 1.45, '#e9e3d2', 20);               // a clock face
      k.box('dark', 0, tower - 10.2, s + 0.2, 0.09, 1.0, 0.04, '#1a1a1a'); k.box('dark', 0.3, tower - 10.6, s + 0.2, 0.7, 0.09, 0.04, '#1a1a1a');
      k.pop();
    }
    k.cyl('slate', [0, tower + 0.7, 0], [0, tower + 0.7 + spire, 0], w * 0.6, 0.06, '#ffffff', 8);
    k.cyl('paint', [0, tower + 0.7 + spire, 0], [0, tower + 2.4 + spire, 0], 0.05, 0.05, '#b89a4a', 5);
    const nh = tower * 0.42, nw = w * 1.7;                                                                             // the nave, east of the tower, under a steep roof
    k.box('wall', s + nave / 2, nh / 2, 0, nave, nh, nw, stone);
    for (const d of [-1, 1]) k.quad('slate', [s, nh, d * (nw / 2 + 0.4)], [s + nave, nh, d * (nw / 2 + 0.4)], [s + nave, nh + nw * 0.55, 0], [s, nh + nw * 0.55, 0], '#ffffff');
    for (const d of [-1, 1]) k.quad('slate', [s + nave, nh, d * (nw / 2 + 0.4)], [s, nh, d * (nw / 2 + 0.4)], [s, nh + nw * 0.55, 0], [s + nave, nh + nw * 0.55, 0], '#ffffff');      // the same two, seen from below
    k.quad('wall', [s + nave, nh, nw / 2], [s + nave, nh, -nw / 2], [s + nave, nh + nw * 0.55, 0], [s + nave, nh + nw * 0.55, 0], stone);                                             // the far gable
    k.pop();
  };
}
