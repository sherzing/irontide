// HIGHRISE — the port authority's new tower on the quay, built up to its twelfth floor. A bare frame of slabs and
// columns with no outer walls yet: three floors, and above them the working deck where the next slab is being made.
// What can be touched is a solid here. What is only looks is asked for by name with dress() and built by the
// building-site set, client/src/dressing-site.js (docs/sdlc/highrise-level/spec.md).
//
// The plate is 44 m (x, west to east) by 30 m (z, north to south). Floors at y = 0, 4 and 8; the deck at 12 over the
// middle third. Round every floor hangs a net: the long faces, north and south, are open to the sky behind it, the
// short faces, west and east, carry scaffolding with decks level with every floor. Nobody leaves the plate; inside it
// a drop from one floor to the next is a way down like any other.
//
//   F1 (y 0)   a walled hall at each end, open round it   BLUE's base at the west end
//   F2 (y 4)   one open slab: columns, the two wide ramps
//   F3 (y 8)   the same halls, as formwork                RED's base at the east end
// The floors are kept open (the owner, D-149): cover is the frame itself, the core, the ramps and a few big things.
//   deck (12)  formwork and steel: the high ground
//
// Ways between two floors, seven each: a ramp five metres wide beside the core, to fight on, with formwork panels
// for cover and the floor above looking down on it over a rail; the two stair shafts of the core, a steel stair on an
// edge, a narrow ramp of planks through a hole, and a stair on each scaffold. A way down only: the crane's hole.
// The wells are railed: openings to look and shoot through. Whatever joins F1 and F2 at (x, z) joins F2 and F3 at (-x, -z): each side has the same ways to the
// middle floor. Two steel stairs lead from F3 up to the deck, and nothing else leads off it: its edges are railed.
import { createKit } from './kit.js';

const { L, box, wall, stairs, pickup, spawn, dress, prop } = createKit();

const X0 = -22, X1 = 22, Z0 = -15, Z1 = 15;      // the plate
const F1 = 0, F2 = 4, F3 = 8, DECK = 12, RISE = 4, T = 0.3, CLEAR = RISE - T;      // floor heights, the slab's thickness, floor to ceiling
const D0 = -7.5, D1 = 7.5;                        // the working deck, west to east
const CONCRETE = '#c9c6bd', FLOOR = '#d6cfc0', PLY = '#d9c9a2', BOARD = '#cdb98e', SOFFIT = '#e4ded2', BLOCK = '#d8cdb6', WHITE = '#e6e4dc', MAST = '#33373b';
const Q = -60, QUAY = -64;                        // the quay's level, far below, and the line (z) where it ends and the harbour begins

/** A point turned half round about the middle of the plate: what stands at (x, z) for one side stands at (-x, -z) for the other. */
const flip = (s, v) => (s < 0 ? -v : v);
const DIRS = { 'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+' };
const turned = (s, dir) => (s < 0 ? DIRS[dir] : dir);

const LEDGE = 0.25;      // how far a slab's edge must lie behind what stops a soldier who climbs beside it, m
/**
 * A rail: stops a soldier, not a bullet and not a look. From (x0, z0) to (x1, z1) along one axis, h m up from y. What
 * stops him is a solid that is not drawn; what is drawn is posts, two tubes, a toe board and a panel of mesh.
 */
const rail = (x0, z0, x1, z1, y, h = 1.1, over = 0) => {
  // over: 1 or -1 when a stair or a ramp climbs beside the rail on that side of it (towards +z, or +x). There the
  // solid is LEDGE m thicker. A soldier catches any top within a step above his feet that he touches, and pressed
  // against a rail he reaches a fifth of a metre past its face before he is pushed back: with a thin rail on a slab's
  // edge he caught that edge in a jump and stood on it in the air, and a bot that did stood there (floor-test).
  const t = 0.04, alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), o = { visible: false, bullet: false, sight: false, railing: true }, lo = t + (over < 0 ? LEDGE : 0), hi = t + (over > 0 ? LEDGE : 0);
  if (alongX) box(x0, z0 - lo, x1, z0 + hi, y, y + h, 'grid', o); else box(x0 - lo, z0, x0 + hi, z1, y, y + h, 'grid', o);
  dress('guardrail', { a: [x0, z0], b: alongX ? [x1, z0] : [x0, z1], y, h });
};
/** A screen of mesh between two points along one axis, from y0 up to y1: a rail as high as it needs to be. */
const screen = (x0, z0, x1, z1, y0, y1) => rail(x0, z0, x1, z1, y0, y1 - y0);
/**
 * The net round the plate, from y0 up to y1: as high as nobody jumps. Looks and bullets pass it, a soldier does not.
 * What stops him is one solid that is not drawn; what is drawn is a debris net, see-through, tied at every slab: the
 * sky and the daylight come through it. out: [x, z], the side it faces.
 */
const NET = 2.8;      // how far above the highest floor it guards a net reaches, m: a jump lifts a soldier 1.1 m
const net = (x0, z0, x1, z1, y0, y1, out) => {
  const t = 0.04, alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), a0 = alongX ? Math.min(x0, x1) : Math.min(z0, z1), a1 = alongX ? Math.max(x0, x1) : Math.max(z0, z1), o = { visible: false, bullet: false, sight: false, railing: true };
  if (alongX) box(a0, z0 - t, a1, z0 + t, y0, y1, 'grid', o); else box(x0 - t, a0, x0 + t, a1, y0, y1, 'grid', o);
  dress('siteNet', { a: alongX ? [a0, z0] : [x0, a0], b: alongX ? [a1, z0] : [x0, a1], y0: y0 - 0.45, y1, out, ties: [F1, F2, F3, DECK].filter((f) => f < y1 - 1).map((f) => f - 0.15) });
};
/**
 * A slab with its top at y over [x0, x1] x [z0, z1], left out over each hole [hx0, hz0, hx1, hz1]. It is laid as
 * strips that meet edge to edge, never one over another.
 */
const slab = (y, x0, z0, x1, z1, holes, mat, o = {}, t = T, under = null) => {      // under: the tint of its underside, drawn as the boards left it
  const cut = (lo, hi, a, b) => [...new Set([lo, hi, ...holes.flatMap((h) => [h[a], h[b]])].filter((v) => v >= lo && v <= hi))].sort((p, q) => p - q);
  const xs = cut(x0, x1, 0, 2), zs = cut(z0, z1, 1, 3);
  const open = (x, z) => holes.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  for (let j = 0; j < zs.length - 1; j++) {
    let from = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const solid = !open((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
      if (solid && from === null) from = xs[i];
      if (from !== null && (!solid || i === xs.length - 2)) {
        const to = solid ? xs[i + 1] : xs[i]; box(from, zs[j], to, zs[j + 1], y - t, y, mat, o);
        if (under) box(from, zs[j], to, zs[j + 1], y - t - 0.012, y - t, 'wall', { tint: under, collide: false, cover: false });
        from = null;
      }
    }
  }
};

// ---------------------------------------------------------------- the holes in each slab, [x0, z0, x1, z1]
// s = 1: as written, for what joins F1 and F2. s = -1: turned half round, for what joins F2 and F3.
const rect = (s, x0, z0, x1, z1) => (s < 0 ? [-x1, -z1, -x0, -z0] : [x0, z0, x1, z1]);
const STEP = 0.34, RUN = 13 * STEP / 2, END = RUN + 1.4, WALL = 0.2;      // a shaft's flight is 13 steps, 4.42 m, with a landing of 1.4 m at each end
const both = (list) => [...list, ...list.map((h) => rect(-1, ...h))];      // shaft A's, and shaft B's turned half round
// A hole that ends at a wall reaches 0.1 m under it. Were the slab's edge flush with the wall's face, a soldier pressed
// against the wall would stand on that edge and walk along it over the stair below.
const U = 0.1;
const SHAFT2 = [[-5 - U, -RUN, -3.6 + U, RUN], [2 - U, -RUN, 3.4 + U, RUN], ...both([[-5 - U, RUN, -2 + U, END + U]])];      // in the F2 slab: over each shaft's first flight, and over the way in below
const SHAFT3 = both([[-5 - U, -END - U, -2 + U, RUN]]);                    // in the F3 slab: everything but the landing the second flight ends on
const SHAFTS = both([[-5 - WALL, -END - WALL, -2 + WALL, END + WALL]]);   // where the two shafts stand
const CRANE = [-2, -2, 2, 2];                                             // the tower crane's mast comes up through every slab
const EDGE_STAIR = (s) => rect(s, -16, 13, -11.32, 15);                   // a notch in the open edge over the steel stair
const RAMP = (s) => rect(s, -13.6, -11.4, -7.2, -9);                      // over the ramp of planks
const WELL = (s) => rect(s, 12, -4, 19, 4);                               // a wide well: the floor above looks down into the one below
// The wide ramp: 20 steps of 0.2 m, 10 m long and 5 m wide, south of the core from F1 to F2 and north of it from F2 to
// F3, both rising eastwards: each side finds the foot of one and the head of the other on its own half.
const WIDE = { x0: -5, x1: 5, n: 20, run: 0.5, w: 5, z: 10, over: -2 };     // over: from this x on the slab above is left out
const WIDE_HOLE = (s) => (s > 0 ? [WIDE.over, WIDE.z - WIDE.w / 2, WIDE.x1, WIDE.z + WIDE.w / 2] : [WIDE.over, -WIDE.z - WIDE.w / 2, WIDE.x1, -WIDE.z + WIDE.w / 2]);
const WIDE_AT = (s) => (s > 0 ? [WIDE.x0, WIDE.z - WIDE.w / 2, WIDE.x1, WIDE.z + WIDE.w / 2] : [WIDE.x0, -WIDE.z - WIDE.w / 2, WIDE.x1, -WIDE.z + WIDE.w / 2]);      // where it stands
const HOLES2 = [...SHAFT2, CRANE, EDGE_STAIR(1), RAMP(1), WELL(1), WIDE_HOLE(1)];
const HOLES3 = [...SHAFT3, CRANE, EDGE_STAIR(-1), RAMP(-1), WELL(-1), WIDE_HOLE(-1)];

// ---------------------------------------------------------------- what lies below, and the slabs
box(-900, QUAY, 900, 900, Q - 3, Q, 'asphalt', { collide: false, cover: false, tint: '#9a9c9e' });                     // the quay, far below; north of it the harbour (env.water)
box(X0 + 0.25, Z0 + 0.25, X1 - 0.25, Z1 - 0.25, Q, F1 - T - 0.02, 'wall', { collide: false, cover: false, tint: '#aab0b3' });      // the floors already closed in
dress('storeys', { x0: X0 + 0.2, z0: Z0 + 0.2, x1: X1 - 0.2, z1: Z1 - 0.2, y0: Q, y1: F1 });
slab(F1, X0, Z0, X1, Z1, [], 'floor_in', { tint: FLOOR });
slab(F2, X0, Z0, X1, Z1, HOLES2, 'floor_in', { tint: FLOOR }, T, SOFFIT);
slab(F3, X0, Z0, X1, Z1, HOLES3, 'floor_in', { tint: FLOOR }, T, SOFFIT);
slab(DECK, D0, Z0, D1, Z1, [CRANE], 'timber', { tint: PLY });                                          // formwork ply, ready for steel
dress('formBeams', { x0: D0, z0: Z0, x1: D1, z1: Z1, y: DECK - T, gap: CRANE });                       // and under it the beams it lies on

// ---------------------------------------------------------------- what is seen from up here: the port, sixty metres down
// Looks only. Every piece is built as on a quay and lowered to this one by `lift`. The harbour lies north, the town south.
const far = (type, o) => dress(type, { ...o, lift: Q });
far('stsCrane', { x: -96, z: QUAY, yaw: 180, color: '#2f5d7a', light: false });
far('stsCrane', { x: -146, z: QUAY, yaw: 180, color: '#2f5d7a', boomUp: true });
far('stsCrane', { x: 92, z: QUAY, yaw: 180, color: '#a8442c', boomUp: true });
far('stsCrane', { x: 142, z: QUAY, yaw: 180, color: '#a8442c', light: false });
far('ship', { x: -104, z: QUAY - 10, yaw: 180, len: 118, beam: 18, deck: 9, name: 'MERIDIAN ASH', port: 'TALLINN', seed: 7, cargo: 0.9, cranes: 0, lod: 2, light: false });
far('ship', { x: 128, z: QUAY - 9.5, yaw: 180, len: 96, beam: 15.5, deck: 8.4, name: 'CORMORANT BAY', port: 'LEIXOES', seed: 12, cargo: 0.6, cranes: 2, lod: 2, light: false, hull: '#3a2a26', accent: '#2f5d7a' });
far('ship', { x: -260, z: -430, yaw: 24, len: 130, beam: 20, deck: 9, name: 'ASTER QUAY', port: 'LIMASSOL', seed: 31, cargo: 0.8, cranes: 0, lod: 2, light: false });
far('breakwater', { a: [-420, -330], b: [-150, -470] }); far('breakwater', { a: [230, -420], b: [420, -300], seed: 4 });
far('stacks', { x: -92, z: -6, rows: 9, cols: 9, minH: 1, maxH: 5, seed: 41, shadow: false });      // the yards on the quay: boxes in their hundreds, small from here
far('stacks', { x: -98, z: 46, rows: 6, cols: 10, minH: 1, maxH: 4, seed: 42, shadow: false });
far('stacks', { x: 96, z: 2, rows: 10, cols: 8, minH: 2, maxH: 5, seed: 43, shadow: false });
far('stacks', { x: 88, z: 58, yaw: 90, rows: 8, cols: 6, minH: 1, maxH: 4, seed: 44, shadow: false });
far('stacks', { x: -8, z: 86, rows: 5, cols: 12, minH: 1, maxH: 3, seed: 45, shadow: false });
for (const [x, z] of [[-52, -52], [52, -52], [-150, 30], [150, 40], [0, 120]]) far('lightMast', { x, z, h: 27, light: false });
far('skyline', { from: 95, to: 265, r0: 190, r1: 420, n: 30, seed: 3, hMin: 9, hMax: 34, tanks: 0.15 });
far('skyline', { from: 100, to: 260, r0: 450, r1: 800, n: 34, seed: 8, hMin: 12, hMax: 60, tanks: 0.1 });
far('skyline', { from: 265, to: 300, r0: 220, r1: 520, n: 10, seed: 12, hMin: 8, hMax: 28, tanks: 0.6 });
far('skyline', { from: 60, to: 95, r0: 220, r1: 520, n: 10, seed: 15, hMin: 8, hMax: 28, tanks: 0.5 });
// three towers of the town, finished; one of them stands higher than this one does yet
for (const [x, z, w, d, h, tint] of [[-150, 190, 30, 30, 76, '#9aa3a8'], [128, 236, 26, 40, 52, '#a8a49a'], [34, 330, 34, 34, 104, '#8f9aa3']]) {
  box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, Q, Q + h, 'wall', { collide: false, cover: false, tint });
  box(x - w * 0.3, z - d * 0.28, x + w * 0.22, z + d * 0.28, Q + h, Q + h + 5, 'wall', { collide: false, cover: false, tint: '#7f878c' });      // the plant on its roof
  dress('storeys', { x0: x - w / 2 - 0.05, z0: z - d / 2 - 0.05, x1: x + w / 2 + 0.05, z1: z + d / 2 + 0.05, y0: Q, y1: Q + h, mullions: false });
}

// ---------------------------------------------------------------- columns
// A grid of 7 m. One stands on each floor wherever nothing else does; on F3 only those under the deck carry anything,
// the others are stubs with their starter bars.
const inside = (x, z, [a, b, c, d], pad = 0.5) => x > a - pad && x < c + pad && z > b - pad && z < d + pad;
const CLEAR_OF = {      // what a column must keep out of, floor by floor: the holes it would stand in, and the stairs
  1: [...SHAFTS, CRANE, WELL(1), [-16, 13, -11.32, 15], [-13.6, -11, -7.2, -9.4], WIDE_AT(1)],
  2: [...SHAFTS, CRANE, ...HOLES2, ...HOLES3, WIDE_AT(1), WIDE_AT(-1)],
  3: [...SHAFTS, CRANE, ...HOLES3, WIDE_AT(-1), [-12.18, -6.6, -7.5, -5.2], [7.5, 5.2, 12.18, 6.6], [12.5, -1, 16, 1]],      // the last: room round RED's stand
};
const STUBS = [];      // the tops of the stubs: their starter bars stand out of them
for (const x of [-21.5, -14, -7, 0, 7, 14, 21.5]) for (const z of [-14.5, -7, 0, 7, 14.5]) {
  for (const [n, y] of [[1, F1], [2, F2], [3, F3]]) {
    if (CLEAR_OF[n].some((r) => inside(x, z, r))) continue;
    const under = n < 3 || (x > D0 && x < D1);
    box(x - 0.3, z - 0.3, x + 0.3, z + 0.3, y, y + (under ? CLEAR : 1.3), 'wall', { tint: CONCRETE });
    if (!under) STUBS.push([x, z, y + 1.3]);
  }
}
dress('rebar', { at: STUBS });

// ---------------------------------------------------------------- the core: two stair shafts, and the crane's mast between them
// A shaft holds two straight flights side by side between walls, each a whole floor long: the first up its west lane
// to F2 at the far end, the second back up its east lane to F3. So a shaft is entered at one end on F1 and F3 and at
// the other on F2; from a flight's head its foot is in sight; and whoever stands above looks down on whoever climbs.
// Shaft A (s = 1) is entered from the south on F1, shaft B (s = -1) from the north. B is A's image (see the ways
// below): what A's flight from F1 to F2 is to BLUE, B's flight from F3 down to F2 is to RED, so in B the first flight
// has the inner lane and the second the outer one.
for (const s of [1, -1]) {
  const b = (x0, z0, x1, z1, y0, y1, mat = 'wall', o = { tint: CONCRETE }) => box(flip(s, x0), flip(s, z0), flip(s, x1), flip(s, z1), y0, y1, mat, o);
  const [first, second] = s > 0 ? [-4.3, -2.7] : [-2.7, -4.3];
  stairs(flip(s, first), flip(s, RUN - STEP / 2), turned(s, 'z-'), 1.4, RISE, 13, 'wall', STEP, F1);       // F1 to F2, away from the entrance. Cast with the core: concrete underfoot, where every other stair is steel or timber
  stairs(flip(s, second), flip(s, -RUN + STEP / 2), turned(s, 'z+'), 1.4, RISE, 13, 'wall', STEP, F2);     // F2 to F3, back again
  b(-3.6, -RUN, -3.4, RUN, F1, F3 + 1.1);                                   // the wall between the two lanes
  b(-5 - WALL, -END - WALL, -5, END + WALL, F1, F3 + CLEAR);                // the long walls
  b(-2, -END - WALL, -2 + WALL, END + WALL, F1, F3 + CLEAR);
  b(-5, -END - WALL, -2, -END, F1, F1 + CLEAR); b(-5, -END - WALL, -2, -END, F3, F3 + CLEAR);      // the far end: closed on F1 and F3, the way in on F2
  b(-5, END, -2, END + WALL, F2, F2 + CLEAR);                                                    // the near end: the way in on F1 and F3, closed on F2
  if (s > 0) rail(-5, RUN, -3.6, RUN, F3); else rail(2, -RUN, 3.4, -RUN, F3);                    // on the top floor nothing goes further up: a rail over the lane below
}
box(-0.6, -0.6, 0.6, 0.6, F1, DECK + 9, 'paint', { tint: MAST });                               // the crane's mast: the dark inside of the lattice drawn round it. Its hole is open to north and south: a way down for whoever dares
dress('towerCrane', { x: 0, z: 0, y0: F1, top: DECK + 18, yaw: 35, jib: 44, back: 13, drop: 13 });      // above the solid the lattice goes on, to the jib eighteen metres over the deck

// ---------------------------------------------------------------- ways that are written once and stand twice
// What is written for s = 1 joins F1 and F2. For s = -1 it is its image: turned half round, and F1 exchanged for F3.
// The image of a stair's head is the other's foot, so both rise the same way, and each side finds the foot of its own
// as near its base as the other finds the head of theirs.
const VEC = { 'x+': [1, 0], 'x-': [-1, 0], 'z+': [0, 1], 'z-': [0, -1] };
/** A straight flight one floor up, from the middle of its foot's edge (fx, fz) along dir. Gives back where it stands: { foot, head }, each [x, z]. */
const flight = (s, fx, fz, dir, width, n, run, mat) => {
  const [dx, dz] = VEC[dir], len = n * run, x = s > 0 ? fx : -(fx + dx * len), z = s > 0 ? fz : -(fz + dz * len);
  stairs(x + dx * run / 2, z + dz * run / 2, dir, width, RISE, n, mat, run, s > 0 ? F1 : F2);
  return { foot: [x, z], head: [x + dx * len, z + dz * len] };
};
for (const s of [1, -1]) {
  const up = s > 0 ? F2 : F3;
  const r = (x0, z0, x1, z1, yy) => rail(flip(s, x0), flip(s, z0), flip(s, x1), flip(s, z1), yy);
  // the steel stair on the open edge: no rail on its outer side. Its notch is railed on the inner side and over its foot.
  { const st = flight(s, -16, 14.1, 'x+', 1.4, 13, 0.36, 'plate'), zi = flip(s, 13), zo = flip(s, 15);
    rail(st.foot[0], zi, st.head[0], zi, up, 1.1, Math.sign(zo - zi)); rail(st.foot[0], Math.min(zi, zo), st.foot[0], Math.max(zi, zo), up); }
  // the ramp of planks through its hole, walked as fine steps: railed on both long sides and over its foot
  { const st = flight(s, -13.6, -10.2, 'x+', 1.6, 16, 0.4, 'timber'), za = flip(s, -11.4), zb = flip(s, -9);
    rail(st.foot[0], za, st.head[0], za, up, 1.1, Math.sign(zb - za)); rail(st.foot[0], zb, st.head[0], zb, up, 1.1, Math.sign(za - zb)); rail(st.foot[0], Math.min(za, zb), st.foot[0], Math.max(za, zb), up); }
  // the wide ramp. The floor above looks down on its upper seven metres over a rail on three sides; its head is open.
  // Two formwork panels stand across it, one from each side, each 2 m of its 5: cover for whoever climbs. Each
  // reaches the slab above it: a top would hold whoever jumped onto it from higher up the ramp.
  { const zs = s > 0 ? 1 : -1, base = s > 0 ? F1 : F2, za = zs * (WIDE.z - WIDE.w / 2), zb = zs * (WIDE.z + WIDE.w / 2), stepAt = (x) => base + (RISE / WIDE.n) * Math.floor((x - WIDE.x0) / WIDE.run);
    stairs(WIDE.x0 + WIDE.run / 2, zs * WIDE.z, 'x+', WIDE.w, RISE, WIDE.n, 'ply', WIDE.run, base);
    for (const st of L.solids.slice(-WIDE.n)) st.tint = PLY;                                       // sheets of ply on a frame: pale, where sawn boards would stand as a dark wall at its high end
    rail(WIDE.over, za, WIDE.x1, za, up, 1.1, Math.sign(zb - za)); rail(WIDE.over, zb, WIDE.x1, zb, up, 1.1, Math.sign(za - zb)); rail(WIDE.over, Math.min(za, zb), WIDE.over, Math.max(za, zb), up);
    for (const [x, from, to, top] of [[-3.25, za, za + zs * 2, up - T], [1.75, zb - zs * 2, zb, up + CLEAR]]) wall('z', x, Math.min(from, to), Math.max(from, to), stepAt(x), top, 0.12, 'formply');
    dress('nosing', { x0: WIDE.x0, z: zs * WIDE.z, w: WIDE.w, n: WIDE.n, run: WIDE.run, rise: RISE / WIDE.n, y0: base }); }
  // the well: railed on three sides and open at the end towards the middle, for whoever wants to drop. Below that end
  // the floor is kept clear for four metres: what stood there would hold whoever landed on it, where no bot could follow
  r(12, -4, 19, -4, up); r(12, 4, 19, 4, up); r(19, -4, 19, 4, up);
  // from the upper floor to the working deck: these two are the same for both sides, turned half round
  stairs(flip(s, -12.18 + 0.18), flip(s, -5.9), turned(s, 'x+'), 1.4, RISE, 13, 'plate', 0.36, F3);
  // A screen of mesh stands along both its sides, from the floor to above the deck's rail: beside this stair stand
  // rails and formwork lower than its upper steps, and whoever stepped off it would land on top of them. A rail that
  // followed the steps would be a stair of its own for whoever jumps.
  for (const z of [-6.6, -5.2]) screen(flip(s, -12.18), flip(s, z), flip(s, -7.5), flip(s, z), F3, DECK + 1.3);
}

// ---------------------------------------------------------------- the scaffolds on the short faces
// A deck level with every floor, 2.4 m wide, behind a screen of mesh. In its outer lane a flight from F1 to F2 and, further
// along, one from F2 to F3: whoever climbs both goes on the way they were going.
for (const e of [-1, 1]) {
  const xo = e * 24.4, xi = e * 22, lane = e < 0 ? [-24.4, -23.2] : [23.2, 24.4];
  for (const lv of [F1, F2, F3]) {
    const w0 = lane[0] - (e > 0 ? LEDGE : 0), w1 = lane[1] + (e < 0 ? LEDGE : 0);      // a flight's well reaches under the rail beside it: the boards end short of where a climber touches
    const holes = lv === F2 ? [[w0, -7, w1, -2.32]] : lv === F3 ? [[w0, 2.32, w1, 7]] : [];
    slab(lv, Math.min(xo, xi), -9, Math.max(xo, xi), 9, holes, 'timber', { tint: BOARD }, 0.1);
  }
  // its outer face and both ends are closed by one screen of mesh from the lowest deck to above the highest rail: a rail
  // a deck would let whoever is half way up a flight step over it
  net(xo, -9, xo, 9, F1, F3 + NET, [e, 0]); net(Math.min(xo, xi), -9, Math.max(xo, xi), -9, F1, F3 + NET, [0, -1]); net(Math.min(xo, xi), 9, Math.max(xo, xi), 9, F1, F3 + NET, [0, 1]);
  net(xi, Z0, xi, -9, F1, F3 + NET, [e, 0]); net(xi, 9, xi, Z1, F1, F3 + NET, [e, 0]);              // the slab's edge beyond the scaffold
  stairs(e * 23.8, -7 + 0.18, 'z+', 1.2, RISE, 13, 'plate', 0.36, F1);
  stairs(e * 23.8, 2.32 + 0.18, 'z+', 1.2, RISE, 13, 'plate', 0.36, F2);
  rail(e * 23.2, -7, e * 23.2, -2.32, F2); rail(e * 23.2, 2.32, e * 23.2, 7, F3);                 // beside each flight's well, on the deck above
  dress('scaffold', { xi, xo, z0: -9, z1: 9, levels: [F1, F2, F3], top: F3 + NET, wells: { [F2]: [-7, -2.32], [F3]: [2.32, 7] } });      // its tubes
}

// ---------------------------------------------------------------- the net on the long faces
// From the lowest floor to above the upper one, and above the working deck where that reaches the face. It hangs a
// hand outside the slab's edge, so the steel stair on the south edge and its twin keep their width.
for (const z of [Z0 - 0.06, Z1 + 0.06]) { const out = [0, Math.sign(z)]; net(X0, z, D0, z, F1, F3 + NET, out); net(D0, z, D1, z, F1, DECK + NET, out); net(D1, z, X1, z, F1, F3 + NET, out); }
// the builder's hoist on the north face, outside the net: it stands still, a cage at the middle floor and one far down
dress('hoist', { x: -16, z: Z0 - 1.6, y0: Q, y1: DECK + 5, out: [0, -1], ties: [F1 - 12, F1 - 4, F1, F2, F3, DECK], cages: [F2, F1 - 20] });

// ---------------------------------------------------------------- F1 and F3: the same plan
// At each end a hall, the base's: two side walls and a front. The side walls end five metres short of the front, so
// the hall is open to the rest of the floor at both its inner corners as well as by its doors, and the floor round it
// is one space from end to end. On F1 the walls are built and reach the ceiling. On F3 the same plan stands as
// formwork, 2.4 m high and open to the sky or to the deck: so the two bases, one on each of these floors, are left
// and reached the same way.
const rooms = (y, built) => {
  const P = (axis, at, from, to, doors) => wall(axis, at, from, to, y, y + (built ? CLEAR : 2.4), built ? 0.2 : 0.12, built ? 'blockwork' : 'formply',      // blocks laid and not yet plastered; formwork panels
    doors.map(([a, w = 1.6]) => ({ a: a - w / 2, b: a + w / 2, y0: y, y1: y + (built ? 2.3 : 2.4) })), built ? { tint: BLOCK } : {});
  for (const s of [1, -1]) {
    const f = (v) => flip(s, v), span = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    P('x', f(-7), ...span(-22, -12.4), [[f(-17.5)]]);                     // the hall's side walls, a door in each; on F3 the stair to the deck stands where one ends
    P('x', f(7), ...span(-22, -12.4), [[f(-18)]]);
    P('z', f(-7), ...span(-7, 7), [[f(-4.5), 2], [f(4.5), 2]]);           // its front, towards the middle of the floor, with two wide doors
    P('z', f(-14), ...span(-15, -11.6), []);                              // a stub of wall: on F1 beside the ramp's foot, cover for whoever comes down it
  }
};
rooms(F1, true); rooms(F3, false);
// A hoarding stands 2.7 m in from each scaffolded face on every floor, with a gap in its middle: whoever starts behind
// it or comes in off the scaffold is not seen from the other end of the floor (the core stands between the two gaps).
// It is painted, and tells where one is: the west end's has a green band and the east end's a yellow one (a side's own
// colour would lie: the sides change ends), and each says which floor this is. The core says it as well.
for (const [n, y] of [[12, F1], [13, F2], [14, F3]]) {
  for (const x of [-19.3, 19.3]) {
    wall('z', x, -9, 9, y, y + 2.4, 0.12, 'ply', [{ a: -2, b: 2, y0: y, y1: y + 2.4 }], { tint: WHITE });
    const west = x < 0;
    dress('trim', { boxes: [-5.5, 5.5].map((z) => ['ply', x, y + 2.05, z, 0.134, 0.3, 7, west ? '#3f8a5c' : '#d8b21e']) });
    for (const z of [-5.5, 5.5]) dress('sign', { text: `${n}  ${west ? 'WEST' : 'EAST'}`, x: x - Math.sign(x) * 0.07, y: y + 1.2, z, yaw: west ? 90 : -90, h: 0.5, color: '#30353a', worn: 0.35 });
  }
  for (const e of [-1, 1]) dress('sign', { text: String(n), x: e * 5.215, y: y + 2.1, z: e * -3.2, yaw: e * 90, h: 1.1, color: '#a3301f', worn: 0.45 });
}
// What stands about: stacks of board and block, chest high: too high to jump on, low enough to see a head over. Few,
// and each where it is somebody's cover: in the halls, and by the heads and feet of the wide ramps.
// Within a few metres of where someone lands who drops through a hole in the floor above, a stack reaches the slab
// (`UP`): its top would hold them where no bot could follow.
const UP = 'to the slab';
// A stack is one solid that is not drawn and what fills it: blocks, bales, sheets, sacks or a crate by turns; where it reaches the slab, the boarding round a riser.
const KINDS = ['blocks', 'bales', 'sheets', 'bags', 'crate']; let stacks = 0;
const stack = (x, z, w, d, y, h = 1.4) => {
  const hh = h === UP ? CLEAR : h;
  box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y, y + hh, 'timber', { visible: false });
  dress('siteStack', { y, at: [[x, z, w, d, h === UP ? 'riser' : KINDS[stacks++ % KINDS.length], hh]] });
};
for (const [x, z, w, d, h] of [[-10.5, 0, 1.2, 2.4], [-18.5, 11.5, 1.2, 2.4], [10.5, 0, 1.2, 2.4, UP], [18.5, -11.5, 1.2, 2.4]]) stack(x, z, w, d, F1, h);

// ---------------------------------------------------------------- F2: one open slab
// Long lines across it, broken by the columns, the core, the two wide ramps (one comes up through it, one stands on
// it), four stacks and two half-built walls of blockwork. The site office that stood here gave its place to the upper ramp.
for (const [x, z, w, d, h] of [[-16.4, -8, 2.4, 1.2], [-8.5, -7.5, 1.2, 2.4], [9, 5.5, 1.2, 2.4], [16.3, 8, 2.4, 1.2]]) stack(x, z, w, d, F2, h);
for (const s of [1, -1]) wall('z', flip(s, -11.5), ...(s > 0 ? [5.5, 11.5] : [-11.5, -5.5]), F2, F2 + 1.5, 0.3, 'blockwork', [], { tint: BLOCK });      // blockwork, chest high

// ---------------------------------------------------------------- F3: what stands about
// Its halls are the formwork above; the two ends lie open to the sky.
for (const [x, z, w, d] of [[-18.5, 11.5, 1.2, 2.4], [18.5, -11.5, 1.2, 2.4]]) stack(x, z, w, d, F3);      // nobody drops onto this floor: the deck's edges and its stairs are closed
for (const x of [-9.3, 9.3]) wall('z', x, -1.2, 1.2, F3, F3 + 1.5, 0.12, 'formply');                                                                    // before each hall's doors: a panel, which has no top to stand on

// ---------------------------------------------------------------- the working deck
// Round the core rises the slipform itself, the mould the walls are cast in; on the open faces stand panels as a guard.
for (const s of [1, -1]) {
  const span = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
  wall('x', flip(s, -4.2), ...span(-5.4, 5.4), DECK, DECK + 2.2, 0.3, 'formply', [{ a: flip(s, -3.5) - 0.9, b: flip(s, -3.5) + 0.9, y0: DECK, y1: DECK + 2.2 }]);      // its long sides, a gap in each
  wall('z', flip(s, -5.4), ...span(-4.2, 4.2), DECK, DECK + 2.2, 0.3, 'formply', [{ a: -0.9, b: 0.9, y0: DECK, y1: DECK + 2.2 }]);                                   // its ends, a gap in the middle
  wall('x', flip(s, -14.9), ...span(-7.5, -1.5), DECK, DECK + 1.5, 0.12, 'formply'); wall('x', flip(s, -14.9), ...span(1.5, 7.5), DECK, DECK + 1.5, 0.12, 'formply');      // the guard on the open face
  // over the mould: the yokes that lift it, and the wall's steel standing out of it
  { const zl = flip(s, -4.2), gx = flip(s, -3.5), xe = flip(s, -5.4);
    for (const [a, b] of [[[-5.4, zl], [gx - 0.9, zl]], [[gx + 0.9, zl], [5.4, zl]], [[xe, -4.2], [xe, -0.9]], [[xe, 0.9], [xe, 4.2]]]) { dress('yokes', { a, b, y: DECK, h: 2.2, t: 0.3 }); dress('rebarLine', { a, b, y: DECK + 2.2 }); } }
  box(flip(s, -6.6), flip(s, -11), flip(s, -1), flip(s, -10.4), DECK, DECK + 0.35, 'steel', { tint: '#8a6a52' });      // a bundle of steel: a step up, a line of cover for whoever lies behind it
  stack(flip(s, -4.5), flip(s, 8), 2.4, 1.2, DECK);
}
// the deck's long edges are railed but for the heads of its two stairs: off them one would land on the formwork of the floor below
rail(D0, Z0, D0, -6.6, DECK); rail(D0, -5.2, D0, Z1, DECK); rail(D1, Z0, D1, 5.2, DECK); rail(D1, 6.6, D1, Z1, DECK);
for (const z of [-2, 2]) rail(-2, z, 2, z, DECK);       // the crane's hole on the deck: railed all round
rail(-2, -2, -2, 2, DECK); rail(2, -2, 2, 2, DECK);

dress('rebarMat', { x0: D0 + 0.3, z0: 9.4, x1: -0.5, z1: Z1 - 0.5, y: DECK }); dress('rebarMat', { x0: 0.5, z0: Z0 + 0.5, x1: D1 - 0.3, z1: -9.4, y: DECK });      // steel laid out for the next slab, on two quarters of the deck

// ---------------------------------------------------------------- site lamps
// Strings of bulbs under the slabs. They glow; the daylight does the lighting.
for (const y of [F1, F2]) {
  const h = y + CLEAR - 0.22;
  for (const x of [-6.2, 6.2]) dress('festoon', { pts: [[x, h, -13.5], [x, h, 13.5]] });
  for (const z of [-5.5, 5.5]) for (const e of [-1, 1]) dress('festoon', { pts: [[e * 8, h, z], [e * 21, h, z]] });
}
for (const x of [-6.2, 6.2]) dress('festoon', { pts: [[x, F3 + CLEAR - 0.5, -13.5], [x, F3 + CLEAR - 0.5, 13.5]] });

// ---------------------------------------------------------------- dangerous goods
// What goes off when shot in a match with that option (shared/goods.js): the welder's gas, drums of fuel for the
// site's engines, a can or two. Thirteen in six places, each against a net, a wall or a column and out of the ways,
// none within 6 m of a spawn point or a stand on its floor (`node scripts/hazards.mjs highrise`). Without the option
// they are cover a hand high: the floors stay open (D-149).
prop('propane_tank', -5.9, -14.8, 0, { y: F1 }); prop('propane_tank', -5.5, -14.8, 40, { y: F1 }); prop('portable_welding_cart', -4.8, -14.6, 0, { y: F1 });      // the welder's corner on the lowest floor's north edge
prop('Barrel_01', 7.42, -6.55, 0, { y: F1 }); prop('Barrel_01', 7.42, -5.95, 70, { y: F1 });                    // inside the east hall's front
prop('Barrel_01', -20.85, -14.68, 20, { y: F2 }); prop('Barrel_01', -20.25, -14.68, 110, { y: F2 });            // the middle floor's north-west corner
prop('Barrel_01', 11.03, -9.6, 0, { y: F2 }); prop('Barrel_01', 11.03, -9.0, 50, { y: F2 });                    // against the blockwork on its east side
prop('propane_tank', -13.5, -14.8, 0, { y: F3 }); prop('small_lpg_tank', -13.05, -14.78, 0, { y: F3 });         // the upper floor's north edge
prop('metal_jerrycan', 6.5, -14.2, 30, { y: DECK }); prop('metal_jerrycan_green', 6.1, -14.4, -20, { y: DECK });      // on the deck, by the steel laid out

// ---------------------------------------------------------------- ammunition
pickup('ammo', -17.5, 5, F1); pickup('ammo', -6, 13.6, F1); pickup('ammo', 12, -11, F1);
pickup('ammo', -12, 10, F2); pickup('ammo', 6, -11, F2); pickup('ammo', 14.5, 6, F2);
pickup('ammo', 17.5, -5, F3); pickup('ammo', 6, -13.6, F3); pickup('ammo', -12, 11, F3);
pickup('ammo', 0, 9, DECK);

const END_PLACES = [[-5.8, F1], [-3.4, F1], [3.4, F1], [5.8, F1], [-5.8, F2], [3.2, F2], [5.6, F2], [-5.6, F3], [-3.2, F3], [5.8, F3]];      // [z, floor] of a side's places in team deathmatch
const half = (list) => list.map((p) => ({ x: -p.x, y: F3 - p.y, z: -p.z, yaw: p.yaw + Math.PI }));      // the same places for the other side: turned half round, and F1 for F3
const WEST = [spawn(-20.7, -5.4, 90), spawn(-20.7, -3, 90), spawn(-20.7, 3, 90), spawn(-20.7, 5.4, 90), spawn(-16, -5.5, 90), spawn(-16, 5.5, 90), spawn(-12, -3.6, 90), spawn(-12, 3.6, 90), spawn(-9.5, -3, 90), spawn(-9.5, 3, 90)];

export default {
  id: 'highrise',
  name: 'Highrise',
  blurb: 'Tower under construction · clear afternoon · three open floors, close to mid range',
  pitch: 'The port authority\'s new tower, twelve floors up and no walls yet: nets round every floor, the harbour far below. Three open floors, the stairs and two wide ramps between them.',
  players: { min: 12, max: 20 },
  env: {
    hdri: 'kloofendal_48d_partly_cloudy_puresky',
    sunAzimuth: 232, sunElevation: 33,                    // low enough to come in under every slab from the south-west and reach across the floor
    sunColor: '#ffdfb6', sunIntensity: 6.6,
    exposure: 0.9, skyIntensity: 0.72, ambient: 3.0, indoorBoost: 0.4,      // more light from the sky than a yard gets, and eyes that open under a slab: two of the three floors lie under one
    roofLight: [1.2, 1.04, 0.82],                        // a floor under a slab sees the sky only from the side, pale, not the blue overhead
    fog: { color: '#b3c1ce', sunColor: '#f1e3c6', density: 0.0019, falloff: 0.012, baseY: Q },      // the haze lies on the port; up here the air is clear
    shafts: { density: 0.0085, strength: 0.6, distance: 90, anisotropy: 0.55, glow: 2.4 },
    water: { y: Q - 1.6, color: '#17323c' },
    weather: { rain: 0, wet: 0 },
    air: { wind: 4.5, sea: 0.25 },                        // what height sounds like: the wind in gusts, the sea far off
    bloom: { strength: 0.13, radius: 0.8, threshold: 1.3 },
    grade: { saturation: 1.05, contrast: 0.24, vignette: 0.3, shadows: [0.008, 0.007, 0.006], highlights: [0.026, 0.014, -0.012] },
    glare: 0.3, sunCap: 18,
  },
  bounds: { minX: -25, maxX: 25, minZ: -18, maxZ: 18, groundY: 0, maxY: 22 },
  killY: -4,                 // nobody gets there: a net stands round every floor. Kept for whatever finds a way out all the same (the sim takes no place of a player below -5 m)
  floors: [F1, F2, F3, DECK],      // the heights a tool draws a plan of (scripts/level-map.mjs)
  ...L,
  shots: [
    { from: [-64, 24, 60], to: [-48, 21, 68], look: [0, 6, 0], fov: 52, dur: 18 },
    { from: [-20, 1.7, -6], to: [-15, 1.8, -3], look: [0, 2.4, 0], fov: 58, dur: 16 },
    { from: [19, 5.7, 12], to: [12, 5.8, 9], look: [-6, 5.4, -2], fov: 56, dur: 17 },
    { from: [-18, 9.7, -11], to: [-12, 9.8, -8], look: [4, 11, 2], fov: 55, dur: 16 },
    { from: [6, 13.7, 12], to: [2, 13.8, 7], look: [-14, 9, -6], fov: 58, dur: 17 },
  ],
  // Capture the flag: BLUE's stand on the lowest floor, RED's on the upper one, each in its end's hall. RED's stands
  // 1.5 m nearer the middle: whoever holds the upper floor is down through a hole in seconds, and the other side climbs.
  // With both stands as deep, twenty seeded matches of bots give the upper base 35 captures of 58; so, 28 of 56.
  flags: { 1: [-16.5, 0, F1], 2: [15, 0, F3] },
  swapSides: true,                                     // the upper base has the high ground: the sides change bases with every new match
  // Sabotage: where the charge may be set. Both on the upper floor, by RED's base: the attackers start two floors
  // below, and only up here are the defenders 4 to 10 s ahead of them (on the middle floor 1 to 4 s, on the lowest
  // none). A by the head of the north-east stair, B in the south-east corner (node scripts/sites.mjs highrise).
  sites: [{ id: 'A', x: 9, z: -12, y: F3 }, { id: 'B', x: 18, z: 12, y: F3 }],
  spawns: {
    dm: [
      spawn(-20, -12, 120, F1), spawn(-16, 11.5, 60, F1), spawn(6, 9.5, 180, F1), spawn(3, -11.5, 180, F1), spawn(20, 12, -60, F1), spawn(16, -11, -120, F1), spawn(-9.5, -4, 90, F1), spawn(9.5, 4, -90, F1),
      spawn(-17.5, -4, 90, F2), spawn(-15, 10, 60, F2), spawn(-6, -12, 150, F2), spawn(-3.5, 10, 90, F2), spawn(5.5, 5.5, -30, F2), spawn(20.5, 11.5, -90, F2), spawn(17.5, -11.5, -120, F2), spawn(-6, 5.5, 90, F2),
      spawn(-16, 12, 60, F3), spawn(-20, -12.5, 120, F3), spawn(-9.5, 3.5, 90, F3), spawn(9.5, -3.5, -90, F3), spawn(20, 12.5, -60, F3), spawn(17, -9.5, -120, F3), spawn(-4, 11, 0, F3), spawn(-3.5, -10, -90, F3),
      spawn(-5.5, -8, 180, DECK), spawn(5.5, 8, 0, DECK),
    ],
    // team deathmatch: each side has places on every floor, behind the hoarding at its own end
    team1: END_PLACES.map(([z, y]) => spawn(-20.7, z, 90, y)), team2: END_PLACES.map(([z, y]) => spawn(20.7, z, -90, y)),
    // a mode with bases (capture the flag): BLUE starts on the lowest floor, RED on the upper one
    base1: WEST, base2: half(WEST),
  },
};
