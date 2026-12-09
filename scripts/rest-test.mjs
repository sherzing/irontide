// PROTOTYPE (docs/sdlc/rest-weapon/spec.md): does a weapon with a bipod rest by itself, and only when it should?
//   node scripts/rest-test.mjs <out.jpg> "http://localhost:<port>/?auto=range"
// On the training range, where nothing shoots back, it looks for a place with a top at a crouched soldier's chest,
// puts the player behind it and plays the keys: rested with the machine gun 0.3 s after the sights are up; a turn
// past the arc or a step lifts the bipod, and standing still sets it again; never without the sights, never
// standing behind a top that low (the screen says "crouch to rest" there), never with the carbine. Then a top a
// crouched soldier cannot see over, the height of most hides (D-180): rested standing, and not crouched.
// Prints `rest ok`, or what went wrong and exit code 1.
// It is the prototype's check: the scripted input (debugInput) stands in for the real key presses the spec asks for.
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
await page.evaluate(() => { window.__rest = []; const tick = () => { window.__rest.push(window.__irontide.game.me.rested ? 1 : 0); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
const since = () => page.evaluate(() => { const l = window.__rest; window.__rest = []; return { any: l.includes(1), all: l.length > 0 && !l.includes(0), last: l[l.length - 1] === 1, frames: l.length }; });
const input = (di) => page.evaluate((d) => { window.__irontide.game.debugInput = d; }, di);
const mark = (cls = 'rested') => page.evaluate((c) => document.querySelector('#ammo .mode').classList.contains(c), cls);

// a place to rest: open floor with a top before it that is a rest crouched and none standing (low), or the other way round
const find = (low) => page.evaluate((wantLow) => {
  const g = window.__irontide.game, me = g.me, W = g.world, keep = [me.pos.x, me.pos.y, me.pos.z, me.yaw, me.eye, me.crouch]; let found = null;
  const at = (crouch) => { me.crouch = crouch; me.eye = crouch ? 1.05 : 1.62; return g.restAt(); };
  for (let r = 1; r < 60 && !found; r += 0.5) for (let k = 0; k < 32 && !found; k++) {
    const x = keep[0] + Math.sin(k / 32 * 6.2832) * r, z = keep[2] + Math.cos(k / 32 * 6.2832) * r, f = W.floorAt(x, keep[1] + 0.5, z, 1);
    if (f === null || Math.abs(f - keep[1]) > 0.05 || W.blocked(x, f, z, 1.8)) continue;
    for (let y = 0; y < 8 && !found; y++) {
      const yaw = y * Math.PI / 4, sx = Math.cos(yaw) * 0.3, sz = -Math.sin(yaw) * 0.3; let low = true;      // a rest here and a step to either side: not the corner of one
      me.yaw = yaw; for (const k of [-1, 0, 1]) { me.pos.set(x + sx * k, f, z + sz * k); low &&= at(wantLow) && !W.blocked(me.pos.x, f, me.pos.z, 1.8); }
      me.pos.set(x, f, z); const other = at(!wantLow);
      me.yaw += 0.61; const turned = at(wantLow);      // still a rest after the turn of 35 degrees: then the lift is the arc's doing
      if (low && !other && turned) found = { x, y: f, z, yaw };
    }
  }
  me.pos.set(keep[0], keep[1], keep[2]); me.yaw = keep[3]; me.eye = keep[4]; me.crouch = keep[5]; return found;
}, low);
const spot = await find(true);
if (!spot) { console.log('FAIL no place on this level with a top at a crouched soldier\'s chest'); await browser.close(); process.exit(1); }
console.log(`a rest at (${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}), looking ${Math.round(spot.yaw * 57.3)} degrees`);
const stand = (s = spot) => page.evaluate((s) => { const me = window.__irontide.game.me; me.pos.set(s.x, s.y, s.z); me.vel.set(0, 0, 0); }, s);
const weapon = (w) => page.evaluate((k) => window.__irontide.game.switchWeapon(k), w);
const behind = { yaw: spot.yaw, pitch: 0, keys: ['KeyC'], ads: true };

// ---- the machine gun, crouched behind the top
await weapon('lmg'); await stand(); await input({ yaw: spot.yaw, pitch: 0, keys: ['KeyC'] }); await wait(1400); await since();
await wait(600); check(!(await since()).any, 'without the sights up: never rested');
await input(behind); await wait(1500);
{ const s = await since(); check(s.last, 'crouched behind it with the sights up: rested'); check(await mark(), 'the mark by the weapon\'s name says so'); }
if (out) { await input({ ...behind, fire: true }); await wait(700); await page.screenshot({ path: out, type: 'jpeg', quality: 88 }); console.log('saved', out); await input(behind); await wait(900); }
{ const s = await since(); check(s.last, 'after a held burst: still rested (the kick is not the player turning)'); }
await input({ ...behind, yaw: spot.yaw + 0.61 }); await wait(150);
{ const s = await since(); check(!s.all, 'a turn of 35 degrees lifts the bipod'); }
await wait(900); check((await since()).last, 'and 0.3 s of standing still sets it again, about the new line');
await input({ ...behind, yaw: spot.yaw + 0.61, keys: ['KeyC', 'KeyA'] }); await wait(160); await input({ ...behind, yaw: spot.yaw + 0.61, keys: ['KeyC', 'KeyD'] }); await wait(160);
{ const s = await since(); check(!s.all, 'a step lifts it'); }
await stand(); await input(behind); await wait(1200); check((await since()).last, 'back behind it and still: rested again');
await input({ ...behind, pitch: 0.6 }); await wait(200); check(!(await since()).last, 'looking 34 degrees up: not rested');
await input(behind); await wait(1000); await since();
// ---- standing behind a top that low; the carbine
await input({ yaw: spot.yaw, pitch: 0, keys: [], ads: true }); await wait(1500); check(!(await since()).last, 'standing behind a top at a crouched soldier\'s chest: not rested');
check(await mark('resthint') && !(await mark()), 'and the screen says "crouch to rest" there');
await input(behind); await wait(1200); check((await since()).last && !(await mark('resthint')), 'crouched: rested, and the hint is gone');
await weapon('carbine'); await stand(); await input(behind); await wait(2000); await since(); await wait(800);
check(!(await since()).any, 'the carbine, crouched behind it with the sights up: never');
await weapon('marksman'); await stand(); await input(behind); await wait(2400); check((await since()).last, 'the marksman\'s rifle: rested');

// ---- a top a crouched soldier cannot see over: the height of most hides
const hide = await find(false);
if (!hide) check(false, 'a place on this level with a top a soldier rests a weapon on standing and not crouched');
else {
  console.log(`a hide at (${hide.x.toFixed(1)}, ${hide.z.toFixed(1)}), looking ${Math.round(hide.yaw * 57.3)} degrees`);
  const up = { yaw: hide.yaw, pitch: 0, keys: [], ads: true };
  await weapon('lmg'); await stand(hide); await input(up); await wait(2200); await since(); await wait(600);
  check((await since()).all && await mark(), 'the machine gun, standing behind a hide with the sights up: rested');
  if (out) { await page.screenshot({ path: out.replace(/(\.\w+)$/, '-hide$1'), type: 'jpeg', quality: 88 }); }
  await input({ ...up, keys: ['KeyC'] }); await wait(1500); check(!(await since()).last && !(await mark('resthint')), 'crouched behind it: not rested, and no hint');
  await input(up); await wait(1500); check((await since()).last, 'standing again: rested');
}

console.log('errors:', errors.length);
if (errors.length) wrong.push(errors.length + ' errors in the page');
console.log(wrong.length ? 'rest FAILED: ' + wrong.join('; ') : 'rest ok');
await browser.close();
process.exit(wrong.length ? 1 : 0);
