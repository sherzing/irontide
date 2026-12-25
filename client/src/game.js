// A play session: local player controller, weapons, and the client side of the sim protocol.
import * as THREE from 'three';
import { World, PLAYER, LEAN, leanBits, SLIDE, SLIDING } from '../../shared/collision.js';
import { HOLD } from './characters.js';
import { levelColliders, levelHazards } from '../../shared/props.js';
import { GOODS, KINDS } from '../../shared/goods.js';
import { BLAST, JET } from './fx.js';
import { WEAPONS, WEAPON_ORDER, BURST, spreadOf, swayOf, newSway, swayStep, newRecoil, kick, recoilStep, recoilPulled, REST, restAhead, restEye, restLean, weaponsOf, wayOf } from '../../shared/weapons.js';
import { MAX_PLAYERS } from '../../shared/sim.js';
import { HELD, DOWN } from '../../shared/ctf.js';
import { NAME as SAB_NAME, SAB, HELD as C_HELD, DOWN as C_DOWN, SET as C_SET, FREEZE, LIVE } from '../../shared/sabotage.js';
import { ONE } from '../../shared/onelife.js';
import { tickEvery } from './charge.js';
import { Health } from './health.js';
import { DEFAULTS } from './binds.js';
import { upDown, arrow } from './updown.js';
import { canHit, ffSaid } from '../../shared/friendly.js';
import { otherWayLine } from './shooting.js';

const V = () => new THREE.Vector3();
const _a = V(), _b = V(), _c = V(), _d = V(), _n = V();
const clamp = THREE.MathUtils.clamp;
const MODES = { dm: 'Deathmatch', tdm: 'Team deathmatch', ctf: 'Capture the flag', sab: SAB_NAME, campaign: 'Campaign' };
/** Sabotage, while down: s of the fall before the view goes to a soldier of one's side; how far behind and above their head it sits, m; how fast it gets there. */
const WATCH = { after: 2.2, back: 2.7, up: 0.6, head: 1.55, ease: 9 };
const FLAG_AT = ['home', 'held', 'down'];      // HOME, HELD, DOWN as the match header's pennants name them
/** Dangerous goods: a blast shakes the view of a player within `shake` m; `loud`: its bang beside the charge of Sabotage (1); blasts within `row` s of each other are one row, drawn with less smoke each. */
const BANG = { shake: 17, loud: 0.6, row: 0.12, full: 2.5 };

export class Game {
  constructor(ctx) {
    Object.assign(this, ctx);        // engine, fx, audio, vm, hud, chars, flags, charge, settings, binds, ensureLevel(id) -> {level, built}
    this.active = false; this.held = new Set(); this.aimOn = false; this.look = { x: 0, y: 0 };      // held: the keys and buttons that are down · aimOn: click-to-aim is on
    this.aim = 'real'; this.W = WEAPONS;                    // the way of shooting of the match being played, and its weapons: set by the greeting (handleHi)
    this.wayAsked = 'real';                                 // the way the player asked a room for (main.js sets it before a room is joined)
    this.firePressed = false; this.fireAt = 0; this.roster = new Map(); this.debugInput = null; this.fireMode = {};
    this.bindInput();
  }

  // ------------------------------------------------------------------ lifecycle
  async start(transport, name) {
    this.net = transport; this.name = name; this.roster.clear(); this.chars.clear(); this.hud.reset();
    this.me = null; this.match = null; this.obj = null; this.ended = false; this.msgQueue = []; this.ready = false; this.world = null; this.pendingHi = null;
    this.way = null;      // the way of shooting this match's greeting names; null until the greeting is here (the trace's opening line waits for it)
    this.flagState = null; this.flagJob = ''; this.flags.show(null);      // capture the flag: where the two flags are, and the standing order on screen
    this.sab = null; this.charge.show(null); this.watchId = 0; this.watchStep = 0; this.watchOn = false; this.sabTick = 0;      // Sabotage: what the sim says of the match; whom the view follows while this player is down
    this.goods = null; this.lastBlast = null;               // dangerous goods: the level's hazards as the sim has them, and the blast that went off last
    this.net.onMessage = (m) => this.onMessage(m);
    this.active = true; this.paused = false; this.sendT = 0; this.interp = transport.local ? 0.075 : 0.11;
    this.health = transport.local ? null : new Health(this.audio);      // a server is told how this machine fares
    this.shots?.reset(); if (transport.local) transport.onOdd = (...a) => { if (this.trace?.on) this.shots?.refused(...a); };      // the trace's shot record (shotlog.js)
    this.hud.show(true);
  }
  stop() {
    this.active = false; this.net?.close(); this.net = null; this.chars.clear(); this.hud.show(false); this.hud.reset(); this.flags.show(null); this.flagState = null; this.charge.show(null); this.sab = null;
    if (this.goods) { for (const h of this.goods) this.built?.showProp(h.i, true); this.fx.clearScorch(); this.goods = null; }      // behind the menu the level stands whole
    this.engine.hurt = 0; this.engine.scope = 0; this.me = null; this.vm.root.visible = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  setPaused(p) { this.paused = p; if (this.net?.local) this.net.paused = p && !this.ended; if (p) this.letGo(); }

  initPlayer(id) {
    this.me = {
      id, alive: false, hp: 100, team: 0, pos: V(), vel: V(), yaw: 0, pitch: 0, grounded: true, crouch: false, eye: PLAYER.eye, stepOff: 0,
      weapon: 'carbine', ammo: {}, reload: null, nextFire: 0, rec: newRecoil(), sway: newSway(), burst: 0, bolt: -1, stepDist: 0, surf: 'concrete',
      rested: false, perched: false, stillT: 0, restYaw: 0, restEye: 0, restFwd: 0, fwd: 0,                  // resting: the bipod stands on something (REST in shared/weapons.js)
      deadT: 0, killer: '', use: false, lastShot: -9, shake: 0, roll: 0, bob: 0, fov: this.settings.fov,
      lean: 0, leanOff: 0, airT: 0,                         // lean: -1 (left) to 1 (right), where the keys have it; leanOff: metres the head is to the right; airT: seconds off the ground
      slide: 0, slideX: 0, slideZ: 0, slideAt: -9, sprinting: false,      // slide: seconds of slide left (SLIDE); slideX, slideZ: the way it goes; slideAt: when the last one ended
    };
    this.refill();
    this.vm.setWeapon('carbine'); this.vm.root.visible = true;
  }
  refill() { for (const k of WEAPON_ORDER) this.me.ammo[k] = { mag: WEAPONS[k].mag, res: WEAPONS[k].reserve }; }

  // ------------------------------------------------------------------ input
  // What a key or a button does is the player's choice (binds.js, the Controls panel): the game asks for actions.
  bindInput() {
    const canvas = this.engine.canvas;
    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (this.chatting) { if (e.code === 'Enter') this.endChat(true); else if (e.code === 'Escape') this.endChat(false); return; }
      if (e.code === 'Tab') e.preventDefault();
      if (this.paused) return;
      // A bound key is the game's during a match, where the browser lets a page have it; and so is any key with Ctrl
      // held, which is crouch: in full screen a Chromium browser shows the page Ctrl+W and Ctrl+T before it acts on them.
      if (e.ctrlKey || this.binds.action(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.down(e.code, e.timeStamp);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.letGo());
    canvas.addEventListener('mousedown', (e) => {
      if (!this.active || this.paused) return;
      if (document.pointerLockElement !== canvas) { canvas.requestPointerLock?.()?.catch?.(() => {}); return; }
      this.down('Mouse' + e.button, e.timeStamp);
    });
    addEventListener('mouseup', (e) => this.held.delete('Mouse' + e.button));
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (!this.active || this.paused || document.pointerLockElement !== canvas || !this.me) return;
      const zoom = this.engine.camera.fov / this.settings.fov;
      const s = this.settings.sens * 0.00011 * zoom, dy = this.settings.invertY === 'on' ? -e.movementY : e.movementY;
      this.me.yaw -= e.movementX * s; this.me.pitch = clamp(this.me.pitch - dy * s, -1.5, 1.5);
      recoilPulled(this.me.rec, -dy * s, -e.movementX * s);
      this.look.x += e.movementX; this.look.y += dy;
    });
    // The roll is the game's while a match is played: left to the browser, Ctrl (crouch) with the wheel zooms the page.
    addEventListener('wheel', (e) => { if (!this.active || this.paused) return; e.preventDefault(); this.cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: false });      // always, whatever is bound
  }
  /** A key or a button went down in a match: it is held from now, and what its action does at once happens. */
  /** at: when the key or button went down, on performance.now()'s clock (an event's timeStamp). */
  down(input, at = 0) {
    this.held.add(input);
    const a = this.binds.action(input); if (!a) return;
    if (this.watchOn) { if (a === 'fire') this.watchStep = 1; else if (a === 'aim') this.watchStep = -1; }      // while down in Sabotage: the next soldier, the one before
    if (a === 'fire') { this.firePressed = true; this.fireAt = at; }
    else if (a === 'aim') { if (this.settings.aim !== 'hold') this.aimOn = !this.aimOn; }      // click to aim and click again to stop, or hold (Settings)
    else if (a === 'reload') this.startReload();
    else if (a === 'mode') this.nextMode();
    else if (a === 'sprint') this.dropAim();
    else if (a === 'next' || a === 'prev') this.cycleWeapon(a === 'next' ? 1 : -1);
    else if (a === 'chat') { if (!this.net.local) this.beginChat(); }
    else if (WEAPON_ORDER.includes(a)) this.switchWeapon(a);
  }
  /** Is this action's key or button down? A scripted match (debugInput.keys) names the default keys, whatever the player has bound. */
  act(a) {
    const b = this.binds.inputs(a); if (this.held.has(b[0]) || this.held.has(b[1])) return true;
    const dk = this.debugInput?.keys; return dk ? DEFAULTS[a].some((c) => c && dk.includes(c)) : false;
  }
  /** Nothing is held any more: the pause opened, or the window lost the keyboard. */
  letGo() { this.held.clear(); this.aimOn = false; }
  cycleWeapon(dir) { const me = this.me; if (!me) return; const n = WEAPON_ORDER.length; this.switchWeapon(WEAPON_ORDER[(WEAPON_ORDER.indexOf(me.weapon) + dir + n) % n]); }
  beginChat() { this.chatting = true; const i = document.getElementById('chatin'); i.classList.remove('hidden'); i.value = ''; document.exitPointerLock(); setTimeout(() => i.focus(), 0); this.held.clear(); }
  endChat(send) { const i = document.getElementById('chatin'); if (send && i.value.trim()) this.net.send({ t: 'chat', s: i.value.trim() }); i.classList.add('hidden'); i.blur(); this.chatting = false; this.engine.canvas.requestPointerLock?.()?.catch?.(() => {}); }

  // ------------------------------------------------------------------ protocol
  onMessage(m) {
    if (m.t === 'hi') this.way = wayOf(m.opts?.aim);      // known before the level is built; the weapons go by it (this.aim) once handleHi has run
    if (m.t === 'hi') { this.pendingHi = m; return; }
    if (!this.ready) { this.msgQueue.push(m); return; }
    const me = this.me;
    this.coach?.message(m);      // the coach (?coach=1) reads along
    switch (m.t) {
      case 'join': this.addEnt(m.e); break;
      case 'left': this.roster.delete(m.id); this.chars.remove(m.id); break;
      case 'snap': {
        const t = performance.now() / 1000; this.health?.snap(t * 1000); this.trace?.snap(t * 1000);
        for (const s of m.s) {
          if (me && s[0] === me.id) { me.hp = s[8]; continue; }
          this.chars.get(s[0])?.push(t, s);
        }
        break;
      }
      case 'spawn': {
        if (!me || m.id !== me.id) break;
        me.pos.set(m.p[0], m.p[1], m.p[2]); me.vel.set(0, 0, 0); me.yaw = m.yw; me.pitch = 0; me.alive = true; me.hp = 100; me.crouch = false; me.lean = me.leanOff = 0; me.slide = 0; me.reload = null; me.bolt = -1;
        me.deadT = 0; me.rec = newRecoil(); me.sway = newSway(); me.burst = 0; me.fall = null;
        if (!this.obj) this.refill(); else for (const k of WEAPON_ORDER) { const a = me.ammo[k]; a.mag = WEAPONS[k].mag; a.res = Math.max(a.res, WEAPONS[k].mag * 2); }
        this.vm.setWeapon(me.weapon); this.hud.death(null); this.engine.hurt = 0;
        // the first time they stand in a match with friendly fire: it is said under the sights, where a hit on their own side will be
        if (this.ff && !this.ffTold) { this.ffTold = true; this.hud.ownSide('Friendly fire is on', '', 5); }
        break;
      }
      case 'fire': this.remoteFire(m); break;
      case 'dmg': {
        if (!me) break;
        if (m.id === me.id) {
          me.hp = m.hp; this.engine.hurt = Math.min(1, this.engine.hurt + 0.35 + m.amt / 90); me.shake = Math.min(1, me.shake + m.amt / 50);
          this.hud.damageFrom(Math.atan2(-(m.from[0] - me.pos.x), -(m.from[2] - me.pos.z))); this.audio.ui('hurt');
          if (m.own) this.hud.ownSide('Hit by your own side', this.roster.get(m.by)?.name || '', 3);      // friendly fire: who of their own side it was
        }
        if (m.by === me.id && m.id !== me.id && m.own) { this.hud.hitmarker(m.kill, true); this.hud.ownSide('Own side'); this.audio.ui('hit'); }      // friendly fire: another mark, the words under the sights, and never the sound of a kill
        else if (m.by === me.id && m.id !== me.id) { this.hud.hitmarker(m.kill); this.audio.ui(m.kill ? 'kill' : m.zone === 'head' ? 'head' : 'hit'); }
        break;
      }
      case 'kill': {
        const v = this.roster.get(m.id), k = this.roster.get(m.by);
        if (v) v.d = m.d; if (k && m.by !== m.id) k.k = m.k;
        if (this.match) this.match.ts = m.ts;
        const mine = me && (m.id === me.id || m.by === me.id);
        this.hud.killfeed(k?.name || '?', v?.name || '?', m.w, m.hs, mine, m.by === m.id, !!m.own);
        // where the shot came from: whoever fired it, or the blast that did it, which throws its dead away from it
        const blast = m.w === 'blast' ? this.lastBlast : null, shotFrom = blast ? blast.at : m.by === m.id ? null : me && m.by === me.id ? me.pos : this.chars.get(m.by)?.pos;
        this.chars.get(m.id)?.die(shotFrom, m.w, m.hs);
        if (blast && me && m.id === me.id && this.trace?.on) this.shots?.blast(blast.h, blast.by, 0, true);
        if (me && m.id === me.id) {
          me.alive = false; me.deadT = 0; me.lean = 0; me.slide = 0; me.killer = m.by === m.id ? (blast ? 'a blast' : '') : k?.name || ''; me.reload = null; this.audio.ui('death'); this.aimOn = false; for (const a of ['fire', 'aim']) for (const i of this.binds.inputs(a)) this.held.delete(i);      // a held trigger does not fire for the next life
          if (m.own && me.killer) me.killer = `your own side: ${me.killer}`;      // friendly fire: the line that names the killer says so ("Killed by your own side: …")
          this.hud.ownSide('');                                   // and the words under the sights make room for it
          // which way the player goes down: away from the shot, as far as there is room, onto either side
          const from = blast ? blast.at : m.by === m.id ? null : this.chars.get(m.by)?.pos, dx = from ? me.pos.x - from.x : 0, dz = from ? me.pos.z - from.z : 0, l = Math.hypot(dx, dz) || 1;
          const wall = from && this.world.raycast(me.pos.x, me.pos.y + 0.3, me.pos.z, dx / l, 0, dz / l, 1, 'solid'), room = from ? clamp((wall ? wall.t : 1) - 0.35, 0, 0.5) : 0;
          me.fall = { x: dx / l * room, z: dz / l * room, side: Math.random() < 0.5 ? -1 : 1 };
        }
        break;
      }
      case 'match': {
        this.match = { ...this.match, ...m };
        if (m.phase === 'end' && !this.ended) { this.ended = true; this.hud.banner(m.winner === this.name ? 'Victory' : 'Match over', m.winner === 'Draw' ? 'A draw' : m.winner ? `${m.winner} wins` : '', this.sab ? 'Next match starting…' : 'Next round starting…'); this.audio.ui('objective'); }
        if (m.phase === 'play' && this.ended && !this.obj) { this.ended = false; this.hud.banner(null); }
        break;
      }
      case 'flag': this.onFlag(m); break;
      case 'sab': this.onSab(m); break;
      case 'sabp': if (this.sab) this.sab.act = { who: m.who, kind: m.kind, p: m.p }; break;
      case 'goods': this.onGoods(m); break;
      case 'side': {                                        // Sabotage evened the sides before a round: this soldier fights for the other one now
        const r = this.roster.get(m.id); if (!r) break;
        r.team = m.team; r.crew = m.crew;
        if (me && m.id === me.id) { me.team = m.team; this.hud.subtitle('Control', `You are on the ${m.team === 1 ? 'blue' : 'red'} side now.`); } else this.chars.add(r);
        break;
      }
      case 'reset': for (const r of this.roster.values()) { r.k = 0; r.d = 0; r.c = 0; r.pl = 0; r.df = 0; } m.pickups.forEach((on, i) => this.setPickup(i, on)); break;
      case 'pk': {
        this.setPickup(m.i, m.on);
        if (!m.on && me && m.by === me.id) { for (const k of WEAPON_ORDER) me.ammo[k].res = WEAPONS[k].reserve; this.audio.ui('pickup'); this.hud.chat('Supply', 'Ammunition restocked'); }
        break;
      }
      case 'obj': this.obj = m; this.objP = { p: 0, left: m.time, en: 0 }; this.hud.setObjective(m); this.audio.ui('objective'); break;
      case 'objp': if (this.obj) { this.objP = m; this.hud.objProgress(this.obj.kind, m.p, m.left, m.en); } break;
      case 'say': this.hud.subtitle(m.who, this.binds.fill(m.s)); this.audio.ui('radio'); break;
      case 'mission': this.ended = true; this.hud.setObjective(null); this.hud.banner(m.win ? 'Mission complete' : 'Mission failed', `Time ${(m.time / 60) | 0}:${String(m.time % 60).padStart(2, '0')}`, 'Press Esc to return to the menu'); this.audio.ui('objective'); break;
      case 'chat': this.hud.chat(this.roster.get(m.id)?.name || '?', m.s); break;
      case 'full': this.onKicked?.(`Server is full (${MAX_PLAYERS} players)`); break;
    }
  }
  addEnt(e) { this.roster.set(e.id, { ...e }); if (!this.me || e.id !== this.me.id) this.chars.add(e); }
  setPickup(i, on) { const p = this.built?.pickups[i]; if (p) p.group.visible = on; }

  async handleHi(m) {
    const { level, built } = await this.ensureLevel(m.level);
    this.level = level; this.built = built; this.mode = m.mode; this.card = {};
    this.ff = ffSaid(m); this.ffTold = false;      // friendly fire: the match says so in its greeting; a server of an older build says nothing, and a round hits no teammate
    // The way of shooting is the match's (docs/sdlc/shooting-choice/spec.md): 'real', or 'easy' where the greeting says so
    // (a server of an older build says nothing: real). this.W is the weapons as that way has them; what a shot does
    // (spreadOf, swayOf, kick) goes by the weapon it is handed, so nothing below asks which way it is.
    this.aim = wayOf(m.opts?.aim); this.W = weaponsOf(this.aim);
    { const line = this.net.local ? null : otherWayLine(m.opts?.aim, this.wayAsked); if (line) this.hud.chat('Shooting', line, 15000); }      // a room keeps its own way: say so to a player who asked for the other
    this.teams = m.mode === 'tdm' || m.mode === 'ctf' || m.mode === 'sab';
    this.sab = m.sab ? this.readSab(m.sab) : null; this.sabJob = ''; this.charge.show(this.sab && !this.sab.one ? this.sab.sites : null); if (!this.sab?.one) this.charge.set(this.sab?.charge);
    // each flag with its stand: the sim says where that is in this match (a server from before floors does not: then the level's own, on the ground)
    const stand = (i) => { const s = level.flags[i + 1]; return { x: s[0], y: s[2] ?? (level.bounds.groundY || 0), z: s[1] }; };
    this.flagState = m.flags ? m.flags.map(([at, by, x, y, z, hx, hy, hz], i) => ({ at, by, x, y, z, home: hx === undefined ? stand(i) : { x: hx, y: hy, z: hz } })) : null; this.flagJob = '';
    this.flags.show(this.flagState ? this.flagState.map((f) => f.home) : null); this.flags.set(this.flagState);
    this.world = this.chars.world = new World(levelColliders(level, !!m.opts?.goods));      // with dangerous goods a hazard's box says which hazard it is
    this.setGoods(m.opts?.goods ? m.goods || [] : null);
    this.initPlayer(m.id);
    for (const e of m.ents) { this.addEnt(e); if (e.id === m.id) this.me.team = e.team; }
    m.pickups.forEach((on, i) => this.setPickup(i, on));
    this.match = m.match;
    this.ready = true;
    this.coach?.begin();
    const q = this.msgQueue; this.msgQueue = []; for (const x of q) this.onMessage(x);
  }

  /** Capture the flag: something happened to a flag (shared/ctf.js). Keeps where it is and says what this player needs to know. */
  onFlag(m) {
    const f = this.flagState?.[m.f - 1], me = this.me; if (!f) return;
    f.at = m.at; f.by = m.at === HELD ? m.by : 0; [f.x, f.y, f.z] = m.p;
    if (m.ev === 'reset') { f.home = { x: m.p[0], y: m.p[1], z: m.p[2] }; this.flags.show(this.flagState.map((s) => s.home)); }      // a new match: the flag is on its stand, which may be the other base now
    if (m.ev === 'reset' || !me) return;
    const who = this.roster.get(m.by), name = who?.name || 'Someone', ours = m.f === me.team, mine = m.by === me.id;
    if (m.ev === 'cap') { if (who) who.c = m.c; if (this.match) this.match.ts = m.ts; }
    const say = m.ev === 'take' ? (ours ? `${name} has our flag. Stop them.` : mine ? 'You have their flag. Bring it home.' : `${name} has their flag. Cover them.`)
      : m.ev === 'drop' ? (ours ? 'Our flag is on the ground. Get to it.' : 'Their flag is on the ground. Pick it up.')
      : m.ev === 'back' ? (ours ? (m.by ? `${mine ? 'You' : name} got our flag back.` : 'Our flag is back on its stand.') : 'Their flag is back on its stand.')
      : ours ? `${name} captured our flag.` : mine ? 'Flag captured.' : `${name} captured their flag.`;
    this.hud.subtitle('Control', say); this.audio.ui(ours && (m.ev === 'take' || m.ev === 'cap') ? 'alarm' : !ours && (m.ev === 'cap' || (m.ev === 'take' && mine)) ? 'objective' : 'radio');
  }
  /** Capture the flag, once a frame: the flags in the scene, a marker on each, and the order of the moment. mk: the compass markers to add to. */
  flagFrame(mk, brg) {
    const me = this.me, cam = this.engine.camera, st = this.flagState, mine = me.team - 1, own = st[mine], their = st[1 - mine];
    const stand = (i) => st[i].home;
    this.flags.update(this.engine.time, (id) => { const c = this.chars.get(id); return c && c.alive && c.placed ? c : null; }, me.alive ? me.id : -1);
    const carry = their.at === HELD && their.by === me.id, mate = their.at === HELD && !carry;
    // the order of the moment, most pressing first
    const job = carry ? (own.at ? 'Hold their flag until ours is home' : 'Bring their flag home') : own.at === HELD ? 'Stop their carrier' : own.at === DOWN ? 'Get our flag back'
      : mate ? 'Cover our carrier' : their.at === DOWN ? 'Pick up their flag' : `Take the ${me.team === 1 ? 'red' : 'blue'} flag`;
    if (job !== this.flagJob) { this.flagJob = job; this.hud.setObjective({ n: 0, i: 0, text: job, kind: 'flag' }); }
    for (const i of [0, 1]) {
      const f = st[i], isOwn = i === mine;
      // where its marker points: the flag itself, or, for the flag on this player's back, the stand to carry it to
      const at = !isOwn && carry ? stand(mine) : f.at === HELD ? this.chars.get(f.by)?.pos : f.at === DOWN ? f : stand(i);
      const word = isOwn ? (f.at === HELD ? 'Stop' : f.at === DOWN ? 'Return' : 'Defend') : carry ? (own.at ? 'Hold' : 'Capture') : mate ? 'Cover' : 'Take';
      if (!at || this.ended || (isOwn && carry && !own.at)) { this.hud.flagMark(i, 0, 0, '', false); continue; }      // carrying to their own stand: one marker there is enough
      const dist = Math.hypot(at.x - me.pos.x, at.z - me.pos.z), up = upDown(at.y - me.pos.y), p = _b.set(at.x, at.y + (f.at === HELD && !(!isOwn && carry) ? 3.1 : 2.8), at.z), v = _c.copy(p).applyMatrix4(cam.matrixWorldInverse); p.project(cam);
      this.hud.flagMark(i, (p.x * 0.5 + 0.5) * innerWidth, (-p.y * 0.5 + 0.5) * innerHeight, `${word} ${Math.round(dist)} m${arrow(up)}`, dist > 3 && v.z < 0 && Math.abs(p.x) < 0.94 && p.y > -0.8 && p.y < 0.8);
      mk.push({ kind: 'obj', team: i + 1, bearing: brg(at.x, at.z), dist, up });      // the colour says whose flag; the word is on the marker in the world; up: on a floor above or below
    }
  }

  // ------------------------------------------------------------------ dangerous goods (shared/goods.js)
  /**
   * The level's hazards as a match begins with them. state: what the sim says of each (Goods.state(): 0 it stands
   * there, -1 it is gone, or the seconds until its blast), or null in a match without the option: then they are
   * scenery, all standing. A built level is kept from match to match, so what the last one hid is shown again here.
   */
  setGoods(state) {
    const all = levelHazards(this.level);
    this.fx.clearScorch(); this.lastBlast = null; this.blastT = 0; this.blastN = 0;
    for (const h of all) this.built.showProp(h.i, true);
    // size: its blast beside a cylinder's; top: where the flame of its hiss comes out; hiss: until when it hisses (0: it does not)
    this.goods = state && all.map((h) => ({ ...h, name: KINDS[h.kind]?.name || 'hazard', size: (KINDS[h.kind]?.reach ?? GOODS.reach) / GOODS.reach, top: new THREE.Vector3(h.c[0], h.c[1] + h.h[1], h.c[2]),
      at: new THREE.Vector3(h.c[0], h.c[1], h.c[2]), box: this.world.boxes.find((b) => b.hazard === h.k), gone: false, hiss: 0, by: 0, jet: 0, dir: [0, 1, 0] }));
    if (state) state.forEach((v, k) => { const h = this.goods[k]; if (!h) return; if (v < 0) this.goodsGone(h); else if (v > 0) this.goodsHiss(h, v, 0, false); });
  }
  /** Hazard h is broken and hisses for `left` s: a flame from its valve, tilted a little, and the whistle. */
  goodsHiss(h, left, by, sound = true) {
    const a = Math.random() * 6.2832, tilt = 0.25 + Math.random() * 0.3, l = Math.hypot(tilt, 1);
    h.by = by; h.hiss = performance.now() / 1000 + left; h.jet = 0; h.dir = [Math.sin(a) * tilt / l, 1 / l, Math.cos(a) * tilt / l];
    if (sound) this.audio.hiss([h.top.x, h.top.y, h.top.z], left);
  }
  /** Hazard h is gone: not drawn, nothing to hit or to stand behind, a scorch mark on the floor under it. */
  goodsGone(h) {
    h.hiss = 0; h.gone = true; this.built.showProp(h.i, false);
    if (h.box) this.world.switchBox(h.box.i, false);
    const floor = this.world.floorAt(h.at.x, h.at.y + 0.1, h.at.z, 4);
    if (floor != null) this.fx.scorch(h.k, h.at.x, floor, h.at.z, BLAST.scorch * h.size);
  }
  /** Hazard h stands there again. */
  goodsBack(h) {
    h.hiss = 0; h.gone = false; h.by = 0; this.built.showProp(h.i, true); this.fx.unscorch(h.k);
    if (h.box) this.world.switchBox(h.box.i, true);
  }
  /** The sim says what happened to a hazard: it hisses, it went off (with who is hurt), it is back; or a new match began with all of them. */
  onGoods(m) {
    const all = this.goods, me = this.me; if (!all) return;
    if (m.ev === 'reset') { for (const h of all) this.goodsBack(h); return; }
    const h = all[m.k]; if (!h) return;
    if (m.ev === 'hiss') this.goodsHiss(h, m.left, m.by);
    else if (m.ev === 'back') this.goodsBack(h);
    else if (m.ev === 'blast') {
      const now = performance.now() / 1000, far = h.at.distanceTo(this.engine.camera.position);
      this.blastN = now - this.blastT < BANG.row ? this.blastN + 1 : 1; this.blastT = now;      // the how-manieth of a row that goes off together
      this.goodsGone(h);
      this.fx.blast(h.at, h.size, Math.min(1, BANG.full / this.blastN)); this.audio.blast([h.at.x, h.at.y, h.at.z], BANG.loud * h.size, this.blastN === 1);
      if (me && far < BANG.shake) me.shake = Math.min(1.6, me.shake + 1.4 * h.size * (1 - far / BANG.shake));
      this.lastBlast = { h, by: m.by, at: h.at };              // the kills that follow are its doing (the sim says the blast first)
      const mine = me && m.hit.find((x) => x[0] === me.id);
      if (mine && this.trace?.on) this.shots?.blast(h, m.by, mine[1], false);
    }
  }
  /** Once a frame: the flame of every hazard that hisses. */
  goodsFrame(dt, now) {
    for (const h of this.goods) {
      if (!h.hiss) continue;
      if (now > h.hiss + 3) { h.hiss = 0; continue; }          // its blast never came (the match ended): the flame goes out
      h.jet += JET.rate * dt; const n = h.jet | 0; h.jet -= n;
      this.fx.jet(h.top, h.dir[0], h.dir[1], h.dir[2], n);
    }
  }

  // ------------------------------------------------------------------ Sabotage (shared/sabotage.js)
  /**
   * What the sim says of a match of rounds (Sabotage.state(), or OneLife.state() of team deathmatch with One life), as
   * this page keeps it. one: One life, a match without a charge; shown: its last seconds, everyone still up is on the
   * compass. leftAt: when `left` was said, on performance.now()'s clock.
   */
  readSab(m, was = null) {
    const [at, by, x, y, z, site] = m.charge, [who, kind, p] = m.act;
    return { ...was, one: !!m.one, shown: !!m.shown, round: m.round, attack: m.attack, stage: m.stage, left: m.left, leftAt: performance.now() / 1000, time: m.time, won: m.won, win: m.win,
      sites: m.sites.map(([id, sx, sy, sz]) => ({ id, x: sx, y: sy, z: sz })), charge: { at, by, x, y, z, site }, act: { who, kind, p } };
  }
  /** Seconds on the round's clock, or on the fuse, now: the sim says it now and then, and it runs on between. */
  sabLeft() { const s = this.sab; return s.stage === LIVE ? Math.max(0, s.left - (performance.now() / 1000 - s.leftAt)) : s.left; }
  /** Something happened in the match: keeps what the sim says and tells this player what they need to know. */
  onSab(m) {
    if (!this.sab) return;
    if (m.ev === 'clock') { this.sab.left = m.left; this.sab.leftAt = performance.now() / 1000; this.sab.stage = m.stage; return; }
    const s = this.sab = this.readSab(m, this.sab), me = this.me; if (!s.one) this.charge.set(s.charge);
    if (this.match) this.match.ts = [0, ...m.won];
    if (!me) return;
    if (s.one) return this.onOne(m, s);
    const att = me.team === s.attack, who = this.roster.get(m.by), name = who?.name || 'Someone', mine = m.by === me.id, say = (t) => this.hud.subtitle('Control', t);
    if (m.ev === 'round') {
      this.hud.banner(null); this.sabJob = ''; this.audio.ui('radio');
      say((m.round === SAB.half + 1 ? 'The sides swap. ' : '') + (att ? (s.charge.by === me.id ? 'You carry the charge. Set it at A or B.' : 'Attack: get the charge to A or B.') : 'Defend A and B.'));
    } else if (m.ev === 'take') { if (mine) say('You carry the charge. Set it at A or B.'); else if (att) say(`${name} carries the charge. Cover them.`); if (att) this.audio.ui(mine ? 'objective' : 'radio'); }
    else if (m.ev === 'drop') { if (att) { say('The charge is on the ground. Pick it up.'); this.audio.ui('radio'); } }
    else if (m.ev === 'set') { if (who) who.pl = (who.pl || 0) + 1; say(att ? `The charge is set at ${s.charge.site}. Keep them off it.` : `The charge is set at ${s.charge.site}. Disarm it.`); this.audio.ui(att ? 'objective' : 'alarm'); this.sabTick = 0; }
    else if (m.ev === 'disarm') { if (who) who.df = (who.df || 0) + 1; }
    else if (m.ev === 'blast') {
      const p = _a.set(s.charge.x, s.charge.y + 0.4, s.charge.z), d = p.distanceTo(this.engine.camera.position);
      this.audio.blast([p.x, p.y, p.z]); this.fx.flash(p, 9, 900); me.shake = Math.min(1.6, me.shake + 14 / Math.max(6, d));
      for (let i = 0; i < 46; i++) {                        // smoke that rolls out and up, and sparks
        const a = Math.random() * 6.2832, v = 2 + Math.random() * 7, up = Math.random() * 5;
        this.fx.emit(p.x, p.y, p.z, Math.cos(a) * v, up, Math.sin(a) * v, 1.6 + Math.random() * 2, 0.5, 3.4, 0.22, 0.21, 0.2, 0.55, 0, -0.5, 1.6);
        if (i % 2) this.fx.emit(p.x, p.y, p.z, Math.cos(a) * v * 2.2, 3 + up * 2, Math.sin(a) * v * 2.2, 0.5 + Math.random() * 0.6, 0.09, 0.02, 3, 1.6, 0.5, 1, 1, 9, 0.6);
      }
    } else if (m.ev === 'over') {
      const won = m.winner === me.team;
      this.hud.banner(won ? 'Round won' : 'Round lost', m.why, `Blue ${m.won[0]} · Red ${m.won[1]} · first to ${s.win}`); this.audio.ui(won ? 'won' : 'lost');
    }
  }
  /** One life (shared/onelife.js): what a player is told when a round begins, when its last seconds begin and when it ends. */
  onOne(m, s) {
    const me = this.me, say = (t) => this.hud.subtitle('Control', t);
    if (m.ev === 'round') { this.hud.banner(null); this.sabJob = ''; this.audio.ui('radio'); say((m.round === ONE.half + 1 ? 'The sides swap bases. ' : '') + 'One life. Who goes down is out until the next round.'); }
    else if (m.ev === 'show') { this.audio.ui('alarm'); say(`${ONE.show} seconds. Everyone still up is on the compass.`); }
    else if (m.ev === 'over') {
      const won = m.winner === me.team;
      this.hud.banner(!m.winner ? 'Round drawn' : won ? 'Round won' : 'Round lost', m.why, `Blue ${m.won[0]} · Red ${m.won[1]} · first to ${s.win}`); this.audio.ui(won ? 'won' : 'lost');
    }
  }
  /** One life, once a frame: the order of the moment, everyone still up on the compass in a round's last seconds, the header. */
  oneFrame(mk, brg, from) {
    const s = this.sab, me = this.me, left = this.sabLeft(), shown = s.shown && s.stage === LIVE;
    const job = !me.alive || s.stage === 'over' ? '' : s.stage === FREEZE ? `One life · round ${s.round}` : shown ? 'Everyone is on the compass: finish it' : 'One life: the side still standing has the round';
    if (job !== this.sabJob) { this.sabJob = job; this.hud.setObjective(job ? { n: 0, i: 0, text: job, kind: 'flag' } : null); }
    const up = [0, 0, 0], all = [0, 0, 0];
    for (const r of this.roster.values()) {
      all[r.team]++;
      const c = r.id === me.id ? null : this.chars.get(r.id), alive = r.id === me.id ? me.alive : !!c?.alive;
      if (!alive) continue;
      up[r.team]++;
      if (shown && c?.placed && !this.ended) mk.push({ kind: 'obj', team: r.team, bearing: brg(c.pos.x, c.pos.z), dist: Math.hypot(c.pos.x - from.x, c.pos.z - from.z), up: upDown(c.pos.y - from.y) });      // in their side's colour, with how far and whether above or below
    }
    this.sabAsk = null; this.sabP = 0;
    this.hud.setMatch({ left: Math.ceil(left), tdm: true, fuse: shown, a: s.won[0], al: `Blue ${up[1]}/${all[1]}`, b: s.won[1], bl: `Red ${up[2]}/${all[2]}` });
  }
  /** Once a frame: the charge in the scene, its ticking, the order of the moment, a marker on each site and on the charge, the bar. mk: the compass markers to add to. */
  sabFrame(mk, brg, now, from) {      // from: where the distances are told from (this player, or the soldier they watch)
    if (this.sab.one) return this.oneFrame(mk, brg, from);
    const s = this.sab, me = this.me, cam = this.engine.camera, ch = s.charge, att = me.team === s.attack, left = this.sabLeft(), set = ch.at === C_SET;
    const who = (id) => { const c = this.chars.get(id); return c && c.alive && c.placed ? c : null; };
    this.charge.update(this.engine.time, who, me.alive ? me.id : -1, left);
    if (set && s.stage === LIVE && now >= this.sabTick) { this.audio.tick([ch.x, ch.y + 0.2, ch.z], left); this.sabTick = now + tickEvery(left); }
    const carry = ch.at === C_HELD && ch.by === me.id, carrier = ch.at === C_HELD && !carry ? who(ch.by) : null;
    // the order of the moment
    const job = !me.alive || s.stage === 'over' ? '' : s.stage === FREEZE ? (att ? (carry ? 'You carry the charge' : 'Attack') : 'Defend') + ` · round ${s.round}`
      : set ? (att ? `Keep them off the charge at ${ch.site}` : `Disarm the charge at ${ch.site}`)
      : att ? (carry ? 'You carry the charge: set it at A or B' : ch.at === C_DOWN ? 'Pick up the charge' : 'Cover the carrier') : 'Defend A and B';
    if (job !== this.sabJob) { this.sabJob = job; this.hud.setObjective(job ? { n: 0, i: 0, text: job, kind: 'flag' } : null); }
    // markers: each site until a charge is set; the charge for the attackers, and for everyone once it is set
    const pin = (key, at, lift, text, show, compass) => {
      if (!show || this.ended) { this.hud.pin(key, 0, 0, '', false); return; }
      const dist = Math.hypot(at.x - from.x, at.z - from.z), up = upDown(at.y - from.y), p = _b.set(at.x, at.y + lift, at.z), v = _c.copy(p).applyMatrix4(cam.matrixWorldInverse); p.project(cam);
      this.hud.pin(key, (p.x * 0.5 + 0.5) * innerWidth, (-p.y * 0.5 + 0.5) * innerHeight, `${text} ${Math.round(dist)} m${arrow(up)}`, dist > 3 && v.z < 0 && Math.abs(p.x) < 0.94 && p.y > -0.8 && p.y < 0.8);
      mk.push({ kind: 'obj', bearing: brg(at.x, at.z), dist, up, ...compass });
    };
    s.sites.forEach((site, i) => pin('site' + i, site, 2.4, site.id, !set && s.stage !== 'over', { label: site.id }));
    const at = set || ch.at === C_DOWN ? ch : carrier ? carrier.pos : null;
    pin('charge', at || ch, set ? 1.5 : ch.at === C_DOWN ? 1.2 : 2.5, set ? (att ? 'Hold' : 'Disarm') : ch.at === C_DOWN ? 'Pick up' : 'Cover', !!at && (set || att) && s.stage === LIVE, { hot: true });
    // the bar: to set, standing on the ground inside a site with the charge; to disarm, beside a set charge
    let ask = null;
    if (me.alive && s.stage === LIVE) {
      if (carry && s.sites.some((x) => Math.hypot(me.pos.x - x.x, me.pos.z - x.z) <= SAB.site && Math.abs(me.pos.y - x.y) < 0.3)) ask = 'Hold {use} to set the charge';
      else if (set && !att && Math.hypot(me.pos.x - ch.x, me.pos.z - ch.z) <= SAB.reach && Math.abs(me.pos.y - ch.y) < 1.5) ask = s.act.kind === 'disarm' && s.act.who !== me.id ? `${this.roster.get(s.act.who)?.name || 'Someone'} is disarming it` : 'Hold {use} to disarm';
    }
    this.sabAsk = ask; this.sabP = ask && s.act.who === me.id ? s.act.p : 0;
    // the header: rounds won, and how many of each side are still up
    const up = [0, 0, 0], all = [0, 0, 0];
    for (const r of this.roster.values()) { all[r.team]++; if (r.id === me.id ? me.alive : this.chars.get(r.id)?.alive) up[r.team]++; }
    this.hud.setMatch({ left: Math.ceil(left), tdm: true, fuse: set, a: s.won[0], al: `Blue ${up[1]}/${all[1]}`, b: s.won[1], bl: `Red ${up[2]}/${all[2]}` });
  }
  /**
   * Sabotage, while down: the view follows a living soldier of this side from behind; fire and aim step to the next and
   * the one before. With the whole side down it stays where it was. False while there is nothing to show yet.
   */
  watchFrame(dt) {
    const me = this.me, cam = this.engine.camera, mates = [];
    for (const c of this.chars.map.values()) if (c.alive && c.placed && c.info.team === me.team) mates.push(c);
    if (!mates.length) { this.watchC = null; this.hud.watch(this.watchId ? 'Your side is down' : null); return !!this.watchId; }
    mates.sort((a, b) => a.info.id - b.info.id);
    let i = mates.findIndex((c) => c.info.id === this.watchId), fresh = i < 0; if (fresh) i = 0;
    if (this.watchStep) { i = (i + this.watchStep + mates.length) % mates.length; fresh = true; }
    this.watchStep = 0;
    const c = mates[i], sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), hx = c.pos.x, hy = c.pos.y + WATCH.head, hz = c.pos.z;
    if (c.info.id !== this.watchId) { this.watchId = c.info.id; fresh = true; }
    this.watchC = c;
    // behind and above their head, nearer when a wall is in the way
    const len = Math.hypot(WATCH.back, WATCH.up), dx = sy * WATCH.back / len, dy = WATCH.up / len, dz = cy * WATCH.back / len;
    const hit = this.world.raycast(hx, hy, hz, dx, dy, dz, len + 0.3, 'solid'), d = hit ? Math.max(0.35, hit.t - 0.3) : len;
    _d.set(hx + dx * d, hy + dy * d, hz + dz * d);
    if (fresh) cam.position.copy(_d); else cam.position.lerp(_d, Math.min(1, dt * WATCH.ease));
    cam.rotation.set(-0.1 + c.pitch * 0.6, c.yaw, 0);
    if (Math.abs(cam.fov - this.settings.fov) > 0.01) { cam.fov = this.settings.fov; cam.updateProjectionMatrix(); }
    this.hud.watch(c.info.name, mates.length > 1);
    return true;
  }

  remoteFire(m) {
    this.audio.shot(m.w, [m.o[0], m.o[1], m.o[2]]);
    this.chars.get(m.id)?.fired();                          // his rifle comes up
    const quiet = !!WEAPONS[m.w]?.quiet;                    // a silenced weapon: no mark on the compass, no flash, no tracer
    if (!quiet && this.me && (this.me.team === 0 || this.roster.get(m.id)?.team !== this.me.team)) this.hud.gunfire(m.o[0], m.o[2]);
    m.e.forEach((end, i) => this.remoteShot(m, end, i, quiet));      // one entry per pellet
  }
  remoteShot(m, end, i, quiet = false) {
    const o = _a.set(m.o[0], m.o[1], m.o[2]), e = _b.set(...end), dir = _c.copy(e).sub(o), len = dir.length() || 1; dir.divideScalar(len);
    const [mr, mu, ma] = HOLD.muzzle, hl = Math.hypot(dir.x, dir.z) || 1, low = this.chars.get(m.id)?.flags & 1;      // the mouth of the rifle the others see at his shoulder
    const muzzle = _d.copy(o).addScaledVector(dir, ma); muzzle.x -= dir.z / hl * mr; muzzle.z += dir.x / hl * mr; muzzle.y += low ? HOLD.muzzleLow : mu;
    if (i === 0 && !quiet) this.fx.flash(muzzle, 0.55, 22);
    if (i % 2 === 0 && !quiet) this.fx.tracer(muzzle, e);
    const h = this.world?.raycast(o.x, o.y, o.z, dir.x, dir.y, dir.z, len + 0.3, 'bullet');
    if (h && h.t > len - 0.6) { this.fx.impact(e, _n.set(h.nx, h.ny, h.nz), h.surf); if (Math.random() < 0.5) this.audio.impact(h.surf, [e.x, e.y, e.z]); }
    else if (this.me) {
      const cam = this.engine.camera.position, t = clamp(_n.copy(cam).sub(o).dot(dir), 0, len), dist = _n.copy(o).addScaledVector(dir, t).distanceTo(cam);
      if (dist < 0.9 && t > len - 1.2) this.fx.impact(e, _n.copy(dir).negate(), 'flesh', false);
      else if (dist < 2 && t > 3) this.audio.whiz([_n.x, _n.y, _n.z]);
      else for (const c of this.chars.map.values()) if (c.alive && Math.abs(c.pos.x - e.x) < 0.5 && Math.abs(c.pos.z - e.z) < 0.5 && e.y > c.pos.y && e.y < c.pos.y + 1.9) { this.fx.impact(e, _n.copy(dir).negate(), 'flesh', false); break; }
    }
  }

  // ------------------------------------------------------------------ weapons
  /** With click-to-aim the sights stay up until something ends it: a second click, a reload, a weapon change, a sprint, dying. */
  dropAim() { this.aimOn = false; }
  switchWeapon(name) {
    const me = this.me; if (!me || !me.alive || me.weapon === name) return;
    this.dropAim();
    me.weapon = name; me.reload = null; me.bolt = -1; me.rec = newRecoil(); me.sway = newSway(); me.burst = 0; this.vm.setWeapon(name); this.audio.click('draw');
  }
  /** What one pull of the trigger fires with this weapon (MODES in shared/weapons.js). A player's choice is kept by weapon, through a switch and a death. */
  modeOf(name) { const m = WEAPONS[name].modes, mine = this.fireMode[name]; return m.includes(mine) ? mine : m[0]; }
  /** The mode key: the weapon's next way to fire. A weapon with one way says so with a dry click. */
  nextMode() {
    const me = this.me; if (!me || !me.alive || me.burst) return;
    const m = WEAPONS[me.weapon].modes; if (m.length < 2) { this.audio.click('dry'); return; }
    this.fireMode[me.weapon] = m[(m.indexOf(this.modeOf(me.weapon)) + 1) % m.length]; this.audio.click('boltup');
  }
  startReload() {
    const me = this.me; if (!me || !me.alive || me.reload) return;
    const w = WEAPONS[me.weapon], a = me.ammo[me.weapon];
    if (a.mag >= w.mag || a.res <= 0) return;
    me.reload = { t: 0, dur: w.reload, cues: this.vm.reloadCues() }; me.bolt = -1; this.dropAim();
  }
  /** Metres the head can go to the side (side: 1 right, -1 left) before something is in its way. */
  leanRoom(side) {
    const me = this.me, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), y = me.pos.y + me.eye - 0.06;
    let free = LEAN.reach + LEAN.pad;
    for (const a of [0, 0.13, -0.13]) {                      // the middle of the head, its front and its back
      const x = me.pos.x - sy * a, z = me.pos.z - cy * a;
      for (const kind of ['solid', 'sight']) { const h = this.world.raycast(x, y, z, cy * side, 0, -sy * side, free, kind); if (h) free = h.t; }
    }
    return Math.max(0, free - LEAN.pad);
  }
  /** What spreadOf needs to know of the player. A slide shoots like a walk: its speed would spoil the aim, and it is no steady crouch. */
  stance(ads, speed) { const me = this.me, slide = me.slide > 0; return { ads, speed: slide ? Math.min(speed, 4.6) : speed, bloom: me.rec.bloom, air: !me.grounded, crouch: me.crouch && !slide, rested: me.rested }; }
  /**
   * Resting a weapon (docs/sdlc/rest-weapon/spec.md). Is there a rest before the player, the top of a solid within REST.ahead m
   * the way they look (REST in shared/weapons.js)? How high over the feet the view is with the weapon on it, or 0.
   * Crouched under something, the view goes no higher than there is room for.
   */
  restAt() {
    const me = this.me, at = (this.restSpot ||= { near: 0, fwd: 0 }), top = restAhead(this.world, me.pos.x, me.pos.y, me.pos.z, me.yaw, PLAYER.radius, at);
    const eye = restEye(top, me.crouch && !this.world.canStand(me.pos.x, me.pos.y, me.pos.z) ? PLAYER.crouchHeight - 0.1 : PLAYER.eye);
    if (eye) {                                                 // forward to the top's edge, and no further than the head has room
      const fwd = restLean(at.near), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw); let free = fwd + 0.25;
      if (fwd > 0) for (const kind of ['solid', 'sight']) { const h = this.world.raycast(me.pos.x, me.pos.y + eye - 0.06, me.pos.z, -sy, 0, -cy, free, kind); if (h) free = h.t; }
      at.fwd = Math.max(0, free - 0.25);
    }
    return eye;
  }
  /** Resting a weapon. The pose the others see: a soldier with his weapon on a rest is as high as the rest, whatever the crouch key says. */
  crouched() { const me = this.me; return me.perched ? me.eye < (PLAYER.crouchEye + PLAYER.eye) / 2 : me.crouch; }
  tryFire(now) {
    const me = this.me, w = this.W[me.weapon], a = me.ammo[me.weapon];
    if (me.reload || this.vm.drawT < 1 || me.bolt >= 0) { me.burst = 0; return; }
    if (now < me.nextFire) return;
    if (a.mag <= 0) { me.burst = 0; if (this.firePressed) { this.audio.click('dry'); this.startReload(); } return; }
    // one pull fires: rounds until it is let go (auto), BURST rounds or what the magazine holds (three), or one round
    const mode = this.modeOf(me.weapon);
    if (me.burst > 0) me.burst--;
    else if (mode !== 'auto') { if (!this.firePressed) return; if (mode === 'three') me.burst = BURST - 1; }
    a.mag--; me.nextFire = now + 60 / w.rpm; me.lastShot = now;
    const cam = this.engine.camera, ads = this.vm.adsT;
    const speed = Math.hypot(me.vel.x, me.vel.z);
    const spread = spreadOf(w, this.stance(ads, speed));
    const o = cam.getWorldPosition(_a);
    this.vm.fire(a.mag === 0);
    this.engine.camera.updateMatrixWorld(); this.vm.update({ dt: 0, speed, grounded: me.grounded, ads: this.adsWanted, sprint: false, look: { x: 0, y: 0 }, reload: -1, bolt: -1, hidden: this.scoped });
    this.vm.current.group.updateMatrixWorld(true);
    const ends = [], hits = [], struck = [], pellets = w.pellets || 1; let far = 0;      // struck: the hazards its pellets ended on, [hazard, pellet] (dangerous goods)
    const rec = this.trace?.on && this.shots ? [] : null;   // for the trace's shot record: each pellet's way
    for (let p = 0; p < pellets; p++) {                     // a shotgun throws several pellets inside the same cone
    const r = Math.sqrt(Math.random()) * spread, th = Math.random() * Math.PI * 2;
    const dir = _b.set(Math.cos(th) * Math.tan(r), Math.sin(th) * Math.tan(r), -1).normalize().applyQuaternion(cam.quaternion);
    // world + characters
    const wh = this.world.raycast(o.x, o.y, o.z, dir.x, dir.y, dir.z, w.range, 'bullet');
    let best = wh ? wh.t : w.range, victim = null, zone = null;
    for (const c of this.chars.map.values()) {
      if (!c.alive || !canHit(this.ff, me, c.info)) continue;      // with friendly fire a teammate is tested like an enemy: the round stops at the first soldier it meets, and he shields whoever stands behind him
      const h = c.hit(o, dir, best);
      if (h) { best = h.t; victim = c; zone = h.zone; }
    }
    let surf = wh && !victim ? wh.surf : null;
    const wy = this.level.env.water?.y;
    if (!victim && wy != null && dir.y < -0.01) { const tw = (wy - o.y) / dir.y; if (tw > 0 && tw < best) { best = tw; surf = 'water'; } }
    const end = _c.copy(o).addScaledVector(dir, best);
    if (victim) { far = best; this.fx.impact(end, _n.copy(dir).negate(), 'flesh', false); this.audio.impact('flesh', [end.x, end.y, end.z]); }
    else if (surf === 'water') { this.fx.impact(end, _n.set(0, 1, 0), 'water', false); }
    else if (wh) { this.fx.impact(end, _n.set(wh.nx, wh.ny, wh.nz), wh.surf); if (p < 2) this.audio.impact(wh.surf, [end.x, end.y, end.z]); }
    const muzzle = this.scoped ? _d.copy(o).addScaledVector(dir, 1.2) : this.vm.muzzleWorld(_d);
    if (p % 2 === 0) this.fx.tracer(muzzle, end);
    ends.push([end.x, end.y, end.z].map((v) => Math.round(v * 100) / 100)); if (victim) hits.push([victim.id, zone, p]);
    const hazard = !victim && surf !== 'water' && wh ? wh.hazard : -1; if (hazard >= 0) struck.push([hazard, p]);
    rec?.push([dir.x, dir.y, dir.z, best, victim ? 'flesh' : surf, hazard]);
    }
    if (rec) this.shots.shot(me.weapon, o, cam, rec, hits, spread, this.stance(ads, speed), speed, this.firePressed && this.fireAt ? performance.now() - this.fireAt : null);      // before the shot is sent: what the rules refuse of it comes after its own line
    this.fireAt = 0;
    if (!w.bolt) { const ej = this.vm.ejectWorld(_n); this.fx.shell(ej, V().set(1.6 + Math.random(), 1.6 + Math.random(), 0.3 * Math.random()).applyQuaternion(cam.quaternion).add(me.vel), this.world.floorAt(ej.x, ej.y, ej.z, 12) ?? me.pos.y); }
    else me.bolt = 0;
    this.audio.shot(me.weapon);
    kick(w, me.rec, ads, me.crouch, Math.random, me.rested); me.shake = Math.min(1, me.shake + (me.rested ? 0.05 : 0.12));
    const shot = { t: 'fire', w: me.weapon, o: [o.x, o.y, o.z].map((v) => Math.round(v * 100) / 100), e: ends, hits };
    if (struck.length) shot.g = struck;                     // the sim judges it as it judges a hit on a soldier (Goods.claims)
    this.net.send(shot);
    const card = this.card[me.weapon] ||= { name: w.name, shots: 0, hits: 0, head: 0, last: 0 };      // what this weapon's shots have done: shown on a training level
    card.shots++; if (hits.length) { card.hits++; card.last = Math.round(far); if (hits.some((h) => h[1] === 'head')) card.head++; }
    this.coach?.shot(now, w, hits, ads);
    if (a.mag === 0 && a.res > 0) setTimeout(() => this.me === me && me.weapon && this.startReload(), 250);
  }

  // ------------------------------------------------------------------ frame
  frame(dt) {
    if (!this.active) return;
    this.net.update(dt); this.trace?.lap('sim');
    { const report = this.health?.frame(performance.now(), this.net.ping); if (report) this.net.send(report); }
    if (this.pendingHi && !this.loadingHi) { const m = this.pendingHi; this.pendingHi = null; this.loadingHi = this.handleHi(m).finally(() => { this.loadingHi = null; }); }
    const me = this.me; if (!me || !this.world) return;
    const now = performance.now() / 1000, cam = this.engine.camera;
    const frozen = this.paused || this.chatting;
    const di = this.debugInput;
    if (di) { if (di.yaw != null) me.yaw = di.yaw; if (di.pitch != null) me.pitch = di.pitch; }
    const fireHeld = !frozen && (this.act('fire') || di?.fire), adsHeld = !frozen && ((this.settings.aim === 'hold' ? this.act('aim') : this.aimOn) || di?.ads);
    if (di?.fire && !this._dbgFire) this.firePressed = true; this._dbgFire = di?.fire;

    let watching = false;                                   // Sabotage: down, and the view is with a soldier of one's side
    if (me.alive) {
      // ---- movement
      const still = frozen || this.sab?.stage === FREEZE;      // the start of a Sabotage round: they look about and stand
      const f = still ? 0 : (this.act('forward') ? 1 : 0) - (this.act('back') ? 1 : 0), s = still ? 0 : (this.act('right') ? 1 : 0) - (this.act('left') ? 1 : 0);
      const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
      let wx = -sy * f + cy * s, wz = -cy * f - sy * s; const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
      const wantCrouch = !frozen && this.act('crouch'), v = me.vel;
      // slide (SLIDE): a crouch pressed in a sprint carries the player on the way they were running
      if (wantCrouch && !this.crouchHeld && me.sprinting && me.grounded && now - me.slideAt > SLIDE.rest) {
        const sp = Math.hypot(v.x, v.z);
        if (sp > 5) { me.slide = SLIDE.time; me.slideX = v.x / sp; me.slideZ = v.z / sp; this.audio.slide(); }
      }
      this.crouchHeld = wantCrouch;
      const sliding = me.slide > 0;
      if (wantCrouch || sliding) me.crouch = true; else if (me.crouch && this.world.canStand(me.pos.x, me.pos.y, me.pos.z)) me.crouch = false;
      const w = this.W[me.weapon];
      this.adsWanted = adsHeld && !me.reload && this.vm.drawT > 0.6;
      const sprint = !frozen && this.act('sprint') && f > 0 && !this.adsWanted && !me.crouch && !me.reload && now - me.lastShot > 0.25;
      me.sprinting = sprint;
      // leaning (Q, E): not in a sprint, a slide or the air, and at a walk
      const leanTo = frozen || sprint || sliding || me.airT > 0.15 ? 0 : (this.act('leanR') ? 1 : 0) - (this.act('leanL') ? 1 : 0);
      const max = me.crouch ? 2.3 : this.adsWanted || leanTo ? 2.9 : sprint ? 6.7 : 4.6;
      const jump = !still && this.act('jump') && !this.jumpHeld;
      let slideSpeed = 0;
      if (sliding && me.grounded) {                          // the keys do not steer it; a jump ends it and keeps its speed
        slideSpeed = SLIDE.end + (SLIDE.speed - SLIDE.end) * me.slide / SLIDE.time; v.x = me.slideX * slideSpeed; v.z = me.slideZ * slideSpeed;
        me.slide -= dt;
        if (jump) { v.y = 6.6; me.grounded = false; this.audio.step(me.surf, null, 0.8); }
      } else if (me.grounded) {
        const sp = Math.hypot(v.x, v.z);
        if (sp > 0) { const drop = Math.max(sp, 2) * 9 * dt, k = Math.max(0, sp - drop) / sp; v.x *= k; v.z *= k; }
        const cur = v.x * wx + v.z * wz, add = clamp(max - cur, 0, 60 * dt); v.x += wx * add; v.z += wz * add;
        if (jump) { v.y = 6.6; me.grounded = false; this.audio.step(me.surf, null, 0.8); }
      } else {
        const cur = v.x * wx + v.z * wz, add = clamp(max * 0.55 - cur, 0, 14 * dt); v.x += wx * add; v.z += wz * add;
      }
      this.jumpHeld = this.act('jump');
      v.y -= 20 * dt;
      const wasG = me.grounded, vyBefore = v.y, yBefore = me.pos.y;
      const res = this.world.moveCharacter(me.pos, v, dt, me.crouch ? PLAYER.crouchHeight : PLAYER.height, wasG);
      me.grounded = res.grounded; if (res.surf) me.surf = res.surf;
      if (sliding && (me.slide <= 0 || !me.grounded || Math.hypot(v.x, v.z) < slideSpeed * 0.6)) { me.slide = 0; me.slideAt = now; }      // run out, off the ground, or into something
      me.airT = me.grounded ? 0 : me.airT + dt;
      if (wasG && me.grounded && me.pos.y - yBefore > 0.06) me.stepOff -= me.pos.y - yBefore;       // smooth step-ups
      if (!wasG && me.grounded && vyBefore < -5) { this.vm.landT = Math.min(1.5, -vyBefore / 9); me.shake += 0.15; this.audio.step(me.surf, null, 1.6); }
      me.stepOff += (0 - me.stepOff) * Math.min(1, dt * 14);
      const speed = Math.hypot(v.x, v.z);
      if (me.grounded && !sliding) { me.stepDist += speed * dt; const stride = sprint ? 2.5 : 2.0; if (me.stepDist > stride) { me.stepDist = 0; this.audio.step(me.surf, null, me.crouch ? 0.4 : sprint ? 1.2 : 0.8); } }
      me.eye += ((me.slide > 0 ? SLIDE.eye : me.perched ? me.restEye : me.crouch ? PLAYER.crouchEye : PLAYER.eye) - me.eye) * Math.min(1, dt * 12);      // on a rest, the view is with the weapon
      me.fwd += ((me.perched ? me.restFwd : 0) - me.fwd) * Math.min(1, dt * 12);
      // A rested weapon: no key. The bipod sets itself when the sights are up, the player has stood still for
      // REST.still s and a rest is before them. Two things, apart: `perched`, the weapon lies on the top and the view is
      // with it, for as long as there is a top the way the player looks; `rested`, the bipod is set and the weapon steady.
      // A turn past the arc takes `rested` until the weapon has been still again, and leaves the view where it is; a
      // step, the sights down, or no top ahead takes both. What the kick has moved the view by is not the player's
      // turning, and does not count.
      {
        const can = !!w.rest && this.adsWanted && this.vm.adsT > 0.5 && me.grounded && !sliding && speed < REST.slow, was = me.perched;
        const ownYaw = me.yaw - me.rec.side, ownPitch = me.pitch - me.rec.up, level = ownPitch <= REST.up && ownPitch >= -REST.down;
        me.stillT = can ? me.stillT + dt : 0;
        const eye = can && level ? this.restAt() : 0;                  // where the view would be with the weapon on the rest ahead, or 0
        if (me.rested && (!eye || Math.abs(Math.atan2(Math.sin(ownYaw - me.restYaw), Math.cos(ownYaw - me.restYaw))) > REST.arc)) { me.rested = false; me.stillT = 0; }
        if (!me.rested && eye && me.stillT >= REST.still) { me.rested = true; me.restYaw = ownYaw; }
        me.perched = !!eye && (me.rested || me.perched);
        if (me.perched) { me.restEye = eye; me.restFwd = this.restSpot.fwd; }
        if (me.perched !== was) this.audio.click(me.perched ? 'boltback' : 'boltup');
      }
      // the head follows the keys to the side, eased, and stops short of whatever is beside it
      {
        const step = dt / LEAN.time, k = Math.abs(me.lean = clamp(leanTo, me.lean - step, me.lean + step)), grow = LEAN.reach * step * 1.6;
        let off = clamp(Math.sign(me.lean) * k * k * (3 - 2 * k) * LEAN.reach, me.leanOff - grow, me.leanOff + grow);
        if (off) off = Math.sign(off) * Math.min(Math.abs(off), this.leanRoom(Math.sign(off)));
        me.leanOff = off;
      }

      // ---- weapon logic
      if (me.reload) {
        const r = me.reload; r.t += dt;
        while (r.cues.length && r.t / r.dur >= r.cues[0][0]) this.audio.click(r.cues.shift()[1]);
        if (r.t >= r.dur) { const a = me.ammo[me.weapon], n = Math.min(w.mag - a.mag, a.res); a.mag += n; a.res -= n; me.reload = null; if (this.level.training) a.res = w.reserve; }
      }
      if (me.bolt >= 0) { const prev = me.bolt, cue = (at) => prev < at && me.bolt >= at; me.bolt += dt / (60 / w.rpm * 0.85); if (cue(0.17)) this.audio.click('boltup'); if (cue(0.25)) this.audio.click('boltback'); if (cue(0.29)) { const ej = this.vm.ejectWorld(_n); this.fx.shell(ej, V().set(1.5, 1.4, 0).applyQuaternion(cam.quaternion), me.pos.y); } if (cue(0.53)) this.audio.click('boltfwd'); if (cue(0.645)) this.audio.click('boltdown'); if (me.bolt >= 1) me.bolt = -1; }
      // ---- camera: the view as it is now, this frame's mouse movement included. A shot leaves along it.
      this.scoped = me.weapon === 'marksman' && this.vm.adsT > 0.82 && this.adsWanted;
      this.engine.scope += ((this.scoped ? 1 : 0) - this.engine.scope) * Math.min(1, dt * 22);
      const targetFov = this.settings.fov + (w.adsFov - this.settings.fov) * this.vm.adsT + (sprint || me.slide > 0 ? 5 : 0);
      me.fov += (targetFov - me.fov) * Math.min(1, dt * 14);
      me.roll += ((me.slide > 0 ? 0.03 : -s * 0.012 * Math.min(1, speed / 4)) - me.roll) * Math.min(1, dt * 8);      // a slide tips the view a little
      me.bob += dt * (me.grounded ? speed : 0) * 1.9;
      const bobY = Math.sin(me.bob * 2) * 0.012 * Math.min(1, speed / 4.6) * (1 - this.vm.adsT * 0.7);
      me.shake = Math.max(0, me.shake - dt * 4);
      const sh = me.shake * me.shake * 0.012, shp = (Math.random() - 0.5) * sh, shy = (Math.random() - 0.5) * sh;
      const lean = me.leanOff / LEAN.reach, roll = me.roll - LEAN.roll * lean;
      // sway: with the sights up the view drifts by what the position leaves of it, and a round goes where it points
      const sway = swayStep(me.sway, dt, swayOf(w, { speed, crouch: me.crouch && !sliding, rested: me.rested }), this.vm.adsT);
      cam.position.set(me.pos.x + cy * me.leanOff - sy * me.fwd, me.pos.y + me.eye + me.stepOff + bobY - this.vm.landT * 0.05 - LEAN.drop * Math.abs(lean) * me.eye / PLAYER.eye, me.pos.z - sy * me.leanOff - cy * me.fwd);      // me.fwd: forward onto a rest
      cam.rotation.set(me.pitch + shp + sway.p, me.yaw + shy + sway.y, roll);
      if (Math.abs(cam.fov - me.fov) > 0.01) { cam.fov = me.fov; cam.updateProjectionMatrix(); }
      if ((fireHeld || me.burst > 0) && !this.ended && !(this.sab && this.sab.stage !== LIVE)) this.tryFire(now);      // in Sabotage nobody fires before a round runs or after it is decided. me.burst: rounds of a burst still to come, the trigger let go or not
      this.firePressed = false;
      // recoil: a shot's kick lands over the next frames and comes back once the trigger rests
      const [kp, ky] = recoilStep(w, me.rec, dt, now - me.lastShot);
      if (kp || ky) { me.pitch = clamp(me.pitch + kp, -1.5, 1.5); me.yaw += ky; cam.rotation.set(me.pitch + shp + sway.p, me.yaw + shy + sway.y, roll); }
      this.vm.update({ dt, speed, grounded: me.grounded, ads: this.adsWanted, sprint, look: this.look, reload: me.reload ? me.reload.t / me.reload.dur : -1, bolt: me.bolt, hidden: this.scoped, rested: me.perched });
      this.look.x = this.look.y = 0;

      // ---- net
      const use = !frozen && this.act('use'); if (use !== me.use) { me.use = use; this.net.send({ t: 'use', on: use }); }
      this.sendT += dt;
      if (this.sendT >= 0.05) {
        this.sendT = 0;
        const r2 = (x) => Math.round(x * 100) / 100;
        this.net.send({ t: 'st', p: [r2(me.pos.x), r2(me.pos.y), r2(me.pos.z)], yw: Math.round(me.yaw * 1000) / 1000, pt: Math.round(me.pitch * 1000) / 1000, f: (this.crouched() ? 1 : 0) | (speed > 0.6 ? 2 : 0) | (sprint ? 4 : 0) | (me.grounded ? 0 : 8) | (this.adsWanted ? 16 : 0) | leanBits(lean) | (me.slide > 0 ? SLIDING : 0), w: me.weapon });
      }
      // ---- hud
      const a = me.ammo[me.weapon];
      if (this.level.training) { this.hud.rangeCard(this.card[me.weapon] || { name: w.name, shots: 0, hits: 0, head: 0, last: 0 }); this.hud.weaponCard(me.weapon, this.aim); }
      this.hud.setAmmo(a.mag, a.res, w.name, w.slot, a.mag <= w.mag * 0.25, { size: w.mag, reload: me.reload ? me.reload.t / me.reload.dur : -1, ammo: me.ammo, mode: this.modeOf(me.weapon) });
      this.hud.setRested(me.rested, me.perched, !!w.bipod);
      const px = Math.tan(spreadOf(w, this.stance(this.vm.adsT, speed))) * (innerHeight / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      this.hud.setCrosshair(Math.max(3, px), this.vm.adsT < 0.5 && !sprint && !me.reload);
    } else if (this.sab && (me.deadT += dt) > (me.fall ? WATCH.after : 0) && this.watchFrame(dt)) {
      // Sabotage: down until the next round, and watching one's own side
      watching = true; this.engine.scope = 0; this.firePressed = false;
      this.vm.update({ dt, speed: 0, grounded: true, ads: false, sprint: false, look: this.look, reload: -1, bolt: -1, hidden: true });
      this.hud.setCrosshair(0, false); this.hud.death(null);
    } else {
      // death camera: the legs go, the head comes down faster and faster and lands on its side with a small bounce
      if (!this.sab) me.deadT += dt;
      this.engine.scope = 0;
      const f = me.fall || { x: 0, z: 0, side: 1 }, t = me.deadT, k = Math.min(1, t / 0.55), down = k * k, after = Math.max(0, t - 0.55), bounce = Math.exp(-after * 9) * Math.abs(Math.sin(after * 20)) * (t > 0.55 ? 0.05 : 0);
      const side = me.leanOff *= Math.max(0, 1 - dt * 8);      // killed leaning: the head falls from where it was
      cam.position.set(me.pos.x + f.x * down + Math.cos(me.yaw) * side, me.pos.y + 0.17 + (me.eye - 0.17) * (1 - down) + bounce, me.pos.z + f.z * down - Math.sin(me.yaw) * side);
      cam.rotation.set(me.pitch * (1 - down) + down * 0.12, me.yaw, f.side * (down * 1.2 - bounce * 2));
      this.vm.update({ dt, speed: 0, grounded: true, ads: false, sprint: false, look: this.look, reload: -1, bolt: -1, hidden: true });
      this.hud.setCrosshair(0, false);
      if (!this.ended) this.hud.death(this.sab ? (me.fall ? (me.killer ? `Killed by ${me.killer}` : 'Down until the next round') : 'You play the next round') : me.killer ? `Killed by ${me.killer} — redeploying…` : 'Redeploying…');
    }
    if (this.watchOn !== watching) { this.watchOn = watching; if (!watching) this.hud.watch(null); }
    if (me.alive) this.watchId = 0;
    this.engine.hurt = Math.max(me.alive ? (me.hp < 35 ? (35 - me.hp) / 70 : 0) : this.watchOn ? 0 : 0.9, this.engine.hurt - dt * 0.9);
    this.hud.setHealth(me.alive ? me.hp : 0);

    // ---- world
    this.trace?.lap('you');
    this.chars.update(dt, now - this.interp, me.team); this.trace?.lap('soldiers');
    this.coach?.frame(dt, now); this.trace?.lap('coach');
    if (this.goods) this.goodsFrame(dt, now);
    cam.updateMatrixWorld();
    const fw = cam.getWorldDirection(_a);
    this.audio.setListener(cam.position, fw);

    // ---- objective marker / prompt
    if (this.obj && this.obj.at && !this.ended) {
      const at = this.obj.at, p = _b.set(at[0], at[1] + 1.2, at[2]), dist = Math.hypot(at[0] - me.pos.x, at[2] - me.pos.z);
      const v = p.clone().applyMatrix4(cam.matrixWorldInverse); p.project(cam);
      const x = (p.x * 0.5 + 0.5) * innerWidth, y = (-p.y * 0.5 + 0.5) * innerHeight;
      // the diamond only shows while the objective is in view; the compass carries the direction otherwise
      this.hud.marker(x, y, `${Math.round(dist)} m${arrow(upDown(at[1] - me.pos.y))}`, v.z < 0 && Math.abs(p.x) < 0.94 && p.y > -0.8 && p.y < 0.72);
      const near = this.obj.kind === 'interact' && dist < 2.4 && me.alive;
      this.hud.prompt(near ? this.obj.prompt : null, this.objP?.p || 0);
    } else { this.hud.marker(0, 0, '', false); this.hud.prompt(this.sab ? this.sabAsk : null, this.sabP || 0); }
    if (!this.paused && !this.chatting && !this.debugInput && document.pointerLockElement !== this.engine.canvas) this.hud.prompt('Click to take control');
    // ---- compass: objective, nearby ammo, (hostile gunfire is added by the HUD from remoteFire)
    {
      const mk = this.compassMk || (this.compassMk = []); mk.length = 0;
      const view = watching && this.watchC ? this.watchC : me, at = view.pos;      // whose place and heading the compass and the markers are told from
      const brg = (x, z) => Math.atan2(x - at.x, -(z - at.z)) * 57.29578;
      if (this.obj?.at && !this.ended) mk.push({ kind: 'obj', bearing: brg(this.obj.at[0], this.obj.at[2]), dist: Math.hypot(this.obj.at[0] - me.pos.x, this.obj.at[2] - me.pos.z), up: upDown(this.obj.at[1] - me.pos.y) });
      if (this.flagState) this.flagFrame(mk, brg);
      if (this.sab) this.sabFrame(mk, brg, now, at);
      const pk = this.level.pickups;
      for (let i = 0; i < pk.length; i++) { const d = Math.hypot(pk[i].x - at.x, pk[i].z - at.z); if (d < 30 && this.built?.pickups[i]?.group.visible) mk.push({ kind: 'ammo', bearing: brg(pk[i].x, pk[i].z), dist: d, up: upDown(pk[i].y - 0.35 - at.y) }); }      // a box floats 0.35 m over its floor
      this.hud.setCompass(((-view.yaw * 57.29578) % 360 + 360) % 360, mk, at);
    }
    // ---- match header + scoreboard
    if (this.mode !== 'campaign' && this.match && !this.sab) {
      const mine = this.roster.get(me.id);
      const fs = this.flagState;
      this.hud.setMatch(this.teams ? { left: this.match.left, tdm: true, a: this.match.ts[1], al: 'Blue', b: this.match.ts[2], bl: 'Red', fa: fs && FLAG_AT[fs[0].at], fb: fs && FLAG_AT[fs[1].at] } : this.match.limit >= 999 ? { left: this.match.left, a: mine?.k ?? 0, al: 'Kills', b: mine?.d ?? 0, bl: 'Deaths' } : { left: this.match.left, a: mine?.k ?? 0, al: 'Kills', b: this.match.limit, bl: 'To win' });      // a match without a kill limit (the coach's) shows deaths instead
    }
    const showScores = (this.act('scores') || (this.ended && this.mode !== 'campaign')) && !this.paused;
    if (showScores) this.hud.scoreboard(true, { title: `${this.level.name} · ${this.level.training ? 'Training' : MODES[this.mode]}${this.sab?.one ? ' · One life' : ''}`, ff: this.ff, teams: this.teams, extra: this.mode === 'ctf' ? [['Flags', 'c']] : this.sab && !this.sab.one ? [['Set', 'pl'], ['Disarmed', 'df']] : [], rank: this.mode === 'ctf' ? 'c' : '', rows: [...this.roster.values()].filter((r) => r.crew !== 'target').map((r) => ({ ...r, me: r.id === me.id })) });
    else this.hud.scoreboard(false);
    this.hud.update(dt, me.yaw);
  }
}
