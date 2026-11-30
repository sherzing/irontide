// The pause trace (client/src/trace.js) catches a stall and names its part:  node scripts/trace-test.mjs http://localhost:<port>
// Plays a quick match with ?trace=1, stalls one frame inside the soldiers' update and one outside the game's code,
// and checks that each is caught with the right part, shown on screen, and posted to the server (answered 204); that
// the match start and a frame-rate summary are logged; and, last, that a lost WebGL context is caught and posted.
import { launch } from './browser.mjs';
const base = process.argv[2] || 'http://localhost:5178';
const { browser, page, errors } = await launch();
const posts = [];
page.on('response', async (r) => { if (r.url().endsWith('/trace')) posts.push({ status: r.status(), body: r.request().postData() }); });
await page.goto(`${base}/?auto=dm&bots=5&level=drydock&q=low&trace=1`);
await page.waitForFunction(() => window.__irontide?.game.me?.alive, null, { timeout: 180000 });
await page.waitForTimeout(6000);
const stall = (ms) => { const t = performance.now(); while (performance.now() - t < ms); };
await page.evaluate(`(${(fn) => { const c = window.__irontide.chars, up = c.update; c.update = function (...a) { c.update = up; fn(260); return up.apply(this, a); }; }})(${stall})`);
await page.waitForTimeout(1500);
await page.evaluate(`setTimeout(() => (${stall})(300), 0)`);
await page.waitForTimeout(1500);
const log = await page.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'frame' && e.gap > 200));
const note = await page.evaluate(() => { const el = document.getElementById('trace'); return el.classList.contains('hidden') ? '' : el.textContent; });
await page.waitForTimeout(11000);                                                       // the next post goes out after 10 s
const fails = [];
const inGame = log.find((e) => (e.laps.soldiers || 0) > 200), outside = log.find((e) => e.gap > 250 && e.js < 50);
if (!inGame) fails.push('the stall in the soldiers\' update was not caught as "soldiers"');
if (!outside) fails.push('the stall outside the game was not caught as outside the game');
if (!note.startsWith('pause at')) fails.push('no note on screen');
let sent = posts.filter((p) => p.status === 204).flatMap((p) => JSON.parse(p.body).events);
if (!sent.some((e) => e.gap > 200)) fails.push(`the server did not take the events (${posts.map((p) => p.status).join(',') || 'nothing posted'})`);
const quiet = await page.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'match' || e.kind === 'rate'));
if (!quiet.some((e) => e.kind === 'match' && e.kept >= 1)) fails.push('no match start logged');
if (!quiet.some((e) => e.kind === 'rate' && e.fps > 0)) fails.push('no frame-rate summary logged');
const errorsBefore = errors.length;                                                    // the lost context below may make the browser complain
await page.evaluate(() => window.__irontide.engine.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
await page.waitForTimeout(1500);
sent = posts.filter((p) => p.status === 204).flatMap((p) => JSON.parse(p.body).events);
const lost = sent.find((e) => e.kind === 'gpu');
if (!lost) fails.push('the lost WebGL context was not posted');
const told = await page.evaluate(() => !document.getElementById('menu').classList.contains('hidden') && document.getElementById('menuMsg').textContent);
if (!/lost the graphics card/.test(told || '')) fails.push(`the player was not told of the lost context (menu: ${told === false ? 'not shown' : JSON.stringify(told)})`);
for (const e of [...log, ...quiet.slice(0, 2), ...(lost ? [lost] : [])]) console.log('caught:', e.text);
console.log('on screen:', note);
console.log(`posted ${sent.length} events, answers ${posts.map((p) => p.status).join(',')}; errors: ${errorsBefore}`);
console.log(fails.length ? 'FAIL: ' + fails.join('; ') : 'trace ok');
await browser.close();
process.exit(fails.length || errorsBefore ? 1 : 0);
