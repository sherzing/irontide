// Headless smoke test, no browser: every level is checked for open spawn points, clean placement of a full match
// and a bot match at the size it suits; then a full deathmatch, a team match and the campaign are played out.
// Exit code 1 if a check fails.  MAP=1 also prints each level's walkable floor as text.
import { GameSim, TICK, MAX_PLAYERS } from '../shared/sim.js';
import { LEVELS, DEFAULT_LEVEL, recommendedPlayers } from '../shared/levels/index.js';
import { PLAYER, LEAN, leanBits, leanShift } from '../shared/collision.js';
import { WEAPONS, WEAPON_ORDER, HEARD, CARRY, heard, carries, REST, restAhead, restEye, restLean, weaponsOf, damageAt } from '../shared/weapons.js';
import { GAIT, SKILLS, skillAt, botHold, BOT_BEST } from '../shared/bots.js';
import { CTF, HOME, HELD, DOWN } from '../shared/ctf.js';
import { seeded, watchFloor } from './floor.mjs';
import { NavGrid } from '../shared/nav.js';
import { perches } from './perch.mjs';
import { upDown, arrow, APART } from '../client/src/updown.js';
import { SAB, HELD as C_HELD, DOWN as C_DOWN, SET as C_SET, GONE as C_GONE, FREEZE, LIVE, OVER, roundTime } from '../shared/sabotage.js';
import { blast } from '../shared/blast.js';
import { World } from '../shared/collision.js';
import { siteFacts, siteFaults, siteShort } from './sites.mjs';
import { storeyFacts, storeyLines } from './storeys.mjs';
import { createKit } from '../shared/levels/kit.js';
import { levelColliders, levelHazards, PROP_DEFS } from '../shared/props.js';
import { GOODS, KINDS, THERE, HISS, GONE } from '../shared/goods.js';
import { blastAt } from '../shared/blast.js';
import { hazardFacts, hazardShort, RULES as GOODS_RULES, LATER as GOODS_LATER } from './hazards.mjs';
import { ONE, oneLifeTime } from '../shared/onelife.js';
import { friendlyChecks } from './friendly.mjs';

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
  const S = level.spawns, C = level.campaign, pts = ['dm', 'team1', 'team2', 'base1', 'base2'].flatMap((k) => (S[k] || []).map((p) => [k, p]));      // base1, base2: a level may start a mode with bases elsewhere
  if (C) { pts.push(['campaign start', C.start]); JSON.stringify(C, (k, v) => { if (k === 'enemies' && Array.isArray(v)) for (const en of v) if (en.at) pts.push(['campaign enemy', { x: en.at[0], z: en.at[1], y: en.at[2] || 0 }]); return v; }); }
  const onFloor = ([k, p]) => (k === 'campaign enemy' && p.y ? true : sim.nav.walkable(p.x, p.z, p.y)) && !sim.world.blocked(p.x, (p.y || 0) + 0.02, p.z, 1.8);
  const bad = pts.filter((q) => !onFloor(q)).map(([k, p]) => `${k} (${p.x}, ${p.z})`);
  const badPick = level.pickups.filter((p) => sim.world.blocked(p.x, p.y + 0.35, p.z, 0.3, 0.05)).map((p) => `pickup (${p.x}, ${p.z})`);      // where the box floats; it may sit on a crate
  console.log(`  spawn points ${pts.length}, pickups ${level.pickups.length}: blocked ${bad.length + badPick.length}`, bad.length + badPick.length ? '' : 'OK');
  if (bad.length + badPick.length) fail([...bad, ...badPick].join(', '));
  // dangerous goods: what goes off here in a match opened with the option. Without it the colliders are what they were.
  // A match level has ten hazards or more in four places or more, none within 6 m of a spawn point or a flag stand
  // (scripts/hazards.mjs; node scripts/hazards.mjs <level> lists them). The tower is left out until it has its looks.
  { const hz = levelHazards(level), facts = hazardFacts(level), held = !level.training && !GOODS_LATER.includes(level.id);
    const plain = levelColliders(level), on = levelColliders(level, true), soft = on.filter((b) => b.hazard >= 0 && b.solid === false).length;
    console.log('  ' + hazardShort(facts) + (level.training ? '' : held ? (facts.faults.length ? '' : ' OK') : ' (its hazards come with its looks: not held to ' + GOODS_RULES.least + ' yet)'));
    if (held) for (const m of facts.faults) fail(level.name + ': ' + m);
    // the blue steel barrel collides as the red one, the fuel drum, does: making one of the other moves nothing for a match without the option
    if (JSON.stringify(plain) !== JSON.stringify(levelColliders({ ...level, props: level.props.map((p) => (p.model === 'barrel_03' ? { ...p, model: 'Barrel_01' } : p)) }))) fail(level.name + ': the blue barrel does not collide as the red one, the fuel drum, does');
    if (plain.some((b) => 'hazard' in b) || on.length !== plain.length + soft || on.filter((b) => b.hazard >= 0).length !== hz.length) fail('the colliders with and without dangerous goods: ' + plain.length + ' and ' + on.length + ', ' + hz.length + ' hazards, ' + soft + ' of them no solid'); }
  // capture the flag: each stand on open floor with room round it, clear of the spawn points, and out of the other stand's sight
  if (level.flags) {
    const G = level.bounds.groundY || 0, F = [1, 2].map((t) => ({ x: level.flags[t][0], z: level.flags[t][1], y: level.flags[t][2] ?? G })), all = pts.filter(([k]) => S[k]).map(([, p]) => p);
    const room = (p) => { for (let r = 0.5; r <= 2; r += 0.5) for (let k = 0; k < 16; k++) if (!sim.nav.walkable(p.x + Math.sin(k / 16 * 6.2832) * r, p.z + Math.cos(k / 16 * 6.2832) * r, p.y)) return r - 0.5; return 2; };
    const wrong = F.filter((p) => !sim.nav.walkable(p.x, p.z, p.y) || room(p) < 1.5 || all.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 4 && Math.abs((q.y || 0) - p.y) < 2)).map((p) => `flag stand (${p.x}, ${p.z})`);
    const way = sim.nav.path(F[0].x, F[0].z, F[1].x, F[1].z, F[0].y, F[1].y), sees = sim.world.los(F[0].x, F[0].y + 1.6, F[0].z, F[1].x, F[1].y + 1.6, F[1].z);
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
      for (const a of es) { if (!full.nav.walkable(a.x, a.z, a.y) || full.world.blocked(a.x, a.y, a.z, 1.8)) misplaced++; for (const b of es) if (a.id < b.id && Math.abs(a.y - b.y) < 1.5) worst = Math.min(worst, Math.hypot(a.x - b.x, a.z - b.z)); }      // on one floor: whoever stands a storey above is not close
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
        if (f.at === DOWN && (!m.nav.walkable(f.x, f.z, f.y) || f.until - m.time > CTF.back + 0.01)) odd.push(`flag ${t} lies where no bot can go`);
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
  if (WEAPON_ORDER[1] !== 'lmg' || WEAPON_ORDER[4] !== 'smg' || WEAPON_ORDER.length !== 6) fail('the machine gun must stand second and the submachine gun, back as the sixth weapon (D-198), fifth of six');
  const crowd = new GameSim({ level: 'ropewalk', mode: 'dm', fill: 40, scoreLimit: 1e9, timeLimit: 1e9 }, { send() {}, broadcast() {} });
  crowd.addPlayer(1, 'T'); crowd.tick(TICK);                  // bots come with the first player
  const carried = {}; for (const e of crowd.ents.values()) if (e.bot) carried[e.weapon] = (carried[e.weapon] || 0) + 1;
  if (!carried.lmg || !carried.smg) fail(`of 39 bots ${carried.lmg || 0} carry the machine gun and ${carried.smg || 0} the submachine gun: some must carry each`);
  const course = JSON.stringify(LEVELS.range.campaign);
  if (!course.includes('{lmg} selects the machine gun') || !course.includes('{smg} the submachine gun') || !course.includes('{mode}')) fail('the training course must name the machine gun and the submachine gun for their keys, and the key that changes what a pull fires');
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
    bot.yaw = Math.atan2(-(me.x - bot.x), -(me.z - bot.z)); bot.ai.alertUntil = 1e9;      // it is put down facing the player and stays alert: a bot that came in looking the other way would walk off on its round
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

// ---- the weapons model: a bot's aim goes by its weapon and by how it holds it (docs/sdlc/weapons-model/spec.md, Acceptance 6)
console.log('\nWeapons model: a bot\'s aim by weapon and position');
{
  // A duel at 30 m on Breakers' open ground: one bot that holds its place fires for two minutes at a player who stands
  // and never falls. `top`: a wall 0.9 m high stands half a metre before the bot, so its weapon rests on it.
  const duel = (weapon, top) => {
    const back = seeded(20261214); let fired = 0, landed = 0;
    const s = new GameSim({ level: 'breakers', mode: 'dm', fill: 0, scoreLimit: 1e9, timeLimit: 1e9, skill: 'normal' }, { send() {}, broadcast: (m) => { if (m.t === 'fire' && m.id !== 1) fired++; } });
    s.addPlayer(1, 'Target'); s.tick(TICK);
    const me = s.ents.get(1), place = [me.x, me.y, me.z]; let at = null;
    for (let k = 0; k < 64 && !at; k++) { const x = me.x + Math.sin(k * Math.PI / 32) * 30, z = me.z + Math.cos(k * Math.PI / 32) * 30; if (s.nav.walkable(x, z) && s.world.los(x, PLAYER.eye, z, me.x, 1.2, me.z) && Math.abs((s.world.floorAt(x, 1, z, 2) ?? 9) - me.y) < 0.05) at = [x, z]; }
    if (!at) { back(); return null; }
    const bot = s.addBot({ weapon, mode: 'hold' }), yaw = Math.atan2(-(me.x - at[0]), -(me.z - at[1]));
    if (top) s.world = new World([...levelColliders(LEVELS.breakers, false), { c: [at[0] - Math.sin(yaw) * 0.55, me.y + 0.45, at[1] - Math.cos(yaw) * 0.55], h: [0.6, 0.45, 0.08], yaw }], LEVELS.breakers.killY);
    const damage = s.damage.bind(s); s.damage = (t, by, ...rest) => { if (t === me && by === bot) landed++; else damage(t, by, ...rest); };
    for (let k = 0; k < 20 * 120; k++) { me.x = place[0]; me.y = place[1]; me.z = place[2]; bot.x = at[0]; bot.z = at[1]; bot.hp = 100; bot.ai.alertUntil = 1e9; if (k === 0) bot.yaw = yaw; s.tick(TICK); }
    const rested = restAhead(s.world, bot.x, bot.y, bot.z, bot.yaw, PLAYER.radius) > 0; back();
    return { fired, landed, share: landed / Math.max(1, fired), rested };
  };
  const c = duel('carbine'), l = duel('lmg'), lr = duel('lmg', true), mr = duel('marksman', true), m = duel('marksman'), pc = (d) => `${d.landed} of ${d.fired} (${Math.round(d.share * 100)} %)`;
  if (!c || !l || !lr || !m || !mr) fail('no open ground 30 m from the first spawn point of Breakers to stand a bot on');
  else {
    if (Math.min(c.fired, l.fired, lr.fired) < 60) fail(`too few rounds to judge: the carbine ${c.fired}, the machine gun ${l.fired} standing and ${lr.fired} rested`);
    if (c.rested || l.rested || !lr.rested || !mr.rested) fail('the duel is set up wrong: a bot rests only where a top was put before it');
    if (!(l.share < c.share)) fail(`standing at 30 m a bot must land fewer rounds with the machine gun than with the carbine: ${pc(l)} against ${pc(c)}`);
    if (!(lr.share > l.share && mr.share > m.share)) fail(`rested, a bot must land more than standing: the machine gun ${pc(lr)} against ${pc(l)}, the bolt rifle ${pc(mr)} against ${pc(m)}`);
    console.log(`  a bot at 30 m, rounds landed: carbine standing ${pc(c)}; machine gun standing ${pc(l)}, rested on a top ${pc(lr)}; bolt rifle standing ${pc(m)}, rested ${pc(mr)}`, process.exitCode ? '' : 'OK');
  }
}

// ---- easy and real shooting: one way a match, and the bots follow it (docs/sdlc/shooting-choice/spec.md, Acceptance 3 and 4)
console.log('\nEasy and real shooting');
{
  const q = { send() {}, broadcast() {} }, at = (o) => new GameSim({ level: 'drydock', mode: 'dm', fill: 4, ...o }, q), E = weaponsOf('easy');
  const plain = at({}), easy = at({ aim: 'easy' }), odd = at({ aim: 'EASY' }), camp = at({ aim: 'easy', mode: 'campaign' }), range = at({ aim: 'easy', mode: 'campaign', level: 'range' });
  if (plain.opts.aim !== 'real' || plain.status().aim !== 'real' || plain.W !== WEAPONS || odd.opts.aim !== 'real' || odd.W !== WEAPONS) fail('a match that says nothing of the way of shooting, or nonsense, is not played the real way');
  if (easy.opts.aim !== 'easy' || easy.status().aim !== 'easy' || easy.W !== E || camp.opts.aim !== 'easy') fail('a match opened easy, a deathmatch or the campaign, is not played the easy way');
  if (range.opts.aim !== 'real' || range.W !== WEAPONS) fail('the training range was opened easy: it has the real way only');
  // the greeting says it to everyone who comes in, and nobody who comes in can say otherwise: addPlayer takes no way
  const his = [], room = new GameSim({ level: 'drydock', mode: 'tdm', fill: 4, aim: 'easy' }, { send: (id, m) => { if (m.t === 'hi') his.push(m.opts?.aim); }, broadcast() {} });
  room.addPlayer(1, 'A'); room.addPlayer(2, 'B');
  if (his.join() !== 'easy,easy' || room.status().aim !== 'easy') fail('the greeting of an easy match told its players ' + his.join() + ', and its status says ' + room.status().aim);
  // a bot's error: in an easy match one for every weapon but the bolt rifle, as in the live game; in a real one by the weapon's drift
  const bot = [...room.ents.values()].find((e) => e.bot), real = new GameSim({ level: 'drydock', mode: 'tdm', fill: 4 }, q); real.addPlayer(1, 'A');
  const holds = (sim) => Object.fromEntries(WEAPON_ORDER.map((k) => [k, botHold(sim.world, bot, sim.W[k], 4)]));      // at a walk: nothing rests
  const he = holds(room), hr = holds(real);
  if (WEAPON_ORDER.some((k) => he[k] !== (k === 'marksman' ? 0.45 : 1))) fail('a bot of an easy match: its error is multiplied by ' + JSON.stringify(he) + ', not by 1 and 0.45 for the bolt rifle');
  if (!(hr.lmg > hr.carbine && hr.carbine > hr.smg && WEAPON_ORDER.every((k) => hr[k] >= BOT_BEST && hr[k] !== 1))) fail('a bot of a real match no longer goes by its weapon\'s drift: ' + JSON.stringify(hr));
  // Reach (the owner, D-236): a rifle's round goes as far as the real one's in a real match, and as far as the live game's
  // in an easy one. The rules take it from the match's own table, for a player's shot and for a bot's. The two stand
  // 300 m apart in the open air above the level, where nothing is in the line.
  const reach = (sim) => {
    sim.addPlayer(1, 'A'); const a = sim.ents.get(1), t = [...sim.ents.values()].find((e) => e.bot && sim.hostile(a, e)), ray = sim.world.raycast.bind(sim.world), why = sim.odd.bind(sim), refused = []; let judged = null, far = 0;
    sim.phase = 'play'; a.alive = t.alive = true; a.flags = t.flags = 0; a.credit = 5; a.creditAt = sim.time; a.fireQ = [];
    Object.assign(a, { x: -150, y: 80, z: 0 }); Object.assign(t, { x: 150, y: 80, z: 0 });
    const m = { t: 'fire', w: 'carbine', o: [a.x, a.y + PLAYER.eye, a.z], e: [[t.x, t.y + 1.2, t.z]], hits: [[t.id, 'body', 0]] }, judge = sim.judge.bind(sim);
    sim.odd = (e, what, ...rest) => { refused.push(what); return why(e, what, ...rest); };
    sim.judge = (e, msg, w, rate) => { judged = w; const shot = judge(e, msg, w, rate); shot.msg = null; return shot; };
    const life = t.hp; sim.humanFire(a, m);
    sim.world.raycast = (...args) => { far = Math.max(far, args[6]); return ray(...args); };
    t.weapon = 'carbine'; sim.botFire(t, [t.x, t.y + PLAYER.eye, t.z], [0, 1, 0], 1);      // straight up: at nobody
    return { judged, far, took: life - t.hp, refused: refused.join() };
  };
  const rr = reach(at({ mode: 'tdm' })), re = reach(at({ mode: 'tdm', aim: 'easy' })), want = damageAt(WEAPONS.carbine, 300, 'body');
  if (rr.judged !== WEAPONS.carbine || rr.far !== 500 || rr.took !== want || want !== 17 || rr.refused) fail('reach, a real match: a carbine\'s hit on the body at 300 m took ' + rr.took + ' (refused: ' + (rr.refused || 'nothing') + '), judged by ' + (rr.judged === WEAPONS.carbine ? 'the real table' : 'another table') + ', and a bot\'s round goes ' + rr.far + ' m: not 17 and 500 m');
  if (re.judged !== E.carbine || re.far !== 120 || re.took !== 0 || re.refused !== 'range') fail('reach, an easy match: a carbine\'s hit on the body at 300 m took ' + re.took + ' (refused: ' + (re.refused || 'nothing') + '), judged by ' + (re.judged === E.carbine ? 'the easy table' : 'another table') + ', and a bot\'s round goes ' + re.far + ' m: not nothing, refused for its range, and 120 m');
  console.log('  reach: a player\'s carbine hit at 300 m takes ' + rr.took + ' in a real match and is refused in an easy one (' + re.refused + '); a bot\'s round ends at ' + rr.far + ' m and at ' + re.far + ' m');
  // Bots shoot as in the live game. LIVE: the kills a match that release 0.1.0 gives for the five seeded matches of "the
  // numbers held" (node scripts/bot-kills.mjs <a folder with that release's shared/>). An easy match is held within a
  // fifth of it; a real one is held by "the numbers held" below, to a tenth of what the weapons model gave.
  const LIVE = { drydock: 183.6, breakers: 183.4, crosswind: 305.2, ropewalk: 126.6, highrise: 140.4, topside: 75.4 }, lines = [];
  for (const [id, live] of Object.entries(LIVE)) {
    const rec = recommendedPlayers(LEVELS[id]); let sum = 0;
    for (let i = 0; i < 5; i++) {
      const back = seeded(20261202 + i * 7919), m = mk({ level: id, mode: 'dm', fill: rec.max, skill: 'normal', scoreLimit: 1e9, aim: 'easy' }); m.addPlayer(1, 'T');
      run(m, 180); back(); sum += [...m.ents.values()].reduce((n, e) => n + e.kills, 0);
    }
    const mean = sum / 5; lines.push(LEVELS[id].name + ' ' + mean.toFixed(0) + ' (' + live.toFixed(0) + ')');
    if (Math.abs(mean - live) > live * 0.2) fail(LEVELS[id].name + ', easy: ' + mean.toFixed(1) + ' kills a match on average, the live game ' + live + ': more than a fifth apart');
  }
  console.log('  one way a match: real unless opened easy, the training range real always, every player told by the greeting');
  console.log('  a bot\'s error by weapon, easy: ' + WEAPON_ORDER.map((k) => k + ' ' + he[k]).join(', ') + '; real: ' + WEAPON_ORDER.map((k) => k + ' ' + hr[k].toFixed(2)).join(', '));
  console.log('  easy, kills a match, the mean of five seeds, and the live game\'s in brackets: ' + lines.join(', '), process.exitCode ? '' : 'OK');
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

  // The numbers held. One seeded match swings by a sixth either way, so it is the mean of five that is held against the
  // mean the same five gave when the bots were last changed on purpose. That was 2026-12-14, with the weapons model
  // (D-198): a bot's error goes by its weapon and by whether the weapon is rested, and bots carry the submachine gun.
  // Carbine, submachine gun and shotgun kill more than before, machine gun, bolt rifle and pistol less; a match as a
  // whole stays within a fifth. Before that, since 2026-12-05 and the first level of several floors, the five gave
  // Drydock 188, Breakers 185, Crosswind 305, Ropewalk 127, Highrise 128, Topside 75, Firing Line 34.
  // A change that is meant to move these numbers writes the new ones here and says so; any other must leave them.
  const BEFORE = { drydock: 172.6, breakers: 193.2, crosswind: 357.8, ropewalk: 137.0, highrise: 133.2, topside: 72.6, range: 38.0 }, lines = [];
  for (const level of Object.values(LEVELS)) {
    const rec = recommendedPlayers(level); let sum = 0, ms = 0;
    for (let i = 0; i < 5; i++) {
      const back = seeded(20261202 + i * 7919), m = mk({ level: level.id, mode: 'dm', fill: rec.max, skill: 'normal', scoreLimit: 1e9 }); m.addPlayer(1, 'T');
      ms = Math.max(ms, run(m, 180).ms); back();
      sum += [...m.ents.values()].reduce((n, e) => n + e.kills, 0);
    }
    const mean = sum / 5, was5 = BEFORE[level.id];
    lines.push(level.name + ' ' + mean.toFixed(0) + (was5 ? ' (' + was5.toFixed(0) + ')' : ' (new)'));
    if (was5 && Math.abs(mean - was5) > was5 * 0.1) fail(level.name + ': ' + mean.toFixed(1) + ' kills a match on average, ' + was5 + ' when the bots were last changed on purpose: more than a tenth apart');
    if (level.id === 'crosswind' && ms >= 1) fail('a tick with 64 bots on Crosswind takes ' + ms.toFixed(2) + ' ms: 1 ms is the most');
  }
  console.log('  kills a match, the mean of five seeds, and the number held in brackets: ' + lines.join(', '), process.exitCode && !was ? '' : 'OK');
}
// ---- Sabotage: rounds, the charge, set and disarm, how a round ends (docs/sdlc/plant-and-defuse/spec.md)
console.log('\nSabotage: rounds, the charge and the two sites');
{
  const quiet = { send() {}, broadcast() {} }, D = LEVELS.drydock, probe = mk({ level: 'drydock', mode: 'dm', fill: 0 }).nav, said = [], bad = (m) => fail('Sabotage: ' + m);
  // two sites on open ground of Drydock, 25 m apart or more: every cell within 3.5 m of the spot is ground
  const open = (x, z) => { for (let dx = -3.5; dx <= 3.5; dx += 0.5) for (let dz = -3.5; dz <= 3.5; dz += 0.5) if (dx * dx + dz * dz <= 12.25 && !probe.walkable(x + dx, z + dz)) return false; return true; };
  const spots = [];
  for (let x = D.bounds.minX + 5; x < D.bounds.maxX - 5 && spots.length < 2; x += 1) for (let z = D.bounds.minZ + 5; z < D.bounds.maxZ - 5; z += 1) if (open(x, z) && spots.every((s) => Math.hypot(s.x - x, s.z - z) >= 25)) { spots.push({ x, z }); break; }
  if (spots.length < 2) bad('no two open spots on Drydock to try the mode on');
  else {
    LEVELS.__sab = { ...D, id: '__sab', name: 'Drydock with two sites', sites: [{ id: 'A', ...spots[0] }, { id: 'B', ...spots[1] }] };
    const back = seeded(20261206);
    try {
      const [A, B] = spots, far = { x: A.x + 12, z: A.z };      // far: off both sites
      /** A match with players 1, 3, ... on BLUE (the attackers of rounds 1 to 5) and 2, 4, ... on RED. */
      const game = (n = 2, opts = {}) => { const s = new GameSim({ level: '__sab', mode: 'sab', fill: 0, ...opts }, quiet); for (let i = 1; i <= n; i++) s.addPlayer(i, 'P' + i); return s; };
      const P = (s, id) => s.ents.get(id), put = (s, id, x, z, y = 0) => { const e = P(s, id); e.x = x; e.y = y; e.z = z; }, use = (s, id, on) => s.handle(id, { t: 'use', on });
      const go = (s, secs) => { for (let k = 0; k < Math.round(secs / TICK); k++) s.tick(TICK); };
      const live = (s) => { let n = 0; while (s.sab.stage !== LIVE && n++ < 400) s.tick(TICK); return s.sab.stage === LIVE; };      // through what is left of a round's end and the next round's start
      const down = (s, ...ids) => { for (const id of ids) s.kill(P(s, id), null, 'test', false); };
      const won = (s) => s.sab.won.slice(1).join(':');

      // the start: three seconds in which nobody moves, fires or sets; a player carries before a bot
      { const s = new GameSim({ level: '__sab', mode: 'sab', fill: 6 }, quiet); s.addPlayer(1, 'P1');
        const c = s.sab.charge, me = P(s, 1), x0 = me.x;
        if (s.sab.stage !== FREEZE || s.sab.round !== 1 || s.sab.attack !== 1) bad('a match does not begin with round 1 at its start and BLUE attacking');
        if (me.team !== 1) { const b = [...s.ents.values()].find((e) => e.bot && e.team === 1); b.team = 2; me.team = 1; }      // the player among the attackers
        s.tick(TICK);
        if (c.at !== C_HELD || c.by !== 1) bad('with a player among the attackers a bot has the charge');
        s.handle(1, { t: 'st', p: [x0 + 2, me.y, me.z], yw: 1, pt: 0, f: 0, w: 'carbine' });
        if (me.x !== x0 || me.yaw !== 1) bad('at a round\'s start a soldier ' + (me.x !== x0 ? 'moved' : 'could not look about'));
        put(s, 1, A.x, A.z); use(s, 1, true); go(s, SAB.freeze - 0.1);
        if (s.sab.act.who || c.at !== C_HELD) bad('the charge was being set during the start');
        const teams = [1, 2].map((tm) => [...s.ents.values()].filter((e) => e.team === tm).length);
        if (Math.abs(teams[0] - teams[1]) > 1 || s.ents.size !== 6) bad('a room filled to six has ' + teams.join(' against ')); }

      // set: 3.4 s is not enough and the next try starts from nothing; 3.5 s is; not outside, not on a crate, not while firing, not by someone else
      { const s = game(3); live(s); const c = s.sab.charge;
        put(s, 1, A.x, A.z); use(s, 1, true); go(s, 3.4); use(s, 1, false); go(s, 0.1);
        if (c.at !== C_HELD) bad('3.4 s of holding set the charge');
        use(s, 1, true); go(s, 3.4);
        if (c.at !== C_HELD) bad('a second try went on from where the first was let go');
        go(s, 0.15);
        if (c.at !== C_SET || c.site !== 'A' || Math.abs(s.sab.left - SAB.fuse) > 0.2 || P(s, 1).sets !== 1) bad('3.5 s of holding inside site A: the charge is ' + (c.at === C_SET ? 'set at ' + c.site + ' with ' + s.sab.left.toFixed(1) + ' s to go' : 'not set'));
        use(s, 1, true); use(s, 3, true); go(s, 5);
        if (c.at !== C_SET || P(s, 1).sets !== 1 || P(s, 3).sets) bad('holding Interact again after the charge was set changed something');
        const tries = { 'outside the circle': (g) => put(g, 1, A.x + SAB.site + 0.2, A.z), 'standing 0.5 m up': (g) => put(g, 1, A.x, A.z, 0.5), 'someone who does not carry it': (g) => { put(g, 1, far.x, far.z); put(g, 3, A.x, A.z); use(g, 3, true); },
          'while firing': (g) => { put(g, 1, A.x, A.z); g.fireAll = true; } };
        for (const [what, arrange] of Object.entries(tries)) {
          const g = game(3); live(g); arrange(g); use(g, 1, true);
          for (let k = 0; k < 100; k++) { if (g.fireAll) P(g, 1).firedAt = g.time; g.tick(TICK); }
          if (g.sab.charge.at !== C_HELD) bad('the charge was set ' + what);
        }
        said.push('set after 3.5 s inside a site and after nothing less; not outside, not 0.5 m up, not by another, not while firing, not twice'); }

      // the fuse, the disarm, and which comes first
      { const s = game(2); live(s); put(s, 1, A.x, A.z); use(s, 1, true); go(s, 3.6); use(s, 1, false); put(s, 1, far.x + 20, far.z);
        const t0 = s.time; let n = 0; while (s.sab.stage === LIVE && n++ < 1000) s.tick(TICK);
        if (Math.abs(s.time - t0 - SAB.fuse) > 0.2 || !/went off/.test(s.sab.why) || won(s) !== '1:0') bad('the charge went off ' + (s.time - t0).toFixed(2) + ' s after it was set, the round went ' + won(s) + ' (' + s.sab.why + ')');
        const g = game(4); live(g); put(g, 1, A.x, A.z); use(g, 1, true); go(g, 3.6); use(g, 1, false); const ch = g.sab.charge;
        put(g, 2, ch.x + 1, ch.z); use(g, 2, true); go(g, 5.9); use(g, 2, false); go(g, 0.1);
        if (ch.at !== C_SET) bad('5.9 s of holding disarmed the charge');
        put(g, 4, ch.x - 1, ch.z); use(g, 2, true); use(g, 4, true); go(g, 3.2);
        if (ch.at !== C_SET) bad('two defenders disarmed the charge in half the time');
        go(g, 2.9);
        if (ch.at !== C_GONE || !/disarmed/.test(g.sab.why) || won(g) !== '0:1' || P(g, 2).disarms !== 1 || P(g, 4).disarms) bad('6 s of holding by the first of two defenders: ' + (ch.at === C_GONE ? 'the round went ' + won(g) : 'still armed'));
        const h = game(2); live(h); put(h, 1, A.x, A.z); use(h, 1, true); go(h, 3.6); use(h, 1, false); put(h, 2, h.sab.charge.x + 1, h.sab.charge.z);
        while (h.sab.left > SAB.disarm + TICK * 1.5) h.tick(TICK);                      // the disarm will end one tick before the fuse does
        use(h, 2, true); n = 0; while (h.sab.stage === LIVE && n++ < 200) h.tick(TICK);
        if (won(h) !== '0:1') bad('a disarm that ends a tick before the fuse lost the round (' + h.sab.why + ')');
        said.push('the fuse is ' + SAB.fuse + ' s; a disarm takes ' + SAB.disarm + ' s of the first defender to start, and wins by a tick'); }

      // how a round ends, line by line
      { const ends = [];
        const round = (what, want, play, n = 2, opts = {}) => { const s = game(n, opts); live(s); play(s); let k = 0; while (s.sab.stage === LIVE && k++ < 8000) s.tick(TICK); const got = won(s); ends.push(what); if (got !== want) bad(what + ': the round went ' + got + ', not ' + want + ' (' + s.sab.why + ')'); return s; };
        round('time runs out with a half-filled bar', '0:1', (s) => { go(s, 58); put(s, 1, A.x, A.z); use(s, 1, true); }, 2, { round: 60 });
        round('every attacker is down, no charge set', '0:1', (s) => down(s, 1, 3), 4);
        round('every defender is down, no charge set', '1:0', (s) => down(s, 2, 4), 4);
        round('every defender is down, the charge set', '1:0', (s) => { put(s, 1, A.x, A.z); use(s, 1, true); go(s, 3.6); down(s, 2); });
        round('the last of both go down in one tick, no charge set', '0:1', (s) => down(s, 1, 2));
        const s = round('every attacker is down, the charge set', '1:0', (s) => { put(s, 1, A.x, A.z); use(s, 1, true); go(s, 3.6); put(s, 2, far.x + 30, far.z); down(s, 1); go(s, 1); if (s.sab.stage !== LIVE) bad('with the charge set the round ended when the attackers were down'); });
        if (!/went off/.test(s.sab.why)) bad('with the attackers down the set charge did not go off (' + s.sab.why + ')');
        const tm = game(2, { round: 60 }); live(tm); const t0 = tm.time; let k = 0; while (tm.sab.stage === LIVE && k++ < 3000) tm.tick(TICK);
        if (Math.abs(tm.time - t0 - 60) > 0.2) bad('a room opened with a round of 1:00 ended its round after ' + (tm.time - t0).toFixed(1) + ' s');
        if ([null, 120, 30, 540, 'x'].map(roundTime).join() !== [SAB.round, 120, SAB.least, SAB.most, SAB.round].join() || SAB.round !== 240) bad('round times asked for as nothing, 2:00, 0:30, 9:00 and nonsense come out as ' + [null, 120, 30, 540, 'x'].map(roundTime).join());
        said.push(ends.length + 2 + ' ways a round ends, each to the side the rules name; a round lasts 4:00, or what the room asked for between 1:00 and 6:00'); }

      // one life a round; half; a match of six
      { let ends = 0; quiet.broadcast = (m) => { if (m.t === 'match' && m.phase === 'end') ends++; };
        const s = game(4); live(s); down(s, 2); go(s, 10);
        if (P(s, 2).alive) bad('a soldier who went down was back in the same round');
        down(s, 4); go(s, 0.1);                                                            // BLUE takes round 1
        live(s); if ([1, 2, 3, 4].some((id) => !P(s, id).alive || P(s, id).hp !== 100) || s.sab.round !== 2) bad('at the next round not everyone is back at full health');
        const blueBase = () => { const b = P(s, 1), d = (list) => Math.min(...list.map((q) => Math.hypot(q.x - b.x, q.z - b.z))); return d(D.spawns.team1) < d(D.spawns.team2) ? 1 : 2; };
        const first = blueBase();
        for (const win of [2, 1, 2, 1]) { down(s, ...(win === 1 ? [2, 4] : [1, 3])); go(s, 0.1); live(s); }                   // rounds 2 to 5: 3 : 2 for BLUE
        if (s.sab.round !== 6 || s.sab.attack !== 2 || blueBase() === first || won(s) !== '3:2') bad('after round 5: round ' + s.sab.round + ', ' + (s.sab.attack === 2 ? 'RED' : 'BLUE') + ' attacks, BLUE starts at base ' + blueBase() + ' (it began at ' + first + '), ' + won(s));
        if (s.sab.charge.at !== C_HELD || P(s, s.sab.charge.by).team !== 2) bad('after the half the charge is not with the new attackers');
        for (let r = 0; r < 3; r++) { down(s, 2, 4); go(s, 0.1); if (r < 2) live(s); }                                         // BLUE, defending now, takes three more: 6 : 2
        if (s.phase !== 'end' || won(s) !== '6:2' || s.status().score.join(':') !== '6:2') bad('six rounds won do not end the match: phase ' + s.phase + ', ' + won(s));
        if (ends !== 1) bad('a match of eight rounds said "match over" ' + ends + ' times: once is right (the coach keeps one record a match)');
        quiet.broadcast = () => {};
        go(s, 12.2);
        if (s.phase !== 'play' || s.sab.round !== 1 || won(s) !== '0:0' || s.sab.attack !== 1) bad('after a match no new one begins at round 1 with BLUE attacking');
        if (blueBase() !== first) bad('in a new match BLUE attacks from base ' + blueBase() + ', the one beside the sites: the attackers start at base ' + first + ' in every match');
        said.push('one life a round; after round 5 the sides swap jobs and bases; six rounds win, and a new match begins'); }

      // the charge on the ground; coming and going
      { const s = game(4); live(s); const c = s.sab.charge; put(s, 1, far.x, far.z); go(s, 0.1); down(s, 1); go(s, 0.1);
        if (c.at !== C_DOWN || !s.nav.walkable(c.x, c.z, c.y)) bad('the charge of a carrier who went down does not lie on open floor');
        put(s, 2, c.x, c.z); go(s, 0.2); if (c.at !== C_DOWN) bad('a defender who walked over the charge has it');
        put(s, 2, far.x + 30, far.z); put(s, 3, c.x, c.z); go(s, 0.1); if (c.at !== C_HELD || c.by !== 3) bad('an attacker who walked over the charge does not have it');
        put(s, 3, far.x + 2, far.z); go(s, 0.1); put(s, 3, far.x + 2, far.z, s.world.killY - 1); go(s, 0.1);                   // off the level, from where they stood
        if (c.at !== C_DOWN || Math.hypot(c.x - far.x - 2, c.z - far.z) > 0.1 || c.y > 0.3) bad('the charge of a carrier who fell off the level lies at ' + c.x.toFixed(1) + ', ' + c.y.toFixed(1) + ', ' + c.z.toFixed(1) + ', not where they last stood');
        const g = game(3); live(g); g.addPlayer(5, 'Late');
        if (P(g, 5).alive) bad('a soldier who joined during a round is in it');
        const cc = g.sab.charge, who = cc.by, at = [P(g, who).x, P(g, who).z]; g.removePlayer(who);
        if (cc.at !== C_DOWN || Math.hypot(cc.x - at[0], cc.z - at[1]) > 0.1) bad('the charge of a carrier who left does not lie where they stood');
        down(g, 2); go(g, 0.1); live(g);
        if (!P(g, 5).alive) bad('a soldier who joined during a round is not in the next');
        const b = new GameSim({ level: '__sab', mode: 'sab', fill: 2 }, quiet); b.addPlayer(1, 'P1'); b.addPlayer(2, 'P2'); live(b);      // two players, one a side, in a room filled to two
        if (b.sab.charge.at !== C_HELD || P(b, b.sab.charge.by).bot !== false) bad('when a player took a bot\'s place before the round started, the charge did not go to the attackers\' player');
        const lone = P(b, 1).team === b.sab.defend() ? 1 : 2; b.removePlayer(lone); const stand = [...b.ents.values()].filter((e) => e.bot);
        if (stand.length !== 1 || stand[0].alive) bad('a bot that stands in for a player who left ' + (stand.length ? 'is in the round at once' : 'did not come'));
        go(b, 0.1); live(b);
        if (!stand[0].alive) bad('the bot that stands in is not in the next round');
        // the sides are evened before a round, a bot before a player
        const e = new GameSim({ level: '__sab', mode: 'sab', fill: 8 }, quiet); e.addPlayer(1, 'P1'); live(e);
        const mine = P(e, 1).team, other = 3 - mine;
        for (const x of [...e.ents.values()].filter((x) => x.bot && x.team === other).slice(0, 3)) x.team = mine;                // seven, the player among them, against one
        down(e, ...[...e.ents.values()].filter((x) => x.team === other).map((x) => x.id)); go(e, 0.1); live(e);
        const sides = [1, 2].map((tm) => [...e.ents.values()].filter((x) => x.team === tm).length);
        if (Math.abs(sides[0] - sides[1]) > 1 || P(e, 1).team !== mine) bad('seven against one became ' + sides.join(' against ') + ' at the next round' + (P(e, 1).team !== mine ? ', and the player was moved, not a bot' : ''));
        said.push('a dropped charge lies on open floor for attackers only; who joins during a round plays the next; a carrier who leaves or falls leaves the charge where they stood; the sides are evened by bots'); }

      // the blast: 100 within 8 m, less to nothing at 14 m, nothing behind cover; a kill counts for whoever set it, their own side for nobody
      { const world = new World([{ c: [3, 1.5, 0], h: [0.15, 1.5, 3] }]), hits = [], ents = new Map();
        const soldier = (id, x, team) => ents.set(id, { id, x, y: 0, z: 0, team, alive: true, flags: 0 });
        soldier(1, -5, 1); soldier(2, -11, 2); soldier(3, -15, 2); soldier(4, 6, 2); soldier(5, -2, 2);
        const fake = { ents, world, hostile: (a, b) => a.id !== b.id && a.team !== b.team, damage: (t, by, amt) => hits.push([t.id, by ? by.id : 0, amt]) };
        blast(fake, [0, 0.3, 0], SAB.kill, SAB.hurt, ents.get(1), 'charge');
        const got = hits.map((h) => h.join('/')).join(' ');
        if (got !== '1/0/100 2/1/49 5/1/100') bad('a blast with soldiers at 5 m (its setter), 11 m, 15 m, 6 m behind a wall and 2 m gives ' + got);
        const s = game(4); live(s); put(s, 1, A.x, A.z); use(s, 1, true); go(s, 3.6); use(s, 1, false); const c = s.sab.charge;
        put(s, 1, c.x + 30, c.z); put(s, 2, c.x + 2, c.z); put(s, 3, c.x - 2, c.z); put(s, 4, c.x + 40, c.z);
        let n = 0; while (s.sab.stage === LIVE && n++ < 1000) { put(s, 2, c.x + 2, c.z); put(s, 3, c.x - 2, c.z); s.tick(TICK); }
        if (P(s, 2).alive || P(s, 3).alive || !P(s, 4).alive || P(s, 1).kills !== 1) bad('the blast: the defender 2 m off ' + (P(s, 2).alive ? 'lives' : 'is down') + ', the attacker 2 m off ' + (P(s, 3).alive ? 'lives' : 'is down') + ', the one 40 m off ' + (P(s, 4).alive ? 'lives' : 'is down') + ', kills for whoever set it: ' + P(s, 1).kills);
        said.push('the blast kills within ' + SAB.kill + ' m and hurts out to ' + SAB.hurt + ' m, not behind cover; an enemy counts for whoever set the charge, their own side for nobody'); }

      // a level without sites plays team deathmatch in such a room
      if (new GameSim({ level: 'breakers', mode: 'sab', fill: 0 }, quiet).mode !== (LEVELS.breakers.sites ? 'sab' : 'tdm')) bad('a level without sites does not play team deathmatch in a Sabotage room');
    } finally { back(); delete LEVELS.__sab; }
    for (const line of said) console.log('  ' + line);
  }
}
// ---- Sabotage on the levels: where the sites are, and how bots play it with nobody there
console.log('\nSabotage: the sites of each level, and ten matches of bots on each');
{
  const bad = (m) => fail('Sabotage: ' + m), lines = [];
  for (const level of Object.values(LEVELS)) {
    if (!level.flags) continue;                               // a match level: it has the two bases the mode needs
    if (!level.sites) { lines.push(level.name + ' has none yet (a Sabotage room plays team deathmatch there)'); continue; }
    const facts = siteFacts(level);
    for (const m of siteFaults(facts)) bad(level.name + ': ' + m);
    lines.push(siteShort(level, facts));
  }
  console.log('  sites, with the attackers\' and the defenders\' run to each: ' + lines.join(' · '));

  const ENDS = ['The charge went off.', 'The charge was disarmed.', 'Time ran out with no charge set.', 'Every attacker is down.', 'Every defender is down.', 'The last of both sides went down together, and no charge was set.'];
  let blasts = 0; const said = [];
  for (const level of Object.values(LEVELS)) {
    if (!level.sites) continue;
    const n = { rounds: 0, att: 0, sets: 0, disarms: 0, blasts: 0, open: 0 };
    for (let i = 0; i < 10; i++) {
      const back = seeded(20261207 + i * 7919), ev = [], where = level.name + ', match ' + (i + 1) + ': ';
      const sim = new GameSim({ level: level.id, mode: 'sab', fill: 10, skill: 'normal', selfPlay: true }, { send() {}, broadcast: (m) => { if (m.t === 'sab' && m.ev !== 'clock') ev.push(m); } });
      sim.sab.reset();
      const sab = sim.sab; let ticks = 0, sets = 0, over = true;
      while (sim.phase === 'play' && ticks++ < 30 * 60 * 45) {
        sim.tick(TICK);
        const a = sab.act; if (a.who && !sim.ents.get(a.who)?.alive) bad(where + 'a soldier who is down is ' + (a.kind === 'set' ? 'setting' : 'disarming'));
        while (ev.length) {
          const e = ev.shift(), by = sim.ents.get(e.by);
          if (e.ev === 'round') { if (!over) bad(where + 'round ' + (e.round - 1) + ' had none of the endings'); over = false; sets = 0; n.open++; }
          else if (e.ev === 'set') {
            const [, , x, y, z, id] = e.charge, site = sab.sites.find((s) => s.id === id);
            if (!site || Math.hypot(x - site.x, z - site.z) > SAB.site + 0.01 || Math.abs(y - site.y) > 0.3) bad(where + 'a charge was set outside a site, at ' + x + ', ' + z);
            if (++sets > 1) bad(where + 'a second charge was set in round ' + e.round);
            if (!by?.alive || by.team !== sab.attack) bad(where + 'the charge was set by ' + (by ? 'a soldier who is down or a defender' : 'nobody'));
            n.sets++;
          } else if (e.ev === 'disarm') { if (!by?.alive || by.team !== sab.defend()) bad(where + 'the charge was disarmed by ' + (by ? 'a soldier who is down or an attacker' : 'nobody')); n.disarms++; }
          else if (e.ev === 'blast') n.blasts++;
          else if (e.ev === 'over') { if (over || !ENDS.includes(e.why)) bad(where + 'round ' + e.round + ' ended ' + (over ? 'twice' : 'with "' + e.why + '"')); over = true; n.rounds++; if (e.winner === e.attack) n.att++; }
        }
      }
      back();
      if (sim.phase !== 'end' || Math.max(sab.won[1], sab.won[2]) !== SAB.win) bad(where + 'no side won six rounds in 45 minutes (' + sab.won.slice(1).join(':') + ')');
    }
    const share = n.att / n.rounds;
    said.push(level.name + ' ' + n.rounds + ' rounds, attackers ' + Math.round(share * 100) + '%, ' + n.sets + ' set, ' + n.disarms + ' disarmed, ' + n.blasts + ' gone off');
    if (share < 0.35 || share > 0.65) bad(level.name + ': the attackers won ' + Math.round(share * 100) + '% of ' + n.rounds + ' rounds: 35% to 65% is the mark');
    if (n.sets < n.rounds / 4) bad(level.name + ': a charge was set in ' + n.sets + ' of ' + n.rounds + ' rounds: a quarter is the least');
    if (n.disarms < 5) bad(level.name + ': ' + n.disarms + ' charges disarmed in ten matches: 5 is the least');
    blasts += n.blasts;
  }
  if (blasts < 1) bad('no charge went off in any of the levels\' matches');      // rare by the rules: with every defender down the round is over before the fuse is
  console.log('  ' + said.join(' · '));
}
// ---- Standing up from a crouch (irontide-ccp)
console.log('\nStanding up from a crouch: what is over the head stops it, what a soldier touches does not');
{
  const bad = (m) => fail('Standing up: ' + m), said = [];
  /** Walks a crouched soldier 3 s the way `yaw` looks, into whatever stands there; where he ends. */
  const press = (w, x, y, z, yaw) => { const p = { x, y, z }, v = { x: 0, y: 0, z: 0 }; let g = true; for (let i = 0; i < 180; i++) { v.x = -Math.sin(yaw) * 2.3; v.z = -Math.cos(yaw) * 2.3; g = w.moveCharacter(p, v, 1 / 60, PLAYER.crouchHeight, g).grounded; } return p; };
  // Crosswind: the road barrier the owner knelt behind (1.11 m high), and the fence at the level's east edge (3 m)
  const L = LEVELS.crosswind, w = new World(levelColliders(L, false), L.killY), g0 = L.bounds.groundY || 0;
  for (const [what, x, z, yaw] of [['a road barrier', 97.69, -71.6, Math.PI], ['a road barrier, at a slant', 98.3, -71.4, 0.75 * Math.PI], ['the fence', 118.5, -70, -Math.PI / 2]]) {
    const p = press(w, x, g0, z, yaw);
    if (Math.hypot(p.x - x, p.z - z) > 6) bad('nothing stopped the soldier who walked at ' + what);
    else if (!w.canStand(p.x, p.y, p.z)) bad('a crouched soldier pressed against ' + what + ' at ' + [p.x, p.z].map((n) => n.toFixed(2)) + ' may not stand up: he only touches it');
    else said.push('pressed against ' + what + ': up');
  }
  // a yard with a slab 1.5 m over the floor: a crouched soldier fits under it, a standing one does not
  const K = createKit(); K.box(-20, -20, 20, 20, -1, 0, 'ground'); K.box(-2, -2, 2, 2, 1.5, 1.8, 'concrete');
  const y = new World(levelColliders({ ...K.L, props: K.L.props || [] }, false), -50);
  for (const [what, x, z, want] of [['under the middle of a low slab', 0, 0, false], ['a hand under its edge', 2.3, 0, false], ['beside it', 2.0 + PLAYER.radius + 0.05, 0, true], ['in the open', 10, 10, true]]) {
    if (y.canStand(x, 0, z) !== want) bad('a crouched soldier ' + what + (want ? ' may not stand up' : ' may stand up, into the slab'));
    else said.push(what + ': ' + (want ? 'up' : 'stays down'));
  }
  console.log('  ' + said.join(' · '));
}
// ---- One life: team deathmatch in rounds, as a setting (docs/sdlc/elimination/spec.md, Acceptance 1)
console.log('\nOne life: team deathmatch in rounds, a life a round');
{
  const bad = (m) => fail('One life: ' + m), said = [], back = seeded(20261211);
  try {
    /** A match of the setting on Drydock with players 1, 3, ... on BLUE and 2, 4, ... on RED; s.got: what the rounds said. */
    const game = (n = 2, opts = {}) => {
      const got = [], s = new GameSim({ level: 'drydock', mode: 'tdm', oneLife: true, fill: 0, ...opts }, { send() {}, broadcast: (m) => { if (m.t === 'sab' && m.ev !== 'clock') got.push(m); } });
      s.got = got; for (let i = 1; i <= n; i++) s.addPlayer(i, 'P' + i); return s;
    };
    const P = (s, id) => s.ents.get(id), go = (s, secs) => { for (let k = 0; k < Math.round(secs / TICK); k++) s.tick(TICK); };
    const live = (s) => { let n = 0; while (s.one.stage !== LIVE && s.phase === 'play' && n++ < 400) s.tick(TICK); return s.one.stage === LIVE; };      // through what is left of a round's end and the next round's start
    const down = (s, ...ids) => { for (const id of ids) s.kill(P(s, id), null, 'test', false); };
    const won = (s) => s.one.won.slice(1).join(':'), last = (s) => s.got[s.got.length - 1] || {};
    /** Plays one round to its end: `who` goes down (1: all of BLUE, 2: all of RED, 0: everyone at once). */
    const round = (s, who) => { if (!live(s)) return false; down(s, ...[...s.ents.values()].filter((e) => e.alive && (!who || e.team === who)).map((e) => e.id)); s.tick(TICK); return true; };

    // off is off: without the setting there are no rounds, and no mode but team deathmatch takes it
    { const plain = new GameSim({ level: 'drydock', mode: 'tdm', fill: 0 }, { send() {}, broadcast() {} }), sab = new GameSim({ level: 'drydock', mode: 'sab', oneLife: true, fill: 0 }, { send() {}, broadcast() {} }), dm = new GameSim({ level: 'drydock', mode: 'dm', oneLife: true, fill: 0 }, { send() {}, broadcast() {} });
      if (plain.one || plain.rounds || plain.status().oneLife !== false || plain.opts.scoreLimit !== 50) bad('team deathmatch without the setting has rounds');
      if (sab.one || sab.rounds !== sab.sab || sab.status().oneLife) bad('Sabotage took the setting');
      if (dm.one || dm.rounds || dm.opts.oneLife) bad('deathmatch took the setting');
      const s = game(2); if (!s.one || s.rounds !== s.one || s.status().oneLife !== true || s.status().limit !== ONE.win || s.opts.scoreLimit !== ONE.win) bad('team deathmatch with the setting does not say so: ' + JSON.stringify(s.status()));
      if ([undefined, 100, 240, 999].map(oneLifeTime).join() !== [ONE.round, ONE.least, 240, ONE.most].join()) bad('a round\'s time is not held to ' + ONE.least + ' to ' + ONE.most + ' s');
      said.push('off unless asked for, in team deathmatch only; a round lasts ' + ONE.round + ' s, or ' + ONE.least + ' to ' + ONE.most); }

    // a life: who goes down stays down, and is back at full health at their base when the next round begins
    { const s = game(4); if (P(s, 1).team !== 1 || P(s, 2).team !== 2 || P(s, 3).team !== 1 || P(s, 4).team !== 2) bad('four players are not two a side');
      if (s.one.stage !== FREEZE || s.one.round !== 1) bad('a match does not begin with round 1 at its start');
      const x0 = P(s, 1).x; s.handle(1, { t: 'st', p: [x0 + 2, P(s, 1).y, P(s, 1).z], yw: 1, pt: 0, f: 0, w: 'carbine' });
      if (P(s, 1).x !== x0) bad('a soldier moved during the start of a round');
      live(s); P(s, 1).hp = 40; down(s, 1); go(s, 10);
      if (P(s, 1).alive) bad('a soldier who went down was back 10 s later');
      if (s.one.stage !== LIVE) bad('the round ended with soldiers of both sides up');
      down(s, 3); s.tick(TICK);
      if (s.one.stage !== OVER || won(s) !== '0:1' || last(s).ev !== 'over' || last(s).winner !== 2 || !/BLUE is down/.test(last(s).why)) bad('with all of BLUE down the round is not RED\'s: ' + won(s) + ', ' + last(s).why);
      const hp = P(s, 2).hp; s.damage?.(P(s, 2), 50, P(s, 4), 'test'); if (P(s, 2).hp !== hp) bad('a soldier was hurt after the round was decided');
      live(s); const S = LEVELS.drydock.spawns, home = S.base1 || S.team1, near = Math.min(...home.map((p) => Math.hypot(p.x - P(s, 1).x, p.z - P(s, 1).z)));
      if (!P(s, 1).alive || P(s, 1).hp !== 100 || !P(s, 3).alive || s.one.round !== 2 || near > 1) bad('the next round does not start everyone at their base with full health');
      if (s.teamScore[2] !== 1 || P(s, 2).kills !== 0) bad('the match\'s score is not the rounds won');
      said.push('who goes down stays down until the next round'); }

    // how a round ends
    { let s = game(2); round(s, 0);
      if (s.one.stage !== OVER || won(s) !== '0:0' || last(s).winner !== 0 || !/drawn/.test(last(s).why)) bad('both last soldiers down in one tick is not a drawn round: ' + won(s) + ', ' + last(s).why);
      s = game(6); live(s); down(s, 2, 4); s.one.left = 0.04; go(s, 0.1);
      if (won(s) !== '1:0' || !/BLUE has 3 left, RED 1/.test(last(s).why)) bad('time up with 3 against 1 is not the 3\'s round: ' + won(s) + ', ' + last(s).why);
      s = game(4); live(s); s.one.left = 0.04; go(s, 0.1);
      if (s.one.stage !== OVER || won(s) !== '0:0' || last(s).winner !== 0 || !/2 left on each side/.test(last(s).why)) bad('time up with 2 against 2 is not a drawn round: ' + won(s) + ', ' + last(s).why);
      s = game(2); live(s); const t = s.one.left; go(s, 5); if (Math.abs(t - s.one.left - 5) > 0.1) bad('a round\'s clock does not run');
      said.push('a round goes to the side still up, or with more up at time; equal numbers, or both down together, is a drawn round'); }

    // the match: six rounds win it; the bases swap after the fifth; eleven rounds at the most
    { let s = game(2); const S = LEVELS.drydock.spawns, at = (e, list) => Math.min(...list.map((p) => Math.hypot(p.x - e.x, p.z - e.z))) < 1, b1 = S.base1 || S.team1, b2 = S.base2 || S.team2;
      for (let i = 1; i <= 5; i++) { live(s); if (!at(P(s, 1), b1) || s.swapped) bad('in round ' + i + ' BLUE does not start at its own base'); round(s, 2); }
      if (s.phase !== 'play' || won(s) !== '5:0') bad('five rounds won ended the match, or were not counted: ' + won(s));
      live(s); if (!at(P(s, 1), b2) || !at(P(s, 2), b1)) bad('the sides do not swap bases after the fifth round');
      round(s, 2);
      if (s.phase !== 'end' || won(s) !== '6:0' || s.matchMsg().winner !== 'BLUE team') bad('six rounds won do not end the match for BLUE: ' + s.phase + ', ' + won(s));
      s = game(2); for (let i = 0; i < 5; i++) round(s, 2); for (let i = 0; i < 5; i++) round(s, 1);
      if (s.phase !== 'play' || won(s) !== '5:5' || s.one.round !== 10) bad('ten rounds, five each, ended the match: ' + s.phase + ' ' + won(s));
      round(s, 0);
      if (s.phase !== 'end' || s.one.round !== 11 || s.matchMsg().winner !== 'Draw') bad('eleven rounds with five each and one drawn are not a drawn match: ' + s.phase + ', round ' + s.one.round + ', ' + s.matchMsg().winner);
      s = game(2); for (let i = 0; i < 4; i++) round(s, 1); for (let i = 0; i < 6; i++) round(s, 0); if (s.phase !== 'play') bad('ten rounds with six drawn ended the match'); round(s, 0);
      if (s.phase !== 'end' || s.matchMsg().winner !== 'RED team') bad('after eleven rounds the side with more of them does not have the match: ' + s.matchMsg().winner);
      s.tick(TICK); const r0 = s.one.round; go(s, 13); if (s.phase !== 'play' || s.one.round !== 1 || won(s) !== '0:0' || s.swapped) bad('the next match does not start at round 1 with nothing won and the bases as built (was round ' + r0 + ')');
      said.push('six rounds win a match, the bases swap after five, eleven rounds at the most'); }

    // the last 30 s: everyone still up is shown, once a round, and bots go for the nearest
    { let s = game(4); live(s); s.one.left = ONE.show + 1; go(s, 0.5);
      if (s.one.shown || s.one.state().shown || s.got.some((m) => m.ev === 'show')) bad('everyone is shown with more than ' + ONE.show + ' s left');
      go(s, 1);
      if (!s.one.shown || s.one.state().shown !== 1 || s.got.filter((m) => m.ev === 'show').length !== 1) bad('with ' + ONE.show + ' s left not everyone is shown, or it is said more than once');
      round(s, 1); live(s); if (s.one.shown) bad('the next round starts with everyone shown');
      s = new GameSim({ level: 'crosswind', mode: 'tdm', oneLife: true, fill: 8 }, { send() {}, broadcast() {} }); s.addPlayer(1, 'P1'); live(s);
      go(s, 2); const before = [...s.ents.values()].filter((e) => e.bot && e.alive && e.ai.order).length;
      s.one.left = ONE.show - 1; go(s, 2);
      const bots = [...s.ents.values()].filter((e) => e.bot && e.alive), hunting = bots.filter((e) => /^hunt/.test(e.ai.order?.key || ''));
      if (before) bad('bots have orders before a round\'s last ' + ONE.show + ' s');
      if (!bots.length || hunting.length !== bots.length) bad('in the last ' + ONE.show + ' s ' + hunting.length + ' of ' + bots.length + ' bots go for the nearest soldier of the other side');
      else { const b = bots[0], foe = s.ents.get(+b.ai.order.key.slice(4)), nearest = [...s.ents.values()].filter((e) => e.alive && e.team !== b.team).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) + Math.abs(p.y - b.y) * 2 - Math.hypot(q.x - b.x, q.z - b.z) - Math.abs(q.y - b.y) * 2)[0]; if (!foe || foe.team === b.team || foe !== nearest) bad('a bot does not go for the nearest of the other side'); }
      said.push('in a round\'s last ' + ONE.show + ' s everyone is shown and bots go for the nearest'); }

    // coming and going
    { let s = game(2); live(s); s.addPlayer(3, 'P3');
      if (P(s, 3).alive || !P(s, 3).wait) bad('a player who joins while a round runs is on the floor at once');
      round(s, 2); live(s); if (!P(s, 3).alive || s.one.round !== 2) bad('a player who joined during a round does not play the next');
      s.removePlayer(2); s.tick(TICK);
      if (s.one.stage !== OVER || last(s).winner !== 1) bad('when the last soldier of a side leaves, the round does not end for the other side');
      live(s); if (P(s, 1).team === P(s, 3).team || s.one.round !== 3) bad('two players left on one side are not evened into one against one for the next round');
      s = game(2); live(s); s.removePlayer(2); s.tick(TICK); go(s, ONE.over + ONE.freeze + 2);
      if (s.one.stage !== FREEZE || s.one.round !== 2) bad('a round started against nobody');
      said.push('who joins during a round plays the next; a side that is left alone has the round'); }
    console.log('  ' + said.join('; '), process.exitCode ? '' : 'OK');
  } finally { back(); }

  // bots alone: five seeded matches on each match level with the fewest players it suits, where the sides are the
  // hardest to find: both sides win rounds, and the clock ends few of them. RED's bots carry what BLUE's carry, man for
  // man: the question is whether the level favours a side, and since the weapons model (D-198) the weapons a side of
  // two or four draws decide its rounds (the side with a machine gun or a bolt rifle against carbines loses them:
  // without this Topside gave 9 rounds to 30, and with it 29 to 18).
  const lines = [];
  for (const level of Object.values(LEVELS)) {
    if (level.training) continue;
    const rec = recommendedPlayers(level), w = [0, 0, 0], by = { clock: 0, down: 0 }; let rounds = 0, mins = 0, unfinished = 0;
    for (let i = 0; i < 5; i++) {
      const back = seeded(20261212 + i * 7919);
      const m = new GameSim({ level: level.id, mode: 'tdm', oneLife: true, fill: rec.min, skill: 'normal', selfPlay: true }, { send() {}, broadcast: (msg) => { if (msg.t === 'sab' && msg.ev === 'over') { rounds++; w[msg.winner]++; by[/^Time/.test(msg.why) ? 'clock' : 'down']++; } } });
      m.balanceBots(0);
      { const side = (t) => [...m.ents.values()].filter((e) => e.bot && e.team === t), b = side(1), r = side(2); for (let j = 0; j < Math.min(b.length, r.length); j++) r[j].weapon = b[j].weapon; }
      m.one.reset();
      let k = 0; for (; k < 20 * 60 * 45 && m.phase === 'play'; k++) m.tick(TICK);
      back(); mins += k / 1200; if (m.phase === 'play') unfinished++;
    }
    const decided = w[1] + w[2], low = decided ? Math.min(w[1], w[2]) / decided : 0;
    lines.push(`${level.name} with ${rec.min}: ${rounds} rounds, BLUE ${w[1]}, RED ${w[2]}, drawn ${w[0]}, ${by.clock} ended by the clock (${Math.round(by.clock / Math.max(1, rounds) * 100)}%), ${(mins / 5).toFixed(0)} min a match`);
    if (unfinished) bad(level.name + ': ' + unfinished + ' of 5 matches of bots did not end in 45 minutes');
    if (low < 0.3) bad(level.name + ': one side wins ' + Math.round(low * 100) + '% of the rounds that are won: 30% is the least');
    if (by.clock * 4 > rounds) bad(level.name + ': the clock ends ' + by.clock + ' of ' + rounds + ' rounds: 1 in 4 is the most');
  }
  console.log('  bots alone, five matches a level: ' + lines.join(' · '));
}

// ---- Friendly fire: who a round can hit, what a teammate's death costs, and that a match without the option is as
// it was (docs/sdlc/friendly-fire/spec.md, Acceptance 1 to 5 and 9). The checks are scripts/friendly.mjs, which also
// runs alone.
console.log('\nFriendly fire: a round can hit the shooter\'s own side where a match is opened with it');
{ let failed = 0; for (const l of friendlyChecks((m) => { failed++; fail(m); })) console.log('  ' + l); if (!failed) console.log('  OK'); }

// ---- Resting a weapon, the rule (docs/sdlc/rest-weapon/spec.md, point 2; D-180, D-182, D-183)
console.log('\nResting a weapon: the tops a bipod stands on, and where the view is then');
{
  const bad = (m) => fail('Resting: ' + m), D = Math.PI / 180, near = (a, b) => Math.abs(a - b) < 0.006, near_ = near;
  // a soldier at the origin looking north, and one block before them with its top h over the floor
  const yard = (h) => new World([{ c: [0, -0.5, 0], h: [6, 0.5, 6] }, { c: [0, h / 2, -1.0], h: [1.5, h / 2, 0.3] }]);
  const got = [];
  for (let cm = 40; cm <= 220; cm++) { const h = cm / 100, t = restAhead(yard(h), 0, 0, 0, 0, PLAYER.radius); if (!t) continue; got.push(h); if (!near(t, h)) bad(`a top ${h} m high is taken for one of ${t.toFixed(3)} m`); }
  if (!got.length) bad('no top rests a weapon');
  else {
    const lo = got[0], hi = got[got.length - 1];
    // the fault of D-180: no height between the lowest and the highest may be left out, whatever the stance
    if (got.length !== Math.round((hi - lo) * 100) + 1) bad(`the heights a weapon rests on are not one stretch: ${got.length} of the heights from ${lo} to ${hi} m`);
    if (!near(lo, REST.tops[0]) || !near(hi, REST.tops[1])) bad(`a weapon rests on tops of ${lo} to ${hi} m, not of ${REST.tops[0]} to ${REST.tops[1]}`);
    // the fault of D-182: rested, the view is over the top, and a level shot clears it
    let low = 0, hit = 0;
    for (const h of got) {
      const e = restEye(h, PLAYER.eye), w = yard(h);
      if (e > PLAYER.eye + 1e-6 || e < h + REST.clear - 1e-6) low++;
      else if (w.raycast(0, e, 0, 0, 0, -1, 3, 'bullet')) hit++;
    }
    if (low) bad(`${low} of the heights put the view under the top, or over a standing soldier's eye`);
    if (hit) bad(`a level shot from a rested weapon hits its own rest at ${hit} of the heights`);
    console.log(`  a top ${lo} to ${hi} m over the floor rests a weapon, crouched or standing; the view rides ${REST.over} m over it and a level shot clears it`);
  }
  for (const [top, room, want] of [[0.7, PLAYER.eye, 0.7 + REST.over], [1.11, PLAYER.eye, 1.11 + REST.over], [1.45, PLAYER.eye, PLAYER.eye], [1.57, PLAYER.eye, PLAYER.eye], [1.6, PLAYER.eye, 0], [0, PLAYER.eye, 0], [1.0, 1.15, 1.15], [1.12, 1.15, 0]])
    if (!near(restEye(top, room), want)) bad(`on a top of ${top} m with room for the eye up to ${room} m the view is at ${restEye(top, room)}, not at ${want}`);
  if (restAhead(yard(2.2), 0, 0, 0, 0, PLAYER.radius) || restAhead(yard(3), 0, 0, 0, 0, PLAYER.radius)) bad('a wall over the head rests a weapon');
  // where the top begins, and how far the view goes forward to it: the feet of the bipod are to stand on it (D-183)
  {
    const at = { near: 0 }; restAhead(yard(1.1), 0, 0, 0, 0, PLAYER.radius, at);      // the block's near face is 0.7 m before the soldier
    if (Math.abs(at.near - 0.7) > 0.015) bad(`a top that begins 0.70 m before the soldier is said to begin at ${at.near.toFixed(3)} m`);
    const close = new World([{ c: [0, -0.5, 0], h: [6, 0.5, 6] }, { c: [0, 0.55, -PLAYER.radius - 0.3], h: [1.5, 0.55, 0.3] }]);      // pressed against it
    restAhead(close, 0, 0, 0, 0, PLAYER.radius, at);
    if (at.near > PLAYER.radius + 0.05) bad(`pressed against a top, it is said to begin ${at.near.toFixed(3)} m away`);
    for (const [near, want] of [[0.3, 0], [REST.edge, 0], [REST.edge + 0.1, 0.1], [0.7, Math.min(REST.lean, 0.7 - REST.edge)], [5, REST.lean]])
      if (!near_(restLean(near), want)) bad(`for a top that begins ${near} m away the view goes ${restLean(near)} m forward, not ${want}`);
    if (REST.lean > PLAYER.radius) bad(`the view goes up to ${REST.lean} m forward onto a rest: further than a soldier is wide, his head would leave his body`);
  }
  // the owner's two sessions of 2026-12-09 on Crosswind: inside the sandbag position (walls 1.1 m), and knelt behind a
  // road barrier (1.11 m), where a crouched eye at 1.05 m is under the top: no rest then, and the rounds went into it
  const cw = new World(levelColliders(LEVELS.crosswind, false), LEVELS.crosswind.killY);
  for (const [what, x, z, yaw] of [['the sandbags', -18.76, 76.89, 250], ['the sandbags', -21.37, 76.73, 60], ['the road barrier', 97.69, -70.63, 135]]) {
    const top = restAhead(cw, x, 0, z, yaw * D, PLAYER.radius), e = restEye(top, PLAYER.eye);
    if (!top) bad(`at ${x}, ${z} on Crosswind behind ${what}, looking ${yaw}°: no rest`);
    else if (top < PLAYER.crouchEye || e < top + 0.2) bad(`behind ${what} the top is ${top.toFixed(2)} m and the rested view ${e.toFixed(2)} m: the owner's hides are over a crouched eye, and the view has to be over them`);
  }
  // and how much of each level's low cover that is: solids with a top in the stretch
  const said = [];
  for (const [id, lv] of Object.entries(LEVELS)) {
    if (lv.training) continue;
    const boxes = levelColliders(lv, false), w = new World(boxes, lv.killY); let n = 0;
    for (const b of boxes) {
      if (b.solid === false) continue;
      const top = b.c[1] + b.h[1], yaw = b.yaw || 0, co = Math.cos(yaw), si = Math.sin(yaw); let floor = null;
      for (const [dx, dz] of [[b.h[0] + 0.5, 0], [-b.h[0] - 0.5, 0], [0, b.h[2] + 0.5], [0, -b.h[2] - 0.5]]) { const f = w.floorAt(b.c[0] + dx * co + dz * si, top - 0.02, b.c[2] - dx * si + dz * co, 1.75); if (f !== null && f < top - 0.3 && (floor === null || f > floor)) floor = f; }
      if (floor !== null && top - floor >= REST.tops[0] - 0.005 && top - floor <= REST.tops[1] + 0.005) n++;
    }
    said.push(`${lv.name} ${n}`);
  }
  console.log('  solids with such a top: ' + said.join(' · '));
}
// ---- Open frames (irontide-r16, irontide-8ig): a prop that is a frame with air in it. Its box stops soldiers; a bullet and a look end
// on what the picture shows there (`parts` in PROP_DEFS) and pass where it shows air.
console.log('\nOpen frames: a bullet and a look pass where a prop shows air, and end on what is there');
{
  const bad = (m) => fail('Open frames: ' + m), D = Math.PI / 180, said = [];
  for (const [id, d] of Object.entries(PROP_DEFS)) if (d.parts && (d.hazard || d.bullet === false || !d.collide)) bad(`${id} has parts and is a hazard, lets bullets through as a whole, or is no solid: parts are for a plain solid`);
  // the storage cart, alone on a floor and turned four ways: a cabinet with a tray up to 0.86 m, a shelf from 1.28 m,
  // four posts of 5 cm at the corners, and air between (measured on the model's triangles)
  for (const yaw of [0, 10, 90, 217]) {
    const cs = Math.cos(yaw * D), sn = Math.sin(yaw * D), at = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];      // the cart's own frame: x along it, z across
    const w = new World(levelColliders({ solids: [{ c: [0, -0.5, 0], h: [12, 0.5, 12] }], props: [{ model: 'industrial_storage_cart', x: 0, y: 0, z: 0, yaw: yaw * D }] }));
    const ray = (lx, y, lz, ldx, ldz, kind = 'bullet') => { const [x, z] = at(lx, lz), [dx, dz] = at(ldx, ldz); return w.raycast(x, y, z, dx, 0, dz, 5, kind); };
    const ends = (h, t) => h && Math.abs(h.t - t) < 0.02, where = `turned ${yaw}°: `;
    for (const y of [0.88, PLAYER.crouchEye, 1.26]) {
      if (ray(0.3, y, 2, 0, -1) || ray(-0.5, y, -2, 0, 1)) bad(where + `a bullet ${y} m up, across the cart between the tray and the shelf, ends on it`);
      if (ray(2, y, 0.2, -1, 0) || ray(-2, y, -0.3, 1, 0)) bad(where + `a bullet ${y} m up, along the cart between the tray and the shelf, ends on it`);
      if (ray(0.3, y, 2, 0, -1, 'sight') || ray(2, y, 0.2, -1, 0, 'sight')) bad(where + `a look ${y} m up through the cart ends on it`);
    }
    for (const y of [0.3, 0.6, 0.84]) if (!ends(ray(0.3, y, 2, 0, -1), 2 - 0.515) || !ends(ray(2, y, 0.2, -1, 0), 2 - 0.765) || !ray(0.3, y, 2, 0, -1, 'sight')) bad(where + `a bullet or a look ${y} m up does not end on the cabinet's face`);
    for (const y of [1.3, 1.36]) if (!ends(ray(0.3, y, 2, 0, -1), 2 - 0.54) || !ends(ray(2, y, 0.2, -1, 0), 2 - 0.79) || !ray(2, y, 0.2, -1, 0, 'sight')) bad(where + `a bullet or a look ${y} m up does not end on the shelf's edge`);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (!ends(ray(sx * 0.735, PLAYER.crouchEye, sz * 2, 0, -sz), 2 - 0.51)) bad(where + 'a bullet at a post does not end on it');
      if (ray(sx * 0.735, PLAYER.crouchEye, sz * 2, 0, -sz, 'sight')) bad(where + 'a post of 5 cm hides what is behind it from a bot');
    }
    const down = w.raycast(...((p) => [p[0], 2, p[1]])(at(0.2, 0.2)), 0, -1, 0, 3, 'bullet');
    if (!down || Math.abs(down.t - 0.62) > 0.01) bad(where + 'a bullet from above does not end on the shelf');
    // soldiers: nothing changes. Nobody is in it or under its shelf, and its top is a floor as it was
    const [mx, mz] = at(0.3, 0.1), top = w.floorAt(mx, 2, mz, 3);
    if (!w.blocked(mx, 0.02, mz, PLAYER.height) || !w.blocked(mx, 0.9, mz, 0.3, 0.1) || top === null || Math.abs(top - 1.38) > 0.01) bad(where + `a soldier can be inside the cart, or its top is no floor at 1.38 m (${top})`);
  }
  said.push('the storage cart: cabinet, shelf and posts stop a bullet, the air between them does not');
  // the owner's session of 2026-12-14 on Drydock: crouched at 32.77, 18.21 behind the cart, sights up. 17 of 20 rounds
  // ended on 'metal' 0.45 m before the muzzle, 5 of them with the aim on a man 17 to 46 m off, though the picture
  // shows him between the tray and the shelf
  const dd = new World(levelColliders(LEVELS.drydock, false), LEVELS.drydock.killY);
  for (const yaw of [87, 90, 99, 103, 110]) {
    const h = dd.raycast(32.77, PLAYER.crouchEye, 18.21, -Math.sin(yaw * D), 0, -Math.cos(yaw * D), 3, 'bullet');
    if (h) bad(`on Drydock, crouched behind the storage cart at 32.77, 18.21 and looking ${yaw}°, a level shot ends on ${h.surf} after ${h.t.toFixed(2)} m`);
  }
  // and it is no one-way cover: a bot standing where Voss stood sees the crouched head through the same opening
  if (!dd.los(16, PLAYER.eye, 18.93, 32.77, 1.1, 18.21)) bad('on Drydock a bot 17 m off does not see the head of a soldier crouched behind the storage cart, who sees and shoots it');
  said.push('Drydock, behind the cart: a level shot from a crouch goes through, and the man shot at sees the head');
  // The other props that are frames (irontide-8ig), each alone on a floor and turned four ways. Places are in the prop's
  // own frame, x along it and z across, heights above the floor; all of it measured on the models' triangles
  // (`node scripts/prop-parts.mjs`). pass: [x, y, z, dx, dz], a bullet and a look that go through. stop: the same with
  // the metres after which a bullet ends, and whether a look ends there too (not on a post or the edge of a board).
  const OPEN = {
    // a tray with a drawer on four posts over a low shelf; open from 0.28 to 0.70 m, and beside the drawer
    tool_cart: { top: 0.96, what: 'the tool cart: shelf, drawer, tray and posts stop a bullet, the air over the shelf does not',
      pass: [[0.2, 0.32, 2, 0, -1], [0.2, 0.5, 2, 0, -1], [0.2, 0.66, 2, 0, -1], [-0.3, 0.5, -2, 0, 1], [2, 0.32, 0.1, -1, 0], [2, 0.5, 0.1, -1, 0], [2, 0.66, 0.1, -1, 0], [2, 0.78, -0.24, -1, 0]],
      stop: [[0.2, 0.22, 2, 0, -1, 1.66, true], [2, 0.22, 0.1, -1, 0, 1.449, true], [0.2, 0.78, 2, 0, -1, 1.66, true], [0.2, 0.9, 2, 0, -1, 1.66, true], [2, 0.9, 0.1, -1, 0, 1.388, true],
        [0.524, 0.5, 2, 0, -1, 1.663, false], [-0.567, 0.5, 2, 0, -1, 1.663, false], [0.524, 0.5, -2, 0, 1, 1.618, false], [-0.567, 0.5, -2, 0, 1, 1.618, false]],
      down: [0.1, 0.1, 0.96], inside: [0.1, 0] },
    // five boards of 6 cm on four posts, 1.1 m wide, 0.5 m deep and 2.14 m high, nothing on them. A standing eye is level
    // with the fourth board
    steel_frame_shelves_01: { top: 2.14, what: 'the steel shelves: boards and posts stop a bullet and hide nobody, the air between the boards lets both through',
      pass: [0.35, 0.9, 1.4, 1.9].flatMap((y) => [[0.2, y, 2, 0, -1], [-0.3, y, -2, 0, 1], [2, y, 0.05, -1, 0]]),
      stop: [[0.2, 0.615, 2, 0, -1, 1.749, false], [2, 0.615, 0.05, -1, 0, 1.451, false], [0.2, PLAYER.eye, 2, 0, -1, 1.749, false], [2, 1.125, 0.05, -1, 0, 1.451, false],
        ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => [sx * 0.534, 0.9, sz * 2, 0, -sz, 1.749, false])],
      down: [0.1, 0.05, 2.14], inside: [0.1, 0] },
    // it stands on its keel: a foot and a stem to 0.64 m, the float from 0.66 to 1.28 m, then a mast on four legs to
    // 1.48 m, a band to 1.68 m, lattice to 2.24 m, a platform and a lamp. Open beside the stem, between the legs and
    // beside the mast
    ocean_buoy: { top: 2.66, what: 'the buoy: keel, float and mast stop a bullet, the air under the float, between the legs and beside the mast does not',
      pass: [[0.35, 0.4, 2, 0, -1], [2, 0.4, -0.35, -1, 0], [0.36, 1.4, 2, 0, -1], [0, 1.38, 2, 0, -1], [2, 1.38, 0.05, -1, 0], [0.36, PLAYER.eye, 2, 0, -1], [2, PLAYER.eye, -0.36, -1, 0], [-0.36, 2, -2, 0, 1], [0.3, 2.55, 2, 0, -1]],
      stop: [[0.2, PLAYER.crouchEye, 2, 0, -1, 1.52, true], [2, PLAYER.crouchEye, 0.1, -1, 0, 1.52, true], [0.1, PLAYER.eye, 2, 0, -1, 1.76, true], [2, 2, 0.1, -1, 0, 1.8, true],
        [0.05, 0.4, 2, 0, -1, 1.84, false], [0.2, 1.38, 2, 0, -1, 1.76, false]],
      down: [0.42, 0, 1.28], inside: [0.3, 0] },
  };
  for (const [model, o] of Object.entries(OPEN)) {
    if (!PROP_DEFS[model].parts) { bad(`${model} names no parts: it is one closed box`); continue; }
    for (const yaw of [0, 10, 90, 217]) {
      const cs = Math.cos(yaw * D), sn = Math.sin(yaw * D), at = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs], where = `${model} turned ${yaw}°: `;
      const w = new World(levelColliders({ solids: [{ c: [0, -0.5, 0], h: [12, 0.5, 12] }], props: [{ model, x: 0, y: 0, z: 0, yaw: yaw * D }] }));
      const ray = ([lx, y, lz, ldx, ldz], kind) => { const [x, z] = at(lx, lz), [dx, dz] = at(ldx, ldz); return w.raycast(x, y, z, dx, 0, dz, 5, kind); };
      for (const r of o.pass) for (const kind of ['bullet', 'sight']) { const h = ray(r, kind); if (h) bad(where + `a ${kind === 'bullet' ? 'bullet' : 'look'} from ${r[0]}, ${r[2]} at ${r[1]} m up ends after ${h.t.toFixed(2)} m, where the picture shows air`); }
      for (const r of o.stop) {
        const h = ray(r, 'bullet'), look = ray(r, 'sight');
        if (!h || Math.abs(h.t - r[5]) > 0.03) bad(where + `a bullet from ${r[0]}, ${r[2]} at ${r[1]} m up ${h ? 'ends after ' + h.t.toFixed(2) : 'goes through'}, not after ${r[5]} m`);
        if (!!look !== r[6]) bad(where + `a look from ${r[0]}, ${r[2]} at ${r[1]} m up ${look ? 'ends on what hides nobody' : 'goes through what is closed'}`);
      }
      const [dx, dz] = at(o.down[0], o.down[1]), down = w.raycast(dx, 3, dz, 0, -1, 0, 4, 'bullet');
      if (!down || Math.abs(down.t - (3 - o.down[2])) > 0.02) bad(where + `a bullet from above ends ${down ? (3 - down.t).toFixed(2) : 'nowhere'}, not ${o.down[2]} m up`);
      const [ix, iz] = at(...o.inside), top = w.floorAt(ix, 3.2, iz, 4);
      if (!w.blocked(ix, 0.02, iz, PLAYER.height) || top === null || Math.abs(top - o.top) > 0.02) bad(where + `a soldier can be inside it, or its top is no floor at ${o.top} m (${top})`);
    }
    said.push(o.what);
  }
  for (const m of said) console.log('  ' + m);
}
// ---- a level of several floors (docs/sdlc/highrise-level/spec.md): the plan, the stairs, the bots, the edge, the bases
// What the spec asks of each such level: the ways between each two floors, the openings in all, the share of the floor each storey has.
// wide: between each two of the storeys one way is at least this wide, m, as bots walk it, and seen along: a way to fight on, not a pipe.
// closed: nobody leaves the map over a floor's rim. ramp: of the bots' kills, the least that have the shooter or the one hit on a wide way.
// open: how open each storey is at the least: the mean free line along it at chest height, m (scripts/storeys.mjs). Stacks and walls shorten it.
// share: one number for every storey, or one for each. time: the share of the bots' time each storey has at the least (0.15
// where none is given); some: floors the bots only have to come to. walks: false where the bases lie on different floors and
// the walk to the middle of one of them says nothing: the eighty matches judge the bases. fall: the rim is open (not closed);
// whoever leaves over it is down by a fall and it is nobody's point, tried at the cell nearest [x, z] going [dx, dz].
const STOREY_NEEDS = {
  highrise: { ways: [5, 5, 2], openings: 6, share: 0.25, storeys: 3, players: 18, wide: 3.5, closed: true, ramp: 1, open: 8 },
  topside: { ways: [5, 2], openings: 4, share: [0.3, 0.4], storeys: 2, players: 10, time: 0.2, some: [2], walks: false, fall: { at: [16, 17.5], dir: [0, 1] } },      // docs/sdlc/topside-level/spec.md
};
for (const level of Object.values(LEVELS)) {
  const need = STOREY_NEEDS[level.id]; if (!level.floors || !need) continue;
  console.log('\n' + level.name + ': floors, ways, openings, the edge and the bases');
  const bad = (m) => fail(level.name + ': ' + m), facts = storeyFacts(level), F = level.floors;
  for (const line of storeyLines(level, facts)) console.log('  ' + line.trim());
  // the plan
  facts.between.forEach((p, i) => { if (p.ways.length < need.ways[i]) bad(p.ways.length + ' ways between the floors at ' + p.from + ' m and ' + p.to + ' m: ' + need.ways[i] + ' is the least'); });
  const openings = facts.between.reduce((n, p) => n + p.openings.length, 0); if (openings < need.openings) bad(openings + ' openings: ' + need.openings + ' is the least');
  facts.floors.slice(0, need.storeys).forEach((s, i) => { const least = Array.isArray(need.share) ? need.share[i] : need.share; if (s.share < least) bad('the floor at ' + s.y + ' m has ' + Math.round(s.share * 100) + '% of the floor: ' + least * 100 + '% is the least'); });
  if (need.open) for (const s of facts.floors.slice(0, need.storeys)) if (s.sees < need.open) bad('the floor at ' + s.y + ' m is too closed: a free line of ' + s.sees.toFixed(1) + ' m on average, ' + need.open + ' m is the least');
  if (facts.edgy.length) bad(facts.edgy.length + ' spawn points within 2 m of a fall that kills');
  if (facts.seen.length) bad(facts.seen.length + ' pairs of spawn points of the two sides see each other');
  // the stairs
  const blind = facts.between.flatMap((p) => p.ways.filter((w) => !w.sees)); if (blind.length) bad(blind.length + ' stairs whose head does not see its foot');
  const wideWays = facts.between.flatMap((p) => p.ways.filter((w) => w.wide >= (need.wide || Infinity)).map((w) => ({ ...w, a: p.from, b: p.to })));
  if (need.wide) facts.between.slice(0, need.storeys - 1).forEach((p) => { if (!p.ways.some((w) => w.wide >= need.wide && w.sees)) bad('no way ' + need.wide + ' m wide or more between the floors at ' + p.from + ' m and ' + p.to + ' m: the widest is ' + Math.max(0, ...p.ways.map((w) => w.wide)).toFixed(1) + ' m'); });
  const onWide = (e) => wideWays.some((w) => e.y > w.a + 0.3 && e.y < w.b - 0.3 && e.x >= w.box.x0 && e.x <= w.box.x1 && e.z >= w.box.z0 && e.z <= w.box.z1);
  // the walks
  if (need.walks !== false && Math.abs(facts.walks[0] - facts.walks[1]) > 2) bad('to the middle of the middle floor BLUE runs ' + facts.walks[0].toFixed(1) + ' s and RED ' + facts.walks[1].toFixed(1) + ' s: more than 2 s apart');

  // the bots: ten minutes of deathmatch, bots alone
  { const back = seeded(20261209), kills = [], floorT = F.map(() => 0), still = new Map(); let total = 0, worst = 0, between = 0, ramp = 0;
    const m = new GameSim({ level: level.id, mode: 'dm', fill: need.players, skill: 'normal', scoreLimit: 1e9 }, { send() {}, broadcast: (msg) => { if (msg.t === 'kill') kills.push(msg); } });
    m.balanceBots(0);
    for (let k = 0; k < 20 * 600; k++) {
      m.tick(TICK);
      while (kills.length) { const q = kills.shift(), v = m.ents.get(q.id), by = m.ents.get(q.by); if (v && by && by !== v) { total++; if (Math.abs(by.y - v.y) >= 2) between++; if (onWide(v) || onWide(by)) ramp++; } }      // between floors: half a storey apart or more
      for (const e of m.ents.values()) {
        if (!e.alive || e.ai.visible) still.delete(e.id);      // standing where it stands to shoot at someone is not standing still
        if (!e.alive) continue;
        let f = 0; for (let i = 1; i < F.length; i++) if (Math.abs(e.y - F[i]) < Math.abs(e.y - F[f])) f = i;
        floorT[f] += TICK;
        const s = still.get(e.id);
        if (e.ai.visible) continue;
        if (!s || Math.hypot(e.x - s.x, e.z - s.z) > 0.5) still.set(e.id, { x: e.x, z: e.z, t: m.time }); else worst = Math.max(worst, m.time - s.t);
      }
    }
    back();
    const all = floorT.reduce((a, b) => a + b, 0), shares = floorT.map((v) => v / all);
    console.log('  bots, ' + need.players + ' of them for ten minutes: ' + total + ' kills, ' + between + ' of them between floors, ' + ramp + ' with the shooter or the one hit on a wide way; their time by floor ' + shares.map((v, i) => F[i] + ' m ' + Math.round(v * 100) + '%').join(', ') + '; the longest anyone stood still with nobody in sight ' + worst.toFixed(1) + ' s');
    if (total <= need.players) bad(total + ' kills in ten minutes with ' + need.players + ' bots');
    for (let i = 0; i < need.storeys; i++) if (shares[i] < (need.time ?? 0.15)) bad('bots spend ' + Math.round(shares[i] * 100) + '% of their time on the floor at ' + F[i] + ' m: ' + (need.time ?? 0.15) * 100 + '% is the least');
    for (const i of need.some || []) if (!(floorT[i] > 0)) bad('no bot came to the floor at ' + F[i] + ' m in ten minutes');
    // One match is one throw: six seeds give 9 to 15 in 100 on Highrise, 12 on average, before the weapons model and
    // after it (2026-12-14), so one match is held to 1 in 14. It was 1 in 8 while the floors were closed in, and 1 in 10
    // after they were opened (D-149), a bar one seed in six fell under.
    if (between * 14 < total) bad(between + ' of ' + total + ' kills are between floors: 1 in 14 is the least');
    if (need.ramp && ramp < need.ramp) bad(ramp + ' kills on a wide way in ten minutes: ' + need.ramp + ' is the least');
    if (worst > 10) bad('a bot stood still for ' + worst.toFixed(1) + ' s with nobody in sight'); }

  // the rim: nobody leaves the map. At every face of every floor, and of the deck, a soldier who runs outwards and jumps
  // all the way is alive afterwards and stands no lower than the lowest floor: a net stands there. (A drop inside,
  // from one floor to the next, is no way out.)
  // Where the rim is open (need.fall) it is the other way round: who leaves is down by a fall, at once and as nobody's
  // point, and nobody is left alive below the lowest floor.
  { const said = [], s = new GameSim({ level: level.id, mode: 'dm', fill: 1 }, { send() {}, broadcast: (m) => { if (m.t === 'kill') said.push(m); } }); s.addPlayer(1, 'T'); const e = s.ents.get(1), out = [], odd = []; let fell = 0;
    const cells = s.nav.open.map((k) => s.nav.center(k));
    const run = (c, dx, dz) => {
      const pos = { x: c.x, y: c.y + 0.02, z: c.z }, vel = { x: 0, y: 0, z: 0 }; let g = true; e.alive = true; e.hp = 100; e.x = c.x; e.y = pos.y; e.z = c.z;
      for (let k = 0; k < 5 * 60 && e.alive; k++) {
        const go = k < 3 * 60 ? 4.6 : 0; vel.x = dx * go; vel.z = dz * go; if (g && go) vel.y = 6.6; vel.y -= 20 / 60;
        g = s.world.moveCharacter(pos, vel, 1 / 60, PLAYER.height, g).grounded; s.handle(1, { t: 'st', p: [pos.x, pos.y, pos.z], yw: 0, pt: 0, f: 0, w: 'carbine' }); if (k % 3 === 0) s.tick(TICK);
      }
      const where = `from (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) at ${c.y.toFixed(0)} m towards ${dx ? (dx > 0 ? 'east' : 'west') : dz > 0 ? 'south' : 'north'}`, last = said.pop(); said.length = 0;
      if (!e.alive || pos.y < F[0] - 0.5) out.push(where);
      if (!e.alive && last && last.w === 'fall' && last.by === e.id && last.k === 0) fell++; else if (!e.alive || pos.y < F[0] - 0.5) odd.push(where + (e.alive ? ': alive below the lowest floor' : ': down, and not by a fall that is nobody\'s point'));
      return !e.alive;
    };
    let walks = 0;
    for (const fy of F) {
      const on = cells.filter((c) => Math.abs(c.y - fy) <= 0.3); if (!on.length) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const far = (c) => c.x * dx + c.z * dz, most = Math.max(...on.map(far)), rim = on.filter((c) => most - far(c) < 0.6).sort((p, q) => (dx ? p.z - q.z : p.x - q.x));
        for (const c of new Set([rim[0], rim[Math.floor(rim.length / 4)], rim[Math.floor(rim.length / 2)], rim[Math.floor(rim.length * 3 / 4)], rim[rim.length - 1]])) { run(c, dx, dz); walks++; }
      }
    }
    if (need.fall) {
      const [fx, fz] = need.fall.at, [dx, dz] = need.fall.dir, low = cells.filter((c) => Math.abs(c.y - F[0]) <= 0.3), c = low.reduce((b, q) => (Math.hypot(q.x - fx, q.z - fz) < Math.hypot(b.x - fx, b.z - fz) ? q : b)), before = out.length;
      const down = run(c, dx, dz); walks++; out.length = before;      // this one is meant to leave
      const points = [...s.ents.values()].reduce((n, q) => n + q.kills, 0);
      console.log('  the rim, open: ' + walks + ' runs outwards with jumps, from every face of every floor and off the open edge at (' + c.x.toFixed(1) + ', ' + c.z.toFixed(1) + '): ' + fell + ' down by a fall, ' + points + ' points given for them, ' + odd.length + ' that end otherwise' + (odd.length ? ': ' + odd.slice(0, 4).join('; ') : ''));
      if (!down) bad('a soldier who walks off the open edge at (' + c.x.toFixed(1) + ', ' + c.z.toFixed(1) + ') is not down');
      if (odd.length) bad(odd.length + ' runs over the rim end otherwise than down by a fall: ' + odd.slice(0, 4).join('; '));
      if (points) bad(points + ' points given for falls');
    } else console.log('  the rim: ' + walks + ' runs outwards with jumps, from every face of every floor: ' + (out.length ? out.length + ' leave the map: ' + out.slice(0, 4).join('; ') : 'nobody leaves the map'));
    if (need.closed && out.length) bad(out.length + ' places where a soldier who runs and jumps outwards leaves the map: ' + out.slice(0, 4).join('; ')); }

  // the bases: eighty matches of capture the flag, bots alone. BLUE starts every one of them at the lower base.
  // Eighty, because twenty tell too little: four twenties on one plan gave the lower base 58, 62, 40 and 49% of the
  // captures (53% of 211 together), and a mark of 40 to 60% on twenty failed or passed by the luck of the seed.
  { const caps = [0, 0, 0], MATCHES = 80; let dry = 0, unfinished = 0;
    for (let i = 0; i < MATCHES; i++) {
      const back = seeded(20261210 + i * 7919); let takes = 0;
      const s = new GameSim({ level: level.id, mode: 'ctf', fill: need.players, skill: 'normal' }, { send() {}, broadcast: (msg) => { if (msg.t === 'flag' && msg.ev === 'take') takes++; } });
      s.balanceBots(0);
      for (let k = 0; k < 20 * 600 && s.phase === 'play'; k++) s.tick(TICK);
      back(); caps[1] += s.teamScore[1]; caps[2] += s.teamScore[2]; if (!takes) dry++; if (s.phase === 'play') unfinished++;
    }
    const all = caps[1] + caps[2], low = all ? caps[1] / all : 0;
    console.log('  capture the flag, ' + MATCHES + ' matches of ' + need.players + ' bots: the lower base took ' + caps[1] + ' of ' + all + ' captures (' + Math.round(low * 100) + '%), the upper ' + caps[2] + '; ' + unfinished + ' matches ran their ten minutes out');
    if (low < 0.4 || low > 0.6) bad('the lower base took ' + Math.round(low * 100) + '% of the captures: 40% to 60% is the mark');
    if (dry) bad(dry + ' matches of capture the flag saw no flag taken'); }
}
// ---- dangerous goods (docs/sdlc/dangerous-goods/spec.md, Acceptance 1): the option, a hazard's strength, the hiss, the
// blast, cover, a chain, gone and back, what is refused, joining; then ten minutes of bots on each level with it on
console.log('\nDangerous goods: hazards that go off when shot, in a match opened with the option');
{
  const bad = (m) => fail('dangerous goods: ' + m), said = [];
  /** A flat yard of 120 x 80 m with what a case needs standing on it: build(kit) puts it there. */
  const yard = (build) => {
    const K = createKit(); K.box(-60, -40, 60, 40, -1, 0, 'ground'); build(K);
    const far = [K.spawn(-56, -36, 135), K.spawn(-56, 36, 45), K.spawn(56, -36, 225), K.spawn(56, 36, 315)];
    LEVELS.__goods = { id: '__goods', name: 'A yard of dangerous goods', bounds: { minX: -60, maxX: 60, minZ: -40, maxZ: 40, groundY: 0 }, ...K.L, env: {}, spawns: { dm: far, team1: far.slice(0, 2), team2: far.slice(2) } };
  };
  /** A match on the yard with players 1 to n and no bots; log: what the sim said of hazards, of damage, of kills and of shots refused. */
  const game = (n, opts = {}) => {
    const log = { goods: [], dmg: [], kill: [], odd: [], hi: {} };
    const s = new GameSim({ level: '__goods', mode: 'dm', fill: 0, scoreLimit: 1e9, timeLimit: 1e9, goods: true, ...opts }, {
      send: (id, m) => { if (m.t === 'hi') log.hi[id] = m; if (m.t === 'dmg' && m.id === id) log.dmg.push(m); },
      broadcast: (m) => { if (m.t === 'goods') log.goods.push({ ...m, at: s.time, to: [...s.ents.keys()] }); if (m.t === 'kill') log.kill.push(m); },
      odd: (kind, e, m, t) => log.odd.push(kind + (t?.kind ? ' ' + t.k : '')),
    });
    for (let i = 1; i <= n; i++) s.addPlayer(i, 'P' + i);
    return { s, log, H: s.goods?.list, P: (id) => s.ents.get(id) };
  };
  const put = (s, id, x, z, flags = 0) => { const e = s.ents.get(id); e.x = x; e.y = 0; e.z = z; e.flags = flags; e.alive = true; e.hp = 100; };
  const go = (s, secs) => { for (let k = 0; k < Math.round(secs / TICK); k++) s.tick(TICK); };
  /** Player id fires weapon w and says the shot's pellets ended on hazard k (pellets of them), at its middle or at `end`. */
  const shoot = (s, id, k, w = 'carbine', pellets = 1, end = null) => {
    const e = s.ents.get(id), c = end || levelHazards(s.level)[k]?.c || [0, 0, 0];
    s.handle(id, { t: 'fire', w, o: [e.x, e.y + PLAYER.eye, e.z], e: Array.from({ length: WEAPONS[w].pellets || 1 }, () => c), hits: [], g: Array.from({ length: pellets }, (_, p) => [k, p]) });
  };
  const blasts = (log, k) => log.goods.filter((m) => m.ev === 'blast' && (k === undefined || m.k === k));
  /** Metres on the plan at which a soldier's chest is d m from the middle of a hazard that stands on the ground. */
  const planFor = (h, d) => Math.sqrt(d * d - (1.2 - h.y) ** 2);
  try {
    // off is off: 50 rounds into a cylinder, in a match opened without the option
    { yard((K) => K.prop('propane_tank', 0, 0));
      const { s, log } = game(2, { goods: false }), was = JSON.stringify(s.ents.get(1).odd);
      put(s, 1, 8, 0); put(s, 2, 1, 1);
      for (let i = 0; i < 50; i++) { shoot(s, 1, 0); go(s, 0.1); }
      const stops = s.world.raycast(8, 0.3, 0, -1, 0, 0, 20, 'bullet');
      if (s.goods || log.goods.length || log.hi[1].goods !== undefined || log.hi[1].opts.goods || s.status().goods) bad('a match opened without the option keeps hazards, or says it has them');
      if (!stops || Math.abs(stops.t - 7.83) > 0.01 || stops.hazard !== -1 || s.world.boxes.some((b) => b.hazard !== -1)) bad('without the option the cylinder is not the plain solid it was');
      if (s.ents.get(2).hp !== 100 || log.dmg.length || JSON.stringify(s.ents.get(1).odd) !== was) bad('without the option 50 rounds into a cylinder hurt someone or were counted as odd');
      if (new GameSim({ mode: 'campaign', goods: true }, { send() {}, broadcast() {} }).goods || new GameSim({ mode: 'campaign', level: 'range', goods: true }, { send() {}, broadcast() {} }).goods) bad('a mission or the training range was opened with the option');
      said.push('off is off: 50 rounds into a cylinder give no hiss and no blast, and it stays the solid it was; a mission and the training range never have the option'); }

    // strength: 40. Two rounds of the carbine, the machine gun or the pistol, one of the marksman's rifle, three pellets of the shotgun
    { yard((K) => { for (let i = 0; i < 6; i++) K.prop('propane_tank', -50 + i * 20, 0); });
      const { s, H } = game(1), state = () => H.map((h) => h.at).join('');
      const at = (k) => put(s, 1, H[k].x + 9, 0);
      at(0); shoot(s, 1, 0, 'carbine'); const one = H[0].at === THERE && H[0].left === GOODS.strength - WEAPONS.carbine.dmg; shoot(s, 1, 0, 'carbine'); const two = H[0].at === HISS;
      if (!one || !two) bad('the carbine: after one round the cylinder ' + (one ? 'stands' : 'is broken') + ', after two it ' + (two ? 'hisses' : 'does not'));
      go(s, 2); at(1); shoot(s, 1, 1, 'marksman'); if (H[1].at !== HISS) bad('one round of the marksman\'s rifle does not break a cylinder');
      go(s, 2); at(2); shoot(s, 1, 2, 'pistol'); const p1 = H[2].at === THERE; shoot(s, 1, 2, 'pistol'); if (!p1 || H[2].at !== HISS) bad('the pistol does not break a cylinder with its second round');
      go(s, 2); at(3); shoot(s, 1, 3, 'lmg'); const l1 = H[3].at === THERE; shoot(s, 1, 3, 'lmg'); if (!l1 || H[3].at !== HISS) bad('the machine gun does not break a cylinder with its second round');
      go(s, 2); at(4); shoot(s, 1, 4, 'shotgun', 2); if (H[4].at !== THERE) bad('two pellets of the shotgun break a cylinder');
      go(s, 2); at(5); shoot(s, 1, 5, 'shotgun', 3); if (H[5].at !== HISS) bad('three pellets of the shotgun do not break a cylinder');
      go(s, 30); if (H[4].left !== GOODS.strength - 2 * WEAPONS.shotgun.dmg) bad('a hazard\'s damage did not stay: after 30 s it has ' + H[4].left + ' of its strength');
      // from the far end of a weapon's reach a round does what it does close by
      go(s, 2); put(s, 1, H[4].x, 39); const farOff = Math.hypot(39, PLAYER.eye); shoot(s, 1, 4, 'shotgun', 1); if (H[4].at !== HISS) bad('a third pellet from ' + farOff.toFixed(0) + ' m did not break the cylinder two had hurt (' + state() + ')');
      said.push('strength ' + GOODS.strength + ': the second round of the carbine, the machine gun and the pistol breaks a cylinder, the first of the marksman\'s rifle, the third pellet of the shotgun, near or far; damage stays'); }

    // once: the blast comes 0.7 s after the breaking hit and once, whatever happens during the hiss
    { yard((K) => { K.prop('propane_tank', 0, 0); K.prop('propane_tank', 1.5, 0); K.prop('propane_tank', 0, 30); });
      const { s, log, H } = game(2); put(s, 1, 0, -10); put(s, 2, 0, 10);
      const t0 = s.time; shoot(s, 1, 0, 'marksman');
      go(s, 0.1); shoot(s, 1, 0, 'carbine'); shoot(s, 1, 0, 'carbine'); shoot(s, 2, 0, 'carbine'); shoot(s, 2, 0, 'carbine');      // more hits during the hiss, of both
      go(s, 0.2); const t1 = s.time; put(s, 2, 1.5, 10); shoot(s, 2, 1, 'marksman'); const until = H[1].until;      // the second cylinder is broken by the other player, 0.3 s later
      go(s, 5);
      const b0 = blasts(log, 0), b1 = blasts(log, 1), hiss = log.goods.filter((m) => m.ev === 'hiss');
      if (b0.length !== 1 || Math.abs(b0[0].at - t0 - GOODS.hiss) > TICK + 1e-6 || b0[0].by !== 1) bad('the first cylinder went off ' + b0.length + ' times' + (b0[0] ? ', ' + (b0[0].at - t0).toFixed(2) + ' s after the hit that broke it, to the account of ' + b0[0].by : ''));
      if (b1.length !== 1 || Math.abs(b1[0].at - t1 - GOODS.hiss) > TICK + 1e-6 || b1[0].by !== 2 || H[1].at !== GONE || until !== t1 + GOODS.hiss) bad('a blast that reached a hissing cylinder changed it: it went off ' + b1.length + ' times' + (b1[0] ? ', ' + (b1[0].at - t1).toFixed(2) + ' s after its own hit, to the account of ' + b1[0].by : ''));
      if (hiss.length !== 2) bad(hiss.length + ' hisses were said for two cylinders');
      put(s, 1, 0, 20); put(s, 2, 0, 40); shoot(s, 1, 2, 'marksman'); shoot(s, 2, 2, 'marksman'); go(s, 2);      // two shooters in the same tick
      const b2 = blasts(log, 2);
      if (b2.length !== 1 || b2[0].by !== 1 || log.goods.filter((m) => m.ev === 'hiss' && m.k === 2).length !== 1) bad('two shooters in one tick: the cylinder went off ' + b2.length + ' times, to the account of ' + b2[0]?.by);
      said.push('once: the blast comes ' + GOODS.hiss + ' s after the breaking hit; hits during the hiss, a second blast and a second shooter in the same tick change nothing, the first has it'); }

    // the numbers, in the open; and a fuel can's
    { const D = [1, 3.5, 6.65, 9.8, 10.5], want = [100, 100, 50, 0, 0];
      yard((K) => { K.prop('propane_tank', 0, 0); K.prop('metal_jerrycan', 0, 25); });
      const { s, log, H, P } = game(6); put(s, 1, 20, 0);
      D.forEach((d, i) => { const r = planFor(H[0], d), a = i * 1.2566; put(s, i + 2, Math.sin(a) * r, Math.cos(a) * r); });
      shoot(s, 1, 0, 'marksman'); go(s, GOODS.hiss + 0.1);
      const hit = new Map(blasts(log, 0)[0]?.hit), got = D.map((d, i) => hit.get(i + 2) || 0), hp = D.map((d, i) => (P(i + 2).alive ? Math.round(P(i + 2).hp) : 0));
      if (got.join() !== want.join() || hp.join() !== want.map((v) => 100 - v).join()) bad('soldiers in the open at ' + D.join(', ') + ' m take ' + got.join(', ') + ' and are left with ' + hp.join(', '));
      const C = [2.1, 3.85, 5.6]; go(s, 4); for (let i = 2; i <= 6; i++) put(s, i, 50, 30); put(s, 1, 20, 25);
      C.forEach((d, i) => { const r = planFor(H[1], d); put(s, i + 2, r, 25); });
      const n0 = log.goods.length; shoot(s, 1, 1, 'marksman'); go(s, GOODS.hiss + 0.1);
      const canHit = new Map(log.goods.slice(n0).find((m) => m.ev === 'blast')?.hit), canGot = C.map((d, i) => canHit.get(i + 2) || 0);
      const can = s.world.boxes.find((b) => b.hazard === 1), stood = s.world.blocked(0, 0.02, 25, 1.8);
      if (canGot.join() !== '100,50,0' || KINDS.can.full !== 2.1 || KINDS.can.reach !== 5.6 || GOODS.full !== 3.5 || GOODS.reach !== 9.8) bad('a fuel can hurts soldiers at ' + C.join(', ') + ' m by ' + canGot.join(', '));
      if (can.solid || can.sight || stood) bad('a fuel can is in a soldier\'s way with the option on');
      said.push('the numbers: soldiers in the open at ' + D.join(', ') + ' m take ' + got.join(', ') + '; a fuel can gives ' + canGot.join(', ') + ' at ' + C.join(', ') + ' m'); }

    // cover: a solid between the middle and a soldier's chest and head stops it wholly
    { yard((K) => { K.prop('propane_tank', 0, 0); K.container(0, 2, 0, '#666'); K.box(1.9, -0.6, 2.3, 0.6, 0, 1, 'wood'); K.box(-2.3, -0.6, -1.9, 0.6, 0, 1, 'wood'); });
      const { s, log, P } = game(5); put(s, 1, 0, -20);
      put(s, 2, 0, 5.22); put(s, 3, -3.7, -3.7); put(s, 4, 3, 0, 1); put(s, 5, -3, 0);      // 2 m behind the container; as far off in the open; crouched behind a crate 1 m high; standing behind one
      shoot(s, 1, 0, 'marksman'); go(s, GOODS.hiss + 0.1);
      const hit = new Map(blasts(log, 0)[0]?.hit), got = [2, 3, 4, 5].map((id) => hit.get(id) || 0);
      if (got[0] !== 0 || !(got[1] > 30) || got[2] !== 0 || !(got[3] > 50) || P(2).hp !== 100 || P(4).hp !== 100) bad('cover: behind a container ' + got[0] + ', as far off in the open ' + got[1] + ', crouched behind a crate ' + got[2] + ', standing behind one ' + got[3]);
      said.push('cover: 2 m behind a container nothing (in the open at that distance ' + got[1] + '); crouched behind a crate 1 m high nothing, standing there ' + got[3]); }

    // everyone: the other side, the own side, the one who shot; the scores move only for an enemy killed
    { yard((K) => K.prop('propane_tank', 0, 0));
      const { s, log, P } = game(3, { mode: 'tdm' });      // 1 and 3 are BLUE, 2 is RED
      put(s, 1, 2, 0); put(s, 2, 0, 2); put(s, 3, -2, 0);
      shoot(s, 1, 0, 'marksman'); go(s, GOODS.hiss + 0.1);
      const by = (id) => log.kill.find((m) => m.id === id), dead = [1, 2, 3].every((id) => !P(id).alive);
      if (P(1).team !== 1 || P(3).team !== 1 || P(2).team !== 2) bad('the three are not two of BLUE and one of RED');
      if (!dead || by(2)?.by !== 1 || by(2)?.w !== 'blast' || by(1)?.by !== 1 || by(3)?.by !== 3) bad('a blast with the shooter, a teammate and an enemy inside its reach: ' + (dead ? 'all are down' : 'not all are down') + '; the kills say ' + log.kill.map((m) => m.id + ' by ' + m.by + ' (' + m.w + ')').join(', '));
      if (P(1).kills !== 1 || P(3).kills !== 0 || s.teamScore.join() !== '0,1,0') bad('the scores after it: the shooter has ' + P(1).kills + ' kills, the sides ' + s.teamScore.slice(1).join(' : '));
      said.push('everyone: the shooter, a teammate and an enemy inside the reach go down; the kill feed says "blast", and only the enemy counts'); }

    // a chain: five cylinders 0.75 m apart, all of it to the first shooter's account; a wall between two stops it
    { yard((K) => { for (let i = 0; i < 5; i++) K.prop('propane_tank', i * 0.75, 0); K.prop('propane_tank', 0, 20); K.prop('propane_tank', 0, 22); K.box(-2, 20.9, 2, 21.1, 0, 2, 'wall'); });
      const { s, log, H, P } = game(2); put(s, 1, -10, 0); put(s, 2, 11, 0);      // the other player stands 8 m beyond the last of the row, out of the first one's reach
      const t0 = s.time; shoot(s, 1, 0, 'marksman'); go(s, 3);
      const each = [0, 1, 2, 3, 4].map((k) => blasts(log, k)), last = Math.max(...each.map((b) => b[0]?.at ?? 1e9)) - t0;
      if (each.some((b) => b.length !== 1) || last > 1.2 + 1e-6 || each.some((b) => b[0].by !== 1)) bad('a row of five: they went off ' + each.map((b) => b.length).join(', ') + ' times, the last ' + last.toFixed(2) + ' s after the hit that broke the first');
      const hurt = log.dmg.filter((m) => m.id === 2);
      if (!hurt.length || hurt.some((m) => m.by !== 1) || P(2).hp >= 100) bad('a soldier in reach of the last of the row only: hurt ' + hurt.length + ' times, to the account of ' + hurt.map((m) => m.by).join());
      put(s, 1, 0, 10); shoot(s, 1, 5, 'marksman'); go(s, 3);
      if (H[5].at !== GONE || H[6].at !== THERE || H[6].left !== GOODS.strength) bad('a cylinder behind a wall 2 m from one that went off ' + (H[6].at === THERE ? 'was hurt' : 'went off too'));
      said.push('a chain: five cylinders 0.75 m apart go off once each, the last ' + last.toFixed(2) + ' s after the hit that broke the first, all to the first shooter\'s account; a wall between two stops it'); }

    // gone and back
    { yard((K) => K.prop('propane_tank', 0, 0));
      const { s, log, H, P } = game(1), h = H[0], there = () => s.world.blocked(0, 0.02, 0, 1.8) && !!s.world.raycast(10, 0.3, 0, -1, 0, 0, 20, 'bullet');
      put(s, 1, 20, 0); const was = there(); shoot(s, 1, 0, 'marksman'); go(s, 1);
      const through = !s.world.raycast(10, 0.3, 0, -1, 0, 0, 20, 'bullet') && s.world.los(10, 0.3, 0, -10, 0.3, 0), stands = !s.world.blocked(0, 0.02, 0, 1.8), t1 = blasts(log, 0)[0].at;
      if (!was || h.at !== GONE || !through || !stands) bad('after the blast the cylinder ' + (through ? '' : 'still stops a shot ') + (stands ? '' : 'is still in a soldier\'s way'));
      go(s, GOODS.back + 2); const back = log.goods.find((m) => m.ev === 'back');
      if (!back || Math.abs(back.at - t1 - GOODS.back) > TICK + 1e-6 || h.at !== THERE || h.left !== GOODS.strength || !there()) bad('with nobody near, the cylinder is back ' + (back ? (back.at - t1).toFixed(2) + ' s after its blast' : 'never') + (there() ? '' : ', and is no solid'));
      shoot(s, 1, 0, 'marksman'); go(s, 1); put(s, 1, 10, 0); go(s, 120);      // again, with someone 10 m from the place
      const held = h.at === GONE && log.goods.filter((m) => m.ev === 'back').length === 1;
      put(s, 1, 20, 0); go(s, 1);
      if (!held || h.at !== THERE || P(1).hp !== 100) bad('with someone within ' + GOODS.clear + ' m: ' + (held ? 'still gone after 120 s' : 'it came back beside them') + '; a second after they left it is ' + (h.at === THERE ? 'back' : 'still gone'));
      shoot(s, 1, 0, 'marksman'); go(s, 1); const gone = h.at === GONE; s.restart(); const fresh = h.at === THERE && there() && log.goods.at(-1).ev === 'reset';
      put(s, 1, 20, 0); go(s, 3); shoot(s, 1, 0, 'marksman'); go(s, 0.3); const hissing = h.at === HISS, n = blasts(log).length; s.restart(); go(s, 3);
      if (!gone || !fresh || !hissing || h.at !== THERE || blasts(log).length !== n) bad('a new match: a hazard that was gone is ' + (fresh ? 'back' : 'not back') + ', one that hissed ' + (blasts(log).length === n ? 'does not go off' : 'goes off in the new match'));
      said.push('gone and back: after the blast a shot passes through the place and a soldier stands in it; back after ' + GOODS.back + ' s, not while someone is within ' + GOODS.clear + ' m, within a second of their leaving, and at a new match'); }

    // refused: beyond the weapon's range, behind a wall, already gone, sooner than the weapon fires
    { yard((K) => { K.prop('propane_tank', -50, 0); K.prop('propane_tank', 20, 10); K.prop('propane_tank', 20, -20); K.prop('propane_tank', 0, 0); K.prop('propane_tank', 0, -10); K.box(15, 5, 25, 5.3, 0, 3, 'wall'); });
      const { s, log, H, P } = game(1), odd = () => log.odd.join(', '); put(s, 1, 20, 0);
      shoot(s, 1, 0, 'pistol'); shoot(s, 1, 0, 'pistol'); go(s, 1);      // 70 m off: the pistol reaches 55
      shoot(s, 1, 1, 'carbine'); shoot(s, 1, 1, 'carbine');              // behind the wall
      const kept = H[0].left === GOODS.strength && H[1].left === GOODS.strength && odd() === 'range 0, range 0, sight 1, sight 1';
      go(s, 3); shoot(s, 1, 2, 'marksman'); go(s, 3); const n = log.odd.length; shoot(s, 1, 2, 'carbine');      // gone
      const goneOdd = H[2].at === GONE && log.odd.slice(n).join() === 'gone 2';
      go(s, 3); shoot(s, 1, 3, 'marksman'); shoot(s, 1, 4, 'marksman');      // two rounds of the marksman's rifle in one tick
      const fast = H[3].at === HISS && H[4].at === THERE && H[4].left === GOODS.strength && log.odd.at(-1) === 'dropped';
      go(s, 1); shoot(s, 1, 99, 'carbine'); s.handle(1, { t: 'fire', w: 'carbine', o: [20, PLAYER.eye, 0], e: [[0, 0, 0]], hits: [], g: 'x' }); s.handle(1, { t: 'fire', w: 'carbine', o: [20, PLAYER.eye, 0], e: [], hits: [], g: [[4], null, [4, 7]] });      // nonsense does no harm
      go(s, 2);
      const o = P(1).odd;
      if (!kept || !goneOdd || !fast || blasts(log).length !== 2 || o.range !== 2 || o.sight !== 2 || o.gone !== 1 || o.dropped !== 1) bad('claims that cannot be: out of range and behind a wall ' + (kept ? 'refused' : 'NOT refused') + ', gone ' + (goneOdd ? 'refused' : 'NOT refused') + ', faster than the weapon ' + (fast ? 'refused' : 'NOT refused') + '; said as odd: ' + odd() + '; counted: ' + JSON.stringify(o));
      if (H[4].at !== THERE || H[4].left !== GOODS.strength - WEAPONS.carbine.dmg) bad('a claim with no pellet named did not count as one round on the hazard it named, or nonsense did harm (' + H[4].left + ' left)');
      said.push('refused, changing nothing, each with a line for the server\'s log: a hazard out of the weapon\'s range, behind a wall from the shooter\'s eye, already gone, or shot sooner than the weapon fires'); }

    // joining while one is gone and one hisses
    { yard((K) => { K.prop('propane_tank', 0, 0); K.prop('propane_tank', 30, 0); K.prop('propane_tank', -30, 0); });
      const { s, log } = game(1); put(s, 1, 15, 12);
      shoot(s, 1, 0, 'marksman'); go(s, 3); shoot(s, 1, 1, 'marksman'); go(s, 0.2);
      s.addPlayer(2, 'Late'); const told = log.hi[2].goods; go(s, 1);
      const saw = blasts(log, 1)[0];
      if (!told || told.length !== 3 || told[0] !== -1 || !(told[1] > 0.4 && told[1] <= 0.55) || told[2] !== 0 || !log.hi[2].opts.goods) bad('who joins while one hazard is gone and one hisses is told ' + JSON.stringify(told));
      if (!saw || !saw.to.includes(2) || !saw.to.includes(1)) bad('who joined during the hiss is not told of the blast with the others');
      said.push('joining: who comes while one is gone and one hisses is told so (' + JSON.stringify(told) + '), and of the blast when the others are'); }

    // a bot's bullet counts like a player's, whatever its skill
    { yard((K) => K.prop('propane_tank', 0, 0));
      const { s, log, H } = game(1, { skill: 'easy' }); put(s, 1, 30, 30);
      const bot = s.addBot({ weapon: 'carbine' }), o = [8, PLAYER.eye, 0], d = [H[0].x - o[0], H[0].y - o[1], H[0].z - o[2]], l = Math.hypot(...d), aim = d.map((v) => v / l);
      s.botFire(bot, o, aim, 0.55); const one = H[0].at === THERE; s.botFire(bot, o, aim, 0.55);
      if (!one || H[0].at !== HISS || H[0].by !== bot.id) bad('a bot\'s carbine: after one round on a cylinder it ' + (one ? 'stands' : 'is broken') + ', after two it ' + (H[0].at === HISS ? 'hisses' : 'does not'));
      go(s, 1); if (blasts(log, 0)[0]?.by !== bot.id) bad('a hazard a bot broke did not go off to its account');
      said.push('a bot\'s bullet that ends on a hazard counts like a player\'s'); }
  } finally { delete LEVELS.__goods; }
  // Breakers keeps its gas store: ten cylinders in two rows, the level's landmark and a chain
  { const gone = [], s = new GameSim({ level: 'breakers', mode: 'dm', fill: 0, scoreLimit: 1e9, timeLimit: 1e9, goods: true }, { send() {}, broadcast: (m) => { if (m.t === 'goods' && m.ev === 'blast') gone.push([m.k, s.time]); } });
    s.addPlayer(1, 'T'); const store = s.goods.list.filter((h) => h.kind === 'gas' && h.x > 43 && h.x < 50 && h.z > -37 && h.z < -31), t0 = s.time;
    if (store.length === 10) { s.goods.hit(store[0], s.ents.get(1), GOODS.strength); go(s, 1.25); }
    const all = store.length === 10 && store.every((h) => gone.filter(([k]) => k === h.k).length === 1), last = Math.max(0, ...gone.map(([, t]) => t - t0));
    if (!all || last > 1.2 + 1e-6) bad('the gas store of Breakers: ' + store.length + ' cylinders, ' + new Set(gone.map(([k]) => k)).size + ' went off, the last ' + last.toFixed(2) + ' s after the hit that broke the first');
    else said.push('the gas store of Breakers: ten cylinders, all gone ' + last.toFixed(2) + ' s after the hit that broke the first'); }
  for (const line of said) console.log('  ' + line);

  // ten minutes of bots on each match level with the option on, seeded: a hazard goes off only after a hiss and comes back
  // before it goes off again, nobody is hurt through a solid, and the bots still score
  for (const level of Object.values(LEVELS)) {
    if (!level.flags) continue;
    const rec = recommendedPlayers(level), hazards = levelHazards(level), where = level.name + ' with dangerous goods: ';
    const bare = new World(levelColliders(level, true), level.killY); for (const b of bare.boxes) if (b.hazard >= 0) bare.switchBox(b.i, false);      // the level without its hazards: what is cover whatever has gone off
    const state = hazards.map(() => THERE), n = { hiss: 0, blast: 0, back: 0, hurt: 0, kills: 0, byBlast: 0 }, back = seeded(20261211);
    const m = new GameSim({ level: level.id, mode: 'dm', fill: rec.max, skill: 'normal', scoreLimit: 1e9, goods: true }, { send() {}, broadcast: (x) => {
      if (x.t === 'kill') { n.kills++; if (x.w === 'blast') n.byBlast++; }
      if (x.t !== 'goods') return;
      const h = m.goods.list[x.k], was = state[x.k];
      if (x.ev === 'hiss') { n.hiss++; if (was !== THERE) bad(where + 'hazard ' + x.k + ' hisses while it is ' + (was === GONE ? 'gone' : 'hissing')); state[x.k] = HISS; }
      else if (x.ev === 'back') { n.back++; if (was !== GONE) bad(where + 'hazard ' + x.k + ' came back and was not gone'); state[x.k] = THERE; }
      else if (x.ev === 'blast') {
        n.blast++; if (was !== HISS) bad(where + 'hazard ' + x.k + ' went off ' + (was === GONE ? 'a second time without having come back' : 'without a hiss')); state[x.k] = GONE;
        if (!h.box.off) bad(where + 'hazard ' + x.k + ' went off and is still a solid');
        for (const [id, amt] of x.hit) {
          const t = m.ents.get(id), k = t.flags & 1 ? 0.74 : 1; n.hurt++;
          if (!bare.los(h.x, h.y, h.z, t.x, t.y + 1.2 * k, t.z, 'bullet') && !bare.los(h.x, h.y, h.z, t.x, t.y + 1.58 * k, t.z, 'bullet')) bad(where + t.name + ' was hurt through cover by hazard ' + x.k + ' at ' + m.time.toFixed(0) + ' s');
          if (amt !== blastAt(Math.hypot(t.x - h.x, t.y + 1.2 * k - h.y, t.z - h.z), h.full, h.reach) || amt < 1) bad(where + 'hazard ' + x.k + ' hurt ' + t.name + ' by ' + amt + ', which is not what its distance gives');
        }
      }
    } });
    m.addPlayer(1, 'T');
    if (m.goods.list.length !== hazards.length || m.goods.list.some((h) => !h.box)) bad(where + 'not every hazard has its box in the world');
    // a spawn point: every hazard that reaches it gone off at once leaves a soldier of full health alive there
    let worst = 0;
    for (const k of ['dm', 'team1', 'team2', 'base1', 'base2']) for (const p of level.spawns[k] || []) {
      const y = p.y || level.bounds.groundY || 0; let sum = 0;
      for (const h of m.goods.list) { const amt = blastAt(Math.hypot(p.x - h.x, y + 1.2 - h.y, p.z - h.z), h.full, h.reach); if (amt > 0 && (bare.los(h.x, h.y, h.z, p.x, y + 1.2, p.z, 'bullet') || bare.los(h.x, h.y, h.z, p.x, y + 1.58, p.z, 'bullet'))) sum += amt; }
      worst = Math.max(worst, sum);
      if (sum >= 100) bad(where + 'the hazards in reach of the spawn point at (' + p.x.toFixed(1) + ', ' + p.z.toFixed(1) + ') do ' + sum + ' together: whoever starts there can be killed before they move');
    }
    const floor = watchFloor(m), secs = hazards.length ? 600 : 30, r = run(m, secs, floor.tick);
    back();
    console.log('  ' + level.name + ', ' + rec.max + ' players for ' + secs + ' s: ' + hazards.length + ' hazards (all in reach of a spawn point do ' + worst + ' at the most), ' + n.hiss + ' broken, ' + n.blast + ' gone off, ' + n.back + ' back; ' + n.hurt + ' soldiers hurt by a blast, ' + n.byBlast + ' of ' + n.kills + ' kills by one; bots: ' + floor.say() + '; ' + r.ms.toFixed(2) + ' ms per tick');
    if (!(n.kills > rec.max * secs / 180) || !floor.ok) bad(where + n.kills + ' kills' + (floor.ok ? '' : ', ' + floor.why()));
    if (n.blast > n.hiss || n.back > n.blast) bad(where + n.hiss + ' broken, ' + n.blast + ' gone off, ' + n.back + ' back');
  }
}
console.log(process.exitCode ? '\nFAILED' : '\nall checks passed');
