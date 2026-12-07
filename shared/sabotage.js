// Sabotage (plant and defuse): the rounds of a match, the charge, the two sites, and how a round ends
// (docs/sdlc/plant-and-defuse/spec.md). GameSim holds one Sabotage while its mode is 'sab'; a client draws what
// state() and the 'sab' messages say. The mode's name is kept for now and may change: NAME is the one place it is
// written for a player to read.
import { PLAYER } from './collision.js';
import { crewFor } from './crews.js';
import { restOn, spotNear } from './ctf.js';
import { blast } from './blast.js';

export const NAME = 'Sabotage';
/**
 * win: the rounds that win a match; half: after this many rounds the sides swap jobs and bases.
 * freeze: s at a round's start in which nobody moves or fires; round: s a round lasts when a room asks for nothing
 * (it may ask for least..most); over: s between a round's end and the next round.
 * site: m, the radius of a site; set: s to hold Interact to set the charge; fuse: s from set to blast.
 * disarm: s to hold Interact to disarm; reach: how near the charge a defender must be for it, m.
 * touch: how near an attacker's feet must come to a charge that lies on the ground to pick it up, m.
 * kill, hurt: the blast does 100 damage within `kill` m and nothing beyond `hurt` m.
 */
export const SAB = { win: 6, half: 5, freeze: 3, round: 240, least: 60, most: 360, over: 5, site: 3, set: 3.5, fuse: 40, disarm: 6, reach: 1.2, touch: 1.4, kill: 8, hurt: 14 };
export const HELD = 1, DOWN = 2, SET = 3, GONE = 0;      // the charge: on a soldier, on the ground, set at a site, or no more (gone off, or disarmed)
export const FREEZE = 'freeze', LIVE = 'live', OVER = 'over';

const r2 = (v) => Math.round(v * 100) / 100;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/**
 * How the bots play it. calm: a bot sets or disarms while no enemy within this many m is in its sight. push: within this many m of its site the carrier runs; before, it lets the others go ahead. lead: m from the site at which an attacker stops running for it and walks about it within
 * `about` m; helpers: how many attackers go for a charge that lies on the ground; rethink: s between two looks at which
 * site to go for; turn: the other site must be this much further from where defenders were seen, m, and the charge at
 * least `committed` m from the site planned, for the plan to change (once a round). spot: the carrier sets within this
 * many m of the site's middle. watch: an attacker holds a set charge from a place this far from it, m, that sees it.
 * post: a defender walks about its site within this many m, and about a set charge within `cover` m.
 * late: a defender who would not get the disarm done with this many s to spare stops for nobody.
 */
export const SAB_BOTS = { calm: 16, push: 14, lead: 9, about: 8, helpers: 2, rethink: 2, turn: 10, committed: 12, spot: 1.6, watch: [5, 11], post: 8, cover: 7, late: 4 };
/** The round time a room asked for, in s: within least..most, the mode's own when it asked for none. */
export const roundTime = (asked) => (Number.isFinite(+asked) && asked !== null && asked !== '' && +asked > 0 ? Math.max(SAB.least, Math.min(SAB.most, Math.round(+asked))) : SAB.round);

export class Sabotage {
  constructor(sim) {
    this.sim = sim;
    const ground = sim.level.bounds.groundY || 0;
    this.sites = sim.level.sites.map((s, i) => ({ id: s.id || 'AB'[i], x: s.x, y: s.y ?? ground, z: s.z }));
    this.time = roundTime(sim.opts.round);
    this.reset(false);
  }
  /** A new match: no rounds won, BLUE attacks, round 1 begins. */
  reset(tell = true) {
    this.round = 0; this.attack = 1; this.won = [0, 0, 0];
    // The sites lie by base 2, so whoever attacks starts at base 1: BLUE at the bases as built. A match passes the half
    // once and ends with the bases swapped; left so, the next one would start the attackers beside the sites.
    this.sim.swapped = false;
    this.charge = { at: GONE, by: 0, x: 0, y: 0, z: 0, site: '', stood: null, setBy: 0 };
    this.act = { who: 0, kind: '', t: 0 }; this.sentP = -1;
    this.begin(tell);
  }
  get live() { return this.stage === LIVE; }
  get frozen() { return this.stage === FREEZE; }
  defend() { return 3 - this.attack; }
  /** What a client needs to draw the mode: see the 'sab' message. */
  state() {
    const c = this.charge, a = this.act;
    return { round: this.round, attack: this.attack, stage: this.stage, left: Math.max(0, Math.ceil(this.left)), time: this.time, won: this.won.slice(1), win: SAB.win,
      sites: this.sites.map((s) => [s.id, r2(s.x), r2(s.y), r2(s.z)]), charge: [c.at, c.by, r2(c.x), r2(c.y), r2(c.z), c.site], act: [a.who, a.kind, r2(this.progress())] };
  }
  tell(ev, more) { this.sim.out.broadcast({ t: 'sab', ev, ...this.state(), ...more }); }
  progress() { const a = this.act; return a.who ? Math.min(1, a.t / (a.kind === 'set' ? SAB.set : SAB.disarm)) : 0; }
  alive(team) { let n = 0; for (const e of this.sim.ents.values()) if (e.alive && e.team === team) n++; return n; }

  /** A round begins: the sides are evened, everyone stands at their base with full health, and one attacker has the charge. */
  begin(tell = true) {
    const sim = this.sim;
    this.round++; this.stage = FREEZE; this.until = sim.time + SAB.freeze; this.left = this.time; this.why = '';
    this.act = { who: 0, kind: '', t: 0 };
    if (this.round === SAB.half + 1) { this.attack = 3 - this.attack; sim.swapped = !sim.swapped; }      // the sides swap jobs and bases
    if (sim.humans() > 0 || sim.opts.selfPlay) sim.balanceBots(0);      // bots fill up to the room's fill, as in every mode once someone plays (selfPlay: a check's match of bots alone)
    this.plan = { site: (Math.random() * this.sites.length) | 0, spot: null, at: 0, turned: false };      // the attackers' bots: the site they go for
    this.even();
    for (const e of sim.ents.values()) { e.alive = false; e.wait = false; }      // everyone leaves the floor first, then is placed again
    for (const e of sim.ents.values()) sim.spawn(e);
    this.charge.site = ''; this.charge.stood = null; this.charge.setBy = 0; this.charge.at = GONE; this.charge.by = 0;
    this.hand(false);
    if (tell) this.tell('round');
  }
  /** The charge goes to an attacker who is in the round, a player before a bot. With nobody to take it there is none yet. */
  hand(tell = true) {
    const side = [...this.sim.ents.values()].filter((e) => e.alive && e.team === this.attack), pick = (list) => list[(Math.random() * list.length) | 0];
    const carrier = pick(side.filter((e) => !e.bot)) || pick(side), c = this.charge;
    c.at = carrier ? HELD : GONE; c.by = carrier ? carrier.id : 0;
    if (carrier) { c.x = carrier.x; c.y = carrier.y; c.z = carrier.z; if (tell) this.tell('take', { by: carrier.id }); }
  }
  /** Before a round: a side with two or more soldiers over the other gives one up, a bot before a player, the newest first. */
  even() {
    const sim = this.sim, of = (t) => [...sim.ents.values()].filter((e) => e.team === t);
    for (let guard = 0; guard < 64; guard++) {
      const a = of(1), b = of(2); if (Math.abs(a.length - b.length) < 2) return;
      const from = a.length > b.length ? a : b, to = a.length > b.length ? 2 : 1;
      const e = from.filter((x) => x.bot).pop() || from.pop();
      e.team = to; e.crew = crewFor(to, e.look);
      sim.out.broadcast({ t: 'side', id: e.id, team: e.team, crew: e.crew });
    }
  }
  /** The charge falls where its carrier c stood, as a dropped flag does: on the grid, or where they last stood on it. */
  drop(c) {
    const ch = this.charge, nav = this.sim.nav;
    if (c) { ch.x = c.x; ch.y = c.y; ch.z = c.z; }
    const fell = c && c.y < this.sim.world.killY + 1;      // off the level: it lies where they last stood
    const p = restOn(nav, ch.x, ch.y, ch.z, ch.stood, fell) || (fell && nav.nearest(ch.x, ch.z) >= 0 ? nav.center(nav.nearest(ch.x, ch.z)) : null);
    if (p) { ch.x = p.x; ch.y = p.y; ch.z = p.z; }
    ch.at = DOWN; ch.by = 0; ch.stood = null;
    if (this.act.kind === 'set') this.act = { who: 0, kind: '', t: 0 };
    this.tell('drop', { by: c ? c.id : 0 });
  }
  /** A soldier leaves the match (a player, or a bot taken out for one): the charge they carried lies where they stood. */
  leaves(e) { if (this.charge.at === HELD && this.charge.by === e.id && !this.frozen) this.drop(e); if (this.act.who === e.id) this.act = { who: 0, kind: '', t: 0 }; }      // before a round has started it is handed on instead (tick)
  /** The round is over: the side that won it, and why, in words a player reads. */
  end(team, why) {
    const sim = this.sim;
    this.stage = OVER; this.until = sim.time + SAB.over; this.why = why; this.act = { who: 0, kind: '', t: 0 };
    this.won[team]++; sim.teamScore[team] = this.won[team];
    this.tell('over', { winner: team, why });
    if (this.won[team] >= SAB.win) sim.endMatch();
  }

  // ------------------------------------------------------------------ bots
  near(p, r) { return spotNear(this.sim.nav, p, r); }
  /** A place SAB_BOTS.watch m from p that sees it, for a bot that holds it; one near it when sixteen tries find none. */
  watch(p) {
    const nav = this.sim.nav, world = this.sim.world, [lo, hi] = SAB_BOTS.watch;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.2832, d = lo + Math.random() * (hi - lo), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      if (nav.walkable(x, z, p.y) && world.los(x, p.y + PLAYER.eye, z, p.x, p.y + 0.3, p.z)) return { x, y: p.y, z };
    }
    return this.near(p, lo);
  }
  /**
   * The site the attackers' bots go for. A player who carries the charge leads: it is the site they are nearer to.
   * With a bot carrying, it is the one chosen at the round's start, changed once for the further one from where
   * defenders were last seen, while the charge is still far from the first.
   */
  target() {
    const sim = this.sim, p = this.plan, now = sim.time, B = SAB_BOTS;
    if (now < p.at || this.sites.length < 2) return this.sites[p.site];
    p.at = now + B.rethink;
    const c = this.charge.at === HELD ? sim.ents.get(this.charge.by) : null, other = 1 - p.site;
    let want = p.site;
    if (c && !c.bot) { if (far(c, this.sites[other]) < far(c, this.sites[p.site]) - B.about) want = other; }
    else if (!p.turned) {
      let n = 0, sx = 0, sz = 0;
      for (const e of sim.ents.values()) { const ai = e.ai; if (!ai || !e.alive || e.team !== this.attack || !ai.lastSeen || now - ai.seenAt > 10) continue; n++; sx += ai.lastSeen.x; sz += ai.lastSeen.z; }
      const m = n ? { x: sx / n, z: sz / n } : null;
      if (m && far(m, this.sites[other]) > far(m, this.sites[p.site]) + B.turn && far(c || this.charge, this.sites[p.site]) > B.committed) { want = other; p.turned = true; }
    }
    if (want !== p.site) { p.site = want; p.spot = null; }
    return this.sites[p.site];
  }
  /**
   * Where bot e is wanted now, as Flags.order says it for capture the flag, and besides: `keep` (it does not leave its
   * way to look where it last saw someone) and `use: { x, z, r }` (within r m of that spot it stands and holds Interact).
   * Attackers: the carrier makes for a site and sets, the others go ahead of it; a charge on the ground is fetched;
   * a set charge is held from places that see it. Defenders: half at each site; to a set charge, all of them, and the
   * nearest disarms.
   */
  order(e) {
    const sim = this.sim, ch = this.charge, ai = e.ai, B = SAB_BOTS;
    const go = (key, p, o = {}) => ({ key, x: p.x, z: p.z, y: p.y, press: !!o.press, run: o.run !== false, keep: !!o.keep, use: o.use || null });
    const about = (key, p, r) => ({ key, patrol: { x: p.x, y: p.y, z: p.z }, r, stay: true });      // stay: in a fight it does not leave the place for someone far off
    const side = []; for (const o of sim.ents.values()) if (o.bot && o.team === e.team) side.push(o);
    /** How many living mates are nearer to p than e is. */
    const ahead = (p) => { const d = far(e, p); let n = 0; for (const o of side) if (o !== e && o.alive && far(o, p) < d) n++; return n; };
    if (e.team === this.attack) {
      if (ch.at === SET) {
        if (ai.hold?.round !== this.round) ai.hold = { round: this.round, ...this.watch(ch) };
        return far(e, ai.hold) > 2.5 ? go('hold', ai.hold) : about('held', ai.hold, 1.5);
      }
      const site = this.target();
      if (ch.at === HELD && ch.by === e.id) {
        const p = this.plan; if (!p.spot) p.spot = this.near(site, B.spot);
        return go('carry' + site.id, p.spot, { run: far(e, site) < B.push, keep: true, press: true, use: { x: p.spot.x, z: p.spot.z, r: 0.8, calm: B.calm } });      // it stops for nobody, lets the others go ahead, and sets when no enemy near it is in its sight
      }
      if (ch.at === DOWN && ahead(ch) < B.helpers) return go('fetch', ch, { press: far(e, ch) < 8, keep: true });
      return far(e, site) > B.lead ? go('lead' + site.id, site) : about('about' + site.id, site, B.about);
    }
    if (ch.at === SET) {
      const other = this.act.kind === 'disarm' && this.act.who !== e.id;      // someone has started: a second adds nothing
      if (!other && ahead(ch) === 0) { const late = this.left < SAB.disarm + far(e, ch) / 4 + B.late; return go('disarm', ch, { keep: true, press: late, use: { x: ch.x, z: ch.z, r: SAB.reach - 0.15, calm: B.calm, rush: late } }); }
      return far(e, ch) > B.cover + 2 ? go('back', ch) : about('cover', ch, B.cover);
    }
    const mine = this.sites[(side.indexOf(e) + this.round) % this.sites.length];      // half at each site, the other half next round
    return far(e, mine) > B.post + 2 ? go('to' + mine.id, mine) : about('at' + mine.id, mine, B.post);
  }

  /** Once a sim tick while a match is played. */
  tick(now, dt) {
    const sim = this.sim, ch = this.charge;
    if (this.stage === FREEZE) {
      // Soldiers come and go while a round has not started (a bot makes room for a player who joins): the charge is with an
      // attacker who is there, and with a player as soon as the attackers have one.
      const holder = ch.at === HELD ? sim.ents.get(ch.by) : null, fits = holder && holder.alive && holder.team === this.attack;
      if (!fits || (holder.bot && [...sim.ents.values()].some((e) => e.alive && !e.bot && e.team === this.attack))) this.hand();
      if (now >= this.until && this.alive(1) && this.alive(2)) { this.stage = LIVE; this.tell('live'); }      // a round does not start against nobody: it waits for a soldier on each side
      return;
    }
    if (this.stage === OVER) { if (now >= this.until && sim.phase === 'play') this.begin(); return; }

    // ---- the charge
    if (ch.at === HELD) {
      const c = sim.ents.get(ch.by);
      if (c && c.alive) {
        ch.x = c.x; ch.y = c.y; ch.z = c.z;
        const k = c.grounded === false ? -1 : sim.nav.cellAt(c.x, c.z, c.y);
        if (k >= 0) ch.stood = { x: c.x, y: sim.nav.yOf(k), z: c.z };
      } else this.drop(c);
    }
    if (ch.at === DOWN) for (const e of sim.ents.values()) {
      if (!e.alive || e.team !== this.attack || Math.hypot(e.x - ch.x, e.z - ch.z) > SAB.touch || Math.abs(e.y - ch.y) > 1.6) continue;
      ch.at = HELD; ch.by = e.id; this.tell('take', { by: e.id }); break;
    }
    // ---- setting and disarming: Interact held, standing still enough to count, not firing
    const a = this.act, busy = (e) => e && e.alive && e.use && now - (e.firedAt ?? -9) > 0.11;
    if (ch.at === HELD) {
      const c = sim.ents.get(ch.by), site = c && this.sites.find((s) => Math.hypot(c.x - s.x, c.z - s.z) <= SAB.site && Math.abs(c.y - s.y) < 0.3);      // on the ground inside a site: not on a crate that stands in it
      if (busy(c) && site) {
        if (a.who !== c.id || a.kind !== 'set') { a.who = c.id; a.kind = 'set'; a.t = 0; }
        a.t += dt;
        if (a.t >= SAB.set) {
          ch.at = SET; ch.by = 0; ch.site = site.id; ch.setBy = c.id; ch.x = c.x; ch.y = site.y; ch.z = c.z; c.sets = (c.sets || 0) + 1;
          this.left = SAB.fuse; this.act = { who: 0, kind: '', t: 0 };
          this.tell('set', { by: c.id });
        }
      } else if (a.kind === 'set') this.act = { who: 0, kind: '', t: 0 };      // let go, left the circle, fired or went down: the next try starts from nothing
    } else if (ch.at === SET) {
      const near = (e) => e.team === this.defend() && busy(e) && Math.hypot(e.x - ch.x, e.z - ch.z) <= SAB.reach && Math.abs(e.y - ch.y) < 1.5;
      let who = a.kind === 'disarm' ? sim.ents.get(a.who) : null;
      if (!who || !near(who)) { who = null; for (const e of sim.ents.values()) if (near(e)) { who = e; break; } this.act = who ? { who: who.id, kind: 'disarm', t: 0 } : { who: 0, kind: '', t: 0 }; }      // only the first to start counts; a second adds nothing
      if (who) {
        this.act.t += dt;
        if (this.act.t >= SAB.disarm) { ch.at = GONE; who.disarms = (who.disarms || 0) + 1; this.tell('disarm', { by: who.id }); return this.end(this.defend(), 'The charge was disarmed.'); }
      }
    }
    const p = Math.round(this.progress() * 20);
    if (p !== this.sentP) { this.sentP = p; sim.out.broadcast({ t: 'sabp', who: this.act.who, kind: this.act.kind, p: r2(this.progress()) }); }

    // ---- the clock: the round's, or once the charge is set, the fuse
    this.left -= dt;
    if (ch.at === SET && this.left <= 0) {
      ch.at = GONE;
      const by = sim.ents.get(ch.setBy) || null, hit = blast(sim, [ch.x, ch.y + 0.3, ch.z], SAB.kill, SAB.hurt, by, 'charge');
      this.tell('blast', { hit: hit.map(([t, amt]) => [t.id, amt]) });
      return this.end(this.attack, 'The charge went off.');
    }
    // ---- how a round ends otherwise, the first that holds
    const set = ch.at === SET, att = this.alive(this.attack), def = this.alive(this.defend());
    if (!set && att === 0) return this.end(this.defend(), def === 0 ? 'The last of both sides went down together, and no charge was set.' : 'Every attacker is down.');
    if (def === 0) return this.end(this.attack, 'Every defender is down.');
    if (!set && this.left <= 0) return this.end(this.defend(), 'Time ran out with no charge set.');
    if (sim.tickN % 20 === 0) sim.out.broadcast({ t: 'sab', ev: 'clock', left: Math.max(0, Math.ceil(this.left)), stage: this.stage });
  }
}
