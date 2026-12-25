// The way of shooting, in the browser (docs/sdlc/shooting-choice/spec.md, Acceptance 4, 5, 6 and 9):
//   node scripts/shooting-test.mjs [port=5182] [part ...]        parts: switch, room, older, trace (default: all)
// Needs a build (npm run build). It starts its own server on <port> and a headless browser whose pages share one store,
// as the tabs of a browser do. Prints "shooting ok".
//   switch  the switch "Shooting" on the opening screen: each value starts a quick match, the campaign and a new room
//           played that way; Training is real whatever it says; a reload leaves it where it was.
//   room    a room keeps the way it was opened with: the room list and the summary line say it, a player whose switch
//           says the other joins, shoots the room's way (the drift of the sights is measured) and reads a line.
//   older   a server of an older build, which knows no way of shooting: OLD=<folder that holds that build's server/ and
//           shared/, with node_modules in reach> starts it on <port + 1>. The match there is real, and nothing on the
//           page says easy. Without OLD this part is left out, and the script says so.
//   trace   tracing is switched in Settings and on the pause screen, one setting, and nowhere on the opening screen;
//           a match started with it posts its lines to the server, the first of them naming the way of shooting;
//           without it none are posted.
// Frames are counted by stepping the game (game.frame): the test browser may draw a few frames a second.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { launch } from './browser.mjs';

const args = process.argv.slice(2), port = +(args[0] || 5182), parts = args.slice(1), want = (p) => !parts.length || parts.includes(p);
const base = `http://localhost:${port}`, OLD = process.env.OLD ? resolve(process.env.OLD) : '', oldPort = port + 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const start = async (cwd, p) => {
  const s = spawn('node', ['server/index.js', '--port', String(p)], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }); s.out = '';
  s.stdout.on('data', (d) => { s.out += d; }); s.stderr.on('data', (d) => { s.out += d; });
  for (let i = 0; i < 100 && !s.out.includes('server on'); i++) await sleep(100);
  if (!s.out.includes('server on')) throw new Error(`no server on port ${p}: ${s.out.slice(0, 300)}`);
  return s;
};
const servers = [];
const fails = []; let section = '';
const need = (ok, what) => { console.log(`  ${ok ? 'ok    ' : 'FAILED'}  ${what}`); if (!ok) fails.push(`${section}: ${what}`); };
const say = (name) => { section = name; console.log(name); };
const MIL = 0.001;

let browser; const errors = [];
try {
  const server = await start(process.cwd(), port); servers.push(server);
  let first; ({ browser, page: first } = await launch({ width: 1280, height: 720 })); await first.close();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const watch = (p) => { p.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('  [error]', m.text().slice(0, 300)); } }); p.on('pageerror', (e) => { errors.push(e.message); console.log('  [pageerror]', e.message.slice(0, 300)); }); return p; };
  const ready = (p) => p.waitForFunction(() => window.__irontide && !document.querySelector('#menu').classList.contains('hidden'), null, { timeout: 240000 });
  const tab = async (url = '/?q=low') => { const p = watch(await ctx.newPage()); await p.goto(base + url); await ready(p); await p.waitForTimeout(300); return p; };
  const bare = await ctx.newPage(); await bare.goto(`${base}/status`);             // a page of the same origin without the game: to empty the store
  const empty = () => bare.evaluate(() => localStorage.clear());
  const playing = (p) => p.waitForFunction(() => { const g = window.__irontide?.game; return g?.active && g.me?.alive; }, null, { timeout: 240000 });
  const toMenu = async (p) => { await p.evaluate(() => window.__irontide.toMenu()); await p.waitForTimeout(600); };
  /** The switch as the page shows it, and as the settings hold it. */
  const shown = (p) => p.evaluate(() => ({ on: document.querySelector('#shootSeg button.on')?.dataset.v, set: window.__irontide.settings.shooting, row: !document.querySelector('#shootRow').classList.contains('hidden'),
    kept: document.querySelector('#shootSeg').classList.contains('kept'), summary: document.querySelector('#summary').textContent }));
  const pick = async (p, way) => { await p.click(`#shootSeg [data-v="${way}"]`); await p.waitForTimeout(150); };
  const mode = async (p, m) => { await p.click(`[data-opt="mode"] [data-v="${m}"]`); await p.waitForTimeout(150); };
  /** The match being played: the way the page plays it by, the way its rules have (a quick match and the campaign run in the page), whether its weapons are the easy ones. */
  const match = (p) => p.evaluate(() => { const g = window.__irontide.game; return { aim: g.aim, sim: g.net.sim?.opts.aim ?? null, easy: !!g.W.carbine.easy, mode: g.mode, level: g.level?.id }; });
  /** How far the view leaves the aim in five seconds of the game with the sights up and the mouse still, rad. */
  const drift = (p) => p.evaluate(() => {
    const { game, engine } = window.__irontide, me = game.me, cam = engine.camera; let far = 0;
    game.debugInput = { yaw: me.yaw, pitch: 0, keys: [], ads: true, fire: false };
    for (let i = 0; i < 120; i++) game.frame(1 / 60);
    for (let i = 0; i < 300; i++) { game.frame(1 / 60); far = Math.max(far, Math.hypot(cam.rotation.x - me.pitch, cam.rotation.y - me.yaw)); }
    const up = game.vm.adsT; game.debugInput = { yaw: me.yaw, pitch: 0, keys: [], ads: false, fire: false };
    return { far, up, weapon: me.weapon };
  });
  /** Opens or joins a room from the menu: a deathmatch, so that nobody is asked for a side. server: another server's address. */
  const room = async (p, name, server = '') => {
    await mode(p, 'multi'); await p.click('[data-opt="m.mode"] [data-v="dm"]');
    await p.fill('[data-opt="m.server"]', server); await p.fill('[data-opt="m.room"]', name); await p.waitForTimeout(900);
  };
  const rooms = async (p = port) => (await fetch(`http://localhost:${p}/status`)).json();
  /** The lines on the screen that speak of the way of shooting (another line may stand beside them: ammunition restocked, say). */
  const lines = (p) => p.evaluate(() => [...document.querySelectorAll('#chatlog div')].map((d) => d.textContent).filter((t) => /shooting/i.test(t)));
  /** Waits for the room's row in the menu's list and gives its text. */
  const listed = async (p, name) => { await p.waitForFunction((n) => !!document.querySelector(`#rooms button.room[data-room="${n}"]`), name, { timeout: 30000 }); await p.waitForTimeout(200);
    return p.evaluate((n) => { const b = document.querySelector(`#rooms button.room[data-room="${n}"]`); return { text: b.innerText.replace(/\s+/g, ' '), aim: b.querySelector('.aim')?.textContent ?? null }; }, name); };

  // ------------------------------------------------------------ the switch (Acceptance 6)
  if (want('switch')) {
    say('The switch');
    await empty(); const p = await tab();
    { const s = await shown(p); need(s.on === 'real' && s.set === 'real' && s.row, `a new player finds the switch on Real, found ${JSON.stringify(s)}`);
      need(/real shooting$/.test(s.summary), `and the summary line names it, found "${s.summary}"`); }
    for (const way of ['easy', 'real']) {
      await mode(p, 'quick'); await pick(p, way);
      { const s = await shown(p); need(s.on === way && s.set === way && s.summary.endsWith(`${way} shooting`), `${way}: the switch and the summary line of a quick match say it, found ${s.on}, "${s.summary}"`); }
      await p.click('#go'); await playing(p);
      { const m = await match(p); need(m.aim === way && m.sim === way && m.easy === (way === 'easy'), `${way}: a quick match is played that way, found ${JSON.stringify(m)}`); }
      await toMenu(p); await mode(p, 'campaign');
      { const s = await shown(p); need(s.on === way && s.row && s.summary.endsWith(`${way} shooting`), `${way}: the campaign shows the same switch and names it, found ${s.on}, "${s.summary}"`); }
      await p.click('#go'); await playing(p);
      { const m = await match(p); need(m.mode === 'campaign' && m.aim === way && m.sim === way, `${way}: the campaign is played that way, found ${JSON.stringify(m)}`); }
      await toMenu(p); await room(p, `switch-${way}`);
      { const s = await shown(p); need(s.on === way && s.row && !s.kept && s.summary.endsWith(`${way} shooting`), `${way}: a new room shows the same switch and names it, found ${JSON.stringify(s)}`); }
      await p.click('#go'); await playing(p);
      { const m = await match(p), st = (await rooms()).find((r) => r.room === `switch-${way}`), said = await lines(p);
        need(m.aim === way && m.easy === (way === 'easy') && st?.aim === way, `${way}: the room it opens is played that way, and the server says so, found ${JSON.stringify(m)}, status ${st?.aim}`);
        need(said.length === 0, `${way}: whoever opened the room reads no line about it, found ${JSON.stringify(said)}`); }
      await toMenu(p);
    }
    // Training is real whatever the switch says, and shows no switch
    await mode(p, 'quick'); await pick(p, 'easy'); await mode(p, 'range');
    { const s = await shown(p); need(!s.row && !/shooting/.test(s.summary), `Training shows no switch and its summary names no way, found row ${s.row}, "${s.summary}"`); }
    await p.click('#go'); await playing(p);
    { const m = await match(p); need(m.aim === 'real' && m.sim === 'real' && !m.easy, `with the switch on Easy, Training is played the real way, found ${JSON.stringify(m)}`); }
    await toMenu(p); await mode(p, 'quick');
    await p.reload(); await ready(p);
    { const s = await shown(p); need(s.on === 'easy' && s.set === 'easy', `after a reload the switch is where it was left, found ${JSON.stringify(s)}`); }
    await p.close();
  }

  // ------------------------------------------------------------ a room keeps its way (Acceptance 4)
  if (want('room')) {
    say('A room keeps its way');
    await empty(); const a = await tab(), b = await tab();
    for (const [its, mine] of [['easy', 'real'], ['real', 'easy']]) {
      const name = `keeps-${its}`;
      await mode(a, 'quick'); await pick(a, its); await room(a, name); await a.click('#go'); await playing(a);
      await mode(b, 'quick'); await pick(b, mine); await room(b, name);
      { const row = await listed(b, name), s = await shown(b);
        need(row.aim === `${its === 'easy' ? 'Easy' : 'Real'} shooting`, `${its}: the room list says how the room is played, found "${row.text}"`);
        need(s.on === mine && s.kept && s.summary.endsWith(`${its} shooting`), `${its}: with the switch on ${mine}, the summary line names the room's way and the switch is greyed, found ${JSON.stringify(s)}`); }
      await b.click('#go'); await b.waitForFunction(() => [...document.querySelectorAll('#chatlog div')].some((d) => /shooting/i.test(d.textContent)), null, { timeout: 240000, polling: 100 }).catch(() => {});
      const said = await lines(b); await playing(b);
      { const m = await match(b), d = await drift(b), st = (await rooms()).find((r) => r.room === name);
        need(m.aim === its && m.easy === (its === 'easy') && st?.aim === its && st?.players === 2, `${its}: a player whose switch says ${mine} joins and plays the room's way, and the room stays as it was, found ${JSON.stringify(m)}, status ${st?.aim} with ${st?.players} players`);
        need(d.up > 0.99 && (its === 'easy' ? d.far === 0 : d.far > 1 * MIL), `${its}: their sights ${its === 'easy' ? 'stay where they point' : 'wander'}: the view left the aim by ${(d.far / MIL).toFixed(2)} mil in five seconds (${d.weapon}, sights up ${d.up.toFixed(2)})`);
        need(said.length === 1 && said[0].includes(`This room is played with ${its} shooting`) && !said[0].toLowerCase().includes(`${mine} `), `${its}: on entering they read one line that names the room's way only, found ${JSON.stringify(said)}`); }
      await toMenu(b); await toMenu(a); await sleep(500);
    }
    await a.close(); await b.close();
  }

  // ------------------------------------------------------------ a server of an older build (Acceptance 5)
  if (want('older')) {
    say('A server of an older build');
    if (!OLD) console.log('  left out: OLD=<folder of an older build> was not given');
    else {
      const old = await start(OLD, oldPort); servers.push(old);
      await empty(); const p = await tab();
      await mode(p, 'quick'); await pick(p, 'easy'); await room(p, 'older', `localhost:${oldPort}`); await p.click('#go');
      await p.waitForFunction(() => [...document.querySelectorAll('#chatlog div')].some((d) => /shooting/i.test(d.textContent)), null, { timeout: 240000, polling: 100 }).catch(() => {});
      const said = await lines(p); await playing(p);
      const m = await match(p), d = await drift(p), st = (await rooms(oldPort)).find((r) => r.room === 'older'), hud = await p.evaluate(() => document.querySelector('#hud').innerText);
      need(st && !('aim' in st), `the older server opened the room and knows no way of shooting, found ${JSON.stringify(st)}`);
      need(m.aim === 'real' && !m.easy && d.far > 1 * MIL, `asked for easy, the match there is real: the sights wander ${(d.far / MIL).toFixed(2)} mil, found ${JSON.stringify(m)}`);
      need(said.length === 1 && said[0].includes('This room is played with real shooting') && !/easy/i.test(hud), `the player reads that the room is real, and nothing on the screen says easy, found ${JSON.stringify(said)}`);
      await toMenu(p); await sleep(600);
      // from the menu: a second player keeps the room open, and its row names no way
      const q = await tab(); await mode(q, 'quick'); await pick(q, 'real'); await room(q, 'older', `localhost:${oldPort}`); await q.click('#go'); await playing(q);
      await room(p, 'older', `localhost:${oldPort}`);
      { const row = await listed(p, 'older'), s = await shown(p);
        need(row.aim === '' && !/easy/i.test(row.text), `the room list names no way for a room of the older server, found "${row.text}"`);
        need(s.summary.endsWith('real shooting'), `and the summary line says the room is real, found "${s.summary}"`); }
      await q.close(); await p.close();
    }
  }

  // ------------------------------------------------------------ the trace switch (Acceptance 9)
  if (want('trace')) {
    say('Trace');
    await empty(); const p = await tab(), posts = [];
    p.on('request', (r) => { if (r.url().endsWith('/trace') && r.method() === 'POST') posts.push(r.postData() || ''); });
    // stray: switches of the setting that stand anywhere but in Settings and on the pause screen
    const both = () => p.evaluate(() => ({ stray: [...document.querySelectorAll('[data-opt="trace"]')].filter((e) => !e.closest('#drawer-settings, #pause')).length, drawer: document.querySelector('#drawer-settings [data-opt="trace"] button.on')?.dataset.v,
      pause: document.querySelector('#pause [data-opt="trace"] button.on')?.dataset.v, set: window.__irontide.settings.trace, on: window.__irontide.trace.on }));
    const said = () => p.evaluate(() => window.__irontide.trace.log.filter((e) => e.kind === 'match').map((e) => e.text));
    const settings = async (v) => { await p.click('[data-drawer="settings"]'); await p.waitForTimeout(450); await p.click(`#drawer-settings [data-opt="trace"] [data-v="${v}"]`); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(350); };
    { const s = await both(); need(s.stray === 0 && s.drawer === 'off' && s.pause === 'off' && s.set === 'off' && !s.on, `a new player finds the trace off, and no switch for it on the opening screen, found ${JSON.stringify(s)}`); }
    await mode(p, 'quick'); await pick(p, 'easy'); await p.click('#go'); await playing(p); await p.evaluate(() => { for (let i = 0; i < 30; i++) window.__irontide.game.frame(1 / 60); });
    await p.waitForTimeout(11500);                                                      // a post goes out every 10 s
    need(posts.length === 0 && (await said()).length === 0, `switched off, a match posts nothing and keeps no line, found ${posts.length} posts`);
    await toMenu(p);
    await settings('on');
    { const s = await both(); need(s.drawer === 'on' && s.pause === 'on' && s.set === 'on' && s.on, `switched on in Settings, the pause screen shows it on and the trace runs, found ${JSON.stringify(s)}`); }
    await settings('off');
    { const s = await both(); need(s.drawer === 'off' && s.pause === 'off' && s.set === 'off' && !s.on, `switched off in Settings, it is off in both places, found ${JSON.stringify(s)}`); }
    await settings('on'); await p.reload(); await ready(p);
    { const s = await both(); need(s.drawer === 'on' && s.set === 'on' && s.on, `switched on again, it is still on after a reload, found ${JSON.stringify(s)}`); }
    for (const way of ['easy', 'real']) {
      posts.length = 0; await pick(p, way); await p.click('#go'); await playing(p);
      await p.evaluate(() => { for (let i = 0; i < 30; i++) window.__irontide.game.frame(1 / 60); });
      await p.waitForFunction(() => window.__irontide.trace.log.some((e) => e.kind === 'match'), null, { timeout: 60000 });
      const first = (await said())[0] || ''; await p.waitForTimeout(11500);
      const sent = posts.join('\n');
      need(first.startsWith(`match starts | ${way} shooting | `), `${way}: the first line of a traced match names the way of shooting, found "${first.slice(0, 80)}"`);
      need(posts.length > 0 && sent.includes(`match starts | ${way} shooting`), `${way}: and it is posted to the server, in ${posts.length} posts`);
      need(server.out.includes(`match starts | ${way} shooting`), `${way}: the server's log holds the line`);
      await toMenu(p); await p.evaluate(() => { window.__irontide.trace.log.length = 0; });
    }
    await p.close();
  }
  need(errors.length === 0, `the pages reported no error, found ${errors.length}: ${errors.slice(0, 2).join(' | ').slice(0, 300)}`);
} catch (e) { fails.push(`${section}: the script stopped: ${e.message.split('\n')[0]}`); console.log(e.stack.split('\n').slice(0, 5).join('\n')); }
await browser?.close(); for (const s of servers) s.kill();
if (fails.length) { console.log(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('shooting ok');
