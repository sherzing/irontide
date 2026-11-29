// The pause trace (client/src/trace.js) catches a stall and names its part:  node scripts/trace-test.mjs http://localhost:<port>
// Plays a quick match with ?trace=1, stalls one frame inside the soldiers' update and one outside the game's code,
// and checks that each is caught with the right part, shown on screen, and posted to the server (answered 204).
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
const sent = posts.filter((p) => p.status === 204).flatMap((p) => JSON.parse(p.body).events);
if (!sent.some((e) => e.gap > 200)) fails.push(`the server did not take the events (${posts.map((p) => p.status).join(',') || 'nothing posted'})`);
for (const e of log) console.log('caught:', e.text);
console.log('on screen:', note);
console.log(`posted ${sent.length} events, answers ${posts.map((p) => p.status).join(',')}; errors: ${errors.length}`);
console.log(fails.length ? 'FAIL: ' + fails.join('; ') : 'trace ok');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
