// The pause trace (client/src/trace.js) catches a stall and names its part:  node scripts/trace-test.mjs http://localhost:<port>
// Plays a quick match with ?trace=1, stalls one frame inside the soldiers' update and one outside the game's code,
// and checks that each is caught with the right part, shown on screen, and posted to the server (answered 204); that
// the match start and a frame-rate summary are logged; that a mouse let go leaves a line with the keys, the buttons and
// the loss of focus around it (nothing, keys and a side button, Esc, focus lost after, Esc coming up after, twice in a
// row); that the browser told to close the page in a match leaves a line with what was held, and that a roll of the
// wheel and a change of size are named; that each load of a level is a line with what it cost (client/src/loadcost.js); that a graphics setting chosen
// in the settings is a line; and, last, that a lost WebGL context is caught and posted.
import { launch } from './browser.mjs';
const base = process.argv[2] || 'http://localhost:5178';
const { browser, page, errors } = await launch();
const posts = [];
page.on('response', async (r) => { if (r.url().endsWith('/trace')) posts.push({ status: r.status(), body: r.request().postData() }); });
// Another level's menu first, then the match: the second visit takes the files the two levels share from this browser's
// cache and downloads the rest, so the trace has files to name that were downloaded all the same.
await page.goto(`${base}/?level=ropewalk&q=low&trace=1`);
await page.waitForFunction(() => window.__irontide?.loads.length > 0, null, { timeout: 180000 });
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

// The mouse let go (the pause screen): the line says what the page saw before and after, and reads no more into it.
const cdp = await page.context().newCDPSession(page);
const letGo = () => page.evaluate(() => { if (document.pointerLockElement) document.exitPointerLock(); else document.dispatchEvent(new Event('pointerlockchange')); });
const resume = async () => { await page.evaluate(() => document.getElementById('resume').click()); await page.waitForTimeout(400); };
const line = async () => { await page.waitForTimeout(1000); const all = await page.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'pause')); return all[all.length - 1] || {}; };
const has = (list, start) => (list || []).some((x) => x.startsWith(start));
await page.waitForTimeout(1700);                                                       // nothing pressed for longer than the line looks back
await letGo(); let p = await line();
if (!/the mouse was let go: the page saw no cause \| before: nothing in 1\.5 s \| after: nothing in 0\.7 s/.test(p.text || '') || p.esc !== false) fails.push(`a mouse let go with nothing around it does not say so: ${p.text}`);
if (!await page.evaluate(() => !document.getElementById('pause').classList.contains('hidden'))) fails.push('the pause screen did not open');
await page.waitForTimeout(100);
if (await page.evaluate(() => window.__irontide.engine.watching) !== false) fails.push('under the pause screen the frame-rate governor still judges the frames');
await resume();
if (await page.evaluate(() => window.__irontide.engine.watching) !== true) fails.push('after the pause screen the frame-rate governor does not judge the frames again');
await page.keyboard.down('ControlLeft'); await page.keyboard.down('ArrowUp');
await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 360, button: 'back', buttons: 8, clickCount: 1 });
await page.waitForTimeout(120); await letGo(); p = await line();
for (const w of ['Left Ctrl down', '↑ down', 'Mouse 4 down']) if (!has(p.before, w)) fails.push(`"${w}" before the mouse was let go is not named: ${p.text}`);
if (!(p.held || []).includes('Left Ctrl') || !/held: .*Left Ctrl/.test(p.text || '')) fails.push(`the key held when the mouse was let go is not named: ${p.text}`);
if (!/saw no cause/.test(p.text || '')) fails.push(`keys before it are read as a cause: ${p.text}`);
await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 360, button: 'back', buttons: 0, clickCount: 1 });
await page.keyboard.up('ArrowUp'); await page.keyboard.up('ControlLeft'); await resume();
await page.keyboard.down('Escape'); await letGo(); await page.keyboard.up('Escape'); p = await line();
if (p.esc !== true || !/the mouse was let go: Esc was pressed/.test(p.text || '')) fails.push(`Esc before the mouse was let go is not named: ${p.text}`);
await resume(); await page.waitForTimeout(1700);
await letGo(); await page.evaluate(() => window.dispatchEvent(new Event('blur'))); p = await line();
if (!has(p.after, 'the window lost focus') || !/the mouse was let go: the window lost focus/.test(p.text || '') || p.focus !== false) fails.push(`the window losing focus right after is not named: ${p.text}`);
await resume(); await page.waitForTimeout(1700);
await letGo(); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape', key: 'Escape' }))); p = await line();
if (!/Esc came up right after/.test(p.text || '') || p.esc !== false) fails.push(`Esc coming up without having gone down is not named: ${p.text}`);
await resume();
await letGo(); await page.evaluate(() => document.getElementById('resume').click()); await page.waitForTimeout(150);
await letGo(); await page.waitForTimeout(1000);                                        // again before the first line is written: two lines, none lost
const pauses = await page.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'pause'));
if (pauses.length !== 7) fails.push(`seven times the mouse was let go, ${pauses.length} lines`);
if (pauses.some((e) => e.text.length > 400)) fails.push(`a line is longer than the 400 characters a server keeps: ${Math.max(...pauses.map((e) => e.text.length))}`);
for (const e of pauses.slice(0, 5)) console.log('caught:', e.text);
await resume();
// The browser told to close or leave the page in a match (Ctrl+W is crouch and forward): the page asks to stay, and a
// line says what was held. A key the browser keeps to itself never reaches the page, so the held ones are all it has.
await page.keyboard.down('ControlLeft'); await page.waitForTimeout(60);
const stays = await page.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
await page.keyboard.up('ControlLeft');
const left = await page.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'leave'));
if (!stays) fails.push('told to close in a match, the page does not ask to stay');
if (left.length !== 1 || !/^the browser was told to close or leave the page \|.* held: Left Ctrl/.test(left[0].text) || !(left[0].held || []).includes('Left Ctrl')) fails.push(`told to close with Left Ctrl held leaves no line that says so: ${left.map((e) => e.text).join(' / ') || 'no line'}`);
for (const e of left) console.log('caught:', e.text);
// A roll of the wheel and a change of the window's size before the mouse is let go: both named, the size with what it was and is.
await page.waitForTimeout(1700);
await page.keyboard.down('ControlLeft'); await page.mouse.move(640, 360); await page.mouse.wheel(0, 120); await page.keyboard.up('ControlLeft');
await page.setViewportSize({ width: 1500, height: 900 }); await page.waitForTimeout(150);
await letGo(); p = await line();
if (!has(p.before, 'wheel rolled with Ctrl')) fails.push(`a roll of the wheel with Ctrl held before the mouse was let go is not named: ${p.text}`);
if (!(p.before || []).some((x) => x.startsWith('the window changed its size: 1600x900 -> 1500x900'))) fails.push(`a change of the window's size does not say from what to what: ${p.text}`);
if ((p.text || '').length > 400) fails.push(`that line is longer than the 400 characters a server keeps: ${p.text.length}`);
console.log('caught:', p.text);
const zoomed = await page.evaluate(() => [innerWidth, devicePixelRatio]);
if (zoomed[0] !== 1500 || zoomed[1] !== 1) fails.push(`Ctrl and the wheel zoomed the page: ${zoomed[0]} wide at ${zoomed[1]}`);
await page.setViewportSize({ width: 1600, height: 900 }); await resume();
// What the frame-rate governor says of a change of the drawn size is a line too (what it says when, `node scripts/governor-test.mjs` checks).
await page.evaluate(() => window.__irontide.engine.onGovern?.('drawn smaller: 100% -> 81% of its size | said by the test', { from: 1, to: 0.81 }));
const sized = await page.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'size'));
if (!sized.some((e) => /said by the test$/.test(e.text))) fails.push(`the governor's line did not reach the trace (${sized.length} lines of its kind)`);
for (const e of sized) console.log('caught:', e.text);
// A graphics setting chosen in the settings is a line as well: a match that ran on a setting nobody remembers choosing
// can then be read back (irontide-ddk: a trace began on the UHD 770 setting and the match in it ran under Auto).
await page.evaluate(() => document.querySelector('.seg[data-opt="quality"] button[data-v="uhd770"]').click());
await page.waitForFunction(() => window.__irontide.engine.qualityName === 'uhd770', null, { timeout: 30000 }).catch(() => {});
const chosen = await page.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'setting'));
if (!chosen.some((e) => /^graphics setting chosen in the settings: UHD 770/.test(e.text) && e.to === 'uhd770' && e.preset === 'uhd770')) fails.push(`a graphics setting chosen in the settings leaves no line that says so (${chosen.map((e) => e.text).join(' / ') || 'no line of its kind'})`);
for (const e of chosen) console.log('caught:', e.text);
const errorsBefore = errors.length;                                                    // the lost context below may make the browser complain
await page.evaluate(() => window.__irontide.engine.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
await page.waitForTimeout(1500);
sent = posts.filter((p) => p.status === 204).flatMap((p) => JSON.parse(p.body).events);
const lost = sent.find((e) => e.kind === 'gpu');
if (!lost) fails.push('the lost WebGL context was not posted');
if (!sent.some((e) => e.kind === 'pause' && Array.isArray(e.before))) fails.push('the lines for the mouse let go were not posted');
if (!sent.some((e) => e.kind === 'size')) fails.push('the governor\'s line was not posted');
if (!sent.some((e) => e.kind === 'setting' && /chosen in the settings/.test(e.text))) fails.push('the line for a chosen graphics setting was not posted');
const loadsSent = sent.filter((e) => e.kind === 'load');
if (!loadsSent.some((e) => e.level === 'drydock' && e.seconds > 0 && /^load: Drydock loaded in [\d.]+ s.* MB downloaded · \d+ of \d+ files from this browser's cache.* \| .*shaders and textures to the graphics card [\d.]+ s.* \| preset /.test(e.text))) fails.push(`no line for the load of the level was posted (${loadsSent.map((e) => e.text).join(' // ') || 'none'})`);
if (loadsSent.some((e) => e.text.length > 400)) fails.push('a load\'s line is longer than the 400 characters a server keeps');
if (!loadsSent.some((e) => /^load, downloaded although files came from the cache: \S+\.sky \d+\.\d\d MB/.test(e.text))) fails.push('the files a repeat visit downloaded all the same are not named');
for (const e of loadsSent) console.log('caught:', e.text);
const told = await page.evaluate(() => !document.getElementById('menu').classList.contains('hidden') && document.getElementById('menuMsg').textContent);
if (!/lost the graphics card/.test(told || '')) fails.push(`the player was not told of the lost context (menu: ${told === false ? 'not shown' : JSON.stringify(told)})`);
for (const e of [...log, ...quiet.slice(0, 2), ...(lost ? [lost] : [])]) console.log('caught:', e.text);
console.log('on screen:', note);
console.log(`posted ${sent.length} events, answers ${posts.map((p) => p.status).join(',')}; errors: ${errorsBefore}`);
console.log(fails.length ? 'FAIL: ' + fails.join('; ') : 'trace ok');
await browser.close();
process.exit(fails.length || errorsBefore ? 1 : 0);
