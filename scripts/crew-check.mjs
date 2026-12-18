// Holds the crews to what tells the two factions apart (docs/sdlc/factions/spec.md):
//   no colour of a crew or its kit is stronger than a saturation of 0.45 or brighter than 0.8, and no glass glows;
//   the Watch (side 1) wears one dark paint from head to foot, the body's helmet and a visor of glass;
//   the Freight (side 2) wears a top and trousers that differ, and no helmet: a head of its own
//   (client/src/crewhead.js) that with what it wears is no larger than the helmet it stands in for;
//   and, without names, that each faction has its two crews and none of the eight it replaced is left.
//     node scripts/crew-check.mjs [crew ...]      without names: every crew a player can wear
// A crew with a body of its own (client/src/crewbody.js) is held to the same by that body's paints, each as it is laid on
// and at its lightest, and its top and trousers are the jacket's and the trousers' paint there.
// It reads shared/crews.js, the colours of the kit as client/src/crewkit.js builds it and the paints of a body as
// client/src/crewbody.js lays them on. Exit code 1 when a rule is broken.
import * as THREE from 'three';
import { CREWS, CREW_IDS, FACTION, crewsOf } from '../shared/crews.js';
import { kitFor, PARTS } from '../client/src/crewkit.js';
import { hasBody, bodyPaints } from '../client/src/crewbody.js';
const SAT = 0.45, BRIGHT = 0.8, DARK = 0.4, APART = 50, HELMET = [0.2, 0.26, 0.23];      // HELMET: the body's own, across, its top above the Head bone, front to back; metres      // APART: how far a top's paint is from the trousers', of 441 (black to white)
const all = !process.argv.slice(2).length, ids = all ? CREW_IDS : process.argv.slice(2), OLD = ['watch', 'cutter', 'divers', 'pilots', 'wreckers', 'nightshift', 'deadfreight', 'runners'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const sv = (h) => { const c = rgb(h), max = Math.max(...c), min = Math.min(...c); return [max ? (max - min) / max : 0, max / 255]; };
let bad = 0;
for (const id of ids) {
  const crew = CREWS[id], fails = [];
  if (!crew) { console.log(`${id}: no such crew`); bad++; continue; }
  const cols = [], lo = [9, 9, 9], hi = [-9, -9, -9];      // [where, colour]; the head's box above the Head bone
  for (const k of ['plate', 'stripe', 'cloth', 'suit', 'wear', 'visor']) if (crew[k]) cols.push([k, crew[k]]);
  for (const p of PARTS) for (const [k, v] of Object.entries(crew.parts?.[p] || {})) cols.push([`${p}.${k}`, v]);
  for (const [bone, near, far] of kitFor(crew)) for (const geo of far ? [near, far] : [near]) {      // far: the head's plain form, held to the same
    const a = geo.attributes.color, seen = new Set();
    for (let i = 0; i < a.count; i++) seen.add('#' + new THREE.Color().setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHexString());
    for (const c of seen) cols.push([`kit on ${bone}`, c]);
    if (crew.head && bone === 'Head') { const q = geo.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) [q.getX(i), q.getY(i), q.getZ(i)].forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }); }
  }
  const own = hasBody(id) ? bodyPaints(crew) : null, hex = (c) => '#' + c.map((v) => Math.round(Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  for (const [what, c, lightest] of own || []) { cols.push([`own body, ${what}`, c]); if (lightest > 1) cols.push([`own body, ${what} at its lightest`, hex(rgb(c).map((v) => v * lightest))]); }
  let strong = cols[0], bright = cols[0];
  for (const c of cols) { const [s, v] = sv(c[1]); if (s > sv(strong[1])[0]) strong = c; if (v > sv(bright[1])[1]) bright = c; if (s > SAT + 0.0005) fails.push(`${c[0]} ${c[1]} has a saturation of ${s.toFixed(2)}`); if (v > BRIGHT + 0.0005) fails.push(`${c[0]} ${c[1]} is ${v.toFixed(2)} bright`); }
  if (!crew.head && crew.face !== 'glass') fails.push("its glass glows (no face: 'glass')");
  const top = crew.parts?.arms?.plate || crew.plate, legs = crew.parts?.legs?.plate || crew.plate, apart = Math.hypot(...rgb(top).map((x, i) => x - rgb(legs)[i]));
  let dress;
  if (crew.side === 1) {
    dress = `one paint head to foot (${crew.plate}, ${sv(crew.plate)[1].toFixed(2)} bright), a visor of glass`;
    if (crew.parts) fails.push('the Watch wears one paint, this crew paints by part');
    if (sv(crew.plate)[1] > DARK) fails.push(`its paint ${crew.plate} is ${sv(crew.plate)[1].toFixed(2)} bright, a uniform is at most ${DARK}`);
    if (crew.face !== 'glass' || crew.head) fails.push('the Watch wears its helmet and a visor of glass');
  } else {
    const size = [hi[0] - lo[0], hi[1], hi[2] - lo[2]];
    dress = `top ${top}, trousers ${legs}, ${Math.round(apart)} apart; ${crew.head ? `a head of his own, ${size[0].toFixed(3)} across, top at ${size[1].toFixed(3)}, ${size[2].toFixed(3)} deep` : 'a helmet'}`;
    if (apart < APART) fails.push(`top ${top} and trousers ${legs} are ${Math.round(apart)} apart, under ${APART}`);
    if (own) {
      const paint = Object.fromEntries(own.map(([k, c]) => [k, c])), d = Math.hypot(...rgb(paint.jacket).map((x, i) => x - rgb(paint.trousers)[i]));
      dress += `; in a body of his own: jacket ${paint.jacket}, trousers ${paint.trousers}, ${Math.round(d)} apart`;
      if (d < APART) fails.push(`the jacket ${paint.jacket} and the trousers ${paint.trousers} of his own body are ${Math.round(d)} apart, under ${APART}`);
    }
    if (crew.head) size.forEach((v, k) => { if (v > HELMET[k] + 0.0005) fails.push(`his head is ${v.toFixed(3)} ${['across', 'high above the bone', 'deep'][k]}, the helmet it stands in for ${HELMET[k]}`); });
    else fails.push('the Freight wears no helmet: it needs a head of its own (head)');
  }
  console.log(`${crew.name} (${id}), the ${FACTION[crew.side] || 'range'}: ${cols.length} colours; strongest ${strong[0]} ${strong[1]} at ${sv(strong[1])[0].toFixed(2)}, brightest ${bright[0]} ${bright[1]} at ${sv(bright[1])[1].toFixed(2)}; ${dress}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  bad += fails.length;
}
if (all) {
  for (const t of [1, 2]) if (crewsOf(t).length !== 2) { console.log(`FAIL the ${FACTION[t]} has ${crewsOf(t).length} crews, not two`); bad++; }
  for (const id of OLD) if (CREWS[id]) { console.log(`FAIL ${id}, one of the eight the four replaced, is still in shared/crews.js`); bad++; }
}
console.log(bad ? `${bad} broken` : 'all crews hold');
process.exit(bad ? 1 : 0);
