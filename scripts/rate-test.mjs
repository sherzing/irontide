// A whole match as a screen shows it: the browser keeps its 60 Hz frame clock, dynamic resolution is on, and the
// player walks a round through the level's four places while the bots fight.
//   node scripts/rate-test.mjs <url> [level=drydock|all] [q=uhd770] [secs=90] [bots=9] [css=1920x1080] [gpu=<name>] [bar=1]
// It reads the pause trace's frame-rate lines (client/src/trace.js, one every 10 s) and prints them.
// bar=1 makes it a check, for the machine the setting is made for: the match holds MEAN frames a second or more and
// no 10 s stretch falls under STRETCH. The first 10 s do not count: the governor is still finding the size.
// q=auto with gpu=<name> starts as a machine with that chip would (see pickQuality in client/src/main.js), and the
// line `settings:` says which settings the match went through.
// Run it against a game server (node server/index.js), not the Vite bench: the trace posts to /trace.
import { launch } from './browser.mjs';
import { startMatch, places, LEVEL_IDS } from './places.mjs';

const MEAN = 58, STRETCH = 45;
const [base, ...rest] = process.argv.slice(2);
const opt = { level: 'drydock', q: 'uhd770', secs: '90', bots: '9', css: '1920x1080', gpu: '', bar: '' };
for (const a of rest) { const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1); if (k in opt) opt[k] = v; else { console.error('unknown option', a); process.exit(2); } }
if (!base) { console.error('usage: node scripts/rate-test.mjs <url> [level=drydock|all] [q=uhd770] [secs=90] [bots=9] [css=1920x1080] [gpu=<name>] [bar=1]'); process.exit(2); }
const [width, height] = opt.css.split('x').map(Number);
const { browser, page, errors } = await launch({ width, height });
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
      walked: w.game.me ? [w.game.me.pos.x, w.game.me.pos.z] : null, gpu: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?' };
  });
  const judged = r.rates.slice(1), n = judged.length, mean = n ? judged.reduce((a, l) => a + l.fps, 0) / n : 0, low = n ? Math.min(...judged.map((l) => l.fps)) : 0;
  const px = r.rates.map((l) => (l.size ? l.size[0] * l.size[1] : 0)), small = px.length ? Math.min(...px) : 0, at = r.rates[px.indexOf(small)]?.size;
  for (const l of r.rates) console.log(`${level} ${String(l.t).padStart(5)} s  ${String(l.fps).padStart(5)} fps  slowest ${String(l.worst).padStart(4)} ms  ${l.size ? l.size.join('x') : ''}  ${l.quality || ''}`);
  console.log(`${level} ${opt.q}: ${mean.toFixed(1)} fps over the last ${n * 10} s, slowest stretch ${low}, smallest picture ${at ? at.join('x') : '?'}, ended on ${r.quality}${r.setting === 'auto' ? ' (Auto)' : ''}  | ${r.gpu}`);
  console.log(`${level} settings: ${r.went.length ? r.went.join(' | ') : 'no change'}`);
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
