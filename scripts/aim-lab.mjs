// Does a shot go where the player aims, and does it hit what they see? Three looks at the running game.
//   node scripts/aim-lab.mjs volumes <out.jpg>   the soldier in each stance from three sides, with what a shot would hit painted over him
//                                                (red head, yellow body, blue limbs; magenta = drawn but a bullet passes), and the same in numbers
//   node scripts/aim-lab.mjs lean <out.jpg>      the same for a soldier who leans (Q, E), and where his head is against where the leaning player's view is:
//                                                the two must agree, or a player shoots from where nobody can hit him
//   node scripts/aim-lab.mjs slide <out.jpg>     the same for a soldier who slides, and his head against the sliding player's view (SLIDE.eye over his feet)
//   node scripts/aim-lab.mjs rifle <out.jpg>     how he holds his rifle (HOLD in client/src/characters.js): ready, carried at a run, and up along his view when he
//                                                has his sights up; the rifle must lie along his view then, and both hands reach it
//   node scripts/aim-lab.mjs sights <out.png>    each weapon with its sights up, 3x, and a green cross on the screen's centre, where the shot goes
//   node scripts/aim-lab.mjs lag                 how far a shot trails the view while the view turns: 0 is right
//   node scripts/aim-lab.mjs sway                how far the sights drift while they are up, for each weapon standing, kneeling and rested on a bench of
//                                                the training range, against its sheet (shared/weapons.js); and that a round goes where they point
//   node scripts/aim-lab.mjs sway easy           the same question of a match played the easy way (docs/sdlc/shooting-choice/spec.md): the sights must
//                                                stay where they point, standing, at a walk and crouched; and a match that says nothing must drift
// Needs the dev server: npx vite --port 5177 (BASE overrides the address).
import { launch } from './browser.mjs';
import { writeFileSync } from 'node:fs';
import { LEAN, SLIDE, SLIDING, leanBits, leanOf } from '../shared/collision.js';
const [mode, out] = process.argv.slice(2);
const base = process.env.BASE || 'http://127.0.0.1:5177';
const { browser, page, errors } = await launch();
if (mode === 'sway' && out === 'easy') {
  // A deathmatch on Drydock, started as a script starts it, once with `&aim=easy` and once without. The bot is taken out
  // of the fight, so nobody shoots the player while the view is measured. With the mouse still the view against the aim
  // must be 0 in the easy match, to the last digit: there is no drift to be small. Frames are the game's own, a sixtieth
  // of a second each.
  const { WEAPON_ORDER, weaponsOf, spreadOf, WEAPONS } = await import('../shared/weapons.js'), E = weaponsOf('easy'), MIL = 0.001, mil = (v) => (v / MIL).toFixed(2);
  const want = WEAPON_ORDER.map((n) => ({ n, name: E[n].name, beat: 60 / E[n].rpm, cone: spreadOf(E[n], { ads: 1, speed: 0, bloom: E[n].maxBloom, air: false, crouch: false, rested: false }) }));
  const measure = async (aim) => {
    await page.goto(`${base}/?auto=dm&bots=1&dr=0&q=low&level=drydock${aim ? `&aim=${aim}` : ''}`);
    await page.waitForFunction(() => window.__irontide?.game.me?.alive);
    await page.waitForTimeout(1500);
    return page.evaluate(async (want) => {
      const { game, engine } = window.__irontide, me = game.me, cam = engine.camera, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), rows = [];
      for (const e of game.net.sim.ents.values()) if (e.bot) { e.bot = false; e.ai = null; }
      const frames = (n) => { for (let i = 0; i < n; i++) game.frame(1 / 60); }, at = (o) => { game.debugInput = { yaw: me.yaw, pitch: 0, keys: [], ads: true, fire: false, ...o }; };
      const off = () => Math.hypot(cam.rotation.x - me.pitch, cam.rotation.y - me.yaw);
      /** n frames: the furthest the view is from the aim in any of them, rad, and the mean speed over the ground. keys(i): what is held in frame i. */
      const far = (n, keys) => { let m = 0, v = 0; for (let i = 0; i < n; i++) { if (keys) at({ keys: keys(i) }); game.frame(1 / 60); m = Math.max(m, off()); v += Math.hypot(me.vel.x, me.vel.z) / n; } return { far: m, speed: v }; };
      const fired = []; let firing = false; const ray = game.world.raycast.bind(game.world), fire = game.tryFire.bind(game), fwd = new cam.position.constructor();
      game.world.raycast = (ox, oy, oz, dx, dy, dz, max, kind) => { if (firing && kind === 'bullet') { cam.getWorldDirection(fwd); fired.push(Math.acos(Math.min(1, dx * fwd.x + dy * fwd.y + dz * fwd.z))); } return ray(ox, oy, oz, dx, dy, dz, max, kind); };
      game.tryFire = (now) => { firing = true; try { fire(now); } finally { firing = false; } };
      for (const w of want) {
        const row = { weapon: w.n };
        at({ ads: false }); game.switchWeapon(w.n); await wait(1.2); frames(90); me.hp = 100;
        at({}); frames(120); row.up = game.vm.adsT; row.stand = far(600).far;
        const walk = far(360, (i) => [Math.floor(i / 45) % 2 ? 'KeyS' : 'KeyW']); row.walk = walk.far; row.speed = walk.speed;      // forth and back, so no wall ends the walk
        at({ keys: ['KeyC'] }); frames(150); row.kneel = far(300, () => ['KeyC']).far; row.crouched = me.crouch;
        at({}); frames(60);
        if (w.fire) { fired.length = 0; for (let k = 0; k < 4; k++) { at({ fire: true }); await wait(0.4); at({}); await wait(Math.max(0.5, w.beat + 0.4)); } row.rounds = fired.length; row.round = Math.max(0, ...fired); me.ammo[w.n].mag = 5; }
        rows.push(row);
      }
      // What one pull fires (Acceptance 7): the mode key, by the way the game takes a key, goes through the weapon's ways to
      // fire; a long pull in each says what it fires. Real time: a round leaves when the game says it may.
      const modes = {}, pulled = async (n) => { me.reload = null; me.ammo[n].mag = 24; at({ ads: false }); await wait(0.5); at({ ads: false, fire: true }); await wait(1.3); at({ ads: false }); await wait(1.0); return 24 - me.ammo[n].mag; };
      if (want[0].fire) for (const n of ['carbine', 'smg', 'lmg']) {
        at({ ads: false }); game.switchWeapon(n); await wait(1.4); const seen = [];
        for (const _ of game.W[n].modes) { const mode = game.modeOf(n); seen.push([mode, await pulled(n)]); game.down('KeyB'); game.held.delete('KeyB'); await wait(0.1); }
        modes[n] = { seen, back: game.modeOf(n), says: document.querySelector('#ammo .mode')?.textContent };
      }
      return { way: game.aim, table: !!game.W.carbine.easy, rows, modes };
    }, want.map((w) => ({ ...w, fire: aim === 'easy' })));
  };
  const easy = await measure('easy'), bad = [];
  console.table(easy.rows.map((r, i) => ({ weapon: want[i].name, 'standing, mil': mil(r.stand), 'at a walk, mil': `${mil(r.walk)} (${r.speed.toFixed(1)} m/s)`, 'crouched, mil': mil(r.kneel), 'a round off the sights, mil': `${mil(r.round)} (its cone under a worked trigger ${mil(want[i].cone)}, ${r.rounds} rounds)` })));
  if (easy.way !== 'easy' || !easy.table) bad.push(`a match started with &aim=easy is played the ${easy.way} way`);
  easy.rows.forEach((r, i) => {
    const w = want[i];
    if (r.stand !== 0 || r.walk !== 0 || r.kneel !== 0) bad.push(`${w.name}: with the sights up and the mouse still the view left the aim by ${mil(r.stand)} mil standing, ${mil(r.walk)} at a walk, ${mil(r.kneel)} crouched`);
    if (r.up < 0.99) bad.push(`${w.name}: the sights were not up`);
    if (r.speed < 1) bad.push(`${w.name}: the walk was no walk (${r.speed.toFixed(2)} m/s)`);
    if (!r.crouched) bad.push(`${w.name}: the crouch key did not crouch`);
    if (r.rounds < 2 || r.round > w.cone + 0.05 * MIL) bad.push(`${w.name}: a round left ${mil(r.round)} mil off where the sights pointed; its cone is ${mil(w.cone)} at the most (${r.rounds} rounds seen)`);
  });
  { const m = easy.modes, said = (n) => m[n].seen.map(([mode, shots]) => `${mode} ${shots}`).join(', '), fires = (n, want) => m[n].seen.length === want.length && m[n].seen.every(([mode, shots], i) => mode === want[i][0] && (want[i][1] ? shots === want[i][1] : shots >= 2));
    console.log(`the mode key in an easy match, and the rounds one long pull fires: carbine ${said('carbine')}; submachine gun ${said('smg')}; machine gun ${said('lmg')}`);
    if (!fires('carbine', [['auto'], ['three', 3], ['one', 1]]) || m.carbine.back !== 'auto') bad.push(`carbine: the mode key should go auto, three, one and back, firing 3 and 1 a pull; found ${said('carbine')}, then ${m.carbine.back}`);
    if (!fires('smg', [['auto'], ['one', 1]]) || m.smg.back !== 'auto') bad.push(`submachine gun: the mode key should go auto, one and back, firing 1 a pull; found ${said('smg')}, then ${m.smg.back}`);
    if (!fires('lmg', [['auto']]) || m.lmg.back !== 'auto' || m.lmg.says !== 'Auto') bad.push(`machine gun: it has one way to fire; found ${said('lmg')}, then ${m.lmg.back}, the HUD says ${m.lmg.says}`); }
  const real = await measure('');
  const c = real.rows[0], sheet = WEAPONS.carbine.sway.stand;
  console.log(`a match that says nothing: the ${real.way} way; the carbine's view left the aim by up to ${mil(c.stand)} mil standing (its sheet's drift: ${mil(sheet)} mil to a side)`);
  if (real.way !== 'real' || real.table || !(c.stand > sheet)) bad.push(`a match that says nothing is played the ${real.way} way, and its carbine drifts ${mil(c.stand)} mil at the most`);
  console.log('errors:', errors.length); if (errors.length) console.log(errors.slice(0, 3).join('\n'));
  console.log(bad.length || errors.length ? `sway FAILED: ${bad.join('; ')}` : 'sway ok (easy): in an easy match the sights of every weapon stay where they point, standing, at a walk and crouched; a round leaves inside its cone; the mode key goes through the ways each weapon fires; a match that says nothing drifts');
  await browser.close();
  process.exit(bad.length || errors.length ? 1 : 0);
}
if (mode === 'sway') {
  // The drift is measured in the game's own frames, 600 of a sixtieth of a second: ten seconds, which hold whole turns of
  // every part of it (SWAY). The view against where the player aims is what is measured, not the sway's own numbers.
  const { WEAPONS, WEAPON_ORDER, POSITIONS, swayOf } = await import('../shared/weapons.js');
  const want = WEAPON_ORDER.map((n) => ({ n, name: WEAPONS[n].name, scatter: WEAPONS[n].scatter, beat: 60 / WEAPONS[n].rpm, sway: Object.fromEntries(Object.keys(WEAPONS[n].sway).map((p) => [p, swayOf(WEAPONS[n], { speed: 0, crouch: p === 'kneel', rested: p === 'rest' })])) }));
  await page.goto(`${base}/?auto=range&dr=0&q=low`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive);
  await page.waitForTimeout(1500);
  const rows = await page.evaluate(async (want) => {
    const { game, engine } = window.__irontide, me = game.me, cam = engine.camera, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), out = [];
    const put = (x, z) => { me.pos.set(x, 0, z); me.vel.set(0, 0, 0); }, frames = (n) => { for (let i = 0; i < n; i++) game.frame(1 / 60); };
    const off = () => [cam.rotation.x - me.pitch, cam.rotation.y - me.yaw];
    /** Ten seconds of frames: the drift's sigma about the aim, to a side and up, rad, and the furthest the view went between two frames. */
    const drift = () => { let sp = 0, sy = 0, step = 0, last = off(); for (let i = 0; i < 600; i++) { game.frame(1 / 60); const o = off(); sp += o[0] * o[0]; sy += o[1] * o[1]; step = Math.max(step, Math.hypot(o[0] - last[0], o[1] - last[1])); last = o; } return { p: Math.sqrt(sp / 600), y: Math.sqrt(sy / 600), step }; };
    const fired = []; let firing = false; const ray = game.world.raycast.bind(game.world), fire = game.tryFire.bind(game), fwd = new cam.position.constructor();
    game.world.raycast = (ox, oy, oz, dx, dy, dz, max, kind) => { if (firing && kind === 'bullet') { cam.getWorldDirection(fwd); fired.push(Math.acos(Math.min(1, dx * fwd.x + dy * fwd.y + dz * fwd.z))); } return ray(ox, oy, oz, dx, dy, dz, max, kind); };
    game.tryFire = (now) => { firing = true; try { fire(now); } finally { firing = false; } };
    for (const w of want) {
      const row = { weapon: w.n }, at = (o) => { game.debugInput = { yaw: 0, pitch: 0, keys: [], ads: true, fire: false, ...o }; };
      put(0, 4); at({ ads: false }); game.switchWeapon(w.n); await wait(1.2); frames(90);
      const down = Math.hypot(...off());                                      // the sights down: the view is the aim
      at({}); frames(120); const first = []; for (let i = 0; i < 90; i++) { game.frame(1 / 60); first.push(...off()); }
      row.stand = drift();
      fired.length = 0; for (let k = 0; k < 4; k++) { at({ fire: true }); await wait(0.4); at({}); await wait(Math.max(0.5, w.beat + 0.4)); }      // real frames: a round leaves when the game says it may
      await wait(1.5); frames(120);                                           // the shake of the shots has gone
      row.rounds = fired.length; row.round = Math.max(0, ...fired); me.ammo[w.n].mag = 5;
      at({ ads: false }); frames(60); at({}); frames(120); const second = []; for (let i = 0; i < 90; i++) { game.frame(1 / 60); second.push(...off()); }
      let dot = 0, a2 = 0, b2 = 0; first.forEach((v, i) => { dot += v * second[i]; a2 += v * v; b2 += second[i] * second[i]; }); row.again = dot / Math.sqrt(a2 * b2);
      at({ keys: ['KeyC'] }); frames(150); row.kneel = drift(); row.crouched = me.crouch;
      if (w.sway.rest) { at({ ads: false }); put(4, 1.62); frames(60); at({}); frames(150); row.restedNow = me.rested; row.rest = drift(); }
      row.down = down; out.push(row);
    }
    return out;
  }, want);
  const MIL = 0.001, mil = (v) => (v / MIL).toFixed(2), bad = [];
  console.table(rows.map((r, i) => {
    const w = want[i], o = { weapon: w.name };
    for (const p of ['stand', 'kneel', 'rest']) {
      if (!w.sway[p]) { o[`${POSITIONS[p]}, mil`] = p === 'rest' ? 'does not rest' : '-'; continue; }
      const got = r[p], far = Math.max(Math.abs(got.p / w.sway[p] - 1), Math.abs(got.y / w.sway[p] - 1));
      o[`${POSITIONS[p]}, mil`] = `${mil(got.y)} to a side, ${mil(got.p)} up (sheet ${mil(w.sway[p])})`;
      if (far > 0.1) bad.push(`${w.name} ${POSITIONS[p]}: the drift is ${mil(got.y)} and ${mil(got.p)} mil, the sheet says ${mil(w.sway[p])}`);
      if (got.step > 0.4 * w.sway[p]) bad.push(`${w.name} ${POSITIONS[p]}: the view went ${mil(got.step)} mil between two frames`);
    }
    o['a round off the sights, mil'] = `${mil(r.round)} (scatter ${mil(w.scatter)}, ${r.rounds} rounds)`;
    if (r.rounds < 3 || r.round > w.scatter + 0.05 * MIL) bad.push(`${w.name}: a round left ${mil(r.round)} mil off where the sights pointed; its scatter is ${mil(w.scatter)} (${r.rounds} rounds seen)`);
    if (r.down > 0.01 * MIL) bad.push(`${w.name}: with the sights down the view is ${mil(r.down)} mil off the aim`);
    if (!(Math.abs(r.again) < 0.9)) bad.push(`${w.name}: sights raised a second time drift as the first time did (alike by ${r.again.toFixed(2)})`);
    if (!r.crouched) bad.push(`${w.name}: the crouch key did not crouch`);
    if (w.sway.rest && !r.restedNow) bad.push(`${w.name}: not rested at the bench`);
    o['second raise like the first'] = r.again.toFixed(2);
    return o;
  }));
  console.log('errors:', errors.length); if (errors.length) console.log(errors.slice(0, 3).join('\n'));
  console.log(bad.length || errors.length ? `sway FAILED: ${bad.join('; ')}` : 'sway ok: every weapon drifts by its sheet in every position, to a tenth; a round leaves inside its scatter of where the sights point');
  await browser.close();
  process.exit(bad.length || errors.length ? 1 : 0);
}
const body = mode === 'volumes' || mode === 'lean' || mode === 'slide' || mode === 'rifle', R = leanBits(1), L = leanBits(-1), UP = 16;      // UP: the sights-up flag
const STANCES = mode === 'lean' ? [['standing', 0, 0], ['leaning right', 0, R], ['leaning left', 0, L], ['leaning right, walking', 1.7, R], ['crouching', 0, 1], ['crouched, leaning right', 0, 1 | R], ['crouched, leaning left', 0, 1 | L]]
  : mode === 'rifle' ? [['standing', 0, 0], ['walking', 1.7, 0], ['running', 5.5, 0], ['sights up', 0, UP], ['sights up, 20° up', 0, UP, 0, 20], ['sights up, 20° down', 0, UP, 0, -20], ['walking, sights 50° left', 1.7, UP, 50], ['crouched, sights up', 0, 1 | UP], ['leaning right, sights up', 0, UP | R]]
  : mode === 'slide' ? [['running', 6.7, 0], ['sliding, at its start', 8, 1 | SLIDING], ['sliding, at its end', 3.2, 1 | SLIDING], ['crouching', 0, 1]]
  : [['standing', 0, 0], ['walking', 1.7, 0], ['running', 5.5, 0], ['running, eyes 50° to his left', 4.4, 0, 50], ['crouching', 0, 1], ['crouched, moving', 2.2, 1]];      // name, speed in m/s, state flags, degrees his view is to the left of his way, degrees it is up
await page.goto(`${base}/?auto=dm&bots=1&level=drydock&dr=0&q=${body ? 'low' : 'medium'}`);
await page.waitForFunction(() => window.__irontide?.game.me?.alive && window.__irontide.chars.map.size > 0);
await page.waitForTimeout(800);
const res = await page.evaluate(async ({ mode, body, states }) => {
  const { game, engine, chars } = window.__irontide, sim = game.net.sim, me = game.me, rad = Math.PI / 180;
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), now = () => performance.now() / 1000;
  game.net.paused = true;                                   // the match stands still: only this script moves anything
  let after = null; const render = engine.render.bind(engine), V3 = engine.camera.position.constructor;

  if (body) {
    const c = [...chars.map.values()][0];
    let best = -1, x, z;                                    // the most open floor of a few hundred tries
    for (let i = 0; i < 600; i++) {
      const p = sim.nav.randomPoint(); let open = 0;
      for (let r = 1; r <= 9; r++) { let ok = true; for (let k = 0; k < 12; k++) if (!sim.nav.walkable(p.x + Math.cos(k * 0.5236) * r, p.z + Math.sin(k * 0.5236) * r)) ok = false; if (!ok) break; open = r; }
      if (open > best) { best = open; x = p.x; z = p.z; }
    }
    const y = game.world.floorAt(x, 1.5, z, 3) ?? 0, dist = Math.min(7, best - 0.5), fov = 2 * Math.atan(1.35 / dist) / rad, A = document.createElement('canvas'), B = document.createElement('canvas');
    let va = 0;
    c.body.root.traverse((o) => { o.castShadow = false; });
    engine.render = (dt) => {
      const cam = engine.camera; cam.position.set(c.pos.x + Math.sin(va) * dist, y + 1.0, c.pos.z - Math.cos(va) * dist); cam.lookAt(c.pos.x, y + 0.95, c.pos.z);
      if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
      game.vm.root.visible = false; render(dt);
      if (!after) return;
      const gl = engine.canvas; A.width = B.width = gl.width; A.height = B.height = gl.height;
      A.getContext('2d').drawImage(gl, 0, 0);               // with him, then without: where the two differ, he is drawn
      c.body.root.visible = false; render(0); B.getContext('2d').drawImage(gl, 0, 0); c.body.root.visible = true;
      cam.updateMatrixWorld(); const f = after; after = null; f();
    };
    const views = [['front', 0], ['side', 90], ['back', 180]];
    const cw = 320, ch = 330, sheet = document.createElement('canvas'); sheet.width = cw * states.length; sheet.height = ch * views.length;
    const g = sheet.getContext('2d'), rows = [];
    for (const [vi, [view, deg]] of views.entries()) for (const [si, [name, speed, flags, look = 0, tilt = 0]] of states.entries()) {
      const face = 90 * rad, yaw = -face, fx = -Math.sin(yaw), fz = -Math.cos(yaw), pitch = tilt * rad, hold = { off: 0, right: 0, left: 0 }, n = { seen: 0, hit: 0, both: 0, head: 0, headHit: 0, headAsHead: 0 }, at = { side: 0, up: 0, ahead: 0 };
      for (let k = 0; k < (speed ? 6 : 1); k++) {
        const t0 = now() - game.interp, lead = 0.75 + k * 0.07, sx = x - fx * speed * lead, sz = z - fz * speed * lead;      // he is on the open spot when the picture is taken
        const eyes = yaw + look * rad;
        c.push(t0, [c.id, sx, y, sz, eyes, pitch, flags, 0, 100, 1]);
        c.buf = [{ t: t0, x: sx, y, z: sz, yaw: eyes, pitch, flags }, { t: t0 + 9, x: sx + fx * speed * 9, y, z: sz + fz * speed * 9, yaw: eyes, pitch, flags }];
        c.placed = false; va = face + deg * rad; c.body.gun.visible = mode === 'rifle';
        await wait(lead);
        await new Promise((r) => { after = r; });
        const cam = engine.camera, W = A.width, H = A.height, a = A.getContext('2d').getImageData(0, 0, W, H).data, b = B.getContext('2d').getImageData(0, 0, W, H).data, p = new V3(), o = cam.position;
        let x0 = W, x1 = 0, y0 = H, y1 = 0;                  // his box on the screen
        for (const dx of [-1.1, 1.1]) for (const dy of [0, 2.05]) for (const dz of [-1.1, 1.1]) { p.set(c.pos.x + dx, c.pos.y + dy, c.pos.z + dz).project(cam); const X = (p.x * 0.5 + 0.5) * W, Y = (-p.y * 0.5 + 0.5) * H; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
        x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(W - 1, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(H - 1, Math.ceil(y1));
        const head = new V3(0, 10, 1.5).applyMatrix4(c.body.bones.Head.matrixWorld), top = head.clone(); top.y += 0.105;
        if (mode === 'rifle') {                              // the rifle against his view, in the world, and each wrist against its hold
          const cp = Math.cos(pitch), view = new V3(-Math.sin(eyes) * cp, Math.sin(pitch), -Math.cos(eyes) * cp), gun = new V3(0, 0, -1).transformDirection(c.body.gun.matrixWorld), h = c.body.holdOff(view);
          hold.off = Math.max(hold.off, gun.angleTo(view) / rad); hold.right = Math.max(hold.right, h.right); hold.left = Math.max(hold.left, h.left); hold.arm = h.arm;
          const m = new V3(0, 0.04, -0.68).applyMatrix4(c.body.gun.matrixWorld), eye = (flags & 1 ? 1.05 : 1.62), sy = Math.sin(eyes), cy = Math.cos(eyes), dx = m.x - c.pos.x, dz = m.z - c.pos.z;
          hold.muzzle = [dx * cy - dz * sy, m.y - c.pos.y - eye, -dx * sy - dz * cy];      // the muzzle from his eye: to his right, up, ahead
        }
        at.side += ((head.x - c.pos.x) * Math.cos(yaw) - (head.z - c.pos.z) * Math.sin(yaw)) / (speed ? 6 : 1); at.up += (head.y - c.pos.y) / (speed ? 6 : 1); at.ahead += ((head.x - c.pos.x) * fx + (head.z - c.pos.z) * fz) / (speed ? 6 : 1);      // the head's middle: to his right of his feet, above them, ahead of them
        at.joints = Object.fromEntries(['Hips', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightLeg', 'RightFoot', 'RightToeBase', 'LeftHand'].map((j) => { const e = c.body.bones[j].matrixWorld.elements; return [j, [e[13] - c.pos.y, (e[12] - c.pos.x) * fx + (e[14] - c.pos.z) * fz]]; }));      // each joint: over his feet's floor, and ahead of them
        head.project(cam); top.project(cam);
        const hx = (head.x * 0.5 + 0.5) * W, hy = (-head.y * 0.5 + 0.5) * H, hr = Math.abs(top.y - head.y) * 0.5 * H;
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1, over = k ? null : new ImageData(bw, bh);
        for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
          const i = (Y * W + X) * 4, seen = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40;
          p.set((X + 0.5) / W * 2 - 1, -((Y + 0.5) / H * 2 - 1), 0.5).unproject(cam).sub(o).normalize();
          const h = c.hit(o, p, 100), inHead = Math.hypot(X - hx, Y - hy) < hr;
          if (seen) n.seen++; if (h) n.hit++; if (seen && h) n.both++;
          if (seen && inHead) { n.head++; if (h) n.headHit++; if (h?.zone === 'head') n.headAsHead++; }
          if (!over) continue;
          const j = ((Y - y0) * bw + (X - x0)) * 4, col = h ? (h.zone === 'head' ? [255, 40, 40] : h.zone === 'body' ? [255, 210, 0] : [40, 140, 255]) : [255, 0, 255];
          if (h || seen) { over.data[j] = col[0]; over.data[j + 1] = col[1]; over.data[j + 2] = col[2]; over.data[j + 3] = h ? (seen ? 80 : 210) : 200; }
        }
        if (over) {
          const tmp = document.createElement('canvas'); tmp.width = bw; tmp.height = bh; tmp.getContext('2d').putImageData(over, 0, 0);
          const k2 = Math.min(cw / bw, (ch - 30) / bh), dw = bw * k2, dh = bh * k2, ox = si * cw + (cw - dw) / 2, oy = vi * ch + 28;
          g.drawImage(A, x0, y0, bw, bh, ox, oy, dw, dh); if (mode !== 'rifle') g.drawImage(tmp, ox, oy, dw, dh);      // the rifle's sheet shows him as he is drawn
          g.fillStyle = '#fff'; g.font = '15px monospace'; g.fillText(`${name}, ${view}`, si * cw + 8, vi * ch + 19);
        }
      }
      const pc = (v, d) => (d ? Math.round(v / d * 100) : 0);
      rows.push({ stance: name, from: view, 'of the soldier drawn, a shot hits %': pc(n.both, n.seen), 'of what a shot hits, nothing is drawn there %': pc(n.hit - n.both, n.hit), 'of the head drawn, counts as a head shot %': pc(n.headAsHead, n.head), flags, side: at.side, up: at.up, ahead: at.ahead, joints: at.joints, hold });
    }
    return { rows, img: sheet.toDataURL('image/jpeg', 0.9) };
  }

  // ---- sights and lag: stand looking along the longest clear line under 60 m
  me.hp = 100; let yaw0 = 0, far = 0;
  for (let k = 0; k < 64; k++) { const yaw = k / 64 * Math.PI * 2, h = game.world.raycast(me.pos.x, me.pos.y + 1.6, me.pos.z, -Math.sin(yaw), 0, -Math.cos(yaw), 200, 'bullet'), t = h ? h.t : 200; if (t > far && t < 60) { far = t; yaw0 = yaw; } }
  const input = (o) => { game.debugInput = { yaw: yaw0, pitch: 0, keys: [], ads: true, fire: false, ...o }; };
  if (mode === 'sights') {
    const names = Object.keys(me.ammo), cw = 480, ch = 300, sheet = document.createElement('canvas'); sheet.width = cw * names.length; sheet.height = ch * 2; const g = sheet.getContext('2d');
    engine.render = (dt) => { render(dt); if (after) { const f = after; after = null; f(); } };
    const snap = (i, row, label) => new Promise((r) => { after = () => {
      const gl = engine.canvas, sw = cw / 3, sh = ch / 3, cx = i * cw + cw / 2 + 0.5, cy = row * ch + ch / 2 + 0.5;
      g.imageSmoothingEnabled = false; g.drawImage(gl, gl.width / 2 - sw / 2, gl.height / 2 - sh / 2, sw, sh, i * cw, row * ch, cw, ch);
      g.strokeStyle = '#0f0'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - 30, cy); g.lineTo(cx + 30, cy); g.moveTo(cx, cy - 30); g.lineTo(cx, cy + 30); g.stroke();
      g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText(`${names[i]}, ${label}`, i * cw + 8, row * ch + 18); r(); }; });
    for (const [i, n] of names.entries()) {
      input({ ads: false }); game.switchWeapon(n); await wait(0.9);
      input({}); await wait(0.9); await snap(i, 0, 'still');
      input({ keys: ['KeyD'] }); await wait(0.5); await snap(i, 1, 'walking');
      input({ keys: ['KeyA'] }); await wait(0.5);
    }
    return { img: sheet.toDataURL('image/png') };
  }
  // lag: turn the view at a steady rate, fire now and then, compare each bullet's bearing with the view's at that moment
  game.switchWeapon('marksman'); input({}); await wait(1.5);
  const sent = [], send = game.net.send.bind(game.net), rows = [];
  game.net.send = (m) => { if (m.t === 'fire') sent.push({ o: m.o, e: m.e[0], yaw: engine.camera.rotation.y }); send(m); };      // the view, sway and all: that is where the sights point
  for (const rate of [0, 30, 90, 300]) {
    sent.length = 0; let yaw = yaw0, last = performance.now(), n = 0;
    await new Promise((done) => { const tick = () => { const t = performance.now(); yaw += rate * rad * (t - last) / 1000; last = t; n++; game.debugInput = { yaw, pitch: 0, keys: [], ads: true, fire: n % 110 === 0 }; if (n > 480) done(); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    const off = sent.map((s) => { let d = s.yaw - Math.atan2(-(s.e[0] - s.o[0]), -(s.e[2] - s.o[2])); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) / rad; });
    rows.push({ 'view turning, degrees a second': rate, shots: off.length, 'shot off the view, degrees (worst)': +Math.max(0, ...off).toFixed(2) });
    me.ammo.marksman.mag = 5;
  }
  return { rows };
}, { mode, body, states: STANCES });
if (mode === 'lean') {
  // The leaning player's view is LEAN.reach to the side of his feet and LEAN.drop lower than upright. The soldier others see must have his head there.
  const front = res.rows.filter((r) => r.from === 'front'), upright = (r) => front.find((u) => (u.flags & 1) === (r.flags & 1) && !leanOf(u.flags)), cm = (v) => Math.round(v * 100);
  const table = front.filter((r) => leanOf(r.flags)).map((r) => {
    const view = leanOf(r.flags) * LEAN.reach, lower = upright(r).up - r.up, off = Math.abs(r.side - upright(r).side - view);
    return { stance: r.stance, 'head to his right, cm': cm(r.side - upright(r).side), 'the view, cm': cm(view), 'head lower than upright, cm': cm(lower), 'the view lower, cm': cm(LEAN.drop * (r.flags & 1 ? 1.05 / 1.62 : 1)), 'apart sideways, cm': cm(off), '': off <= 0.04 ? 'OK' : 'FAIL' };
  });
  console.table(table);
  if (table.some((r) => r[''] !== 'OK')) { console.log('FAIL: the head of a leaning soldier is more than 4 cm to the side of the leaning player\'s view'); process.exitCode = 1; }
}
if (mode === 'slide') {
  // The sliding player's view is SLIDE.eye over his feet. The soldier others see must have his head there.
  const cm = (v) => Math.round(v * 100), table = res.rows.filter((r) => r.flags & SLIDING).map((r) => {
    const off = Math.hypot(r.up - SLIDE.eye, r.ahead, r.side);
    return { stance: r.stance, from: r.from, 'head over his feet, cm': cm(r.up), 'the view, cm': cm(SLIDE.eye), 'head ahead of his feet, cm': cm(r.ahead), 'to his right, cm': cm(r.side), 'apart, cm': cm(off), '': off <= 0.06 ? 'OK' : 'FAIL' };
  });
  console.table(table);
  const slider = res.rows.find((r) => r.flags & SLIDING), low = Object.entries(slider.joints).filter(([, [up]]) => up < 0);      // a joint under the floor: the pose sinks into it
  console.table(Object.fromEntries(Object.entries(slider.joints).map(([j, [up, ahead]]) => [j, { 'over the floor, cm': cm(up), 'ahead of his feet, cm': cm(ahead) }])));
  if (low.length) { console.log(`FAIL: under the floor in a slide: ${low.map(([j]) => j).join(', ')}`); process.exitCode = 1; }
  if (table.some((r) => r[''] !== 'OK')) { console.log('FAIL: the head of a sliding soldier is more than 6 cm from the sliding player\'s view'); process.exitCode = 1; }
}
if (mode === 'rifle') {
  // With the sights up the rifle lies along his view; in every hold both wrists reach it; and his head is where it was without a rifle.
  const r1 = (v) => Math.round(v * 10) / 10, cm = (v) => Math.round(v * 100), table = res.rows.filter((r) => r.from === 'front').map((r) => {
    const up = !!(r.flags & 16), ok = (!up || r.hold.off <= 3) && r.hold.right <= 3 && r.hold.left <= 4;
    return { stance: r.stance, 'rifle off his view, °': r1(r.hold.off), 'right wrist short, cm': r1(r.hold.right), 'left wrist short, cm': r1(r.hold.left), 'muzzle from his eye: right, up, ahead, cm': r.hold.muzzle.map(cm).join(' '), '': ok ? 'OK' : 'FAIL' };
  });
  console.table(table); console.log(`an arm is ${Math.round(res.rows[0].hold.arm)} cm from shoulder to wrist`);
  if (table.some((r) => r[''] !== 'OK')) { console.log('FAIL: the rifle is more than 3° off the view of a soldier with his sights up, or a hand does not reach it'); process.exitCode = 1; }
}
if (res.rows) console.table(res.rows.map(({ flags, side, up, ahead, joints, hold, ...r }) => r));
if (res.img && out) writeFileSync(out, Buffer.from(res.img.split(',')[1], 'base64'));
console.log('errors:', errors.length);
await browser.close();
