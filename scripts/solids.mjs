// What a level stops a soldier, a bullet and a look with, as sorted lines: every collider, then the spawn points,
// bases, sites, pickups, bounds, floors and props.
//   node scripts/solids.mjs <level>                 prints them
//   node scripts/solids.mjs <level> vs=<folder>     compares with the same level in another copy of the repo: a
//                                                   checkout, or `git archive <commit> shared | tar -x -C <folder>`
// A change to a level's looks (materials, dress(), decals, lamps) moves none of these lines. With vs= it prints
// `same` and exits 0, or the lines only one side has and exits 1.
import { pathToFileURL, fileURLToPath } from 'node:url';

const [id, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((s) => s.split('=')));
if (!id) { console.error('usage: node scripts/solids.mjs <level> [vs=<folder>]'); process.exit(2); }
const here = fileURLToPath(new URL('..', import.meta.url)), r = (v) => Math.round(v * 1000) / 1000;

async function lines(root) {
  const imp = (p) => import(pathToFileURL(`${root}/${p}`).href);
  const { LEVELS } = await imp('shared/levels/index.js'), { levelColliders } = await imp('shared/props.js'), L = LEVELS[id];
  if (!L) throw new Error(`no level ${id} in ${root}`);
  const out = [];
  for (const g of [false, true]) out.push(...levelColliders(L, g).map((b) => `${g ? 'bullet' : 'body'} ${[b.c.map(r), b.h.map(r), r(b.yaw || 0), b.solid, b.bullet, b.sight, b.hazard ?? ''].join(' ')}`).sort());
  for (const k of ['spawns', 'flags', 'sites', 'pickups', 'bounds', 'killY', 'floors']) out.push(`${k} ${JSON.stringify(L[k])}`);
  out.push(...L.props.map((p) => `prop ${[p.model, r(p.x), r(p.y), r(p.z), r(p.yaw)].join(' ')}`).sort());
  return out;
}

const now = await lines(here);
if (!opt.vs) { console.log(now.join('\n')); process.exit(0); }
const was = await lines(opt.vs), count = (a) => a.reduce((m, s) => m.set(s, (m.get(s) || 0) + 1), new Map());
const a = count(was), b = count(now), diff = [];
for (const [s, n] of a) if ((b.get(s) || 0) < n) diff.push(`- ${s}`);
for (const [s, n] of b) if ((a.get(s) || 0) < n) diff.push(`+ ${s}`);
console.log(diff.length ? diff.slice(0, 60).join('\n') + `\n${diff.length} lines differ (- only in ${opt.vs}, + only here)` : `same: ${now.length} lines`);
process.exit(diff.length ? 1 : 0);
