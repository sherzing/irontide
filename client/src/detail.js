// A level's detail: relief on house fronts and roofs, baked shade, and small things. It is drawn only on the
// settings a strong machine uses (`detail` in QUALITY, engine.js) and built only when one of them is in use, so the
// others pay nothing for it. Looks only, like all dressing: what a player can touch is a solid in the level.
// The builders are in dressing-fine.js; the kit that collects what they put is in dressing.js.

/**
 * Where a level has detail: stretches of street, each the rectangle between the house fronts on its two sides.
 * axis: the way the street runs. A front that stands on one of the rectangle's long sides gets relief, a roof whose
 * house touches the rectangle gets slates and a gutter, and lines are hung across between the fronts.
 */
export const AREAS = {
  ropewalk: [{ name: 'Market Street', x0: -44, z0: -4, x1: -16.3, z1: 2, axis: 'x', seed: 41 }],
};

/**
 * A level's fine look: what replaces whole keys of its light (`env` in the level's file) on the settings that draw
 * detail. `bounce` is the light sunlit ground throws back into the shade: its colour, and how strong. `shade` brings
 * the shade in corners to a setting that computes none (Sharp), at this share of each side of the picture; a setting
 * with shade of its own keeps its own. A level with a look also gets the fine variant of its surfaces
 * (materials.js FINE). A look needs no area above: light and surfaces are the whole level's.
 */
export const LOOK = {
  ropewalk: {
    sunColor: '#ffdcae', sunIntensity: 8.2, ambient: 1.5, skyIntensity: 0.62, exposure: 0.78,
    fog: { color: '#aebccb', sunColor: '#efe2c6', density: 0.0014, falloff: 0.016 },
    grade: { saturation: 1.16, contrast: 0.32, vignette: 0.24, shadows: [0.006, 0.006, 0.01], highlights: [0.03, 0.016, -0.014] },
    bounce: { color: '#ffd9a8', intensity: 1.5 }, shade: 0.35,
  },
  // Rain clearing at dusk. Its light was too bright for that: sunlit faces burnt out and a pale veil lay over the yard.
  // Darker, with less of the sky and of the haze: the clouds have shape, the lamps are lamps, the paint has its colour.
  drydock: {
    sunColor: '#ffa560', sunIntensity: 7.5, ambient: 0.8, skyIntensity: 0.3, exposure: 0.74,
    fog: { color: '#2e3944', sunColor: '#c27a44', density: 0.003, falloff: 0.04 },
    shafts: { density: 0.003, strength: 0.4, distance: 95, anisotropy: 0.5, glow: 2.2 },
    bloom: { strength: 0.12, radius: 0.8, threshold: 1.4 },
    grade: { saturation: 1.18, contrast: 0.42, vignette: 0.3, shadows: [0, 0.008, 0.02], highlights: [0.03, 0.012, -0.016] },
    bounce: { color: '#ffb780', intensity: 0.6 }, shade: 0.35,
  },
};
/** The light a level is loaded with: its own, with its fine look beside it for the engine to choose from. */
export const lightOf = (level) => (LOOK[level.id] ? { ...level.env, fine: LOOK[level.id] } : level.env);

/**
 * What lies beyond a level's edge on the settings that draw detail: scenery items as a level's `dressing` holds
 * them (dressing.js B, dressing-far.js), built into the level's detail. A level may have this and no area above.
 * Bearings: 0 is north, 90 east.
 */
export const FAR = {
  ropewalk: [
    { type: 'hills', cx: 0, cz: 0, from: -12, to: 196, r: 430, h: 190, rows: 3, seed: 7 },                                   // inland, round the town from the coast north of it to the coast south
    { type: 'hills', cx: 0, cz: 0, from: 208, to: 262, r: 1050, h: 60, rows: 2, seed: 15, ends: 12 },      // the headland across the bay
    { type: 'church', x: 20, z: -84, yaw: 0, tower: 36, spire: 26 },                                                       // St Brannoc's, north of the ropewalk: seen from the square and the lanes
    { type: 'stsCrane', x: -352, z: 150, yaw: 110, color: '#b5482d', boomUp: true }, { type: 'stsCrane', x: -372, z: 205, yaw: 110, color: '#b5482d' },      // the container quay the far ship lies at
  ],
  drydock: [
    { type: 'hills', cx: 0, cz: 0, from: -82, to: 82, r: 640, h: 120, rows: 2, seed: 9 },                  // inland, behind the terminal's sheds and tanks
    { type: 'hills', cx: 0, cz: 0, from: 122, to: 242, r: 1150, h: 75, rows: 2, seed: 23, ends: 14 },      // the far shore of the bay, behind its town
  ],
};

/** The limits of a small thing, in metres. */
export const SMALL = { wall: 0.4, sill: 0.45, overhead: 2.6, low: 0.5 };

/**
 * A small thing is scenery nobody can touch, so it may only be where nobody could stand in it or hide behind it.
 * where: 'wall' (it stands out of a wall by d.out at most 0.4 m), 'sill' (it sits on a window sill, d.out at most
 * 0.45 m and its foot d.y0 at 0.8 m or more), 'overhead' (its lowest point d.y0 is 2.6 m up or more) or 'low' (its
 * top d.y1 is 0.5 m up at most). Returns why it may not be there, or null when it may.
 */
export function refuse(where, d = {}) {
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  if (where === 'wall') return num(d.out) && d.out <= SMALL.wall ? null : `on a wall it may stand out ${SMALL.wall} m, not ${d.out}`;
  if (where === 'sill') return num(d.out) && d.out <= SMALL.sill && num(d.y0) && d.y0 >= 0.8 ? null : `on a sill it may stand out ${SMALL.sill} m from 0.8 m up, not ${d.out} m at ${d.y0}`;
  if (where === 'overhead') return num(d.y0) && d.y0 >= SMALL.overhead ? null : `overhead starts ${SMALL.overhead} m up, its lowest point is at ${d.y0}`;
  if (where === 'low') return num(d.y1) && d.y1 <= SMALL.low ? null : `a low thing ends ${SMALL.low} m up, its top is at ${d.y1}`;
  return `no such place: ${where}`;
}
