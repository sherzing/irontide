// The rig set: what a drilling platform is dressed with (Topside). Looks only: whatever stops a soldier is a solid of
// the level (shared/levels/topside.js), and what is drawn here fills that solid, lies within a hand's width of its
// faces, or hangs where nobody walks: over the heads, under the floors, out over the water.
//   grating · rigHull · derrick · riser · rigCrane · rigHouse · pipeRack · manifold · rigPanel · rigBeams · rigPipes
//   rigLamps · treads · helideck · doorFrame · rigBuoys · firePoints · flareBoom · rigLadder · rigBoat

export function addRigBuilders(B, { rng }) {
  const GALV = '#9aa3a8', DARK = '#555c61', IRON = '#2c3033', YEL = '#c9a227', RED = '#a8382a', WHITE = '#cfcbbf', BOOT = '#6e2b22';
  const lerp = (a, b, t) => a + (b - a) * t;

  /**
   * A floor of grating with its top at y over [x0, x1] x [z0, z1], t thick: bearing bars on edge a hand apart across
   * its long side, a rod across them every half metre, a flat round the rim. Four fifths of it is air: from above one
   * sees who stands below, and from below who walks on it.
   */
  B.grating = (k, o) => {
    const { x0, z0, x1, z1, y, t = 0.08, gap = 0.12, bar = 0.022, color = GALV } = o;
    const alongX = x1 - x0 >= z1 - z0, len = alongX ? x1 - x0 : z1 - z0, wid = alongX ? z1 - z0 : x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const n = Math.max(1, Math.round(len / gap)), m = Math.max(1, Math.round(wid / 0.5));
    for (let i = 0; i <= n; i++) { const p = (alongX ? x0 : z0) + (len * i) / n; if (alongX) k.box('steel', p, y - t / 2, cz, bar, t, wid, color); else k.box('steel', cx, y - t / 2, p, wid, t, bar, color); }
    for (let j = 0; j <= m; j++) {
      const q = (alongX ? z0 : x0) + (wid * j) / m, w = j === 0 || j === m ? 0.05 : 0.02;
      if (alongX) k.box('steel', cx, y - 0.013, q, len, 0.026, w, DARK); else k.box('steel', q, y - 0.013, cz, w, 0.026, len, DARK);
    }
  };

  /**
   * A lattice of four chords between two rectangles: half-sizes `a` ([x, z]) at y0 and `b` at y1, in n bays. Each bay
   * has a girt round its top and a cross on every face; open(bay, face) leaves a face out (0 north, 1 east, 2 south,
   * 3 west). C: a colour, or one for each bay.
   */
  const lattice = (k, y0, y1, a, b, n, C, leg, open = null) => {
    const at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(y0, y1, t)];
    const faces = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]];
    for (let i = 0; i < n; i++) {
      const [ax, az, ay] = at(i / n), [cx, cz, cy] = at((i + 1) / n), col = typeof C === 'function' ? C(i) : C;
      for (const [sx, sz] of faces.map((f) => f[0])) k.beam('paint', [sx * ax, ay, sz * az], [sx * cx, cy, sz * cz], leg, leg, col);
      faces.forEach(([p, q], f) => {
        k.beam('paint', [p[0] * cx, cy, p[1] * cz], [q[0] * cx, cy, q[1] * cz], leg * 0.6, leg * 0.6, col);
        if (open && open(i, f)) return;
        k.beam('paint', [p[0] * ax, ay, p[1] * az], [q[0] * cx, cy, q[1] * cz], leg * 0.42, leg * 0.42, col);
        k.beam('paint', [q[0] * ax, ay, q[1] * az], [p[0] * cx, cy, p[1] * cz], leg * 0.42, leg * 0.42, col);
      });
    }
  };
  /** A lattice boom from p to q ([x, y, z]) in the plane z = p[2]: four chords w apart across and d apart in depth, tapering at both ends, laced every `step` m. */
  const boom = (k, p, q, w, d, C, t = 0.1, step = 1.8) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux, n = Math.max(3, Math.round(len / step));
    const half = (s) => Math.min(1, 0.25 + s / 3, 0.25 + (len - s) / 3), pt = (i, sn, sz) => { const s = (len * i) / n, f = half(s); return [p[0] + ux * s + nx * sn * d * f / 2, p[1] + uy * s + ny * sn * d * f / 2, p[2] + sz * w * f / 2]; };
    for (let i = 0; i < n; i++) {
      for (const sn of [-1, 1]) for (const sz of [-1, 1]) k.beam('paint', pt(i, sn, sz), pt(i + 1, sn, sz), t, t, C);
      const e = i % 2 ? 1 : -1;
      for (const sz of [-1, 1]) k.beam('paint', pt(i, e, sz), pt(i + 1, -e, sz), t * 0.55, t * 0.55, C);      // the two sides
      for (const sn of [-1, 1]) k.beam('paint', pt(i, sn, e), pt(i + 1, sn, -e), t * 0.55, t * 0.55, C);      // top and bottom
    }
  };

  /**
   * What carries the platform: four columns down into the water, a pontoon under each pair along x, braces between
   * them, the girders under the lower floor and the struts under whatever stands out beyond it. cols: [[x, z]];
   * y: the lower floor's underside; sea: the water; deck: [x0, z0, x1, z1] of the lower floor; out: [[x, y, z]] the
   * points of the upper floor's overhang each nearest column props up; pool: [x0, z0, x1, z1] of the hole in the floor.
   */
  B.rigHull = (k, o) => {
    const { cols, y, sea, deck, r = 2.4, color = WHITE, out = [], pool = null, name = '' } = o;
    const [x0, z0, x1, z1] = deck, top = sea + 1.1, xs = [...new Set(cols.map((c) => c[0]))].sort((a, b) => a - b), zs = [...new Set(cols.map((c) => c[1]))].sort((a, b) => a - b);
    for (const [x, z] of cols) {
      k.cyl('paint', [x, top - 0.2, z], [x, y - 0.5, z], r, r, color, 22);
      k.cyl('paint', [x, y - 0.5, z], [x, y, z], r, r + 0.5, color, 22);                    // the flare under the floor
      k.cyl('paint', [x, top - 0.2, z], [x, sea + 3.2, z], r + 0.03, r + 0.03, BOOT, 22);   // boot topping: what the water reaches when she works
      k.cyl('paint', [x, sea + 3.2, z], [x, sea + 3.5, z], r + 0.035, r + 0.035, IRON, 22);
      for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.6; k.box('paint', x + Math.cos(a) * (r + 0.04), lerp(sea + 3.6, y - 1, 0.5), z + Math.sin(a) * (r + 0.04), 0.1, y - sea - 4.8, 0.1, DARK); }      // a ladder's or a pipe's run down each side
    }
    for (const z of zs) {                                      // the pontoons, awash: a box with a rounded bow and stern
      const a = xs[0] - r - 5, b = xs[xs.length - 1] + r + 5, w = r * 2 + 2.2;
      k.box('paint', (a + b) / 2, (top + sea - 4) / 2, z, b - a, top - sea + 4, w, BOOT);
      for (const x of [a, b]) k.cyl('paint', [x, sea - 4, z], [x, top, z], w / 2, w / 2, BOOT, 18);
      k.box('paint', (a + b) / 2, top + 0.01, z, b - a, 0.03, w * 0.55, '#4a4f52');         // the walkway down its back
      for (let x = a + 2; x < b; x += 4.5) k.cyl('dark', [x, top, z + w * 0.36], [x, top + 0.45, z + w * 0.36], 0.16, 0.2, IRON, 8);      // bollards
    }
    // braces: one level across each short face and along each long one, and a K up to the floor between them
    const by = lerp(sea, y, 0.42), t = 0.55;
    for (const x of xs) { k.cyl('paint', [x, by, zs[0]], [x, by, zs[zs.length - 1]], t, t, color, 12); const m = (zs[0] + zs[zs.length - 1]) / 2; for (const z of [zs[0], zs[zs.length - 1]]) k.cyl('paint', [x, by, z + Math.sign(m - z) * r], [x, y - 0.3, m], t * 0.7, t * 0.7, color, 10); }
    for (const z of zs) { k.cyl('paint', [xs[0], by + 1.2, z], [xs[xs.length - 1], by + 1.2, z], t, t, color, 12); const m = (xs[0] + xs[xs.length - 1]) / 2; for (const x of [xs[0], xs[xs.length - 1]]) k.cyl('paint', [x + Math.sign(m - x) * r, by + 1.2, z], [x + Math.sign(m - x) * 11, y - 0.3, z], t * 0.7, t * 0.7, color, 10); }
    // the girders under the floor: a deep one round the rim, lighter ones across
    const G = '#4d5458', d = 0.7;
    for (const z of [z0 + 0.2, z1 - 0.2]) k.box('paint', (x0 + x1) / 2, y - d / 2, z, x1 - x0, d, 0.4, G);
    for (const x of [x0 + 0.2, x1 - 0.2]) k.box('paint', x, y - d / 2, (z0 + z1) / 2, 0.4, d, z1 - z0, G);
    for (let x = x0 + 5; x < x1 - 1; x += 5) { if (pool && x > pool[0] - 0.5 && x < pool[2] + 0.5) { k.box('paint', x, y - 0.25, (z0 + pool[1] - 0.4) / 2, 0.3, 0.5, pool[1] - 0.4 - z0, G); k.box('paint', x, y - 0.25, (pool[3] + 0.4 + z1) / 2, 0.3, 0.5, z1 - pool[3] - 0.4, G); } else k.box('paint', x, y - 0.25, (z0 + z1) / 2, 0.3, 0.5, z1 - z0, G); }
    if (pool) {                                                // the moon pool's trunk: plate round the hole, down to where the riser leaves it
      const [a, b, c, e] = pool, h = 1.6;
      k.box('paint', (a + c) / 2, y - h / 2, b - 0.1, c - a + 0.4, h, 0.2, G); k.box('paint', (a + c) / 2, y - h / 2, e + 0.1, c - a + 0.4, h, 0.2, G);
      k.box('paint', a - 0.1, y - h / 2, (b + e) / 2, 0.2, h, e - b, G); k.box('paint', c + 0.1, y - h / 2, (b + e) / 2, 0.2, h, e - b, G);
    }
    for (const [x, yy, z] of out) {                            // a strut from the nearest column up to each point of the overhang
      const c = cols.reduce((m, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? q : m)), dx = x - c[0], dz = z - c[1], l = Math.hypot(dx, dz) || 1;
      k.cyl('paint', [c[0] + (dx / l) * r, y - 1.6, c[1] + (dz / l) * r], [x, yy, z], 0.3, 0.3, color, 10);
    }
    if (name) for (const [x, z] of cols) for (const s of [-1, 1]) k.sign(name, x, lerp(sea + 3.5, y, 0.62), z + s * (r + 0.06), { h: 0.85, color: '#22262a', yaw: s > 0 ? 0 : Math.PI, worn: 0.5 });
  };

  /**
   * The derrick: a lattice tower on the two houses beside the well. (x, z): the well's middle; y: the houses' roofs;
   * base, top: its half-sizes [x, z] at foot and crown; h: its height. The lowest bay is open to north and south.
   * With it the crown, its lamp, the monkey board with pipe stood back against it, and the block with its lines.
   */
  B.derrick = (k, o) => {
    const { x, z, y, base = [5.2, 2.6], top = [1.15, 1.15], h = 22, bays = 7, color = '#aeb5b8' } = o;
    k.push(x, y, z);
    for (const s of [-1, 1]) { k.box('paint', s * base[0], 0.16, 0, 0.6, 0.32, base[1] * 2 + 0.7, IRON); k.box('paint', s * base[0], 0.42, 0, 2.2, 0.2, 0.3, IRON); }
    lattice(k, 0.32, h, base, top, bays, (i) => (i >= bays - 3 ? ((bays - i) % 2 ? RED : WHITE) : color), 0.26, (i, f) => i === 0 && (f === 0 || f === 2));
    // the crown: a deck, the block's sheaves under a frame, a rail, the lamp
    k.box('paint', 0, h + 0.1, 0, top[0] * 2 + 1.5, 0.2, top[1] * 2 + 1.5, IRON);
    k.box('paint', 0, h + 0.75, 0, 1.7, 0.9, 0.9, YEL);
    for (const s of [-1, 1]) k.cyl('dark', [-0.7, h + 0.75, s * 0.5], [0.7, h + 0.75, s * 0.5], 0.42, 0.42, IRON, 12);
    const cw = top[0] + 0.72;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box('paint', sx * cw, h + 0.75, sz * cw, 0.06, 1.1, 0.06, YEL);
    for (const yy of [h + 0.75, h + 1.28]) for (const s of [-1, 1]) { k.box('paint', 0, yy, s * cw, cw * 2, 0.05, 0.05, YEL); k.box('paint', s * cw, yy, 0, 0.05, 0.05, cw * 2, YEL); }
    k.box('paint', 0, h + 2.3, 0, 0.1, 2.2, 0.1, IRON); k.lamp(0, h + 3.5, 0, [3.2, 0.2, 0.15], 0.24, { period: 2.2, duty: 0.45 });
    // the monkey board, two thirds up, and the stands of pipe racked back from the west house's roof to its fingers
    const t = 0.62, mh = lerp(0.32, h, t), ex = lerp(base[0], top[0], t), ez = lerp(base[1], top[1], t);
    k.box('paint', -ex + 0.9, mh, 0, 1.6, 0.08, ez * 2 - 0.2, IRON);
    for (const s of [-1, 1]) k.box('paint', -ex + 0.9, mh + 1.05, s * (ez - 0.12), 1.6, 0.05, 0.05, YEL);
    for (let i = 0; i < 5; i++) k.box('paint', -ex + 0.95, mh + 0.16, -ez + 0.5 + i * ((ez * 2 - 1) / 4), 1.5, 0.05, 0.05, YEL);      // the fingers
    const R = rng(o.seed || 11);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {
      const pz = -ez + 0.62 + j * ((ez * 2 - 1.25) / 6), tip = mh + 0.9 + R() * 1.1;
      k.cyl('steel', [-base[0] + 0.5 + i * 0.3, 0.34, pz], [-ex + 0.35 + i * 0.3, tip, pz], 0.07, 0.07, '#5d6468', 6);
    }
    // the block, hung from the crown over the well, and the top drive under it on its track
    const bh = h * 0.72;
    k.box('paint', 0, bh, 0, 1.3, 1.5, 0.8, YEL); k.box('paint', 0, bh - 1.7, 0, 1.5, 1.9, 1.25, '#3f6a8a'); k.box('paint', 0, bh - 0.82, 0, 0.5, 0.2, 0.5, IRON);
    for (const sx of [-0.45, -0.15, 0.15, 0.45]) k.cyl('dark', [sx, bh + 0.75, 0], [sx * 0.8, h + 0.4, 0], 0.022, 0.022, '#202224', 4);
    k.pop();
  };

  /**
   * The string through the well, filling the level's 1 m square solid at (x, z): the riser from the water up to the
   * top of the stack on the drill floor (floor: that floor's height, stack: the stack's top), round, in joints with
   * flanges; from there a square track of four chords with the pipe inside it, up to y1.
   */
  B.riser = (k, o) => {
    const { x, z, sea, floor, stack, y1, low = floor } = o, r = 0.5;
    for (let y = sea - 2, i = 0; y < low; y += 2.6, i++) { const b = Math.min(low, y + 2.6); k.cyl('paint', [x, y, z], [x, b - 0.12, z], r, r, i % 2 ? '#c8862a' : '#b87a26', 16); k.cyl('paint', [x, b - 0.12, z], [x, b, z], r + 0.07, r + 0.07, IRON, 16); }      // buoyancy on the joints below the floors
    for (let y = low; y < floor - 0.05; y += 1.8) { const b = Math.min(floor, y + 1.8); k.cyl('paint', [x, y, z], [x, b - 0.1, z], r - 0.06, r - 0.06, '#565d61', 16); k.cyl('paint', [x, b - 0.1, z], [x, b, z], r + 0.07, r + 0.07, IRON, 16); }
    // the stack on the drill floor: spools, a ram's body with its bonnets, the bell on top
    const sh = stack - floor;
    k.cyl('paint', [x, floor, z], [x, floor + sh * 0.3, z], r, r, RED, 16); k.cyl('paint', [x, floor + sh * 0.3, z], [x, floor + sh * 0.36, z], r + 0.08, r + 0.08, IRON, 16);
    k.box('paint', x, floor + sh * 0.5, z, 1.0, sh * 0.26, 1.0, RED); for (const s of [-1, 1]) k.cyl('paint', [x + s * 0.5, floor + sh * 0.5, z], [x + s * 0.62, floor + sh * 0.5, z], 0.2, 0.2, IRON, 10);
    k.cyl('paint', [x, floor + sh * 0.63, z], [x, floor + sh * 0.7, z], r + 0.08, r + 0.08, IRON, 16); k.cyl('paint', [x, floor + sh * 0.7, z], [x, stack - 0.1, z], r - 0.05, r, '#565d61', 16); k.cyl('paint', [x, stack - 0.1, z], [x, stack, z], r + 0.06, r + 0.06, IRON, 16);
    // above it the top drive's track with the pipe in it
    const c = 0.44, n = Math.round((y1 - stack) / 1.1);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box('paint', x + sx * c, (stack + y1) / 2, z + sz * c, 0.12, y1 - stack, 0.12, '#4a5054');
    for (let i = 0; i < n; i++) {
      const a = stack + ((y1 - stack) * i) / n, b = stack + ((y1 - stack) * (i + 1)) / n, e = i % 2 ? 1 : -1;
      for (const s of [-1, 1]) { k.beam('paint', [x - c * e, a, z + s * c], [x + c * e, b, z + s * c], 0.05, 0.05, '#4a5054'); k.beam('paint', [x + s * c, a, z - c * e], [x + s * c, b, z + c * e], 0.05, 0.05, '#4a5054'); }
    }
    k.cyl('steel', [x, stack, z], [x, y1, z], 0.09, 0.09, '#7b8387', 8);
  };

  /**
   * A pedestal crane. (x, z): its pedestal; y: the pedestal's top; yaw: where the boom points; len, up: the boom's
   * length and how steeply it stands, degrees; hook: how far below the boom's head the block hangs; load: a bundle of
   * pipe under it.
   */
  B.rigCrane = (k, o) => {
    const { x, z, y, yaw = 0, len = 24, up = 32, color = YEL, hook = 8, load = true } = o, a = (up * Math.PI) / 180;
    k.push(x, y, z, yaw);
    k.cyl('paint', [0, 0, 0], [0, 0.5, 0], 1.3, 1.3, IRON, 18);
    k.box('paint', -0.9, 1.8, 0, 3.6, 2.6, 2.3, color); k.box('paint', -0.9, 3.14, 0, 3.7, 0.08, 2.4, IRON);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box('dark', -1.9 + i * 0.75, 1.9, s * 1.16, 0.55, 0.9, 0.03, '#1a1c1e');      // louvres down both sides
    k.box('paint', 1.5, 1.55, -0.72, 1.3, 2.1, 1.0, WHITE); k.box('glass', 1.62, 1.95, -0.72, 1.1, 1.0, 1.04, '#0b1116'); k.box('glass', 2.16, 1.95, -0.72, 0.03, 1.0, 0.86, '#0b1116');      // the cab, out on the left of the boom
    const head = [-1.5, 7.2, 0], foot = [1.1, 1.3, 0], tip = [foot[0] + Math.cos(a) * len, foot[1] + Math.sin(a) * len, 0];
    for (const s of [-1, 1]) { k.beam('paint', [0.7, 3.1, s * 0.95], [head[0], head[1], s * 0.35], 0.16, 0.16, color); k.beam('paint', [-2.5, 3.1, s * 0.95], [head[0], head[1], s * 0.35], 0.16, 0.16, color); }
    k.box('paint', head[0], head[1], 0, 0.5, 0.4, 0.9, IRON);
    boom(k, foot, tip, 1.15, 0.95, color);
    k.box('paint', tip[0], tip[1], 0, 0.7, 0.5, 0.5, IRON);
    for (const s of [-1, 1]) k.cyl('dark', [head[0], head[1], s * 0.3], [tip[0] - 0.3, tip[1] + 0.1, s * 0.2], 0.025, 0.025, '#202224', 4);      // what holds the boom up
    for (const s of [-1, 1]) k.cyl('dark', [tip[0], tip[1] - 0.2, s * 0.08], [tip[0], tip[1] - hook, s * 0.08], 0.018, 0.018, '#202224', 4);      // the falls
    k.box('paint', tip[0], tip[1] - hook - 0.35, 0, 0.5, 0.7, 0.3, YEL); k.box('dark', tip[0], tip[1] - hook - 0.9, 0, 0.12, 0.4, 0.12, IRON);
    if (load) {
      const ly = tip[1] - hook - 2.6, R = rng(5);
      for (const s of [-1, 1]) { k.cyl('dark', [tip[0], tip[1] - hook - 1.1, 0], [tip[0], ly + 0.3, s * 2.2], 0.02, 0.02, '#202224', 4); }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + (i % 2); j++) k.cyl('steel', [tip[0] - 0.2 + j * 0.2 - (i % 2) * 0.1, ly + i * 0.17, -4.4 + R() * 0.2], [tip[0] - 0.2 + j * 0.2 - (i % 2) * 0.1, ly + i * 0.17, 4.4 + R() * 0.2], 0.09, 0.09, '#5d6468', 7);
      for (const s of [-1, 1]) k.box('dark', tip[0], ly + 0.17, s * 2.2, 0.75, 0.62, 0.06, '#c9c2b2');
    }
    k.pop();
  };

  /**
   * What a steel house shows on its faces, over the level's solid [x0, z0, x1, z1] from y0 to y1. Everything lies
   * within 4 cm of the faces. ribs: a stiffener every so many metres (0: none). doors, vents, plates, signs are lists
   * of [face, along, ...] with face 'n' | 'e' | 's' | 'w' and `along` the place on that face (x on north and south, z
   * on east and west): doors [face, along, w, h], vents [face, along, y, w, h], plates (a storm cover over a window)
   * [face, along, y, w, h], glass (a window nobody sees through) [face, along, y, w, h], signs [face, along, y, text,
   * h, colour]. rail: a handrail round the roof, which nobody reaches.
   */
  B.rigHouse = (k, o) => {
    const { x0, z0, x1, z1, y0, y1, ribs = 1.2, trim = '#4d5458', door = '#6a7377', doors = [], vents = [], plates = [], glass = [], signs = [], rail = false, skirt = true, cap = true, lamp = '#ffe2b0' } = o;
    const F = { n: [x0, x1, z0, -1, true], s: [x0, x1, z1, 1, true], w: [z0, z1, x0, -1, false], e: [z0, z1, x1, 1, false] }, P = 0.02;
    /** A plate on a face: u along it, v its middle height, w x h, d thick, standing `off` proud of the wall. */
    const on = (f, mat, u, v, w, h, d, color, off = 0) => { const [, , at, s, ax] = F[f], p = at + s * (off + d / 2); if (ax) k.box(mat, u, v, p, w, h, d, color); else k.box(mat, p, v, u, d, h, w, color); };
    for (const f of Object.keys(F)) {
      const [a, b] = F[f], len = b - a;
      if (skirt) on(f, 'paint', (a + b) / 2, y0 + 0.07, len + 2 * P, 0.14, P, IRON);
      if (cap) on(f, 'paint', (a + b) / 2, y1 - 0.08, len + 2 * P, 0.16, P + 0.01, trim);
      for (const u of [a + 0.05, b - 0.05]) on(f, 'paint', u, (y0 + y1) / 2, 0.1, y1 - y0, P, trim);
      if (ribs > 0) { const n = Math.max(1, Math.round(len / ribs)); for (let i = 1; i < n; i++) on(f, 'paint', a + (len * i) / n, (y0 + y1) / 2, 0.06, y1 - y0 - 0.3, 0.035, trim); }
    }
    for (const [f, u, w = 0.9, h = 2.05] of doors) {
      on(f, 'paint', u, y0 + h / 2 + 0.02, w + 0.16, h + 0.12, 0.03, trim); on(f, 'paint', u, y0 + h / 2 + 0.05, w, h - 0.06, 0.04, door);
      on(f, 'dark', u + w * 0.36, y0 + 1.05, 0.05, 0.2, 0.03, '#1a1c1e', 0.04); on(f, 'hazard', u, y0 + 0.2, w, 0.22, 0.005, '#ffffff', 0.04);
      for (const v of [0.45, h - 0.4]) on(f, 'dark', u - w * 0.44, y0 + v, 0.07, 0.16, 0.03, '#2a2c2e', 0.04);      // hinges
      on(f, 'dark', u, y0 + h + 0.28, 0.3, 0.12, 0.1, '#2a2c2e'); on(f, 'glow', u, y0 + h + 0.2, 0.22, 0.06, 0.08, lamp);      // the lamp over it
    }
    for (const [f, u, v, w = 1, h = 0.7] of vents) { on(f, 'paint', u, v, w + 0.1, h + 0.1, 0.02, trim); for (let i = 0; i < Math.round(h / 0.09); i++) on(f, 'dark', u, v - h / 2 + 0.05 + i * 0.09, w, 0.05, 0.035, i % 2 ? '#22262a' : '#34393d'); }
    for (const [f, u, v, w = 0.9, h = 0.7] of plates) { on(f, 'paint', u, v, w + 0.12, h + 0.12, 0.02, trim); on(f, 'paint', u, v, w, h, 0.035, door); for (const [du, dv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) on(f, 'dark', u + du * (w / 2 - 0.06), v + dv * (h / 2 - 0.06), 0.05, 0.05, 0.02, '#1f2224', 0.035); }
    for (const [f, u, v, w = 1.2, h = 0.8] of glass) { on(f, 'paint', u, v, w + 0.14, h + 0.14, 0.03, trim); on(f, 'glass', u, v, w, h, 0.035, '#0b1116'); on(f, 'paint', u, v, 0.05, h, 0.04, trim); }
    for (const [f, u, v, text, h = 0.3, color = '#22262a'] of signs) {
      const [, , at, s, ax] = F[f];
      k.sign(text, ax ? u : at + s * 0.05, v, ax ? at + s * 0.05 : u, { h, color, yaw: ax ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2), worn: 0.5 });
    }
    if (rail) {
      const in_ = 0.12;
      for (const [ax, az, bx, bz] of [[x0 + in_, z0 + in_, x1 - in_, z0 + in_], [x1 - in_, z0 + in_, x1 - in_, z1 - in_], [x1 - in_, z1 - in_, x0 + in_, z1 - in_], [x0 + in_, z1 - in_, x0 + in_, z0 + in_]]) {
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.6));
        for (let i = 0; i < n; i++) k.box('paint', lerp(ax, bx, i / n), y1 + 0.52, lerp(az, bz, i / n), 0.05, 1.04, 0.05, YEL);
        for (const v of [0.55, 1.04]) k.beam('paint', [ax, y1 + v, az], [bx, y1 + v, bz], 0.045, 0.045, YEL);
      }
    }
  };

  /** The frame of a doorway through a wall t thick: the wall runs along `axis` ('x' or 'z') at `at`, the opening is w wide about `mid` and h high from y0. */
  B.doorFrame = (k, o) => {
    const { axis, at, mid, w, y0, h, t = 0.2, color = YEL } = o, d = t + 0.05, put = (u, v, su, sv) => (axis === 'x' ? k.box('paint', u, v, at, su, sv, d, color) : k.box('paint', at, v, u, d, sv, su, color));
    for (const s of [-1, 1]) put(mid + s * (w / 2 - 0.035), y0 + h / 2, 0.07, h);
    put(mid, y0 + h - 0.04, w, 0.08);
  };

  /** A rack of drill pipe filling the level's solid [x0, z0, x1, z1] from y up h: bearers on the floor, a post at each of their ends, and the pipe laid along x in layers. */
  B.pipeRack = (k, o) => {
    const { x0, z0, x1, z1, y, h = 1.4, r = 0.092, color = '#5d6468', seed = 7 } = o, R = rng(seed), len = x1 - x0, wid = z1 - z0, cz = (z0 + z1) / 2, CAPS = [RED, '#2f5d7a', YEL, '#3d6b45'];
    for (const t of [0.1, 0.5, 0.9]) { const x = x0 + len * t; k.box('paint', x, y + 0.08, cz, 0.18, 0.16, wid, YEL); for (const z of [z0 + 0.06, z1 - 0.06]) k.box('paint', x, y + h / 2, z, 0.14, h, 0.12, YEL); }
    const per = Math.floor((wid - 0.26) / (2 * r)), layers = Math.floor((h - 0.18) / (r * 1.74)), cap = CAPS[Math.floor(R() * CAPS.length)];
    for (let j = 0; j < layers; j++) for (let i = 0; i < per - (j % 2); i++) {
      const z = z0 + 0.13 + r + i * 2 * r + (j % 2) * r, yy = y + 0.16 + r + j * r * 1.74, d = (R() - 0.5) * 0.1, a = x0 + 0.1 + d, b = x1 - 0.1 + d;
      k.cyl('steel', [a + 0.1, yy, z], [b - 0.1, yy, z], r, r, color, 7);
      k.cyl('paint', [a, yy, z], [a + 0.1, yy, z], r * 1.06, r * 1.06, cap, 7); k.cyl('paint', [b - 0.1, yy, z], [b, yy, z], r * 1.06, r * 1.06, cap, 7);
    }
  };

  /** A manifold on its skid, filling the level's solid [x0, z0, x1, z1] from y up h: a closed housing, the header along its top and a hand wheel on every valve. */
  B.manifold = (k, o) => {
    const { x0, z0, x1, z1, y, h = 1.4, color = '#b5762c' } = o, alongX = x1 - x0 >= z1 - z0, len = alongX ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    k.box('paint', cx, y + 0.07, cz, x1 - x0, 0.14, z1 - z0, IRON);
    k.rbox('paint', cx, y + 0.14 + (h - 0.42) / 2, cz, x1 - x0 - 0.06, h - 0.42, z1 - z0 - 0.06, 0.04, color);
    const P = (t, v, s = 0) => (alongX ? [x0 + len * t, y + v, cz + s] : [cx + s, y + v, z0 + len * t]);
    k.cyl('paint', P(0.03, h - 0.15), P(0.97, h - 0.15), 0.13, 0.13, '#565d61', 10);
    for (const t of [0.03, 0.97]) k.cyl('paint', P(t, h - 0.15), P(t + (t < 0.5 ? 0.02 : -0.02), h - 0.15), 0.19, 0.19, IRON, 10);
    const n = Math.max(2, Math.round(len / 0.9));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, [px, py, pz] = P(t, h - 0.15);
      k.box('paint', px, py, pz, alongX ? 0.2 : 0.34, 0.3, alongX ? 0.34 : 0.2, RED);
      for (const s of [-1, 1]) { const q = P(t, h - 0.15, s * 0.23); k.cyl('paint', alongX ? [q[0], q[1], q[2] - s * 0.02] : [q[0] - s * 0.02, q[1], q[2]], q, 0.15, 0.15, '#22262a', 10); }      // a wheel out each side
    }
    for (const t of [0.25, 0.75]) for (const s of [-1, 1]) { const [px, , pz] = P(t, 0, s * ((alongX ? z1 - z0 : x1 - x0) / 2 - 0.01)); k.box('hazard', px, y + 0.3, pz, alongX ? 0.5 : 0.012, 0.16, alongX ? 0.012 : 0.5, '#ffffff'); }
  };

  /** What a wall of panels shows, over the level's thin solid from a to b ([x, z]) between y0 and y1: a post every `step` m, a rail along its top and a striped kick plate. */
  B.rigPanel = (k, o) => {
    const { a, b, y0, y1, t = 0.12, step = 2.4, color = '#4d5458', stripe = true } = o, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), alongX = Math.abs(dx) > Math.abs(dz), n = Math.max(1, Math.round(len / step)), w = t + 0.05;
    for (let i = 0; i <= n; i++) k.box('paint', a[0] + (dx * i) / n, (y0 + y1) / 2, a[1] + (dz * i) / n, alongX ? 0.09 : w, y1 - y0, alongX ? w : 0.09, color);
    k.box('paint', (a[0] + b[0]) / 2, y1 - 0.04, (a[1] + b[1]) / 2, alongX ? len : w, 0.08, alongX ? w : len, color);
    if (stripe) k.box('hazard', (a[0] + b[0]) / 2, y0 + 0.11, (a[1] + b[1]) / 2, alongX ? len : t + 0.02, 0.22, alongX ? t + 0.02 : len, '#ffffff');
  };

  /** Beams under a floor whose underside is at y: list of [x0, z0, x1, z1] lines, each d deep and w wide. */
  B.rigBeams = (k, o) => { const { y, list, d = 0.24, w = 0.2, color = '#4d5458' } = o; for (const [x0, z0, x1, z1] of list) { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); k.box('paint', (x0 + x1) / 2, y - d / 2, (z0 + z1) / 2, ax ? x1 - x0 : w, d, ax ? w : Math.abs(z1 - z0), color); k.box('paint', (x0 + x1) / 2, y - d + 0.012, (z0 + z1) / 2, ax ? x1 - x0 : w + 0.1, 0.024, ax ? w + 0.1 : Math.abs(z1 - z0), color); } };

  /**
   * Pipes on their hangers. runs: [[x0, y, z0, x1, y, z1, r, colour]], each straight; a flange every 3 m, and a hanger
   * every 2.5 m up to `top` where one is given (the underside of the floor above).
   */
  B.rigPipes = (k, o) => {
    const { runs, top = null } = o;
    for (const [x0, y0, z0, x1, y1, z1, r = 0.1, color = '#6a7377'] of runs) {
      k.cyl('paint', [x0, y0, z0], [x1, y1, z1], r, r, color, 9);
      const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, uz = (z1 - z0) / len;
      for (let s = 1.5; s < len - 0.5; s += 3) k.cyl('paint', [x0 + ux * (s - 0.04), y0 + uy * (s - 0.04), z0 + uz * (s - 0.04)], [x0 + ux * (s + 0.04), y0 + uy * (s + 0.04), z0 + uz * (s + 0.04)], r * 1.5, r * 1.5, IRON, 9);
      if (top !== null && Math.abs(uy) < 0.2) for (let s = 1.2; s < len; s += 2.5) { const px = x0 + ux * s, py = y0 + uy * s, pz = z0 + uz * s; k.box('dark', px, (py + top) / 2, pz, 0.03, top - py, 0.03, '#2a2c2e'); k.box('dark', px, py - r - 0.015, pz, Math.abs(uz) > 0.5 ? r * 2.6 : 0.05, 0.03, Math.abs(uz) > 0.5 ? 0.05 : r * 2.6, '#2a2c2e'); }
    }
  };

  /** Lamps under a floor: a fitting with its glass at each of `at` ([x, y, z, strength]); every one glows and lights. */
  B.rigLamps = (k, o) => {
    const { at, color = 0xffd9a0, intensity = 26, dist = 13, glow = '#ffe2b0' } = o;
    for (const [x, y, z, f = 1] of at) { k.box('dark', x, y - 0.04, z, 0.34, 0.08, 0.16, '#2a2c2e'); k.box('glow', x, y - 0.1, z, 0.28, 0.05, 0.1, glow); k.light(x, y - 0.3, z, color, intensity * f, dist, { bulb: false, priority: o.priority ?? 0 }); }
  };

  /** A painted edge on every step of a flight: the first step's middle at (x, z), rising along dir ('x+', 'x-', 'z+', 'z-'), n steps of `run` m and `rise` m each from y0, w wide. */
  B.treads = (k, o) => {
    const { x, z, dir, w, n, run, rise, y0, color = YEL } = o, [dx, dz] = { 'x+': [1, 0], 'x-': [-1, 0], 'z+': [0, 1], 'z-': [0, -1] }[dir];
    for (let i = 0; i < n; i++) { const cx = x + dx * (run * i - run / 2 + 0.035), cz = z + dz * (run * i - run / 2 + 0.035); k.box('paint', cx, y0 + rise * (i + 1) + 0.004, cz, dx ? 0.07 : w - 0.06, 0.008, dx ? w - 0.06 : 0.07, color); }
    // sides: <colour> closes both flanks and the back under the top step with painted sheet, where a flight stands free
    if (o.sides) { const d = run * (n - 1) + run / 2 + 0.008, h = rise * n; k.box('paint', x + dx * d, y0 + h / 2, z + dz * d, dx ? 0.016 : w, h, dx ? w : 0.016, o.sides); }
    if (o.sides) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const h = rise * (i + 1), off = s * (w / 2 + 0.008); k.box('paint', x + dx * run * i + (dx ? 0 : off), y0 + h / 2, z + dz * run * i + (dz ? 0 : off), dx ? run : 0.016, h, dx ? 0.016 : run, o.sides); }
  };

  /**
   * What is painted and set on a helideck whose top is at y, about (x, z): the ring, the H, the line round [x0, z0,
   * x1, z1], the name, a lamp every few metres along the rim, and the net that hangs out from each of `nets`
   * ([[x0, z0, x1, z1, [outX, outZ]]]): the edges nobody leaves by.
   */
  B.helideck = (k, o) => {
    const { x, z, y, r = 3.6, box, name = '', nets = [], paint = '#d9d4c6', ring = '#c9a227' } = o, [x0, z0, x1, z1] = box, yy = y + 0.006;
    const flat = (cx, cz, w, d, color, yaw = 0) => k.box('paint', cx, yy, cz, w, 0.008, d, color, 0, yaw, 0);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; flat(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.36, (2 * Math.PI * r) / 40 + 0.03, ring, -a); }
    flat(x - 0.95, z, 0.42, 3.0, paint); flat(x + 0.95, z, 0.42, 3.0, paint); flat(x, z, 1.5, 0.42, paint);      // the H
    const in_ = 0.35, lw = 0.2;
    flat((x0 + x1) / 2, z0 + in_, x1 - x0 - 2 * in_, lw, paint); flat((x0 + x1) / 2, z1 - in_, x1 - x0 - 2 * in_, lw, paint); flat(x0 + in_, (z0 + z1) / 2, lw, z1 - z0 - 2 * in_, paint); flat(x1 - in_, (z0 + z1) / 2, lw, z1 - z0 - 2 * in_, paint);
    if (name) k.sign(name, x, y + 0.012, z + r + 0.75, { h: 0.55, color: paint, flat: true, worn: 0.6 });
    for (let px = x0 + 0.5; px <= x1 - 0.4; px += (x1 - x0 - 1) / 8) for (const pz of [z0 + 0.12, z1 - 0.12]) { k.box('dark', px, y + 0.03, pz, 0.14, 0.06, 0.14, '#2a2c2e'); k.box('glow', px, y + 0.075, pz, 0.08, 0.035, 0.08, '#9dffb0'); }
    if (o.sock) {                                             // the windsock, on a post outside the railed edge: it stands out to leeward
      const [sx, sz] = o.sock; k.cyl('paint', [sx, y - 0.2, sz], [sx, y + 3.2, sz], 0.04, 0.03, '#d9d4c6', 6); k.box('paint', sx, y + 3.2, sz, 0.3, 0.04, 0.04, IRON);
      for (let i = 0; i < 5; i++) k.cyl('matte', [sx + 0.15 + i * 0.32, y + 3.2 - i * 0.035, sz], [sx + 0.47 + i * 0.32, y + 3.165 - i * 0.035, sz], 0.2 - i * 0.025, 0.175 - i * 0.025, i % 2 ? '#e8e2d4' : '#d9571c', 8);
    }
    for (const [a, b, c, d, [ox, oz]] of nets) {
      const n = Math.max(2, Math.round(Math.hypot(c - a, d - b) / 2)), w = 1.3, dy = 0.35;
      for (let i = 0; i <= n; i++) { const px = lerp(a, c, i / n), pz = lerp(b, d, i / n); k.beam('paint', [px, y - 0.12, pz], [px + ox * w, y - 0.12 + dy, pz + oz * w], 0.05, 0.05, IRON); }
      k.beam('paint', [a + ox * w, y - 0.12 + dy, b + oz * w], [c + ox * w, y - 0.12 + dy, d + oz * w], 0.05, 0.05, IRON);
      for (let j = 1; j < 5; j++) k.beam('dark', [a + ox * w * j / 5, y - 0.12 + dy * j / 5, b + oz * w * j / 5], [c + ox * w * j / 5, y - 0.12 + dy * j / 5, d + oz * w * j / 5], 0.012, 0.012, '#3a3f42');
    }
  };

  /** Lifebuoys on a rail, inside it: at [[x, z, y, side]] with side 'n' | 'e' | 's' | 'w' the way the buoy faces (into the floor). */
  B.rigBuoys = (k, o) => {
    for (const [x, z, y, side] of o.at) {
      const [dx, dz] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[side], px = x + dx * 0.09, pz = z + dz * 0.09, ax = dx !== 0;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2, p = (t) => (ax ? [px, y + 0.72 + Math.sin(t) * 0.3, pz + Math.cos(t) * 0.3] : [px + Math.cos(t) * 0.3, y + 0.72 + Math.sin(t) * 0.3, pz]);
        k.cyl('matte', p(a), p(b), 0.06, 0.06, i % 3 === 0 ? '#e8e2d4' : '#d9571c', 6);
      }
      k.box('paint', px - dx * 0.05, y + 0.72, pz - dz * 0.05, ax ? 0.02 : 0.5, 0.5, ax ? 0.5 : 0.02, '#e8e2d4');      // its board
    }
  };

  /** Fire points on walls: a red cabinet with its sign and an extinguisher beside it, at [[x, z, y, face]], where (x, z) lies on the wall and face is the side it looks to. Within 9 cm of the wall. */
  B.firePoints = (k, o) => {
    for (const [x, z, y, side] of o.at) {
      const [dx, dz] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[side], ax = dx !== 0, put = (mat, u, v, w, h, d, color, off = 0) => { const px = x + dx * (off + d / 2) + (ax ? 0 : u), pz = z + dz * (off + d / 2) + (ax ? u : 0); k.box(mat, px, y + v, pz, ax ? d : w, h, ax ? w : d, color); };
      put('paint', 0, 1.25, 0.55, 0.7, 0.07, RED); put('paint', 0, 1.25, 0.47, 0.62, 0.012, '#8c2a20', 0.07); put('dark', 0.19, 1.25, 0.03, 0.12, 0.02, '#d9d4c6', 0.07);
      put('paint', 0, 1.78, 0.4, 0.2, 0.012, '#e8e2d4'); put('paint', 0, 1.78, 0.14, 0.14, 0.004, RED, 0.012);
      const ex = x + dx * 0.075 + (ax ? 0 : 0.5), ez = z + dz * 0.075 + (ax ? 0.5 : 0);
      k.cyl('paint', [ex, y + 0.45, ez], [ex, y + 0.95, ez], 0.07, 0.07, RED, 8); k.cyl('dark', [ex, y + 0.95, ez], [ex, y + 1.04, ez], 0.03, 0.03, IRON, 6);
    }
  };

  /** A flare boom: a lattice from (x, y, z) out along yaw, len long and rising `up` degrees, with the tip's burner and its pipe along the boom. */
  B.flareBoom = (k, o) => {
    const { x, y, z, yaw = 0, len = 26, up = 22, color = '#aeb5b8' } = o, a = (up * Math.PI) / 180, tip = [Math.cos(a) * len, Math.sin(a) * len, 0];
    k.push(x, y, z, yaw);
    boom(k, [0, 0, 0], tip, 1.6, 1.4, color, 0.11, 2.2);
    k.cyl('paint', [0, 0.1, 0], [tip[0], tip[1] + 0.1, 0], 0.11, 0.11, '#565d61', 8);
    k.cyl('paint', [tip[0], tip[1], 0], [tip[0] + Math.cos(a) * 1.6, tip[1] + Math.sin(a) * 1.6, 0], 0.2, 0.34, '#2a2422', 10);
    for (let i = 0; i < 3; i++) k.box('paint', tip[0] * (0.82 + i * 0.06), tip[1] * (0.82 + i * 0.06), 0, 0.5, 0.5, 1.7, i % 2 ? WHITE : RED);
    k.pop();
  };

  /** A ladder down a side: stringers and rungs from y1 down to y0 at (x, z), standing off towards out ([x, z]), with a landing at its foot. */
  B.rigLadder = (k, o) => {
    const { x, z, y0, y1, out = [0, 1], color = YEL } = o, ax = Math.abs(out[1]) > 0.5, px = x + out[0] * 0.12, pz = z + out[1] * 0.12;
    for (const s of [-0.24, 0.24]) k.box('paint', ax ? px + s : px, (y0 + y1 + 1.1) / 2, ax ? pz : pz + s, 0.05, y1 + 1.1 - y0, 0.05, color);
    for (let y = y0 + 0.3; y < y1 + 0.05; y += 0.3) k.box('dark', px, y, pz, ax ? 0.48 : 0.03, 0.03, ax ? 0.03 : 0.48, '#2a2c2e');
    for (let y = y0 + 2.4; y < y1 - 0.3; y += 0.9) for (const [dx, dz] of [[-0.36, 0.36], [0.36, 0.36], [0, 0.6]]) k.box('paint', px + (ax ? dx : out[0] * dz), y, pz + (ax ? out[1] * dz : dx), 0.04, 0.04, 0.04, color);      // the cage's hoops, as points
    k.box('paint', x + out[0] * 0.9, y0 - 0.05, z + out[1] * 0.9, ax ? 2.4 : 1.8, 0.1, ax ? 1.8 : 2.4, '#4d5458');
    for (const s of [-1, 1]) k.cyl('dark', [x + (ax ? s * 1.25 : out[0] * 1.8), y0 - 2.5, z + (ax ? out[1] * 1.8 : s * 1.25)], [x + (ax ? s * 1.25 : out[0] * 1.8), y0 + 0.2, z + (ax ? out[1] * 1.8 : s * 1.25)], 0.3, 0.3, '#0d0d0d', 10);      // fenders
  };

  /** A work boat made fast below: (x, z) its middle, y the water, yaw where its bow points. */
  B.rigBoat = (k, o) => {
    const { x, z, y, yaw = 0, hull = '#2f4a5e', house = WHITE } = o;
    k.push(x, y, z, yaw);
    k.box('paint', 0, 0.35, 0, 9, 1.5, 3.4, hull); k.lathe('paint', [[0, 1.7], [2.6, 0.05]], hull, { at: [4.5, 0.35, 0], squash: [0.44, 1], seg: 12 });
    k.box('paint', 0, 1.14, 0, 9.1, 0.1, 3.5, '#1d2023'); k.box('paint', -0.6, 2.0, 0, 3, 1.7, 2.4, house); k.box('glass', 0.3, 2.3, 0, 1.3, 0.6, 2.44, '#0b1116'); k.box('paint', -0.6, 2.9, 0, 3.3, 0.1, 2.7, '#4d5458');
    k.box('paint', -1.4, 3.6, 0, 0.08, 1.4, 0.08, '#4d5458'); k.box('paint', -3.4, 1.4, 0, 1.6, 0.4, 2.2, '#b5762c');
    for (let i = 0; i < 4; i++) k.cyl('dark', [-3 + i * 2, 0.7, 1.74], [-3 + i * 2, 0.7, 1.86], 0.36, 0.36, '#0d0d0d', 10);
    k.pop();
  };
}
