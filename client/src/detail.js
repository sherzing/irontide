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
