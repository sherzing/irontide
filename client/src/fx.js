// Visual effects: particles, bullet-hole decals, tracers, muzzle flashes, shell casings, dust motes, and what dangerous
// goods show: the flame of a hiss, a blast, the scorch mark it leaves.
import * as THREE from 'three';
import { canvasTex, softDot } from './materials.js';
import { G } from './globals.js';

const N = 1400;
const SURF_COL = { concrete: [0.62, 0.6, 0.56], dirt: [0.45, 0.38, 0.3], wood: [0.6, 0.48, 0.34], metal: [0.5, 0.5, 0.5], rubber: [0.1, 0.1, 0.1], water: [0.8, 0.85, 0.9], flesh: [0.35, 0.02, 0.02] };
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _n = new THREE.Vector3();
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);      // an instance that is not drawn
/**
 * A blast of dangerous goods, for a hazard of size 1 (a fuel can is smaller). fire: the ball of fire, its puffs, how
 * long each lasts, s, and how wide it gets, m. smoke: the same for what rolls up after it. sparks: how many fly.
 * flash: the size of the flash, the light it throws and for how long, s. scorch: the mark's width on the ground, m.
 */
export const BLAST = { fire: { n: 5, life: [0.28, 0.46], wide: [3.1, 4.2] }, smoke: { n: 6, life: [2.2, 3], wide: [4.2, 5.9] }, sparks: 14, flash: { size: 4.8, light: 420, time: 0.14 }, scorch: 4.8 };      // widths 40% up with the blast's reach (D-161)
/** The flame of a hiss: parts a second, how fast they leave the valve, m/s, how long each lasts, s, and how wide it gets, m. */
export const JET = { rate: 150, speed: [6, 10], life: [0.1, 0.2], wide: 0.3 };
const PUFFS = 36;       // puffs of fire and smoke that may show at once; a row of ten hazards uses them all

export class FX {
  constructor(engine) {
    this.engine = engine; const root = this.root = engine.fx;
    // ---------------- particles (single draw call, premultiplied so additive + alpha share it)
    const g = this.pg = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.siz = new Float32Array(N * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('pcol', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('psize', new THREE.BufferAttribute(this.siz, 2).setUsage(THREE.DynamicDrawUsage));
    this.p = Array.from({ length: N }, () => ({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 0, s1: 0, r: 1, g: 1, b: 1, a: 1, add: 0, grav: 0, drag: 0 }));
    this.pi = 0;
    this.pmat = new THREE.ShaderMaterial({
      uniforms: { map: { value: softDot() }, scale: { value: 800 } },
      vertexShader: 'attribute vec4 pcol; attribute vec2 psize; varying vec4 vC; varying float vAdd; uniform float scale; void main(){ vC = pcol; vAdd = psize.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = psize.x * scale / max(0.1, -mv.z); }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC; varying float vAdd; void main(){ float a = texture2D(map, gl_PointCoord).a * vC.a; if (a < 0.003) discard; gl_FragColor = vec4(vC.rgb * a, a * (1.0 - vAdd)); }',
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const pts = new THREE.Points(g, this.pmat); pts.frustumCulled = false; pts.renderOrder = 5; root.add(pts);

    // ---------------- bullet holes
    this.DN = 220; this.di = 0;
    const holeTex = canvasTex(64, (c, s) => {
      const r = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, 'rgba(5,5,5,1)'); r.addColorStop(0.22, 'rgba(10,9,8,0.95)'); r.addColorStop(0.4, 'rgba(40,36,32,0.55)'); r.addColorStop(1, 'rgba(60,55,50,0)');
      c.fillStyle = r; c.fillRect(0, 0, s, s);
      c.strokeStyle = 'rgba(15,13,12,0.5)'; c.lineWidth = 1;
      for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, l = s * (0.2 + Math.random() * 0.26); c.beginPath(); c.moveTo(s / 2, s / 2); c.lineTo(s / 2 + Math.cos(a) * l, s / 2 + Math.sin(a) * l); c.stroke(); }
    });
    this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: holeTex, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), this.DN);
    this.decals.frustumCulled = false; this.decals.count = 0; this.decals.renderOrder = 2; root.add(this.decals);

    // ---------------- scorch marks: what a blast leaves on the ground. One for each hazard of a level, by the hazard's number.
    this.SN = 64;
    const scorchTex = canvasTex(256, (c, s) => {
      const r = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, 'rgba(5,4,4,0.94)'); r.addColorStop(0.28, 'rgba(9,8,7,0.82)'); r.addColorStop(0.6, 'rgba(16,13,11,0.42)'); r.addColorStop(1, 'rgba(22,18,15,0)');
      c.fillStyle = r; c.fillRect(0, 0, s, s);
      for (let i = 0; i < 46; i++) {                           // streaks thrown outwards
        const a = Math.random() * 6.28, l0 = s * (0.1 + Math.random() * 0.1), l1 = s * (0.3 + Math.random() * 0.18);
        c.strokeStyle = `rgba(7,6,5,${0.15 + Math.random() * 0.35})`; c.lineWidth = 1 + Math.random() * 5;
        c.beginPath(); c.moveTo(s / 2 + Math.cos(a) * l0, s / 2 + Math.sin(a) * l0); c.lineTo(s / 2 + Math.cos(a) * l1, s / 2 + Math.sin(a) * l1); c.stroke();
      }
    });
    // soot takes no light: a lit, dark surface on wet ground shows the sky in it and reads as a brown glaze
    this.scorches = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), this.SN);
    this.scorches.frustumCulled = false; this.scorches.renderOrder = 1; root.add(this.scorches);
    this.clearScorch();

    // ---------------- puffs: the fire and the smoke of a blast, a few large sprites each. (A particle above is a soft
    // point, 255 pixels wide at the most on some chips, and one alone is faint: fine for dust and sparks, no ball of fire.)
    const puffTex = canvasTex(128, (c, s) => {
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * 6.28, d = Math.random() * s * 0.21, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, r = s * (0.14 + Math.random() * 0.14);
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(0.6, 'rgba(255,255,255,0.34)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, s, s);
      }
    });
    this.puffs = Array.from({ length: PUFFS }, () => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, depthWrite: false, transparent: true, fog: false })); sp.visible = false; root.add(sp);
      return { s: sp, t: 0, life: 1, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, a: 1, fire: false, spin: 0 };
    });
    this.ui = 0;

    // ---------------- tracers
    const tg = new THREE.PlaneGeometry(1, 1); tg.translate(0, 0.5, 0);        // grows along +Y
    const tg2 = tg.clone().rotateY(Math.PI / 2);
    const tgeo = new THREE.BufferGeometry();
    tgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...tg.attributes.position.array, ...tg2.attributes.position.array]), 3));
    tgeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([...tg.attributes.uv.array, ...tg2.attributes.uv.array]), 2));
    tgeo.setIndex([...tg.index.array, ...Array.from(tg2.index.array, (i) => i + 4)]);
    const ttex = canvasTex(32, (c, s) => { const gr = c.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, s, s); const g2 = c.createLinearGradient(0, 0, 0, s); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.3, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-in'; c.fillStyle = g2; c.fillRect(0, 0, s, s); });
    this.tracers = Array.from({ length: 48 }, () => {
      const m = new THREE.Mesh(tgeo, new THREE.MeshBasicMaterial({ map: ttex, color: new THREE.Color(5, 3.0, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.visible = false; m.frustumCulled = false; root.add(m);
      return { m, t: 0, dur: 0, o: new THREE.Vector3(), d: new THREE.Vector3(), len: 0 };
    });
    this.ti = 0;

    // ---------------- world muzzle flashes (other players) + flash lights
    const ftex = canvasTex(128, (c, s) => {
      c.translate(s / 2, s / 2);
      for (let i = 0; i < 7; i++) { c.rotate(Math.random() * 6.28); const l = s * (0.25 + Math.random() * 0.24), w = s * 0.08; const gr = c.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, -w); c.lineTo(l, 0); c.lineTo(0, w); c.fill(); }
      const r = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.22); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = r; c.fillRect(-s / 2, -s / 2, s, s);
    });
    this.flashTex = ftex;
    this.flashes = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ftex, color: new THREE.Color(6, 4, 2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.visible = false; root.add(s); return { s, t: 0 }; });
    this.fi = 0;
    this.lights = Array.from({ length: 2 }, () => { const l = new THREE.PointLight(0xffb060, 0, 14, 2); engine.scene.add(l); engine.flashes.push(l); return { l, t: 0 }; });
    this.li = 0;

    // ---------------- shell casings
    const sg = new THREE.CylinderGeometry(0.006, 0.006, 0.028, 6); sg.rotateZ(Math.PI / 2);
    const sm = new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 1, roughness: 0.3 });
    this.shells = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(sg, sm); m.visible = false; engine.scene.add(m); return { m, v: new THREE.Vector3(), w: new THREE.Vector3(), t: 0, floor: 0, rest: false }; });
    this.si = 0;

    // ---------------- dust motes drifting in the air around the camera
    const MN = 260, mp = new Float32Array(MN * 3);
    for (let i = 0; i < MN * 3; i++) mp[i] = (Math.random() - 0.5) * 18;
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    this.motes = new THREE.Points(mg, new THREE.ShaderMaterial({
      uniforms: { map: { value: softDot() }, cam: { value: new THREE.Vector3() }, t: { value: 0 }, scale: { value: 800 }, tint: { value: new THREE.Color(2.2, 1.6, 1.0) } },
      vertexShader: 'uniform vec3 cam; uniform float t, scale; varying float vA; void main(){ vec3 p = position + vec3(sin(t * 0.21 + position.z) * 0.6, t * 0.05 + sin(t * 0.3 + position.x) * 0.2, cos(t * 0.17 + position.y) * 0.6); p = mod(p - cam + 9.0, 18.0) - 9.0; vec4 mv = viewMatrix * vec4(p + cam, 1.0); float d = length(p); vA = smoothstep(9.0, 5.0, d) * smoothstep(0.3, 1.5, d); gl_Position = projectionMatrix * mv; gl_PointSize = 0.022 * scale / max(0.1, -mv.z); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 tint; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA * 0.5; gl_FragColor = vec4(tint * a, 0.0); }',
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    this.motes.frustumCulled = false; root.add(this.motes);
  }

  emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, add = 0, grav = 0, drag = 0) {
    const i = this.pi; this.pi = (i + 1) % N;
    const p = this.p[i];
    p.life = p.max = life; p.vx = vx; p.vy = vy; p.vz = vz; p.s0 = s0; p.s1 = s1; p.r = r; p.g = g; p.b = b; p.a = a; p.add = add; p.grav = grav; p.drag = drag;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
  }

  impact(p, n, surf = 'concrete', decal = true) {
    const c = SURF_COL[surf] || SURF_COL.concrete, R = Math.random;
    const light = this.engine.sunTint || 1.4;
    const k = surf === 'flesh' ? 5 : surf === 'metal' ? 3 : 8;
    for (let i = 0; i < k; i++) {
      const sp = 0.6 + R() * 2.2;
      this.emit(p.x, p.y, p.z, n.x * sp + (R() - 0.5) * 1.5, n.y * sp + (R() - 0.3) * 1.5, n.z * sp + (R() - 0.5) * 1.5, 0.45 + R() * 0.7, 0.05, 0.35 + R() * 0.5,
        c[0] * light, c[1] * light, c[2] * light, surf === 'flesh' ? 0.6 : 0.3, 0, surf === 'flesh' ? 5 : 0.4, 2.5);
    }
    if (surf === 'metal' || surf === 'concrete') {
      const sparks = surf === 'metal' ? 10 : 3;
      for (let i = 0; i < sparks; i++) { const sp = 3 + R() * 7; this.emit(p.x, p.y, p.z, n.x * sp + (R() - 0.5) * 6, n.y * sp + (R() - 0.2) * 6, n.z * sp + (R() - 0.5) * 6, 0.12 + R() * 0.3, 0.035, 0.01, 9, 5, 1.8, 1, 1, 12, 0.5); }
    }
    if (surf !== 'flesh' && surf !== 'water') for (let i = 0; i < 4; i++) { const sp = 2 + R() * 3; this.emit(p.x, p.y, p.z, n.x * sp + (R() - 0.5) * 3, n.y * sp + R() * 2.5, n.z * sp + (R() - 0.5) * 3, 0.5 + R() * 0.4, 0.022, 0.016, c[0] * 0.7, c[1] * 0.7, c[2] * 0.7, 1, 0, 14, 0.3); }
    if (surf === 'water') for (let i = 0; i < 10; i++) this.emit(p.x, p.y, p.z, (R() - 0.5) * 1.5, 2 + R() * 3.5, (R() - 0.5) * 1.5, 0.5 + R() * 0.4, 0.06, 0.2, 1.6, 1.7, 1.8, 0.5, 0, 11, 0.5);
    if (decal && surf !== 'flesh' && surf !== 'water') {
      const i = this.di; this.di = (i + 1) % this.DN; this.decals.count = Math.max(this.decals.count, i + 1);
      _n.set(n.x, n.y, n.z); _q.setFromUnitVectors(_z, _n);
      const s = 0.075 + R() * 0.05;
      _m.compose(_v.set(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006), _q.multiply(new THREE.Quaternion().setFromAxisAngle(_z, R() * 6.28)), _s.set(s, s, s));
      this.decals.setMatrixAt(i, _m); this.decals.instanceMatrix.needsUpdate = true;
    }
  }

  tracer(o, e) {
    const tr = this.tracers[this.ti]; this.ti = (this.ti + 1) % this.tracers.length;
    tr.o.copy(o); tr.d.copy(e).sub(o); tr.len = tr.d.length(); if (tr.len < 2.5) return; tr.d.divideScalar(tr.len);
    tr.t = 0; tr.dur = tr.len / 300; tr.m.visible = true;
    tr.m.quaternion.setFromUnitVectors(_v.set(0, 1, 0), tr.d);
  }
  flash(pos, size = 0.5, lightIntensity = 26) {
    const f = this.flashes[this.fi]; this.fi = (this.fi + 1) % this.flashes.length;
    f.s.position.copy(pos); f.s.scale.setScalar(size * (0.8 + Math.random() * 0.5)); f.s.material.rotation = Math.random() * 6.28; f.s.visible = true; f.t = 0.045;
    const l = this.lights[this.li]; this.li = (this.li + 1) % this.lights.length;
    l.l.position.copy(pos); l.l.intensity = lightIntensity; l.t = 0.06;
    for (let i = 0; i < 2; i++) this.emit(pos.x, pos.y, pos.z, (Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4, 0.6 + Math.random() * 0.5, 0.06, 0.4, 0.8, 0.8, 0.8, 0.1, 0, -0.3, 1.5);
  }
  /**
   * A blast of dangerous goods at p: a flash and its light, a ball of fire for under half a second, smoke for three
   * seconds, sparks. size: 1 for a cylinder or a drum, less for a fuel can. share: 0 to 1, how much of the smoke and
   * the sparks is drawn: a row that goes off at once shows less of each, and the picture stays one that can be afforded.
   */
  blast(p, size = 1, share = 1) {
    const R = Math.random, B = BLAST, tint = this.engine.sunTint || 1.4, lerp = ([a, b]) => a + R() * (b - a);
    if (share >= 1) {                                          // the first of a row flash; ten flashes on one spot are a white screen
      const f = this.flashes[this.fi]; this.fi = (this.fi + 1) % this.flashes.length;
      f.s.position.copy(p); f.s.scale.setScalar(B.flash.size * size * (0.85 + R() * 0.3)); f.s.material.rotation = R() * 6.28; f.s.visible = true; f.t = 0.06;
    }
    const l = this.lights[this.li]; this.li = (this.li + 1) % this.lights.length;
    l.l.position.copy(p); l.l.intensity = B.flash.light * size; l.t = B.flash.time;
    for (let i = 0; i < Math.max(2, Math.ceil(B.fire.n * share)); i++) {      // the ball of fire: bright, growing, soon gone
      const a = R() * 6.2832, v = R() * 1.6 * size, hot = 0.65 + R() * 0.35, off = 0.35 * size;
      this.puff(p.x + (R() - 0.5) * off, p.y + R() * off, p.z + (R() - 0.5) * off, Math.cos(a) * v, (0.6 + R() * 1.8) * size, Math.sin(a) * v, lerp(B.fire.life), 0.9 * size, lerp(B.fire.wide) * size, 9 * hot, 3.6 * hot * hot, 0.75 * hot * hot, 0.95, true);
    }
    for (let i = 0; i < Math.max(2, Math.ceil(B.smoke.n * share)); i++) {     // smoke that rolls out and up
      const a = R() * 6.2832, v = (0.5 + R() * 1.5) * size, g = (0.012 + R() * 0.02) * tint;      // black, as burning fuel gives it: a grey has the brightness of the ground behind it and is lost on it
      this.puff(p.x, p.y + 0.3 * size, p.z, Math.cos(a) * v, (0.7 + R() * 1.1) * size, Math.sin(a) * v, lerp(B.smoke.life), 1.2 * size, lerp(B.smoke.wide) * size, g, g * 0.96, g * 0.9, 0.9, false);
    }
    for (let i = 0; i < Math.ceil(B.sparks * share); i++) {    // sparks and burning bits
      const a = R() * 6.2832, v = 4 + R() * 9;
      this.emit(p.x, p.y, p.z, Math.cos(a) * v, 3 + R() * 8, Math.sin(a) * v, 0.45 + R() * 0.7, 0.07, 0.02, 9, 4.6, 1.2, 1, 1, 11, 0.6);
    }
  }
  /** One puff of a blast: fire (bright, added to the picture) or smoke. It grows from s0 to s1 m over its life and drifts on. */
  puff(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, fire) {
    const u = this.puffs[this.ui]; this.ui = (this.ui + 1) % PUFFS;
    Object.assign(u, { t: 0, life, vx, vy, vz, s0, s1, a, fire, spin: (Math.random() - 0.5) * (fire ? 3 : 0.5) });
    const m = u.s.material; m.blending = fire ? THREE.AdditiveBlending : THREE.NormalBlending; m.color.setRGB(r, g, b); m.rotation = Math.random() * 6.28; m.opacity = 0;
    u.s.position.set(x, y, z); u.s.scale.setScalar(s0); u.s.renderOrder = fire ? 4 : 3; u.s.visible = true;
  }
  /** The flame of a hiss, from p along the unit vector (dx, dy, dz): n more parts of it. Called every frame while the hazard hisses. */
  jet(p, dx, dy, dz, n) {
    const R = Math.random, J = JET;
    for (let i = 0; i < n; i++) {
      const v = J.speed[0] + R() * (J.speed[1] - J.speed[0]), hot = 0.7 + R() * 0.3, w = 0.7, at = R() * 0.12;
      this.emit(p.x + dx * at, p.y + dy * at, p.z + dz * at, dx * v + (R() - 0.5) * w, dy * v + (R() - 0.5) * w, dz * v + (R() - 0.5) * w, J.life[0] + R() * (J.life[1] - J.life[0]), 0.09, J.wide, 11 * hot, 4.8 * hot, 1 * hot, 1, 1, -2, 1.2);
    }
    if (n) this.emit(p.x, p.y, p.z, dx * 2.5, dy * 2.5, dz * 2.5, 0.07, 0.12, 0.2, 4, 7, 12, 1, 1, 0, 0);      // at the valve the flame is blue
  }
  /** A scorch mark for hazard k: on the floor at (x, y, z), w m wide. */
  scorch(k, x, y, z, w = BLAST.scorch) {
    if (k < 0 || k >= this.SN) return;
    _q.setFromAxisAngle(_v.set(0, 1, 0), Math.random() * 6.2832);
    this.scorches.setMatrixAt(k, _m.compose(_v.set(x, y + 0.012, z), _q, _s.set(w, 1, w))); this.scorches.instanceMatrix.needsUpdate = true;
  }
  /** Hazard k stands there again: its mark goes. */
  unscorch(k) { if (k >= 0 && k < this.SN) { this.scorches.setMatrixAt(k, NONE); this.scorches.instanceMatrix.needsUpdate = true; } }
  clearScorch() { for (let i = 0; i < this.SN; i++) this.scorches.setMatrixAt(i, NONE); this.scorches.instanceMatrix.needsUpdate = true; }
  shell(pos, vel, floorY) {
    const s = this.shells[this.si]; this.si = (this.si + 1) % this.shells.length;
    s.m.position.copy(pos); s.v.copy(vel); s.w.set(Math.random() * 30, Math.random() * 30, Math.random() * 30); s.t = 2.5; s.floor = floorY + 0.008; s.rest = false; s.m.visible = true;
  }

  update(dt, camera) {
    const scale = this.engine.renderer.getDrawingBufferSize(_v).y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    this.pmat.uniforms.scale.value = scale;
    const pos = this.pos, col = this.col, siz = this.siz;
    for (let i = 0; i < N; i++) {
      const p = this.p[i];
      if (p.life <= 0) { if (siz[i * 2] !== 0) siz[i * 2] = 0; continue; }
      p.life -= dt;
      if (p.life <= 0) { siz[i * 2] = 0; continue; }
      const k = 1 - p.life / p.max, dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.grav * dt;
      pos[i * 3] += p.vx * dt; pos[i * 3 + 1] += p.vy * dt; pos[i * 3 + 2] += p.vz * dt;
      siz[i * 2] = p.s0 + (p.s1 - p.s0) * k; siz[i * 2 + 1] = p.add;
      col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; col[i * 4 + 3] = p.a * (1 - k) * Math.min(1, k * 12);
    }
    const g = this.pg; g.attributes.position.needsUpdate = true; g.attributes.pcol.needsUpdate = true; g.attributes.psize.needsUpdate = true;

    for (const tr of this.tracers) {
      if (!tr.m.visible) continue;
      tr.t += dt;
      const head = Math.min(tr.len, tr.t * 300), seg = Math.min(9, tr.len * 0.6), tail = Math.max(0, head - seg);
      if (tr.t > tr.dur + seg / 300) { tr.m.visible = false; continue; }
      tr.m.position.copy(tr.o).addScaledVector(tr.d, tail);
      const w = 0.03 + tr.m.position.distanceTo(camera.position) * 0.0016;
      tr.m.scale.set(w, Math.max(0.01, head - tail), w);
    }
    for (const f of this.flashes) if (f.s.visible) { f.t -= dt; if (f.t <= 0) f.s.visible = false; }
    for (const u of this.puffs) {
      if (!u.s.visible) continue;
      u.t += dt; const k = u.t / u.life;
      if (k >= 1) { u.s.visible = false; continue; }
      const drag = Math.max(0, 1 - (u.fire ? 2.5 : 1.3) * dt), m = u.s.material;
      u.vx *= drag; u.vz *= drag; u.vy = u.vy * drag + (u.fire ? 0.6 : 0.35) * dt;      // hot air rises
      u.s.position.x += u.vx * dt; u.s.position.y += u.vy * dt; u.s.position.z += u.vz * dt;
      u.s.scale.setScalar(u.s0 + (u.s1 - u.s0) * (1 - (1 - k) * (1 - k)));
      m.rotation += u.spin * dt; m.opacity = u.a * (u.fire ? (1 - k) * (1 - k) : Math.min(1, k * 9) * (1 - k));
    }
    for (const l of this.lights) if (l.l.intensity > 0) { l.t -= dt; if (l.t <= 0) l.l.intensity = 0; }
    for (const s of this.shells) {
      if (!s.m.visible) continue;
      s.t -= dt; if (s.t <= 0) { s.m.visible = false; continue; }
      if (s.rest) continue;
      s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt);
      s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt;
      if (s.m.position.y < s.floor) { s.m.position.y = s.floor; if (Math.abs(s.v.y) < 0.9) { s.rest = true; s.m.rotation.set(0, Math.random() * 6, 0); } else { s.v.y *= -0.4; s.v.x *= 0.6; s.v.z *= 0.6; } }
    }
    this.motes.visible = G.uRain.value < 0.05;                      // dust hangs in dry air only
    const mu = this.motes.material.uniforms; mu.cam.value.copy(camera.position); mu.t.value += dt; mu.scale.value = scale;
  }
}
