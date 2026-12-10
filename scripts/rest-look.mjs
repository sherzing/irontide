// Resting a weapon (docs/sdlc/rest-weapon/spec.md): looks at a rested weapon at given places, and at the view's height on the way.
//   node scripts/rest-look.mjs <out prefix or ""> "<url>" '[{"x":44.71,"z":30.05,"yaw":68,"crouch":true},{"yaw":150}]' [weapon]
// Each step puts the player there (a step without x keeps the place: a turn), holds the sights up for `wait` ms (1500)
// and prints the view's height over the feet in every frame of the step: lowest, highest, last, and the frames not rested.
// With a prefix it saves a picture after each step. Yaw and pitch in degrees, as the trace prints them.
import { launch } from './browser.mjs';
const [out, url, spec, weapon = 'lmg'] = process.argv.slice(2);
const { browser, page, errors } = await launch();
await page.goto(url);
await page.waitForFunction(() => window.__irontide?.game.me?.alive);
await page.waitForTimeout(1500);
await page.evaluate((w) => { const g = window.__irontide.game; g.switchWeapon(w); window.__eye = []; const tick = () => { const me = g.me; window.__eye.push([me.eye, me.rested ? 1 : 0]); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, weapon);
for (const [i, s] of JSON.parse(spec).entries()) {
  await page.evaluate((s) => {
    const g = window.__irontide.game, me = g.me, R = Math.PI / 180;
    if (s.x !== undefined) { me.pos.set(s.x, s.y ?? me.pos.y, s.z); me.vel.set(0, 0, 0); }
    me.health = 100; window.__eye = [];
    g.debugInput = { yaw: s.yaw * R, pitch: (s.pitch ?? 0) * R, keys: s.crouch ? ['KeyC'] : [], ads: s.ads ?? true, fire: !!s.fire };
  }, s);
  await page.waitForTimeout(s.wait ?? 1500);
  const e = await page.evaluate(() => { const l = window.__eye, h = l.map((v) => v[0]); return { frames: l.length, low: Math.min(...h).toFixed(2), high: Math.max(...h).toFixed(2), last: h[h.length - 1].toFixed(2), unrested: l.filter((v) => !v[1]).length, alive: window.__irontide.game.me.alive }; });
  console.log(`step ${i} ${JSON.stringify(s)}: view ${e.low} to ${e.high} m, ends at ${e.last}; ${e.unrested} of ${e.frames} frames not rested${e.alive ? '' : '; DEAD'}`);
  if (out) await page.screenshot({ path: `${out}-${i}.jpg`, type: 'jpeg', quality: 86 });
}
console.log('errors:', errors.length);
await browser.close();
