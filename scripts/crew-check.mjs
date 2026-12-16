// Holds the crews of the factions slice to what tells the two sides apart (docs/sdlc/factions/spec.md):
//   no colour of a crew or its kit is stronger than a saturation of 0.45 or brighter than 0.8, and no glass glows;
//   the law (side 1) wears one dark paint from head to foot and a visor of glass;
//   the others (side 2) wear a top and trousers that differ, and cloth over head and face.
//     node scripts/crew-check.mjs [crew ...]      without names: the four drafts
// It reads shared/crews.js and the colours of the kit as client/src/crewkit.js builds it. Exit code 1 when a rule is broken.
import * as THREE from 'three';
import { CREWS } from '../shared/crews.js';
import { kitFor, PARTS } from '../client/src/crewkit.js';
const SAT = 0.45, BRIGHT = 0.8, DARK = 0.4, APART = 50;      // APART: how far a top's paint is from the trousers', of 441 (black to white)
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['boarding', 'clearance', 'hillmen', 'gunmen'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const sv = (h) => { const c = rgb(h), max = Math.max(...c), min = Math.min(...c); return [max ? (max - min) / max : 0, max / 255]; };
let bad = 0;
for (const id of ids) {
  const crew = CREWS[id], fails = [];
  if (!crew) { console.log(`${id}: no such crew`); bad++; continue; }
  const cols = [];      // [where, colour]
  for (const k of ['plate', 'stripe', 'cloth', 'suit', 'wear', 'visor']) if (crew[k]) cols.push([k, crew[k]]);
  for (const p of PARTS) for (const [k, v] of Object.entries(crew.parts?.[p] || {})) cols.push([`${p}.${k}`, v]);
  for (const [bone, geo] of kitFor(crew)) {
    const a = geo.attributes.color, seen = new Set();
    for (let i = 0; i < a.count; i++) seen.add('#' + new THREE.Color().setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHexString());
    for (const c of seen) cols.push([`kit on ${bone}`, c]);
  }
  let strong = cols[0], bright = cols[0];
  for (const c of cols) { const [s, v] = sv(c[1]); if (s > sv(strong[1])[0]) strong = c; if (v > sv(bright[1])[1]) bright = c; if (s > SAT + 0.0005) fails.push(`${c[0]} ${c[1]} has a saturation of ${s.toFixed(2)}`); if (v > BRIGHT + 0.0005) fails.push(`${c[0]} ${c[1]} is ${v.toFixed(2)} bright`); }
  if (crew.face !== 'glass' && crew.face !== 'cloth') fails.push('its glass glows (no face: glass or cloth)');
  const top = crew.parts?.arms?.plate || crew.plate, legs = crew.parts?.legs?.plate || crew.plate, apart = Math.hypot(...rgb(top).map((x, i) => x - rgb(legs)[i]));
  let dress;
  if (crew.side === 1) {
    dress = `one paint head to foot (${crew.plate}, ${sv(crew.plate)[1].toFixed(2)} bright), a visor of glass`;
    if (crew.parts) fails.push('the law wears one paint, this crew paints by part');
    if (sv(crew.plate)[1] > DARK) fails.push(`its paint ${crew.plate} is ${sv(crew.plate)[1].toFixed(2)} bright, a uniform is at most ${DARK}`);
    if (crew.face !== 'glass') fails.push('the law wears a visor of glass');
  } else {
    dress = `top ${top}, trousers ${legs}, ${Math.round(apart)} apart; head and face in cloth`;
    if (apart < APART) fails.push(`top ${top} and trousers ${legs} are ${Math.round(apart)} apart, under ${APART}`);
    if (crew.face !== 'cloth') fails.push('the others cover the face with cloth');
    if (!crew.parts?.head?.trim) fails.push('the head is not cloth: its steel is unpainted (parts.head.trim)');
  }
  console.log(`${crew.name} (${id}), ${crew.side === 1 ? 'the law' : 'the others'}: ${cols.length} colours; strongest ${strong[0]} ${strong[1]} at ${sv(strong[1])[0].toFixed(2)}, brightest ${bright[0]} ${bright[1]} at ${sv(bright[1])[1].toFixed(2)}; ${dress}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  bad += fails.length;
}
console.log(bad ? `${bad} broken` : 'all crews hold');
process.exit(bad ? 1 : 0);
