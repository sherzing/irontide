// The building-site set: what a tower under construction is dressed with (Slipform). Looks only: whatever stops a
// soldier is a solid of the level (shared/levels/slipform.js), and what is drawn here fills that solid or hangs
// where nobody walks.
//   siteNet · guardrail · scaffold · towerCrane · hoist · rebar · rebarLine · rebarMat · siteStack · festoon · storeys
//   nosing · formBeams · yokes · trim
// Nets and mesh panels are see-through and drawn over the haze: VEIL below, engine.veil.
import * as THREE from 'three';
import { G } from './globals.js';
import { canvasTex } from './materials.js';

/**
 * How nets are drawn. A net is a sheet of threads with sky behind it: drawn with the scene, the haze of that sky
 * would be laid over the net too, and it would fade out before the horizon. So it is drawn after the haze, over the
 * finished picture, and asks the scene's depth by hand whether something stands before it. Its threads are worked out
 * per pixel: near, each is seen; far, where a mesh is smaller than a pixel, the sheet has the tone its threads add up
 * to, so it neither flickers nor vanishes. aNet: [a mesh's width, a thread's width, the length of a strip or 0].
 */
const VEIL = {
  vertex: /* glsl */`
    attribute vec3 aNet; varying vec3 vCol, vNrm, vNet; varying vec2 vUv; varying float vDist;
    void main(){ vCol = color; vNrm = normal; vNet = aNet; vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragment: /* glsl */`
    uniform sampler2D tSceneDepth; uniform vec4 uVeil; uniform vec3 uSunDir, uSunCol, uSkyCol;
    varying vec3 vCol, vNrm, vNet; varying vec2 vUv; varying float vDist;
    float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
    void main(){
      float scene = uVeil.w / (texture2D(tSceneDepth, gl_FragCoord.xy * uVeil.xy).r * 2.0 - 1.0 + uVeil.z);      // how far the scene is here, m
      if (vDist > scene + 0.02 + vDist * 0.001) discard;
      float cell = vNet.x, th = vNet.y; vec2 fw = fwidth(vUv);
      vec2 d = abs(fract(vUv / cell - 0.5) - 0.5) * cell;                                   // to the nearest thread, each way
      vec2 line = 1.0 - smoothstep(th * 0.5 - fw * 0.6, th * 0.5 + fw * 0.6, d);
      line = mix(line, vec2(th / cell), smoothstep(0.2, 0.55, fw / cell));
      float a = 1.0 - (1.0 - line.x) * (1.0 - line.y), tone = 1.0;
      if (vNet.z > 0.0) {                                                                   // a net: strips laced to each other, hemmed and tied at every slab
        float seam = 1.0 - smoothstep(0.05, 0.05 + fw.x, (0.5 - abs(fract(vUv.x / vNet.z) - 0.5)) * vNet.z);
        float hem = 1.0 - smoothstep(0.035, 0.035 + fw.y, abs(fract(vUv.y / 4.0 + 0.5) - 0.5) * 4.0);
        a = max(mix(a, 1.0 - (1.0 - a) * (1.0 - a), seam), hem * 0.92);
        tone = 0.84 + 0.3 * h11(floor(vUv.x / vNet.z) + 3.0) - hem * 0.3;
      }
      float s = dot(normalize(vNrm), uSunDir);
      float sun = (s > 0.0) == gl_FrontFacing ? abs(s) : abs(s) * 0.75;                     // the sun on the side seen, or through the cloth
      gl_FragColor = vec4(vCol * tone * (uSkyCol * 0.55 + uSunCol * sun * 0.3183), a);
    }`,
};
let veilMat = null;
export function veilMaterial() {
  return veilMat ||= new THREE.ShaderMaterial({
    uniforms: { tSceneDepth: G.tSceneDepth, uVeil: G.uVeil, uSunDir: G.uSunDir, uSunCol: G.uSunCol, uSkyCol: G.uSkyCol },
    vertexShader: VEIL.vertex, fragmentShader: VEIL.fragment, vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  });
}
const NET = [0.018, 0.0042, 3.07], MESH = [0.1, 0.006, 0];      // a debris net; a welded mesh panel

/** Materials of this set that are neither a picture on disk nor one of the kit's own. */
const made = {};
export function siteMaterial(key) {
  if (key !== 'rebarmat') return null;
  return made[key] ||= (() => {
    // reinforcement laid out for the next slab: two layers of bars a hand apart, seen from above
    const map = canvasTex(256, (g, s) => {
      g.clearRect(0, 0, s, s);
      for (const [c, w, off] of [['#5a3526', 7, 0], ['#7d4a34', 6, 0.5]]) for (let i = 0; i < 4; i++) { g.fillStyle = c; const p = (i + 0.5) * s / 4; if (off) g.fillRect(0, p - w / 2, s, w); else g.fillRect(p - w / 2, 0, w, s); }
      g.fillStyle = 'rgba(190,190,180,0.9)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) g.fillRect((i + 0.5) * s / 4 - 2, (j + 0.5) * s / 4 - 2, 4, 4);      // tie wire
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.75, metalness: 0.3, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  })();
}

export function addSiteBuilders(B, { rng }) {
  const GALV = '#b9c0c4', DARK = '#2b2d2f', RUST = '#7b4a36';

  /** The net on one face: from a to b ([x, z]) between y0 and y1, facing `out` ([x, z]). ties: the heights it is tied at (each slab). */
  B.siteNet = (k, o) => {
    const { a, b, y0, y1, out, color = '#35804f', ties = [], every = 7 } = o;
    k.veil([a[0], y0, a[1]], [b[0], y0, b[1]], y1, color, NET, out);
    // what it hangs on, a hand inside it: a wire along its top and at every slab, a tube up it every few metres
    const ix = -out[0] * 0.05, iz = -out[1] * 0.05, len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / every));
    for (const y of [y1 - 0.03, ...ties]) k.cyl('dark', [a[0] + ix, y, a[1] + iz], [b[0] + ix, y, b[1] + iz], 0.012, 0.012, '#3c4347', 5);
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t + ix, z = a[1] + (b[1] - a[1]) * t + iz; k.cyl('gloss', [x, y0, z], [x, y1, z], 0.022, 0.022, GALV, 5); }
  };

  /** A guard rail from a to b ([x, z]) on the floor at y: posts, rails, a toe board and a panel of mesh. h above 1.3 m: a screen, with a rail every metre. */
  B.guardrail = (k, o) => {
    const { a, b, y, h = 1.1, mesh = true, toe = true, color = GALV, board = '#d2aa2a' } = o;
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < 0.05) return;
    const n = Math.max(1, Math.round(len / 2.2)), rails = h > 1.3 ? Array.from({ length: Math.round(h) }, (_, i) => (i + 1) * h / Math.round(h) - 0.02) : [h - 0.02, h * 0.5];
    for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, z = a[1] + dz * i / n; k.cyl('gloss', [x, y, z], [x, y + h, z], 0.022, 0.022, color, 6); k.box('steel', x, y + 0.015, z, 0.12, 0.03, 0.12, '#6a7074'); }
    for (const r of rails) k.cyl('gloss', [a[0], y + r, a[1]], [b[0], y + r, b[1]], 0.019, 0.019, color, 6);
    if (toe) k.beam('paint', [a[0], y + 0.08, a[1]], [b[0], y + 0.08, b[1]], 0.028, 0.15, board);
    if (mesh) k.veil([a[0], y + (toe ? 0.16 : 0.02), a[1]], [b[0], y + (toe ? 0.16 : 0.02), b[1]], y + h - 0.03, '#aeb6bb', MESH);
  };

  /**
   * The scaffold on a short face: xi the building's side, xo the outer one, from z0 to z1, a deck at each of `levels`.
   * Outer standards every `step` m, inner ones only at the two ends (between them one walks on and off the slab);
   * ledgers under every deck, two guard rails and a toe board outside and at the ends, a brace across every other bay,
   * and the needles under the lowest deck that carry it all. wells: { [a deck's height]: [z0, z1] of the stair's well in it }.
   */
  B.scaffold = (k, o) => {
    const { xi, xo, z0, z1, levels, top, step = 3 } = o, T = 0.024, e = Math.sign(xo - xi), lo = levels[0];
    const zs = []; for (let z = z0; z <= z1 + 0.01; z += step) zs.push(z);
    for (const z of zs) k.cyl('gloss', [xo, lo - 0.5, z], [xo, top, z], T, T, GALV, 6);
    for (const z of [z0, z1]) k.cyl('gloss', [xi + e * 0.06, lo - 0.5, z], [xi + e * 0.06, top, z], T, T, GALV, 6);
    for (const y of levels) {
      for (const x of [xo, xi + e * 0.06]) k.cyl('gloss', [x, y - 0.14, z0], [x, y - 0.14, z1], T, T, GALV, 6);
      const well = (o.wells || {})[y];                                                      // over a flight's well the tubes across stop short: a head comes up through there
      for (const z of zs) k.cyl('gloss', [xi + e * 0.06, y - 0.19, z], [well && z > well[0] - 0.01 && z < well[1] + 0.01 ? xo - e * 1.25 : xo, y - 0.19, z], T, T, GALV, 6);
      for (const r of [0.5, 1.0]) { k.cyl('gloss', [xo, y + r, z0], [xo, y + r, z1], 0.02, 0.02, GALV, 6); for (const z of [z0, z1]) k.cyl('gloss', [xi + e * 0.06, y + r, z], [xo, y + r, z], 0.02, 0.02, GALV, 6); }
      k.beam('paint', [xo - e * 0.03, y + 0.08, z0], [xo - e * 0.03, y + 0.08, z1], 0.028, 0.15, '#d2aa2a');
    }
    for (let l = 0; l < levels.length - 1; l++) for (let i = (l % 2); i < zs.length - 1; i += 2) k.cyl('gloss', [xo + e * 0.05, levels[l] + 0.1, zs[i]], [xo + e * 0.05, levels[l + 1] - 0.1, zs[i + 1]], 0.02, 0.02, '#8f979b', 5);
    for (const z of zs) k.beam('paint', [xi - e * 1.6, lo - 0.42, z], [xo + e * 0.15, lo - 0.42, z], 0.12, 0.22, '#7a2f24');      // the needles: steel beams out of the floor below
  };

  /** A lattice mast's section between two heights: four chords, a frame at each end and a diagonal across every face. */
  const mast = (k, hw, ya, yb, C, t = 0.13, flip = false) => {
    const c = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]], p = 0.02;
    for (const [x, z] of c) k.box('paint', x, (ya + yb) / 2, z, t, yb - ya, t, C);
    for (let i = 0; i < 4; i++) {
      const [x0, z0] = c[i], [x1, z1] = c[(i + 1) % 4], nx = Math.sign(x0 + x1) * p, nz = Math.sign(z0 + z1) * p;
      k.beam('paint', [x0 + nx, yb - t * 0.3, z0 + nz], [x1 + nx, yb - t * 0.3, z1 + nz], t * 0.6, t * 0.6, C);
      const up = (i % 2 === 0) !== flip;
      k.beam('paint', [x0 + nx, up ? ya : yb, z0 + nz], [x1 + nx, up ? yb : ya, z1 + nz], t * 0.5, t * 0.5, C);
    }
  };

  /**
   * A tower crane. Its mast from y0 to `top`, 1.2 m square (up to y1 the level has a solid inside it, dark, which the
   * lattice lies on); on top the slewing ring, the cab, the tower head, the jib along `yaw` and the counter-jib with its
   * ballast, a trolley `hook` of the way out with a load hanging `drop` m below.
   */
  B.towerCrane = (k, o) => {
    const { x, z, y0 = 0, top = 30, yaw = 0, jib = 42, back = 13, color = '#d6a81e', hook = 0.55, drop = 8, sect = 2 } = o, C = color, hw = 0.6;
    k.push(x, 0, z, 0);
    for (let y = y0, i = 0; y < top - 0.01; y += sect, i++) mast(k, hw, y, Math.min(top, y + sect), C, 0.13, i % 2 === 1);
    k.pop();
    k.push(x, top, z, yaw);
    k.box('paint', 0, 0.35, 0, 1.9, 0.7, 1.9, DARK); k.cyl('paint', [0, 0.7, 0], [0, 1.0, 0], 0.95, 0.95, '#3a3d40', 14);
    k.box('paint', 0.7, 1.75, 1.3, 1.7, 1.6, 1.2, '#d9d5c8'); k.box('glass', 1.57, 1.85, 1.3, 0.04, 1.0, 1.05, '#ffffff'); k.box('glass', 0.9, 1.85, 1.91, 1.2, 1.0, 0.04, '#ffffff'); k.box('paint', 0.7, 2.6, 1.3, 1.9, 0.08, 1.4, DARK);
    const apex = [0, 8.2, 0];
    for (const [cx, cz] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) k.beam('paint', [cx, 1.0, cz], apex, 0.14, 0.14, C);
    for (const y of [3.2, 5.6]) { const s = hw * (1 - (y - 1) / 7.2); for (let i = 0; i < 4; i++) { const p = [[-s, -s], [s, -s], [s, s], [-s, s]]; k.beam('paint', [p[i][0], y, p[i][1]], [p[(i + 1) % 4][0], y, p[(i + 1) % 4][1]], 0.08, 0.08, C); } }
    k.lamp(0, apex[1] + 0.3, 0, [14, 0.6, 0.3], 0.2, { period: 2.2, duty: 0.5 });
    // the jib: two lower chords and one upper, laced; it tapers to its tip
    const bay = 2.5, n = Math.round((jib - 1) / bay), lo = 1.05, hi = (xx) => lo + 1.35 * Math.max(0.25, 1 - Math.max(0, xx - jib * 0.7) / (jib * 0.42));
    for (const sz of [-1, 1]) k.beam('paint', [1, lo, sz * 0.55], [jib, lo, sz * 0.55], 0.12, 0.12, C);
    for (let i = 0; i < n; i++) {
      const xa = 1 + i * bay, xb = xa + bay, xm = (xa + xb) / 2;
      k.beam('paint', [xa + (i ? -bay / 2 : 0), hi(xa - bay / 2), 0], [xm, hi(xm), 0], 0.12, 0.12, C);
      for (const sz of [-1, 1]) { k.beam('paint', [xa, lo, sz * 0.55], [xm, hi(xm), 0], 0.06, 0.06, C); k.beam('paint', [xm, hi(xm), 0], [xb, lo, sz * 0.55], 0.06, 0.06, C); }
      k.beam('paint', [xa, lo, -0.55], [xa, lo, 0.55], 0.06, 0.06, C); k.beam('paint', [xa, lo, -0.55], [xb, lo, 0.55], 0.05, 0.05, C);
    }
    k.beam('paint', [jib, lo, -0.55], [jib, lo, 0.55], 0.1, 0.1, C); k.lamp(jib, lo + 0.5, 0, [14, 0.6, 0.3], 0.16, { period: 2.2, duty: 0.5, phase: 1.1 });
    for (const t of [0.42, 0.82]) k.cyl('dark', apex, [jib * t, hi(jib * t), 0], 0.035, 0.035, '#4a4f53', 5);
    // the counter-jib: a deck with rails, the winch house, the ballast
    for (const sz of [-1, 1]) { k.beam('paint', [-1, lo, sz * 0.6], [-back, lo, sz * 0.6], 0.14, 0.2, C); k.cyl('gloss', [-1.2, lo + 1.1, sz * 0.7], [-back, lo + 1.1, sz * 0.7], 0.02, 0.02, GALV, 5); for (let xx = -1.5; xx > -back; xx -= 2.3) k.cyl('gloss', [xx, lo, sz * 0.7], [xx, lo + 1.1, sz * 0.7], 0.02, 0.02, GALV, 5); }
    k.box('grid', -back / 2 - 0.5, lo + 0.08, 0, back - 1, 0.04, 1.3, '#9aa0a4');
    k.box('paint', -back + 5.2, lo + 1.05, 0, 2.6, 1.7, 1.25, '#9a9d9f'); k.box('paint', -back + 5.2, lo + 1.94, 0, 2.8, 0.08, 1.4, DARK);
    for (let i = 0; i < 3; i++) k.box('wall', -back + 0.7 + i * 0.75, lo - 0.75, 0, 0.62, 2.1, 1.5, '#b9b6ad');
    for (const sz of [-1, 1]) k.cyl('dark', apex, [-back + 0.6, lo + 0.2, sz * 0.55], 0.035, 0.035, '#4a4f53', 5);
    k.sign('OSPREY  K-280', -back + 5.2, lo + 1.15, 0.64, { h: 0.36, color: '#22252a', worn: 0.4 }); k.sign('OSPREY  K-280', -back + 5.2, lo + 1.15, -0.64, { h: 0.36, color: '#22252a', worn: 0.4, yaw: Math.PI });
    // the trolley, the hook block and what hangs on it: a bundle of steel on two slings
    const tx = jib * hook, hy = lo - drop;
    k.box('paint', tx, lo - 0.2, 0, 1.5, 0.22, 1.3, DARK);
    for (const sz of [-0.3, 0.3]) k.cyl('dark', [tx, lo - 0.3, sz], [tx, hy + 0.5, sz * 0.4], 0.012, 0.012, '#15171a', 4);
    k.box('hazard', tx, hy + 0.25, 0, 0.5, 0.6, 0.3, '#ffffff'); k.cyl('dark', [tx, hy - 0.05, 0], [tx, hy - 0.4, 0], 0.03, 0.03, '#1b1b1b', 5);
    for (const sx of [-1.6, 1.6]) { k.cyl('dark', [tx, hy - 0.4, 0], [tx + sx, hy - 1.75, 0], 0.014, 0.014, '#c9a227', 4); k.cyl('paint', [tx + sx, hy - 1.95, -0.24], [tx + sx, hy - 1.95, 0.24], 0.24, 0.24, '#c9a227', 8); }
    k.cyl('paint', [tx - 3.2, hy - 1.95, 0], [tx + 3.2, hy - 1.95, 0], 0.2, 0.2, RUST, 9);
    k.pop();
  };

  /**
   * A builder's hoist on a face: its mast at (x, z) from y0 to y1, tied back to the building (towards -out) at every
   * one of `ties`; a cage on each side of the mast along the face, at the heights `cages`. It stands still.
   */
  B.hoist = (k, o) => {
    const { x, z, y0, y1, out, ties = [], cages = [], color = '#2f6d9a', reach = 1.4, lattice = -6 } = o, along = [Math.abs(out[1]), Math.abs(out[0])];
    k.push(x, 0, z, 0);
    k.box('steel', 0, (y0 + lattice) / 2, 0, 0.62, lattice - y0, 0.62, '#8a9296');                                   // far below it is one grey line
    for (let y = lattice, i = 0; y < y1 - 0.01; y += 1.5, i++) mast(k, 0.31, y, Math.min(y1, y + 1.5), GALV, 0.07, i % 2 === 1);
    for (const y of ties) for (const s of [-1, 1]) k.cyl('gloss', [s * along[0] * 0.3, y - 0.2, s * along[1] * 0.3], [-out[0] * reach + s * along[0] * 0.8, y - 0.2, -out[1] * reach + s * along[1] * 0.8], 0.03, 0.03, GALV, 5);
    cages.forEach((y, i) => {
      const s = i % 2 ? 1 : -1, cx = s * along[0] * 1.2, cz = s * along[1] * 1.2, w = along[0] ? 1.5 : 1.3, d = along[0] ? 1.3 : 1.5, H = 2.3;
      k.box('grid', cx, y + 0.03, cz, w, 0.06, d, '#9aa0a4'); k.box('paint', cx, y + H, cz, w + 0.08, 0.08, d + 0.08, color);
      for (const ex of [-1, 1]) for (const ez of [-1, 1]) k.box('paint', cx + ex * w / 2, y + H / 2, cz + ez * d / 2, 0.07, H, 0.07, color);
      for (const ez of [-1, 1]) { k.veil([cx - w / 2, y + 0.06, cz + ez * d / 2], [cx + w / 2, y + 0.06, cz + ez * d / 2], y + H, color, MESH); k.box('paint', cx, y + 1.05, cz + ez * d / 2, w, 0.06, 0.05, color); }
      for (const ex of [-1, 1]) { k.veil([cx + ex * w / 2, y + 0.06, cz - d / 2], [cx + ex * w / 2, y + 0.06, cz + d / 2], y + H, color, MESH); k.box('paint', cx + ex * w / 2, y + 1.05, cz, 0.05, 0.06, d, color); }
      k.box('paint', cx, y + H + 0.3, cz, 0.5, 0.5, 0.5, DARK);                                                       // its motor on the roof
    });
    k.pop();
  };

  /** Starter bars out of column stubs. at: [[x, z, y]]: the top of a stub; `size` m square, `n` bars a side, about `h` m long, each with its cap. */
  B.rebar = (k, o) => {
    const { at, size = 0.44, n = 3, h = 1.0, caps = '#e2581c' } = o;
    for (const [x, z, y] of at) {
      const R = rng(Math.round(x * 13 + z * 29 + y * 5) + 3), hs = size / 2, pts = [];
      for (let i = 0; i < n; i++) { const t = -hs + (size * i) / (n - 1); pts.push([t, -hs], [t, hs]); if (i && i < n - 1) pts.push([-hs, t], [hs, t]); }
      for (const [px, pz] of pts) { const hh = h * (0.85 + R() * 0.3); k.cyl('paint', [x + px, y, z + pz], [x + px + (R() - 0.5) * 0.03, y + hh, z + pz + (R() - 0.5) * 0.03], 0.011, 0.011, RUST, 4); k.box('paint', x + px, y + hh + 0.015, z + pz, 0.04, 0.045, 0.04, caps); }
      for (const ly of [0.18, 0.5]) for (let i = 0; i < 4; i++) { const c = [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]]; k.beam('paint', [x + c[i][0], y + ly, z + c[i][1]], [x + c[(i + 1) % 4][0], y + ly, z + c[(i + 1) % 4][1]], 0.014, 0.014, RUST); }
    }
  };

  /** Bars standing out of a wall's top from a to b ([x, z]) at y: two rows, laced by two bars along them. */
  B.rebarLine = (k, o) => {
    const { a, b, y, h = 1.1, step = 0.3, apart = 0.16, caps = '#e2581c' } = o, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, R = rng(Math.round(a[0] * 7 + a[1] * 11 + y) + 5);
    for (const s of [-1, 1]) {
      const ox = -uz * s * apart / 2, oz = ux * s * apart / 2;
      for (let t = 0.1; t < len; t += step) { const hh = h * (0.8 + R() * 0.35), x = a[0] + ux * t + ox, z = a[1] + uz * t + oz; k.cyl('paint', [x, y, z], [x, y + hh, z], 0.011, 0.011, RUST, 4); if (R() < 0.6) k.box('paint', x, y + hh + 0.015, z, 0.04, 0.045, 0.04, caps); }
      for (const ly of [0.3, 0.7]) k.beam('paint', [a[0] + ox, y + ly * h, a[1] + oz], [b[0] + ox, y + ly * h, b[1] + oz], 0.014, 0.014, RUST);
    }
  };

  /** Reinforcement laid on a deck, ready for the pour: over [x0, x1] x [z0, z1], a little above y. */
  B.rebarMat = (k, o) => { const { x0, z0, x1, z1, y } = o, yy = y + 0.04; k.quad('rebarmat', [x0, yy, z1], [x1, yy, z1], [x1, yy, z0], [x0, yy, z0], '#ffffff', 0.8); };

  /**
   * What stands about on a site, each filling the solid the level gives it. at: [[x, z, w, d, kind, h]] on the floor y.
   * blocks: concrete blocks on a pallet, strapped. sheets: packs of board. bags: sacks on a pallet. bales: wrapped
   * insulation. crate: a boarded crate. riser: boarding round a hole to the ceiling, marked.
   */
  B.siteStack = (k, o) => {
    const y = o.y || 0;
    for (const [x, z, w, d, kind = 'crate', h = 1.4] of o.at) {
      const R = rng(Math.round(x * 31 + z * 17 + y * 7) + 11), long = w >= d;
      k.push(x, y, z, 0);
      const pallet = () => { for (const t of [-0.42, 0, 0.42]) (long ? k.box('timber', t * w, 0.05, 0, 0.1, 0.1, d - 0.04, '#b9a57e') : k.box('timber', 0, 0.05, t * d, w - 0.04, 0.1, 0.1, '#b9a57e')); k.box('timber', 0, 0.12, 0, w - 0.02, 0.035, d - 0.02, '#c4b089'); };
      if (kind === 'blocks') {
        pallet(); k.box('dark', 0, 0.14 + (h - 0.14) / 2, 0, w - 0.2, h - 0.15, d - 0.2, '#2e2d2b');
        const rows = Math.round((h - 0.14) / 0.21), rh = (h - 0.14) / rows;
        for (let i = 0; i < rows; i++) { const j = 0.03 + R() * 0.03; k.box('wall', (R() - 0.5) * 0.02, 0.14 + rh * (i + 0.5), (R() - 0.5) * 0.02, w - j, rh - 0.012, d - j, ['#b4b2aa', '#a9a7a0', '#bdbbb3'][i % 3]); }
        for (const t of [-0.3, 0.3]) (long ? k.box('dark', t * w, 0.14 + (h - 0.14) / 2, 0, 0.03, h - 0.13, d + 0.012, '#1d2a3a') : k.box('dark', 0, 0.14 + (h - 0.14) / 2, t * d, w + 0.012, h - 0.13, 0.03, '#1d2a3a'));      // the straps
      } else if (kind === 'sheets') {
        let yy = 0;
        while (yy < h - 0.05) { const t = Math.min(h - yy, 0.2 + R() * 0.12), pack = t - 0.05; for (const s of [-0.38, 0.38]) (long ? k.box('timber', s * w, yy + 0.025, 0, 0.09, 0.05, d - 0.06, '#a8956f') : k.box('timber', 0, yy + 0.025, s * d, w - 0.06, 0.05, 0.09, '#a8956f')); k.box('ply', (R() - 0.5) * 0.03, yy + 0.05 + pack / 2, (R() - 0.5) * 0.03, w - 0.04, pack, d - 0.04, ['#d9c08c', '#cdb47f', '#e0c998'][Math.floor(R() * 3)]); yy += t; }
      } else if (kind === 'bags') {
        pallet();
        const nx = Math.max(1, Math.round(w / 0.6)), nz = Math.max(1, Math.round(d / 0.4)), bw = w / nx, bd = d / nz, rows = Math.round((h - 0.14) / 0.14), rh = (h - 0.14) / rows;
        for (let r = 0; r < rows; r++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box('matte', (i - (nx - 1) / 2) * bw + (R() - 0.5) * 0.02, 0.14 + rh * (r + 0.5), (j - (nz - 1) / 2) * bd + (R() - 0.5) * 0.02, bw - 0.03, rh - 0.01, bd - 0.03, R() < 0.2 ? '#9fb4a6' : ['#cbbf9f', '#c2b694', '#d3c8aa'][Math.floor(R() * 3)], 0, (R() - 0.5) * 0.06);
      } else if (kind === 'bales') {
        pallet();
        const nx = long ? 2 : 1, nz = long ? 1 : 2, rows = 3, rh = (h - 0.14) / rows, bw = w / nx, bd = d / nz;
        for (let r = 0; r < rows; r++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          const cx = (i - (nx - 1) / 2) * bw, cz = (j - (nz - 1) / 2) * bd, cy = 0.14 + rh * (r + 0.5), yel = R() < 0.4;
          k.rbox('matte', cx, cy, cz, bw - 0.02, rh - 0.01, bd - 0.02, 0.05, yel ? '#e3c94f' : '#e9e6dc');
          (long ? k.box('matte', cx, cy, cz, bw * 0.3, rh - 0.004, bd - 0.012, '#2f6d9a') : k.box('matte', cx, cy, cz, bw - 0.012, rh - 0.004, bd * 0.3, '#2f6d9a'));      // the maker's band round it
        }
      } else if (kind === 'riser') {
        k.box('ply', 0, h / 2, 0, w, h, d, '#dcd6c6');
        k.box('hazard', 0, 1.1, 0, w + 0.012, 0.16, d + 0.012, '#ffffff');
        for (const [sx, sz, yw] of [[0, d / 2 + 0.012, 0], [0, -d / 2 - 0.012, Math.PI], [w / 2 + 0.012, 0, Math.PI / 2], [-w / 2 - 0.012, 0, -Math.PI / 2]]) k.sign('RISER\nKEEP CLEAR', sx, 1.65, sz, { h: 0.11, color: '#b3261a', yaw: yw, worn: 0.3 });
      } else {
        k.box('ply', 0, h / 2, 0, w - 0.03, h - 0.01, d - 0.03, ['#d6bd8a', '#cbb27d'][Math.floor(R() * 2)]);
        const bt = '#a8956f';
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('timber', sx * (w / 2 - 0.045), h / 2, sz * (d / 2 - 0.045), 0.09, h, 0.09, bt);
        for (const yy of [0.045, h - 0.045]) { for (const sz of [-1, 1]) k.box('timber', 0, yy, sz * (d / 2 - 0.012), w, 0.09, 0.025, bt); for (const sx of [-1, 1]) k.box('timber', sx * (w / 2 - 0.012), yy, 0, 0.025, 0.09, d, bt); }
        for (const sz of [-1, 1]) k.beam('timber', [-w / 2 + 0.09, 0.09, sz * (d / 2 - 0.012)], [w / 2 - 0.09, h - 0.09, sz * (d / 2 - 0.012)], 0.025, 0.08, bt);
      }
      k.pop();
    }
  };

  /** A string of site lamps along pts ([x, y, z]): a cable with a caged bulb every `step` m. They glow; they are not lights. */
  B.festoon = (k, o) => {
    const { pts, step = 2.6, sag = 0.18, color = [15, 11, 6] } = o;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(len / step));
      for (let j = 0; j < n; j++) {
        const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], p0 = p(j / n), p1 = p((j + 1) / n);
        k.rope(p0, p1, sag, 0.012, '#d8b21e', 3);
        k.box('dark', p0[0], p0[1] - 0.05, p0[2], 0.05, 0.1, 0.05, '#1d1d1d'); k.sphere('glow', p0[0], p0[1] - 0.15, p0[2], 0.055, color, 1, 1.25, 1, 6);
      }
    }
  };

  /** The floors below, closed in already: bands of glass and panel on the four faces of [x0, x1] x [z0, z1], a storey every `step` m from y1 down to y0. */
  B.storeys = (k, o) => {
    const { x0, z0, x1, z1, y0, y1, step = 4, glass = 2.7, panel = '#8f979c' } = o, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    for (let y = y1 - step; y >= y0 - 0.01; y -= step) {
      for (const sz of [-1, 1]) { k.box('glass', cx, y + 0.9 + glass / 2, cz + sz * d / 2, w, glass, 0.08, '#ffffff'); k.box('paint', cx, y + 0.45, cz + sz * d / 2, w + 0.1, 0.9, 0.14, panel); }
      for (const sx of [-1, 1]) { k.box('glass', cx + sx * w / 2, y + 0.9 + glass / 2, cz, 0.08, glass, d, '#ffffff'); k.box('paint', cx + sx * w / 2, y + 0.45, cz, 0.14, 0.9, d + 0.1, panel); }
      if (o.mullions === false) continue;                                                   // a tower seen from afar goes without
      for (let x = x0; x <= x1 + 0.01; x += w / 12) for (const sz of [-1, 1]) k.box('paint', x, y + step / 2, cz + sz * (d / 2 + 0.05), 0.09, step, 0.12, '#c9cdd0');
      for (let z = z0; z <= z1 + 0.01; z += d / 8) for (const sx of [-1, 1]) k.box('paint', cx + sx * (w / 2 + 0.05), y + step / 2, z, 0.12, step, 0.09, '#c9cdd0');
    }
  };

  /** A painted edge on every step of a flight that rises along +x: n steps of `run` m from x0, `w` wide about z, the first tread at y0 + rise. */
  B.nosing = (k, o) => { const { x0, z, w, n, run, rise, y0, color = '#d8b21e' } = o; for (let i = 0; i < n; i++) k.box('paint', x0 + run * i + 0.035, y0 + rise * (i + 1) + 0.004, z, 0.07, 0.008, w - 0.06, color); };

  /** The beams a formwork deck lies on, seen from the floor below: timber beams along x every `step` m under y, on steel ones along z. `gap`: [x0, z0, x1, z1] left out. */
  B.formBeams = (k, o) => {
    const { x0, z0, x1, z1, y, step = 0.75, gap = null, color = '#d9b92e' } = o;
    for (let z = z0 + 0.3; z < z1; z += step) {
      const cut = gap && z > gap[1] - 0.1 && z < gap[3] + 0.1;
      for (const [a, b] of cut ? [[x0, gap[0]], [gap[2], x1]] : [[x0, x1]]) k.box('ply', (a + b) / 2, y - 0.1, z, b - a, 0.2, 0.08, color);
    }
    for (let x = x0 + 1.2; x < x1; x += 2.4) { const cut = gap && x > gap[0] - 0.1 && x < gap[2] + 0.1; for (const [a, b] of cut ? [[z0, gap[1]], [gap[3], z1]] : [[z0, z1]]) k.box('paint', x, y - 0.29, (a + b) / 2, 0.1, 0.18, b - a, '#7a2f24'); }
  };

  /** The slipform's yokes over a wall from a to b ([x, z]), `t` thick and `h` high on the deck y: legs down both faces, a beam across, a jack and its rod. */
  B.yokes = (k, o) => {
    const { a, b, y, h = 2.2, t = 0.3, step = 1.8, color = '#c4572c' } = o, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, n = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= n; i++) {
      const px = a[0] + dx * i / n, pz = a[1] + dz * i / n, top = y + h + 0.45;
      for (const s of [-1, 1]) { const ox = -uz * s * (t / 2 + 0.05), oz = ux * s * (t / 2 + 0.05); k.box('paint', px + ox, y + 0.5 + (top - y - 0.5) / 2, pz + oz, 0.09, top - y - 0.5, 0.09, color); }
      k.beam('paint', [px - uz * (t / 2 + 0.12), top, pz + ux * (t / 2 + 0.12)], [px + uz * (t / 2 + 0.12), top, pz - ux * (t / 2 + 0.12)], 0.12, 0.14, color);
      k.box('paint', px, top + 0.2, pz, 0.16, 0.26, 0.16, '#d6a81e'); k.cyl('gloss', [px, y + h - 0.1, pz], [px, top + 1.9, pz], 0.016, 0.016, '#8f979b', 5);
    }
  };

  /** Plain pieces a level asks for one by one: boxes: [[material, x, y, z, sx, sy, sz, colour]] (a stripe on a hoarding, a plate, a marker). */
  B.trim = (k, o) => { for (const [mat, x, y, z, sx, sy, sz, color] of o.boxes) k.box(mat, x, y, z, sx, sy, sz, color); };
}
