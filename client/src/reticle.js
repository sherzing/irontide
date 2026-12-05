// The sight's reticle, drawn over the picture at the screen's own resolution.
//
// The reticle is part of the weapon's lens (lensMaterial in viewmodel.js), so it is drawn at the size the picture is
// drawn at. A setting that draws the picture smaller than the screen and lets the browser stretch it (the UHD 770
// setting: at most 1536 x 864; any setting once the frame-rate governor shrinks it) leaves a dot of one or two drawn
// pixels, stretched: a coarse blob where the player aims. So while the sights are up and the picture is smaller than
// the screen, the same reticle is drawn here, on a small canvas over the picture, and the lens keeps its glass only.
// It is the same shape by the same rule: collimated, it depends only on the angle between the eye's ray and the bore.
import * as THREE from 'three';
import { VM_SCALE } from './vmkit.js';

/** The reticle as lensMaterial draws it, in radians from the bore's axis: the dot's radius; the ring's radius and half its width; half a tick's width, and where a tick ends. */
export const RETICLE = { dot: 0.0011, ring: 0.0118, ringW: 0.0007, tickW: 0.0006, tickTo: 0.0152 };
const SIZE = 360;                    // the canvas's side, CSS px: the ring at the strongest zoom on a tall screen fits twice over
const SHARP = 0.95;                  // a picture drawn at this share of the screen's pixels or more shows its own reticle
const FROM = 0.8;                    // how far the sights must be up (0 to 1) before this one begins to take over
const _mv = new THREE.Matrix4(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _p = new THREE.Vector3();

/** The corners of a flat, convex lens in its own frame, in order round it: the hull of its vertices. */
function outline(geo) {
  const P = geo.attributes.position, pts = [];
  for (let i = 0; i < P.count; i++) pts.push([P.getX(i), P.getY(i), P.getZ(i)]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (list) => { const h = []; for (const p of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(pts), ...half([...pts].reverse())];
}

export class Reticle {
  constructor(engine) {
    this.engine = engine; this.shown = false; this.outlines = new WeakMap();
    const c = this.canvas = document.createElement('canvas'); c.id = 'reticle';
    Object.assign(c.style, { position: 'fixed', left: '0', top: '0', width: SIZE + 'px', height: SIZE + 'px', pointerEvents: 'none', display: 'none' });
    const hud = document.getElementById('hud');                      // inside the HUD it goes when the HUD goes (the menu); first in it, so everything else lies over it
    if (hud) hud.insertBefore(c, hud.firstChild); else document.body.appendChild(c);
    this.g = c.getContext('2d');
  }
  hide() { if (this.shown) { this.canvas.style.display = 'none'; this.shown = false; } return 0; }
  /**
   * lens: the sight's window (a mesh under the camera), or null. ads: how far the sights are up, 0 to 1.
   * Returns the share of the reticle drawn here, 0 to 1: the lens draws the rest of it.
   */
  draw(lens, ads) {
    const dpr = devicePixelRatio || 1, W = innerWidth, H = innerHeight, buf = this.engine.renderer.domElement.height;
    if (!lens || ads <= FROM || buf >= H * dpr * SHARP) return this.hide();
    const cam = this.engine.camera, e = cam.projectionMatrix.elements, s = VM_SCALE.value, kx = e[0] * s * W / 2, ky = e[5] * s * H / 2;
    lens.updateWorldMatrix(true, false);
    _mv.multiplyMatrices(cam.matrixWorldInverse, lens.matrixWorld);
    _r.set(1, 0, 0).transformDirection(_mv); _u.set(0, 1, 0).transformDirection(_mv); _f.set(0, 0, -1).transformDirection(_mv);
    if (_f.z > -0.5) return this.hide();                              // the sight does not point where the eye looks
    // where a ray at the angle (ax, ay) from the bore meets the screen, CSS px
    const at = (ax, ay) => { const x = _f.x + _r.x * ax + _u.x * ay, y = _f.y + _r.y * ax + _u.y * ay, z = -(_f.z + _r.z * ax + _u.z * ay); return [W / 2 + x / z * kx, H / 2 - y / z * ky]; };
    const [cx, cy] = at(0, 0);
    if (cx < -SIZE || cy < -SIZE || cx > W + SIZE || cy > H + SIZE) return this.hide();
    const c = this.canvas, g = this.g, px = Math.round(SIZE * dpr);
    if (c.width !== px) c.width = c.height = px;
    if (!this.shown) { c.style.display = 'block'; this.shown = true; }
    const left = Math.round((cx - SIZE / 2) * dpr) / dpr, top = Math.round((cy - SIZE / 2) * dpr) / dpr;      // on whole screen pixels: half a pixel off and every line is soft
    c.style.transform = `translate(${left}px, ${top}px)`;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px);
    g.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);         // from here on: the screen's own CSS px
    // only through the glass: the lens's outline as the screen shows it
    let line = this.outlines.get(lens); if (!line) this.outlines.set(lens, line = outline(lens.geometry));
    g.save(); g.beginPath();
    for (const [i, p] of line.entries()) { _p.set(p[0], p[1], p[2]).applyMatrix4(_mv); const x = W / 2 + _p.x / -_p.z * kx, y = H / 2 - _p.y / -_p.z * ky; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.clip();
    const R = RETICLE, share = Math.min(1, (ads - FROM) / (1 - FROM)), thin = 1.2 / dpr, k = Math.min(kx, ky);      // k: CSS px to a radian at the bore; thin: no line under 1.2 screen pixels
    g.globalAlpha = share; g.strokeStyle = g.fillStyle = '#ff4a2e'; g.shadowColor = 'rgba(255, 52, 24, 0.9)'; g.shadowBlur = 3.5 * dpr; g.lineCap = 'butt';
    g.lineWidth = Math.max(thin, 2 * R.ringW * k); g.beginPath();
    for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, [x, y] = at(Math.cos(a) * R.ring, Math.sin(a) * R.ring); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.globalAlpha = share * 0.85; g.stroke();
    g.lineWidth = Math.max(thin, 2 * R.tickW * k); g.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(...at(dx * R.ring, dy * R.ring)); g.lineTo(...at(dx * R.tickTo, dy * R.tickTo)); }
    g.stroke();
    g.globalAlpha = share; g.fillStyle = '#ff6a48'; g.beginPath(); g.arc(cx, cy, Math.max(1.3 / dpr, R.dot * k), 0, Math.PI * 2); g.fill();
    g.restore(); g.globalAlpha = 1;
    return share;
  }
}
