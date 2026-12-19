// Friendly fire, the count over matches of bots (docs/sdlc/friendly-fire/spec.md, Acceptance 7): how many soldiers
// die by their own side with the option on, whether a bot fires with one of its own side in its line, and whether
// the fights go on as they did.
//   node scripts/friendly-count.mjs            team deathmatch, then Sabotage: about ten minutes
//   node scripts/friendly-count.mjs tdm [level ...]     or: sab [level ...]
// Team deathmatch: five seeded matches a level, three minutes each at the level's largest suited size, bots Regular,
// once without the option and once with it. Sabotage: twenty seeded matches of ten with the option, each played to
// its end. Exit code 1 when a bar is missed:
//   of 100 deaths with the option at most 3 by the own side over all levels, and 5 on any one (Sabotage: 5);
//   the kills of enemies a match with the option within a fifth of those without it, over all levels;
//   no round fired with a soldier of the bot's own side in its line; every Sabotage match ends.
// "In its line" is measured here by its own sum, not by the bots' (mateInLine in shared/bots.js): the line from the
// muzzle to the middle of the target's chest is walked in steps of 5 cm, and the step nearest a soldier's middle,
// feet to head, says how far he is from it and how far along it. What the steps can miss is kept off the count: a
// soldier counts from 5 cm inside the rule's half metre, 5 cm past its half metre ahead and 10 cm short of the target.
import { GameSim, TICK } from '../shared/sim.js';
import { LEVELS, recommendedPlayers } from '../shared/levels/index.js';
import { PLAYER, CROUCH_SCALE } from '../shared/collision.js';
import { LINE } from '../shared/bots.js';
import { seeded } from './floor.mjs';

const BAR = { own: 3, level: 5, sab: 5, kills: 0.2 };
const [what, ...only] = process.argv.slice(2), failed = [];
const levels = Object.values(LEVELS).filter((l) => !l.training && (!only.length || only.includes(l.id)));
const pc = (a, b) => (b ? (a / b * 100).toFixed(1) : '-').padStart(5);

/**
 * Does a living soldier of e's own side stand in the line from o to t's chest? The nearest the line comes to his
 * middle is under the rule's distance, and that nearest place is ahead of e and nearer than t.
 */
function inLine(m, e, o, t) {
  const end = [t.x, t.y + (t.flags & 1 ? 0.85 : 1.22), t.z], d = [end[0] - o[0], end[1] - o[1], end[2] - o[2]], len = Math.hypot(...d);
  for (const x of m.ents.values()) {
    if (x === e || !x.alive || x.team !== e.team || !e.team) continue;
    const h = PLAYER.height * (x.flags & 1 ? CROUCH_SCALE : 1); let best = 1e9, at = 0;
    for (let s = 0; s <= len; s += 0.05) {
      const p = [o[0] + d[0] / len * s, o[1] + d[1] / len * s, o[2] + d[2] / len * s], side = Math.hypot(p[0] - x.x, p[2] - x.z);
      const up = p[1] < x.y ? x.y - p[1] : p[1] > x.y + h ? p[1] - x.y - h : 0, far = Math.hypot(side, up);
      if (far < best) { best = far; at = s; }
    }
    if (best < LINE.near - 0.05 && at > LINE.ahead + 0.05 && at < len - 0.1) return true;
  }
  return false;
}
/** One match of bots, watched: deaths, those by the own side, kills of enemies, bots' rounds and those fired with a teammate in the line. */
function play(opts, seed, ticks, done = () => false) {
  const back = seeded(seed), n = { deaths: 0, own: 0, kills: 0, rounds: 0, held: 0, ended: false, secs: 0 }; let m;
  const seen = (x) => {
    if (x.t === 'kill') { n.deaths++; if (x.own) n.own++; else if (x.by !== x.id) n.kills++; }
    if (x.t !== 'fire') return;
    const e = m.ents.get(x.id); if (!e?.bot) return;
    n.rounds++;
    const t = m.ents.get(e.ai.target); if (t && inLine(m, e, x.o, t)) n.held++;
  };
  m = new GameSim(opts, { send() {}, broadcast: seen });
  if (!opts.selfPlay) m.addPlayer(1, 'T');                 // the player who only stands there: a match's clock runs once someone plays
  let t = 0; for (; m.phase === 'play' && t < ticks && !done(m); t++) m.tick(TICK);
  back(); n.ended = m.phase === 'end'; n.secs = Math.round(t * TICK);
  return n;
}
const add = (a, b) => { for (const k of ['deaths', 'own', 'kills', 'rounds', 'held']) a[k] = (a[k] || 0) + b[k]; return a; };

if (!what || what === 'tdm') {
  console.log('Team deathmatch, five seeded matches a level, three minutes each');
  console.log('level        soldiers   kills a match: off    on    deaths on   by the own side          rounds on   with a teammate in the line (off)');
  const all = { off: {}, on: {} };
  for (const level of levels) {
    const rec = recommendedPlayers(level), off = {}, on = {};
    for (let i = 0; i < 5; i++) for (const [ff, sum] of [[false, off], [true, on]]) add(sum, play({ level: level.id, mode: 'tdm', fill: rec.max, skill: 'normal', scoreLimit: 1e9, ff }, 20261202 + i * 7919, 20 * 180));
    add(all.off, off); add(all.on, on);
    console.log(`${level.name.padEnd(12)} ${String(rec.max).padStart(8)} ${(off.kills / 5).toFixed(0).padStart(20)} ${(on.kills / 5).toFixed(0).padStart(5)} ${String(on.deaths).padStart(12)} ${String(on.own).padStart(8)} ${pc(on.own, on.deaths)} in 100 ${String(on.rounds).padStart(14)} ${String(on.held).padStart(8)} (${off.held} of ${off.rounds})`);
    if (on.own / on.deaths * 100 > BAR.level) failed.push(`${level.name}: ${pc(on.own, on.deaths).trim()} deaths in 100 by the own side, over ${BAR.level}`);
    if (off.own) failed.push(`${level.name}: ${off.own} deaths by the own side without the option`);
  }
  const { off, on } = all, n = levels.length * 5, ratio = on.kills / off.kills;
  console.log(`all ${String(n).padStart(3)} matches ${''.padStart(13)} ${(off.kills / n).toFixed(0).padStart(11)} ${(on.kills / n).toFixed(0).padStart(5)} ${String(on.deaths).padStart(12)} ${String(on.own).padStart(8)} ${pc(on.own, on.deaths)} in 100 ${String(on.rounds).padStart(14)} ${String(on.held).padStart(8)} (${off.held} of ${off.rounds})`);
  console.log(`with the option ${pc(on.own, on.deaths).trim()} deaths in 100 are by the own side (the bar: ${BAR.own}, and ${BAR.level} on any level); the kills of enemies a match are ${(ratio * 100).toFixed(0)} % of those without it (the bar: within ${BAR.kills * 100} %); bots fired ${on.held} rounds with a teammate in their line (the bar: 0)`);
  if (on.own / on.deaths * 100 > BAR.own) failed.push(`${pc(on.own, on.deaths).trim()} deaths in 100 by the own side over all levels, over ${BAR.own}`);
  if (Math.abs(ratio - 1) > BAR.kills) failed.push(`the kills a match with the option are ${(ratio * 100).toFixed(0)} % of those without it`);
  if (on.held) failed.push(`bots fired ${on.held} rounds with a teammate in their line`);
}
if (!what || what === 'sab') {
  console.log('\nSabotage with the option, twenty seeded matches of ten, each to its end');
  const all = {}, per = {}; let open = 0, secs = 0;
  for (let i = 0; i < 20; i++) {
    const level = levels[i % levels.length], n = play({ level: level.id, mode: 'sab', fill: 10, skill: 'normal', selfPlay: true, ff: true }, 20261218 + i * 104729, 20 * 3600);
    add(all, n); add(per[level.name] ||= {}, n); secs += n.secs; if (!n.ended) { open++; failed.push(`Sabotage on ${level.name}, match ${i + 1}: not ended after an hour`); }
  }
  for (const [name, n] of Object.entries(per)) console.log(`${name.padEnd(12)} deaths ${String(n.deaths).padStart(5)}   by the own side ${String(n.own).padStart(4)} ${pc(n.own, n.deaths)} in 100   rounds with a teammate in the line ${n.held} of ${n.rounds}`);
  console.log(`all 20       deaths ${String(all.deaths).padStart(5)}   by the own side ${String(all.own).padStart(4)} ${pc(all.own, all.deaths)} in 100 (the bar: ${BAR.sab})   rounds with a teammate in the line ${all.held} of ${all.rounds} (the bar: 0)   ${20 - open} of 20 ended, ${(secs / 20 / 60).toFixed(1)} min a match`);
  if (all.own / all.deaths * 100 > BAR.sab) failed.push(`Sabotage: ${pc(all.own, all.deaths).trim()} deaths in 100 by the own side, over ${BAR.sab}`);
  if (all.held) failed.push(`Sabotage: bots fired ${all.held} rounds with a teammate in their line`);
}
if (failed.length) { console.log('\nFAILED:'); for (const f of failed) console.log('  ' + f); process.exit(1); }
console.log('\nfriendly fire, the count: OK');
