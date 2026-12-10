// Dangerous goods: a match option that makes the hazards of a level go off when shot
// (docs/sdlc/dangerous-goods/spec.md). GameSim holds one Goods while its match is played with the option; a client
// draws what state() and the 'goods' messages say. Which props are hazards is said in shared/props.js.
import { levelHazards } from './props.js';
import { reached, hurt, blastAt } from './blast.js';

/**
 * strength: the damage a hazard takes before it goes off. A round does its weapon's `dmg` to it at any distance the
 * weapon reaches: two rounds of the carbine, one of the marksman's rifle, three pellets of the shotgun.
 * hiss: s between the hit that breaks a hazard and its blast; chain: the same for one that another's blast broke.
 * full, reach: the blast does 100 damage within `full` m of the hazard's middle and nothing beyond `reach` m (2.5 and
 * 7 m as first built; the owner, having played it, wanted it about 40% wider, D-161; a fuel can grew by as much).
 * back: s after its blast a hazard stands there again, or as soon after as nobody is within `clear` m of it.
 */
export const GOODS = { strength: 40, hiss: 0.7, chain: 0.25, full: 3.5, reach: 9.8, back: 90, clear: 12 };
/** The kinds of hazard (`hazard` in PROP_DEFS): the name a player reads, and what a kind does differently from GOODS. */
export const KINDS = {
  gas: { name: 'gas cylinder' },
  cart: { name: 'welding cart' },
  drum: { name: 'fuel drum' },
  can: { name: 'fuel can', full: 2.1, reach: 5.6 },
};
export const THERE = 0, HISS = 1, GONE = 2;      // a hazard: standing there, broken and about to go off, or gone until it comes back

const r2 = (v) => Math.round(v * 100) / 100;

export class Goods {
  constructor(sim) {
    this.sim = sim;
    // x, y, z: a hazard's middle, where its blast comes from; r: how far its box reaches from there; box: its box in the
    // world; left: what is left of its strength; by: who broke it; until: when it goes off, or when it may come back
    this.list = levelHazards(sim.level).map((h) => {
      const K = KINDS[h.kind] || {};
      return { ...h, name: K.name || 'hazard', x: h.c[0], y: h.c[1], z: h.c[2], r: Math.hypot(h.h[0], h.h[1], h.h[2]), full: K.full ?? GOODS.full, reach: K.reach ?? GOODS.reach,
        box: sim.world.boxes.find((b) => b.hazard === h.k), at: THERE, left: GOODS.strength, by: 0, until: 0 };
    });
  }
  /** Each hazard as someone who joins needs it: 0 while it stands there, -1 while it is gone, or the seconds until its blast. */
  state() { return this.list.map((h) => (h.at === GONE ? -1 : h.at === HISS ? Math.max(0.01, r2(h.until - this.sim.time)) : 0)); }
  /** Tells everyone what happened to a hazard: ev is 'hiss', 'blast' or 'back'. */
  tell(ev, h, more) { this.sim.out.broadcast({ t: 'goods', ev, k: h.k, ...more }); }

  /**
   * The hazards a human's shot may hurt, as [[hazard, damage], ...]. Their client names them with the shot, m.g =
   * [[hazard, pellet], ...], as m.hits names soldiers, and this refuses what cannot be, as humanFire does for a soldier:
   * a hazard that is gone, one out of the weapon's range, one with no clear line from where the shot was fired (`from`)
   * to where it landed on the hazard or to the hazard's middle. A hazard that hisses is past hurting, and that is not odd.
   */
  claims(e, m, w, from, ends) {
    const out = [], sim = this.sim; let n = 0;
    for (const c of Array.isArray(m.g) ? m.g : []) {
      if (++n > (w.pellets || 1)) break;
      const h = Array.isArray(c) ? this.list[c[0]] : null;
      if (!h || h.at === HISS) continue;
      if (h.at === GONE) { sim.odd(e, 'gone', m, h); continue; }
      if (Math.hypot(h.x - e.x, h.y - e.y, h.z - e.z) > w.range + 5) { sim.odd(e, 'range', m, h); continue; }
      const end = ends[c[1]];
      const landed = Array.isArray(end) && end.every(Number.isFinite) && Math.hypot(end[0] - h.x, end[1] - h.y, end[2] - h.z) < h.r + 0.3 && this.clear(from, end, h);
      if (!landed && !this.clear(from, h.c, h)) { sim.odd(e, 'sight', m, h, end); continue; }
      out.push([h, w.dmg]);
    }
    return out;
  }
  /** Is the way of a bullet from a to b clear, hazard h itself left aside? */
  clear(a, b, h) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz);
    if (d < 1e-4) return true;
    const hit = this.sim.world.raycast(a[0], a[1], a[2], dx / d, dy / d, dz / d, d - 0.02, 'bullet');
    return !hit || hit.hazard === h.k;
  }

  /** A bullet of soldier `by` ended on hazard h and takes amt of its strength. */
  hit(h, by, amt) { this.take(h, amt, by.id, GOODS.hiss); }
  /** Damage adds up and stays. When the strength is used up the hazard hisses for `fuse` s, to the account of soldier `by` (an id). Nothing changes a hazard that hisses or is gone. */
  take(h, amt, by, fuse) {
    if (h.at !== THERE) return;
    h.left -= amt;
    if (h.left > 0) return;
    h.at = HISS; h.by = by; h.until = this.sim.time + fuse;
    this.tell('hiss', h, { by, left: fuse });
  }
  /**
   * The hazards h's blast reaches, with the damage each takes: those that stand there within its reach with no solid
   * between the two middles. Hazards are no cover to one another, so a row goes off together.
   */
  others(h) {
    const world = this.sim.world, up = this.list.filter((o) => o.box && !o.box.off), out = [];
    for (const o of up) world.switchBox(o.box.i, false);
    for (const o of this.list) {
      if (o.at !== THERE) continue;
      const amt = blastAt(Math.hypot(o.x - h.x, o.y - h.y, o.z - h.z), h.full, h.reach);
      if (amt > 0 && world.los(h.x, h.y, h.z, o.x, o.y, o.z, 'bullet')) out.push([o, amt]);
    }
    for (const o of up) world.switchBox(o.box.i, true);
    return out;
  }
  /**
   * Hazard h goes off. It is gone: nothing to hit, to stand on or to stand behind. Whoever its blast reaches is hurt,
   * to the account of whoever broke it, and every hazard it reaches takes its damage too.
   */
  go(h) {
    const sim = this.sim, by = sim.ents.get(h.by) || null;      // gone from the match meanwhile: then it is nobody's
    h.at = GONE; h.until = sim.time + GOODS.back;
    if (h.box) sim.world.switchBox(h.box.i, false);
    const near = this.others(h), hit = reached(sim, h.c, h.full, h.reach);      // judged as things stand now, before anyone falls
    this.tell('blast', h, { by: h.by, hit: hit.map(([t, amt]) => [t.id, amt]) });      // said before the damage is done: a client throws whoever it kills away from the blast
    hurt(sim, hit, h.c, by, 'blast');
    for (const [o, amt] of near) this.take(o, amt, h.by, GOODS.chain);
  }
  /** Hazard h stands there again, whole. */
  back(h) {
    h.at = THERE; h.left = GOODS.strength; h.by = 0; h.until = 0;
    if (h.box) this.sim.world.switchBox(h.box.i, true);
  }
  /** A new match starts with all of them. */
  reset() {
    for (const h of this.list) this.back(h);
    this.sim.out.broadcast({ t: 'goods', ev: 'reset' });
  }
  /** Is a living soldier within GOODS.clear m of hazard h? */
  watched(h) {
    for (const e of this.sim.ents.values()) if (e.alive && Math.hypot(e.x - h.x, e.y - h.y, e.z - h.z) < GOODS.clear) return true;
    return false;
  }
  /** Once a sim tick while a match is played: what hisses goes off when its time is up, and what is gone comes back. */
  tick(now) {
    for (const h of this.list) {
      if (h.at === HISS) { if (now >= h.until - 1e-6) this.go(h); }
      else if (h.at === GONE && now >= h.until - 1e-6 && !this.watched(h)) { this.back(h); this.tell('back', h); }
    }
  }
}
