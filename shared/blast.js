// A blast: damage to everyone near a point, less with distance, none behind cover (docs/sdlc/dangerous-goods/spec.md,
// point 5). The charge of Sabotage uses it (shared/sabotage.js); dangerous goods will.
import { CROUCH_SCALE } from './collision.js';

/**
 * at: [x, y, z], the blast's middle. 100 damage within `full` m of it, falling in a straight line to nothing at `reach` m,
 * measured to a soldier's chest. A solid between the middle and both his chest and his head stops it wholly. It hurts
 * everyone it reaches. An enemy of `by` who dies counts for `by`; one of by's own side, or by themself, for nobody.
 * weapon: what the kill feed says. Returns [[soldier, damage], ...].
 */
export function blast(sim, at, full, reach, by, weapon = 'blast') {
  const [x, y, z] = at, hit = [];
  for (const t of sim.ents.values()) {
    if (!t.alive) continue;
    const k = t.flags & 1 ? CROUCH_SCALE : 1, chest = t.y + 1.2 * k, head = t.y + 1.58 * k, d = Math.hypot(t.x - x, chest - y, t.z - z);
    if (d >= reach) continue;
    if (!sim.world.los(x, y, z, t.x, chest, t.z, 'bullet') && !sim.world.los(x, y, z, t.x, head, t.z, 'bullet')) continue;
    const amt = Math.round(100 * Math.min(1, (reach - d) / (reach - full)));
    if (amt > 0) hit.push([t, amt]);
  }
  for (const [t, amt] of hit) sim.damage(t, by && sim.hostile(by, t) ? by : null, amt, 'body', weapon, at);
  return hit;
}
