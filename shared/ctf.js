// Capture the flag: the two flags of a match, the rules they follow, and where each bot of a side is wanted.
// GameSim holds one Flags while its mode is 'ctf'. A client draws what state() and the 'flag' messages say.

/**
 * touch: how near a soldier's feet must come to a flag or to their own stand to take, return or capture, m.
 * back: seconds a dropped flag lies before it goes home by itself. caps: the captures that win a match.
 * guards: the share of a side's bots that stay by their own flag, within `post` m of its stand.
 * helpers: how many of a side's bots go for a flag that lies on the ground, or after whoever carries theirs.
 * dash: from this near a flag, m, a bot goes for it even with an enemy in sight; a bot that carries one always does.
 * push: an attacker this far along the way from its own stand to the enemy's, 0 to 1, stops for nobody either. Without
 * it the two sides fight in the middle and no bot ever reaches a flag.
 * escort: how near, m, a bot stays to a mate who carries the enemy's flag.
 * via: the chance that an attacking bot goes by way of a spot in the middle of the level, which spreads a side over the
 * lanes; lane: the part of the way from stand to stand, 0 to 1, that such a spot lies in.
 */
export const CTF = { touch: 1.4, back: 20, caps: 3, guards: 1 / 3, post: 11, helpers: 2, dash: 12, push: 0.5, escort: 7, via: 0.65, lane: [0.3, 0.7] };
export const HOME = 0, HELD = 1, DOWN = 2;      // where a flag is: on its stand, on a soldier's back, on the ground

const r2 = (v) => Math.round(v * 100) / 100;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Where something dropped at (x, y, z) comes to lie: there, on the floor of the grid under it; in the air or beside
 * the grid, where its carrier last stood on the grid (`stood`), or else on the nearest cell of that height. With
 * `fell` (it went off the level) only where the carrier last stood will do. null: nowhere.
 */
/** A walkable spot within r m of p, on p's floor: p itself when twelve tries find none. */
export function spotNear(nav, p, r) {
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * r, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (nav.walkable(x, z, p.y)) return { x, z, y: p.y }; }
  return { x: p.x, z: p.z, y: p.y };
}
export function restOn(nav, x, y, z, stood, fell = false) {
  const k = fell ? -1 : nav.cellAt(x, z, y, 0.6);
  if (k >= 0) return { x, y: nav.yOf(k), z };
  if (stood) return { x: stood.x, y: stood.y, z: stood.z };
  if (fell) return null;
  const n = nav.nearest(x, z, y);
  return n < 0 ? null : nav.center(n);
}

export class Flags {
  constructor(sim) {
    this.sim = sim;
    const flag = (team) => ({ team, home: { x: 0, y: 0, z: 0 }, x: 0, y: 0, z: 0, at: HOME, by: 0, until: 0, stood: null });      // stood: where its carrier last stood on the grid
    this.list = [null, flag(1), flag(2)];      // by team: 1 BLUE's flag, 2 RED's
    this.place();
  }
  /** Puts each side's stand where its base is in this match (GameSim.base), and its flag on it. A stand is [x, z] on the ground, or [x, z, y] on a floor of its own. */
  place() {
    const sim = this.sim, F = sim.level.flags, ground = sim.level.bounds.groundY || 0;
    for (const t of [1, 2]) { const s = F[sim.base(t)], f = this.list[t]; f.home = { x: s[0], y: s[2] ?? ground, z: s[1] }; this.home(f); }
  }
  /** Both flags as a client needs them: [where, carrier's id, x, y, z, and its stand's x, y, z] for BLUE's and for RED's. */
  state() { return [1, 2].map((t) => { const f = this.list[t]; return [f.at, f.by, r2(f.x), r2(f.y), r2(f.z), r2(f.home.x), r2(f.home.y), r2(f.home.z)]; }); }
  /** The id of the flag e carries (1 or 2), or 0. */
  carried(e) { for (const t of [1, 2]) { const f = this.list[t]; if (f.at === HELD && f.by === e.id) return t; } return 0; }
  /** Tells everyone what happened to a flag: ev is 'take', 'drop', 'back' (returned), 'cap' or 'reset'; by: who did it, 0 for nobody. */
  tell(f, ev, by, more) { this.sim.out.broadcast({ t: 'flag', f: f.team, ev, by, at: f.at, p: [r2(f.x), r2(f.y), r2(f.z)], ...more }); }
  home(f) { f.at = HOME; f.by = 0; f.stood = null; f.x = f.home.x; f.y = f.home.y; f.z = f.home.z; }
  reset() { for (const t of [1, 2]) { this.home(this.list[t]); this.tell(this.list[t], 'reset', 0); } }

  /** Once a sim tick while a match is played. */
  tick(now) {
    const sim = this.sim;
    for (const t of [1, 2]) {
      const f = this.list[t];
      if (f.at === HELD) {
        const c = sim.ents.get(f.by);
        if (c && c.alive) {
          f.x = c.x; f.y = c.y; f.z = c.z;
          const k = c.grounded === false ? -1 : sim.nav.cellAt(c.x, c.z, c.y);      // a bot in the air stands nowhere; a player's own browser moves them, and the grid says whether there is floor
          if (k >= 0) f.stood = { x: c.x, y: sim.nav.yOf(k), z: c.z };
        } else this.drop(f, c, now);                             // the carrier fell or left the match
      } else if (f.at === DOWN && now >= f.until) { this.home(f); this.tell(f, 'back', 0); }
    }
    for (const e of sim.ents.values()) {
      if (!e.alive || !e.team) continue;
      for (const t of [1, 2]) {
        const f = this.list[t];
        if (f.at === HELD || far(e, f) > CTF.touch || Math.abs(e.y - f.y) > 1.6) continue;
        if (e.team !== f.team) { f.at = HELD; f.by = e.id; this.tell(f, 'take', e.id); }
        else if (f.at === DOWN) { this.home(f); this.tell(f, 'back', e.id); }
        else {                                               // at their own stand, their flag on it: a capture if they carry the other one
          const o = this.list[3 - t];
          if (o.at !== HELD || o.by !== e.id) continue;
          this.home(o); e.caps++; sim.teamScore[e.team]++;
          this.tell(o, 'cap', e.id, { ts: sim.teamScore, c: e.caps });
          if (sim.teamScore[e.team] >= sim.opts.scoreLimit) { sim.endMatch(); return; }
        }
      }
    }
  }
  /**
   * The flag falls where its carrier c did, on the floor c stood on. Into the sea: straight home. In the air, or on a
   * spot bots cannot walk to: where the carrier last stood on the grid, or else the nearest cell of that height.
   */
  drop(f, c, now) {
    const sim = this.sim, nav = sim.nav, by = c ? c.id : f.by;
    if (c) { f.x = c.x; f.y = c.y; f.z = c.z; }
    if (c && c.y < sim.world.killY + 1) { this.home(f); this.tell(f, 'back', 0); return; }
    const p = restOn(nav, f.x, f.y, f.z, f.stood);
    if (!p) { this.home(f); this.tell(f, 'back', 0); return; }
    f.x = p.x; f.y = p.y; f.z = p.z;
    f.at = DOWN; f.by = 0; f.stood = null; f.until = now + CTF.back;
    this.tell(f, 'drop', by);
  }

  // ------------------------------------------------------------------ bots
  near(p, r) { return spotNear(this.sim.nav, p, r); }
  /**
   * Where bot e is wanted now: { key, x, z, press, run } to go there (press: also with an enemy in sight; run: at a
   * sprint all the way), or { key, patrol: {x, z}, r } to walk about near a spot. `key` names the job; when it changes
   * the bot plans anew.
   */
  order(e) {
    const sim = this.sim, ai = e.ai, own = this.list[e.team], their = this.list[3 - e.team];
    const go = (key, p, press = false, run = true) => ({ key, x: p.x, z: p.z, y: p.y, press, run });      // y: the floor it is on
    if (their.at === HELD && their.by === e.id) return go('home', own.home, true);
    const mates = []; for (const o of sim.ents.values()) if (o.bot && o.team === e.team) mates.push(o);
    /** How many mates are nearer to p than e is. */
    const ahead = (p) => { const d = far(e, p); let n = 0; for (const o of mates) if (o !== e && o.alive && far(o, p) < d) n++; return n; };
    if (own.at === DOWN && ahead(own) < CTF.helpers) return go('save', own, far(e, own) < CTF.dash);
    if (their.at === DOWN && ahead(their) < CTF.helpers) return go('grab', their, far(e, their) < CTF.dash);
    const guard = mates.indexOf(e) < Math.floor((mates.length + 1) * CTF.guards);
    if (own.at === HELD && (guard || ahead(own) < CTF.helpers)) return go('chase', own);
    if (guard) return { key: 'guard', patrol: own.home, r: CTF.post };
    if (their.at === HELD) return far(e, their) > CTF.escort ? go('escort', their) : { key: 'beside', patrol: their, r: CTF.escort * 0.6 };
    // to their flag, perhaps by way of a spot in the middle of the level that this bot chose when it came in
    if (ai.via === undefined) {
      ai.via = null;
      if (Math.random() < CTF.via) for (let i = 0; i < 12 && !ai.via; i++) {
        const p = sim.nav.randomPoint(), ax = their.home.x - own.home.x, az = their.home.z - own.home.z, t = ((p.x - own.home.x) * ax + (p.z - own.home.z) * az) / (ax * ax + az * az);
        if (t > CTF.lane[0] && t < CTF.lane[1]) ai.via = p;
      }
    }
    if (ai.via && far(e, ai.via) < 6) ai.via = null;
    if (ai.via) return go('via', ai.via, false, false);
    const ax = their.home.x - own.home.x, az = their.home.z - own.home.z, t = ((e.x - own.home.x) * ax + (e.z - own.home.z) * az) / (ax * ax + az * az);
    const push = t > CTF.push || far(e, their.home) < CTF.dash;      // deep on their side it stops for nobody
    return go('attack', their.home, push, push);
  }
}
