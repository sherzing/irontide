// What a level of floors above each other is built from, over the kit of kit.js: slabs with holes, rails and
// gratings. Written for Topside from what Highrise found out the hard way (its own copies are in highrise.js still).
//   const { slab, rail, screen, grating } = storeyKit(createKit());
// What stops a soldier is a solid; what is drawn of a rail or a grating is asked for with dress() and built by the
// client (guardrail in dressing-site.js, grating in dressing-rig.js). look: how this level's rails are drawn, as
// options of that guardrail: { rail: {...} } for a rail, { screen: {...} } for one taller than 1.3 m.

/** How far a slab's edge must lie behind what stops a soldier who climbs beside it, m (see rail's `over`). */
export const LEDGE = 0.25;

export function storeyKit({ box, dress }, look = {}) {
  /**
   * A slab with its top at y over [x0, x1] x [z0, z1], left out over each hole [hx0, hz0, hx1, hz1]. It is laid as
   * strips that meet edge to edge, never one over another.
   */
  const slab = (y, x0, z0, x1, z1, holes, mat, o = {}, t = 0.3) => {
    const cut = (lo, hi, a, b) => [...new Set([lo, hi, ...holes.flatMap((h) => [h[a], h[b]])].filter((v) => v >= lo && v <= hi))].sort((p, q) => p - q);
    const xs = cut(x0, x1, 0, 2), zs = cut(z0, z1, 1, 3);
    const open = (x, z) => holes.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
    for (let j = 0; j < zs.length - 1; j++) {
      let from = null;
      for (let i = 0; i < xs.length - 1; i++) {
        const solid = !open((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
        if (solid && from === null) from = xs[i];
        if (from !== null && (!solid || i === xs.length - 2)) { box(from, zs[j], solid ? xs[i + 1] : xs[i], zs[j + 1], y - t, y, mat, o); from = null; }
      }
    }
  };
  /**
   * A rail: stops a soldier, not a bullet and not a look. From (x0, z0) to (x1, z1) along one axis, h m up from y.
   * over: 1 or -1 when a stair or a ramp climbs beside the rail on that side of it (towards +z, or +x). There the
   * solid is LEDGE m thicker: a soldier catches any top within a step above his feet that he touches, and pressed
   * against a thin rail on a slab's edge he caught that edge in a jump and stood on it in the air.
   */
  const rail = (x0, z0, x1, z1, y, h = 1.1, over = 0) => {
    const t = 0.04, alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), o = { visible: false, bullet: false, sight: false, railing: true }, lo = t + (over < 0 ? LEDGE : 0), hi = t + (over > 0 ? LEDGE : 0);
    if (alongX) box(Math.min(x0, x1), z0 - lo, Math.max(x0, x1), z0 + hi, y, y + h, 'grid', o); else box(x0 - lo, Math.min(z0, z1), x0 + hi, Math.max(z0, z1), y, y + h, 'grid', o);
    dress('guardrail', { a: [x0, z0], b: alongX ? [x1, z0] : [x0, z1], y, h, ...(h > 1.3 ? look.screen : look.rail) });
  };
  /** A screen of mesh between two points along one axis, from y0 up to y1: a rail as high as it needs to be. */
  const screen = (x0, z0, x1, z1, y0, y1, over = 0) => rail(x0, z0, x1, z1, y0, y1 - y0, over);
  /**
   * A floor of grating with its top at y over [x0, x1] x [z0, z1]: it holds a soldier and stops neither a look nor a
   * bullet. Whoever stands on it is seen and shot at from below, and sees and shoots down between his feet.
   */
  const grating = (y, x0, z0, x1, z1, t = 0.08) => {
    box(x0, z0, x1, z1, y - t, y, 'grid', { visible: false, bullet: false, sight: false, cover: false, grating: true });
    dress('grating', { x0, z0, x1, z1, y, t });
  };
  return { slab, rail, screen, grating };
}
