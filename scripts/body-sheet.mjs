// A crew's own body (client/src/crewbody.js) beside the common one it replaces, in the same pose and light: the sheet a
// body is judged on (docs/sdlc/bodies/spec.md, stage 1). Left of each pair is the common body, right the crew's own.
//   node scripts/body-sheet.mjs <out folder> [crew] [only=front,run-side,...] [bg=#8d9399]
//     writes <view>.jpg for every view, sheet.jpg with all of them, and prints the triangles of both, close by and far off
//     views: front side back · run-side run-front · crouch-front crouch-side · lean-right lean-left · lying lying-low ·
//            close-front close-back close-arm close-legs close-boots close-stride close-knee · far (the size on a 1600 × 900 screen at 15 and 40 m, and that enlarged) ·
//            far-form (what is drawn far off, seen close: what the plain form leaves out)
// Needs the dev server: npx vite --port 5177 (BASE overrides the address).
import { launch } from './browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { CROUCH_SCALE } from '../shared/collision.js';
const [out, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.filter((a) => a.includes('=')).map((a) => a.split('='))), crew = rest.find((a) => !a.includes('=')) || 'hillmen';
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await launch({ width: 1400, height: 900 });
await page.goto(`${process.env.BASE || 'http://127.0.0.1:5177'}/?q=low`);
await page.waitForFunction(() => window.__irontide?.chars.looks);
const res = await page.evaluate(async ({ crew, only, bg, CROUCH }) => {
  const { chars, crews, THREE } = window.__irontide, W = 600, H = 800;
  const c = document.createElement('canvas'); c.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:-1`; document.body.append(c);
  const p = chars.preview(c), body = p.body, cam = p.cam;
  chars.common = true; p.show(crew); const old = body.look; chars.common = false;      // the common body, also for a crew whose own is passed
  chars.drafts = true; p.show(crew); const own = body.look; chars.drafts = false;
  if (own === old) return { error: 'no body of its own was made for ' + crew };
  p.frame(0, 0);                                            // sizes the picture
  const ground = new THREE.Mesh(new THREE.CircleGeometry(4, 40), new THREE.MeshStandardMaterial({ color: 0x6f757a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.visible = false; p.scene.add(ground);
  const tris = (L, far) => { const g = far && L.far ? L.far : L.geo; let n = (g.index ? g.index.count : g.attributes.position.count) / 3; for (const [, near, plain] of L.kit) { const k = far && plain ? plain : near; n += (k.index ? k.index.count : k.attributes.position.count) / 3; } return Math.round(n); };
  const count = { old: [tris(old, false), tris(old, true)], own: [tris(own, false), tris(own, true)] };
  let held = [0, 0];                                        // how he holds the rifle in the pose he stands in: each body holds it its own way (reach in crewbody.js)
  const dress = (L, far) => { body.plain = null; body.look = L; body.far(far); for (const m of body.skin) { m.material = L.body; m.geometry = far && L.far ? L.far : L.geo; } if (!body.dead) body.hold(held[0], held[1], 0, 0, 0); };
  /** Stands him as asked. clip: Idle, Walk or Run, at: seconds into it; aim, run: how he holds the rifle; crouch; lean: -1 to 1. */
  const pose = ({ clip = 'Idle', at = 0.4, aim = 0, run = 0, crouch = false, lean = 0 }) => {
    body.unlean();
    for (const k in body.act) { body.act[k].setEffectiveWeight(k === clip ? 1 : 0); body.act[k].time = k === clip ? at : 0; }
    body.mixer.update(0); body.mixer.update(1e-4);
    body.root.scale.set(1, crouch ? CROUCH : 1, 1); body.root.position.set(0, 0, 0);
    if (lean) { body.keep(); body.lean(lean); }
    held = [aim, run]; body.hold(aim, run, 0, 0, 0);
  };
  const look = (turn, y = 0.93, d = 5, up = 0.024) => { body.root.rotation.y = turn + Math.PI; cam.position.set(0, y + d * up, d); cam.lookAt(0, y, 0); };
  const stand = { clip: 'Idle', at: 0.4 }, run = { clip: 'Run', at: 0.12, run: 1 }, crouch = { clip: 'Idle', at: 0.4, crouch: true, aim: 1 }, D = Math.PI / 180;
  const VIEWS = {
    front: [stand, () => look(0)], side: [stand, () => look(90 * D)], back: [stand, () => look(180 * D)], quarter: [stand, () => look(35 * D)],
    'run-side': [run, () => look(90 * D)], 'run-front': [{ ...run, at: 0.47 }, () => look(30 * D)], 'run-back': [{ ...run, at: 0.3 }, () => look(150 * D)],
    'crouch-front': [crouch, () => look(30 * D, 0.72)], 'crouch-side': [crouch, () => look(90 * D, 0.72)],
    'lean-right': [{ ...stand, lean: 1, aim: 1 }, () => look(0)], 'lean-left': [{ ...stand, lean: -1, aim: 1 }, () => look(0)],
    'close-front': [stand, () => look(30 * D, 1.3, 2.3)], 'close-back': [stand, () => look(150 * D, 1.3, 2.3)], 'close-arm': [{ ...stand, aim: 1 }, () => look(75 * D, 1.28, 1.9)], 'close-legs': [{ clip: 'Walk', at: 0.3 }, () => look(40 * D, 0.5, 2.5)],
    'close-boots': [stand, () => look(60 * D, 0.2, 2, 0.2)], 'close-stride': [{ ...run, at: 0.47 }, () => look(30 * D, 0.92, 2.4)], 'close-knee': [{ ...run, at: 0.47 }, () => look(55 * D, 0.5, 1.7)],
  };
  const FAR = { 'far-form': [stand, () => look(30 * D)], 'far-form-back': [{ ...stand, aim: 1 }, () => look(150 * D)] };      // the far-off forms, seen close
  const names = only.length ? only : [...Object.keys(VIEWS), 'lying', 'lying-low', 'far', ...Object.keys(FAR)];
  const pair = () => { const s = document.createElement('canvas'); s.width = W * 2; s.height = H + 30; const g = s.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, s.width, s.height); return [s, g]; };
  const label = (g, name, extra = ['', '']) => {
    g.fillStyle = '#20262c'; g.fillRect(0, 0, W * 2, 30); g.font = '600 15px system-ui'; g.textAlign = 'left'; g.fillStyle = '#e8e2d0';
    g.fillText(`${name} · today's body${extra[0]}`, 12, 20); g.fillText(`${name} · a body of their own${extra[1]}`, W + 12, 20);
    g.fillStyle = '#20262c'; g.fillRect(W - 1, 30, 2, H);
  };
  const shots = {}, both = (g, far = false) => { [old, own].forEach((L, k) => { dress(L, far); p.draw(); g.drawImage(c, k * W, 30, W, H); }); };
  const n = (k) => count[k].map((v) => v.toLocaleString('en')).join(' close by, ') + ' far off';
  for (const name of names) {
    const [s, g] = pair();
    if (VIEWS[name]) { const [P, view] = VIEWS[name]; pose(P); view(); both(g); label(g, name, [` · ${count.old[0].toLocaleString('en')} triangles`, ` · ${count.own[0].toLocaleString('en')} triangles`]); }
    else if (FAR[name]) { if (body.dead) continue; const [P, view] = FAR[name]; pose(P); view(); both(g, true); label(g, name, [` · ${count.old[1].toLocaleString('en')} triangles`, ` · ${count.own[1].toLocaleString('en')} triangles`]); }
    else if (name === 'lying' || name === 'lying-low') {
      if (!body.dead) {                                     // killed once, by a shot from the front: both bodies are drawn in the pose he comes to rest in
        pose(stand); body.root.rotation.y = Math.PI; body.root.updateMatrixWorld(true);
        const world = chars.world; chars.world = { near: () => [{ solid: true, minY: -2, maxY: 0, cx: 0, cy: -1, cz: 0, br: 60, hx: 40, hy: 1, hz: 40, cos: 1, sin: 0 }], killY: -50 };
        p.scene.add(body.loose); body.die({ vx: 0, vz: 0, dir: [0.25, 0.15, -1], power: 2.2, head: false });
        for (let i = 0; i < 1500 && !body.rag.asleep; i++) body.fall(1 / 60, false, true);
        body.rag.pose(); chars.world = world;
      }
      body.root.updateMatrixWorld(true); const h = new THREE.Vector3(), at = new THREE.Vector3();      // his middle: between head, hips and feet
      for (const b of ['Head', 'Hips', 'LeftFoot', 'RightFoot']) h.addScaledVector(at.setFromMatrixPosition(body.bones[b].matrixWorld), 0.25);
      ground.visible = true; if (name === 'lying') { cam.position.set(h.x + 2.4, 3.6, h.z + 3.4); cam.lookAt(h.x, 0.1, h.z); } else { cam.position.set(h.x - 3.4, 1.0, h.z + 3.4); cam.lookAt(h.x, 0.15, h.z); }
      both(g); ground.visible = false; label(g, name);
    } else if (name === 'far') {                             // as large as the game draws him at 15 and at 40 m (lens of 55°, screen 900 high), and the 40 m one four times enlarged
      if (body.dead) { body.wear(crews[crew].side, crew); p.scene.add(body.root); body.root.visible = true; }
      const small = (m) => (900 / (2 * m * Math.tan(55 * Math.PI / 360))) / (H / (2 * 5 * Math.tan(12 * Math.PI / 180)));
      pose(stand); g.imageSmoothingQuality = 'high';
      [old, own].forEach((L, k) => [[0, 0.18], [90 * D, 0.42]].forEach(([turn, x]) => {
        look(turn); dress(L, true); p.draw();
        [[15, 0], [40, 0.2]].forEach(([m, dx]) => { const s2 = small(m), w = W * s2, h2 = H * s2; g.drawImage(c, k * W + W * (x + dx) - w / 2, 30 + H * 0.34 - h2, w, h2); });
        const s4 = small(40) * 4; g.drawImage(c, k * W + W * (x + 0.08) - W * s4 / 2, 30 + H * 0.92 - H * s4, W * s4, H * s4);
      }));
      g.fillStyle = '#20262c'; g.font = '13px system-ui'; g.textAlign = 'left';
      for (const k of [0, 1]) { g.fillText('at 15 m and at 40 m, front and side, as large as the game draws him', k * W + 12, 30 + H * 0.34 + 18); g.fillText('the 40 m ones, four times enlarged', k * W + 12, 30 + H * 0.92 + 18); }
      label(g, 'far off', [` · ${count.old[1].toLocaleString('en')} triangles`, ` · ${count.own[1].toLocaleString('en')} triangles`]);
    } else continue;
    shots[name] = s.toDataURL('image/jpeg', 0.92);
  }
  // all of them on one sheet, three pairs across
  const list = Object.keys(shots), cols = 3, k = 0.5, sheet = document.createElement('canvas'); sheet.width = W * 2 * k * cols; sheet.height = 34 + Math.ceil(list.length / cols) * (H + 30) * k;
  const g = sheet.getContext('2d'); g.fillStyle = '#20262c'; g.fillRect(0, 0, sheet.width, sheet.height); g.fillStyle = '#e8e2d0'; g.font = '600 16px system-ui';
  g.fillText(`${crews[crew].name}: today's body (left of each pair, ${n('old')}) and a body of their own (right, ${n('own')}); triangles with head and kit`, 12, 23);
  await Promise.all(list.map((name, i) => new Promise((done) => { const im = new Image(); im.onload = () => { g.drawImage(im, (i % cols) * W * 2 * k, 34 + Math.floor(i / cols) * (H + 30) * k, W * 2 * k, (H + 30) * k); done(); }; im.src = shots[name]; })));
  shots.sheet = sheet.toDataURL('image/jpeg', 0.9);
  return { shots, count };
}, { crew, only: opt.only ? opt.only.split(',') : [], bg: opt.bg || '#8d9399', CROUCH: CROUCH_SCALE });
if (res.error) { console.log(res.error); await browser.close(); process.exit(1); }
for (const [name, url] of Object.entries(res.shots)) writeFileSync(`${out}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
console.log(`triangles with head and kit: today's ${res.count.old[0]} close by, ${res.count.old[1]} far off; own ${res.count.own[0]} close by, ${res.count.own[1]} far off`);
console.log('views:', Object.keys(res.shots).join(' '));
console.log('errors:', errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
