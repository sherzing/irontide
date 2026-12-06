// Graphics "Auto": which setting a machine starts on, when the game steps it down, and that a setting chosen by name
// is left alone.   node scripts/pick-test.mjs <url>
// Each case starts from a given stored state (localStorage "irontide") with a graphics chip's name handed to the page
// (?gpu=<name>, see pickQuality in client/src/engine.js), and checks the setting in use, what the menu shows and what
// the game said. "Slow drawing" makes every frame's drawing take 24 ms, so that at 60 Hz every frame misses its beat;
// "slow game" does the same outside the drawing, which no graphics setting could help. Drawing that takes 280 ms a
// frame is a setting far too dear for the machine: 3 frames a second, which the game must not sit through (irontide-ddk).
import { launch } from './browser.mjs';

const base = process.argv[2];
if (!base) { console.error('usage: node scripts/pick-test.mjs <url>'); process.exit(2); }
const { browser, page, errors } = await launch({ width: 1280, height: 720 });
await page.route('**/favicon.ico', (r) => r.fulfill({ status: 204 }));      // the bare page used to set the storage asks for one
const fails = [];
const UHD = 'Intel(R) UHD Graphics 770', SAID = /^Graphics set to (.+) for this machine\. Change it in Settings\.$/;

/** Opens the game with `stored` in its storage (null: nothing; undefined: as the last case left it) and a chip of that name. */
async function open(stored, gpu) {
  if (stored !== undefined) {
    await page.goto(`${base}/status`);                                   // the same origin, without the game
    await page.evaluate((s) => (s === null ? localStorage.removeItem('irontide') : localStorage.setItem('irontide', JSON.stringify(s))), stored);
  }
  await page.goto(`${base}/?gpu=${encodeURIComponent(gpu)}`);
  await page.waitForFunction(() => window.__irontide?.engine && !document.querySelector('#menu').classList.contains('hidden'));
  return state();
}
const state = () => page.evaluate(() => {
  const w = window.__irontide, n = document.getElementById('notice'), on = document.querySelector('#drawer-settings .seg[data-opt="quality"] button.on');
  return { preset: w.engine.qualityName, setting: w.settings.quality, button: on?.dataset.v, badge: on?.querySelector('[data-auto]')?.textContent || '', said: n.classList.contains('hidden') ? '' : n.textContent,
    stored: JSON.parse(localStorage.getItem('irontide') || 'null'), dyn: +w.engine.dyn.toFixed(2) };
});
/** A quick match on the lightest level, with every frame late for `secs` s: in the drawing, or outside it. ms: what is added to a frame. */
async function slow(secs, where, ms = 24) {
  await page.evaluate(() => window.__irontide.playLocal({ mode: 'dm', level: 'breakers', fill: 2, skill: 'easy' }));
  await page.waitForFunction(() => window.__irontide.game.me?.alive);
  await page.evaluate(([where, ms]) => {
    const w = window.__irontide, stall = () => { const t = performance.now(); while (performance.now() - t < ms); };
    if (where === 'drawing') { const draw = w.engine.draw.bind(w.engine); let frame = -1; w.engine.draw = (s, c) => { if (frame !== w.engine.frame) { frame = w.engine.frame; stall(); } return draw(s, c); }; }
    else { const f = w.game.frame.bind(w.game); w.game.frame = (dt) => { stall(); return f(dt); }; }
    setInterval(() => { const me = w.game.me; if (me) me.hp = 1e9; }, 500);
  }, [where, ms]);
  await page.waitForTimeout(secs * 1000);
  return state();
}
const check = (name, got, want) => {
  const bad = Object.entries(want).filter(([k, v]) => (v instanceof RegExp ? !v.test(got[k]) : got[k] !== v)).map(([k, v]) => `${k} is ${JSON.stringify(got[k])}, expected ${v}`);
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}: ${got.preset}, setting ${got.setting}, menu ${got.button}${got.badge ? ` (${got.badge})` : ''}${got.said ? `, said "${got.said}"` : ''}${got.dyn < 1 ? `, drawn at ${Math.round(got.dyn * 100)} %` : ''}`);
  if (bad.length) fails.push(`${name}: ${bad.join('; ')}`);
  return got;
};

// ---- the first start, by the chip's name
check('first start on a UHD 770', await open(null, UHD), { preset: 'uhd770', setting: 'auto', button: 'auto', badge: 'UHD 770', said: /UHD 770/ });
check('second start on it: the same, and nothing said', await open(undefined, UHD), { preset: 'uhd770', setting: 'auto', badge: 'UHD 770', said: '' });
check('first start under Mesa\'s name for the chip', await open(null, 'Mesa Intel(R) UHD Graphics 770 (ADL-S GT1)'), { preset: 'uhd770', said: /UHD 770/ });
check('first start on built-in Intel graphics of the 96-unit kind', await open(null, 'Mesa Intel(R) Graphics (RPL-P)'), { preset: 'low', setting: 'auto', badge: 'Low', said: /Low/ });
check('first start on an Apple M1', await open(null, 'Apple M1'), { preset: 'medium', setting: 'auto', badge: 'Medium', said: /Medium/ });
check('first start on an Apple M1 Pro', await open(null, 'Apple M1 Pro'), { preset: 'high', setting: 'auto', said: '' });
check('first start on a graphics card', await open(null, 'NVIDIA GeForce RTX 3060/PCIe/SSE2'), { preset: 'high', setting: 'auto', badge: 'High', said: '' });
check('first start with the name hidden', await open(null, 'unknown'), { preset: 'high', setting: 'auto', said: '' });
check('first start on a small workstation card (irontide-ddk)', await open(null, 'NVIDIA T400 4GB/PCIe/SSE2'), { preset: 'low', setting: 'auto', badge: 'Low', said: /Low/ });
check('first start on that card as Windows names it', await open(null, 'NVIDIA T400 4GB'), { preset: 'low', setting: 'auto', said: /Low/ });
check('first start on an entry card', await open(null, 'NVIDIA GeForce GT 1030/PCIe/SSE2'), { preset: 'low', setting: 'auto', said: /Low/ });
check('first start on a GTX, which is no GT', await open(null, 'NVIDIA GeForce GTX 1660 SUPER/PCIe/SSE2'), { preset: 'high', setting: 'auto', said: '' });
// ---- what was stored before there was an Auto
check('"high" stored by an older version, on a UHD 770: it was the default, so Auto', await open({ quality: 'high', sens: 20 }, UHD), { preset: 'uhd770', setting: 'auto', said: /UHD 770/ });
check('… the second start says nothing', await open(undefined, UHD), { preset: 'uhd770', setting: 'auto', said: '' });
check('"low" stored by an older version: chosen, so kept', await open({ quality: 'low' }, 'NVIDIA GeForce RTX 3060/PCIe/SSE2'), { preset: 'low', setting: 'low', button: 'low', said: '' });
check('"high" chosen since there is an Auto, on a UHD 770: kept', await open({ v: 2, quality: 'high' }, UHD), { preset: 'high', setting: 'high', button: 'high', said: '' });
check('a setting that no longer exists: Auto', await open({ v: 2, quality: 'cinematic' }, 'Apple M1'), { preset: 'medium', setting: 'auto' });
// ---- frames that miss their beat
await open({ v: 2, quality: 'medium' }, UHD);
check('Medium chosen by name, 24 s of slow drawing: drawn as small as it goes, the setting stays', await slow(24, 'drawing'), { preset: 'medium', setting: 'medium', dyn: 0.55, said: '' });
await open(null, 'unknown');
const stepped = check('Auto on a chip without a name, 16 s of slow drawing: one setting down, and said so', await slow(16, 'drawing'), { preset: 'medium', setting: 'auto', said: SAID });
if (stepped.stored?.auto?.q !== 'medium') fails.push(`the step down was not stored (${JSON.stringify(stepped.stored?.auto)})`);
check('… the next start is on that setting and says nothing', await open(undefined, 'unknown'), { preset: 'medium', setting: 'auto', badge: 'Medium', said: '' });
await page.evaluate(() => document.querySelector('#drawer-settings .seg[data-opt="quality"] button[data-v="high"]').click());
check('… then High chosen in the menu, 24 s of slow drawing: it stays High', await slow(24, 'drawing'), { preset: 'high', setting: 'high', said: '' });
await open(undefined, 'unknown');
await page.evaluate(() => document.querySelector('#drawer-settings .seg[data-opt="quality"] button[data-v="auto"]').click());
check('… then Auto chosen again: picked for the chip anew', await state(), { preset: 'high', setting: 'auto', badge: 'High' });
await open(null, 'unknown');
const far = check('Auto on a chip without a name, 12 s of drawing that takes 280 ms a frame: High is given up, and said so', await slow(12, 'drawing', 280), { setting: 'auto', said: SAID });
if (far.preset === 'high') fails.push('after 12 s at 3 frames a second the setting was still High');
await open(null, 'Mesa Intel(R) Graphics (RPL-P)');                      // starts on Low, which any test machine draws quickly
check('Auto on Low, 16 s of a slow game with the drawing quick: nothing changes, the picture stays full size', await slow(16, 'game'), { preset: 'low', setting: 'auto', dyn: 1, said: '' });

for (const f of fails) console.log('FAIL:', f);
console.log('errors:', errors.length);
console.log(fails.length || errors.length ? 'pick FAILED' : 'pick ok');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
