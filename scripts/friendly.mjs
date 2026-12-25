// Friendly fire: who a round can hit, what a teammate's death costs, and that a match without the option is what it
// was (docs/sdlc/friendly-fire/spec.md; Acceptance 1 to 5, 7 and 9). No browser and no server: the sim alone.
//   node scripts/friendly.mjs        these checks alone, in a few seconds
//   node scripts/sim-test.mjs        runs them with all the others
// The count over thirty matches of bots (Acceptance 7) is scripts/friendly-count.mjs.
import { fileURLToPath } from 'node:url';
import { GameSim, TICK } from '../shared/sim.js';
import { canHit, ffSaid, MUZZLE } from '../shared/friendly.js';
import { WEAPONS, damageAt, weaponsOf, patternOf } from '../shared/weapons.js';
import { PLAYER } from '../shared/collision.js';
import { blast } from '../shared/blast.js';
import { LIVE } from '../shared/rounds.js';
import { GOODS } from '../shared/goods.js';
import { reached } from '../shared/blast.js';
import { mateInLine, mateInSights, LINE } from '../shared/bots.js';
import { seeded } from './floor.mjs';

const ZONES = [['head', 1.58], ['body', 1.15], ['legs', 0.5]];      // a part of the body, and a height a level round meets it at

/** 12 m of open floor in a straight line on the sim's level, clear for a round at every height of a soldier: { x, y, z, dx, dz }, or null. */
export function openLine(s) {
  const nav = s.nav, w = s.world;
  for (let n = 0; n < nav.open.length; n += 7) {
    const c = nav.center(nav.open[n]);
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const bx = c.x + dx * 12, bz = c.z + dz * 12;
      if (!nav.walkable(bx, bz, c.y) || !nav.clear(c.x, c.z, bx, bz, c.y)) continue;
      if ([0.3, 1.0, 1.7].every((h) => w.los(c.x, c.y + h, c.z, bx, c.y + h, bz, 'bullet'))) return { x: c.x, y: c.y + 0.02, z: c.z, dx, dz };
    }
  }
  return null;
}

/** Runs the checks. fail(text) is called for each that does not hold; returns one line for each thing that was held. */
export function friendlyChecks(fail) {
  const said = [], bad = (m) => fail('friendly fire: ' + m), back = seeded(20261218);
  /**
   * A match on Drydock without bots and three players: 1 and 3 on the first side, 2 on the second. s.told: what everyone
   * was told; s.to: what one player was told, as [id, message].
   */
  const game = (opts = {}) => {
    const told = [], to = [], s = new GameSim({ level: 'drydock', mode: 'tdm', fill: 0, ...opts }, { send: (id, m) => to.push([id, m]), broadcast: (m) => told.push(m) });
    s.told = told; s.to = to;
    s.addPlayer(1, 'Ann', undefined, 1); s.addPlayer(2, 'Cas', undefined, 2); s.addPlayer(3, 'Bo', undefined, 1);
    return s;
  };
  const P = (s, id) => s.ents.get(id), go = (s, secs) => { for (let k = 0; k < Math.round(secs / TICK); k++) s.tick(TICK); };
  const live = (s) => { let n = 0; while (s.rounds && s.rounds.stage !== LIVE && s.phase === 'play' && n++ < 400) s.tick(TICK); return !s.rounds || s.rounds.stage === LIVE; };
  /** Stands the three in one line: Ann, Bo 5 m ahead of her, Cas 10 m ahead. Everyone whole. Returns the line. */
  const stand = (s) => {
    const l = s.line ||= openLine(s); if (!l) return null;
    [[1, 0], [3, 5], [2, 10]].forEach(([id, at]) => { const e = P(s, id); e.x = l.x + l.dx * at; e.z = l.z + l.dz * at; e.y = l.y; e.vx = e.vy = e.vz = 0; e.flags = 0; e.hp = 100; e.alive = true; e.lastHurt = -99; e.weapon = 'carbine'; });
    return l;
  };
  const W = WEAPONS.carbine, at5 = (zone) => damageAt(W, 5, zone), at10 = (zone) => damageAt(W, 10, zone);

  // the rule itself: with the option every living soldier but the shooter; without it an enemy, as ever
  { const a = { id: 1, team: 1 }, mate = { id: 2, team: 1 }, foe = { id: 3, team: 2 }, lone = { id: 4, team: 0 }, other = { id: 5, team: 0 };
    const got = [canHit(false, a, mate), canHit(false, a, foe), canHit(false, a, a), canHit(false, lone, other), canHit(true, a, mate), canHit(true, a, foe), canHit(true, a, a), canHit(true, lone, other), canHit(true, lone, lone)].map(Number).join('');
    if (got !== '010111010') bad('who a round can hit reads ' + got + ' for 010111010');
    said.push('who a round can hit: an enemy; with the option a teammate too; never the one who fired'); }

  // the option belongs to the match: off unless asked for, said in the greeting and in what a room list shows
  { const off = game(), on = game({ ff: true }), dm = new GameSim({ level: 'drydock', mode: 'dm', fill: 0, ff: true }, { send() {}, broadcast() {} });
    const hi = (s) => s.to.find(([id, m]) => id === 1 && m.t === 'hi')[1];
    if (off.ff !== false || off.status().ff !== false || hi(off).opts.ff !== false) bad('a match that says nothing has the option: ' + JSON.stringify([off.ff, off.status().ff, hi(off).opts.ff]));
    if (on.ff !== true || on.status().ff !== true || hi(on).opts.ff !== true) bad('a match opened with the option does not say so: ' + JSON.stringify([on.ff, on.status().ff, hi(on).opts.ff]));
    if (dm.ff !== false || dm.status().ff !== false) bad('a deathmatch, which has no sides, took the option');
    if ([1, 2, 3].map((id) => P(on, id).team).join('') !== '121') bad('the three stand on sides ' + [1, 2, 3].map((id) => P(on, id).team).join(''));
    // what a page takes a greeting to say: on only where the match says so. A server of an older build says nothing
    const older = { ...hi(on), opts: { ...hi(on).opts } }; delete older.opts.ff;
    const read = [ffSaid(hi(on)), ffSaid(hi(off)), ffSaid(older), ffSaid({ t: 'hi' }), ffSaid({ opts: { ff: 1 } }), ffSaid({ opts: { ff: 'on' } }), ffSaid(null)].map(Number).join('');
    if (read !== '1000000') bad('a page reads the greetings as ' + read + ' for 1000000');
    said.push('the option is the match\'s: off unless asked for, told in the greeting and in the room\'s status; a deathmatch has none; a greeting that says nothing, as an older build\'s, is off'); }

  // three in a line, a player's round: what their page reports is judged
  for (const mode of ['tdm', 'ctf']) {
    for (const ff of [false, true]) for (const [zone] of ZONES) {
      const s = game({ mode, ff }); if (!stand(s)) { bad('no 12 m of open floor in a line on Drydock'); break; }
      const A = P(s, 1), B = P(s, 3), C = P(s, 2), eye = [A.x, A.y + PLAYER.eye, A.z], gone = A.odd.gone;
      s.handle(1, { t: 'fire', w: 'carbine', o: eye, e: [[B.x, B.y + 1.2, B.z]], hits: [[3, zone, 0]] });
      const want = ff ? 100 - at5(zone) : 100;
      if (B.hp !== want) bad(`${mode}, option ${ff ? 'on' : 'off'}: a player's round reported on a teammate's ${zone} at 5 m leaves him ${B.hp}, not ${want}`);
      if (!ff && A.odd.gone !== gone + 1) bad(`${mode}, option off: the refused hit on a teammate was not counted as odd`);
      if (ff && A.odd.gone !== gone) bad(`${mode}, option on: the hit on a teammate was counted as odd`);
      go(s, 0.5); stand(s);
      s.handle(1, { t: 'fire', w: 'carbine', o: eye, e: [[C.x, C.y + 1.2, C.z]], hits: [[2, zone, 0]] });
      if (C.hp !== 100 - at10(zone)) bad(`${mode}, option ${ff ? 'on' : 'off'}: a player's round on an enemy's ${zone} at 10 m leaves him ${C.hp}, not ${100 - at10(zone)}`);
      go(s, 0.5); stand(s);
      s.handle(1, { t: 'fire', w: 'carbine', o: eye, e: [[A.x, A.y + 1.2, A.z]], hits: [[1, zone, 0]] });
      if (A.hp !== 100) bad(`${mode}, option ${ff ? 'on' : 'off'}: a player hit themselves with a round`);
    }
  }
  said.push('a player\'s round: a hit on a teammate is refused and counted as odd without the option; with it he takes what an enemy would at 5 m, head, body and legs');

  // three in a line, a bot's round: it stops at the first soldier it meets
  for (const mode of ['tdm', 'ctf', 'sab']) {
    for (const ff of [false, true]) for (const [zone, h] of ZONES) {
      const s = game({ mode, ff }); if (!live(s) || !stand(s)) { bad(`${mode}: the three could not be stood in a line`); break; }
      const A = P(s, 1), B = P(s, 3), C = P(s, 2), l = s.line;
      s.botFire(A, [A.x, A.y + h, A.z], [l.dx, 0, l.dz], 1);
      const wantB = ff ? 100 - at5(zone) : 100, wantC = ff ? 100 : 100 - at10(zone);
      if (B.hp !== wantB || C.hp !== wantC || A.hp !== 100) bad(`${mode}, option ${ff ? 'on' : 'off'}: a level round at the height of the ${zone} leaves the shooter ${A.hp}, the teammate at 5 m ${B.hp} and the enemy at 10 m ${C.hp}, not 100, ${wantB} and ${wantC}`);
    }
  }
  said.push('a bot\'s round, three in a line: without the option it passes the teammate and hits the enemy; with it the teammate takes it and the enemy nothing, in team deathmatch, capture the flag and Sabotage');

  // the score, team deathmatch: a teammate killed is one kill less and one point less, a side never under 0
  { const s = game({ ff: true }); stand(s);
    const A = P(s, 1), B = P(s, 3), C = P(s, 2); s.teamScore[1] = 3; s.teamScore[2] = 4;
    s.damage(B, A, 100, 'body', 'carbine');
    const k = s.told.filter((m) => m.t === 'kill').pop(), d = s.to.filter(([id, m]) => m.t === 'dmg' && id === 3).pop()?.[1];
    if (A.kills !== -1 || s.teamScore[1] !== 2 || s.teamScore[2] !== 4 || B.deaths !== 1 || B.alive) bad(`a teammate killed: the one who did it has ${A.kills} kills, the sides ${s.teamScore.slice(1)}, he ${B.deaths} deaths`);
    if (!k || k.by !== 1 || k.id !== 3 || k.own !== true || k.k !== -1) bad('a teammate killed: the kill is told as ' + JSON.stringify(k));
    if (!d || d.own !== true || d.by !== 1) bad('a teammate hit: he is told ' + JSON.stringify(d));
    s.damage(C, A, 100, 'body', 'carbine');
    const k2 = s.told.filter((m) => m.t === 'kill').pop();
    if (A.kills !== 0 || s.teamScore[1] !== 3 || 'own' in k2) bad(`an enemy killed with the option on: ${A.kills} kills, the side ${s.teamScore[1]}, told ${JSON.stringify(k2)}`);
    const z = game({ ff: true }); stand(z); z.damage(P(z, 3), P(z, 1), 100, 'body', 'carbine');
    if (z.teamScore[1] !== 0 || P(z, 1).kills !== -1) bad(`at 0 a side stays at 0: it has ${z.teamScore[1]}, the one who did it ${P(z, 1).kills} kills`);
    said.push('team deathmatch: a teammate killed is a kill less for the one who did it and a point less for their side, never under 0; nothing for the other side'); }

  // the score where rounds are the score: no round moves for a teammate; a side without soldiers has lost the round
  for (const [name, opts] of [['One life', { oneLife: true }], ['Sabotage', { mode: 'sab' }]]) {
    const s = game({ ...opts, ff: true }); if (!live(s) || !stand(s)) { bad(name + ': no round came to run'); continue; }
    const A = P(s, 1), B = P(s, 3), C = P(s, 2), won = () => s.rounds.won.slice(1).join(':');
    s.damage(B, A, 100, 'body', 'carbine'); s.tick(TICK);
    if (A.kills !== -1 || won() !== '0:0' || s.rounds.stage !== LIVE) bad(`${name}: a teammate killed leaves ${A.kills} kills, the rounds ${won()}, the round ${s.rounds.stage}`);
    s.damage(A, C, 100, 'body', 'carbine'); go(s, 0.2);
    if (won() !== '0:1') bad(`${name}: the side that lost one soldier to its own and the other to the enemy has the rounds at ${won()}`);
  }
  said.push('One life and Sabotage: a teammate killed is a kill less and no round moves; the side is a soldier short');

  // a blast: with the option it is theirs who set it off, for a teammate too; for themselves it is nobody's, as ever
  for (const ff of [false, true]) {
    const s = game({ ff }); stand(s);
    const A = P(s, 1), B = P(s, 3);
    blast(s, [B.x, B.y + 1, B.z], 1, 3, A, 'blast');
    const k = s.told.filter((m) => m.t === 'kill').pop();
    if (B.alive || !k) { bad('a blast at his feet did not kill'); continue; }
    if (!ff && (A.kills !== 0 || k.by !== 3 || 'own' in k)) bad(`option off: a blast that kills a teammate gives ${A.kills} kills and is told as ${JSON.stringify(k)}`);
    if (ff && (A.kills !== -1 || k.by !== 1 || k.own !== true)) bad(`option on: a blast that kills a teammate gives ${A.kills} kills and is told as ${JSON.stringify(k)}`);
    stand(s); const kills = A.kills; blast(s, [A.x, A.y + 1, A.z], 1, 3, A, 'blast');
    const own = s.told.filter((m) => m.t === 'kill').pop();
    if (A.alive || A.kills !== kills || own.by !== 1 || own.id !== 1 || 'own' in own) bad(`option ${ff ? 'on' : 'off'}: their own blast leaves ${A.kills} kills for ${kills}, told ${JSON.stringify(own)}`);
  }
  // and a real cylinder, shot by a player, with a teammate beside it
  for (const ff of [false, true]) {
    const s = game({ goods: true, ff }); let h = null, spot = null;
    for (const c of s.goods.list) {
      for (let a = 0; a < 8 && !spot; a++) {
        const x = c.c[0] + Math.sin(a * 0.785) * 2, z = c.c[2] + Math.cos(a * 0.785) * 2, y = s.nav.cellAt(x, z, c.c[1]) >= 0 ? s.nav.yOf(s.nav.cellAt(x, z, c.c[1])) : null;
        if (y == null || !s.nav.walkable(x, z, y)) continue;
        const B = P(s, 3); B.x = x; B.z = z; B.y = y + 0.02; B.alive = true; B.flags = 0;
        if (reached(s, c.c, GOODS.full, GOODS.reach).some(([t, amt]) => t === B && amt >= 100)) { h = c; spot = [x, y + 0.02, z]; }
      }
      if (spot) break;
    }
    if (!spot) { bad('found no cylinder on Drydock with a place to stand 2 m from it'); continue; }
    const A = P(s, 1), B = P(s, 3), C = P(s, 2);
    for (const e of [A, C]) { e.alive = false; e.respawnAt = Infinity; }      // out of the blast's way
    B.x = spot[0]; B.y = spot[1]; B.z = spot[2]; B.hp = 100; B.alive = true;
    s.goods.hit(h, A, 1e9); go(s, GOODS.hiss + 0.3);
    const k = s.told.filter((m) => m.t === 'kill' && m.id === 3).pop();
    if (!k) { bad(`option ${ff ? 'on' : 'off'}: the cylinder a player shot did not kill the teammate 2 m from it`); continue; }
    if (!ff && (A.kills !== 0 || k.by !== 3)) bad(`option off: a cylinder that kills a teammate gives the one who shot it ${A.kills} kills, told ${JSON.stringify(k)}`);
    if (ff && (A.kills !== -1 || k.by !== 1 || k.own !== true)) bad(`option on: a cylinder that kills a teammate gives the one who shot it ${A.kills} kills, told ${JSON.stringify(k)}`);
  }
  said.push('a blast, and a cylinder a player shot: a teammate it kills is nobody\'s without the option, and with it theirs, at a kill less; their own death by it is nobody\'s');

  // bots know the sides and hold their fire: the line. A living soldier of its own side, a player too, within half a
  // metre of the line to the target, ahead of the muzzle and nearer than the target
  { const s = game({ ff: true }), l = stand(s), A = P(s, 1), B = P(s, 3), C = P(s, 2), eye = () => [A.x, A.y + PLAYER.eye, A.z];
    const inLine = () => mateInLine(s, A, eye(), C), put = (along, side = 0, up = 0) => { stand(s); B.x = A.x + l.dx * along - l.dz * side; B.z = A.z + l.dz * along + l.dx * side; B.y = A.y + up; };
    put(5); if (inLine() !== B) bad('a teammate 5 m ahead on the line to the target is not seen in it');
    put(5, LINE.near - 0.05); if (inLine() !== B) bad(`a teammate ${LINE.near - 0.05} m beside the line is not seen in it`);
    put(5, LINE.near + 0.05); if (inLine()) bad(`a teammate ${LINE.near + 0.05} m beside the line holds the fire`);
    put(11); if (inLine()) bad('a teammate beyond the target holds the fire');
    put(LINE.ahead - 0.1, 0.3); if (inLine()) bad('a teammate shoulder to shoulder, short of the muzzle, holds the fire');
    put(5, 0, 4); if (inLine()) bad('a teammate a floor above the line holds the fire');
    put(5); B.alive = false; if (inLine()) bad('a teammate who is down holds the fire');
    put(5); B.team = 2; if (inLine()) bad('an enemy in the line holds the fire'); B.team = 1;
    said.push(`a bot's line: a living teammate within ${LINE.near} m of it, past the muzzle and nearer than the target is in it; one beside it, beyond the target, shoulder to shoulder, a floor above or down is not`);

    // the sights: the round it is about to fire, by where it last saw its own side
    const look = (list) => { A.ai = { mates: list.map((m) => ({ m, x: m.x, y: m.y, z: m.z, flags: m.flags, yaw: m.yaw })) }; };
    const sights = (h, w = 'carbine') => mateInSights(s, A, [A.x, A.y + h, A.z], [l.dx, 0, l.dz], WEAPONS[w]);
    put(5); look([B]); if (sights(1.15) !== B) bad('a round that would meet a teammate first is not seen on him');
    put(5, 0.6); look([B]); if (sights(1.15)) bad('a round that passes a teammate by 0.6 m is held');
    const wide = Math.tan(WEAPONS.shotgun.scatter) * 5;      // how far its pellets stray from the aim at 5 m
    put(5, wide + 0.2); look([B]); if (sights(1.15, 'shotgun') !== B) bad(`a shotgun's pattern, ${wide.toFixed(2)} m wide at 5 m, over a teammate ${(wide + 0.2).toFixed(2)} m beside the aim is not held`);
    put(5, wide + 1.5); look([B]); if (sights(1.15, 'shotgun')) bad(`a shotgun is held for a teammate ${(wide + 1.5).toFixed(2)} m beside the aim at 5 m`);
    // in an easy match its pellets go by the pattern of that way (patternOf), and that pattern is what must be clear of him
    { const easy = weaponsOf('easy').shotgun, wideE = Math.tan(patternOf(easy)) * 5, sightsE = () => mateInSights(s, A, [A.x, A.y + 1.15, A.z], [l.dx, 0, l.dz], easy);
      put(5, wideE + 0.2); look([B]); if (sightsE() !== B) bad(`in an easy match a shotgun's pattern, ${wideE.toFixed(2)} m wide at 5 m, over a teammate ${(wideE + 0.2).toFixed(2)} m beside the aim is not held`);
      put(5, wideE + 1.5); look([B]); if (sightsE()) bad(`in an easy match a shotgun is held for a teammate ${(wideE + 1.5).toFixed(2)} m beside the aim at 5 m`); }
    put(11); look([B]); if (sights(1.15)) bad('a round that meets the enemy before the teammate behind him is held');
    put(5); look([]); B.x += 30; look([B]); put(5); if (sights(1.15)) bad('a bot holds for a teammate where he is, not where it last saw him');      // he stepped in since its look
    A.ai = null;
    said.push('a bot\'s sights: it does not fire the round that would meet a teammate first, where it last saw him; nor a shotgun whose pattern covers him'); }
  // the muzzle: a bot's round meets its own side from half a metre on, an enemy from the eye on
  for (const foe of [false, true]) {
    const s = game({ ff: true }), l = stand(s), A = P(s, 1), B = P(s, 3), C = P(s, 2), near = foe ? C : B, far = foe ? B : C;
    near.x = A.x + l.dx * 0.1; near.z = A.z + l.dz * 0.1; far.x = A.x + l.dx * 10; far.z = A.z + l.dz * 10;
    s.botFire(A, [A.x, A.y + 1.15, A.z], [l.dx, 0, l.dz], 1);
    if (foe ? near.hp === 100 : near.hp !== 100 || far.hp === 100) bad(`a bot's round with ${foe ? 'an enemy' : 'a teammate'} standing in its place, ${MUZZLE - 0.4} m ahead: he has ${near.hp}, the one 10 m ahead ${far.hp}`);
  }
  said.push(`a bot's round meets its own side from the muzzle on, ${MUZZLE} m ahead: bots walk through each other, and one in another's place is not shot by it`);

  // a seeded match of bots with the option: no bot fires with a teammate plainly in its line, few die by their own
  // side, and it ends; the rule is no mode's own, so capture the flag, with the option set by script, likewise.
  // "Plainly": measured here on the plan, well inside the rule (0.3 m of the line, 1 m past the bot, 1 m short of the target, the same floor)
  { const one = (ff, mode = 'tdm') => {
      const b = seeded(20261218 + 31); let m, held = 0, shots = 0, own = 0, deaths = 0;
      const plainly = (e, o, t) => {
        const dx = t.x - o[0], dz = t.z - o[2], len = Math.hypot(dx, dz); if (len < 2) return false;
        for (const x of m.ents.values()) {
          if (x === e || !x.alive || x.team !== e.team || Math.abs(x.y - e.y) > 1) continue;
          const along = ((x.x - o[0]) * dx + (x.z - o[2]) * dz) / len, side = Math.abs((x.x - o[0]) * dz - (x.z - o[2]) * dx) / len;
          if (along > 1 && along < len - 1 && side < 0.3) return true;
        }
        return false;
      };
      const seen = (x) => {
        if (x.t === 'kill') { deaths++; if (x.own) own++; }
        if (x.t !== 'fire') return;
        const e = m.ents.get(x.id); if (!e?.bot) return; shots++;
        const t = m.ents.get(e.ai.target); if (t && plainly(e, x.o, t)) held++;
      };
      m = new GameSim({ level: 'drydock', mode, fill: 16, skill: 'normal', scoreLimit: 1e9, timeLimit: 90, ff }, { send() {}, broadcast: seen });
      m.addPlayer(1, 'T'); for (let t = 0; m.phase === 'play' && t < 20 * 100; t++) m.tick(TICK); b();
      return { held, shots, own, deaths, ended: m.phase === 'end', ff: m.ff };
    };
    const off = one(false), on = one(true), ctf = one(true, 'ctf');
    if (off.own) bad(`without the option ${off.own} of ${off.deaths} deaths in a match of bots are by the own side`);
    if (!off.held) bad('without the option no bot fired with a teammate in its line in 90 s on Drydock: the check sees nothing');
    if (on.held) bad(`with the option bots fired ${on.held} of ${on.shots} rounds with a teammate plainly in their line`);
    if (!on.ended || !ctf.ended || !ctf.ff) bad(`a match of bots with the option did not end: team deathmatch ${on.ended}, capture the flag ${ctf.ended} (its option ${ctf.ff})`);
    if (ctf.held) bad(`capture the flag with the option: bots fired ${ctf.held} rounds with a teammate plainly in their line`);
    if (on.own * 10 > on.deaths || ctf.own * 10 > ctf.deaths) bad(`with the option ${on.own} of ${on.deaths} deaths are by the own side in team deathmatch and ${ctf.own} of ${ctf.deaths} in capture the flag: more than one in ten`);
    said.push(`90 s of sixteen on Drydock: without the option bots fire ${off.held} of ${off.shots} rounds with a teammate plainly in their line and none dies by his own side; with it ${on.held} of ${on.shots}, and ${on.own} of ${on.deaths} deaths are by the own side; capture the flag with it set by script ends too (${ctf.own} of ${ctf.deaths})`); }

  // off is today: a seeded match says the same with nothing said and with the option said off
  { const one = (opts) => { const b = seeded(20261218 + 77), n = { kill: 0, fire: 0, dmg: 0 }; const m = new GameSim({ level: 'ropewalk', mode: 'tdm', fill: 12, skill: 'normal', ...opts }, { send() {}, broadcast: (x) => { if (x.t in n) n[x.t]++; } });
      m.addPlayer(1, 'T'); for (let t = 0; t < 20 * 60; t++) m.tick(TICK); b(); return JSON.stringify([n, m.teamScore, [...m.ents.values()].map((e) => [e.kills, e.deaths, Math.round(e.x * 100)])]); };
    if (one({}) !== one({ ff: false }) || one({}) !== one({ ff: 0 })) bad('a seeded match differs between nothing said and the option said off');
    said.push('a seeded minute of twelve on Ropewalk is the same with nothing said and with the option off'); }

  back();
  return said;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let failed = 0;
  for (const l of friendlyChecks((m) => { failed++; console.log('  FAIL', m); })) console.log('  ' + l);
  console.log(failed ? `friendly fire: ${failed} failed` : 'friendly fire: OK');
  process.exit(failed ? 1 : 0);
}
