// The hazards of a level, for a match with dangerous goods (shared/goods.js): where each stands, how near the nearest
// spawn point and flag stand are, and the places they make up. node scripts/hazards.mjs <level>
// sim-test holds every match level to RULES.
import { fileURLToPath } from 'node:url';
import { LEVELS } from '../shared/levels/index.js';
import { levelHazards } from '../shared/props.js';
import { KINDS } from '../shared/goods.js';

/** least: the hazards a match level has at least; places: in at least this many places; apart: hazards further apart than this many m are two places; clear: m from every spawn point and flag stand that are kept free of them. */
export const RULES = { least: 10, places: 4, apart: 8, clear: 6 };
/** The levels the rule does not hold yet, by id: the tower gets its hazards with its looks (it has two ids while it is renamed). */
export const LATER = ['slipform', 'highrise'];

/** What a level's hazards are worth: { list: [{ k, kind, name, x, y, z, near, place }], places, faults }. near: m to the nearest spawn point or stand on its floor. */
export function hazardFacts(level) {
  const S = level.spawns, ground = level.bounds.groundY || 0, pts = [];
  for (const k of ['dm', 'team1', 'team2', 'base1', 'base2']) for (const p of S[k] || []) pts.push({ x: p.x, y: p.y || ground, z: p.z, what: 'a spawn point' });
  for (const t of [1, 2]) if (level.flags?.[t]) pts.push({ x: level.flags[t][0], y: level.flags[t][2] ?? ground, z: level.flags[t][1], what: 'a flag stand' });
  const list = levelHazards(level).map((h) => {
    const [x, y, z] = h.c, foot = y - h.h[1]; let near = Infinity, what = '';
    for (const p of pts) { const d = Math.hypot(p.x - x, p.z - z); if (Math.abs(p.y - foot) < 2.5 && d < near) { near = d; what = p.what; } }
    return { k: h.k, kind: h.kind, name: KINDS[h.kind].name, x, y: foot, z, near, what, place: -1 };
  });
  let places = 0;                                         // hazards within RULES.apart m of one another are one place
  for (const h of list) {
    if (h.place >= 0) continue;
    const open = [h]; h.place = places;
    while (open.length) { const a = open.pop(); for (const b of list) if (b.place < 0 && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= RULES.apart) { b.place = places; open.push(b); } }
    places++;
  }
  const faults = [];
  if (list.length < RULES.least) faults.push(`${list.length} hazards: ${RULES.least} is the least`);
  if (places < RULES.places) faults.push(`its hazards stand in ${places} places: ${RULES.places} is the least`);
  for (const h of list) if (h.near < RULES.clear) faults.push(`a ${h.name} at (${h.x.toFixed(1)}, ${h.z.toFixed(1)}) stands ${h.near.toFixed(1)} m from ${h.what}: ${RULES.clear} m is the least`);
  return { list, places, faults };
}
/** One line for sim-test: how many, of which kinds, in how many places. */
export function hazardShort(facts) {
  const kinds = {}; for (const h of facts.list) kinds[h.name] = (kinds[h.name] || 0) + 1;
  const near = Math.min(...facts.list.map((h) => h.near));
  return `hazards ${facts.list.length}` + (facts.list.length ? `: ${Object.entries(kinds).map(([k, n]) => `${n} ${k}${n > 1 ? 's' : ''}`).join(', ')}, in ${facts.places} place${facts.places === 1 ? '' : 's'}, the nearest ${Number.isFinite(near) ? near.toFixed(1) + ' m' : 'nowhere near'} from a spawn point or a stand` : '');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const level = LEVELS[process.argv[2]];
  if (!level) { console.log('node scripts/hazards.mjs <level>: ' + Object.keys(LEVELS).join(', ')); process.exit(1); }
  const f = hazardFacts(level);
  console.log(level.name + ': ' + hazardShort(f));
  for (let p = 0; p < f.places; p++) console.log(`  place ${p + 1}: ` + f.list.filter((h) => h.place === p).map((h) => `${h.name} (${h.x.toFixed(1)}, ${h.z.toFixed(1)})${h.y > 0.3 ? ` ${h.y.toFixed(1)} m up` : ''} ${Number.isFinite(h.near) ? h.near.toFixed(0) + ' m' : '-'}`).join(' · '));
  for (const m of f.faults) console.log('  FAULT ' + m);
  if (f.faults.length && !LATER.includes(level.id)) process.exitCode = 1;
}
