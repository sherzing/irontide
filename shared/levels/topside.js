// TOPSIDE — the drilling platform Kestrel Deep, in the yard's basin for a refit. Three floors over the water: the
// cellar floor, low and close under the main floor; the main floor with the derrick, the pipe racks and the cabins; and
// the helideck on the cabins' roof, small, the high ground (docs/sdlc/topside-level/spec.md).
// What can be touched is a solid here. Stage 1 is the blockout: plain blocks, to judge the plan by. The looks come
// with stage 3 and are asked for by name with dress().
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
const { L, box, wall, stairs, pickup, spawn, prop } = kit;
const { slab, rail, screen, grating } = storeyKit(kit);

const X0 = -25, X1 = 25;                                   // both floors, west to east
const C = 0, M = 3.6, H = 7, T = 0.3, CLEAR = M - T;       // the cellar floor, the main floor, the helideck; a slab's thickness; floor to ceiling in the cellar
const MZ0 = -18, MZ1 = 12, CZ0 = -12, CZ1 = 18;            // the main floor and the cellar floor, north to south
const GZ = 14;                                             // the gallery's outer edge
const SEA = -9;                                            // the water
const STEP = 0.36, N = 13, RUN = N * STEP;                 // a flight between the large floors: 13 steps, 4.68 m. Not 12: a first step of exactly 0.3 m is neither ground nor a floor above it to the bots' grid (shared/nav.js), and the flight stays unjoined
const HN = 12, HRUN = HN * STEP;                           // a flight up to the helideck: 12 steps, 4.32 m
const DECK = '#8f979c', CELLAR = '#7d858a', PLANT = '#a9a48f', TALL = '#b8b2a0', CABIN = '#d9d6cc', COVER = '#c58a3a', PANEL = '#cfc9b6', STEEL = '#3d4347';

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
slab(M, X0, MZ0, X1, MZ1, [WELL, HATCH, TOWER_A, TOWER_B, ...BAYS], 'plate', { tint: DECK });
for (const b of BAYS) grating(M, ...b);
grating(C, ...POOL);                                        // the moon pool: one walks over it and sees the water
box(-0.5, -0.5, 0.5, 0.5, SEA - 3, M + 24, 'paint', { tint: STEEL });      // the drill string, from the sea bed up into the derrick: nothing to land on in the well

// The derrick stands over the well on the drawworks, west of it, and the driller's cabin, east of it: two blocks
// taller than the helideck, which with the well between them close the line from one end of the floor to the other.
// Each reaches 0.1 m over the well's edge: a slab's edge flush with a wall's face is a ledge to stand on. The well is
// railed to the north and open to the south, for whoever wants to drop; below that side the cellar floor is kept
// clear, since what stood there would hold whoever landed on it.
box(-7.5, -3, -2.9, 3, M, M + 5, 'wall', { tint: TALL }); box(2.9, -3, 7.5, 3, M, M + 5, 'wall', { tint: TALL });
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
stairs(-16.2, FOOT - STEP / 2, 'z-', 1.6, M - C, N, 'plate', STEP, C);
box(-17 - W, FOOT - RUN, -17, FOOT, C, M + 1.1, 'plate', { tint: DECK }); box(-15.4, FOOT - RUN, -15.4 + W, FOOT, C, M + 1.1, 'plate', { tint: DECK }); rail(-17, FOOT, -15.4, FOOT, M);
stairs(16.2, -FOOT + STEP / 2, 'z+', 1.6, M - C, N, 'plate', STEP, C);
box(15.4 - W, -FOOT, 15.4, -FOOT + RUN, C, M + 1.1, 'plate', { tint: DECK }); box(17, -FOOT, 17 + W, -FOOT + RUN, C, M + 1.1, 'plate', { tint: DECK }); rail(15.4, -FOOT, 17, -FOOT, M);

// ---------------------------------------------------------------- the open stairs outside the short faces
// Each hangs outside both floors, with a landing at its foot and one at its head and no rail on its seaward side: quick,
// in everyone's sight, and a step too far is the water. Between the flight and the floors stands a screen of mesh from
// the cellar floor to above the main floor's rail: a rail would let whoever is half way up step over it. It stands a
// quarter of a metre inside the floors' edge, so that what stops a soldier ends at the edge and the flight keeps its width.
const OW = { foot: -OUT, head: -OUT - RUN, land: 1.6 };      // the west one, along z: its foot's edge, its head's, a landing's length
stairs(-25.75, OW.foot - STEP / 2, 'z-', 1.5, M - C, N, 'plate', STEP, C);              // west: from its foot northwards
box(-26.5, OW.foot, -25, OW.foot + OW.land, C - 0.1, C, 'plate', { tint: CELLAR }); box(-26.5, OW.head - OW.land, -25, OW.head, M - 0.1, M, 'plate', { tint: DECK });
screen(-25 + LEDGE, OW.head, -25 + LEDGE, OW.foot, C, M + 1.1, -1);
stairs(25.75, -OW.foot + STEP / 2, 'z+', 1.5, M - C, N, 'plate', STEP, C);              // east: the same turned half round, from its foot southwards
box(25, -OW.foot - OW.land, 26.5, -OW.foot, C - 0.1, C, 'plate', { tint: CELLAR }); box(25, -OW.head, 26.5, -OW.head + OW.land, M - 0.1, M, 'plate', { tint: DECK });
screen(25 - LEDGE, -OW.foot, 25 - LEDGE, -OW.head, C, M + 1.1, 1);

// ---------------------------------------------------------------- the wide ramp, on the open south strip
// 18 steps of 0.2 m, 9 m long and 4 m wide, rising eastwards to a platform level with the main floor, which the gallery
// joins. A way to fight on. A screen of mesh stands along both its sides: on the north one the gallery runs past.
const RAMP = { x0: -4.5, x1: 4.5, n: 18, run: 0.5, z: 16, w: 4, end: 8.5 };
stairs(RAMP.x0 + RAMP.run / 2, RAMP.z, 'x+', RAMP.w, M - C, RAMP.n, 'plate', RAMP.run, C);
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
box(-8, MZ0, 8, -14.5, M, H - T, 'wall', { tint: CABIN });
wall('x', -9.1, -8, 8, M, H - T, 0.2, 'wall', [door(-4), door(4)], { tint: CABIN });                      // the south wall
wall('x', -12.5, -7.8, 7.8, M, H - T, 0.2, 'wall', [door(0, 2)], { tint: CABIN });                         // between the corridor and the mess room
for (const x of [-7.9, 7.9]) wall('z', x, -14.5, -9.2, M, H - T, 0.2, 'wall', [door(-13.5, 1.6)], { tint: CABIN });      // the short walls: the corridor's two ends
slab(H, -9.4, MZ0, 9.4, -8, [], 'plate', { tint: DECK });
rail(-9.4, MZ0, 9.4, MZ0, H);                                // its north edge is the platform's: railed
for (const x of [-3.5, 3.5]) wall('z', x, -15.5, -11.5, H, H + 1.5, 0.12, 'wall', [], { tint: PANEL });      // two wind screens: a panel has no top to stand on
// the two stairs up, along the main floor's north edge, one from the west and one from the east. A screen of mesh
// stands along both sides of each from the floor to above the helideck's rail, outside the flight's width.
const HS = { z0: MZ0 + LEDGE + 0.05, w: 1.47 };      // the flight's north side: what stops a soldier at the floor's edge ends there
stairs(-9.4 - HRUN + STEP / 2, HS.z0 + HS.w / 2, 'x+', HS.w, H - M, HN, 'plate', STEP, M);
screen(-9.4 - HRUN, MZ0, -9.4, MZ0, M, H + 1.3, 1); screen(-9.4 - HRUN, HS.z0 + HS.w + LEDGE + 0.04, -9.4, HS.z0 + HS.w + LEDGE + 0.04, M, H + 1.3, -1);
stairs(9.4 + HRUN - STEP / 2, HS.z0 + HS.w / 2, 'x-', HS.w, H - M, HN, 'plate', STEP, M);
screen(9.4, MZ0, 9.4 + HRUN, MZ0, M, H + 1.3, 1); screen(9.4, HS.z0 + HS.w + LEDGE + 0.04, 9.4 + HRUN, HS.z0 + HS.w + LEDGE + 0.04, M, H + 1.3, -1);

// ---------------------------------------------------------------- the main floor: what stands on it
// Nothing here has a top that a jump or a drop reaches: what is tall is taller than the helideck, the rest is chest
// high (too high to jump on, low enough to see a head over) or a panel.
box(-15.2, -14.6, -12.8, -12.2, M, M + 5, 'wall', { tint: TALL });  // the crane's foot
box(12.8, -14.6, 15.2, -12.2, M, M + 5, 'wall', { tint: TALL });    // the mud logger's unit
box(-13, 7.2, -5, 8.8, M, M + 1.4, 'wall', { tint: COVER });        // the pipe racks: long lines along them
box(4, 7.2, 11, 8.8, M, M + 1.4, 'wall', { tint: COVER });
// A line of panels stands 6 m in from each short face, with a wide gap in the middle and one at its north end:
// whoever starts behind it is not seen from the other end of the floor.
for (const x of [-19, 19]) { wall('z', x, -15.5, -3, M, M + 2.4, 0.12, 'wall', [], { tint: PANEL }); wall('z', x, 3, MZ1, M, M + 2.4, 0.12, 'wall', [], { tint: PANEL }); }

// ---------------------------------------------------------------- the cellar floor: what stands on it
// Under the main floor: tanks and pump rooms from the floor to the ceiling, and lanes between them. Low and close.
for (const [x0, z0, x1, z1] of [[-13, -10, -6, -4.5], [6, -10, 13, -4.5], [-12, 4.5, -6, 10], [6, 4.5, 11, 10], [-9.5, -2.2, -7.5, 2.2], [7.5, -2.2, 9.5, 2.2]]) box(x0, z0, x1, z1, C, C + CLEAR, 'wall', { tint: PLANT });
for (const x of [-19, 19]) { wall('z', x, -9, -2.5, C, C + CLEAR, 0.2, 'wall', [], { tint: PANEL }); wall('z', x, 2.5, 9, C, C + CLEAR, 0.2, 'wall', [], { tint: PANEL }); }      // a wall before each end, as on the main floor
for (const [x0, z0, x1, z1] of [[-3.5, -9, -2.5, -6], [2.5, -9, 3.5, -6], [-2, 9.5, 2, 10.5]]) box(x0, z0, x1, z1, C, C + 1.4, 'wall', { tint: COVER });      // manifolds, chest high
// on the open strip only panels: what had a top here would hold whoever dropped onto it from the gallery
for (const x of [-9.5, 11.5]) wall('z', x, 15.5, 17.5, C, C + 1.5, 0.12, 'wall', [], { tint: PANEL });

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
