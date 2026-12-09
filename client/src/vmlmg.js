// Capstan 556: an original belt-fed light machine gun. A long stamped receiver; an ammunition box hung under it on the
// left with the belt running up into the feed; a feed cover on top that hinges at its front, opens for the reload and
// carries the carbine's sight; a heavy barrel under a pierced guard; a bipod folded forward under the barrel; a carry
// handle laid to the right; a fixed stock. Same skeleton as the carbine (see vmparts.js): the firing hand uses its pose.
// What moves: the cover (with sight and lens), the box with the belt's free end, the belt itself (a round a shot), the
// cocking handle, and the carrier seen through the port on the right.
import * as THREE from 'three';
import { PartBuilder, Decals, FIN, rbox, sideExtrude, axisExtrude, revolve, cyl, roundRect } from './vmkit.js';
import { H, FINX, pistolGrip, triggerGroup, topRail, pins, foldedSight, holoSight, windowLens, pivoted, bipodLeg } from './vmparts.js';

const SIGHT_AT = 0.045;             // middle of the sight along the barrel
export const LMG_DIM = {
  sightY: 0.0925,                   // sight axis above the bore: it rides on the feed cover
  muzzle: [0, 0, -0.7],
  eject: [0.034, -0.014, -0.075],
  hinge: [0, 0.03, -0.215],         // the feed cover turns about this line, at its front
  coverOpen: 1.12,                  // rad the cover stands up when open
  boxPivot: [-0.022, -0.04, -0.125],
  beltFoot: [-0.058, -0.04, -0.12], // where the belt leaves the box; it swings about this point until it is laid
  beltDir: [0.425, 0.905],          // the way it runs from there to the feed, in x and y
  beltPitch: 0.0115,
  handleTravel: 0.085,
  carrierTravel: 0.06,
};

/** An arc of a tube's wall as a cross-section: from angle a0 to a1 (rad, 0 = +x), between radii r0 and r1. */
const arc = (r0, r1, a0, a1, n = 10) => [
  ...Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [Math.cos(a) * r1, Math.sin(a) * r1]; }),
  ...Array.from({ length: n + 1 }, (_, k) => { const a = a1 + (a0 - a1) * k / n; return [Math.cos(a) * r0, Math.sin(a) * r0]; }),
];

export function buildLmg(mat) {
  const B = new PartBuilder(), P = FIN.poly, A = FIN.anod, PH = FIN.phos, S = LMG_DIM.sightY;

  // ---------------------------------------------------------------- receiver: a stamped steel box with pressed ribs
  B.add(PH, sideExtrude([[-0.125, -0.03], [0.25, -0.03], [0.25, 0.012], [0.238, 0.026], [-0.125, 0.026]], 0.05, 0.0028));
  B.both(PH, () => sideExtrude(roundRect(0.075, -0.016, 0.3, 0.011, 0.004), 0.0018, 0.0007), 0.0252, 0, 0);            // long rib
  B.both(PH, () => sideExtrude(roundRect(-0.07, 0.008, 0.085, 0.012, 0.004), 0.0018, 0.0007), 0.0252, 0, 0);
  B.add(FIN.hole, rbox(0.0014, 0.017, 0.062, 0.003), 0.0252, -0.004, 0.075);                                            // port on the right: the carrier shows in it
  B.add(FIN.hole, rbox(0.0014, 0.0075, 0.118, 0.003), -0.0252, 0.004, 0.012);                                           // cocking-handle slot on the left
  pins(B, [[-0.105, -0.016], [0.228, -0.018], [0.045, -0.022], [-0.105, 0.014]], 0.0256);
  B.add(A, axisExtrude(roundRect(0, -0.002, 0.056, 0.062, 0.006), 0.244, 0.256, 0.0012, { holes: [roundRect(0, 0, 0.028, 0.028, 0.0135, 6)] }));   // front trunnion
  B.add(FIN.steel, cyl(0.0045, 0.058, 10, 0.0006), 0, 0.03, 0.215, 0, H, 0);                                            // the cover's hinge pin
  // the feed tray under the cover: seen only while the cover is up
  B.add(FIN.steel, rbox(0.044, 0.003, 0.13, 0.0008), 0, 0.0268, 0.12);
  B.add(FIN.hole, rbox(0.012, 0.0012, 0.062, 0.0004), 0.004, 0.0286, 0.122);                                            // the slot a round drops through
  for (let i = 0; i < 3; i++) B.add(PH, rbox(0.004, 0.003, 0.006, 0.0008), -0.012 + i * 0.006, 0.0296, 0.094 + i * 0.03); // pawls
  B.add(PH, rbox(0.03, 0.006, 0.05, 0.0015), 0, 0.028, -0.04);                                                          // rear block the cover latches on
  // trigger housing, grip, guard
  B.add(P, sideExtrude([[-0.118, -0.028], [0.04, -0.028], [0.04, -0.066], [-0.052, -0.066], [-0.058, -0.06], [-0.118, -0.056]], 0.034, 0.003, { round: true }));
  triggerGroup(B, P); pistolGrip(B, P);
  for (const sx of [-1, 1]) { B.add(PH, cyl(0.0058, 0.0026, 14, 0.0006), sx * 0.0178, -0.044, -0.064, 0, H, 0); B.add(PH, rbox(0.003, 0.005, 0.02, 0.0014), sx * 0.0196, -0.04, -0.055, 0.5, 0, 0); }   // safety
  // rail under the receiver that the box hangs on
  B.add(PH, sideExtrude([[0.05, -0.03], [0.2, -0.03], [0.196, -0.039], [0.054, -0.039]], 0.03, 0.0012));

  // ---------------------------------------------------------------- barrel, gas tube, muzzle device
  B.add(PH, revolve([[0.25, 0], [0.25, 0.0142], [0.3, 0.0142], [0.306, 0.0112], [0.47, 0.0112], [0.476, 0.0102], [0.628, 0.0102], [0.628, 0]], 18));
  B.add(PH, revolve([[0.624, 0], [0.624, 0.0116], [0.632, 0.013], [0.688, 0.013], [0.7, 0.0116], [0.7, 0.0062], [0.66, 0.0058], [0.66, 0]], 16));         // flash hider
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; B.add(FIN.hole, rbox(0.0026, 0.0014, 0.036, 0.0004), Math.cos(a) * 0.0128, Math.sin(a) * 0.0128, 0.662, 0, 0, a + H); }
  B.add(A, rbox(0.03, 0.044, 0.026, 0.004), 0, -0.012, 0.478);                                                           // gas block
  B.add(PH, cyl(0.0082, 0.25, 12, 0.001), 0, -0.027, 0.372);                                                             // gas tube under the barrel
  B.add(FIN.steel, cyl(0.0062, 0.012, 10, 0.001), 0, -0.027, 0.498);                                                     // regulator
  B.add(A, sideExtrude([[0.468, 0.01], [0.488, 0.01], [0.486, 0.03], [0.48, 0.034], [0.474, 0.034], [0.47, 0.03]], 0.007, 0.001));   // front sight post, kept as a spare
  // the pierced guard over the barrel
  B.add(PH, axisExtrude(arc(0.0212, 0.0232, -0.12, Math.PI + 0.12, 12), 0.262, 0.452, 0.001));
  for (const a of [0.42, H, Math.PI - 0.42]) for (let i = 0; i < 7; i++) B.add(FIN.hole, rbox(0.0068, 0.0012, 0.0165, 0.0005), Math.cos(a) * 0.0234, Math.sin(a) * 0.0234, 0.283 + i * 0.0245, 0, 0, a - H);
  // handguard under it
  B.add(P, sideExtrude([[0.257, -0.002], [0.432, -0.002], [0.432, -0.04], [0.416, -0.056], [0.272, -0.056], [0.257, -0.044]], 0.052, 0.006, { round: true }));
  for (let i = 0; i < 6; i++) B.both(FIN.hole, () => rbox(0.0009, 0.016, 0.0032, 0.0002), 0.0262, -0.03, 0.29 + i * 0.022);
  for (let i = 0; i < 5; i++) B.add(FIN.hole, rbox(0.03, 0.0012, 0.0032, 0.0004), 0, -0.0562, 0.3 + i * 0.022);
  // carry handle, laid over to the right
  B.add(A, rbox(0.012, 0.012, 0.02, 0.002), 0.017, 0.02, 0.275);
  B.add(PH, cyl(0.0034, 0.03, 8, 0.0005), 0.031, 0.02, 0.275, 0, H, 0);
  B.add(PH, cyl(0.0034, 0.03, 8, 0.0005), 0.031, 0.02, 0.36, 0, H, 0);
  B.add(P, cyl(0.0078, 0.094, 12, 0.002), 0.046, 0.02, 0.318);
  B.add(A, rbox(0.012, 0.012, 0.014, 0.002), 0.017, 0.02, 0.36);

  // ---------------------------------------------------------------- bipod: its block under the barrel; the legs (move) fold forward along it
  B.add(A, rbox(0.04, 0.016, 0.022, 0.003), 0, -0.042, 0.505);
  const legs = [-1, 1].map((sx) => {
    const Up = new PartBuilder(), Lo = new PartBuilder();
    Up.add(A, cyl(0.0056, 0.15, 12, 0.001), sx * 0.016, -0.046, 0.588);
    Up.add(A, cyl(0.0078, 0.012, 12, 0.0012), sx * 0.016, -0.046, 0.518);
    Lo.add(PH, cyl(0.0044, 0.13, 10, 0.0008), sx * 0.016, -0.046, 0.622);                                                // the lower leg, inside the upper until it stands
    Lo.add(PH, rbox(0.014, 0.006, 0.02, 0.002), sx * 0.016, -0.05, 0.69);                                                // foot
    return bipodLeg(Up.build(mat), Lo.build(mat), [sx * 0.016, -0.046, 0.512], sx, 0.1);
  });

  // ---------------------------------------------------------------- fixed stock
  B.add(A, rbox(0.046, 0.058, 0.014, 0.003), 0, -0.002, -0.128);
  B.add(P, sideExtrude([[-0.13, 0.022], [-0.13, -0.03], [-0.2, -0.052], [-0.345, -0.094], [-0.345, 0.014], [-0.2, 0.024]], 0.034, 0.007, { round: true, holes: [[[-0.212, 0.004], [-0.218, -0.036], [-0.316, -0.066], [-0.316, -0.004]]] }));
  B.add(FIN.rubber, sideExtrude([[-0.345, 0.018], [-0.345, -0.097], [-0.357, -0.09], [-0.357, 0.012]], 0.035, 0.004, { round: true }));
  for (let i = 0; i < 5; i++) B.add(FIN.hole, rbox(0.0345, 0.0012, 0.0012, 0.0003), 0, -0.078 + i * 0.02, -0.3578);
  B.add(PH, sideExtrude([[-0.342, 0.014], [-0.342, 0.021], [-0.29, 0.03], [-0.284, 0.026], [-0.33, 0.016]], 0.026, 0.002));      // shoulder rest, folded down

  const body = B.build(mat);

  // ---------------------------------------------------------------- feed cover (moves): hinged at the front, carries the rail and the sight
  const Cv = new PartBuilder();
  Cv.add(PH, sideExtrude([[-0.078, 0.0275], [0.216, 0.0275], [0.222, 0.034], [0.214, 0.046], [0.19, 0.052], [-0.05, 0.052], [-0.078, 0.04]], 0.054, 0.004));
  Cv.both(PH, () => sideExtrude(roundRect(0.07, 0.04, 0.2, 0.01, 0.004), 0.0016, 0.0006), 0.0272, 0, 0);
  Cv.add(A, rbox(0.03, 0.012, 0.02, 0.003), 0, 0.036, -0.082);                                                           // latch
  Cv.both(FIN.steel, () => rbox(0.004, 0.008, 0.012, 0.001), 0.0165, 0.036, -0.086);
  Cv.add(FIN.steel, rbox(0.04, 0.0025, 0.12, 0.0008), 0, 0.0282, 0.12);                                                  // the feed's underside, seen when the cover is up
  for (let i = 0; i < 2; i++) Cv.add(PH, rbox(0.012, 0.004, 0.03, 0.001), -0.008 + i * 0.016, 0.0262, 0.1 + i * 0.04);
  topRail(Cv, -0.045, 0.185, 0.052);
  foldedSight(Cv, -0.03, 0.0615); foldedSight(Cv, 0.165, 0.0615);
  holoSight(Cv, S, SIGHT_AT);
  const hp = LMG_DIM.hinge, cover = pivoted(Cv.build(mat), hp);
  const lens = windowLens(S, SIGHT_AT); lens.position.sub(new THREE.Vector3(...hp)); cover.add(lens);

  // ---------------------------------------------------------------- ammunition box (moves): hard box, lid, the mouth the belt leaves by
  const bp = LMG_DIM.boxPivot, M = new PartBuilder(), OD = FINX.od;
  M.add(OD, rbox(0.1, 0.128, 0.15, 0.008, 2), -0.022, -0.105, 0.125);
  M.add(FINX.odDark, rbox(0.104, 0.012, 0.154, 0.004), -0.022, -0.046, 0.125);                                           // lid
  M.add(PH, sideExtrude([[0.056, -0.041], [0.194, -0.041], [0.19, -0.033], [0.06, -0.033]], 0.036, 0.0012), -0.004, 0, 0); // hanger that slides onto the rail
  for (let i = 0; i < 4; i++) M.both(FINX.odDark, () => rbox(0.0012, 0.09, 0.006, 0.0004), 0.0502, -0.112, 0.075 + i * 0.033, 0, 0, 0);
  M.add(PH, rbox(0.006, 0.02, 0.03, 0.002), 0.0295, -0.06, 0.125);                                                        // lid latch
  M.add(FINX.odDark, axisExtrude([[-0.074, -0.052], [-0.04, -0.052], [-0.036, -0.03], [-0.052, -0.022], [-0.07, -0.03]], 0.09, 0.16, 0.002));   // the mouth
  const mag = pivoted(M.build(mat), bp);

  // ---------------------------------------------------------------- the belt's free end (moves in the box's group): rounds in links, from the mouth to the feed
  const foot = LMG_DIM.beltFoot, [ux, uy] = LMG_DIM.beltDir, pitch = LMG_DIM.beltPitch, tilt = Math.atan2(uy, ux), Bt = new PartBuilder();
  for (let i = -1; i <= 6; i++) {
    const x = foot[0] + ux * pitch * i, y = foot[1] + uy * pitch * i;
    const c = revolve([[0.094, 0], [0.094, 0.0047], [0.1305, 0.0047], [0.1355, 0.0032], [0.139, 0.0031]], 10); c.translate(x, y, 0); Bt.add(FIN.brass, c);
    const b = revolve([[0.139, 0.0029], [0.145, 0.0027], [0.15, 0.0013], [0.151, 0]], 10); b.translate(x, y, 0); Bt.add(FIN.copper, b);
    Bt.add(PH, rbox(0.0118, 0.0052, 0.019, 0.0012), x + ux * pitch * 0.5, y + uy * pitch * 0.5, 0.114, 0, 0, tilt);         // link: it holds this round and the next
  }
  const belt = pivoted(Bt.build(mat), foot);
  belt.position.sub(new THREE.Vector3(...bp));                                                                            // it hangs in the box's group
  belt.userData.rest = belt.position.clone();
  mag.add(belt);

  // ---------------------------------------------------------------- cocking handle (moves), on the left
  const G = new PartBuilder();
  G.add(PH, rbox(0.009, 0.0058, 0.01, 0.0012), -0.0278, 0.004, 0.064);
  G.add(PH, sideExtrude([[0.055, -0.003], [0.071, -0.003], [0.0735, 0], [0.0735, 0.008], [0.071, 0.011], [0.055, 0.011]], 0.0125, 0.0028, { round: true }), -0.037, 0, 0);
  const bolt = new THREE.Group(); bolt.add(G.build(mat));
  // the carrier in the port on the right (moves with every shot)
  const K = new PartBuilder();
  K.add(FIN.chrome, rbox(0.004, 0.0155, 0.07, 0.0012), 0.0226, -0.004, 0.068);
  for (let i = 0; i < 4; i++) K.add(FIN.hole, rbox(0.0008, 0.016, 0.0016, 0.0002), 0.0246, -0.004, 0.05 + i * 0.006);
  const carrier = new THREE.Group(); carrier.add(K.build(mat));

  // ---------------------------------------------------------------- markings
  const D = new Decals(), name = D.label('CAPSTAN 556', { size: 56, weight: 700 }), cal = D.label('CAL 5.56×45   IRONTIDE ARMS\nSER IT 556 090', { size: 26, weight: 600 });
  D.put(name, -0.02612, 0.014, 0.16, 0.0082, 'L'); D.put(cal, -0.02612, 0.0, 0.17, 0.0105, 'L'); D.put(name, 0.02612, 0.014, 0.17, 0.0078, 'R');
  const sS = D.label('S', { size: 40 }), sF = D.label('F', { size: 40 });
  for (const [face, sx] of [['L', -1], ['R', 1]]) { D.put(sS, sx * 0.01712, -0.036, -0.046, 0.0044, face); D.put(sF, sx * 0.01712, -0.036, -0.082, 0.0044, face); }
  const decals = D.build();

  const group = new THREE.Group();
  group.add(body, cover, mag, bolt, carrier, decals, ...legs.map((l) => l.hip));
  return { group, body, cover, mag, belt, bolt, carrier, lens, decals, legs };
}
