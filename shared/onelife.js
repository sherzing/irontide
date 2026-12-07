// One life: team deathmatch in rounds, as a setting (docs/sdlc/elimination/spec.md). Who goes down stays down until
// the next round; the side that still stands has the round. Nothing but the rounds of shared/rounds.js and how one
// ends: no charge, no sites, no jobs. GameSim holds one while its mode is 'tdm' and the match was opened with the
// setting; a client draws what state() and the 'sab' messages say, as it does for Sabotage.
import { Rounds } from './rounds.js';

/**
 * win, half, freeze, over: as in every mode of rounds (shared/rounds.js). rounds: a round can be drawn, so a match has
 * this many at the most, and then the side with more of them has it. round: s a round lasts when a room asks for
 * nothing (it may ask for least..most). show: in a round's last so many s every soldier still up is on everyone's
 * compass, and bots go for the nearest: nobody hides it out.
 */
export const ONE = { win: 6, half: 5, rounds: 11, freeze: 3, over: 5, round: 180, least: 180, most: 360, show: 30 };
/** The round time a room asked for, in s: within least..most, the setting's own when it asked for none. */
export const oneLifeTime = (asked) => (Number.isFinite(+asked) && asked !== null && asked !== '' && +asked > 0 ? Math.max(ONE.least, Math.min(ONE.most, Math.round(+asked))) : ONE.round);
const NAMES = ['', 'BLUE', 'RED'];

export class OneLife extends Rounds {
  constructor(sim) { super(sim, ONE, oneLifeTime(sim.opts.round)); this.shown = false; this.reset(false); }
  opening() { this.shown = false; }
  /** What a client needs: the rounds, and `one` for a match without a charge. shown: everyone still up is on the compass. */
  state() { return { ...this.base(), one: 1, shown: this.shown ? 1 : 0, attack: 0, sites: [], charge: [0, 0, 0, 0, 0, ''], act: [0, '', 0] }; }
  /**
   * Where bot e is wanted in the last seconds of a round: at the nearest soldier of the other side who is still up,
   * wherever they are. Before that the bots have no orders and fight as in team deathmatch (see `orders`).
   */
  order(e) {
    let best = null, bd = Infinity;
    for (const o of this.sim.ents.values()) { if (!o.alive || o.team === e.team) continue; const d = Math.hypot(o.x - e.x, o.z - e.z) + Math.abs(o.y - e.y) * 2; if (d < bd) { bd = d; best = o; } }
    if (!best) return { key: 'none', x: e.x, z: e.z, y: e.y, press: false, run: false, keep: false, use: null };      // nobody left to go for: the round ends this tick
    return { key: 'hunt' + best.id, x: best.x, z: best.z, y: best.y, press: false, run: true, keep: false, use: null };
  }
  /** Do the bots take orders now: only once everyone is shown. */
  get orders() { return this.shown && this.live; }
  /** Once a sim tick while a match is played. */
  tick(now, dt) {
    if (!this.running(now)) return;
    this.left -= dt;
    const a = this.alive(1), b = this.alive(2);
    if (a === 0 && b === 0) return this.end(0, 'The last of both sides went down together. A drawn round.');
    if (a === 0 || b === 0) return this.end(a ? 1 : 2, `Every soldier of ${NAMES[a ? 2 : 1]} is down.`);
    if (this.left <= 0) return this.end(a === b ? 0 : a > b ? 1 : 2, a === b ? `Time. ${a} left on each side: a drawn round.` : `Time. BLUE has ${a} left, RED ${b}.`);
    if (!this.shown && this.left <= ONE.show) { this.shown = true; this.tell('show'); }
    this.clock();
  }
}
