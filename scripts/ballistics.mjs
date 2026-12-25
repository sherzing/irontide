// What the weapon table does to a target, in numbers: the game's own firing maths (shared/weapons.js) against its
// own hit volumes and its own server checks. Run it after changing a weapon, the sway, the recoil or the server's
// fire checks.
//   node scripts/ballistics.mjs            every table, then the checks; exit code 1 if a check fails
//   node scripts/ballistics.mjs table      one table: sheets | table | first | spray | taps | server | easy
//   WEAPONS=<file> node scripts/ballistics.mjs table      the same table for another weapons file (one from before the
//                                          sway was built counts as: no sway, its cone with the sights up)
// THE TABLE is the weapons model's measure (docs/sdlc/weapons-model/spec.md, Acceptance 1): a plate of 0.5 x 1.0 m, the
// manuals' target, aimed at its middle, and the aim left alone. The older tables shoot at a soldier, 1.8 m tall and
// standing still, aimed at mid-chest. Nobody corrects the aim: a player who pulls down does better.
// EASY is the other way of shooting a match can be played by (docs/sdlc/shooting-choice/spec.md, Acceptance 1): the
// live game's, from before the weapons model. It is fired beside the live game's own weapons file, kept word for word
// in scripts/weapons-live.js, and has to give its figures to the last digit.
// Chance is drawn from one fixed start, so two runs print the same.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { hitCharacter, World } from '../shared/collision.js';
import { GameSim, TICK } from '../shared/sim.js';

const T = await import(process.env.WEAPONS ? pathToFileURL(resolve(process.env.WEAPONS)).href : '../shared/weapons.js');
const { WEAPONS, damageAt, spreadOf } = T;
const SWAYS = !!T.swayOf, POSITIONS = T.POSITIONS || { stand: 'standing', kneel: 'kneeling', rest: 'rested' }, BURST = T.BURST || 3;
/** Chance from a fixed start: what follows draws the same numbers on every run, and two runs from one start the same as each other. */
const seed = (a = 0x1d2c3b4a) => { Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
seed();
/** What is fired: W, a table of weapons, by the rules R of the file it is from. The game's own unless a section says otherwise (EASY). */
let W = WEAPONS, R = T;

const EYE = 1.62, CHEST = 1.25, N = 3000, only = process.argv[2], MIL = 0.001;
const PLATE = [0.5, 1.0], RANGES = [10, 25, 50, 100, 200];
const pad = (v, n = 4) => String(v).padStart(n);
const names = Object.keys(WEAPONS).sort((a, b) => WEAPONS[a].slot - WEAPONS[b].slot || a.localeCompare(b));
const positions = (w) => ['stand', 'kneel', ...(w.rest ? ['rest'] : [])];
const stanceOf = (pos, o = {}) => ({ ads: 1, speed: 0, bloom: 0, air: false, ...o, crouch: pos === 'kneel', rested: pos === 'rest' });

/**
 * One player working the trigger `shots` times, `gap` seconds apart (0 = as fast as the weapon fires). burst: the trigger
 * rests `pause` seconds after every so many rounds. pos: 'stand' | 'kneel' | 'rest'. Returns each shot's hit zones on
 * a soldier `dist` m away, each round's angles off the aim ([to the side, up], rad, a pellet each), and how far the
 * view is from where it was at the end, the sway left out.
 */
function fire(name, { dist = 20, ads = 1, speed = 0, pos = 'stand', shots = 1, gap = 0, fps = 60, after = 0, burst = 0, pause = 0.35 }) {
  const w = W[name], dt = 1 / fps, r = R.newRecoil(), pitch0 = Math.atan2(CHEST - EYE, dist), out = [], ang = [];
  const crouch = pos === 'kneel', rested = pos === 'rest', st = () => ({ ads, speed, bloom: r.bloom, air: false, crouch, rested });
  const sways = !!R.swayOf && R.swayOf(w, st()) > 0;      // a way of shooting without drift has no sway to step: it would add nothing, and draw chance the live game's file does not
  const sw = sways ? R.swayStep(R.newSway(Math.random, R.swayOf(w, st())), 0, R.swayOf(w, st()), ads) : { p: 0, y: 0 };
  let pitch = pitch0, yaw = 0, t = 0, next = 0, last = -9;
  const frame = () => {
    if (sways) R.swayStep(sw, dt, R.swayOf(w, st()), ads);
    if (out.length < shots && t >= next) {
      next = t + (burst && (out.length + 1) % burst === 0 ? pause : Math.max(60 / w.rpm, gap)); last = t;
      const cone = R.spreadOf(w, st()), zones = [], at = [], vp = pitch + sw.p, vy = yaw + sw.y;
      for (let p = 0; p < (w.pellets || 1); p++) {
        const a = Math.sqrt(Math.random()) * cone, th = Math.random() * Math.PI * 2;
        let x = Math.cos(th) * Math.tan(a), y = Math.sin(th) * Math.tan(a), z = -1; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
        const cp = Math.cos(vp), sp = Math.sin(vp), y2 = y * cp - z * sp, z2 = y * sp + z * cp, cy = Math.cos(vy), sy = Math.sin(vy);
        const h = hitCharacter(0, EYE, 0, x * cy + z2 * sy, y2, -x * sy + z2 * cy, w.range, 0, 0, -dist, 0);
        zones.push(h ? h.zone : null); at.push([vy + Math.cos(th) * a, vp - pitch0 + Math.sin(th) * a, Math.cos(th) * a, Math.sin(th) * a]);
      }
      out.push(zones); ang.push(at); R.kick(w, r, ads, crouch, Math.random, rested);
    }
    const [dp, dy] = R.recoilStep(w, r, dt, t - last); pitch += dp; yaw += dy; t += dt;
  };
  while (out.length < shots) frame();
  for (const end = t + after; t < end;) frame();
  return { out, ang, off: Math.hypot(pitch - pitch0, yaw) * 180 / Math.PI };
}
function stats(name, o) {
  const w = W[name], per = Array(o.shots).fill(0); let dmg = 0, kills = 0, ttk = 0;
  for (let n = 0; n < N; n++) {
    let hp = 100, dead = -1;
    fire(name, o).out.forEach((zones, i) => { let any = false; for (const z of zones) if (z) { any = true; hp -= R.damageAt(w, o.dist, z); } if (any) per[i]++; if (hp <= 0 && dead < 0) dead = i; });
    dmg += 100 - hp; if (dead >= 0) { kills++; ttk += dead * Math.max(60 / w.rpm, o.gap || 0); }
  }
  return { per: per.map((v) => Math.round(v / N * 100)), dmg: Math.round(dmg / N), kill: Math.round(kills / N * 100), ttk: kills ? (ttk / kills).toFixed(2) : '   -' };
}

/** Of `o.shots` rounds, how many hit on average over `runs` tries. */
function landed(name, o, runs = 1500) {
  let n = 0;
  for (let i = 0; i < runs; i++) for (const zones of fire(name, o).out) if (zones.some(Boolean)) n++;
  return n / runs;
}
/** Seconds from the first shot to 100 damage, trigger held, averaged over the tries that got there. */
function timeTo100(name, o, runs = 2000) {
  const w = WEAPONS[name]; let sum = 0, got = 0;
  for (let i = 0; i < runs; i++) {
    let hp = 100, at = -1;
    fire(name, { shots: 14, ...o }).out.forEach((zones, k) => { for (const z of zones) if (z) hp -= damageAt(w, o.dist, z); if (hp <= 0 && at < 0) at = k; });
    if (at >= 0) { got++; sum += at * 60 / w.rpm; }
  }
  return got ? sum / got : Infinity;
}

// ---- the plate: what the sheet's numbers do to the manuals' target ------------------------------------------------------
/**
 * How the drift lies about the aim, in sigmas: the share of time it is below z. Counted over every start of its
 * turns, not drawn by chance, so the table's single rounds are exact. A model without sway has none.
 */
const driftBelow = (() => {
  if (!SWAYS) return null;
  const parts = T.SWAY.yaw, n = 18, top = parts.reduce((a, [, c]) => a + c, 0), BINS = 8192, bins = new Float64Array(BINS + 1), ph = new Array(parts.length).fill(0);
  const walk = (i, v) => { if (i === parts.length) { bins[Math.min(BINS - 1, Math.floor((v + top) / (2 * top) * BINS)) + 1]++; return; } for (let k = 0; k < n; k++) walk(i + 1, v + parts[i][1] * Math.sin(2 * Math.PI * (k + 0.5) / n)); };
  walk(0, 0); for (let i = 1; i <= BINS; i++) bins[i] += bins[i - 1];
  return (z) => { const x = (z + top) / (2 * top) * BINS; if (x <= 0) return 0; if (x >= BINS) return 1; const i = Math.floor(x); return (bins[i] + (bins[i + 1] - bins[i]) * (x - i)) / bins[BINS]; };
})();
const DISC = Array.from({ length: 256 }, (_, k) => { const r = Math.sqrt((k + 0.5) / 256), th = k * 2.399963229728653; return [r * Math.cos(th), r * Math.sin(th)]; });      // a cone, as evenly laid points
/** The share of single aimed rounds (of pellets, for a shotgun) on the plate at `dist` m: drift `sigma` rad to a side, inside a cone of `cone` rad. */
function plate(sigma, cone, dist) {
  const hw = Math.atan(PLATE[0] / 2 / dist), hh = Math.atan(PLATE[1] / 2 / dist), within = (lo, hi) => (sigma > 0 ? driftBelow(hi / sigma) - driftBelow(lo / sigma) : lo <= 0 && hi >= 0 ? 1 : 0);
  let sum = 0; for (const [x, y] of DISC) sum += within(-hw - x * cone, hw - x * cone) * within(-hh - y * cone, hh - y * cone);
  return sum / DISC.length;
}
const single = (name, pos, dist, o) => { const w = WEAPONS[name], s = stanceOf(pos, o); return plate(SWAYS ? T.swayOf(w, s) : 0, spreadOf(w, s), dist); };
/** `runs` pulls of `shots` rounds each, trigger held: every round's angles off the aim. Fired once, read at every range. */
function pulls(name, pos, shots, runs = 4000) { const all = []; for (let i = 0; i < runs; i++) for (const at of fire(name, { pos, shots }).ang) all.push(at[0]); return all; }
const onPlate = (rounds, dist) => rounds.reduce((n, [x, y]) => n + (Math.abs(Math.tan(x) * dist) <= PLATE[0] / 2 && Math.abs(Math.tan(y) * dist) <= PLATE[1] / 2 ? 1 : 0), 0) / rounds.length;

// ---- the server: how many shots that hit does it count? ------------------------------------------------------------
/** A player holding the trigger at `fps`, every message up to `jitter` ms late; each shot claims a hit on a target beside them. */
function served(name, fps, jitter, seconds = 40) {
  let counted = 0;
  const sim = new GameSim({ level: 'drydock', mode: 'dm', fill: 2, skill: 'easy' }, { send: (id, m) => { if (id === 1 && m.t === 'dmg' && m.by === 1) counted++; }, broadcast: () => {} });
  sim.addPlayer(1, 'me');
  const me = sim.ents.get(1), target = [...sim.ents.values()].find((e) => e.bot), w = WEAPONS[name], dt = 1 / fps, due = [];
  target.bot = false; target.ai = null;                     // stands there and never shoots back
  const keep = () => { target.hp = me.hp = 100; target.alive = me.alive = true; target.x = me.x; target.z = me.z; target.y = me.y; };      // on the same spot: nothing can stand between them
  let t = 0, acc = 0, next = 0, sent = 0;
  while (t < seconds) {
    t += dt; keep(); acc += dt;
    while (acc >= TICK) { acc -= TICK; sim.tick(TICK); keep(); }
    while (due.length && due[0] <= t) { due.shift(); sim.handle(1, { t: 'fire', w: name, o: [me.x, me.y + EYE, me.z], e: [[target.x, target.y + 1.2, target.z]], hits: [[target.id, 'body', 0]] }); keep(); }
    if (t >= next && t < seconds - 0.2) { next = t + 60 / w.rpm; sent++; due.push(t + Math.random() * jitter / 1000); due.sort((a, b) => a - b); }      // the last 0.2 s only deliver what is under way
  }
  return Math.round((1 - counted / sent) * 1000) / 10;
}
/** A player steps out from behind a wall and fires the moment they see the target; the server knows their position `late` ms ago. % of those shots it refuses. */
function peek(late, speed = 4.6) {
  const sim = new GameSim({ level: 'drydock', mode: 'dm', fill: 2, skill: 'easy' }, { send: (id, m) => { if (id === 1 && m.t === 'dmg' && m.by === 1) ok++; }, broadcast: () => {} });
  let ok = 0, tries = 0;
  sim.addPlayer(1, 'me');
  const me = sim.ents.get(1), target = [...sim.ents.values()].find((e) => e.bot);
  target.bot = false; target.ai = null;
  sim.world = new World([{ c: [0, -1, 0], h: [200, 1, 200] }, { c: [-5, 2, -6], h: [5, 2, 0.3] }]);      // a floor, and a wall whose end is at x = 0
  for (let n = 0; n < 400; n++) {
    const tx = -3 + Math.random() * 2, tz = -26 - Math.random() * 20;                                      // the target, behind the wall's line
    let x = -1.5; const z = 0, seen = () => sim.world.los(x, EYE, z, tx, 1.2, tz, 'bullet');
    while (!seen() && x < 3) x += speed / 240;
    if (x >= 3) continue;
    x += speed / 60 * Math.random();                                                                      // somewhere in the frame they first see it
    tries++; sim.time += 1;
    Object.assign(me, { x: x - speed * late / 1000, y: 0, z, alive: true, hp: 100, flags: 0 }); Object.assign(target, { x: tx, y: 0, z: tz, alive: true, hp: 100, flags: 0 });
    const d = Math.hypot(tx - x, 1.2 - EYE, tz - z), k = (d - 0.25) / d;
    sim.handle(1, { t: 'fire', w: 'carbine', o: [x, EYE, z], e: [[x + (tx - x) * k, EYE + (1.2 - EYE) * k, z + (tz - z) * k]], hits: [[target.id, 'body', 0]] });
  }
  return Math.round((1 - ok / tries) * 100);
}

const failed = [], check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed.push(what); };
const f2 = (v) => v.toFixed(2), f1 = (v) => v.toFixed(1);

// ---- the sheets (Acceptance 2) ---------------------------------------------------------------------------------------
if (SWAYS && (!only || only === 'sheets')) {
  console.log('\nSHEETS: what each weapon is, and where each number is from');
  for (const n of T.WEAPON_ORDER) {
    const w = WEAPONS[n], s = w.sheet;
    console.log(`\n${w.name} (${s.is}, key ${T.WEAPON_ORDER.indexOf(n) + 1})\n  for: ${s.for}\n  good: ${s.good}\n  bad: ${s.bad}`);
    for (const [what, num, unit] of T.sheetNumbers(w)) console.log(`  ${what.padEnd(22)} ${pad(num.v, 6)} ${unit.padEnd(3)} ${String(num.mark).padEnd(8)} ${num.from || ''}`);
  }
}

// ---- the table (Acceptance 1) ----------------------------------------------------------------------------------------
const table = {};      // table[weapon][position][row] = [share at each of RANGES]
if (!only || only === 'table') {
  console.log(`\nTHE TABLE: share of rounds on a plate of ${PLATE[0]} x ${PLATE[1]} m, the aim left alone${SWAYS ? '' : '   (a table from before the sway: its cone, no drift)'}`);
  console.log(`${''.padEnd(10)}${''.padEnd(10)}${'one pull fires'.padEnd(24)}${RANGES.map((d) => pad(d + ' m', 8)).join('')}      * further than the round goes in the game`);
  for (const n of names) {
    const w = WEAPONS[n], modes = w.modes || (w.auto ? ['auto'] : ['one']); table[n] = {};
    for (const pos of positions(w)) {
      const rows = table[n][pos] = { single: RANGES.map((d) => single(n, pos, d)) };
      if (modes.includes('three')) { const r = pulls(n, pos, BURST); rows.three = RANGES.map((d) => onPlate(r, d)); }
      if (modes.includes('auto')) { const r = pulls(n, pos, 5); rows.five = RANGES.map((d) => onPlate(r, d)); }
      const label = { single: w.pellets ? 'one round, its pellets' : 'one aimed round', three: `${BURST} rounds`, five: '5 rounds, trigger held' };
      Object.entries(rows).forEach(([k, v], i) => console.log(`${(i ? '' : n).padEnd(10)}${(i ? '' : POSITIONS[pos]).padEnd(10)}${label[k].padEnd(24)}${v.map((x, j) => pad(f2(x) + (RANGES[j] > w.range ? '*' : ' '), 8)).join('')}`));
    }
  }
}
if (!only || only === 'first') {
  console.log('\nFIRST SHOT at a soldier\'s chest, standing: % that hit\n            dist   down   down, walking  sights   sights, walking');
  for (const n of names) for (const dist of [10, 20, 40, 80]) if (dist <= WEAPONS[n].range) {
    const f = (o) => stats(n, { dist, shots: 1, ...o }).per[0];
    console.log(n.padEnd(10), pad(dist) + ' m', pad(f({ ads: 0 }), 6), pad(f({ ads: 0, speed: 4.6 }), 11), pad(f({ ads: 1 }), 11), pad(f({ ads: 1, speed: 2.9 }), 12));
  }
}
if (!only || only === 'spray') {
  console.log('\nTRIGGER HELD at a soldier, standing, aim never corrected: % of each of the first 10 rounds that hit, damage of the 10, % of targets killed, seconds to the kill');
  for (const n of names.filter((k) => WEAPONS[k].auto)) for (const dist of [10, 20, 40]) for (const ads of [1, 0]) {
    const s = stats(n, { dist, ads, shots: 10 });
    console.log(n.padEnd(8), pad(dist) + ' m', ads ? 'sights' : 'down  ', s.per.map((v) => pad(v)).join(''), '  dmg', pad(s.dmg), ' killed', pad(s.kill) + '%', ' in', s.ttk);
  }
}
if (!only || only === 'taps') {
  console.log('\nSINGLE SHOTS at a soldier, standing, sights up, aim never corrected: % of each shot that hits');
  for (const [n, gap, shots] of [['carbine', 0.25, 8], ['pistol', 0.2, 6], ['pistol', 0.4, 6], ['shotgun', 0.5, 4], ['marksman', 0, 3]]) for (const dist of [20, 40, 80]) if (dist <= WEAPONS[n].range) {
    const s = stats(n, { dist, shots, gap });
    console.log(n.padEnd(8), `every ${(gap || 60 / WEAPONS[n].rpm).toFixed(2)} s`, pad(dist) + ' m', s.per.map((v) => pad(v)).join(''), '  killed', pad(s.kill) + '%', ' in', s.ttk);
  }
}
let lost = 0, refused = 0;
if (!only || only === 'server') {
  console.log('\nSERVER: % of shots that hit and were not counted (trigger held)\n            60 fps   120 fps   144 fps   60 fps, 40 ms jitter   120 fps, 40 ms jitter');
  for (const n of names) { const row = [[60, 0], [120, 0], [144, 0], [60, 40], [120, 40]].map(([fps, j]) => served(n, fps, j)); lost = Math.max(lost, ...row); console.log(n.padEnd(10), row.map((v) => pad(v, 9)).join(' ')); }
  console.log('\nSERVER: % of shots refused when fired the moment a target comes into view round a corner, by how old the server\'s idea of the shooter is');
  const row = [0, 50, 100, 150].map((ms) => [ms, peek(ms)]); refused = Math.max(...row.map((r) => r[1]));
  console.log('  ' + row.map(([ms, v]) => `${ms} ms: ${v}%`).join('    '));
}
if (!only || only === 'table') {
  const at = (n, pos, row, d) => table[n]?.[pos]?.[row]?.[RANGES.indexOf(d)], C = table.carbine, DEG = 180 / Math.PI;
  console.log('\nCHECKS: the table against what was measured (docs/sdlc/weapons-model/spec.md, Acceptance 1)');
  {
    const r100 = at('carbine', 'rest', 'single', 100), k100 = at('carbine', 'kneel', 'single', 100);
    check(!!C.rest && r100 >= 0.79 && r100 <= 0.9, `carbine, rested: ${f2(r100 ?? NaN)} of single rounds at 100 m (measured 0.79 for recruits to 0.90 for trained soldiers)`);
    if (C.rest) console.log(`       beside the measured: ${f2(at('carbine', 'rest', 'single', 50))} at 50 m (0.90) and ${f2(at('carbine', 'rest', 'single', 200))} at 200 m (0.67): a drift of one size cannot meet both, real shooters aim finer at a far target`);
    check(!!C.rest && k100 / r100 >= 0.85 && k100 / r100 <= 0.92, `carbine, kneeling: ${f2(k100)} at 100 m, ${f2(k100 / r100)} of rested (measured: about 12 % fewer, 0.85 to 0.92)`);
    check(at('carbine', 'stand', 'single', 25) >= 0.9 && at('carbine', 'stand', 'single', 100) <= 0.5, `carbine, standing: ${f2(at('carbine', 'stand', 'single', 25))} at 25 m (at least 0.90) and ${f2(at('carbine', 'stand', 'single', 100))} at 100 m (at most 0.50)`);
    const order = [];      // rested >= kneeling >= standing; rows drawn by chance get a hundredth of room
    for (const n of names) for (const row of ['single', 'three', 'five']) RANGES.forEach((d, i) => {
      const v = ['stand', 'kneel', 'rest'].map((p) => table[n][p]?.[row]?.[i]).filter((x) => x != null), room = row === 'single' ? 1e-9 : 0.01;
      for (let k = 1; k < v.length; k++) if (v[k] < v[k - 1] - room) order.push(`${n} ${row} ${d} m: ${v.map(f2).join(' < ')}`);
    });
    check(!order.length && names.every((n) => !WEAPONS[n].rest || table[n].rest), `every weapon, every range: rested lands at least what kneeling does, kneeling at least what standing does${order.length ? ` (not: ${order.slice(0, 4).join('; ')}${order.length > 4 ? `; and ${order.length - 4} more` : ''})` : ''}`);
    const b100 = at('lmg', 'rest', 'five', 100), b200 = at('lmg', 'rest', 'five', 200);
    check(b100 >= 0.55 && b100 <= 0.7 && b200 >= 0.3 && b200 <= 0.45, `machine gun from its bipod, bursts of five: ${f2(b100 ?? NaN)} a round at 100 m (measured 0.63: 0.55 to 0.70) and ${f2(b200 ?? NaN)} at 200 m (measured 0.38: 0.30 to 0.45)`);
    const over = RANGES.filter((d) => at('carbine', 'stand', 'single', d) < 1 && !(at('lmg', 'stand', 'single', d) < at('carbine', 'stand', 'single', d))), gap = Math.max(...RANGES.map((d) => at('lmg', 'stand', 'five', d) - at('carbine', 'stand', 'five', d)));
    check(!over.length && at('lmg', 'stand', 'single', 10) <= 1 && gap <= 0.03, `machine gun, standing: its aimed rounds land less than the carbine's at every range${over.length ? ` (not at ${over.join(', ')} m)` : ` (${f2(at('lmg', 'stand', 'single', 50))} against ${f2(at('carbine', 'stand', 'single', 50))} at 50 m)`}; a burst of five lands no more than the carbine's (${gap > 0 ? `${f2(gap)} more at the most: it climbs less` : 'less at every range'})`);
    let wide = 0; const shots = 2000;
    for (let i = 0; i < shots; i++) { const p = fire('shotgun', { pos: 'stand' }).ang[0]; let m = 0; for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) m = Math.max(m, Math.hypot(p[a][2] - p[b][2], p[a][3] - p[b][3])); wide += m * 20 * 100 / shots; }
    check(wide >= 10 && wide <= 25, `shotgun: the widest pair of its pellets is ${f1(wide)} cm apart at 20 m (measured 10 to 25)`);
    if (SWAYS) check(Math.abs(wide / 2000 / WEAPONS.shotgun.scatter / T.RULES.pattern - 1) < 0.03, `shotgun: its sheet's widest pair (${WEAPONS.shotgun.sheet.pattern.v} mil) is what its pattern throws (${f1(wide / 2)} mil)`);
    check(at('marksman', 'rest', 'single', 200) >= 0.85, `bolt rifle, rested: ${f2(at('marksman', 'rest', 'single', 200) ?? NaN)} at 200 m (at least 0.85)`);
    const up = (n) => WEAPONS[n].recoil[0] * DEG, hard = ['shotgun', 'marksman'], mid = ['pistol', 'carbine'], soft = ['smg', 'lmg'];
    check(Math.min(...hard.map(up)) > Math.max(...mid.map(up)) && Math.min(...mid.map(up)) > Math.max(...soft.map(up)), `kick a round: shotgun ${f2(up('shotgun'))}° and bolt rifle ${f2(up('marksman'))}° over pistol ${f2(up('pistol'))}° and carbine ${f2(up('carbine'))}°, these over submachine gun ${f2(up('smg'))}° and machine gun ${f2(up('lmg'))}°`);
    check(names.every((n) => (WEAPONS[n].modes || []).every((m) => table[n].stand[{ auto: 'five', three: 'three', one: 'single', bolt: 'single' }[m]])) && !!WEAPONS.carbine.modes, 'the table has a row for each way a weapon fires');
    {
      // The bolt rifle's rule (docs/sdlc/weapons-model/spec.md, point 9; D-224): a head shot from it kills wherever the rifle
      // reaches, in either way of shooting; a hit on the body or a limb never kills in one. Every decimetre of its reach is
      // asked, of the damage the game itself deals (damageAt): the rule holds by the numbers, and this keeps them to it.
      const FULL = 100 /* a soldier's health, shared/sim.js */, ways = T.weaponsOf ? T.WAYS.map((way) => [way, T.weaponsOf(way)]) : [['real', WEAPONS]], alive = [], inOne = []; let least = Infinity, most = 0;
      for (const [way, tab] of ways) {
        const w = tab.marksman; let lives = null, kills = null;
        for (let i = 0; i <= w.range * 10; i++) {
          const d = i / 10, head = damageAt(w, d, 'head'), rest = Math.max(damageAt(w, d, 'body'), damageAt(w, d, 'legs'));
          least = Math.min(least, head); most = Math.max(most, rest);
          if (head < FULL) lives ??= `${way}: ${head} at ${d} m`;
          if (rest >= FULL) kills ??= `${way}: ${rest} at ${d} m`;
        }
        if (lives) alive.push(lives); if (kills) inOne.push(kills);
      }
      check(!alive.length, `bolt rifle: a head shot kills a soldier of ${FULL} at every distance up to its reach of ${WEAPONS.marksman.range} m, in ${ways.length > 1 ? 'either way of shooting' : 'this table'} (the least it does: ${least})${alive.length ? ` (not so, first in ${alive.join('; ')})` : ''}`);
      check(!inOne.length, `bolt rifle: a hit on the body or a limb does not kill in one (the most it does: ${most})${inOne.length ? ` (not so, first in ${inOne.join('; ')})` : ''}`);
    }
  }
  if (SWAYS) {
    // ---- the sheets (Acceptance 2), and the keys and modes the table holds (Acceptance 5)
    console.log('\nCHECKS: sheets, cards and modes');
    const bare = [], digits = [], strange = [];
    for (const n of T.WEAPON_ORDER) {
      const w = WEAPONS[n], s = w.sheet, c = T.cardOf(n);
      for (const [what, num] of T.sheetNumbers(w)) if (!(num && Number.isFinite(num.v) && (num.mark === 'measured' || num.mark === 'derived') && num.from)) bare.push(`${n} ${what}`);
      for (const k of ['for', 'good', 'bad']) if (/\d/.test(s[k])) digits.push(`${n} ${k}`);
      const held = new Set([s.weight.v, w.rpm, w.mag, w.pellets, w.falloff[0], w.range, Math.round(w.falloff[2] * 100), w.quiet, T.CARD.at, +s.kick.v.toFixed(2), ...Object.values(s.sway).map((x) => 2 * x.v * MIL * T.CARD.at * 100).map((v) => (v < 10 ? +v.toFixed(1) : Math.round(v)))].filter((v) => v != null));
      for (const [label, text] of c.rows) for (const m of `${label} ${text}`.match(/\d+(\.\d+)?/g) || []) if (!held.has(+m)) strange.push(`${n} "${label}: ${text}" (${m})`);
    }
    check(!bare.length, `every number of a sheet is marked measured or derived, and says from where${bare.length ? ` (not: ${bare.join(', ')})` : ''}`);
    check(!digits.length, `a sheet's words hold no number of their own${digits.length ? ` (${digits.join(', ')})` : ''}`);
    check(!strange.length, `a card shows no number the table does not hold${strange.length ? ` (${strange.join('; ')})` : ''}`);
    const S = (n) => WEAPONS[n].sheet, ratio = [['the machine gun is three carbines heavy', S('lmg').weight.v / S('carbine').weight.v, 2.7, 3.4], ['the bolt rifle is twice a carbine\'s weight', S('marksman').weight.v / S('carbine').weight.v, 1.8, 2.3],
      ['the shotgun kicks like six carbine rounds', S('shotgun').kick.v / S('carbine').kick.v, 5.4, 6.6], ['the submachine gun kicks half as hard as the carbine', S('smg').kick.v / S('carbine').kick.v, 0.4, 0.6],
      ['the pistol wanders half again as much as a carbine', S('pistol').sway.stand.v / S('carbine').sway.stand.v, 1.4, 1.6], ['the submachine gun is the lightest long weapon', Math.min(...names.filter((n) => WEAPONS[n].rest && n !== 'smg').map((n) => S(n).weight.v)) / S('smg').weight.v, 1.0001, 99],
      ['the machine gun wanders the most of all standing', S('lmg').sway.stand.v / Math.max(...names.filter((n) => n !== 'lmg').map((n) => S(n).sway.stand.v)), 1.0001, 99]];
    for (const [what, v, lo, hi] of ratio) check(v >= lo && v <= hi, `as its card says, ${what} (${f2(v)})`);
    check(T.WEAPON_ORDER.join() === 'carbine,lmg,shotgun,marksman,smg,pistol' && T.WEAPON_ORDER.every((n, i) => WEAPONS[n].slot === i), `six weapons on the keys 1 to 6: ${T.WEAPON_ORDER.join(', ')}`);
    check(WEAPONS.carbine.modes.join() === 'auto,three,one' && WEAPONS.smg.modes.join() === 'auto,one' && WEAPONS.lmg.modes.join() === 'auto' && names.every((n) => WEAPONS[n].modes.every((m) => T.MODES[m]) && (WEAPONS[n].modes[0] === 'auto') === !!WEAPONS[n].auto), 'ways to fire: the carbine automatic, three rounds or one; the submachine gun automatic or one; the machine gun automatic only');
    check(names.every((n) => !!WEAPONS[n].rest === (n !== 'pistol')), 'every long weapon can be rested on a top; the pistol cannot');

    // ---- the sway itself (Acceptance 3, as far as it needs no browser)
    console.log('\nCHECKS: the sway');
    let worst = 0, where = '';
    for (const n of names) for (const pos of positions(WEAPONS[n])) for (const fps of [60, 144]) {
      const want = T.swayOf(WEAPONS[n], stanceOf(pos)), sw = T.newSway(Math.random, want); let sy = 0, sp = 0; const steps = 10 * fps;
      for (let i = 0; i < steps; i++) { T.swayStep(sw, 1 / fps, want, 1); sy += sw.y * sw.y; sp += sw.p * sw.p; }
      for (const got of [Math.sqrt(sy / steps), Math.sqrt(sp / steps)]) if (Math.abs(got / want - 1) > worst) { worst = Math.abs(got / want - 1); where = `${n} ${POSITIONS[pos]} at ${fps} frames a second`; }
    }
    check(worst < 0.02, `over 10 s the drift is the sheet's for every weapon and position, at 60 and at 144 frames a second (furthest off: ${(worst * 100).toFixed(1)} %, ${where})`);
    {
      const w = WEAPONS.carbine, a = T.swayOf(w, stanceOf('rest')), b = T.swayOf(w, stanceOf('stand'));
      /** A second rested, the rest lost, a second standing, rested again, the sights down and up: the furthest the view goes between two frames, and beside it that of a soldier who stands and aims throughout. */
      const run = (fps) => {
        const dt = 1 / fps; let jump = 0, calm = 0, late = 0;
        for (let r = 0; r < 200; r++) {
          const sw = T.newSway(Math.random, a), still = T.newSway(Math.random, b); let py = 0, pp = 0, qy = 0, qp = 0;
          for (let i = 0; i < 4.5 * fps; i++) {
            const t = i * dt, ads = t < 3 ? 1 : t < 3.2 ? 1 - (t - 3) / 0.2 : t < 3.6 ? 0 : Math.min(1, (t - 3.6) / 0.2);
            T.swayStep(sw, dt, t < 1 || t >= 2 ? a : b, ads); T.swayStep(still, dt, b, 1);
            if (i) { jump = Math.max(jump, Math.hypot(sw.y - py, sw.p - pp)); calm = Math.max(calm, Math.hypot(still.y - qy, still.p - qp)); }
            if (i === Math.round((1 + T.SWAY.ease) * fps)) late = Math.max(late, Math.abs(sw.amp - b) / (b - a));
            py = sw.y; pp = sw.p; qy = still.y; qp = still.p;
          }
        }
        return { jump, calm, late };
      };
      const at60 = run(60), at240 = run(240);
      check(at60.late <= 0.06 && at60.jump <= at60.calm * 1.3 && at240.jump <= at60.jump * 0.3, `a rest lost or gained reaches the drift in ${T.SWAY.ease} s (${(at60.late * 100).toFixed(0)} % of it still to come), and neither that nor the sights going down and up makes the view jump: between two frames it goes ${f2(at60.jump / MIL)} mil at the most (a soldier who stands and aims throughout: ${f2(at60.calm / MIL)} mil), and a quarter of the frame time gives ${f2(at240.jump / at60.jump)} of that`);
      const trace = () => { const sw = T.newSway(Math.random, b); const out = []; for (let i = 0; i < 120; i++) { T.swayStep(sw, 1 / 60, b, 1); out.push(sw.y, sw.p); } return out; };
      const t1 = trace(), t2 = trace(), same = t1.reduce((s, v, i) => s + v * t2[i], 0) / Math.sqrt(t1.reduce((s, v) => s + v * v, 0) * t2.reduce((s, v) => s + v * v, 0));
      const again = T.newSway(Math.random, b); T.swayStep(again, 1 / 60, b, 1); const first = [...again.ph]; T.swayStep(again, 1 / 60, b, 0); const down = Math.hypot(again.y, again.p); T.swayStep(again, 1 / 60, b, 0.1);
      check(Math.abs(same) < 0.9 && again.ph.every((v, i) => v !== first[i]) && down === 0, `sights raised a second time start a drift of their own, and with them down the view is still (two raises are alike by ${f2(same)}, 1 being the same)`);
      const snap = T.newSway(Math.random, b); let early = 0; for (let i = 0; i < 600; i++) { T.swayStep(snap, 1 / 60, b, 1); early += (snap.y * snap.y + snap.p * snap.p) / 2 / 600; }
      check(Math.abs(Math.sqrt(early) / b - 1) < 0.02 && T.swayOf(w, { ...stanceOf('stand'), ads: 0.01 }) === b, `a round snapped off as the sights come up is no steadier than an aimed one: the drift is there in full (${f2(Math.sqrt(early) / MIL)} mil)`);
    }
    {
      let off = 0; const cones = {};
      for (const n of names) { cones[n] = spreadOf(WEAPONS[n], stanceOf('stand')); for (let i = 0; i < 40; i++) for (const at of fire(n, { shots: Math.min(10, WEAPONS[n].mag) }).ang) for (const p of at) off = Math.max(off, Math.hypot(p[2], p[3]) / cones[n]); }
      check(off <= 1 + 1e-9 && names.every((n) => Math.abs(cones[n] - WEAPONS[n].scatter) < 1e-12), `with the sights up a round leaves inside the weapon's scatter of where the sights point, the first and the tenth of a held trigger alike (${f2(off)} of the cone at the most): nothing grows unseen`);
    }
  }
}
if (!only) {
  console.log('\nCHECKS: the soldier, the server, the view');
  check(lost === 0, `the server counts every shot of a held trigger (worst case lost: ${lost}%)`);
  check(refused === 0, `the server accepts a shot fired the moment the target is seen (worst case refused: ${refused}%)`);
  const c = stats('carbine', { dist: 20, shots: 10 }), ck = stats('carbine', { dist: 20, shots: 10, pos: 'kneel' });
  check(ck.kill >= 90 && c.kill >= 60, `carbine: ten rounds held at 20 m with the sights up kill, kneeling (${ck.kill}%, want 90) and mostly standing (${c.kill}%, want 60): the drift takes the rounds that used to find the head on the way up`);
  for (const n of names) { let worst = 0; for (let i = 0; i < 200; i++) worst = Math.max(worst, fire(n, { dist: 20, shots: 4, after: 1.2 }).off); check(worst < 0.05, `${n}: the view is back where it was 1.2 s after four shots (off by ${worst.toFixed(3)} degrees at most)`); }
  // ---- the machine gun (docs/sdlc/squad-machine-gun/spec.md, Acceptance 1): what it is for, and what it pays
  {
    const L = WEAPONS.lmg, C = WEAPONS.carbine;
    console.log('\nMACHINE GUN next to the carbine: rounds that land, aim never corrected');
    const bursts = { dist: 40, shots: 30, burst: 5 }, lb = landed('lmg', bursts), cb = landed('carbine', bursts), lh = landed('lmg', { dist: 40, shots: 30 });
    check(lb >= 1.3 * lh, `bursts through the sight: standing, 40 m, 30 rounds as six bursts land ${f1(lb)}; in one pull ${f1(lh)} (bursts want 1.3 times that). The carbine's bursts land ${f1(cb)}: they climb off a man, the machine gun's wander off him to the sides`);
    const braced = landed('lmg', { dist: 40, shots: 30, pos: 'kneel' }), cs = landed('carbine', { dist: 40, shots: 30 });
    check(braced >= cs, `braced it holds: crouched, 30 rounds in one pull at 40 m land ${f1(braced)}; the carbine standing ${f1(cs)}`);
    const belt = landed('lmg', { dist: 25, shots: L.mag, pos: 'kneel' }, 100);
    check(belt >= 0.6 * L.mag, `a belt holds a lane: crouched, ${L.mag} rounds in one pull at 25 m land ${f1(belt)} (want ${0.6 * L.mag})`);
    const walk = { dist: 15, shots: 30, ads: 0, speed: 4.6 }, lw = landed('lmg', walk), cw = landed('carbine', walk);
    check(lw < cw, `on the move it sprays: without the sights at a walk, 30 rounds at 15 m land ${f1(lw)}; the carbine ${f1(cw)}`);
    // Without the sights it is still at the shoulder (irontide-ss6): before a man it hits, as the carbine does, and no better.
    console.log('WITHOUT THE SIGHTS, 30 rounds in one pull: rounds that land      5 m still   5 m at a walk   10 m still   10 m at a walk');
    const near = (n) => [[5, 0], [5, 4.5], [10, 0], [10, 4.5]].map(([dist, speed]) => landed(n, { dist, shots: 30, ads: 0, speed }));
    const ln = near('lmg'), cn = near('carbine');
    for (const [n, v] of [['lmg', ln], ['carbine', cn]]) console.log(n.padEnd(62), v.map((x) => f1(x).padStart(9)).join('     '));
    check(ln[0] >= 21 && ln[1] >= 13, `before a man it hits: without the sights at 5 m, 30 rounds in one pull land ${f1(ln[0])} standing still (want 21) and ${f1(ln[1])} at a walk (want 13)`);
    check(ln[0] <= 1.1 * cn[0] && ln[1] <= cn[1], `and no better than the carbine there: ${f1(cn[0])} and ${f1(cn[1])} (want at most 1.1 times the first, and under the second)`);
    const lt = timeTo100('lmg', { dist: 10 }), ct = timeTo100('carbine', { dist: 10 });
    check(Math.abs(lt - ct) <= 0.15 * ct, `no faster killer: sights up at 10 m, 100 damage after ${lt.toFixed(2)} s; the carbine ${ct.toFixed(2)} s (want within 15%)`);
    check(L.adsTime >= 1.7 * C.adsTime && L.drawTime >= 1.7 * C.drawTime, `it is slow to bring up: sights up in ${L.adsTime} s and drawn in ${L.drawTime} s; the carbine ${C.adsTime} and ${C.drawTime} s (want 1.7 times)`);
    let worst = 0; for (let i = 0; i < 40; i++) worst = Math.max(worst, fire('lmg', { dist: 20, shots: L.mag, after: 1.2 }).off);
    check(worst < 0.05, `lmg: the view is back where it was 1.2 s after a belt of ${L.mag} (off by ${worst.toFixed(3)} degrees)`);
  }
}
// ---- easy shooting (docs/sdlc/shooting-choice/spec.md, Acceptance 1) -------------------------------------------------
// Last of all: it draws its chance from starts of its own, so what stands above prints what it always printed.
if (SWAYS && (!only || only === 'easy')) {
  console.log('\nEASY SHOOTING: the live game\'s, from before the weapons model, beside the live game\'s own file (scripts/weapons-live.js)');
  const L = await import('./weapons-live.js'), E = T.weaponsOf?.('easy'), DEG = 180 / Math.PI, deg = (v) => (v * DEG).toFixed(2).padStart(5);
  if (!E) check(false, 'the weapons file knows a second way of shooting (weaponsOf)');
  else {
    const all = names.filter((n) => L.WEAPONS[n] && E[n]), rests = (n) => !!L.WEAPONS[n].rest, near = (a, b) => Math.abs(a - b) <= 1e-12;
    const holds = (n) => [[false, false], [true, false], ...(rests(n) ? [[false, true], [true, true]] : [])];      // [crouched, rested]: the live game rested two weapons only
    /**
     * The same pulls by the easy table and by the live file, each from one start of chance: [easy, live]. The live file's
     * weapons are given today's reach first (FAR): the easy way has it since the owner's word (D-241), and what is held
     * here is where the rounds go and what they do, not how far the first release let them fly.
     */
    const FAR = Object.fromEntries(Object.entries(L.WEAPONS).map(([k, w]) => [k, E[k] ? { ...w, range: E[k].range, falloff: E[k].falloff } : w]));
    const both = (f) => { const out = [[E, T], [FAR, L]].map(([w, r]) => { W = w; R = r; seed(0x51ced); return f(); }); W = WEAPONS; R = T; return out; };
    // the cone, in every state a player can be in
    let states = 0; const cone = [];
    for (const n of all) for (const ads of [0, 0.5, 1]) for (const speed of [0, 2.9, 4.6, 6.7]) for (const bloom of [0, 0.004, 0.03, 0.2]) for (const air of [false, true]) for (const [crouch, rested] of holds(n)) {
      const st = { ads, speed, bloom, air, crouch, rested }, a = T.spreadOf(E[n], st), b = L.spreadOf(L.WEAPONS[n], st); states++;
      if (!near(a, b)) cone.push(`${n} ${JSON.stringify(st)}: ${deg(a)}° for ${deg(b)}°`);
    }
    // the kick: what a held trigger and its pauses do to the view
    const kicked = (n) => both(() => { const out = [], w = W[n];
      for (const ads of [0, 1]) for (const [crouch, rested] of holds(n)) { const r = R.newRecoil(); for (let i = 0; i < 16; i++) { R.kick(w, r, ads, crouch, Math.random, rested); out.push(r.p, r.y, r.sum, r.drift, r.bloom, ...R.recoilStep(w, r, 1 / 60, i % 5 === 4 ? 0.6 : 0.01)); } }
      return out; });
    const kick = all.filter((n) => { const [a, b] = kicked(n); return a.length !== b.length || a.some((v, i) => !near(v, b[i])); });
    // what it does to a soldier: the tables above, fired by both
    const held = {}, differ = [];
    for (const n of all) {
      const w = E[n], runs = w.auto ? [10, 20, 40].flatMap((dist) => [1, 0].flatMap((ads) => ['stand', 'kneel'].map((pos) => ({ dist, ads, pos, shots: 10 }))))
        : [20, 40].filter((d) => d <= w.range).flatMap((dist) => ['stand', 'kneel'].map((pos) => ({ dist, pos, shots: n === 'shotgun' ? 4 : n === 'marksman' ? 3 : 6, gap: n === 'pistol' ? 0.2 : n === 'shotgun' ? 0.5 : 0 })));
      for (const o of runs) { const [a, b] = both(() => stats(n, o)); if (JSON.stringify(a) !== JSON.stringify(b)) differ.push(`${n} at ${o.dist} m`); if (o.dist === 20 && o.pos === 'stand' && o.ads !== 0) held[n] = [a, b]; }
    }
    console.log(`${''.padEnd(16)}cone: sights up    down  down, walking   kick: up   side  climb   at a soldier, 20 m, sights up, standing${''.padEnd(8)}killed    in`);
    for (const n of all) [[E[n], T, 'easy'], [L.WEAPONS[n], L, 'live']].forEach(([w, r, tag], i) => { const st = (o) => ({ ads: 0, speed: 0, bloom: 0, air: false, crouch: false, rested: false, ...o }), h = held[n][i];
      console.log(`${(i ? '' : n).padEnd(10)}${tag.padEnd(6)}${deg(r.spreadOf(w, st({ ads: 1 }))).padStart(15)}°${deg(r.spreadOf(w, st())).padStart(7)}°${deg(r.spreadOf(w, st({ speed: 4.6 }))).padStart(14)}°${deg(w.recoil[0]).padStart(10)}°${deg(w.recoil[1]).padStart(6)}°${deg(w.climb).padStart(6)}°   ${h.per.map((v) => pad(v)).join('').padEnd(46)}${pad(h.kill)}%  ${h.ttk}`); });
    console.log('\nCHECKS: easy shooting');
    check(all.length === 6 && !cone.length, `the cone is the live game's for ${all.join(', ')} in each of ${states} states: sights up and down and between, still to sprinting, a worked trigger, off the ground, crouched, and rested for the two the live game could rest${cone.length ? ` (not: ${cone.slice(0, 3).join('; ')}${cone.length > 3 ? `; and ${cone.length - 3} more` : ''})` : ''}`);
    check(!kick.length, `the kick, the climb, the way back and what a worked trigger adds are the live game's, round for round${kick.length ? ` (not: ${kick.join(', ')})` : ''}`);
    check(!differ.length, `at a soldier the easy table does what the live file does with today's reach, hit for hit from the same start of chance: a held trigger at 10, 20 and 40 m with and without the sights, single rounds at 20 and 40 m, standing and crouched${differ.length ? ` (not: ${differ.join(', ')})` : ''}`);
    check(held.carbine?.[0].kill >= 90, `carbine: ten rounds held at 20 m with the sights up kill, standing (${held.carbine?.[0].kill}%, the live game ${held.carbine?.[1].kill}%)`);
    const order = T.WEAPON_ORDER, pos = { stand: {}, kneel: { crouch: true }, rest: { rested: true } }; let drift = 0;
    for (const n of order) for (const p of Object.values(pos)) for (const speed of [0, 2.9]) { const sigma = T.swayOf(E[n], { speed, crouch: false, rested: false, ...p }), sw = T.newSway(Math.random, sigma); for (let i = 0; i < 600; i++) { T.swayStep(sw, 1 / 60, sigma, 1); drift = Math.max(drift, Math.abs(sw.y), Math.abs(sw.p)); } }
    check(drift === 0, `no drift: with the sights up the view of every weapon stays where it points, standing, crouched, rested and at a walk, over 10 s (furthest off: ${(drift / MIL).toFixed(3)} mil)`);
    const same = ['slot', 'name', 'auto', 'modes', 'rpm', 'dmg', 'head', 'legs', 'pellets', 'mag', 'reserve', 'reload', 'range', 'falloff', 'spread', 'moveSpread', 'bloom', 'maxBloom', 'downBloom', 'adsFov', 'adsTime', 'drawTime', 'bolt', 'bipod', 'hands', 'quiet', 'slow'];
    const moved = order.flatMap((n) => same.filter((k) => JSON.stringify(E[n][k]) !== JSON.stringify(WEAPONS[n][k])).map((k) => `${n} ${k}`)), rest = order.filter((n) => !!E[n].rest !== !!WEAPONS[n].rest);
    check(!moved.length && !rest.length && order.every((n) => E[n]), `kept in both ways: the six weapons, the ways to fire, damage, rate, magazine, reload, reach, the cone without the sights, the times to raise and draw, and which weapon can be rested${moved.length || rest.length ? ` (not: ${[...moved, ...rest.map((n) => `${n} rest`)].join(', ')})` : ''}`);
    // Reach (the owner, D-236; in an easy match too, D-241). A rifle's round ends where its army's manual
    // puts the weapon's reach at one man, with the share of its force that the round keeps of its speed there
    // (docs/sdlc/weapons-model/research.md, 2 and the tables of 4); the bolt rifle keeps more than its round does, so
    // that a head shot kills to its end (D-224). The three without such a source reach as they did in the live game.
    const reach = (w) => JSON.stringify([w.range, w.falloff]), force = (w, d) => { const [a, b, least] = w.falloff; return d <= a ? 1 : d >= b ? least : 1 - (1 - least) * (d - a) / (b - a); };
    const REACH = { carbine: [500, 0.5], lmg: [600, 0.42], marksman: [1100, 0.55] }, short = order.filter((n) => !REACH[n]);
    check(order.every((n) => reach(E[n]) === reach(WEAPONS[n])), `reach, easy: every weapon's is the real one (${order.map((n) => `${n} ${E[n].range} m`).join(', ')})`);
    check(Object.entries(REACH).every(([n, [end, least]]) => { const w = WEAPONS[n]; return w.range === end && w.falloff[1] === end && w.falloff[2] === least && w.falloff[0] === L.WEAPONS[n].falloff[0]; }) && short.every((n) => reach(WEAPONS[n]) === reach(L.WEAPONS[n])),
      `reach: a rifle's round ends where the manuals put its reach, with this much of its force left (${Object.keys(REACH).map((n) => `${n} ${WEAPONS[n].range} m, ${Math.round(WEAPONS[n].falloff[2] * 100)} in 100`).join('; ')}), at full force as far as in the live game; ${short.join(', ')} reach as they did there`);
    const SPEED = [[100, 801], [200, 704], [300, 614], [500, 452]], off = SPEED.map(([d, v]) => Math.abs(force(WEAPONS.carbine, d) - v / 905) * 100);      // the carbine's round, m/s at each distance of 905 at the muzzle (research, 4.1)
    check(Math.max(...off) <= 4, `the carbine's force stays within 4 in 100 of the speed its round keeps at ${SPEED.map(([d]) => d).join(', ')} m (off by ${off.map((v) => v.toFixed(1)).join(', ')})`);
    const mg = Math.abs(force(WEAPONS.lmg, 600) - 390 / 922) * 100, over = (force(WEAPONS.marksman, 1000) - 465 / 890) * 100;      // research, 4.3 and 4.5
    check(mg <= 1 && over > 0 && over <= 8, `at its end the machine gun's force is what its round keeps of its speed (off by ${mg.toFixed(1)} in 100); the bolt rifle's at 1,000 m is ${over.toFixed(1)} in 100 above its round's, no more than 8`);
    const hits = (w, d) => Math.ceil(100 / T.damageAt(w, d, 'body')), cb = [50, 200, 300, 500].map((d) => hits(WEAPONS.carbine, d)), bolt = WEAPONS.marksman;
    let two = 0; while (two < bolt.range && hits(bolt, two + 1) === 2) two++;      // how far the bolt rifle kills with two on the body
    check(cb.join() === '5,5,6,9' && two >= 1000 && T.damageAt(bolt, bolt.range, 'head') >= 100, `what the longer reach takes: a carbine kills with ${cb.join(', ')} hits on the body at 50, 200, 300 and 500 m; the bolt rifle with 2 as far as ${two} m, and with one on the head at its end (${T.damageAt(bolt, bolt.range, 'head')})`);
    W = E; let worst = 0, which = ''; for (const n of order) for (let i = 0; i < 100; i++) { const off = fire(n, { dist: 20, shots: 4, after: 1.2 }).off; if (off > worst) { worst = off; which = n; } } W = WEAPONS;
    check(worst < 0.05, `the view is back where it was 1.2 s after four shots (off by ${worst.toFixed(3)} degrees at most, ${which})`);
    const st = (o) => ({ ads: 1, speed: 0, bloom: 0.01, air: false, crouch: false, rested: false, ...o }), plain = order.filter((n) => E[n].rest && !rests(n));
    const asKnelt = plain.every((n) => T.spreadOf(E[n], st({ rested: true })) === T.spreadOf(E[n], st({ crouch: true })) && JSON.stringify(both(() => { const r = T.newRecoil(); T.kick(E[n], r, 1, false, Math.random, true); return r; })[0]) === JSON.stringify(both(() => { const r = T.newRecoil(); T.kick(E[n], r, 1, true, Math.random, false); return r; })[0]));
    check(asKnelt, `rested, a weapon the live game could not rest (${plain.join(', ')}) shoots as it does crouched: the live game has no number for it`);
    check(T.weaponsOf('real') === WEAPONS && T.weaponsOf() === WEAPONS && T.weaponsOf('x') === WEAPONS && T.wayOf('easy') === 'easy' && T.wayOf('EASY') === 'real' && T.wayOf(1) === 'real' && order.every((n) => !WEAPONS[n].easy && WEAPONS[n].sway && !E[n].sway), 'a match that says nothing, or nonsense, is played the real way, and the real table is what it was');
    check(T.patternOf(E.shotgun) === L.WEAPONS.shotgun.spread && T.patternOf(WEAPONS.shotgun) === WEAPONS.shotgun.scatter, `a bot's pellets scatter as in the live game, inside ${deg(T.patternOf(E.shotgun)).trim()}°; the real way ${deg(T.patternOf(WEAPONS.shotgun)).trim()}°`);
    {
      // The cards of an easy match (docs/sdlc/shooting-choice/spec.md, Acceptance 8): no word of sights that wander, no
      // number the table does not hold, and what their words claim is so by the easy numbers. A real card is as it was.
      const D = Math.PI / 180, cm = (rad) => { const v = 2 * (rad / MIL) * MIL * T.CARD.at * 100; return v < 10 ? +v.toFixed(1) : Math.round(v); }, wide = (n, bloom) => T.spreadOf(E[n], st({ bloom }));
      const speaks = [], digits = [], strange = [], WANDER = /wander|drift|sway|stead/i;
      for (const n of order) {
        const w = E[n], s = w.sheet, c = T.cardOf(n, 'easy');
        if (WANDER.test([c.for, c.good, c.bad, ...c.rows.flat()].join(' '))) speaks.push(n);
        for (const k of ['good', 'bad']) if (/\d/.test(c[k])) digits.push(`${n} ${k}`);
        const held = new Set([s.weight.v, w.rpm, w.mag, w.pellets, w.falloff[0], w.range, Math.round(w.falloff[2] * 100), w.quiet, T.CARD.at, +(w.recoil[0] / D).toFixed(2), cm(wide(n, 0)), cm(wide(n, w.maxBloom))].filter((v) => v != null));
        for (const [label, text] of c.rows) for (const m of `${label} ${text}`.match(/\d+(\.\d+)?/g) || []) if (!held.has(+m)) strange.push(`${n} "${label}: ${text}" (${m})`);
      }
      check(!speaks.length, `no easy card speaks of sights that wander${speaks.length ? ` (${speaks.join(', ')} does)` : ''}`);
      check(!digits.length && !strange.length, `an easy card's words hold no number of their own, and its rows none the table does not hold${digits.length || strange.length ? ` (${[...digits, ...strange].join('; ')})` : ''}`);
      check(order.every((n) => JSON.stringify(T.cardOf(n, 'real')) === JSON.stringify(T.cardOf(n)) && /wander/.test(T.cardOf(n).rows.flat().join(' '))) && order.some((n) => T.cardOf(n, 'easy').bad !== T.cardOf(n).bad), 'a real card is the card it was, wandering row and all; an easy card has words of its own where the real ones speak of it');
      const K = (n) => E[n].recoil[0], ratio = [['the shotgun kicks like five carbine rounds', K('shotgun') / K('carbine'), 4.5, 5.5], ['the submachine gun kicks a little less than the carbine', K('smg') / K('carbine'), 0.75, 0.95],
        ['the pistol has twice the carbine\'s kick', K('pistol') / K('carbine'), 1.8, 2.2], ['the pistol has twice the carbine\'s cone', wide('pistol', 0) / wide('carbine', 0), 1.8, 2.2],
        ['the submachine gun\'s cone is more than twice the carbine\'s', wide('smg', 0) / wide('carbine', 0), 2.0001, 99], ['under a held trigger the machine gun\'s cone opens twice as wide as the carbine\'s', wide('lmg', E.lmg.maxBloom) / wide('carbine', E.carbine.maxBloom), 1.8, 2.2],
        ['crouched, the machine gun has half the cone', T.spreadOf(E.lmg, st({ crouch: true })) / T.spreadOf(E.lmg, st({})), 0.4, 0.55], ['rested, less', T.spreadOf(E.lmg, st({ rested: true })) / T.spreadOf(E.lmg, st({ crouch: true })), 0, 0.9999],
        ['without the scope the bolt rifle\'s cone is the widest of all', E.marksman.spread / Math.max(...order.filter((n) => n !== 'marksman').map((n) => E[n].spread)), 1.0001, 99]];
      for (const [what, v, lo, hi] of ratio) check(v >= lo && v <= hi, `as its easy card says, ${what} (${f2(v)})`);
    }
  }
}
if (failed.length) { console.log(`\n${failed.length} check(s) failed`); process.exit(1); }
if (!only || only === 'table' || only === 'easy') console.log('\nall checks passed');
