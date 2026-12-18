// Player profiles: the people who take turns in one browser, each under a name of their own, with their own settings,
// controls and coach record (docs/sdlc/player-profiles/). The game calls a profile a player.
//
// Stored:   irontide               the machine's settings, the list of players [{ id, name }] and who played last
//           irontide.p.<id>        one player's settings (and their name once more, should the list be lost)
//           irontide.coach.<id>    one player's coach record (coach.js)
// A tab plays as one player and keeps that through a reload (sessionStorage); a new tab opens as who played last. A tab
// writes only its own player's two entries, and reads `irontide` again before every write to it, so what a second tab
// did to the list is not written over. An entry of an id the list does not know is never touched.
//
// Before there were players the browser held `irontide` with everything in it, and `irontide.coach`. open() makes the
// first player of that, in steps that may be cut off anywhere: the next load finishes them. An older build finds none
// of its fields in `irontide`, plays with defaults, and writes the list back as it found it.
import { LEVELS, DEFAULT_LEVEL } from '../../shared/levels/index.js';
import { crewsOf } from '../../shared/crews.js';
import { MAX_PLAYERS } from '../../shared/sim.js';
import { Binds } from './binds.js';
import { WAYS } from '../../shared/weapons.js';

export const NAME_MAX = 16;                     // characters of a player's name, and of a callsign
const FILE_MAX = 1 << 20, FILE_V = 1;           // a player's file: at most this many bytes; the form this build writes
const ROOT = 'irontide', PKEY = 'irontide.p.', CKEY = 'irontide.coach.', OLD_COACH = 'irontide.coach', TAB = 'irontide.tab';
const ID = /^p[1-9]\d{0,8}$/;
const MODES = ['range', 'quick', 'campaign', 'multi', 'coach'], SKILLS = ['easy', 'normal', 'hard'], ON = ['on', 'off'];
/** What a player owns, as the settings object names it. `m` is theirs but for `m.server`, which is the machine's. */
export const FIELDS = ['name', 'sens', 'invertY', 'aim', 'fov', 'mode', 'shooting', 'q', 'c', 'm', 'look', 'keys'];

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const one = (v, list, d) => (list.includes(v) ? v : d);
// Full screen in a match starts on where Ctrl with a letter is a browser's key (Linux, Windows): there Ctrl+W, crouch
// and forward, closes the tab of a page in a window. On a Mac those keys are Cmd's, and the setting starts off.
const FULL = /Mac|iPhone|iPad/i.test(globalThis.navigator?.platform || '') ? 'off' : 'on';
const text = (v, max, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : d);
const level = (v) => (typeof v === 'string' && Object.hasOwn(LEVELS, v) && !LEVELS[v].training ? v : DEFAULT_LEVEL);
const same = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
const anyName = () => 'Player' + ((Math.random() * 900 + 100) | 0);

/** A player's settings read from anything: what cannot be read gets the game's default. */
const ROUNDS = ['60', '120', '180', '240', '300', '360'];      // Sabotage: the seconds a round may last, as the menu offers them
const LIFE_ROUNDS = ['180', '240', '300', '360'];              // One life (team deathmatch in rounds): the same, from 3:00
export function cleanProfile(raw, callsign) {
  const s = isObj(raw) ? raw : {}, q = isObj(s.q) ? s.q : {}, c = isObj(s.c) ? s.c : {}, m = isObj(s.m) ? s.m : {}, look = isObj(s.look) ? s.look : {};
  const out = {
    name: text(s.name, NAME_MAX, callsign), sens: num(s.sens, 2, 40, 14), invertY: one(s.invertY, ON, 'off'), aim: one(s.aim, ['toggle', 'hold'], 'toggle'), fov: num(s.fov, 60, 100, 78),
    mode: one(s.mode, MODES, 'quick'),
    shooting: one(s.shooting, WAYS, 'real'),      // the way of shooting their own matches are opened with (shooting.js); a player from before the switch, and nonsense: real
    q: { mode: one(q.mode, ['dm', 'tdm', 'ctf', 'sab'], 'dm'), round: one(String(q.round), ROUNDS, '240'), level: level(q.level), bots: Math.round(num(q.bots, 1, MAX_PLAYERS - 1, 9)), skill: one(q.skill, SKILLS, 'normal'), goods: one(q.goods, ON, 'off'), onelife: one(q.onelife, ON, 'off'), lifeRound: one(String(q.lifeRound), LIFE_ROUNDS, '180') },      // goods: dangerous goods, unticked until the player ticks it
    c: { skill: one(c.skill, SKILLS, 'normal') },
    m: { room: text(m.room, 24, 'public'), mode: one(m.mode, ['dm', 'tdm', 'ctf', 'sab', 'campaign'], 'tdm'), round: one(String(m.round), ROUNDS, '240'), level: level(m.level), fill: Math.round(num(m.fill, 0, MAX_PLAYERS, 12)), goods: one(m.goods, ON, 'off'), onelife: one(m.onelife, ON, 'off'), lifeRound: one(String(m.lifeRound), LIFE_ROUNDS, '180') },
    look: { b: one(look.b, crewsOf(1), crewsOf(1)[0]), r: one(look.r, crewsOf(2), crewsOf(2)[0]), d: one(look.d, ['b', 'r'], 'b') },
  };
  // Friendly fire: unticked until the player ticks it. A player stored before there was a tick has no such field, and
  // nothing said is off: the entry's form stays what it is.
  out.q.ff = one(q.ff, ON, 'off'); out.m.ff = one(m.ff, ON, 'off');
  const keys = isObj(s.keys) ? new Binds(s.keys).stored() : null;      // the controls: only what can be read, and only what differs from the defaults
  if (keys) out.keys = keys;
  return out;
}
/** The machine's settings read from anything. A graphics setting no build knows is sorted out by main.js, which has the list. */
function cleanMachine(raw) {
  const s = isObj(raw) ? raw : {};
  return {
    v: 2, quality: !s.v && s.quality === 'high' ? 'auto' : text(s.quality, 16, 'auto'),      // "high" from before there was an "Auto" was the default, never a choice
    auto: isObj(s.auto) && typeof s.auto.gpu === 'string' && typeof s.auto.q === 'string' ? { gpu: s.auto.gpu.slice(0, 200), q: s.auto.q.slice(0, 16) } : null,
    dynres: one(s.dynres, ON, 'on'), perf: one(s.perf, ON, 'off'), trace: one(s.trace, ON, 'off'), full: one(s.full, ON, FULL), volume: num(s.volume, 0, 100, 80),
    server: typeof s.server === 'string' ? s.server.slice(0, 200) : isObj(s.m) && typeof s.m.server === 'string' ? s.m.server.slice(0, 200) : '',
  };
}
/** A coach record from a file: the form coach.js stores, its texts cut, nothing else let through. null if it is none. */
function cleanCoach(raw) {
  if (!isObj(raw) || raw.v !== 1 || !Array.isArray(raw.sessions)) return null;
  const copy = (v, deep) => (typeof v === 'string' ? v.slice(0, 600) : typeof v === 'number' ? (Number.isFinite(v) ? v : 0) : typeof v === 'boolean' || v === null ? v
    : deep > 6 ? null : Array.isArray(v) ? v.slice(0, 4000).map((x) => copy(x, deep + 1)) : isObj(v) ? Object.fromEntries(Object.entries(v).slice(0, 80).map(([k, x]) => [k.slice(0, 40), copy(x, deep + 1)])) : null);
  const n = Number.isFinite, whole = (s) => isObj(s) && isObj(s.m) && isObj(s.n) && Array.isArray(s.find) && Array.isArray(s.deaths) && typeof s.where === 'string' && typeof s.place === 'string'
    && n(s.at) && n(s.dur) && n(s.k) && n(s.d) && (s.lv0 == null || n(s.lv0)) && (s.lv1 == null || n(s.lv1));      // what the report reads without asking
  return { v: 1, level: typeof raw.level === 'number' && Number.isFinite(raw.level) ? raw.level : null, sessions: raw.sessions.filter(whole).slice(-30).map((s) => copy(s, 0)) };
}

export class Profiles {
  /** local, session: the two stores (the browser's by default). Either may be missing or refuse everything. */
  constructor(local, session) {
    const grab = (name) => { try { return window[name]; } catch { return null; } };
    this.ls = local === undefined ? grab('localStorage') : local; this.ss = session === undefined ? grab('sessionStorage') : session;
    this.list = []; this.id = null; this.machine = cleanMachine(null);
    this.kept = true;                           // false once the browser refused to store: the game plays on with what it has
    this.mem = {};                              // settings the store did not take, by player: what the game plays on with
    this.oldCoach = false;                      // the first player's record is still where the old store kept it
  }
  // ---- the store: every call may fail, and says so
  get(k) { try { return this.ls.getItem(k); } catch { return null; } }
  set(k, v) { try { this.ls.setItem(k, v); return true; } catch { this.kept = false; return false; } }
  del(k) { try { this.ls.removeItem(k); return true; } catch { return false; } }
  parse(k) { const t = this.get(k); if (t == null) return null; try { return JSON.parse(t); } catch { return undefined; } }      // undefined: there, and not JSON
  keys(prefix) { const out = []; try { for (let i = 0; i < this.ls.length; i++) { const k = this.ls.key(i); if (k.startsWith(prefix)) out.push(k.slice(prefix.length)); } } catch { /* no store */ } return out; }
  root() { const r = this.parse(ROOT); return isObj(r) ? r : null; }
  /** The players a stored `irontide` lists: what of it can be read, each id once. */
  listOf(r) {
    const seen = new Set(), out = [];
    for (const p of Array.isArray(r?.players) ? r.players : []) if (isObj(p) && typeof p.id === 'string' && ID.test(p.id) && !seen.has(p.id)) { seen.add(p.id); out.push({ id: p.id, name: text(p.name, NAME_MAX, 'Player') }); }
    return out;
  }
  /** Writes `irontide` anew from what is stored now, changed by fn. Only the fields this build knows are kept. */
  change(fn) {
    const r = this.root() || {}, at = { ...cleanMachine(r), players: this.listOf(r), last: r.last };
    if (!at.players.length) at.players = this.list.map((p) => ({ ...p }));
    fn?.(at);
    if (!at.players.some((p) => p.id === at.last)) at.last = at.players[0]?.id;
    const ok = this.set(ROOT, JSON.stringify(at));
    if (ok) this.list = at.players;             // a list the store did not take is not the list
    return ok;
  }
  has(id) { return this.list.some((p) => p.id === id); }
  name(id = this.id) { return this.list.find((p) => p.id === id)?.name || ''; }
  /** A number no player's entry bears yet, listed or not. */
  nextId() { let n = 0; for (const k of [...this.list.map((p) => p.id), ...this.keys(PKEY), ...this.keys(CKEY)]) if (ID.test(k)) n = Math.max(n, +k.slice(1)); return 'p' + (n + 1); }
  entry(id, name, fields) { return JSON.stringify({ v: 1, profile: name, ...fields }); }
  /** A player's settings as stored, read with defaults for what cannot be read. */
  profile(id) { const e = this.parse(PKEY + id); return cleanProfile(isObj(e) ? e : this.mem[id], this.name(id) || 'Player'); }

  // ---- opening
  /** Reads the store, mends it where it must, and returns the settings of the player this tab plays as. */
  open() {
    let r = this.root();
    if (r?.moving) this.finish(r);
    else if (r && !this.listOf(r).length && !('players' in r) && FIELDS.some((k) => k in r)) this.move(r);      // the store of before there were players
    else if (!r || !this.listOf(r).length) this.mend(r);
    r = this.root();
    if (r && this.listOf(r).length) { this.list = this.listOf(r); this.machine = cleanMachine(r); }
    let tab = null; try { tab = this.ss.getItem(TAB); } catch { /* no session store */ }
    this.id = this.has(tab) ? tab : this.has(r?.last) ? r.last : this.list[0].id;
    this.tab();
    return this.settings();
  }
  tab() { try { this.ss.setItem(TAB, this.id); } catch { /* a new tab then opens as who played last */ } }
  /** The settings object the game uses: the machine's and the active player's in one. */
  settings() { const { server, ...machine } = this.machine, p = this.profile(this.id); return { ...machine, ...p, m: { server, ...p.m } }; }
  /** Puts the active player's settings into the game's settings object, in place, and leaves the machine's as they are. */
  into(s) { const p = this.profile(this.id), server = s.m?.server ?? this.machine.server; for (const k of FIELDS) delete s[k]; Object.assign(s, p); s.m = { server, ...p.m }; return s; }
  /** The first player from the old store: their entries first, then the list, then the old record goes. */
  move(old) {
    const id = 'p1', name = text(old.name, NAME_MAX, 'Player'), coach = this.get(OLD_COACH);
    this.list = [{ id, name }]; this.machine = cleanMachine(old); this.mem[id] = cleanProfile(old, name); this.oldCoach = coach != null;
    if (!this.set(PKEY + id, this.entry(id, name, this.mem[id]))) return;
    if (coach != null && !this.set(CKEY + id, coach)) return;
    this.oldCoach = false;
    if (!this.set(ROOT, JSON.stringify({ ...this.machine, players: this.list, last: id, moving: 1 }))) return;
    this.finish(this.root());
  }
  /** A move that got as far as the list: the old record, now kept under the player, goes, and the mark with it. */
  finish(r) {
    const first = this.listOf(r)[0], coach = this.get(OLD_COACH);
    if (!first) { this.del(ROOT); return this.mend(null); }
    if (coach != null && this.get(CKEY + first.id) == null && !this.set(CKEY + first.id, coach)) return;
    if (coach != null && !this.del(OLD_COACH)) return;
    this.list = this.listOf(r);
    this.change();
  }
  /** No list that can be read: one is made of the players whose entries can be, or of a first player. */
  mend(r) {
    const found = [];
    for (const id of this.keys(PKEY)) { const e = ID.test(id) ? this.parse(PKEY + id) : null; if (isObj(e)) found.push({ id, name: text(e.profile, NAME_MAX, text(e.name, NAME_MAX, 'Player')) }); }
    found.sort((a, b) => a.id.slice(1) - b.id.slice(1));
    this.machine = cleanMachine(r);
    if (found.length) this.list = found;
    else { const id = this.nextId(), name = anyName(); this.list = [{ id, name }]; this.set(PKEY + id, this.entry(id, name, cleanProfile(null, name))); }
    this.set(ROOT, JSON.stringify({ ...this.machine, players: this.list, last: this.has(r?.last) ? r.last : this.list[0].id }));
  }

  // ---- while the game runs
  /** What the list says now, another tab's changes too. Whether this tab's player is still on it. */
  listed() { const r = this.root(), l = r ? this.listOf(r) : []; if (l.length) this.list = l; return this.has(this.id); }
  /** Stores the game's settings: the active player's under their entry, the machine's in `irontide`. */
  save(s) {
    const { m = {}, ...rest } = s, { server = '', ...mine } = m, fields = {};
    for (const k of FIELDS) { if (k === 'm') fields.m = mine; else if (k in rest) fields[k] = rest[k]; }      // in the order every entry is written in
    this.machine = cleanMachine({ ...rest, server, v: 2 });
    const there = this.listed();                 // a player removed in another tab is not written back
    const a = there ? this.set(PKEY + this.id, this.entry(this.id, this.name(), fields)) : true;
    if (there && !a) this.mem[this.id] = structuredClone(fields);
    return this.change((r) => Object.assign(r, this.machine)) && a;
  }
  /** This tab plays as `id` from now on. */
  pick(id) { this.listed(); if (!this.has(id)) return false; this.id = id; this.tab(); this.change((r) => { r.last = id; }); return true; }
  /** The first of the list takes over: the active player is gone. */
  fall() { this.id = this.list[0].id; this.tab(); return this.id; }
  /** '' for a name a player may have, or the line that says why not. except: the player who has it already. */
  nameError(name, except) {
    const n = String(name ?? '').trim();
    if (!n) return 'A player needs a name.';
    if (n.length > NAME_MAX) return `A name has ${NAME_MAX} characters at the most.`;
    const other = this.list.find((p) => p.id !== except && same(p.name, n));
    return other ? `There is a player called ${other.name} already.` : '';
  }
  /** A name nobody has: the one asked for, or it with the next free number. */
  freeName(name) {
    if (!this.list.some((p) => same(p.name, name))) return name;
    for (let n = 2; ; n++) { const c = `${name.slice(0, NAME_MAX - String(n).length - 1).trim()} ${n}`; if (!this.list.some((p) => same(p.name, c))) return c; }
  }
  refused(name) { return `${name} could not be saved: the browser has no room left, or does not let this page store anything.`; }
  /** A new player, active at once: { id } or { why }. fields, coach: from a file; without them the game's defaults. */
  add(name, fields, coach) {
    this.listed();
    const why = this.nameError(name); if (why) return { why };
    const n = String(name).trim(), id = this.nextId();
    const undo = () => { this.del(PKEY + id); this.del(CKEY + id); return { why: this.refused(n) }; };
    if (!this.set(PKEY + id, this.entry(id, n, fields || cleanProfile(null, n)))) return undo();
    if (coach && !this.set(CKEY + id, JSON.stringify(coach))) return undo();
    if (!this.change((r) => { r.players = [...r.players.filter((p) => p.id !== id), { id, name: n }]; r.last = id; })) return undo();
    this.id = id; this.tab();
    return { id };
  }
  rename(id, name) {
    this.listed();
    if (!this.has(id)) return { why: 'That player is not here any more.' };
    const why = this.nameError(name, id); if (why) return { why };
    const n = String(name).trim(), e = this.parse(PKEY + id);
    if (!this.change((r) => { for (const p of r.players) if (p.id === id) p.name = n; })) return { why: this.refused(n) };
    if (isObj(e)) this.set(PKEY + id, JSON.stringify({ ...e, profile: n }));
    return { id };
  }
  /** Matches in a player's coach record. */
  matches(id) { const c = this.parse(CKEY + id); return isObj(c) && Array.isArray(c.sessions) ? c.sessions.length : 0; }
  /** Removes a player and their two entries. The last one stays. Removing one who is gone already is no error. */
  remove(id) {
    this.listed();
    if (this.has(id)) {
      if (this.list.length < 2) return { why: 'The last player cannot be removed.' };
      if (!this.change((r) => { r.players = r.players.filter((p) => p.id !== id); })) return { why: 'The browser did not let this page change what it stores.' };
      this.del(PKEY + id); this.del(CKEY + id);
    }
    const moved = !this.has(this.id);
    if (moved) { this.fall(); this.change((r) => { r.last = this.id; }); }
    return { moved };
  }

  // ---- a player in a file
  /** A player as a file: { name: the file's name, text }. Nothing of the machine is in it. */
  file(id) {
    const name = this.name(id), coach = this.parse(CKEY + id);
    const slug = name.replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '') || 'player';
    return { name: `irontide-${slug}.json`, text: JSON.stringify({ irontide: 'profile', v: FILE_V, name, saved: new Date().toISOString(), settings: this.profile(id), coach: cleanCoach(coach) }, null, 1) + '\n' };
  }
  /** Reads a file's text: { why } when it is no player of this game, else { name, fields, coach, here: the id of a player of that name }. */
  read(str, bytes = str.length) {
    if (bytes > FILE_MAX || str.length > FILE_MAX) return { why: 'That file is larger than 1 MB: it is not a player of this game.' };
    let f; try { f = JSON.parse(str); } catch { return { why: 'That file cannot be read: it is not a player of this game.' }; }
    if (!isObj(f) || f.irontide !== 'profile' || typeof f.v !== 'number') return { why: 'That file is not a player of this game.' };
    if (f.v > FILE_V) return { why: 'That file was written by a newer version of the game. Update the game to add this player.' };
    this.listed();
    const callsign = isObj(f.settings) ? text(f.settings.name, NAME_MAX, 'Player') : 'Player', name = text(f.name, NAME_MAX, callsign);
    return { name, fields: cleanProfile(f.settings, name), coach: cleanCoach(f.coach), here: this.list.find((p) => same(p.name, name))?.id || null };
  }
  /** The file's settings and coach record take the place of player `id`'s. Done twice it leaves what once leaves. */
  replace(id, fields, coach) {
    this.listed();
    if (!this.has(id)) return { why: 'That player is not here any more.' };
    if (!this.set(PKEY + id, this.entry(id, this.name(id), fields))) return { why: this.refused(this.name(id)) };
    if (coach) { if (!this.set(CKEY + id, JSON.stringify(coach))) return { why: this.refused(this.name(id)) }; } else this.del(CKEY + id);
    return { id };
  }
  /** Where the active player's coach record is kept. */
  coachKey() { return this.oldCoach ? OLD_COACH : CKEY + this.id; }
}
