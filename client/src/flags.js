// Capture the flag as it is seen: each side's stand, and its flag on the stand, on a soldier's back or on the ground.
// The rules are in shared/ctf.js; this draws what the sim says (Game keeps the two states and hands them over).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KIT_MAT, part } from './crewkit.js';
import { CTF, HOME, HELD, DOWN } from '../../shared/ctf.js';

/**
 * pole: its height and radius, m. cloth: length, height and the grid it is cut into. back: where the pole sits on a
 * carrier, m behind and above their feet, and how far it tips back, rad. wind: where the cloth of a standing flag
 * points, rad. Colours by side: 1 BLUE, 2 RED.
 */
export const FLAG = { pole: [2.5, 0.022], cloth: [1.05, 0.64, 10, 6], back: [0.24, 0.5, 0.2], wind: 0.9,
  cloth1: '#2a66c8', cloth2: '#c8402a', stripe1: '#e4ecf6', stripe2: '#f6e6e0', glow1: [0.45, 1.0, 2.2], glow2: [2.2, 0.75, 0.45] };

const cyl = (r, h, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg), ball = (r) => new THREE.SphereGeometry(r, 10, 8);

/** One flag: a pole with a cloth that waves. `team` picks its colours. */
class Flag {
  constructor(team) {
    const [H, R] = FLAG.pole, [L, h, nu, nv] = FLAG.cloth;
    this.group = new THREE.Group();
    const pole = new THREE.Mesh(mergeGeometries([part(cyl(R, H), '#c9c4b8', 0, H / 2, 0), part(ball(R * 2.2), '#d8c27a', 0, H + R, 0), part(cyl(R * 1.6, 0.05), '#3a3a3a', 0, H - h - 0.04, 0), part(cyl(R * 1.6, 0.05), '#3a3a3a', 0, H - 0.02, 0)]), KIT_MAT);
    pole.castShadow = true; this.group.add(pole);
    // the cloth: one grid of points drawn from both sides (the kit material shows one side of a face)
    const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 2 * 3), col = new Float32Array(n * 2 * 3), idx = [];
    const main = new THREE.Color(FLAG['cloth' + team]), stripe = new THREE.Color(FLAG['stripe' + team]);
    for (let side = 0; side < 2; side++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = side * n + j * (nu + 1) + i, v = j / nv, c = Math.abs(v - 0.5) < 0.13 ? stripe : main;      // a pale band along the middle
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      if (i < nu && j < nv) { const a = k, b = k + 1, d = k + nu + 1, e = d + 1; if (side) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
    }
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H - h / 2, L / 2), L * 1.3);
    this.mat = KIT_MAT.clone(); this.mat.emissive = main.clone().multiplyScalar(0.22); this.mat.roughness = 0.9;      // it keeps some colour in the dark
    this.cloth = new THREE.Mesh(g, this.mat); this.cloth.castShadow = true; this.group.add(this.cloth);
    this.wave(0, 0);
  }
  /** The cloth at time t, hanging from the pole towards +z; `pull` 0..1 is how hard it streams behind a running carrier. */
  wave(t, pull) {
    const [H] = FLAG.pole, [L, h, nu, nv] = FLAG.cloth, p = this.geo.attributes.position.array, n = (nu + 1) * (nv + 1);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, k = (j * (nu + 1) + i) * 3;
      const x = (Math.sin(u * 6.2 - t * 5.2 + v * 0.9) * 0.075 + Math.sin(u * 2.4 - t * 2.3) * 0.06) * u * (1 + pull * 0.5);
      const sag = (1 - pull) * u * u * 0.16;
      p[k] = x; p[k + 1] = H - 0.03 - v * h - sag; p[k + 2] = u * L * (0.94 + pull * 0.06);
      p[k + n * 3] = x; p[k + n * 3 + 1] = p[k + 1]; p[k + n * 3 + 2] = p[k + 2];
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

/** Both sides' stands and flags. show() puts them into a level; set() says where each flag is; update() moves and waves them. */
export class FlagViews {
  constructor(engine) {
    this.root = new THREE.Group(); this.root.visible = false; engine.scene.add(this.root);
    this.flags = [null, new Flag(1), new Flag(2)]; this.state = null; this.stands = [null];
    for (const team of [1, 2]) {
      const glow = new THREE.Color(...FLAG['glow' + team]), stand = new THREE.Group();
      const base = new THREE.Mesh(mergeGeometries([part(cyl(0.34, 0.1, 20), '#2b2f33', 0, 0.05, 0), part(cyl(0.2, 0.08, 16), FLAG['cloth' + team], 0, 0.14, 0), part(cyl(0.06, 0.3, 10), '#2b2f33', 0, 0.3, 0)]), KIT_MAT);
      base.castShadow = base.receiveShadow = true; stand.add(base);
      // the ring on the floor is how near a soldier must come (CTF.touch); the same kind of material as a supply box's ring
      const ring = new THREE.Mesh(new THREE.RingGeometry(CTF.touch - 0.07, CTF.touch, 56), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; stand.add(ring);
      this.root.add(stand, this.flags[team].group); this.stands.push({ group: stand, ring });
    }
  }
  /** stands: where BLUE's and RED's stand is in this match, [{ x, y, z }, { x, y, z }] (the sim says: a stand may be on a floor of its own, and sides may swap bases); null takes them out of the scene. */
  show(stands) {
    this.root.visible = !!stands; if (!stands) { this.state = null; return; }
    for (const t of [1, 2]) this.stands[t].group.position.set(stands[t - 1].x, stands[t - 1].y, stands[t - 1].z);
  }
  /** state: [{ at, by, x, y, z }, { ... }] for BLUE's and RED's flag. */
  set(state) { this.state = state; }
  /** who(id): { pos, yaw, speed } of a soldier on screen, or null; mine: the id whose view this is (their own flag on the back is not drawn). */
  update(t, who, mine) {
    if (!this.root.visible || !this.state) return;
    for (const team of [1, 2]) {
      const f = this.state[team - 1], g = this.flags[team].group, st = this.stands[team];
      let pull = 0; g.visible = true; g.rotation.set(0, FLAG.wind, 0);
      if (f.at === HELD) {
        const c = f.by === mine ? null : who(f.by);
        if (!c) g.visible = false;
        else {
          const [behind, up, tip] = FLAG.back, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
          g.position.set(c.pos.x + sy * behind, c.pos.y + up, c.pos.z + cy * behind); g.rotation.set(tip, c.yaw, 0, 'YXZ'); pull = Math.min(1, c.speed / 5);
        }
      } else if (f.at === DOWN) { g.position.set(f.x, f.y, f.z); g.rotation.set(0.1, FLAG.wind + 1.3, 0.07); }
      else g.position.set(st.group.position.x, st.group.position.y + 0.12, st.group.position.z);
      if (g.visible) this.flags[team].wave(t + team * 1.7, pull);
      st.ring.material.opacity = f.at === HOME ? 0.5 + Math.sin(t * 2.4 + team) * 0.12 : 0.22;      // a stand without its flag is dim
    }
  }
}
