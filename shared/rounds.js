// Rounds: a match of two sides in which a life lasts a round. Built once, for Sabotage (shared/sabotage.js), which
// adds a charge and two sites, and for One life (shared/onelife.js), team deathmatch with nothing added. GameSim
// holds one of the two as `rounds`; a client draws what state() and the 'sab' messages say (the message keeps the
// name of the mode it was first written for).
//
// A mode's own table says: win, the rounds that win a match; half, after this many rounds the sides swap bases;
// rounds, the most a match has, where a round can be drawn (none: it is played until a side has `win`); freeze, s at
// a round's start in which nobody moves or fires; over, s between a round's end and the next round.
import { crewFor } from './crews.js';

export const FREEZE = 'freeze', LIVE = 'live', OVER = 'over';

export class Rounds {
  /** rules: the mode's table; time: s a round lasts in this match. */
  constructor(sim, rules, time) { this.sim = sim; this.rules = rules; this.time = time; }
  /** A new match: no rounds won, the bases as built, round 1 begins. */
  reset(tell = true) {
    this.round = 0; this.won = [0, 0, 0];
    this.sim.swapped = false;                               // a match passes the half once and ends with the bases swapped: the next starts as the level is built
    this.fresh();
    this.begin(tell);
  }
  get live() { return this.stage === LIVE; }
  get frozen() { return this.stage === FREEZE; }
  alive(team) { let n = 0; for (const e of this.sim.ents.values()) if (e.alive && e.team === team) n++; return n; }
  /** What every mode of rounds tells a client; a mode's state() adds its own. */
  base() { return { round: this.round, stage: this.stage, left: Math.max(0, Math.ceil(this.left)), time: this.time, won: this.won.slice(1), win: this.rules.win }; }
  tell(ev, more) { this.sim.out.broadcast({ t: 'sab', ev, ...this.state(), ...more }); }

  // what a mode adds, each a no-op here
  fresh() {}                                                // a new match
  opening() {}                                              // a round begins: before the sides are evened and placed
  placed() {}                                               // everyone stands at their base
  waiting() {}                                              // once a tick while a round has not started
  closing() {}                                              // a round is decided
  leaves() {}                                               // a soldier leaves the match
  /** After the half the sides swap bases. */
  swap() { this.sim.swapped = !this.sim.swapped; }

  /** A round begins: the sides are evened, and everyone stands at their base with full health. */
  begin(tell = true) {
    const sim = this.sim;
    this.round++; this.stage = FREEZE; this.until = sim.time + this.rules.freeze; this.left = this.time; this.why = '';
    if (this.round === this.rules.half + 1) this.swap();
    if (sim.humans() > 0 || sim.opts.selfPlay) sim.balanceBots(0);      // bots fill up to the room's fill, as in every mode once someone plays (selfPlay: a check's match of bots alone)
    this.opening();
    this.even();
    for (const e of sim.ents.values()) { e.alive = false; e.wait = false; }      // everyone leaves the floor first, then is placed again
    for (const e of sim.ents.values()) sim.spawn(e);
    this.placed();
    if (tell) this.tell('round');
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
  /** The round is over: the side that won it (0: a drawn round, nobody's), and why, in words a player reads. */
  end(team, why) {
    const sim = this.sim, R = this.rules;
    this.stage = OVER; this.until = sim.time + R.over; this.why = why; this.closing();
    if (team) { this.won[team]++; sim.teamScore[team] = this.won[team]; }
    this.tell('over', { winner: team, why });
    if ((team && this.won[team] >= R.win) || (R.rounds && this.round >= R.rounds)) sim.endMatch();
  }
  /** The freeze before a round and the pause after it. True while the round runs: then the mode's own rules go on. */
  running(now) {
    if (this.stage === FREEZE) {
      this.waiting();
      if (now >= this.until && this.alive(1) && this.alive(2)) { this.stage = LIVE; this.tell('live'); }      // a round does not start against nobody: it waits for a soldier on each side
      return false;
    }
    if (this.stage === OVER) { if (now >= this.until && this.sim.phase === 'play') this.begin(); return false; }
    return true;
  }
  /** Once a second, what the clock says: a client's own runs on between. */
  clock() { const sim = this.sim; if (sim.tickN % 20 === 0) sim.out.broadcast({ t: 'sab', ev: 'clock', left: Math.max(0, Math.ceil(this.left)), stage: this.stage }); }
}
