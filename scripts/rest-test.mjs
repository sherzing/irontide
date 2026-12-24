// Resting a weapon (docs/sdlc/rest-weapon/spec.md): does a weapon rest by itself, and only when it should? Every long
// weapon does (docs/sdlc/weapons-model/spec.md, Acceptance 4), the pistol does not.
//   node scripts/rest-test.mjs <out.jpg> "http://localhost:<port>/?auto=range"
// On the training range, where nothing shoots back, it looks for a low top (a barrier under 1 m) and for a hide a
// crouched soldier cannot see over, puts the player behind each and plays the keys. Rested with the machine gun 0.3 s
// after the sights are up, crouched or standing alike; the view goes onto the top, REST.over above it, so that a shot
// clears it; the badge under the sight and the mark by the weapon's name say so. A step lifts the bipod, and standing
// still sets it again; a turn past the arc sets it again too, and leaves the view on the top; never without the sights,
// never with the pistol. And a crouched soldier pressed against the hide stands up when the key is let go (irontide-ccp).
// Prints `rest ok`, or what went wrong and exit code 1.
// The scripted input (debugInput) stands in for the real key presses the spec asks for.
import { launch } from './browser.mjs';
const { browser, page, errors } = await launch();
const [out, url] = process.argv.slice(2);
await page.goto(url);
await page.waitForFunction(() => window.__irontide?.game.me?.alive);
await page.waitForTimeout(1500);

const wrong = [], said = [];
const check = (ok, what) => { (ok ? said : wrong).push(what); console.log((ok ? '  ok   ' : '  FAIL ') + what); };
const wait = (ms) => page.waitForTimeout(ms);
// what the bipod did in every frame since the mark was last cleared: 1 rested, 0 not
await page.evaluate(() => { window.__rest = []; window.__eyes = []; const tick = () => { const me = window.__irontide.game.me; window.__rest.push(me.rested ? 1 : 0); window.__eyes.push(me.eye); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
/** The lowest and the highest the view was over the feet in the frames since this was last asked, m. */
const eyes = () => page.evaluate(() => { const l = window.__eyes; window.__eyes = []; return { low: Math.min(...l), high: Math.max(...l) }; });
const since = () => page.evaluate(() => { const l = window.__rest; window.__rest = []; return { any: l.includes(1), all: l.length > 0 && !l.includes(0), last: l[l.length - 1] === 1, frames: l.length }; });
const input = (di) => page.evaluate((d) => { window.__irontide.game.debugInput = d; }, di);
const mark = (cls = 'rested') => page.evaluate((c) => document.querySelector('#ammo .mode').classList.contains(c), cls);

const OVER = 0.24;      // REST.over in shared/weapons.js
const badge = () => page.evaluate(() => document.getElementById('rested')?.classList.contains('on') && getComputedStyle(document.getElementById('rested')).opacity > 0.9);
const eye = () => page.evaluate(() => window.__irontide.game.me.eye);
/** How far along the view the first solid is that stops a bullet, m (99 for none within 3 m). */
const ahead = () => page.evaluate(() => { const g = window.__irontide.game, me = g.me, cp = Math.cos(me.pitch), h = g.world.raycast(me.pos.x, me.pos.y + me.eye, me.pos.z, -Math.sin(me.yaw) * cp, Math.sin(me.pitch), -Math.cos(me.yaw) * cp, 3, 'bullet'); return h ? h.t : 99; });

// a place to rest: open floor with a top before it whose height over the floor is between lo and hi
const find = (lo, hi) => page.evaluate(([lo, hi, over]) => {
  const g = window.__irontide.game, me = g.me, W = g.world, keep = [me.pos.x, me.pos.y, me.pos.z, me.yaw, me.crouch]; let found = null;
  const top = () => { const e = g.restAt(); return e > 0 && e < 1.6 ? e - over : 0; }, fits = () => { const t = top(); return t >= lo && t <= hi ? t : 0; };
  me.crouch = false;
  // rings about where the player starts, which is not the same spot in every run: close enough together to find the same places
  for (let r = 1; r < 60 && !found; r += 0.25) for (let k = 0; k < 64 && !found; k++) {
    const x = keep[0] + Math.sin(k / 64 * 6.2832) * r, z = keep[2] + Math.cos(k / 64 * 6.2832) * r, f = W.floorAt(x, keep[1] + 0.5, z, 1);
    if (f === null || Math.abs(f - keep[1]) > 0.05 || W.blocked(x, f, z, 1.8)) continue;
    for (let y = 0; y < 8 && !found; y++) {
      const yaw = y * Math.PI / 4, sx = Math.cos(yaw) * 0.3, sz = -Math.sin(yaw) * 0.3; let all = true;      // a rest here and a step to either side: not the corner of one
      me.yaw = yaw; for (const k of [-1, 0, 1]) { me.pos.set(x + sx * k, f, z + sz * k); all &&= fits() > 0 && !W.blocked(me.pos.x, f, me.pos.z, 1.8); }
      me.pos.set(x, f, z); const t = fits();
      me.yaw += 0.61; const turned = fits();      // still a rest after the turn of 35 degrees: then the lift is the arc's doing
      if (all && t && turned) found = { x, y: f, z, yaw, top: t };
    }
  }
  me.pos.set(keep[0], keep[1], keep[2]); me.yaw = keep[3]; me.crouch = keep[4]; return found;
}, [lo, hi, OVER]);
const spot = await find(0.7, 0.98);
if (!spot) { console.log('FAIL no place on this level with a top under 1 m to rest on'); await browser.close(); process.exit(1); }
console.log(`a low top at (${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}), ${spot.top.toFixed(2)} m high, looking ${Math.round(spot.yaw * 57.3)} degrees`);
const stand = (s = spot) => page.evaluate((s) => { const me = window.__irontide.game.me; me.pos.set(s.x, s.y, s.z); me.vel.set(0, 0, 0); }, s);
const weapon = (w) => page.evaluate((k) => window.__irontide.game.switchWeapon(k), w);
const behind = { yaw: spot.yaw, pitch: 0, keys: ['KeyC'], ads: true };
const near = (a, b, d = 0.03) => Math.abs(a - b) <= d;

// ---- the machine gun, crouched behind the low top
await weapon('lmg'); await stand(); await input({ yaw: spot.yaw, pitch: 0, keys: ['KeyC'] }); await wait(1400); await since();
await wait(600); check(!(await since()).any && !(await badge()), 'without the sights up: never rested, no badge');
await input(behind); await wait(1500);
{ const s = await since(); check(s.last, 'crouched behind it with the sights up: rested'); check(await mark() && await badge(), 'the badge under the sight and the mark by the weapon\'s name say so'); }
{ const e = await eye(); check(near(e, spot.top + OVER), `the view is with the weapon on the top: ${e.toFixed(2)} m over the floor, the top at ${spot.top.toFixed(2)}`); }
await input({ ...behind, fire: true }); await wait(700);
if (out) { await page.screenshot({ path: out, type: 'jpeg', quality: 88 }); console.log('saved', out); }
await input(behind); await wait(900);
{ const s = await since(); check(s.last, 'after a held burst: still rested (the kick is not the player turning)'); }
await input({ ...behind, yaw: spot.yaw + 0.61 }); await wait(150);
{ const s = await since(); check(!s.all, 'a turn of 35 degrees takes the steadiness: the bipod is set again'); }
await wait(900); check((await since()).last, 'and 0.3 s of standing still sets it again, about the new line');
await input({ ...behind, yaw: spot.yaw + 0.61, keys: ['KeyC', 'KeyA'] }); await wait(160); await input({ ...behind, yaw: spot.yaw + 0.61, keys: ['KeyC', 'KeyD'] }); await wait(160);
{ const s = await since(); check(!s.all, 'a step lifts it'); }
await stand(); await input(behind); await wait(1200); check((await since()).last, 'back behind it and still: rested again');
await input({ ...behind, pitch: 0.6 }); await wait(200); check(!(await since()).last, 'looking 34 degrees up: not rested');
await input(behind); await wait(1000); await since();
// ---- standing behind the same top; the sights down; the carbine; the marksman's rifle
await input({ yaw: spot.yaw, pitch: 0, keys: [], ads: true }); await wait(1500);
{ const s = await since(), e = await eye(); check(s.last && near(e, spot.top + OVER), `standing behind it: rested too, and the view comes down to the weapon (${e.toFixed(2)} m)`); }
await input({ yaw: spot.yaw, pitch: 0, keys: [] }); await wait(900);
{ const s = await since(), e = await eye(); check(!s.last && !(await badge()) && near(e, 1.62), `the sights down: not rested, no badge, the view back at a standing soldier's (${e.toFixed(2)} m)`); }
// every long weapon rests (the weapons model, D-198); one without a bipod says "Rested". The pistol never does.
const badgeText = () => page.evaluate(() => document.querySelector('#rested span')?.textContent);
for (const [w, name] of [['carbine', 'the carbine'], ['smg', 'the submachine gun'], ['shotgun', 'the shotgun']]) {
  await weapon(w); await stand(); await input(behind); await wait(2400);
  const s = await since(), e = await eye(), t = await badgeText();
  check(s.last && near(e, spot.top + OVER) && await badge() && t === 'Rested', `${name}, crouched behind it with the sights up: rested, the view with the weapon on the top (${e.toFixed(2)} m), and the badge says "${t}": it has no bipod`);
}
await weapon('pistol'); await stand(); await input(behind); await wait(2000); await since(); await wait(800);
check(!(await since()).any && !(await badge()), 'the pistol, crouched behind it with the sights up: never');
await weapon('marksman'); await stand(); await input(behind); await wait(2400);
{ const t = await badgeText(); check((await since()).last && t === 'Bipod set', `the marksman's rifle: rested, and the badge says "${t}"`); }

// ---- a hide a crouched soldier cannot see over (most are 1.1 m): the owner knelt behind one, saw no rest and shot into it
const hide = await find(1.06, 1.3);
if (!hide) check(false, 'a place on this level with a hide of 1.06 to 1.3 m');
else {
  console.log(`a hide at (${hide.x.toFixed(1)}, ${hide.z.toFixed(1)}), ${hide.top.toFixed(2)} m high, looking ${Math.round(hide.yaw * 57.3)} degrees`);
  const down = { yaw: hide.yaw, pitch: 0, keys: ['KeyC'] }, up = { yaw: hide.yaw, pitch: 0, keys: [], ads: true };
  await weapon('lmg'); await stand(hide); await input(down); await wait(1500);
  { const d = await ahead(); check(d < 1.5, `crouched behind it, the sights down: the view is on the hide (a shot would hit it ${d.toFixed(2)} m ahead)`); }
  await input({ ...down, ads: true }); await wait(1800); await since(); await wait(500);
  { const s = await since(), e = await eye(), d = await ahead(); check(s.all && await badge(), 'crouched behind it with the sights up: rested'); check(near(e, hide.top + OVER) && d > 2.9, `and the weapon is on the hide: the view ${e.toFixed(2)} m over the floor, the hide ${hide.top.toFixed(2)}, nothing in a shot's way`); }
  if (out) { await page.screenshot({ path: out.replace(/(\.\w+)$/, '-hide$1'), type: 'jpeg', quality: 88 }); }
  // a turn past the arc, as in a corner of sandbags: the bipod is set again, and the view stays on the hide all the while
  // (it fell to the crouched soldier's and came up again: D-183)
  await eyes(); await input({ ...down, ads: true, yaw: hide.yaw + 0.61 }); await wait(150);
  { const s = await since(); check(!s.all, 'crouched, a turn of 35 degrees: the bipod is set again'); }
  await wait(900);
  { const s = await since(), v = await eyes(); check(s.last && v.low > hide.top + OVER - 0.03, `and the view stayed on the hide through the turn: never under ${v.low.toFixed(2)} m, the crouched soldier's is 1.05`); }
  await input({ ...down, ads: true }); await wait(1200); await since(); await eyes();
  await input(up); await wait(1500);
  { const s = await since(), v = await eyes(), e = await eye(); check(s.last && near(e, hide.top + OVER) && v.high < hide.top + OVER + 0.03, `standing up behind it: rested, the view at the same height all the while (${e.toFixed(2)} m, never over ${v.high.toFixed(2)})`); }
  // pressed against the hide, crouched, and the key let go: the soldier stands (he stayed crouched: irontide-ccp)
  await input({ yaw: hide.yaw, pitch: 0, keys: ['KeyC', 'KeyW'] }); await wait(900); await input({ yaw: hide.yaw, pitch: 0, keys: ['KeyC'] }); await wait(300);
  const wasDown = await page.evaluate(() => window.__irontide.game.me.crouch);
  await input({ yaw: hide.yaw, pitch: 0, keys: [] }); await wait(500);
  { const c = await page.evaluate(() => window.__irontide.game.me.crouch), e = await eye(); check(wasDown && !c && near(e, 1.62, 0.05), 'pressed against the hide and the crouch key let go: the soldier stands up'); }
}

console.log('errors:', errors.length);
if (errors.length) wrong.push(errors.length + ' errors in the page');
console.log(wrong.length ? 'rest FAILED: ' + wrong.join('; ') : 'rest ok');
await browser.close();
process.exit(wrong.length ? 1 : 0);
