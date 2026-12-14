// Prop catalogue: model bounds (metres, from the glTF files) and how each collides.
// min/max are the model-space bounding box; props are placed with their base on the given y.
// hazard: what goes off when a match is played with dangerous goods (shared/goods.js says what each kind does):
// 'gas' a gas cylinder, 'cart' a welding cart with its cylinders, 'can' a fuel can, 'drum' a fuel drum: the red barrel
// with the yellow warning mark (Barrel_01). The blue barrels (barrel_03 of steel, Barrel_02 of plastic) are plain:
// cover, and no hazard.
const P = (min, max, surf = 'metal', collide = true, extra = {}) => ({ min, max, surf, collide, ...extra });
// The blue steel barrel collides as the red one does: this is Barrel_01's box, to the last bit, though the blue one is
// 4 cm wider. So a level makes a fuel drum a plain barrel where a spawn point is near, or a plain one a drum, and
// with dangerous goods off no soldier, no bullet and no seeded match of the checks can tell (sim-test holds it).
const RED_BOX = { colMin: [-0.28, 0, -0.28], colMax: [0.28, 0.87 - -0.01, 0.28] };
// An open frame: a prop the picture shows air in. Its box stops soldiers as any prop's does; `parts` say what a bullet
// and a look meet, each [min, max] in the model's metres, with `false` as a third entry for a part too thin to hide
// anybody (a post). Where no part is, both go through. Not for a hazard, whose box is what a shot has to end on.
// The storage cart, measured on its triangles: a cabinet with a tray to 0.86 m, a shelf from 1.28 m, and between them
// four posts of 5 cm at the corners and 42 cm of air, at the height of a crouched eye.
const CART_PARTS = [
  [[-0.765, 0, -0.515], [0.765, 0.86, 0.515]],
  [[-0.79, 1.28, -0.54], [0.79, 1.38, 0.54]],
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [[x * 0.735 - 0.025, 0.86, z * 0.485 - 0.025], [x * 0.735 + 0.025, 1.28, z * 0.485 + 0.025], false]),
];
// The tool cart: a tray with a drawer under one half of it, on four posts over a low shelf. Open from 0.28 to 0.70 m,
// and beside the drawer. Its castors and the drawer's handle are left out: nothing a bullet meets.
const TOOL_CART_PARTS = [
  [[-0.593, 0.16, -0.385], [0.551, 0.28, 0.34]],
  [[-0.593, 0.70, -0.145], [0.548, 0.86, 0.34]],
  [[-0.648, 0.86, -0.385], [0.612, 0.96, 0.34]],
  ...[[-0.59, -0.545], [0.50, 0.548]].flatMap(([x0, x1]) => [[[x0, 0.28, -0.382], [x1, 0.86, -0.33], false], [[x0, 0.28, 0.283], [x1, 0.70, 0.337], false]]),
];
// The steel shelves, in the file's own measure (ten times life size): five boards of 6 cm on four posts, nothing on
// them. A board stops a bullet and, seen from its edge, hides nobody.
const SHELVES_PARTS = [
  ...[[0.8, 1.4], [5.9, 6.4], [11.0, 11.5], [16.0, 16.6], [20.8, 21.39]].map(([y0, y1]) => [[-5.49, y0, -2.51], [5.49, y1, 2.51], false]),
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [[x * 5.34 - 0.15, -0.01, z * 2.31 - 0.2], [x * 5.34 + 0.15, 21.39, z * 2.31 + 0.2], false]),
];
// The buoy stands on its keel, 0.81 m under the model's zero: a foot and a stem, the float, and a mast on four legs:
// a band, then lattice (closed to a bullet: its holes are a hand wide), a platform and a lamp. Open beside the stem,
// between the legs and beside the mast.
const BUOY_PARTS = [
  [[-0.24, -0.81, -0.24], [0.24, -0.57, 0.24], false],
  [[-0.16, -0.57, -0.16], [0.16, -0.15, 0.16], false],
  [[-0.48, -0.15, -0.48], [0.48, 0.47, 0.48]],
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [[x * 0.2 - 0.04, 0.47, z * 0.2 - 0.04], [x * 0.2 + 0.04, 0.67, z * 0.2 + 0.04], false]),
  [[-0.24, 0.67, -0.24], [0.24, 0.87, 0.24]],
  [[-0.20, 0.87, -0.20], [0.20, 1.43, 0.20]],
  [[-0.36, 1.43, -0.36], [0.36, 1.63, 0.36]],
  [[-0.16, 1.63, -0.16], [0.16, 1.85, 0.16]],
];
export const PROP_DEFS = {
  Barrel_01: P([-0.28, -0.01, -0.28], [0.28, 0.87, 0.28], 'metal', true, { hazard: 'drum' }),
  barrel_03: P([-0.32, 0, -0.32], [0.32, 0.93, 0.32], 'metal', true, RED_BOX),
  wooden_crate_02: P([-0.26, -0.03, -0.58], [0.26, 0.44, 0.58], 'wood'),
  old_military_crate: P([-0.53, -0.10, -0.23], [0.40, 0.26, 0.46], 'wood'),
  wooden_military_crate: P([-0.62, -0.03, -0.26], [0.62, 0.38, 0.47], 'wood'),
  concrete_road_barrier: P([-0.77, -0.01, -0.29], [0.77, 0.82, 0.34], 'concrete'),
  metal_jerrycan: P([-0.17, 0, -0.09], [0.18, 0.46, 0.08], 'metal', false, { hazard: 'can' }),
  ammo_box: P([-0.04, -0.02, -0.13], [0.04, 0.16, 0.13], 'metal', false),
  medical_box: P([-0.26, -0.04, -0.17], [0.26, 0.08, 0.35], 'metal', false),
  propane_tank: P([-0.17, 0, -0.17], [0.17, 0.55, 0.17], 'metal', true, { hazard: 'gas' }),
  portable_generator: P([-0.41, -0.01, -0.28], [0.40, 0.58, 0.28]),
  old_tyre: P([-0.30, -0.30, -0.08], [0.30, 0.30, 0.08], 'rubber', false),
  hand_truck: P([-0.30, 0, -0.10], [0.30, 1.40, 0.60], 'metal', true, { bullet: false, sight: false }),
  street_lamp_01: P([-0.35, 0, -0.19], [0.35, 3.87, 0.19], 'metal', true, { colMin: [-0.09, 0, -0.09], colMax: [0.09, 3.6, 0.09] }),
  lifebuoy: P([-0.39, -0.46, -0.07], [0.39, 0.38, 0.08], 'rubber', false),
  ocean_buoy: P([-0.48, -0.81, -0.48], [0.59, 1.85, 0.48], 'metal', true, { parts: BUOY_PARTS }),
  cement_bag: P([-0.23, 0, -0.35], [0.23, 0.18, 0.35], 'dirt'),
  plastic_crate_01: P([-0.15, 0, -0.20], [0.15, 0.26, 0.20], 'wood', false),
  security_light: P([-0.16, -0.36, -0.03], [0.16, 0.17, 0.39], 'metal', false),
  exterior_aircon_unit: P([-0.39, -0.32, -0.22], [0.41, 0.61, 0.16], 'metal', false),
  power_box_01: P([-0.17, -0.25, -0.05], [0.33, 0.25, 0.05], 'metal', false),
  trashbag: P([-0.26, 0, -0.24], [0.27, 0.57, 0.22], 'dirt'),
  utility_box_01: P([-0.26, 0, -0.21], [0.26, 1.12, 0.22]),
  cardboard_box_01: P([-0.19, -0.18, -0.23], [0.19, 0.16, 0.29], 'wood'),
  metal_tool_chest: P([-0.34, -0.19, -0.16], [0.34, 0.31, 0.15]),
  industrial_storage_cart: P([-0.80, 0, -0.55], [0.80, 1.38, 0.55], 'metal', true, { parts: CART_PARTS }),
  vintage_radio_transceiver: P([-0.18, -0.11, -0.23], [0.30, 0.33, 0.17], 'metal', false),
  // Breakers
  portable_welding_cart: P([-0.42, 0, -0.39], [0.42, 1.56, 0.27], 'metal', true, { hazard: 'cart' }),
  small_lpg_tank: P([-0.20, 0, -0.20], [0.21, 0.64, 0.20], 'metal', true, { hazard: 'gas' }),
  Barrel_02: P([-0.24, 0, -0.24], [0.24, 0.88, 0.24]),
  rusted_wheel_rim_01: P([-0.20, -0.20, -0.08], [0.20, 0.20, 0.08], 'metal', false),
  lateral_sea_marker: P([-1.50, -1.28, -1.50], [1.50, 5.56, 1.50], 'metal', true, { colMin: [-1.1, -1.28, -1.1], colMax: [1.1, 1.6, 1.1] }),
  // Crosswind
  covered_car: P([-0.85, 0, -2.17], [0.94, 1.41, 2.21], 'dirt'),
  tool_cart: P([-0.66, 0, -0.38], [0.62, 0.96, 0.37], 'metal', true, { parts: TOOL_CART_PARTS }),
  steel_frame_shelves_01: P([-5.49, -0.01, -2.51], [5.49, 21.39, 2.51], 'metal', true, { scale: 0.1, parts: SHELVES_PARTS }),      // the file is ten times life size
  utility_box_02: P([-0.46, 0, -0.21], [0.46, 1.12, 0.22]),
  metal_jerrycan_green: P([-0.19, 0, -0.09], [0.17, 0.50, 0.09], 'metal', false, { hazard: 'can' }),
  concrete_road_barrier_02: P([-0.78, 0, -0.25], [0.79, 1.11, 0.19], 'concrete'),
};

export const CONTAINER = { L: 6.06, H: 2.59, W: 2.44 };
/** A container's doors: where a hinge sits (±x at an end, ±z from the centre line), how wide a leaf is, and the leaf's bottom and top edge. */
export const DOOR = { hingeX: CONTAINER.L / 2 - 0.035, hingeZ: CONTAINER.W / 2 - 0.16, leaf: CONTAINER.W / 2 - 0.166, y0: 0.125, y1: CONTAINER.H - 0.135 };

/** The box of a prop as it stands in a level: { c, h, yaw } as World takes it. mn, mx: one of its parts in place of the whole. */
function propBox(p, d, mn = d.colMin || d.min, mx = d.colMax || d.max) {
  const s = (p.scale || 1) * (d.scale || 1);
  const hx = (mx[0] - mn[0]) / 2 * s, hy = (mx[1] - mn[1]) / 2 * s, hz = (mx[2] - mn[2]) / 2 * s;
  const ox = (mx[0] + mn[0]) / 2 * s, oz = (mx[2] + mn[2]) / 2 * s;
  const yaw = p.yaw || 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
  return { c: [p.x + ox * cs + oz * sn, p.y + (mx[1] - d.min[1]) * s - hy, p.z - ox * sn + oz * cs], h: [hx, hy, hz], yaw };
}

/**
 * Expands a level description into the flat collider list used by World.
 * goods: the match is played with dangerous goods. Each hazard's box then says which hazard it is (`hazard`, its place
 * in levelHazards), and a hazard that is no solid otherwise (a fuel can) gets a box that stops bullets and nothing
 * else: a shot has to end on it. Without goods the list is what it always was. An open frame (`parts` in its entry)
 * gives its box, which then stops soldiers only, and a box for each part, which stops a bullet and, unless it is too
 * thin, a look.
 */
export function levelColliders(level, goods = false) {
  const out = [];
  for (const s of level.solids) {
    if (s.collide === false) continue;
    out.push({ c: s.c, h: s.h, yaw: s.yaw, surf: s.surf, solid: s.solid, bullet: s.bullet, sight: s.sight });
  }
  for (const c of level.containers || []) out.push(...containerBoxes(c));
  let k = 0;
  for (const p of level.props || []) {
    const d = PROP_DEFS[p.model];
    if (!d) continue;
    const solid = d.collide && p.collide !== false, hazard = goods && d.hazard ? k++ : -1;
    if (!solid && hazard < 0) continue;
    const b = { ...propBox(p, d), surf: d.surf, bullet: d.bullet, sight: d.sight }, parts = solid && hazard < 0 && !d.hazard ? d.parts : null;
    if (!solid) { b.solid = false; b.bullet = true; b.sight = false; }
    if (hazard >= 0) b.hazard = hazard;
    if (parts) b.bullet = b.sight = false;      // an open frame: the box is for soldiers, the parts for a bullet and a look
    out.push(b);
    for (const [mn, mx, hides] of parts || []) out.push({ ...propBox(p, d, mn, mx), surf: d.surf, solid: false, bullet: true, sight: hides !== false });
  }
  return out;
}

/**
 * The hazards of a level, in the order of its props: [{ k, i, model, kind, c, h, yaw }]. k is the hazard's number, by
 * which the sim and a client name it to each other; i its place in level.props; c, h and yaw its box, whose middle c
 * is where its blast comes from.
 */
export function levelHazards(level) {
  const out = [];
  (level.props || []).forEach((p, i) => {
    const d = PROP_DEFS[p.model];
    if (d && d.hazard) out.push({ k: out.length, i, model: p.model, kind: d.hazard, ...propBox(p, d) });
  });
  return out;
}

const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
/**
 * The four door leaves of an open container, swung back past its corners, in the container's own frame: the hinge at
 * (x, z), the leaf turned by `a` about +y from pointing along `dir`·z. The picture (client/src/containers.js) and
 * the colliders below are both made from this.
 */
export function openLeaves(c) {
  const out = [];
  for (const end of [1, -1]) {
    const k = end > 0 ? 1 : 2, turn = end > 0 ? 0 : Math.PI;
    out.push({ x: end * DOOR.hingeX, z: end * DOOR.hingeZ, a: turn - 1.85 - hash(c.x, k, c.z) * 0.25, dir: -1 });
    out.push({ x: end * DOOR.hingeX, z: -end * DOOR.hingeZ, a: turn + 1.95 + hash(c.z, k, c.x) * 0.22, dir: 1 });
  }
  return out;
}

export function containerBoxes(c) {
  const { L, H, W } = CONTAINER, yaw = c.yaw || 0, y = c.y || 0;
  if (!c.open) return [{ c: [c.x, y + H / 2, c.z], h: [L / 2, H / 2, W / 2], yaw, surf: 'metal' }];
  const cs = Math.cos(yaw), sn = Math.sin(yaw), t = 0.08;
  const at = (lx, ly, lz, hx, hy, hz, turn = 0) => ({ c: [c.x + lx * cs + lz * sn, y + ly, c.z - lx * sn + lz * cs], h: [hx, hy, hz], yaw: yaw + turn, surf: 'metal' });
  const out = [
    at(0, 0.07, 0, L / 2, 0.07, W / 2),                  // floor
    at(0, H - t / 2, 0, L / 2, t / 2, W / 2),            // roof
    at(0, H / 2, -W / 2 + t / 2, L / 2, H / 2, t / 2),   // sides
    at(0, H / 2, W / 2 - t / 2, L / 2, H / 2, t / 2),
  ];
  for (const f of openLeaves(c)) {                       // the door leaves
    const mid = f.dir * DOOR.leaf / 2;
    out.push(at(f.x + mid * Math.sin(f.a), (DOOR.y0 + DOOR.y1) / 2, f.z + mid * Math.cos(f.a), 0.03, (DOOR.y1 - DOOR.y0) / 2, DOOR.leaf / 2, f.a));
  }
  return out;
}
