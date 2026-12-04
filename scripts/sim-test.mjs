// Headless smoke test, no browser: every level is checked for open spawn points, clean placement of a full match
// and a bot match at the size it suits; then a full deathmatch, a team match and the campaign are played out.
// Exit code 1 if a check fails.  MAP=1 also prints each level's walkable floor as text.
import { GameSim, TICK, MAX_PLAYERS } from '../shared/sim.js';
import { LEVELS, DEFAULT_LEVEL, recommendedPlayers } from '../shared/levels/index.js';
import { PLAYER, LEAN, leanBits, leanShift } from '../shared/collision.js';
import { WEAPONS, WEAPON_ORDER, HEARD, CARRY, heard, carries } from '../shared/weapons.js';
import { GAIT, SKILLS, skillAt } from '../shared/bots.js';
import { CTF, HOME, HELD, DOWN } from '../shared/ctf.js';
import { seeded, watchFloor } from './floor.mjs';
import { NavGrid } from '../shared/nav.js';
import { perches } from './perch.mjs';
import { upDown, arrow, APART } from '../client/src/updown.js';

const count = {};
const tally = (m) => { count[m.t] = (count[m.t] || 0) + 1; };
const mk = (opts, loud = false) => new GameSim(opts, {
  send: (id, m) => { tally(m); if (loud && ['mission', 'obj', 'say'].includes(m.t)) console.log('  >', JSON.stringify(m).slice(0, 110)); },
  broadcast: (m) => { tally(m); if (loud && ['mission', 'obj', 'match'].includes(m.t) && m.phase !== 'play') console.log('  >', JSON.stringify(m).slice(0, 140)); },
});
const fail = (msg) => { console.log('  FAIL', msg); process.exitCode = 1; };
const run = (sim, seconds, each) => { const t0 = performance.now(); let ticks = 0; while (sim.phase === 'play' && ticks < 20 * seconds) { sim.tick(TICK); ticks++; each?.(); } return { ticks, ms: (performance.now() - t0) / Math.max(1, ticks) }; };

for (const level of Object.values(LEVELS)) {
  const rec = recommendedPlayers(level);
  let t0 = performance.now();
  const sim = mk({ level: level.id, mode: 'dm', fill: 0 });
  console.log(`\n${level.name}: suits ${rec.min}-${rec.max} players (cap ${MAX_PLAYERS}) | ${sim.world.boxes.length} colliders, ${(sim.nav.open.length * sim.nav.cell ** 2).toFixed(0)} m2 of floor, built in ${(performance.now() - t0).toFixed(0)} ms`);
  if (process.env.MAP) { const st = Math.max(1, Math.round(sim.nav.w / 140)); for (let j = 0; j < sim.nav.h; j += st * 2) { let r = ''; for (let i = 0; i < sim.nav.w; i += st) r += sim.nav.ok[j * sim.nav.w + i] ? '.' : '#'; console.log(r); } }

  // every place the level puts someone or something must be open floor (a prop dropped onto a spawn point is an easy mistake)
  const S = level.spawns, C = level.campaign, pts = [...S.dm.map((p) => ['dm', p]), ...S.team1.map((p) => ['team1', p]), ...S.team2.map((p) => ['team2', p])];
  if (C) { pts.push(['campaign start', C.start]); JSON.stringify(C, (k, v) => { if (k === 'enemies' && Array.isArray(v)) for (const en of v) if (en.at) pts.push(['campaign enemy', { x: en.at[0], z: en.at[1], y: en.at[2] || 0 }]); return v; }); }
  const onFloor = ([k, p]) => (k === 'campaign enemy' && p.y ? true : sim.nav.walkable(p.x, p.z)) && !sim.world.blocked(p.x, (p.y || 0) + 0.02, p.z, 1.8);
  const bad = pts.filter((q) => !onFloor(q)).map(([k, p]) => `${k} (${p.x}, ${p.z})`);
  const badPick = level.pickups.filter((p) => sim.world.blocked(p.x, p.y + 0.35, p.z, 0.3, 0.05)).map((p) => `pickup (${p.x}, ${p.z})`);      // where the box floats; it may sit on a crate
  console.log(`  spawn points ${pts.length}, pickups ${level.pickups.length}: blocked ${bad.length + badPick.length}`, bad.length + badPick.length ? '' : 'OK');
  if (bad.length + badPick.length) fail([...bad, ...badPick].join(', '));
  // capture the flag: each stand on open floor with room round it, clear of the spawn points, and out of the other stand's sight
  if (level.flags) {
    const F = [1, 2].map((t) => ({ x: level.flags[t][0], z: level.flags[t][1] })), all = [...S.team1, ...S.team2, ...S.dm];
    const room = (p) => { for (let r = 0.5; r <= 2; r += 0.5) for (let k = 0; k < 16; k++) if (!sim.nav.walkable(p.x + Math.sin(k / 16 * 6.2832) * r, p.z + Math.cos(k / 16 * 6.2832) * r)) return r - 0.5; return 2; };
    const wrong = F.filter((p) => !sim.nav.walkable(p.x, p.z) || room(p) < 1.5 || all.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 4)).map((p) => `flag stand (${p.x}, ${p.z})`);
    const way = sim.nav.path(F[0].x, F[0].z, F[1].x, F[1].z), sees = sim.world.los(F[0].x, 1.6, F[0].z, F[1].x, 1.6, F[1].z);
    console.log(`  flag stands: open floor round both, clear of spawn points${way ? '' : ', NO WAY between them'}${sees ? ', ONE SEES THE OTHER' : ''}`, wrong.length || !way || sees ? '' : 'OK');
    if (wrong.length || !way || sees) fail(`flag stands: ${wrong.join(', ') || (way ? 'one sees the other' : 'no way between them')}`);
  } else if (!level.training) fail('no flag stands (flags)');
  // each team should come in looking at the map, not at the fence behind it
  for (const k of ['team1', 'team2']) {
    const b = level.bounds, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    const away = S[k].filter((p) => (-Math.sin(p.yaw) * (cx - p.x) - Math.cos(p.yaw) * (cz - p.z)) / Math.hypot(cx - p.x, cz - p.z) < 0).length;
    if (away > S[k].length / 2) fail(`${k}: ${away} of ${S[k].length} spawn points face away from the map`);
  }

  // a full match has more players than spawn points: nobody may start on top of someone else or inside a wall
  for (const mode of ['dm', 'tdm']) {
    const full = mk({ level: level.id, mode, fill: MAX_PLAYERS, skill: 'normal' }); full.addPlayer(1, 'T');
    let worst = 1e9, misplaced = 0, names = 0;
    const check = () => {
      const es = [...full.ents.values()];
      for (const a of es) { if (!full.nav.walkable(a.x, a.z, a.y) || full.world.blocked(a.x, a.y, a.z, 1.8)) misplaced++; for (const b of es) if (a.id < b.id) worst = Math.min(worst, Math.hypot(a.x - b.x, a.z - b.z)); }
      names = new Set(es.map((e) => e.name)).size - es.length;
    };
    check(); for (let i = 0; i < 12; i++) { full.restart(); check(); }
    const ok = worst > 0.6 && !misplaced && !names;
    console.log(`  ${mode} with ${MAX_PLAYERS} players, 13 starts: closest pair ${worst.toFixed(2)} m, badly placed ${misplaced}`, ok ? 'OK' : '');
    if (!ok) fail(`${mode}: closest pair ${worst.toFixed(2)} m, badly placed ${misplaced}, duplicate names ${-names}`);
  }

  // Bots must find each other and stay on the floor (scripts/floor.mjs says what that means). The match is seeded, so
  // that a failure repeats; node scripts/floor-test.mjs plays a hundred of them a level.
  const back = seeded(20261202);
  const match = mk({ level: level.id, mode: 'dm', fill: rec.max, skill: 'normal', scoreLimit: 1e9 }); match.addPlayer(1, 'T');
  const floor = watchFloor(match), r = run(match, 180, floor.tick), kills = [...match.ents.values()].reduce((n, e) => n + e.kills, 0);
  back();
  console.log(`  dm with ${rec.max} players for 180 s: ${r.ms.toFixed(2)} ms per tick, ${kills} kills, bots: ${floor.say()}`, kills > rec.max && floor.ok ? 'OK' : '');
  if (!(kills > rec.max) || !floor.ok) fail(`bot match: ${kills} kills${floor.ok ? '' : `, ${floor.why()}`}`);
}

// ---- complete matches on the default level
console.log(`\n${LEVELS[DEFAULT_LEVEL].name}: matches played to the end`);
let sim = mk({ mode: 'dm', fill: MAX_PLAYERS, skill: 'hard', scoreLimit: 15 }, true); sim.addPlayer(1, 'Tester');
let r = run(sim, 600);
console.log(`  dm ${MAX_PLAYERS}: ${(r.ticks * TICK).toFixed(0)} s simulated, ${r.ms.toFixed(3)} ms per tick, phase ${sim.phase}`, sim.phase === 'end' ? 'OK' : '');
if (sim.phase !== 'end') fail('the deathmatch did not finish');
console.log('  top:', [...sim.ents.values()].sort((a, b) => b.kills - a.kills).slice(0, 5).map((e) => `${e.name} ${e.kills}/${e.deaths}`).join(', '));
sim = mk({ mode: 'tdm', fill: 16, skill: 'normal', scoreLimit: 20 }); sim.addPlayer(1, 'T'); r = run(sim, 900);
console.log(`  tdm 16: ${(r.ticks * TICK).toFixed(0)} s, score ${sim.teamScore.slice(1).join(' : ')}`, sim.phase === 'end' ? 'OK' : '');
if (sim.phase !== 'end') fail('the team match did not finish');
// what a room list is told about that match
const told = sim.status(), right = told.names.join() === 'T' && told.bots === 15 && told.phase === 'end' && told.score.join() === sim.teamScore.slice(1).join() && told.limit === 20 && told.level === DEFAULT_LEVEL && told.mode === 'tdm';
console.log(`  its status: ${told.names.length} player, ${told.bots} bots, ${told.phase}, ${told.score.join(' : ')} of ${told.limit}`, right ? 'OK' : '');
if (!right) fail(`status of the team match: ${JSON.stringify(told)}`);
// A link that stalls delivers a player's shots in a bunch. Every one of them must still be passed on and its hit counted,
// let out in turn at no more than twice the weapon's rate; a client that fires faster than the weapon can gets no more
// through than the weapon fires in that time and a second; and a shooter who dies takes the shots still waiting with him.
{
  const W = WEAPONS.carbine, gap = 60 / W.rpm, perSecond = W.rpm / 60 * 1.1;
  /** `shots` shots fired `every` seconds apart; held(t) is when the one fired at t reaches the server. Returns what came of them. */
  const volley = (shots, every, held, after = () => {}) => {
    const heard = [], out = { hit: 0 };
    const s = new GameSim({ mode: 'dm', fill: 0, scoreLimit: 1e9, timeLimit: 1e9 }, { send: (id, m) => { if (m.t === 'dmg' && id === 1) out.hit++; }, broadcast: (m) => { if (m.t === 'fire') heard.push(s.time); } });
    s.addPlayer(1, 'Shooter'); s.addPlayer(2, 'Target');
    const a = s.ents.get(1), b = s.ents.get(2);
    let at = null;      // the target stands 6 m from the shooter, in plain sight
    for (let k = 0; k < 16 && !at; k++) { const x = a.x + Math.sin(k * Math.PI / 8) * 6, z = a.z + Math.cos(k * Math.PI / 8) * 6; if (s.nav.walkable(x, z) && s.world.los(a.x, a.y + PLAYER.eye, a.z, x, a.y + 1.2, z, 'bullet')) at = [x, a.y, z]; }
    s.handle(2, { t: 'st', p: at, yw: 0, pt: 0, f: 0, w: 'carbine' });
    const shot = { t: 'fire', w: 'carbine', o: [a.x, a.y + PLAYER.eye, a.z], e: [[at[0], at[1] + 1.2, at[2]]], hits: [[2, 'body', 0]] };
    const due = Array.from({ length: shots }, (_, i) => held(i * every)), t0 = s.time; let sent = 0;
    for (let tick = 0; tick < 20 * (due[shots - 1] + 3); tick++) {
      b.hp = 1e6;                                             // the target outlives the volley
      while (sent < shots && due[sent] <= s.time - t0 + 1e-9) { s.handle(1, shot); sent++; }
      after(s, a, sent, heard);
      s.tick(TICK);
    }
    let most = 0; for (let i = 0; i < heard.length; i++) { let n = 0; for (let j = i; j < heard.length && heard[j] < heard[i] + 1; j++) n++; most = Math.max(most, n); }      // the most shots passed on within any one second
    return { heard: heard.length, hit: out.hit, most, last: heard.length ? heard[heard.length - 1] - t0 : 0, sent: due[shots - 1], sim: s };
  };
  const every = (s) => (t) => Math.ceil((t + 1e-6) / s) * s, stall = (at, s) => (t) => (t >= at && t < at + s ? at + s : t);
  const cases = [['as fired', (t) => t], ['in bunches every 300 ms', every(0.3)], ['in bunches every 400 ms', every(0.4)], ['after one stall of 1 s', stall(1.5, 1)]];
  for (const [label, held] of cases) {
    const r = volley(48, gap, held), ok = r.heard === 48 && r.hit === 48 && r.most <= 2 * perSecond + 4 && r.last <= r.sent + 1.1;
    console.log(`  48 carbine shots reaching the server ${label}: ${r.heard} passed on, ${r.hit} hits counted, at most ${r.most} in a second, the last ${(r.last - r.sent).toFixed(2)} s after it arrived`, ok ? 'OK' : '');
    if (!ok) fail(`shots ${label}: ${r.heard} of 48 passed on, ${r.hit} hits, ${r.most} in a second, last after ${(r.last - r.sent).toFixed(2)} s`);
  }
  {
    const r = volley(200, 0.01, (t) => t), fair = Math.ceil(perSecond * 3) + 2, ok = r.heard <= fair && r.most <= 2 * perSecond + 4 && r.last <= r.sent + 1.1 && r.sim.ents.get(1).odd.dropped === 200 - r.heard;
    console.log(`  a client firing the carbine 100 times a second for 2 s: ${r.heard} passed on (the weapon fires ${Math.round(W.rpm / 60 * 2)} in that time), ${r.sim.ents.get(1).odd?.dropped} refused and counted`, ok ? 'OK' : '');
    if (!ok) fail(`a flood of 200 shots: ${r.heard} passed on (${fair} would be fair), ${r.most} in a second, ${r.sim.ents.get(1).odd?.dropped} counted as refused`);
  }
  {
    let died = -1;
    const r = volley(12, 0, (t) => t, (s, a, sent, heard) => { if (sent === 12 && died < 0) { s.kill(a, null, 'fall', false); died = heard.length; } }), ok = died >= 0 && r.heard === died;
    console.log(`  a shooter killed with shots still waiting: ${r.heard - died} fired after his death`, ok ? 'OK' : '');
    if (!ok) fail(`${r.heard - died} shots were passed on after the shooter died`);
  }
}
// Bots with nobody in sight are on their rounds (GAIT in shared/bots.js). They must not all go at one pace, their eyes
// must leave the way they are going (the corner ahead, a glance), and their view must turn without a jolt.
{
  const s = mk({ level: LEVELS.ropewalk ? 'ropewalk' : DEFAULT_LEVEL, mode: 'dm', fill: 10, skill: 'normal', scoreLimit: 1e9, timeLimit: 1e9 }); s.addPlayer(1, 'T'); s.removePlayer(1);
  const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }, was = new Map(), speeds = [], off = []; let jolt = 0;
  for (let n = 0; n < 20 * 150; n++) {
    s.tick(TICK);
    for (const e of s.ents.values()) {
      const p = was.get(e.id), calm = e.alive && !e.ai.visible, sp = Math.hypot(e.vx, e.vz), rate = p && p.calm && calm ? wrap(e.yaw - p.yaw) / TICK : null;
      if (rate != null) { speeds.push(sp); if (sp > 2) off.push(Math.abs(wrap(e.yaw - Math.atan2(-e.vx, -e.vz)))); if (p.rate != null) jolt = Math.max(jolt, Math.abs(rate - p.rate) / TICK); }
      was.set(e.id, { calm, yaw: e.yaw, rate });
    }
  }
  const share = (lo, hi) => speeds.filter((v) => v >= lo && v < hi).length / speeds.length, pc = (v) => Math.round(v * 100), aside = off.sort((a, b) => a - b)[Math.floor(off.length * 0.9)] * 180 / Math.PI;
  const walk = share(0.3, 3.4), jog = share(3.4, 5.2), sprint = share(5.2, 99), ok = walk >= 0.05 && jog >= 0.2 && sprint >= 0.05 && aside >= 15 && jolt <= GAIT.spin * 1.05;
  console.log(`  10 bots on their rounds for 150 s: walking ${pc(walk)}% of the time, jogging ${pc(jog)}%, sprinting ${pc(sprint)}%; eyes off their way by ${aside.toFixed(0)}° or more a tenth of the time; the view's turning changes by at most ${jolt.toFixed(0)} rad/s² (allowed ${GAIT.spin})`, ok ? 'OK' : '');
  if (!ok) fail(`bots on their rounds: walk ${pc(walk)}%, jog ${pc(jog)}%, sprint ${pc(sprint)}%, eyes aside ${aside.toFixed(0)}°, view jolt ${jolt.toFixed(0)} rad/s²`);
}
// A player who leans out of cover (Q, E) shows his head and hides the rest. A bot must see that head and be able to hit it;
// while he stands upright behind the same cover it must see nothing.
{
  const s = mk({ mode: 'dm', fill: 2, skill: 'hard', scoreLimit: 1e9, timeLimit: 1e9 }); s.addPlayer(1, 'Peek');
  const p = s.ents.get(1), bot = [...s.ents.values()].find((e) => e.bot), w = s.world, nav = s.nav, R = leanBits(1);
  let spot = null;      // where he stands and looks, and a place 8 to 16 m ahead from which only the leaning head is in sight
  for (let i = 0; i < nav.open.length && !spot; i += 3) {
    const c = nav.center(nav.open[i]), y = w.floorAt(c.x, 1.5, c.z, 3) ?? 0;
    if (w.blocked(c.x, y + 0.02, c.z, 1.8)) continue;
    for (let k = 0; k < 8 && !spot; k++) {
      const yaw = k * Math.PI / 4, [lx, lz] = leanShift(yaw, R);
      for (let d = 8; d <= 16 && !spot; d += 2) {
        const bx = c.x + lx - Math.sin(yaw) * d, bz = c.z + lz - Math.cos(yaw) * d, sees = (x, h, z) => w.los(bx, y + PLAYER.eye, bz, x, y + h, z);
        if (!nav.walkable(bx, bz) || w.blocked(bx, y + 0.02, bz, 1.8) || Math.abs((w.floorAt(bx, 1.5, bz, 3) ?? 99) - y) > 0.05) continue;
        const hidden = [-0.75, 0, 0.75].every((o) => !sees(c.x + lx * o, 1.2, c.z + lz * o) && !sees(c.x + lx * o, 1.6, c.z + lz * o));      // upright, he is out of sight from shoulder to shoulder
        if (hidden && sees(c.x + lx, 1.6, c.z + lz)) spot = { x: c.x, y, z: c.z, yaw, bx, bz, d };
      }
    }
  }
  if (!spot) fail('found no corner to lean round on the default level');
  else {
    bot.ai.mode = 'hold'; bot.yaw = Math.atan2(-(spot.x - spot.bx), -(spot.z - spot.bz));
    const stand = (flags, seconds) => {
      let seen = 0, hurt = 0;
      for (let t = 0; t < 20 * seconds && !hurt; t++) {
        s.handle(1, { t: 'st', p: [spot.x, spot.y, spot.z], yw: spot.yaw, pt: 0, f: flags, w: 'carbine' });
        bot.x = spot.bx; bot.y = spot.y; bot.z = spot.bz;
        s.tick(TICK);
        if (bot.ai.visible && bot.ai.target === 1) seen++;
        if (p.hp < 100 || !p.alive) hurt++;
      }
      return { seen, hurt };
    };
    const up = stand(0, 15), out = stand(R, 120), ok = !up.seen && !up.hurt && out.seen && out.hurt;
    console.log(`  a bot ${spot.d} m from a corner: the player upright behind it is seen for ${up.seen} ticks and hit ${up.hurt} times; leaning out he is ${out.seen ? 'seen' : 'not seen'} and ${out.hurt ? 'hit' : 'not hit'}`, ok ? 'OK' : '');
    if (!ok) fail(`leaning: upright seen ${up.seen}, hit ${up.hurt}; leaning seen ${out.seen}, hit ${out.hurt}`);
  }
}
// campaign with an invulnerable ghost that walks the objectives and deletes enemies
sim = mk({ mode: 'campaign', skill: 'normal' }, true); sim.addPlayer(1, 'Ghost');
const me = sim.ents.get(1); let ticks = 0;
while (sim.phase === 'play' && ticks < 20 * 400) {
  const st = sim.level.campaign.stages[sim.camp.stage];
  me.hp = 100;
  if (st.at) { sim.handle(1, { t: 'st', p: [st.at[0], 0, st.at[2]], yw: 0, pt: 0, f: 0, w: 'carbine' }); sim.handle(1, { t: 'use', on: true }); }
  if (ticks % 10 === 0) for (const e of sim.ents.values()) if (e.bot && e.alive) { sim.damage(e, me, 200, 'body', 'carbine'); break; }
  sim.tick(TICK); ticks++;
}
console.log(`  campaign: ${sim.phase} after ${(ticks * TICK).toFixed(0)} s, deaths ${me.deaths}`, sim.phase === 'end' ? 'OK' : '');
if (sim.phase !== 'end') fail('the campaign did not finish');
// the training course with a ghost that walks to each mark and drops the targets the stage asks for: it must end in free practice, with every target back up
for (const level of Object.values(LEVELS).filter((l) => l.training)) {
  const tr = mk({ mode: 'campaign', level: level.id }, true); tr.addPlayer(1, 'Ghost');
  const g = tr.ents.get(1), stages = level.campaign.stages, last = stages.length - 1; let n = 0;
  for (; tr.camp.stage < last && n < 20 * 120; n++) {
    const st = stages[tr.camp.stage];
    if (st.at) tr.handle(1, { t: 'st', p: [st.at[0], 0, st.at[2]], yw: 0, pt: 0, f: 0, w: 'carbine' });
    if (n % 10 === 0) for (const e of tr.ents.values()) if (e.bot && e.alive && (!st.line || e.line === st.line)) { tr.damage(e, g, 200, 'body', 'carbine'); break; }
    tr.tick(TICK);
  }
  for (let i = 0; i < 20 * 5; i++) tr.tick(TICK);
  const targets = [...tr.ents.values()].filter((e) => e.home), up = targets.filter((e) => e.alive).length, ok = tr.camp.stage === last && tr.phase === 'play' && up === targets.length && g.hp === 100;
  console.log(`\n${level.name}: course reached free practice after ${(n * TICK).toFixed(0)} s, ${up} of ${targets.length} targets standing, nobody shot back`, ok ? 'OK' : '');
  if (!ok) fail(`training on ${level.name}: stage ${tr.camp.stage} of ${last}, phase ${tr.phase}, ${up}/${targets.length} targets up, hp ${g.hp}`);
}
// ---- capture the flag
{
  // the rules, with two players and no bots: A is BLUE, B is RED
  const ev = [], flagSim = new GameSim({ mode: 'ctf', fill: 0 }, { send() {}, broadcast: (m) => { if (m.t === 'flag') ev.push(`${m.ev} ${m.f}`); } });
  flagSim.addPlayer(1, 'A'); flagSim.addPlayer(2, 'B');
  const A = flagSim.ents.get(1), B = flagSim.ents.get(2), F = flagSim.ctf.list, blue = F[1], red = F[2], wrong = [];
  const put = (e, p) => flagSim.handle(e.id, { t: 'st', p: [p.x, 0.02, p.z], yw: 0, pt: 0, f: 0, w: 'carbine' });
  const step = (s = 0.1) => { for (let i = 0; i < Math.round(s * 20); i++) flagSim.tick(TICK); };
  const want = (what, ok) => { if (!ok) wrong.push(what); };
  const aside = { x: blue.home.x + 6, z: blue.home.z };      // open floor near BLUE's stand, off it
  put(A, red.home); step();
  want('an enemy who steps on a flag takes it', red.at === HELD && red.by === 1 && flagSim.ctf.carried(A) === 2);
  put(B, red.home); step();
  want('a flag on a back cannot be taken back by touch', red.at === HELD && red.by === 1);
  put(A, blue.home); step();
  want('carried to their own stand it is a capture', red.at === HOME && flagSim.teamScore[1] === 1 && A.caps === 1 && flagSim.info(A).c === 1);
  put(A, aside); step(); put(B, blue.home); step(); put(B, aside); put(A, red.home); step(); put(A, blue.home); step();
  want('no capture while their own flag is away', blue.at === HELD && blue.by === 2 && red.at === HELD && flagSim.teamScore[1] === 1);
  flagSim.damage(B, A, 500, 'body', 'carbine'); step();
  want('a carrier who falls drops the flag where they fell', blue.at === DOWN && Math.hypot(blue.x - aside.x, blue.z - aside.z) < 1.5);
  want('a kill is no point in this mode', flagSim.teamScore[1] === 1 && flagSim.teamScore[2] === 0 && A.kills === 1);
  put(A, aside); step();
  want('their own side picks a dropped flag up and it is home', blue.at === HOME && blue.x === blue.home.x);
  put(A, blue.home); step();
  want('then the capture counts', flagSim.teamScore[1] === 2 && red.at === HOME);
  step(4); put(B, blue.home); step(); put(B, aside); step(); flagSim.damage(B, A, 500, 'body', 'carbine'); step();
  const lying = blue.at === DOWN; step(CTF.back - 1); const still = blue.at === DOWN; step(1.5);
  want(`a dropped flag goes home by itself after ${CTF.back} s`, lying && still && blue.at === HOME);
  put(A, red.home); step(); flagSim.removePlayer(1); step();
  want('a carrier who leaves drops it', red.at === DOWN);
  flagSim.addPlayer(3, 'C'); const C2 = flagSim.ents.get(3); put(C2, red); step(); put(C2, blue.home); step();
  want('the third capture ends the match for BLUE', C2.team === 1 && flagSim.phase === 'end' && flagSim.matchMsg().winner === 'BLUE team' && flagSim.status().score.join() === '3,0');
  step(13);
  want('the next match starts with both flags home and no score', flagSim.phase === 'play' && blue.at === HOME && red.at === HOME && flagSim.teamScore[1] === 0 && C2.caps === 0);
  console.log(`\nCapture the flag: take, capture, drop, return, a kill is no point, the match ends at ${CTF.caps}`, wrong.length ? '' : 'OK');
  for (const w of wrong) fail(`capture the flag: ${w} (events: ${ev.slice(-8).join(', ')})`);

  // bots play it: flags get taken and brought home, and nothing is left in a state that cannot be
  const rnd = Math.random; let seed = 20261127; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const level of Object.values(LEVELS).filter((l) => l.flags)) {
    const n = { take: 0, drop: 0, back: 0, cap: 0, reset: 0 }, odd = [], players = Math.min(16, recommendedPlayers(level).max);
    const m = new GameSim({ level: level.id, mode: 'ctf', fill: players, skill: 'normal', scoreLimit: 99, timeLimit: 600 }, { send() {}, broadcast: (x) => { if (x.t === 'flag') n[x.ev]++; } });
    m.addPlayer(1, 'T'); m.removePlayer(1); m.humans = () => 1;      // the clock runs only with a player in the room
    const t0 = performance.now(); let ticks = 0;
    while (m.phase === 'play') {
      m.tick(TICK); ticks++;
      for (const t of [1, 2]) {
        const f = m.ctf.list[t], c = m.ents.get(f.by);
        if (f.at === HELD && !(c && c.alive && c.team === 3 - t)) odd.push(`flag ${t} on the back of ${c ? (c.alive ? 'its own side' : 'a dead soldier') : 'nobody'}`);
        if (f.at === DOWN && (!m.nav.walkable(f.x, f.z) || f.until - m.time > CTF.back + 0.01)) odd.push(`flag ${t} lies where no bot can go`);
        if (f.at === HOME && (f.x !== f.home.x || f.z !== f.home.z || f.by)) odd.push(`flag ${t} is home and is not`);
      }
    }
    const caps = m.teamScore[1] + m.teamScore[2], ok = !odd.length && n.take >= 2 && n.cap === caps && n.take === n.cap + n.drop + m.ctf.list.filter((f) => f && f.at === HELD).length;
    console.log(`${level.name}: ${players} bots, 10 min: ${n.take} takes, ${n.drop} drops, ${n.back} returns, ${n.cap} captures (${m.teamScore.slice(1).join(' : ')}), ${((performance.now() - t0) / ticks).toFixed(3)} ms per tick`, ok ? 'OK' : '');
    if (!ok) fail(`capture the flag on ${level.name}: ${odd[0] || `${n.take} takes, ${n.cap} captures against a score of ${caps}, ${n.drop} drops`}`);
  }
  Math.random = rnd;
}
// ---- the silenced pistol: who notices a shot
console.log('\nSilenced pistol');
{
  const p = WEAPONS.pistol, c = WEAPONS.carbine;
  if (!(p.quiet > 0) || heard(p) !== p.quiet || heard(p) >= HEARD || heard(c) !== HEARD) fail('the pistol is not quieter to bots than the carbine');
  if (!carries(p, p.quiet * CARRY) || carries(p, p.quiet * CARRY + 0.5) || !carries(c, 300)) fail('a silenced shot must reach a player\'s ear up to quiet x CARRY metres and no further; a loud one always');
  for (const k of Object.keys(WEAPONS)) if (k !== 'pistol' && WEAPONS[k].quiet) fail(`${k} is silenced too`);
  // a bot stands `dist` m from a player, who fires into the air: does the bot take notice?
  const notices = (w, dist) => {
    const s = new GameSim({ level: 'breakers', mode: 'dm', fill: 2, scoreLimit: 1e9, timeLimit: 1e9 }, { send() {}, broadcast() {} });
    s.addPlayer(1, 'Shooter'); s.tick(TICK);
    const a = s.ents.get(1), b = [...s.ents.values()].find((e) => e.bot); let at = null;
    for (let k = 0; k < 64 && !at; k++) { const x = a.x + Math.sin(k * Math.PI / 32) * dist, z = a.z + Math.cos(k * Math.PI / 32) * dist; if (s.nav.walkable(x, z)) at = [x, z]; }
    if (!at || !b) return null;
    b.x = at[0]; b.z = at[1]; b.alive = true; b.ai.alertUntil = 0;
    s.handle(1, { t: 'st', p: [a.x, a.y, a.z], yw: 0, pt: 0, f: 0, w });
    s.handle(1, { t: 'fire', w, o: [a.x, a.y + PLAYER.eye, a.z], e: [[a.x, a.y + PLAYER.eye + 20, a.z]], hits: [] });
    return b.ai.alertUntil > s.time;
  };
  const got = { 'carbine at 20 m': notices('carbine', 20), 'pistol at 20 m': notices('pistol', 20), 'pistol at 6 m': notices('pistol', 6) };
  const want = { 'carbine at 20 m': true, 'pistol at 20 m': false, 'pistol at 6 m': true };
  for (const k in want) if (got[k] !== want[k]) fail(`a bot ${want[k] ? 'must' : 'must not'} notice a ${k}: got ${got[k]}`);
  console.log(`  a bot notices: ${Object.entries(got).map(([k, v]) => `${k} ${v ? 'yes' : 'no'}`).join(', ')}; a player hears the pistol up to ${p.quiet * CARRY} m`, process.exitCode ? '' : 'OK');
}

// ---- the machine gun: who carries it, and how a bot fires it (docs/sdlc/squad-machine-gun/spec.md, Acceptance 2)
console.log('\nMachine gun');
{
  const L = WEAPONS.lmg;
  if (WEAPON_ORDER[1] !== 'lmg' || WEAPON_ORDER.includes('smg')) fail('the machine gun must stand where the submachine gun stood, and the submachine gun in no place');
  const crowd = new GameSim({ level: 'ropewalk', mode: 'dm', fill: 40, scoreLimit: 1e9, timeLimit: 1e9 }, { send() {}, broadcast() {} });
  crowd.addPlayer(1, 'T'); crowd.tick(TICK);                  // bots come with the first player
  const carried = {}; for (const e of crowd.ents.values()) if (e.bot) carried[e.weapon] = (carried[e.weapon] || 0) + 1;
  if (!carried.lmg || carried.smg) fail(`of 39 bots ${carried.lmg || 0} carry the machine gun and ${carried.smg || 0} the submachine gun: some must, none may`);
  const course = JSON.stringify(LEVELS.range.campaign);
  if (!course.includes('{lmg} selects the machine gun') || course.includes('{smg}')) fail('the training course must name the machine gun for its key, and the submachine gun nowhere');
  // one bot with the gun and eight rounds left in the belt fires at a player who stands in the open and never falls
  const shots = [];
  const s = new GameSim({ level: 'breakers', mode: 'dm', fill: 0, scoreLimit: 1e9, timeLimit: 1e9, skill: 'normal' }, { send() {}, broadcast: (m) => { if (m.t === 'fire' && m.id !== 1) shots.push(s.time); } });
  s.addPlayer(1, 'Target'); s.tick(TICK);
  const me = s.ents.get(1), bot = s.addBot({ weapon: 'lmg' }), place = [me.x, me.y, me.z];
  let at = null;
  for (let k = 0; k < 64 && !at; k++) { const x = me.x + Math.sin(k * Math.PI / 32) * 14, z = me.z + Math.cos(k * Math.PI / 32) * 14; if (s.nav.walkable(x, z) && s.world.los(x, PLAYER.eye, z, me.x, 1.2, me.z)) at = [x, z]; }
  if (!at) fail('no open ground 14 m from the first spawn point of Breakers to stand a bot on');
  else {
    bot.x = at[0]; bot.z = at[1]; bot.ai.ammo = 8;
    for (let k = 0; k < 20 * 90; k++) { me.hp = 100; me.alive = true; me.x = place[0]; me.y = place[1]; me.z = place[2]; bot.hp = 100; bot.alive = true; s.tick(TICK); }
    const beat = 60 / L.rpm, bursts = [], gaps = [];
    for (let i = 0; i < shots.length; i++) { const g = i ? shots[i] - shots[i - 1] : 9; gaps.push(g); if (g > beat * 1.6) bursts.push(1); else bursts[bursts.length - 1]++; }
    const most = Math.max(0, ...bursts), allowed = Math.ceil(SKILLS.normal.burst[1]), dry = gaps[8];      // the ninth shot is the first of the new belt
    if (shots.length < 30 || bursts.length < 5) fail(`the bot fired ${shots.length} rounds in ${bursts.length} bursts in 90 s: too few to judge`);
    else {
      if (most > allowed) fail(`a bot fired ${most} rounds of the machine gun in one burst; its skill allows ${allowed}`);
      if (!(dry >= L.reload - 0.05)) fail(`a bot with an empty belt fired again after ${dry?.toFixed(2)} s; the reload takes ${L.reload} s`);
    }
    console.log(`  of 39 bots ${carried.lmg} carry it; one bot fired ${shots.length} rounds in ${bursts.length} bursts, ${most} at the most (its skill allows ${allowed}); with an empty belt it was silent for ${dry?.toFixed(1)} s`, process.exitCode ? '' : 'OK');
  }
}

// ---- coach level: bot skill as one number, changed while a match runs
console.log('\nCoach level');
{
  if (skillAt(3) !== SKILLS.easy || skillAt(5) !== SKILLS.normal || skillAt(7) !== SKILLS.hard) fail('levels 3, 5 and 7 are not Recruit, Regular and Veteran');
  const lower = (a, b) => a.react > b.react && a.err > b.err && a.turn < b.turn && a.dmg <= b.dmg;
  for (let l = 1; l < 10; l += 0.5) if (!lower(skillAt(l), skillAt(l + 0.5))) fail(`level ${l} is not below level ${l + 0.5}`);
  const rnd = Math.random; let seed = 20261129; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // two bots alone on a level for ten minutes, one at 3, one at 7; both carry the carbine
  const wins = [];
  for (const id of ['drydock', 'breakers']) {
    const m = mk({ level: id, mode: 'dm', fill: 2, scoreLimit: 999, timeLimit: 600 }); m.balanceBots(0); const [a, b] = [...m.ents.values()];
    a.weapon = b.weapon = 'carbine'; a.ai.skill = skillAt(3); b.ai.skill = skillAt(7);
    run(m, 600); wins.push([LEVELS[id].name, a.kills, b.kills]);
    if (b.kills <= a.kills) fail(`${LEVELS[id].name}: level 7 took ${b.kills} of level 3, level 3 took ${a.kills}`);
  }
  // one call changes every bot, and a bot that joins later
  const m = mk({ level: DEFAULT_LEVEL, mode: 'dm', fill: 4 }); m.balanceBots(0); run(m, 2); m.setSkill(8.5);
  const all = [...m.ents.values()].every((e) => JSON.stringify(e.ai.skill) === JSON.stringify(skillAt(8.5)));
  m.addBot(); const joined = JSON.stringify([...m.ents.values()].pop().ai.skill) === JSON.stringify(skillAt(8.5));
  if (!all || !joined) fail(`setSkill(8.5): ${all ? '' : 'a bot of the match kept its skill'} ${joined ? '' : 'a bot that joined later did not get it'}`);
  Math.random = rnd;
  console.log(`  level 7 against level 3, ten minutes each: ${wins.map(([n, x, y]) => `${n} ${y} : ${x}`).join(', ')}; setSkill reaches every bot`, process.exitCode ? '' : 'OK');
}
// ---- floors: the grid in layers, and bots on it (docs/sdlc/floors/spec.md)
console.log('\nFloors: every floor a stair reaches is in the grid, and bots walk them');
{
  const quiet = { send() {}, broadcast() {} }, was = process.exitCode;
  // the raised floors of the levels there are: [name, height in m, the fewest cells it must have]
  const RAISED = { drydock: [['the catwalk', 2.67, 10]], breakers: [['the gallery in the hold', 2.8, 50]], crosswind: [['the gallery in the hangar', 3.2, 200], ['the roof of the operations block', 4.3, 500]], ropewalk: [['the net loft', 2.8, 40]] };
  for (const level of Object.values(LEVELS)) {
    const a = mk({ level: level.id, mode: 'dm', fill: 0 }).nav, b = mk({ level: level.id, mode: 'dm', fill: 0 }).nav;
    const same = a.n === b.n && a.ok.every((v, k) => v === b.ok[k]) && a.ey.every((v, k) => v === b.ey[k]) && a.wayTo.every((v, k) => v === b.wayTo[k]);
    if (!same) fail(level.name + ': the grid built twice is not the same grid');
    const start = level.spawns.dm[0], said = [];
    for (const [name, height, least] of RAISED[level.id] || []) {
      const cells = []; for (let e = 0; e < a.ey.length; e++) if (Math.abs(a.ey[e] - height) < 0.2) cells.push(a.n0 + e);
      const c = cells.length ? a.center(cells[cells.length >> 1]) : null;
      const up = c && a.path(start.x, start.z, c.x, c.z, a.groundY, c.y), down = c && a.path(c.x, c.z, start.x, start.z, c.y, a.groundY);
      const there = !!up && Math.abs(up[up.length - 1].y - c.y) < 0.1 && !!down && Math.abs(down[down.length - 1].y - a.groundY) < 0.31;
      said.push(name + ' ' + cells.length + ' cells');
      if (cells.length < least || !there) fail(level.name + ': ' + name + ' (' + height + ' m) has ' + cells.length + ' cells in the grid (' + least + ' wanted)' + (there ? '' : ', and no route leads there from the ground and back'));
    }
    console.log('  ' + level.name + ': built twice the same, ' + (a.n - a.n0) + ' cells off the ground, ' + a.wayTo.length + ' ways' + (said.length ? '; ' + said.join(', ') + ', a route there and back' : ''));
  }

  const put = (e, c) => { e.x = c.x; e.y = c.y + 0.02; e.z = c.z; e.vx = e.vy = e.vz = 0; e.grounded = true; e.alive = true; e.hp = 100; };
  const pair = (id) => {
    const s = new GameSim({ level: id, mode: 'dm', fill: 0, scoreLimit: 1e9, timeLimit: 1e9, skill: 'normal' }, quiet);
    s.addPlayer(1, 'Seen'); s.tick(TICK);
    return { s, me: s.ents.get(1), bot: s.addBot(), nav: s.nav, w: s.world };
  };
  /**
   * A bot sees a soldier on another floor, who is then gone: where does its way after him end? up: he stands on the
   * raised floor and the bot on the ground; else the other way round. Returns what happened.
   */
  const after = (id, height, up) => {
    const { s, me, bot, nav, w } = pair(id);
    let him = null, it = null;
    for (let e = 0; e < nav.ey.length && !him; e += 2) {
      if (Math.abs(nav.ey[e] - height) > 0.2) continue;
      const g = nav.center(nav.n0 + e);
      for (let k = 0; k < nav.open.length && !him; k += 5) {
        const q = nav.open[k]; if (q >= nav.n0) break;
        const c = nav.center(q), d = Math.hypot(c.x - g.x, c.z - g.z), [a, b] = up ? [c, g] : [g, c];      // a: where the bot stands, b: where the soldier does
        const sees = (h) => w.los(a.x, a.y + 0.02 + PLAYER.eye, a.z, b.x, b.y + 0.02 + h, b.z);      // as put() stands them, his chest and his head: a line that grazes an edge is no test
        if (d > 8 && d < 24 && sees(1.2) && sees(1.6) && sees(0.9)) { him = b; it = a; }
      }
    }
    if (!him) return { why: 'no place on that floor is seen from the other' };
    put(bot, it); bot.yaw = Math.atan2(-(him.x - it.x), -(him.z - it.z)); bot.ai.nextSee = 0;
    for (let k = 0; k < 40 && !bot.ai.visible; k++) { put(me, him); bot.hp = 100; s.tick(TICK); }
    if (!bot.ai.visible) return { why: 'the bot did not see him' };
    const away = { x: it.x + 500, y: 0, z: it.z }; let secs = 0, under = 0, nearest = 1e9;
    while (secs < 20) {
      put(me, away); bot.hp = 100; s.tick(TICK); secs += TICK;
      const plan = Math.hypot(bot.x - him.x, bot.z - him.z), dy = Math.abs(bot.y - him.y);
      nearest = Math.min(nearest, Math.hypot(plan, dy));
      if (plan < 0.6 && dy > 1.5 && Math.hypot(bot.vx, bot.vz) < 0.3) under += TICK;      // standing on the spot under or over him
      if (plan < 1.5 && dy < 0.5) return { secs, under, on: nav.walkable(bot.x, bot.z, bot.y) };
    }
    return { why: 'after 20 s it had come no nearer than ' + nearest.toFixed(1) + ' m and stood at ' + bot.x.toFixed(1) + ', ' + bot.y.toFixed(1) + ', ' + bot.z.toFixed(1), under };
  };
  for (const [id, height] of [['drydock', 2.67], ['breakers', 2.8], ['ropewalk', 2.8]]) for (const up of [true, false]) {
    const back = seeded(20261204), r = after(id, height, up), what = LEVELS[id].name + ': a bot that saw a soldier ' + (up ? 'on the raised floor from the ground' : 'on the ground from the raised floor');
    if (r.why) fail(what + ': ' + r.why);
    else if (r.under > 0.5 || !r.on) fail(what + (r.under > 0.5 ? ' stood ' + r.under.toFixed(1) + ' s on the spot under or over him' : ' does not stand on the grid there'));
    else console.log('  ' + what + ' stands where he stood after ' + r.secs.toFixed(1) + ' s');
    back();
  }

  // pushed off an edge: down within 2 s, and within 6 s more on the grid of the floor it landed on and walking on (it may
  // come down on a crate beside the edge, which is no cell: it steps off it)
  {
    let done = false; const back = seeded(20261204);
    for (const id of Object.keys(RAISED)) {
      if (done) break;
      const { s, me, bot, nav } = pair(id);
      let from = -1, to = -1;
      for (let k = nav.n0; k < nav.n && from < 0; k++) for (let l = nav.wayAt[k]; l < nav.wayAt[k + 1]; l++) if (nav.yOf(k) - nav.yOf(nav.wayTo[l]) > 2) { from = k; to = nav.wayTo[l]; break; }
      if (from < 0) continue;
      done = true;
      const low = nav.center(to), away = { x: low.x + 500, y: 0, z: low.z };
      put(bot, { x: low.x, y: nav.yOf(from), z: low.z }); bot.grounded = false;      // in the air beside the edge
      for (let k = 0; k < 40; k++) { put(me, away); bot.hp = 100; s.tick(TICK); }
      const high = nav.yOf(from), landed = bot.grounded && bot.y < high - 1.5, at = [bot.x, bot.z];
      let moved = 0, on = false, secs = 0;
      for (let k = 0; k < 20 * 6 && !(on && moved >= 2); k++) { put(me, away); bot.hp = 100; s.tick(TICK); secs += TICK; moved = Math.hypot(bot.x - at[0], bot.z - at[1]); on = bot.y < high - 1.5 && nav.walkable(bot.x, bot.z, bot.y); }
      const where = ' (' + bot.x.toFixed(1) + ', ' + bot.y.toFixed(1) + ', ' + bot.z.toFixed(1) + ')';
      if (!landed || !on || moved < 2) fail(LEVELS[id].name + ': a bot pushed off an edge ' + (high - low.y).toFixed(1) + ' m up ' + (!landed ? 'is not down 2 s later' : !on ? 'is not on the grid of the floor below 6 s after it landed' : 'stays where it landed') + where);
      else console.log('  ' + LEVELS[id].name + ': a bot pushed off an edge ' + (high - low.y).toFixed(1) + ' m up is down within 2 s, and ' + secs.toFixed(1) + ' s later on the grid below and walking on');
    }
    back();
    if (!done) fail('no level has an edge that leads down: nothing to push a bot off');
  }

  // the largest level's grid, built once more now that the code is warm: a match starts with it
  { const s0 = mk({ level: 'crosswind', mode: 'dm', fill: 0 }), t0 = performance.now(); new NavGrid(s0.world, LEVELS.crosswind.bounds, LEVELS.crosswind.navCell); const ms = performance.now() - t0;
    console.log('  Crosswind: the grid is built in ' + ms.toFixed(0) + ' ms'); if (ms >= 500) fail('the grid of Crosswind takes ' + ms.toFixed(0) + ' ms to build: 500 ms is the most'); }

  // ---- placing, flags, sides that swap and the fall, on Drydock with a base on its catwalk (2.67 m up)
  {
    const UP = 2.67, at = (x, z, y = 0, yaw = 0) => ({ x, y, z, yaw }), D = LEVELS.drydock;
    const high = [at(25.5, -18.75, UP), at(27, -18.75, UP), at(28.5, -18.75, UP)];
    LEVELS.__floors = { ...D, id: '__floors', name: 'Drydock with a base upstairs', swapSides: true, killY: -6,
      spawns: { dm: high, team1: high, team2: D.spawns.team2 }, flags: { 1: [27, -18.75, UP], 2: D.flags[2] } };
    const back = seeded(20261205), said = [];
    try {
      // placing: three soldiers on three points of the catwalk stand on it, on the grid, apart. (It is 1.7 m wide with a rail:
      // a fourth finds no free spot beside them and stands in one of them, as on a ground base that is packed.)
      const dm = new GameSim({ level: '__floors', mode: 'dm', fill: 3, scoreLimit: 1e9, timeLimit: 1e9 }, quiet); dm.addPlayer(1, 'T');
      const es = [...dm.ents.values()];
      if (es.length !== 3) fail('three soldiers were asked for on the catwalk, ' + es.length + ' are in the match');
      let low = 0, off = 0, close = 1e9;
      for (const a of es) { if (a.y < UP - 0.3) low++; if (!dm.nav.walkable(a.x, a.z, a.y) || dm.world.blocked(a.x, a.y, a.z, 1.8)) off++; for (const b of es) if (a.id < b.id) close = Math.min(close, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)); }
      if (low || off || close < 0.6) fail('soldiers who start on the catwalk: ' + low + ' of ' + es.length + ' stand below it, ' + off + ' off the grid or in a solid, the closest pair ' + close.toFixed(2) + ' m apart');
      else said.push(es.length + ' soldiers start on the catwalk, none below it, the closest pair ' + close.toFixed(2) + ' m apart');

      // flags: a stand with a height is on that floor; a flag falls on the floor its carrier stood on; in the air, where they last stood
      const s = new GameSim({ level: '__floors', mode: 'ctf', fill: 0, scoreLimit: 1e9, timeLimit: 1e9 }, quiet);
      s.addPlayer(1, 'Blue'); s.addPlayer(2, 'Red'); s.tick(TICK);
      const red = [...s.ents.values()].find((e) => e.team === 2), mate = [...s.ents.values()].find((e) => e.team === 1), F = s.ctf.list, stand = F[1].home;
      const hold = (e, x, y, z) => { e.x = x; e.y = y; e.z = z; e.alive = true; e.hp = 100; mate.x = -60; mate.z = -60; };      // BLUE's own soldier is kept far off: near the flag they would carry it home
      if (Math.abs(stand.y - UP) > 0.01 || Math.abs(F[2].home.y) > 0.01) fail('a stand given a height is not on that floor: BLUE\'s at ' + stand.y + ' m, RED\'s at ' + F[2].home.y + ' m');
      hold(red, stand.x, 0.02, stand.z); s.tick(TICK);
      if (F[1].at !== HOME) fail('a soldier on the ground under the catwalk took the flag that stands on it');
      hold(red, stand.x, UP + 0.02, stand.z); s.tick(TICK);
      if (F[1].at !== HELD) fail('a soldier at the stand on the catwalk did not take the flag');
      hold(red, 29, UP + 0.02, -18.75); s.tick(TICK); s.kill(red, null, 'test', false); s.tick(TICK);
      const lies = { ...F[1] };
      if (F[1].at !== DOWN || Math.abs(lies.y - UP) > 0.05 || Math.hypot(lies.x - 29, lies.z + 18.75) > 0.1) fail('a flag dropped on the catwalk lies at ' + lies.x.toFixed(1) + ', ' + lies.y.toFixed(2) + ', ' + lies.z.toFixed(1) + ', not where its carrier stood');
      s.ctf.home(F[1]); hold(red, stand.x, UP + 0.02, stand.z); s.tick(TICK);            // again: taken, carried along the catwalk, then out over its edge
      hold(red, 25, UP + 0.02, -18.75); s.tick(TICK);
      hold(red, 25, UP - 1.2, -16.5); s.tick(TICK); s.kill(red, null, 'test', false); s.tick(TICK);
      if (F[1].at !== DOWN || Math.abs(F[1].y - UP) > 0.05 || Math.hypot(F[1].x - 25, F[1].z + 18.75) > 0.1) fail('a flag dropped in the air lies at ' + F[1].x.toFixed(1) + ', ' + F[1].y.toFixed(2) + ', ' + F[1].z.toFixed(1) + ', not where its carrier last stood (25, 2.67, -18.75)');
      else said.push('a flag stands on the catwalk, is not taken from under it, and falls where its carrier stood or last stood');

      // sides that swap: after a match each side starts at the other's base and its flag stands there; after the next they are back
      const blue = [...s.ents.values()].find((e) => e.team === 1), up = (e) => e.y > UP - 0.3;
      const where = () => (up(blue) ? 'BLUE up' : 'BLUE down') + ', its stand at ' + s.ctf.list[1].home.y.toFixed(2) + ' m';
      s.restart(); const w0 = where(); s.restart(); const w1 = where(); s.restart(); const w2 = where();
      if (!(w0 !== w1 && w0 === w2 && s.ctf.state()[0].length === 8)) fail('sides that swap: after three new matches ' + [w0, w1, w2].join(' | '));
      else said.push('the sides swap bases with every new match (' + w0 + ', then ' + w1 + ')');
      const plain = new GameSim({ level: 'drydock', mode: 'ctf', fill: 0 }, quiet), h0 = plain.ctf.list[1].home.x; plain.restart();
      if (plain.ctf.list[1].home.x !== h0 || plain.swapped) fail('a level that does not say so swapped its sides');

      // the fall: the level's own height
      const me = s.ents.get(1); hold(me, 0, -3, 0); s.tick(TICK); const lives = me.alive; hold(me, 0, -7, 0); s.tick(TICK); const dead = !me.alive;
      const d = new GameSim({ level: 'drydock', mode: 'dm', fill: 0 }, quiet); d.addPlayer(1, 'T'); d.tick(TICK); const dm1 = d.ents.get(1); hold(dm1, 0, -3, 0); d.tick(TICK);
      if (!lives || !dead || dm1.alive) fail('the fall: on a level that kills below -6 m a soldier at -3 m ' + (lives ? 'lives' : 'dies') + ' and one at -7 m ' + (dead ? 'dies' : 'lives') + '; on Drydock one at -3 m ' + (dm1.alive ? 'lives' : 'dies'));
      else said.push('a level\'s own height decides which fall kills');
    } finally { back(); delete LEVELS.__floors; }
    for (const line of said) console.log('  ' + line);
  }

  // above or below on the screen: an arrow from more than APART m, none on the same floor
  { const got = [3, 2.01, 2, 0, -2, -2.01, -8].map((dy) => '10 m' + arrow(upDown(dy))).join('|');
    if (APART !== 2 || got !== '10 m ▲|10 m ▲|10 m|10 m|10 m|10 m ▼|10 m ▼') fail('the arrows for something 3, 2.01, 2, 0, -2, -2.01 and -8 m above: ' + got);
    else console.log('  a marker for something more than ' + APART + ' m above or below shows ▲ or ▼ beside its distance'); }

  // the perch list: printed for every level, and the same on a second run (node scripts/perch.mjs lists each one)
  { const said = [];
    for (const level of Object.values(LEVELS)) {
      const a = perches(level), b = perches(level);
      if (JSON.stringify(a) !== JSON.stringify(b)) fail(level.name + ': the perch list differs on a second run');
      said.push(level.name + ' ' + a.length + ' (' + a.reduce((n, p) => n + p.area, 0).toFixed(0) + ' m2)');
    }
    console.log('  perches, the same on a second run: ' + said.join(', ')); }

  // The old numbers. One seeded match swings by a sixth either way, so it is the mean of five that is held against the
  // mean the same five gave on the grid as it was, before floors (commit e1bf263).
  const BEFORE = { drydock: 189.0, breakers: 189.8, crosswind: 299.2, ropewalk: 112.4, range: 32.4 }, lines = [];
  for (const level of Object.values(LEVELS)) {
    const rec = recommendedPlayers(level); let sum = 0, ms = 0;
    for (let i = 0; i < 5; i++) {
      const back = seeded(20261202 + i * 7919), m = mk({ level: level.id, mode: 'dm', fill: rec.max, skill: 'normal', scoreLimit: 1e9 }); m.addPlayer(1, 'T');
      ms = Math.max(ms, run(m, 180).ms); back();
      sum += [...m.ents.values()].reduce((n, e) => n + e.kills, 0);
    }
    const mean = sum / 5, was5 = BEFORE[level.id];
    lines.push(level.name + ' ' + mean.toFixed(0) + ' (' + was5.toFixed(0) + ')');
    if (was5 && Math.abs(mean - was5) > was5 * 0.1) fail(level.name + ': ' + mean.toFixed(1) + ' kills a match on average, ' + was5 + ' before floors: more than a tenth apart');
    if (level.id === 'crosswind' && ms >= 1) fail('a tick with 64 bots on Crosswind takes ' + ms.toFixed(2) + ' ms: 1 ms is the most');
  }
  console.log('  kills a match, the mean of five seeds, and before floors in brackets: ' + lines.join(', '), process.exitCode && !was ? '' : 'OK');
}
console.log(process.exitCode ? '\nFAILED' : '\nall checks passed');
