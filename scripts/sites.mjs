// What a level's two Sabotage sites are worth: the open floor about each, how far apart they are, which spawn points
// see them, and how long each side runs there.
//   node scripts/sites.mjs [level]               the sites of one level, or of every level that has some
//   node scripts/sites.mjs <level> x,z x,z       two spots to try before they are written into the level
// sim-test holds every level's sites to RULES below.
import { GameSim } from '../shared/sim.js';
import { LEVELS } from '../shared/levels/index.js';
import { SAB } from '../shared/sabotage.js';

/**
 * What sim-test asks of a level's pair of sites. run: a player's pace without a sprint, m/s (client/src/game.js).
 * room: m of open floor about a site's middle; open: the share of its circle that is open floor; apart: m between the
 * two; ahead: the defenders are there this many s before the attackers; far: no spawn point of the attackers within
 * this many m sees a site (a carbine's reach: further off, an airfield is seen from everywhere).
 */
export const RULES = { run: 4.6, room: 2, open: 0.8, apart: 25, ahead: [4, 10], far: 120 };

const median = (list) => { const s = list.slice().sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

/**
 * { base, apart, sites: [{ id, x, z, room, open, seenA, seenD, att, def }] } for a level's sites, or for `spots`.
 * room: m of open floor about the middle in every direction (up to 3.5). open: the share of the site's circle that is
 * open floor. seenA, seenD: how many of the attackers' and the defenders' spawn points see a soldier's chest in its
 * middle; seenNear: those of the attackers' within RULES.far m. att, def: s at a run from the middle one of each side's spawn points (the median). base: s from base to base.
 * The attackers are whoever starts at team 1's spawn points: the sides swap bases when they swap jobs.
 */
export function siteFacts(level, spots = level.sites) {
  const sim = new GameSim({ level: level.id, mode: 'dm', fill: 0 }, { send() {}, broadcast() {} }), nav = sim.nav, world = sim.world, S = { team1: level.spawns.base1 || level.spawns.team1, team2: level.spawns.base2 || level.spawns.team2 };      // where a mode with bases starts its sides
  const walk = (from, x, z) => { const p = nav.path(from.x, from.z, x, z); if (!p) return Infinity; let d = 0, c = from; for (const q of p) { d += Math.hypot(q.x - c.x, q.z - c.z); c = q; } return d / RULES.run; };
  const from = (list, x, z) => median(list.map((p) => walk(p, x, z)));
  const sees = (list, x, z, within = Infinity) => list.filter((p) => Math.hypot(p.x - x, p.z - z) <= within && world.los(p.x, 1.6, p.z, x, 1.2, z)).length;
  const sites = spots.map((s, i) => {
    let room = 0, cells = 0, open = 0;
    for (let r = 0.5; r <= 3.5; r += 0.5) { let free = true; for (let a = 0; a < 6.2832 && free; a += 0.3927) free = nav.walkable(s.x + Math.sin(a) * r, s.z + Math.cos(a) * r); if (!free) break; room = r; }
    for (let dx = -SAB.site; dx <= SAB.site; dx += 0.5) for (let dz = -SAB.site; dz <= SAB.site; dz += 0.5) if (dx * dx + dz * dz <= SAB.site * SAB.site) { cells++; if (nav.walkable(s.x + dx, s.z + dz)) open++; }
    return { id: s.id || 'AB'[i], x: s.x, z: s.z, room: nav.walkable(s.x, s.z) ? room : -1, open: open / cells, seenA: sees(S.team1, s.x, s.z), seenNear: sees(S.team1, s.x, s.z, RULES.far), seenD: sees(S.team2, s.x, s.z), att: from(S.team1, s.x, s.z), def: from(S.team2, s.x, s.z) };
  });
  const mid = (list) => ({ x: list.reduce((n, p) => n + p.x, 0) / list.length, z: list.reduce((n, p) => n + p.z, 0) / list.length }), m2 = mid(S.team2);
  return { base: from(S.team1, m2.x, m2.z), apart: sites.length > 1 ? Math.hypot(sites[0].x - sites[1].x, sites[0].z - sites[1].z) : 0, between: sites.length > 1 ? walk(sites[0], sites[1].x, sites[1].z) : 0, sites };
}
/** The lines of RULES a pair of sites does not keep, in words; none when it keeps them all. */
export function siteFaults(f) {
  const out = [];
  if (f.sites.length !== 2) out.push(`${f.sites.length} sites, not two`);
  if (f.sites.length === 2 && f.apart < RULES.apart) out.push(`${f.apart.toFixed(0)} m apart, under ${RULES.apart}`);
  for (const s of f.sites) {
    if (s.room < RULES.room) out.push(`site ${s.id} has ${s.room < 0 ? 'no open floor in its middle' : s.room + ' m of open floor about its middle, under ' + RULES.room}`);
    if (s.open < RULES.open) out.push(`${Math.round(s.open * 100)}% of site ${s.id} is open floor, under ${RULES.open * 100}%`);
    if (s.seenNear > 0) out.push(`site ${s.id} is seen from ${s.seenNear} of the attackers' spawn points within ${RULES.far} m`);
    const ahead = s.att - s.def;
    if (!(ahead >= RULES.ahead[0] && ahead <= RULES.ahead[1])) out.push(`the defenders are at site ${s.id} ${ahead.toFixed(1)} s before the attackers, not ${RULES.ahead.join(' to ')} s`);
  }
  return out;
}
export const siteLine = (level, f) => `${level.name.padEnd(10)} ${f.sites.map((s) => `${s.id} (${s.x}, ${s.z}): attackers ${s.att.toFixed(1)} s, defenders ${s.def.toFixed(1)} s, ${s.room} m of room, seen from ${s.seenA} of the attackers' spawn points${s.seenA ? ` (${s.seenNear} within ${RULES.far} m)` : ''} and ${s.seenD} of the defenders'`).join(' · ')} · ${f.apart.toFixed(0)} m apart, ${f.between.toFixed(1)} s from one to the other · base to base ${f.base.toFixed(1)} s`;
/** The same in a few words, for sim-test. */
export const siteShort = (level, f) => `${level.name} ${f.sites.map((s) => `${s.id} ${s.att.toFixed(0)} s and ${s.def.toFixed(0)} s`).join(', ')}, ${f.apart.toFixed(0)} m apart`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const [id, ...pts] = process.argv.slice(2);
  const list = id ? [LEVELS[id]] : Object.values(LEVELS).filter((l) => l.sites);
  if (id && !LEVELS[id]) { console.error(`no level "${id}"`); process.exit(2); }
  for (const level of list) {
    const spots = pts.length ? pts.map((p, i) => { const [x, z] = p.split(',').map(Number); return { id: 'AB'[i] || String(i), x, z }; }) : level.sites;
    if (!spots) { console.log(`${level.name} has no sites`); continue; }
    const f = siteFacts(level, spots);
    console.log(siteLine(level, f));
    for (const m of siteFaults(f)) { console.log('  not kept: ' + m); process.exitCode = 1; }
  }
}
