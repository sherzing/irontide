// Sabotage as it is seen: the two sites marked on the ground, and the charge on a soldier's back, on the ground or set.
// The rules are in shared/sabotage.js; this draws what the sim says (Game keeps the state and hands it over).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KIT_MAT, part } from './crewkit.js';
import { SAB, HELD, DOWN, SET } from '../../shared/sabotage.js';

/**
 * paint: the colour of a site's marking. letter: the size of its letter on the ground, m. back: where the charge sits
 * on its carrier, m behind and above their feet. lamp: the colour of the charge's lamp while it is safe and once it is
 * set. blink: seconds between two flashes of a set charge's lamp with `far` seconds or more to go, and with none.
 */
export const CHARGE = { paint: '#ffb347', letter: 2.2, back: [0.2, 1.12], lamp: [0.25, 0.9, 0.5], armed: [2.6, 0.25, 0.12], blink: [1, 0.12], far: 30 };

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg);
/** Seconds between two ticks (and two flashes) of a set charge with `left` s on its fuse: slower far off, fast at the end. */
export const tickEvery = (left) => CHARGE.blink[1] + (CHARGE.blink[0] - CHARGE.blink[1]) * Math.min(1, Math.max(0, left) / CHARGE.far);

/** A letter painted on the ground: a canvas on a flat square. */
function letter(ch) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.font = '700 108px "Saira Extra Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(CHARGE.letter, CHARGE.letter), new THREE.MeshBasicMaterial({ map: tex, color: CHARGE.paint, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03;
  return m;
}

/** The sites and the charge. show() puts them into a level; set() says where the charge is; update() moves it and blinks its lamp. */
export class ChargeViews {
  constructor(engine) {
    this.root = new THREE.Group(); this.root.visible = false; engine.scene.add(this.root);
    this.sites = []; this.state = null; this.blinkAt = 0;
    // the charge: a satchel with two straps, a timer's box on top and a lamp
    const g = this.charge = new THREE.Group();
    const body = new THREE.Mesh(mergeGeometries([part(box(0.36, 0.2, 0.24), '#4b4a36', 0, 0.1, 0), part(box(0.38, 0.03, 0.26), '#3a3929', 0, 0.2, 0), part(box(0.04, 0.21, 0.25), '#2c2b20', -0.1, 0.1, 0), part(box(0.04, 0.21, 0.25), '#2c2b20', 0.1, 0.1, 0),
      part(box(0.14, 0.05, 0.1), '#1d1f21', 0, 0.24, 0), part(cyl(0.012, 0.06, 6), '#1d1f21', 0.05, 0.29, 0.03)]), KIT_MAT);
    body.castShadow = true; g.add(body);
    this.lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...CHARGE.lamp), toneMapped: false });
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), this.lampMat); this.lamp.position.set(0.05, 0.33, 0.03); g.add(this.lamp);
    this.root.add(g);
  }
  /** sites: [{ id, x, y, z }] of this match, or null to take everything out of the scene. */
  show(sites) {
    for (const s of this.sites) { this.root.remove(s.group); s.ring.geometry.dispose(); s.ring.material.dispose(); s.letter.geometry.dispose(); s.letter.material.map.dispose(); s.letter.material.dispose(); }
    this.sites = []; this.root.visible = !!sites; if (!sites) { this.state = null; return; }
    for (const s of sites) {
      const group = new THREE.Group(); group.position.set(s.x, s.y, s.z);
      // the ring is the site's edge (SAB.site): inside it the charge may be set
      const ring = new THREE.Mesh(new THREE.RingGeometry(SAB.site - 0.09, SAB.site, 72), new THREE.MeshBasicMaterial({ color: CHARGE.paint, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
      const l = letter(s.id);
      group.add(ring, l); this.root.add(group); this.sites.push({ id: s.id, group, ring, letter: l });
    }
  }
  /** state: { at, by, x, y, z, site } of the charge, as Game keeps it. */
  set(state) { this.state = state; }
  /** t: the engine's clock. who(id): { pos, yaw } of a soldier on screen, or null. mine: the id whose view this is (the charge on their own back is not drawn). left: s on the fuse. */
  update(t, who, mine, left) {
    const st = this.state; if (!this.root.visible || !st) return;
    const g = this.charge; g.visible = st.at === HELD || st.at === DOWN || st.at === SET;
    if (st.at === HELD) {
      const c = st.by === mine ? null : who(st.by);
      if (!c) g.visible = false;
      else { const [behind, up] = CHARGE.back, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw); g.position.set(c.pos.x + sy * behind, c.pos.y + up, c.pos.z + cy * behind); g.rotation.set(Math.PI / 2, c.yaw, 0, 'YXZ'); }      // flat against the back
    } else if (st.at === DOWN) { g.position.set(st.x, st.y, st.z); g.rotation.set(0, 0.7, 0.12); }
    else if (st.at === SET) { g.position.set(st.x, st.y, st.z); g.rotation.set(0, 0.7, 0); }
    // the lamp: steady while the charge is safe, flashing once it is set, faster as the fuse runs down
    const armed = st.at === SET, every = tickEvery(left), on = !armed || (t % every) < Math.min(0.09, every * 0.5);
    this.lampMat.color.setRGB(...(armed ? CHARGE.armed : CHARGE.lamp)); this.lamp.visible = on;
    for (const s of this.sites) { const here = armed && st.site === s.id; s.ring.material.opacity = here ? 0.5 + Math.sin(t * 9) * 0.3 : 0.5 + Math.sin(t * 2.1) * 0.08; s.ring.material.color.set(here ? '#ff5a3c' : CHARGE.paint); s.letter.material.color.set(here ? '#ff5a3c' : CHARGE.paint); }
  }
}
