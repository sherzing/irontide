// The trace's shot record (client/src/shotlog.js) says what a shot did and why it passed an enemy, and the lines
// reach the server's log:  node scripts/shot-test.mjs [port=5179]
// Needs a build (npm run build). It starts its own server on the port, so that it can read that server's log.
//   1. In a quick match that stands still, a soldier is placed 8 m in front of the player and shots are fired by hand:
//      on his chest (a hit), 10 cm beside him (the aim), on his chest with the spread thrown wide (the spread), on his
//      chest with something in the way (cover), on his chest while the rules have him 2 km off (a hit taken back), with
//      the weapon's rate used up (a shot refused), and into the sky (nobody). Then he is given 3 m/s across the
//      line: the aim beside him is behind him one way and ahead of him the other, and a press of the button 12 ms
//      before the shot is said.
//   2. Sixty shots in a row: every line reaches the server, with where the shooter stood.
//   3. The 10 s line sums the shots up, and a frame-rate line says where the player stood.
//   4. Multiplayer, through a plain socket: the server logs a refused hit with where it has the two players, and of a
//      bunch of refused shots only the first few one by one.
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { launch } from './browser.mjs';

const port = +(process.argv[2] || 5179), base = `http://localhost:${port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['server/index.js', '--port', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
let out = ''; server.stdout.on('data', (d) => { out += d; }); server.stderr.on('data', (d) => { out += d; });
for (let i = 0; i < 100 && !out.includes('server on'); i++) await sleep(100);
const fails = [], need = (ok, what) => { if (!ok) fails.push(what); };
let errors = [], browser;
try {
  if (!out.includes('server on')) throw new Error(`the server did not start on port ${port}: ${out.slice(0, 300)}`);
  let page; ({ browser, page, errors } = await launch());
  await page.goto(`${base}/?auto=dm&bots=1&level=drydock&q=low&dr=0&trace=1`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive && window.__irontide.chars.map.size > 0, null, { timeout: 180000 });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => {
    const { game, engine, chars, trace, THREE } = window.__irontide, sim = game.net.sim, me = game.me, cam = engine.camera;
    const wait = (s) => new Promise((res) => setTimeout(res, s * 1000)), V = (x, y, z) => new THREE.Vector3(x, y, z);
    game.net.paused = true;                                  // the match stands still: only this script moves anything
    game.switchWeapon('carbine'); await wait(1.2);
    const c = [...chars.map.values()][0], bot = sim.ents.get(c.id), mine = sim.ents.get(me.id);
    let open = -1, x = 0, z = 0;                             // the most open floor of a few hundred tries
    for (let i = 0; i < 600; i++) {
      const p = sim.nav.randomPoint(); let free = 0;
      for (let rad = 1; rad <= 9; rad++) { let ok = true; for (let k = 0; k < 12; k++) if (!sim.nav.walkable(p.x + Math.cos(k * 0.5236) * rad, p.z + Math.sin(k * 0.5236) * rad)) ok = false; if (!ok) break; free = rad; }
      if (free > open) { open = free; x = p.x; z = p.z; }
    }
    const y = game.world.floorAt(x, 1.5, z, 3) ?? 0, D = Math.min(8, open - 0.5), t0 = performance.now() / 1000 - game.interp;
    c.push(t0, [c.id, x, y, z, 0, 0, 0, 0, 100, 1]);
    c.buf = [{ t: t0, x, y, z, yaw: 0, pitch: 0, flags: 0 }, { t: t0 + 99, x, y, z, yaw: 0, pitch: 0, flags: 0 }]; c.placed = false;
    Object.assign(bot, { x, y, z }); Object.assign(mine, { x, y, z: z + D });
    me.pos.set(x, y, z + D); me.vel.set(0, 0, 0); me.yaw = 0; me.pitch = 0;
    await wait(0.8);
    const eye = V(x, y + 1.6, z + D), chest = V(x, y + 1.25, z).sub(eye).normalize(), rnd = Math.random, ray = game.world.raycast;
    /** One shot along dir, with the spread's dice fixed to `dice` (null: as they fall). before(): set the case up; it returns what undoes it. */
    const fire = (dir, dice = 0, before = null) => {
      const n = trace.shots.length, logged = trace.log.length;
      me.ammo.carbine.mag = 2; me.nextFire = 0; me.reload = null; me.bolt = -1; me.rec.bloom = 0; game.firePressed = true;
      Object.assign(mine, { credit: 99, shots: 99 }); mine.fireQ.length = 0; bot.hp = 1e9; bot.alive = true;
      const undo = before?.();
      cam.position.copy(eye); cam.quaternion.setFromUnitVectors(V(0, 0, -1), dir); cam.updateMatrixWorld();
      if (dice !== null) Math.random = () => dice;
      try { game.tryFire(performance.now() / 1000); } finally { Math.random = rnd; game.world.raycast = ray; undo?.(); game.firePressed = false; }
      const el = document.getElementById('trace');
      return { shot: trace.shots.length > n ? trace.shots[trace.shots.length - 1] : null, more: trace.log.slice(logged), note: el.classList.contains('hidden') ? '' : el.textContent, hp: bot.hp };
    };
    const res = { D, eye: [eye.x, eye.y, eye.z].map((v) => Math.round(v * 100) / 100).join(','), id: c.id };
    res.hit = fire(chest);
    let beside = null, want = 0;                              // turn the aim off him until it passes about 10 cm beside
    for (let a = 0.2; a < 20 && !beside; a += 0.05) { const d = chest.clone().applyAxisAngle(V(0, 1, 0), a * Math.PI / 180), q = c.pass(eye, d, 100, 0.5); if (q && q.off > 0.08 && q.off < 0.12) { beside = d; want = q.off; } }
    await wait(0.4); res.want = want; res.beside = beside ? fire(beside) : null;
    await wait(0.4); res.spread = fire(chest, 0.999, () => { me.rec.bloom = 0.15; });
    await wait(0.4); res.cover = fire(chest, 0, () => { game.world.raycast = function (ox, oy, oz, dx, dy, dz, max, kind) { return kind === 'bullet' && max > D - 0.4 ? { t: D - 0.4, nx: 0, ny: 0, nz: 1, surf: 'metal' } : ray.apply(this, arguments); }; });
    await wait(0.4); res.far = fire(chest, 0, () => { bot.x += 2000; return () => { bot.x -= 2000; }; });
    await wait(0.4); res.dropped = fire(chest, 0, () => { mine.credit = 0; mine.creditAt = sim.time; });
    await wait(0.4); res.wild = fire(V(0, 1, -0.2).normalize());
    // he walks at 3 m/s: across the line (the aim beside him is behind him one way, ahead of him the other), and straight at the shooter
    const walk = (vx, vz = 0) => () => { c.vx = vx; c.vz = vz; c.speed = Math.hypot(vx, vz); return () => { c.vx = c.vz = c.speed = 0; }; }, to = Math.sign(beside?.x || -1);
    await wait(0.4); res.behind = beside ? fire(beside, 0, walk(-3 * to)) : null;
    await wait(0.4); res.ahead = beside ? fire(beside, 0, walk(3 * to)) : null;
    await wait(0.4); res.crossHit = fire(chest, 0, walk(3));
    await wait(0.4); res.straight = beside ? fire(beside, 0, walk(0, 3)) : null;
    await wait(0.4); res.click = fire(chest, 0, () => { game.fireAt = performance.now() - 12; });
    const n0 = trace.shots.length;
    for (let i = 0; i < 60; i++) { fire(chest, null); if (i % 10 === 9) await wait(0.05); }
    res.burst = trace.shots.length - n0; res.fired = trace.shots.length; res.sid = trace.sid;
    return res;
  });
  const s = (k) => r[k]?.shot, has = (k, ...parts) => parts.every((p) => (s(k)?.text || '').includes(p));
  need(s('hit')?.why === 'hit' && s('hit').zone === 'body' && s('hit').id === r.id && has('hit', `carbine from ${r.eye}`, 'hit ', "'s body", '(he at '), `a shot on his chest is not logged as a hit on his body with both places: ${s('hit')?.text}`);
  need(r.hit?.hp < 1e9, 'the hit on his chest did no damage');
  need(r.beside && s('beside')?.why === 'beside' && Math.abs(s('beside').aim - r.want) < 0.015 && s('beside').px > 0 && Math.abs(s('beside').bullet - s('beside').aim) < 0.015, `an aim ${Math.round(r.want * 100)} cm beside him is not logged as that: ${s('beside')?.text}`);
  need(r.beside?.note.startsWith('shot at') && r.beside.note.includes('missed'), `a shot just beside him puts no note on the screen: "${r.beside?.note}"`);
  need(s('spread')?.why === 'spread' && s('spread').aim === 0 && (s('spread').bullet === null || s('spread').bullet > 0.1), `an aim on him with the bullet thrown wide is not logged as spread: ${s('spread')?.text}`);
  need(s('cover')?.why === 'cover' && s('cover').cover === 'metal' && s('cover').before > 0.15 && s('cover').before < 0.6, `a bullet stopped 40 cm in front of him is not logged as cover: ${s('cover')?.text}`);
  const back = r.far?.more.find((e) => e.kind === 'refused');
  need(s('far')?.why === 'hit' && back?.why === 'range' && back.text.includes('drawn at') && back.text.includes('the game has him at') && back.text.includes('you fired from'), `a hit the rules took back is not logged with both sides' places: ${back?.text}`);
  need(r.far?.hp === 1e9, 'the hit on a soldier 2 km off did damage');
  need(r.dropped?.more.some((e) => e.kind === 'refused' && e.why === 'dropped'), 'a shot over the weapon\'s rate is not logged as refused');
  need(s('wild')?.why === 'wild', `a shot into the sky is not logged as at nobody: ${s('wild')?.text}`);
  need(s('behind')?.why === 'beside' && s('behind').lead < -0.1 && Math.abs(s('behind').cross - 3) < 0.05 && Math.abs(s('behind').leadMs - s('behind').lead / 3 * 1000) < 2 && has('behind', ' behind his middle (', ' ms at 3 m/s across)'), `an aim beside a soldier who walks away from it is not logged as behind him: ${s('behind')?.text}`);
  need(s('ahead')?.why === 'beside' && s('ahead').lead > 0.1 && has('ahead', ' ahead of his middle'), `an aim beside a soldier who walks towards it is not logged as ahead of him: ${s('ahead')?.text}`);
  need(Math.abs((s('behind')?.lead ?? 9) + (s('ahead')?.lead ?? 9)) < 0.1, `the same aim is not as far behind him one way (${s('behind')?.lead} m) as ahead of him the other (${s('ahead')?.lead} m)`);
  need(s('crossHit')?.why === 'hit' && Math.abs(s('crossHit').lead) < 0.1 && has('crossHit', 'his middle'), `a hit on a soldier who walks across does not say where the aim was on him: ${s('crossHit')?.text}`);
  need(s('beside') && s('beside').lead === undefined && !has('beside', 'his middle') && s('straight')?.lead === undefined && !has('straight', 'his middle'), `a soldier who stands, or walks straight at the shooter, is said to be crossed: ${s('beside')?.text} / ${s('straight')?.text}`);
  need(s('click')?.click >= 11 && s('click').click <= 20 && has('click', ' | button pressed ') && !has('hit', 'button pressed'), `a press 12 ms before the shot is not said (or one that was not made is): ${s('click')?.text} / ${s('hit')?.text}`);
  need(r.burst === 60, `60 shots in a row left ${r.burst} lines in the page`);
  await page.waitForFunction(() => window.__irontide.trace.unsent.length === 0, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(12500);                          // the 10 s line, and its post
  const late = await page.evaluate(() => { const t = window.__irontide.trace; return { sums: t.log.filter((e) => e.kind === 'shots'), rate: t.log.filter((e) => e.kind === 'rate').pop(), unsent: t.unsent.length }; });
  const total = late.sums.reduce((a, e) => a + e.shots, 0);
  need(total === r.fired, `the 10 s lines sum up ${total} shots, ${r.fired} were fired`);
  need(late.sums.some((e) => e.hit > 0 && e.back > 0), `no 10 s line counts the hits and what was taken back: ${late.sums.map((e) => e.text).join(' / ')}`);
  need(/ \| at -?[\d.]+,-?[\d.]+,-?[\d.]+ looking \d+°\/-?\d+°$/.test(late.rate?.text || ''), `a frame-rate line does not end with where the player stood: ${late.rate?.text}`);
  const lines = out.split('\n').filter((l) => l.startsWith(`[trace ${r.sid}]`)), shots = lines.filter((l) => l.includes(': carbine from '));
  need(shots.length === r.fired, `${r.fired} shots were fired, ${shots.length} lines reached the server's log`);
  need(lines.some((l) => l.includes('the game took back a hit')), 'the hit taken back did not reach the server\'s log');
  need(lines.some((l) => / shots: \d+ hit /.test(l)), 'the 10 s line did not reach the server\'s log');
  console.log(shots.slice(0, 12).concat(lines.filter((l) => l.includes('took back') || l.includes(' shots: '))).map((l) => l.slice(0, 330)).join('\n'));
  await page.close();

  // ---- multiplayer: what the server itself says of a refused hit
  const ws = new WebSocket(`ws://localhost:${port}/ws?name=Shooter&room=shots&mode=tdm&fill=8&level=drydock`);
  const got = { hi: null, snap: null };
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'hi') got.hi = m; if (m.t === 'snap') got.snap = m; });
  for (let i = 0; i < 100 && !(got.hi && got.snap); i++) await sleep(100);
  if (!got.hi || !got.snap) throw new Error('no room joined');
  for (let i = 0; i < 40 && got.snap.s.length < 2; i++) await sleep(100);
  const self = got.snap.s.find((e) => e[0] === got.hi.id), [, mx, my, mz] = self || [0, 0, 0, 0];
  const others = got.snap.s.filter((e) => e[0] !== got.hi.id).map((e) => ({ id: e[0], x: e[1], y: e[2], z: e[3], d: Math.hypot(e[1] - mx, e[3] - mz) })).sort((a, b) => b.d - a.d);
  const team = (id) => got.hi.ents.find((e) => e.id === id)?.team, foe = others.find((o) => team(o.id) !== team(got.hi.id));
  const o = [mx, my + 1.6, mz];
  if (!self || !foe || foe.d < 52) fails.push(`multiplayer: no enemy further than a shotgun's range to refuse a hit on (the farthest is ${foe ? Math.round(foe.d) : '?'} m off)`);
  else ws.send(JSON.stringify({ t: 'fire', w: 'shotgun', o, e: [[foe.x, foe.y + 1.2, foe.z]], hits: [[foe.id, 'body', 0]] }));
  await sleep(11000);                                        // past a look: the count of one-by-one lines starts anew
  for (let i = 0; i < 40; i++) ws.send(JSON.stringify({ t: 'fire', w: 'carbine', o, e: [[mx, my + 1.6, mz - 30]], hits: [] }));
  await sleep(11500);
  ws.close();
  const room = out.split('\n').filter((l) => l.startsWith('[room shots] !'));
  const far = room.find((l) => l.includes('refused: out of range'));
  need(!foe || foe.d < 52 || (far && far.includes('shotgun fired from') && far.includes('the server has them standing at') && far.includes('the target stands at')), `the server did not log the refused hit with both players' places: ${far}`);
  const one = room.filter((l) => l.includes('a shot refused: more than the carbine fires')).length;
  need(one >= 1 && one <= 5, `of a bunch of refused shots the server logged ${one} one by one (1 to 5 is right)`);
  need(room.some((l) => /\d+ shots refused: more than the weapon fires/.test(l)), 'the look\'s line did not count the refused shots');
  console.log(room.map((l) => l.slice(0, 330)).join('\n'));
} catch (e) { fails.push(String(e.stack || e).slice(0, 600)); }
await browser?.close();
server.kill();
for (const f of fails) console.log('FAIL:', f);
console.log('errors:', errors.length);
console.log(fails.length || errors.length ? 'shots FAILED' : 'shots ok');
process.exit(fails.length || errors.length ? 1 : 0);
