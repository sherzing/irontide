// The sight's reticle on a picture that is drawn smaller than the screen: is it drawn over the picture, sharp, when
// the sights are up, and left to the lens otherwise? (client/src/reticle.js)
//   node scripts/reticle-test.mjs <url> [out prefix]
// url: the dev server or a build. With an out prefix it saves the middle of the screen for each case, as the player
// sees it, for a person to look at. Ends with `reticle ok`, or exits 1.
import { launch } from './browser.mjs';

const [base, out = ''] = process.argv.slice(2);
if (!base) { console.error('usage: node scripts/reticle-test.mjs <url> [out prefix]'); process.exit(2); }
const fails = [], NEAR = 60;                     // px the reticle's middle may lie from the screen's while the weapon sways
/** One look at the sight: a screen of w x h, a setting, a weapon, the sights up or down. want: is the reticle to be drawn over the picture? */
async function look(name, { w, h, preset, weapon, ads, want }) {
  const { browser, page, errors } = await launch({ width: w, height: h });
  await page.goto(`${base.replace(/\/$/, '')}/?auto=dm&bots=0&level=drydock&dr=0&q=${preset}`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive, null, { timeout: 240000 });
  await page.evaluate((wp) => { const g = window.__irontide.game; g.switchWeapon(wp); g.me.hp = 1e9; }, weapon);
  await page.waitForTimeout(1200);
  await page.evaluate((a) => { const g = window.__irontide.game; g.debugInput = { yaw: g.me.yaw, pitch: 0, keys: [], ads: a, fire: false }; }, ads);
  await page.waitForTimeout(1500);
  const s = await page.evaluate(() => {
    const c = document.getElementById('reticle'), e = window.__irontide.engine.renderer.domElement, r = c?.getBoundingClientRect();
    let ink = 0; if (c && c.style.display !== 'none') { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) ink++; }
    return { over: !!c && c.style.display !== 'none', ink, x: r ? r.left + r.width / 2 : 0, y: r ? r.top + r.height / 2 : 0, picture: `${e.width}x${e.height}`, lens: window.__irontide.game.vm.lensMat.uniforms.uOn.value };
  });
  if (out) await page.screenshot({ path: `${out}-${name}.png`, type: 'png', clip: { x: w / 2 - 260, y: h / 2 - 180, width: 520, height: 360 } });
  await browser.close();
  const bad = (m) => fails.push(`${name}: ${m}`);
  if (s.over !== want) bad(`the reticle is ${s.over ? '' : 'not '}drawn over the picture`);
  if (want && s.ink < 60) bad(`only ${s.ink} pixels of it are drawn`);
  if (want && (Math.abs(s.x - w / 2) > NEAR || Math.abs(s.y - h / 2) > NEAR)) bad(`it lies at ${s.x.toFixed(0)}, ${s.y.toFixed(0)} on a screen of ${w}x${h}`);
  if (Math.abs(s.lens - (want ? 0 : 1)) > 0.02) bad(`the lens draws ${(s.lens * 100).toFixed(0)}% of its own reticle`);
  if (errors.length) bad(`${errors.length} errors: ${errors[0]}`);
  console.log(`${name.padEnd(26)} picture ${s.picture} on a screen of ${w}x${h} · over the picture: ${s.over ? `yes, ${s.ink} pixels of ink` : 'no'} · the lens's own: ${(s.lens * 100).toFixed(0)}%`);
}
await look('small-picture-sights-up', { w: 2560, h: 1440, preset: 'uhd770', weapon: 'carbine', ads: true, want: true });
await look('small-picture-sights-down', { w: 2560, h: 1440, preset: 'uhd770', weapon: 'carbine', ads: false, want: false });
await look('machine-gun-sights-up', { w: 2560, h: 1440, preset: 'uhd770', weapon: 'lmg', ads: true, want: true });
await look('full-picture-sights-up', { w: 1280, h: 720, preset: 'medium', weapon: 'carbine', ads: true, want: false });
for (const f of fails) console.log('FAIL ' + f);
console.log(fails.length ? 'reticle FAILED' : 'reticle ok');
process.exit(fails.length ? 1 : 0);
