// Holds a crew's own body (client/src/crewbody.js) to what docs/sdlc/bodies/spec.md allows. Four checks, each failing on its own:
//   node scripts/body-check.mjs [crew] [count] [bones] [cover] [fallback]      without a check's name: all four
//     count     the triangles of the soldier as he is drawn, head and kit included (his rifle not), close by and far off,
//               against the bound, his materials against the common body's, and the size of his texture
//     bones     the skeleton's bones and the clips, by name and number, of a soldier in the common body and of one in his own;
//               and that every corner of the new body hangs on bones that are there, in shares that add up to 1
//     cover     how far the new body stands outside what a shot hits (HIT in client/src/characters.js), piece by piece, in
//               every stance of STANCES: cloth may stand out LOOSE centimetres, and the common body's own figures beside it
//     fallback  a body that cannot be made: the crew wears the common one, and the page says so once
// The picture of what a shot hits is `node scripts/aim-lab.mjs volumes out.jpg crew=<crew>`.
// Needs the dev server: npx vite --port 5177 (BASE overrides the address). Exit code 1 when a check fails.
import { launch } from './browser.mjs';
import { CROUCH_SCALE } from '../shared/collision.js';
const NEAR = 22800, FAR = 11400, LOOSE = 5, CLOTH = ['jacket', 'sleeve', 'leg', 'pocket', 'cargo'];      // the spec's bound on triangles; how far cloth may stand outside a hit volume, cm, and which pieces are cloth
const args = process.argv.slice(2), CHECKS = ['count', 'bones', 'cover', 'fallback'], want = args.filter((a) => CHECKS.includes(a)), crew = args.find((a) => !CHECKS.includes(a)) || 'hillmen';
const run = (c) => !want.length || want.includes(c);
const { browser, page, errors } = await launch({ width: 800, height: 600 });
const said = []; page.on('console', (m) => { if (m.type() === 'warning') said.push(m.text()); });
await page.goto(`${process.env.BASE || 'http://127.0.0.1:5177'}/?q=low`);
await page.waitForFunction(() => window.__irontide?.chars.looks);
const res = await page.evaluate(async ({ crew, CROUCH, cover }) => {
  const { chars, crews, THREE } = window.__irontide, { HIT, HEAD, HEAD_R } = await import('/src/characters.js'), { triParts, PARTS } = await import('/src/crewkit.js');
  const stage = () => { const c = document.createElement('canvas'); c.width = c.height = 64; return chars.preview(c); };
  const A = stage(), B = stage();                           // one soldier in the common body, one in the crew's own
  chars.common = true; A.show(crew); chars.common = false; chars.drafts = true; B.show(crew); chars.drafts = false;      // common: also for a crew whose own body the owner has passed
  const old = A.body.look, own = B.body.look, out = {};
  if (own === old) return { error: `${crew} has no body of its own, or it could not be made` };

  // ---- count: what is drawn of him
  const drawn = (body, far) => {
    body.plain = null; body.far(far);
    let tris = 0, map = 0; const mats = new Set();
    const walk = (o) => {
      if (!o.visible || o === body.gun) return;
      if (o.isMesh && o.material.visible) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; mats.add(o.material.uuid); if (body.skin.includes(o)) map = [o.material.map.image.width, o.material.map.image.height, o.material.normalMap ? 1 : 0]; }
      o.children.forEach(walk);
    };
    walk(body.root);
    return { tris: Math.round(tris), mats: mats.size, map };
  };
  out.count = { old: [drawn(A.body, false), drawn(A.body, true)], own: [drawn(B.body, false), drawn(B.body, true)] };
  A.body.far(false); B.body.far(false);

  // ---- bones: the skeleton and the clips of both soldiers, and what the new body's corners hang on
  const frame = (body) => ({ bones: body.skin[0].skeleton.bones.map((b) => b.name), clips: Object.keys(body.act).sort().map((k) => { const c = body.act[k].getClip(); return `${k}: ${c.duration.toFixed(3)} s, ${c.tracks.length} tracks`; }) });
  const hang = (geo, bones) => {
    const I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, used = new Set(); let top = 0, off = 0, bad = 0;
    for (let i = 0; i < I.count; i++) { let sum = 0; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k), b = I.getComponent(i, k); sum += w; if (w > 0) { used.add(b); top = Math.max(top, b); } if (!(w >= 0)) bad++; } off = Math.max(off, Math.abs(sum - 1)); }
    for (const k of ['position', 'normal', 'uv']) { const a = geo.attributes[k].array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) bad++; }
    return { corners: I.count, used: used.size, top, off, bad, ok: top < bones && off < 1e-3 && !bad };
  };
  const fa = frame(A.body), fb = frame(B.body);
  out.bones = { old: fa, own: fb, same: JSON.stringify(fa) === JSON.stringify(fb), near: hang(own.geo, fb.bones.length), far: hang(own.far, fb.bones.length), common: hang(old.geo, fa.bones.length) };

  // ---- cover: each corner of the body, where the skeleton puts it, against the volumes a shot is tested on
  if (cover) {
    const D = Math.PI / 180, v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), ab = new THREE.Vector3();
    const pose = (body, { clip = 'Idle', at = 0.4, aim = 0, run = 0, crouch = false, lean = 0 }) => {
      body.unlean();
      for (const k in body.act) { body.act[k].setEffectiveWeight(k === clip ? 1 : 0); body.act[k].time = k === clip ? at : 0; }
      body.mixer.update(0); body.mixer.update(1e-4);
      body.root.scale.set(1, crouch ? CROUCH : 1, 1); body.root.position.set(0, 0, 0); body.root.rotation.y = 0;
      if (lean) { body.keep(); body.lean(lean); }
      body.hold(aim, run, 0, 0, 0); body.root.updateMatrixWorld(true);
    };
    const STANCES = { standing: {}, 'sights up': { aim: 1 }, walking: { clip: 'Walk', at: 0.3 }, 'walking, later': { clip: 'Walk', at: 0.8 }, 'running, a stride': { clip: 'Run', at: 0.12, run: 1 }, 'running, the other': { clip: 'Run', at: 0.47, run: 1 },
      'crouched, sights up': { crouch: true, aim: 1 }, 'leaning right': { lean: 1, aim: 1 }, 'leaning left': { lean: -1, aim: 1 } };
    /** How far each corner of the body's mesh is outside the nearest volume, cm (0: inside), by piece: { piece: [most, where that was, corners outside, corners] }. */
    const outside = (body, parts, into) => {
      const mesh = body.skin[0], n = mesh.geometry.attributes.position.count, vol = HIT.map(([from, to, r]) => [new THREE.Vector3().setFromMatrixPosition(body.bones[from].matrixWorld), new THREE.Vector3().setFromMatrixPosition(body.bones[to].matrixWorld), r]);
      const head = new THREE.Vector3().fromArray(HEAD).applyMatrix4(body.bones.Head.matrixWorld);
      for (const [what, from, to] of parts) for (let i = from; i < to; i++) {
        mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
        let d = v.distanceTo(head) - HEAD_R;
        for (const [p, q, r] of vol) { ab.subVectors(q, p); const t = Math.max(0, Math.min(1, a.subVectors(v, p).dot(ab) / (ab.lengthSq() || 1))); d = Math.min(d, b.copy(p).addScaledVector(ab, t).distanceTo(v) - r); }
        const row = into[what] || (into[what] = { most: 0, out: 0, n: 0 }); row.n++; if (d > 0) row.out++; if (d * 100 > row.most) row.most = d * 100;
      }
    };
    const common = () => {                                  // the common body's corners by part (crewkit.js): a corner belongs to the part of a triangle it is in
      const { part, at, tris } = triParts(chars.bodyMesh), of = new Int8Array(old.geo.attributes.position.count).fill(-1), lists = PARTS.map(() => []), g = old.geo, ix = g.index;
      if (g === chars.bodyMesh.geometry) for (let t = 0; t < tris; t++) for (let k = 0; k < 3; k++) of[at(t * 3 + k)] = part[t];
      else for (let i = 0; i < ix.count; i++) of[ix.getX(i)] = 0;      // the body without its helmet is another list of corners: taken as one piece
      const all = []; for (let i = 0; i < of.length; i++) if (of[i] >= 0) (g === chars.bodyMesh.geometry ? lists[of[i]] : all).push(i);
      return g === chars.bodyMesh.geometry ? PARTS.map((p, k) => [p, lists[k]]) : [['the common body', all]];
    };
    out.cover = { own: {}, old: {}, stances: Object.keys(STANCES) };
    const partsOld = common();
    for (const [name, P] of Object.entries(STANCES)) {
      const mine = {}, theirs = {};
      pose(B.body, P); outside(B.body, own.geo.userData.parts, mine);
      pose(A.body, P);
      { const mesh = A.body.skin[0], vol = HIT.map(([from, to, r]) => [new THREE.Vector3().setFromMatrixPosition(A.body.bones[from].matrixWorld), new THREE.Vector3().setFromMatrixPosition(A.body.bones[to].matrixWorld), r]), head = new THREE.Vector3().fromArray(HEAD).applyMatrix4(A.body.bones.Head.matrixWorld);
        for (const [what, list] of partsOld) for (const i of list) {
          mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
          let d = v.distanceTo(head) - HEAD_R;
          for (const [p, q, r] of vol) { ab.subVectors(q, p); const t = Math.max(0, Math.min(1, a.subVectors(v, p).dot(ab) / (ab.lengthSq() || 1))); d = Math.min(d, b.copy(p).addScaledVector(ab, t).distanceTo(v) - r); }
          const row = theirs[what] || (theirs[what] = { most: 0, out: 0, n: 0 }); row.n++; if (d > 0) row.out++; if (d * 100 > row.most) row.most = d * 100;
        } }
      for (const [side, got] of [['own', mine], ['old', theirs]]) for (const [what, r] of Object.entries(got)) {
        const row = out.cover[side][what] || (out.cover[side][what] = { most: 0, in: '', out: 0, n: 0 });
        row.n += r.n; row.out += r.out; if (r.most > row.most) { row.most = r.most; row.in = name; }
      }
    }
  }

  // ---- fallback: the body cannot be made (its skeleton is taken away for the try), twice over
  { const sk = chars.bodyMesh.skeleton, keep = sk.boneInverses, key = crew + '+', made = chars.looks.get(key);
    chars.looks.delete(key); sk.boneInverses = []; chars.drafts = true;
    let worn = null, threw = '';
    try { B.show(crew); B.show(crew); worn = B.body.look; } catch (e) { threw = e.message; }
    out.fallback = { common: !!worn && worn.geo === old.geo && !worn.far, threw };
    sk.boneInverses = keep; chars.looks.set(key, made); chars.drafts = false; }
  out.name = crews[crew].name;
  return out;
}, { crew, CROUCH: CROUCH_SCALE, cover: run('cover') });
let bad = 0; const fail = (t) => { console.log(`  FAIL ${t}`); bad++; };
if (res.error) { console.log(res.error); await browser.close(); process.exit(1); }
const n = (v) => v.toLocaleString('en');
if (run('count')) {
  const { old, own } = res.count;
  console.log(`count · ${res.name} as he is drawn, head and kit included, without his rifle`);
  console.table({ "the common body": { 'triangles close by': old[0].tris, 'far off': old[1].tris, materials: old[0].mats, texture: `${old[0].map[0]} × ${old[0].map[1]}${old[0].map[2] ? ' and a map of its bumps' : ''}` },
    'a body of his own': { 'triangles close by': own[0].tris, 'far off': own[1].tris, materials: own[0].mats, texture: `${own[0].map[0]} × ${own[0].map[1]}${own[0].map[2] ? ' and a map of its bumps' : ''}` }, 'the bound': { 'triangles close by': NEAR, 'far off': FAR, materials: old[0].mats, texture: '1024 × 1024' } });
  if (own[0].tris > NEAR) fail(`${n(own[0].tris)} triangles close by, the bound is ${n(NEAR)}`);
  if (own[1].tris > FAR) fail(`${n(own[1].tris)} triangles far off, the bound is ${n(FAR)}`);
  if (own[0].mats > old[0].mats || own[1].mats > old[1].mats) fail(`${Math.max(own[0].mats, own[1].mats)} materials, the common body is drawn with ${old[0].mats}`);
  if (own[0].map[0] > 1024 || own[0].map[1] > 1024) fail(`a texture of ${own[0].map[0]} × ${own[0].map[1]}, one of 1024 is allowed`);
}
if (run('bones')) {
  const { old, own, same, near, far, common } = res.bones;
  console.log(`bones · the common body: ${old.bones.length} bones, clips ${old.clips.join('; ')}`);
  console.log(`        a body of his own: ${own.bones.length} bones, clips ${own.clips.join('; ')}`);
  console.log(`        by name and number: ${same ? 'the same' : 'NOT the same'}`);
  console.table({ 'the common body': common, 'his own, close by': near, 'his own, far off': far }, ['corners', 'used', 'top', 'off', 'bad']);
  console.log('        used: bones that move a corner; top: the highest bone a corner names; off: the most a corner\'s shares are off 1; bad: shares or places that are no number');
  if (!same) { fail('the skeleton or the clips differ'); for (let i = 0; i < Math.max(old.bones.length, own.bones.length); i++) if (old.bones[i] !== own.bones[i]) console.log(`    bone ${i}: ${old.bones[i]} / ${own.bones[i]}`); }
  for (const [what, h] of [['close by', near], ['far off', far]]) if (!h.ok) fail(`the body ${what}: a corner names bone ${h.top} of ${own.bones.length}, shares are off 1 by ${h.off.toFixed(4)}, ${h.bad} are no number`);
}
if (run('cover')) {
  const rows = (side) => Object.fromEntries(Object.entries(res.cover[side]).map(([what, r]) => [what, { 'outside, cm at most': +r.most.toFixed(1), in: r.in, 'corners outside %': Math.round(r.out / r.n * 100) }]));
  console.log(`cover · how far the body stands outside what a shot hits, in ${res.cover.stances.length} stances (${res.cover.stances.join(', ')})`);
  console.log('a body of his own, piece by piece:'); console.table(rows('own'));
  console.log('the common body, part by part:'); console.table(rows('old'));
  for (const [what, r] of Object.entries(res.cover.own)) if (CLOTH.includes(what) && r.most > LOOSE + 0.05) fail(`${what}: its cloth stands ${r.most.toFixed(1)} cm outside what a shot hits (${r.in}), ${LOOSE} is allowed`);
}
if (run('fallback')) {
  const lines = said.filter((t) => t.includes('no body of its own could be made'));
  console.log(`fallback · with the body made impossible he was dressed twice: ${res.fallback.common ? 'he wears the common body' : 'he does NOT wear the common body'}; the page said so ${lines.length} time${lines.length === 1 ? '' : 's'}${lines[0] ? `: "${lines[0]}"` : ''}`);
  if (!res.fallback.common) fail(`he does not wear the common body${res.fallback.threw ? ` (${res.fallback.threw})` : ''}`);
  if (lines.length !== 1) fail(`the page said so ${lines.length} times, once is right`);
}
console.log('errors:', errors.length, errors.slice(0, 3).join(' | '));
console.log(bad || errors.length ? `${bad + errors.length} broken` : 'the body holds');
await browser.close();
process.exit(bad || errors.length ? 1 : 0);
