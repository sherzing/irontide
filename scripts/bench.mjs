// What a graphics chip makes of the game: frame times at fixed places of a match, per quality preset, on a
// pretended screen. Dynamic resolution is off and the browser's frame-rate limit is lifted, so the numbers are
// the cost of a frame, not what a 60 Hz screen would show.
//   node scripts/bench.mjs <base url> [level=drydock] [css=1280x800] [dpr=2] [presets=low,medium,high,ultra] [secs=6] [cpu=1] [angle=vulkan]
// css and dpr describe the screen: 1280x800 at 2 is a 2560x1600 panel at 200 % scaling. cpu=3 slows the page's main
// thread threefold. angle=vulkan makes the browser draw through Vulkan instead of OpenGL: an NVIDIA T400 ran the game
// at twice the rate that way, Intel graphics at the same rate either way.
// Frames arrive in bursts with the limit lifted (several at once, then a wait), so the mean is right and a single
// frame's time is not; for the same reason dynamic resolution cannot be judged here: it would see short frames.
import { launch } from './browser.mjs';
const [base, ...rest] = process.argv.slice(2);
const opt = { level: 'drydock', css: '1280x800', dpr: '2', presets: 'low,medium,high,ultra', secs: '6', cpu: '1', bots: '9', angle: '' };
for (const a of rest) { const [k, v] = a.split('='); if (k in opt) opt[k] = v; else { console.error('unknown option', a); process.exit(2); } }
const [width, height] = opt.css.split('x').map(Number);
const { browser, page, errors } = await launch({ width, height, scale: +opt.dpr, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', ...(opt.angle ? [`--use-angle=${opt.angle}`] : [])] });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Performance.enable');
if (+opt.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +opt.cpu });
const task = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; return m.find((x) => x.name === 'TaskDuration').value * 1000; };
const rows = [];
for (const q of opt.presets.split(',')) {
  await page.goto(`${base}/?auto=dm&bots=${opt.bots}&level=${opt.level}&q=${q}&dr=0`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive);
  await page.waitForTimeout(3000);
  // the main thread's own work in a frame: the game (rules, bots, animation) and handing the picture to the graphics chip
  await page.evaluate(() => {
    const { game, engine } = window.__irontide, T = window.__t = { game: 0, draw: 0 }, gf = game.frame.bind(game), er = engine.render.bind(engine);
    game.frame = (dt) => { const a = performance.now(); gf(dt); T.game += performance.now() - a; };
    engine.render = (dt) => { const a = performance.now(); er(dt); T.draw += performance.now() - a; };
  });
  // four places: the open floor nearest to each quarter of the level, looking at its middle
  const views = await page.evaluate(() => {
    const g = window.__irontide.game, b = g.level.bounds, nav = g.net.sim.nav, out = [];
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    for (const [fx, fz] of [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]]) {
      const tx = b.minX + (b.maxX - b.minX) * fx, tz = b.minZ + (b.maxZ - b.minZ) * fz; let best = null, bd = 1e9;
      for (let x = b.minX + 1; x < b.maxX; x += 1) for (let z = b.minZ + 1; z < b.maxZ; z += 1) { const d = (x - tx) ** 2 + (z - tz) ** 2; if (d < bd && nav.walkable(x, z)) { bd = d; best = [x, z]; } }
      if (best) out.push({ x: best[0], z: best[1], yaw: Math.atan2(-(cx - best[0]), -(cz - best[1])) });
    }
    return out;
  });
  const per = [];
  for (const v of views) {
    await page.evaluate((v) => {
      const g = window.__irontide.game, me = g.me; me.hp = 1e9; const e = g.net.sim.ents.get(me.id); if (e) e.hp = 1e9;
      me.pos.set(v.x, (g.level.bounds.groundY || 0) + 0.02, v.z); me.vel.set(0, 0, 0); g.debugInput = { yaw: v.yaw, pitch: -0.03, keys: [] };
    }, v);
    await page.waitForTimeout(1500);
    const t0 = await task();
    const r = await page.evaluate((ms) => new Promise((done) => {
      const times = []; let last = 0; const end = performance.now() + ms, T = window.__t, g0 = T.game, d0 = T.draw;
      const tick = (now) => { if (last) times.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else { times.sort((a, b) => a - b); const e = window.__irontide.engine, i = e.renderer.info.render, gl = e.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); done({ n: times.length, game: (T.game - g0) / times.length, draw: (T.draw - d0) / times.length, mean: times.reduce((a, b) => a + b, 0) / times.length, p50: times[times.length >> 1], p95: times[Math.floor(times.length * 0.95)], W: e.size.W, H: e.size.H, dyn: e.dyn, calls: i.calls, tris: i.triangles, gpu: String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) }); } };
      requestAnimationFrame(tick);
    }), +opt.secs * 1000);
    r.cpu = ((await task()) - t0) / r.n; per.push(r);
  }
  const avg = (k) => per.reduce((a, r) => a + r[k], 0) / per.length, worst = Math.max(...per.map((r) => r.mean));
  const row = { level: opt.level, preset: q, css: opt.css, dpr: +opt.dpr, W: per[0].W, H: per[0].H, dyn: +avg('dyn').toFixed(2), ms: +avg('mean').toFixed(2), fps: +(1000 / avg('mean')).toFixed(1), worstMs: +worst.toFixed(2), p95: +avg('p95').toFixed(2), cpuMs: +avg('cpu').toFixed(2), gameMs: +avg('game').toFixed(2), drawMs: +avg('draw').toFixed(2), calls: Math.round(avg('calls')), tris: Math.round(avg('tris')), views: per.map((r) => +r.mean.toFixed(1)), gpu: per[0].gpu };
  rows.push(row);
  console.log(`${row.level} ${q.padEnd(6)} ${row.W}x${row.H}  ${String(row.fps).padStart(6)} fps  ${String(row.ms).padStart(6)} ms a frame (views ${row.views.join(' ')})  of it script: game ${row.gameMs} + draw ${row.drawMs} ms  ${row.calls} calls  ${row.tris} tris`);
}
console.log('gpu:', rows[0]?.gpu);
console.log('json:', JSON.stringify(rows));
console.log('errors:', errors.length);
await browser.close();
