// The shot record of the trace (trace.js, the option "Trace pauses and shots"): one line for every pull of the trigger,
// with where the shooter stood and looked, what the shot did, and where the soldier nearest the aim stood on this
// screen. For a shot that passed an enemy the line names the reason:
//   spread   the aim was on him, the bullet's spread took it past
//   cover    something stopped the bullet on its way to him: what, and how far in front of him
//   beside   the aim itself was beside him: by how many centimetres, and how many pixels that is as the picture is drawn
// A hit the game's rules took back (GameSim.odd in shared/sim.js) gets a line of its own with what both sides had. That
// one is for the solo modes; in multiplayer the server knows, and writes it to the same log (server/index.js).
// With dangerous goods a shot that lands on a hazard says so, and a blast that hurts or kills the player gets a line
// that names what went off and who broke it.
// Places are metres in the level's frame, as `node scripts/level-map.mjs` draws it: an eye for "from", feet for a
// soldier. The view is yaw/pitch in degrees. Every 10 s, with the frame rate, a line sums up the shots since the last.
import * as THREE from 'three';
import { WEAPONS } from '../../shared/weapons.js';

const NEAR = 0.5;       // m: an enemy the aim passes nearer than this was shot at
const WIDE = 2;         // m: how far past him a bullet is still measured
const EDGE = 1.5;       // m: cover this near in front of him is worth a note on the screen (further off he was plainly hidden)
const SHOW = 0.3;       // s between two notes on the screen: a burst is one note
const CROSS = 1;        // m/s across the line of the aim from which a soldier is said to cross it

const deg = 180 / Math.PI, r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const at = (x, y, z) => `${r2(x)},${r2(y)},${r2(z)}`, cm = (m) => `${Math.round(m * 100)} cm`;
const turn = (rad) => Math.round((((rad * deg) % 360) + 360) % 360);
const _aim = new THREE.Vector3(), _d = new THREE.Vector3(), _mid = new THREE.Vector3();
const PART = { head: 'head', body: 'body', legs: 'arms or legs' };      // a hit volume's zone in words: arms count as legs (HIT in characters.js)
const none = () => ({ shots: 0, hit: 0, head: 0, spread: 0, cover: 0, beside: 0, wild: 0, back: 0, late: 0, hazard: 0 });

export class ShotLog {
  constructor(game, trace) { this.game = game; this.trace = trace; this.n = none(); this.shownAt = 0; }
  reset() { this.n = none(); }
  name(id) { return String(this.game.roster.get(id)?.name || `#${id}`).slice(0, 16); }
  /** Where the player stands and looks, for any line of the trace: "x,y,z looking yaw°/pitch°". */
  place() { const me = this.game.me; return me?.pos ? `${at(me.pos.x, me.pos.y, me.pos.z)} looking ${turn(me.yaw)}°/${Math.round(me.pitch * deg)}°` : ''; }
  soldier(c) { return `he at ${at(c.pos.x, c.pos.y, c.pos.z)}, ${c.speed > 0.3 ? `moving ${r1(c.speed)} m/s` : 'standing'}${c.flags & 1 ? ', crouched' : ''}`; }

  /**
   * Where a line from `o` along `dir` passes a soldier who walks across it, `t` m out: m ahead of his middle (behind
   * him: negative), his speed across the line, and that distance as ms of his way. null where he stands, or walks
   * along the line: under CROSS m/s across. A shot that trails every crossing soldier by the same few ms is late
   * (a screen and a browser show a frame some 30 to 50 ms after it is drawn); misses on both sides are the hand.
   */
  across(c, o, dir, t) {
    const h = Math.hypot(dir.x, dir.z); if (h < 0.2) return null;             // a line nearly straight up or down
    const rx = -dir.z / h, rz = dir.x / h, v = c.vx * rx + c.vz * rz;          // level and to the right of the line: his speed that way
    if (Math.abs(v) < CROSS) return null;
    const mid = c.middle(_mid), lead = ((o.x + dir.x * t - mid.x) * rx + (o.z + dir.z * t - mid.z) * rz) * Math.sign(v);      // from his chest: a runner's is ahead of his feet
    return { lead: r2(lead), cross: r1(Math.abs(v)), leadMs: Math.round(lead / Math.abs(v) * 1000),
      text: `aim ${Math.abs(lead) < 0.005 ? 'on' : `${cm(Math.abs(lead))} ${lead < 0 ? 'behind' : 'ahead of'}`} his middle (${Math.round(Math.abs(lead) / Math.abs(v) * 1000)} ms at ${r1(Math.abs(v))} m/s across)` };
  }

  /**
   * One pull of the trigger. id: the weapon; o: the eye; cam: the camera it was fired through; pellets: [dx, dy, dz, how
   * far it flew, what stopped it, the hazard it ended on or -1] for each; hits: [target, zone, pellet] as the server gets them; spread: the cone's
   * half angle; st: the stance spreadOf judged; speed: the player's, m/s; press: ms since the button was pressed, for
   * the first round of a pull (null: a later round, or no button).
   */
  shot(id, o, cam, pellets, hits, spread, st, speed, press = null) {
    const g = this.game, me = g.me, w = WEAPONS[id], n = this.n, now = performance.now() / 1000;
    _aim.set(0, 0, -1).applyQuaternion(cam.quaternion);
    const head = `${id} from ${at(o.x, o.y, o.z)} looking ${turn(me.yaw)}°/${Math.round(me.pitch * deg)}°`;
    const stance = `${st.ads > 0.5 ? 'sights up' : 'from the hip'}, ${speed < 0.3 ? 'standing' : `moving ${r1(speed)} m/s`}${st.crouch ? ', crouched' : ''}${st.rested ? ', rested' : ''}${st.air ? ', in the air' : ''}, spread ${r2(spread * deg)}°${press != null ? ` | button pressed ${Math.round(press)} ms before` : ''}`;
    const link = g.net && !g.net.local ? ` | ping ${Math.round(g.net.ping || 0)} ms, soldiers drawn ${Math.round(g.interp * 1000)} ms behind` : '';
    const data = { w: id, o: [r2(o.x), r2(o.y), r2(o.z)], yaw: turn(me.yaw), pitch: Math.round(me.pitch * deg), spread: r2(spread * deg), ads: st.ads > 0.5, speed: r1(speed) };
    if (st.rested) data.rested = true;                       // Resting a weapon (docs/sdlc/rest-weapon/spec.md): the bipod stood on something
    if (press != null) data.click = Math.round(press);
    let what, why, note = '', show = false;                   // note: the line's middle without the places, for the screen
    n.shots++;
    // dangerous goods: the hazard a pellet ended on (the first, where they found several), and how many of them did
    const first = pellets.find((p) => p[5] >= 0), hz = first ? g.goods?.[first[5]] : null, on = hz ? pellets.filter((p) => p[5] === hz.k) : [];
    const landed = hz ? `${pellets.length > 1 ? `${on.length} of ${pellets.length} pellets` : 'the round'} landed on a ${hz.name} at ${r1(first[3])} m (hazard ${hz.k} at ${at(...hz.c)})` : '';
    if (hz) { n.hazard++; Object.assign(data, { hazard: hz.k }); }
    if (hits.length) {
      const [tid, zone, p] = hits.find((h) => h[1] === 'head') || hits[0], c = g.chars.map.get(tid), d = pellets[p]?.[3] ?? 0;
      why = 'hit'; n.hit++; if (zone === 'head') n.head++;
      const x = c ? this.across(c, o, _aim, d) : null;
      what = `hit ${this.name(tid)}'s ${PART[zone]}${pellets.length > 1 ? ` with ${hits.length} of ${pellets.length} pellets` : ''} at ${r1(d)} m${c ? ` (${this.soldier(c)})` : ''}${x ? `, ${x.text}` : ''}`;
      Object.assign(data, { id: tid, zone, d: r1(d) }, x && { lead: x.lead, cross: x.cross, leadMs: x.leadMs });
      if (hz) what += `; ${landed}`;
    } else if (hz) { why = 'hazard'; what = landed; Object.assign(data, { d: r1(first[3]) }); }
    else {
      let c = null, a = null;                                 // the enemy the aim passed nearest, and how near
      for (const k of g.chars.map.values()) {
        if (!k.alive || (me.team !== 0 && k.info.team === me.team)) continue;
        const q = k.pass(o, _aim, w.range, NEAR);
        if (q && (!a || q.off < a.off || (q.off === a.off && q.t < a.t))) { a = q; c = k; }
      }
      if (!c) { why = 'wild'; what = `nobody within ${cm(NEAR)} of the aim`; }
      else {
        let b = null, on = null;                              // the bullet that came nearest him, and one whose line was on him
        for (const p of pellets) {
          const q = c.pass(o, _d.set(p[0], p[1], p[2]), w.range, WIDE);
          if (q && (!b || q.off < b.off)) b = q;
          if (q && q.off === 0 && !on) on = { t: q.t, zone: q.zone, stop: p[3], surf: p[4] };
        }
        const wall = on ? null : g.world.raycast(o.x, o.y, o.z, _aim.x, _aim.y, _aim.z, a.t, 'bullet');
        const aimed = a.off === 0 ? `aim on his ${PART[a.zone]}` : `aim ${cm(a.off)} beside his ${PART[a.zone]}`;
        const px = a.off * g.engine.size.H / (2 * a.t * Math.tan(cam.fov / 2 / deg));
        let before = 0, surf = null;
        if (on && on.stop < on.t - 0.02) { why = 'cover'; before = on.t - on.stop; surf = on.surf || 'something'; what = `${surf} ${r2(before)} m in front of him stopped the bullet, its line was on his ${PART[on.zone]}; ${aimed}`; }
        else if (wall && wall.t < a.t - 0.02) { why = 'cover'; before = a.t - wall.t; surf = wall.surf || 'something'; what = `${surf} ${r2(before)} m in front of him is in the line; ${aimed}`; }
        else if (a.off === 0) { why = 'spread'; what = `${aimed}, the bullet went ${b ? cm(b.off) : `more than ${WIDE} m`} past: spread ${r2(spread * deg)}° is up to ${cm(Math.tan(spread) * a.t)} at that distance`; }
        else { why = 'beside'; what = `${aimed}, ${px < 0.95 ? `${r1(px)} of a drawn pixel` : `${r1(px)} drawn pixels`}${b ? `; the bullet passed ${cm(b.off)} from him` : ''}`; }
        const x = this.across(c, o, _aim, a.t);
        note = `missed ${this.name(c.id)} at ${r1(a.t)} m: ${what}`;
        what = `missed ${this.name(c.id)} at ${r1(a.t)} m (${this.soldier(c)}): ${what}${x ? `; ${x.text}` : ''}`;
        if (x) Object.assign(data, { lead: x.lead, cross: x.cross, leadMs: x.leadMs });
        show = why !== 'cover' || before <= EDGE;
        Object.assign(data, { id: c.id, d: r1(a.t), aim: r2(a.off), zone: a.zone, bullet: b ? r2(b.off) : null, px: r1(px), cover: surf, before: r2(before), he: [r2(c.pos.x), r2(c.pos.y), r2(c.pos.z)] });
      }
      n[why]++;
    }
    if (show && now - this.shownAt < SHOW) show = false;
    if (show) this.shownAt = now;
    this.trace.add('shot', `${head} | ${what} | ${stance}${link}`, { why, note: note || what, ...data }, undefined, !show);
  }

  /** The game's rules delayed or refused a shot of the player's (GameSim.odd through LocalTransport.onOdd). */
  refused(kind, e, m, t, end) {
    const g = this.game, n = this.n;
    if (kind === 'late') { n.late++; return; }
    if (kind === 'dead' || kind === 'gone') return;           // fired while falling, or at somebody an earlier shot felled: nothing was taken away
    n.back++;
    const mine = Array.isArray(m?.o) ? `you fired from ${at(...m.o)}, the game has you standing at ${at(e.x, e.y, e.z)}` : '';
    let text;
    if (kind === 'dropped') text = `the game refused a shot: more than the ${m?.w} fires`;
    else if (t?.kind) {                                       // a hazard of dangerous goods, not a soldier
      const reason = kind === 'range' ? `${Math.round(Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z))} m is out of the ${m?.w}'s range` : 'it finds no clear line to it';
      text = `the game took back a hit on a ${t.name} (hazard ${t.k} at ${at(t.x, t.y, t.z)}): ${reason} | ${mine}${Array.isArray(end) ? ` | the bullet landed at ${at(...end)}` : ''}`;
    } else {
      const c = g.chars.map.get(t.id), drawn = c ? `drawn at ${at(c.pos.x, c.pos.y, c.pos.z)}, ` : '';
      const reason = kind === 'range' ? `${Math.round(Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z))} m is out of the ${m?.w}'s range` : 'it finds no clear line to him';
      text = `the game took back a hit on ${this.name(t.id)}: ${reason} | ${mine} | he was ${drawn}the game has him at ${at(t.x, t.y, t.z)}${Array.isArray(end) ? `, the bullet landed at ${at(...end)}` : ''}`;
    }
    this.trace.add('refused', text, { why: kind, id: t?.id }, undefined, false);
  }

  /**
   * Dangerous goods: a blast reached the player. h: the hazard that went off (as Game keeps it); by: the id of whoever
   * broke it; amt: the damage it did; died: the player is down by it. One line when it hurts, one when it kills.
   */
  blast(h, by, amt, died) {
    const g = this.game, me = g.me, who = by === me?.id ? 'you' : by ? this.name(by) : 'nobody who is still in the match';
    const far = me?.pos ? `${r1(Math.hypot(h.c[0] - me.pos.x, h.c[1] - me.pos.y - 1.2, h.c[2] - me.pos.z))} m from your chest` : '';
    const text = `${died ? 'killed by a blast' : `a blast took ${amt}`}: a ${h.name} went off ${far} (hazard ${h.k} at ${at(...h.c)}), broken by ${who} | you at ${this.place()}`;
    this.trace.add('blast', text, { why: died ? 'killed' : 'hurt', hazard: h.k, by, amt, note: `${died ? 'killed by' : 'hurt by'} the blast of a ${h.name} that ${who} broke` }, undefined, !died);
  }

  /** With each frame-rate line: what the shots since the last one did. Nothing when none was fired. */
  tally() {
    const n = this.n; this.n = none();
    if (!n.shots && !n.back && !n.late) return;
    const odd = n.back || n.late ? ` | the game took back or refused ${n.back}, sent ${n.late} late` : '', goods = n.hazard ? ` | ${n.hazard} on a hazard` : '';
    this.trace.add('shots', `${n.shots} shots: ${n.hit} hit (${n.head} in the head) | past an enemy: ${n.spread} by spread, ${n.cover} stopped by cover, ${n.beside} aimed beside him | ${n.wild} at nobody${goods}${odd}`, { ...n }, undefined, true);
  }
}
