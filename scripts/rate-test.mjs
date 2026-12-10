// A whole match as a screen shows it: the browser keeps its 60 Hz frame clock, dynamic resolution is on, and the
// player walks a round through the level's four places while the bots fight.
//   node scripts/rate-test.mjs <url> [level=drydock|all] [q=uhd770] [secs=90] [bots=9] [css=1920x1080] [gpu=<name>] [bar=1] [cap=2@30]
// It reads the pause trace's frame-rate lines (client/src/trace.js, one every 10 s) and prints them.
// bar=1 makes it a check, for the machine the setting is made for: the match holds MEAN frames a second or more and
// no 10 s stretch falls under STRETCH. The first 10 s do not count: the governor is still finding the size.
// q=auto with gpu=<name> starts as a machine with that chip would (see pickQuality in client/src/main.js), and the
// line `settings:` says which settings the match went through.
// cap=<n>@<s> is a browser that saves power: from s seconds after the page starts it shows only every n-th frame,
// whatever is drawn (each animation frame is handed over n - 1 frames late). Then the run is a check of the governor
// (irontide-qha.14): the setting stays, the picture ends no more than one step smaller than it was before the cap,
// and the governor says which rate it holds. Take a setting the machine holds at 60 a second (here, on Intel Xe
// graphics: q=auto gpu="Intel Iris Xe" secs=75 cap=2@30).
// Run it against a game server (node server/index.js), not the Vite bench: the trace posts to /trace.
import { launch } from './browser.mjs';
import { startMatch, places, LEVEL_IDS } from './places.mjs';

const MEAN = 58, STRETCH = 45;
const [base, ...rest] = process.argv.slice(2);
const opt = { level: 'drydock', q: 'uhd770', secs: '90', bots: '9', css: '1920x1080', gpu: '', bar: '', cap: '' };
for (const a of rest) { const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1); if (k in opt) opt[k] = v; else { console.error('unknown option', a); process.exit(2); } }
if (!base) { console.error('usage: node scripts/rate-test.mjs <url> [level=drydock|all] [q=uhd770] [secs=90] [bots=9] [css=1920x1080] [gpu=<name>] [bar=1] [cap=2@30]'); process.exit(2); }
const [width, height] = opt.css.split('x').map(Number);
const { browser, page, errors } = await launch({ width, height });
const [capN, capFrom] = opt.cap ? opt.cap.split('@').map(Number) : [1, 0];
if (capN > 1) await page.addInitScript(([n, from]) => {
  const raf = window.requestAnimationFrame.bind(window);
  window.__capFrom = from * 1000;
  window.requestAnimationFrame = (cb) => { let left = performance.now() >= from * 1000 ? n - 1 : 0; const step = (t) => { if (left-- > 0) raf(step); else cb(t); }; return raf(step); };
}, [capN, capFrom]);
const fails = [];
for (const level of opt.level === 'all' ? LEVEL_IDS : opt.level.split(',')) {
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* no page yet */ } }).catch(() => {});
  await startMatch(page, base, { preset: opt.q, level, bots: +opt.bots, query: `&trace=1${opt.gpu ? '&gpu=' + encodeURIComponent(opt.gpu) : ''}` });
  const stops = await places(page);
  // every quarter second: unhurt, and a step further along the way to the next place
  await page.evaluate((stops) => {
    const w = window.__irontide, g = w.game; let at = 0;
    window.__walk = setInterval(() => {
      const me = g.me, sim = g.net?.sim; if (!me || !sim) return;
      me.hp = 1e9; const e = sim.ents.get(me.id); if (e) e.hp = 1e9;
      let to = stops[at]; if (Math.hypot(to.x - me.pos.x, to.z - me.pos.z) < 2.5) { at = (at + 1) % stops.length; to = stops[at]; }
      const path = sim.nav.path(me.pos.x, me.pos.z, to.x, to.z), p = path?.find((q) => Math.hypot(q.x - me.pos.x, q.z - me.pos.z) > 0.8) || to;
      g.debugInput = { yaw: Math.atan2(-(p.x - me.pos.x), -(p.z - me.pos.z)), pitch: -0.03, keys: ['KeyW'] };
    }, 250);
  }, stops);
  await page.waitForTimeout(+opt.secs * 1000 + 1500);
  const r = await page.evaluate(() => {
    clearInterval(window.__walk);
    const w = window.__irontide, e = w.engine, gl = e.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
    return { rates: w.trace.log.filter((l) => l.kind === 'rate'), went: w.trace.log.filter((l) => l.kind === 'setting').map((l) => l.text), quality: e.qualityName, setting: w.settings.quality,
      sizes: w.trace.log.filter((l) => l.kind === 'size' || l.kind === 'setting').map((l) => ({ t: l.t, kind: l.kind, text: l.text })), capAt: window.__capFrom ? (window.__capFrom - w.trace.t0) / 1000 : null,
      walked: w.game.me ? [w.game.me.pos.x, w.game.me.pos.z] : null, gpu: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?' };
  });
  const judged = r.rates.slice(1), n = judged.length, mean = n ? judged.reduce((a, l) => a + l.fps, 0) / n : 0, low = n ? Math.min(...judged.map((l) => l.fps)) : 0;
  const px = r.rates.map((l) => (l.size ? l.size[0] * l.size[1] : 0)), small = px.length ? Math.min(...px) : 0, at = r.rates[px.indexOf(small)]?.size;
  for (const l of r.rates) console.log(`${level} ${String(l.t).padStart(5)} s  ${String(l.fps).padStart(5)} fps  slowest ${String(l.worst).padStart(4)} ms  ${l.size ? l.size.join('x') : ''}  ${l.quality || ''}`);
  console.log(`${level} ${opt.q}: ${mean.toFixed(1)} fps over the last ${n * 10} s, slowest stretch ${low}, smallest picture ${at ? at.join('x') : '?'}, ended on ${r.quality}${r.setting === 'auto' ? ' (Auto)' : ''}  | ${r.gpu}`);
  console.log(`${level} settings: ${r.went.length ? r.went.join(' | ') : 'no change'}`);
  for (const l of r.sizes) console.log(`${level} ${String(l.t).padStart(5)} s  ${l.text}`);
  if (r.capAt != null) {
    const was = r.rates.filter((l) => l.t <= r.capAt).pop(), is = r.rates[r.rates.length - 1], after = r.sizes.filter((l) => l.t > r.capAt);
    console.log(`${level} the browser shows every ${capN}. frame from ${r.capAt.toFixed(1)} s on: ${was ? `${was.quality} at ${Math.round(was.dyn * 100)} %` : '?'} before, ${is.quality} at ${Math.round(is.dyn * 100)} % and ${is.fps} frames a second at the end`);
    if (!was || is.t - r.capAt < 25) fails.push(`${level}: the match must run 10 s before the cap and 25 s after it`);
    else {
      if (after.some((l) => l.kind === 'setting') || is.quality !== was.quality) fails.push(`${level}: a setting was given up for frames the browser does not show: ${was.quality} before the cap, ${is.quality} after`);
      if (is.dyn < was.dyn * 0.9 - 0.001) fails.push(`${level}: the picture is drawn at ${Math.round(is.dyn * 100)} % of its size, before the cap at ${Math.round(was.dyn * 100)} %`);
      if (!after.some((l) => /is what is held now/.test(l.text))) fails.push(`${level}: the governor did not say that it holds the browser's rate`);
    }
  }
  if (!n) fails.push(`${level}: the trace logged no frame rate`);
  if (opt.bar && n) {
    if (mean < MEAN) fails.push(`${level}: ${mean.toFixed(1)} frames a second over the match, the bar is ${MEAN}`);
    if (low < STRETCH) fails.push(`${level}: a 10 s stretch at ${low} frames a second, the bar is ${STRETCH}`);
  }
}
for (const f of fails) console.log('FAIL:', f);
console.log('errors:', errors.length);
console.log(fails.length || errors.length ? 'rate FAILED' : 'rate ok');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
