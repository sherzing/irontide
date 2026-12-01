// The look of a graphics setting, kept: pictures of each level's four places, and the same pictures as numbers.
//   node scripts/look-test.mjs <url> [levels=all] [run=uhd770] [vs=high] [out=<folder>] [ref=check|write|none] [before=<url>] [from=<setting>] [floor=1]
//
// A picture is taken with no bots in the match, dynamic resolution off, the level's clock stopped and the game's dice
// loaded (two runs then give the same picture within 1 to 2 %), and cut into 4x4 fields with a mean colour
// each (six frames averaged, so rain and film grain do not count; the weapon in the hands, the dust in the air and
// the ground's stains and worn paint, which are painted anew with every load, are left out of the numbers).
// - out=<folder> saves every picture and one sheet per level, `vs` beside `run`, place by place: what the owner looks
//   at. Nothing about the look is passed by a number alone before the owner has accepted those sheets.
// - ref=check (default): the fields of `run` against scripts/look-ref.json. A field more than FIELD off, or flat
//   black, fails: a missing shadow, sky or lamp pool does that. ref=write keeps this run as the reference.
// - before=<url>: instead, `vs` on this build against `vs` on another build, field by field. A change that must not
//   alter the look (weathering read from a texture) stays under SAME.
// - floor=1: with out=, a third column on each sheet: `run` at the smallest size the frame-rate governor may draw it.
// - from=<setting>: the match starts on that setting and is changed to `run` in the pause screen; the pictures must
//   match the reference all the same (a level that vanished on the change printed no error).
// "Off" is the difference of a field's mean colour, per channel, as a share of the reference's (of 24 where the
// reference is darker than that: a near-black field would fail on nothing).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { startMatch, places, standAt, LEVEL_IDS } from './places.mjs';

const FIELD = 0.12, SAME = 0.06, N = 4, FRAMES = 6, FLOOR = 24;
const REF = new URL('./look-ref.json', import.meta.url);
const [base, ...rest] = process.argv.slice(2);
const opt = { levels: 'all', run: 'uhd770', vs: 'high', out: '', ref: 'check', before: '', from: '', floor: '' };
for (const a of rest) { const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1); if (k in opt) opt[k] = v; else { console.error('unknown option', a); process.exit(2); } }
if (!base) { console.error('usage: node scripts/look-test.mjs <url> [levels=all] [run=uhd770] [vs=high] [out=<folder>] [ref=check|write|none] [before=<url>] [from=<setting>]'); process.exit(2); }
const levels = opt.levels === 'all' ? LEVEL_IDS : opt.levels.split(',');
if (opt.out) mkdirSync(opt.out, { recursive: true });

const { browser, page, errors } = await launch({ width: 1920, height: 1080 });
// what the game throws at random (where the rain falls, where the dust hangs) is thrown the same in every run
await page.addInitScript(() => { let s = 20261201; Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; });

/** The four places of a level under a preset: [{ fields: [[r, g, b] x 16], jpg }]. from: the setting the match starts on, changed to `preset` in the pause screen. */
async function take(url, preset, level, from = '', small = false) {
  await startMatch(page, url, { preset: from || preset, level, bots: 0, query: '&dr=0' });
  await page.waitForTimeout(2500);
  if (small) await page.evaluate(() => { const e = window.__irontide.engine; e.dyn = e.dynMin; e.fit(); });
  if (from) {
    await page.evaluate((q) => document.querySelector(`#pause .seg[data-opt="quality"] button[data-v="${q}"]`).click(), preset);
    await page.waitForFunction((q) => window.__irontide.engine.qualityName === q, preset);
    await page.waitForTimeout(2500);
  }
  // the picture is read from the canvas right after the game has drawn it: later the browser may have taken it away
  await page.evaluate(() => {
    const e = window.__irontide.engine, render = e.render.bind(e);
    e.render = (dt, now) => {
      e.time = 60 - dt;                                    // the clock stands still: a lamp that blinks or a sign that swings is in the same place in every run
      render(dt, now);
      const want = window.__grab; if (!want) return;
      const gl = e.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4);
      e.renderer.setRenderTarget(null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      window.__grab = null; want({ px, W, H });
    };
  });
  const out = [];
  for (const v of await places(page)) {
    await standAt(page, v);
    await page.waitForTimeout(1500);
    const fields = await page.evaluate(async ([n, frames]) => {
      // The weapon in the hands sways, the dust in the air is thrown at random, and the stains and worn paint on the
      // ground are painted anew with every load: all three are in the picture, not in the numbers.
      const w = window.__irontide, loose = [w.vm.root, w.fx.motes.material];      // the dust by its material: the game shows and hides the dust itself
      w.engine.scene.traverse((o) => { if (o.name === 'decals') loose.push(o); });
      for (const o of loose.splice(0)) if (o.visible) { o.visible = false; loose.push(o); }
      await new Promise((done) => setTimeout(done, 150));
      const sum = new Float64Array(n * n * 3);
      for (let f = 0; f < frames; f++) {
        const { px, W, H } = await new Promise((done) => { window.__grab = done; });
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const x0 = Math.floor(W * i / n), x1 = Math.floor(W * (i + 1) / n), y0 = Math.floor(H * j / n), y1 = Math.floor(H * (j + 1) / n);
          let r = 0, g = 0, b = 0;
          for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const k = (y * W + x) * 4; r += px[k]; g += px[k + 1]; b += px[k + 2]; }
          const c = Math.ceil((y1 - y0) / 2) * Math.ceil((x1 - x0) / 2), at = ((n - 1 - j) * n + i) * 3;      // the picture is read bottom row first
          sum[at] += r / c; sum[at + 1] += g / c; sum[at + 2] += b / c;
        }
        await new Promise((done) => setTimeout(done, 120));
      }
      for (const o of loose) o.visible = true;
      return Array.from({ length: n * n }, (_, k) => [0, 1, 2].map((c) => +(sum[k * 3 + c] / frames).toFixed(1)));
    }, [N, FRAMES]);
    await page.waitForTimeout(150);
    const jpg = await page.screenshot({ type: 'jpeg', quality: 88 });
    out.push({ fields, jpg });
  }
  return out;
}

/** How far a picture's fields are off a reference's: the worst field, and which. */
function off(fields, ref) {
  let worst = { off: 0, field: -1 };
  fields.forEach((f, k) => f.forEach((v, c) => { const o = Math.abs(v - ref[k][c]) / Math.max(ref[k][c], FLOOR); if (o > worst.off) worst = { off: o, field: k, is: f, ref: ref[k] }; }));
  return worst;
}
const where = (k) => `row ${Math.floor(k / N) + 1} of ${N} from the top, column ${(k % N) + 1}`;
const black = (fields) => fields.findIndex((f) => Math.max(...f) < 3);

async function sheet(level, columns) {
  const img = (b) => `<img src="data:image/jpeg;base64,${b.toString('base64')}">`;
  const rows = columns[0].shots.map((_, p) => `<tr>${columns.map((c) => `<td>${img(c.shots[p].jpg)}</td>`).join('')}</tr>`).join('');
  const p2 = await browser.newPage({ viewport: { width: 960 * columns.length + 24, height: 600 } });
  await p2.setContent(`<style>body{margin:8px;background:#111;color:#eee;font:600 22px sans-serif}td{padding:2px}th{padding:6px;text-align:left}img{width:960px;display:block}</style>
    <table cellspacing=0><tr>${columns.map((c) => `<th>${level} · ${c.name}</th>`).join('')}</tr>${rows}</table>`);
  const path = `${opt.out}/${level}.jpg`;
  await p2.screenshot({ path, fullPage: true, type: 'jpeg', quality: 86 }); await p2.close();
  console.log('saved', path);
}

const fails = [], ref = opt.ref === 'check' && !opt.before ? JSON.parse(readFileSync(REF, 'utf8')) : {}, kept = {};
for (const level of levels) {
  if (opt.before) {
    const was = await take(opt.before, opt.vs, level), now = await take(base, opt.vs, level);
    now.forEach((s, p) => {
      const w = off(s.fields, was[p].fields);
      console.log(`${level} place ${p + 1} ${opt.vs}: worst field ${(w.off * 100).toFixed(1)} % off the other build`);
      if (w.off > SAME) fails.push(`${level} place ${p + 1}: ${(w.off * 100).toFixed(1)} % off the other build at ${where(w.field)} (${w.is} against ${w.ref}); allowed ${SAME * 100} %`);
    });
    if (opt.out) await sheet(level, [{ name: `${opt.vs}, other build`, shots: was }, { name: `${opt.vs}, this build`, shots: now }]);
    continue;
  }
  const shots = await take(base, opt.run, level, opt.from);
  kept[level] = shots.map((s) => s.fields);
  shots.forEach((s, p) => {
    const b = black(s.fields);
    if (b >= 0) fails.push(`${level} place ${p + 1}: flat black at ${where(b)}`);
    if (opt.ref !== 'check') return;
    const r = ref[opt.run]?.[level]?.[p];
    if (!r) return fails.push(`${level} place ${p + 1}: no reference for ${opt.run} in scripts/look-ref.json (write one with ref=write once the sheets are accepted)`);
    const w = off(s.fields, r);
    console.log(`${level} place ${p + 1} ${opt.run}: worst field ${(w.off * 100).toFixed(1)} % off the reference`);
    if (w.off > FIELD) fails.push(`${level} place ${p + 1}: ${(w.off * 100).toFixed(1)} % off the reference at ${where(w.field)} (${w.is} against ${w.ref}); allowed ${FIELD * 100} %`);
  });
  if (opt.out) {
    shots.forEach((s, p) => writeFileSync(`${opt.out}/${level}-${opt.run}-${p + 1}.jpg`, s.jpg));
    const columns = [{ name: opt.vs, shots: await take(base, opt.vs, level) }, { name: `${opt.run}, at its full size`, shots }];
    if (opt.floor) columns.push({ name: `${opt.run}, as small as the governor draws it`, shots: await take(base, opt.run, level, '', true) });
    await sheet(level, columns);
  }
}
if (opt.ref === 'write' && !opt.before) {
  let all = {}; try { all = JSON.parse(readFileSync(REF, 'utf8')); } catch { /* the first reference */ }
  all[opt.run] = { ...all[opt.run], ...kept };
  writeFileSync(REF, JSON.stringify(all).replace(/("[a-z0-9]+":\[\[\[)/g, '\n$1') + '\n');
  console.log('reference written for', opt.run, 'on', Object.keys(kept).join(', '));
}
for (const f of fails) console.log('FAIL:', f);
console.log('errors:', errors.length);
console.log(fails.length || errors.length ? 'look FAILED' : 'look ok');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
