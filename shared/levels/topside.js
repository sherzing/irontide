// TOPSIDE — the drilling platform Kestrel Deep, in the yard's basin for a refit. Three floors over the water: the
// cellar floor, low and close under the main floor; the main floor with the derrick, the pipe racks and the cabins; and
// the helideck on the cabins' roof, small, the high ground (docs/sdlc/topside-level/spec.md).
// What can be touched is a solid here; what is seen of it is asked for by name with dress() and drawn by the client
// (client/src/dressing-rig.js). The plan was played as plain blocks first (D-176, D-179): the looks fill those blocks
// and move none of them.
//
// The plan is 50 m (x, west to east) by 36 m (z, north to south). The two large floors are 30 m deep each and lie
// shifted against each other: the main floor (y 3.6) from z -18 to 12, the cellar floor (y 0) from z -12 to 18.
//
//   north   the main floor stands out over the water; on it the cabins, and the helideck (y 7) on their roof
//   middle  both floors, one over the other: the derrick's well, the stair towers, the hatch
//   south   the cellar floor lies open to the sky; over its inner 2 m hangs the gallery, a walkway of grating
//
// BLUE's base is the cellar floor's west end, RED's the main floor's east end; the sides change bases with every match.
//
// Ways between the two large floors, five: a stair tower near each end, an open stair outside each short face with no
// rail on its seaward side, and the wide ramp on the open south strip. Ways down only: the well under the derrick
// (open to the south), the hatch, and two gaps in the gallery's rail. Two stairs lead up to the helideck; its
// west, east and south edges are open: a step off them is a way down to the main floor.
// Off the platform is into the water: down, and nobody's point. The rim is railed but for the outer stairs, their
// landings and the boat landing in the cellar floor's south edge.
import { createKit } from './kit.js';
import { storeyKit, LEDGE } from './storeys.js';

const kit = createKit();
const { L, box, wall, stairs, pickup, spawn, prop, dress, decal } = kit;
const YELLOW = '#c9a227';                                  // what a hand holds and a foot may trip on: rails, treads, bearers
const { slab, rail, screen, grating } = storeyKit(kit, { rail: { color: YELLOW, board: YELLOW, mesh: false }, screen: { color: '#8f989d', board: YELLOW } });

const X0 = -25, X1 = 25;                                   // both floors, west to east
const C = 0, M = 3.6, H = 7, T = 0.3, CLEAR = M - T;       // the cellar floor, the main floor, the helideck; a slab's thickness; floor to ceiling in the cellar
const MZ0 = -18, MZ1 = 12, CZ0 = -12, CZ1 = 18;            // the main floor and the cellar floor, north to south
const GZ = 14;                                             // the gallery's outer edge
const SEA = -9;                                            // the water
const STEP = 0.36, N = 13, RUN = N * STEP;                 // a flight between the large floors: 13 steps, 4.68 m. Not 12: a first step of exactly 0.3 m is neither ground nor a floor above it to the bots' grid (shared/nav.js), and the flight stays unjoined
const HN = 12, HRUN = HN * STEP;                           // a flight up to the helideck: 12 steps, 4.32 m
const DECK = '#8f979c', CELLAR = '#7d858a', CABIN = '#d9d6cc', PANEL = '#b9bdb4', STEEL = '#3d4347';
const MAIN = '#8b9498', TOWER = '#8a9499', HOUSE = '#9aa6a2', TANK = '#7f8f8a', ROOM = '#c2bda9', UNIT = '#3f6a8a', HELI = '#56705f', TRIM = '#4d5458';      // the drill floor's houses, a mud pit, a pump room, the logger's unit, the helideck's paint, the steel round them
/** A house of steel over a block: the block is drawn as sheet in its colour, and what a house shows on its faces lies on it (rigHouse). */
const house = (x0, z0, x1, z1, y0, y1, mat, tint, o = {}) => { box(x0, z0, x1, z1, y0, y1, mat, { tint, surf: 'metal' }); dress('rigHouse', { x0, z0, x1, z1, y0, y1, ...o }); };
/** A wall of panels along z at x: the thin solid, and its posts. */
const panels = (x, z0, z1, y0, y1, t = 0.12, o = {}) => { wall('z', x, z0, z1, y0, y1, t, 'cladding', [], { tint: PANEL }); dress('rigPanel', { a: [x, z0], b: [x, z1], y0, y1, t, ...o }); };

// ---------------------------------------------------------------- the holes, [x0, z0, x1, z1]
const POOL = [-2, -2, 2, 2];                                // in the cellar floor: the moon pool, under grating
const WELL = [-3, -3, 3, 3];                                // in the main floor: the derrick's well over it
const HATCH = [13, 4.5, 15, 6.5];                           // a way down only
// Where a flight's foot lies along its run is chosen by the bots' grid, whose cells are half a metre: the first cell
// on the flight has its middle 0.15 m past the foot's edge, so that the next lies on the second step and no cell is
// further than a step and a half from the one before (scripts/storeys.mjs counts a way by that).
const FOOT = 5.9, OUT = 0.1;                                // a tower's foot (z, turned half round for the other); an outer stair's
const TOWER_A = [-17, FOOT - RUN, -15.4, FOOT], TOWER_B = [15.4, -FOOT, 17, -FOOT + RUN];      // over each stair tower's flight

// ---------------------------------------------------------------- the floors
slab(C, X0, CZ0, X1, CZ1, [POOL], 'plate', { tint: CELLAR });
// Four bays of the main floor are grating, over the cellar floor's lanes: who walks there is seen from below and sees
// who is below, and a shot goes through. With the well they are what makes one fight of the two floors: without them
// 6 of 219 kills by bots were between the two (scripts/sim-test.mjs asks for 1 in 10, the helideck's included).
const BAYS = [[9.6, -4, 15, 4], [-15, -4, -9.6, 4], [-2.5, -8.4, 2.5, -3.9], [-2.5, 3.9, 2.5, 7]];      // east and west of the derrick, north and south of the well
slab(M, X0, MZ0, X1, MZ1, [WELL, HATCH, TOWER_A, TOWER_B, ...BAYS], 'painted', { tint: MAIN, surf: 'metal' });      // a non-slip coat over the steel, dull in the low sun: the cellar floor is chequer plate, the helideck green, and each is known by its ground
for (const b of BAYS) grating(M, ...b);
grating(C, ...POOL);                                        // the moon pool: one walks over it and sees the water
box(-0.5, -0.5, 0.5, 0.5, SEA - 3, M + 24, 'paint', { tint: STEEL, visible: false, surf: 'metal' });      // the drill string, from the sea bed up into the derrick: nothing to land on in the well
dress('riser', { x: 0, z: 0, sea: SEA, low: C - T, floor: M + 2.8, stack: M + 5, y1: M + 24 });      // the riser up through both floors, the stack at the rig floor, the top drive's track above

// The derrick stands over the well on the drawworks, west of it, and the driller's cabin, east of it: two blocks
// taller than the helideck, which with the well between them close the line from one end of the floor to the other.
// Each reaches 0.1 m over the well's edge: a slab's edge flush with a wall's face is a ledge to stand on. The well is
// railed to the north and open to the south, for whoever wants to drop; below that side the cellar floor is kept
// clear, since what stood there would hold whoever landed on it.
house(-7.5, -3, -2.9, 3, M, M + 5, 'cladding', HOUSE, { rail: true, doors: [['w', -1.4]], vents: [['n', -5.2, M + 3.6, 1.6, 0.8], ['s', -5.2, M + 3.6, 1.6, 0.8], ['w', 1.3, M + 1.5, 1.2, 0.9]], signs: [['w', 1.3, M + 2.6, 'DRAWWORKS', 0.26], ['s', -5.2, M + 2.2, 'KD-1', 0.5]] });
house(2.9, -3, 7.5, 3, M, M + 5, 'cladding', HOUSE, { rail: true, doors: [['e', 1.4]], glass: [['e', -1.2, M + 1.65, 1.5, 0.8], ['n', 5.2, M + 3.6, 2.2, 0.8], ['s', 5.2, M + 3.6, 2.2, 0.8]], signs: [['e', -1.2, M + 2.6, 'DRILLER', 0.26], ['n', 5.2, M + 2.2, 'KD-1', 0.5]] });
dress('derrick', { x: 0, z: 0, y: M + 5, h: 22 });
rail(-2.9, -3, 2.9, -3, M);
// the hatch: railed on three sides, open to the west
rail(13, 4.5, 15, 4.5, M); rail(13, 6.5, 15, 6.5, M); rail(15, 4.5, 15, 6.5, M);

// ---------------------------------------------------------------- the stair towers
// A straight flight 1.6 m wide through a hole in the main floor, between two walls of plate that stand from the cellar
// floor to a parapet above the main floor: the flight keeps its whole width (a rail on the hole's edge needs a quarter
// of a metre of it, see floors.js), and whoever climbs is covered from the sides and open from both ends. Over its
// foot the hole is railed. A stands near the west end and rises northwards, B near the east end and rises southwards:
// B is A turned half round.
const W = 0.3;
stairs(-16.2, FOOT - STEP / 2, 'z-', 1.6, M - C, N, 'plate', STEP, C); dress('treads', { x: -16.2, z: FOOT - STEP / 2, dir: 'z-', w: 1.6, n: N, run: STEP, rise: (M - C) / N, y0: C });
box(-17 - W, FOOT - RUN, -17, FOOT, C, M + 1.1, 'paint', { tint: TOWER, surf: 'metal' }); box(-15.4, FOOT - RUN, -15.4 + W, FOOT, C, M + 1.1, 'paint', { tint: TOWER, surf: 'metal' }); rail(-17, FOOT, -15.4, FOOT, M);
stairs(16.2, -FOOT + STEP / 2, 'z+', 1.6, M - C, N, 'plate', STEP, C); dress('treads', { x: 16.2, z: -FOOT + STEP / 2, dir: 'z+', w: 1.6, n: N, run: STEP, rise: (M - C) / N, y0: C });
box(15.4 - W, -FOOT, 15.4, -FOOT + RUN, C, M + 1.1, 'paint', { tint: TOWER, surf: 'metal' }); box(17, -FOOT, 17 + W, -FOOT + RUN, C, M + 1.1, 'paint', { tint: TOWER, surf: 'metal' }); rail(15.4, -FOOT, 17, -FOOT, M);
for (const [x0, x1, z0, z1] of [[-17 - W, -17, FOOT - RUN, FOOT], [-15.4, -15.4 + W, FOOT - RUN, FOOT], [15.4 - W, 15.4, -FOOT, -FOOT + RUN], [17, 17 + W, -FOOT, -FOOT + RUN]]) dress('trim', { boxes: [['paint', (x0 + x1) / 2, M + 1.1 - 0.05, (z0 + z1) / 2, W + 0.04, 0.1, z1 - z0 + 0.04, YELLOW], ['hazard', (x0 + x1) / 2, C + 0.12, (z0 + z1) / 2, W + 0.012, 0.24, z1 - z0 + 0.012, '#ffffff']] });      // a painted top to each wall, a striped foot

// ---------------------------------------------------------------- the open stairs outside the short faces
// Each hangs outside both floors, with a landing at its foot and one at its head and no rail on its seaward side: quick,
// in everyone's sight, and a step too far is the water. Between the flight and the floors stands a screen of mesh from
// the cellar floor to above the main floor's rail: a rail would let whoever is half way up step over it. It stands a
// quarter of a metre inside the floors' edge, so that what stops a soldier ends at the edge and the flight keeps its width.
const OW = { foot: -OUT, head: -OUT - RUN, land: 1.6 };      // the west one, along z: its foot's edge, its head's, a landing's length
stairs(-25.75, OW.foot - STEP / 2, 'z-', 1.5, M - C, N, 'plate', STEP, C);              // west: from its foot northwards
dress('treads', { x: -25.75, z: OW.foot - STEP / 2, dir: 'z-', w: 1.5, n: N, run: STEP, rise: (M - C) / N, y0: C, sides: TOWER });
box(-26.5, OW.foot, -25, OW.foot + OW.land, C - 0.1, C, 'plate', { tint: CELLAR }); box(-26.5, OW.head - OW.land, -25, OW.head, M - 0.1, M, 'plate', { tint: DECK });
screen(-25 + LEDGE, OW.head, -25 + LEDGE, OW.foot, C, M + 1.1, -1);
stairs(25.75, -OW.foot + STEP / 2, 'z+', 1.5, M - C, N, 'plate', STEP, C);              // east: the same turned half round, from its foot southwards
dress('treads', { x: 25.75, z: -OW.foot + STEP / 2, dir: 'z+', w: 1.5, n: N, run: STEP, rise: (M - C) / N, y0: C, sides: TOWER });
box(25, -OW.foot - OW.land, 26.5, -OW.foot, C - 0.1, C, 'plate', { tint: CELLAR }); box(25, -OW.head, 26.5, -OW.head + OW.land, M - 0.1, M, 'plate', { tint: DECK });
screen(25 - LEDGE, -OW.foot, 25 - LEDGE, -OW.head, C, M + 1.1, 1);

// ---------------------------------------------------------------- the wide ramp, on the open south strip
// 18 steps of 0.2 m, 9 m long and 4 m wide, rising eastwards to a platform level with the main floor, which the gallery
// joins. A way to fight on. A screen of mesh stands along both its sides: on the north one the gallery runs past.
const RAMP = { x0: -4.5, x1: 4.5, n: 18, run: 0.5, z: 16, w: 4, end: 8.5 };
stairs(RAMP.x0 + RAMP.run / 2, RAMP.z, 'x+', RAMP.w, M - C, RAMP.n, 'plate', RAMP.run, C); dress('treads', { x: RAMP.x0 + RAMP.run / 2, z: RAMP.z, dir: 'x+', w: RAMP.w, n: RAMP.n, run: RAMP.run, rise: (M - C) / RAMP.n, y0: C, sides: TOWER });
box(RAMP.x1, GZ, RAMP.end, CZ1, M - T, M, 'plate', { tint: DECK });
screen(RAMP.x0, GZ, RAMP.x1, GZ, C, M + 1.1, 1); screen(RAMP.x0, CZ1, RAMP.end, CZ1, C, M + 1.1, -1);
rail(RAMP.end, GZ, RAMP.end, CZ1, M);

// ---------------------------------------------------------------- the gallery
// A walkway of grating level with the main floor, 2 m wide, outside its south edge over the cellar floor's open strip:
// whoever walks it is seen and shot at from below, and sees down between his feet. Its rail has two gaps to drop through.
const GAL = { x0: -22, x1: 22, gaps: [[-16, -13], [13, 16]] };
grating(M, GAL.x0, MZ1, GAL.x1, GZ);
for (const [a, b] of [[GAL.x0, GAL.gaps[0][0]], [GAL.gaps[0][1], RAMP.x0], [RAMP.end, GAL.gaps[1][0]], [GAL.gaps[1][1], GAL.x1]]) rail(a, GZ, b, GZ, M);
rail(GAL.x0, MZ1, GAL.x0, GZ, M); rail(GAL.x1, MZ1, GAL.x1, GZ, M);

// ---------------------------------------------------------------- the rim
// main floor: north, the two ends of its south edge beyond the gallery, and the short faces round the outer stairs
rail(X0, MZ0, -9.4 - HRUN, MZ0, M); rail(9.4 + HRUN, MZ0, X1, MZ0, M); rail(-9.4, MZ0, -8, MZ0, M); rail(8, MZ0, 9.4, MZ0, M);
rail(X0, MZ1, GAL.x0, MZ1, M); rail(GAL.x1, MZ1, X1, MZ1, M);
rail(X0, MZ0, X0, OW.head - OW.land, M); rail(X0, OW.foot, X0, MZ1, M);
rail(X1, MZ0, X1, -OW.foot, M); rail(X1, -OW.head + OW.land, X1, MZ1, M);
// cellar floor: north (under the main floor), the short faces round the outer stairs, and south but for the boat landing
const BOAT = [13, 19];
rail(X0, CZ0, X1, CZ0, C);
rail(X0, CZ0, X0, OW.head, C); rail(X0, OW.foot + OW.land, X0, CZ1, C);
rail(X1, CZ0, X1, -OW.foot - OW.land, C); rail(X1, -OW.head, X1, CZ1, C);
rail(X0, CZ1, RAMP.x0, CZ1, C); rail(RAMP.end, CZ1, BOAT[0], CZ1, C); rail(BOAT[1], CZ1, X1, CZ1, C);

// ---------------------------------------------------------------- the cabins, and the helideck on their roof
// The north half is closed. South of it a corridor runs through from the west face to the east one, and south of that
// a mess room opens to the floor by two doors.
const door = (a, w = 1.6) => ({ a: a - w / 2, b: a + w / 2, y0: M, y1: M + 2.3 });
house(-8, MZ0, 8, -14.5, M, H - T, 'cladding', CABIN, { cap: false, plates: [-6, -3.6, -1.2, 1.2, 3.6, 6].map((x) => ['n', x, M + 1.7, 0.9, 0.7]), signs: [['n', 0, M + 2.75, 'KESTREL DEEP', 0.42, '#22303a']] });
wall('x', -9.1, -8, 8, M, H - T, 0.2, 'cladding', [door(-4), door(4)], { tint: CABIN });                  // the south wall
wall('x', -12.5, -7.8, 7.8, M, H - T, 0.2, 'cladding', [door(0, 2)], { tint: CABIN });                     // between the corridor and the mess room
for (const x of [-7.9, 7.9]) wall('z', x, -14.5, -9.2, M, H - T, 0.2, 'cladding', [door(-13.5, 1.6)], { tint: CABIN });      // the short walls: the corridor's two ends
for (const x of [-4, 4]) dress('doorFrame', { axis: 'x', at: -9.1, mid: x, w: 1.6, y0: M, h: 2.3, t: 0.2 });
dress('doorFrame', { axis: 'x', at: -12.5, mid: 0, w: 2, y0: M, h: 2.3, t: 0.2 });
for (const x of [-7.9, 7.9]) dress('doorFrame', { axis: 'z', at: x, mid: -13.5, w: 1.6, y0: M, h: 2.3, t: 0.2 });
dress('rigHouse', { x0: -8, z0: -9.2, x1: 8, z1: -9.0, y0: M, y1: H - T, ribs: 0, skirt: false, cap: false, plates: [[-6.5, 's'], [-1.4, 's'], [1.4, 's'], [6.5, 's']].map(([x, f]) => [f, x, M + 1.7, 0.9, 0.7]), signs: [['s', 0, M + 2.75, 'KESTREL DEEP', 0.34, '#22303a'], ['s', -1.4, M + 2.3, 'MESS', 0.16], ['s', 6.5, M + 2.3, 'MUSTER  B', 0.16]] });
slab(H, -9.4, MZ0, 9.4, -8, [], 'paint', { tint: HELI, surf: 'metal' });
dress('helideck', { x: 0, z: -13, y: H, r: 2.8, box: [-9.4, MZ0, 9.4, -8], name: 'KESTREL DEEP', nets: [[-9.4, MZ0 - 0.1, 9.4, MZ0 - 0.1, [0, -1]]], sock: [8.9, MZ0 - 0.5] });
rail(-9.4, MZ0, 9.4, MZ0, H);                                // its north edge is the platform's: railed
for (const x of [-3.5, 3.5]) panels(x, -15.5, -11.5, H, H + 1.5, 0.12, { stripe: false });      // two wind screens: a panel has no top to stand on
// the two stairs up, along the main floor's north edge, one from the west and one from the east. A screen of mesh
// stands along both sides of each from the floor to above the helideck's rail, outside the flight's width.
const HS = { z0: MZ0 + LEDGE + 0.05, w: 1.47 };      // the flight's north side: what stops a soldier at the floor's edge ends there
stairs(-9.4 - HRUN + STEP / 2, HS.z0 + HS.w / 2, 'x+', HS.w, H - M, HN, 'plate', STEP, M); dress('treads', { x: -9.4 - HRUN + STEP / 2, z: HS.z0 + HS.w / 2, dir: 'x+', w: HS.w, n: HN, run: STEP, rise: (H - M) / HN, y0: M, sides: TOWER });
screen(-9.4 - HRUN, MZ0, -9.4, MZ0, M, H + 1.3, 1); screen(-9.4 - HRUN, HS.z0 + HS.w + LEDGE + 0.04, -9.4, HS.z0 + HS.w + LEDGE + 0.04, M, H + 1.3, -1);
stairs(9.4 + HRUN - STEP / 2, HS.z0 + HS.w / 2, 'x-', HS.w, H - M, HN, 'plate', STEP, M); dress('treads', { x: 9.4 + HRUN - STEP / 2, z: HS.z0 + HS.w / 2, dir: 'x-', w: HS.w, n: HN, run: STEP, rise: (H - M) / HN, y0: M, sides: TOWER });
screen(9.4, MZ0, 9.4 + HRUN, MZ0, M, H + 1.3, 1); screen(9.4, HS.z0 + HS.w + LEDGE + 0.04, 9.4 + HRUN, HS.z0 + HS.w + LEDGE + 0.04, M, H + 1.3, -1);

// ---------------------------------------------------------------- the main floor: what stands on it
// Nothing here has a top that a jump or a drop reaches: what is tall is taller than the helideck, the rest is chest
// high (too high to jump on, low enough to see a head over) or a panel.
house(-15.2, -14.6, -12.8, -12.2, M, M + 5, 'paint', YELLOW, { ribs: 0, cap: false, doors: [['s', -14, 0.7, 1.8]], signs: [['e', -13.4, M + 2.4, 'SWL 12 t', 0.22], ['s', -14, M + 2.6, 'CRANE 1', 0.2]] });      // the crane's foot
dress('rigCrane', { x: -14, z: -13.4, y: M + 5, yaw: -71, len: 26, up: 30, hook: 10 });      // its boom lies out over the west pipe rack, a bundle on the hook
house(12.8, -14.6, 15.2, -12.2, M, M + 5, 'container', UNIT, { ribs: 0, trim: '#2d4a60', doors: [['w', -13.4, 0.8, 2]], vents: [['s', 14, M + 3.9, 1.2, 0.6]], plates: [['s', 14, M + 1.6, 0.9, 0.6]], signs: [['w', -13.4, M + 2.7, 'MUD LOG', 0.2, '#e3ded0'], ['s', 14, M + 2.7, 'UNIT 7', 0.26, '#e3ded0']] });      // the mud logger's unit
for (const [x0, x1, seed] of [[-13, -5, 7], [4, 11, 8]]) { box(x0, 7.2, x1, 8.8, M, M + 1.4, 'steel', { visible: false }); dress('pipeRack', { x0, z0: 7.2, x1, z1: 8.8, y: M, h: 1.4, seed }); }      // the pipe racks: long lines along them
// A line of panels stands 6 m in from each short face, with a wide gap in the middle and one at its north end:
// whoever starts behind it is not seen from the other end of the floor.
for (const x of [-19, 19]) { panels(x, -15.5, -3, M, M + 2.4); panels(x, 3, MZ1, M, M + 2.4); }

// ---------------------------------------------------------------- the cellar floor: what stands on it
// Under the main floor: tanks and pump rooms from the floor to the ceiling, and lanes between them. Low and close.
const top = C + CLEAR, plant = { cap: false };
house(-13, -10, -6, -4.5, C, top, 'paint', TANK, { ...plant, ribs: 0.9, plates: [['s', -11, C + 0.75, 0.6, 0.6]], signs: [['s', -9.5, C + 2.1, 'MUD PIT 1', 0.3, '#e3ded0'], ['w', -7.2, C + 2.1, '1', 0.7, '#e3ded0']] });
house(6, -10, 13, -4.5, C, top, 'cladding', ROOM, { ...plant, doors: [['e', -7.2]], vents: [['s', 11.6, C + 2.4, 1.4, 0.6], ['n', 9.5, C + 2.4, 1.4, 0.6]], signs: [['e', -7.2, C + 2.55, 'PUMP ROOM 1', 0.17], ['w', -7.2, C + 2.1, 'P1', 0.5]] });
house(-12, 4.5, -6, 10, C, top, 'paint', TANK, { ...plant, ribs: 0.9, plates: [['n', -10, C + 0.75, 0.6, 0.6]], signs: [['n', -9, C + 2.1, 'MUD PIT 2', 0.3, '#e3ded0'], ['w', 7.2, C + 2.1, '2', 0.7, '#e3ded0']] });
house(6, 4.5, 11, 10, C, top, 'cladding', ROOM, { ...plant, doors: [['n', 7.4]], vents: [['e', 7.2, C + 2.4, 1.4, 0.6], ['s', 8.5, C + 2.4, 1.4, 0.6]], signs: [['n', 7.4, C + 2.55, 'PUMP ROOM 2', 0.17], ['e', 7.2, C + 1.5, 'P2', 0.5]] });
house(-9.5, -2.2, -7.5, 2.2, C, top, 'cladding', HOUSE, { ...plant, ribs: 0, doors: [['w', 0, 0.8, 2]], vents: [['e', 0, C + 2.5, 1.6, 0.5]], signs: [['w', 0, C + 2.5, 'SWITCHBOARD A', 0.15]] });
house(7.5, -2.2, 9.5, 2.2, C, top, 'cladding', HOUSE, { ...plant, ribs: 0, doors: [['e', 0, 0.8, 2]], vents: [['w', 0, C + 2.5, 1.6, 0.5]], signs: [['e', 0, C + 2.5, 'SWITCHBOARD B', 0.15]] });
for (const x of [-19, 19]) { panels(x, -9, -2.5, C, top, 0.2); panels(x, 2.5, 9, C, top, 0.2); }      // a wall before each end, as on the main floor
for (const [x0, z0, x1, z1] of [[-3.5, -9, -2.5, -6], [2.5, -9, 3.5, -6], [-2, 9.5, 2, 10.5]]) { box(x0, z0, x1, z1, C, C + 1.4, 'steel', { visible: false }); dress('manifold', { x0, z0, x1, z1, y: C, h: 1.4 }); }      // manifolds, chest high
// on the open strip only panels: what had a top here would hold whoever dropped onto it from the gallery
for (const x of [-9.5, 11.5]) panels(x, 15.5, 17.5, C, C + 1.5);

// ---------------------------------------------------------------- what carries her, and what hangs from her sides
// Looks only, all of it under the floors or out over the water: four columns on two pontoons, awash while she lies in
// the basin; the girders that carry the part of the main floor that stands out to the north; a flare boom from the
// north-west column; the boat landing's ladder and the yard's work boat below it. Nothing of it comes within a
// stride of a rail at the height of a floor: what looks like a place to step to is a solid, or it is not there.
dress('rigHull', { cols: [[-18, -8.5], [18, -8.5], [-18, 10], [18, 10]], y: C - T, sea: SEA, deck: [X0, CZ0, X1, CZ1], pool: POOL, name: 'KESTREL DEEP' });
dress('rigBeams', { y: M - T, d: 0.5, w: 0.3, list: [[X0, MZ0 + 0.15, X1, MZ0 + 0.15], [X0 + 0.15, MZ0, X0 + 0.15, CZ0 - 0.3], [X1 - 0.15, MZ0, X1 - 0.15, CZ0 - 0.3], [-11, MZ0, -11, CZ0 - 0.3], [11, MZ0, 11, CZ0 - 0.3], [0, MZ0, 0, CZ0 - 0.3]] });      // under the overhang
dress('flareBoom', { x: -20.2, y: C - 6.5, z: -9.6, yaw: 152, len: 27, up: 34 });
dress('rigLadder', { x: 16, z: CZ1 + 0.25, y0: SEA + 1.3, y1: C, out: [0, 1] });
dress('rigBoat', { x: 15, z: CZ1 + 5.5, y: SEA, yaw: 8 });

// ---------------------------------------------------------------- under the main floor: beams, pipes, lamps
// Over the heads in the cellar, and not under the bays of grating, the well or a stair's hole: beams along z, the
// mains along the north and south sides with their branches, a lamp over every lane.
const UNDER = M - T;
dress('rigBeams', { y: UNDER, list: [-22, -20, -6, 6, 20, 22].map((x) => [x, CZ0, x, MZ1]).concat([[-12.5, CZ0, -12.5, -4.2], [12.5, CZ0, 12.5, -4.2], [-12.5, 4.2, -12.5, MZ1], [12.5, 4.2, 12.5, MZ1]]) });
dress('rigPipes', { top: UNDER, runs: [
  [X0 + 0.6, UNDER - 0.42, -11.4, X1 - 0.6, UNDER - 0.42, -11.4, 0.13, '#5f7f63'], [X0 + 0.6, UNDER - 0.38, -11.05, X1 - 0.6, UNDER - 0.38, -11.05, 0.08, '#8a4a3a'],      // the north main: mud and fire water
  [X0 + 0.6, UNDER - 0.42, 11.3, -17.2, UNDER - 0.42, 11.3, 0.13, '#5f7f63'], [-15.2, UNDER - 0.42, 11.3, X1 - 0.6, UNDER - 0.42, 11.3, 0.13, '#5f7f63'],
  [X0 + 0.6, UNDER - 0.38, 10.95, X1 - 0.6, UNDER - 0.38, 10.95, 0.07, '#3f6a8a'],
  [-5, UNDER - 0.36, -11.4, -5, UNDER - 0.36, -3.3, 0.09, '#5f7f63'], [5, UNDER - 0.36, -11.4, 5, UNDER - 0.36, -3.3, 0.09, '#5f7f63'],
  [-5, UNDER - 0.36, 3.3, -5, UNDER - 0.36, 11.3, 0.09, '#5f7f63'], [5, UNDER - 0.36, 3.3, 5, UNDER - 0.36, 11.3, 0.09, '#5f7f63'],
  [-21, UNDER - 0.34, -11.4, -21, UNDER - 0.34, 11.3, 0.06, '#8a4a3a'], [21, UNDER - 0.34, -11.4, 21, UNDER - 0.34, 11.3, 0.06, '#8a4a3a'],
] });
dress('rigLamps', { at: [[-21.5, UNDER, -5.5], [-21.5, UNDER, 5.5], [21.5, UNDER, -5.5], [21.5, UNDER, 5.5], [-17, UNDER, -10.6], [17, UNDER, 10.6], [-5.2, UNDER, -2.6, 0.8], [5.2, UNDER, 2.6, 0.8], [0, UNDER, -10.6], [0, UNDER, 8.6], [-14.2, UNDER, 8.3], [14.2, UNDER, -8.3]] });

// ---------------------------------------------------------------- what hangs on the rails and the walls
// A lifebuoy on the rim every dozen metres, inside the rail; a fire point on a house's wall by each way up or down.
dress('rigBuoys', { at: [[-12, MZ0, M, 's'], [14, MZ0, M, 's'], [X0, -10, M, 'e'], [X0, 8, M, 'e'], [X1, 10, M, 'w'], [X1, -8, M, 'w'], [-19, GZ, M, 'n'], [19, GZ, M, 'n'],
  [-14, CZ1, C, 'n'], [4, CZ1 - 0.0, C, 'n'], [22, CZ1, C, 'n'], [X0, 12, C, 'e'], [X1, -8, C, 'w'], [-10, CZ0, C, 's'], [10, CZ0, C, 's'], [0, MZ0, H, 's']] });
dress('firePoints', { at: [[-12.2, -4.5, C, 's'], [13, -8.6, C, 'e'], [-6, 8.2, C, 'e'], [8.9, 10, C, 's'], [-7.5, -0.1, M, 'w'], [7.5, 0.1, M, 'e'], [-2.6, -9.0, M, 's'], [1.4, -12.4, M, 's']] });

// ---------------------------------------------------------------- paint on the floors
// A hatched band at every edge one can step off inside the platform, and a walkway's two lines down each large floor.
const hatch = (x, z, w, d, y) => decal('hatch', x, z, w, d, 0, { y, color: '#d2a81c' });
const edge = ([x0, z0, x1, z1], y, sides = 'nesw', b = 0.4) => { if (sides.includes('n')) hatch((x0 + x1) / 2, z0 - b / 2, x1 - x0 + 2 * b, b, y); if (sides.includes('s')) hatch((x0 + x1) / 2, z1 + b / 2, x1 - x0 + 2 * b, b, y); if (sides.includes('w')) hatch(x0 - b / 2, (z0 + z1) / 2, b, z1 - z0, y); if (sides.includes('e')) hatch(x1 + b / 2, (z0 + z1) / 2, b, z1 - z0, y); };
edge(WELL, M, 'ns'); edge(HATCH, M); edge(POOL, C);
for (const s of [-0.9, 0.9]) decal('line', 0, 10.6 + s, 37.4, 0.1, 0, { y: M, color: '#d9cf9a' });
for (const z of [-11, 11]) for (const s of [-0.8, 0.8]) decal('line', 0, z + s, 37.4, 0.1, 0, { y: C, color: '#d9cf9a' });
decal('stain', -4.6, 5, 3.5, 3, 20, { y: C }); decal('stain', 9.5, -3.4, 2.6, 2.2, 0, { y: C }); decal('stain', -9, 9.6, 4, 2.4, 0, { y: M }); decal('stain', 6.5, 9.4, 3.4, 2, 10, { y: M }); decal('stain', -5.6, -3.9, 2.4, 2, 0, { y: M });

// ---------------------------------------------------------------- the basin
// Looks only. She lies in the yard's fitting-out basin: the quay with its sheds and cranes to the north, a ship in for
// repair along it, the breakwaters and the open water to the south and east. Each piece is built as on a quay 1.55 m
// over its water and lowered to this water by `lift`.
const far = (type, o) => dress(type, { ...o, lift: SEA + 1.55 });
const QUAY = -78;
box(-420, -420, 420, QUAY, SEA - 3, SEA + 1.55, 'asphalt', { collide: false, cover: false, tint: '#8d9092' });                    // the yard, north of the basin
box(-420, QUAY, -96, 150, SEA - 3, SEA + 1.55, 'asphalt', { collide: false, cover: false, tint: '#8d9092' });                      // and its west arm
far('ship', { x: 34, z: QUAY + 11, yaw: 0, len: 124, beam: 19, deck: 9.2, name: 'HOLLIN SOUND', port: 'ABERDEEN', seed: 23, cargo: 0, cranes: 2, lod: 2, light: false, hull: '#2c3a44', accent: '#b4772a' });
far('stsCrane', { x: -40, z: QUAY, yaw: 0, color: '#2f5d7a', boomUp: true, light: false }); far('stsCrane', { x: 96, z: QUAY, yaw: 0, color: '#a8442c', light: false });
far('gantry', { x: -150, z: -20, yaw: 90, light: false });
for (const [x, z] of [[-60, QUAY - 16], [60, QUAY - 16], [-110, -40], [-110, 60], [150, QUAY - 20]]) far('lightMast', { x, z, h: 26, light: false });
far('stacks', { x: -150, z: QUAY - 40, rows: 5, cols: 8, minH: 1, maxH: 3, seed: 61, shadow: false }); far('stacks', { x: 120, z: QUAY - 44, rows: 4, cols: 9, minH: 1, maxH: 3, seed: 62, shadow: false });
far('skyline', { from: -42, to: 42, r0: 150, r1: 300, n: 22, seed: 21, hMin: 9, hMax: 30, tanks: 0.25 });
far('skyline', { from: 245, to: 292, r0: 170, r1: 380, n: 12, seed: 22, hMin: 8, hMax: 24, tanks: 0.5 });
far('skyline', { from: -62, to: 62, r0: 330, r1: 700, n: 30, seed: 24, hMin: 12, hMax: 52, tanks: 0.1 });
far('breakwater', { a: [-96, 150], b: [40, 200], seed: 3 }); far('breakwater', { a: [330, -40], b: [150, 190], seed: 7 });
far('ship', { x: 420, z: 520, yaw: 205, len: 130, beam: 20, deck: 9, name: 'ASTER QUAY', port: 'LIMASSOL', seed: 31, cargo: 0.8, cranes: 0, lod: 2, light: false });

// ---------------------------------------------------------------- dangerous goods
// What goes off when shot in a match with that option (shared/goods.js): the welder's gas, drums of fuel, a can or two.
// Eleven in five places, none within 6 m of a spawn point or a stand on its floor (node scripts/hazards.mjs topside).
prop('Barrel_01', -5.55, 6, 0, { y: C }); prop('Barrel_01', -5.55, 6.65, 70, { y: C });                         // cellar: against the tank south-west of the pool
prop('propane_tank', 9, -4.15, 0, { y: C }); prop('propane_tank', 9.6, -4.15, 40, { y: C });                    // cellar: against the pump room north-east of it
prop('propane_tank', -6.5, -3.35, 0, { y: M }); prop('propane_tank', -5.9, -3.35, 30, { y: M }); prop('small_lpg_tank', -5.3, -3.35, 0, { y: M });      // main floor: behind the drawworks
prop('Barrel_01', 13.4, 4.05, 20, { y: M }); prop('Barrel_01', 14.6, 4.05, 110, { y: M });                      // main floor: at the hatch's north rail, a step apart. Not at a pipe rack's end: a drum is a step up onto the rack, where no bot follows (scripts/perch.mjs)
prop('metal_jerrycan', 8.7, -8.7, 30, { y: H }); prop('metal_jerrycan_green', 8.3, -8.4, -20, { y: H });        // the helideck's south-east corner

// ---------------------------------------------------------------- ammunition
pickup('ammo', -14, -1, C); pickup('ammo', 14, 1, C); pickup('ammo', 0, -10.5, C); pickup('ammo', -8, 16, C); pickup('ammo', 10, 12.5, C);
pickup('ammo', -12, -6, M); pickup('ammo', 12, -8.5, M); pickup('ammo', 0, 10, M); pickup('ammo', -10, 13, M);
pickup('ammo', 0, -13, H);

// ---------------------------------------------------------------- where soldiers start
const WEST_C = [[-23.5, -9], [-23.5, -6.5], [-23.5, 4], [-23.5, 6.5], [-23.5, 9], [-20.5, -9], [-20.5, -6.5], [-20.5, 4], [-20.5, 6.5], [-20.5, 9]];      // behind the cellar floor's west wall
const EAST_M = WEST_C.map(([x, z]) => [-x, -z]);                                                                                                           // the same turned half round, on the main floor

export default {
  id: 'topside',
  name: 'Topside',
  blurb: 'Drilling platform · clear morning · three floors over the water, close range',
  pitch: 'The platform Kestrel Deep, towed into the basin for a refit. A low cellar floor under the main floor, a helideck on the cabins: stairs, a ramp and a derrick\'s well between them, and the water all round.',
  players: { min: 4, max: 12 },
  env: {
    hdri: 'syferfontein_18d_clear_puresky',
    sunAzimuth: 150, sunElevation: 28,                    // from the south-east: it comes in over the open strip and under the main floor
    sunColor: '#ffe2bd', sunIntensity: 6.0,
    exposure: 0.9, skyIntensity: 0.9, ambient: 2.4, indoorBoost: 0.4,      // eyes that open under a floor: the cellar lies under one
    roofLight: [1.15, 1.04, 0.86],
    fog: { color: '#a9b9c9', sunColor: '#e6d6bc', density: 0.0016, falloff: 0.02, baseY: SEA },
    shafts: { density: 0.004, strength: 0.4, distance: 90, anisotropy: 0.5, glow: 2 },
    water: { y: SEA, color: '#16303c' },
    weather: { rain: 0, wet: 0 },
    air: { wind: 3.5, sea: 0.7 },
    bloom: { strength: 0.12, radius: 0.8, threshold: 1.3 },
    grade: { saturation: 1.0, contrast: 0.22, vignette: 0.3, shadows: [-0.004, 0.006, 0.02], highlights: [0.024, 0.012, -0.012] },
    glare: 0.4, sunCap: 18,
  },
  bounds: { minX: -29, maxX: 29, minZ: -21, maxZ: 21, groundY: 0, maxY: 30 },
  killY: -3,                 // off the platform is into the water: three metres below the cellar floor a fall counts
  floors: [C, M, H],         // the heights a tool draws a plan of (scripts/level-map.mjs)
  ...L,
  shots: [
    { from: [-52, 14, 44], to: [-40, 12, 50], look: [0, 5, 0], fov: 52, dur: 18 },
    { from: [-22, 1.7, 15], to: [-14, 1.8, 16], look: [2, 2.6, 14], fov: 58, dur: 16 },
    { from: [20, 5.3, -10], to: [14, 5.4, -6], look: [0, 6, 0], fov: 56, dur: 16 },
    { from: [-6, 8.7, -10], to: [2, 8.8, -9], look: [4, 4, 8], fov: 58, dur: 17 },
  ],
  // Capture the flag: BLUE's stand at the cellar floor's west end, RED's at the main floor's east end.
  flags: { 1: [-21.5, 0, C], 2: [21.5, 0, M] },
  // Sabotage: A is the boat landing's corner of the cellar floor, B the yard between the cabins and the mud logger's unit
  // on the main floor. 26 m apart and on two floors: who guards one does not see the other (node scripts/sites.mjs topside).
  sites: [{ id: 'A', x: 19.5, z: 12, y: C }, { id: 'B', x: 10.5, z: -12, y: M }],
  swapSides: true,                                     // the two bases lie on different floors: the sides change bases with every new match
  spawns: {
    dm: [
      spawn(-22, -8, 90, C), spawn(-22, 8, 90, C), spawn(22, -8, -90, C), spawn(22, 8, -90, C), spawn(-15, -8, 120, C), spawn(15.5, 10.5, -60, C), spawn(0, -6.5, 180, C), spawn(4, 11.5, 0, C), spawn(-13, 16, 90, C), spawn(21.5, 15, -90, C),
      spawn(-22, -12, 90, M), spawn(-22, 8, 90, M), spawn(22, 9, -90, M), spawn(22, -12, -90, M), spawn(-11.5, -9.5, 150, M), spawn(11.5, -9.5, -150, M), spawn(0, 10, 0, M), spawn(-10, 4, 90, M), spawn(10, -5.5, -90, M), spawn(0, -10.8, 180, M),
      spawn(-5.5, -12, 180, H), spawn(4, -14.5, 180, H),
    ],
    // team deathmatch: each side has places on both large floors, behind the wall at its own end
    team1: [[-22, -8, C], [-22, -5, C], [-22, 4.5, C], [-22, 7, C], [-22, 9.5, C], [-22, -12, M], [-22, -9, M], [-22, 4.5, M], [-22, 7, M], [-22, 10, M]].map(([x, z, y]) => spawn(x, z, 90, y)),
    team2: [[22, 8, C], [22, 5, C], [22, -4.5, C], [22, -7, C], [22, -9.5, C], [22, -12, M], [22, -9, M], [22, 4.5, M], [22, 7, M], [22, 10, M]].map(([x, z, y]) => spawn(x, z, -90, y)),
    // a mode with bases (capture the flag, Sabotage): BLUE starts on the cellar floor, RED on the main floor
    base1: WEST_C.map(([x, z]) => spawn(x, z, 90, C)), base2: EAST_M.map(([x, z]) => spawn(x, z, -90, M)),
  },
};
