// A blast: damage to everyone near a point, less with distance, none behind cover (docs/sdlc/dangerous-goods/spec.md,
// point 5). The charge of Sabotage uses it (shared/sabotage.js), and so do dangerous goods (shared/goods.js).
import { CROUCH_SCALE } from './collision.js';
import { canHit } from './friendly.js';

/** What a blast does at d m from its middle: 100 within `full` m, falling in a straight line to nothing at `reach` m. */
export const blastAt = (d, full, reach) => (d >= reach ? 0 : Math.round(100 * Math.min(1, (reach - d) / (reach - full))));

/**
 * Whom a blast at [x, y, z] reaches, and with what: [[soldier, damage], ...]. The distance is measured to a soldier's
 * chest. A solid between the middle and both his chest and his head stops it wholly. Nobody is hurt yet.
 */
export function reached(sim, at, full, reach) {
  const [x, y, z] = at, hit = [];
  for (const t of sim.ents.values()) {
    if (!t.alive) continue;
    const k = t.flags & 1 ? CROUCH_SCALE : 1, chest = t.y + 1.2 * k, head = t.y + 1.58 * k, d = Math.hypot(t.x - x, chest - y, t.z - z);
    if (d >= reach) continue;
    if (!sim.world.los(x, y, z, t.x, chest, t.z, 'bullet') && !sim.world.los(x, y, z, t.x, head, t.z, 'bullet')) continue;
    const amt = blastAt(d, full, reach);
    if (amt > 0) hit.push([t, amt]);
  }
  return hit;
}
/**
 * Hurts those a blast reached (`hit`, from reached). It hurts everyone: an enemy of `by` who dies counts for `by`; one
 * of by's own side, or by themself, for nobody. With friendly fire one of by's own side counts for `by` too, as a
 * round's would (canHit in shared/friendly.js): a kill less. weapon: what the kill feed says.
 */
export function hurt(sim, hit, at, by, weapon = 'blast') {
  for (const [t, amt] of hit) sim.damage(t, by && canHit(sim.ff, by, t) ? by : null, amt, 'body', weapon, at);
}
/**
 * at: [x, y, z], the blast's middle. 100 damage within `full` m of it, falling in a straight line to nothing at `reach` m,
 * measured to a soldier's chest. A solid between the middle and both his chest and his head stops it wholly. It hurts
 * everyone it reaches. An enemy of `by` who dies counts for `by`; one of by's own side, or by themself, for nobody
 * (with friendly fire: see hurt).
 * weapon: what the kill feed says. Returns [[soldier, damage], ...].
 */
export function blast(sim, at, full, reach, by, weapon = 'blast') {
  const hit = reached(sim, at, full, reach);
  hurt(sim, hit, at, by, weapon);
  return hit;
}
