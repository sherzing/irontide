// Authoritative match simulation. Transport-agnostic: the browser runs it in-process for
// solo play (quick game / campaign) and server/index.js runs it per room for multiplayer.
import { World, PLAYER, hitCharacter, leanShift, CROUCH_SCALE } from './collision.js';
import { NavGrid } from './nav.js';
import { WEAPONS, WEAPON_ORDER, damageAt, heard, weaponsOf, wayOf, patternOf } from './weapons.js';
import { levelColliders } from './props.js';
import { LEVELS, DEFAULT_LEVEL } from './levels/index.js';
import { botThink, botAlert, makeAI, BOT_NAMES, BOT_WEAPONS, skillOf } from './bots.js';
import { Sabotage, SAB } from './sabotage.js';
import { OneLife, ONE } from './onelife.js';
import { crewFor } from './crews.js';
import { Flags, CTF } from './ctf.js';
import { Goods } from './goods.js';
import { canHit, ownSide, MUZZLE } from './friendly.js';

export const MAX_PLAYERS = 64;      // the game's hard cap per match; levels advertise the size they suit (recommendedPlayers)
export const TICK = 1 / 20;
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;

export class GameSim {
  /** opts: {level, mode:'dm'|'tdm'|'ctf'|'sab'|'campaign', fill, skill, scoreLimit, timeLimit, goods, oneLife, round, ff}; out: {send(id,msg), broadcast(msg, exceptId)} */
  // and opts.aim: 'real' | 'easy', the way of shooting (below)
  constructor(opts, out) {
    this.opts = { level: DEFAULT_LEVEL, mode: 'dm', fill: 8, skill: 'normal', timeLimit: 600, ...opts };
    this.level = LEVELS[this.opts.level] || LEVELS[DEFAULT_LEVEL];
    this.mode = this.opts.mode;
    if (this.mode === 'campaign' && !this.level.campaign) this.level = Object.values(LEVELS).find((l) => l.campaign);   // only some levels have a mission
    if (this.mode === 'ctf' && !this.level.flags) this.mode = this.opts.mode = 'tdm';      // a level without flag stands
    if (this.mode === 'sab' && !this.level.sites) this.mode = this.opts.mode = 'tdm';      // a level without sites for the charge
    this.teams = this.mode === 'tdm' || this.mode === 'ctf' || this.mode === 'sab';      // two sides, each with its own spawn points and a score
    this.opts.level = this.level.id;
    this.opts.oneLife = !!this.opts.oneLife && this.mode === 'tdm';      // One life: a setting of team deathmatch only (Sabotage is one life always)
    this.opts.scoreLimit ??= this.mode === 'ctf' ? CTF.caps : this.mode === 'sab' ? SAB.win : this.opts.oneLife ? ONE.win : this.mode === 'tdm' ? 50 : 25;
    this.opts.goods = !!this.opts.goods && this.mode !== 'campaign';      // dangerous goods: a match option; a mission and the training range never have it
    this.ff = this.opts.ff = !!this.opts.ff && this.mode !== 'dm';      // friendly fire: a match option, off unless asked for. It is no mode's own; a deathmatch has no sides to mean it for
    // The way of shooting (docs/sdlc/shooting-choice/spec.md): a match is played one way by everyone in it, players and
    // bots, and keeps it. 'real' unless it is opened 'easy'; the training range teaches the real way and has no other.
    this.opts.aim = this.level.training ? 'real' : wayOf(this.opts.aim);
    this.W = weaponsOf(this.opts.aim);                      // the weapons as this match has them. What differs by the way is read from here: a bot's aim (bots.js) and its pellets, and how far a round reaches and what it still takes there, a player's (judge) and a bot's (botFire); the rest of a weapon is the same in both
    this.out = out;
    this.world = new World(levelColliders(this.level, this.opts.goods), this.level.killY);      // below its killY a fall kills: the level's own, or the world's (-1.2 m)
    this.nav = new NavGrid(this.world, this.level.bounds, this.level.navCell);
    this.ents = new Map();
    this.time = 0; this.tickN = 0; this.nextBotId = 1000;
    this.phase = 'play'; this.endAt = 0; this.timeLeft = this.opts.timeLimit;
    this.teamScore = [0, 0, 0];
    this.pickups = this.level.pickups.map((p) => ({ ...p, on: true, at: 0 }));
    this._p = { x: 0, y: 0, z: 0 }; this._v = { x: 0, y: 0, z: 0 };
    this.camp = null;
    this.ctf = this.mode === 'ctf' ? new Flags(this) : null;
    this.sab = this.mode === 'sab' ? new Sabotage(this) : null;      // plant and defuse: rounds, one life a round, a charge and two sites
    this.one = this.opts.oneLife ? new OneLife(this) : null;         // team deathmatch with the setting One life: the rounds alone
    this.rounds = this.sab || this.one;                              // a match played in rounds (shared/rounds.js), whichever of the two
    this.goods = this.opts.goods ? new Goods(this) : null;      // the level's hazards, which go off when shot (shared/goods.js)
    if (this.mode === 'campaign') this.camp = { stage: -1, prog: 0, t: 0, wave: 0, score: 0, checkpoint: this.level.campaign.start, sendAt: 0, started: false };
  }

  // ------------------------------------------------------------------ roster
  humans() { let n = 0; for (const e of this.ents.values()) if (!e.bot) n++; return n; }
  hostile(a, b) { return a.id !== b.id && (a.team === 0 || a.team !== b.team); }
  /** Can a round of a hit b? An enemy; with friendly fire anyone but a (shared/friendly.js). Who is an enemy, `hostile`, is what bots hunt by, spawns keep away from and alarms sound for. */
  canHit(a, b) { return canHit(this.ff, a, b); }
  info(e) { return { id: e.id, name: e.name, team: e.team, crew: e.crew, bot: e.bot, k: e.kills, d: e.deaths, c: e.caps, pl: e.sets || 0, df: e.disarms || 0 }; }      // pl, df: charges set and disarmed
  /** What a room list shows of this match: who is in it and how far along it is. `score` is [BLUE, RED] (kills, or captures), or the leader's kills in a deathmatch. */
  status() {
    const names = []; let bots = 0, lead = 0;
    for (const e of this.ents.values()) { if (!e.bot) names.push(e.name); else if (!this.camp) bots++; lead = Math.max(lead, e.kills); }      // a mission's bots are the enemy, not players
    const s = { mode: this.mode, level: this.level.id, names, bots, phase: this.phase, goods: !!this.goods, oneLife: !!this.one };      // goods: played with dangerous goods; oneLife: team deathmatch in rounds
    s.ff = this.ff;                                         // played with friendly fire
    s.aim = this.opts.aim;                                  // the way of shooting, 'real' or 'easy'
    if (this.camp) return { ...s, stage: Math.min(this.camp.stage + 1, this.level.campaign.stages.length), stages: this.level.campaign.stages.length };
    if (this.rounds) return { ...s, round: this.rounds.round, score: this.rounds.won.slice(1), limit: this.rounds.rules.win };      // no match clock: the rounds won
    return { ...s, left: Math.max(0, Math.ceil(this.timeLeft)), score: this.teams ? this.teamScore.slice(1) : lead, limit: this.opts.scoreLimit };
  }

  /** crew: what they wear (shared/crews.js): looks only. */
  newEnt(id, name, bot, team, crew) {
    const e = { id, name, bot, team, crew, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, alive: false, flags: 0,
      weapon: 'carbine', kills: 0, deaths: 0, caps: 0, respawnAt: 0, lastHurt: -99, lastFire: -99, shots: 0, credit: 0, creditAt: -99, fireQ: [], grounded: true, use: false, ai: null, gone: 0,
      odd: { late: 0, dropped: 0, dead: 0, gone: 0, range: 0, sight: 0 } };      // odd: shots and hits of a human that were delayed or refused (humanFire)
    this.ents.set(id, e);
    return e;
  }
  pickTeam() {
    if (this.mode === 'dm') return 0;
    if (this.mode === 'campaign') return 1;
    let a = 0, b = 0;
    for (const e of this.ents.values()) { if (e.team === 1) a++; else if (e.team === 2) b++; }
    return a <= b ? 1 : 2;
  }
  /** look: the player's crew choices { 1: id, 2: id, 0: id } for BLUE, RED and a deathmatch (see crewFor). */
  addPlayer(id, name, look) {
    if (this.humans() >= MAX_PLAYERS) return false;
    const first = this.humans() === 0;
    this.balanceBots(1);
    const team = this.pickTeam(), e = this.newEnt(id, String(name || 'Player').slice(0, 16), false, team, crewFor(team, look));
    e.look = look;                                         // kept: a side may have to give this soldier to the other (Sabotage.even)
    this.out.send(id, {
      t: 'hi', id, level: this.level.id, mode: this.mode, opts: this.opts,
      ents: [...this.ents.values()].map((x) => this.info(x)),
      pickups: this.pickups.map((p) => p.on), match: this.matchMsg(), flags: this.ctf?.state(), sab: this.rounds?.state(), goods: this.goods?.state(),
    });
    this.out.broadcast({ t: 'join', e: this.info(e) }, id);
    if (this.rounds && first) this.rounds.reset();         // the first player of a room: its match begins now, with them in it
    else this.enter(e);
    if (this.camp && !this.camp.started) { this.camp.started = true; this.advance(); }
    else if (this.camp) this.sendObjective(id);
    return true;
  }
  /** A soldier comes onto the floor: at once, or in a match of rounds, who comes during a round watches it and plays the next. */
  enter(e, at) {
    if (this.rounds && !this.rounds.frozen) { e.alive = false; e.wait = true; e.respawnAt = Infinity; return; }
    this.spawn(e, at);
  }
  removePlayer(id) {
    const gone = this.ents.get(id); if (gone) this.rounds?.leaves(gone);
    if (!this.ents.delete(id)) return;
    this.out.broadcast({ t: 'left', id });
    this.balanceBots(0);
  }
  /** Keeps humans + bots at opts.fill (never above MAX_PLAYERS). */
  balanceBots(incoming = 0) {
    if (this.mode === 'campaign') return;
    const humans = this.humans() + incoming;
    const want = Math.max(0, Math.min(MAX_PLAYERS, this.opts.fill) - humans);
    const bots = [...this.ents.values()].filter((e) => e.bot);
    for (let i = bots.length; i > want; i--) { const b = bots[i - 1]; this.rounds?.leaves(b); this.ents.delete(b.id); this.out.broadcast({ t: 'left', id: b.id }); }
    for (let i = bots.length; i < want; i++) this.addBot();
  }
  /** Every bot of the match gets this skill at once, and so does each one that joins later (a name, or a coach level: skillAt in bots.js). */
  setSkill(skill) { this.opts.skill = skill; const sk = skillOf(skill); for (const e of this.ents.values()) if (e.ai && e.ai.mode !== 'target') e.ai.skill = sk; }
  addBot(o = {}) {
    const used = new Set([...this.ents.values()].map((e) => e.name));
    const name = o.name || BOT_NAMES.find((n) => !used.has(n)) || 'Bot' + this.nextBotId;
    const team = o.team ?? this.pickTeam(), e = this.newEnt(this.nextBotId++, name, true, team, o.crew || crewFor(team));
    e.ai = makeAI(o.skill || this.opts.skill, o.mode || 'roam', o.post || null);
    let r = Math.random();
    e.weapon = o.weapon || (BOT_WEAPONS.find(([, share]) => (r -= share) < 0) || BOT_WEAPONS[BOT_WEAPONS.length - 1])[0];
    e.ai.ammo = WEAPONS[e.weapon].mag;
    e.temp = !!o.temp;
    this.out.broadcast({ t: 'join', e: this.info(e) });
    this.enter(e, o.at);
    return e;
  }

  // ------------------------------------------------------------------ spawning
  /**
   * Whose base a side has in this match: its own, 1 or 2, or the other's. A level whose bases lie on floors of their
   * own says `swapSides`, and its sides change bases with every new match: the upper base has the high ground.
   */
  base(team) { return this.swapped ? 3 - team : team; }
  /** Where e comes back in: the points farthest from enemies and least crowded (campaign uses the checkpoint). */
  spawnPoint(e) {
    if (this.camp) return this.camp.checkpoint;
    const S = this.level.spawns;
    // a side's own end of the level; in a mode with bases (flags, sites) its base, where the level says one apart from that
    const own = this.base(e.team), based = (this.ctf || this.rounds) && S.base1 ? [null, S.base1, S.base2] : [null, S.team1, S.team2];
    const list = this.teams ? based[own] : S.dm;
    const scored = list.map((s) => {
      let md = 60, near = 0;
      for (const o of this.ents.values()) if (o.alive && o !== e) {
        const d = Math.hypot(o.x - s.x, o.z - s.z);
        if (d < 4) near++;
        if (this.hostile(e, o)) md = Math.min(md, d);
      }
      return { s, score: md - near * 3 + Math.random() };
    });
    scored.sort((a, b) => b.score - a.score);
    const top = scored.filter((c, i) => i < 4 && c.score > scored[0].score - 6), first = top[(Math.random() * top.length) | 0];
    for (const c of [first, ...scored]) { const p = this.freeSpot(c.s, e); if (p) return p; }      // packed solid there: try the next point
    return first.s;
  }
  /** s itself while nobody stands on it, otherwise a free spot next to it (null if there is none) — a full match has more players than spawn points. */
  freeSpot(s, e) {
    const y = (s.y || 0) + 0.02;      // s.y: the floor the point is on; without one, the ground
    const taken = (x, z) => { for (const o of this.ents.values()) if (o.alive && o !== e && Math.hypot(o.x - x, o.z - z) < 1.3 && Math.abs(o.y - y) < 1.5) return true; return false; };      // someone on the floor above is not in the way
    if (!taken(s.x, s.z)) return s;
    for (let ring = 1; ring <= 5; ring++) {
      const r = ring * 1.4, n = ring * 6, a0 = Math.random() * 6.2832;
      for (let k = 0; k < n; k++) {
        const a = a0 + (k / n) * 6.2832, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r;
        if (this.nav.walkable(x, z, s.y) && this.nav.clear(s.x, s.z, x, z, s.y) && !this.world.blocked(x, y, z, PLAYER.height) && !taken(x, z)) return { ...s, x, z };
      }
    }
    return null;
  }
  spawn(e, at) {
    const s = at || this.spawnPoint(e);
    e.x = s.x; e.z = s.z; e.y = (s.y || 0) + 0.02;
    if (!at) {                                             // a little scatter, as long as it stays on open floor
      const x = s.x + (Math.random() - 0.5) * 0.6, z = s.z + (Math.random() - 0.5) * 0.6;
      if (this.nav.walkable(x, z, s.y) && !this.world.blocked(x, e.y, z, PLAYER.height)) { e.x = x; e.z = z; }
    }
    e.yaw = s.yaw || 0; e.pitch = 0; e.vx = e.vy = e.vz = 0;
    e.hp = 100; e.alive = true; e.lastHurt = -99; e.flags = 0; e.grounded = true; e.fireQ.length = 0;
    if (e.ai) { const ai = e.ai; ai.target = null; ai.visible = false; ai.lastSeen = null; ai.path = null; ai.goal = null; ai.ammo = WEAPONS[e.weapon].mag; ai.reloadUntil = 0; ai.order = null; ai.orderAt = 0; ai.via = undefined; }
    this.out.broadcast({ t: 'spawn', id: e.id, p: [r2(e.x), r2(e.y), r2(e.z)], yw: r3(e.yaw) });
  }

  // ------------------------------------------------------------------ messages from humans
  handle(id, m) {
    const e = this.ents.get(id);
    if (!e || !m) return;
    switch (m.t) {
      case 'st': {
        if (!e.alive || !Array.isArray(m.p)) return;
        const [x, y, z] = m.p;
        if (![x, y, z, m.yw, m.pt].every(Number.isFinite)) return;
        if (this.rounds?.frozen) { e.yaw = m.yw; e.pitch = m.pt; e.flags = m.f | 0; break; }      // the start of a round: they look about, and stand where they were put
        const b = this.level.bounds;
        e.vx = (x - e.x) / TICK * 0.5 + e.vx * 0.5; e.vz = (z - e.z) / TICK * 0.5 + e.vz * 0.5;
        e.x = Math.max(b.minX - 3, Math.min(b.maxX + 3, x)); e.y = Math.max(-5, Math.min(40, y)); e.z = Math.max(b.minZ - 3, Math.min(b.maxZ + 3, z));
        e.yaw = m.yw; e.pitch = m.pt; e.flags = m.f | 0;
        if (WEAPONS[m.w]) e.weapon = m.w;
        break;
      }
      case 'fire': this.humanFire(e, m); break;
      case 'use': e.use = !!m.on; break;
      case 'chat': if (typeof m.s === 'string' && m.s.trim()) this.out.broadcast({ t: 'chat', id, s: m.s.slice(0, 120) }); break;
      case 'ping': this.out.send(id, { t: 'pong', c: m.c }); break;
    }
  }
  /**
   * One more of `kind` in e.odd, and word to the host (out.odd), which may log it: m is the shot's message, t the target of a
   * refused hit, end where the client says the bullet landed.
   */
  odd(e, kind, m, t, end) { e.odd[kind]++; this.out.odd?.(kind, e, m, t, end); }
  /**
   * A human's shot. Their own client decided what it hit; this only refuses what cannot be: a weapon firing faster than it
   * can, a target out of range, a target behind a wall. What it refuses or delays it counts in e.odd. A hazard the shot
   * names (m.g, dangerous goods) is judged the same way (Goods.claims).
   */
  humanFire(e, m) {
    const w = this.W[m.w];                                 // the match's: a rifle's reach is not the same in the two ways
    if (!w || this.phase !== 'play' || (this.rounds && !this.rounds.live)) return;
    if (!e.alive) { this.odd(e, 'dead', m); return; }                // on its way when the shooter was killed
    // Rate. A link that stalls delivers a second of honest fire in one bunch, and this clock moves in 50 ms ticks, so the
    // time between two shots says little. Two accounts instead. `credit` fills at the weapon's rate and holds a second's
    // worth: a shot it cannot pay is refused. `shots` (pace) sets how fast what was accepted goes out, up to twice the
    // weapon's rate: a shot it cannot pay yet waits its turn in e.fireQ, so a bunch is heard and felt as fire, not as one blow.
    const rate = (w.rpm / 60) * 1.1;
    e.credit = Math.min(1 + rate, e.credit + (this.time - e.creditAt) * rate); e.creditAt = this.time;
    if (e.credit < 1) { this.odd(e, 'dropped', m); return; }
    e.credit -= 1; e.firedAt = this.time;
    const shot = this.judge(e, m, w, rate);                // judged now: this is as near as this side gets to what the shooter saw
    if (e.fireQ.length || !this.pace(e, rate)) { this.odd(e, 'late', m); e.fireQ.push(shot); } else this.fireShot(e, shot);
  }
  /** Takes one shot from the account that paces e's fire; false while it holds none. */
  pace(e, rate) {
    e.shots = Math.min(1 + rate * 0.15, e.shots + (this.time - e.lastFire) * rate * 2); e.lastFire = this.time;
    if (e.shots < 1) return false;
    e.shots -= 1; return true;
  }
  /** What a shot is allowed to do: the message the others get, the hits that stand, as [target, its life, damage, zone], and the hazards it hurts, as [hazard, damage]. */
  judge(e, m, w, rate) {
    const pellets = w.pellets || 1, ends = Array.isArray(m.e) ? m.e : [], hurt = [];
    const msg = Array.isArray(m.o) ? { t: 'fire', id: e.id, w: m.w, o: m.o, e: ends.slice(0, pellets) } : null;
    // Sight: from where the client says it fired, if that is near where this side has the shooter (its news of them is a
    // tick or more old), to where it says the shot landed, if that is near the target. Otherwise to the target's middle.
    const ey = e.y + (e.flags & 1 ? PLAYER.crouchEye : PLAYER.eye), o = m.o;
    const from = Array.isArray(o) && o.every(Number.isFinite) && Math.hypot(o[0] - e.x, o[1] - ey, o[2] - e.z) < 2 ? o : [e.x, ey, e.z];
    let n = 0;
    for (const h of Array.isArray(m.hits) ? m.hits : []) {
      if (++n > pellets) break;
      const t = this.ents.get(h[0]);
      if (!t || !t.alive || !this.canHit(e, t)) { this.odd(e, 'gone', m, t); continue; }      // mostly a target that fell to an earlier shot; and a teammate, in a match without friendly fire
      const d = Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z);
      if (d > w.range + 5) { this.odd(e, 'range', m, t); continue; }
      const k = t.flags & 1 ? CROUCH_SCALE : 1, end = ends[h[2]];
      const seen = (p) => { for (const y of [1.2 * k, 1.58 * k, 0.45]) if (this.world.los(p[0], p[1], p[2], t.x, t.y + y, t.z, 'bullet')) return true; return false; };
      const landed = Array.isArray(end) && end.every(Number.isFinite) && Math.hypot(end[0] - t.x, end[2] - t.z) < 2.5 && end[1] > t.y - 0.5 && end[1] < t.y + 2.5
        && this.world.los(from[0], from[1], from[2], end[0], end[1], end[2], 'bullet');
      if (!landed && !seen(from)) { this.odd(e, 'sight', m, t, end); continue; }
      const zone = h[1] === 'head' ? 'head' : h[1] === 'legs' ? 'legs' : 'body';
      hurt.push([t, t.deaths, damageAt(w, d, zone), zone]);
    }
    return { w: m.w, rate, msg, hurt, goods: this.goods ? this.goods.claims(e, m, w, from, ends) : null };
  }
  /** Lets a judged shot happen: the others see and hear it, its hits do their damage, bots nearby take notice. */
  fireShot(e, shot) {
    if (shot.msg) this.out.broadcast(shot.msg, e.id);
    for (const [t, life, amt, zone] of shot.hurt) if (t.deaths === life) this.damage(t, e, amt, zone, shot.w);      // not the next life of a target that fell meanwhile
    if (shot.goods) for (const [h, amt] of shot.goods) this.goods.hit(h, e, amt);
    const near = heard(WEAPONS[shot.w]);                  // a silenced weapon is noticed only close by; whoever it hits notices anyway (damage)
    for (const b of this.ents.values()) if (b.ai && b.alive && this.hostile(b, e) && Math.hypot(b.x - e.x, b.y - e.y, b.z - e.z) < near) botAlert(b, e, this.time);      // by the way through the air: a floor up is further than it is on the plan
  }
  botFire(e, o, aim, dmgScale) {
    const w = this.W[e.weapon], n = w.pellets || 1, ends = [], hurt = [], struck = [];      // struck: the hazards its bullets ended on (dangerous goods)
    e.firedAt = this.time;
    for (let p = 0; p < n; p++) {
      let d = aim;
      if (n > 1) {                                           // pellets scatter inside the weapon's pattern, round the bot's aim
        const r = Math.sqrt(Math.random()) * patternOf(w), th = Math.random() * 6.2832, k = Math.tan(r), ux = -aim[2], uz = aim[0], ul = Math.hypot(ux, uz) || 1;
        d = [aim[0] + (ux / ul) * Math.cos(th) * k, aim[1] + Math.sin(th) * k, aim[2] + (uz / ul) * Math.cos(th) * k];
        const l = Math.hypot(d[0], d[1], d[2]); d = [d[0] / l, d[1] / l, d[2] / l];
      }
      const wh = this.world.raycast(o[0], o[1], o[2], d[0], d[1], d[2], w.range, 'bullet');
      let best = wh ? wh.t : w.range, victim = null, zone = null;
      for (const t of this.ents.values()) {
        if (!t.alive || !this.canHit(e, t)) continue;       // with friendly fire the round stops at the first soldier it meets, of either side
        const lean = leanShift(t.yaw, t.flags);
        if (ownSide(e, t)) {                                 // one of its own side: from the muzzle on (MUZZLE in shared/friendly.js)
          const h = best > MUZZLE && hitCharacter(o[0] + d[0] * MUZZLE, o[1] + d[1] * MUZZLE, o[2] + d[2] * MUZZLE, d[0], d[1], d[2], best - MUZZLE, t.x, t.y, t.z, t.flags & 1, lean[0], lean[1]);
          if (h) { best = h.t + MUZZLE; victim = t; zone = h.zone; }
          continue;
        }
        const h = hitCharacter(o[0], o[1], o[2], d[0], d[1], d[2], best, t.x, t.y, t.z, t.flags & 1, lean[0], lean[1]);
        if (h) { best = h.t; victim = t; zone = h.zone; }
      }
      ends.push([r2(o[0] + d[0] * best), r2(o[1] + d[1] * best), r2(o[2] + d[2] * best)]);
      if (victim) hurt.push([victim, Math.max(1, Math.round(damageAt(w, best, zone) * dmgScale)), zone]);
      else if (wh && wh.hazard >= 0) struck.push(wh.hazard);
    }
    this.out.broadcast({ t: 'fire', id: e.id, w: e.weapon, o: o.map(r2), e: ends });
    for (const [victim, amt, zone] of hurt) this.damage(victim, e, amt, zone, e.weapon);
    for (const k of struck) this.goods.hit(this.goods.list[k], e, w.dmg);      // a bot's bullet counts like a player's, whatever its skill
  }
  /** by: who did it, or null for nobody's account (their own blast; without friendly fire a blast that hurts its own side). from: where it came from, [x, y, z], when that is not where `by` stands. */
  damage(t, by, amt, zone, weapon, from) {
    if (!t.alive || this.phase !== 'play' || (this.rounds && !this.rounds.live)) return;      // in a match of rounds nobody is hurt before a round runs or after it is decided
    t.hp -= amt; t.lastHurt = this.time;
    const at = from || [by.x, by.y, by.z], msg = { t: 'dmg', id: t.id, by: by ? by.id : t.id, amt, zone, hp: Math.max(0, t.hp), from: at.map(r2), kill: t.hp <= 0 };
    const own = !!by && ownSide(by, t);                    // friendly fire: one of their own side did it, and both are told so
    if (own) msg.own = true;
    if (!t.bot) this.out.send(t.id, msg);
    if (by && !by.bot && by !== t) this.out.send(by.id, msg);
    if (t.ai && (!own || from)) botAlert(t, (!own && by) || { x: at[0], y: at[1], z: at[2] }, this.time);      // a round of his own side: he knows whose it was, and does not go looking for an enemy there
    if (t.hp <= 0) this.kill(t, by, weapon, zone === 'head');
  }
  kill(t, by, weapon, hs) {
    t.alive = false; t.hp = 0; t.deaths++; t.fireQ.length = 0;
    t.respawnAt = this.rounds ? Infinity : this.time + (t.home ? 2 : this.camp ? 4 : 3);      // in a match of rounds a life lasts the round
    if (this.camp && t.home) { const st = this.level.campaign.stages[this.camp.stage]; if (st?.type === 'score' && (!st.line || st.line === t.line)) this.camp.score++; }
    // Friendly fire: a teammate killed is one kill less for the one who did it, under 0 too, and where kills are the score
    // one point less for their side, never under 0. Where rounds or captures are the score the side is a soldier short.
    const own = !!by && ownSide(by, t);
    if (own) { by.kills--; if (!this.ctf && !this.rounds) this.teamScore[by.team] = Math.max(0, this.teamScore[by.team] - 1); }
    else if (by && by !== t) { by.kills++; if (by.team && !this.ctf && !this.rounds) this.teamScore[by.team]++; }      // capture the flag scores captures and a match of rounds its rounds, not kills
    if (t.temp) t.gone = this.time + 10;
    const msg = { t: 'kill', id: t.id, by: by ? by.id : t.id, w: weapon, hs: !!hs, k: by ? by.kills : 0, d: t.deaths, ts: this.teamScore };
    if (own) msg.own = true;                               // by their own side: the list of kills marks it
    this.out.broadcast(msg);
    if (this.camp || this.phase !== 'play') return;
    const top = this.ctf || this.rounds ? 0 : this.teams ? Math.max(this.teamScore[1], this.teamScore[2]) : by ? by.kills : 0;
    if (top >= this.opts.scoreLimit) this.endMatch();
  }
  endMatch() {
    this.phase = 'end'; this.endAt = this.time + 12;
    this.out.broadcast(this.matchMsg());
  }
  matchMsg() {
    let winner = null;
    if (this.phase === 'end') {
      if (this.teams) winner = this.teamScore[1] === this.teamScore[2] ? 'Draw' : this.teamScore[1] > this.teamScore[2] ? 'BLUE team' : 'RED team';
      else { let b = null; for (const e of this.ents.values()) if (!b || e.kills > b.kills) b = e; winner = b ? b.name : null; }
    }
    return { t: 'match', phase: this.phase, left: Math.ceil(this.rounds ? this.rounds.left : this.timeLeft), ts: this.teamScore, limit: this.opts.scoreLimit, winner };
  }
  restart() {
    this.phase = 'play'; this.timeLeft = this.opts.timeLimit; this.teamScore = [0, 0, 0];
    this.goods?.reset();
    if (this.level.swapSides) { this.swapped = !this.swapped; this.ctf?.place(); }
    if (this.rounds) {                                     // a new match of rounds: they place everyone themselves
      for (const e of this.ents.values()) { e.kills = 0; e.deaths = 0; e.caps = 0; e.sets = 0; e.disarms = 0; }
      for (const p of this.pickups) p.on = true;
      this.out.broadcast({ t: 'reset', pickups: this.pickups.map((p) => p.on) });
      this.rounds.reset(); this.out.broadcast(this.matchMsg());
      return;
    }
    for (const e of this.ents.values()) { e.kills = 0; e.deaths = 0; e.caps = 0; e.alive = false; }      // everyone leaves the floor first, then is placed again
    for (const e of this.ents.values()) this.spawn(e);
    for (const p of this.pickups) p.on = true;
    this.out.broadcast({ t: 'reset', pickups: this.pickups.map((p) => p.on) });
    this.ctf?.reset();
    this.out.broadcast(this.matchMsg());
  }

  // ------------------------------------------------------------------ campaign
  say(line) { if (line) this.out.broadcast({ t: 'say', who: line[0], s: line[1] }); }
  spawnEnemies(list) {
    for (const en of list || []) {
      const T = en.target, at = { x: en.at[0], z: en.at[1], y: en.at[2] || 0, yaw: T ? (-(en.face || 0) * Math.PI) / 180 : Math.random() * 6.28 };
      const e = this.addBot({ team: 2, weapon: en.w, mode: T ? 'target' : en.hold ? 'hold' : en.hunt ? 'hunt' : 'guard', temp: !T, at, name: T ? 'Target' : null, crew: T ? 'target' : null,
        post: { x: en.at[0], z: en.at[1], to: en.to, speed: en.speed, crouch: en.crouch } });
      if (T) { e.home = at; e.line = T; }                    // a practice target: gets back up where it stood, and counts for the stage that names its line
    }
  }
  enemiesLeft() { let n = 0; for (const e of this.ents.values()) if (e.bot && e.alive && !e.home) n++; return n; }
  objectiveMsg() {
    const c = this.camp, st = this.level.campaign.stages[c.stage];
    if (!st) return null;
    return { t: 'obj', i: c.stage, n: this.level.campaign.stages.length, kind: st.type, text: st.text, at: st.at || null, r: st.r || 0, prompt: st.prompt || null, time: st.time || 0 };
  }
  sendObjective(id) { const m = this.objectiveMsg(); if (m) { if (id != null) this.out.send(id, m); else this.out.broadcast(m); } }
  advance() {
    const c = this.camp, stages = this.level.campaign.stages;
    c.stage++; c.prog = 0; c.t = 0; c.wave = 0; c.score = 0;
    if (c.stage >= stages.length) {
      this.phase = 'end'; this.endAt = Infinity;
      this.say(this.level.campaign.outro);
      this.out.broadcast({ t: 'mission', win: true, time: Math.round(this.time) });
      return;
    }
    const st = stages[c.stage];
    for (const e of this.ents.values()) if (!e.bot && e.alive && c.stage > 0) { c.checkpoint = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }; break; }
    this.spawnEnemies(st.enemies);
    this.say(st.say);
    this.sendObjective();
  }
  tickCampaign(dt) {
    const c = this.camp, st = this.level.campaign.stages[c.stage];
    if (!st || this.phase !== 'play') return;
    c.t += dt;
    const humans = [...this.ents.values()].filter((e) => !e.bot && e.alive);
    const near = (r) => humans.some((e) => Math.hypot(e.x - st.at[0], e.z - st.at[2]) < r && Math.abs(e.y - st.at[1]) < 3);
    let done = false, left = 0;
    if (st.type === 'reach') done = near(st.r);
    else if (st.type === 'eliminate') done = this.enemiesLeft() === 0;
    else if (st.type === 'interact') {
      const using = humans.some((e) => e.use && Math.hypot(e.x - st.at[0], e.z - st.at[2]) < 2.4);
      c.prog = Math.max(0, Math.min(1, c.prog + (using ? dt / st.hold : -dt * 0.8)));
      done = c.prog >= 1;
    } else if (st.type === 'defend') {
      while (c.wave < st.waves.length && c.t >= st.waves[c.wave].t) this.spawnEnemies(st.waves[c.wave++].enemies.map((e) => ({ ...e, hunt: true })));
      left = Math.max(0, st.time - c.t); c.prog = c.t / st.time; done = left <= 0;
    } else if (st.type === 'score') { c.prog = c.score / st.kills; done = c.score >= st.kills; }      // 'free' is never done: practice goes on
    if (done) return this.advance();
    if (this.time >= c.sendAt) { c.sendAt = this.time + 0.2; this.out.broadcast({ t: 'objp', p: r2(c.prog), left: Math.ceil(left), en: st.type === 'score' ? st.kills - c.score : st.type === 'free' ? 0 : this.enemiesLeft() }); }
  }

  // ------------------------------------------------------------------ tick
  tick(dt = TICK) {
    this.time += dt; this.tickN++;
    const now = this.time;
    if (this.phase === 'end') { if (now >= this.endAt) this.restart(); }
    else if (!this.camp && !this.rounds && this.humans() > 0) {      // a match of rounds has no match clock: its rounds have one
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) this.endMatch();
      else if (this.tickN % 20 === 0) this.out.broadcast(this.matchMsg());
    }
    for (const e of this.ents.values()) {
      if (!e.alive) {
        if (e.temp) { if (e.gone && now >= e.gone) { this.ents.delete(e.id); this.out.broadcast({ t: 'left', id: e.id }); } }
        else if (this.phase === 'play' && now >= e.respawnAt) this.spawn(e, e.home);
        continue;
      }
      if (e.hp < 100 && now - e.lastHurt > 5) e.hp = Math.min(100, e.hp + 22 * dt);
      if (e.bot) { if (this.phase === 'play' && (!this.rounds || this.rounds.live)) botThink(this, e, dt, now); }
      else if (e.y < this.world.killY) this.kill(e, null, 'fall', false);
      else while (e.fireQ.length && this.phase === 'play' && this.pace(e, e.fireQ[0].rate)) this.fireShot(e, e.fireQ.shift());      // shots that arrived in a bunch go out in turn
    }
    // pickups
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (!p.on) { if (now >= p.at) { p.on = true; this.out.broadcast({ t: 'pk', i, on: true }); } continue; }
      for (const e of this.ents.values()) {
        if (e.bot || !e.alive) continue;
        if (Math.hypot(e.x - p.x, e.z - p.z) < 1.0 && Math.abs(e.y - p.y) < 1.5) {
          p.on = false; p.at = now + 25; this.out.broadcast({ t: 'pk', i, on: false, by: e.id, kind: p.kind }); break;
        }
      }
    }
    if (this.camp) this.tickCampaign(dt);
    if (this.ctf && this.phase === 'play') this.ctf.tick(now);
    if (this.rounds && this.phase === 'play' && (this.humans() > 0 || this.opts.selfPlay)) this.rounds.tick(now, dt);
    if (this.goods && this.phase === 'play') this.goods.tick(now);
    // snapshot
    const s = [];
    for (const e of this.ents.values()) s.push([e.id, r2(e.x), r2(e.y), r2(e.z), r3(e.yaw), r3(e.pitch), e.flags, WEAPON_ORDER.indexOf(e.weapon), Math.ceil(e.hp), e.alive ? 1 : 0]);
    this.out.broadcast({ t: 'snap', n: this.tickN, s });
  }
}
