// The coach: watches the player's own play in a match and keeps what coachrules.js needs to judge it.
// It reads only what this client has anyway: the player's view and inputs, the soldiers as they are drawn, the
// messages of the match. In a coach session (live) it also moves the bots' skill with the player's kills and
// deaths and hands the death screen a sentence. In other matches it records only for a player who has finished a
// coach session, and says nothing until the match is over; everyone else's matches are left alone.
import { measure, judge, deathLine, median, STILL, RANGE, FAR, SIGHT } from './coachrules.js';
import { LEVEL } from '../../shared/bots.js';

// bots, time: the opposition and length (s) of a coach session · start: its level the first time · back: how far
// below the last session's end the next one starts · step, shrink, least: a kill or a death moves the level by
// `step`, which shrinks by this factor with every change, down to `least`
export const SESSION = { bots: 5, time: 480, start: 3, back: 0.5, step: 0.5, shrink: 0.93, least: 0.2 };
const KEEP = 30;                              // matches the record holds
// The record in the browser's storage. main.js points it at the active player's entry and says whether that player
// is still there to be written for (profiles.js): one removed in another tab is not brought back by a match's end.
let keyOf = () => 'irontide.coach', mayWrite = () => true;
export function coachStore(key, may) { keyOf = key; mayWrite = may; }
const EVERY = 0.1;                            // s between two looks at the match
const NEAR = 15;                              // degrees: a shot is meant for the enemy in sight within this of the crosshair
const HOT = 1.5;                              // s after sight or fire for which a contact is a fight
const DEG = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const r3 = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);

/** The stored record: { v: 1, level: where the last coach session ended, sessions: [...] }. Anything else in its place is ignored. */
export function loadStore() {
  try { const s = JSON.parse(localStorage.getItem(keyOf())); if (s && s.v === 1 && Array.isArray(s.sessions)) return s; } catch { /* unreadable: start anew */ }
  return { v: 1, level: null, sessions: [] };
}

export class Coach {
  /** onEnd(record): a match ended · onLevel(level or null) and onTip(text): what a coach session shows while it runs */
  constructor(game) { this.game = game; this.store = loadStore(); this.rec = null; this.live = false; this.last = null; this.onEnd = this.onLevel = this.onTip = null; }
  say(text) { this.onTip?.(text); }
  /** The level the next coach session starts at. */
  startLevel() { return this.store.level == null ? SESSION.start : clamp(this.store.level - SESSION.back, LEVEL.min, LEVEL.max); }
  get level() { return this.rec?.lv ?? null; }

  /** Whether this player has finished a coach session: only then are their other matches recorded. */
  trained() { return (this.store = loadStore()).level != null; }

  /** A match, or its next round, begins. The campaign and the range are not recorded, nor any match of a player who has not trained. */
  begin() {
    const g = this.game; this.say(''); this.onLevel?.(null);
    if (g.mode === 'campaign' || g.level?.training || (!this.live && !this.trained())) { this.rec = null; this.live = false; return; }
    const now = performance.now() / 1000, lv = this.live ? this.startLevel() : null;
    this.rec = { t0: now, at: Date.now(), live: this.live, where: this.live ? 'coach' : g.net.local ? 'solo' : 'multi', mode: g.mode, place: g.level.name,
      raw: { contacts: [], shots: [], bursts: [], rest: { sum: 0, n: 0 }, deaths: [], kills: 0, wasted: 0 },
      open: new Map(), sight: new Map(), acc: 0, speeds: [], eyes: 0, lastShot: -9, burst: null, lv0: lv, lv, step: SESSION.step, path: lv == null ? null : [[0, lv]] };
    if (this.live) { g.net.sim?.setSkill(lv); this.onLevel?.(lv); }
  }

  /** Where a soldier is against the player's view: bearing and pitch to its chest and head (rad), distance (m), degrees off the crosshair. */
  angles(c) {
    const me = this.game.me, cam = this.game.engine.camera.position, low = c.flags & 1;
    const dx = c.pos.x - cam.x, dz = c.pos.z - cam.z, dist = Math.hypot(dx, dz) || 0.01;
    const yaw = Math.atan2(-dx, -dz), chest = Math.atan2(c.pos.y + (low ? 0.85 : 1.22) - cam.y, dist), head = Math.atan2(c.pos.y + (low ? 1.14 : 1.64) - cam.y, dist);
    const dyaw = wrap(yaw - me.yaw) * Math.cos(me.pitch), dp = chest - me.pitch;
    return { yaw, chest, head, dist, dyaw, dp, off: Math.hypot(dyaw, dp) * DEG };
  }
  enemies() { const me = this.game.me, out = []; for (const c of this.game.chars.map.values()) if (c.alive && c.info.crew !== 'target' && !(me.team !== 0 && c.info.team === me.team)) out.push(c); return out; }
  /** The contact with an enemy, begun now if there is none. seen: it is in sight (not merely the one who fired). */
  contact(id, now, seen, s) {
    const r = this.rec; let ct = r.open.get(id);
    if (!ct) { ct = { seen: false, seenAt: 0, flick: null, sprint: false, react: null, hitFirst: false, fired: null, shots: 0, hits: 0, ups: [], fight: 0, still: 0, won: null, lastSight: -9, lastFire: -9, lastHit: -9 }; r.open.set(id, ct); }
    if (seen && !ct.seen) { ct.seen = true; ct.seenAt = s?.since ?? now; ct.flick = s?.off ?? null; ct.sprint = !!s?.sprint; }
    return ct;
  }
  close(id, won) {
    const r = this.rec, ct = r.open.get(id); if (!ct) return;
    r.open.delete(id); if (won != null) ct.won = won;
    r.raw.contacts.push({ seen: ct.seen, react: r3(ct.react), hitFirst: ct.hitFirst, flick: r3(ct.flick), sprint: ct.sprint, fight: r3(ct.fight), still: r3(ct.still), won: ct.won });
  }
  endBurst() { const r = this.rec, b = r.burst; if (b && b.auto && b.far && b.n > 0) r.raw.bursts.push(b.n); r.burst = null; }

  /** Once a frame, after the soldiers have been placed. It looks at the match every EVERY seconds. */
  frame(dt, now) {
    const r = this.rec, g = this.game, me = g.me; if (!r || !me || g.paused || g.ended) return;
    r.acc += dt; if (r.acc < EVERY) return;
    const step = r.acc; r.acc = 0;
    if (!me.alive) return;
    const cam = g.engine.camera, p = cam.position, half = cam.fov / 2 / DEG, vfov = half * 0.94, hfov = Math.atan(Math.tan(half) * cam.aspect) * 0.94;
    const speed = Math.hypot(me.vel.x, me.vel.z); let eyes = 0;
    for (const c of this.enemies()) {
      const a = this.angles(c), low = c.flags & 1;
      const los = a.dist < 90 && (g.world.los(p.x, p.y, p.z, c.pos.x, c.pos.y + (low ? 0.85 : 1.22), c.pos.z) || g.world.los(p.x, p.y, p.z, c.pos.x, c.pos.y + (low ? 1.14 : 1.64), c.pos.z));
      if (los && a.dist < 60) eyes++;
      let s = r.sight.get(c.id); if (!s) r.sight.set(c.id, s = { n: 0, b: null, vel: 0 });
      s.vel = s.b == null ? 0 : wrap(a.yaw - s.b) / step; s.b = a.yaw;      // rad/s it moves across the view
      if (los && Math.abs(a.dyaw) < hfov && Math.abs(a.dp) < vfov) {
        if (++s.n === 1) { s.since = now; s.off = a.off; s.sprint = me.sprinting; }
        if (s.n >= 2) this.contact(c.id, now, true, s).lastSight = now;         // in sight for two looks: no flicker past a gap
      } else s.n = 0;
    }
    r.eyes = eyes;
    for (const [id, ct] of r.open) {
      const quiet = now - Math.max(ct.lastSight, ct.lastFire, ct.lastHit);
      if (quiet > SIGHT) this.close(id, null);
      else if (quiet < HOT) { ct.fight += step; if (speed < STILL) ct.still += step; }
    }
    if (!r.open.size && speed > 1.5 && me.grounded) { r.raw.rest.sum += me.pitch * DEG; r.raw.rest.n++; }
    r.speeds.push(speed); if (r.speeds.length > 20) r.speeds.shift();
  }

  /** A shot of the player's (Game.tryFire). hits: [[victim id, zone, pellet]]; ads: 0 to 1, how far the sight is up. */
  shot(now, w, hits, ads) {
    const r = this.rec, me = this.game.me; if (!r) return;
    if (now - r.lastShot > 0.4) { this.endBurst(); r.burst = { n: 0, far: false, auto: !!w.auto }; }
    const first = r.burst.n === 0; r.burst.n++; r.lastShot = now;
    // whom it was meant for: the one it hit, else the enemy in sight nearest to the crosshair
    let best = null, at = null, off = NEAR;
    const struck = hits.length ? this.game.chars.map.get(hits[0][0]) : null;
    if (struck) { best = struck; at = this.angles(struck); }
    else for (const c of this.enemies()) { if (!(r.sight.get(c.id)?.n > 0)) continue; const a = this.angles(c); if (a.off < off) { best = c; at = a; off = a.off; } }
    if (!best) { r.raw.wasted++; return; }
    r.aimedAt = best.id;
    const s = r.sight.get(best.id), timed = s?.n > 0 || !!r.open.get(best.id)?.seen;      // timed: it is known since when it has been in sight
    const ct = this.contact(best.id, now, true, s?.n > 0 ? s : null), hit = !!struck;
    ct.shots++; ct.lastFire = now; if (hit) ct.hits++;
    if (ct.fired == null) { ct.fired = now; const t = now - ct.seenAt; ct.react = timed && t <= 4 ? Math.max(0, t) : null; }      // longer than that was no reaction: the player had other business
    const up = (me.pitch < at.chest ? me.pitch - at.chest : me.pitch > at.head ? me.pitch - at.head : 0) * DEG;
    const lag = s && Math.abs(s.vel) > 0.05 ? (hit ? 0 : Math.sign(s.vel) * wrap(at.yaw - me.yaw) * Math.cos(me.pitch) * DEG) : null;
    r.raw.shots.push({ up: r3(up), lag: r3(lag), off: r3(at.off), first, hit, far: at.dist > FAR, ads: ads > 0.5 });
    ct.ups.push(up); if (at.dist > RANGE) r.burst.far = true;
  }

  /** Every message of the match, before the game acts on it. */
  message(m) {
    const r = this.rec, g = this.game, me = g.me;
    if (m.t === 'match') { if (m.phase === 'end' && r) this.onEnd?.(this.finish()); else if (m.phase === 'play' && !r && !this.live && g.ended) this.begin(); return; }
    if (!r || !me) return;
    const now = performance.now() / 1000;
    if (m.t === 'dmg' && m.id === me.id && m.by !== me.id && me.alive) {
      const ct = this.contact(m.by, now, false); ct.lastHit = now; if (ct.fired == null) ct.hitFirst = true;
    } else if (m.t === 'kill' && m.by === me.id && m.id !== me.id) {
      r.raw.kills++; this.close(m.id, 1); r.sight.delete(m.id); this.bump(1, now);
    } else if (m.t === 'kill' && m.id === me.id) {
      this.endBurst();
      const self = m.by === me.id, ct = self ? null : r.open.get(m.by), by = g.roster.get(m.by)?.name || 'They';
      const slow = r.speeds.filter((v) => v < STILL).length;
      const d = self ? { t: Math.round(now - r.t0), self: true } : { t: Math.round(now - r.t0), by, seen: !!(ct && ct.seen && now - ct.lastSight < SIGHT), reloading: !!me.reload, still: r.speeds.length >= 10 && slow / r.speeds.length > 0.7,
        eyes: r.eyes, empty: me.ammo[me.weapon].mag === 0 && me.ammo[me.weapon].res === 0, busy: r.aimedAt != null && r.aimedAt !== m.by && now - r.lastShot < HOT,
        late: !!(ct && ct.seen && ct.fired == null && now - ct.seenAt > 0.6), react: r3(ct?.react ?? null), shots: ct?.shots || 0, hits: ct?.hits || 0, up: r3(median(ct?.ups || [])) };
      d.line = deathLine(d, by); r.raw.deaths.push(d);
      for (const id of [...r.open.keys()]) this.close(id, id === m.by ? 0 : null);
      r.sight.clear(); r.speeds.length = 0; r.aimedAt = null;
      if (r.live) { this.say(d.line); if (!self) this.bump(-1, now); }
    } else if (m.t === 'kill') { this.close(m.id, null); r.sight.delete(m.id); }      // someone else took the one the player was fighting
    else if (m.t === 'spawn' && m.id === me.id) this.say('');
  }
  /** A coach session: a kill raises the bots' level, a death lowers it, by a step that shrinks. */
  bump(dir, now) {
    const r = this.rec; if (!r.live) return;
    r.lv = clamp(Math.round((r.lv + dir * r.step) * 100) / 100, LEVEL.min, LEVEL.max); r.step = Math.max(SESSION.least, r.step * SESSION.shrink);
    r.path.push([Math.round(now - r.t0), r.lv]); this.game.net.sim?.setSkill(r.lv); this.onLevel?.(r.lv);
  }

  /** The match is over or left: what was recorded becomes a stored record. Null if there is none, or too little to say anything. */
  finish() {
    const r = this.rec; if (!r) return null;
    const now = performance.now() / 1000, dur = now - r.t0;
    this.endBurst(); for (const id of [...r.open.keys()]) this.close(id, null);
    this.rec = null; this.live = false; this.say(''); this.onLevel?.(null);
    if (dur < 60 && r.raw.contacts.length < 3) return null;
    const mm = measure(r.raw), j = judge(mm);
    for (const k in mm.m) mm.m[k] = r3(mm.m[k]);
    const out = { at: r.at, where: r.where, mode: r.mode, place: r.place, dur: Math.round(dur), k: r.raw.kills, d: r.raw.deaths.length, lv0: r.lv0, lv1: r.lv, path: r.path,
      m: mm.m, n: mm.n, find: j.findings.slice(0, 3), well: j.well, deaths: r.raw.deaths.slice(-40).map((d) => ({ t: d.t, by: d.by || '', line: d.line || 'A fall, or your own shot.' })) };
    const st = this.store = loadStore();                     // another tab may have written since
    st.sessions.push(out); if (st.sessions.length > KEEP) st.sessions.splice(0, st.sessions.length - KEEP);
    if (r.live) st.level = r.lv;
    try { if (mayWrite()) localStorage.setItem(keyOf(), JSON.stringify(st)); } catch { /* storage full or off: the report still shows */ }
    this.last = out;
    return out;
  }
}
