// The size a match is drawn at, in a browser (irontide-oo3.10). The frame-rate governor (Engine.adapt) keeps a book
// for the menu's backdrop and one for a match (Engine.book). This check says:
//   - a match starts at full size, whatever the menu's backdrop was drawn at;
//   - a level loading is not judged, and changes no size;
//   - the next match goes on at the size the match before held;
//   - a picture made smaller while work that is not the drawing held frames back is drawn at full size again;
//   - the trace's ten-second line says what the governor knows.
//   node scripts/size-test.mjs <url> [q=uhd770] [css=960x540] [level=drydock] [other=ropewalk]
// Against a game server (the trace posts to /trace), on a machine with a graphics chip: frames are timed. Take a
// setting and a window the machine holds at full size (here, on Intel UHD 770: q=uhd770 css=960x540).
// What the governor does with frames made of numbers, `node scripts/governor-test.mjs` checks without a browser.
import { launch } from './browser.mjs';
import { startMatch } from './places.mjs';

const [base, ...rest] = process.argv.slice(2);
const opt = { q: 'uhd770', css: '960x540', level: 'drydock', other: 'ropewalk' };
for (const a of rest) { const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1); if (k in opt) opt[k] = v; else { console.error('unknown option', a); process.exit(2); } }
if (!base) { console.error('usage: node scripts/size-test.mjs <url> [q=uhd770] [css=960x540] [level=drydock] [other=ropewalk]'); process.exit(2); }
const [width, height] = opt.css.split('x').map(Number);
const { browser, page, errors } = await launch({ width, height });
const fails = [];
const ok = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) fails.push(msg); };
const pc = (d) => `${Math.round(d * 100)} %`;
const frames = (n) => page.evaluate((n) => new Promise((done) => { let k = 0; const f = () => (++k >= n ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
/** What the governor holds right now. */
const gov = () => page.evaluate(() => {
  const e = window.__irontide.engine, g = e.gov;
  return { book: e.bookName, dyn: e.dyn, watching: e.watching, timer: !!e.timer, gpu: g.gpuN ? g.gpu : null, work: g.work, beat: g.beat * 1000, clean: g.clean, said: e.governed() };
});
const sizes = () => page.evaluate(() => window.__irontide.trace.log.filter((l) => l.kind === 'size').map((l) => ({ text: l.text, menu: l.menu })));
/** Work that is not the drawing: every 120 ms the page is busy for 40 ms, so one frame in seven misses its beat. */
const hog = (on) => page.evaluate((on) => {
  clearInterval(window.__hog); window.__hog = 0;
  if (on) window.__hog = setInterval(() => { const t = performance.now(); while (performance.now() - t < 40) { /* busy */ } }, 120);
}, on);
/** Sets the open book's size by hand, as the governor would. */
const setSize = (d) => page.evaluate((d) => { const e = window.__irontide.engine; e.dyn = d; e.fit(); e.settle(1); }, d);

await page.goto(`${base}/?q=${opt.q}&trace=1`);
await page.waitForFunction(() => window.__irontide?.engine && document.querySelector('#loading')?.classList.contains('hidden') && !document.querySelector('#menu').classList.contains('hidden'));
await frames(30);
const chip = await page.evaluate(() => { const gl = window.__irontide.engine.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; });
console.log(`size-test: ${opt.q} in ${opt.css} on ${chip}`);

console.log('\nThe menu');
let g = await gov();
ok(g.book === 'menu', `the menu's backdrop has the governor's book 'menu' (${g.book})`);
await hog(true); await page.waitForTimeout(9000); await hog(false);
g = await gov();
console.log(`       nine seconds with one frame in seven held back: the backdrop is drawn at ${pc(g.dyn)} | ${g.said}`);
ok((await sizes()).every((l) => l.menu && l.text.startsWith('behind the menu, ')), 'what the governor did there is told as the menu\'s');
await setSize(0.66);                                         // and smaller still, by hand: what a slow menu ends at
const menuSize = (await gov()).dyn;

console.log('\nA match after it');
await startMatch(page, base, { preset: opt.q, level: opt.level, loaded: true });
await frames(5);
g = await gov();
ok(g.book === 'match' && g.dyn === 1, `starts at full size: ${pc(g.dyn)} in the book '${g.book}' (the menu was at ${pc(menuSize)})`);
await page.waitForTimeout(13000);
g = await gov();
const holds = g.dyn === 1;
console.log(`       13 s in: ${pc(g.dyn)} | ${g.said}${holds ? '' : '   (this machine does not hold the setting at full size in this window: the checks below that need room are left out)'}`);
const rate = await page.evaluate(() => window.__irontide.trace.log.filter((l) => l.kind === 'rate').pop());
ok(!!rate && /\| (chip [\d.]+ ms|the browser does not tell the chip's time), page [\d.]+ ms a frame/.test(rate.text) && Number.isFinite(rate.late), `the ten-second line says what the governor knows: ${rate ? rate.text.split(' | ').slice(0, 3).join(' | ') : 'no line'}`);

console.log('\nWork that is not the drawing, in the match');
if (holds) {
  // the governor cannot tell these frames from a drawing that is late: the picture may go smaller. It must come back.
  await hog(true); await page.waitForTimeout(8000); await hog(false);
  const least = (await gov()).dyn; let back = -1;
  for (let s = 0; s < 150 && back < 0; s += 3) { await page.waitForTimeout(3000); if ((await gov()).dyn === 1) back = s + 3; }      // ten seconds on the beat for each step, and a second with two late frames starts them anew
  g = await gov();
  ok(back >= 0, `one frame in seven held back for 8 s took the picture to ${pc(least)}; ${back >= 0 ? `it is at full size again ${back} s after` : `150 s after it is at ${pc(g.dyn)}`} | ${g.said}`);
  const told = (await sizes()).filter((l) => !l.menu).map((l) => l.text.replace(/ of its size \|.*/, '')).join('; ');
  console.log(`       ${told || 'no size was changed'}`);
} else console.log('       not judged: the size was not full when the frames were to be held back');

console.log('\nBack in the menu, and a level loads');
await setSize(0.81);                                         // the size this match came down to, say
await page.evaluate(() => window.__irontide.toMenu());
await frames(5);
g = await gov();
ok(g.book === 'menu' && Math.abs(g.dyn - menuSize) < 1e-6, `the menu's backdrop is at its own size again: ${pc(g.dyn)}`);
const before = (await sizes()).length;
const seen = await page.evaluate(async (id) => {
  const w = window.__irontide, e = w.engine; let away = 0, n = 0;
  const watch = setInterval(() => { n++; if (e.watching === false) away++; }, 20);
  const t = setInterval(() => { const s = performance.now(); while (performance.now() - s < 40) { /* a level's files being unpacked */ } }, 120);
  await w.ensureLevel(id);
  clearInterval(watch); clearInterval(t);
  return { away, n, dyn: e.dyn };
}, opt.other);
await frames(90);
g = await gov();
ok(seen.n > 0 && seen.away >= seen.n - 2, `while ${opt.other} loads the governor does not judge (${seen.away} of ${seen.n} looks)`);
ok((await sizes()).length === before && Math.abs(g.dyn - menuSize) < 1e-6, `and the load changes no size: ${pc(g.dyn)}, ${(await sizes()).length - before} lines`);
ok(g.watching === true, 'after it the governor judges again');

console.log('\nThe next match');
await startMatch(page, base, { preset: opt.q, level: opt.other, loaded: true });
await frames(5);
g = await gov();
ok(g.book === 'match' && Math.abs(g.dyn - 0.81) < 1e-6, `goes on at the size the match before held: ${pc(g.dyn)}`);

console.log(`\nerrors: ${errors.length}`);
if (errors.length) fails.push(`${errors.length} errors in the page`);
await browser.close();
console.log(fails.length ? `\nsize FAILED\n- ${fails.join('\n- ')}` : '\nsize ok');
process.exit(fails.length ? 1 : 0);
